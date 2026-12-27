// ─────────────────────────────────────────────────────────────
// RÈGLES DES BOTS : grilles de prix, modèles de mails, checklists.
// Tout ce que disent les bots vient d'ici. Modifiez librement.
// Prix de la grille du 24 décembre 2026 : la grille tarifaire, document privé.
// Minimum = nombre de jours de la grille. Les maximums sont des
// estimations à confirmer avec Youssef.
// ─────────────────────────────────────────────────────────────
window.RULES = {
  tjm: 250, // taux journalier HT en euros

  // Base par type de projet : [jours mini, jours maxi]
  // Le bot prend le premier type dont un mot-clé correspond.
  projectTypes: {
    vitrine:    { label: "Site vitrine",                        days: [4, 7],   keys: ["vitrine", "site"] },
    ecommerce:  { label: "Boutique en ligne",                   days: [12, 20], keys: ["e-commerce", "ecommerce", "boutique"] },
    appcomplet: { label: "Appli métier complète",               days: [35, 70], keys: ["complete", "erp", "crm"] },
    iaopen:     { label: "IA open source chez le client",       days: [20, 35], keys: ["open source", "locale"] },
    iaagent:    { label: "Agent IA réglé pour le client",       days: [12, 20], keys: ["agent"] },
    iaapi:      { label: "Assistant IA via clé API",            days: [8, 15],  keys: ["ia", "assistant", "chatbot", "rag"] },
    mobile:     { label: "Appli mobile (stores)",               days: [25, 45], keys: ["mobile", "android", "ios"] },
    automatisation: { label: "Automatisation simple",          days: [1, 3],   keys: ["automatisation", "automatiser"] },
    appweb:     { label: "Appli métier ou PWA, première version", days: [15, 25], keys: ["web", "metier", "pwa", "saas", "appli"] },
  },

  // Affichés dans la grille seulement (pas de devis guidé)
  fixedPrices: [
    { label: "Site d'une page", days: 2, from: true },
    { label: "Premier diagnostic", text: "offert" },
    { label: "Étude approfondie, si convenue avant (déduite si le client signe)", days: 2 },
    { label: "Suivi d'un site, 1 h incluse", monthly: 40 },
    { label: "Suivi d'une appli, 2 h incluses", monthly: 80 },
    { label: "Suivi d'une IA, 4 h incluses", monthly: 150 },
  ],

  // Jours ajoutés par page / écran au-delà de 5
  perExtraScreen: 0.6,

  options: {
    multilingue:  { label: "Multilingue",                 days: [3, 6] },
    paiement:     { label: "Paiement en ligne",           days: [3, 6] },
    backoffice:   { label: "Back-office / admin",          days: [5, 12] },
    api:          { label: "Intégration API / ERP / CRM",  days: [4, 15] },
    sso:          { label: "Connexion entreprise (SSO)",   days: [3, 6] },
    chatbot:      { label: "Assistant IA intégré",         days: [6, 15] },
    rgpd:         { label: "Audit RGPD / AI Act",          days: [2, 5] },
    maintenance:  { label: "Maintenance 12 mois",          days: [1.92, 7.2] }, // 40 à 150 € par mois
  },

  urgentFactor: 1.25, // livraison en moins de 4 semaines
  urgentMinDays: 10,  // pas de supplément jusqu'à ce nombre de jours
  deposit: 0.3,       // acompte à la signature

  followUps: [
    {
      when: "J+3",
      subject: "Suite à notre échange — {projet}",
      body:
        "Bonjour {prenom},\n\nJe reviens vers vous au sujet de {projet}. Avez-vous eu le temps de parcourir notre proposition ?\n\nJe peux vous la présenter en 15 minutes cette semaine si c'est plus simple.\n\nBonne journée,\n{signature}",
    },
    {
      when: "J+7",
      subject: "Une question sur {projet} ?",
      body:
        "Bonjour {prenom},\n\nJe me permets une relance sur {projet}. Si un point bloque (budget, délai, périmètre), dites-le-moi : on peut découper le projet en lots.\n\nBien à vous,\n{signature}",
    },
    {
      when: "J+14",
      subject: "Je clos le dossier {projet} ?",
      body:
        "Bonjour {prenom},\n\nSans retour de votre part, je considère que le projet n'est pas prioritaire pour le moment et je clos le dossier de mon côté.\n\nSi ce n'est pas le cas, une simple réponse suffit.\n\nCordialement,\n{signature}",
    },
  ],

  coldEmails: {
    fr: {
      subject: "{entreprise} : une idée pour {sujet}",
      body:
        "Bonjour {prenom},\n\nNous accompagnons des entreprises de la région sur des applications sur mesure et des outils IA (assistants internes, automatisation de documents, portails clients).\n\nPour {entreprise}, je pense à {sujet}. Est-ce que 20 minutes la semaine prochaine vous conviendraient pour en parler ?\n\n{signature}",
    },
    es: {
      subject: "{entreprise}: una idea sobre {sujet}",
      body:
        "Hola {prenom}:\n\nAyudamos a empresas a crear aplicaciones a medida y herramientas de IA (asistentes internos, automatización de documentos, portales de clientes).\n\nPara {entreprise}, pienso en {sujet}. ¿Le vendrían bien 20 minutos la semana que viene para hablarlo?\n\n{signature}",
    },
    it: {
      subject: "{entreprise}: un'idea su {sujet}",
      body:
        "Buongiorno {prenom},\n\naiutiamo le aziende a realizzare applicazioni su misura e strumenti di IA (assistenti interni, automazione documentale, portali clienti).\n\nPer {entreprise} penso a {sujet}. Avrebbe 20 minuti la prossima settimana per parlarne?\n\n{signature}",
    },
    pt: {
      subject: "{entreprise}: uma ideia sobre {sujet}",
      body:
        "Olá {prenom},\n\najudamos empresas a criar aplicações à medida e ferramentas de IA (assistentes internos, automação de documentos, portais de clientes).\n\nPara a {entreprise}, penso em {sujet}. Teria 20 minutos na próxima semana para falarmos?\n\n{signature}",
    },
  },

  objections: [
    { keys: ["freelance", "malt", "codeur", "moins cher"], answer: "Mettre en avant la continuité : une équipe de trois, un contrat de maintenance, un interlocuteur unique, et la responsabilité sur le résultat." },
    { keys: ["cher", "prix", "budget", "trop"], answer: "Enlever des fonctions plutôt que baisser le prix de la journée. Pour toute remise, appeler Ibrahim. Proposer aussi un découpage en lots : un premier lot utile en 4 à 6 semaines, le reste ensuite. Rappeler ce que coûte le statu quo (heures perdues × coût horaire)." },
    { keys: ["ia", "risque", "données", "rgpd", "confidentiel"], answer: "Expliquer l'hébergement en Europe ou sur leurs serveurs, les modèles locaux possibles, et proposer l'audit RGPD / AI Act en option." },
    { keys: ["réfléchir", "plus tard", "pas maintenant"], answer: "Demander ce qui manque pour décider et fixer une date de point précise. Puis relance J+7." },
  ],

  checklists: {
    vente: [
      "Créer le dossier client dans l'appli",
      "Appel de découverte (besoin, budget, délai, décideur)",
      "Compte rendu envoyé sous 24 h",
      "Devis envoyé sous 72 h",
      "Relance J+3, J+7, J+14",
      "Signature + acompte reçu",
      "Kick-off planifié",
    ],
    lancement: [
      "Contrat et devis signés, acompte encaissé",
      "Accès reçus (hébergement, domaine, API, comptes)",
      "Dépôt Git créé dans le dossier clients/",
      "Maquettes validées par écrit",
      "Planning partagé avec le client",
      "Point hebdo calé",
    ],
    livraison: [
      "Recette faite avec le client (PV signé)",
      "Mise en production + sauvegardes",
      "Mentions légales, RGPD, cookies",
      "Documentation et accès remis",
      "Facture de solde envoyée",
      "Demande d'avis / recommandation",
      "Proposition du contrat de maintenance",
    ],
    "appel découverte": [
      "Quel problème veut-on résoudre, et combien coûte-t-il aujourd'hui ?",
      "Qui décide, qui signe ?",
      "Budget prévu (fourchette) ?",
      "Date limite et pourquoi ?",
      "Outils déjà en place (ERP, CRM, SSO) ?",
      "Contraintes données / sécurité ?",
    ],
  },

  signature: "L'équipe Tramontana",
};
