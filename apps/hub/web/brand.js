// ─────────────────────────────────────────────────────────────
// IDENTITÉS DE L'APPLI : les 10 directions artistiques du rapport
// docs/03-directions-artistiques.md, plus « Atelier » (neutre, provisoire).
// Dans l'appli : menu « Identité » pour essayer chaque DA.
// Quand la DA sera choisie : mettre son id dans DEFAULT ci-dessous
// (et le nom dans manifest.webmanifest + desktop/package.json).
// ─────────────────────────────────────────────────────────────
(() => {
  const DEFAULT = "atelier";

  // Petits logos (viewBox 48×48). {a} = couleur d'accent, {i} = couleur du trait.
  const marks = {
    atelier: `<rect x="9" y="9" width="30" height="30" rx="3" fill="none" stroke="{i}" stroke-width="3.5"/><rect x="19" y="19" width="10" height="10" rx="1" fill="{a}"/>`,
    autan: `<path d="M6 30C13 17 21 17 27 25S39 34 43 18" fill="none" stroke="{i}" stroke-width="3.5" stroke-linecap="round"/><path d="M8 38C16 31 24 31 30 35" fill="none" stroke="{a}" stroke-width="3" stroke-linecap="round"/>`,
    brique: `<rect x="6" y="12" width="17" height="9" fill="{a}"/><rect x="25" y="12" width="17" height="9" fill="{i}"/><rect x="15" y="23" width="17" height="9" fill="{i}"/><rect x="6" y="34" width="17" height="9" fill="{i}"/><rect x="25" y="34" width="17" height="9" fill="{a}"/>`,
    guede: `<path d="M24 5L40 24 24 43 8 24Z" fill="none" stroke="{i}" stroke-width="3"/><path d="M24 15L31 24 24 33 17 24Z" fill="{a}"/>`,
    equerre: `<path d="M12 7V39H41" fill="none" stroke="{i}" stroke-width="6" stroke-linejoin="miter"/><path d="M12 39L30 21" stroke="{a}" stroke-width="3"/>`,
    socle: `<rect x="16" y="11" width="16" height="16" fill="{a}"/><rect x="6" y="32" width="36" height="7" fill="{i}"/>`,
    meridien: `<circle cx="24" cy="24" r="17" fill="none" stroke="{i}" stroke-width="3"/><path d="M24 4V44" stroke="{a}" stroke-width="3"/><ellipse cx="24" cy="24" rx="7" ry="17" fill="none" stroke="{i}" stroke-width="1.5"/>`,
    "trois-ponts": `<path d="M4 36V30A6.5 6.5 0 0 1 17 30V36M17 36V30A6.5 6.5 0 0 1 30 30V36M30 36V30A6.5 6.5 0 0 1 44 30V36" fill="none" stroke="{i}" stroke-width="3"/><path d="M3 40H45" stroke="{a}" stroke-width="3"/>`,
    lauze: `<path d="M8 20Q24 6 40 20M8 29Q24 15 40 29M8 38Q24 24 40 38" fill="none" stroke="{i}" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="12" r="3" fill="{a}"/>`,
    halle: `<path d="M6 22L24 8 42 22Z" fill="none" stroke="{i}" stroke-width="3" stroke-linejoin="round"/><path d="M24 8V22M15 15V22M33 15V22" stroke="{i}" stroke-width="2"/><path d="M9 26V40M24 26V40M39 26V40" stroke="{a}" stroke-width="3"/><path d="M5 41H43" stroke="{i}" stroke-width="3"/>`,
    ossature: `<circle cx="24" cy="24" r="16" fill="none" stroke="{i}" stroke-width="3"/><circle cx="24" cy="24" r="8" fill="none" stroke="{i}" stroke-width="1.5"/><path d="M24 8V40M8 24H40" stroke="{i}" stroke-width="1.5"/><circle cx="24" cy="24" r="3" fill="{a}"/>`,
  };

  // paper = fond, card = cartes, ink = texte, side/sideInk = barre latérale.
  const T = (o) => o;
  const themes = [
    T({ id: "atelier", name: "Atelier", tagline: "Le poste de l'agence (provisoire)",
        paper: "#f6f2ea", card: "#fffdf8", ink: "#1d1b18", muted: "#7a7266", line: "#e3dccd", side: "#1d1b18", sideInk: "#f6f2ea", accent: "#c8553d",
        title: "Inter", body: "Inter" }),
    T({ id: "autan", name: "Autan", tagline: "On fait souffler l'IA dans vos process",
        paper: "#F6F4EF", card: "#FFFFFF", ink: "#2E3A44", muted: "#6B7780", line: "#DCE3E8", side: "#2E3A44", sideInk: "#F6F4EF", accent: "#C9893B",
        title: "Fraunces", body: "Inter" }),
    T({ id: "brique", name: "Brique", tagline: "On construit des outils qui tiennent",
        paper: "#FBF5EE", card: "#FFFFFF", ink: "#232323", muted: "#7A6A60", line: "#EBD9CC", side: "#232323", sideInk: "#FBF5EE", accent: "#B5573E",
        title: "Space Grotesk", body: "IBM Plex Sans" }),
    T({ id: "guede", name: "Guède", tagline: "Une richesse d'ici, pour toute l'Europe",
        paper: "#EFE9DD", card: "#FAF7F0", ink: "#1B2440", muted: "#6E7085", line: "#DDD4C2", side: "#1B2440", sideInk: "#EFE9DD", accent: "#B8964A",
        title: "Cormorant Garamond", body: "Manrope" }),
    T({ id: "equerre", name: "Équerre", tagline: "Livré dans les délais, documenté, maintenu",
        paper: "#F3F5F8", card: "#FFFFFF", ink: "#1F2A36", muted: "#5F6B78", line: "#DCE2E9", side: "#1F4E79", sideInk: "#FFFFFF", accent: "#F2B705",
        title: "Archivo", body: "Archivo" }),
    T({ id: "socle", name: "Socle", tagline: "Le socle technique de votre entreprise",
        paper: "#FAFAF8", card: "#FFFFFF", ink: "#2B2B2B", muted: "#76736E", line: "#D9D4CC", side: "#2B2B2B", sideInk: "#FAFAF8", accent: "#7F9C86",
        title: "Instrument Serif", body: "Geist" }),
    T({ id: "meridien", name: "Méridien", tagline: "On relie, on oriente",
        paper: "#FBF8F2", card: "#FFFFFF", ink: "#0E3B5C", muted: "#5D7385", line: "#E7DCC8", side: "#0E3B5C", sideInk: "#FBF8F2", accent: "#E0684B",
        title: "DM Serif Display", body: "DM Sans" }),
    T({ id: "trois-ponts", name: "Trois Ponts", tagline: "Trois frères, trois ponts",
        paper: "#ECE6DA", card: "#F7F3EB", ink: "#1C1C1C", muted: "#6A6660", line: "#D9D0C0", side: "#1C1C1C", sideInk: "#ECE6DA", accent: "#A9503A",
        title: "Playfair Display", body: "Source Sans 3" }),
    T({ id: "lauze", name: "Lauze", tagline: "Fait pour durer",
        paper: "#F4F4F2", card: "#FFFFFF", ink: "#2F3438", muted: "#6B7176", line: "#DDDFDC", side: "#4B5258", sideInk: "#F4F4F2", accent: "#B06A3B",
        title: "Syne", body: "Work Sans" }),
    T({ id: "halle", name: "Halle", tagline: "On fabrique, on échange",
        paper: "#F7F3EC", card: "#FFFDF8", ink: "#1E1E1E", muted: "#6F6A62", line: "#E6DCCB", side: "#2F4B3A", sideInk: "#F7F3EC", accent: "#D8B98C",
        title: "Bricolage Grotesque", body: "Inter" }),
    T({ id: "ossature", name: "Ossature", tagline: "La structure de vos outils",
        paper: "#0D1117", card: "#161B22", ink: "#EDE8DF", muted: "#8B949E", line: "#2A313B", side: "#070A0E", sideInk: "#EDE8DF", accent: "#D7263D",
        title: "Unbounded", body: "IBM Plex Sans" }),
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
