// Construit les trois dashboards dans en-ligne/, prêts pour GitHub Pages.
//   node construire.mjs <dossier privé>
// Le dossier privé contient contenu.mjs, documents/ et reçoit codes.json et etat.json.
// Rien de ce dossier ne doit entrer dans le dépôt : ici, le contenu est chiffré (AES-256-GCM).
import { createCipheriv, pbkdf2Sync, randomBytes, randomInt, createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const prive = process.argv[2] && resolve(process.argv[2]);
if (!prive || !existsSync(join(prive, "contenu.mjs"))) {
  console.error("Usage : node construire.mjs <dossier privé qui contient contenu.mjs>");
  process.exit(1);
}
const c = await import(pathToFileURL(join(prive, "contenu.mjs")).href);
const sortie = join(ici, "en-ligne"), coffre = join(sortie, "espace", "coffre");
mkdirSync(coffre, { recursive: true });

const lire = (f) => (existsSync(join(prive, f)) ? JSON.parse(readFileSync(join(prive, f), "utf8")) : {});
const garder = (f, v) => writeFileSync(join(prive, f), JSON.stringify(v, null, 1), { mode: 0o600 });
const chiffrer = (cle, donnees) => {
  const iv = randomBytes(12), a = createCipheriv("aes-256-gcm", cle, iv);
  return Buffer.concat([iv, a.update(donnees), a.final(), a.getAuthTag()]);
};

// Un code par personne : 27 signes tirés au hasard, soit plus de 130 bits. Il ne change pas d'une fois à l'autre.
const SIGNES = "abcdefghjkmnpqrstuvwxyz23456789";
const codes = lire("codes.json");
for (const id of Object.keys(c.personnes)) codes[id] ??= Array.from({ length: 27 }, () => SIGNES[randomInt(SIGNES.length)]).join("");
garder("codes.json", codes);

// Les documents : un fichier déjà chiffré est repris tel quel s'il n'a pas changé.
const etat = lire("etat.json"), gardes = new Set();
const documents = c.documents.map(([fichier, titre, texte, pour]) => {
  const brut = readFileSync(join(prive, "documents", fichier));
  const empreinte = createHash("sha256").update(brut).digest("hex");
  let e = etat[fichier];
  if (e?.empreinte !== empreinte || !existsSync(join(coffre, e.id + ".bin"))) {
    e = { empreinte, id: randomBytes(9).toString("hex"), cle: randomBytes(32).toString("base64") };
    writeFileSync(join(coffre, e.id + ".bin"), chiffrer(Buffer.from(e.cle, "base64"), brut));
    etat[fichier] = e;
  }
  gardes.add(e.id + ".bin");
  return { fichier, titre, texte, pour, id: e.id, cle: e.cle, ko: Math.round(brut.length / 1024) };
});
garder("etat.json", etat);

const parDate = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
for (const [id, { prives = {}, ...p }] of Object.entries(c.personnes)) {
  const coffret = {
    moi: { id, nom: p.nom, role: p.role, mot: p.mot, simple: p.simple },
    equipe: Object.entries(c.personnes).map(([k, v]) => ({ id: k, nom: v.nom, role: v.role })),
    projets: [...c.projets, ...(prives.projets ?? [])],
    taches: [...(prives.taches ?? []), ...c.taches].map(([qui, projet, texte, quand, detail]) => ({ qui, projet, texte, quand, detail })),
    dates: [...c.dates, ...(prives.dates ?? [])].sort(parDate).map(([jour, heure, texte, projet]) => ({ jour, heure, texte, projet })),
    decisions: c.decisions, phrases: c.phrases, discord: c.lienDiscord,
    github: p.github, liens: p.liens?.map(([h, l]) => [h, l.map(([a, u, d]) => [a, u.replace(/@@CODE:(\w+)@@/, (_, q) => codes[q]), d])]),
    documents: documents.filter((d) => d.pour.includes(id)).map(({ pour, ...d }) => d),
  };
  const sel = randomBytes(16);
  const cle = pbkdf2Sync(codes[id], sel, 200000, 32, "sha256");
  writeFileSync(join(coffre, id + ".bin"), Buffer.concat([sel, chiffrer(cle, JSON.stringify(coffret))]));
  gardes.add(id + ".bin");
  mkdirSync(join(sortie, id), { recursive: true });
  writeFileSync(join(sortie, id, "index.html"), readFileSync(join(ici, "source", "page.html"), "utf8").replaceAll("@@QUI@@", id).replaceAll("@@DE@@", (/^[AEIOUYH]/.test(p.nom) && p.nom !== "Youssef" ? "d'" : "de ") + p.nom));
}
for (const f of readdirSync(coffre)) if (!gardes.has(f)) rmSync(join(coffre, f));
for (const f of ["style.css", "app.js", "manche.js", "archivo.woff2", "LICENCE-Archivo.txt"]) cpSync(join(ici, "source", f), join(sortie, "espace", f));
cpSync(join(ici, "..", "da", "icone-180.png"), join(sortie, "espace", "icone-180.png"));
console.log(`${Object.keys(c.personnes).length} dashboards, ${documents.length} documents.`);
