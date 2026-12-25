package main

import (
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strings"
	"sync"
	"time"
)

//go:embed web
var webFS embed.FS

type App struct {
	st    *Store
	camp  *Campagne
	jobMu sync.Mutex
	job   Job
}

type Job struct {
	Nom     string `json:"nom"`
	Fait    int    `json:"fait"`
	Total   int    `json:"total"`
	EnCours bool   `json:"en_cours"`
	Erreur  string `json:"erreur,omitempty"`
}

func main() {
	port := flag.Int("port", 8765, "port local de l'interface")
	dir := flag.String("donnees", "", "dossier des données (par défaut : dossier « donnees » à côté du programme)")
	noBrowser := flag.Bool("sans-navigateur", false, "ne pas ouvrir le navigateur")
	flag.Parse()

	if *dir == "" {
		exe, _ := os.Executable()
		*dir = filepath.Join(filepath.Dir(exe), "donnees")
	}
	st, err := OpenStore(*dir)
	if err != nil {
		log.Fatalf("Impossible d'ouvrir les données : %v", err)
	}
	app := &App{st: st, camp: &Campagne{st: st, Etat: "arrêté"}}

	addr := fmt.Sprintf("127.0.0.1:%d", *port)
	ln, err := net.Listen("tcp", addr)
	if err != nil {
		// déjà lancé : on ouvre simplement la page
		openBrowser("http://" + addr)
		log.Fatalf("Le port %d est déjà utilisé (l'outil tourne peut-être déjà) : %v", *port, err)
	}
	url := "http://" + addr
	fmt.Println("Prospection de l'agence :", url)
	fmt.Println("Données :", *dir)
	fmt.Println("Laisser cette fenêtre ouverte pendant l'envoi. Fermer la fenêtre arrête l'outil.")
	if !*noBrowser {
		go openBrowser(url)
	}
	log.Fatal(http.Serve(ln, app.routes()))
}

func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	case "darwin":
		cmd = exec.Command("open", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	_ = cmd.Start()
}

func (a *App) routes() http.Handler {
	m := http.NewServeMux()
	sub, _ := fs.Sub(webFS, "web")
	m.Handle("GET /", http.FileServer(http.FS(sub)))
	m.HandleFunc("GET /api/etat", a.etat)
	m.HandleFunc("POST /api/reglages", a.reglages)
	m.HandleFunc("POST /api/chercher/fr", a.chercherFR)
	m.HandleFunc("POST /api/chercher/osm", a.chercherOSM)
	m.HandleFunc("POST /api/importer", a.importer)
	m.HandleFunc("POST /api/prospect", a.majProspect)
	m.HandleFunc("GET /api/prospect/{id}", a.prospectDetail)
	m.HandleFunc("GET /api/plan", a.plan)
	m.HandleFunc("POST /api/repondre", a.envoyerReponse)
	m.HandleFunc("POST /api/action", a.action)
	m.HandleFunc("POST /api/envoi/lancer", a.lancer)
	m.HandleFunc("POST /api/envoi/arreter", func(w http.ResponseWriter, r *http.Request) { a.camp.Arreter(); a.st.Log("Envoi arrêté"); ok(w, nil) })
	m.HandleFunc("POST /api/tester", a.tester)
	m.HandleFunc("GET /api/export.csv", a.exporter)
	return localOnly(m)
}

// localOnly refuse les requêtes qui ne viennent pas de la page elle-même (protection contre un site
// tiers qui appellerait l'API locale depuis le navigateur).
func localOnly(h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host := r.Host
		if !strings.HasPrefix(host, "127.0.0.1:") && !strings.HasPrefix(host, "localhost:") {
			http.Error(w, "accès refusé", 403)
			return
		}
		if r.Method == "POST" {
			o := r.Header.Get("Origin")
			if o != "" && o != "http://"+host {
				http.Error(w, "origine refusée", 403)
				return
			}
			if !strings.HasPrefix(r.Header.Get("Content-Type"), "application/json") {
				http.Error(w, "JSON attendu", 415)
				return
			}
		}
		h.ServeHTTP(w, r)
	})
}

