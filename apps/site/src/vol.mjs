// Le vol de l'accueil, en 3D : une vallée, deux pistes, un avion, et une journée entière.
// `f` est la position dans la page : 0 à 1 pour la première section, 1 à 2 pour la deuxième, etc.
import * as T from "./assets/vendor/three.js";
import { borne, mix, doux } from "./scene.mjs";

const { PI, sin, cos, abs, max, min, floor, hypot, atan2 } = Math;
const hasard = ((g) => () => ((g = (g * 16807) % 2147483647) / 2147483647))(4242);

/* ---------- La trajectoire : une ligne par repère, lissée entre deux ----------
   az : angle de la caméra (0 = de profil, 90 = derrière l'avion), el : hauteur en degrés, d : distance
   sx, sy : décalage de l'avion sur l'écran (sur ordinateur), pour laisser la place au texte
   h : heure (0 jour, 1 couchant, 2 nuit, 3 aube, 4 jour, 5 fin d'après-midi) */
const cles = [
  // f     x     y    az   el    d    sx    sy    h   train
  [0.00,    0,   0,  -5,   5,   42,  .10,  .21,  0,    1],
  [0.30,   26,   0,  -4,   4,   39,  .08,  .20,  0,    1],
  [0.55,   78,   0,   6,   4,   36,  .06,  .16,  0,    1],
  [0.85,  150,  15,  18,   3,   37,  .17,  .04,  0,   .6],
  [1.15,  235,  38,  42,   9,   40,  .23,  .02,  0,    0],
  [1.50,  330,  50,  70,  15,   42,  .22,  .05, .15,   0],
  [1.80,  415,  60,  30,   2,   40,  .16,  .04, 1.05,  0],
  [2.05,  485,  70,  -4,   0,   40, -.12,  .08, 1.9,   0],
  [2.40,  565,  74, -30,   1,   40, -.21,  .15, 2,     0],
  [2.75,  660,  70, -12,   1,   40, -.20,  .13, 2.1,   0],
  [3.00,  730,  62,  14,   0,   40,  .15,  .00, 2.95,  0],
  [3.30,  810,  58,  48,  10,   42,  .21,  .04, 3.8,   0],
  [3.75,  920,  46,  74,  16,   40,  .22,  .06, 4,     0],
  [4.20, 1020,  32,  40,   8,   40,  .20,  .04, 4,    .4],
  [4.70, 1110,  17,  72,  10,   38,  .20,  .08, 4,     1],
  [5.20, 1185,   7,  30,   5,   38,  .20,  .08, 4,     1],
  [5.75, 1260,   0,   4,   3,   38,  .16,  .16, 4.2,   1],
  [6.20, 1335,   0,  -8,   3,   38,  .08,  .20, 4.45,  1],
  [7.00, 1385,   0, -24,   4,   36,  .10,  .20, 4.7,   1],
];
const noms = ["x", "y", "az", "el", "d", "sx", "sy", "h", "train"];
// Interpolation cubique monotone : pas de rebond entre deux repères.
const pentes = noms.map((_, k) => cles.map((c, i) => {
  if (!i || i === cles.length - 1) return 0;
  const a = cles[i - 1], b = cles[i + 1], g = (c[k + 1] - a[k + 1]) / (c[0] - a[0]), q = (b[k + 1] - c[k + 1]) / (b[0] - c[0]);
  return g * q <= 0 ? 0 : (2 * g * q) / (g + q);
}));
export function repere(f) {
  f = borne(f, 0, 7);
  let i = 0; while (i < cles.length - 2 && f > cles[i + 1][0]) i++;
  const a = cles[i], b = cles[i + 1], L = b[0] - a[0], t = (f - a[0]) / L, r = {};
  noms.forEach((n, k) => {
    const t2 = t * t, t3 = t2 * t;
    r[n] = (2 * t3 - 3 * t2 + 1) * a[k + 1] + (t3 - 2 * t2 + t) * L * pentes[k][i] + (3 * t2 - 2 * t3) * b[k + 1] + (t3 - t2) * L * pentes[k][i + 1];
  });
  return r;
}

