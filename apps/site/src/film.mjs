// Le film de l'accueil : une suite d'images calculées à l'avance, dont on choisit
// l'instant selon le défilement. f va de -0,5 (l'avion roule) à 7 (il a atterri).
const FORMATS = {
  large: { dossier: "large", pas: 40, l: 1280, h: 720 },
  haut: { dossier: "haut", pas: 24, l: 576, h: 1152 },
};
const DEBUT = -0.5, FIN = 7, VOISINES = 7;
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
// Où est l'avion dans l'image large, pour le garder à l'écran quand on recadre.
const PLACE = [[1.8, 0.68], [2.25, 0.34], [2.85, 0.34], [3.2, 0.68]];
function place(f) {
  let i = PLACE.findIndex(([x]) => f < x);
  if (i === 0) return PLACE[0][1];
  if (i < 0) return PLACE.at(-1)[1];
  const [[x0, y0], [x1, y1]] = [PLACE[i - 1], PLACE[i]];
  return y0 + ((y1 - y0) * (f - x0)) / (x1 - x0);
}

export function creerFilm(canvas, base = "assets/film/") {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("canvas indisponible");
  const F = innerWidth < innerHeight ? FORMATS.haut : FORMATS.large;
  const total = Math.round((FIN - DEBUT) * F.pas);
  const fichiers = new Array(total), images = new Map(), encours = new Map();
  let L = 0, H = 0, ech = 1, derniere = null;
  const rang = (f) => borne((f - DEBUT) * F.pas, 0, total - 1);

  const charger = (n) => (fichiers[n] ??= fetch(`${base}${F.dossier}/${String(n).padStart(3, "0")}.webp`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .catch(() => { fichiers[n] = undefined; return null; }));
  function decoder(n) {
    if (n < 0 || n >= total || images.has(n)) return Promise.resolve(images.get(n));
    if (!encours.has(n)) encours.set(n, charger(n).then((b) => b && createImageBitmap(b)).then((i) => { encours.delete(n); if (i) images.set(n, i); return i; }, () => { encours.delete(n); }));
    return encours.get(n);
  }
  // On ne garde décodées que les images proches : les 300 à la fois prendraient plus d'un gigaoctet.
  function menage(c) {
    for (const [n, i] of images) if (Math.abs(n - c) > VOISINES + 4 && i !== derniere) { images.delete(n); i.close?.(); }
  }
  function proche(n) {
    let m = null, d = Infinity;
    for (const k of images.keys()) if (Math.abs(k - n) < d) { d = Math.abs(k - n); m = k; }
    return m;
  }
  function peindre(img, f, alpha, bx, by) {
    const zoom = Math.max(L / F.l, H / F.h) * 1.03, l = F.l * zoom, h = F.h * zoom;
    const fx = F === FORMATS.large ? place(f) : 0.5;
    const x = borne(L * 0.5 - fx * l + (l > L * 1.05 ? 0 : (fx - 0.5) * l), L - l, 0) + bx * L * 0.006, y = (H - h) * 0.4 + by * H * 0.006;
    ctx.globalAlpha = alpha; ctx.drawImage(img, x, y, l, h);
  }
  return {
    taille(l, h) {
      ech = Math.min(devicePixelRatio || 1, 1.5, 1920 / Math.max(l, 1)); L = Math.round(l * ech); H = Math.round(h * ech);
      canvas.width = L; canvas.height = H; ctx.imageSmoothingQuality = "high";
    },
    /** Charge ce qu'il faut avant d'ouvrir la page. progres reçoit 0 à 1. */
    async ouvrir(f0, f1, progres) {
      const a = Math.round(rang(f0)), b = Math.round(rang(f1)); let fait = 0;
      await Promise.all(Array.from({ length: b - a + 1 }, (_, i) => charger(a + i).then(() => progres?.(++fait / (b - a + 1)))));
      if (!(await decoder(a))) throw new Error("images absentes");
      for (let i = 1; i <= VOISINES; i++) decoder(a + i);
    },
    /** Le reste, en commençant par une image sur huit : un saut dans la page montre tout de suite quelque chose. */
    async remplir() {
      const eco = navigator.connection?.saveData, ordre = [];
      for (const s of eco ? [8, 4] : [8, 4, 2, 1]) for (let n = 0; n < total; n += s) if (!ordre.includes(n)) ordre.push(n);
      const suite = async () => { while (ordre.length) await charger(ordre.shift()); };
      await Promise.all([suite(), suite(), suite(), suite()]);
    },
    async arret(f) { const n = Math.round(rang(f)), i = await decoder(n); if (i) { derniere = i; peindre(i, f, 1, 0, 0); } },
    dessiner(f, sens, bx, by) {
      const r = rang(f), n = Math.floor(r), c = Math.round(r);
      decoder(n); decoder(n + 1);
      for (let k = 1; k <= VOISINES; k++) { const m = c + (sens < 0 ? -k : k); if (m >= 0 && m < total && fichiers[m]) decoder(m); }
      menage(c);
      const a = images.get(n), b = images.get(n + 1), q = a ? null : proche(r);
      const fond = a ?? (q === null ? derniere : images.get(q));
      if (!fond) return;
      derniere = fond; peindre(fond, f, 1, bx, by);
      if (a && b && r - n > 0.02) peindre(b, f, r - n, bx, by);
    },
  };
}
