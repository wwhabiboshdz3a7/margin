// Les programmes de la carte graphique (GLSL). Une seule passe à l'écran : tout est calculé et mis en couleur sur place.
const commun = `#version 300 es
precision highp float; precision highp sampler3D; precision highp sampler2DShadow;
#define PI 3.14159265
uniform sampler3D uCiel; uniform sampler2D uNuages, uGrain;
uniform vec3 uOeil, uSoleil; uniform vec2 uCapS; uniform float uElev, uExpo, uNuit, uTemps, uVoile, uPhase, uPiste, uDepart, uClair; uniform vec2 uEcran;
uniform vec3 uSH[9]; uniform vec3 uSoleilE;
float n1(sampler2D t, vec2 p){ return (texture(t, p).r - .502) * 7.08; }
vec3 lutCiel(vec3 d){
  float a = acos(clamp(dot(normalize(d.xy + 1e-5), uCapS), -1., 1.)) / PI;
  float h = pow(clamp((d.z - .05) / .95, 0., 1.), .625);
  return texture(uCiel, vec3(clamp(pow(a, .6667), .5 / 64., 1. - .5 / 64.), clamp(h, .5 / 48., 1. - .5 / 48.), uElev)).rgb * uExpo;
}
vec3 aces(vec3 x){ x = max(x, 0.); return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
// couleur de l'horizon, qui sert de couleur à la brume
vec3 horizon(vec3 d){
  vec3 h = lutCiel(vec3(d.xy, .05)); float m = max(h.r, max(h.g, h.b));
  h = h / max(m, 1e-5) * min(m, .55 + .45 * tanh(max(m - .55, 0.)));
  return h * .8 + dot(h, vec3(.3333)) * .2;
}
vec3 eclairCiel(vec3 n){
  float x = dot(n.xy, vec2(uCapS.y, -uCapS.x)), y = dot(n.xy, uCapS), z = n.z;
  vec3 e = uSH[0] * .282095 + uSH[1] * .488603 * y + uSH[2] * .488603 * z + uSH[3] * .488603 * x + uSH[4] * 1.092548 * x * y + uSH[5] * 1.092548 * y * z + uSH[6] * .315392 * (3. * z * z - 1.) + uSH[7] * 1.092548 * x * z + uSH[8] * .546274 * (x * x - y * y);
  return max(e, 0.) * uExpo;
}
// éblouissement autour du soleil, bas sur l'horizon surtout
vec3 eclat(vec3 d){
  float t = acos(clamp(dot(d, uSoleil), -1., 1.)); vec3 c = uSoleilE / max(max(uSoleilE.r, .001), uSoleilE.b);
  float f = clamp(uSoleilE.r * uExpo * .25, 0., 1.);
  return c * f * (.9 * exp(-t * t * 1500.) + .30 * exp(-t * 16.) + .10 * exp(-t * 5.));
}
vec2 nuageHaut(vec3 d){ // voiles d'altitude : opacité, densité
  float t = (uPiste > .5 ? 58. : 230.) / max(d.z, .004); vec2 p = uOeil.xy + d.xy * t; p /= uPiste > .5 ? 1700. : 9000.;
  p += uTemps * vec2(.0006, .0002);
  float c = n1(uNuages, p + vec2(.13, .62)) * .7 + n1(uNuages, p * 3.1) * .33 + n1(uGrain, p * 2.3) * .10;
  return vec2(clamp((c - .15) / 1.3, 0., 1.) * clamp((d.z - .012) / .07, 0., 1.) * (uPiste > .5 ? .62 : .4), c);
}
vec3 cielNuit(vec3 d){ float k = clamp(1. - d.z / .62, 0., 1.); return mix(vec3(.005, .011, .032), vec3(.036, .07, .155), pow(k, 1.6)); }
vec3 ciel(vec3 d){
  vec3 o = vec3(0); vec2 c = nuageHaut(d);
  if (uNuit < 1.) {
    vec3 j = lutCiel(d), h = horizon(d); float mu = max(dot(d, uSoleil), 0.), m2 = pow(mu, 8.);
    j += uSoleilE * uExpo * 3. * smoothstep(.99994, .99998, dot(d, uSoleil)) * smoothstep(-.02, .01, uSoleil.z);
    vec3 cc = h * (.95 + .9 * m2) + vec3(.10, .11, .13); cc *= 1. - .16 * smoothstep(.5, 1.6, c.y);
    j = mix(j, min(cc, 3.), c.x); j += eclat(d); float l = dot(j, vec3(.2126, .7152, .0722)); j = max(l + (j - l) * (1. + .24 * clamp(asin(uSoleil.z) * 5.73, .5, 1.)), 0.); o += j * (1. - uNuit);
  }
  if (uNuit > 0.) o += cielNuit(d) * (1. - c.x * .2) * uNuit;
  return o;
}
// traversée d'un nuage : opacité et couleur, à la même échelle quel que soit l'écran
vec4 brouillard(){
  if (uVoile <= 0.) return vec4(0);
  vec2 p = vec2(gl_FragCoord.x, uEcran.y - gl_FragCoord.y) / max(uEcran.x, uEcran.y);
  float n = n1(uNuages, p * .35 + vec2(.2, -uPhase * .55 - uTemps * .006)) * .5 + n1(uNuages, p * .9 + vec2(uTemps * .008, .4 - uPhase * 1.3)) * .22 + n1(uGrain, p * .35 - vec2(0., uPhase * 1.6)) * .07;
  float a = clamp(uVoile * 2.1 - .55 + n * .5 * (1. - abs(2. * uVoile - 1.) * .3), 0., 1.); a = a * a * (3. - 2. * a);
  a = max(a, clamp((uVoile - .9) * 10., 0., 1.));
  vec3 c = vec3(.70, .76, .84) * (1. + .16 * n) * (uDepart > .5 ? 1. : .92) * (1.08 - .22 * p.y);
  return vec4(c, a);
}
float bruit(){ return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
vec4 sortie(vec3 c){
  vec2 q = gl_FragCoord.xy / uEcran * 2. - 1.; c *= 1. - .16 * clamp(q.x * q.x * .6 + q.y * q.y * .6, 0., 1.);
  c = aces(c); if (uNuit > 0.) c = pow(c, vec3(1. + .32 * uNuit));
  c += (1. - c) * uClair * clamp((.5 * q.y + .16) / .16, 0., 1.); // voile clair derrière le titre, sur téléphone
  return vec4(c + bruit() / 160., 1.);
}
`;