/* ---------- Le relief ---------- */
const PISTES = [[-45, 175], [1215, 1450]];
const pres = (x) => max(...PISTES.map(([a, b]) => 1 - doux((max(a - x, x - b, 0)) / 90))); // 1 près d'une piste
const axe = (x) => 22 * sin(x / 95) * (1 - pres(x)); // la vallée serpente
const alea = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); };
function bruit(x, z) {
  const i = floor(x), j = floor(z), u = doux(x - i), v = doux(z - j);
  return mix(mix(alea(i, j), alea(i + 1, j), u), mix(alea(i, j + 1), alea(i + 1, j + 1), u), v);
}
const crete = (x, z) => 1 - abs(2 * bruit(x, z) - 1);
export function relief(x, z) {
  const p = pres(x), l = mix(22, 92, p), e = doux((abs(z - axe(x)) - l) / 135);
  return e * (6 + 58 * crete(x / 74, z / 74) ** 1.5 + 20 * crete(x / 31 + 9, z / 31) + 18 * bruit(x / 140, z / 140)) * mix(1, 0.55, p) + (1 - p) * 3 * bruit(x / 17, z / 17);
}
function terrain() {
  const pas = 11, x0 = -330, z0 = -360, nx = 180, nz = 54, pts = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (i + (alea(i, j) - 0.5) * 0.7) * pas, z = z0 + (j + (alea(j, i + 7) - 0.5) * 0.7) * pas;
    pts.push([x, relief(x, z), z]);
  }
  const pos = [], col = [], c = new T.Color(), teinte = ["#dff0ff", "#a9d8ff", "#74bdf6", "#5aa9ee", "#ffffff"].map((h) => new T.Color(h));
  const face = (a, b, d) => {
    const h = (a[1] + b[1] + d[1]) / 3, pente = max(a[1], b[1], d[1]) - min(a[1], b[1], d[1]), r = hasard();
    c.copy(h < 5 ? teinte[0] : h > 36 + r * 12 ? teinte[4] : h > 26 && pente < 7 ? teinte[4] : teinte[1 + floor(r * 2.99)]);
    pos.push(...a, ...b, ...d); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = pts[j * (nx + 1) + i], b = pts[j * (nx + 1) + i + 1], d = pts[(j + 1) * (nx + 1) + i], e = pts[(j + 1) * (nx + 1) + i + 1];
    if ((i + j) % 2) { face(a, d, b); face(b, d, e); } else { face(a, d, e); face(a, e, b); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

/* ---------- Petits outils ---------- */
const mat = (color, o = {}) => new T.MeshLambertMaterial({ color, ...o });
const plat = (color, o = {}) => new T.MeshBasicMaterial({ color, ...o });
function toile(w, h, dessin, o = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; dessin(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o);
}
const rond = () => toile(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "#fff"); d.addColorStop(0.16, "#fff"); d.addColorStop(0.3, "rgba(255,255,255,.35)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
function points(liste, color, size, map) {
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(liste.flat(), 3));
  return new T.Points(g, new T.PointsMaterial({ color, size, map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
}
function semis(geo, materiau, liste) {
  const m = new T.InstancedMesh(geo, materiau, liste.length), o = new T.Object3D();
  liste.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = ry; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; return m;
}

/* ---------- L'avion : 15 unités de long, le nez vers +x ---------- */
function construireAvion() {
  const g = new T.Group(), R = 0.92, blanc = "#ffffff", noir = "#0a0a0a", ciel = "#74c5ff";
  const profil = [[-7.6, 0.06], [-7.2, 0.22], [-6, 0.46], [-4.6, 0.72], [-3.2, 0.88], [-2, R], [3.6, R], [4.8, 0.88], [5.7, 0.74], [6.5, 0.52], [7.05, 0.3], [7.3, 0.12], [7.36, 0]];
  const fus = new T.LatheGeometry(profil.map(([x, r]) => new T.Vector2(r, x)), 28, PI);
  const uv = fus.attributes.uv, p = fus.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getY(i) + 7.6) / 15, 1 - uv.getX(i));
  // la queue remonte un peu
  for (let i = 0; i < p.count; i++) { const x = p.getY(i); if (x < -2) p.setX(i, p.getX(i) - ((x + 2) ** 2) * 0.016); }
  fus.computeVertexNormals(); fus.rotateZ(-PI / 2);
  const X = (x, w) => ((x + 7.6) / 15) * w;
  const hublots = (c, w, h) => { for (const y of [0.565, 1.065, 0.065]) for (let x = -4.4; x < 4.6; x += 0.42) if (abs(x + 0.2) > 0.3) { c.beginPath(); c.roundRect(X(x, w), h * (1 - y) - 8, 12, 18, 5); c.fill(); } };
  const habit = toile(2048, 512, (c, w, h) => {
    c.fillStyle = blanc; c.fillRect(0, 0, w, h);
    c.fillStyle = ciel; c.fillRect(0, h * 0.68, w, h * 0.14); c.fillRect(0, h * 0.68, w, h * 0.14);
    c.fillStyle = "#17415f"; hublots(c, w, h);
    c.fillStyle = "#0d2436"; for (const y of [0.5, 0.0, 1.0]) { const s = y === 0.5 ? -1 : 1, b = h * (1 - y); c.beginPath(); c.moveTo(X(5.75, w), b + s * 34); c.lineTo(X(6.5, w), b + s * 44); c.lineTo(X(6.35, w), b + s * 92); c.lineTo(X(5.6, w), b + s * 78); c.fill(); }
    c.fillStyle = noir; c.font = "800 54px Archivo, Arial, sans-serif"; try { c.fontStretch = "expanded"; } catch { /* ancien navigateur */ } c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("TRAMONTANA", X(1.4, w), h * 0.355);
    for (const y of [h * 0.145, h * 1.145]) { c.save(); c.translate(X(1.4, w), y); c.rotate(PI); c.fillText("TRAMONTANA", 0, 0); c.restore(); }
  }, { wrapT: T.RepeatWrapping });
  const lueur = toile(1024, 256, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffdf8c"; c.save(); c.scale(0.5, 0.5); hublots(c, w * 2, h * 2); c.restore(); }, { wrapT: T.RepeatWrapping });
  const coque = mat("#ffffff", { map: habit, emissiveMap: lueur, emissive: "#ffffff", emissiveIntensity: 0 });
  g.add(new T.Mesh(fus, coque));

  const lame = (pts, ep, color) => { const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); return new T.Mesh(new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false }), mat(color, { side: T.DoubleSide, flatShading: true })); };
  const feux = [];
  for (const s of [1, -1]) {
    const aile = new T.Group(); aile.position.set(0.3, -0.42, s * 0.55); aile.rotation.x = s * -0.1;
    const v = lame([[2, 0], [-2.1, 7.4 * 1], [-3.1, 7.4], [-1.5, 2.6], [-1.6, 0]], 0.13, "#e6eef5"); v.rotation.x = (s * PI) / 2; v.position.y = s > 0 ? 0.13 : 0; aile.add(v);
    const w = lame([[-2.1, 0], [-3.1, 0], [-3.7, 1.15], [-3.15, 1.15]], 0.08, noir); w.position.set(0, 0.05, s * 7.4); w.rotation.x = s * 0.2; aile.add(w);
    const m = new T.Group(); m.position.set(0.95, -0.62, s * 2.5);
    const n = new T.Mesh(new T.CylinderGeometry(0.5, 0.36, 1.9, 18), mat(blanc)); n.rotation.z = -PI / 2; m.add(n);
    const a = new T.Mesh(new T.CylinderGeometry(0.505, 0.505, 0.26, 18), mat(ciel)); a.rotation.z = -PI / 2; a.position.x = 0.72; m.add(a);
    const b = new T.Mesh(new T.CircleGeometry(0.42, 18), plat("#0b1a26")); b.rotation.y = PI / 2; b.position.x = 0.96; m.add(b);
    aile.add(m); g.add(aile);
    const e = lame([[-5.2, 0], [-6.9, 2.7], [-7.5, 2.7], [-6.8, 0]], 0.09, "#e6eef5"); e.rotation.x = (s * PI) / 2; e.position.set(0, 0.35, s * 0.2); g.add(e);
    feux.push([-2.4, 0.55, s * 8]);
  }
  // dérive rayée, comme la manche à air
  const bas = [-4.3, -6.7], haut = [-6.9, -7.9], N = 5;
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, y0 = 0.6, H = 2.9;
    const s = lame([[mix(bas[0], haut[0], a), y0 + H * a], [mix(bas[0], haut[0], b), y0 + H * b], [mix(bas[1], haut[1], b), y0 + H * b], [mix(bas[1], haut[1], a), y0 + H * a]], 0.16, i % 2 ? blanc : noir);
    s.position.z = -0.08; g.add(s);
  }
  // train
  const train = new T.Group();
  for (const [x, z, r] of [[5, 0, 0.26], [-0.6, 1, 0.36], [-0.6, -1, 0.36]]) {
    const j = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.2, 8), mat("#9fb0bd")); j.position.set(x, -1.15, z); train.add(j);
    for (const k of [-0.17, 0.17]) { const q = new T.Mesh(new T.CylinderGeometry(r, r, 0.2, 16), mat(noir)); q.rotation.x = PI / 2; q.position.set(x, -1.95 + r, z + k); train.add(q); }
  }
  g.add(train);
  const halo = rond();
  const position = points(feux, "#ffffff", 2.2, halo); g.add(position);
  const phare = points([[7.2, -0.4, 0]], "#fff0c0", 7, halo); g.add(phare);
  // traînées de condensation
  const fil = toile(256, 16, (c, w, h) => { const a = c.createLinearGradient(0, 0, w, 0); a.addColorStop(0, "rgba(255,255,255,0)"); a.addColorStop(1, "rgba(255,255,255,.9)"); c.fillStyle = a; c.fillRect(0, 4, w, h - 8); });
  const trainees = plat("#ffffff", { map: fil, transparent: true, depthWrite: false, side: T.DoubleSide });
  for (const z of [3, -3]) for (const r of [0, PI / 2]) { const t = new T.Mesh(new T.PlaneGeometry(60, 0.7), trainees); t.position.set(-31, -1, z); t.rotation.x = r; g.add(t); }
  return { g, coque, train, position, phare, trainees };
}

