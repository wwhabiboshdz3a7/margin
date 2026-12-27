// Construit en-ligne/appels/ : la liste d'appels du prospecteur, chiffrée.
//   node appels.mjs <dossier privé qui contient contenu.mjs>
// Le code est gardé dans <dossier privé>/code.txt. Rien de ce dossier ne doit entrer dans le dépôt.
import { createCipheriv, pbkdf2Sync, randomBytes, randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const prive = resolve(process.argv[2] ?? "");
const { default: _, ...contenu } = await import(pathToFileURL(join(prive, "contenu.mjs")).href);
const fichier = join(prive, "code.txt"), SIGNES = "abcdefghjkmnpqrstuvwxyz23456789";
if (!existsSync(fichier)) writeFileSync(fichier, Array.from({ length: 27 }, () => SIGNES[randomInt(SIGNES.length)]).join(""), { mode: 0o600 });
const code = readFileSync(fichier, "utf8").trim();
const sel = randomBytes(16), iv = randomBytes(12);
const a = createCipheriv("aes-256-gcm", pbkdf2Sync(code, sel, 200000, 32, "sha256"), iv);
const sortie = join(dirname(fileURLToPath(import.meta.url)), "en-ligne", "appels", "liste.bin");
writeFileSync(sortie, Buffer.concat([sel, iv, a.update(JSON.stringify(contenu)), a.final(), a.getAuthTag()]));
console.log(`${contenu.fiches.length} entreprises.`);
