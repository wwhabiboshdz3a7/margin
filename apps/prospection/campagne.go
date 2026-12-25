package main

import (
	"context"
	"fmt"
	"math/rand"
	"strings"
	"sync"
	"time"
	_ "time/tzdata" // fuseaux horaires embarqués : Windows n'en fournit pas à Go
)

// Campagne : boucle d'envoi lancée par le bouton « Lancer l'envoi ».
// Elle envoie les emails approuvés un par un, espacés, dans la limite du jour et des heures de bureau,
// relit la boîte pour les réponses, puis envoie les relances dues.
type Campagne struct {
	mu              sync.Mutex
	cancel          context.CancelFunc
	Etat            string    `json:"etat"`
	Prochain        time.Time `json:"prochain"`
	st              *Store
	derniereLecture time.Time
	enPanne         map[string]bool // boîtes écartées après une erreur du serveur, jusqu'au prochain lancement
}

func (c *Campagne) Active() bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.cancel != nil
}

func (c *Campagne) Infos() (bool, string, time.Time) {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.cancel != nil, c.Etat, c.Prochain
}

func (c *Campagne) set(etat string, prochain time.Time) {
	c.mu.Lock()
	c.Etat, c.Prochain = etat, prochain
	c.mu.Unlock()
}

func (c *Campagne) Demarrer() {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.cancel != nil {
		return
	}
	c.st.mu.Lock()
	c.enPanne = map[string]bool{}
	c.st.mu.Unlock()
	ctx, cancel := context.WithCancel(context.Background())
	c.cancel = cancel
	c.Etat = "démarrage"
	go c.boucle(ctx)
}

func (c *Campagne) Arreter() {
	c.mu.Lock()
	if c.cancel != nil {
		c.cancel()
		c.cancel = nil
	}
	c.Etat = "arrêté"
	c.Prochain = time.Time{}
	c.mu.Unlock()
}

// horloge est remplaçable dans les tests.
var horloge = time.Now

func fuseau(pays string) *time.Location {
	name := "Europe/Paris"
	switch pays {
	case "PT":
		name = "Europe/Lisbon"
	case "IE":
		name = "Europe/Dublin"
	case "GB":
		name = "Europe/London"
	}
	loc, err := time.LoadLocation(name)
	if err != nil {
		return time.Local
	}
	return loc
}

func heuresDeBureau(cfg *Config, pays string, t time.Time) bool {
	l := t.In(fuseau(pays))
	if l.Weekday() == time.Saturday || l.Weekday() == time.Sunday {
		return false
	}
	return l.Hour() >= cfg.HeureDebut && l.Hour() < cfg.HeureFin
}

func jour(t time.Time) string { return t.In(fuseau("FR")).Format("2006-01-02") }

type tache struct {
	p       *Prospect
	relance bool
	email   Email
	boite   *Config
}

// choisir la prochaine tâche ; l'appelant tient st.mu.
func (c *Campagne) prochaineTache(now time.Time) (*tache, string) {
	d := &c.st.D
	cfg := &d.Config
	if c.choisirBoite(now, "") == nil {
		return nil, "limite du jour atteinte"
	}
	horsHeures := false
	// 1) relances dues
	if cfg.JoursRelance > 0 {
		for _, p := range d.Prospects {
			// MessageID vide : premier mail envoyé ailleurs (importé comme déjà envoyé), on ne relance pas d'ici
			if p.Statut != StEnvoye || p.RelanceCorps == "" || p.MessageID == "" || now.Sub(p.EnvoyeLe) < time.Duration(cfg.JoursRelance)*24*time.Hour {
				continue
			}
			if !heuresDeBureau(cfg, p.Pays, now) {
				horsHeures = true
				continue
			}
			if ok, _ := PeutEnvoyer(cfg, p, c.st.blockedLocked(p.Email)); !ok {
				continue
			}
			b := c.choisirBoite(now, firstNonEmpty(p.Boite, cfg.De))
			if b == nil {
				continue // sa boîte est pleine aujourd'hui ou en panne : la relance attend
			}
			obj := firstNonEmpty(p.RelanceObjet, "Re: "+p.Objet)
			return &tache{p, true, Email{A: p.Email, Objet: obj, Corps: corpsFinal(b, p, p.RelanceCorps), InReplyTo: p.MessageID}, b}, ""
		}
	}
	// 2) premiers emails approuvés, meilleur score d'abord, un seul par entreprise (domaine) et par jour
	domainesDuJour := map[string]bool{}
	for _, p := range d.Prospects {
		if !p.EnvoyeLe.IsZero() && jour(p.EnvoyeLe) == jour(now) {
			domainesDuJour[domaineEntreprise(p.Email)] = true
		}
	}
	var best *Prospect
	for _, p := range d.Prospects {
		if p.Statut != StApprouve {
			continue
		}
		if dom := domaineEntreprise(p.Email); dom != "" && domainesDuJour[dom] {
			continue // un collègue a déjà reçu un mail aujourd'hui : celui-ci partira un autre jour
		}
		ok, why := PeutEnvoyer(cfg, p, c.st.blockedLocked(p.Email))
		if !ok {
			p.Erreur = why
			continue
		}
		if !heuresDeBureau(cfg, p.Pays, now) {
			horsHeures = true
			continue
		}
		if best == nil || p.Score > best.Score {
			best = p
		}
	}
	if best != nil {
		best.Erreur = ""
		b := c.choisirBoite(now, "")
		return &tache{best, false, Email{A: best.Email, Objet: best.Objet, Corps: corpsFinal(b, best, best.Corps)}, b}, ""
	}
	if horsHeures {
		return nil, "hors heures de bureau"
	}
	return nil, "rien à envoyer"
}

