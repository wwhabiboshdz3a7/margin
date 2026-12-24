"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let S = null;            // dernier état reçu du serveur
let cur = null;          // id du prospect ouvert
let dirty = false;       // le panneau a des modifications non enregistrées
const sel = new Set();   // ids cochés

const LIB = {nouveau:"Nouveau",pret:"À relire",approuve:"Approuvé",envoye:"Envoyé",relance:"Relancé",
  repondu:"A répondu",desinscrit:"Désinscrit",rejete:"Rejeté",erreur:"Erreur"};
const ETAT_EMAIL = {ok:"domaine valide","sans-mx":"domaine sans boîte mail",invalide:"adresse invalide",introuvable:"pas trouvée"};

function toast(msg, err) {
  const t = $("#toast"); t.textContent = msg; t.className = "on" + (err ? " err" : "");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.className = "", err ? 7000 : 3500);
}

async function api(path, body) {
  const opt = body === undefined ? {} : {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)};
  const r = await fetch(path, opt);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erreur || ("HTTP " + r.status));
  return j;
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v);
  }
  for (const k of kids) if (k != null) e.append(k);
  return e;
}

// ---------- onglets ----------
$$("nav button").forEach(b => b.addEventListener("click", () => {
  $$("nav button").forEach(x => x.classList.toggle("on", x === b));
  $$(".tab").forEach(t => t.classList.toggle("on", t.id === "tab-" + b.dataset.tab));
  if (b.dataset.tab === "reglages") fillConfig();
}));

// ---------- état ----------
async function refresh() {
  try { S = await api("/api/etat"); } catch (e) { $("#job").textContent = "Outil déconnecté : relancer Prospection.exe"; return; }
  renderJob(); renderRows(); renderEnvoi();
  if (cur && !dirty) openDetail(cur, true);
}

function renderJob() {
  const j = S.job, el = $("#job");
  const noms = {preparer: "Préparation", enrichir: "Recherche des emails", rediger: "Rédaction"};
  if (j.en_cours) el.textContent = `${noms[j.nom] || j.nom} : ${j.fait} / ${j.total}…`;
  else if (j.erreur) el.textContent = "Dernière erreur : " + j.erreur;
  else el.textContent = S.envoi.actif ? "Envoi en cours" : "";
}

function filtered() {
  const st = $("#f-statut").value, pays = $("#f-pays").value, q = $("#f-texte").value.toLowerCase();
  return S.prospects.filter(p => (!st || p.statut === st) && (!pays || p.pays === pays) &&
    (!q || [p.entreprise, p.contact, p.email, p.ville, p.secteur].join(" ").toLowerCase().includes(q)));
}

function scoreColor(s) { return s >= 70 ? "#dcefe4" : s >= 40 ? "#fff4d6" : s > 0 ? "#f3e9e8" : "#eee"; }

function renderRows() {
  const pays = [...new Set(S.prospects.map(p => p.pays))].sort();
  const fp = $("#f-pays"), v = fp.value;
  if (fp.options.length - 1 !== pays.length) {
    fp.replaceChildren(el("option", {value: "", text: "Tous les pays"}), ...pays.map(c => el("option", {value: c, text: c})));
    fp.value = v;
  }
  const rows = filtered();
  const tb = $("#rows"); tb.replaceChildren();
  for (const p of rows) {
    const cb = el("input", {type: "checkbox"}); cb.checked = sel.has(p.id);
    cb.addEventListener("click", e => { e.stopPropagation(); cb.checked ? sel.add(p.id) : sel.delete(p.id); selInfo(); });
    const sc = el("span", {class: "score", text: p.score || "–"}); sc.style.background = scoreColor(p.score);
    const st = el("span", {class: "pill st-" + p.statut, text: LIB[p.statut] || p.statut});
    if (p.statut === "approuve" && !p.peut_partir) { st.textContent += " ⚠"; st.title = p.bloque; }
    if (p.erreur) st.title = p.erreur;
    const tr = el("tr", {}, el("td", {}, cb), el("td", {}, sc), el("td", {class: "ent", text: p.entreprise}),
      el("td", {text: p.pays + (p.consentement_requis && !p.consentement ? " ⚑" : "")}),
      el("td", {text: p.contact || ""}), el("td", {text: p.email || ""}), el("td", {}, st));
    if (p.id === cur) tr.className = "cur";
    tr.addEventListener("click", () => openDetail(p.id));
    tb.append(tr);
  }
  $("#empty").classList.toggle("hidden", S.prospects.length > 0);
  selInfo();
}

function selInfo() {
  $("#sel-info").textContent = sel.size ? `${sel.size} sélectionné(s)` : "Sans sélection : tous ceux affichés";
}

$("#sel-all").addEventListener("change", e => {
  for (const p of filtered()) e.target.checked ? sel.add(p.id) : sel.delete(p.id);
  renderRows();
});
["#f-statut", "#f-pays"].forEach(s => $(s).addEventListener("change", renderRows));
$("#f-texte").addEventListener("input", renderRows);

