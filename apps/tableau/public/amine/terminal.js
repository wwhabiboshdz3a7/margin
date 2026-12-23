// Faux terminal pour apprendre : un petit système de fichiers en mémoire, rien ne touche au vrai PC.
window.monterTerminal = (hote, fini) => {
  const fs = { Documents: { "notes.txt": "Rappeler le client jeudi.\nDemander à voir son fichier de stock.", Prospection: { "Prospection.exe": "(programme)", "prospects.csv": "entreprise;pays;score\nExemple Ltd;IE;78\nTest & Co;IE;64" } }, Images: { "logo.png": "(image)" } };
  let ou = [], hist = [], h = 0;
  const dossier = (x) => x && typeof x === "object";
  const lire = (p) => p.reduce((n, k) => (dossier(n) && Object.hasOwn(n, k) ? n[k] : undefined), fs);
  const chemin = (s = "") => {
    const p = s.startsWith("~") || s.startsWith("/") ? [] : [...ou];
    for (const k of s.replace(/^~?\/?/, "").split("/")) k === ".." ? p.pop() : k && k !== "." && p.push(k);
    return p;
  };
  const parent = (p) => [lire(p.slice(0, -1)), p.at(-1)];
  const E = (m) => { throw new Error(m); };
  const cmd = {
    help: () => "pwd  ls  cd  cat  mkdir  touch  echo  cp  mv  rm  ollama list  clear",
    pwd: () => "/home/amine" + (ou.length ? "/" + ou.join("/") : ""),
    ls: ([a]) => { const n = lire(chemin(a)); if (n === undefined) E(`ls: ${a} : introuvable`); return dossier(n) ? Object.keys(n).map((k) => (dossier(n[k]) ? k + "/" : k)).join("  ") : a; },
    cd: ([a]) => { const p = a ? chemin(a) : []; if (!dossier(lire(p))) E(`cd: ${a} : ce dossier n'existe pas`); ou = p; return ""; },
    cat: ([a]) => { if (!a) E("cat: il manque le nom du fichier"); const n = lire(chemin(a)); if (n === undefined) E(`cat: ${a} : introuvable`); if (dossier(n)) E(`cat: ${a} est un dossier`); return n; },
    mkdir: ([a]) => { if (!a) E("mkdir: il manque le nom du dossier"); const [p, k] = parent(chemin(a)); if (!dossier(p) || !k) E("mkdir: chemin introuvable"); if (Object.hasOwn(p, k)) E(`mkdir: ${a} existe déjà`); p[k] = {}; return ""; },
    touch: ([a]) => { if (!a) E("touch: il manque le nom du fichier"); const [p, k] = parent(chemin(a)); if (!dossier(p) || !k) E("touch: chemin introuvable"); p[k] ??= ""; return ""; },
    rm: (a) => { const c = a.filter((x) => !x.startsWith("-"))[0]; if (!c) E("rm: il manque le nom du fichier"); const [p, k] = parent(chemin(c)); if (!dossier(p) || !k || !Object.hasOwn(p, k)) E(`rm: ${c} : introuvable`); if (dossier(p[k]) && !a.some((x) => /^-.*r/.test(x))) E(`rm: ${c} est un dossier`); delete p[k]; if (!lire(ou)) ou = []; return ""; },
    cp: ([a, b]) => copie("cp", a, b), mv: ([a, b]) => copie("mv", a, b),
    ollama: ([a]) => a === "list" ? "NAME              SIZE\nagence:latest     24 GB\nqwen3.6:35b       24 GB" : a === "run" ? "Ici on ne fait que s'entraîner. Sur ton PC, cet ordre ouvre la discussion avec l'assistant." : "Essaie : ollama list",
  };
  function copie(nom, a, b) {
    if (!a || !b) E(`${nom}: il faut deux noms, la source puis la destination`);
    const s = chemin(a), n = lire(s); if (n === undefined || !s.length) E(`${nom}: ${a} : introuvable`);
    let d = chemin(b); if (dossier(lire(d))) d = [...d, s.at(-1)];
    if (d.slice(0, s.length).join("/") === s.join("/")) E(`${nom}: source et destination identiques`);
    const [p, k] = parent(d); if (!dossier(p)) E(`${nom}: ${b} : introuvable`);
    p[k] = structuredClone(n); if (nom === "mv") delete parent(s)[0][s.at(-1)];
    return "";
  }
  const ex = [
    ["Demande où tu es", "pwd", (c) => c === "pwd"],
    ["Regarde ce qu'il y a ici", "ls", (c) => /^ls\b/.test(c)],
    ["Entre dans Documents", "cd Documents", () => ou[0] === "Documents"],
    ["Lis le fichier notes.txt", "cat notes.txt", (c) => /^cat .*notes\.txt/.test(c)],
    ["Crée un dossier clients", "mkdir clients", () => dossier(fs.Documents?.clients)],
    ["Écris une ligne dans un fichier", "echo \"Rappeler jeudi\" > clients/suivi.txt", () => !!fs.Documents?.clients?.["suivi.txt"]],
    ["Vérifie quels modèles d'IA sont installés", "ollama list", (c) => /^ollama list/.test(c)],
  ];
  let fait = 0;
  hote.innerHTML = `<div class="term"><ol class="exos"></ol><div class="ecran"><div class="sortie" role="log" aria-label="Sortie du terminal"></div><form><label><span class="invite"></span><input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ordre à taper"></label></form></div></div>`;
  const $ = (s) => hote.querySelector(s), sortie = $(".sortie"), champ = $("input");
  const invite = () => ($(".invite").textContent = `amine:~${ou.length ? "/" + ou.join("/") : ""}$`);
  const exos = () => ($(".exos").innerHTML = ex.map(([t, c], i) => `<li class="${i < fait ? "ok" : i === fait ? "la" : ""}">${t}${i === fait ? `<button type="button" title="Mettre cet ordre dans le terminal">${c.replace(/&/g, "&amp;").replace(/>/g, "&gt;")}</button>` : ""}</li>`).join(""));
  const ajoute = (t, cl) => { const d = document.createElement("div"); d.className = cl; d.textContent = t; sortie.append(d); sortie.scrollTop = 1e6; };
  hote.addEventListener("click", (e) => { if (e.target.matches(".exos button")) champ.value = ex[fait][1]; if (e.target.closest(".exos button,.ecran") && !String(getSelection())) champ.focus(); });
  champ.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); h = Math.max(0, Math.min(hist.length, h + (e.key === "ArrowUp" ? -1 : 1))); champ.value = hist[h] ?? ""; } });
  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const c = champ.value.trim(); champ.value = ""; if (!c) return;
    hist.push(c); h = hist.length; ajoute($(".invite").textContent + " " + c, "tape");
    let reussi = true;
    if (c === "clear") sortie.textContent = "";
    else try {
      let [, avant, vers] = c.match(/^(.*?)(?:\s*>\s*(\S+))?$/);
      const mots = (avant.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((m) => m.replace(/^(["'])(.*)\1$/, "$2"));
      const [v, ...a] = mots;
      let r = v === "echo" ? a.join(" ") : Object.hasOwn(cmd, v) ? cmd[v](a) : E(`${v} : ordre inconnu ici. Tape help pour la liste.`);
      if (vers) { const [p, k] = parent(chemin(vers)); if (!dossier(p)) E(`${vers} : dossier introuvable`); if (dossier(p[k])) E(`${vers} est un dossier`); p[k] = r; r = ""; }
      if (r) ajoute(r, "rep");
    } catch (x) { reussi = false; ajoute(x.message, "err"); }
    invite();
    if (reussi && fait < ex.length && ex[fait][2](c)) { fait++; exos(); if (fait === ex.length) { ajoute("Bravo, tu connais les bases.", "bravo"); fini?.(); } }
  });
  invite(); exos();
};
