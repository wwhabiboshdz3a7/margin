// Le contenu du site. Une page = un objet. `prix` vaut false si config.afficherPrix est désactivé.
const p = (...x) => x.map((t) => `<p>${t}</p>`).join("");
const bloc = (titre, corps) => `<div class="colonnes"><h2>${titre}</h2><div class="corps">${corps}</div></div>`;
const section = (html, cls = "") => `<section class="bande ${cls}"><div class="dans">${html}</div></section>`;
const appel = (titre, bouton = "Parler de votre projet") =>
  `<section class="bande ciel appel"><div class="dans"><h2>${titre}</h2><a class="bouton" href="/contact/">${bouton}</a></div></section>`;
const questions = (liste) => `<div class="questions">${liste.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>`;

export const ciel = `<svg class="nuages" viewBox="0 0 1280 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
<g fill="#fff"><path opacity=".55" d="M560 118C660 78 850 66 1010 84c90 10 170 26 230 46-120 12-250 14-380 10-110-3-220-8-300-22z"/><path opacity=".8" d="M820 408c70-26 180-34 270-22 60 8 104 18 140 31-76 9-160 11-244 8-66-2-122-7-166-17z"/></g></svg>`;

// Une chaîne de montagnes : chaque sommet a une face éclairée à gauche et une face à l'ombre à droite.
const chaine = (sommets, bas, ombre, clair) => {
  const crete = sommets.map(([x, y]) => `${x} ${y}`).join("L");
  const faces = sommets.map(([x, y], i) => {
    const avant = sommets[i - 1], apres = sommets[i + 1];
    if (!avant || !apres || y > avant[1] || y > apres[1]) return "";
    const h = bas - y;
    return `M${avant[0]} ${avant[1]}L${x} ${y}L${x + h * 0.1} ${y + h * 0.3}L${x - h * 0.08} ${y + h * 0.55}L${x + h * 0.06} ${bas}H${avant[0]}z`;
  }).join("");
  return `<path fill="${ombre}" d="M${crete}V320H0z"/><path fill="${clair}" d="${faces}"/>`;
};
export const montagnes = `<svg class="decor" viewBox="0 0 1280 320" preserveAspectRatio="none" aria-hidden="true" focusable="false">
${chaine([[0, 170], [110, 112], [215, 168], [345, 74], [470, 172], [590, 118], [700, 176], [850, 66], [985, 164], [1110, 92], [1210, 150], [1280, 118]], 320, "#5fb2ee", "#86cbfa")}
${chaine([[0, 226], [70, 196], [150, 238], [262, 150], [390, 246], [500, 194], [610, 250], [742, 164], [880, 244], [1010, 178], [1130, 246], [1230, 190], [1280, 214]], 320, "#a5d8fb", "#dff1ff")}
<path fill="#fff" d="M0 292C140 258 300 254 460 274S760 306 900 284 1160 250 1280 268V321H0z"/></svg>`;

