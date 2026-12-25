// Le contenu du site. Une page = un objet. `prix` vaut false si config.afficherPrix est désactivé.
const p = (...x) => x.map((t) => `<p>${t}</p>`).join("");
const bloc = (titre, corps) => `<div class="colonnes"><h2>${titre}</h2><div class="corps">${corps}</div></div>`;
const section = (html, cls = "") => `<section class="bande ${cls}"><div class="dans">${html}</div></section>`;
// La fin de chaque page : la piste de nuit, et l'avion qui décolle pendant qu'on descend.
const appel = (titre, bouton = "Parler de votre projet", texte = "") =>
  `<section class="envol" data-scene="envol"><div class="colle"><canvas aria-hidden="true"></canvas><div class="dans"><h2>${titre}</h2>${texte ? `<p class="intro">${texte}</p>` : ""}<a class="bouton" href="/contact/">${bouton}</a></div></div></section>`;
const questions = (liste) => `<div class="questions">${liste.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>`;

// Le chargement de l'accueil : une carte d'embarquement, déchirée quand le décor est prêt.
const dents = Array.from({ length: 31 }, (_, i) => [((i * 37) % 11) + (i % 2 ? 5 : 0), (i / 30) * 100]); // largeur 0 à 15 px
const barres = Array.from({ length: 46 }, (_, i) => { const l = 1 + ((i * 7) % 4); return `<i style="width:${l}px;margin-right:${1 + ((i * 5) % 3)}px"></i>`; }).join("");
const embarquement = `<div class="embarquement" role="status" aria-label="Chargement"><div class="billet" aria-hidden="true">
<div class="corps" style="clip-path:polygon(0 0,${dents.map(([x, y]) => `calc(100% - ${16 - x}px) ${y.toFixed(1)}%`).join(",")},0 100%)"><b class="bandeau">Tramontana<span>Carte d'embarquement</span></b>
<dl><div><dt>Passager</dt><dd>Vous</dd></div><div class="grand"><dt>De</dt><dd>Votre idée</dd></div><div class="grand"><dt>Vers</dt><dd>Mise en ligne</dd></div></dl><div class="code">${barres}</div></div>
<div class="souche" style="clip-path:polygon(${dents.map(([x, y]) => `${x}px ${y.toFixed(1)}%`).join(",")},100% 100%,100% 0)"><b class="bandeau">Départ</b><dl><div><dt>Lieu</dt><dd>Toulouse</dd></div><div><dt>Siège</dt><dd>1A</dd></div><div><dt>Porte</dt><dd>Ouverte</dd></div></dl></div></div></div>`;

