package main

import (
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"
)

// Adresses des sources, remplaçables dans les tests.
var (
	frAPI       = "https://recherche-entreprises.api.gouv.fr/search"
	overpassAPI = "https://overpass-api.de/api/interpreter"
)

var httpClient = &http.Client{Timeout: 25 * time.Second}

const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Prospection-Agence/1.0"

func getJSON(u string, out any) error {
	req, _ := http.NewRequest("GET", u, nil)
	req.Header.Set("User-Agent", userAgent)
	req.Header.Set("Accept", "application/json")
	res, err := httpClient.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		b, _ := io.ReadAll(io.LimitReader(res.Body, 300))
		return fmt.Errorf("%s : HTTP %d %s", u, res.StatusCode, strings.TrimSpace(string(b)))
	}
	return json.NewDecoder(res.Body).Decode(out)
}

// ---------- France : API Recherche d'entreprises (gratuite, sans clé, données INSEE/RNE) ----------

var tranches = map[string]string{
	"21": "50 à 99 salariés", "22": "100 à 199 salariés", "31": "200 à 249 salariés",
	"32": "250 à 499 salariés", "41": "500 à 999 salariés", "42": "1 000 à 1 999 salariés",
	"51": "2 000 à 4 999 salariés", "52": "5 000 à 9 999 salariés", "53": "10 000 salariés et plus",
}

type RechercheFR struct {
	Departements []string `json:"departements"` // "31", "33"...
	Categories   []string `json:"categories"`   // GE, ETI, PME
	Section      string   `json:"section"`      // lettre NAF : C industrie, J information...
	Motcle       string   `json:"motcle"`
	Pages        int      `json:"pages"` // 25 résultats par page
}

type frResult struct {
	Results []struct {
		Siren      string `json:"siren"`
		NomComplet string `json:"nom_complet"`
		NomRaison  string `json:"nom_raison_sociale"`
		Activite   string `json:"activite_principale"`
		Tranche    string `json:"tranche_effectif_salarie"`
		Categorie  string `json:"categorie_entreprise"`
		Siege      struct {
			Commune    string `json:"libelle_commune"`
			CodePostal string `json:"code_postal"`
		} `json:"siege"`
		Dirigeants []struct {
			Nom     string `json:"nom"`
			Prenoms string `json:"prenoms"`
			Qualite string `json:"qualite"`
			Type    string `json:"type_dirigeant"`
		} `json:"dirigeants"`
	} `json:"results"`
	TotalPages int `json:"total_pages"`
}

func frURL(r RechercheFR, dep string, page int) string {
	q := url.Values{}
	q.Set("departement", dep)
	q.Set("etat_administratif", "A")
	q.Set("per_page", "25")
	q.Set("page", strconv.Itoa(page))
	if len(r.Categories) > 0 {
		q.Set("categorie_entreprise", strings.Join(r.Categories, ","))
	}
	if r.Section != "" {
		q.Set("section_activite_principale", r.Section)
	}
	if r.Motcle != "" {
		q.Set("q", r.Motcle)
	}
	return frAPI + "?" + q.Encode()
}

func ChercherFR(r RechercheFR) ([]*Prospect, error) {
	if r.Pages <= 0 {
		r.Pages = 1
	}
	var out []*Prospect
	for _, dep := range r.Departements {
		dep = strings.TrimSpace(dep)
		if dep == "" {
			continue
		}
		for page := 1; page <= r.Pages; page++ {
			var res frResult
			if err := getJSON(frURL(r, dep, page), &res); err != nil {
				return out, err
			}
			for _, e := range res.Results {
				p := &Prospect{
					Entreprise: firstNonEmpty(e.NomRaison, e.NomComplet),
					SIREN:      e.Siren, Pays: "FR",
					Ville:   strings.TrimSpace(e.Siege.CodePostal + " " + e.Siege.Commune),
					Secteur: "NAF " + e.Activite,
					Taille:  firstNonEmpty(tranches[e.Tranche], e.Categorie),
					Source:  "Annuaire des entreprises (recherche-entreprises.api.gouv.fr)",
				}
				if e.Categorie != "" && !strings.Contains(p.Taille, e.Categorie) {
					p.Taille += " · " + e.Categorie
				}
				for _, d := range e.Dirigeants {
					if d.Type == "personne physique" && d.Nom != "" {
						p.Contact = strings.TrimSpace(titleCase(firstWord(d.Prenoms)) + " " + titleCase(d.Nom))
						p.Fonction = d.Qualite
						break
					}
				}
				out = append(out, p)
			}
			if page >= res.TotalPages {
				break
			}
			time.Sleep(300 * time.Millisecond) // l'API accepte 7 requêtes/s
		}
	}
	return out, nil
}

// ---------- Espagne, Italie, Portugal... : OpenStreetMap (Overpass), entreprises avec site web ----------

type RechercheOSM struct {
	Ville string `json:"ville"`
	Pays  string `json:"pays"`
	Max   int    `json:"max"`
}

func overpassQuery(r RechercheOSM) string {
	max := r.Max
	if max <= 0 || max > 500 {
		max = 150
	}
	ville := strings.ReplaceAll(r.Ville, `"`, "")
	return fmt.Sprintf(`[out:json][timeout:90];
area["name"="%s"]["boundary"="administrative"]["admin_level"~"^(7|8)$"]->.a;
(nwr(area.a)["office"~"^(company|it|engineering|insurance|financial|logistics|research|telecommunication|energy_supplier)$"]["website"];
 nwr(area.a)["industrial"]["name"]["website"];
 nwr(area.a)["man_made"="works"]["name"]["website"];);
out tags %d;`, ville, max)
}

