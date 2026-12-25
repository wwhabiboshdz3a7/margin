package main

import (
	"encoding/csv"
	"fmt"
	"strconv"
	"strings"
)

// Import CSV : liste faite à la main, export LinkedIn, ou export de Sellbird (avec ou sans les mails
// déjà écrits). Les mails importés sont gardés tels quels : l'IA ne les réécrit pas.
//
// Un export « ne jamais écrire » de Sellbird (colonnes kind, value) remplit la liste noire.

var csvColonnes = map[string]string{
	"entreprise": "entreprise", "societe": "entreprise", "société": "entreprise", "company": "entreprise",
	"company_name": "entreprise", "company name": "entreprise", "empresa": "entreprise", "azienda": "entreprise",
	"pays": "pays", "country": "pays",
	"ville": "ville", "city": "ville", "location": "ville",
	"secteur": "secteur", "industry": "secteur",
	"site": "site", "site web": "site", "website": "site", "url": "site", "domain": "site",
	"contact": "contact", "nom": "contact", "name": "contact", "full_name": "contact",
	"first_name": "prenom", "prénom": "prenom", "prenom": "prenom", "last_name": "nomfamille",
	"fonction": "fonction", "poste": "fonction", "title": "fonction", "job title": "fonction",
	"email": "email", "e-mail": "email", "adresse email": "email", "adresse mail": "email", "email_address": "email",
	"mail": "mail?", "adresse": "mail?", // adresse email ou mail complet, selon le contenu
	"email_status": "email_etat", "statut email": "email_etat",
	"consentement": "consentement", "consent": "consentement",
	"preuve": "preuve",
	"score":  "score", "note sur 100": "score",
	"note": "note", "raison": "note", "reason": "note", "why": "note", "personalization": "note", "personnalisation": "note",
	"statut": "statut", "status": "statut",
	"objet": "objet", "sujet": "objet", "subject": "objet",
	"corps": "corps", "body": "corps", "message": "corps", "mail complet": "corps", "email_body": "corps", "texte": "corps",
	"relance_objet": "relance_objet", "followup_subject": "relance_objet", "objet relance": "relance_objet",
	"relance": "relance_corps", "relance_corps": "relance_corps", "followup": "relance_corps", "followup_body": "relance_corps",
}

type ResultatImport struct {
	Prospects  []*Prospect
	ListeNoire []string
}

func lireCSV(text string) ([][]string, error) {
	text = strings.TrimPrefix(text, "\ufeff")
	first := strings.SplitN(text, "\n", 2)[0]
	r := csv.NewReader(strings.NewReader(text))
	if strings.Count(first, ";") > strings.Count(first, ",") {
		r.Comma = ';' // Excel en français
	}
	r.FieldsPerRecord = -1
	r.LazyQuotes = true
	return r.ReadAll()
}

