// Les scènes suivent le défilement : le jour baisse, l'avion se pose, puis redécolle.
import { peindre, borne, mix, doux } from "./scene.mjs";

const racine = document.documentElement;
const anime = racine.classList.contains("anime");
let rafale = 0;

// État du décor pour chaque scène. p = avancement de 0 à 1, t = secondes.
const etats = {
  heros(p, t, w, h) {
    const etroit = w < 900, L = etroit ? w * 0.5 : w * 0.2;
    return {
      t, nuit: p * 0.1, pan: p * 0.7, horizon: 0.93, soleil: { x: etroit ? 0.8 : 0.68, y: mix(etroit ? 0.62 : 0.56, 0.7, p) },
      vent: 0.8 + 0.06 * Math.sin(t / 2.3) + rafale * 0.2,
      manche: etroit ? { x: 0.14, y: 0.72, k: Math.min(w * 1.02, 660) } : { x: 0.52, y: 0.255, k: Math.max(w * 0.57, 560) },
      avion: p > 0.02 && p < 0.99 ? { x: mix(-L * 0.6, w + L * 0.6, p), y: h * mix(0.6, 0.72, p), L, angle: 0.05, train: doux((p - 0.4) * 3) } : null,
    };
  },
  titre: (p, t, w) => ({
    t, nuit: 0, pan: p * 0.5 + 0.35, horizon: 0.95, soleil: { x: w < 900 ? 0.86 : 0.58, y: 0.62 }, vent: 0.8 + 0.06 * Math.sin(t / 2.3) + rafale * 0.2,
    manche: w < 900 ? { x: 0.2, y: 0.76, k: Math.min(w * 0.9, 480) } : { x: 0.7, y: 0.32, k: Math.max(460, w * 0.34) },
  }),
  vol(p, t, w, h) {
    const etroit = w < 900, L = etroit ? w * 0.62 : Math.min(w * 0.36, 620), horizon = 0.84;
    const sol = h * (horizon + 0.075) - 0.145 * L, pose = 0.8;
    const d = borne(p / pose), roule = borne((p - pose) / (1 - pose));
    const pan = 2.6 * d + 0.5 * (1 - (1 - roule) ** 2);
    const fin = 3.1 - pan; // ce qu'il reste à parcourir avant l'arrêt
    const arrondi = Math.exp(-(((p - pose) / 0.05) ** 2));
    return {
      t, horizon, piste: true, pan, nuit: doux(p / 0.92), feux: doux((p - 0.42) / 0.3),
      soleil: { x: etroit ? 0.74 : 0.8, y: mix(0.24, 0.98, borne(p / 0.7)) },
      tour: 0.8 + fin * 0.9, vent: 0.72,
      manche: etroit ? null : { x: 0.385 + fin * 0.9, y: 0.62, k: h * 0.24 },
      avion: { x: w * (etroit ? mix(0.3, 0.44, d) : mix(0.6, 0.66, d) - roule * 0.02), y: d < 1 ? mix(h * (etroit ? 0.5 : 0.2), sol, d ** 1.25) : sol, L, angle: d < 1 ? mix(0.055, -0.07, arrondi) : -0.07 * arrondi, train: doux((p - 0.3) / 0.2), phare: doux((p - 0.45) / 0.15) * (1 - roule * 0.5) },
    };
  },
  envol(p, t, w, h) {
    const etroit = w < 900, L = etroit ? w * 0.6 : Math.min(w * 0.36, 620), horizon = 0.84;
    const sol = h * (horizon + 0.075) - 0.145 * L;
    const q = borne((p - 0.12) / 0.88), a = q * q, monte = borne((q - 0.5) / 0.5);
    return {
      t, nuit: 1, horizon, piste: true, pan: 1.2 + a * 0.25, feux: 1, tour: etroit ? 0.55 : 0.7, vent: 0.82 + 0.05 * Math.sin(t / 2) + rafale * 0.15,
      manche: { x: etroit ? 0.08 : 0.06, y: 0.62, k: Math.min(h * 0.3, w * 0.5) },
      avion: { x: L * 0.62 + w * 0.98 * a, y: sol - monte ** 1.4 * h * 0.62, L, angle: -0.24 * doux((q - 0.42) / 0.22), train: 1 - doux((q - 0.66) / 0.18), phare: 1 },
    };
  },
};
// Sans animation : une image représentative par scène.
const fixes = { heros: 0, titre: 0, vol: 0.62, envol: 0.62 };

