// Construit le site dans dist/ (HTML pur, aucune dépendance).
//   node build.mjs                      aperçu : pages non indexées, champs manquants surlignés
//   node build.mjs --base=/margin/site/  pareil, pour un site servi dans un sous-dossier
//   node build.mjs --prod               version publique : refuse de sortir s'il manque une information
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import config from "./config.mjs";
import lesPages, { section, bloc, p, fond } from "./src/pages.mjs";
import { logo, icone } from "./src/logo.mjs";

const ici = dirname(fileURLToPath(import.meta.url));
const lire = (f) => readFileSync(join(ici, f), "utf8");
const prod = process.argv.includes("--prod");
const base = process.argv.find((a) => a.startsWith("--base="))?.slice(7) ?? "/";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// 1. Ce qui manque
const libelles = {
  domaine: "nom de domaine", email: "adresse mail", telephone: "numéro de téléphone",
  exploitant: "prénom et nom de l'exploitant, suivis de « EI »", adresse: "adresse de l'entreprise",
  immatriculation: "numéro RCS ou RNE", tva: "numéro de TVA ou mention d'exonération",
  directeurPublication: "nom du directeur de la publication", hebergeur: "nom, adresse et téléphone de l'hébergeur",
  messagerie: "service de messagerie utilisé, et son pays",
};
const valeurs = { ...config, ...config.legal };
const manquants = Object.keys(libelles).filter((k) => !valeurs[k]);
if (prod && manquants.length) {
  console.error("Mise en ligne impossible, il manque dans config.mjs :\n" + manquants.map((k) => `  - ${k} : ${libelles[k]}`).join("\n"));
  process.exit(1);
}
const v = (k) => (valeurs[k] ? esc(valeurs[k]) : `<span class="manque">À compléter : ${libelles[k]}</span>`);
const domaine = config.domaine?.replace(/\/$/, "");

// 2. Contenus qui dépendent de la configuration
const speciaux = {
  "@@CONTACT@@": section(`<div class="colonnes"><div class="corps"><h2>Nous joindre</h2><p>Par mail : ${config.email ? `<a href="mailto:${esc(config.email)}">${esc(config.email)}</a>` : v("email")}</p><p>Par téléphone : ${config.telephone ? `<a href="tel:${config.telephone.replace(/[^+\d]/g, "")}">${esc(config.telephone)}</a>` : v("telephone")}</p><p>L'agence est à Toulouse. Nous travaillons en visio avec le reste de la France.</p></div>
<form id="contact"${config.email ? ` data-mail="${esc(config.email)}"` : ""}>
<div class="demi"><label for="nom">Votre nom</label><input id="nom" name="nom" autocomplete="name" required></div>
<div class="demi"><label for="societe">Entreprise <small>(facultatif)</small></label><input id="societe" name="societe" autocomplete="organization"></div>
<div class="demi"><label for="mail">Adresse mail</label><input id="mail" name="mail" type="email" autocomplete="email" required></div>
<div class="demi"><label for="tel">Téléphone <small>(facultatif)</small></label><input id="tel" name="tel" type="tel" autocomplete="tel"></div>
<div><label for="message">Votre projet</label><textarea id="message" name="message" required></textarea></div>
<p>Vos réponses servent seulement à vous recontacter. Détails sur la page <a href="/confidentialite/">confidentialité</a>.</p>
<button class="bouton">Préparer le message</button><p id="retour" role="status"></p></form></div>`),
  "@@LEGAL@@": section(
    bloc("Éditeur du site", `<ul><li>Exploitant : ${v("exploitant")}</li><li>Nom commercial : ${esc(config.nom)}</li><li>Adresse : ${v("adresse")}</li><li>Mail : ${v("email")}</li><li>Téléphone : ${v("telephone")}</li><li>Immatriculation : ${v("immatriculation")}</li><li>TVA : ${v("tva")}</li><li>Directeur de la publication : ${v("directeurPublication")}</li></ul>`) +
    bloc("Hébergement", p(v("hebergeur"))) +
    bloc("Propriété", p("Les textes, les dessins et le code de ce site appartiennent à l'éditeur. La police Archivo est distribuée sous licence SIL Open Font License.") + p("Le vol de l'accueil est une image de synthèse. Il contient des données Copernicus Sentinel modifiées (2024) et utilise le relief publié par Terrain Tiles (Mapzen, sources : SRTM, EU-DEM, IGN). L'avion vient d'un modèle A320 du projet FlightGear, sous licence GNU GPL v2. Tramontana n'est pas une compagnie aérienne."))),
  "@@CONFIDENTIALITE@@": section(
    bloc("Ce que nous recevons", `${p("Le formulaire de contact prépare un mail que vous envoyez depuis votre propre messagerie. Il contient votre nom, votre adresse mail, votre message et, si vous les donnez, votre entreprise et votre téléphone. Rien n'est enregistré sur ce site.")}${p("Le site ne dépose aucun cookie et n'utilise aucun outil de mesure d'audience. L'hébergeur conserve des journaux techniques, qui contiennent l'adresse IP des visiteurs.")}`) +
    bloc("Pourquoi et combien de temps", p("Nous utilisons ces informations pour répondre à votre demande et préparer un devis (mesures précontractuelles, article 6.1.b du RGPD). Sans suite, nous les effaçons au plus tard trois ans après notre dernier échange.")) +
    bloc("Qui y a accès", `${p("Le responsable du traitement est " + v("exploitant") + ". Seule l'équipe de Tramontana lit les messages.")}${p("Prestataire technique : " + v("messagerie"))}`) +
    bloc("Vos droits", p(`Vous pouvez demander à voir, corriger ou effacer vos données, limiter leur usage ou vous y opposer, en écrivant à ${v("email")}. Vous pouvez aussi saisir la <a href="https://www.cnil.fr/fr/plaintes">CNIL</a>.`))),
};

