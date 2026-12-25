package main

import (
	"fmt"
	"strings"
)

func langue(pays string) string {
	switch pays {
	case "FR", "BE", "LU", "MC", "CH":
		return "fr"
	case "ES", "AD":
		return "es"
	case "IT", "SM":
		return "it"
	case "PT", "BR":
		return "pt"
	}
	return "en"
}

var nomLangue = map[string]string{"fr": "français", "es": "espagnol", "it": "italien", "pt": "portugais", "en": "anglais"}

// Règles par pays, affichées dans l'appli. Ce n'est pas un avis juridique.
var reglesPays = map[string]string{
	"FR": "France : email B2B sans consentement préalable permis si le message concerne la fonction de la personne, avec identité de l'expéditeur et moyen simple de se désinscrire (CNIL).",
	"ES": "Espagne : consentement préalable exigé pour tout email commercial, même entre entreprises (LSSI art. 21). Sans consentement noté, l'envoi est bloqué.",
	"IT": "Italie : consentement préalable exigé, y compris pour les adresses d'entreprise (Codice privacy art. 130, Garante). Sans consentement noté, l'envoi est bloqué.",
	"IE": "Irlande : email B2B permis vers l'adresse d'une société (personne morale) avec identité de l'expéditeur et désinscription ; consentement exigé pour un indépendant ou une adresse privée (S.I. 336/2011, reg. 13).",
	"PT": "Portugal : envoi permis aux adresses génériques d'entreprise avec désinscription ; consentement exigé pour l'adresse personnelle d'un salarié (DL 7/2004).",
}

func consentementRequis(cfg *Config, pays string) bool {
	for _, c := range cfg.PaysConsentement {
		if strings.EqualFold(strings.TrimSpace(c), pays) {
			return true
		}
	}
	return false
}

// PeutEnvoyer dit si un premier email peut partir vers ce prospect, et sinon pourquoi.
func PeutEnvoyer(cfg *Config, p *Prospect, bloque bool) (bool, string) {
	switch {
	case cfg.NomAgence == "" || cfg.Adresse == "" || cfg.De == "":
		return false, "réglages incomplets : nom de l'agence, adresse postale et adresse d'envoi sont obligatoires"
	case p.Email == "":
		return false, "pas d'adresse email"
	case p.EmailEtat == "sans-mx" || p.EmailEtat == "invalide":
		return false, "adresse invalide (le domaine ne reçoit pas d'email)"
	case p.EmailEtat == "devine":
		return false, "adresse devinée, pas vérifiée : la corriger ou la vérifier avant l'envoi"
	case bloque:
		return false, "adresse désinscrite ou en liste noire"
	case consentementRequis(cfg, p.Pays) && !p.Consentement:
		return false, fmt.Sprintf("consentement préalable requis pour %s : cocher « consentement » et noter la preuve", p.Pays)
	case strings.TrimSpace(p.Objet) == "" || strings.TrimSpace(p.Corps) == "":
		return false, "email pas encore rédigé"
	}
	return true, ""
}

// PiedDePage : identité de l'expéditeur, origine des données (RGPD art. 14) et désinscription.
func PiedDePage(cfg *Config, p *Prospect) string {
	src := p.Source
	if src == "" {
		src = "sources publiques"
	}
	switch langue(p.Pays) {
	case "es":
		return fmt.Sprintf("--\n%s · %s\nHemos obtenido su dirección de %s. Si no desea recibir más mensajes, responda «BAJA» y no le volveremos a escribir.", cfg.NomAgence, cfg.Adresse, src)
	case "it":
		return fmt.Sprintf("--\n%s · %s\nAbbiamo ottenuto il suo indirizzo da %s. Se non desidera ricevere altri messaggi, risponda «CANCELLA» e non le scriveremo più.", cfg.NomAgence, cfg.Adresse, src)
	case "pt":
		return fmt.Sprintf("--\n%s · %s\nObtivemos o seu endereço em %s. Se não quiser receber mais mensagens, responda «REMOVER» e não voltaremos a escrever.", cfg.NomAgence, cfg.Adresse, src)
	case "en":
		return fmt.Sprintf("--\n%s · %s\nWe found your address on %s. If you'd rather not hear from us, reply \"STOP\" and we won't write again.", cfg.NomAgence, cfg.Adresse, src)
	}
	return fmt.Sprintf("--\n%s · %s\nVos coordonnées professionnelles proviennent de : %s. Pour ne plus recevoir de message de notre part, répondez simplement « STOP ».", cfg.NomAgence, cfg.Adresse, src)
}

// Mots qui valent désinscription dans une réponse, dans les langues ciblées.
var motsStop = []string{"stop", "désinscri", "desinscri", "unsubscribe", "ne plus recevoir", "retirez", "supprimez",
	"baja", "darme de baja", "no me escriba", "cancella", "cancellami", "disiscriv", "non scriv",
	"remover", "remova", "descadastr", "não quero receber", "nao quero receber", "remove me"}

func estDesinscription(texte string) bool {
	t := strings.ToLower(texte)
	for _, m := range motsStop {
		if strings.Contains(t, m) {
			return true
		}
	}
	return false
}

// corpsFinal : le mail tel qu'il part, avec notre pied légal sauf si le mail importé a déjà le sien.
func corpsFinal(cfg *Config, p *Prospect, corps string) string {
	if p.PiedInclus {
		return corps
	}
	return corps + "\n\n" + PiedDePage(cfg, p)
}
