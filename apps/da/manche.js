// Copie de apps/site/src/manche.mjs sans « export », pour marcher aussi sans serveur.
// La manche à air : une seule fonction, utilisée au build (image fixe) et dans le navigateur (animation).
const f = (n) => n.toFixed(1);

/** Renvoie les tracés de la manche. t = temps en secondes, vent = 0 (calme) à 1 (fort). */
function manche(t, vent, { x = 150, y = 190, L = 700, r0 = 112, r1 = 52, bandes = 5 } = {}) {
  const N = 40;
  const pts = [];
  let px = x, py = y;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const chute = (1 - vent) * 1.15 * Math.pow(s, 0.7);
    const onde = (0.1 + 0.16 * vent) * s * Math.sin(5.2 * s - t * (1.6 + 2.6 * vent));
    const a = chute + onde + 0.05;
    if (i) { px += (Math.cos(a) * L) / N; py += (Math.sin(a) * L) / N; }
    pts.push({ x: px, y: py, a, r: r0 + (r1 - r0) * s });
  }
  const bord = (p, k) => `${f(p.x - Math.sin(p.a) * p.r * k)} ${f(p.y + Math.cos(p.a) * p.r * k)}`;
  const arc = (p, k, sens) => `A${f(p.r * 0.3)} ${f(p.r)} ${f((p.a * 180) / Math.PI)} 0 ${sens} ${bord(p, k)}`;
  const suite = (de, a, k) => {
    const out = [];
    for (let i = de; de < a ? i <= a : i >= a; i += de < a ? 1 : -1) out.push("L" + bord(pts[i], k));
    return out.join("");
  };
  const troncon = (de, a, haut, bas) =>
    `M${bord(pts[de], haut)}${suite(de, a, haut)}` +
    (haut === -1 && bas === 1 ? arc(pts[a], 1, 1) : `L${bord(pts[a], bas)}`) +
    suite(a, de, bas) + (haut === -1 && bas === 1 ? arc(pts[de], -1, 0) : "") + "Z";
  const pas = N / bandes;
  const m = pts[0];
  return {
    bandes: Array.from({ length: bandes }, (_, i) => troncon(i * pas, (i + 1) * pas, -1, 1)),
    ombre: troncon(0, N, 0.3, 1),
    reflet: troncon(0, N, -0.78, -0.5),
    bouche: { cx: f(m.x), cy: f(m.y), rx: f(m.r * 0.3), ry: f(m.r), rot: f((m.a * 180) / Math.PI) },
    bras: `M${f(x - 72)} ${f(y)}L${bord(m, -1)}M${f(x - 72)} ${f(y)}L${bord(m, 1)}`,
  };
}

function mancheSVG({ t = 0.6, vent = 0.86, cls = "", o } = {}) {
  const m = manche(t, vent, o);
  const b = m.bouche;
  const y = o?.y ?? 190, x = (o?.x ?? 150) - 72;
  return `<svg class="manche ${cls}" viewBox="0 0 900 760" aria-hidden="true" focusable="false">
<path d="M${x - 7} ${y - 40}h14V1400h-14z" fill="#0a0a0a"/><circle cx="${x}" cy="${y - 46}" r="13" fill="#0a0a0a"/>
<path class="m-bras" d="${m.bras}" stroke="#0a0a0a" stroke-width="5" fill="none"/>
${m.bandes.map((d, i) => `<path class="m-bande" d="${d}" fill="${i % 2 ? "#fff" : "#0a0a0a"}"/>`).join("")}
<path class="m-ombre" d="${m.ombre}" fill="#0b3a5c" opacity=".2"/>
<path class="m-reflet" d="${m.reflet}" fill="#fff" opacity=".2"/>
<ellipse class="m-bouche" cx="${b.cx}" cy="${b.cy}" rx="${b.rx}" ry="${b.ry}" transform="rotate(${b.rot} ${b.cx} ${b.cy})" fill="#1c4a6b" stroke="#fff" stroke-width="7"/>
</svg>`;
}
