// Le dashboard. Le contenu arrive chiffré ; le code de la personne l'ouvre ici, dans son navigateur.
"use strict";
{
const QUI = document.body.dataset.qui, RACINE = "../espace/coffre/";
const $ = (s, d = document) => d.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Espaces insécables du français.
const t = (s) => esc(s).replace(/ ([:;?!»€%$])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3}\b)/g, "$1\u202f");
const garde = { lire: (k, d) => { try { return JSON.parse(localStorage.getItem(`${QUI}.${k}`)) ?? d; } catch { return d; } }, ecrire: (k, v) => { try { localStorage.setItem(`${QUI}.${k}`, JSON.stringify(v)); return true; } catch { return false; } }, oter: (k) => { try { localStorage.removeItem(`${QUI}.${k}`); } catch {} } };
const dire = (m) => { let e = $("#dit"); if (!e) { e = document.createElement("div"); e.id = "dit"; e.role = "status"; document.body.append(e); } e.textContent = m; clearTimeout(dire.x); dire.x = setTimeout(() => (e.textContent = ""), 3500); };
let D, code;

/* Ouvrir le coffre */
const octets = async (f) => { const r = await fetch(RACINE + f, { cache: "no-cache" }); if (!r.ok) throw new Error("reseau"); return new Uint8Array(await r.arrayBuffer()); };
const ouvrirAvec = async (cle, o) => new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.subarray(0, 12) }, cle, o.subarray(12)));
async function ouvrir(c) {
  const o = await octets(QUI + ".bin");
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(c), "PBKDF2", false, ["deriveKey"]);
  const cle = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: o.subarray(0, 16), iterations: 200000 }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await ouvrirAvec(cle, o.subarray(16))));
}
async function entrer(c, discret) {
  try { D = await ouvrir(c); } catch (e) {
    $("#refus").textContent = e.message === "reseau" ? "Pas de réseau. Réessaie dans un instant." : "Ce code n'ouvre pas cet espace. Vérifie qu'il est complet.";
    if (e.message !== "reseau" && discret) garde.oter("code");
    return;
  }
  code = c; garde.ecrire("code", c); construire();
}

/* Dates */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const jour = (s) => new Date(s + "T12:00:00");
const dit = (s, o = { weekday: "long", day: "numeric", month: "long" }) => jour(s).toLocaleDateString("fr-FR", o).replace(/\b1 /, "1er ");
const ecart = (s) => Math.round((jour(s) - jour(iso(new Date()))) / 864e5);
const delai = (s) => { const n = ecart(s); return n < 0 ? `En retard, c'était ${dit(s)}` : n === 0 ? "Aujourd'hui" : n === 1 ? "Demain" : `Avant ${dit(s)}`; };

/* Le ciel suit l'heure */
function ciel() {
  const h = new Date().getHours() + new Date().getMinutes() / 60, r = document.documentElement.style;
  const [n, c1, c2, ct, astre] = h < 7 || h >= 19.5 ? [1, "#081a33", "#17426e", "#fff", "#f4f1e4"] : h < 9 ? [0, "#8fc9f2", "#ffd9ae", "#0a0a0a", "#ffd23f"] : h < 17 ? [0, "#74c5ff", "#a9dcff", "#0a0a0a", "#ffd23f"] : [0, "#7db4e6", "#ffb27d", "#0a0a0a", "#ffe07a"];
  const p = n ? 0.5 : (h - 7) / 12.5;
  document.body.classList.toggle("nuit", !!n);
  for (const [k, v] of Object.entries({ c1, c2, ct, astre, x: `${34 + p * 14}%`, y: `${n ? 12 : 52 - Math.sin(p * Math.PI) * 44}%` })) r.setProperty("--" + k, v);
}
function vent() {
  const z = $(".vent"); z.innerHTML = mancheSVG({ t: 0.6, vent: 0.86 });
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const b = z.querySelectorAll(".m-bande"), o = $(".m-ombre", z), r = $(".m-reflet", z), e = $(".m-bouche", z), br = $(".m-bras", z);
  let vu = true, id = 0;
  const pas = (ms) => { const s = ms / 1000, m = manche(s, 0.8 + 0.12 * Math.sin(s * 0.6)); m.bandes.forEach((d, i) => b[i].setAttribute("d", d)); o.setAttribute("d", m.ombre); r.setAttribute("d", m.reflet); br.setAttribute("d", m.bras); for (const k of ["cx", "cy", "rx", "ry"]) e.setAttribute(k, m.bouche[k]); e.setAttribute("transform", `rotate(${m.bouche.rot} ${m.bouche.cx} ${m.bouche.cy})`); id = vu ? requestAnimationFrame(pas) : 0; };
  new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && !id) id = requestAnimationFrame(pas); }).observe(z);
}

