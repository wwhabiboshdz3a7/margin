(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const vue = $("#vue"), calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fin = (s) => String(s).replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
  const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const nb = (n) => n.toLocaleString("fr-FR");
  // Progression gardée dans ce navigateur seulement.
  let P = { lecons: {}, install: {}, missions: {} };
  try { P = { ...P, ...JSON.parse(localStorage.getItem("tramontana-amine") || "{}") }; } catch {}
  const garde = () => { try { localStorage.setItem("tramontana-amine", JSON.stringify(P)); } catch {} };
  const nLecons = () => LECONS.filter((l) => P.lecons[l.id]).length;
  const nInst = () => INSTALL.filter((_, i) => P.install[i]).length;

  let minuterie = 0;
  // L'éclipse : l'ombre se retire du disque à chaque leçon terminée.
  const eclipse = () => { const f = nLecons() / LECONS.length; return `<svg class="astre" viewBox="0 0 100 100" aria-hidden="true"><mask id="ombre"><path fill="#fff" d="M0 0h100v100H0z"/><circle cx="${(66 + 90 * f).toFixed(1)}" cy="${(38 - 40 * f).toFixed(1)}" r="50"/></mask><circle cx="50" cy="50" r="50" fill="#fff" mask="url(#ombre)"/></svg>`; };
  const titre = (t, p = "") => `<div class="titre"><h1 tabindex="-1">${t}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
  const coche = (groupe, i, t) => `<label class="coche"><input type="checkbox" data-g="${groupe}" data-i="${i}" ${P[groupe][i] ? "checked" : ""}><span>${t}</span></label>`;

  const V = {
    jour() {
      const E = ETAT, n = nLecons(), reste = LECONS.find((l) => !P.lecons[l.id]);
      return `<section class="heros"><div class="texte"><h1 tabindex="-1">${n === LECONS.length ? "C'est bon Amine, tu es prêt." : n ? "Salam Amine, on reprend." : "Salam Amine, on commence ici."}</h1>
        <p>${n === LECONS.length ? "Les 7 leçons sont faites, le disque est plein. On passe aux choses sérieuses." : `${n} leçon${n > 1 ? "s" : ""} sur ${LECONS.length}. Prends ton temps, le disque s'éclaire à chaque leçon que tu finis.`}</p>
        <a class="bouton" href="${reste ? "#formation/" + reste.id : "#installation"}">${reste ? (n ? "Reprendre : " : "Première leçon : ") + reste.titre : "Passer à l'installation"}</a></div>${eclipse()}</section>
      <section class="bloc"><h2>${E.envoi ? "Les mails partent." : "On n'envoie encore rien."}</h2>
        <p class="intro">${E.envoi ? "" : `Je prépare d'abord ${nb(E.objectif)} prospects avec leur mail déjà écrit, dans toute l'Irlande. Après, c'est ton PC qui envoie, et on lance ça ensemble.`}</p>
        <div class="disques">${[[E.entreprises, "entreprises trouvées"], [E.personnes, "personnes à contacter"], [E.mails, "mails écrits"]].map(([n, t]) => `<div><i style="--r:${Math.sqrt(n / E.entreprises).toFixed(3)}"></i><p><b>${nb(n)}</b>${t}</p></div>`).join("")}</div>
        <div class="jauge" role="img" aria-label="${E.mails} mails écrits sur ${E.objectif}"><i style="width:${Math.max(0.4, (100 * E.mails) / E.objectif)}%"></i></div>
        <p class="legende">${nb(E.mails)} mails écrits sur ${nb(E.objectif)}. Relevé du ${E.releve}. <a href="#parcours">Voir le parcours d'un mail</a></p></section>
      <section class="bloc"><h2>Ce que j'attends de toi, dans l'ordre</h2><ol class="missions">${MISSIONS.map(([t, d], i) => `<li>${coche("missions", i, `<b>${t}</b>${d}`)}</li>`).join("")}</ol></section>
      <section class="bloc ciel"><h2>Entre nous</h2><ul class="regles"><li><b>Un client te demande un prix ?</b> Ne lâche pas de chiffre sur le moment. Dis-lui « on vous envoie une proposition chiffrée », puis appelle-moi et on la fait ensemble.</li><li><b>Un mot de passe ou une clé, ça ne s'envoie pas par message,</b> même à moi. On fait ça en partage d'écran.</li><li><b>Les papiers d'un client, tu ne les mets pas dans une IA en ligne.</b> Il nous les confie, alors ils restent chez nous.</li><li><b>Tu bloques ?</b> Appelle-moi. Ne reste pas une heure tout seul dessus.</li></ul><p class="signe">Ibrahim</p></section>`;
    },
    formation(id) {
      const l = LECONS.find((x) => x.id === id);
      if (!l) return titre("Formation", "Sept leçons courtes, pour que tu sois à l'aise quand un client te parle technique. À la fin de presque toutes, je te donne la phrase à lui dire.") +
        `<ol class="lecons">${LECONS.map((l) => `<li class="${P.lecons[l.id] ? "ok" : ""}"><a href="#formation/${l.id}"><h2>${l.titre}</h2><p>${l.phrase}</p><span>${P.lecons[l.id] ? "Terminée" : l.temps}</span></a></li>`).join("")}</ol>`;
      const i = LECONS.indexOf(l), s = LECONS[i + 1];
      return `<article class="lecon"><p class="retour"><a href="#formation">Toutes les leçons</a></p><h1 tabindex="-1">${l.titre}</h1><p class="phrase">${l.phrase}</p><div class="corps">${l.corps}</div>
        ${l.client ? `<aside><h2>À dire à un client</h2><p>« ${l.client} »</p></aside>` : ""}
        <section class="quiz"><h2>Vérifie que c'est clair</h2>${l.quiz.map((q, k) => `<fieldset data-k="${k}"><legend>${q.q}</legend>${q.r.map((r, j) => `<button type="button" data-j="${j}">${r}</button>`).join("")}<p class="avis" role="status"></p></fieldset>`).join("")}</section>
        <p class="suite"><a class="bouton" href="${s ? "#formation/" + s.id : "#installation"}">${s ? "Leçon suivante : " + s.titre : "Passer à l'installation"}</a></p></article>`;
    },
    installation: () => titre("Installation sur ton PC", "Il y a deux programmes à mettre : l'IA d'abord, l'outil de prospection ensuite. Va dans l'ordre et coche au fur et à mesure.") +
      `<p class="compte" role="status"></p><ol class="etapes">${INSTALL.map((e, i) => `<li><div><h2>${e.t}</h2><p>${e.d}</p>${e.c ? `<pre><code>${h(e.c)}</code></pre>` : ""}</div>${coche("install", i, `<b>C'est bon quand</b>${e.v}`)}</li>`).join("")}</ol>
       <p class="note">On n'a encore rien essayé sur ton PC, donc ça peut coincer quelque part. Dans ce cas, envoie-moi une capture d'écran, ou envoie-la à Azzedine.</p>`,
    ia: () => titre("Nos IA", "Qui fait quoi. Toi, retiens-en deux : Azzedine, à qui tu parles, et Prospection, avec qui tu travailles.") +
      `<div class="large"><table class="liste"><thead><tr><th>Nom</th><th>Ce qu'il fait</th><th>Ce qui tourne dessous</th><th>Pour toi</th></tr></thead><tbody>${ASSISTANTS.map((a) => `<tr><th>${a[0]}</th><td data-l="Fait">${a[1]}</td><td data-l="Tourne sur">${a[2]}</td><td data-l="Pour toi">${a[3]}</td></tr>`).join("")}</tbody></table></div>
       <section class="bloc ciel"><h2>Ce qu'on installe chez toi</h2><p class="intro"><code>qwen3.6:35b</code>, un modèle ouvert d'Alibaba, réglé pour l'agence et appelé « agence ». Il écrit des brouillons de réponse et lit des documents sans rien envoyer dehors.</p><a class="bouton" href="#installation">Voir les étapes</a></section>`,
    vendre: () => titre("Quoi vendre, concrètement", "Tu n'as pas besoin d'être technicien. Tu repères un signe, tu poses la question et tu laisses parler. Le chiffrage, je m'en occupe.") +
      OFFRE.map((o) => `<section class="offre"><h2>${o.t}</h2><div><h3>Les signes à repérer</h3><ul>${o.signes.map((s) => `<li>${s}</li>`).join("")}</ul></div><div><h3>La question à poser</h3><p class="question">« ${o.q} »</p><p class="petit">On construit avec : ${o.outils}</p></div></section>`).join(""),
    documents: () => titre("Documents", "Tout ce que je t'ai préparé est là, et ça s'ouvre même sans Internet.") +
      `<ul class="docs">${DOCUMENTS.map(([f, t, d, k, une]) => `<li class="${une ? "une" : ""}"><a href="documents/${f}" target="_blank" rel="noopener"><h2>${t}</h2><p>${d}</p><span>${k}</span></a></li>`).join("")}</ul>`,
    outils() {
      const g = { vendre: "On peut le vendre", tester: "À tester seulement", limite: "Vente limitée" };
      return titre("Les outils", "Ceux que j'ai retenus, et ce qu'on a le droit d'en faire. On n'a encore rien installé chez un client.") +
        `<div class="filtres" role="group" aria-label="Filtrer"><button type="button" aria-pressed="true" data-f="">Tous</button>${Object.entries(g).map(([k, v]) => `<button type="button" aria-pressed="false" data-f="${k}">${v}</button>`).join("")}</div>
         <ul class="outils">${OUTILS.map((o) => `<li data-c="${o[2]}"><h2>${o[0]}</h2><p>${o[1]}</p><p><b class="${o[2]}">${g[o[2]]}</b> ${o[3]}</p></li>`).join("")}</ul>`;
    },
    parcours() {
      let n = 0;
      const noeud = (e) => `<li><button type="button" class="noeud${e.verrou && !ETAT.envoi ? " verrou" : ""}" data-n="${n++}"><b>${n}. ${e.t}${e.verrou && !ETAT.envoi ? " <em>coupé</em>" : ""}</b><code>${h(e.code)}</code></button></li>`;
      const branche = (b, c) => `<div class="branche ${c}"><h2>${b.nom}<small>${b.lieu}</small></h2><ol>${b.noeuds.map(noeud).join("")}</ol></div>`;
      const g = branche(PARCOURS.gauche, "g"), c = PARCOURS.centre;
      const m = `<button type="button" class="noeud centre" data-n="${n++}"><b>${c.t}</b><span>${c.nom}</span><code>${h(c.code)}</code></button>`;
      const p = n; n--; // le fichier n'a pas de numéro affiché
      let d = branche(PARCOURS.droite, "d");
      d = d.replace(/data-n="(\d+)"/g, (_, x) => `data-n="${+x + 1}"`);
      return titre("Le parcours d'un mail", "Sellbird prépare tout chez moi, je te passe un fichier, puis Prospection envoie depuis ton PC. Touche une bulle pour voir ce qu'elle lit et ce qu'elle produit.") +
        `<div class="commande"><button type="button" class="bouton jouer">Suivre un prospect</button></div>
         <div class="carte"><svg class="liens" aria-hidden="true"></svg>${g}<div class="milieu">${m}</div>${d}</div><div class="detail" role="status"></div>`;
    },
  };

  function apres(nom, arg) {
    if (nom === "installation") compte();
    if (nom === "formation" && arg) {
      const l = LECONS.find((x) => x.id === arg), bon = new Set(); if (!l) return;
      const t = $("#terminal"); if (t) monterTerminal(t);
      $$(".quiz fieldset").forEach((f, k) => f.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const q = l.quiz[k], ok = +b.dataset.j === q.ok;
        $$("button", f).forEach((x) => x.classList.remove("oui", "non")); b.classList.add(ok ? "oui" : "non");
        $(".avis", f).textContent = ok ? "Oui. " + q.pq : "Pas tout à fait. Essaie encore, il n'y a pas de piège.";
        if (ok) bon.add(k);
        if (bon.size === l.quiz.length && !P.lecons[l.id]) { P.lecons[l.id] = 1; garde(); $(".avis", f).textContent += " Leçon terminée."; }
      }));
    }
    if (nom === "outils") $(".filtres").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$(".filtres button").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$(".outils li").forEach((x) => (x.hidden = b.dataset.f && x.dataset.c !== b.dataset.f));
    });
    if (nom === "parcours") carte();
  }
  function compte() { const c = $(".compte"); if (c) c.textContent = nInst() === INSTALL.length ? "Tout est installé." : `${nInst()} étape${nInst() > 1 ? "s" : ""} sur ${INSTALL.length}`; }

  function carte() {
    const tous = [...PARCOURS.gauche.noeuds, { ...PARCOURS.centre, lit: "Ce que Sellbird a préparé", sort: "La liste de départ de Prospection" }, ...PARCOURS.droite.noeuds];
    const C = $(".carte"), det = $(".detail"), bulles = $$(".noeud").sort((a, b) => a.dataset.n - b.dataset.n);
    const montre = (i, defile) => {
      bulles.forEach((b, k) => { b.classList.toggle("on", k === i); b.classList.toggle("passe", k < i); b.setAttribute("aria-pressed", k === i); });
      const e = tous[i];
      det.innerHTML = `<h2>${e.t}</h2><p>${e.d}</p><dl><dt>Lit</dt><dd>${e.lit}</dd><dt>Produit</dt><dd>${e.sort}</dd></dl>`;
      if (matchMedia("(max-width:900px)").matches) bulles[i].after(det);
      if (defile) bulles[i].scrollIntoView({ block: "center", behavior: calme ? "auto" : "smooth" });
      traits(i);
    };
    const traits = (i = -1) => {
      const s = $(".liens"), R = C.getBoundingClientRect(), m = $(".centre").getBoundingClientRect();
      if (matchMedia("(max-width:900px)").matches) { s.innerHTML = ""; return; }
      s.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`);
      s.innerHTML = bulles.map((b, k) => {
        if (b.classList.contains("centre")) return "";
        const r = b.getBoundingClientRect(), g = r.left < m.left;
        const x1 = (g ? r.right : r.left) - R.left, y1 = r.top + r.height / 2 - R.top, x2 = (g ? m.left : m.right) - R.left, n = g ? k : k - 7;
        const y2 = m.top - R.top + (m.height * (n + 1)) / 7, mx = (x1 + x2) / 2;
        return `<path d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" class="${k === i ? "on" : ""}"/>`;
      }).join("");
    };
    bulles.forEach((b, i) => b.addEventListener("click", () => { arret(); montre(i); }));
    const j = $(".jouer"), arret = () => { clearInterval(minuterie); j.textContent = "Suivre un prospect"; j.dataset.on = ""; };
    j.addEventListener("click", () => {
      if (j.dataset.on) return arret();
      let i = 0; j.dataset.on = 1; j.textContent = "Arrêter"; montre(0, true);
      minuterie = setInterval(() => (++i < tous.length ? montre(i, true) : arret()), 3200);
    });
    new ResizeObserver(() => C.isConnected && traits(bulles.findIndex((b) => b.classList.contains("on")))).observe(C);
    document.fonts?.ready.then(() => C.isConnected && montre(0));
  }

  vue.addEventListener("change", (e) => {
    const c = e.target; if (!c.dataset.g) return;
    c.checked ? (P[c.dataset.g][c.dataset.i] = 1) : delete P[c.dataset.g][c.dataset.i];
    garde(); compte();
  });
  function va(premier) {
    clearInterval(minuterie);
    let [nom, arg] = location.hash.slice(1).split("/"); if (nom === "vue") return; if (!Object.hasOwn(V, nom)) nom = "jour";
    vue.className = "v-" + nom; vue.innerHTML = V[nom](arg);
    const tw = document.createTreeWalker(vue, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) if (!tw.currentNode.parentElement.closest("code,pre")) tw.currentNode.data = fin(tw.currentNode.data);
    $$(".cote nav a").forEach((a) => { const la = a.getAttribute("href") === "#" + nom; la ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); if (la && !premier) a.scrollIntoView({ block: "nearest", inline: "center" }); });
    apres(nom, arg);
    if (premier !== true) { scrollTo(0, 0); $("h1", vue)?.focus({ preventScroll: true }); }
  }
  addEventListener("hashchange", () => va()); va(true);
})();