function cibles() { return sel.size ? [...sel] : filtered().map(p => p.id); }

$$("[data-act]").forEach(b => b.addEventListener("click", async () => {
  const ids = cibles(), act = b.dataset.act;
  if (!ids.length) return toast("Aucun prospect visé");
  if (act === "supprimer" && !confirm(`Supprimer ${ids.length} prospect(s) ?`)) return;
  if (act === "approuver" && ids.length > 1 && !confirm(`Approuver ${ids.length} prospect(s) ? Leurs emails partiront au prochain envoi.`)) return;
  try {
    await api("/api/action", {action: act, ids});
    if (act === "preparer") toast(`Préparation de ${ids.length} prospect(s) lancée : l'IA travaille sur ce PC, comptez 20 s à 1 min chacun.`);
    sel.clear(); refresh();
  } catch (e) { toast(e.message, true); }
}));

// ---------- panneau de détail ----------
const F = {entreprise: "d-entreprise", pays: "d-pays", ville: "d-ville", secteur: "d-secteur", site_web: "d-site",
  score: "d-score", contact: "d-contact", fonction: "d-fonction", email: "d-email", note: "d-note", objet: "d-objet",
  corps: "d-corps", relance_objet: "d-robjet", relance_corps: "d-rcorps", preuve_consentement: "d-preuve"};

function openDetail(id, keep) {
  const p = S.prospects.find(x => x.id === id);
  if (!p) { $("#detail").classList.add("hidden"); cur = null; return; }
  if (!keep && dirty && cur !== id && !confirm("Abandonner les modifications non enregistrées ?")) return;
  cur = id; dirty = false;
  $("#detail").classList.remove("hidden");
  $("#d-titre").textContent = p.entreprise;
  for (const [k, i] of Object.entries(F)) $("#" + i).value = p[k] ?? "";
  $("#d-consentement").checked = !!p.consentement;
  $("#d-consent").classList.toggle("hidden", !p.consentement_requis);
  $("#d-emailetat").textContent = ETAT_EMAIL[p.email_etat] || "";
  $("#d-source").textContent = [p.taille, p.source && "Source : " + p.source, p.site_web].filter(Boolean).join(" · ");
  const a = $("#d-alerte");
  const msg = p.erreur || (!p.peut_partir && ["approuve", "pret"].includes(p.statut) ? p.bloque : "");
  a.textContent = msg; a.classList.toggle("hidden", !msg);
  $$("#rows tr").forEach(tr => tr.classList.remove("cur"));
}

$("#detail").addEventListener("input", () => dirty = true);
$("#d-close").addEventListener("click", () => { if (dirty && !confirm("Abandonner les modifications ?")) return; dirty = false; cur = null; $("#detail").classList.add("hidden"); renderRows(); });

function lireDetail() {
  const o = {id: cur};
  for (const [k, i] of Object.entries(F)) o[k] = $("#" + i).value;
  o.score = parseInt(o.score || "0", 10);
  o.consentement = $("#d-consentement").checked;
  return o;
}

async function save() { await api("/api/prospect", lireDetail()); dirty = false; }

$("#d-save").addEventListener("click", async () => { try { await save(); toast("Enregistré"); refresh(); } catch (e) { toast(e.message, true); } });
$("#d-approve").addEventListener("click", async () => {
  try { await save(); await api("/api/action", {action: "approuver", ids: [cur]}); toast("Approuvé : partira au prochain envoi");
    // passer au suivant à relire
    const next = filtered().find(p => p.statut === "pret" && p.id !== cur);
    await refresh(); if (next) openDetail(next.id);
  } catch (e) { toast(e.message, true); }
});
$("#d-redo").addEventListener("click", async () => {
  try { if (dirty) await save(); await api("/api/action", {action: "preparer", ids: [cur]}); toast("Réécriture lancée…"); } catch (e) { toast(e.message, true); }
});
$("#d-desinscrire").addEventListener("click", async () => { await api("/api/action", {action: "desinscrire", ids: [cur]}); refresh(); });
$("#d-repondu").addEventListener("click", async () => { await api("/api/action", {action: "repondu", ids: [cur]}); refresh(); });

// ---------- trouver ----------
async function chercher(form, path, body) {
  const b = $("button[type=submit]", form); b.disabled = true; const t = b.textContent; b.textContent = "Recherche…";
  try { const r = await api(path, body); toast(`${r.ajoutes} prospect(s) ajouté(s) sur ${r.trouves} trouvé(s)`); refresh(); }
  catch (e) { toast(e.message, true); }
  finally { b.disabled = false; b.textContent = t; }
}
$("#form-fr").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target;
  chercher(f, "/api/chercher/fr", {departements: f.deps.value.split(/[,; ]+/).filter(Boolean),
    categories: $$("input[name=cat]:checked", f).map(c => c.value), section: f.section.value,
    motcle: f.motcle.value.trim(), pages: parseInt(f.pages.value, 10) || 1});
});
$("#form-osm").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target;
  if (!f.ville.value.trim()) return toast("Indiquer une ville", true);
  chercher(f, "/api/chercher/osm", {ville: f.ville.value.trim(), pays: f.pays.value, max: parseInt(f.max.value, 10) || 150});
});
$("#form-csv").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, file = f.fichier.files[0];
  if (!file) return toast("Choisir un fichier", true);
  const buf = await file.arrayBuffer();
  let txt = new TextDecoder("utf-8").decode(buf);
  if (txt.includes("\ufffd")) txt = new TextDecoder("windows-1252").decode(buf); // CSV Excel ancien
  chercher(f, "/api/importer", {csv: txt, pays: f.pays.value});
});

