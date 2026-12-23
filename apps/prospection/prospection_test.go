package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"
)

func TestImporterCSVExcelFrancais(t *testing.T) {
	csv := "\ufeffSociété;Pays;Email;Consentement;Preuve\nAcme;Espagne;info@acme.es;oui;salon 2026\nBeta;;contact@beta.fr;;\n;;;\n"
	res, err := ImporterCSV(csv, "FR")
	if err != nil {
		t.Fatal(err)
	}
	ps := res.Prospects
	if len(ps) != 2 {
		t.Fatalf("2 lignes attendues, %d", len(ps))
	}
	if ps[0].Pays != "ES" || !ps[0].Consentement || ps[0].PreuveConsentement != "salon 2026" {
		t.Errorf("ligne 1 mal lue : %+v", ps[0])
	}
	if ps[1].Pays != "FR" || ps[1].Consentement {
		t.Errorf("ligne 2 mal lue : %+v", ps[1])
	}
}

func TestChoisirEmail(t *testing.T) {
	got := ChoisirEmail([]string{"logo@2x.png", "rgpd@acme.fr", "jobs@acme.fr", "jean@gmail.com", "contact@acme.fr", "info@autre.com"}, "acme.fr")
	if got != "contact@acme.fr" {
		t.Errorf("contact@acme.fr attendu, %q", got)
	}
	if ChoisirEmail([]string{"dpo@x.fr", "noreply@x.fr"}, "x.fr") != "" {
		t.Error("les adresses RGPD/no-reply doivent être écartées")
	}
}

func TestEmailsDansHTML(t *testing.T) {
	got := emailsDans(`<a href="mailto:contact&#64;acme.fr">écrire</a> ventes [at] acme.fr`)
	if len(got) == 0 || got[0] != "contact@acme.fr" {
		t.Errorf("email masqué non retrouvé : %v", got)
	}
}

func TestSlugs(t *testing.T) {
	got := slugs("Airbus Opérations S.A.S.")
	if got[0] != "airbus-operations" || got[1] != "airbusoperations" || got[2] != "airbus" {
		t.Errorf("slugs : %v", got)
	}
}

func cfgTest() Config {
	c := defaultConfig()
	c.NomAgence, c.Adresse, c.De, c.Expediteur = "Atelier", "1 rue X, 31000 Toulouse", "youssef@atelier-ia.fr", "Youssef"
	return c
}

func TestConsentementEspagneItalie(t *testing.T) {
	cfg := cfgTest()
	p := &Prospect{Pays: "ES", Email: "info@x.es", EmailEtat: "ok", Objet: "o", Corps: "c"}
	if ok, why := PeutEnvoyer(&cfg, p, false); ok || !strings.Contains(why, "consentement") {
		t.Errorf("ES sans consentement doit être bloqué : %v %s", ok, why)
	}
	p.Consentement = true
	if ok, why := PeutEnvoyer(&cfg, p, false); !ok {
		t.Errorf("ES avec consentement doit partir : %s", why)
	}
	p.Pays = "IT"
	p.Consentement = false
	if ok, _ := PeutEnvoyer(&cfg, p, false); ok {
		t.Error("IT sans consentement doit être bloqué")
	}
	p.Pays = "FR"
	if ok, why := PeutEnvoyer(&cfg, p, false); !ok {
		t.Errorf("FR B2B doit partir : %s", why)
	}
	if ok, _ := PeutEnvoyer(&cfg, p, true); ok {
		t.Error("adresse en liste noire doit être bloquée")
	}
	cfg.Adresse = ""
	if ok, _ := PeutEnvoyer(&cfg, p, false); ok {
		t.Error("sans adresse postale, rien ne doit partir")
	}
}

func TestPiedDePageParLangue(t *testing.T) {
	cfg := cfgTest()
	for pays, mot := range map[string]string{"FR": "STOP", "ES": "BAJA", "IT": "CANCELLA", "PT": "REMOVER"} {
		pied := PiedDePage(&cfg, &Prospect{Pays: pays, Source: "OpenStreetMap"})
		if !strings.Contains(pied, mot) || !strings.Contains(pied, cfg.Adresse) || !strings.Contains(pied, "OpenStreetMap") {
			t.Errorf("%s : pied incomplet : %s", pays, pied)
		}
	}
}

