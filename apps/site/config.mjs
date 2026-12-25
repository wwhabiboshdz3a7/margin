// Tout ce qui manque encore avant une mise en ligne se remplit ici.
// `node build.mjs --prod` refuse de construire tant qu'une valeur obligatoire est vide.
export default {
  nom: "Tramontana",
  domaine: null, // ex. "https://tramontana.exemple" (sans / final), une fois le domaine acheté
  email: null,
  telephone: null,

  // Mentions légales (entreprise individuelle). Ces informations seront publiques sur le site.
  legal: {
    exploitant: null, // "Prénom Nom, EI"
    adresse: null,
    immatriculation: null, // numéro RCS et/ou RNE
    tva: null, // numéro de TVA, ou "TVA non applicable, art. 293 B du CGI"
    directeurPublication: null,
    hebergeur: null, // nom, adresse et téléphone de l'hébergeur
    messagerie: null, // service de messagerie qui reçoit les mails, et son pays
  },

  // Prix publics, à 250 € HT par jour. Mettre `false` retire tous les prix du site.
  afficherPrix: true,
};