// ---------- envoi ----------
function renderEnvoi() {
  const n = s => S.prospects.filter(p => p.statut === s).length;
  const ok = S.prospects.filter(p => p.statut === "approuve" && p.peut_partir).length;
  $("#envoi-resume").textContent = `${n("approuve")} approuvé(s) dont ${ok} prêt(s) à partir · ${n("pret")} à relire · ` +
    `${n("envoye") + n("relance")} envoyé(s) · ${n("repondu")} réponse(s) · ${S.envoi.envoyes_aujourdhui} / ${S.envoi.limite_totale} aujourd'hui`;
  let e = S.envoi.actif ? "● En cours : " + S.envoi.etat : "○ À l'arrêt";
  if (S.envoi.actif && S.envoi.prochain && !S.envoi.prochain.startsWith("0001"))
    e += " · prochaine étape à " + new Date(S.envoi.prochain).toLocaleTimeString("fr-FR", {hour: "2-digit", minute: "2-digit"});
  $("#envoi-etat").textContent = e;
  $("#btn-lancer").disabled = S.envoi.actif; $("#btn-arreter").disabled = !S.envoi.actif;
  const ordre = ["FR", "ES", "IT", "PT"];
  $("#regles").replaceChildren(...Object.keys(S.regles).sort((x, y) => ordre.indexOf(x) - ordre.indexOf(y)).map(k => el("li", {text: S.regles[k]})));
  $("#journal").replaceChildren(...S.journal.slice().reverse().map(l =>
    el("li", {}, el("time", {text: new Date(l.t).toLocaleString("fr-FR", {dateStyle: "short", timeStyle: "short"})}), l.msg)));
}
$("#btn-lancer").addEventListener("click", async () => {
  const ok = S.prospects.filter(p => p.statut === "approuve" && p.peut_partir).length;
  if (!confirm(`Lancer l'envoi ? ${ok} email(s) approuvé(s) partiront au rythme réglé (${S.envoi.limite_totale} max par jour, toutes boîtes), puis les relances.`)) return;
  try { await api("/api/envoi/lancer", {}); toast("Envoi lancé"); refresh(); } catch (e) { toast(e.message, true); }
});
$("#btn-arreter").addEventListener("click", async () => { await api("/api/envoi/arreter", {}); refresh(); });

// ---------- réglages ----------
function fillConfig() {
  const f = $("#form-cfg"), c = S.config;
  for (const inp of $$("input,textarea,select", f)) {
    if (!inp.name) continue;
    const v = inp.name === "boites" ? (c.boites || []).map(b => `${b.de} ${b.mdp}`).join("\n") : c[inp.name];
    inp.value = Array.isArray(v) ? v.join(", ") : (v ?? "");
  }
  montrerIA();
}
function montrerIA() {
  for (const d of $$("[data-ia]")) d.hidden = d.dataset.ia !== $("#form-cfg [name=ia]").value;
}
$("#form-cfg [name=ia]").addEventListener("change", montrerIA);
async function saveCfg() {
  const c = {};
  for (const inp of $$("input,textarea,select", $("#form-cfg"))) {
    if (!inp.name) continue;
    c[inp.name] = inp.type === "number" ? parseInt(inp.value || "0", 10) : inp.value;
  }
  c.boites = c.boites.split("\n").map(l => l.trim().match(/^(\S+@\S+)\s+(.+)$/)).filter(Boolean)
    .map(m => ({de: m[1], mdp: m[2].replace(/\s+/g, "")})); // Gmail affiche le mot de passe d'application par blocs de 4
  c.pays_consentement = c.pays_consentement.split(/[,; ]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
  await api("/api/reglages", c); await refresh(); fillConfig();
}
$("#form-cfg").addEventListener("submit", async e => {
  e.preventDefault();
  try { await saveCfg(); toast("Réglages enregistrés"); } catch (err) { toast(err.message, true); }
});
$$("[data-test]").forEach(b => b.addEventListener("click", async () => {
  let a = "";
  if (b.dataset.test === "email") { a = prompt("Envoyer un email de test à :", S.config.de); if (!a) return; }
  b.disabled = true;
  try { await saveCfg(); const r = await api("/api/tester", {quoi: b.dataset.test, a}); toast(r.message); } catch (e) { toast(e.message, true); }
  finally { b.disabled = false; }
}));

refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 3000);
