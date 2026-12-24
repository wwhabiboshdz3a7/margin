// Les 20 directions artistiques. Chaque aperçu est du vrai HTML : tout est en em, et 1em = 1 % de la largeur du cadre.
const T = "Des sites, des applis et de l'IA faits pour votre métier.", S = "Trois frères à Toulouse. On conçoit, on construit et on reste joignables.", B = "Parler de votre projet";
const M = ["Sites", "Applications", "IA sur mesure"];
const menu = `<nav>${M.map((m) => `<span>${m}</span>`).join("")}<span>Contact</span></nav>`, tete = `<div class="h"><strong>Tramontana</strong>${menu}</div>`;
const btn = `<span class="b">${B}</span>`;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const points = () => { let o = ""; for (let y = 0; y < 34; y++) for (let x = 0; x < 48; x++) { const v = Math.sin(x * 0.17 + Math.sin(y * 0.2) * 1.4) * 0.5 + Math.sin((x + y) * 0.11) * 0.5, r = Math.max(0, 0.62 * (v * 0.55 + 0.42 + (x - 20) / 60)); if (r > 0.06) o += `<circle cx="${x}" cy="${y + (x % 2) / 2}" r="${Math.min(r, 0.72).toFixed(2)}"/>`; } return o; };
const DA = [
  ["manche", "Manche à air", "Celle du site en ce moment. L'objet qui rend le vent visible, dans un ciel dégagé.", 0, () => tete + `<h3>${T}</h3><p>${S}</p>${btn}<div class="i">${mancheSVG({ t: 0.6, vent: 0.88 })}</div>`],
  ["eclipse", "Éclipse", "Celle du dashboard, en attendant ton choix. Un disque blanc sur du noir. Le texte s'inverse en passant dessus.", 1, () => `<i></i>` + tete + `<h3>${T}</h3><p>${S}</p>${btn}`],
  ["trame", "Trame", "Une rafale imprimée en points, comme une photo de journal agrandie.", 1, () => `<svg viewBox="0 0 48 34" preserveAspectRatio="xMaxYMid slice">${points()}</svg>` + tete + `<div class="c"><h3>${T}</h3><p>${S}</p>${btn}</div>`],
  ["affiche", "Affiche", "Le nom prend toute la page. Le reste tient dans une ligne.", 1, () => `<b class="n">TRAMON<br>TANA</b><div class="l"><h3>${T}</h3><p>${S}</p>${btn}</div>`],
  ["phare", "Phare", "Un faisceau qui balaie la nuit et éclaire ce qu'on dit.", 1, () => `<i></i><u></u>` + tete + `<h3>${T}</h3><p>${S}</p>${btn}`],
  ["damier", "Damier", "Un plateau noir et blanc. Chaque case a une fonction.", 1, () => `<div class="k n"><strong>Tramontana</strong></div><div class="k t"><h3>${T}</h3></div><div class="k n"><span>${M[0]}</span></div><div class="k"><span>${M[1]}</span></div><div class="k n"><span>${M[2]}</span></div><div class="k"><p>${S}</p></div><div class="k v">${B}</div>`],
  ["brevet", "Brevet", "Le dessin technique d'une invention, avec ses repères numérotés.", 1, () => tete + `<svg viewBox="0 0 520 330"><g fill="none" stroke="#111" stroke-width="1.6"><path d="M70 30V320M58 320H82M70 70l54-38M70 98l54 38M124 32l78 12v80l-78 12zM202 44l78 12v56l-78 12M280 56l78 11v34l-78 11M358 67l62 8v18l-62 8"/><ellipse cx="124" cy="84" rx="15" ry="52"/><path d="M137 44l60 74M150 40l48 60M168 42l31 38M137 70l42 52M137 96l22 30M290 60l40 42M306 62l34 38M322 64l28 30" stroke-width=".7"/><path d="M162 126l26 74M320 104l30 82M70 220l44 20M404 90l44 60M124 14h296M124 8v12M420 8v12" stroke-width=".8"/></g><g font-size="17" fill="#111"><text x="184" y="218">1</text><text x="348" y="204">2</text><text x="120" y="248">3</text><text x="452" y="164">4</text></g></svg><div class="c"><h3>${T}</h3><p>${S}</p>${btn}</div><ol><li>Sites</li><li>Applications</li><li>IA sur mesure</li><li>Suivi au mois</li></ol>`],
  ["etiquette", "Étiquette", "Tout est écrit dessus, comme au dos d'un paquet. Rien à cacher.", 1, () => `<div class="p"><b>Tramontana</b><small>Agence de Toulouse</small></div><div class="e"><h3>Ce qu'il y a dedans</h3><dl><dt>Sites</dt><dd>conçus et codés</dd><dt>Applications</dt><dd>web, téléphone, bureau</dd><dt>IA sur mesure</dt><dd>chez vous ou en ligne</dd><dt>Relecture humaine</dt><dd>100 %</dd></dl><p>${S}</p></div><h4>${T}</h4>${btn}`],
  ["suisse", "Suisse", "Rouge plein, grille stricte, une seule police. L'école de Zurich.", 1, () => tete + `<h3>${T}</h3><div class="q"><p>${S}</p>${btn}</div><i></i>`],
  ["signal", "Signalétique", "Les panneaux d'un aéroport. On sait tout de suite où aller.", 1, () => `<div class="r"><b>T</b><strong>Tramontana</strong></div>${M.map((m, i) => `<div class="r"><b>${i + 1}</b><span>${m}</span><em>→</em></div>`).join("")}<div class="z"><h3>${T}</h3>${btn}</div>`],
  ["piste", "Piste", "Vue du ciel d'une piste d'envol. Un clin d'œil à Toulouse.", 1, () => `<div class="s">${serie(8, () => "<i></i>")}</div><b class="n">31</b><div class="ax">${serie(6, () => "<i></i>")}</div>` + tete + `<div class="c"><h3>${T}</h3><p>${S}</p>${btn}</div>`],
  ["fronton", "Fronton", "Le mur de pelote de nos villages : vert, blanc, une ligne.", 1, () => `<div class="m"><strong>TRAMONTANA</strong><h3>${T}</h3></div><div class="g"><p>${S}</p>${btn}</div>`],
  ["garonne", "Garonne", "Les courbes de niveau d'une carte, à l'encre bleue.", 1, () => `<svg viewBox="0 0 1000 625" preserveAspectRatio="none">${serie(30, (i) => { const y = i * 24 - 30; return `<path d="M0 ${y + 40}C180 ${y - 60 + i * 5} 300 ${y + 130 - i * 3} 480 ${y + 30}S760 ${y - 90 + i * 6} 1000 ${y + 50 - i}" stroke-width="${i % 5 ? 1 : 2.6}"/>`; })}</svg>` + tete + `<div class="c"><h3>${T}</h3><p>${S}</p>${btn}</div>`],
  ["vitrail", "Vitrail", "Des morceaux de couleur sertis de noir. Chaque pièce a sa place.", 1, () => `<svg viewBox="0 0 500 625" preserveAspectRatio="xMidYMid slice"><g stroke="#0a0a0a" stroke-width="11" stroke-linejoin="round"><path fill="#1f5fd1" d="M0 0h210l-60 190L0 240z"/><path fill="#ffc21a" d="M210 0h290v120L330 230 150 190z"/><path fill="#0e8a5f" d="M0 240l150-50 60 200L0 470z"/><path fill="#fff" d="M150 190l180 40-120 160z"/><path fill="#e2361d" d="M330 230l170-110v260l-110 40z"/><path fill="#7cc4f5" d="M210 390l120-160 60 190-90 205h-120z"/><path fill="#ffc21a" d="M0 470l210-80-30 235H0z"/><path fill="#1f5fd1" d="M390 420l110-40v245H300z"/></g></svg><div class="c"><strong>Tramontana</strong><h3>${T}</h3><p>${S}</p>${btn}</div>`],
  ["billet", "Billet", "Une carte d'embarquement : départ, arrivée, et la date.", 1, () => `<div class="t"><div class="u"><strong>Tramontana</strong><span>Votre projet</span></div><div class="w"><div><small>De</small><b>IDÉE</b></div><em>→</em><div><small>À</small><b>OUTIL</b></div></div><h3>${T}</h3><p>${S}</p></div><div class="o"><small>Embarquement</small><b>${B}</b><div class="cb">${serie(38, (i) => `<i style="width:${[0.15, 0.3, 0.5, 0.2][(i * 7) % 4]}em"></i>`)}</div></div>`],
  ["cotto", "Cotto", "Brique toulousaine et faïence verte. Déjà proposée.", 0, () => `<div class="m">${tete}<h3>${T}</h3></div><div class="g"><p>${S}</p>${btn}</div>`],
  ["cobalto", "Cobalto", "Bleu cobalt d'un bord à l'autre et italique. Déjà proposée.", 0, () => tete + `<h3>${T}</h3><div class="q"><p>${S}</p>${btn}</div>`],
  ["basalto", "Basalto", "Roche noire et coulée de lave, capitales serrées. Déjà proposée.", 0, () => `<svg viewBox="0 0 400 625" preserveAspectRatio="none"><path d="M210 0L170 120l60 90-90 130 70 90-60 195h250V0z" fill="#f05a28"/></svg>` + tete + `<h3>${T}</h3><p>${S}</p>${btn}`],
  ["norte", "Norte", "La une d'un hebdomadaire économique. Déjà proposée.", 0, () => `<div class="bn"><strong>Tramontana</strong></div>${menu}<div class="col"><h3>${T}</h3><div><p>${S}</p>${btn}</div></div><div class="tr">${M.map((m) => `<div><b>${m}</b></div>`).join("")}</div>`],
  ["arco", "Arco", "Des arches ocre et outremer, au soleil. Déjà proposée.", 0, () => tete + `<h3>${T}</h3><p>${S}</p>${btn}<div class="ar"><i></i><i></i><i></i></div>`],
];
const $ = (s) => document.querySelector(s), grille = $("#grille"), dlg = $("#grand");
let gard = new Set(), filtre = false, cur = 0;
try { gard = new Set(JSON.parse(localStorage.getItem("tramontana-da") || "[]")); } catch {}
const cadre = ([id, , , , f]) => `<div class="cadre"><div class="da da-${id}" aria-hidden="true">${f()}</div></div>`;
grille.innerHTML = DA.map((d, i) => `<article data-i="${i}"><button type="button" class="ouvrir" aria-label="Voir ${d[1]} en grand">${cadre(d)}</button><div class="info"><div><h2>${i + 1}. ${d[1]}</h2><p>${d[2]}</p></div><button type="button" class="garder"></button></div></article>`).join("") + `<p class="vide">Tu n'as encore rien gardé. Reviens sur « Les 20 » et clique sur « Garder ».</p>`;
const liste = () => DA.map((_, i) => i).filter((i) => !filtre || gard.has(DA[i][0]) || (dlg.open && i === cur));
function maj() {
  $("#gardees span").textContent = gard.size;
  $("#toutes").setAttribute("aria-pressed", !filtre); $("#gardees").setAttribute("aria-pressed", filtre);
  document.querySelectorAll("article").forEach((a) => { const g = gard.has(DA[a.dataset.i][0]), b = a.querySelector(".garder"); a.hidden = filtre && !g; b.textContent = g ? "Gardée" : "Garder"; b.setAttribute("aria-pressed", g); });
  $(".vide").hidden = !(filtre && !gard.size); grille.classList.toggle("duel", filtre && gard.size <= 4);
  const g = gard.has(DA[cur][0]); $("#choix").textContent = g ? "Gardée" : "Garder"; $("#choix").setAttribute("aria-pressed", g);
}
const bascule = (i) => { const id = DA[i][0]; gard.has(id) ? gard.delete(id) : gard.add(id); try { localStorage.setItem("tramontana-da", JSON.stringify([...gard])); } catch {} maj(); };
function voir(i) { cur = i; $(".scene").innerHTML = cadre(DA[i]); $("#nom").textContent = `${i + 1}. ${DA[i][1]}`; $("#idee").textContent = DA[i][2]; if (!dlg.open) dlg.showModal(); maj(); }
const pas = (n) => { const l = liste(); voir(l[(l.indexOf(cur) + n + l.length) % l.length]); };
grille.addEventListener("click", (e) => { const a = e.target.closest("article"); if (!a) return; e.target.closest(".garder") ? bascule(+a.dataset.i) : e.target.closest(".ouvrir") && voir(+a.dataset.i); });
$("#toutes").onclick = () => { filtre = false; maj(); }; $("#gardees").onclick = () => { filtre = true; maj(); };
$("#avant").onclick = () => pas(-1); $("#apres").onclick = () => pas(1); $("#fermer").onclick = () => dlg.close(); $("#choix").onclick = () => bascule(cur);
dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") pas(1); if (e.key === "ArrowLeft") pas(-1); });

// Le choix final : une phrase à envoyer à l'équipe. Il reste aussi noté sur cet appareil.
const decision = $("#decision");
let pris = null;
try { pris = localStorage.getItem("tramontana-da-choix"); } catch {}
function montreChoix(suite = "") {
  const i = DA.findIndex((d) => d[0] === pris);
  decision.hidden = i < 0;
  if (i >= 0) decision.textContent = `Ton choix : ${i + 1}. ${DA[i][1]}.${suite}`;
}
$("#prendre").onclick = async () => {
  pris = DA[cur][0];
  try { localStorage.setItem("tramontana-da-choix", pris); } catch {}
  const text = `Je choisis la DA ${cur + 1}, ${DA[cur][1]}.`;
  let suite = "";
  const partage = navigator.share && matchMedia("(pointer:coarse)").matches && await navigator.share({ text }).then(() => true, () => false);
  if (!partage) suite = await navigator.clipboard.writeText(text).then(() => " La phrase est copiée, colle-la dans la discussion.", () => " Écris-le dans la discussion pour le valider.");
  dlg.close(); montreChoix(suite); decision.scrollIntoView({ block: "center" });
};
montreChoix();
maj();