// 3. Gabarit
// Espaces insécables devant : ; ? ! % € et dans les guillemets, dans le texte seulement.
const typo = (html) => html.replace(/>[^<]+/g, (t) => t.replace(/ ([:;?!%€»])/g, "\u00a0$1").replace(/([Dd]ès|à|et) (?=\d)/g, "$1\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3}\b)/g, "$1\u202f"));
const pages = lesPages({ prix: config.afficherPrix });
const menu = pages.filter((x) => x.menu);
const liens = (actif) => menu.map((m) => `<li><a href="${m.url}"${m.url === actif ? ' aria-current="page"' : ""}>${m.menu}</a></li>`).join("");

const entete = (url) => `<header class="haut"><div class="dans"><a class="marque" href="/" aria-label="${config.nom}, accueil">${logo()}${config.nom}</a>
<nav aria-label="Menu principal"><ul>${liens(url)}</ul></nav><details class="menu"><summary>Menu</summary><ul>${liens(url)}</ul></details></div></header>`;
const pied = `<footer class="pied"><div class="dans"><div><a class="marque" href="/" aria-label="${config.nom}, accueil">${logo()}${config.nom}</a><p>Sites internet, applications métier et intelligence artificielle sur mesure, à Toulouse.</p></div>
<nav aria-label="Services"><ul>${pages.filter((x) => x.service).map((x) => `<li><a href="${x.url}">${{ "/sites-internet/": "Sites internet", "/applications/": "Applications métier", "/intelligence-artificielle/": "Intelligence artificielle" }[x.url]}</a></li>`).join("")}<li><a href="/guides/pwa-ou-application-mobile/">PWA ou application mobile</a></li></ul></nav>
<nav aria-label="Informations"><ul><li><a href="/agence/">L'agence</a></li>${config.afficherPrix ? '<li><a href="/tarifs/">Tarifs</a></li>' : ""}<li><a href="/contact/">Contact</a></li><li><a href="/mentions-legales/">Mentions légales</a></li><li><a href="/confidentialite/">Confidentialité</a></li></ul></nav></div></footer>`;

const corps = (x) => {
  const html = speciaux[x.html] ?? x.html;
  if (!x.h1) return html;
  return `<section class="titre">${fond(x.vue ?? "sites")}<div class="texte"><p class="fil"><a href="/">Accueil</a> / ${x.menu ?? x.h1.split(" :")[0]}</p><h1>${x.h1}</h1>${x.intro ? `<p class="intro">${x.intro}</p>` : ""}</div></section>${html}`;
};

function donnees(x) {
  if (!domaine || x.noindex) return "";
  const org = { "@type": "ProfessionalService", "@id": `${domaine}/#agence`, name: config.nom, url: `${domaine}/`, logo: `${domaine}/assets/icone-512.png`, image: `${domaine}/assets/partage.jpg`, areaServed: ["Toulouse", "Occitanie", "France"], email: config.email, telephone: config.telephone, address: config.legal.adresse };
  const graphe = [org];
  if (x.url === "/") graphe.push({ "@type": "WebSite", "@id": `${domaine}/#site`, name: config.nom, url: `${domaine}/`, inLanguage: "fr", publisher: { "@id": org["@id"] } });
  else graphe.push({ "@type": "BreadcrumbList", itemListElement: [["Accueil", "/"], [x.h1, x.url]].map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: domaine + u })) });
  if (x.service) graphe.push({ "@type": "Service", name: x.service, description: x.description, url: domaine + x.url, areaServed: "France", provider: { "@id": org["@id"] } });
  if (x.article) graphe.push({ "@type": "Article", headline: x.h1, description: x.description, datePublished: x.article, dateModified: x.article, inLanguage: "fr", image: org.image, author: { "@id": org["@id"] }, publisher: { "@id": org["@id"] }, mainEntityOfPage: domaine + x.url });
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graphe }).replace(/</g, "\\u003c")}</script>`;
}

const page = (x) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(x.titre)}</title><meta name="description" content="${esc(x.description)}">
${!prod || x.noindex ? '<meta name="robots" content="noindex">' : ""}
${domaine && !x.introuvable ? `<link rel="canonical" href="${domaine}${x.url}"><meta property="og:url" content="${domaine}${x.url}"><meta property="og:image" content="${domaine}/assets/partage.jpg"><meta name="twitter:card" content="summary_large_image">` : ""}
<meta property="og:type" content="${x.article ? "article" : "website"}"><meta property="og:site_name" content="${config.nom}"><meta property="og:locale" content="fr_FR"><meta property="og:title" content="${esc(x.titre)}"><meta property="og:description" content="${esc(x.description)}">
<meta name="theme-color" content="#5ab8fb"><script>matchMedia("(prefers-reduced-motion:reduce)").matches||document.documentElement.classList.add("anime")</script><link rel="icon" href="/assets/icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icone-180.png">
<link rel="preload" href="/assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">
${donnees(x)}<script type="module" src="/main.js"></script>${x.url === "/" ? '<link rel="modulepreload" href="/vol.mjs"><link rel="modulepreload" href="/trajet.mjs"><link rel="modulepreload" href="/ombrages.mjs"><script type="module" src="/accueil.js"></script>' : ""}</head>
<body class="${x.classe ?? ""}${config.afficherPrix ? "" : " sans-prix"}"><a class="saut" href="#contenu">Aller au contenu</a>
${typo(entete(x.url))}<main id="contenu">${typo(corps(x))}</main>${typo(pied)}</body></html>`;

