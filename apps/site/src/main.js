// Pages intérieures : menu du téléphone et formulaire. L'accueil a en plus son film (accueil.js).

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
