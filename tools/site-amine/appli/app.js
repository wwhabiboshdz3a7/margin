// Interface : navigation, upload groupé, liste des fichiers, chats des bots.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const { esc, sizeOf } = Bots;

  // ── Identité (les 10 DA, voir brand.js)
  const KEY = "atelier.theme";
  const fontsLoaded = new Set();
  function loadFonts(t) {
    // Polices Google : si hors ligne, l'appli garde les polices du système.
    if (fontsLoaded.has(t.id)) return;
    fontsLoaded.add(t.id);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + t.gf + "&display=swap";
    document.head.append(link);
  }
  // Règles propres à chaque DA, actives seulement quand elle est choisie.
  const daCss = document.createElement("style");
  daCss.textContent = BRAND.themes.filter((t) => t.css)
    .map((t) => t.css.replace(/(^|\})\s*([^{}]+)\{/g, (m, end, sel) => end + sel.split(",").map((s) => `[data-da="${t.id}"] ${s.trim()}`).join(",") + "{"))
    .join("\n");
  document.head.append(daCss);

  function applyTheme(id) {
    const t = BRAND.themes.find((x) => x.id === id) || BRAND.themes.find((x) => x.id === BRAND.DEFAULT) || BRAND.themes[0];
    const root = document.documentElement;
    Object.entries(t.v).forEach(([k, v]) => root.style.setProperty("--" + k, v));
    root.dataset.da = t.id;
    root.style.colorScheme = t.dark ? "dark" : "light";
    loadFonts(t);
    document.title = t.name;
    $(".brand-name").textContent = t.name;
    $(".brand-tag").textContent = t.tagline;
    $("#brand-logo").innerHTML = BRAND.logo(t);
    $('meta[name="theme-color"]').content = t.side;
    $('link[rel="icon"]').href = "data:image/svg+xml," + encodeURIComponent(BRAND.icon(t));
    $$(".theme").forEach((c) => c.classList.toggle("on", c.dataset.id === t.id));
    window.RULES.signature = "L'équipe " + t.name;
    localStorage.setItem(KEY, t.id);
  }

  // Chaque carte est une mini-appli dessinée avec la DA : barre latérale,
  // titre, bloc, bouton, avec ses vraies formes, traits, ombres et textures.
  function renderThemes() {
    $("#themes").innerHTML = BRAND.themes.map((t) => {
      const v = t.v;
      const bg = `background:${v.bg};background-image:${v["bg-img"]};background-size:${v["bg-size"]}`.replace(/"/g, "&quot;");
      return `
      <button class="theme" data-id="${t.id}" style="${bg};color:${v.ink};border-radius:${v.r}" aria-label="Habiller l'appli en ${esc(t.name)}">
        <div class="t-side" style="background:${v.side};color:${v["side-ink"]};border-right:${v["side-line"]}">
          ${BRAND.logo(t)}<i style="border-radius:${v["r-btn"]}"></i><i style="background:${v["nav-on"]};opacity:1;border-radius:${v["r-btn"]}"></i><i style="border-radius:${v["r-btn"]}"></i>
        </div>
        <div class="t-main" style="font-family:'${t.body}',system-ui,sans-serif">
          <div class="theme-name" style="font-family:'${t.title}',Georgia,serif;font-weight:${v.tw};text-transform:${v.tt};letter-spacing:${v.tls}${t.id === "cobalto" ? ";font-style:italic" : ""}">${esc(t.name)}</div>
          <div class="t-card" style="background:${v.card};border:${v.bw} solid ${v.line};border-radius:${v.r};box-shadow:${v.shadow}">${esc(t.idea)}</div>
          <div class="t-row">
            <span class="t-btn" style="background:${v.btn};color:${v["btn-ink"]};border-radius:${v["r-btn"]}">Envoyer</span>
            <span class="t-btn" style="background:${v.accent};color:${v["accent-ink"]};border-radius:${v["r-btn"]}">Accent</span>
          </div>
          <div class="t-fonts">${esc(t.title)}${t.title !== t.body ? " · " + esc(t.body) : ""}</div>
        </div>
      </button>`;
    }).join("");
    BRAND.themes.forEach((t) => loadFonts(t));
    $("#themes").addEventListener("click", (e) => {
      const card = e.target.closest(".theme");
      if (card) applyTheme(card.dataset.id);
    });
  }
  renderThemes();
  applyTheme(localStorage.getItem(KEY) || BRAND.DEFAULT);

  // ── Navigation
  function show(view) {
    $$(".nav").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
    $$(".view").forEach((v) => v.classList.toggle("on", v.id === "view-" + view));
    const input = $(`#view-${view} .composer input`);
    if (input) input.focus();
    history.replaceState(null, "", "#" + view);
  }
  $$(".nav").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));

  // ── Toast
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 4000);
  }

  // ── Upload groupé (fichiers + dossiers, en glisser-déposer ou par bouton)
  async function upload(files) {
    files = files.filter((f) => f && f.size >= 0 && !f.name.startsWith("."));
    if (!files.length) return;
    const client = $("#up-client").value.trim();
    const tags = $("#up-tags").value.split(",").map((s) => s.trim()).filter(Boolean);
    await Store.addFiles(files, client, tags);
    const total = files.reduce((a, f) => a + f.size, 0);
    toast(`${files.length} fichier(s) ajouté(s) (${sizeOf(total)})${client ? " pour " + client : ""}.`);
    refresh();
  }

  // Parcourt un dossier glissé pour récupérer tous ses fichiers.
  function readEntry(entry, path = "") {
    return new Promise((resolve) => {
      if (entry.isFile) {
        entry.file((f) => {
          try { Object.defineProperty(f, "webkitRelativePath", { value: path + f.name }); } catch {}
          resolve([f]);
        }, () => resolve([]));
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const all = [];
        const next = () =>
          reader.readEntries(async (batch) => {
            if (!batch.length) {
              const nested = await Promise.all(all.map((e) => readEntry(e, path + entry.name + "/")));
              resolve(nested.flat());
            } else { all.push(...batch); next(); }
          }, () => resolve([]));
        next();
      } else resolve([]);
    });
  }

  const drop = $("#drop");
  ["dragenter", "dragover"].forEach((ev) =>
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); })
  );
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("over")));
  drop.addEventListener("drop", async (e) => {
    e.preventDefault();
    const items = [...(e.dataTransfer.items || [])];
    const entries = items.map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    const files = entries.length
      ? (await Promise.all(entries.map((en) => readEntry(en)))).flat()
      : [...e.dataTransfer.files];
    upload(files);
  });
  // Évite que le navigateur ouvre le fichier si on le lâche à côté.
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => e.preventDefault());

  $("#pick-files").addEventListener("change", (e) => { upload([...e.target.files]); e.target.value = ""; });
  $("#pick-dir").addEventListener("change", (e) => { upload([...e.target.files]); e.target.value = ""; });

  // ── Liste des fichiers
  const fmtDate = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

  async function openFile(id) {
    const f = await Store.getFile(id);
    if (!f) return;
    const url = URL.createObjectURL(f.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  window.__openFile = openFile;

  async function refresh() {
    const [files, clients] = await Promise.all([Store.allFiles(), Store.allClients()]);
    const names = [...new Set([...clients.map((c) => c.name), ...files.map((f) => f.client)])].sort((a, b) => a.localeCompare(b, "fr"));

    $("#clients-dl").innerHTML = names.map((n) => `<option value="${esc(n)}">`).join("");
    const sel = $("#filter-client"), cur = sel.value;
    sel.innerHTML = `<option value="">Tous les clients</option>` + names.map((n) => `<option ${n === cur ? "selected" : ""}>${esc(n)}</option>`).join("");

    const q = $("#search").value.toLowerCase().trim();
    const list = files
      .filter((f) => !sel.value || f.client === sel.value)
      .filter((f) => !q || `${f.name} ${f.path} ${f.client} ${f.kind} ${(f.tags || []).join(" ")}`.toLowerCase().includes(q))
      .sort((a, b) => b.addedAt - a.addedAt);

    $("#file-rows").innerHTML = list.map((f) => `
      <tr data-id="${f.id}">
        <td class="name">${esc(f.name)}${f.path !== f.name ? `<small>${esc(f.path)}</small>` : ""}${f.tags?.length ? `<small>${f.tags.map(esc).join(" · ")}</small>` : ""}</td>
        <td><span class="kind">${esc(f.kind)}</span></td>
        <td><select class="move" aria-label="Client">${names.map((n) => `<option ${n === f.client ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></td>
        <td>${sizeOf(f.size)}</td>
        <td>${fmtDate(f.addedAt)}</td>
        <td class="acts"><button class="dl">Ouvrir</button> <button class="del">Supprimer</button></td>
      </tr>`).join("");
    $("#empty").hidden = list.length > 0;
  }

  $("#file-rows").addEventListener("click", async (e) => {
    const id = e.target.closest("tr")?.dataset.id;
    if (!id) return;
    if (e.target.classList.contains("dl")) openFile(id);
    if (e.target.classList.contains("del")) {
      const f = await Store.getFile(id);
      await Store.deleteFile(id);
      toast(`« ${f.name} » supprimé.`);
      refresh();
    }
  });
  $("#file-rows").addEventListener("change", async (e) => {
    if (!e.target.classList.contains("move")) return;
    await Store.moveFile(e.target.closest("tr").dataset.id, e.target.value);
    refresh();
  });
  $("#search").addEventListener("input", refresh);
  $("#filter-client").addEventListener("change", refresh);
  window.addEventListener("store-changed", refresh);

  // ── Chats des bots
  for (const bot of Bots.list) {
    const view = $(`#view-bot-${bot.id}`);
    view.append($("#chat-tpl").content.cloneNode(true));
    $(".bot-name", view).textContent = bot.name;
    $(".bot-role", view).textContent = bot.role + " · bot à règles, sans IA";
    const log = $(".log", view), chips = $(".chips", view), form = $(".composer", view), input = $("input", form);

    function render(r, who = "bot") {
      const m = document.createElement("div");
      m.className = "msg " + who;
      let html = r.text ? `<div>${esc(r.text)}</div>` : "";
      if (r.html) html += r.html;
      if (r.files) html += `<ul class="flist">${r.files.map((f) => `<li><button data-open="${f.id}">${esc(f.name)}</button> <span class="muted">${esc(f.client)} · ${sizeOf(f.size)}</span></li>`).join("")}</ul>`;
      if (r.copy) html += `<button class="copy">Copier</button>`;
      m.innerHTML = html;
      if (r.copy) $(".copy", m).addEventListener("click", async (e) => {
        try { await navigator.clipboard.writeText(r.copy); e.target.textContent = "Copié"; }
        catch { e.target.textContent = "Copie impossible"; }
      });
      log.append(m);
      log.scrollTop = log.scrollHeight;
      if (who === "bot") {
        chips.innerHTML = "";
        (r.chips || []).forEach((c) => {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = c;
          b.addEventListener("click", () => send(c));
          chips.append(b);
        });
      }
    }

    async function send(text) {
      if (!text.trim()) return;
      render({ text }, "me");
      const r = await bot.reply(text);
      render(r);
    }

    log.addEventListener("click", (e) => { const id = e.target.dataset.open; if (id) openFile(id); });
    form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; send(v); });
    $(".reset", view).addEventListener("click", () => { bot.reset(); log.innerHTML = ""; render(bot.greet()); });
    render(bot.greet());
  }

  // ── Installation PWA
  let deferred;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("#install").hidden = false; });
  $("#install").addEventListener("click", async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $("#install").hidden = true; });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  const start = location.hash.slice(1);
  if (start && $("#view-" + start)) show(start);
  refresh();
})();
