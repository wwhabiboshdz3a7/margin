// Animation de la manche à air. Bouger la souris (ou faire défiler) lève une rafale.
import { manche } from "./manche.mjs";

const calme = matchMedia("(prefers-reduced-motion: reduce)");
const svgs = [...document.querySelectorAll("svg.manche")].map((el) => ({
  el, visible: false,
  bandes: [...el.querySelectorAll(".m-bande")],
  ombre: el.querySelector(".m-ombre"), reflet: el.querySelector(".m-reflet"), bras: el.querySelector(".m-bras"),
}));

let rafale = 0, t = 0.6, avant = 0, vent = 0.86, boucle = 0;
const souffle = (e) => { rafale = Math.min(1, rafale + (e.type === "scroll" ? 0.05 : (Math.abs(e.movementX) + Math.abs(e.movementY)) / 500)); };
addEventListener("pointermove", souffle, { passive: true });
addEventListener("scroll", souffle, { passive: true });

function image(ms) {
  const dt = Math.min(0.05, (ms - avant) / 1000 || 0);
  avant = ms;
  rafale *= 1 - dt * 0.9;
  const cible = Math.min(1, 0.74 + 0.1 * Math.sin(ms / 2300) + rafale * 0.3);
  vent += (cible - vent) * dt * 2.5;
  t += dt * (0.8 + rafale * 0.9);
  const m = manche(t, vent);
  for (const s of svgs) {
    if (!s.visible) continue;
    s.bandes.forEach((p, i) => p.setAttribute("d", m.bandes[i]));
    s.ombre.setAttribute("d", m.ombre);
    s.reflet.setAttribute("d", m.reflet);
    s.bras.setAttribute("d", m.bras);
  }
  boucle = requestAnimationFrame(image);
}
function reglage() {
  const marche = !calme.matches && svgs.some((s) => s.visible);
  if (marche && !boucle) { avant = performance.now(); boucle = requestAnimationFrame(image); }
  if (!marche && boucle) { cancelAnimationFrame(boucle); boucle = 0; }
}
const vue = new IntersectionObserver((es) => {
  for (const e of es) svgs.find((s) => s.el === e.target).visible = e.isIntersecting;
  reglage();
});
svgs.forEach((s) => vue.observe(s.el));
calme.addEventListener("change", reglage);

// Menu du téléphone : se ferme après un choix ou avec Échap.
const menu = document.querySelector(".menu");
menu?.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu?.open) { menu.open = false; menu.querySelector("summary").focus(); } });

// Dans l'aperçu, le formulaire n'envoie rien.
document.querySelector("form[data-apercu]")?.addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("retour").textContent = "Ceci est un aperçu : le message n'a pas été envoyé.";
});