export const plein = `#version 300 es
in vec2 p; uniform mat4 uInv; out vec3 vDir;
void main(){ vec4 a = uInv * vec4(p, 1., 1.); vDir = a.xyz / a.w; gl_Position = vec4(p, 1., 1.); }`;

export const cielF = commun + `in vec3 vDir; out vec4 o; void main(){ o = sortie(ciel(normalize(vDir))); }`;
export const voileF = commun + `in vec3 vDir; out vec4 o; void main(){ vec4 v = brouillard(); vec4 c = sortie(v.rgb); o = vec4(c.rgb, v.a); }`;

export const reliefV = `#version 300 es
in vec3 p; uniform mat4 uVP; uniform vec4 uPlace; out vec3 vC, vP;
void main(){ vC = vec3(p.xy / 2048. * 4800. - 2400., p.z / 150.); vP = uPlace.w > .5 ? vec3(-vC.xy, vC.z) + uPlace.xyz : vC; gl_Position = uVP * vec4(vP, 1.); }`;

export const reliefF = commun + `
in vec3 vC, vP; out vec4 o;
uniform sampler2D uC0, uN0, uH0, uC1, uN1, uH1; uniform vec4 uPlace; uniform vec3 uPA, uPB; uniform vec2 uCases; uniform float uNappe, uElDeg;
float horizonSol(sampler2D t, vec2 uv){
  uv = clamp(uv, .002, .998); vec2 a = vec2(mod(uCases.x, 2.), floor(uCases.x / 2.)), b = vec2(mod(uCases.y, 2.), floor(uCases.y / 2.));
  return dot(texture(t, (uv + a) * .5).rgb, uPA) + dot(texture(t, (uv + b) * .5).rgb, uPB);
}
void main(){
  vec3 D = vP - uOeil; float dist = length(D); D /= dist; vec2 q = vC.xy;
  vec2 u0 = (q + 2400.) / 4800., u1 = (q - vec2(-690., -820.)) / 2048. + .5;
  vec2 b = smoothstep(vec2(0.), vec2(.05), u1) * smoothstep(vec2(0.), vec2(.05), 1. - u1); float k = b.x * b.y;
  vec3 sat, nn; float hz;
  if (k > .999) { sat = texture(uC1, u1).rgb; nn = texture(uN1, u1).rgb; hz = horizonSol(uH1, u1); }
  else { sat = texture(uC0, u0).rgb; nn = texture(uN0, u0).rgb; hz = horizonSol(uH0, u0);
    if (k > 0.) { sat = mix(sat, texture(uC1, u1).rgb, k); nn = mix(nn, texture(uN1, u1).rgb, k); hz = mix(hz, horizonSol(uH1, u1), k); } }
  vec3 N; N.xy = nn.xy * 2. - 1.; N.z = sqrt(max(.02, 1. - dot(N.xy, N.xy))); float occ = nn.b;
  // détail : du grain à trois échelles, étiré dans la pente sur la roche
  vec2 g1 = q / 41., g2 = mat2(.8, .6, -.6, .8) * q / 9.3, g3 = mat2(.28, .96, -.96, .28) * q / 187.;
  float a1 = n1(uGrain, g1), a2 = n1(uGrain, g2), a3 = n1(uGrain, g3);
  vec2 pan = abs(N.xy) / (abs(N.x) + abs(N.y) + 1e-3); // face est-ouest ou nord-sud, sans tourner le motif
  float coule = n1(uGrain, vec2(q.y / 74., vC.z / 260.)) * pan.x + n1(uGrain, vec2(q.x / 74. + .4, vC.z / 260.)) * pan.y;
  float roche = texture(uGrain, vec2(q.y / 38., vC.z / 15.)).r * pan.x + texture(uGrain, vec2(q.x / 38. + .3, vC.z / 15.)).r * pan.y;
  float sombre = smoothstep(.42, .10, dot(sat, vec3(.3333))) * smoothstep(120., 190., vC.z); sat = mix(sat, vec3(.60, .63, .68), sombre * .8);
  float m = N.z - sombre * .22 + .55 * (.5 + .085 * (a1 * .55 + a2 * .35 + a3 * .8 + coule * 1.15)); float nu_ = 1. - smoothstep(.94, 1.05, m);
  // petites bosses, seulement de près
  float pres = clamp(1. - dist / 900., 0., 1.);
  if (pres > 0.) {
    vec2 e = vec2(1. / 512., 0.);
    vec2 d1 = vec2(texture(uGrain, g1 + e).r - texture(uGrain, g1 - e).r, texture(uGrain, g1 + e.yx).r - texture(uGrain, g1 - e.yx).r);
    vec2 d2 = vec2(texture(uGrain, g2 + e).r - texture(uGrain, g2 - e).r, texture(uGrain, g2 + e.yx).r - texture(uGrain, g2 - e.yx).r) * mat2(.8, .6, -.6, .8);
    N = normalize(N - vec3(d1 * .55 + d2 * .5, 0.) * pres * mix(.75, 2.6, nu_));
  }
  float gr = dot(sat, vec3(.2126, .7152, .0722)); sat = mix(vec3(gr), sat, .6);
  sat = mix(sat, sat * vec3(.80, .84, .90), clamp(.25 + .16 * a1 + .2 * coule, 0., .6)); // neige soufflée par endroits
  vec3 pierre = mix(vec3(.022, .021, .022), vec3(.15, .146, .143), smoothstep(.36, .66, .5 + (roche - .5) * .95));
  vec3 alb = mix(sat, pierre, nu_) * vec3(.84, .86, .9);
  if (uPlace.w > .5) { N.xy = -N.xy; }
  vec3 c = vec3(0); float neige = 1. - nu_;
  vec3 hzc = horizon(D);
  float nap = 0., rel = 0.;
  if (uPiste < .5) {
    vec2 w = vP.xy + uTemps * vec2(1.6, .5); float n = n1(uNuages, w / 900. + vec2(uPhase * .01, 0.)) * .6 + n1(uNuages, w / 260.) * .3 + n1(uGrain, w / 210.) * .10;
    nap = clamp((uNappe + n * 26. - vP.z) / 34., 0., 1.); nap = nap * nap * (3. - 2. * nap) * clamp((dist - 60.) / 160., 0., 1.);
    rel = n1(uNuages, w / 330. + vec2(.3, 0.)) * .11 + n1(uGrain, w / 240.) * .04;
  }
  if (uNuit < 1.) {
    float an = hz * hz * 42. - 2., v = uPlace.w > .5 ? 1. : smoothstep(-.45, .75, uElDeg - an);
    float nl = max(dot(N, uSoleil), 0.); vec3 es = uSoleilE * uExpo;
    vec3 up = eclairCiel(N); vec3 e = es * nl * v + up * occ;
    e += (es * max(uSoleil.z, .0) + eclairCiel(vec3(0, 0, 1))) * .45 * (1. - N.z) * .5 * neige; // la neige éclaire la neige
    vec3 j = alb * e / PI;
    float tr = 1. - exp(-dist / (uPiste > .5 ? 2100. : 2500.)); j = mix(j, hzc * vec3(.9, .92, .97), tr);
    float el = max(uElDeg, 0.);
    vec3 nb = hzc * .55 + vec3(.34, .35, .38) * clamp(el / 10., .12, 1.); j = mix(j, nb * (1. + rel), nap);
    j += eclat(D) * tr;
    float l = dot(j, vec3(.2126, .7152, .0722)); j = max(l + (j - l) * (1. + .2 * min(1., el / 10.)), 0.);
    c += j * (1. - uNuit);
  }
  if (uNuit > 0.) {
    vec3 L = normalize(vec3(.35, -.75, .5)); vec3 e = vec3(.62, .78, 1.) * .42 * max(dot(N, L), 0.) + vec3(.010, .02, .05) * PI * occ;
    vec3 j = alb * e / PI * 4.4; float tr = 1. - exp(-dist / 2300.); j = mix(j, vec3(.035, .062, .14), tr);
    j = mix(j, vec3(.085, .13, .25) * (1. + rel * 2.), nap * .85); c += j * uNuit;
  }
  vec4 v = brouillard(); o = sortie(mix(c, v.rgb, v.a));
}`;