func ChercherOSM(r RechercheOSM) ([]*Prospect, error) {
	var res struct {
		Elements []struct {
			Tags map[string]string `json:"tags"`
		} `json:"elements"`
	}
	req, _ := http.NewRequest("POST", overpassAPI,
		strings.NewReader(url.Values{"data": {overpassQuery(r)}}.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", userAgent)
	cl := &http.Client{Timeout: 120 * time.Second}
	resp, err := cl.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, fmt.Errorf("OpenStreetMap : HTTP %d (réessayer dans une minute)", resp.StatusCode)
	}
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
		return nil, err
	}
	var out []*Prospect
	for _, e := range res.Elements {
		t := e.Tags
		if t["name"] == "" {
			continue
		}
		out = append(out, &Prospect{
			Entreprise: t["name"], Pays: strings.ToUpper(r.Pays), Ville: r.Ville,
			Secteur: firstNonEmpty(t["office"], t["industrial"], t["man_made"]),
			SiteWeb: firstNonEmpty(t["website"], t["contact:website"]),
			Email:   firstNonEmpty(t["email"], t["contact:email"]),
			Source:  "OpenStreetMap",
		})
	}
	return out, nil
}

// ---------- Import CSV (export LinkedIn, fichier acheté, liste faite à la main) ----------

var csvColonnes = map[string]string{
	"entreprise": "entreprise", "societe": "entreprise", "société": "entreprise", "company": "entreprise", "empresa": "entreprise", "azienda": "entreprise",
	"pays": "pays", "country": "pays",
	"ville": "ville", "city": "ville",
	"secteur": "secteur", "industry": "secteur",
	"site": "site", "site web": "site", "website": "site", "url": "site",
	"contact": "contact", "nom": "contact", "name": "contact",
	"fonction": "fonction", "poste": "fonction", "title": "fonction", "job title": "fonction",
	"email": "email", "e-mail": "email", "mail": "email",
	"consentement": "consentement", "consent": "consentement",
	"preuve": "preuve",
}

func ImporterCSV(text, paysDefaut string) ([]*Prospect, error) {
	text = strings.TrimPrefix(text, "\ufeff")
	first := strings.SplitN(text, "\n", 2)[0]
	r := csv.NewReader(strings.NewReader(text))
	if strings.Count(first, ";") > strings.Count(first, ",") {
		r.Comma = ';' // Excel en français
	}
	r.FieldsPerRecord = -1
	rows, err := r.ReadAll()
	if err != nil {
		return nil, err
	}
	if len(rows) < 2 {
		return nil, fmt.Errorf("le fichier n'a pas de lignes après l'en-tête")
	}
	idx := map[string]int{}
	for i, h := range rows[0] {
		if k, ok := csvColonnes[strings.ToLower(strings.TrimSpace(h))]; ok {
			idx[k] = i
		}
	}
	if _, ok := idx["entreprise"]; !ok {
		return nil, fmt.Errorf("colonne « entreprise » introuvable (en-têtes reconnus : entreprise, pays, ville, secteur, site, contact, fonction, email, consentement, preuve)")
	}
	get := func(row []string, k string) string {
		if i, ok := idx[k]; ok && i < len(row) {
			return strings.TrimSpace(row[i])
		}
		return ""
	}
	var out []*Prospect
	for _, row := range rows[1:] {
		if get(row, "entreprise") == "" {
			continue
		}
		c := strings.ToLower(get(row, "consentement"))
		p := &Prospect{
			Entreprise: get(row, "entreprise"), Pays: strings.ToUpper(firstNonEmpty(get(row, "pays"), paysDefaut, "FR")),
			Ville: get(row, "ville"), Secteur: get(row, "secteur"), SiteWeb: get(row, "site"),
			Contact: get(row, "contact"), Fonction: get(row, "fonction"), Email: get(row, "email"),
			Consentement:       c == "oui" || c == "yes" || c == "si" || c == "sí" || c == "sim" || c == "1" || c == "true",
			PreuveConsentement: get(row, "preuve"),
			Source:             "Import CSV",
		}
		if len(p.Pays) > 2 {
			p.Pays = codePays(p.Pays)
		}
		out = append(out, p)
	}
	return out, nil
}

func codePays(s string) string {
	switch strings.ToLower(s) {
	case "france":
		return "FR"
	case "espagne", "spain", "españa", "espana":
		return "ES"
	case "italie", "italy", "italia":
		return "IT"
	case "portugal":
		return "PT"
	case "belgique", "belgium":
		return "BE"
	case "andorre", "andorra":
		return "AD"
	}
	return strings.ToUpper(s)
}

func firstNonEmpty(v ...string) string {
	for _, s := range v {
		if strings.TrimSpace(s) != "" {
			return strings.TrimSpace(s)
		}
	}
	return ""
}

func firstWord(s string) string {
	f := strings.Fields(s)
	if len(f) == 0 {
		return ""
	}
	return f[0]
}

func titleCase(s string) string {
	parts := strings.Fields(strings.ToLower(s))
	for i, p := range parts {
		sub := strings.Split(p, "-")
		for j, w := range sub {
			r := []rune(w)
			if len(r) > 0 {
				r[0] = []rune(strings.ToUpper(string(r[0])))[0]
			}
			sub[j] = string(r)
		}
		parts[i] = strings.Join(sub, "-")
	}
	return strings.Join(parts, " ")
}
