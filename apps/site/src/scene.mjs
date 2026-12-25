// Le décor du site, dessiné sur un canvas : ciel, soleil, montagnes, aérodrome, manche à air et avion.
// Une seule fonction, `peindre(ctx, w, h, e)`. L'état `e` décrit l'instant ; elle ne garde rien en mémoire.
import { manche } from "./manche.mjs";

export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const doux = (t) => { t = borne(t); return t * t * (3 - 2 * t); };

const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Couleurs à quatre heures : plein jour, soleil bas, crépuscule, nuit.
const HEURES = [0, 0.42, 0.7, 1];
const PALETTE = Object.fromEntries(Object.entries({
  haut: ["#5ab8fb", "#4a9fe0", "#173a66", "#050a16"],
  milieu: ["#8fd2ff", "#a9d3ea", "#46698f", "#0b1830"],
  bas: ["#d2edff", "#ffd987", "#f0943f", "#16305a"],
  loinOmbre: ["#5fb2ee", "#4f8fc4", "#1f3f66", "#0c1c36"],
  loinClair: ["#8ccdfb", "#f3c98a", "#a86f4a", "#12284a"],
  presOmbre: ["#a5d8fb", "#6fa9d6", "#24486f", "#0a172c"],
  presClair: ["#e6f4ff", "#ffe6b8", "#c98a57", "#142b4e"],
  sol: ["#ffffff", "#f4ead6", "#2a3f5c", "#081222"],
  herbe: ["#dcefff", "#e6d9bf", "#1c3150", "#060e1c"],
  piste: ["#0a0a0a", "#0a0a0a", "#080b12", "#03060c"],
  nuage: ["#ffffff", "#fff0d2", "#7f8fa8", "#1a2c4c"],
}).map(([k, v]) => [k, v.map(rvb)]));

function couleurs(nuit) {
  let i = 0;
  while (i < 2 && nuit > HEURES[i + 1]) i++;
  const t = borne((nuit - HEURES[i]) / (HEURES[i + 1] - HEURES[i]));
  const c = {};
  for (const k in PALETTE) c[k] = `rgb(${PALETTE[k][i].map((v, j) => Math.round(mix(v, PALETTE[k][i + 1][j], t))).join(",")})`;
  return c;
}

const LOIN = [[0, 0.40], [0.09, 0.62], [0.17, 0.42], [0.28, 0.86], [0.38, 0.40], [0.47, 0.60], [0.56, 0.38], [0.68, 0.94], [0.79, 0.42], [0.89, 0.72], [1, 0.40]];
const PRES = [[0, 0.20], [0.06, 0.34], [0.13, 0.16], [0.22, 0.50], [0.32, 0.14], [0.41, 0.36], [0.5, 0.13], [0.6, 0.46], [0.71, 0.15], [0.81, 0.40], [0.91, 0.14], [0.96, 0.30], [1, 0.20]];

function chaine(ctx, pics, largeur, haut, base, decale, ombre, clair, w) {
  const x0 = -(((decale % largeur) + largeur) % largeur);
  for (let o = x0; o < w; o += largeur) {
    const p = pics.map(([x, y]) => [o + x * largeur, base - y * haut]);
    ctx.fillStyle = ombre;
    ctx.beginPath(); ctx.moveTo(p[0][0], base + 2);
    for (const q of p) ctx.lineTo(q[0], q[1]);
    ctx.lineTo(p.at(-1)[0] + 1, base + 2); ctx.fill();
    ctx.fillStyle = clair;
    ctx.beginPath();
    for (let i = 1; i < p.length - 1; i++) {
      const [x, y] = p[i], a = p[i - 1];
      if (y > a[1] || y > p[i + 1][1]) continue;
      const H = base - y;
      ctx.moveTo(a[0], a[1]); ctx.lineTo(x, y);
      ctx.lineTo(x + H * 0.1, y + H * 0.24); ctx.lineTo(x - H * 0.07, y + H * 0.46);
      ctx.lineTo(x + H * 0.05, y + H * 0.7); ctx.lineTo(x - H * 0.1, base + 2); ctx.lineTo(a[0], base + 2);
    }
    ctx.fill();
  }
}