func ImporterCSV(text, paysDefaut string) (*ResultatImport, error) {
	rows, err := lireCSV(text)
	if err != nil {
		return nil, err
	}
	if len(rows) < 2 {
		return nil, fmt.Errorf("le fichier n'a pas de lignes après l'en-tête")
	}
	res := &ResultatImport{}
	idx := map[string]int{}
	brut := map[string]int{}
	for i, h := range rows[0] {
		h = strings.ToLower(strings.TrimSpace(h))
		brut[h] = i
		if k, ok := csvColonnes[h]; ok {
			if _, deja := idx[k]; !deja {
				idx[k] = i
			}
		}
	}
	// export « ne jamais écrire » de Sellbird : kind (email, domain), value
	if iv, ok := brut["value"]; ok {
		if _, ok := brut["kind"]; ok {
			for _, row := range rows[1:] {
				if iv < len(row) {
					v := strings.ToLower(strings.TrimSpace(row[iv]))
					if v == "" {
						continue
					}
					if !strings.Contains(v, "@") {
						v = "@" + strings.TrimPrefix(v, "@")
					}
					res.ListeNoire = append(res.ListeNoire, v)
				}
			}
			return res, nil
		}
	}
	_, aEnt := idx["entreprise"]
	_, aEmail := idx["email"]
	if !aEnt && !aEmail {
		return nil, fmt.Errorf("colonne « entreprise » ou « email » introuvable (en-têtes reconnus : entreprise, pays, ville, secteur, site, contact, fonction, email, score, note, statut, objet, corps, relance, consentement, preuve, et ceux de Sellbird)")
	}
	get := func(row []string, k string) string {
		if i, ok := idx[k]; ok && i < len(row) {
			return strings.TrimSpace(row[i])
		}
		return ""
	}
	for _, row := range rows[1:] {
		email, corps := get(row, "email"), get(row, "corps")
		if v := get(row, "mail?"); v != "" { // « mail » / « adresse » : une adresse ou le mail complet
			if strings.Contains(v, "@") && !strings.ContainsAny(v, " \n") {
				email = firstNonEmpty(email, v)
			} else if len(v) > 40 {
				corps = firstNonEmpty(corps, v)
			}
		}
		ent := get(row, "entreprise")
		if ent == "" && email != "" {
			_, d, _ := strings.Cut(email, "@")
			ent = d
		}
		if ent == "" {
			continue
		}
		c := strings.ToLower(get(row, "consentement"))
		p := &Prospect{
			Entreprise: ent, Pays: firstNonEmpty(get(row, "pays"), paysDefaut, "FR"),
			Ville: get(row, "ville"), Secteur: get(row, "secteur"), SiteWeb: get(row, "site"),
			Contact:  firstNonEmpty(get(row, "contact"), strings.TrimSpace(get(row, "prenom")+" "+get(row, "nomfamille"))),
			Fonction: get(row, "fonction"), Email: strings.ToLower(email),
			Consentement:       c == "oui" || c == "yes" || c == "si" || c == "sí" || c == "sim" || c == "1" || c == "true",
			PreuveConsentement: get(row, "preuve"),
			Note:               get(row, "note"),
			Objet:              get(row, "objet"), Corps: normaliserCorps(corps),
			RelanceObjet: get(row, "relance_objet"), RelanceCorps: normaliserCorps(get(row, "relance_corps")),
			EmailEtat: etatEmailImporte(get(row, "email_etat")),
			Source:    "Import CSV",
		}
		if len(p.Pays) != 2 {
			p.Pays = codePays(p.Pays)
		}
		p.Pays = strings.ToUpper(p.Pays)
		if s, err := strconv.ParseFloat(strings.TrimSuffix(get(row, "score"), "%"), 64); err == nil {
			if s > 0 && s <= 1 {
				s *= 100 // score de 0 à 1
			}
			p.Score = min(100, max(0, int(s+0.5)))
		}
		if _, ok := brut["personalization"]; ok {
			p.Source = "Sellbird"
		}
		p.PiedInclus = piedPresent(p.Corps)
		p.Statut = statutImporte(get(row, "statut"), p)
		if p.Statut == StDesinscrit && p.Email != "" {
			res.ListeNoire = append(res.ListeNoire, p.Email)
		}
		res.Prospects = append(res.Prospects, p)
	}
	return res, nil
}

func normaliserCorps(s string) string {
	s = strings.ReplaceAll(s, "\r\n", "\n")
	s = strings.ReplaceAll(s, `\n`, "\n") // certains exports écrivent les retours à la ligne en toutes lettres
	return strings.TrimSpace(s)
}

// piedPresent : le mail importé contient déjà un moyen de se désinscrire, on n'ajoute pas notre pied.
func piedPresent(corps string) bool {
	if corps == "" {
		return false
	}
	t := strings.ToLower(corps)
	for _, m := range []string{"unsubscribe", "opt out", "opt-out", "répondez stop", "repondez stop", "reply stop", "reply \"stop\"",
		"« stop »", "désinscri", "desinscri", "ne plus recevoir", "darse de baja", "«baja»", "cancella", "remover"} {
		if strings.Contains(t, m) {
			return true
		}
	}
	return false
}

func etatEmailImporte(s string) string {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "verified", "valid", "ok", "vérifié", "verifie", "deliverable":
		return "ok"
	case "risky", "catch-all", "catch_all", "accept_all", "unknown", "risqué", "risque":
		return "risque"
	case "guess", "guessed", "devine", "deviné":
		return "devine"
	case "invalid", "invalide", "undeliverable", "bounced":
		return "invalide"
	}
	return ""
}

// statutImporte : un prospect déjà contacté ne doit jamais repartir ; un mail marqué approuvé
// reste approuvé (il ne part de toute façon qu'une fois l'envoi autorisé dans Réglages).
func statutImporte(s string, p *Prospect) string {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "opted_out", "unsubscribed", "desinscrit", "désinscrit", "do_not_contact", "suppressed":
		return StDesinscrit
	case "replied", "repondu", "répondu", "a répondu", "interested", "meeting", "won", "lost":
		return StRepondu
	case "sent", "contacted", "envoye", "envoyé", "in_sequence", "sequenced", "followed_up", "relance", "relancé":
		return StEnvoye
	case "bounced", "rebond", "erreur", "error":
		return StErreur
	case "rejected", "rejete", "rejeté", "disqualified", "skip":
		return StRejete
	case "approved", "approuve", "approuvé", "ready", "queued", "scheduled":
		if p.Objet != "" && p.Corps != "" {
			return StApprouve
		}
	}
	if p.Objet != "" && p.Corps != "" {
		return StPret
	}
	return StNouveau
}

func codePays(s string) string {
	switch strings.ToLower(strings.TrimSpace(s)) {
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
	case "irlande", "ireland", "éire", "eire", "republic of ireland":
		return "IE"
	case "royaume-uni", "united kingdom", "uk", "england", "angleterre":
		return "GB"
	}
	return strings.ToUpper(s)
}
