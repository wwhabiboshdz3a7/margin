package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Statuts d'un prospect, dans l'ordre du parcours.
const (
	StNouveau    = "nouveau"    // trouvé, pas encore préparé
	StPret       = "pret"       // note + email rédigés, à relire
	StApprouve   = "approuve"   // relu et validé : part au prochain envoi
	StEnvoye     = "envoye"     // premier email parti
	StRelance    = "relance"    // relance partie, séquence terminée
	StRepondu    = "repondu"    // a répondu : on ne relance plus
	StDesinscrit = "desinscrit" // a demandé à ne plus recevoir d'email
	StRejete     = "rejete"     // écarté à la relecture
	StErreur     = "erreur"     // envoi impossible (voir Erreur)
)

type Prospect struct {
	ID                 int       `json:"id"`
	Entreprise         string    `json:"entreprise"`
	SIREN              string    `json:"siren,omitempty"`
	Pays               string    `json:"pays"` // FR, ES, IT, PT...
	Ville              string    `json:"ville,omitempty"`
	Secteur            string    `json:"secteur,omitempty"`
	Taille             string    `json:"taille,omitempty"`
	SiteWeb            string    `json:"site_web,omitempty"`
	Contact            string    `json:"contact,omitempty"`
	Fonction           string    `json:"fonction,omitempty"`
	Email              string    `json:"email,omitempty"`
	EmailEtat          string    `json:"email_etat,omitempty"` // ok, sans-mx, introuvable
	Source             string    `json:"source"`
	Extrait            string    `json:"extrait,omitempty"` // texte du site, pour l'IA
	Score              int       `json:"score"`
	Note               string    `json:"note,omitempty"`
	Objet              string    `json:"objet,omitempty"`
	Corps              string    `json:"corps,omitempty"`
	RelanceObjet       string    `json:"relance_objet,omitempty"`
	RelanceCorps       string    `json:"relance_corps,omitempty"`
	Statut             string    `json:"statut"`
	Consentement       bool      `json:"consentement"`
	PreuveConsentement string    `json:"preuve_consentement,omitempty"`
	EnvoyeLe           time.Time `json:"envoye_le,omitempty"`
	RelanceLe          time.Time `json:"relance_le,omitempty"`
	MessageID          string    `json:"message_id,omitempty"`
	Boite              string    `json:"boite,omitempty"`       // boîte qui a envoyé le premier email ; la relance part de la même
	PiedInclus         bool      `json:"pied_inclus,omitempty"` // mail importé qui a déjà son pied de désinscription
	Reponse            string    `json:"reponse,omitempty"`     // début de la réponse reçue
	ReponduLe          time.Time `json:"repondu_le,omitempty"`
	ReponseBrouillon   string    `json:"reponse_brouillon,omitempty"` // réponse proposée par l'IA, à relire
	Erreur             string    `json:"erreur,omitempty"`
	CreeLe             time.Time `json:"cree_le"`
}

// Les deux façons de brancher l'IA.
const (
	IAOllama = "ollama"
	IAAPI    = "api"
)

type Config struct {
	NomAgence        string   `json:"nom_agence"`
	Expediteur       string   `json:"expediteur"` // prénom nom qui signe
	Offre            string   `json:"offre"`      // ce que l'agence vend, pour l'IA
	Signature        string   `json:"signature"`
	Adresse          string   `json:"adresse"` // adresse postale, obligatoire dans le pied
	SMTPHote         string   `json:"smtp_hote"`
	SMTPPort         int      `json:"smtp_port"`
	SMTPUtil         string   `json:"smtp_util"`
	SMTPMotDePasse   string   `json:"smtp_mdp"`
	De               string   `json:"de"` // adresse d'envoi
	IMAPHote         string   `json:"imap_hote"`
	IMAPPort         int      `json:"imap_port"`
	LimiteJour       int      `json:"limite_jour"`
	DelaiSec         int      `json:"delai_sec"`
	HeureDebut       int      `json:"heure_debut"`
	HeureFin         int      `json:"heure_fin"`
	JoursRelance     int      `json:"jours_relance"` // 0 = pas de relance
	IA               string   `json:"ia"`            // "ollama" (sur le PC) ou "api" (clé compatible OpenAI)
	OllamaURL        string   `json:"ollama_url"`
	Modele           string   `json:"modele"`
	APIURL           string   `json:"api_url"` // jusqu'à /v1, sans /chat/completions
	APICle           string   `json:"api_cle"`
	APIModele        string   `json:"api_modele"`
	PaysConsentement []string `json:"pays_consentement"`
	Boites           []Boite  `json:"boites"`         // boîtes en plus de la principale : les envois tournent entre toutes
	EnvoiAutorise    bool     `json:"envoi_autorise"` // coupé par défaut : rien ne part tant que ce n'est pas coché
	sansJSON         bool     // appel à l'IA qui attend du texte libre (brouillon de réponse)
}

