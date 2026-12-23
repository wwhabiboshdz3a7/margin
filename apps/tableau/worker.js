// Le serveur du tableau : il demande un code, puis sert les pages et garde les données.
//
// Secrets, à créer dans Cloudflare (Settings > Variables and Secrets) :
//   CODE_IBRAHIM     code d'Ibrahim, 12 caractères minimum
//   CODE_AMINE       code d'Amine, facultatif
//   JETON_SELLBIRD   mot de passe de Sellbird pour envoyer ses totaux, facultatif
//   JETON_GITHUB     lecture seule sur le dépôt, nécessaire quand il sera privé

const DEPOT = "wwhabiboshdz3a7/margin";
const LONGUEUR_MIN = 12;
const DUREE = 30 * 24 * 3600;
const COOKIE = "__Host-tableau";
const LIBRES = new Set(["/icone.svg", "/icone-180.png", "/icone-512.png", "/manifest.webmanifest", "/polices/hanken.woff2", "/polices/bodoni.woff2"]);

const ROLES = {
  ibrahim: { secret: "CODE_IBRAHIM", accueil: "/", cles: ["tramontana-taches", "tramontana-vinted-v1", "tramontana-amine", "tramontana-da"] },
  amine: { secret: "CODE_AMINE", accueil: "/amine/", cles: ["tramontana-amine", "tramontana-da"] },
};
// Ce qu'Amine peut ouvrir. Ibrahim ouvre tout.
const POUR_AMINE = (chemin) => chemin.startsWith("/amine/") || chemin === "/synchro.js" || chemin === "/api/sauvegarde";

