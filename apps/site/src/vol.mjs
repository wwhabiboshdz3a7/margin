// Le vol de l'accueil, dessiné en direct par la carte graphique (WebGL 2, sans bibliothèque).
// Tout ce qui coûte cher (ombres du relief, diffusion du ciel, creux de l'avion) est calculé à l'avance et rangé dans assets/vol/.
import { instant } from "./trajet.mjs";
import * as G from "./ombrages.mjs";

const RAD = Math.PI / 180, borne = (x, a, b) => Math.min(b, Math.max(a, x));
const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function vue(oeil, avant) { const d = norme(croix(avant, [0, 0, 1])), h = croix(d, avant); return { d, h, m: new Float32Array([d[0], h[0], -avant[0], 0, d[1], h[1], -avant[1], 0, d[2], h[2], -avant[2], 0, -scal(d, oeil), -scal(h, oeil), scal(avant, oeil), 1]) }; }
const soleilVers = (el, cap) => [Math.sin(cap * RAD) * Math.cos(el * RAD), Math.cos(cap * RAD) * Math.cos(el * RAD), Math.sin(el * RAD)];
function placer([x, y, z], [cap, tang, roul], e = 0.1) {
  const a = -cap * RAD, b = tang * RAD, c = roul * RAD, [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  // tourner autour de z, puis de x, puis de y
  return new Float32Array([(ca * cc - sa * sb * sc) * e, (sa * cc + ca * sb * sc) * e, -cb * sc * e, 0, -sa * cb * e, ca * cb * e, sb * e, 0, (ca * sc + sa * sb * cc) * e, (sa * sc - ca * sb * cc) * e, cb * cc * e, 0, x, y, z, 1]);
}
// Caps pour lesquels l'horizon du relief est connu, dans l'ordre des planches *-h.webp
const CAPS = [[94, 104, 116, 130, 146, 170], [342, 350, 358, 366, 378, 393]];
function ombresDuRelief(cap) {
  const g = cap < 250 ? 0 : 1, l = CAPS[g]; let i = 0; while (i < 4 && cap > l[i + 1]) i++;
  const t = borne((cap - l[i]) / (l[i + 1] - l[i]), 0, 1), poids = [[0, 0, 0], [0, 0, 0]], cases = [g * 2, g * 2 + 1];
  poids[Math.floor(i / 3)][i % 3] += 1 - t; poids[Math.floor((i + 1) / 3)][(i + 1) % 3] += t;
  return { cases, poids };
}

async function lireScene(reponse) {
  const flux = new Blob([reponse]).stream().pipeThrough(new DecompressionStream("gzip"));
  const b = await new Response(flux).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  const t = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0 = 4 + n;
  const octets = (k) => new Uint8Array(b, o0 + t[k].o, t[k].n);
  // sommets : colonnes de différences, octet faible puis octet fort
  const sommets = (k, col) => { const s = octets(k), n = t[k].sommets, o = new Uint16Array(n * col); for (let c = 0; c < col; c++) { let v = 0; const a = c * 2 * n; for (let i = 0; i < n; i++) { const z = s[a + i] | (s[a + n + i] << 8); v = (v + ((z >>> 1) ^ -(z & 1))) & 65535; o[i * col + c] = v; } } return o; };
  const indices = (k) => { const s = octets(k), n = t[k].indices, o = new Uint32Array(n); let p = 0, h = 0; for (let i = 0; i < n; i++) { let d = 0, r = 0, x; do { x = s[p++]; d |= (x & 127) << r; r += 7; } while (x > 127); o[i] = h - d; if (!d) h++; } return o; };
  return { t, octets, sommets, indices };
}

export function creerVol(toile, base = "assets/vol/") {
  const gl = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", stencil: false });
  if (!gl) throw new Error("WebGL 2 indisponible");
  if (typeof DecompressionStream === "undefined") throw new Error("navigateur trop ancien");
  let L = 1, H = 1, ech = 1, plafond = 2, pret = false, perdu = false, scene = null, etroit = false, pair = false;
  toile.addEventListener("webglcontextlost", () => { perdu = true; toile.classList.remove("pret"); }); // l'image fixe derrière reprend la place

  // --- programmes
  const attributs = ["p", "ta", "nn", "uv", "cc", "c"];
  function programme(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); }
    attributs.forEach((a, i) => gl.bindAttribLocation(p, a === "c" ? 1 : i, a)); gl.linkProgram(p); return { p, u: null };
  }
  function finir(q) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(q.p) || gl.getAttachedShaders(q.p).map((s) => gl.getShaderInfoLog(s)).join("\n"));
    q.u = {}; for (let i = 0, n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(q.p, i), k = a.name.replace("[0]", ""); q.u[k] = { l: gl.getUniformLocation(q.p, a.name), t: a.type }; }
  }
  const P = { ciel: programme(G.plein, G.cielF), voile: programme(G.plein, G.voileF), relief: programme(G.reliefV, G.reliefF), avion: programme(G.avionV, G.avionF), ombre: programme(G.ombreV, G.ombreF), piste: programme(G.pisteV, G.pisteF), points: programme(G.pointsV, G.pointsF) };
  // --- textures : une unité fixe pour chacune
  const UNITES = ["uCiel", "uNuages", "uGrain", "uC0", "uN0", "uH0", "uC1", "uN1", "uH1", "uTex", "uNom", "uOmbre", "uReflet"], textures = {};
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  function creer(nom, cible = gl.TEXTURE_2D) { const t = gl.createTexture(); textures[nom] = t; gl.activeTexture(gl.TEXTURE0 + UNITES.indexOf(nom)); gl.bindTexture(cible, t); return t; }
  function image(nom, img, { srgb = false, repete = false, mip = true, fin = false } = {}) {
    creer(nom); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); img.close?.();
    const e = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, e);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (fin && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  function maille(donnees, attr, indices) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, donnees, gl.STATIC_DRAW);
    const pas = attr.pas; attr.l.forEach(([i, n, t, norm, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, pas, o); });
    if (indices) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW); }
    gl.bindVertexArray(null); return { v, n: indices?.length, type: indices instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT };
  }
  const M = {}; let ombreFB, refletFB; const RL = 512, OT = 2048;

  function installer(s, img) {
    scene = s.t; const f = gl.FLOAT, us = gl.UNSIGNED_SHORT, ub = gl.UNSIGNED_BYTE;
    M.plein = maille(new Float32Array([-1, -1, 3, -1, -1, 3]), { pas: 8, l: [[0, 2, f, false, 0]] });
    { const v = s.sommets("relief_v", 3), n = v.length / 3, q = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { q[i * 4] = v[i * 3]; q[i * 4 + 1] = v[i * 3 + 1]; q[i * 4 + 2] = v[i * 3 + 2]; } M.relief = maille(q, { pas: 8, l: [[0, 3, us, false, 0]] }, s.indices("relief_i")); }
    for (const k of ["avion", "train"]) M[k] = maille(s.sommets(k + "_v", 10), { pas: 20, l: [[0, 3, us, true, 0], [1, 2, ub, true, 6], [2, 4, gl.BYTE, true, 8], [3, 2, us, true, 12], [4, 4, ub, true, 16]] }, Uint16Array.from(s.indices(k + "_i")));
    M.sol = maille(new Float32Array([-1500, -90, 1500, -90, -9000, 9000, 9000, 9000]), { pas: 8, l: [[0, 2, f, false, 0]] });
    const points = (l) => Object.assign(maille(new Float32Array(l.flat()), { pas: 28, l: [[0, 3, f, false, 0], [1, 4, f, false, 12]] }), { n: l.length });
    let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647, no = () => Math.sqrt(-2 * Math.log(al())) * Math.cos(2 * Math.PI * al());
    M.etoiles = points(Array.from({ length: 3600 }, () => { const d = norme([no(), no(), Math.abs(no())]), b = Math.min(1.4, -Math.log(al()) * 0.42 + 0.1), t = al(); return [...d, 0.9 + t * 0.1, 0.95, 1.1 - t * 0.2, b]; }));
    const vb = s.octets("villages"), vv = new DataView(vb.buffer, vb.byteOffset, vb.byteLength);
    M.villages = points(Array.from({ length: s.t.villages.sommets }, (_, i) => [vv.getInt16(i * 6, true) / 10, vv.getInt16(i * 6 + 2, true) / 10, vv.getInt16(i * 6 + 4, true) / 50, 1, 0.62 + al() * 0.12, 0.27 + al() * 0.12, 1]));
    const feux = []; for (let k = -1; k < 60; k++) { for (const c of [-1, 1]) feux.push([c * 2.42, k * 3, 0.03, 1, 0.83, 0.55, 1]); if (k < 50) feux.push([0, k * 1.5 + 0.7, 0.006, 0.8, 0.8, 0.8, 1]); }
    M.feux = points(feux);
    // ciel
    const c = s.octets("ciel"), [a, h, n] = s.t.ciel.forme; creer("uCiel", gl.TEXTURE_3D);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, a, h, n, 0, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(c.slice().buffer));
    for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, x, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    image("uNuages", img.nuages, { repete: true }); image("uGrain", img.grain, { repete: true, fin: true });
    image("uC0", img["loin-c"], { srgb: true, fin: true }); image("uN0", img["loin-n"], { fin: true }); image("uH0", img["loin-h"], { mip: false });
    image("uC1", img["pres-c"], { srgb: true, fin: true }); image("uN1", img["pres-n"], { fin: true }); image("uH1", img["pres-h"], { mip: false });
    image("uTex", img.fuselage, { srgb: true, fin: true }); image("uNom", img.nom, { fin: true });
    // ombre de l'avion
    creer("uOmbre"); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, OT, OT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    for (const x of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, x, gl.LINEAR);
    for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE);
    ombreFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ombreFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, textures.uOmbre, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    // reflet dans la piste mouillée
    creer("uReflet"); gl.texStorage2D(gl.TEXTURE_2D, 10, gl.RGBA8, RL, RL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const x of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE);
    refletFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, refletFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures.uReflet, 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, RL, RL); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (const q of Object.values(P)) { finir(q); gl.useProgram(q.p); UNITES.forEach((n, i) => q.u[n] && gl.uniform1i(q.u[n].l, i)); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  }

  // --- réglages envoyés aux programmes
  const V = {};
  function poser(q, plus) {
    gl.useProgram(q.p);
    for (const [k, u] of Object.entries(q.u)) {
      const v = plus?.[k] ?? V[k]; if (v === undefined) continue;
      if (u.t === gl.FLOAT) gl.uniform1f(u.l, v); else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, v); else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, v); else if (u.t === gl.FLOAT_VEC4) gl.uniform4fv(u.l, v); else if (u.t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.l, false, v);
    }
  }
  const tracer = (m, mode = gl.TRIANGLES) => { gl.bindVertexArray(m.v); gl.drawElements(mode, m.n, m.type, 0); };
  const table = ([x, y], f) => { let i = 0; while (i < x.length - 2 && f > x[i + 1]) i++; const t = borne((f - x[i]) / (x[i + 1] - x[i]), 0, 1); return y[i] * (1 - t) + y[i + 1] * t; };

  function peindre(f, temps, bx, by, change) {
    const o = instant(f, etroit, scene.alt, bx, by); change?.(o);
    const pi = !o.montagne, depart = f < 3, [el, cap] = o.soleil, q = borne(f / 0.45, 0, 1);
    // caméra, objectif décalé : l'horizon ne bascule pas, l'avion est à sa place dans l'image
    const av = norme(o.cible.map((x, i) => x - o.camera[i])), cam = vue(o.camera, av), l = L / H;
    const large = 1.02, fo = (o.focale / 36) * (etroit ? 1 : Math.min(1, 0.55 + 0.45 * (1.78 / l))) * large, near = pi ? 0.04 : 1, far = 9500;
    const proj = new Float32Array([2 * fo, 0, 0, 0, 0, 2 * fo * l, 0, 0, 1 - 2 * o.x, 2 * o.y - 1, -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0]);
    const VP = mul(proj, cam.m);
    // direction de chaque coin d'écran, pour le ciel
    const inv = new Float32Array(16), sx = 1 / (2 * fo), sy = 1 / (2 * fo * l), cx = (1 - 2 * o.x) * sx, cy = (2 * o.y - 1) * sy;
    for (let i = 0; i < 3; i++) { inv[i] = cam.d[i] * sx; inv[4 + i] = cam.h[i] * sy; inv[12 + i] = av[i] + cam.d[i] * cx + cam.h[i] * cy; } inv[15] = 1;
    // lumière du moment
    const E = scene.ciel.el; let i = 0; while (i < E.length - 2 && el > E[i + 1]) i++; const t = borne((el - E[i]) / (E[i + 1] - E[i]), 0, 1);
    const mel = (a, b) => a.map((x, k) => x * (1 - t) + b[k] * t), S = soleilVers(el, cap), ref = pi && !depart ? 3.9 + (el - 3.95) * 0.7 : table(pi ? scene.refs.piste : scene.refs.mont, f), expo = (pi ? (depart ? 0.5 : 0.52) : 0.44) / ref;
    const M4 = placer(o.avion, [o.pose[0], o.pose[1] + (pi ? 0 : Math.sin(temps * 0.7) * 0.25), o.pose[2] + (pi ? 0 : Math.sin(temps * 0.53) * 0.7)]);
    const od = vue(o.avion, S.map((x) => -x)), R = 2.45, OM = mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 40, 0, 0, 0, 0, 1]), od.m);
    const omb = ombresDuRelief(cap);
    Object.assign(V, { uVP: VP, uInv: inv, uOeil: o.camera, uSoleil: S, uCapS: norme([S[0], S[1]]), uElDeg: el, uElev: (i + t + 0.5) / E.length, uExpo: expo, uNuit: o.nuit, uTemps: temps, uVoile: o.voile, uPhase: f - (depart ? 0.93 : 5.95), uPiste: pi ? 1 : 0, uDepart: depart ? 1 : 0, uEcran: [L, H],
      uSH: scene.sh[i].map((a, k) => mel(a, scene.sh[i + 1][k])).flat(), uSoleilE: mel(scene.soleil[i], scene.soleil[i + 1]).map((x) => x * borne((el + 0.8) / 1.2, 0, 1)), uPlace: pi ? [300, 2950, -72, 1] : [0, 0, 0, 0], uPA: omb.poids[0], uPB: omb.poids[1], uCases: omb.cases, uNappe: o.nappe,
      uM: M4, uOmbreM: OM, uAvion: o.avion, uClair: etroit && f < 0.45 ? 0.46 * (1 - q * q * (3 - 2 * q)) : 0, uHublots: o.nuit > 0 || el < 3 || (pi && !depart) ? 0.75 : 0, uMiroir: 0, uEch: H / 900 * (etroit ? 0.75 : 1) });
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    const cellule = (p, plus) => { for (const k of pi ? ["avion", "train"] : ["avion"]) { poser(p, { uLo: scene[k + "_v"].lo, uHi: scene[k + "_v"].hi, ...plus }); tracer(M[k]); } };
    // 1. ombre portée de l'avion
    gl.disable(gl.CULL_FACE); if (o.nuit < 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, ombreFB); gl.viewport(0, 0, OT, OT); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); cellule(P.ombre, { uVP: OM }); gl.disable(gl.POLYGON_OFFSET_FILL); }
    // 2. reflet
    if (pi && o.camera[2] < 9) { gl.bindFramebuffer(gl.FRAMEBUFFER, refletFB); gl.viewport(0, 0, RL, RL); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); cellule(P.avion, { uMiroir: 1, uVoile: 0 }); gl.activeTexture(gl.TEXTURE0 + UNITES.indexOf("uReflet")); gl.generateMipmap(gl.TEXTURE_2D); }
    // 3. l'image, du plus proche au plus lointain
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, L, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    cellule(P.avion);
    if (pi) { poser(P.piste); gl.bindVertexArray(M.sol.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    poser(P.relief); tracer(M.relief);
    gl.depthMask(false); gl.bindVertexArray(M.plein.v);
    poser(P.ciel); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); const clair = 1 - borne(o.voile * 1.6 - 0.3, 0, 1);
    if (o.voile > 0) { // le nuage passe devant le ciel ; relief, piste et avion s'en occupent eux-mêmes
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); poser(P.voile); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.blendFunc(gl.ONE, gl.ONE); const nuee = (m, plus) => { poser(P.points, plus); gl.bindVertexArray(m.v); gl.drawArrays(gl.POINTS, 0, m.n); };
    if (o.nuit > 0) { nuee(M.etoiles, { uGenre: 0, uForce: o.nuit, uTaille: [0, 0, 1, 0] }); nuee(M.villages, { uGenre: 1, uForce: o.nuit * 0.8, uTaille: [900, 2, 1500, 0.3] }); }
    if (pi) nuee(M.feux, { uGenre: 1, uForce: clair * 0.95, uTaille: [depart ? 70 : 80, 2.2, 260, 0.35] });
    const fx = scene.avion_v, coin = (x, y, z) => [0, 1, 2].map((k) => M4[k] * x + M4[4 + k] * y + M4[8 + k] * z + M4[12 + k]);
    const eclair = (temps % 1.3) < 0.07 ? 1 : 0, force = (0.45 + 0.55 * o.nuit) * clair, nav = [[...coin(fx.hi[0], -5.3, 2.94), 0.1, 1, 0.35, force], [...coin(fx.lo[0], -5.3, 2.94), 1, 0.06, 0.04, force], [...coin(0, fx.lo[1], 10.85), 1, 1, 1, force * (0.35 + eclair)]];
    M.nav ??= Object.assign(maille(new Float32Array(21), { pas: 28, l: [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.FLOAT, false, 12]] }), { b: gl.getParameter(gl.ARRAY_BUFFER_BINDING) });
    gl.bindBuffer(gl.ARRAY_BUFFER, M.nav.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nav.map(([x, y, z, r, g, b, a]) => [x, y, z, r * a, g * a, b * a, 1]).flat()), gl.DYNAMIC_DRAW); M.nav.n = 3;
    nuee(M.nav, { uGenre: 1, uForce: 1, uTaille: [120, 4, 1e5, 1] });
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  // --- finesse : on part de la meilleure et on descend si le téléphone peine
  let avant = 0, moyenne = 16, compte = 0, essai = 0, fixe = false, clientL = 1, clientH = 1;
  function taille() { ech = Math.min(devicePixelRatio || 1, plafond, Math.sqrt(3.6e6 / (clientL * clientH))); const l = Math.round(clientL * ech), h = Math.round(clientH * ech); if (l !== L || h !== H) { L = l; H = h; toile.width = L; toile.height = H; pair = true; } etroit = L < H; }
  function mesurer(ms) {
    const d = ms - avant; avant = ms; if (d <= 0 || d > 200) return;
    moyenne += (d - moyenne) * 0.08; if (++compte < 60 || fixe) return;
    // Si réduire n'a rien changé, la cadence est limitée ailleurs (économie d'énergie) : on reprend la finesse d'avant.
    if (essai && moyenne > essai * 0.88) { plafond = Math.min(2, plafond / 0.8); fixe = true; taille(); return; }
    if (moyenne > 22 && plafond > 0.9) { essai = moyenne; plafond = Math.max(0.9, Math.min(plafond, ech) * 0.8); compte = 0; taille(); } else essai = 0;
  }

  return {
    taille(l, h) { clientL = l; clientH = h; taille(); },
    /** Charge tout, installe la scène et la dessine une fois à chaque étape. progres reçoit 0 à 1. */
    async ouvrir(f0, progres) {
      const noms = ["nuages", "grain", "loin-c", "loin-n", "loin-h", "pres-c", "pres-n", "pres-h", "fuselage", "nom"], poids = { scene: 1.15, "loin-c": 0.8, "loin-n": 0.6, "loin-h": 0.33, "pres-c": 0.5, "pres-n": 0.43, "pres-h": 0.46 };
      const total = 4.5; let fait = 0; const plus = (n) => progres?.(Math.min(1, (fait += poids[n] ?? 0.06) / total));
      const prendre = async (u) => { const r = await fetch(base + u); if (!r.ok) throw new Error(`${u} : ${r.status}`); return r; };
      const img = {}, [s] = await Promise.all([prendre("scene.bin").then((r) => r.arrayBuffer()).then(lireScene).then((x) => { plus("scene"); return x; }),
        ...noms.map(async (n) => { img[n] = await createImageBitmap(await (await prendre(n + ".webp")).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); plus(n); })]);
      installer(s, img); taille(); pret = true;
      for (const f of [f0 < 0.9 ? 1.4 : 0, 2.3, f0]) peindre(f, 0, 0, 0); // premier passage caché : les programmes sont prêts avant le défilement
      const e = gl.getError(); if (e) throw new Error("WebGL " + e);
      toile.classList.add("pret");
    },
    /** À appeler à chaque image de l'écran. repos : la page est immobile, une image sur deux suffit. */
    dessiner(f, ms, bx = 0, by = 0, repos = false) { if (!pret || perdu) return; mesurer(ms); if (repos && (pair = !pair)) return; peindre(f, ms / 1000, bx, by); },
    arret(f, change) { if (pret && !perdu) peindre(f, 0, 0, 0, change); },
    get etat() { return { L, H, ech, moyenne, perdu }; },
  };
}
