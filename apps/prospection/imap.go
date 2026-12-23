package main

import (
	"bufio"
	"crypto/tls"
	"fmt"
	"io"
	"mime"
	"mime/quotedprintable"
	"net"
	"net/mail"
	"regexp"
	"strconv"
	"strings"
	"time"
)

// Client IMAP minimal, en lecture seule (EXAMINE + BODY.PEEK : rien n'est marqué comme lu),
// pour repérer les réponses, les demandes de désinscription et les rebonds.

type imapConn struct {
	r   *bufio.Reader
	w   io.Writer
	c   net.Conn
	tag int
}

var reLiteral = regexp.MustCompile(`\{(\d+)\}\r?\n?$`)

// imapSansTLS ne sert qu'aux tests (faux serveur local).
var imapSansTLS = false

func imapDial(host string, port int) (*imapConn, error) {
	addr := net.JoinHostPort(host, strconv.Itoa(port))
	var conn net.Conn
	var err error
	if imapSansTLS {
		conn, err = net.DialTimeout("tcp", addr, 5*time.Second)
	} else {
		conn, err = tls.DialWithDialer(&net.Dialer{Timeout: 20 * time.Second}, "tcp", addr, &tls.Config{ServerName: host})
	}
	if err != nil {
		return nil, err
	}
	_ = conn.SetDeadline(time.Now().Add(3 * time.Minute))
	ic := &imapConn{r: bufio.NewReader(conn), w: conn, c: conn}
	if _, err := ic.r.ReadString('\n'); err != nil { // salutation
		conn.Close()
		return nil, err
	}
	return ic, nil
}

