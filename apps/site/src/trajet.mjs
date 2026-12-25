// Le vol, position par position. f va de -0,5 (l'avion roule) à 7 (il est posé), une unité par partie de la page.
// Une unité de distance = 10 m. Angles en degrés, caps comptés depuis le nord (axe y).
const borne = (x, a, b) => Math.min(b, Math.max(a, x));

/** Courbe douce passant par des points [f, valeur], sans dépassement (interpolation monotone). */
export function courbe(...p) {
  const n = p.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 1; i < n - 1; i++) {
    const a = p[i][0] - p[i - 1][0], b = p[i + 1][0] - p[i][0];
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
  }
  const bout = (h0, h1, d0, d1) => {
    if (d1 === undefined) return d0;
    const s = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    return s * d0 <= 0 ? 0 : d0 * d1 <= 0 && Math.abs(s) > 3 * Math.abs(d0) ? 3 * d0 : s;
  };
  const e = (i) => p[i + 1][0] - p[i][0];
  m[0] = bout(e(0), n > 2 ? e(1) : 0, d[0], d[1]);
  m[n - 1] = bout(e(n - 2), n > 2 ? e(n - 3) : 0, d[n - 2], d[n - 3]);
  return (f) => {
    f = borne(f, p[0][0], p[n - 1][0]);
    let i = 0; while (i < n - 2 && f > p[i + 1][0]) i++;
    const h = e(i), t = (f - p[i][0]) / h, u = 1 - t;
    return p[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + p[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u;
  };
}
const c = courbe;

export const DEBUT_MONT = 0.93, FIN_MONT = 5.97;
export const enMontagne = (f) => f >= DEBUT_MONT && f < FIN_MONT;

// Au-dessus des montagnes : la caméra tourne lentement autour de l'avion.
const CAP = 250, VITESSE = 150, DEPART = [-330, -690];
const theta = c([0.9, 42], [1.7, 18], [2.25, -42], [2.8, -78], [3.5, -104], [4.3, -132], [5.2, -158], [6, -168]);
const haut = c([0.9, -4], [1.3, 1], [1.8, 2], [2.4, -2], [3, 0], [3.6, 2], [4.5, 5], [5.4, 3], [6, 1]);
const dist = c([0.9, 6.6], [1.5, 7.2], [2.5, 8], [3.5, 8.8], [4.5, 9.6], [6, 9]);
const roul = c([0.9, -4], [1.5, -10], [2.1, 6], [2.6, 3], [3.2, -6], [4, 4], [4.8, -8], [5.6, 2], [6, 0]);
const tang = c([0.9, 8], [1.4, 3], [5.2, 2], [5.8, -2], [6, -2]);
// Soleil : hauteur et cap, puis part de nuit
const el = c([0.9, 24], [1.4, 16], [1.75, 4.5], [1.95, 0], [2.15, -5], [2.8, -5], [3, 0], [3.3, 6], [3.9, 15], [4.7, 19], [5.5, 12], [6, 9]);
const az1 = c([0.9, 170], [1.2, 160], [1.75, 104], [2, 94]), az2 = c([2.9, 354], [3.1, 356], [3.6, 392], [4.3, 378], [5.2, 350], [6, 345]);
const nuit = c([1.84, 0], [2.14, 1], [2.84, 1], [3.08, 0]);
// Place de l'avion à l'écran (0 à 1) : du côté laissé libre par le texte. En hauteur, une version pour les écrans hauts.
const px = c([-0.5, 0.71], [0.5, 0.71], [0.9, 0.66], [1.2, 0.71], [1.8, 0.7], [2.25, 0.33], [2.85, 0.33], [3.2, 0.7], [4, 0.7], [5, 0.7], [6, 0.7], [7, 0.72]);
const py = c([-0.5, 0.56], [0, 0.52], [0.6, 0.42], [1.1, 0.36], [1.8, 0.36], [2.4, 0.52], [2.9, 0.45], [3.3, 0.38], [4.5, 0.42], [5.6, 0.42], [6, 0.4], [7, 0.55]);
const pyh = c([-0.5, 0.66], [0, 0.66], [0.6, 0.45], [1.1, 0.36], [6, 0.36], [6.5, 0.5], [7, 0.62]);
// Piste au départ : avion (y, z, tangage), caméra (x, y, z)
const dy = c([-0.5, -7], [-0.2, 0.2], [0, 4.2], [0.93, 48]), dz = c([-0.5, 0.185], [-0.14, 0.185], [0, 0.4], [0.4, 3.4], [0.93, 13]), dt = c([-0.5, 0], [-0.2, 0], [-0.04, 9], [0.3, 14], [0.93, 13]);
const dcx = c([-0.5, -1.7], [0.93, -3.2]), dcy = c([-0.5, -9.5], [-0.2, -6.2], [0, -3.4], [0.4, 13], [0.93, 39]), dcz = c([-0.5, 0.2], [0, 0.22], [0.3, 1.2], [0.93, 11.2]);
// Piste à l'arrivée
const ay = c([5.97, -46], [6.4, -20], [6.75, 1], [7, 12]), az = c([5.97, 9.5], [6.3, 4.6], [6.62, 0.75], [6.74, 0.2], [7, 0.185]), at = c([5.97, 1], [6.4, 3], [6.7, 6], [6.85, 3], [7, 0]);
const acx = c([5.97, -3], [7, -1.7]), acy = c([5.97, -56], [6.4, -29.5], [6.75, -7.6], [7, 2.4]), acz = c([5.97, 10.6], [6.3, 5.4], [6.62, 1.2], [7, 0.32]);
const elArrivee = c([5.97, 5.6], [6.5, 4.7], [7, 3.95]); // le soleil descend derrière la crête pendant l'atterrissage
// Traversée des nuages, au départ et à la descente
const voile = c([0.5, 0], [0.74, 0.35], [0.86, 1], [1, 1], [1.24, 0], [5.62, 0], [5.88, 1], [6.04, 1], [6.3, 0]);
const nappe = c([1, 205], [2, 190], [3, 185], [4, 205], [5.5, 235], [6, 300]);

const RAD = Math.PI / 180;
/** Tout ce qu'il faut pour dessiner l'instant f. alt : altitudes de l'avion, tous les 0,1 à partir de f = 0,9. */
export function instant(f, etroit, alt, bx = 0, by = 0) {
  const o = { f, etroit, montagne: enMontagne(f), voile: voile(f), nappe: nappe(f), nuit: 0, x: etroit ? 0.5 : px(f), y: etroit ? pyh(f) : py(f) };
  if (o.montagne) {
    const k = borne((f - 0.9) * 10, 0, alt.length - 1.001), i = Math.floor(k), t = k - i;
    const v = (j) => alt[borne(j, 0, alt.length - 1)], m0 = (v(i + 1) - v(i - 1)) / 2, m1 = (v(i + 2) - v(i)) / 2;
    const z = v(i) * (1 + 2 * t) * (1 - t) ** 2 + m0 * t * (1 - t) ** 2 + v(i + 1) * t * t * (3 - 2 * t) - m1 * t * t * (1 - t);
    const s = VITESSE * (f - 0.9);
    o.avion = [DEPART[0] + Math.sin(CAP * RAD) * s, DEPART[1] + Math.cos(CAP * RAD) * s, z];
    o.pose = [CAP, tang(f), roul(f)];
    const b = (CAP + theta(f) + bx * 2.2) * RAD, h = (haut(f) + by * 1.4) * RAD, d = dist(f) * (etroit ? 0.86 : 1);
    o.camera = [o.avion[0] + Math.sin(b) * Math.cos(h) * d, o.avion[1] + Math.cos(b) * Math.cos(h) * d, z + Math.sin(h) * d];
    o.cible = o.avion; o.focale = etroit ? 34 : 28;
    o.soleil = [el(f), f < 2.5 ? az1(f) : az2(f)]; o.nuit = nuit(f);
  } else {
    const depart = f < 3;
    o.avion = [0, depart ? dy(f) : ay(f), depart ? dz(f) : az(f)]; o.pose = [0, depart ? dt(f) : at(f), 0];
    o.camera = depart ? [dcx(f), dcy(f), dcz(f)] : [acx(f), acy(f), acz(f)];
    o.camera[0] += bx * 0.05; o.camera[2] += Math.max(-0.4, by) * 0.05 * Math.min(1, o.camera[2]);
    o.cible = [o.avion[0], o.avion[1], o.avion[2] + 0.3]; o.focale = etroit ? 40 : 36;
    o.soleil = depart ? [5.2, 16] : [elArrivee(f), 5];
  }
  return o;
}
