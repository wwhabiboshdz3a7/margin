package main

import (
	"fmt"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// Export Sellbird enrichi des mails déjà écrits (ce que prépare Ibrahim pour l'Irlande).
const csvSellbird = `email,first_name,last_name,company_name,title,website,industry,personalization,email_status,score,status,subject,body,country
siobhan@harbourlogistics.ie,Siobhan,Kelly,Harbour Logistics,Operations Director,harbourlogistics.ie,Logistics,Runs 40 trucks; no online tracking,verified,0.82,approved,Tracking for your fleet,"Hi Siobhan,\n\nQuick idea for Harbour Logistics.\n\nAmine\nTramontana\n\nIf you'd rather not hear from us, reply STOP.",Ireland
liam@harbourlogistics.ie,Liam,Byrne,Harbour Logistics,CEO,harbourlogistics.ie,Logistics,,verified,75,draft,Same company,"Hi Liam, ...",Ireland
guess@corkfoods.ie,,,Cork Foods,,corkfoods.ie,Food,,guess,60,approved,Hello,Hello there,Ireland
gone@dublinbank.ie,,,Dublin Bank,,,,,verified,90,opted_out,,,Ireland
sent@galwaytech.ie,,,Galway Tech,,,,,verified,70,contacted,Hi,"Hi, already sent by Sellbird",Ireland
`

func TestImportSellbirdAvecMails(t *testing.T) {
	res, err := ImporterCSV(csvSellbird, "IE")
	if err != nil {
		t.Fatal(err)
	}
	ps := res.Prospects
	if len(ps) != 5 {
		t.Fatalf("5 prospects attendus, %d", len(ps))
	}
	p := ps[0]
	if p.Entreprise != "Harbour Logistics" || p.Contact != "Siobhan Kelly" || p.Pays != "IE" || p.Score != 82 ||
		p.Statut != StApprouve || p.EmailEtat != "ok" || !p.PiedInclus || p.Source != "Sellbird" ||
		!strings.Contains(p.Corps, "\n\nQuick idea") || p.Note != "Runs 40 trucks; no online tracking" {
		t.Errorf("ligne 1 mal lue : %+v", p)
	}
	if ps[1].Statut != StPret || ps[1].PiedInclus {
		t.Errorf("brouillon : à relire, et sans pied : %+v", ps[1])
	}
	if ps[2].EmailEtat != "devine" {
		t.Errorf("adresse devinée : %s", ps[2].EmailEtat)
	}
	if ps[3].Statut != StDesinscrit || len(res.ListeNoire) != 1 || res.ListeNoire[0] != "gone@dublinbank.ie" {
		t.Errorf("désinscrit mal repris : %s %v", ps[3].Statut, res.ListeNoire)
	}
	if ps[4].Statut != StEnvoye {
		t.Errorf("déjà contacté par Sellbird : %s", ps[4].Statut)
	}

	// deux personnes de la même entreprise sont gardées, un même email non
	st, _ := OpenStore(t.TempDir())
	st.mu.Lock()
	n := 0
	for _, p := range ps {
		if st.addLocked(p) {
			n++
		}
	}
	if st.addLocked(&Prospect{Entreprise: "Autre nom", Email: "SIOBHAN@harbourlogistics.ie"}) {
		t.Error("même email ajouté deux fois")
	}
	st.mu.Unlock()
	if n != 5 {
		t.Errorf("5 ajouts attendus, %d", n)
	}

	cfg := cfgTest()
	if ok, why := PeutEnvoyer(&cfg, ps[0], false); !ok {
		t.Errorf("Irlande B2B doit pouvoir partir : %s", why)
	}
	if ok, _ := PeutEnvoyer(&cfg, ps[2], false); ok {
		t.Error("une adresse devinée ne doit pas partir")
	}
	// pied déjà présent : on n'en ajoute pas un second ; sinon, pied en anglais pour l'Irlande
	if got := corpsFinal(&cfg, ps[0], ps[0].Corps); got != ps[0].Corps {
		t.Errorf("pied ajouté en double :\n%s", got)
	}
	if got := corpsFinal(&cfg, ps[1], ps[1].Corps); !strings.Contains(got, `reply "STOP"`) {
		t.Errorf("pied anglais attendu :\n%s", got)
	}
}

func TestImportListeNeJamaisEcrire(t *testing.T) {
	res, err := ImporterCSV("kind,value,reason,source,added_at\nemail,A@x.ie,asked,reply,2026\ndomain,competitor.ie,,manual,\n", "IE")
	if err != nil {
		t.Fatal(err)
	}
	if len(res.Prospects) != 0 || len(res.ListeNoire) != 2 || res.ListeNoire[0] != "a@x.ie" || res.ListeNoire[1] != "@competitor.ie" {
		t.Errorf("liste noire mal lue : %v", res.ListeNoire)
	}
}

func TestEnvoiCoupeParDefaut(t *testing.T) {
	if defaultConfig().EnvoiAutorise {
		t.Fatal("l'envoi doit être coupé par défaut")
	}
	if c := defaultConfig(); c.NomAgence != "Tramontana" || c.Expediteur != "Amine" {
		t.Errorf("expéditeur par défaut : %s, %s", c.Expediteur, c.NomAgence)
	}
	st, _ := OpenStore(t.TempDir())
	app := &App{st: st, camp: &Campagne{st: st, enPanne: map[string]bool{}}}
	srv := httptest.NewServer(app.routes())
	defer srv.Close()
	cfg := cfgTest()
	cfg.SMTPHote = "127.0.0.1"
	post(t, srv, "/api/reglages", cfg)
	res, _ := srv.Client().Post(srv.URL+"/api/envoi/lancer", "application/json", strings.NewReader("{}"))
	if res.StatusCode != 400 || app.camp.Active() {
		t.Errorf("lancer doit être refusé tant que l'envoi n'est pas autorisé (HTTP %d)", res.StatusCode)
	}
	res, _ = srv.Client().Post(srv.URL+"/api/repondre", "application/json", strings.NewReader(`{"id":1,"texte":"x"}`))
	if res.StatusCode == 200 {
		t.Error("répondre doit être refusé tant que l'envoi n'est pas autorisé")
	}
}

func TestUnSeulMailParEntrepriseEtParJour(t *testing.T) {
	st, _ := OpenStore(t.TempDir())
	c := &Campagne{st: st, enPanne: map[string]bool{}}
	st.D.Config = cfgTest()
	st.D.Config.SMTPHote = "127.0.0.1"
	now := time.Date(2027, 1, 5, 10, 0, 0, 0, fuseau("IE"))
	for i, e := range []string{"a@harbour.ie", "b@harbour.ie", "c@gmail.com", "d@gmail.com"} {
		st.addLocked(&Prospect{Entreprise: fmt.Sprint("E", i), Pays: "IE", Email: e, EmailEtat: "ok", Objet: "o", Corps: "c", Statut: StApprouve, Score: 90 - i})
	}
	envoyes := []string{}
	for i := 0; i < 5; i++ {
		t2, _ := c.prochaineTache(now)
		if t2 == nil {
			break
		}
		envoyes = append(envoyes, t2.p.Email)
		t2.p.Statut, t2.p.EnvoyeLe, t2.p.MessageID = StEnvoye, now, "<x>"
	}
	if strings.Join(envoyes, ",") != "a@harbour.ie,c@gmail.com,d@gmail.com" {
		t.Errorf("un seul mail par domaine d'entreprise et par jour (les webmails ne comptent pas) : %v", envoyes)
	}
	if t2, _ := c.prochaineTache(now.AddDate(0, 0, 1)); t2 == nil || t2.p.Email != "b@harbour.ie" {
		t.Error("le collègue doit partir le lendemain")
	}
}

func TestPasDeRelanceDUnMailEnvoyeAilleurs(t *testing.T) {
	st, _ := OpenStore(t.TempDir())
	c := &Campagne{st: st, enPanne: map[string]bool{}}
	st.D.Config = cfgTest()
	st.D.Config.SMTPHote = "127.0.0.1"
	st.addLocked(&Prospect{Entreprise: "X", Pays: "IE", Email: "x@x.ie", EmailEtat: "ok", Objet: "o", Corps: "c", RelanceCorps: "r", Statut: StEnvoye})
	if t2, _ := c.prochaineTache(time.Date(2027, 1, 5, 10, 0, 0, 0, fuseau("IE"))); t2 != nil {
		t.Error("pas de relance d'ici pour un mail envoyé par Sellbird")
	}
}

func TestTexteReponse(t *testing.T) {
	m := MessageRecu{Texte: "--b1\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\nYes, let's talk on Tuesday. Caf=C3=A9 ?\r\n\r\nOn Mon, Amine wrote:\r\n> Hi\r\n--b1\r\nContent-Type: text/html\r\n\r\n<p>Yes</p>\r\n--b1--\r\n"}
	if got := texteReponse(m); got != "Yes, let's talk on Tuesday. Café ?" {
		t.Errorf("réponse mal extraite : %q", got)
	}
}
