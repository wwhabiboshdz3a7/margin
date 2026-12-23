package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

var ollamaClient = &http.Client{Timeout: 6 * time.Minute}

type ollamaMsg struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

// errIA : l'IA est injoignable ou mal réglée, inutile d'essayer les prospects suivants.
var errIA = errors.New("IA indisponible")

// iaChat pose une question à l'IA choisie dans les réglages.
func iaChat(cfg *Config, system, user string) (string, error) {
	if cfg.IA == IAAPI {
		return apiChat(cfg, system, user)
	}
	return ollamaChat(cfg, system, user)
}

// nomIA dit quelle IA est réglée, pour les messages.
func nomIA(cfg *Config) string {
	if cfg.IA == IAAPI {
		return "L'API (" + cfg.APIModele + ")"
	}
	return "Ollama (" + cfg.Modele + ")"
}

var attenteAPI = 15 * time.Second // entre deux essais si l'API est saturée

// apiChat parle à n'importe quel service compatible OpenAI (/chat/completions).
func apiChat(cfg *Config, system, user string) (string, error) {
	if cfg.APICle == "" || cfg.APIModele == "" {
		return "", fmt.Errorf("%w : renseigner la clé API et le modèle dans Réglages", errIA)
	}
	base, err := url.Parse(strings.TrimRight(strings.TrimSpace(cfg.APIURL), "/"))
	if err != nil || base.Host == "" || (base.Scheme != "https" && base.Hostname() != "127.0.0.1" && base.Hostname() != "localhost") {
		return "", fmt.Errorf("%w : l'adresse de l'API doit commencer par https://", errIA)
	}
	req := map[string]any{
		"model":       cfg.APIModele,
		"messages":    []ollamaMsg{{"system", system}, {"user", user}},
		"temperature": 0.5,
	}
	if !cfg.sansJSON {
		req["response_format"] = map[string]string{"type": "json_object"}
	}
	if base.Hostname() == "openrouter.ai" { // options propres à OpenRouter
		req["reasoning"] = map[string]bool{"enabled": false}
		req["provider"] = map[string]string{"data_collection": "deny"} // écarte les hébergeurs qui collectent les données
	}
	body, _ := json.Marshal(req)
	for essai := 0; ; essai++ {
		r, err := http.NewRequest("POST", base.String()+"/chat/completions", bytes.NewReader(body))
		if err != nil {
			return "", fmt.Errorf("%w : %v", errIA, err)
		}
		r.Header.Set("Content-Type", "application/json")
		r.Header.Set("Authorization", "Bearer "+cfg.APICle)
		res, err := ollamaClient.Do(r)
		if err != nil {
			return "", fmt.Errorf("%w : l'API ne répond pas (%v)", errIA, err)
		}
		b, _ := io.ReadAll(res.Body)
		res.Body.Close()
		if (res.StatusCode == 429 || res.StatusCode >= 500) && essai < 2 {
			time.Sleep(attenteAPI)
			continue
		}
		if res.StatusCode != 200 {
			aide := ""
			switch res.StatusCode {
			case 401:
				aide = " (clé refusée)"
			case 402:
				aide = " (plus de crédit sur le compte)"
			case 404:
				aide = " (modèle ou adresse introuvable)"
			case 429:
				aide = " (limite de requêtes atteinte)"
			}
			return "", fmt.Errorf("%w : erreur %d%s : %.300s", errIA, res.StatusCode, aide, strings.TrimSpace(string(b)))
		}
		var out struct {
			Choices []struct {
				Message ollamaMsg `json:"message"`
			} `json:"choices"`
		}
		if err := json.Unmarshal(b, &out); err != nil || len(out.Choices) == 0 {
			return "", fmt.Errorf("réponse de l'API illisible : %.200s", b)
		}
		return out.Choices[0].Message.Content, nil
	}
}

// Modèles Qwen par ordre de préférence, si celui des réglages n'est pas installé.
var preferencesOllama = []string{"agence", "qwen4", "qwen3.8:27b", "qwen3.6:35b", "qwen3.5:35b", "qwen3.6", "qwen3.5:9b", "qwen3:8b", "qwen"}

// modeleInstalle : le meilleur modèle Qwen présent dans Ollama, ou "" si aucun.
func modeleInstalle(cfg *Config) string {
	var tags struct {
		Models []struct {
			Name string `json:"name"`
		} `json:"models"`
	}
	res, err := ollamaClient.Get(strings.TrimRight(cfg.OllamaURL, "/") + "/api/tags")
	if err != nil {
		return ""
	}
	defer res.Body.Close()
	if json.NewDecoder(res.Body).Decode(&tags) != nil {
		return ""
	}
	for _, pref := range preferencesOllama {
		for _, m := range tags.Models {
			n := strings.TrimSuffix(m.Name, ":latest")
			if n == pref || strings.HasPrefix(n, pref) {
				return n
			}
		}
	}
	return ""
}

func ollamaChat(cfg *Config, system, user string) (string, error) {
	out, err := ollamaChatModele(cfg, cfg.Modele, system, user)
	if err != nil && strings.Contains(err.Error(), "n'est pas installé") {
		// modèle des réglages absent : on prend le meilleur Qwen installé plutôt que de bloquer
		if m := modeleInstalle(cfg); m != "" && m != cfg.Modele {
			return ollamaChatModele(cfg, m, system, user)
		}
	}
	return out, err
}

func ollamaChatModele(cfg *Config, modele, system, user string) (string, error) {
	req := map[string]any{
		"model":      modele,
		"keep_alive": "30m", // un gros modèle met du temps à charger : on le garde en mémoire entre deux prospects
		"messages":   []ollamaMsg{{"system", system}, {"user", user}},
		"stream":     false,
		"think":      false,
		"options":    map[string]any{"temperature": 0.5, "num_ctx": 8192},
	}
	if !cfg.sansJSON {
		req["format"] = "json"
	}
	body, _ := json.Marshal(req)
	res, err := ollamaClient.Post(strings.TrimRight(cfg.OllamaURL, "/")+"/api/chat", "application/json", bytes.NewReader(body))
	if err != nil {
		return "", fmt.Errorf("%w : Ollama ne répond pas (%v), lancer d'abord l'assistant Qwen / l'appli Ollama", errIA, err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	if res.StatusCode != 200 {
		msg := strings.TrimSpace(string(b))
		if strings.Contains(msg, "not found") {
			msg += fmt.Sprintf(" : le modèle « %s » n'est pas installé (voir Réglages > Modèle)", modele)
		}
		return "", fmt.Errorf("%w : Ollama : %s", errIA, msg)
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
		out, err := iaChat(cfg, sys, promptProspect(p))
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