export default ({ prix, manche }) => {
  const depuis = (x) => (prix ? `<span class="prix">dès ${x} €</span>` : "");
  const phrasePrix = (t) => (prix ? t : "");
  return [
    {
      url: "/", menu: null, classe: "accueil",
      titre: "Tramontana, sites, applications et IA sur mesure à Toulouse",
      description: "Agence web à Toulouse. Nous concevons des sites internet, des applications métier et des solutions d'IA sur mesure pour les entreprises.",
      html: `
<section class="heros">${ciel}${montagnes}${manche}
<div class="dans"><div class="texte"><h1>Sites, applications et IA sur mesure, à Toulouse</h1>
<p class="intro">Tramontana conçoit et code les outils dont votre entreprise se sert tous les jours. Vous parlez directement aux trois personnes qui les fabriquent.</p>
<div class="actions"><a class="bouton" href="/contact/">Parler de votre projet</a>${prix ? `<a href="/tarifs/">Voir les prix</a>` : `<a href="/agence/">Qui nous sommes</a>`}</div></div></div></section>

<section class="metiers"><div class="dans"><h2>Trois métiers, une seule équipe</h2>
<p class="intro">Un site amène des clients, une application fait gagner des heures, une IA s'occupe des tâches qui se répètent. Beaucoup de projets mélangent les trois.</p></div>
<div class="fuseau">
<a href="/sites-internet/"><h3>Sites internet</h3><p>Des sites rapides, trouvables sur Google et que vous pouvez modifier vous-même.</p><b>Création de sites</b></a>
<a href="/applications/"><h3>Applications métier</h3><p>Stocks, devis, plannings, interventions : l'outil suit votre façon de travailler, sur téléphone et sur ordinateur.</p><b>Applications sur mesure</b></a>
<a href="/intelligence-artificielle/"><h3>Intelligence artificielle</h3><p>Un assistant branché sur vos documents ou vos mails, hébergé chez un fournisseur ou sur vos machines.</p><b>Solutions d'IA</b></a>
</div></section>

${section(`<div class="tete"><h2>Partir du problème</h2><p class="intro">Pas besoin de cahier des charges pour nous écrire. Voici des situations courantes et ce que nous construirions pour y répondre.</p></div>
<ul class="cas">
<li><h3>Le stock vit dans un tableur que tout le monde modifie</h3><p>Une application de stock sur téléphone, avec un compte par personne et l'historique des mouvements.</p>${depuis("5 250")}</li>
<li><h3>Les mêmes questions reviennent chaque jour par mail</h3><p>Un assistant qui prépare les réponses à partir de vos documents. Votre équipe relit et envoie.</p>${depuis("2 800")}</li>
<li><h3>Personne ne vous trouve en cherchant votre métier</h3><p>Un site de cinq pages construit autour de ce que vos clients tapent dans Google.</p>${depuis("1 400")}</li>
<li><h3>Vos documents ne doivent pas sortir de l'entreprise</h3><p>Un modèle d'IA open source installé sur votre serveur, qui fonctionne sans envoyer vos données ailleurs.</p>${depuis("7 000")}</li>
</ul>`, "pale")}

${section(`<div class="outil"><div><h2>Notre premier client, c'est nous</h2>
<p>Tramontana démarre, et nous n'affichons pas de références que nous n'avons pas. Nous pouvons en revanche vous montrer les outils que nous avons construits pour travailler.</p>
<p>Celui-ci range les fichiers des projets, calcule les devis et prépare les relances. Il s'installe sur téléphone, Windows et Mac, et marche sans connexion.</p>
<div class="actions"><a class="bouton" href="/contact/">Demander une démonstration</a></div></div>
<figure><img src="/assets/appli.webp" width="1600" height="1000" alt="L'application interne de Tramontana : une liste de fichiers de projet, avec un menu à gauche." loading="lazy"><figcaption>Notre application interne. Fichiers et clients d'exemple.</figcaption></figure></div>`, "noir")}

${section(`<div class="tete"><h2>Du premier appel à la mise en ligne</h2><p class="intro">Vous voyez une version qui marche avant la fin du projet, et vous la testez avant qu'elle parte en ligne.</p></div>
<ol class="etapes">
<li><h3>Échange</h3><p>Vous racontez le problème, nous posons des questions. Si un outil existant suffit, nous vous le disons.</p><span>Vous repartez avec un ordre de prix</span></li>
<li><h3>Devis</h3><p>Il liste ce qui est fait, ce qui ne l'est pas, le nombre de jours et le prix.</p><span>Acompte de 30 % à la signature</span></li>
<li><h3>Maquettes</h3><p>Youssef dessine les écrans. Vous les corrigez avant que le code commence.</p><span>Vous validez le dessin</span></li>
<li><h3>Développement</h3><p>Ibrahim code et vous ouvre une version d'essai en ligne, mise à jour au fil du travail.</p><span>Vous testez sur votre téléphone</span></li>
<li><h3>Mise en ligne et suivi</h3><p>Nous mettons en service, puis nous assurons les mises à jour et les petites évolutions si vous le souhaitez.</p><span>${prix ? "Suivi dès 50 € HT par mois" : "Suivi mensuel en option"}</span></li>
</ol>`)}
${appel("Racontez-nous ce qui vous fait perdre du temps")}`,
    },
    {
      url: "/sites-internet/", menu: "Sites", service: "Création de site internet",
      titre: "Création de site internet à Toulouse | Tramontana",
      description: "Création de sites internet pour entreprises à Toulouse : site vitrine, site complet avec blog, boutique en ligne. Rapides et pensés pour Google.",
      h1: "Création de site internet à Toulouse",
      intro: "Un site utile répond à la question du visiteur et lui donne envie d'appeler. Nous l'écrivons, le dessinons et le codons dans cet ordre.",
      html: section(
        bloc("Ce que nous construisons", `<h3>Site vitrine</h3>${p("Une à cinq pages pour présenter votre activité, vos tarifs et vos coordonnées. C'est le bon format pour un artisan, un commerce ou un cabinet." + phrasePrix(" Dès 700 € HT pour une page et 1 400 € HT pour cinq."))}
<h3>Site complet</h3>${p("Une dizaine de pages et un blog, avec une page par service ou par ville. Ce format vise les entreprises qui veulent être trouvées sur plusieurs recherches." + phrasePrix(" Dès 2 450 € HT."))}
<h3>Boutique en ligne</h3>${p("Catalogue, paiement, livraison et suivi des commandes. Nous pouvons la relier à votre logiciel de stock ou de facturation." + phrasePrix(" Dès 4 200 € HT."))}`) +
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
        bloc("Commencer petit", `${p("La première version traite un seul besoin en cinq écrans environ. Votre équipe s'en sert, puis ses remarques décident de la suite." + phrasePrix(" Elle démarre à 5 250 € HT, soit quinze jours de travail."))}
${p("Une application plus large, avec plusieurs rôles et des connexions à vos logiciels de gestion, demande de 35 à 70 jours." + phrasePrix(" Comptez entre 12 250 et 24 500 € HT."))}
<h3>Comptes, droits et sauvegardes</h3>${p("Chaque personne a son compte et ne voit que ce qui la concerne. Les données sont sauvegardées, et vous pouvez les exporter à tout moment dans un format lisible par un tableur.")}`)) +
        section(`<div class="colonnes"><h2>Questions fréquentes</h2>${questions([
          ["L'application peut-elle marcher sans réseau ?", "Oui. Une application web installable garde une copie des données sur l'appareil et se met à jour quand la connexion revient. Il faut le prévoir dès le départ."],
          ["Pouvez-vous la relier à notre logiciel de gestion ?", "Le plus souvent, oui, s'il propose une API ou un export de fichiers. Nous le vérifions avant de chiffrer."],
          ["Que se passe-t-il après la livraison ?", "Le code vous est remis. Vous pouvez prendre un suivi mensuel pour les mises à jour et les petites évolutions" + phrasePrix(", à 100 € HT par mois avec deux heures incluses") + ", ou confier la suite à quelqu'un d'autre."],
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
        bloc("Trois façons de faire", `<h3>Un assistant sur un modèle existant</h3>${p("Nous relions votre outil à un grand modèle du marché. C'est rapide à mettre en place, et vous payez votre consommation directement au fournisseur." + phrasePrix(" Dès 2 800 € HT."))}
<h3>Un agent réglé pour une tâche</h3>${p("L'agent lit une demande, cherche dans vos données, prépare un devis ou une réponse, puis attend une validation. Vous décidez de ce qu'il peut faire seul." + phrasePrix(" Dès 4 200 € HT."))}
<h3>Un modèle open source chez vous</h3>${p("Le modèle tourne sur votre machine ou votre serveur, et vos documents n'en sortent pas. Il faut du matériel adapté, que nous vous aidons à choisir. Nous vérifions aussi que la licence autorise un usage commercial." + phrasePrix(" Dès 7 000 € HT, hors matériel."))}`) +
        bloc("Commencer par un diagnostic", `${phrasePrix(`<p class="chiffre">700 € HT</p>`)}
${p("En deux jours, nous passons en revue vos tâches répétitives, nous estimons ce qu'une IA peut en prendre et nous chiffrons les pistes sérieuses. Il arrive que la réponse soit une simple automatisation, sans IA." + phrasePrix(" Le prix du diagnostic est déduit si vous nous confiez la suite."))}`) +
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
      description: "Les prix de Tramontana : site dès 700 € HT, application métier dès 5 250 € HT, assistant IA dès 2 800 € HT. Un tarif unique de 350 € HT par jour.",
      h1: "Nos tarifs",
      intro: "Tout est calculé sur le même prix de journée. Les montants ci-dessous sont des points de départ, et votre devis donne le prix du projet.",
      html: section(`<div class="colonnes"><div><p class="chiffre">350 €</p><p class="intro">HT par jour, quel que soit le métier</p></div><div class="tarifs">
${[["Sites internet", [["Site d'une page", "2", "dès 700 €"], ["Site vitrine", "4", "dès 1 400 €", "5 pages"], ["Site complet", "7", "dès 2 450 €", "environ 10 pages et un blog"], ["Boutique en ligne", "12", "dès 4 200 €"]]],
   ["Applications", [["Première version", "15", "dès 5 250 €", "web ou PWA, un besoin, 5 écrans"], ["Application complète", "35 à 70", "12 250 à 24 500 €", "plusieurs rôles, liens avec d'autres logiciels"], ["Application mobile", "25", "dès 8 750 €", "publiée sur les stores"]]],
   ["Intelligence artificielle", [["Diagnostic", "2", "700 €", "déduit si vous nous confiez la suite"], ["Assistant sur un modèle existant", "8", "dès 2 800 €"], ["Agent réglé pour une tâche", "12", "dès 4 200 €"], ["Modèle open source chez vous", "20", "dès 7 000 €", "hors matériel"]]]]
  .map(([c, l]) => `<table><caption>${c}</caption><thead><tr><th scope="col">Prestation</th><th scope="col" class="jours">Jours</th><th scope="col">Prix HT</th></tr></thead><tbody>${l.map(([n, j, x, d]) => `<tr><th scope="row">${n}${d ? `<small>${d}</small>` : ""}</th><td class="jours">${j}</td><td>${x}</td></tr>`).join("")}</tbody></table>`).join("")}
<table><caption>Suivi mensuel</caption><thead><tr><th scope="col">Pour</th><th scope="col">Prix HT par mois</th></tr></thead><tbody><tr><th scope="row">Un site<small>1 heure incluse</small></th><td>50 €</td></tr><tr><th scope="row">Une application<small>2 heures incluses</small></th><td>100 €</td></tr><tr><th scope="row">Une solution d'IA<small>4 heures incluses</small></th><td>200 €</td></tr></tbody></table></div></div>`) +
        section(bloc("Ce qui s'ajoute", `${p("L'hébergement, le nom de domaine, la consommation de l'IA chez son fournisseur et le matériel pour une IA installée chez vous restent à votre charge. Nous les chiffrons dans le devis.")}
<h3>Paiement</h3>${p("30 % à la signature. Le calendrier du reste est écrit dans le devis.")}
<h3>Délai court</h3>${p("Une livraison en moins de quatre semaines augmente le prix de 25 %.")}
<h3>Budget serré</h3>${p("Nous retirons des fonctions pour entrer dans votre budget. Elles pourront être ajoutées plus tard.")}`), "pale") + appel("Un prix précis demande une courte conversation", "Demander un devis"),
    },
    {
      url: "/agence/", menu: "L'agence",
      titre: "L'agence : trois frères à Toulouse | Tramontana",
      description: "Tramontana, ce sont trois frères à Toulouse : Ibrahim développe, Youssef dessine, Amine suit les clients. Découvrez comment nous travaillons.",
      h1: "Trois frères et un vent du nord",
      intro: "La tramontane descend des Pyrénées et du Massif central, et chasse les nuages. Nous avons pris son nom italien pour une agence qui aime les outils clairs.",
      html: `<section class="equipe"><div><h3>Ibrahim</h3><strong>Développement</strong><p>Il code les sites, les applications et les outils d'IA, et répond aux questions techniques.</p></div>
<div><h3>Youssef</h3><strong>Design</strong><p>Il dessine l'identité, les maquettes et chaque écran avant qu'il soit codé.</p></div>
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
        bloc("Et le budget", `${p((prix ? "Chez nous, une première version démarre à 5 250 € HT en PWA et à 8 750 € HT en application mobile publiée sur les stores. " : "") + "L'écart vient de la publication, des tests sur chaque système et des règles à respecter pour passer la validation.")}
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
