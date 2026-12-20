package main

import (
	"html"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strings"
	"unicode"
)

var (
	reScript = regexp.MustCompile(`(?is)<(script|style|noscript|svg)[^>]*>.*?</(script|style|noscript|svg)>`)
	reTag    = regexp.MustCompile(`(?s)<[^>]+>`)
	reSpace  = regexp.MustCompile(`\s+`)
	reEmail  = regexp.MustCompile(`[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}`)
	reTitle  = regexp.MustCompile(`(?is)<title[^>]*>(.*?)</title>`)
)

// Pages où les entreprises affichent une adresse de contact, selon la langue.
var pagesContact = []string{"", "contact", "contact-us", "nous-contacter", "mentions-legales",
	"contacto", "aviso-legal", "contatti", "note-legali", "contactos", "contactar"}

func fetch(u string, max int64) (string, string, error) {
	req, err := http.NewRequest("GET", u, nil)
	if err != nil {
		return "", "", err
	}
	req.Header.Set("User-Agent", userAgent)
	req.Header.Set("Accept-Language", "fr,es,it,pt,en;q=0.5")
	res, err := httpClient.Do(req)
	if err != nil {
		return "", "", err
	}
	defer res.Body.Close()
	if res.StatusCode >= 400 {
		return "", res.Request.URL.String(), errHTTP(res.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(res.Body, max))
	return string(b), res.Request.URL.String(), err
}

type errHTTP int

func (e errHTTP) Error() string { return "HTTP " + http.StatusText(int(e)) }

func htmlToText(h string) string {
	h = reScript.ReplaceAllString(h, " ")
	h = reTag.ReplaceAllString(h, " ")
	return strings.TrimSpace(reSpace.ReplaceAllString(html.UnescapeString(h), " "))
}

func normaliserURL(site string) string {
	site = strings.TrimSpace(site)
	if site == "" {
		return ""
	}
	if !strings.HasPrefix(site, "http://") && !strings.HasPrefix(site, "https://") {
		site = "https://" + site
	}
	return strings.TrimRight(site, "/")
}

func domaine(u string) string {
	pu, err := url.Parse(normaliserURL(u))
	if err != nil {
		return ""
	}
	return strings.TrimPrefix(strings.ToLower(pu.Hostname()), "www.")
}

// slug : "Airbus Opérations S.A.S." -> ["airbus-operations", "airbusoperations", "airbus"]
func slugs(nom string) []string {
	t := sansAccents(strings.ToLower(nom))
	var b strings.Builder
	for _, r := range t {
		switch {
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			b.WriteRune(r)
		default:
			b.WriteRune(' ')
		}
	}
	stop := map[string]bool{"sa": true, "sas": true, "sasu": true, "sarl": true, "eurl": true, "s": true, "a": true,
		"group": false, "groupe": true, "france": true, "sl": true, "spa": true, "srl": true, "lda": true, "et": true, "de": true, "la": true, "le": true, "les": true, "du": true}
	var w []string
	for _, f := range strings.Fields(b.String()) {
		if !stop[f] {
			w = append(w, f)
		}
	}
	if len(w) == 0 {
		return nil
	}
	if len(w) > 3 {
		w = w[:3]
	}
	out := []string{strings.Join(w, "-"), strings.Join(w, "")}
	if len(w) > 1 && len(w[0]) > 3 {
		out = append(out, w[0])
	}
	seen := map[string]bool{}
	var res []string
	for _, s := range out {
		if !seen[s] {
			seen[s] = true
			res = append(res, s)
		}
	}
	return res
}

var tldPays = map[string]string{"FR": "fr", "ES": "es", "IT": "it", "PT": "pt", "BE": "be", "AD": "ad"}

// DevinerSite essaie nom.fr / nom.com et garde le premier site dont le titre ou la page cite l'entreprise.
func DevinerSite(p *Prospect) string {
	var tlds []string
	if t := tldPays[p.Pays]; t != "" {
		tlds = append(tlds, t)
	}
	tlds = append(tlds, "com")
	ss := slugs(p.Entreprise)
	if len(ss) == 0 {
		return ""
	}
	mot := strings.Split(ss[0], "-")[0]
	for _, s := range ss {
		for _, tld := range tlds {
			u := "https://www." + s + "." + tld
			body, final, err := fetch(u, 300_000)
			if err != nil {
				continue
			}
			low := sansAccents(strings.ToLower(body))
			if strings.Contains(low, mot) {
				return strings.TrimRight(final, "/")
			}
		}
	}
	return ""
}

var mauvaisPrefixes = []string{"noreply", "no-reply", "donotreply", "rgpd", "dpo", "privacy", "gdpr", "cnil",
	"jobs", "job", "recrutement", "careers", "career", "rh", "hr", "candidature", "empleo", "lavora", "webmaster",
	"abuse", "postmaster", "presse", "press", "media", "investor", "ir", "factur", "invoice", "compta"}
var bonsPrefixes = []string{"contact", "info", "bonjour", "hello", "commercial", "sales", "ventes", "direction",
	"accueil", "informacion", "informazioni", "geral", "comercial", "business"}

// ChoisirEmail trie les adresses trouvées : même domaine que le site d'abord, adresses génériques
// de contact ensuite, et écarte RH, RGPD, no-reply et images.
func ChoisirEmail(emails []string, dom string) string {
	type cand struct {
		e     string
		score int
	}
	var cs []cand
	seen := map[string]bool{}
	for _, e := range emails {
		e = strings.ToLower(strings.Trim(e, ".-_"))
		if seen[e] {
			continue
		}
		seen[e] = true
		low := e
		if strings.HasSuffix(low, ".png") || strings.HasSuffix(low, ".jpg") || strings.HasSuffix(low, ".jpeg") ||
			strings.HasSuffix(low, ".gif") || strings.HasSuffix(low, ".webp") || strings.HasSuffix(low, ".svg") ||
			strings.Contains(low, "sentry") || strings.Contains(low, "wixpress") || strings.Contains(low, "example") ||
			strings.Contains(low, "domain.") || strings.Contains(low, "votre") || strings.Contains(low, "@2x") {
			continue
		}
		local, d, _ := strings.Cut(low, "@")
		sc := 0
		bad := false
		for _, m := range mauvaisPrefixes {
			if strings.HasPrefix(local, m) {
				bad = true
			}
		}
		if bad {
			continue
		}
		if dom != "" && (d == dom || strings.HasSuffix(d, "."+dom) || strings.HasSuffix(dom, "."+d)) {
			sc += 10
		}
		for i, m := range bonsPrefixes {
			if strings.HasPrefix(local, m) {
				sc += 5 - i/4
			}
		}
		cs = append(cs, cand{e, sc})
	}
	if len(cs) == 0 {
		return ""
	}
	sort.SliceStable(cs, func(i, j int) bool { return cs[i].score > cs[j].score })
	return cs[0].e
}

func emailsDans(h string) []string {
	h = strings.ReplaceAll(h, "&#64;", "@")
	h = strings.ReplaceAll(h, "[at]", "@")
	h = strings.ReplaceAll(h, "(at)", "@")
	h = strings.ReplaceAll(h, " [@] ", "@")
	return reEmail.FindAllString(html.UnescapeString(h), -1)
}

// Enrichir : trouve le site s'il manque, lit les pages utiles, garde un extrait pour l'IA,
// cherche une adresse de contact et vérifie que le domaine reçoit des emails (MX).
func Enrichir(p *Prospect) {
	if p.SiteWeb == "" {
		p.SiteWeb = DevinerSite(p)
	}
	site := normaliserURL(p.SiteWeb)
	var all []string
	if site != "" {
		for i, page := range pagesContact {
			u := site
			if page != "" {
				u = site + "/" + page
			}
			body, final, err := fetch(u, 1_000_000)
			if err != nil {
				if i == 0 && strings.HasPrefix(site, "https://") {
					// certains sites anciens n'ont que http
					body, final, err = fetch("http://"+strings.TrimPrefix(site, "https://"), 1_000_000)
				}
				if err != nil {
					continue
				}
			}
			if i == 0 {
				p.SiteWeb = strings.TrimRight(final, "/")
				txt := htmlToText(body)
				if m := reTitle.FindStringSubmatch(body); m != nil {
					txt = htmlToText(m[1]) + " — " + txt
				}
				if len(txt) > 3000 {
					txt = txt[:3000]
				}
				p.Extrait = txt
			}
			all = append(all, emailsDans(body)...)
			if len(all) > 0 && i >= 2 {
				break
			}
		}
	}
	if p.Email == "" {
		p.Email = ChoisirEmail(all, domaine(p.SiteWeb))
	}
	p.EmailEtat = VerifierMX(p.Email)
}

func VerifierMX(email string) string {
	if email == "" {
		return "introuvable"
	}
	_, d, ok := strings.Cut(email, "@")
	if !ok || !reEmail.MatchString(email) {
		return "invalide"
	}
	mx, err := net.LookupMX(d)
	if err != nil || len(mx) == 0 {
		return "sans-mx"
	}
	return "ok"
}

var accents = strings.NewReplacer(
	"à", "a", "á", "a", "â", "a", "ä", "a", "ã", "a", "å", "a", "ç", "c", "é", "e", "è", "e", "ê", "e", "ë", "e",
	"í", "i", "ì", "i", "î", "i", "ï", "i", "ñ", "n", "ó", "o", "ò", "o", "ô", "o", "ö", "o", "õ", "o",
	"ú", "u", "ù", "u", "û", "u", "ü", "u", "ÿ", "y", "œ", "oe", "æ", "ae", "&amp;", "&")

func sansAccents(s string) string { return accents.Replace(s) }