func ok(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	if v == nil {
		v = map[string]bool{"ok": true}
	}
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, code int, err error) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(map[string]string{"erreur": err.Error()})
}

func decode(r *http.Request, v any) error {
	return json.NewDecoder(io.LimitReader(r.Body, 20<<20)).Decode(v)
}

type prospectVue struct {
	*Prospect
	PeutPartir         bool   `json:"peut_partir"`
	Bloque             string `json:"bloque,omitempty"`
	ConsentementRequis bool   `json:"consentement_requis"`
}

func (a *App) etat(w http.ResponseWriter, r *http.Request) {
	a.st.mu.Lock()
	cfg := a.st.D.Config
	cfg.SMTPMotDePasse = strings.Repeat("•", min(len(cfg.SMTPMotDePasse), 8))
	if cfg.APICle != "" {
		cfg.APICle = "••••••••"
	}
	cfg.Boites = append([]Boite(nil), cfg.Boites...)
	for i := range cfg.Boites {
		cfg.Boites[i].MotDePasse = "••••••••"
	}
	limite := len(toutesBoites(&a.st.D.Config)) * cfg.LimiteJour
	ps := make([]prospectVue, 0, len(a.st.D.Prospects))
	for _, p := range a.st.D.Prospects {
		cp := *p
		cp.Extrait, cp.Corps, cp.RelanceCorps, cp.Note, cp.Reponse, cp.ReponseBrouillon = "", "", "", "", "", ""
		v := prospectVue{Prospect: &cp, ConsentementRequis: consentementRequis(&a.st.D.Config, p.Pays)}
		v.PeutPartir, v.Bloque = PeutEnvoyer(&a.st.D.Config, p, a.st.blockedLocked(p.Email))
		ps = append(ps, v)
	}
	journal := a.st.D.Journal
	if len(journal) > 100 {
		journal = journal[len(journal)-100:]
	}
	jl := append([]LogLine{}, journal...) // jamais null : la page fait journal.slice
	envois := a.st.D.EnvoisJour[jour(time.Now())]
	nb := len(a.st.D.ListeNoire)
	a.st.mu.Unlock()
	sort.Slice(ps, func(i, j int) bool {
		return ps[i].Score > ps[j].Score || (ps[i].Score == ps[j].Score && ps[i].ID < ps[j].ID)
	})
	actif, etat, prochain := a.camp.Infos()
	a.jobMu.Lock()
	job := a.job
	a.jobMu.Unlock()
	ok(w, map[string]any{
		"config": cfg, "prospects": ps, "journal": jl, "regles": reglesPays,
		"envoi": map[string]any{"actif": actif, "etat": etat, "prochain": prochain, "envoyes_aujourdhui": envois, "limite_totale": limite},
		"job":   job, "liste_noire": nb,
	})
}

func (a *App) reglages(w http.ResponseWriter, r *http.Request) {
	var c Config
	if err := decode(r, &c); err != nil {
		fail(w, 400, err)
		return
	}
	a.st.mu.Lock()
	if strings.Trim(c.SMTPMotDePasse, "•") == "" { // mot de passe masqué renvoyé tel quel : on garde l'ancien
		c.SMTPMotDePasse = a.st.D.Config.SMTPMotDePasse
	}
	if strings.Trim(c.APICle, "•") == "" {
		c.APICle = a.st.D.Config.APICle
	}
	if c.IA != IAAPI {
		c.IA = IAOllama
	}
	for i, b := range c.Boites { // mots de passe masqués renvoyés tels quels : on garde les anciens
		if strings.Trim(b.MotDePasse, "•") != "" {
			continue
		}
		for _, old := range a.st.D.Config.Boites {
			if strings.EqualFold(old.De, b.De) {
				c.Boites[i].MotDePasse = old.MotDePasse
			}
		}
	}
	if c.LimiteJour <= 0 {
		c.LimiteJour = 25
	}
	if c.DelaiSec < 30 {
		c.DelaiSec = 30
	}
	if c.HeureFin <= c.HeureDebut {
		c.HeureDebut, c.HeureFin = 9, 17
	}
	a.st.D.Config = c
	err := a.st.saveLocked()
	a.st.mu.Unlock()
	if err != nil {
		fail(w, 500, err)
		return
	}
	ok(w, nil)
}