/* ---------- Pistes, tour, manche à air, lettres ---------- */
function aerodrome(scene, [a, b], cote) {
  const L = b - a, x = (a + b) / 2, g = new T.Group(); g.position.x = x;
  const sol = (w, h, color, y, z, dx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat(color)); m.rotation.x = -PI / 2; m.position.set(dx, y, z); g.add(m); };
  sol(L, 17, "#15181c", 0.1, 0);
  sol(L - 2, 0.35, "#ffffff", 0.16, 7.4); sol(L - 2, 0.35, "#ffffff", 0.16, -7.4);
  for (let i = -L / 2 + 18; i < L / 2 - 16; i += 9) sol(4.6, 0.5, "#ffffff", 0.16, 0, i);
  for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) if (k) sol(7, 1.1, "#ffffff", 0.16, k * 1.9, s * (L / 2 - 8));
  // tour de contrôle et hangars
  const t = new T.Group(); t.position.set(cote, 0, -46);
  const piece = (geo, color, X, Y, Z, o) => { const m = new T.Mesh(geo, mat(color, { flatShading: true, ...o })); m.position.set(X, Y, Z); t.add(m); return m; };
  piece(new T.CylinderGeometry(1.5, 2.1, 17, 8), "#ffffff", 0, 8.5, 0);
  const vitre = piece(new T.CylinderGeometry(4.1, 2.9, 3.6, 8), "#17415f", 0, 18.8, 0, { emissive: "#ffd98a", emissiveIntensity: 0 });
  piece(new T.CylinderGeometry(4.4, 4.4, 0.8, 8), "#0a0a0a", 0, 21, 0);
  piece(new T.CylinderGeometry(0.12, 0.12, 5, 6), "#0a0a0a", 0, 23.6, 0);
  for (const [dx, c] of [[19, "#74c5ff"], [39, "#ffffff"]]) {
    piece(new T.CylinderGeometry(8, 8, 17, 14, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), c, dx, 0, 0);
    piece(new T.BoxGeometry(11, 5.4, 0.3), "#0a0a0a", dx, 2.7, 8.6);
  }
  g.add(t); scene.add(g);
  const f = []; for (let i = a; i <= b; i += 7) f.push([i, 0.5, 9], [i, 0.5, -9]);
  return { vitre, feux: f };
}
function construireManche() {
  const g = new T.Group(), joints = []; let parent = g;
  const mat1 = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 15, 8), mat("#0a0a0a")); mat1.position.y = 7.5; g.add(mat1);
  for (let i = 0; i < 5; i++) {
    const j = new T.Group(); j.position.x = i ? 2.1 : 0.5; if (!i) j.position.y = 14; parent.add(j); parent = j; joints.push(j);
    const r0 = 1.45 - i * 0.19, r1 = 1.45 - (i + 1) * 0.19, c = new T.CylinderGeometry(r1, r0, 2.2, 16, 1, true); c.rotateZ(-PI / 2); c.translate(1.05, 0, 0);
    j.add(new T.Mesh(c, mat(i % 2 ? "#ffffff" : "#0a0a0a", { side: T.DoubleSide })));
  }
  return { g, joints };
}
function lettres() {
  const map = toile(2048, 300, (c, w, h) => {
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = "800 100px Archivo, Arial, sans-serif"; try { c.fontStretch = "expanded"; } catch { /* ancien navigateur */ }
    c.font = `800 ${(100 * (w - 60)) / c.measureText("TRAMONTANA").width}px Archivo, Arial, sans-serif`; try { c.fontStretch = "expanded"; } catch { /* ancien navigateur */ }
    c.fillText("TRAMONTANA", w / 2, h - 4);
  });
  const g = new T.Group(), geo = new T.PlaneGeometry(52, 52 * (300 / 2048)), o = { map, alphaTest: 0.5, side: T.DoubleSide };
  for (let i = 0; i < 7; i++) { const m = new T.Mesh(geo, i === 6 ? mat("#0a0a0a", o) : mat("#2f7fc0", o)); m.position.set(0, 5.5 + 26 * (300 / 2048), i * 0.28); g.add(m); }
  // l'aérogare qui les porte
  const bat = new T.Mesh(new T.BoxGeometry(57, 5.4, 9), mat("#ffffff")); bat.position.set(0, 2.9, -1); g.add(bat);
  const baies = new T.Mesh(new T.PlaneGeometry(54, 2.2), mat("#17415f"));  baies.position.set(0, 3.1, 3.56); g.add(baies);
  for (let x = -22.5; x <= 23; x += 4.5) { const t = new T.Mesh(new T.BoxGeometry(0.35, 2.2, 0.2), mat("#ffffff")); t.position.set(x, 3.1, 3.6); g.add(t); }
  return g;
}