/* Pièces communes */
const ETATS = { bloque: "Bloqué", cours: "En cours", attente: "À toi de jouer", prevu: "Prévu", fait: "Fait" };
const etat = (e) => `<span class="etat e-${e}">${e === "attente" ? "En attente" : ETATS[e]}</span>`;
const projet = (id) => D.projets.find((p) => p.id === id);
const nom = (id) => D.equipe.find((e) => e.id === id).nom;
const cleT = (x) => `${x.qui}|${x.texte}`;
const faites = () => garde.lire("faites", []);
const listeT = (l, avecProjet = true) => l.length ? `<ul class="taches">${l.map((x) => { const i = D.taches.indexOf(x), fait = faites().includes(cleT(x)); return `<li><input type="checkbox" id="t${i}" data-tache="${i}"${fait ? " checked" : ""}><div><label for="t${i}">${t(x.texte)}</label>${x.detail ? `<p>${t(x.detail)}</p>` : ""}<div class="pied">${x.quand && !fait ? `<span class="${ecart(x.quand) < 0 ? "retard" : ""}">${delai(x.quand)}</span>` : ""}${avecProjet && projet(x.projet) ? `<button type="button" class="lien" data-projet="${x.projet}">${t(projet(x.projet).nom)}</button>` : ""}</div></div></li>`; }).join("")}</ul>` : `<p class="sous">Rien à faire ici pour l'instant.</p>`;
const trier = (l) => [...l].sort((a, b) => faites().includes(cleT(a)) - faites().includes(cleT(b)) || (a.quand || "9").localeCompare(b.quand || "9"));
const dates = (l) => `<ul class="dates">${l.map((d) => `<li><b>${dit(d.jour)}${d.heure ? `, ${d.heure}` : ""}</b>${t(d.texte)}</li>`).join("")}</ul>`;

/* Calendrier */
let mois = null, choisi = null;
function calendrier() {
  mois ??= new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12);
  const a = mois.getFullYear(), m = mois.getMonth(), vides = (new Date(a, m, 1).getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate();
  const evts = (j) => [...D.dates.filter((d) => d.jour === j).map((d) => ({ ...d })), ...D.taches.filter((x) => x.qui === vuPar && x.quand === j && !faites().includes(cleT(x))).map((x) => ({ jour: j, texte: x.texte }))];
  const cases = [...Array(vides).fill(""), ...Array.from({ length: n }, (_, i) => iso(new Date(a, m, i + 1, 12)))];
  while (cases.length % 7) cases.push("");
  const lignes = []; for (let i = 0; i < cases.length; i += 7) lignes.push(cases.slice(i, i + 7));
  const auj = iso(new Date());
  const suite = D.dates.filter((d) => d.jour >= auj).slice(0, 5);
  return `<div class="cal"><div class="mois"><button type="button" data-mois="-1" aria-label="Mois précédent">←</button><h3>${mois.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())}</h3><button type="button" data-mois="1" aria-label="Mois suivant">→</button></div>
<table><thead><tr>${["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((j) => `<th scope="col">${j}</th>`).join("")}</tr></thead><tbody>${lignes.map((l) => `<tr>${l.map((j) => { if (!j) return "<td></td>"; const k = +j.slice(8), c = j === auj ? ' class="auj"' : "", e = evts(j); return `<td>${e.length ? `<button type="button"${c} data-jour="${j}" aria-pressed="${choisi === j}" aria-label="${dit(j)}, ${e.length} chose${e.length > 1 ? "s" : ""}">${k}</button>` : `<span${c}>${k}</span>`}</td>`; }).join("")}</tr>`).join("")}</tbody></table>
<div aria-live="polite">${choisi && evts(choisi).length ? dates(evts(choisi)) : suite.length ? `<h3 style="margin-top:20px">Les prochaines dates</h3>${dates(suite)}` : ""}</div></div>`;
}