// 4. Écriture
const dist = join(ici, "dist");
rmSync(dist, { recursive: true, force: true });
const ecrire = (f, s) => { const c = join(dist, f); mkdirSync(dirname(c), { recursive: true }); writeFileSync(c, s); };
const relier = (html) => html.replace(/ (href|src|srcset)="\/(?!\/)/g, ` $1="${base}`);
for (const x of pages) ecrire(x.url.slice(1) + "index.html", relier(page(x)));
ecrire("404.html", relier(page({ url: "/404.html", introuvable: true, noindex: true, titre: `Page introuvable | ${config.nom}`, description: "Cette page n'existe pas.", h1: "Cette page n'existe pas", intro: `L'adresse a peut-être changé. Repartez de l'<a href="/">accueil</a> ou <a href="/contact/">écrivez-nous</a>.`, html: "" })));
ecrire("style.css", lire("src/style.css").replaceAll("url(/", "url("));
for (const f of ["main.js", "accueil.js", "vol.mjs", "trajet.mjs", "ombrages.mjs"]) ecrire(f, lire("src/" + f));
cpSync(join(ici, "assets"), join(dist, "assets"), { recursive: true });
ecrire("assets/icone.svg", icone);
ecrire("robots.txt", prod ? `User-agent: *\nAllow: /\n\nSitemap: ${domaine}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n");
if (domaine) ecrire("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((x) => !x.noindex).map((x) => `<url><loc>${domaine}${x.url}</loc></url>`).join("")}</urlset>\n`);

console.log(`${pages.length} pages construites (${prod ? "version publique" : "aperçu"}).`);
if (manquants.length) console.log("À compléter avant la mise en ligne : " + manquants.join(", "));
