// Ce que le tableau affiche. C'est le fichier à changer pour ajouter une tâche ou un document.
// Le dépôt est public : pas de prix plancher, pas de prospect, pas de papier de l'entreprise, pas de clé.

// Derniers chiffres connus de Sellbird, affichés tant que le Mac n'envoie pas les siens.
window.SELLBIRD = { t: Date.parse("2026-12-23T17:32:00+01:00"), entreprises: 1032, fouillees: 960, contacts: 243, verifiees: 12, mails: 28, envoyes: 0 };
window.OBJECTIF = 2000;

// id : ne jamais le réutiliser pour une autre tâche. fin : date limite, facultative.
window.TACHES = [
  { id: "da", t: "Choisir la DA parmi les 20", d: "Le noir et blanc est provisoire.", l: "/amine/da.html", b: "Comparer" },
  { id: "reoon", t: "Décider pour les vérifications Reoon", d: "202 adresses devinées attendent. 10 000 vérifications coûtent environ 12 $, prix à confirmer sur leur page.", l: "https://emailverifier.reoon.com/buy-credits/", b: "Voir le prix" },
  { id: "prive", t: "Passer le dépôt en privé", d: "Il est public aujourd'hui. Tout en bas de la page, « Change repository visibility ».", l: "https://github.com/wwhabiboshdz3a7/margin/settings", b: "Ouvrir" },
  { id: "hall9", t: "Récupérer le dossier du Hall 9", d: "Sur marches-publics.info. Il y a un captcha, donc c'est à toi de le faire.", fin: "2027-01-18T14:00:00+01:00", l: "https://www.marches-publics.info", b: "Ouvrir" },
  { id: "medullienne", t: "Compléter la réponse Médullienne", d: "Le brouillon est écrit. Il manque le dossier complet, à prendre sur demat-ampa.fr.", fin: "2027-01-22T12:00:00+01:00", l: "https://claude.ai/artifact/7j5rADbKPSPhPwqd3ph5gi", b: "Lire le brouillon" },
  { id: "appli", t: "Choisir la première appli à construire", d: "Conseil : « Consignes », le suivi des fûts et des caisses, à tester avec le café.", l: "https://claude.ai/artifact/9tsKoNiVhrWWJtP376LVt2", b: "Voir les 100 idées" },
  { id: "hackathon", t: "Choisir un hackathon à crédits IA", d: "Conseil : Nebius AI Builder. Ouvert jusqu'au 11 mars.", l: "https://claude.ai/artifact/Q1VC7Zi3Dg7rUHDwc73Nrf", b: "Comparer" },
  { id: "vinted", t: "Valider le premier achat Vinted", d: "80 € pour 20 pièces choisies à la main. Les démarches passent avant.", l: "/vinted/#plan", b: "Voir le plan" },
];

// [titre, description, lien, mots pour la recherche]
window.DOCUMENTS = [
  ["Pour vendre", [
    ["Guide de prospection", "Comment écrire à un prospect, et quoi demander en rendez-vous.", "/amine/documents/guide-prospection.html", "mail amine"],
    ["Présentation de l'agence", "Le vocabulaire, l'offre et l'équipe.", "/amine/documents/presentation-agence.pdf", "pdf amine"],
    ["Missions d'Amine", "Le détail, écrit le 23 décembre au matin.", "/amine/documents/missions-amine.pdf", "pdf"],
    ["Réponses aux marchés", "Brouillons pour la Médullienne et le Hall 9.", "https://claude.ai/artifact/7j5rADbKPSPhPwqd3ph5gi", "appel offres boamp"],
  ]],
  ["Pour décider", [
    ["100 idées d'applis", "Avec celle conseillée en premier.", "https://claude.ai/artifact/9tsKoNiVhrWWJtP376LVt2", "consignes application"],
    ["Hackathons à crédits IA", "Ceux où participer suffit, et les programmes pour startups.", "https://claude.ai/artifact/Q1VC7Zi3Dg7rUHDwc73Nrf", "nebius aws"],
    ["Rapports de départ", "Projet, canaux, noms, marché européen, aides publiques.", "https://claude.ai/artifact/Ac6BFbNuVQipkYQThxRgGG", "europe aides etude"],
  ]],
  ["Pour construire", [
    ["Outils GitHub", "Les outils retenus, leurs licences et comment les installer.", "https://claude.ai/artifact/HKTzGRaYEhCRTG6zve7sYH", "ollama anythingllm open source"],
    ["Site Tramontana", "L'aperçu du site public. Il n'est pas en ligne.", "https://claude.ai/artifact/6E5H7JWcdrgpghym7WQxnt", "seo vitrine"],
  ]],
  ["Achat-revente", [
    ["Vinted avec 150 €", "Les règles, les démarches et le premier achat.", "https://claude.ai/artifact/GHwNJfaCzgP9uNwLffpvua", "siret"],
    ["Grossistes et prix", "Relevés le 23 décembre.", "https://claude.ai/artifact/UWMv5pLf7ifZRPB6KotVMQ", "ealyx vinqa emmaus"],
  ]],
];