const CHAMPS_SELLBIRD = ["entreprises", "fouillees", "contacts", "verifiees", "mails", "envoyes"];

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function signe(cle, texte) {
  const k = await crypto.subtle.importKey("raw", enc.encode(cle), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(texte)));
}
// Comparaison à durée constante : on compare deux empreintes de même longueur.
async function pareil(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
const code = (env, role) => {
  const c = (env[ROLES[role].secret] || "").trim();
  return c.length >= LONGUEUR_MIN ? c : null;
};

async function quiEstCe(req, env) {
  const m = (req.headers.get("Cookie") || "").match(new RegExp(`(?:^|; )${COOKIE}=([a-z]+)\\.(\\d+)\\.([0-9a-f]{64})(?:;|$)`));
  if (!m || !Object.hasOwn(ROLES, m[1]) || +m[2] < Date.now() / 1000) return null;
  const c = code(env, m[1]);
  return c && (await pareil(m[3], await signe(c, `${m[1]}.${m[2]}`))) ? m[1] : null;
}

const json = (x, status = 200) => Response.json(x, { status, headers: { "Cache-Control": "no-store" } });

function pageCode(message = "", status = 200) {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#000000"><title>Tableau Tramontana</title>
<link rel="icon" href="/icone.svg"><link rel="apple-touch-icon" href="/icone-180.png"><link rel="manifest" href="/manifest.webmanifest"><style>
@font-face{font-family:Bodoni;src:url(/polices/bodoni.woff2) format("woff2");font-weight:400 800}@font-face{font-family:Hanken;src:url(/polices/hanken.woff2) format("woff2");font-weight:400 900}
*{box-sizing:border-box}body{margin:0;min-height:100svh;background:#000;color:#fff;font:400 1.0625rem/1.5 Hanken,Arial,sans-serif;display:grid;align-content:center;padding:32px 24px}
main{width:min(400px,100%);margin:auto}svg{width:84px;display:block;margin-bottom:36px}h1{font:500 2.6rem/1.05 Bodoni,Didot,serif;letter-spacing:-.025em;margin:0 0 28px}
label{display:block;font-weight:600;margin-bottom:8px}input,button{width:100%;font:inherit;border-radius:0;min-height:52px;padding:0 16px;border:1px solid #fff}input{background:#000;color:#fff}button{background:#fff;color:#000;font-weight:650;margin-top:12px;cursor:pointer}
:focus-visible{outline:3px solid #999;outline-offset:3px}p{margin:18px 0 0}</style></head><body><main>
<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#fff"/><circle cx="34" cy="18" r="19"/></svg><h1>Tramontana</h1>
<form method="post" action="/entrer"><label for="c">Ton code d'accès</label><input id="c" name="code" type="password" autocomplete="current-password" required autofocus><button>Entrer</button></form>
<p role="alert">${message}</p></main></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function entrer(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  if (!(await env.ESSAIS.limit({ key: ip })).success) return pageCode("Trop d'essais. Attends une minute.", 429);
  const donne = String((await req.formData()).get("code") || "").trim();
  for (const role of Object.keys(ROLES)) {
    const c = code(env, role);
    if (!c || !(await pareil(donne, c))) continue;
    const fin = Math.floor(Date.now() / 1000) + DUREE;
    return new Response(null, { status: 303, headers: {
      Location: ROLES[role].accueil,
      "Set-Cookie": `${COOKIE}=${role}.${fin}.${await signe(c, `${role}.${fin}`)}; Path=/; Max-Age=${DUREE}; HttpOnly; Secure; SameSite=Lax`,
    } });
  }
  return pageCode(code(env, "ibrahim") ? "Ce code n'est pas le bon." : `Aucun code n'est encore réglé dans Cloudflare. Crée le secret CODE_IBRAHIM, avec ${LONGUEUR_MIN} caractères minimum.`, 401);
}

// Sellbird, sur le Mac, envoie ses totaux. Tout autre champ est refusé : jamais de prospect ici.
async function recoitSellbird(req, env) {
  const jeton = (env.JETON_SELLBIRD || "").trim();
  const donne = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if (jeton.length < LONGUEUR_MIN || !(await pareil(donne, jeton))) return json({ erreur: "jeton refusé" }, 401);
  const x = await req.json().catch(() => null);
  const cles = x && typeof x === "object" ? Object.keys(x) : [];
  if (!cles.length || cles.some((k) => !CHAMPS_SELLBIRD.includes(k) || !Number.isSafeInteger(x[k]) || x[k] < 0))
    return json({ erreur: `seulement des entiers positifs : ${CHAMPS_SELLBIRD.join(", ")}` }, 400);
  const avant = await env.DONNEES.get("sellbird", "json");
  await env.DONNEES.put("sellbird", JSON.stringify({ ...avant, ...x, t: Date.now() }));
  return json({ ok: true });
}

async function sauvegarde(req, env, role) {
  const permises = ROLES[role].cles;
  if (req.method === "GET") {
    const cles = (new URL(req.url).searchParams.get("cles") || "").split(",").filter((k) => permises.includes(k));
    const valeurs = await Promise.all(cles.map((k) => env.DONNEES.get(`s:${role}:${k}`, "json")));
    return json({ role, donnees: Object.fromEntries(cles.map((k, i) => [k, valeurs[i]])) });
  }
  if (req.method !== "PUT" || req.headers.get("Content-Type") !== "application/json") return json({ erreur: "requête refusée" }, 400);
  const x = await req.json().catch(() => null);
  if (!x || !permises.includes(x.cle) || typeof x.v !== "string" || x.v.length > 200_000 || !Number.isFinite(x.t)) return json({ erreur: "données refusées" }, 400);
  await env.DONNEES.put(`s:${role}:${x.cle}`, JSON.stringify({ v: x.v, t: Math.min(x.t, Date.now()) }));
  return json({ ok: true });
}

// GitHub est relu toutes les 5 minutes au plus. S'il ne répond pas, on garde la dernière lecture.
async function github(env, ctx) {
  const garde = await env.DONNEES.get("github", "json");
  if (garde && Date.now() - garde.essai < 300_000) return garde;
  const lis = async (chemin) => {
    const r = await fetch(`https://api.github.com/repos/${DEPOT}${chemin}`, { signal: AbortSignal.timeout(8000), headers: {
      Accept: "application/vnd.github+json", "User-Agent": "tableau-agence",
      ...(env.JETON_GITHUB ? { Authorization: `Bearer ${env.JETON_GITHUB.trim()}` } : {}),
    } });
    if (!r.ok) throw new Error(`GitHub répond ${r.status}`);
    return r.json();
  };
  let neuf;
  try {
    const [depot, prs, commits] = await Promise.all([lis(""), lis("/pulls?state=open&per_page=30"), lis("/commits?per_page=5")]);
    neuf = { t: Date.now(), essai: Date.now(), prive: depot.private,
      prs: prs.map((p) => ({ n: p.number, titre: p.title, url: p.html_url, t: p.updated_at })),
      commits: commits.map((c) => ({ titre: c.commit.message.split("\n")[0], url: c.html_url, t: c.commit.committer.date })) };
  } catch (e) {
    neuf = { ...garde, essai: Date.now(), erreur: String(e.message || e) };
  }
  ctx.waitUntil(env.DONNEES.put("github", JSON.stringify(neuf)));
  return neuf;
}

async function accueil(env, ctx) {
  const [sellbird, gh, am] = await Promise.all([env.DONNEES.get("sellbird", "json"), github(env, ctx), env.DONNEES.get("s:amine:tramontana-amine", "json")]);
  let amine = null;
  try {
    const p = JSON.parse(am.v), n = (o) => Object.values(o || {}).filter(Boolean).length;
    amine = { lecons: n(p.lecons), install: n(p.install), missions: n(p.missions), t: am.t };
  } catch {}
  return json({ sellbird, github: gh, amine });
}

// La page d'Amine lit etat.js. Quand Sellbird envoie ses totaux, on les y met.
async function etatAmine(env, fichier) {
  const s = await env.DONNEES.get("sellbird", "json");
  if (!s || !["entreprises", "contacts", "mails"].every((k) => Number.isFinite(s[k]))) return fichier();
  const d = new Date(s.t), o = { timeZone: "Europe/Paris" };
  const releve = `${d.toLocaleDateString("fr-FR", { ...o, dateStyle: "long" })}, ${d.toLocaleTimeString("fr-FR", { ...o, hour: "numeric", minute: "2-digit" }).replace(":", " h ")}`;
  const etat = { releve, envoi: (s.envoyes || 0) > 0, objectif: 2000, entreprises: s.entreprises, personnes: s.contacts, mails: s.mails };
  return new Response(`window.ETAT = ${JSON.stringify(etat)};`, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
}

async function repond(req, env, ctx) {
  const { pathname: chemin } = new URL(req.url);
  if (LIBRES.has(chemin)) return env.ASSETS.fetch(req);
  if (chemin === "/api/sellbird" && req.method === "POST") return recoitSellbird(req, env);
  if (chemin === "/entrer" && req.method === "POST") return entrer(req, env);

  const role = await quiEstCe(req, env);
  if (!role) return chemin.startsWith("/api/") ? json({ erreur: "code demandé" }, 401) : pageCode();
  if (chemin === "/sortir") return new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  if (role === "amine" && !POUR_AMINE(chemin))
    return chemin.startsWith("/api/") ? json({ erreur: "réservé à Ibrahim" }, 403) : new Response(null, { status: 303, headers: { Location: ROLES.amine.accueil } });

  if (chemin === "/api/sauvegarde") return sauvegarde(req, env, role);
  if (chemin === "/api/accueil") return accueil(env, ctx);
  const fichier = () => env.ASSETS.fetch(req);
  if (chemin === "/amine/etat.js") return etatAmine(env, fichier);
  return fichier();
}

export default {
  async fetch(req, env, ctx) {
    const r = await repond(req, env, ctx), libre = LIBRES.has(new URL(req.url).pathname);
    const s = new Response(r.body, r);
    s.headers.set("X-Robots-Tag", "noindex, nofollow");
    s.headers.set("X-Content-Type-Options", "nosniff");
    s.headers.set("X-Frame-Options", "DENY");
    s.headers.set("Referrer-Policy", "same-origin");
    if (!libre && !s.headers.get("Cache-Control")?.includes("no-store")) s.headers.set("Cache-Control", "private, no-cache");
    return s;
  },
};
