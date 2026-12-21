package main

import (
	"strings"
	"time"
)

// Boite : une boîte d'envoi en plus de la principale. Les envois tournent entre toutes les boîtes,
// chacune avec sa propre limite par jour (Config.LimiteJour).
type Boite struct {
	De         string `json:"de"`
	MotDePasse string `json:"mdp"`
	SMTPHote   string `json:"smtp_hote,omitempty"` // déduit de l'adresse si vide (Gmail, Outlook), sinon celui de la boîte principale
	IMAPHote   string `json:"imap_hote,omitempty"`
}

// serveurs connus, pour qu'une boîte Gmail se règle avec son adresse et son mot de passe d'application seulement
var serveursConnus = map[string][2]string{
	"gmail.com":      {"smtp.gmail.com", "imap.gmail.com"},
	"googlemail.com": {"smtp.gmail.com", "imap.gmail.com"},
	"outlook.com":    {"smtp-mail.outlook.com", "outlook.office365.com"},
	"outlook.fr":     {"smtp-mail.outlook.com", "outlook.office365.com"},
	"hotmail.com":    {"smtp-mail.outlook.com", "outlook.office365.com"},
	"hotmail.fr":     {"smtp-mail.outlook.com", "outlook.office365.com"},
}

// toutesBoites rend chaque boîte d'envoi comme une Config complète (la principale d'abord),
// pour réutiliser telles quelles les fonctions d'envoi et de lecture.
func toutesBoites(cfg *Config) []Config {
	var out []Config
	if cfg.De != "" && cfg.SMTPHote != "" {
		c := *cfg
		c.Boites = nil
		out = append(out, c)
	}
	for _, b := range cfg.Boites {
		de := strings.ToLower(strings.TrimSpace(b.De))
		if de == "" || b.MotDePasse == "" {
			continue
		}
		c := *cfg
		c.Boites = nil
		c.De, c.SMTPUtil, c.SMTPMotDePasse = de, de, b.MotDePasse
		c.SMTPHote, c.IMAPHote, c.SMTPPort, c.IMAPPort = b.SMTPHote, b.IMAPHote, 587, 993
		_, dom, _ := strings.Cut(de, "@")
		if s, ok := serveursConnus[dom]; ok {
			c.SMTPHote, c.IMAPHote = firstNonEmpty(b.SMTPHote, s[0]), firstNonEmpty(b.IMAPHote, s[1])
		} else if c.SMTPHote == "" {
			c.SMTPHote, c.SMTPPort = cfg.SMTPHote, cfg.SMTPPort
			c.IMAPHote, c.IMAPPort = firstNonEmpty(b.IMAPHote, cfg.IMAPHote), cfg.IMAPPort
		}
		out = append(out, c)
	}
	return out
}

// cleJour : compteur d'envois d'une boîte pour un jour donné.
func cleJour(t time.Time, de string) string { return jour(t) + " " + strings.ToLower(de) }

// choisirBoite : la boîte demandée (relance, pour rester dans le même fil), sinon la moins utilisée aujourd'hui.
// Rend nil si aucune boîte possible n'a encore de place. L'appelant tient st.mu.
func (c *Campagne) choisirBoite(now time.Time, voulue string) *Config {
	d := &c.st.D
	var best *Config
	for _, b := range toutesBoites(&d.Config) {
		if c.enPanne[b.De] || d.EnvoisJour[cleJour(now, b.De)] >= b.LimiteJour {
			continue
		}
		if voulue != "" {
			if strings.EqualFold(b.De, voulue) {
				return &b
			}
			continue
		}
		if best == nil || d.EnvoisJour[cleJour(now, b.De)] < d.EnvoisJour[cleJour(now, best.De)] {
			bb := b
			best = &bb
		}
	}
	return best
}