/* ---------- Le ciel et les heures ---------- */
const HEURES = [
  { haut: "#3fa3f2", bas: "#d6efff", sol: "#9cc9ee", lum: "#fff6e2", force: 2.5, amb: 1.75, astre: "#ffdf6b", halo: "#fff0b8", el: 13.5, nuit: 0 },
  { haut: "#3b6fb4", bas: "#ffb066", sol: "#6d5f8f", lum: "#ff9a4a", force: 2.6, amb: 1.15, astre: "#ff8a2b", halo: "#ffc27a", el: 5, nuit: 0.15 },
  { haut: "#030812", bas: "#15335f", sol: "#0b1a30", lum: "#a9c8ff", force: 1.5, amb: 1.1, astre: "#ff7a2b", halo: "#15335f", el: -9, nuit: 1 },
  { haut: "#4f7fc4", bas: "#ffd0a6", sol: "#7a86b0", lum: "#ffc08a", force: 2.3, amb: 1.3, astre: "#ffb347", halo: "#ffe0b0", el: 4, nuit: 0.1 },
  { haut: "#3fa3f2", bas: "#d6efff", sol: "#9cc9ee", lum: "#fff6e2", force: 2.5, amb: 1.75, astre: "#ffdf6b", halo: "#fff0b8", el: 13, nuit: 0 },
  { haut: "#4d95dc", bas: "#ffdfae", sol: "#a9a5c4", lum: "#ffd08f", force: 2.6, amb: 1.4, astre: "#ffc14d", halo: "#ffe9b5", el: 9, nuit: 0 },
].map((h) => { for (const k of ["haut", "bas", "sol", "lum", "astre", "halo"]) h[k] = new T.Color(h[k]); return h; });
const ici = { haut: new T.Color(), bas: new T.Color(), sol: new T.Color(), lum: new T.Color(), astre: new T.Color(), halo: new T.Color() };
function heure(h) {
  const i = min(HEURES.length - 2, floor(h)), t = h - i, a = HEURES[i], b = HEURES[i + 1];
  for (const k of ["haut", "bas", "sol", "lum", "astre", "halo"]) ici[k].lerpColors(a[k], b[k], t);
  for (const k of ["force", "amb", "el", "nuit"]) ici[k] = mix(a[k], b[k], t);
  return ici;
}
const dome = () => new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({
  side: T.BackSide, depthTest: false, depthWrite: false, fog: false,
  uniforms: { haut: { value: ici.haut }, bas: { value: ici.bas }, astre: { value: ici.astre }, halo: { value: ici.halo }, soleil: { value: new T.Vector3() }, lune: { value: new T.Vector3() }, nuit: { value: 0 }, taille: { value: 1 } },
  vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec3 d;uniform vec3 haut,bas,astre,halo,soleil,lune;uniform float nuit,taille;
    void main(){vec3 v=normalize(d);vec3 c=mix(bas,haut,smoothstep(-.02,.42,v.y));
    float a=acos(clamp(dot(v,soleil),-1.,1.));float vis=1.-smoothstep(.6,1.,nuit);
    c=mix(c,halo,vis*.75*exp(-a*5.));c=mix(c,astre,vis*(1.-smoothstep(.050*taille,.0512*taille,a)));
    float l=acos(clamp(dot(v,lune),-1.,1.));vec3 l2=normalize(lune+vec3(.022,.016,.0)*taille);float m=acos(clamp(dot(v,l2),-1.,1.));
    float r=.036*taille;c+=nuit*vec3(.10,.16,.28)*exp(-l*9.);c=mix(c,vec3(.93,.97,1.),nuit*(1.-smoothstep(r,r+.0012,l))*smoothstep(r,r+.0012,m));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`,
}));

/* ---------- Montage ---------- */
export function creerVol(canvas) {
  const rendu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.5, 1500);
  scene.fog = new T.Fog("#ffffff", 110, 620);
  const hemi = new T.HemisphereLight("#ffffff", "#ffffff", 1), jour = new T.DirectionalLight("#ffffff", 1); scene.add(hemi, jour, jour.target);
  const ciel = dome(); ciel.renderOrder = -10; ciel.frustumCulled = false; scene.add(ciel);
  const halo = rond();
  const et = []; while (et.length < 1100) { const u = hasard() * 2 - 1, a = hasard() * 2 * PI, y = abs(u) * 0.95 + 0.04, r = Math.sqrt(1 - y * y); et.push([900 * r * cos(a), 900 * y, 900 * r * sin(a)]); }
  const etoiles = points(et, "#eaf3ff", 11, halo); etoiles.material.fog = false; etoiles.material.depthTest = true; etoiles.renderOrder = -9; etoiles.frustumCulled = false; scene.add(etoiles);
  scene.add(terrain());

  // sapins, le long de la vallée
  const sap = [];
  while (sap.length < 1500) { const x = -200 + hasard() * 1750, z = axe(x) + (hasard() - 0.5) * 240, y = relief(x, z), s = 1.6 + hasard() * 2.4; if (y < 34 && abs(z) > 24 && abs(z - axe(x)) > 9 && !(pres(x) > 0.5 && abs(z) < 62)) sap.push([x, y + s * 1.1, z, s * 0.62, s * 1.25, s * 0.62, hasard() * 6]); }
  scene.add(semis(new T.ConeGeometry(1, 2.2, 5), mat("#1f5f93", { flatShading: true }), sap));

  // nuages : des galets aplatis, par paquets
  const galet = new T.IcosahedronGeometry(1, 1), blanc = mat("#ffffff", { flatShading: true, transparent: true, opacity: 0.94 });
  const nuages = [];
  for (let i = 0; i < 58; i++) {
    const x = 175 + hasard() * 1010, cote = hasard() < 0.62 ? -1 : 1, z = axe(x) + cote * (cote < 0 ? 16 + hasard() * 150 : 13 + hasard() * 60), y = 26 + hasard() * 68, k = 0.7 + hasard() * 0.9, b = [];
    for (let j = 0; j < 4; j++) b.push([(j - 1.5) * 6.5 * k + hasard() * 3, (hasard() - 0.5) * 1.6, (hasard() - 0.5) * 6, (5 + hasard() * 5) * k, (1.3 + hasard() * 1.5) * k, (3 + hasard() * 2.5) * k]);
    const m = semis(galet, blanc, b); m.position.set(x, y, z); m.userData = { x, v: 0.6 + hasard() }; nuages.push(m); scene.add(m);
  }

  const a1 = aerodrome(scene, PISTES[0], 62), a2 = aerodrome(scene, PISTES[1], 64);
  const feux = points([...a1.feux, ...a2.feux], "#bfe4ff", 1.7, halo); scene.add(feux);
  const ville = []; while (ville.length < 900) { const x = 400 + hasard() * 420, z = axe(x) + (hasard() + hasard() - 1) * 62; ville.push([x, relief(x, z) + 0.8, z]); }
  const lumieres = points(ville, "#ffc870", 4.5, halo); scene.add(lumieres);

  const manches = [[52, 13], [1408, 13]].map(([x, z]) => { const m = construireManche(); m.g.position.set(x, 0, -z); scene.add(m.g); return m; });
  const mots = lettres(); scene.add(mots);
  const avion = construireAvion(), porteur = new T.Group(); porteur.rotation.order = "YZX"; porteur.add(avion.g); scene.add(porteur);
  const ombre = new T.Mesh(new T.CircleGeometry(1, 24), plat("#03101d", { transparent: true, depthWrite: false })); ombre.rotation.x = -PI / 2; ombre.scale.set(8, 4.5, 1); scene.add(ombre);

  let W = 1, H = 1, etroit = false;
  const cible = new T.Vector3();
  function taille(w, h) {
    W = w; H = h; etroit = w / h < 0.95;
    rendu.setPixelRatio(min(devicePixelRatio || 1, etroit ? 2 : 1.75)); rendu.setSize(w, h, false);
    cam.aspect = w / h;
    const s = etroit ? 0.34 : 1; mots.scale.set(s, etroit ? 0.6 : 1, s); mots.position.set(etroit ? 2 : 24, 0, etroit ? -17 : -26);
  }
  /** e : f (position dans la page), t (secondes), elan (vitesse du défilement), sourisX, sourisY, entree (1 → 0 à l'ouverture) */
  function dessiner(e) {
    const r = repere(e.f), dx = 0.012, av = repere(e.f + dx), re = repere(e.f - dx), c = heure(r.h);
    const vole = doux(r.y / 6), z = axe(r.x) * vole, pas = max(0.5, av.x - re.x);
    const cap = atan2((axe(av.x) - axe(re.x)) * vole, pas), courbe = axe(r.x + 25) + axe(r.x - 25) - 2 * axe(r.x);
    // l'avion
    const cabre = r.y < 0.4 ? 0.13 * doux((e.f - 0.5) / 0.09) * (1 - doux((e.f - 0.72) / 0.1)) * (e.f < 1 ? 1 : 0) : 0;
    const arrondi = e.f > 5 ? 0.09 * doux((e.f - 5.1) / 0.4) * (1 - doux((e.f - 5.75) / 0.2)) : 0;
    porteur.position.set(r.x, r.y + 1.95 + vole * 0.45 * sin(e.t * 0.9), z);
    porteur.rotation.set(borne(courbe * -0.055, -0.5, 0.5) * vole + vole * 0.03 * sin(e.t * 0.7), -cap, Math.max(cabre, atan2(av.y - re.y, pas) * 0.95) + arrondi + (r.y >= 0.4 && e.f < 1 ? 0.06 : 0));
    avion.train.scale.y = max(0.001, r.train); avion.train.position.y = (1 - r.train) * -0.6; avion.train.visible = r.train > 0.03;
    avion.trainees.opacity = doux((r.y - 30) / 20) * mix(0.75, 0.2, c.nuit);
    avion.coque.emissiveIntensity = c.nuit * 1.1; avion.coque.emissive.setScalar(1);
    avion.phare.material.opacity = max(c.nuit, r.train * 0.55); avion.position.material.opacity = 0.25 + 0.75 * c.nuit * (0.55 + 0.45 * sin(e.t * 5));
    ombre.position.set(r.x - r.y * 0.4, 0.2, z); ombre.material.opacity = 0.4 * (1 - doux(r.y / 9));

    // la caméra tourne autour de l'avion
    const n = e.entree ?? 0, az = ((r.az + e.sourisX * 5 - n * 26) * PI) / 180, el = ((r.el + e.sourisY * 3 + n * 9) * PI) / 180;
    const d = r.d * (etroit ? 1.28 : W / H < 1.45 ? 1.15 : 1) * (1 + n * 0.9), avance = e.f < 0.6 ? mix(13, 0, doux(e.f / 0.6)) * (etroit ? 0.12 : 1) : 0;
    cible.set(porteur.position.x + avance, r.y + 2.2, z);
    cam.position.set(cible.x - sin(az) * cos(el) * d, cible.y + sin(el) * d + 0.8, cible.z + cos(az) * cos(el) * d);
    cam.position.y = max(cam.position.y, relief(cam.position.x, cam.position.z) + 4, 2.2);
    cam.fov = 36 + min(9, abs(e.elan) * 2.2); cam.lookAt(cible);
    const sx = etroit ? 0 : r.sx, sy = etroit ? (e.f < 0.9 ? mix(0.29, 0.24, doux(e.f * 2)) : -0.27 + 0.51 * max(1 - doux((e.f - 0.9) / 0.3), doux((e.f - 3.75) / 0.3))) : r.sy;
    cam.setViewOffset(W, H, -sx * W, -sy * H, W, H);

    // l'heure
    scene.fog.color.copy(c.bas); hemi.color.copy(c.bas).lerp(c.haut, 0.25); hemi.groundColor.copy(c.sol); hemi.intensity = c.amb; jour.color.copy(c.lum); jour.intensity = c.force;
    const vue = az + 0.3, es = (c.el * PI) / 180, u = ciel.material.uniforms;
    u.soleil.value.set(sin(vue) * cos(es), sin(es), -cos(vue) * cos(es)); u.nuit.value = c.nuit; u.taille.value = etroit ? 0.8 : 1;
    const vl = az + (etroit ? 0.12 : 0.34); u.lune.value.set(sin(vl) * 0.94, etroit ? 0.3 : 0.2, -cos(vl) * 0.94).normalize();
    const lu = az - 0.9; jour.position.set(cible.x + sin(lu) * 60, cible.y + 46, cible.z + cos(lu) * 30 + 12); jour.target.position.copy(cible);
    ciel.position.copy(cam.position); ciel.scale.setScalar(1000); etoiles.position.copy(cam.position); etoiles.material.opacity = c.nuit;
    lumieres.material.opacity = c.nuit; feux.material.opacity = max(0.35, c.nuit); a1.vitre.material.emissiveIntensity = a2.vitre.material.emissiveIntensity = c.nuit;
    blanc.color.set("#ffffff").lerp(c.bas, 0.25 + c.nuit * 0.3);

    for (const m of nuages) { const o = m.userData; m.position.x = o.x - ((e.t * o.v * 2.2 + 40) % 80) + 40; m.visible = m.position.distanceTo(cam.position) > 30; }
    for (const m of manches) m.joints.forEach((j, i) => { j.rotation.z = (i ? -0.05 : 0.02) + 0.06 * sin(e.t * 3.2 - i * 0.9) * (0.5 + i * 0.35); j.rotation.y = 0.07 * sin(e.t * 2.3 - i * 0.8); });
    rendu.render(scene, cam);
    return c.nuit;
  }
  return { taille, dessiner, alleger() { rendu.setPixelRatio(etroit ? 1.25 : 1); rendu.setSize(W, H, false); } };
}