func (c *Campagne) relancesEnAttente() bool {
	for _, p := range c.st.D.Prospects {
		if p.Statut == StEnvoye && p.RelanceCorps != "" && p.MessageID != "" && c.st.D.Config.JoursRelance > 0 {
			return true
		}
	}
	return false
}

func (c *Campagne) dormir(ctx context.Context, etat string, d time.Duration) bool {
	c.set(etat, time.Now().Add(d))
	select {
	case <-ctx.Done():
		return false
	case <-time.After(d):
		return true
	}
}

func (c *Campagne) boucle(ctx context.Context) {
	c.st.Log("Envoi lancé")
	for {
		if ctx.Err() != nil {
			return
		}
		c.st.mu.Lock()
		imap := false
		for _, b := range toutesBoites(&c.st.D.Config) {
			imap = imap || b.IMAPHote != ""
		}
		c.st.mu.Unlock()
		if imap && time.Since(c.derniereLecture) > 15*time.Minute {
			c.set("lecture des réponses", time.Time{})
			c.LireReponses()
			c.derniereLecture = time.Now()
		}
		now := horloge()
		c.st.mu.Lock()
		t, why := c.prochaineTache(now)
		cfg := c.st.D.Config
		attente := c.relancesEnAttente()
		_ = c.st.saveLocked()
		c.st.mu.Unlock()

		if t == nil {
			switch why {
			case "rien à envoyer":
				if !attente {
					c.st.Log("Envoi terminé : plus rien à envoyer")
					c.Arreter()
					return
				}
				if !c.dormir(ctx, "en attente des relances", 30*time.Minute) {
					return
				}
			default:
				if !c.dormir(ctx, why, 15*time.Minute) {
					return
				}
			}
			continue
		}

		if !cfg.EnvoiAutorise {
			c.st.Log("Envoi arrêté : l'envoi n'est pas autorisé dans Réglages")
			c.Arreter()
			return
		}
		// adresse importée sans vérification : on regarde au moins que le domaine reçoit des emails
		if t.p.EmailEtat == "" && !t.relance {
			etat := VerifierMX(t.email.A)
			c.st.mu.Lock()
			t.p.EmailEtat = etat
			if etat != "ok" {
				t.p.Statut, t.p.Erreur = StErreur, "le domaine ne reçoit pas d'email"
				c.st.logLocked("Adresse écartée (domaine sans boîte mail) : " + t.p.Email)
			}
			_ = c.st.saveLocked()
			c.st.mu.Unlock()
			if etat != "ok" {
				continue
			}
		}
		c.set("envoi à "+t.p.Email, time.Time{})
		id, err := Envoyer(t.boite, t.email)
		c.st.mu.Lock()
		p := t.p
		if err != nil {
			p.Erreur = err.Error()
			if strings.Contains(err.Error(), "adresse refusée") {
				p.Statut = StErreur
			}
			c.st.logLocked(fmt.Sprintf("Échec vers %s (%s) : %v", p.Email, p.Entreprise, err))
		} else {
			c.st.D.EnvoisJour[jour(now)]++
			c.st.D.EnvoisJour[cleJour(now, t.boite.De)]++
			p.Erreur = ""
			if t.relance {
				p.Statut, p.RelanceLe = StRelance, now
				c.st.logLocked(fmt.Sprintf("Relance envoyée à %s (%s)", p.Email, p.Entreprise))
			} else {
				p.Statut, p.EnvoyeLe, p.MessageID, p.Boite = StEnvoye, now, id, t.boite.De
				c.st.logLocked(fmt.Sprintf("Email envoyé à %s (%s) depuis %s", p.Email, p.Entreprise, t.boite.De))
			}
		}
		serveur := err != nil && !strings.Contains(err.Error(), "adresse refusée")
		if serveur {
			// problème de serveur ou d'identifiants : on écarte cette boîte plutôt que d'insister, les autres continuent
			c.enPanne[t.boite.De] = true
			c.st.logLocked("Boîte " + t.boite.De + " écartée après une erreur du serveur d'envoi")
		}
		nb := len(toutesBoites(&c.st.D.Config)) - len(c.enPanne)
		_ = c.st.saveLocked()
		c.st.mu.Unlock()
		if nb <= 0 {
			c.st.Log("Envoi arrêté : plus aucune boîte d'envoi ne fonctionne")
			c.Arreter()
			return
		}
		if serveur {
			continue
		}
		// chaque boîte garde le rythme réglé : avec 5 boîtes, un email part 5 fois plus souvent
		base := max(time.Duration(cfg.DelaiSec)*time.Second/time.Duration(nb), 20*time.Second)
		pause := base + time.Duration(rand.Int63n(int64(base/2)+1))
		if !c.dormir(ctx, "pause entre deux emails", pause) {
			return
		}
	}
}

