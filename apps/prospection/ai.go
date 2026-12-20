package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"
)

var ollamaClient = &http.Client{Timeout: 6 * time.Minute}

type ollamaMsg struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

func ollamaChat(cfg *Config, system, user string) (string, error) {
	body, _ := json.Marshal(map[string]any{
		"model":    cfg.Modele,
		"messages": []ollamaMsg{{"system", system}, {"user", user}},
		"stream":   false,
		"format":   "json",
		"think":    false,
		"options":  map[string]any{"temperature": 0.5, "num_ctx": 8192},
	})
	res, err := ollamaClient.Post(strings.TrimRight(cfg.OllamaURL, "/")+"/api/chat", "application/json", bytes.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("Ollama ne répond pas (%v) : lancer d'abord l'assistant Qwen / l'appli Ollama", err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	if res.StatusCode != 200 {
		msg := strings.TrimSpace(string(b))
		if strings.Contains(msg, "not found") {
			msg += fmt.Sprintf(" : le modèle « %s » n'est pas installé (voir Réglages > Modèle)", cfg.Modele)
		}
		return "", fmt.Errorf("Ollama : %s", msg)
	}
	var out struct {
		Message ollamaMsg `json:"message"`
	}
	if err := json.Unmarshal(b, &out); err != nil {
		return "", err
	}
	return out.Message.Content, nil
}

type Redaction struct {
	Score        int    `json:"score"`
	Note         string `json:"note"`
	Objet        string `json:"objet"`
	Corps        string `json:"corps"`
	RelanceObjet string `json:"relance_objet"`
	RelanceCorps string `json:"relance_corps"`
}

var reThink = regexp.MustCompile(`(?s)<think>.*?</think>`)

func parseRedaction(s string) (Redaction, error) {
	var r Redaction
	s = reThink.ReplaceAllString(s, "")
	i, j := strings.Index(s, "{"), strings.LastIndex(s, "}")
	if i < 0 || j <= i {
		return r, fmt.Errorf("réponse de l'IA illisible : %.200s", s)
	}
	// Certains modèles renvoient le score en texte ("72") : on accepte les deux.
	var raw map[string]any
	if err := json.Unmarshal([]byte(s[i:j+1]), &raw); err != nil {
		return r, fmt.Errorf("réponse de l'IA illisible : %v", err)
	}
	str := func(k string) string {
		if v, ok := raw[k].(string); ok {
			return strings.TrimSpace(v)
		}
		return ""
	}
	switch v := raw["score"].(type) {
	case float64:
		r.Score = int(v)
	case string:
		fmt.Sscanf(v, "%d", &r.Score)
	}
	if r.Score < 0 {
		r.Score = 0
	}
	if r.Score > 100 {
		r.Score = 100
	}
	r.Note, r.Objet, r.Corps = str("note"), str("objet"), str("corps")
	r.RelanceObjet, r.RelanceCorps = str("relance_objet"), str("relance_corps")
	if r.Objet == "" || r.Corps == "" {
		return r, fmt.Errorf("l'IA n'a pas rendu d'objet ou de corps d'email")
	}
	return r, nil
}

func promptSysteme(cfg *Config, lang string) string {
	return fmt.Sprintf(`Tu prépares la prospection d'une agence. Ce que vend l'agence :
%s

Pour l'entreprise décrite, rends UNIQUEMENT un objet JSON avec ces clés :
- "score" : entier de 0 à 100, la probabilité que cette entreprise ait un vrai besoin d'un site ou d'une application d'IA sur mesure et le budget pour (taille, secteur, signes vus sur son site).
- "note" : en français, 2 à 4 phrases pour l'équipe : pourquoi ce score, quel projet concret leur proposer, à qui s'adresser.
- "objet" : objet de l'email, en %s, 3 à 7 mots, sans majuscules partout ni point d'exclamation.
- "corps" : l'email, en %s, 60 à 120 mots. Vouvoiement. Commence par une salutation adaptée (avec le nom du contact s'il est connu). Une phrase qui montre qu'on connaît leur activité, puis une idée de projet IA concrète pour eux, puis une seule question simple pour un échange de 15 minutes. Pas de lien, pas de pièce jointe, pas de superlatifs, pas de chiffres inventés, rien que l'on ne sait pas. Termine par la signature exacte ci-dessous, sans rien ajouter après.
- "relance_objet" et "relance_corps" : une relance courte (40 à 70 mots, même langue, même signature) à envoyer quelques jours plus tard si pas de réponse, qui apporte un autre angle.

Signature :
%s`, cfg.Offre, nomLangue[lang], nomLangue[lang], signature(cfg))
}

func signature(cfg *Config) string {
	if strings.TrimSpace(cfg.Signature) != "" {
		return cfg.Signature
	}
	return strings.TrimSpace(cfg.Expediteur + "\n" + cfg.NomAgence)
}

func promptProspect(p *Prospect) string {
	var b strings.Builder
	fmt.Fprintf(&b, "Entreprise : %s\nPays : %s\n", p.Entreprise, p.Pays)
	for _, kv := range [][2]string{{"Ville", p.Ville}, {"Secteur", p.Secteur}, {"Taille", p.Taille},
		{"Site", p.SiteWeb}, {"Contact", p.Contact}, {"Fonction du contact", p.Fonction}} {
		if kv[1] != "" {
			fmt.Fprintf(&b, "%s : %s\n", kv[0], kv[1])
		}
	}
	if p.Extrait != "" {
		fmt.Fprintf(&b, "\nTexte de leur site (extrait) :\n%s\n", p.Extrait)
	} else {
		b.WriteString("\nOn n'a pas pu lire leur site : reste général sur leur secteur et n'invente rien.\n")
	}
	return b.String()
}

func Rediger(cfg *Config, p *Prospect) (Redaction, error) {
	sys := promptSysteme(cfg, langue(p.Pays))
	var last error
	for try := 0; try < 2; try++ {
		out, err := ollamaChat(cfg, sys, promptProspect(p))
		if err != nil {
			return Redaction{}, err
		}
		r, err := parseRedaction(out)
		if err == nil {
			return r, nil
		}
		last = err
	}
	return Redaction{}, last
}
