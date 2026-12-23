package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestAPICompatibleOpenAI(t *testing.T) {
	attenteAPI = time.Millisecond
	appels := 0
	api := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		appels++
		if r.URL.Path != "/v1/chat/completions" {
			t.Errorf("mauvais chemin : %s", r.URL.Path)
		}
		if r.Header.Get("Authorization") != "Bearer sk-bonne" {
			http.Error(w, "invalid key", 401)
			return
		}
		if appels == 1 { // saturée au premier essai : l'outil doit réessayer
			http.Error(w, "rate limited", 429)
			return
		}
		var req map[string]any
		_ = json.NewDecoder(r.Body).Decode(&req)
		if req["model"] != "qwen/test" || req["provider"] != nil {
			t.Errorf("requête inattendue : %v", req)
		}
		contenu, _ := json.Marshal(`{"score":70,"note":"n","objet":"Une idée","corps":"Bonjour"}`)
		fmt.Fprintf(w, `{"choices":[{"message":{"role":"assistant","content":%s}}]}`, contenu)
	}))
	defer api.Close()

	cfg := cfgTest()
	cfg.IA, cfg.APIURL, cfg.APICle, cfg.APIModele = IAAPI, api.URL+"/v1/", "sk-bonne", "qwen/test"
	red, err := Rediger(&cfg, &Prospect{Entreprise: "X", Pays: "FR"})
	if err != nil || red.Score != 70 || red.Objet != "Une idée" {
		t.Fatalf("rédaction : %+v %v", red, err)
	}

	for nom, change := range map[string]func(*Config){
		"clé refusée":   func(c *Config) { c.APICle = "sk-fausse" },
		"clé absente":   func(c *Config) { c.APICle = "" },
		"http en clair": func(c *Config) { c.APIURL = "http://exemple.fr/v1" },
	} {
		c := cfg
		change(&c)
		if _, err := iaChat(&c, "s", "u"); !errors.Is(err, errIA) {
			t.Errorf("%s : erreur errIA attendue, reçu %v", nom, err)
		} else if strings.Contains(err.Error(), "sk-") {
			t.Errorf("la clé apparaît dans l'erreur : %v", err)
		}
	}
}

func TestCleAPIMasquee(t *testing.T) {
	st, err := OpenStore(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer((&App{st: st, camp: &Campagne{st: st}}).routes())
	defer srv.Close()
	cfg := cfgTest()
	cfg.IA, cfg.APICle = IAAPI, "sk-secret-123"
	post(t, srv, "/api/reglages", cfg)

	res, err := http.Get(srv.URL + "/api/etat")
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var etat struct{ Config Config }
	if err := json.NewDecoder(res.Body).Decode(&etat); err != nil {
		t.Fatal(err)
	}
	if etat.Config.APICle != "••••••••" {
		t.Errorf("clé non masquée : %q", etat.Config.APICle)
	}
	post(t, srv, "/api/reglages", etat.Config) // renvoyée masquée : l'ancienne doit rester
	if st.D.Config.APICle != "sk-secret-123" || st.D.Config.IA != IAAPI {
		t.Errorf("clé perdue : %+v", st.D.Config)
	}
}