export default ({ prix }) => {
  const depuis = (x) => (prix ? `<span class="prix">dès ${x} € HT</span>` : "");
  const phrasePrix = (t) => (prix ? t : "");
  return [
    {
      url: "/", menu: null, classe: "accueil",
      titre: "Tramontana, sites, applications et IA sur mesure à Toulouse",
      description: "Agence web à Toulouse. Nous concevons des sites internet, des applications métier et des solutions d'IA sur mesure pour les entreprises.",
      html: `
${embarquement}
<div class="ciel-fixe" aria-hidden="true"><canvas id="vol"></canvas></div>

<section class="escale depart" id="depart"><div class="tenu"><div class="mots"><h1>Sites, applications et IA sur mesure, à Toulouse</h1>
<p class="intro">Tramontana conçoit et code les outils dont votre entreprise se sert tous les jours. Vous parlez directement aux trois personnes qui les fabriquent.</p>
<div class="actions"><a class="bouton" href="/contact/">Parler de votre projet</a>${prix ? `<a href="/tarifs/">Voir les prix</a>` : `<a href="/agence/">Qui nous sommes</a>`}</div></div></div></section>

<section class="escale" id="applications">
<div class="carte claire"><h2>Applications métier</h2><p>Stocks, devis, plannings, interventions : l'outil suit votre façon de travailler, sur téléphone et sur ordinateur.</p>
<ul class="cas"><li><h3>Le stock vit dans un tableur que tout le monde modifie</h3><p>Une application de stock sur téléphone, avec un compte par personne et l'historique des mouvements.</p>${depuis("3 750")}</li></ul>
<a class="bouton" href="/applications/">Applications sur mesure</a></div>
<div class="carte claire"><h2>Notre premier client, c'est nous</h2>
<img src="/assets/appli.webp" width="1600" height="1000" alt="L'application interne de Tramontana : une liste de fichiers de projet, avec un menu à gauche." loading="lazy">
<p>Tramontana démarre, et nous n'affichons pas de références que nous n'avons pas. Nous pouvons vous montrer l'application que nous avons construite pour travailler : elle range les fichiers, calcule les devis et prépare les relances, même sans connexion.</p>
<a class="bouton" href="/contact/">Demander un accès de démonstration</a></div>
</section>

<section class="escale droite" id="ia">
<svg class="constellation" viewBox="0 0 520 300" aria-hidden="true"><path pathLength="1" d="M60 280 64 40 150 26 236 48 322 82 408 128 462 170 M64 100 146 108 224 122 300 148 378 182 440 206 462 170 M150 26 146 108 M236 48 224 122 M322 82 300 148 M408 128 378 182 M64 40 64 100"/><g>${[[60,280],[64,40],[150,26],[236,48],[322,82],[408,128],[462,170],[64,100],[146,108],[224,122],[300,148],[378,182],[440,206]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 3 : 5}"/>`).join("")}</g></svg>
<div class="carte"><h2>Intelligence artificielle</h2><p>Un assistant qui répond à partir de vos documents, ou un agent qui prépare vos factures pendant que vous faites autre chose. Quelqu'un de chez vous garde la main sur ce qui part.</p>
<ul class="cas"><li><h3>Les mêmes questions reviennent chaque jour par mail</h3><p>Un assistant qui prépare les réponses à partir de vos documents. Votre équipe relit et envoie.</p>${depuis("2 000")}</li></ul>
<a class="bouton" href="/intelligence-artificielle/">Solutions d'IA</a></div>
<div class="carte"><h2>Vos données peuvent rester chez vous</h2><p>Un modèle d'IA open source s'installe sur votre propre serveur. Il fonctionne sans envoyer vos documents ailleurs.</p>${depuis("5 000")}
<p>Et parfois, un simple bouton suffit. Le premier diagnostic est offert, et il sert aussi à vous le dire.</p></div>
</section>

<section class="escale" id="sites">
<div class="carte claire"><h2>Sites internet</h2><p>Des sites rapides, trouvables sur Google et que vous pouvez modifier vous-même. Vitrine, site complet avec un blog ou boutique en ligne.</p>
<ul class="cas"><li><h3>Personne ne vous trouve en cherchant votre métier</h3><p>Un site de cinq pages construit autour de ce que vos clients tapent dans Google.</p>${depuis("1 000")}</li></ul>
<a class="bouton" href="/sites-internet/">Création de sites</a></div>
</section>

<section class="escale methode" id="methode"><div class="tenu"><div class="plan"><h2>Du premier appel à la mise en ligne</h2>
<ol class="etapes">
<li><h3>Échange</h3><p>Vous racontez le problème, nous posons des questions. Si un outil existant suffit, nous vous le disons.</p><span>Premier diagnostic offert</span></li>
<li><h3>Devis</h3><p>Il liste ce qui est fait, ce qui ne l'est pas, le nombre de jours et le prix.</p><span>Acompte de 30 % à la signature</span></li>
<li><h3>Maquettes</h3><p>Youssef vous propose plusieurs directions graphiques. Vous choisissez, puis il dessine les écrans.</p><span>Rien n'est codé avant votre accord</span></li>
<li><h3>Développement</h3><p>Ibrahim vous présente une version qui marche en partage d'écran. Vous dites ce qui ne va pas, il corrige.</p><span>Vous testez avant la mise en ligne</span></li>
<li><h3>Mise en ligne</h3><p>L'outil part en service. Nous corrigeons sans frais les pannes de notre fait, et les petites retouches sont offertes pendant 30 jours.</p><span>${prix ? "Suivi mensuel en option, dès 40 € HT" : "Suivi mensuel en option"}</span></li>
</ol><div class="feux" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div></div></section>

<section class="escale" id="questions"><div class="carte claire"><h2>Les questions qu'on nous pose avant de signer</h2>
${questions([
  ["Combien de temps faut-il ?", "Une automatisation simple demande une journée de travail, un site de cinq pages environ quatre jours, une première version d'application une quinzaine. Le devis donne la date."],
  ["Et si je veux changer quelque chose après la livraison ?", "Les petites retouches sont offertes pendant 30 jours. Un nouveau module fait l'objet d'un devis à tarif réduit, puisque la base existe déjà. Avec un suivi mensuel, les évolutions courantes sont comprises dans vos heures."],
  ["Mes données restent-elles chez moi ?", "Elles le peuvent. Nous savons installer un modèle d'IA sur votre propre machine, et vos documents n'en sortent pas."],
  ["À qui appartient le code ?", "À vous. Il vous est remis à la livraison."],
])}</div></section>

<section class="escale arrivee" id="arrivee"><div class="tenu"><div class="mots"><h2>Prenez votre envol avec nous</h2><p class="intro">Racontez-nous ce qui vous fait perdre du temps. Le premier diagnostic est offert.</p><div class="actions"><a class="bouton" href="/contact/">Parler de votre projet</a></div></div></div></section>

<nav class="route" aria-label="Étapes du vol"><i></i>${[["depart", "Départ"], ["applications", "Applications"], ["ia", "IA"], ["sites", "Sites"], ["methode", "Méthode"], ["questions", "Questions"], ["arrivee", "Arrivée"]].map(([id, n]) => `<a href="#${id}"><span>${n}</span></a>`).join("")}</nav>`,
    },
    {
      url: "/sites-internet/", menu: "Sites", service: "Création de site internet",
      titre: "Création de site internet à Toulouse | Tramontana",
      description: "Création de sites internet pour entreprises à Toulouse : site vitrine, site complet avec blog, boutique en ligne. Rapides et pensés pour Google.",
      h1: "Création de site internet à Toulouse",
      intro: "Un site utile répond à la question du visiteur et lui donne envie d'appeler. Nous l'écrivons, le dessinons et le codons dans cet ordre.",
      html: section(
        bloc("Ce que nous construisons", `<h3>Site vitrine</h3>${p("Une à cinq pages pour présenter votre activité, vos tarifs et vos coordonnées. C'est le bon format pour un artisan, un commerce ou un cabinet." + phrasePrix(" Dès 500 € HT pour une page et 1 000 € HT pour cinq."))}
<h3>Site complet</h3>${p("Une dizaine de pages et un blog, avec une page par service ou par ville. Ce format vise les entreprises qui veulent être trouvées sur plusieurs recherches." + phrasePrix(" Dès 1 750 € HT."))}
<h3>Boutique en ligne</h3>${p("Catalogue, paiement, livraison et suivi des commandes. Nous pouvons la relier à votre logiciel de stock ou de facturation." + phrasePrix(" Dès 3 000 € HT."))}`) +
        bloc("Être trouvé sur Google", `${p("Personne ne peut promettre la première place, et méfiez-vous de ceux qui le font. Ce que nous maîtrisons, c'est tout ce que Google lit sur votre site :")}
<ul><li>une page par sujet recherché, avec le vocabulaire de vos clients ;</li><li>des titres, des descriptions et des liens internes rédigés pour chaque page ;</li><li>des pages légères, qui s'affichent vite avec une connexion mobile ;</li><li>des données structurées, pour que Google comprenne qui vous êtes et où vous travaillez ;</li><li>une fiche Google Business Profile reliée au site, indispensable pour une activité locale.</li></ul>
${p("Un nouveau site met en général plusieurs mois à se placer. Nous branchons Google Search Console dès la mise en ligne pour que vous voyiez les recherches qui amènent du monde.")}`) +
        bloc("Ce qui vous appartient", `${p("Le nom de domaine est acheté à votre nom, et le code et les textes vous sont remis à la livraison. Si vous changez de prestataire, vous partez avec le site.")}
${p("Nous écrivons aussi les mentions légales et la page de confidentialité avec vous. Sans traceur publicitaire, le site peut souvent se passer de bandeau de cookies.")}`)) +
        section(`<div class="colonnes"><h2>Questions fréquentes</h2>${questions([
          ["Combien de temps faut-il pour faire un site ?", "Un site de cinq pages demande environ quatre jours de travail. Le délai réel dépend surtout de vos retours sur les maquettes et de l'arrivée des textes et des photos."],
          ["Pourrai-je modifier le site moi-même ?", "Oui, si vous en avez besoin. Nous ajoutons alors un espace où vous changez les textes et les images sans toucher au code. Dites-le avant le devis, car ce choix change la façon de construire le site."],
          ["Pouvez-vous reprendre un site existant ?", "Oui. Nous regardons d'abord ce qui fonctionne et les pages déjà visibles sur Google, pour rediriger leurs adresses et ne pas perdre leur position."],
          ["Travaillez-vous hors de Toulouse ?", "Oui, partout en France, en visio et par téléphone. Nous nous déplaçons à Toulouse et dans ses environs."],
        ])}</div>`, "pale") + appel("Un site à créer ou à refaire ?"),
    },
    {
      url: "/applications/", menu: "Applications", service: "Développement d'application métier",
      titre: "Application métier sur mesure à Toulouse | Tramontana",
      description: "Développement d'applications métier et de PWA sur mesure à Toulouse : stocks, devis, plannings, interventions. Sur téléphone et ordinateur.",
      h1: "Application métier sur mesure",
      intro: "Quand un tableur ne suffit plus et qu'aucun logiciel du commerce ne colle à votre façon de travailler, nous construisons l'outil qui manque.",
      html: section(
        bloc("Quand le sur-mesure vaut le coût", `${p("Un logiciel existant coûte presque toujours moins cher. Regardez-le d'abord. Le sur-mesure devient intéressant dans ces cas :")}
<ul><li>vous ressaisissez les mêmes informations dans deux ou trois outils ;</li><li>votre équipe est sur le terrain et note sur papier ce qu'elle recopie le soir ;</li><li>vous payez un gros logiciel pour n'en utiliser qu'un écran ;</li><li>un fichier partagé bloque toute l'entreprise quand il se casse.</li></ul>`) +
        bloc("Le bon format", `<table class="empile"><caption>Trois façons de livrer une application</caption><thead><tr><th scope="col">Format</th><th scope="col">Pour qui</th><th scope="col">À savoir</th></tr></thead><tbody>
<tr><th scope="row">Application web installable (PWA)</th><td data-l="Pour qui">Équipes de terrain, outils internes</td><td data-l="À savoir">Une seule version pour iPhone, Android et ordinateur, sans passer par les stores</td></tr>
<tr><th scope="row">Application mobile</th><td data-l="Pour qui">Produit destiné au grand public</td><td data-l="À savoir">Publiée sur l'App Store et Google Play, après leur validation</td></tr>
<tr><th scope="row">Logiciel Windows ou Mac</th><td data-l="Pour qui">Postes fixes, travail hors connexion</td><td data-l="À savoir">S'installe comme un logiciel classique</td></tr></tbody></table>
${p(`Vous hésitez entre les deux premiers ? Nous avons écrit un <a href="/guides/pwa-ou-application-mobile/">guide pour choisir entre PWA et application mobile</a>.`)}`) +
        bloc("Commencer petit", `${p("La première version traite un seul besoin en cinq écrans environ. Votre équipe s'en sert, puis ses remarques décident de la suite." + phrasePrix(" Elle démarre à 3 750 € HT, soit quinze jours de travail."))}
${p("Une application plus large, avec plusieurs rôles et des connexions à vos logiciels de gestion, demande de 35 à 70 jours." + phrasePrix(" Comptez entre 8 750 et 17 500 € HT."))}
<h3>Comptes, droits et sauvegardes</h3>${p("Chaque personne a son compte et ne voit que ce qui la concerne. Les données sont sauvegardées, et vous pouvez les exporter à tout moment dans un format lisible par un tableur.")}`)) +
        section(`<div class="colonnes"><h2>Questions fréquentes</h2>${questions([
          ["L'application peut-elle marcher sans réseau ?", "Oui. Une application web installable garde une copie des données sur l'appareil et se met à jour quand la connexion revient. Il faut le prévoir dès le départ."],
          ["Pouvez-vous la relier à notre logiciel de gestion ?", "Le plus souvent, oui, s'il propose une API ou un export de fichiers. Nous le vérifions avant de chiffrer."],
          ["Que se passe-t-il après la livraison ?", "Le code vous est remis. Vous pouvez prendre un suivi mensuel pour les mises à jour et les petites évolutions" + phrasePrix(", à 80 € HT par mois avec deux heures incluses") + ", ou confier la suite à quelqu'un d'autre."],
          ["Qui héberge les données ?", "Un hébergeur situé en Europe, choisi avec vous, ou votre propre serveur si vous en avez un."],
        ])}</div>`, "pale") + appel("Décrivez-nous le tableur que vous ne supportez plus"),
    },
    {
      url: "/intelligence-artificielle/", menu: "IA", service: "Intégration d'intelligence artificielle",
      titre: "Intelligence artificielle pour entreprises à Toulouse | Tramontana",
      description: "Assistant sur vos documents, agent IA, modèle open source installé chez vous : des solutions d'intelligence artificielle sur mesure, à Toulouse.",
      h1: "L'intelligence artificielle dans votre entreprise",
      intro: "Nous branchons une IA sur une tâche précise de votre entreprise, avec une personne de chez vous qui garde la main sur ce qui part.",
      html: section(
        bloc("Trois façons de faire", `<h3>Un assistant pour toute l'équipe</h3>${p("Chacun lui parle en français, à l'écrit ou à la voix, et il répond à partir de vos documents. Le comptable et l'atelier n'ont pas besoin des mêmes informations, donc chacun a ses propres accès." + phrasePrix(" Dès 2 000 € HT sur un modèle existant."))}
<h3>Un agent pour une tâche précise</h3>${p("L'assistant discute, l'agent exécute : enregistrer une entrée de stock, préparer une facture, remplir le tableau des commandes du jour. Vous décidez de ce qu'il peut faire sans validation." + phrasePrix(" Dès 3 000 € HT."))}
<h3>Un modèle open source chez vous</h3>${p("Le modèle tourne sur votre machine ou votre serveur, et vos documents n'en sortent pas. Nous l'adaptons à votre métier et nous vous aidons à choisir le matériel, qui vous reste. Si l'activité grandit, on ajoute des agents sur la même installation." + phrasePrix(" Dès 5 000 € HT, hors matériel."))}`) +
        bloc("Parfois, un bouton suffit", `${p("Certaines tâches se répètent toujours à l'identique. Un clic, et c'est fait : pas besoin d'IA." + phrasePrix(" Une automatisation de ce type démarre à 250 € HT."))}
${p("Pour choisir, nous commençons par un premier diagnostic, offert. Vous nous montrez vos tâches répétitives, et nous vous disons laquelle mérite une IA, une automatisation ou rien du tout.")}`) +
        bloc("Ce qu'une IA fait mal", `${p("Un modèle de langage peut inventer une réponse et la présenter avec assurance. Nous concevons donc l'outil avec cette limite en tête :")}
<ul><li>il répond à partir de vos documents et cite le passage utilisé ;</li><li>il dit qu'il ne sait pas quand rien ne correspond ;</li><li>une personne valide avant tout envoi à un client ;</li><li>nous le testons sur de vraies questions de votre équipe avant la mise en service.</li></ul>`)) +
        section(`<div class="colonnes"><h2>Questions fréquentes</h2>${questions([
          ["Nos données serviront-elles à entraîner un modèle ?", "Avec un modèle installé chez vous, non : rien ne sort. Avec un fournisseur en ligne, cela dépend de son contrat. Nous le lisons avec vous avant de choisir."],
          ["Et le RGPD ?", "Nous listons les données personnelles que l'outil traite, où elles vont et combien de temps elles restent. Si le projet est sensible, votre délégué à la protection des données participe dès le début."],
          ["Combien coûte l'usage au quotidien ?", "Avec un fournisseur en ligne, le prix dépend du volume de texte traité, et nous l'estimons dans le devis. Avec un modèle chez vous, vous payez le matériel et l'électricité."],
          ["Faut-il des connaissances techniques ?", "Non. Votre équipe se sert de l'outil dans une page web, dans sa messagerie ou dans un logiciel qu'elle connaît déjà. Nous la formons à la livraison."],
        ])}</div>`, "pale") + appel("Quelle tâche aimeriez-vous ne plus faire ?"),
    },
    prix && {
      url: "/tarifs/", menu: "Tarifs",
      titre: "Tarifs : site internet, application, IA | Tramontana",
      description: "Les prix de Tramontana : site dès 500 € HT, application métier dès 3 750 € HT, assistant IA dès 2 000 € HT. Un tarif unique de 250 € HT par jour.",
      h1: "Nos tarifs",
      intro: "Tout est calculé sur le même prix de journée. Les montants ci-dessous sont des points de départ, et votre devis donne le prix du projet.",
      html: section(`<div class="colonnes"><div><p class="chiffre">250 €</p><p class="intro">HT par jour, quel que soit le métier</p></div><div class="tarifs">
${[["Sites internet", [["Site d'une page", "2", "dès 500 €"], ["Site vitrine", "4", "dès 1 000 €", "5 pages"], ["Site complet", "7", "dès 1 750 €", "environ 10 pages et un blog"], ["Boutique en ligne", "12", "dès 3 000 €"]]],
   ["Applications", [["Première version", "15", "dès 3 750 €", "web ou PWA, un besoin, 5 écrans"], ["Application complète", "35 à 70", "8 750 à 17 500 €", "plusieurs rôles, liens avec d'autres logiciels"], ["Application mobile", "25", "dès 6 250 €", "publiée sur les stores"]]],
   ["IA et automatisation", [["Premier diagnostic", "", "offert"], ["Étude approfondie", "2", "500 €", "si elle est convenue avant, déduite si vous continuez avec nous"], ["Automatisation d'une seule tâche", "1", "dès 250 €"], ["Assistant sur un modèle existant", "8", "dès 2 000 €"], ["Agent réglé pour une tâche", "12", "dès 3 000 €"], ["Modèle open source chez vous", "20", "dès 5 000 €", "hors matériel"]]]]
  .map(([c, l]) => `<table><caption>${c}</caption><thead><tr><th scope="col">Prestation</th><th scope="col" class="jours">Jours</th><th scope="col">Prix HT</th></tr></thead><tbody>${l.map(([n, j, x, d]) => `<tr><th scope="row">${n}${d ? `<small>${d}</small>` : ""}</th><td class="jours">${j}</td><td>${x}</td></tr>`).join("")}</tbody></table>`).join("")}
<table><caption>Suivi mensuel</caption><thead><tr><th scope="col">Pour</th><th scope="col">Prix HT par mois</th></tr></thead><tbody><tr><th scope="row">Un site<small>1 heure incluse</small></th><td>40 €</td></tr><tr><th scope="row">Une application<small>2 heures incluses</small></th><td>80 €</td></tr><tr><th scope="row">Une solution d'IA<small>4 heures incluses</small></th><td>150 €</td></tr></tbody></table></div></div>`) +
        section(bloc("Ce qui s'ajoute", `${p("L'hébergement, le nom de domaine, la consommation de l'IA chez son fournisseur et le matériel pour une IA installée chez vous restent à votre charge. Nous les chiffrons dans le devis.")}
<h3>Paiement</h3>${p("30 % à la signature. Le calendrier du reste est écrit dans le devis.")}
<h3>Délai court</h3>${p("Les petits projets se livrent vite, sans supplément. Au-delà de dix jours de travail, une livraison en moins de quatre semaines augmente le prix de 25 %.")}
<h3>Après la livraison</h3>${p("Les pannes de notre fait sont corrigées sans frais et les petites retouches sont offertes pendant 30 jours. Un nouveau module se fait sur devis, à tarif réduit.")}
<h3>Budget serré</h3>${p("Nous retirons des fonctions pour entrer dans votre budget. Elles pourront être ajoutées plus tard.")}`), "pale") + appel("Un prix précis demande une courte conversation", "Demander un devis"),
    },
    {
      url: "/agence/", menu: "L'agence",
      titre: "L'agence : trois frères à Toulouse | Tramontana",
      description: "Tramontana, ce sont trois frères à Toulouse : Ibrahim développe, Youssef dessine, Amine suit les clients. Découvrez comment nous travaillons.",
      h1: "Trois frères et un vent du nord",
      intro: "La tramontane descend des Pyrénées et du Massif central, et chasse les nuages. Nous avons pris son nom italien pour une agence qui aime les outils clairs.",
      html: `<section class="equipe"><div><h3>Ibrahim</h3><strong>Développement</strong><p>Il code les sites, les applications et les outils d'IA, et répond aux questions techniques.</p></div>
<div><h3>Youssef</h3><strong>Design</strong><p>Il propose plusieurs directions graphiques, puis dessine chaque écran avant qu'il soit codé.</p></div>
<div><h3>Amine</h3><strong>Relation client</strong><p>Il est votre premier contact. Il écoute le besoin, prépare le devis et suit le projet avec vous.</p></div></section>` +
        section(bloc("Notre façon de travailler", `<h3>Vous parlez à ceux qui font</h3>${p("Nous sommes trois, sans sous-traitant caché. La personne qui vous explique un choix technique est celle qui l'a codé.")}
<h3>Nous travaillons avec l'IA, et nous relisons</h3>${p("Elle nous aide à écrire du code et à préparer des maquettes. Un humain relit tout ce qui part chez vous, du devis au code livré.")}
<h3>Nous débutons, et nous le disons</h3>${p("L'agence est jeune. Avant de signer, demandez-nous une démonstration de nos propres outils ou un premier lot limité, pour juger sur pièces.")}`) +
        bloc("Où nous travaillons", p("Nous sommes basés à Toulouse et nous nous déplaçons dans les environs. Pour le reste de la France et l'étranger, tout se fait en visio et par écrit. Nous répondons en français et en anglais."))) + appel("Faisons connaissance"),
    },
    {
      url: "/guides/pwa-ou-application-mobile/", menu: null, article: "2026-12-23",
      titre: "PWA ou application mobile : comment choisir | Tramontana",
      description: "PWA ou application mobile native ? Coût, notifications, mode hors ligne, présence sur les stores : les différences concrètes pour une entreprise.",
      h1: "PWA ou application mobile : comment choisir",
      intro: "Pour un outil interne, la PWA suffit presque toujours. Pour un produit que le public doit trouver dans l'App Store, il faut une application mobile.",
      html: section(
        bloc("La PWA en deux phrases", p("Une PWA (Progressive Web App) est un site qui s'installe sur le téléphone avec son icône et s'ouvre en plein écran. Elle garde des données sur l'appareil, donc elle peut fonctionner sans réseau.")) +
        bloc("Les différences qui comptent", `<table class="empile"><caption>PWA et application mobile comparées</caption><thead><tr><th scope="col">Critère</th><th scope="col">PWA</th><th scope="col">Application mobile</th></tr></thead><tbody>
${[["Installation", "Depuis le navigateur, par un lien ou un QR code", "Depuis l'App Store ou Google Play"], ["Versions à maintenir", "Une seule pour tous les appareils", "Une par système, ou un outil qui produit les deux"], ["Mises à jour", "Immédiates", "Après validation du store, puis téléchargement"], ["Notifications", "Oui. Sur iPhone, l'utilisateur doit d'abord l'ajouter à l'écran d'accueil", "Oui"], ["Appareil photo, position", "Oui", "Oui"], ["Bluetooth, widgets, tâches de fond", "Limité, surtout sur iPhone", "Oui"], ["Être découvert par le public", "Par Google et vos liens", "Par la recherche des stores"], ["Frais des stores", "Aucun", "Un compte développeur chez Apple et chez Google"]].map(([a, b, c]) => `<tr><th scope="row">${a}</th><td data-l="PWA">${b}</td><td data-l="Application mobile">${c}</td></tr>`).join("")}</tbody></table>`) +
        bloc("Trois cas concrets", `<h3>Des techniciens qui remplissent des fiches chez les clients</h3>${p("PWA. Ils l'installent en scannant un QR code, elle marche dans une cave sans réseau, et une correction arrive chez tout le monde le jour même.")}
<h3>Une carte de fidélité pour les clients d'un commerce</h3>${p("PWA dans la plupart des cas. Un client au comptoir ouvre plus volontiers un lien qu'il ne télécharge une application.")}
<h3>Une application de sport reliée à une montre</h3>${p("Application mobile. Elle a besoin de tourner en arrière-plan et de parler à un appareil en Bluetooth.")}`) +
        bloc("Et le budget", `${p((prix ? "Chez nous, une première version démarre à 3 750 € HT en PWA et à 6 250 € HT en application mobile publiée sur les stores. " : "") + "L'écart vient de la publication, des tests sur chaque système et des règles à respecter pour passer la validation.")}
${p(`On peut aussi commencer par une PWA et passer aux stores plus tard, en réutilisant une bonne partie du travail. C'est souvent ce que nous conseillons pour une <a href="/applications/">application métier</a>.`)}`)) + appel("Vous hésitez encore ? Décrivez-nous l'usage"),
    },
    {
      url: "/contact/", menu: "Contact",
      titre: "Contact : parlez-nous de votre projet | Tramontana",
      description: "Contactez Tramontana, agence web à Toulouse, pour un site internet, une application métier ou une solution d'IA. Quelques lignes suffisent.",
      h1: "Parlez-nous de votre projet",
      intro: "Quelques lignes suffisent : ce qui coince aujourd'hui, qui s'en servira et pour quand. Amine vous répond.",
      html: "@@CONTACT@@",
    },
    {
      url: "/mentions-legales/", menu: null, noindex: true,
      titre: "Mentions légales | Tramontana", description: "Mentions légales du site Tramontana.",
      h1: "Mentions légales", html: "@@LEGAL@@",
    },
    {
      url: "/confidentialite/", menu: null, noindex: true,
      titre: "Confidentialité | Tramontana", description: "Les données que le site Tramontana reçoit, leur usage et vos droits.",
      h1: "Confidentialité", html: "@@CONFIDENTIALITE@@",
    },
  ].filter(Boolean);
};
export { section, bloc, p };