func (a *App) ajouter(ps []*Prospect) int {
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	n := 0
	for _, p := range ps {
		if a.st.addLocked(p) {
			n++
		}
	}
	a.st.logLocked(fmt.Sprintf("%d prospect(s) ajouté(s), %d déjà connu(s)", n, len(ps)-n))
	_ = a.st.saveLocked()
	return n
}

func (a *App) chercherFR(w http.ResponseWriter, r *http.Request) {
	var q RechercheFR
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	ps, err := ChercherFR(q)
	n := a.ajouter(ps)
	if err != nil && n == 0 {
		fail(w, 502, err)
		return
	}
	ok(w, map[string]int{"ajoutes": n, "trouves": len(ps)})
}

func (a *App) chercherOSM(w http.ResponseWriter, r *http.Request) {
	var q RechercheOSM
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	ps, err := ChercherOSM(q)
	if err != nil {
		fail(w, 502, err)
		return
	}
	ok(w, map[string]int{"ajoutes": a.ajouter(ps), "trouves": len(ps)})
}

func (a *App) importer(w http.ResponseWriter, r *http.Request) {
	var q struct {
		CSV  string `json:"csv"`
		Pays string `json:"pays"`
	}
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	res, err := ImporterCSV(q.CSV, q.Pays)
	if err != nil {
		fail(w, 400, err)
		return
	}
	a.st.mu.Lock()
	for _, e := range res.ListeNoire {
		a.st.blockLocked(e)
	}
	if len(res.ListeNoire) > 0 {
		a.st.logLocked(fmt.Sprintf("%d adresse(s) ou domaine(s) ajoutés à la liste « ne jamais écrire »", len(res.ListeNoire)))
	}
	_ = a.st.saveLocked()
	a.st.mu.Unlock()
	ok(w, map[string]int{"ajoutes": a.ajouter(res.Prospects), "trouves": len(res.Prospects), "liste_noire": len(res.ListeNoire)})
}

func (a *App) majProspect(w http.ResponseWriter, r *http.Request) {
	var q Prospect
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	p := a.st.findLocked(q.ID)
	if p == nil {
		fail(w, 404, fmt.Errorf("prospect introuvable"))
		return
	}
	emailChange := !strings.EqualFold(p.Email, q.Email)
	p.Entreprise, p.Pays, p.Ville, p.Secteur = q.Entreprise, strings.ToUpper(q.Pays), q.Ville, q.Secteur
	p.SiteWeb, p.Contact, p.Fonction, p.Email = q.SiteWeb, q.Contact, q.Fonction, strings.TrimSpace(q.Email)
	p.Note, p.Objet, p.Corps, p.RelanceObjet, p.RelanceCorps = q.Note, q.Objet, q.Corps, q.RelanceObjet, q.RelanceCorps
	p.Consentement, p.PreuveConsentement = q.Consentement, q.PreuveConsentement
	p.PiedInclus = p.PiedInclus && piedPresent(p.Corps) // pied retiré à la main : on remet le nôtre
	if q.Score >= 0 && q.Score <= 100 {
		p.Score = q.Score
	}
	if emailChange {
		p.EmailEtat = VerifierMX(p.Email)
	}
	_ = a.st.saveLocked()
	ok(w, nil)
}