func TestConstruireMessage(t *testing.T) {
	cfg := cfgTest()
	m := string(ConstruireMessage(&cfg, Email{A: "a@b.fr", Objet: "Idée pour vos équipes", Corps: "Bonjour,\nça va ?", InReplyTo: "<x@y>"}, "<id@atelier-ia.fr>", time.Now()))
	for _, want := range []string{"List-Unsubscribe: <mailto:youssef@atelier-ia.fr?subject=STOP>", "Subject: =?utf-8?q?", "In-Reply-To: <x@y>", "Message-ID: <id@atelier-ia.fr>", "From: \"Youssef\" <youssef@atelier-ia.fr>"} {
		if !strings.Contains(m, want) {
			t.Errorf("en-tête manquant %q dans\n%s", want, m)
		}
	}
}

func TestParseRedaction(t *testing.T) {
	r, err := parseRedaction("<think>hmm</think>```json\n{\"score\":\"85\",\"note\":\"n\",\"objet\":\"o\",\"corps\":\"c\"}\n```")
	if err != nil || r.Score != 85 || r.Objet != "o" {
		t.Errorf("%+v %v", r, err)
	}
	if _, err := parseRedaction(`{"score":10}`); err == nil {
		t.Error("une réponse sans email doit être refusée")
	}
}

func TestAnalyserMessage(t *testing.T) {
	cas := map[string]MessageRecu{
		"desinscrit": {De: "a@b.fr", Objet: "Re: idée", Texte: "Merci de me retirer, stop.\n\nLe 3 janv. vous avez écrit :\n> ..."},
		"repondu":    {De: "a@b.fr", Objet: "Re: idée", Texte: "Oui, appelons-nous mardi.\n\nLe 3 janv. vous avez écrit :\n> Pour ne plus recevoir, répondez STOP"},
		"auto":       {De: "a@b.fr", Objet: "Réponse automatique : absent", Texte: "Je suis absent"},
		"rebond":     {De: "mailer-daemon@googlemail.com", Objet: "Delivery Status", Texte: "a@b.fr not found"},
	}
	for want, m := range cas {
		if got := analyserMessage(m); got != want {
			t.Errorf("%s attendu, %s obtenu", want, got)
		}
	}
	if analyserMessage(MessageRecu{De: "x@y.es", Objet: "Re: hola", Texte: "Por favor, darme de baja."}) != "desinscrit" {
		t.Error("« darme de baja » doit désinscrire")
	}
}

// ---------- faux serveurs ----------

type fauxSMTP struct {
	ln   net.Listener
	mu   sync.Mutex
	msgs []string
	rcpt []string
}

func nouveauFauxSMTP(t *testing.T) *fauxSMTP {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	f := &fauxSMTP{ln: ln}
	go func() {
		for {
			c, err := ln.Accept()
			if err != nil {
				return
			}
			go f.serve(c)
		}
	}()
	t.Cleanup(func() { ln.Close() })
	return f
}

func (f *fauxSMTP) serve(c net.Conn) {
	defer c.Close()
	r := bufio.NewReader(c)
	fmt.Fprint(c, "220 faux\r\n")
	for {
		l, err := r.ReadString('\n')
		if err != nil {
			return
		}
		cmd := strings.ToUpper(strings.TrimSpace(l))
		switch {
		case strings.HasPrefix(cmd, "EHLO"):
			fmt.Fprint(c, "250-faux\r\n250 AUTH PLAIN LOGIN\r\n")
		case strings.HasPrefix(cmd, "AUTH"):
			fmt.Fprint(c, "235 ok\r\n")
		case strings.HasPrefix(cmd, "MAIL"):
			fmt.Fprint(c, "250 ok\r\n")
		case strings.HasPrefix(cmd, "RCPT"):
			f.mu.Lock()
			f.rcpt = append(f.rcpt, strings.TrimSpace(l))
			f.mu.Unlock()
			fmt.Fprint(c, "250 ok\r\n")
		case cmd == "DATA":
			fmt.Fprint(c, "354 go\r\n")
			var b strings.Builder
			for {
				dl, err := r.ReadString('\n')
				if err != nil {
					return
				}
				if dl == ".\r\n" {
					break
				}
				b.WriteString(dl)
			}
			f.mu.Lock()
			f.msgs = append(f.msgs, b.String())
			f.mu.Unlock()
			fmt.Fprint(c, "250 queued\r\n")
		case cmd == "QUIT":
			fmt.Fprint(c, "221 bye\r\n")
			return
		default:
			fmt.Fprint(c, "250 ok\r\n")
		}
	}
}

