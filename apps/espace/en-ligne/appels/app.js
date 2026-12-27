// La liste arrive chiffrée ; le code, placé après # dans le lien, l'ouvre dans le navigateur. Il n'est jamais envoyé au serveur.
"use strict";
{
const $ = (s, d = document) => d.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/ ([:;?!»€])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem("appels." + k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem("appels." + k, JSON.stringify(v)); } catch { dire("Ce téléphone ne garde pas les notes."); } };
const dire = (m) => { let e = $("#dit"); if (!e) { e = document.createElement("div"); e.id = "dit"; e.role = "status"; document.body.append(e); } e.textContent = m; clearTimeout(dire.x); dire.x = setTimeout(() => (e.textContent = ""), 3000); };
const ETATS = ["À appeler", "Pas de réponse", "À rappeler", "Rendez-vous pris", "Non"];
let D, suivi = lire("suivi", {}), vue = "liste";

async function ouvrir(code) {
  const r = await fetch("liste.bin", { cache: "no-cache" });
  if (!r.ok) throw new Error("reseau");
  const o = new Uint8Array(await r.arrayBuffer());
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code.trim()), "PBKDF2", false, ["deriveKey"]);
  const cle = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: o.subarray(0, 16), iterations: 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  D = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.subarray(16, 28) }, cle, o.subarray(28))));
  D.fiches = D.fiches.map(([nom, metier, fam, ou, tel, note, avis, quand, ferme, sur]) => ({ nom, metier, fam, ou, tel, note, avis, quand, ferme, sur }));
  ecrire("code", code.trim());
}
const tel = (t) => t.replace(/(\d\d)(?=\d)/g, "$1\u00a0");
const remplir = (s, f) => esc(s.replace("{nom}", f ? f.nom : "[nom de l'entreprise]").replace("{avis}", f ? f.avis : "[nombre]").replace("{note}", f ? f.note : "[note]").replace("{interet}", f ? D.familles[f.fam].interet : "[la phrase écrite sur la fiche de l'entreprise]"));
const dit = (l, f) => l.map((x) => `<blockquote>${remplir(x, f)}</blockquote>`).join("");
const texte = (f) => D.appel.map((e) => `<div class="bloc"><h3>${esc(e.t)}</h3>${dit(e.d, f)}${e.n ? `<p class="note">${esc(e.n)}</p>` : ""}${e.e ? dit(e.e, f) : ""}${e.f ? `<p class="note">${esc(e.f)}</p>` : ""}</div>`).join("");
const reponses = () => D.reponses.map(([q, r, n]) => `<details><summary>${esc(q)}</summary><blockquote>${esc(r)}</blockquote>${n ? `<p class="note">${esc(n)}</p>` : ""}</details>`).join("");