export const avionV = `#version 300 es
in vec3 p; in vec2 ta; in vec4 nn; in vec2 uv; in vec4 cc; uniform mat4 uVP, uM; uniform vec3 uLo, uHi; uniform float uMiroir;
out vec3 vL, vP, vN, vC; out vec2 vUV; out float vA; flat out int vT;
void main(){ vL = uLo + p * (uHi - uLo); vec4 w = uM * vec4(vL, 1.); vN = mat3(uM) * nn.xyz * 10.; vP = w.xyz; if (uMiroir > .5) w.z = -w.z;
  vT = int(ta.x * 255. + .5); vA = ta.y; vUV = uv; vC = cc.rgb * cc.rgb; gl_Position = uVP * w; }`;
export const ombreV = `#version 300 es
in vec3 p; uniform mat4 uVP, uM; uniform vec3 uLo, uHi; void main(){ gl_Position = uVP * uM * vec4(uLo + p * (uHi - uLo), 1.); }`;
export const ombreF = `#version 300 es
precision lowp float; void main(){}`;

const ombre = `uniform sampler2DShadow uOmbre; uniform mat4 uOmbreM;
float ombre(vec3 P, float biais){ vec3 q = (uOmbreM * vec4(P, 1.)).xyz * .5 + .5; if (any(lessThan(q.xy, vec2(0.))) || any(greaterThan(q.xy, vec2(1.)))) return 1.; q.z = min(q.z, 1.) - biais; float s = 0., t = 1. / 2048.;
  s += texture(uOmbre, q + vec3(-t, -.4 * t, 0.)); s += texture(uOmbre, q + vec3(.4 * t, -t, 0.)); s += texture(uOmbre, q + vec3(t, .4 * t, 0.)); s += texture(uOmbre, q + vec3(-.4 * t, t, 0.)); return s * .25; }
float ombreSol(vec3 P){ vec3 q = (uOmbreM * vec4(P, 1.)).xyz * .5 + .5; if (any(lessThan(q.xy, vec2(.01))) || any(greaterThan(q.xy, vec2(.99)))) return 1.; q.z = min(q.z, 1.) - .0008; float s = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(uOmbre, q + vec3(float(i), float(j), 0.) * vec3(3. / 2048.)); return s / 9.; }
float ggx(vec3 N, vec3 V, vec3 L, float r){ vec3 H = normalize(V + L); float a = r * r, nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.), nv = max(dot(N, V), .02), a2 = a * a, d = nh * nh * (a2 - 1.) + 1., k = a * .5;
  return a2 / (PI * d * d) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k)) * nl; }
`;

