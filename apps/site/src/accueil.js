// L'accueil : relie le défilement au vol en 3D, et s'occupe du chargement.
const racine = document.documentElement, anime = racine.classList.contains("anime");
const escales = [...document.querySelectorAll(".escale")];
const route = document.querySelector(".route"), liens = [...route.querySelectorAll("a")];
const etapes = [...document.querySelectorAll(".etapes li")], feux = [...document.querySelectorAll(".feux i")];
const billet = document.querySelector(".billet"), ecran = document.querySelector(".embarquement");
const mots = document.querySelector(".depart .mots"), trace = document.querySelector(".constellation");
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Où en est-on ? 0 à 1 dans la première partie, 1 à 2 dans la deuxième, etc.
let haut = [];
function mesurer() { haut = escales.map((e) => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.height]; }); }
function position() {
  let i = haut.length - 1; while (i > 0 && scrollY < haut[i][0]) i--;
  const [y, h] = haut[i], fin = i === haut.length - 1;
  return i + borne((scrollY - y) / (fin ? Math.max(1, h - innerHeight) : h));
}
function habiller(f) {
  const n = Math.floor(Math.min(f + 0.04, 6.999));
  liens.forEach((a, i) => { a.classList.toggle("passee", i <= n); i === n ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current"); });
  route.style.setProperty("--ou", (Math.min(f, 6) / 6) * 100);
  route.classList.toggle("loin", scrollY + innerHeight > haut[6][0] + haut[6][1] + 30);
  if (!anime) return;
  const m = borne((f - 4) / 0.8), k = Math.min(4, Math.floor(m * 5));
  etapes.forEach((li, i) => { li.classList.toggle("ici", i === k); li.classList.toggle("passee", i < k); });
  feux.forEach((x, i) => x.classList.toggle("allume", i <= k));
  const s = borne((f - 0.06) / 0.15); mots.style.opacity = 1 - s; mots.style.transform = `translateY(${-s * 90}px)`; mots.inert = s > 0.9;
  trace.style.setProperty("--trace", borne((f - 1.95) / 0.75));
}

const charge = (x) => billet.style.setProperty("--charge", x);
async function dechirer() {
  if (ecran.classList.contains("fini")) return;
  const corps = billet.querySelector(".corps"), souche = billet.querySelector(".souche"), etroit = innerWidth <= 560;
  charge(1); await pause(320);
  billet.classList.add("dechire");
  const o = { fill: "forwards", easing: "cubic-bezier(.5,0,.3,1)" };
  // la déchirure part du haut, puis les deux morceaux s'envolent
  await souche.animate(etroit ? [{ transform: "none" }, { transform: "rotate(5deg) translateY(8px)" }] : [{ transform: "none" }, { transform: "rotate(3deg)", offset: 0.35 }, { transform: "rotate(4deg)", offset: 0.55 }, { transform: "rotate(11deg) translate(10px,2px)" }], { ...o, duration: 520 }).finished;
  souche.animate([{}, { transform: "translate(40vw,110vh) rotate(64deg)" }], { ...o, duration: 900, easing: "cubic-bezier(.4,0,1,.7)" });
  corps.animate([{ transform: "none" }, { transform: "translate(-30vw,-110vh) rotate(-24deg)" }], { ...o, duration: 900, easing: "cubic-bezier(.5,0,.9,.6)" });
  ecran.style.pointerEvents = "none";
  ecran.animate([{ backgroundColor: "#74c5ff" }, { backgroundColor: "#74c5ff00" }], { ...o, duration: 700 });
  setTimeout(() => ecran.classList.add("fini"), 950);
}

async function lancer() {
  mesurer(); habiller(position());
  const debut = performance.now();
  if (anime) { charge(0.25); racine.style.overflow = "hidden"; }
  let vol = null;
  try {
    const { creerVol } = await import("./vol.mjs");
    charge(0.6);
    await Promise.race([document.fonts.load("800 40px Archivo"), pause(1500)]);
    vol = creerVol(document.getElementById("vol"));
  } catch (e) { console.warn("Décor 3D indisponible :", e.message); } // le dégradé de fond reste en place

  let f = position(), entree = anime && f < 0.3 ? 1 : 0, elan = 0, sx = 0, sy = 0, bx = 0, by = 0, avant = 0, fige = -1;
  const dessine = (t) => { const n = vol.dessiner({ f, t, elan, sourisX: sx, sourisY: sy, entree: entree ** 2 }); racine.classList.toggle("nuit-3d", n > 0.7); };
  const redimensionner = () => {
    mesurer();
    const c = document.querySelector(".ciel-fixe"); vol?.taille(c.clientWidth, c.clientHeight);
    if (!anime) { fige = -1; suivre(); }
  };
  // Animations réduites : une image fixe par partie.
  function suivre() { const p = position(); habiller(p); const i = Math.floor(Math.min(p, 6.99)); if (vol && i !== fige) { fige = i; f = i + (i ? 0.3 : 0); dessine(1); } }
  redimensionner();
  new ResizeObserver(() => { mesurer(); }).observe(document.querySelector("main"));
  addEventListener("resize", redimensionner);
  if (!anime) { addEventListener("scroll", suivre, { passive: true }); return; }

  if (vol) dessine(0);
  charge(0.9);
  let ouvert = false, lent = 0;
  const image = (ms) => {
    requestAnimationFrame(image);
    const dt = Math.min(0.05, (ms - avant) / 1000); avant = ms;
    const but = position(), pas = (but - f) * (1 - Math.exp(-dt * 5));
    // un saut par le menu ne traverse pas tout le vol au ralenti
    f = Math.abs(but - f) > 1.6 ? but - Math.sign(but - f) * 0.5 : f + pas;
    elan += (pas / Math.max(dt, 0.008) - elan) * 0.08; sx += (bx - sx) * 0.04; sy += (by - sy) * 0.04;
    if (ouvert) entree = Math.max(0, entree - dt / 2.2);
    habiller(f);
    if (vol && scrollY < haut[6][0] + haut[6][1]) dessine(ms / 1000);
    // machine lente : on dessine moins de points plutôt que de saccader
    if (ouvert && dt > 0.026) { if (++lent === 45) vol?.alleger(); } else if (lent < 45) lent = Math.max(0, lent - 0.5);
  };
  requestAnimationFrame(image);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { bx = (e.clientX / innerWidth) * 2 - 1; by = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  await Promise.race([pause(Math.max(0, 1300 - (performance.now() - debut))), new Promise((r) => ecran.addEventListener("click", r, { once: true }))]);
  ouvert = true; racine.style.overflow = "";
  await dechirer();
}
lancer();
