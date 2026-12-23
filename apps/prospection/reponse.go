package main

import (
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// ---------- réponses des prospects : brouillon par l'IA, relu puis envoyé dans le même fil ----------

func promptReponse(cfg *Config, p *Prospect) (string, string) {
	sys := fmt.Sprintf(`Tu aides %s, de l'agence %s, à répondre à un prospect qui a répondu à un email de prospection.
Ce que vend l'agence :
%s

Écris UNIQUEMENT le texte de la réponse, en %s, dans la langue du prospect s'il en a changé, 40 à 120 mots, ton direct et poli.
- S'il est intéressé : remercie, propose deux créneaux concrets la semaine prochaine pour un appel de 15 minutes (sans inventer de date précise, écris par exemple « mardi ou jeudi en fin de matinée »), et demande le meilleur numéro.
- S'il pose une question : réponds simplement avec ce que l'on sait de l'offre, sans inventer de prix, de client ni de chiffre, et propose l'appel.
- S'il dit non ou pas maintenant : remercie, dis qu'on ne relancera pas, laisse la porte ouverte en une phrase.
- S'il demande d'arrêter : excuse-toi en une phrase et confirme qu'il ne recevra plus rien.
Termine par la signature exacte :
%s`, firstNonEmpty(cfg.Expediteur, "l'équipe"), cfg.NomAgence, cfg.Offre, nomLangue[langue(p.Pays)], signature(cfg))
	user := fmt.Sprintf("Entreprise : %s\nContact : %s\n\nNotre email (objet « %s ») :\n%s\n\nSa réponse :\n%s\n",
		p.Entreprise, firstNonEmpty(p.Contact, "inconnu"), p.Objet, p.Corps, p.Reponse)
	return sys, user
}

func RedigerReponse(cfg *Config, p *Prospect) (string, error) {
	sys, user := promptReponse(cfg, p)
	out, err := iaChatTexte(cfg, sys, user)
	if err != nil {
		return "", err
	}
	out = strings.TrimSpace(reThink.ReplaceAllString(out, ""))
	if out == "" {
		return "", fmt.Errorf("l'IA n'a rien rendu")
	}
	return out, nil
}

// iaChatTexte : comme iaChat, mais sans imposer une réponse JSON.
func iaChatTexte(cfg *Config, system, user string) (string, error) {
	c := *cfg
	c.sansJSON = true
	return iaChat(&c, system, user)
}

func (a *App) lancerReponses(tous []int) error {
	var ids []int
	a.st.mu.Lock()
	for _, id := range tous {
		if p := a.st.findLocked(id); p != nil && p.Reponse != "" {
			ids = append(ids, id)
		}
	}
	a.st.mu.Unlock()
	if len(ids) == 0 {
		return fmt.Errorf("aucune réponse reçue à traiter parmi ces prospects")
	}
	a.jobMu.Lock()
	if a.job.EnCours {
		a.jobMu.Unlock()
		return fmt.Errorf("une tâche est déjà en cours : %s", a.job.Nom)
	}
	a.job = Job{Nom: "repondre", Total: len(ids), EnCours: true}
	a.jobMu.Unlock()
	go func() {
		for _, id := range ids {
			a.st.mu.Lock()
			p := a.st.findLocked(id)
			var cp Prospect
			if p != nil {
				cp = *p
			}
			cfg := a.st.D.Config
			a.st.mu.Unlock()
			if p == nil || cp.Reponse == "" {
				continue
			}
			txt, err := RedigerReponse(&cfg, &cp)
			a.st.mu.Lock()
			if p := a.st.findLocked(id); p != nil {
				if err != nil {
					p.Erreur = err.Error()
				} else {
					p.ReponseBrouillon, p.Erreur = txt, ""
				}
				_ = a.st.saveLocked()
			}
			a.st.mu.Unlock()
			a.jobMu.Lock()
			a.job.Fait++
			if err != nil {
				a.job.Erreur = err.Error()
			}
			a.jobMu.Unlock()
			if err != nil {
				break
			}
		}
		a.jobMu.Lock()
		a.job.EnCours = false
		a.jobMu.Unlock()
		a.st.Log("Brouillons de réponse prêts")
	}()
	return nil
}

// envoyerReponse : envoie la réponse relue, depuis la boîte qui a écrit au prospect, dans le même fil.
func (a *App) envoyerReponse(w http.ResponseWriter, r *http.Request) {
	var q struct {
		ID    int    `json:"id"`
		Texte string `json:"texte"`
	}
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	a.st.mu.Lock()
	p := a.st.findLocked(q.ID)
	cfg := a.st.D.Config
	var cp Prospect
	if p != nil {
		cp = *p
	}
	a.st.mu.Unlock()
	switch {
	case p == nil:
		fail(w, 404, fmt.Errorf("prospect introuvable"))
		return
	case !cfg.EnvoiAutorise:
		fail(w, 400, fmt.Errorf("l'envoi est coupé : cocher « Autoriser l'envoi » dans Réglages"))
		return
	case strings.TrimSpace(q.Texte) == "":
		fail(w, 400, fmt.Errorf("réponse vide"))
		return
	}
	var boite *Config
	for _, b := range toutesBoites(&cfg) {
		if strings.EqualFold(b.De, firstNonEmpty(cp.Boite, cfg.De)) {
			bb := b
			boite = &bb
		}
	}
	if boite == nil {
		fail(w, 400, fmt.Errorf("la boîte %s n'est plus dans les réglages", firstNonEmpty(cp.Boite, cfg.De)))
		return
	}
	objet := cp.Objet
	if !strings.HasPrefix(strings.ToLower(objet), "re:") {
		objet = "Re: " + objet
	}
	if _, err := Envoyer(boite, Email{A: cp.Email, Objet: objet, Corps: q.Texte, InReplyTo: cp.MessageID}); err != nil {
		fail(w, 502, err)
		return
	}
	a.st.mu.Lock()
	if p := a.st.findLocked(q.ID); p != nil {
		p.ReponseBrouillon = ""
		p.Note = strings.TrimSpace(p.Note + "\n\n[" + time.Now().Format("02/01 15:04") + "] Réponse envoyée :\n" + q.Texte)
	}
	a.st.logLocked(fmt.Sprintf("Réponse envoyée à %s (%s) depuis %s", cp.Email, cp.Entreprise, boite.De))
	_ = a.st.saveLocked()
	a.st.mu.Unlock()
	ok(w, nil)
}

// prospectDetail : la fiche complète (la liste n'envoie que l'essentiel, pour rester rapide avec 2 000 prospects).
func (a *App) prospectDetail(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(r.PathValue("id"))
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	p := a.st.findLocked(id)
	if p == nil {
		fail(w, 404, fmt.Errorf("prospect introuvable"))
		return
	}
	cp := *p
	cp.Extrait = ""
	v := prospectVue{Prospect: &cp, ConsentementRequis: consentementRequis(&a.st.D.Config, p.Pays)}
	v.PeutPartir, v.Bloque = PeutEnvoyer(&a.st.D.Config, p, a.st.blockedLocked(p.Email))
	ok(w, v)
}

// Plan : combien de mails sont prêts, combien partent par jour avec les boîtes réglées, et quand ce sera fini.
type Plan struct {
	Prets       int            `json:"prets"`
	Bloques     int            `json:"bloques"`
	Relances    int            `json:"relances"`
	Boites      []PlanBoite    `json:"boites"`
	ParJour     int            `json:"par_jour"`
	JoursOuvres int            `json:"jours_ouvres"`
	Fin         string         `json:"fin,omitempty"`
	Raisons     map[string]int `json:"raisons"`
}

type PlanBoite struct {
	De         string `json:"de"`
	Aujourdhui int    `json:"aujourdhui"`
	Limite     int    `json:"limite"`
}

func (a *App) plan(w http.ResponseWriter, r *http.Request) {
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	cfg := &a.st.D.Config
	now := time.Now()
	pl := Plan{Raisons: map[string]int{}}
	for _, p := range a.st.D.Prospects {
		switch p.Statut {
		case StApprouve:
			if okk, why := PeutEnvoyer(cfg, p, a.st.blockedLocked(p.Email)); okk {
				pl.Prets++
			} else {
				pl.Bloques++
				pl.Raisons[why]++
			}
		case StEnvoye:
			if p.RelanceCorps != "" && p.MessageID != "" && cfg.JoursRelance > 0 {
				pl.Relances++
			}
		}
	}
	// une boîte envoie au plus LimiteJour mails, et pas plus que la plage horaire ne le permet
	plage := float64((cfg.HeureFin - cfg.HeureDebut) * 3600)
	parBoite := cfg.LimiteJour
	if cfg.DelaiSec > 0 {
		parBoite = min(parBoite, int(plage/(float64(cfg.DelaiSec)*1.25)))
	}
	for _, b := range toutesBoites(cfg) {
		pl.Boites = append(pl.Boites, PlanBoite{De: b.De, Aujourdhui: a.st.D.EnvoisJour[cleJour(now, b.De)], Limite: cfg.LimiteJour})
		pl.ParJour += parBoite
	}
	total := pl.Prets + pl.Relances
	if pl.ParJour > 0 && total > 0 {
		pl.JoursOuvres = int(math.Ceil(float64(total) / float64(pl.ParJour)))
		d, n := now, 0
		for n < pl.JoursOuvres {
			d = d.AddDate(0, 0, 1)
			if d.Weekday() != time.Saturday && d.Weekday() != time.Sunday {
				n++
			}
		}
		pl.Fin = d.Format("02/01/2006")
	}
	ok(w, pl)
}