export const avionF = commun + ombre + `
in vec3 vL, vP, vN, vC; in vec2 vUV; in float vA; flat in int vT; out vec4 o;
uniform sampler2D uTex, uNom; uniform float uHublots, uMiroir;
vec3 dessous(){ // lumière renvoyée par le sol
  if (uPiste > .5) return vec3(.06) * (uSoleilE * uExpo * max(uSoleil.z, 0.) + eclairCiel(vec3(0, 0, 1))) / PI + horizon(vec3(uCapS, 0.)) * .15;
  return .60 * (uSoleilE * uExpo * max(uSoleil.z, 0.) * .8 + eclairCiel(vec3(0, 0, 1))) / PI;
}
vec3 reflet(vec3 R, vec3 sol, float r){
  vec3 h = horizon(R), c = R.z > 0. ? lutCiel(vec3(R.xy, max(R.z, .05))) : h; float b = .06 + r * .35;
  if (uPiste < .5 || R.z > -.02) { vec2 k = nuageHaut(vec3(R.xy, max(R.z, .02))); c = mix(c, h * .95 + .11, k.x * step(0., R.z) * .8); }
  return mix(c, mix(h * .75, sol, smoothstep(0., b * 2.5, -R.z)), smoothstep(b, -b * .4, R.z) );
}
void main(){
  if (uMiroir > .5 && vP.z < 0.) discard;
  vec3 V = normalize(uOeil - vP); if (uMiroir > .5) V = normalize(vec3(uOeil.xy, -uOeil.z) - vP);
  vec3 N = normalize(vN); if (!gl_FrontFacing != (uMiroir > .5)) N = -N;
  float ax = abs(vL.x); vec3 alb = vC, F0 = vec3(.04); float r = .28, vernis = .6, met = 0.; vec3 feu = vec3(0);
  vec3 dl = fwidth(vL);
  if (vT == 0) alb = texture(uTex, vUV).rgb;
  bool peint = vT == 0 || vT == 3;
  if (peint) {
    // bandes de la dérive
    float zz = vL.z + (vL.y + 12.5) * .04 - 5.15;
    if (vL.y < -12.5 && ax < 1.2 && zz > 0.) { float t = (vL.z - 5.15) * .47, w = max(fwidth(t), 1e-4), f = fract(t); float s = clamp(min(f, .5 - f) / w + .5, 0., 1.) + clamp((f - 1.) / w + .5, 0., 1.); alb = mix(alb, vec3(.008, .008, .009), clamp(s, 0., 1.) * clamp(zz / max(dl.z, 1e-4), 0., 1.)); }
    if (ax > 1.5 && ax < 2.2) {
      vec2 u; u.y = (vL.z - 1.98) / .673; u.x = (vL.y - 7.1) * sign(vL.x) / 7.6 + .5;
      vec2 gx = dFdx(u), gy = dFdy(u); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) alb = mix(alb, vec3(.008, .008, .009), textureGrad(uNom, vec2(u.x, 1. - u.y), gx, -gy).r);
      // joints des panneaux du fuselage, visibles de près seulement
      float t = vL.y / 1.6, w = fwidth(t); alb *= 1. - .10 * (1. - smoothstep(.004, .004 + w, abs(fract(t) - .5))) * clamp(1. - w * 30., 0., 1.);
    }
    alb *= .985 + .007 * n1(uGrain, vL.yz * .11);
  } else if (vT == 1) { alb = vec3(.01, .012, .016); r = .05; vernis = 0.; F0 = vec3(.05); feu = vec3(1., .72, .40) * (.05 + (vL.y < 11.6 ? uHublots : 0.)); }
  else if (vT == 2) { met = 1.; r = .3; vernis = 0.; F0 = max(vC, vec3(.35)); alb = vec3(0); }
  else { r = .5; vernis = 0.; }
  float nv = max(dot(N, V), 0.), fr = pow(1. - nv, 5.), occ = vA; vec3 R = reflect(-V, N), c = vec3(0);
  if (uNuit < 1.) {
    vec3 es = uSoleilE * uExpo, sol = dessous(); float s = ombre(vP + N * .012, .0012), nl = max(dot(N, uSoleil), 0.) * s;
    vec3 e = es * nl + eclairCiel(N) * occ * smoothstep(-1.2, .3, N.z + .2) + sol * PI * .5 * (1. - N.z) * mix(occ, 1., .3);
    vec3 j = alb * e / PI, ref = reflet(R, sol, r); float so = clamp(pow(nv + occ, 2.) - 1. + occ, 0., 1.);
    vec3 F = F0 + (max(vec3(1. - r), F0) - F0) * fr; j += ref * F * so * (met > .5 ? 1. : .55) + es * s * F * min(ggx(N, V, uSoleil, r), 12.);
    if (vernis > 0.) { float Fv = (.04 + .96 * fr) * vernis; j = j * (1. - Fv) + reflet(R, sol, .06) * Fv * so + es * s * Fv * min(ggx(N, V, uSoleil, .16), 30.); }
    j += feu; float dist = length(uOeil - vP); if (uPiste > .5) j = mix(j, horizon(-V), 1. - exp(-dist / 2100.));
    float l = dot(j, vec3(.2126, .7152, .0722)); j = max(l + (j - l) * 1.15, 0.); c += j * (1. - uNuit);
  }
  if (uNuit > 0.) {
    vec3 L = normalize(vec3(.35, -.75, .5)), lu = vec3(.62, .78, 1.) * .42; float nl = max(dot(N, L), 0.);
    vec3 e = lu * nl + vec3(.010, .02, .05) * PI * mix(occ, 1., .4) + vec3(.02, .032, .06) * PI * .5 * (1. - N.z) * occ;
    float Fv = (.04 + .96 * fr) * max(vernis, .5); vec3 j = alb * e / PI + mix(vec3(.012, .02, .045), vec3(.008, .016, .04), clamp(R.z, 0., 1.)) * Fv * occ + lu * Fv * min(ggx(N, V, L, .2), 20.);
    c += (j * 5.3 + feu * 4.) * uNuit;
  }
  if (uMiroir > .5) { o = vec4(sqrt(clamp(c / 4., 0., 1.)), 1.); return; }
  vec4 v = brouillard(); o = sortie(mix(c, v.rgb, clamp(v.a * 1.25 - .25, 0., 1.)));
}`;