function carte(f, auj) {
  const s = suivi[f.tel] ?? {}, m = D.familles[f.fam];
  return `<article class="carte${s.e > 2 ? " fait" : ""}" data-tel="${f.tel}"><h3>${esc(f.nom)}</h3>
${auj && f.ferme ? `<p class="ferme">${f.ferme.startsWith("indiqué") ? esc(f.ferme[0].toUpperCase() + f.ferme.slice(1)) : "Ouvert aujourd'hui jusqu'à " + esc(f.ferme)}</p>` : ""}
<dl><div><dt>Ce qu'ils proposent</dt><dd>${esc(f.metier)}. ${esc(f.ou)}. ${f.avis} avis Google, ${f.note} sur 5.</dd></div>
<div><dt>Ce qu'on leur propose</dt><dd>${esc(m.offre)}</dd></div>
<div><dt>Quand appeler</dt><dd>${auj || !f.ferme ? esc(f.quand) : "Commerce ouvert aussi le dimanche. Évite les heures de repas."}</dd></div></dl>
<div class="ligne"><a class="bouton" href="tel:+33${f.tel.slice(1)}">Appeler le ${tel(f.tel)}</a><select aria-label="Résultat pour ${esc(f.nom)}">${ETATS.map((e, i) => `<option value="${i}"${i === (s.e ?? 0) ? " selected" : ""}>${e}</option>`).join("")}</select></div>
<input aria-label="Note pour ${esc(f.nom)}" placeholder="Note : nom, jour, heure" value="${esc(s.n ?? "")}">
<details class="dire"><summary>Quoi dire à ${esc(f.nom)}</summary></details>
<p class="sous">${f.sur === 2 ? "Pas de site trouvé, ni sur sa fiche Google ni dans la recherche Google." : "Pas de site sur sa fiche Google. Demande-lui, comme dans le texte."}</p></article>`;
}
function liste() {
  const d = new Date(), auj = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === D.jourOuvert;
  const o = D.fiches.filter((f) => f.ferme), g = [];
  g.push([auj ? "À appeler aujourd'hui" : "Commerces ouverts le dimanche", auj ? "Leur fiche Google les dit ouverts cet après-midi. Commence par le haut." : "", o]);
  for (const j of ["Lundi", "Mardi"]) g.push([j === "Lundi" ? "À partir de lundi 28 décembre" : "À partir de mardi 29 décembre", j === "Lundi" ? "Fermés le dimanche, ou sans horaires affichés." : "Fermés le lundi.", D.fiches.filter((f) => !f.ferme && f.quand.startsWith(j))]);
  return g.map(([t, p, l]) => `<div class="groupe"><h2>${t} (${l.length})</h2>${p ? `<p class="sous">${p}</p>` : ""}</div>${l.map((f) => carte(f, auj)).join("")}`).join("");
}
const dire2 = () => `<h2>Tout l'appel</h2><p class="sous">Ce qui est sur fond bleu se dit tel quel. Sur chaque entreprise, le même texte est déjà rempli avec son nom et ses avis.</p>${texte()}
<div class="bloc"><h2>S'il répond…</h2>${reponses()}</div>
<div class="bloc"><h2>Sur le répondeur</h2><blockquote>${esc(D.repondeur)}</blockquote></div>
<div class="bloc"><h2>Le message après un rendez-vous</h2><blockquote>${esc(D.sms)}</blockquote></div>
<div class="bloc"><h2>À retenir</h2><ul>${D.regles.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>`;
const bilan = () => {
  const l = D.fiches.filter((f) => suivi[f.tel]?.e || suivi[f.tel]?.n);
  return `<h2>Mon bilan</h2><p class="sous">Tes résultats restent sur ce téléphone. Copie-les et envoie-les à Ibrahim.</p><div class="bloc">${l.length ? l.map((f) => `<div class="carte"><h3>${esc(f.nom)}</h3><p>${ETATS[suivi[f.tel].e ?? 0]}${suivi[f.tel].n ? ". " + esc(suivi[f.tel].n) : ""}</p></div>`).join("") + `<button class="bouton" id="copier">Copier le bilan</button>` : "<p>Aucun appel noté pour l'instant. Choisis un résultat sous une entreprise.</p>"}</div>`;
};
function montrer() {
  $("#vue").innerHTML = { liste, dire: dire2, bilan }[vue]();
  document.querySelectorAll("nav button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.vue === vue));
}
function demarrer() {
  $("#appli").innerHTML = `<header><strong>Tramontana</strong><h1>Les appels</h1><p>${D.fiches.length} entreprises autour de Toulouse, bien notées et sans site trouvé. Ton but : un rendez-vous de quinze minutes avec Ibrahim.</p><p class="sous">Horaires et numéros relevés sur Google le ${esc(D.maj)}.</p></header>
<nav><button data-vue="liste">Qui appeler</button><button data-vue="dire">Quoi dire</button><button data-vue="bilan">Mon bilan</button></nav><section id="vue"></section>`;
  montrer();
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("nav button");
  if (b) { vue = b.dataset.vue; montrer(); const y = $("nav").offsetTop; if (scrollY > y) scrollTo(0, $("header").offsetHeight); }
  if (e.target.id === "copier") {
    const t = D.fiches.filter((f) => suivi[f.tel]?.e || suivi[f.tel]?.n).map((f) => `${f.nom} (${f.tel}) : ${ETATS[suivi[f.tel].e ?? 0]}${suivi[f.tel].n ? ", " + suivi[f.tel].n : ""}`).join("\n");
    try { await navigator.clipboard.writeText(t); dire("Bilan copié"); } catch { dire("Copie impossible sur ce téléphone"); }
  }
});
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (d.classList?.contains("dire") && d.open && !$(".bloc", d)) d.insertAdjacentHTML("beforeend", texte(D.fiches.find((f) => f.tel === d.closest(".carte").dataset.tel)) + `<h3>S'il répond…</h3>` + reponses());
}, true);
document.addEventListener("change", (e) => {
  const c = e.target.closest(".carte[data-tel]");
  if (!c) return;
  const s = (suivi[c.dataset.tel] ??= {});
  if (e.target.tagName === "SELECT") { s.e = +e.target.value; c.classList.toggle("fait", s.e > 2); } else s.n = e.target.value;
  ecrire("suivi", suivi);
});
document.addEventListener("submit", async (e) => { e.preventDefault(); await essayer($("#code").value); });
async function essayer(code) {
  try { await ouvrir(code); } catch (x) { $("#refus").textContent = x.message === "reseau" ? "Pas de connexion. Réessaie." : "Ce code n'ouvre pas la page."; return; }
  demarrer();
}
const c = decodeURIComponent(location.hash.slice(1)) || lire("code", "");
if (c) essayer(c);
}
