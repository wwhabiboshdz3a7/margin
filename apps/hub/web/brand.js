// ─────────────────────────────────────────────────────────────
// IDENTITÉS DE L'APPLI : les 10 directions artistiques du rapport
// docs/03-directions-artistiques.md, renommées pour l'international
// (v3, 20 déc. 2026 : chaque DA a sa propre structure), plus « Atelier » (neutre, provisoire).
// Dans l'appli : menu « Identité » pour essayer chaque DA.
// Quand la DA sera choisie : mettre son id dans DEFAULT ci-dessous
// (et le nom dans manifest.webmanifest + desktop/package.json).
// ─────────────────────────────────────────────────────────────
(() => {
  const DEFAULT = "atelier";

  // Petits logos (viewBox 48×48). {a} = couleur d'accent, {i} = couleur du trait.
  const marks = {
    atelier: `<rect x="9" y="9" width="30" height="30" rx="3" fill="none" stroke="{i}" stroke-width="3.5"/><rect x="19" y="19" width="10" height="10" rx="1" fill="{a}"/>`,
    tramontana: `<path d="M6 30C13 17 21 17 27 25S39 34 43 18" fill="none" stroke="{i}" stroke-width="3.5" stroke-linecap="round"/><path d="M8 38C16 31 24 31 30 35" fill="none" stroke="{a}" stroke-width="3" stroke-linecap="round"/>`,
    cotto: `<rect x="6" y="12" width="17" height="9" fill="{a}"/><rect x="25" y="12" width="17" height="9" fill="{i}"/><rect x="15" y="23" width="17" height="9" fill="{i}"/><rect x="6" y="34" width="17" height="9" fill="{i}"/><rect x="25" y="34" width="17" height="9" fill="{a}"/>`,
    cobalto: `<path d="M24 5L40 24 24 43 8 24Z" fill="none" stroke="{i}" stroke-width="3"/><path d="M24 15L31 24 24 33 17 24Z" fill="{a}"/>`,
    squadra: `<path d="M12 7V39H41" fill="none" stroke="{i}" stroke-width="6" stroke-linejoin="miter"/><path d="M12 39L30 21" stroke="{a}" stroke-width="3"/>`,
    basalto: `<rect x="16" y="11" width="16" height="16" fill="{a}"/><rect x="6" y="32" width="36" height="7" fill="{i}"/>`,
    norte: `<circle cx="24" cy="24" r="17" fill="none" stroke="{i}" stroke-width="3"/><path d="M24 4V44" stroke="{a}" stroke-width="3"/><ellipse cx="24" cy="24" rx="7" ry="17" fill="none" stroke="{i}" stroke-width="1.5"/>`,
    arco: `<path d="M4 36V30A6.5 6.5 0 0 1 17 30V36M17 36V30A6.5 6.5 0 0 1 30 30V36M30 36V30A6.5 6.5 0 0 1 44 30V36" fill="none" stroke="{i}" stroke-width="3"/><path d="M3 40H45" stroke="{a}" stroke-width="3"/>`,
    ardesia: `<path d="M8 20Q24 6 40 20M8 29Q24 15 40 29M8 38Q24 24 40 38" fill="none" stroke="{i}" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="12" r="3" fill="{a}"/>`,
    officina: `<path d="M6 22L24 8 42 22Z" fill="none" stroke="{i}" stroke-width="3" stroke-linejoin="round"/><path d="M24 8V22M15 15V22M33 15V22" stroke="{i}" stroke-width="2"/><path d="M9 26V40M24 26V40M39 26V40" stroke="{a}" stroke-width="3"/><path d="M5 41H43" stroke="{i}" stroke-width="3"/>`,
    nervura: `<circle cx="24" cy="24" r="16" fill="none" stroke="{i}" stroke-width="3"/><circle cx="24" cy="24" r="8" fill="none" stroke="{i}" stroke-width="1.5"/><path d="M24 8V40M8 24H40" stroke="{i}" stroke-width="1.5"/><circle cx="24" cy="24" r="3" fill="{a}"/>`,
  };

  // Chaque DA a sa propre structure, pas seulement ses couleurs :
  // r = arrondi des blocs, rb = arrondi des boutons, bw = épaisseur des traits,
  // shadow = ombre, img/size = texture du fond, sl = trait de la barre latérale.
  // gf = polices Google à charger. css = règles propres à la DA.
  const D = (t) => {
    const v = {
      bg: t.bg, ink: t.ink, muted: t.muted, line: t.line, card: t.card,
      side: t.side, "side-ink": t.sideInk, "side-line": t.sl || "0",
      accent: t.accent, "accent-ink": t.accentInk, btn: t.btn, "btn-ink": t.btnInk,
      "nav-on": t.navOn, "nav-on-ink": t.navOnInk,
      r: t.r, "r-btn": t.rb, bw: t.bw || "1px", shadow: t.shadow || "none",
      "bg-img": t.img || "none", "bg-size": t.size || "auto",
      "font-title": `"${t.title}"`, "font-body": `"${t.body}"`, tw: t.tw || 600, h1: t.h1 || "2rem", tt: t.tt || "none", tls: t.tls || "-0.02em",
    };
    return { ...t, v };
  };

  const themes = [
    D({ id: "atelier", name: "Atelier", tagline: "Le poste de l'agence (provisoire)", idea: "Neutre, en attendant le choix.",
        bg: "#FFFFFF", ink: "#111111", muted: "#666666", line: "#E2E2E2", card: "#FFFFFF", side: "#F3F3F3", sideInk: "#111111", sl: "1px solid #E2E2E2",
        accent: "#0050FF", accentInk: "#FFFFFF", btn: "#111111", btnInk: "#FFFFFF", navOn: "#111111", navOnInk: "#FFFFFF",
        r: "8px", rb: "6px", title: "Hanken Grotesk", body: "Hanken Grotesk", gf: "Hanken+Grotesk:wght@400;600;700" }),

    D({ id: "squadra", name: "Squadra", tagline: "One team, built square", idea: "Noir et blanc pur, comme un plan d'architecte : trame millimétrée, traits noirs épais, angles droits, titres en police de terminal.",
        bg: "#FFFFFF", ink: "#000000", muted: "#555555", line: "#000000", card: "#FFFFFF", side: "#FFFFFF", sideInk: "#000000", sl: "2px solid #000000",
        accent: "#000000", accentInk: "#FFFFFF", btn: "#000000", btnInk: "#FFFFFF", navOn: "#000000", navOnInk: "#FFFFFF",
        r: "0", rb: "0", bw: "2px", img: "linear-gradient(#0000000c 1px,transparent 1px),linear-gradient(90deg,#0000000c 1px,transparent 1px)", size: "24px 24px",
        title: "JetBrains Mono", body: "Hanken Grotesk", tw: 800, h1: "2.2rem", tls: "-0.04em", gf: "JetBrains+Mono:wght@800&family=Hanken+Grotesk:wght@400;600" }),

    D({ id: "tramontana", name: "Tramontana", tagline: "Software that moves fast", idea: "Noir et blanc inversé : fond noir profond, texte blanc, filets fins, tout en police mono comme une console.",
        bg: "#000000", ink: "#F2F2F2", muted: "#8A8A8A", line: "#2E2E2E", card: "#0B0B0B", side: "#000000", sideInk: "#F2F2F2", sl: "1px solid #2E2E2E", dark: true,
        accent: "#FFFFFF", accentInk: "#000000", btn: "#FFFFFF", btnInk: "#000000", navOn: "#FFFFFF", navOnInk: "#000000",
        r: "0", rb: "0", title: "IBM Plex Mono", body: "IBM Plex Mono", tw: 600, h1: "2rem", tls: "-0.03em", gf: "IBM+Plex+Mono:wght@400;600",
        css: `.view.on h1::before{content:"> "}.brand-name::after{content:"_";animation:blink 1.1s steps(1) infinite}` }),

    D({ id: "cotto", name: "Cotto", tagline: "Built to last", idea: "Terre cuite et faïence : barre latérale brique pleine, fond blanc, accent vert majolique, traits épais.",
        bg: "#FFFFFF", ink: "#2A1A12", muted: "#6E5548", line: "#E4D6CC", card: "#FFFFFF", side: "#B4452B", sideInk: "#FFFFFF",
        accent: "#1F6F5C", accentInk: "#FFFFFF", btn: "#2A1A12", btnInk: "#FFFFFF", navOn: "#FFFFFF", navOnInk: "#B4452B",
        r: "4px", rb: "4px", bw: "2px", img: "linear-gradient(#B4452B14 2px,transparent 2px),linear-gradient(90deg,#B4452B14 2px,transparent 2px)", size: "56px 28px",
        title: "Gabarito", body: "Onest", tw: 800, h1: "2.4rem", tls: "-0.03em", gf: "Gabarito:wght@800&family=Onest:wght@400;600" }),

    D({ id: "cobalto", name: "Cobalto", tagline: "Deep tech, clear results", idea: "Tout en bleu cobalt, du bord au bord. Texte blanc, grands titres en serif italique, un jaune citron.",
        bg: "#1438C8", ink: "#FFFFFF", muted: "#C3D1FF", line: "#3C5CDA", card: "#1C43DA", side: "#0F2BA3", sideInk: "#FFFFFF", dark: true,
        accent: "#FFE45C", accentInk: "#0F2BA3", btn: "#FFFFFF", btnInk: "#1438C8", navOn: "#FFFFFF", navOnInk: "#1438C8",
        r: "14px", rb: "10px", title: "Instrument Serif", body: "Instrument Sans", tw: 400, h1: "3rem", tls: "-0.01em", gf: "Instrument+Serif:ital@1&family=Instrument+Sans:wght@400;600",
        css: `h1,.brand-name,.bot-name,.theme-name{font-style:italic}` }),

    D({ id: "basalto", name: "Basalto", tagline: "Rock-solid foundations", idea: "Roche volcanique : noir minéral grainé, titres hauts et serrés en capitales, une coulée orange lave.",
        bg: "#1E1D1B", ink: "#ECE8E1", muted: "#9A958C", line: "#3A3834", card: "#262522", side: "#141412", sideInk: "#ECE8E1", sl: "1px solid #3A3834", dark: true,
        accent: "#F05A28", accentInk: "#141412", btn: "#F05A28", btnInk: "#141412", navOn: "#F05A28", navOnInk: "#141412",
        r: "2px", rb: "2px", img: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.07'/%3E%3C/svg%3E")`,
        title: "Big Shoulders Display", body: "Chivo", tw: 800, h1: "3rem", tt: "uppercase", tls: "0", gf: "Big+Shoulders+Display:wght@800&family=Chivo:wght@400;600" }),

    D({ id: "norte", name: "Norte", tagline: "We point the way", idea: "Hebdomadaire international : blanc, filets noirs, onglet rouge, panneaux gris-bleu, serif de presse.",
        bg: "#FFFFFF", ink: "#121212", muted: "#56636C", line: "#D3DDE2", card: "#E3ECF0", side: "#FFFFFF", sideInk: "#121212", sl: "1px solid #121212",
        accent: "#E3120B", accentInk: "#FFFFFF", btn: "#E3120B", btnInk: "#FFFFFF", navOn: "#E3ECF0", navOnInk: "#121212",
        r: "0", rb: "0", title: "Source Serif 4", body: "Source Sans 3", tw: 600, h1: "2.4rem", tls: "-0.015em", gf: "Source+Serif+4:wght@600&family=Source+Sans+3:wght@400;600",
        css: `.side{position:relative}.side::before{content:"";position:absolute;top:0;left:20px;width:34px;height:10px;background:#E3120B}.nav.on{box-shadow:inset 4px 0 0 #E3120B}.drop{border-style:solid}` }),

    D({ id: "arco", name: "Arco", tagline: "Bridging business and AI", idea: "Méditerranée : barre ocre pleine, blocs en forme d'arche, bleu outremer, boutons ronds.",
        bg: "#FFFFFF", ink: "#1B1B1B", muted: "#5F5A52", line: "#E6DFD2", card: "#FFFFFF", side: "#F2C14E", sideInk: "#1B1B1B",
        accent: "#2740D9", accentInk: "#FFFFFF", btn: "#2740D9", btnInk: "#FFFFFF", navOn: "#1B1B1B", navOnInk: "#F2C14E",
        r: "32px 32px 6px 6px", rb: "999px", title: "Gloock", body: "Epilogue", tw: 400, h1: "2.6rem", tls: "-0.01em", gf: "Gloock&family=Epilogue:wght@400;600" }),

    D({ id: "ardesia", name: "Ardesia", tagline: "Secure by design", idea: "Couleurs de terminal Solarized : fond bleu-noir, texte gris doux, jaune et cyan de coloration de code, tout en Fira Code.",
        bg: "#002B36", ink: "#D5DEDE", muted: "#839496", line: "#0E4452", card: "#073642", side: "#00212B", sideInk: "#D5DEDE", dark: true,
        accent: "#B58900", accentInk: "#002B36", btn: "#2AA198", btnInk: "#002B36", navOn: "#073642", navOnInk: "#B58900",
        r: "4px", rb: "3px", title: "Fira Code", body: "Fira Code", tw: 600, h1: "1.9rem", tls: "-0.02em", gf: "Fira+Code:wght@400;600",
        css: `.view.on h1::before{content:"~/ ";color:#2AA198}.nav.on{box-shadow:inset 3px 0 0 #B58900}.kind{color:#2AA198}` }),

    D({ id: "officina", name: "Officina", tagline: "Where tools get made", idea: "Éditeur de code sombre : gris anthracite, texte clair, vert, jaune et bleu de coloration syntaxique, JetBrains Mono partout.",
        bg: "#1E1E1E", ink: "#D4D4D4", muted: "#8B8B8B", line: "#333333", card: "#252526", side: "#181818", sideInk: "#CCCCCC", sl: "1px solid #2B2B2B", dark: true,
        accent: "#4EC9B0", accentInk: "#1E1E1E", btn: "#569CD6", btnInk: "#1E1E1E", navOn: "#37373D", navOnInk: "#FFFFFF",
        r: "2px", rb: "2px", title: "JetBrains Mono", body: "JetBrains Mono", tw: 700, h1: "1.9rem", tls: "-0.03em", gf: "JetBrains+Mono:wght@400;700",
        css: `.view.on h1::before{content:"// ";color:#6A9955}.nav.on{box-shadow:inset 2px 0 0 #4EC9B0}.kind{color:#DCDCAA}.files td.name{color:#9CDCFE}` }),

    D({ id: "nervura", name: "Nervura", tagline: "The structure behind your tools", idea: "Vieux terminal à phosphore : noir, texte vert, une seule police mono, curseur qui clignote.",
        bg: "#050805", ink: "#7CFF9B", muted: "#3FA35A", line: "#16351F", card: "#0A110B", side: "#030503", sideInk: "#7CFF9B", sl: "1px solid #16351F", dark: true,
        accent: "#7CFF9B", accentInk: "#050805", btn: "#7CFF9B", btnInk: "#050805", navOn: "#7CFF9B", navOnInk: "#050805",
        r: "0", rb: "0", title: "Martian Mono", body: "Martian Mono", tw: 700, h1: "1.8rem", tls: "-0.02em", gf: "Martian+Mono:wght@400;700",
        css: `.view.on h1::before{content:"$ "}.brand-name::after{content:"\\2588";animation:blink 1.1s steps(1) infinite;margin-left:4px}body{text-shadow:0 0 6px #7CFF9B33}` }),
  ];

  function logo(t, onSide = true) {
    const inner = marks[t.id].replace(/\{a\}/g, t.accent).replace(/\{i\}/g, onSide ? t.sideInk : t.ink);
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  }
  // Icône d'appli (favicon) : logo sur fond de la barre latérale.
  function icon(t) {
    const inner = marks[t.id].replace(/\{a\}/g, t.accent).replace(/\{i\}/g, t.sideInk);
    return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect width="48" height="48" rx="10" fill="${t.side}"/><g transform="translate(7.2 7.2) scale(.7)">${inner}</g></svg>`;
  }

  window.BRAND = { DEFAULT, themes, logo, icon };
})();