export const pisteV = `#version 300 es
in vec2 p; uniform mat4 uVP; out vec3 vP; void main(){ vP = vec3(p, 0.); gl_Position = uVP * vec4(vP, 1.); }`;
export const pisteF = commun + ombre + `
in vec3 vP; out vec4 o; uniform sampler2D uReflet; uniform vec3 uAvion;
float bande(float x, float a, float b, float w){ return clamp((x - a) / w + .5, 0., 1.) * clamp((b - x) / w + .5, 0., 1.); }
void main(){
  vec3 D = vP - uOeil; float dist = length(D); D /= dist; vec3 V = -D; vec2 q = vP.xy; float ax = abs(q.x);
  float wx = max(fwidth(q.x), 1e-4), wy = max(fwidth(q.y), 1e-4);
  float piste = clamp((2.6 - ax) / max(wx, .012) + .5, 0., 1.), yy = q.y / 5., f = fract(yy);
  float tiret = mix(bande(f, .0, .6, wy / 5.), .6, clamp(wy / 2.5 - .4, 0., 1.));
  float peint = max(bande(ax, 2.16, 2.25, wx), bande(q.x, -.045, .045, wx) * tiret);
  float g1 = n1(uGrain, q / 1.9), g2 = n1(uGrain, q / .37), g3 = n1(uGrain, q / 23.), n = n1(uNuages, q / 7.3) * .55 + n1(uGrain, q / 9.1) * .45;
  // bitume : granulats, joints, traces de pneus dans l'axe
  vec3 bit = mix(vec3(.012, .012, .013), vec3(.035, .035, .037), clamp(.5 + .22 * g2 + .14 * g1, 0., 1.));
  bit *= 1. - .35 * exp(-pow((ax - .42) / .16, 2.)) * clamp(.7 + .3 * n1(uGrain, vec2(q.x / .8, q.y / 60.)), 0., 1.);
  float usure = clamp(.93 + .10 * g1, .55, 1.);
  vec3 col = mix(bit, vec3(.62, .62, .6), peint * usure);
  float ch = n1(uNuages, q / 260.), ch2 = n1(uNuages, q.yx / 95. + .3);
  vec3 her = mix(vec3(.02, .028, .010), vec3(.05, .062, .024), clamp(.5 + .16 * g1 + .16 * g3 + .22 * g2 + .14 * n1(uGrain, q.yx / .13), 0., 1.));
  her = mix(her, mix(vec3(.024, .034, .018), vec3(.062, .054, .032), smoothstep(-.9, 1.1, ch + ch2 * .5)), .75 * smoothstep(12., 20., ax));
  her *= uDepart > .5 ? vec3(1.5, 1.5, 1.1) : vec3(2.2, 2.1, 1.6);
  vec3 alb = mix(her, col, piste);
  float mouille = mix(uDepart > .5 ? .06 : .40, uDepart > .5 ? .42 : .50, smoothstep(-.75, .75, n)); float r = mix(.95, mouille, piste);
  // la surface de l'eau ondule à peine
  vec2 e = vec2(1. / 512., 0.); vec2 u = q / 1.3; float pres = 1. / (1. + dist * .12);
  vec3 N = normalize(vec3(-(vec2(texture(uGrain, u + e).r - texture(uGrain, u - e).r, texture(uGrain, u + e.yx).r - texture(uGrain, u - e.yx).r)) * mix(.10, .9, r) * pres, 1.));
  vec3 es = uSoleilE * uExpo; float s = ombreSol(vP), h = max(uAvion.z - .185, 0.);
  vec2 da = (q - uAvion.xy) / vec2(.62, 1.7); float occ = 1. - .62 * exp(-dot(da, da)) / (1. + h * 2.5);
  vec3 c = alb * (es * max(N.z * uSoleil.z, 0.) * s + eclairCiel(N) * occ) / PI;
  // l'herbe à contre-jour laisse passer un peu de lumière
  c += her * es * s * (1. - piste) * .055 * pow(max(dot(normalize(D.xy), uCapS), 0.), 3.) * clamp(.8 + .25 * g1 + .25 * g3, .2, 2.);
  if (piste > 0.) {
    vec3 R = reflect(D, N); R.z = abs(R.z); float nv = max(dot(N, V), .0), F = (.04 + (max(1. - r, .04) - .04) * pow(1. - nv, 5.)) * piste * mix(.92, .5, smoothstep(.05, .5, r)) * (1. - peint * .35);
    vec3 rc = vec3(0); for (int i = 0; i < 3; i++) rc += lutCiel(normalize(R + vec3(0, 0, float(i) * (.03 + r * .7)))); rc /= 3.;
    vec2 k = nuageHaut(normalize(R + vec3(0, 0, .02))); rc = mix(rc, horizon(R) * 1.1 + .1, k.x * (1. - r));
    vec2 sc = gl_FragCoord.xy / uEcran + N.xy * vec2(.35, .5) * (.10 + r * .8); vec4 m = textureLod(uReflet, sc, r * 7. + .3); // avion et relief vus dans l'eau
    rc = mix(rc, m.rgb / max(m.a, .01) * m.rgb / max(m.a, .01) * 4., m.a);
    float sp = 0.; sp = ggx(N, V, uSoleil, max(r, .10));
    c = c * (1. - F) + rc * F * mix(1., occ, .5) + min(es * s * (.04 + .96 * pow(1. - nv, 5.)) * sp * piste, vec3(uDepart > .5 ? 14. : 3.5));
  }
  c = mix(c, horizon(D) * vec3(.9, .92, .97), 1. - exp(-dist / 2100.)); c += eclat(vec3(D.xy, -D.z)) * .18 * piste * s;
  vec4 v = brouillard(); o = sortie(mix(c, v.rgb, v.a));
}`;