const scenes = [...document.querySelectorAll("[data-scene]")].map((el) => {
  const toile = el.querySelector("canvas");
  return { el, nom: el.dataset.scene, toile, ctx: toile.getContext("2d"), p: null, visible: false, w: 0, h: 0, etapes: [...el.querySelectorAll(".etapes li")], feux: [...el.querySelectorAll(".feux i")], texte: el.querySelector(".texte") };
});

function mesurer(s) {
  const w = s.toile.clientWidth, h = s.toile.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  s.w = w; s.h = h;
  s.toile.width = w * d; s.toile.height = h * d;
  s.ctx.setTransform(d, 0, 0, d, 0, 0);
}
function avancement(s) {
  const r = s.el.getBoundingClientRect(), H = innerHeight;
  if (s.nom === "titre") return borne(-r.top / r.height);
  if (r.height > H * 1.3) return borne(-r.top / (r.height - H)); // scène épinglée
  return borne((H * 0.75 - r.top) / (H * 0.9)); // petite scène en bas de page
}
function dessiner(s, t) {
  peindre(s.ctx, s.w, s.h, etats[s.nom](s.p, t, s.w, s.h));
  if (!anime) return;
  if (s.nom === "heros") s.texte.style.transform = `translateY(${-s.p * s.h * 0.55}px)`;
  if (s.etapes.length) {
    const n = Math.min(4, Math.floor(s.p * 5));
    s.etapes.forEach((li, i) => { li.classList.toggle("ici", i === n); li.classList.toggle("passee", i < n); });
    s.feux.forEach((f, i) => f.classList.toggle("allume", i <= n));
  }
}

const tailles = new ResizeObserver((es) => {
  for (const e of es) {
    const s = scenes.find((x) => x.toile === e.target);
    mesurer(s);
    s.p ??= anime ? avancement(s) : fixes[s.nom];
    dessiner(s, 0.6);
  }
});
scenes.forEach((s) => tailles.observe(s.toile));

if (anime) {
  let avant = 0, boucle = 0;
  const image = (ms) => {
    const dt = Math.min(0.05, (ms - avant) / 1000);
    avant = ms; rafale *= 1 - dt * 0.9;
    for (const s of scenes) if (s.visible && s.w) {
      const but = avancement(s);
      s.p = Math.abs(but - s.p) < 0.0004 ? but : s.p + (but - s.p) * (1 - Math.exp(-dt * 8));
      dessiner(s, ms / 1000);
    }
    boucle = requestAnimationFrame(image);
  };
  const vue = new IntersectionObserver((es) => {
    for (const e of es) {
      const s = scenes.find((x) => x.el === e.target);
      if (e.isIntersecting && !s.visible) s.p = avancement(s);
      s.visible = e.isIntersecting;
    }
    const marche = scenes.some((s) => s.visible);
    if (marche && !boucle) { avant = performance.now(); boucle = requestAnimationFrame(image); }
    if (!marche) { cancelAnimationFrame(boucle); boucle = 0; }
  });
  scenes.forEach((s) => vue.observe(s.el));
  addEventListener("pointermove", (e) => { rafale = Math.min(1, rafale + (Math.abs(e.movementX) + Math.abs(e.movementY)) / 500); }, { passive: true });
}

// Menu du téléphone : se ferme après un choix ou avec Échap.
const menu = document.querySelector(".menu");
menu?.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu?.open) { menu.open = false; menu.querySelector("summary").focus(); } });

// Le formulaire ouvre un mail déjà rempli : rien ne passe par un serveur.
document.getElementById("contact")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, d = new FormData(f), retour = document.getElementById("retour");
  if (!f.dataset.mail) { retour.textContent = "Ce site est un aperçu : notre adresse mail n'est pas encore ouverte, et rien n'a été envoyé."; return; }
  const corps = [d.get("message"), "", d.get("nom"), d.get("societe"), d.get("mail"), d.get("tel")].filter((x) => x !== null && x !== undefined).join("\n");
  location.href = `mailto:${f.dataset.mail}?subject=${encodeURIComponent("Projet de " + d.get("nom"))}&body=${encodeURIComponent(corps)}`;
  retour.textContent = "Votre messagerie s'ouvre avec le message prêt à partir.";
});