func fauxIMAP(t *testing.T, msgs []MessageRecu) int {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ln.Close() })
	go func() {
		for {
			c, err := ln.Accept()
			if err != nil {
				return
			}
			go func(c net.Conn) {
				defer c.Close()
				r := bufio.NewReader(c)
				fmt.Fprint(c, "* OK faux IMAP\r\n")
				for {
					l, err := r.ReadString('\n')
					if err != nil {
						return
					}
					f := strings.Fields(l)
					tag, cmd := f[0], strings.ToUpper(f[1])
					switch cmd {
					case "SEARCH":
						var ids []string
						for i := range msgs {
							ids = append(ids, strconv.Itoa(i+1))
						}
						fmt.Fprintf(c, "* SEARCH %s\r\n", strings.Join(ids, " "))
					case "FETCH":
						i, _ := strconv.Atoi(f[2])
						m := msgs[i-1]
						h := fmt.Sprintf("From: Client <%s>\r\nSubject: %s\r\n\r\n", m.De, m.Objet)
						fmt.Fprintf(c, "* %d FETCH (BODY[HEADER.FIELDS (FROM SUBJECT)] {%d}\r\n%s BODY[TEXT]<0> {%d}\r\n%s)\r\n", i, len(h), h, len(m.Texte), m.Texte)
					case "LOGOUT":
						fmt.Fprint(c, "* BYE\r\n")
						fmt.Fprintf(c, "%s OK\r\n", tag)
						return
					}
					fmt.Fprintf(c, "%s OK fait\r\n", tag)
				}
			}(c)
		}
	}()
	return ln.Addr().(*net.TCPAddr).Port
}