// Points de lumière : étoiles, villages, feux de piste, feux de l'avion
export const pointsV = `#version 300 es
in vec3 p; in vec4 c; uniform mat4 uVP; uniform vec3 uOeil; uniform float uGenre, uEch, uForce, uTemps; uniform vec4 uTaille; out vec4 vC; out float vR;
void main(){
  vec3 w = uGenre < .5 ? uOeil + p * 3000. : p; gl_Position = uVP * vec4(w, 1.); float d = max(gl_Position.w, .001), t = uTaille.x * uEch / d;
  float v = 1.; if (uGenre < .5) { t = 3.2 * uEch * (.7 + c.a * .8); v = clamp(p.z / .25, 0., 1.) * (.82 + .18 * sin(uTemps * (1.5 + c.a * 3.) + p.x * 900.)); }
  float m = uTaille.y * uEch; if (uGenre > .5) { v = t < m ? max(t / m, uTaille.w) : 1.; v *= exp(-d / uTaille.z); t = clamp(t, m, 90. * uEch); }
  gl_PointSize = t; vC = vec4(c.rgb, (uGenre < .5 ? c.a : 1.) * v * uForce); vR = t;
}`;
export const pointsF = `#version 300 es
precision highp float; in vec4 vC; in float vR; uniform float uGenre; out vec4 o;
void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r2 = dot(q, q); if (r2 > 1.) discard; float g = uGenre < .5 ? exp(-r2 * 5.) : exp(-r2 * 22.) + .22 * pow(1. - sqrt(r2), 2.5);
  vec3 c = vC.rgb * vC.a * g; if (uGenre > .5) c += vec3(vC.a * exp(-r2 * 60.) * .8); o = vec4(c, 0.); }`;