// LireReponses met à jour les prospects d'après la boîte de réception.
func (c *Campagne) LireReponses() (int, error) {
	c.st.mu.Lock()
	cfg := c.st.D.Config
	c.st.mu.Unlock()
	var msgs []MessageRecu
	var err error
	lues := 0
	for _, b := range toutesBoites(&cfg) {
		if b.IMAPHote == "" {
			continue
		}
		m, e := LireBoite(&b, time.Now().AddDate(0, 0, -30), 300)
		if e != nil {
			err = e
			c.st.Log("Lecture des réponses impossible sur " + b.De + " : " + e.Error())
			continue
		}
		msgs = append(msgs, m...)
		lues++
	}
	if lues == 0 && err != nil {
		return 0, err
	}
	c.st.mu.Lock()
	defer c.st.mu.Unlock()
	n := 0
	for _, m := range msgs {
		res := analyserMessage(m)
		for _, p := range c.st.D.Prospects {
			if p.Email == "" || (p.Statut != StEnvoye && p.Statut != StRelance) {
				continue
			}
			pe := strings.ToLower(p.Email)
			switch res {
			case "rebond":
				if strings.Contains(strings.ToLower(m.Texte), pe) {
					p.Statut, p.Erreur = StErreur, "adresse inexistante (rebond)"
					c.st.blockLocked(pe)
					c.st.logLocked("Rebond : " + pe)
					n++
				}
			case "desinscrit", "repondu":
				if m.De != pe {
					continue
				}
				if res == "desinscrit" {
					p.Statut = StDesinscrit
					c.st.blockLocked(pe)
					c.st.logLocked(fmt.Sprintf("Désinscription : %s (%s)", pe, p.Entreprise))
				} else {
					p.Statut, p.ReponduLe = StRepondu, time.Now()
					p.Reponse = texteReponse(m)
					c.st.logLocked(fmt.Sprintf("Réponse de %s (%s) : à traiter (onglet Prospects, filtre « Ont répondu »)", pe, p.Entreprise))
				}
				n++
			}
		}
	}
	_ = c.st.saveLocked()
	return n, nil
}

// webmails : plusieurs personnes peuvent y avoir une adresse sans être de la même entreprise.
var webmails = map[string]bool{"gmail.com": true, "googlemail.com": true, "outlook.com": true, "hotmail.com": true,
	"live.com": true, "yahoo.com": true, "icloud.com": true, "eircom.net": true, "orange.fr": true, "free.fr": true,
	"hotmail.fr": true, "yahoo.fr": true, "laposte.net": true, "wanadoo.fr": true, "gmx.com": true, "proton.me": true}

func domaineEntreprise(email string) string {
	_, d, ok := strings.Cut(strings.ToLower(strings.TrimSpace(email)), "@")
	if !ok || webmails[d] {
		return ""
	}
	return d
}