/* Notes et fichiers, gardés sur l'appareil */
const base = () => new Promise((ok, non) => { const r = indexedDB.open("tramontana-" + QUI, 1); r.onupgradeneeded = () => r.result.createObjectStore("notes", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const notes = async (mode, f) => { const b = await base(); return new Promise((ok, non) => { const x = b.transaction("notes", mode), q = f(x.objectStore("notes")); x.oncomplete = () => { ok(q.result); b.close(); }; x.onerror = () => non(x.error); }); };
let lesNotes = [], fichiers = [];
const formulaire = (p = "") => `<form class="depot" id="depot"><h3>Déposer une note ou un fichier</h3><label for="n-texte">Ta note</label><textarea id="n-texte" placeholder="Ce que le client a dit, un retour de réunion…"></textarea><label for="n-projet">Le projet</label><select id="n-projet">${D.projets.map((x) => `<option value="${x.id}"${x.id === p ? " selected" : ""}>${esc(x.nom)}</option>`).join("")}</select><div><input type="file" id="n-fic" multiple><label class="fic" for="n-fic" id="n-noms">Glisse tes fichiers ici, ou touche pour choisir</label></div><button class="bouton">Garder</button><p class="sous">Ça reste sur cet appareil. Pour l'envoyer aux autres, touche Partager et choisis Discord.</p></form>`;
const listeN = (l) => l.length ? `<ul class="notes">${l.map((n) => `<li><b>${t(projet(n.projet)?.nom ?? "Sans projet")}, ${new Date(n.id).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</b><p>${t(n.texte)}</p>${n.fichiers.map((f, i) => `<div><button type="button" class="lien" data-fichier="${n.id}:${i}">${esc(f.name)}</button></div>`).join("")}<div class="pied"><button type="button" class="lien" data-partager="${n.id}">Partager</button><button type="button" class="lien" data-oter="${n.id}">Supprimer</button></div></li>`).join("")}</ul>` : `<p class="sous">Rien pour l'instant. Ta première note apparaîtra ici.</p>`;

/* GitHub : l'état réel du dépôt, lu directement dans l'interface publique de GitHub */
let depot = garde.lire("depot", null), depotErreur = "", enLecture = false;
const propre = (x) => String(x).split("\n")[0].replace(/\s*\(#\d+\)$/, "").replace(new RegExp(D.github.masquer, "gi"), "IA");
const quand = (d) => { const n = Math.round((Date.now() - new Date(d)) / 6e4); return n < 1 ? "à l'instant" : n < 60 ? `il y a ${n} min` : new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }); };
async function lireDepot(force) {
  if (!D.github || enLecture || (!force && depot && Date.now() - depot.lu < 3e5)) return;
  enLecture = true;
  const api = async (c) => { const r = await fetch(`https://api.github.com/repos/${D.github.depot}/${c}`, { headers: { Accept: "application/vnd.github+json" } }); if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "limite" : "reseau"); return r.json(); };
  try {
    const [prs, faits, pages] = await Promise.all([api("pulls?state=open&per_page=30"), api("commits?sha=main&per_page=20"), api("actions/workflows/pages.yml/runs?branch=main&per_page=1")]);
    const p = pages.workflow_runs[0];
    depot = { lu: Date.now(), prs: prs.map((x) => ({ n: x.number, titre: propre(x.title), url: x.html_url, maj: x.updated_at, brouillon: x.draft })), faits: faits.map((x) => ({ titre: propre(x.commit.message), url: x.html_url, date: x.commit.committer.date })), pages: p && { statut: p.status, issue: p.conclusion, date: p.updated_at, url: p.html_url } };
    depotErreur = ""; garde.ecrire("depot", depot);
  } catch (e) { depotErreur = e.message === "limite" ? "GitHub limite le nombre de lectures. Réessaie dans une heure." : "GitHub ne répond pas."; }
  enLecture = false;
  if (vue === "github" || vue === "jour") afficher();
}
const lienDe = (n, u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t(n)}</a>`;
const vueDepot = () => {
  const haut = `<div class="tete"><h2>En direct de GitHub</h2><button type="button" class="bouton" data-actualiser="1"${enLecture ? " disabled" : ""}>${enLecture ? "Lecture…" : "Actualiser"}</button></div>`;
  if (!depot) return haut + `<p role="status">${depotErreur || "Lecture du dépôt…"}</p>`;
  const p = depot.pages, jours = Object.groupBy ? Object.groupBy(depot.faits, (f) => iso(new Date(f.date))) : depot.faits.reduce((o, f) => ((o[iso(new Date(f.date))] ??= []).push(f), o), {});
  return haut + `<p class="sous" role="status">${depotErreur ? depotErreur + " " : ""}Lu ${quand(depot.lu)}. La page se remet à jour toute seule tant qu'elle est ouverte.</p>
<div class="deux" style="margin-top:28px"><section><h3>À valider par toi</h3>${depot.prs.length ? `<ul class="flux">${depot.prs.map((x) => `<li><b>${t(x.titre)}</b>${D.github.notes[x.n] ? `<p>${t(D.github.notes[x.n])}</p>` : ""}<p class="sous">PR ${x.n}${x.brouillon ? ", brouillon" : ""}, modifiée ${quand(x.maj)}</p>${lienDe("Relire sur GitHub", x.url)}</li>`).join("")}</ul>` : `<p class="sous">Rien à valider. Tout est fusionné.</p>`}
<div class="bloc"><h3>Ce qui est fait</h3>${Object.entries(jours).map(([j, l]) => `<p class="jourf">${dit(j).replace(/^./, (c) => c.toUpperCase())}</p><ul class="flux court">${l.map((f) => `<li>${lienDe(f.titre, f.url)}</li>`).join("")}</ul>`).join("")}</div></section>
<aside class="cote"><div class="bloc"><h3>Mise en ligne</h3>${p ? `<p><span class="etat e-${p.statut !== "completed" ? "cours" : p.issue === "success" ? "fait" : "bloque"}">${p.statut !== "completed" ? "En cours" : p.issue === "success" ? "En ligne" : "En échec"}</span></p><p style="margin-top:12px">${p.statut === "completed" && p.issue !== "success" ? "La dernière version n'est pas passée. L'ancienne reste affichée." : `Le site, les 20 DA et les dashboards. Dernière mise en ligne : ${quand(p.date)}.`}</p>${lienDe("Voir le détail", p.url)}` : `<p class="sous">Aucune mise en ligne trouvée.</p>`}</div><div class="bloc"><h3>Le dépôt</h3><p>${lienDe("Ouvrir le dépôt", `https://github.com/${D.github.depot}`)}</p></div></aside></div>`;
};
// Le contenu chiffré est relu aussi, sauf pendant qu'une note est en train d'être écrite.
async function relire() {
  if (document.hidden) return;
  lireDepot();
  try { const n = await ouvrir(code); if (JSON.stringify(n) !== JSON.stringify(D) && !$("#n-texte")?.value && !fichiers.length) { D = n; afficher(); } } catch {}
}

/* Les vues */
let vuPar = QUI, vue = "jour", fiche = null, complet = garde.lire("complet", false);
const VUES = {
  jour: () => `<div class="deux"><section><div class="tete"><h2>${vuPar === QUI ? "Ce que tu as à faire" : `Ce que ${nom(vuPar)} a à faire`}</h2>${simple() ? "" : `<div class="qui" role="group" aria-label="Voir les tâches de">${D.equipe.map((e) => `<button type="button" data-qui="${e.id}" aria-pressed="${e.id === vuPar}">${e.id === QUI ? "Moi" : e.nom}</button>`).join("")}</div>`}</div>${D.github && depot?.prs.length && vuPar === QUI ? `<button type="button" class="avis" data-vue="github"><b>${depot.prs.length} ${depot.prs.length > 1 ? "choses" : "chose"} à valider sur GitHub</b><span>Voir</span></button>` : ""}${listeT(trier(D.taches.filter((x) => x.qui === vuPar)))}</section><aside>${calendrier()}</aside></div>`,
  projets: () => `<div class="tete"><h2>Les projets</h2><p class="sous">Touche un projet pour ouvrir son dossier.</p></div><div class="projets">${(simple() ? D.projets.filter((p) => D.taches.some((x) => x.qui === QUI && x.projet === p.id)) : D.projets).map((p) => `<button type="button" data-projet="${p.id}"><h3>${t(p.nom)}</h3><span>${t(p.resume)}</span>${etat(p.etat)}</button>`).join("")}</div>`,
  fiche: () => { const p = projet(fiche), ts = trier(D.taches.filter((x) => x.projet === p.id)), ds = D.dates.filter((d) => d.projet === p.id), ns = lesNotes.filter((n) => n.projet === p.id), ch = Object.entries(p.champs ?? {});
    return `<div class="fiche"><button type="button" class="lien" data-vue="projets">Retour aux projets</button><h2>${t(p.nom)}</h2>${etat(p.etat)}<div class="deux"><div><p class="ou">${t(p.ou)}</p>${p.table ? `<table class="prix"><tbody>${p.table.map(([a, b]) => `<tr><td>${t(a)}</td><td>${t(b)}</td></tr>`).join("")}</tbody></table>` : ""}${ch.length ? `<div class="bloc"><h3>Le dossier</h3><dl>${ch.map(([a, b]) => `<div><dt>${t(a)}</dt><dd>${t(b)}</dd></div>`).join("")}</dl></div>` : ""}<div class="bloc"><h3>À faire</h3>${D.equipe.map((e) => [e, ts.filter((x) => x.qui === e.id)]).filter(([, l]) => l.length).map(([e, l]) => `<p style="font-weight:650;margin:14px 0 8px">${e.nom}</p>${listeT(l, false)}`).join("") || `<p class="sous">Rien pour l'instant.</p>`}</div><div class="bloc"><h3>Notes et fichiers</h3>${listeN(ns)}</div><div class="bloc">${formulaire(p.id)}</div></div><aside class="cote">${p.questions.length ? `<div class="bloc"><h3>Questions ouvertes</h3><ul class="puces">${p.questions.map((q) => `<li>${t(q)}</li>`).join("")}</ul></div>` : ""}${p.aide ? `<div class="bloc"><h3>${t(p.aide.titre)}</h3><ul class="puces">${p.aide.liste.map((q) => `<li>${t(q)}</li>`).join("")}</ul></div>` : ""}${ds.length ? `<div class="bloc"><h3>Dates</h3>${dates(ds)}</div>` : ""}${p.liens?.length ? `<div class="bloc"><h3>Liens</h3>${p.liens.map(([a, u]) => `<div><a class="lien" style="display:inline-block" href="${esc(u)}" target="_blank" rel="noopener">${t(a)}</a></div>`).join("")}</div>` : ""}</aside></div></div>`; },
  reunion: () => `<div class="tete"><h2>Décidé en réunion le 24 décembre</h2></div><div class="dec">${D.decisions.map(([h, l]) => `<section><h3>${t(h)}</h3><dl style="margin-top:12px">${l.map(([a, b]) => `<div><dt>${t(a)}</dt><dd>${t(b)}</dd></div>`).join("")}</dl></section>`).join("")}</div>`,
  documents: () => `<div class="tete"><h2>Les documents</h2></div><ul class="docs">${D.documents.map((d, i) => `<li><div><h3>${t(d.titre)}</h3><p class="sous">${t(d.texte)} PDF, ${d.ko > 999 ? (d.ko / 1024).toFixed(1).replace(".", ",") + " Mo" : d.ko + " Ko"}.</p></div><button type="button" class="bouton" data-doc="${i}">Ouvrir</button></li>`).join("")}</ul>`,
  carnet: () => `<div class="deux"><section><div class="tete"><h2>Ton carnet</h2></div>${listeN(lesNotes)}</section><aside>${formulaire()}</aside></div>`,
  github: vueDepot,
  liens: () => `<div class="tete"><h2>Tous les liens</h2></div><div class="dec liste">${D.liens.map(([h, l]) => `<section><h3>${t(h)}</h3><ul>${l.map(([a, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${t(a)}</a>${d ? `<p class="sous">${t(d)}</p>` : ""}${u.includes("#cle=") ? `<button type="button" class="lien" data-lien="${esc(u)}">Copier le lien</button>` : ""}</li>`).join("")}</ul></section>`).join("")}</div>`,
  azzedine: () => `<div class="tete"><h2>Demander à Azzedine</h2><a class="bouton" href="${esc(D.discord)}" target="_blank" rel="noopener">Ouvrir Discord</a></div><p class="sous" style="margin-bottom:22px">Copie une phrase, colle-la dans #général et complète. Il répond aussi en privé.</p><ul class="phrases">${D.phrases.map(([a, b], i) => `<li><h3>${t(a)}</h3><p>${t(b.trim())}</p><button type="button" class="lien" data-copier="${i}">Copier</button></li>`).join("")}</ul>`,
};
const simple = () => D.moi.simple && !complet;
const menu = () => [["jour", "Aujourd'hui"], ["projets", "Projets"], ...(D.github ? [["github", "GitHub"]] : []), ...(D.liens ? [["liens", "Liens"]] : []), ...(simple() ? [] : [["reunion", "Décisions"]]), ["documents", "Documents"], ["carnet", "Carnet"], ["azzedine", "Azzedine"]];
function afficher(focus) {
  if (vue === "fiche" && !projet(fiche)) vue = "projets";
  document.body.classList.toggle("simple", !!simple());
  $("nav").innerHTML = menu().map(([k, n]) => `<button type="button" data-vue="${k}"${k === vue || (k === "projets" && vue === "fiche") ? ' aria-current="page"' : ""}>${n}</button>`).join("");
  $("#vue").innerHTML = VUES[vue](); fichiers = [];
  if (focus) { const y = $("nav").offsetTop; if (scrollY > y) scrollTo(0, y); $("nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); $("#vue").focus({ preventScroll: true }); }
}
const lireAdresse = () => { const [v, f] = location.hash.slice(1).split("/"); if (v === "projet" && projet(f)) { vue = "fiche"; fiche = f; } else vue = v !== "fiche" && VUES[v] && (v !== "github" || D.github) && (v !== "liens" || D.liens) ? v : "jour"; };
const aller = (v, f) => { history.pushState(null, "", f ? `#projet/${f}` : `#${v}`); lireAdresse(); afficher(true); };
async function construire() {
  try { lesNotes = (await notes("readonly", (s) => s.getAll())).sort((a, b) => b.id - a.id); } catch { lesNotes = []; }
  $("#appli").innerHTML = `<header><i class="astre"></i><div class="vent"></div><div class="haut"><span>Tramontana</span><button type="button" class="lien" id="sortir">Fermer l'espace</button></div><h1>Salam ${esc(D.moi.nom)}</h1><p class="mot">${dit(iso(new Date())).replace(/^./, (c) => c.toUpperCase())}. ${t(D.moi.mot)}</p></header><nav aria-label="Menu"></nav><main id="vue" tabindex="-1"></main><footer style="padding:0 var(--m) 48px;display:flex;flex-wrap:wrap;gap:0 24px">${D.moi.simple ? `<button type="button" class="lien" id="complet"></button>` : ""}<button type="button" class="lien" id="installer">Mettre sur l'écran d'accueil</button></footer>`;
  ciel(); setInterval(ciel, 6e4); vent();
  const libelle = () => { const b = $("#complet"); if (b) b.textContent = complet ? "Revenir à la version simple" : "Voir la version complète"; };
  libelle();
  $("#complet")?.addEventListener("click", () => { complet = !complet; garde.ecrire("complet", complet); vue = "jour"; vuPar = QUI; libelle(); afficher(true); });
  $("#sortir").onclick = () => { garde.oter("code"); history.replaceState(null, "", location.pathname); location.reload(); };
  // Sur iPhone, l'icône garde l'adresse affichée : on y remet le code juste pour l'ajout.
  $("#installer").onclick = () => { history.replaceState(null, "", "#cle=" + code); dire("Maintenant : menu Partager du navigateur, puis « Sur l'écran d'accueil »."); };
  lireAdresse(); afficher(); lireDepot(); setInterval(relire, 3e5); document.addEventListener("visibilitychange", relire);
}

/* Actions */
const enregistrer = (blob, n) => { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
const ouvrirBlob = (blob, n, f) => { const u = URL.createObjectURL(blob); if (f && !f.closed) f.location = u; else enregistrer(blob, n); setTimeout(() => URL.revokeObjectURL(u), 6e5); };
const copier = async (s, m = "Copié. Colle-le dans Discord.") => { try { await navigator.clipboard.writeText(s); dire(m); } catch { dire("La copie est bloquée. Sélectionne le texte à la main."); } };
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("button"); if (!b || !D) return;
  const d = b.dataset;
  if (d.vue) aller(d.vue);
  else if (d.projet) aller("fiche", d.projet);
  else if (d.qui) { vuPar = d.qui; choisi = null; afficher(); }
  else if (d.mois) { mois = new Date(mois.getFullYear(), mois.getMonth() + +d.mois, 1, 12); choisi = null; $("aside").innerHTML = calendrier(); $(`[data-mois="${d.mois}"]`).focus(); }
  else if (d.jour) { choisi = choisi === d.jour ? null : d.jour; $("aside").innerHTML = calendrier(); $(`[data-jour="${d.jour}"]`).focus(); }
  else if (d.actualiser) { const p = lireDepot(true); afficher(); await p; }
  else if (d.lien) copier(d.lien, "Copié. Envoie-le en message privé.");
  else if (d.copier) copier(D.phrases[d.copier][1]);
  else if (d.doc) {
    const x = D.documents[d.doc], f = open("", "_blank"); b.disabled = true; b.textContent = "Ouverture…";
    try { const cle = await crypto.subtle.importKey("raw", Uint8Array.from(atob(x.cle), (c) => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]); ouvrirBlob(new Blob([await ouvrirAvec(cle, await octets(x.id + ".bin"))], { type: "application/pdf" }), x.fichier, f); }
    catch { f?.close(); dire("Le document ne s'ouvre pas. Vérifie ta connexion et réessaie."); }
    b.disabled = false; b.textContent = "Ouvrir";
  } else if (d.fichier) { const [n, i] = d.fichier.split(":"), f = lesNotes.find((x) => x.id === +n).fichiers[i]; enregistrer(f, f.name); }
  else if (d.partager) {
    const n = lesNotes.find((x) => x.id === +d.partager), texte = `${projet(n.projet)?.nom ?? ""}\n${n.texte}`.trim(), o = { text: texte };
    if (n.fichiers.length && navigator.canShare?.({ files: n.fichiers })) o.files = n.fichiers;
    if (navigator.share) { try { await navigator.share(o); return; } catch (e) { if (e.name === "AbortError") return; } }
    copier(texte);
  } else if (d.oter) {
    if (!d.sur) { d.sur = "1"; b.textContent = "Supprimer pour de bon ?"; return; }
    await notes("readwrite", (s) => s.delete(+d.oter)); lesNotes = lesNotes.filter((x) => x.id !== +d.oter); afficher();
  }
});
document.addEventListener("change", (ev) => {
  const e = ev.target;
  if (e.dataset?.tache) { const k = cleT(D.taches[e.dataset.tache]), l = new Set(faites()); e.checked ? l.add(k) : l.delete(k); garde.ecrire("faites", [...l]); }
  if (e.id === "n-fic") choisir([...e.files]);
});
const choisir = (l) => { fichiers = l; $("#n-noms").textContent = l.length ? l.map((f) => f.name).join(", ") : "Glisse tes fichiers ici, ou touche pour choisir"; };
document.addEventListener("dragover", (ev) => { ev.preventDefault(); $("#depot")?.classList.toggle("sur", !!ev.target.closest?.("#depot")); });
document.addEventListener("drop", (ev) => { ev.preventDefault(); $("#depot")?.classList.remove("sur"); if (ev.target.closest?.("#depot") && ev.dataTransfer.files.length) choisir([...ev.dataTransfer.files]); });
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (ev.target.id === "entrer") { const b = $("button", ev.target); b.disabled = true; await entrer($("#code").value.trim().toLowerCase()); b.disabled = false; }
  if (ev.target.id === "depot") {
    const texte = $("#n-texte").value.trim(); if (!texte && !fichiers.length) return dire("Écris une note ou choisis un fichier.");
    const n = { id: Date.now(), projet: $("#n-projet").value, texte, fichiers };
    try { await notes("readwrite", (s) => s.put(n)); } catch { return dire("L'appareil refuse d'enregistrer. Le fichier est peut-être trop gros."); }
    lesNotes.unshift(n); afficher(); dire("C'est gardé.");
  }
});
addEventListener("popstate", () => { if (D) { lireAdresse(); afficher(true); } });

/* Départ : le lien personnel contient le code après #cle= ; il disparaît de l'adresse une fois l'espace ouvert. */
const lien = location.hash.match(/^#cle=([a-z0-9]+)$/)?.[1];
if (lien) history.replaceState(null, "", location.pathname);
const connu = lien ?? garde.lire("code", null);
if (connu) entrer(connu, true);
}