// action : enrichir, rediger, approuver, rejeter, remettre, supprimer, desinscrire, sur une liste d'ids.
func (a *App) action(w http.ResponseWriter, r *http.Request) {
	var q struct {
		Action string `json:"action"`
		IDs    []int  `json:"ids"`
	}
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	switch q.Action {
	case "repondre":
		if err := a.lancerReponses(q.IDs); err != nil {
			fail(w, 409, err)
			return
		}
		ok(w, nil)
		return
	case "enrichir", "rediger", "preparer":
		// on ne réécrit jamais un prospect déjà contacté ou désinscrit
		a.st.mu.Lock()
		var ids []int
		for _, id := range q.IDs {
			if p := a.st.findLocked(id); p != nil {
				switch p.Statut {
				case StEnvoye, StRelance, StRepondu, StDesinscrit:
				default:
					ids = append(ids, id)
				}
			}
		}
		a.st.mu.Unlock()
		if len(ids) == 0 {
			fail(w, 400, fmt.Errorf("aucun prospect à préparer (ceux déjà contactés ne sont pas réécrits)"))
			return
		}
		if err := a.lancerJob(q.Action, ids); err != nil {
			fail(w, 409, err)
			return
		}
		ok(w, nil)
		return
	}
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	ids := map[int]bool{}
	for _, id := range q.IDs {
		ids[id] = true
	}
	var garde []*Prospect
	for _, p := range a.st.D.Prospects {
		if !ids[p.ID] {
			garde = append(garde, p)
			continue
		}
		switch q.Action {
		case "approuver":
			if p.Statut == StPret || p.Statut == StRejete || p.Statut == StErreur || p.Statut == StNouveau {
				if p.Objet != "" && p.Corps != "" {
					p.Statut = StApprouve
				}
			}
		case "rejeter":
			if p.Statut != StEnvoye && p.Statut != StRelance {
				p.Statut = StRejete
			}
		case "remettre":
			if p.Statut == StApprouve || p.Statut == StRejete || p.Statut == StErreur {
				p.Statut = StPret
				if p.Objet == "" {
					p.Statut = StNouveau
				}
				p.Erreur = ""
			}
		case "desinscrire":
			p.Statut = StDesinscrit
			a.st.blockLocked(p.Email)
		case "repondu":
			p.Statut = StRepondu
		case "supprimer":
			continue
		}
		garde = append(garde, p)
	}
	a.st.D.Prospects = garde
	_ = a.st.saveLocked()
	ok(w, nil)
}

func (a *App) lancerJob(nom string, ids []int) error {
	a.jobMu.Lock()
	if a.job.EnCours {
		a.jobMu.Unlock()
		return fmt.Errorf("une tâche est déjà en cours : %s", a.job.Nom)
	}
	a.job = Job{Nom: nom, Total: len(ids), EnCours: true}
	a.jobMu.Unlock()
	go func() {
		var derniere error
		for _, id := range ids {
			a.st.mu.Lock()
			p := a.st.findLocked(id)
			var cp Prospect
			if p != nil {
				cp = *p
			}
			cfg := a.st.D.Config
			a.st.mu.Unlock()
			if p == nil {
				continue
			}
			if nom == "enrichir" || nom == "preparer" {
				Enrichir(&cp)
			}
			var red Redaction
			var err error
			if nom == "rediger" || nom == "preparer" {
				red, err = Rediger(&cfg, &cp)
			}
			a.st.mu.Lock()
			if p := a.st.findLocked(id); p != nil {
				if nom != "rediger" {
					p.SiteWeb, p.Extrait, p.Email, p.EmailEtat = cp.SiteWeb, cp.Extrait, cp.Email, cp.EmailEtat
				}
				if nom != "enrichir" {
					if err != nil {
						p.Erreur = err.Error()
						derniere = err
					} else {
						p.Score, p.Note, p.Objet, p.Corps = red.Score, red.Note, red.Objet, red.Corps
						p.RelanceObjet, p.RelanceCorps = red.RelanceObjet, red.RelanceCorps
						p.Erreur = ""
						if p.Statut == StNouveau || p.Statut == StRejete || p.Statut == StErreur {
							p.Statut = StPret
						}
					}
				}
				_ = a.st.saveLocked()
			}
			a.st.mu.Unlock()
			a.jobMu.Lock()
			a.job.Fait++
			if derniere != nil {
				a.job.Erreur = derniere.Error()
			}
			a.jobMu.Unlock()
			if derniere != nil && errors.Is(derniere, errIA) {
				break // inutile d'insister sur les suivants
			}
		}
		a.jobMu.Lock()
		a.job.EnCours = false
		a.jobMu.Unlock()
		a.st.Log(fmt.Sprintf("Tâche « %s » terminée", nom))
	}()
	return nil
}

