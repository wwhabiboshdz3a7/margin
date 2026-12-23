// Garde les coches et les chiffres en ligne, pour les retrouver sur le téléphone et sur l'ordinateur.
// La version la plus récente gagne. Sans réseau, tout reste dans le navigateur et part plus tard.
(() => {
  const ici = document.currentScript, cles = ici.dataset.cles.split(",");
  const heure = (k) => +(localStorage.getItem(k + ":t") || 0);
  const attente = new Map();
  const ecrit = Storage.prototype.setItem;

  const envoie = (k) => {
    clearTimeout(attente.get(k)); attente.delete(k);
    const v = localStorage.getItem(k); if (v == null) return;
    fetch("/api/sauvegarde", { method: "PUT", keepalive: v.length < 60000, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cle: k, v, t: heure(k) }) })
      .then((r) => { if (!r.ok) throw 0; dit(""); }).catch(() => dit("Pas encore enregistré en ligne. Ça repart à la prochaine ouverture."));
  };
  Storage.prototype.setItem = function (k, v) {
    const change = this === localStorage && cles.includes(k) && this.getItem(k) !== String(v);
    ecrit.call(this, k, v);
    // Une page peut écrire ses réglages de départ toute seule : seul un vrai geste compte.
    if (!change || navigator.userActivation?.hasBeenActive === false) return;
    ecrit.call(this, k + ":t", Date.now());
    clearTimeout(attente.get(k)); attente.set(k, setTimeout(() => envoie(k), 1200));
  };
  const vide = () => [...attente.keys()].forEach(envoie);
  addEventListener("pagehide", vide);
  document.addEventListener("visibilitychange", () => document.hidden && vide());

  let barre, avis;
  const dit = (t) => { if (avis) avis.textContent = t; };
  const poseBarre = (role) => {
    if (location.pathname === "/" || barre) return;
    barre = document.createElement("div"); barre.className = "barre-tableau";
    barre.style.cssText = "grid-column:1/-1;background:#000;color:#fff;font:500 15px/1.3 'Hanken Grotesk',Hanken,Arial,sans-serif;padding:11px 20px;display:flex;gap:6px 18px;flex-wrap:wrap;border-bottom:1px solid #444";
    if (role === "ibrahim") { const a = document.createElement("a"); a.href = "/"; a.textContent = "Retour au tableau"; a.style.cssText = "color:#fff;font-weight:650"; barre.append(a); }
    else { const s = document.createElement("span"); s.textContent = "Ibrahim voit où tu en es dans les leçons et l'installation."; barre.append(s); }
    avis = document.createElement("span"); avis.setAttribute("role", "status"); barre.append(avis);
    document.body.prepend(barre);
  };

  window.SYNCHRO = fetch("/api/sauvegarde?cles=" + cles).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ role, donnees }) => {
    poseBarre(role);
    let neuf = false;
    for (const k of cles) {
      const d = donnees[k], v = localStorage.getItem(k);
      if (d && d.t > heure(k)) {
        if (d.v !== v) { ecrit.call(localStorage, k, d.v); neuf = true; }
        ecrit.call(localStorage, k + ":t", d.t);
      } else if (v != null && heure(k) > (d?.t || 0)) envoie(k);
    }
    if (neuf && location.pathname !== "/") location.reload();
  }).catch(() => {});
})();
