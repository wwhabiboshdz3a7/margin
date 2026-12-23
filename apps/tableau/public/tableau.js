(() => {
  const $ = (s) => document.querySelector(s), CLE = "tramontana-taches", OBJ = window.OBJECTIF;
  const nb = (n) => n.toLocaleString("fr-FR");
  // Espace insécable avant la ponctuation double, comme on l'écrit en français.
  const fin = (s) => String(s).replace(/(\d) (?=\d{3}\b)/g, "$1\u202f").replace(/ ([?!:;»%€$])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
  const el = (t, texte, attrs = {}) => { const e = document.createElement(t); if (texte != null) e.textContent = fin(texte); Object.assign(e, attrs); return e; };
  const s = (n, mot) => `${nb(n)} ${mot}${n > 1 ? "s" : ""}`;
  const quand = (t) => {
    const d = new Date(t), m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return "à l'instant"; if (m < 60) return `il y a ${m} min`; if (m < 1440) return `il y a ${Math.floor(m / 60)} h`;
    return "le " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  };
  const lis = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const dehors = (a) => { if (/^http/.test(a.getAttribute("href"))) { a.target = "_blank"; a.rel = "noopener"; } return a; };

  // Tâches : celles du fichier, plus celles ajoutées ici.
  const etat = () => ({ faites: {}, ajouts: [], ...lis(CLE) });
  const garde = (e) => { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch {} taches(); };
  function taches() {
    const e = etat(), toutes = [...e.ajouts.map((a) => ({ ...a, perso: 1 })), ...TACHES].sort((a, b) => !!b.perso - !!a.perso);
    const ligne = (x) => {
      const li = el("li"), c = el("input", null, { type: "checkbox", id: "x-" + x.id, checked: !!e.faites[x.id] }), corps = el("div"), l = el("label");
      l.htmlFor = c.id; l.style.margin = 0; l.append(el("b", x.t)); corps.append(l);
      c.onchange = () => { const n = etat(); c.checked ? (n.faites[x.id] = Date.now()) : delete n.faites[x.id]; garde(n); };
      li.append(c, corps);
      if (!c.checked) {
        if (x.fin) { const j = Math.ceil((new Date(x.fin) - Date.now()) / 864e5); corps.append(el("p", j < 0 ? "La date limite est passée." : `Avant le ${new Date(x.fin).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", hour: "numeric" })}, dans ${s(j, "jour")}.`, { className: "fin" })); }
        if (x.d) corps.append(el("p", x.d));
        if (x.l) li.append(dehors(el("a", x.b, { href: x.l, className: "bouton" })));
      } else if (x.perso) {
        const b = el("button", "Effacer", { type: "button" });
        b.onclick = () => { const n = etat(); n.ajouts = n.ajouts.filter((a) => a.id !== x.id); delete n.faites[x.id]; garde(n); };
        li.append(b);
      }
      return li;
    };
    const reste = toutes.filter((x) => !e.faites[x.id]), ok = toutes.filter((x) => e.faites[x.id]);
    $("#taches").replaceChildren(...(reste.length ? reste.map(ligne) : [el("li", "Rien ne t'attend.", { style: "display:block" })]));
    $("#finies").hidden = !ok.length; $("#finies summary").textContent = s(ok.length, "tâche") + (ok.length > 1 ? " terminées" : " terminée"); $("#finies ul").replaceChildren(...ok.map(ligne));
  }
  $("#ajout").onsubmit = (ev) => { ev.preventDefault(); const t = $("#t").value.trim(); if (!t) return; const e = etat(); e.ajouts.unshift({ id: "p" + Date.now().toString(36), t }); $("#t").value = ""; garde(e); };

  function sellbird(x, direct) {
    const f = Math.min(1, x.mails / OBJ);
    $("#mails").textContent = `${s(x.mails, "mail")} ${x.mails > 1 ? "prêts" : "prêt"} sur ${nb(OBJ)}`;
    $("#phrase").textContent = fin(x.envoyes ? `${s(x.envoyes, "mail")} déjà ${x.envoyes > 1 ? "partis" : "parti"}.` : "Rien n'est parti. Les envois restent coupés jusqu'à ton feu vert.");
    $("#lune").setAttribute("cx", 62 + 94 * f); $("#lune").setAttribute("cy", 40 - 40 * f);
    $("#astre-t").textContent = `${nb(x.mails)} mails écrits sur ${nb(OBJ)}`;
    $("#releve").textContent = fin(direct ? `Reçu du Mac ${quand(x.t)}.${Date.now() - x.t > 864e5 ? " Le Mac n'envoie plus rien depuis plus d'un jour, ou les chiffres ne bougent plus." : ""}` : `Relevé à la main ${quand(x.t)}. Le Mac n'envoie pas encore ses chiffres ici.`);
    $("#chiffres").replaceChildren(...[["entreprises", "entreprises trouvées"], ["fouillees", "entreprises fouillées"], ["contacts", "contacts notés 60 et plus"], ["verifiees", "adresses vérifiées"], ["mails", "mails prêts"], ["envoyes", "mails envoyés"]].filter(([k]) => Number.isFinite(x[k])).map(([k, t]) => { const d = el("div"); d.append(el("dt", t), el("dd", nb(x[k]))); return d; }));
  }

  function espaces(amine) {
    const v = lis("tramontana-vinted-v1"), p = Array.isArray(v?.items) ? v.items : [], vendu = p.filter((i) => i.st === "Vendu").length;
    const L = [
      ["/amine/", "L'espace d'Amine", "Formation, installation, documents et missions.", amine ? `${amine.lecons} leçon${amine.lecons > 1 ? "s" : ""} sur 7, ${amine.install} étape${amine.install > 1 ? "s" : ""} sur 6` : "Il n'a encore rien coché ici"],
      ["/vinted/", "Achat-revente", "Le stock, les ventes, les grossistes et le calcul des prix.", p.length ? `${s(p.length, "pièce")}, ${s(vendu, "vendue")}` : "Aucune pièce achetée"],
      ["/amine/da.html", "Les 20 DA", "Le même accueil habillé de 20 façons, à comparer en grand.", "Choix à faire"],
    ];
    $(".espaces").replaceChildren(...L.map(([h, t, d, b]) => { const li = el("li"), a = el("a", null, { href: h }); a.append(el("h3", t), el("p", d), el("b", b)); li.append(a); return li; }));
  }

  function github(g) {
    if (!g?.prs) { $("#gh-etat").textContent = fin("GitHub ne répond pas. Si le dépôt vient de passer en privé, il faut ajouter le secret JETON_GITHUB dans Cloudflare."); $(".deux").hidden = true; return; }
    $("#gh-etat").textContent = fin(`${g.erreur ? "GitHub ne répond pas, voici la dernière lecture" : "Lu"} ${quand(g.t)}. Le dépôt est ${g.prive ? "privé" : "public : tout le monde peut le lire"}.`);
    const ligne = (x, d) => { const li = el("li"), a = dehors(el("a", x.titre, { href: x.url })); a.append(el("small", d)); li.append(a); return li; };
    $("#prs").replaceChildren(...(g.prs.length ? g.prs.map((p) => ligne(p, `Numéro ${p.n}, modifiée ${quand(p.t)}`)) : [el("li", "Rien à relire.")]));
    $("#commits").replaceChildren(...g.commits.map((c) => ligne(c, quand(c.t))));
  }

  const plat = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function documents() {
    const q = plat($("#q").value.trim());
    const g = DOCUMENTS.map(([nom, L]) => [nom, L.filter((d) => plat([nom, d[0], d[1], d[3]].join(" ")).includes(q))]).filter((x) => x[1].length);
    $("#docs").replaceChildren(...g.map(([nom, L]) => { const b = el("div", null, { className: "groupe" }), u = el("ul"); u.append(...L.map(([t, d, h]) => { const li = el("li"), a = dehors(el("a", null, { href: h })); a.append(el("b", t), el("span", d)); li.append(a); return li; })); b.append(el("h3", nom), u); return b; }));
    $("#rien").hidden = g.length > 0;
  }
  $("#q").oninput = documents;

  let amine = null;
  taches(); sellbird(SELLBIRD); espaces(); documents();
  SYNCHRO.then(() => { taches(); espaces(amine); });
  const relit = () => fetch("/api/accueil").then((r) => { if (r.status === 401) return location.reload(); if (!r.ok) throw 0; return r.json(); }).then((d) => {
    if (!d) return; amine = d.amine; if (d.sellbird && Number.isFinite(d.sellbird.mails)) sellbird(d.sellbird, true); espaces(amine); github(d.github);
  }).catch(() => { if (!$("#prs").children.length) github(null); });
  relit(); setInterval(() => document.hidden || relit(), 300000);
  document.addEventListener("visibilitychange", () => document.hidden || relit());
})();