func (a *App) lancer(w http.ResponseWriter, r *http.Request) {
	a.st.mu.Lock()
	cfg := a.st.D.Config
	n := 0
	for _, p := range a.st.D.Prospects {
		if p.Statut == StApprouve {
			n++
		}
	}
	a.st.mu.Unlock()
	if len(toutesBoites(&cfg)) == 0 {
		fail(w, 400, fmt.Errorf("renseigner d'abord la boîte d'envoi dans Réglages"))
		return
	}
	if cfg.NomAgence == "" || cfg.Adresse == "" {
		fail(w, 400, fmt.Errorf("renseigner le nom de l'agence et l'adresse postale (obligatoires dans chaque email)"))
		return
	}
	if !cfg.EnvoiAutorise {
		fail(w, 400, fmt.Errorf("l'envoi est coupé : cocher « Autoriser l'envoi » dans Réglages une fois le feu vert donné"))
		return
	}
	a.camp.Demarrer()
	ok(w, map[string]int{"approuves": n})
}

func (a *App) tester(w http.ResponseWriter, r *http.Request) {
	var q struct {
		Quoi string `json:"quoi"`
		A    string `json:"a"`
	}
	if err := decode(r, &q); err != nil {
		fail(w, 400, err)
		return
	}
	a.st.mu.Lock()
	cfg := a.st.D.Config
	a.st.mu.Unlock()
	var err error
	msg := "OK"
	switch q.Quoi {
	case "ia":
		var out string
		out, err = iaChat(&cfg, "Réponds en JSON.", `Rends {"ok": true}`)
		if err == nil {
			msg = nomIA(&cfg) + " répond : " + strings.TrimSpace(out)
		}
	case "smtp":
		var oks, kos []string
		for _, b := range toutesBoites(&cfg) {
			if e := TesterSMTP(&b); e != nil {
				kos = append(kos, b.De+" : "+e.Error())
			} else {
				oks = append(oks, b.De)
			}
		}
		if len(kos) > 0 {
			err = fmt.Errorf("%s", strings.Join(kos, " · "))
		} else if len(oks) == 0 {
			err = fmt.Errorf("aucune boîte d'envoi renseignée")
		} else {
			msg = fmt.Sprintf("%d boîte(s) acceptée(s) : %s", len(oks), strings.Join(oks, ", "))
		}
	case "email":
		if q.A == "" {
			q.A = cfg.De
		}
		p := &Prospect{Pays: "FR", Source: "test"}
		n := 0
		for _, b := range toutesBoites(&cfg) { // un email depuis chaque boîte, pour les vérifier toutes
			if e := func() error {
				_, e := Envoyer(&b, Email{A: q.A, Objet: "Test depuis " + b.De, Corps: "Ceci est un test.\n\n" + signature(&b) + "\n\n" + PiedDePage(&b, p)})
				return e
			}(); e != nil {
				err = fmt.Errorf("%s : %v", b.De, e)
				break
			}
			n++
		}
		if err == nil {
			msg = fmt.Sprintf("%d email(s) de test envoyé(s) à %s", n, q.A)
		}
	case "imap":
		var n int
		n, err = a.camp.LireReponses()
		if err == nil {
			msg = fmt.Sprintf("Boîte lue : %d prospect(s) mis à jour", n)
		}
	default:
		err = fmt.Errorf("test inconnu")
	}
	if err != nil {
		fail(w, 502, err)
		return
	}
	ok(w, map[string]string{"message": msg})
}

func (a *App) exporter(w http.ResponseWriter, r *http.Request) {
	a.st.mu.Lock()
	defer a.st.mu.Unlock()
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="prospects.csv"`)
	w.Write([]byte("\ufeff"))
	esc := func(s string) string { return `"` + strings.ReplaceAll(s, `"`, `""`) + `"` }
	fmt.Fprintln(w, "entreprise;pays;ville;secteur;site;contact;fonction;email;score;statut;note;objet;corps")
	for _, p := range a.st.D.Prospects {
		fmt.Fprintln(w, strings.Join([]string{esc(p.Entreprise), p.Pays, esc(p.Ville), esc(p.Secteur), esc(p.SiteWeb),
			esc(p.Contact), esc(p.Fonction), esc(p.Email), fmt.Sprint(p.Score), p.Statut, esc(p.Note), esc(p.Objet), esc(p.Corps)}, ";"))
	}
}