func defaultConfig() Config {
	return Config{
		SMTPPort: 587, IMAPPort: 993,
		LimiteJour: 25, DelaiSec: 240, HeureDebut: 9, HeureFin: 17, JoursRelance: 4,
		IA: IAOllama, OllamaURL: "http://127.0.0.1:11434", Modele: "agence",
		APIURL: "https://openrouter.ai/api/v1", APIModele: "qwen/qwen4-35b-a3b",
		PaysConsentement: []string{"ES", "IT"},
		NomAgence:        "Tramontana", Expediteur: "Amine",
		Offre: "Agence web basée à Toulouse : sites sur mesure et surtout applications d'IA pour les entreprises " +
			"(assistants internes sur les documents de l'entreprise, automatisation de tâches répétitives, " +
			"outils métier connectés à leurs données).",
	}
}

type LogLine struct {
	T   time.Time `json:"t"`
	Msg string    `json:"msg"`
}

type Data struct {
	Config     Config         `json:"config"`
	Prospects  []*Prospect    `json:"prospects"`
	NextID     int            `json:"next_id"`
	ListeNoire []string       `json:"liste_noire"` // emails et "@domaine" désinscrits ou rejetés
	EnvoisJour map[string]int `json:"envois_jour"` // "2026-12-20" -> total, "2026-12-20 boite@x.fr" -> par boîte
	Journal    []LogLine      `json:"journal"`
}

func clesDoublon(p *Prospect) []string {
	if e := strings.ToLower(strings.TrimSpace(p.Email)); e != "" {
		return []string{"e:" + e}
	}
	k := []string{"n:" + strings.ToLower(strings.TrimSpace(p.Entreprise)) + "|" + p.Pays}
	if p.SIREN != "" {
		k = append(k, "s:"+p.SIREN)
	}
	return k
}

type Store struct {
	index map[string]bool // clés de doublon, construites au premier ajout
	mu    sync.Mutex
	path  string
	D     Data
}

func OpenStore(dir string) (*Store, error) {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	s := &Store{path: filepath.Join(dir, "prospection.json")}
	s.D.Config = defaultConfig()
	b, err := os.ReadFile(s.path)
	if err == nil {
		if err := json.Unmarshal(b, &s.D); err != nil {
			return nil, err
		}
	} else if !os.IsNotExist(err) {
		return nil, err
	}
	if s.D.EnvoisJour == nil {
		s.D.EnvoisJour = map[string]int{}
	}
	if s.D.NextID == 0 {
		s.D.NextID = 1
	}
	return s, nil
}

// saveLocked écrit le fichier ; l'appelant tient s.mu.
func (s *Store) saveLocked() error {
	b, err := json.MarshalIndent(&s.D, "", " ")
	if err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

func (s *Store) logLocked(msg string) {
	s.D.Journal = append(s.D.Journal, LogLine{T: time.Now(), Msg: msg})
	if n := len(s.D.Journal); n > 500 {
		s.D.Journal = s.D.Journal[n-500:]
	}
}

func (s *Store) Log(msg string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.logLocked(msg)
	_ = s.saveLocked()
}

func (s *Store) findLocked(id int) *Prospect {
	for _, p := range s.D.Prospects {
		if p.ID == id {
			return p
		}
	}
	return nil
}

// addLocked ajoute un prospect s'il n'existe pas déjà : même email ; sans email, même SIREN ou même nom+pays.
// Deux personnes d'une même entreprise, avec deux adresses différentes, sont gardées toutes les deux.
func (s *Store) addLocked(p *Prospect) bool {
	if s.index == nil {
		s.index = map[string]bool{}
		for _, o := range s.D.Prospects {
			for _, k := range clesDoublon(o) {
				s.index[k] = true
			}
		}
	}
	cles := clesDoublon(p)
	for _, k := range cles {
		if s.index[k] {
			return false
		}
	}
	for _, k := range cles {
		s.index[k] = true
	}
	p.ID = s.D.NextID
	s.D.NextID++
	if p.Statut == "" {
		p.Statut = StNouveau
	}
	p.CreeLe = time.Now()
	s.D.Prospects = append(s.D.Prospects, p)
	return true
}

func (s *Store) blockedLocked(email string) bool {
	e := strings.ToLower(strings.TrimSpace(email))
	at := strings.LastIndex(e, "@")
	for _, b := range s.D.ListeNoire {
		if b == e || (at >= 0 && b == e[at:]) {
			return true
		}
	}
	return false
}

func (s *Store) blockLocked(entry string) {
	entry = strings.ToLower(strings.TrimSpace(entry))
	if entry == "" {
		return
	}
	for _, b := range s.D.ListeNoire {
		if b == entry {
			return
		}
	}
	s.D.ListeNoire = append(s.D.ListeNoire, entry)
}