func post(t *testing.T, srv *httptest.Server, path string, body any) map[string]any {
	t.Helper()
	b, _ := json.Marshal(body)
	res, err := http.Post(srv.URL+path, "application/json", bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out map[string]any
	_ = json.NewDecoder(res.Body).Decode(&out)
	if res.StatusCode != 200 {
		t.Fatalf("%s : HTTP %d %v", path, res.StatusCode, out)
	}
	return out
}

// Parcours complet : recherche France, préparation par l'IA, relecture, envoi, réponse STOP.
func TestParcoursComplet(t *testing.T) {
	// faux annuaire des entreprises
	fr := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("departement") != "31" || r.URL.Query().Get("categorie_entreprise") != "GE,ETI" {
			t.Errorf("requête annuaire inattendue : %s", r.URL)
		}
		fmt.Fprint(w, `{"results":[{"siren":"383474814","nom_complet":"AIRBUS (AIRBUS)","nom_raison_sociale":"AIRBUS","activite_principale":"30.30Z","tranche_effectif_salarie":"53","categorie_entreprise":"GE","siege":{"libelle_commune":"BLAGNAC","code_postal":"31700"},"dirigeants":[{"nom":"DUPONT","prenoms":"JEAN MARIE","qualite":"Directeur général","type_dirigeant":"personne physique"}]}],"total_pages":1}`)
	}))
	defer fr.Close()
	frAPI = fr.URL

	// faux site de l'entreprise
	site := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `<html><title>Airbus</title><body>Avions. <a href="mailto:contact@airbus-test.fr">contact</a></body></html>`)
	}))
	defer site.Close()

	// faux Ollama
	var prompts []string
	var pmu sync.Mutex
	ol := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Model    string      `json:"model"`
			Messages []ollamaMsg `json:"messages"`
		}
		_ = json.NewDecoder(r.Body).Decode(&req)
		pmu.Lock()
		prompts = append(prompts, req.Messages[1].Content)
		pmu.Unlock()
		content, _ := json.Marshal(map[string]any{"score": 82, "note": "Gros volume de documentation technique.", "objet": "Assistant IA pour vos manuels",
			"corps": "Bonjour Monsieur Dupont,\nUne idée…\nYoussef", "relance_objet": "Re: Assistant IA", "relance_corps": "Je me permets de revenir vers vous.\nYoussef"})
		json.NewEncoder(w).Encode(map[string]any{"message": map[string]string{"role": "assistant", "content": string(content)}})
	}))
	defer ol.Close()

	smtpSrv := nouveauFauxSMTP(t)
	smtpPort := smtpSrv.ln.Addr().(*net.TCPAddr).Port

	st, err := OpenStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	app := &App{st: st, camp: &Campagne{st: st}}
	srv := httptest.NewServer(app.routes())
	defer srv.Close()

	cfg := cfgTest()
	cfg.OllamaURL, cfg.SMTPHote, cfg.SMTPPort, cfg.SMTPUtil, cfg.SMTPMotDePasse = ol.URL, "127.0.0.1", smtpPort, "youssef", "secret"
	cfg.DelaiSec = 30
	post(t, srv, "/api/reglages", cfg)

	out := post(t, srv, "/api/chercher/fr", RechercheFR{Departements: []string{"31"}, Categories: []string{"GE", "ETI"}, Pages: 1})
	if out["ajoutes"].(float64) != 1 {
		t.Fatalf("1 prospect attendu : %v", out)
	}
	// une deuxième recherche ne crée pas de doublon
	if out := post(t, srv, "/api/chercher/fr", RechercheFR{Departements: []string{"31"}, Categories: []string{"GE", "ETI"}}); out["ajoutes"].(float64) != 0 {
		t.Fatal("doublon créé")
	}
	st.mu.Lock()
	p := st.D.Prospects[0]
	if p.Contact != "Jean Dupont" || p.Taille != "10 000 salariés et plus · GE" {
		t.Errorf("prospect mal lu : %+v", p)
	}
	p.SiteWeb = site.URL // pas de vrai DNS dans les tests
	st.mu.Unlock()

	post(t, srv, "/api/action", map[string]any{"action": "preparer", "ids": []int{p.ID}})
	for i := 0; i < 100; i++ {
		app.jobMu.Lock()
		running := app.job.EnCours
		app.jobMu.Unlock()
		if !running {
			break
		}
		time.Sleep(50 * time.Millisecond)
	}
	st.mu.Lock()
	if p.Statut != StPret || p.Score != 82 || p.Email != "contact@airbus-test.fr" {
		t.Fatalf("préparation incomplète : statut=%s score=%d email=%s err=%s", p.Statut, p.Score, p.Email, p.Erreur)
	}
	p.EmailEtat = "ok" // domaine .example sans MX dans les tests
	st.mu.Unlock()
	if !strings.Contains(prompts[0], "Avions.") || !strings.Contains(prompts[0], "Jean Dupont") {
		t.Errorf("le prompt doit contenir le site et le contact : %s", prompts[0])
	}

	// un prospect espagnol sans consentement, approuvé lui aussi, ne doit pas partir
	st.mu.Lock()
	st.addLocked(&Prospect{Entreprise: "Iberia Tech", Pays: "ES", Email: "info@iberia.example", EmailEtat: "ok", Objet: "Hola", Corps: "Hola", Statut: StApprouve, Score: 99})
	st.mu.Unlock()

	post(t, srv, "/api/action", map[string]any{"action": "approuver", "ids": []int{p.ID}})

	// envoi un mardi à 10 h
	horloge = func() time.Time { return time.Date(2027, 1, 5, 10, 0, 0, 0, fuseau("FR")) }
	defer func() { horloge = time.Now }()
	c := app.camp
	st.mu.Lock()
	tache, why := c.prochaineTache(horloge())
	st.mu.Unlock()
	if tache == nil || tache.p.ID != p.ID {
		t.Fatalf("le prospect français devait partir, pas l'espagnol (%s)", why)
	}
	id, err := Envoyer(tache.boite, tache.email)
	if err != nil {
		t.Fatal(err)
	}
	st.mu.Lock()
	p.Statut, p.EnvoyeLe, p.MessageID = StEnvoye, horloge(), id
	tache, _ = c.prochaineTache(horloge())
	st.mu.Unlock()
	if tache != nil {
		t.Fatalf("plus rien ne doit partir (espagnol sans consentement), %s choisi", tache.p.Entreprise)
	}
	smtpSrv.mu.Lock()
	msg := smtpSrv.msgs[0]
	smtpSrv.mu.Unlock()
	for _, want := range []string{"To: contact@airbus-test.fr", "List-Unsubscribe", "r=C3=A9pondez simplement =C2=AB STOP =C2=BB", "1 rue X"} {
		if !strings.Contains(msg, want) {
			t.Errorf("%q manquant dans l'email envoyé :\n%s", want, msg)
		}
	}

	// samedi : rien ne part
	st.mu.Lock()
	p.Statut = StApprouve
	if tache, why := c.prochaineTache(time.Date(2027, 1, 9, 10, 0, 0, 0, fuseau("FR"))); tache != nil || why != "hors heures de bureau" {
		t.Errorf("samedi : rien ne doit partir (%v)", why)
	}
	// limite du jour
	st.D.EnvoisJour[cleJour(horloge(), st.D.Config.De)] = st.D.Config.LimiteJour
	if tache, why := c.prochaineTache(horloge()); tache != nil || why != "limite du jour atteinte" {
		t.Errorf("limite du jour ignorée (%v)", why)
	}
	st.D.EnvoisJour = map[string]int{}
	// relance due une semaine plus tard (mardi)
	p.Statut = StEnvoye
	tache, _ = c.prochaineTache(horloge().Add(7 * 24 * time.Hour))
	st.mu.Unlock()
	if tache == nil || !tache.relance || tache.email.InReplyTo != id {
		t.Fatalf("relance attendue : %+v", tache)
	}

	// la réponse « STOP » désinscrit et bloque la relance
	port := fauxIMAP(t, []MessageRecu{{De: "contact@airbus-test.fr", Objet: "Re: Assistant IA", Texte: "STOP merci\r\n"}})
	imapSansTLS = true
	defer func() { imapSansTLS = false }()
	st.mu.Lock()
	st.D.Config.IMAPHote, st.D.Config.IMAPPort = "127.0.0.1", port
	st.mu.Unlock()
	n, err := c.LireReponses()
	if err != nil || n != 1 {
		t.Fatalf("lecture IMAP : %d %v", n, err)
	}
	st.mu.Lock()
	defer st.mu.Unlock()
	if p.Statut != StDesinscrit || !st.blockedLocked("contact@airbus-test.fr") {
		t.Errorf("désinscription non prise en compte : %s", p.Statut)
	}
	if tache, _ := c.prochaineTache(horloge().Add(7 * 24 * time.Hour)); tache != nil {
		t.Error("aucune relance après une désinscription")
	}
}