function nuage(ctx, x, y, L) {
  const H = L * 0.085;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + L * 0.18, y - H * 0.9, x + L * 0.38, y - H, x + L * 0.55, y - H * 0.8);
  ctx.bezierCurveTo(x + L * 0.76, y - H * 0.6, x + L * 0.9, y - H * 0.1, x + L, y + H * 0.2);
  ctx.bezierCurveTo(x + L * 0.7, y + H * 0.5, x + L * 0.3, y + H * 0.5, x, y);
  ctx.fill();
}

const alea = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const ETOILES = Array.from({ length: 150 }, (_, i) => [alea(i + 1), alea(i + 201), alea(i + 401)]);

function halo(ctx, x, y, r, couleur, force = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${couleur},${force})`); g.addColorStop(0.35, `rgba(${couleur},${force * 0.28})`); g.addColorStop(1, `rgba(${couleur},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// L'avion, nez à droite, 1000 unités de long. Dérive rayée comme la manche à air.
const P = (d) => new Path2D(d);
const AVION = {
  fuselage: P("M-470-40L320-56C410-56 462-34 494 0C506 14 494 27 456 34C400 46 340 50 280 50L-180 50C-300 44-420 6-502-26C-508-36-492-41-470-40Z"),
  ventre: P("M-420 0C-250 26 200 34 502 12C500 22 486 29 456 34C400 46 340 50 280 50L-180 50C-290 44-380 16-460-12Z"),
  derive: P("M-478-38L-568-214L-474-214L-318-50Z"),
  raies: P("M-500-82L-410-82L-374-112L-515-112ZM-532-144L-428-144L-458-178L-549-178Z"),
  empennage: P("M-468-14L-590 6L-536 12L-356-6Z"),
  aile: P("M96 18L-196 124L-262 128L-128 24Z"),
  ailette: P("M-196 124L-262 128L-300 78L-276 78Z"),
  aileLoin: P("M70-48L-96-112L-138-112L-76-46Z"),
  moteur: P("M-34 60C-34 50 70 46 92 54C102 66 102 84 92 94C70 102-34 96-34 88Z"),
  gueule: P("M80 52C96 54 100 94 80 96C90 84 90 64 80 52Z"),
  vitre: P("M402-46C432-40 454-28 466-14L416-14C408-22 402-34 402-46Z"),
};

export function avion(ctx, { x, y, L, angle = 0, train = 1, nuit = 0, phare = 0, clignote = 0 }) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(L / 1000, L / 1000);
  if (phare > 0) {
    const g = ctx.createLinearGradient(440, 0, 1500, 0);
    g.addColorStop(0, `rgba(255,244,205,${0.5 * phare})`); g.addColorStop(1, "rgba(255,244,205,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(440, 22); ctx.lineTo(1500, -90); ctx.lineTo(1500, 250); ctx.fill();
  }
  const b = (j, n) => `rgb(${rvb(j).map((v, i) => Math.round(mix(v, rvb(n)[i], nuit))).join(",")})`;
  const blanc = b("#ffffff", "#c3d3e8"), gris = b("#c5d6e4", "#6d84a3"), noir = "#0a0a0a";
  ctx.fillStyle = gris; ctx.fill(AVION.aileLoin);
  if (train > 0) {
    ctx.strokeStyle = b("#3a4550", "#27384f"); ctx.lineWidth = 12; ctx.lineCap = "round";
    for (const [tx, r] of [[-70, 21], [-112, 21], [338, 17]]) {
      const by = 50 + 74 * train;
      ctx.beginPath(); ctx.moveTo(tx, 40); ctx.lineTo(tx, by); ctx.stroke();
      ctx.fillStyle = noir; ctx.beginPath(); ctx.arc(tx, by, r, 0, 7); ctx.fill();
      ctx.fillStyle = gris; ctx.beginPath(); ctx.arc(tx, by, r * 0.38, 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = noir; ctx.fill(AVION.derive);
  ctx.save(); ctx.clip(AVION.derive); ctx.fillStyle = blanc; ctx.fill(AVION.raies); ctx.restore();
  ctx.fillStyle = blanc; ctx.fill(AVION.fuselage);
  ctx.fillStyle = b("#74c5ff", "#2f78b4"); ctx.fill(AVION.ventre);
  ctx.fillStyle = gris; ctx.fill(AVION.empennage);
  ctx.fillStyle = nuit > 0.45 ? "#ffe39a" : "#1c4a6b";
  for (let i = -360; i < 370; i += 34) if (i < -20 || i > 20) { ctx.beginPath(); ctx.roundRect(i, -30, 15, 20, 6); ctx.fill(); }
  ctx.fillStyle = nuit > 0.45 ? "#ffefc4" : "#0f3047"; ctx.fill(AVION.vitre);
  ctx.fillStyle = b("#eef5fa", "#8ea4c0"); ctx.fill(AVION.moteur);
  ctx.fillStyle = noir; ctx.fill(AVION.gueule);
  ctx.fillStyle = gris; ctx.fill(AVION.aile);
  ctx.fillStyle = noir; ctx.fill(AVION.ailette);
  if (nuit > 0.3) {
    halo(ctx, -232, 126, 90, "116,197,255", nuit);
    if (clignote > 0.85) halo(ctx, -520, -214, 150, "255,255,255", nuit);
    if (phare > 0) halo(ctx, 440, 24, 130, "255,246,214", phare);
  }
  ctx.restore();
}

function tour(ctx, x, sol, H, c, nuit) {
  const l = H * 0.13;
  ctx.fillStyle = nuit > 0.6 ? "#0d1b33" : "#0a0a0a";
  ctx.beginPath(); ctx.moveTo(x - l * 0.55, sol); ctx.lineTo(x - l * 0.38, sol - H * 0.72); ctx.lineTo(x + l * 0.38, sol - H * 0.72); ctx.lineTo(x + l * 0.55, sol); ctx.fill();
  ctx.fillRect(x - l * 1.05, sol - H * 0.74, l * 2.1, H * 0.035);
  ctx.fillStyle = nuit > 0.45 ? "#ffe39a" : "#bfe4ff";
  ctx.beginPath(); ctx.moveTo(x - l * 0.8, sol - H * 0.74); ctx.lineTo(x - l * 1.05, sol - H * 0.88); ctx.lineTo(x + l * 1.05, sol - H * 0.88); ctx.lineTo(x + l * 0.8, sol - H * 0.74); ctx.fill();
  ctx.fillStyle = nuit > 0.6 ? "#0d1b33" : "#0a0a0a";
  for (const k of [-0.35, 0.35]) ctx.fillRect(x + k * l - l * 0.04, sol - H * 0.88, l * 0.08, H * 0.14);
  ctx.fillRect(x - l * 1.15, sol - H * 0.915, l * 2.3, H * 0.04);
  ctx.fillRect(x - l * 0.05, sol - H, l * 0.1, H * 0.1);
  // Hangar
  const hx = x + l * 1.1, hl = H * 0.95, hh = H * 0.27;
  ctx.fillStyle = nuit > 0.6 ? "#13264a" : "#ffffff";
  ctx.beginPath(); ctx.moveTo(hx, sol); ctx.lineTo(hx, sol - hh * 0.6); ctx.quadraticCurveTo(hx + hl / 2, sol - hh * 1.4, hx + hl, sol - hh * 0.6); ctx.lineTo(hx + hl, sol); ctx.fill();
  ctx.fillStyle = nuit > 0.45 ? "#ffd987" : "#0a0a0a";
  ctx.fillRect(hx + hl * 0.16, sol - hh * 0.58, hl * 0.68, hh * 0.58);
  ctx.fillStyle = nuit > 0.6 ? "#13264a" : "#ffffff";
  for (let i = 1; i < 4; i++) ctx.fillRect(hx + hl * (0.16 + i * 0.17) - 1, sol - hh * 0.58, 2, hh * 0.58);
}

/**
 * e.t        temps en secondes (nuages, étoiles, manche)
 * e.nuit     0 plein jour, 1 nuit
 * e.horizon  hauteur de l'horizon, en fraction de l'écran
 * e.tour     position de la tour de contrôle, en fraction de largeur
 * e.pan      défilement horizontal du paysage, en largeurs d'écran
 * e.soleil   { x, y } en fractions de l'écran, y compté depuis le haut
 * e.piste    vrai pour l'aérodrome, faux pour le champ de neige
 * e.feux     0 à 1, balisage lumineux
 * e.manche   { x, y, k } mât en fraction de largeur, hauteur du sommet en fraction de hauteur, échelle en pixels pour 900 unités
 * e.avion    { x, y, L, angle, train, phare } en pixels, ou rien
 */
export function peindre(ctx, w, h, e) {
  const c = couleurs(e.nuit);
  const horizon = h * (e.horizon ?? 0.86);
  const u = Math.min(h, w * 1.25);

  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, c.haut); g.addColorStop(0.55, c.milieu); g.addColorStop(1, c.bas);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  const etoiles = doux((e.nuit - 0.6) / 0.35);
  if (etoiles > 0) {
    ctx.fillStyle = "#fff";
    for (const [a, b, z] of ETOILES) {
      ctx.globalAlpha = etoiles * (0.35 + 0.65 * z) * (0.75 + 0.25 * Math.sin(e.t * (1 + z * 2) + a * 40));
      const y = b * horizon, r = 0.6 + z * z * 1.5;
      ctx.beginPath(); ctx.arc((a * 1.1 * w - e.pan * w * 0.03 + w) % w, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const mx = w * 0.84, my = h * (w < 900 ? 0.49 : 0.17), r = u * 0.05;
    halo(ctx, mx, my, r * 5, "160,205,255", 0.22 * etoiles);
    ctx.globalAlpha = etoiles; ctx.fillStyle = "#eef6ff";
    ctx.beginPath(); ctx.arc(mx, my, r, 0.9, 0.9 + Math.PI); ctx.ellipse(mx, my, r, r * 0.5, 0.9, Math.PI, 0, true); ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (e.soleil && e.nuit < 0.95) {
    const sx = e.soleil.x * w, sy = e.soleil.y * h, r = u * 0.085 * (1 + 0.35 * e.nuit);
    const chaud = borne(e.nuit / 0.6);
    halo(ctx, sx, sy, r * mix(4.2, 7.5, chaud), chaud > 0.5 ? "255,196,96" : "255,240,190", 0.85);
    ctx.fillStyle = `rgb(255,${Math.round(mix(226, 150, chaud))},${Math.round(mix(110, 44, chaud))})`;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
  }

  ctx.fillStyle = c.nuage;
  for (const [x, y, L, a, v] of [[0.30, 0.13, 0.62, 0.55, 0.10], [0.75, 0.50, 0.38, 0.85, 0.22], [0.05, 0.34, 0.30, 0.5, 0.16], [1.15, 0.24, 0.45, 0.6, 0.13]]) {
    const l = L * Math.max(w, 700), tour2 = w + l * 1.2;
    const px = ((((x * w - e.pan * w * v + e.t * 5 * v * 4) + l) % tour2) + tour2) % tour2 - l;
    ctx.globalAlpha = a * mix(1, 0.6, e.nuit); nuage(ctx, px, y * h, l);
  }
  ctx.globalAlpha = 1;

  const L = Math.max(w * 1.05, h * 1.5);
  chaine(ctx, LOIN, L, h * 0.33, horizon, e.pan * w * 0.10, c.loinOmbre, c.loinClair, w);
  chaine(ctx, PRES, L * 1.1, h * 0.36, horizon + 1, e.pan * w * 0.22 + 60, c.presOmbre, c.presClair, w);

  if (!e.piste) {
    ctx.fillStyle = c.sol;
    ctx.beginPath(); ctx.moveTo(0, horizon + h * 0.02);
    const d = -e.pan * w * 0.3;
    for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, horizon - h * 0.012 + Math.sin((x - d) / (w * 0.13) ) * h * 0.017 + Math.sin((x - d) / (w * 0.31) + 1) * h * 0.02);
    ctx.lineTo(w, h + 2); ctx.lineTo(0, h + 2); ctx.fill();
  } else {
    ctx.fillStyle = c.herbe; ctx.fillRect(0, horizon, w, h);
    tour(ctx, w * (e.tour ?? 0.72), horizon + 1, u * 0.27, c, e.nuit);
    const y0 = horizon + h * 0.035, y1 = y0 + h * 0.068;
    ctx.fillStyle = c.piste; ctx.fillRect(0, y0, w, y1 - y0);
    ctx.fillStyle = e.nuit > 0.5 ? "#8fa6c4" : "#ffffff";
    const pas = u * 0.16, off = ((e.pan * w * 0.9) % pas + pas) % pas;
    for (let x = -off; x < w; x += pas) ctx.fillRect(x, (y0 + y1) / 2 - h * 0.004, pas * 0.52, h * 0.008);
    ctx.fillRect(0, y0 + 2, w, 1.5); ctx.fillRect(0, y1 - 3.5, w, 1.5);
    if (e.feux > 0) {
      const pf = u * 0.105, of = ((e.pan * w * 0.9) % pf + pf) % pf;
      for (let i = 0, x = -of; x < w + pf; x += pf, i++) {
        const f = borne(e.feux * 1.6 - (x / w) * 0.6);
        if (!f) continue;
        halo(ctx, x, y0 - 2, u * 0.022, "255,240,200", f);
        halo(ctx, x + pf / 2, y1 + 4, u * 0.036, "116,197,255", f);
        ctx.fillStyle = `rgba(255,255,255,${f})`;
        ctx.fillRect(x - 1.5, y0 - 3.5, 3, 3); ctx.fillRect(x + pf / 2 - 2, y1 + 2, 4, 4);
      }
    }
  }

  if (e.avion) avion(ctx, { ...e.avion, nuit: doux((e.nuit - 0.35) / 0.5), clignote: Math.sin(e.t * 5) });

  if (e.manche) {
    const k = e.manche.k / 900, x = e.manche.x * w, y = e.manche.y * h;
    const m = manche(e.t, e.vent ?? 0.86);
    ctx.save(); ctx.translate(x - 78 * k, y - 190 * k); ctx.scale(k, k);
    const mat = e.nuit > 0.6 ? "#02050b" : "#0a0a0a";
    const pied = ((e.piste ? horizon + h * 0.13 : h + 10) - (y - 190 * k)) / k;
    ctx.fillStyle = mat; ctx.fillRect(71, 150, 14, Math.max(0, pied - 150));
    ctx.beginPath(); ctx.arc(78, 144, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = mat; ctx.lineWidth = 5; ctx.stroke(P(m.bras));
    const n = doux((e.nuit - 0.4) / 0.5);
    const clair = `rgb(${[255, 255, 255].map((v, i) => Math.round(mix(v, [190, 212, 240][i], n))).join(",")})`;
    m.bandes.forEach((d, i) => { ctx.fillStyle = i % 2 ? clair : "#0a0a0a"; const p = P(d); ctx.fill(p); if (n > 0.4 && !(i % 2)) { ctx.strokeStyle = `rgba(120,160,210,${0.5 * n})`; ctx.lineWidth = 3; ctx.stroke(p); } });
    ctx.fillStyle = "rgba(11,58,92,.2)"; ctx.fill(P(m.ombre));
    ctx.fillStyle = `rgba(255,255,255,${0.2 - 0.1 * n})`; ctx.fill(P(m.reflet));
    ctx.fillStyle = "#1c4a6b"; ctx.strokeStyle = clair; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(+m.bouche.cx, +m.bouche.cy, +m.bouche.rx, +m.bouche.ry, (m.bouche.rot * Math.PI) / 180, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
