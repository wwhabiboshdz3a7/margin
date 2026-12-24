// Deux bots à règles (pas d'IA) : ils reconnaissent des mots-clés
// et suivent des parcours guidés. Leurs réponses viennent de rules.js
// et des fichiers stockés dans l'appli.
window.Bots = (() => {
  const R = () => window.RULES;
  const norm = (s) =>
    s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const has = (t, ...words) => words.some((w) => t.includes(norm(w)));
  const eur = (n) =>
    Math.round(n / 50) * 50 > 0
      ? (Math.round(n / 50) * 50).toLocaleString("fr-FR") + " €"
      : "0 €";
  const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  const sizeOf = (b) =>
    b > 1e9 ? (b / 1e9).toFixed(1) + " Go" : b > 1e6 ? (b / 1e6).toFixed(1) + " Mo" : Math.ceil(b / 1e3) + " Ko";

  // Version de l'espace d'Amine : grille tarifaire en cours de définition, aucun prix affiché.
  const PRICING_PENDING = { text: "La grille tarifaire est en cours de définition. Pour chiffrer un projet, appelle Ibrahim.", chips: ["Relances", "Mail de prospection", "Objection client"] };

  // ───────────── Messaoud : devis et commercial ─────────────
  const messaoud = {
    id: "messaoud",
    name: "Messaoud",
    role: "Devis, relances et prospection",
    flow: null,
    greet() {
      return {
        text: "Salut, c'est Messaoud. Je prépare les relances et les mails de prospection. Que veux-tu faire ?",
        chips: ["Relances", "Mail de prospection", "Objection client", "Grille tarifaire"],
      };
    },
    reset() { this.flow = null; },

    async reply(input) {
      const t = norm(input);
      if (has(t, "annule", "stop", "recommence")) { this.flow = null; return this.greet(); }
      if (this.flow) return this.step(input, t);

      if (has(t, "devis", "chiffr", "estim", "combien", "grille", "tarif", "tjm")) return PRICING_PENDING;
      if (false) {
        const types = R().projectTypes;
        return { text: "On part sur un devis. Quel type de projet ?", chips: Object.values(types).map((x) => x.label) };
      }
      if (has(t, "relance", "suivi", "pas de reponse")) {
        this.flow = { step: "relance-projet", data: {} };
        return { text: "Pour quel projet ? (nom du projet ou du client)" };
      }
      if (has(t, "prospect", "cold", "mail", "email", "espagne", "italie", "portugal")) {
        this.flow = { step: "cold-lang", data: {} };
        return { text: "Dans quelle langue ?", chips: ["Français", "Espagnol", "Italien", "Portugais"] };
      }
      if (has(t, "objection", "cher", "prix", "freelance", "reflechir", "rgpd")) {
        const hit = R().objections.find((o) => o.keys.some((k) => t.includes(norm(k))));
        if (hit && !has(t, "objection")) return { text: hit.answer, chips: ["Objection client", "Grille tarifaire"] };
        this.flow = { step: "objection", data: {} };
        return { text: "Qu'a dit le client, en quelques mots ?", chips: ["C'est trop cher", "Un freelance le fait moins cher", "Et nos données ?", "On va réfléchir"] };
      }
      if (has(t, "grille", "tarif", "tjm")) return this.grid();
      if (has(t, "aide", "help", "bonjour", "salut")) return this.greet();
      return { text: "Je n'ai pas compris. Je sais faire ceci :", chips: this.greet().chips };
    },

    step(input, t) {
      const f = this.flow, d = f.data, rules = R();
      switch (f.step) {
        case "type": {
          const types = Object.entries(rules.projectTypes);
          const entry =
            types.find(([, v]) => norm(v.label) === t) ||
            types.find(([, v]) => (v.keys || []).some((k) => new RegExp(`\\b${norm(k)}\\b`).test(t)));
          if (!entry) return { text: "Choisis un type dans la liste :", chips: Object.values(rules.projectTypes).map((x) => x.label) };
          d.type = entry[0];
          f.step = "screens";
          return { text: `${entry[1].label}. Combien de pages ou d'écrans à peu près ?`, chips: ["5", "10", "20", "40"] };
        }
        case "screens": {
          const n = parseInt(t, 10);
          if (!Number.isFinite(n) || n < 1) return { text: "Donne-moi un nombre, par exemple 12." };
          d.screens = n;
          f.step = "options";
          return {
            text: "Quelles options ? Clique sur chacune, puis « Terminé ».",
            chips: [...Object.values(rules.options).map((o) => o.label), "Terminé"],
          };
        }
        case "options": {
          if (has(t, "termine", "fini", "aucune", "rien", "ok")) {
            f.step = "urgent";
            return { text: "Livraison en moins de 4 semaines ?", chips: ["Oui", "Non"] };
          }
          const opt = Object.entries(rules.options).find(([k, o]) => norm(o.label) === t || t.includes(k));
          if (!opt) return { text: "Option inconnue. Choisis dans la liste ou « Terminé ».", chips: [...Object.values(rules.options).map((o) => o.label), "Terminé"] };
          if (!d.options.includes(opt[0])) d.options.push(opt[0]);
          const left = Object.entries(rules.options).filter(([k]) => !d.options.includes(k)).map(([, o]) => o.label);
          return { text: `Ajouté : ${opt[1].label}. Autre chose ?`, chips: [...left, "Terminé"] };
        }
        case "urgent": {
          d.urgent = has(t, "oui", "yes", "urgent");
          f.step = "client";
          return { text: "Nom du client (pour le devis) ?" };
        }
        case "client": {
          d.client = input.trim() || "Client";
          this.flow = null;
          return this.quote(d);
        }
        case "relance-projet": {
          d.projet = input.trim();
          f.step = "relance-prenom";
          return { text: "Prénom du contact ?" };
        }
        case "relance-prenom": {
          d.prenom = input.trim();
          this.flow = null;
          const vars = { ...d, signature: rules.signature };
          const parts = rules.followUps.map(
            (m) => `<h4>${m.when}</h4><p><b>Objet :</b> ${esc(fill(m.subject, vars))}</p><pre>${esc(fill(m.body, vars))}</pre>`
          );
          return { html: parts.join(""), text: "Voici tes trois relances :", copy: rules.followUps.map((m) => `[${m.when}] ${fill(m.subject, vars)}\n\n${fill(m.body, vars)}`).join("\n\n———\n\n"), chips: ["Grille tarifaire", "Mail de prospection"] };
        }
        case "cold-lang": {
          const map = { fr: ["fr", "francais"], es: ["es", "espagnol", "espanol"], it: ["it", "italien"], pt: ["pt", "portugais"] };
          const lang = Object.keys(map).find((k) => map[k].some((w) => t.includes(w)));
          if (!lang) return { text: "Choisis une langue :", chips: ["Français", "Espagnol", "Italien", "Portugais"] };
          d.lang = lang;
          f.step = "cold-entreprise";
          return { text: "Nom de l'entreprise ciblée ?" };
        }
        case "cold-entreprise": {
          d.entreprise = input.trim();
          f.step = "cold-prenom";
          return { text: "Prénom du contact ?" };
        }
        case "cold-prenom": {
          d.prenom = input.trim();
          f.step = "cold-sujet";
          return { text: "Quelle idée lui proposer ? (ex. « un assistant IA pour le service client »)" };
        }
        case "cold-sujet": {
          d.sujet = input.trim();
          this.flow = null;
          const tpl = rules.coldEmails[d.lang];
          const vars = { ...d, signature: rules.signature };
          const subject = fill(tpl.subject, vars), body = fill(tpl.body, vars);
          return { text: "Mail prêt :", html: `<p><b>Objet :</b> ${esc(subject)}</p><pre>${esc(body)}</pre>`, copy: `${subject}\n\n${body}`, chips: ["Mail de prospection", "Relances"] };
        }
        case "objection": {
          this.flow = null;
          const hit = rules.objections.find((o) => o.keys.some((k) => t.includes(norm(k))));
          return { text: hit ? hit.answer : "Je n'ai pas de règle pour ça. Ajoute-la dans rules.js → objections.", chips: ["Objection client", "Grille tarifaire"] };
        }
      }
      this.flow = null;
      return this.greet();
    },

    quote(d) {
      const rules = R(), type = rules.projectTypes[d.type];
      let [lo, hi] = type.days;
      const extra = Math.max(0, d.screens - 5) * rules.perExtraScreen;
      lo += extra; hi += extra;
      const lines = [[`${type.label} (${d.screens} écrans)`, type.days[0] + extra, type.days[1] + extra]];
      for (const k of d.options) {
        const o = rules.options[k];
        lo += o.days[0]; hi += o.days[1];
        lines.push([o.label, o.days[0], o.days[1]]);
      }
      const f = d.urgent ? rules.urgentFactor : 1;
      const total = [lo * rules.tjm * f, hi * rules.tjm * f];
      const rows = lines.map(([l, a, b]) => `<tr><td>${esc(l)}</td><td>${a.toFixed(1)}–${b.toFixed(1)} j</td><td>${eur(a * rules.tjm * f)} – ${eur(b * rules.tjm * f)}</td></tr>`).join("");
      const html = `<table class="quote"><thead><tr><th>Poste</th><th>Jours</th><th>Montant HT</th></tr></thead><tbody>${rows}</tbody>
        <tfoot><tr><td>Total${d.urgent ? " (urgence +" + Math.round((rules.urgentFactor - 1) * 100) + " %)" : ""}</td><td>${lo.toFixed(1)}–${hi.toFixed(1)} j</td><td>${eur(total[0])} – ${eur(total[1])}</td></tr></tfoot></table>
        <p class="muted">TJM ${rules.tjm} € HT · acompte ${Math.round(rules.deposit * 100)} % : ${eur(total[0] * rules.deposit)} à ${eur(total[1] * rules.deposit)}</p>`;
      const copy = `Devis estimatif — ${d.client}\n` + lines.map(([l, a, b]) => `- ${l} : ${eur(a * rules.tjm * f)} à ${eur(b * rules.tjm * f)}`).join("\n") + `\nTotal HT : ${eur(total[0])} à ${eur(total[1])}`;
      return { text: `Estimation pour ${d.client} :`, html, copy, chips: ["Grille tarifaire", "Relances"], saveQuote: { client: d.client, low: total[0], high: total[1] } };
    },

    grid() {
      return PRICING_PENDING;
      const r = R();
      const rows = Object.values(r.projectTypes).map((p) => `<tr><td>${p.label}</td><td>${eur(p.days[0] * r.tjm)} – ${eur(p.days[1] * r.tjm)}</td></tr>`).join("");
      return { text: `Grille de base (TJM ${r.tjm} € HT, 5 écrans, sans options) :`, html: `<table class="quote"><tbody>${rows}</tbody></table>`, chips: ["Grille tarifaire"] };
    },
  };

  // ───────────── Azzedine : fichiers et organisation ─────────────
  const azzedine = {
    id: "azzedine",
    name: "Azzedine",
    role: "Fichiers, clients et checklists",
    flow: null,
    greet() {
      return {
        text: "Salut, c'est Azzedine. Je retrouve les fichiers, je range les clients et je sors les checklists. Que veux-tu faire ?",
        chips: ["Résumé", "Chercher un fichier", "Fichiers d'un client", "Nouveau client", "Checklists"],
      };
    },
    reset() { this.flow = null; },

    async reply(input) {
      const t = norm(input);
      if (has(t, "annule", "stop")) { this.flow = null; return this.greet(); }
      if (this.flow) return this.step(input, t);

      if (has(t, "nouveau client", "cree un client", "ajoute un client")) { this.flow = { step: "new-client" }; return { text: "Nom du nouveau client ?" }; }
      const cl = Object.keys(R().checklists).find((k) => t.includes(norm(k)));
      if (cl && !has(t, "checklists")) return this.checklist(cl);
      if (has(t, "checklist")) return { text: "Quelle checklist ?", chips: Object.keys(R().checklists).map(cap) };
      if (has(t, "resume", "stat", "combien", "etat")) return this.summary();
      if (has(t, "cherche", "trouve", "ou est")) {
        const q = t.replace(/.*(chercher?|trouver?|ou est)\s*(un |le |les )?(fichiers?)?\s*/, "").trim();
        if (q) return this.search(q);
        this.flow = { step: "search" };
        return { text: "Quel nom ou mot-clé ?" };
      }
      if (has(t, "fichiers d", "dossier", "client")) {
        const clients = await Store.allClients();
        if (!clients.length) return { text: "Aucun client pour l'instant. Ajoute des fichiers en choisissant un client, ou crée-en un.", chips: ["Nouveau client"] };
        this.flow = { step: "client-files" };
        return { text: "Quel client ?", chips: clients.map((c) => c.name) };
      }
      if (has(t, "doublon")) return this.duplicates();
      if (has(t, "aide", "help", "bonjour", "salut")) return this.greet();
      return { text: "Je n'ai pas compris. Je sais faire ceci :", chips: [...this.greet().chips, "Doublons"] };
    },

    async step(input, t) {
      const f = this.flow; this.flow = null;
      if (f.step === "search") return this.search(t);
      if (f.step === "client-files") return this.clientFiles(input.trim());
      if (f.step === "new-client") {
        const name = input.trim();
        if (!name) return { text: "Nom vide, j'annule." };
        await Store.addClient(name);
        window.dispatchEvent(new Event("store-changed"));
        const r = this.checklist("vente");
        r.text = `Client « ${name} » créé. Voici la marche à suivre :`;
        return r;
      }
      return this.greet();
    },

    async summary() {
      const files = await Store.allFiles();
      const clients = await Store.allClients();
      const total = files.reduce((a, f) => a + f.size, 0);
      const by = {};
      files.forEach((f) => { by[f.client] = by[f.client] || { n: 0, s: 0 }; by[f.client].n++; by[f.client].s += f.size; });
      const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([c, v]) => `<tr><td>${esc(c)}</td><td>${v.n}</td><td>${sizeOf(v.s)}</td></tr>`).join("");
      return {
        text: `${files.length} fichiers (${sizeOf(total)}), ${clients.length} clients.`,
        html: rows ? `<table class="quote"><thead><tr><th>Client</th><th>Fichiers</th><th>Taille</th></tr></thead><tbody>${rows}</tbody></table>` : "",
        chips: ["Chercher un fichier", "Doublons", "Checklists"],
      };
    },

    async search(q) {
      const words = norm(q).split(/\s+/).filter(Boolean);
      const files = await Store.allFiles();
      const hits = files.filter((f) => words.every((w) => norm(`${f.name} ${f.client} ${f.kind} ${(f.tags || []).join(" ")}`).includes(w)));
      if (!hits.length) return { text: `Rien trouvé pour « ${q} ».`, chips: ["Chercher un fichier", "Résumé"] };
      return { text: `${hits.length} résultat(s) pour « ${q} » :`, files: hits.slice(0, 30) };
    },

    async clientFiles(name) {
      const files = (await Store.allFiles()).filter((f) => norm(f.client) === norm(name));
      if (!files.length) return { text: `Aucun fichier pour « ${name} ».`, chips: ["Fichiers d'un client", "Résumé"] };
      return { text: `${files.length} fichier(s) pour ${name} :`, files };
    },

    async duplicates() {
      const files = await Store.allFiles();
      const seen = {}, dup = [];
      files.forEach((f) => { const k = f.name + "|" + f.size; if (seen[k]) dup.push(f); else seen[k] = f; });
      if (!dup.length) return { text: "Aucun doublon (même nom, même taille).", chips: ["Résumé"] };
      return { text: `${dup.length} doublon(s) probable(s) :`, files: dup };
    },

    checklist(key) {
      const items = R().checklists[key];
      return {
        text: `Checklist « ${key} » :`,
        html: `<ul class="check">${items.map((i) => `<li><label><input type="checkbox"> ${esc(i)}</label></li>`).join("")}</ul>`,
        copy: items.map((i) => `☐ ${i}`).join("\n"),
        chips: Object.keys(R().checklists).filter((k) => k !== key).map(cap),
      };
    },
  };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  return { list: [messaoud, azzedine], esc, sizeOf };
})();
