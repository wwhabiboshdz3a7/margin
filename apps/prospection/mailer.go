package main

import (
	"bytes"
	"crypto/rand"
	"crypto/tls"
	"encoding/hex"
	"errors"
	"fmt"
	"mime"
	"mime/quotedprintable"
	"net"
	"net/mail"
	"net/smtp"
	"strings"
	"time"
)

type Email struct {
	A         string
	Objet     string
	Corps     string
	InReplyTo string
}

func nouveauMessageID(de string) string {
	b := make([]byte, 12)
	_, _ = rand.Read(b)
	_, d, _ := strings.Cut(de, "@")
	if d == "" {
		d = "localhost"
	}
	return "<" + hex.EncodeToString(b) + "@" + d + ">"
}

// ConstruireMessage produit un email texte brut (meilleure délivrabilité qu'un HTML pour du B2B à froid),
// avec l'en-tête List-Unsubscribe que Gmail, Outlook et Yahoo affichent comme bouton « Se désabonner ».
func ConstruireMessage(cfg *Config, e Email, msgID string, now time.Time) []byte {
	var b bytes.Buffer
	from := mail.Address{Name: firstNonEmpty(cfg.Expediteur, cfg.NomAgence), Address: cfg.De}
	h := func(k, v string) { fmt.Fprintf(&b, "%s: %s\r\n", k, v) }
	h("From", from.String())
	h("To", e.A)
	h("Subject", mime.QEncoding.Encode("utf-8", e.Objet))
	h("Date", now.Format(time.RFC1123Z))
	h("Message-ID", msgID)
	if e.InReplyTo != "" {
		h("In-Reply-To", e.InReplyTo)
		h("References", e.InReplyTo)
	}
	h("List-Unsubscribe", "<mailto:"+cfg.De+"?subject=STOP>")
	h("MIME-Version", "1.0")
	h("Content-Type", "text/plain; charset=utf-8")
	h("Content-Transfer-Encoding", "quoted-printable")
	b.WriteString("\r\n")
	w := quotedprintable.NewWriter(&b)
	body := strings.ReplaceAll(strings.ReplaceAll(e.Corps, "\r\n", "\n"), "\n", "\r\n")
	_, _ = w.Write([]byte(body))
	_ = w.Close()
	return b.Bytes()
}

type loginAuth struct{ user, pass string }

func (a loginAuth) Start(*smtp.ServerInfo) (string, []byte, error) { return "LOGIN", nil, nil }
func (a loginAuth) Next(from []byte, more bool) ([]byte, error) {
	if !more {
		return nil, nil
	}
	s := strings.ToLower(string(from))
	switch {
	case strings.Contains(s, "user"):
		return []byte(a.user), nil
	case strings.Contains(s, "pass"):
		return []byte(a.pass), nil
	}
	return nil, errors.New("question LOGIN inattendue : " + string(from))
}

func smtpClient(cfg *Config) (*smtp.Client, error) {
	addr := net.JoinHostPort(cfg.SMTPHote, fmt.Sprint(cfg.SMTPPort))
	tcfg := &tls.Config{ServerName: cfg.SMTPHote}
	var c *smtp.Client
	if cfg.SMTPPort == 465 {
		conn, err := tls.DialWithDialer(&net.Dialer{Timeout: 20 * time.Second}, "tcp", addr, tcfg)
		if err != nil {
			return nil, err
		}
		if c, err = smtp.NewClient(conn, cfg.SMTPHote); err != nil {
			return nil, err
		}
	} else {
		conn, err := net.DialTimeout("tcp", addr, 20*time.Second)
		if err != nil {
			return nil, err
		}
		if c, err = smtp.NewClient(conn, cfg.SMTPHote); err != nil {
			return nil, err
		}
		if ok, _ := c.Extension("STARTTLS"); ok {
			if err := c.StartTLS(tcfg); err != nil {
				c.Close()
				return nil, err
			}
		} else if cfg.SMTPHote != "localhost" && cfg.SMTPHote != "127.0.0.1" {
			c.Close()
			return nil, errors.New("le serveur SMTP ne propose pas de chiffrement (STARTTLS) : utiliser le port 587 ou 465")
		}
	}
	if cfg.SMTPUtil != "" {
		_, mechs := c.Extension("AUTH")
		var auth smtp.Auth = smtp.PlainAuth("", cfg.SMTPUtil, cfg.SMTPMotDePasse, cfg.SMTPHote)
		if !strings.Contains(strings.ToUpper(mechs), "PLAIN") && strings.Contains(strings.ToUpper(mechs), "LOGIN") {
			auth = loginAuth{cfg.SMTPUtil, cfg.SMTPMotDePasse}
		}
		if err := c.Auth(auth); err != nil {
			c.Close()
			return nil, fmt.Errorf("identifiants SMTP refusés : %v", err)
		}
	}
	return c, nil
}

func Envoyer(cfg *Config, e Email) (string, error) {
	c, err := smtpClient(cfg)
	if err != nil {
		return "", err
	}
	defer c.Close()
	id := nouveauMessageID(cfg.De)
	if err := c.Mail(cfg.De); err != nil {
		return "", err
	}
	if err := c.Rcpt(e.A); err != nil {
		return "", fmt.Errorf("adresse refusée par le serveur : %v", err)
	}
	w, err := c.Data()
	if err != nil {
		return "", err
	}
	if _, err := w.Write(ConstruireMessage(cfg, e, id, time.Now())); err != nil {
		return "", err
	}
	if err := w.Close(); err != nil {
		return "", err
	}
	_ = c.Quit()
	return id, nil
}

func TesterSMTP(cfg *Config) error {
	c, err := smtpClient(cfg)
	if err != nil {
		return err
	}
	_ = c.Quit()
	return nil
}