func TestAPIRefuseAutreOrigine(t *testing.T) {
	st, _ := OpenStore(t.TempDir())
	app := &App{st: st, camp: &Campagne{st: st}}
	srv := httptest.NewServer(app.routes())
	defer srv.Close()
	req, _ := http.NewRequest("POST", srv.URL+"/api/envoi/lancer", strings.NewReader("{}"))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "https://site-malveillant.example")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	if res.StatusCode != 403 {
		t.Errorf("une autre origine doit être refusée, HTTP %d", res.StatusCode)
	}
}

func TestRotationDesBoites(t *testing.T) {
	st := &Store{D: Data{EnvoisJour: map[string]int{}}}
	st.D.Config = defaultConfig()
	st.D.Config.LimiteJour = 2
	st.D.Config.De, st.D.Config.SMTPHote = "contact@agence.fr", "smtp.agence.fr"
	st.D.Config.Boites = []Boite{{De: "Un@gmail.com", MotDePasse: "x"}, {De: "deux@gmail.com", MotDePasse: "y"}, {De: "sans-mdp@gmail.com"}}
	bs := toutesBoites(&st.D.Config)
	if len(bs) != 3 || bs[1].De != "un@gmail.com" || bs[1].SMTPHote != "smtp.gmail.com" || bs[1].IMAPHote != "imap.gmail.com" || bs[1].SMTPUtil != "un@gmail.com" {
		t.Fatalf("boîtes mal déduites : %+v", bs)
	}
	c := &Campagne{st: st, enPanne: map[string]bool{}}
	now := time.Date(2027, 1, 5, 10, 0, 0, 0, fuseau("FR"))
	vues := map[string]int{}
	for i := 0; i < 6; i++ { // 3 boîtes × 2 par jour, réparties à tour de rôle
		b := c.choisirBoite(now, "")
		if b == nil {
			t.Fatalf("boîte manquante au tour %d", i)
		}
		vues[b.De]++
		st.D.EnvoisJour[cleJour(now, b.De)]++
	}
	if len(vues) != 3 || vues["un@gmail.com"] != 2 {
		t.Errorf("rotation inégale : %v", vues)
	}
	if c.choisirBoite(now, "") != nil {
		t.Error("toutes les boîtes sont pleines : rien ne doit partir")
	}
	st.D.EnvoisJour = map[string]int{}
	if b := c.choisirBoite(now, "DEUX@gmail.com"); b == nil || b.De != "deux@gmail.com" {
		t.Error("la relance doit partir de la boîte du premier email")
	}
	c.enPanne["deux@gmail.com"] = true
	if c.choisirBoite(now, "deux@gmail.com") != nil {
		t.Error("une boîte en panne ne doit plus envoyer")
	}
}