func imapQuote(s string) string {
	return `"` + strings.ReplaceAll(strings.ReplaceAll(s, `\`, `\\`), `"`, `\"`) + `"`
}

// cmd envoie une commande et renvoie les lignes non étiquetées et les littéraux {n}, dans l'ordre.
func (ic *imapConn) cmd(format string, a ...any) (lines []string, literals []string, err error) {
	ic.tag++
	tag := fmt.Sprintf("a%d", ic.tag)
	if _, err = fmt.Fprintf(ic.w, "%s %s\r\n", tag, fmt.Sprintf(format, a...)); err != nil {
		return
	}
	for {
		var line string
		line, err = ic.r.ReadString('\n')
		if err != nil {
			return
		}
		for {
			m := reLiteral.FindStringSubmatch(line)
			if m == nil {
				break
			}
			n, _ := strconv.Atoi(m[1])
			buf := make([]byte, n)
			if _, err = io.ReadFull(ic.r, buf); err != nil {
				return
			}
			literals = append(literals, string(buf))
			var rest string
			rest, err = ic.r.ReadString('\n')
			if err != nil {
				return
			}
			line = rest
		}
		if strings.HasPrefix(line, tag+" ") {
			if !strings.HasPrefix(line, tag+" OK") {
				err = fmt.Errorf("IMAP : %s", strings.TrimSpace(line))
			}
			return
		}
		lines = append(lines, strings.TrimRight(line, "\r\n"))
	}
}

type MessageRecu struct {
	De    string
	Objet string
	Texte string
}

func LireBoite(cfg *Config, depuis time.Time, max int) ([]MessageRecu, error) {
	host := firstNonEmpty(cfg.IMAPHote)
	if host == "" {
		return nil, fmt.Errorf("serveur IMAP non renseigné")
	}
	ic, err := imapDial(host, cfg.IMAPPort)
	if err != nil {
		return nil, err
	}
	defer ic.c.Close()
	if _, _, err := ic.cmd("LOGIN %s %s", imapQuote(cfg.SMTPUtil), imapQuote(cfg.SMTPMotDePasse)); err != nil {
		return nil, fmt.Errorf("identifiants IMAP refusés : %v", err)
	}
	defer ic.cmd("LOGOUT")
	if _, _, err := ic.cmd("EXAMINE INBOX"); err != nil {
		return nil, err
	}
	lines, _, err := ic.cmd("SEARCH SINCE %s", depuis.Format("02-Jan-2006"))
	if err != nil {
		return nil, err
	}
	var ids []string
	for _, l := range lines {
		if strings.HasPrefix(l, "* SEARCH") {
			ids = append(ids, strings.Fields(strings.TrimPrefix(l, "* SEARCH"))...)
		}
	}
	if len(ids) > max {
		ids = ids[len(ids)-max:]
	}
	var out []MessageRecu
	dec := new(mime.WordDecoder)
	for _, id := range ids {
		_, lits, err := ic.cmd("FETCH %s (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT)] BODY.PEEK[TEXT]<0.3000>)", id)
		if err != nil || len(lits) == 0 {
			continue
		}
		m := MessageRecu{}
		if msg, err := mail.ReadMessage(strings.NewReader(lits[0] + "\r\n")); err == nil {
			if a, err := mail.ParseAddress(msg.Header.Get("From")); err == nil {
				m.De = strings.ToLower(a.Address)
			}
			m.Objet, _ = dec.DecodeHeader(msg.Header.Get("Subject"))
		}
		if len(lits) > 1 {
			m.Texte = lits[1]
		}
		out = append(out, m)
	}
	return out, nil
}

var reAuto = regexp.MustCompile(`(?i)(absence|absent|out of office|automatic reply|réponse automatique|reponse automatique|fuera de la oficina|respuesta automática|risposta automatica|fuori ufficio|resposta automática|ausência)`)

// Analyse ce que dit un message reçu pour un prospect donné.
//
//	"rebond"     : l'adresse n'existe pas
//	"auto"       : réponse automatique d'absence, on ignore
//	"desinscrit" : demande de ne plus être contacté
//	"repondu"    : vraie réponse
func analyserMessage(m MessageRecu) string {
	if strings.HasPrefix(m.De, "mailer-daemon@") || strings.HasPrefix(m.De, "postmaster@") {
		return "rebond"
	}
	if reAuto.MatchString(m.Objet) {
		return "auto"
	}
	// On ne lit que le début de la réponse, pas l'email cité en dessous (qui contient notre « STOP »).
	if estDesinscription(m.Objet + "\n" + debutReponse(m.Texte)) {
		return "desinscrit"
	}
	return "repondu"
}

func debutReponse(t string) string {
	for _, cut := range []string{"\n>", "\nLe ", "\nOn ", "\nEl ", "\nIl ", "\nEm ", "\n-----", "\nDe :", "\nFrom:", "\nDe:"} {
		if i := strings.Index(t, cut); i > 0 {
			t = t[:i]
		}
	}
	return t
}

var reBoundary = regexp.MustCompile(`(?m)^--[^\s]+\s*$`)

// texteReponse : la réponse lisible, sans l'email cité ni les en-têtes MIME, limitée à 2 000 caractères.
func texteReponse(m MessageRecu) string {
	t := strings.ReplaceAll(m.Texte, "\r\n", "\n")
	if strings.Contains(t, "Content-Type:") { // multipart : on garde la partie texte
		parts := reBoundary.Split(t, -1)
		for _, p := range parts {
			if strings.Contains(strings.ToLower(p), "text/plain") {
				if i := strings.Index(p, "\n\n"); i >= 0 {
					t = p[i+2:]
				}
				if strings.Contains(strings.ToLower(p), "quoted-printable") {
					if b, err := io.ReadAll(quotedprintable.NewReader(strings.NewReader(t))); err == nil {
						t = string(b)
					}
				}
				break
			}
		}
	} else if strings.Contains(t, "=\n") || strings.Contains(t, "=C3=") {
		if b, err := io.ReadAll(quotedprintable.NewReader(strings.NewReader(t))); err == nil {
			t = string(b)
		}
	}
	t = strings.TrimSpace(debutReponse(t))
	if len(t) > 2000 {
		t = t[:2000]
	}
	return t
}
