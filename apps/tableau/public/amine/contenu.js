// Tout le texte du dashboard : leçons, installation, offre, outils, parcours des mails.
window.LECONS = [
  { id: "ia", titre: "C'est quoi une IA ?", temps: "4 min",
    phrase: "Un programme qui a appris à partir d'énormément d'exemples, au lieu de suivre des règles écrites à la main.",
    corps: `<p>Un logiciel classique fait ce que le développeur a écrit : « si le stock passe sous 10, envoie une alerte ». Une IA comme celles qu'on utilise a lu des milliards de phrases. Quand tu lui écris, elle calcule la suite la plus probable, morceau par morceau.</p>
      <p>Elle écrit donc très bien, et elle peut aussi inventer avec aplomb. C'est pour ça qu'un humain relit chaque mail avant l'envoi.</p>
      <h3>Trois mots à ne pas mélanger</h3>
      <dl><dt>Le modèle</dt><dd>Le cerveau entraîné. Qwen et GPT sont des modèles. Seuls de grands laboratoires en fabriquent, car l'entraînement coûte très cher.</dd>
      <dt>L'assistant</dt><dd>Un modèle à qui on donne un rôle, une mémoire et des consignes. Azzedine est un assistant.</dd>
      <dt>L'agent</dt><dd>Un assistant qui a aussi des outils : lire un fichier, chercher sur le web, préparer un mail.</dd></dl>`,
    client: "On ne fabrique pas le modèle. On choisit le bon, on le règle sur votre métier et on construit l'outil autour.",
    quiz: [
      { q: "Azzedine, c'est quoi ?", r: ["Un modèle que j'ai entraîné", "Un assistant qui utilise un modèle existant", "Un site web"], ok: 1, pq: "Je lui ai donné un rôle, une mémoire et des consignes. Le modèle en dessous existait déjà." },
      { q: "L'IA écrit un chiffre sur une entreprise. Tu fais quoi ?", r: ["Je l'envoie, elle sait", "Je vérifie sur le site de l'entreprise", "Je l'arrondis"], ok: 1, pq: "Une IA peut inventer un chiffre crédible. Si tu ne le retrouves pas, il sort du mail." } ] },
  { id: "ollama", titre: "C'est quoi Ollama ?", temps: "4 min",
    phrase: "Un logiciel gratuit qui fait tourner une IA directement sur ton PC, sans passer par Internet.",
    corps: `<p>D'habitude, quand tu parles à une IA, ta question part sur les serveurs d'une entreprise. Avec Ollama, le modèle est téléchargé une fois sur ton disque. Ensuite tout se passe chez toi.</p>
      <div class="deux"><div><h3>IA sur ton PC</h3><ul><li>Gratuite, à part l'électricité</li><li>Rien ne sort de la machine</li><li>Vitesse limitée par ta carte graphique</li></ul></div>
      <div><h3>IA en ligne</h3><ul><li>Se paie à l'usage</li><li>Le texte part chez un hébergeur</li><li>Marche sur n'importe quel PC</li></ul></div></div>
      <h3>Pourquoi la carte graphique compte</h3>
      <p>Le modèle doit tenir en mémoire. Ta RTX 3060 a 12 Go, à confirmer dans le Gestionnaire des tâches, et ton PC a 32 Go de RAM. Le modèle prévu, <code>qwen3.6:35b</code>, pèse environ 24 Go : une partie va dans la carte, le reste dans la RAM.</p>`,
    client: "Vos documents restent chez vous. L'IA tourne sur votre machine, même si Internet est coupé.",
    quiz: [
      { q: "Un cabinet médical ne veut pas que ses documents sortent. On propose…", r: ["IA", "Une IA sur place avec Ollama", "Pas d'IA du tout"], ok: 1, pq: "Avec une IA sur place, les documents restent sur leur machine. C'est notre meilleur argument face aux métiers sensibles." },
      { q: "Ton modèle fait 24 Go et ta carte 12 Go. Il se passe quoi ?", r: ["Rien ne marche", "Le reste va dans la RAM, c'est plus lent", "Le PC chauffe et s'éteint"], ok: 1, pq: "Ollama partage le modèle entre la carte et la RAM." } ] },
  { id: "cle", titre: "Clé API et tokens", temps: "3 min",
    phrase: "Une clé API est un mot de passe qui permet à notre programme d'utiliser le service d'un autre, et de payer ce qu'il consomme.",
    corps: `<p><b>API</b> veut dire que deux logiciels se parlent sans humain au milieu. L'appli du client envoie une question, le service d'IA renvoie la réponse.</p>
      <p>Un <b>token</b> est un petit morceau de mot. Les services d'IA comptent les tokens lus et les tokens écrits, comme un compteur d'eau.</p>
      <pre><code>POST https://openrouter.ai/api/v1/chat/completions
Authorization: Bearer LA_CLE
{ "model": "qwen/qwen4-35b-a3b",
  "messages": [ … ] }</code></pre>
      <p>Une clé qui traîne sur Discord ou WhatsApp peut être utilisée par n'importe qui, à nos frais. Elle se colle dans l'outil, nulle part ailleurs, avec une limite de dépense.</p>`,
    client: "Vous payez l'usage directement au fournisseur, sans marge cachée. La clé est à votre nom et reste côté serveur.",
    quiz: [
      { q: "Je te donne une clé. Où tu la mets ?", r: ["Dans Discord pour la retrouver", "Dans les réglages de l'outil, et c'est tout", "Dans un mail à Youssef"], ok: 1, pq: "Une clé se traite comme un code de carte bancaire." } ] },
  { id: "pwa", titre: "C'est quoi une PWA ?", temps: "3 min",
    phrase: "Un site web qu'on installe sur son téléphone comme une appli, sans passer par l'App Store ni Google Play.",
    corps: `<p>PWA veut dire « Progressive Web App ». Le client ouvre une adresse, choisit « Ajouter à l'écran d'accueil », et il a une icône et un plein écran. Une PWA bien faite peut aussi marcher sans réseau.</p>
      <table><thead><tr><th></th><th>Site</th><th>PWA</th><th>Appli des stores</th></tr></thead><tbody>
      <tr><th>Icône sur le téléphone</th><td>Non</td><td>Oui</td><td>Oui</td></tr>
      <tr><th>Validation par Apple et Google</th><td>Non</td><td>Non</td><td>Oui</td></tr>
      <tr><th>Peut marcher sans réseau</th><td>Rarement</td><td>Oui</td><td>Oui</td></tr>
      <tr><th>Un seul code pour tous les appareils</th><td>Oui</td><td>Oui</td><td>Souvent deux</td></tr></tbody></table>
      <p>Ce qui la rend installable tient dans un petit fichier :</p>
      <pre><code>{ "name": "Stock",
  "display": "standalone",
  "icons": [ { "src": "icone-512.png", "sizes": "512x512" } ] }</code></pre>`,
    client: "Vos équipes ouvrent un lien, l'ajoutent à leur écran d'accueil, et c'est installé. Une mise à jour arrive chez tout le monde en même temps.",
    quiz: [
      { q: "Un commerçant veut un outil de stock sur trois téléphones, vite. On propose…", r: ["Une PWA", "Deux applis, iPhone et Android", "Un fichier Excel"], ok: 0, pq: "Un seul code et aucune attente de validation : la PWA est le chemin le plus court." } ] },
  { id: "github", titre: "Comment marche GitHub ?", temps: "4 min",
    phrase: "L'endroit où on range le code, avec tout l'historique de qui a changé quoi, et quand.",
    corps: `<p>Imagine un dossier partagé où chaque enregistrement garde une photo de l'état d'avant. Si une modification casse quelque chose, on revient en arrière.</p>
      <dl><dt>Dépôt</dt><dd>Le dossier d'un projet. Il peut être public ou privé.</dd>
      <dt>Commit</dt><dd>Une photo du projet, avec un message qui dit ce qui a changé.</dd>
      <dt>Branche</dt><dd>Une copie de travail, pour essayer sans toucher à la version qui marche.</dd>
      <dt>Pull request</dt><dd>« J'ai fini, relis avant qu'on ajoute ça à la version principale. »</dd>
      <dt>GitHub Pages</dt><dd>GitHub affiche un dossier du dépôt comme un site web.</dd></dl>
      <p>Tu n'as pas besoin de compte. Azzedine te donne les documents sur Discord. Il faut juste comprendre ces mots quand un client les emploie.</p>
      <pre><code>git commit -m "Ajoute la page contact"
git push</code></pre>`,
    client: "Tout le code de votre projet est conservé avec son historique, et vous pouvez le récupérer.",
    quiz: [
      { q: "Je te dis « j'ai ouvert une pull request ». Ça veut dire…", r: ["J'ai téléchargé un logiciel", "Je propose une modification à relire", "Le site est en panne"], ok: 1, pq: "La modification existe, mais elle n'est pas encore dans la version principale." } ] },
  { id: "bash", titre: "Les bases du bash", temps: "8 min",
    phrase: "Parler à l'ordinateur en tapant des ordres courts, au lieu de cliquer.",
    corps: `<p>Bash est le langage des terminaux sur Mac et Linux. Sur ton PC Windows, PowerShell comprend aussi la plupart de ces ordres : <code>pwd</code>, <code>ls</code>, <code>cd</code>, <code>cat</code>, <code>mkdir</code>, <code>cp</code>, <code>mv</code>.</p>
      <p>Un ordre a presque toujours la même forme : <b>le verbe, puis sur quoi</b>.</p>
      <pre><code>cd Documents        aller dans le dossier Documents
cat notes.txt       lire le fichier notes.txt</code></pre>
      <p>Entraîne-toi ici. Ce terminal est faux : tu ne peux rien casser. Suis les exercices dans l'ordre.</p>
      <div id="terminal"></div>
      <p><b>Le seul ordre dangereux est <code>rm</code></b>. Dans un vrai terminal, il efface sans passer par la corbeille. Ne colle jamais un ordre trouvé sur Internet sans me demander.</p>`,
    client: "",
    quiz: [
      { q: "Tu es perdu dans les dossiers. Quel ordre te dit où tu es ?", r: ["ls", "pwd", "rm"], ok: 1, pq: "pwd affiche le dossier où tu te trouves. ls montre ce qu'il contient." } ] },
  { id: "vibe", titre: "« Vibe coder » et nous", temps: "3 min",
    phrase: "Un vibe coder fait écrire toute l'appli par une IA, sans relire le code ni le comprendre.",
    corps: `<p>Ça va vite et le résultat peut être joli. Les ennuis arrivent après : une faille de sécurité, une panne que personne ne sait réparer, un code que le client ne peut pas faire reprendre.</p>
      <p>Beaucoup de prospects ont déjà reçu dix mails de ce genre. Ils nous rangent dans la même case tant qu'on ne montre pas la différence.</p>
      <h3>Ce qui nous distingue, sans exagérer</h3>
      <ul><li>Un développeur conçoit, relit et teste chaque projet.</li><li>On parle du problème du client avant de parler de technique.</li><li>On dit qu'on utilise l'IA, et à quel endroit.</li><li>On n'annonce ni faux client, ni faux chiffre, ni années d'expérience inventées.</li></ul>`,
    client: "Oui, on utilise l'IA pour aller plus vite. Un développeur relit et teste tout ce qui part chez vous, et c'est lui que vous appelez en cas de problème.",
    quiz: [
      { q: "« Vous faites ça avec l'IA, non ? » Tu réponds…", r: ["Non, jamais", "Oui, et un développeur relit et teste tout", "Je change de sujet"], ok: 1, pq: "Mentir se voit vite. Dire oui et expliquer la relecture inspire plus confiance." } ] },
];

window.ASSISTANTS = [
  ["Azzedine", "C'est à lui que tu parles sur Discord. Il connaît les documents du projet et répond à tes questions.", "Qwen, sur mon Mac", "Tu lui parles"],
  ["Messaoud", "Mon assistant principal : code, recherche, documents.", "IA", "Je le garde pour moi, il coûte des crédits"],
  ["Sellbird", "Trouve les entreprises, les note et écrit les mails.", "IA", "Il prépare, tu reçois son fichier"],
  ["Prospection", "Reçoit le fichier de Sellbird, répartit et envoie les mails, puis prépare les réponses.", "Qwen, sur ton PC", "Ton outil de tous les jours"],
  ["Jarvis", "Mon assistant vocal.", "Sur mon Mac", "Pour info"],
  ["Lyra et Alpha", "Deux bots qui aident au développement.", "De mon côté", "Pour info"],
];

window.INSTALL = [
  { t: "Vérifier ton PC", d: "Fais Ctrl + Maj + Échap, puis onglet Performance, puis GPU. Lis la ligne « Mémoire GPU dédiée » : la RTX 3060 existe en 12 Go et en 8 Go. Garde aussi 35 Go libres sur le disque.", v: "Tu as lu 12 Go et tu me l'as dit." },
  { t: "Lancer Assistant-Agence.exe", d: "Double-clique. Si Windows affiche « Windows a protégé votre ordinateur », choisis Informations complémentaires, puis Exécuter quand même : c'est normal, le fichier vient de moi et il n'est pas signé. Il installe Ollama, télécharge le modèle (environ 24 Go, lance-le le soir) et crée l'assistant « agence ».", c: "ollama list\nollama run agence", v: "Tu écris bonjour et il répond en français." },
  { t: "Lancer Prospection.exe", d: "Mets-le dans son propre dossier, par exemple Documents\\Prospection, puis double-clique. Une page s'ouvre dans ton navigateur. Laisse la fenêtre noire ouverte, car la fermer arrête l'outil.", c: "http://127.0.0.1:8765", v: "La page s'ouvre." },
  { t: "Tester l'IA", d: "Dans Réglages, partie IA, choisis « Sur ce PC (Ollama) », puis clique sur Tester l'IA. La première réponse est lente, le temps de charger le modèle.", v: "Le test répond." },
  { t: "Brancher les boîtes d'envoi", d: "On le fait tous les deux, en partage d'écran. Une ligne par boîte : l'adresse, puis son mot de passe d'application. Il se tape dans l'outil, jamais dans une conversation.", v: "Chaque boîte t'envoie son mail de test." },
  { t: "Importer le fichier", d: "Quand je te donne le fichier CSV : onglet Trouver, puis Importer un fichier. Les mails arrivent déjà écrits. Ne coche pas « Autoriser l'envoi » avant qu'on en ait parlé.", v: "L'onglet Envoi montre combien de mails sont prêts et la date de fin estimée." },
];

window.OFFRE = [
  { t: "Un site qui sert à quelque chose", signes: ["Le site date, ou il est illisible sur téléphone", "Les clients appellent pour des infos qui devraient être en ligne", "Ils prennent encore commande ou rendez-vous par téléphone"], q: "Quand un client arrive sur votre site, qu'est-ce que vous voulez qu'il fasse ?", outils: "Next.js, Payload" },
  { t: "Une application métier ou une PWA", signes: ["Tout est suivi dans un cahier ou un fichier Excel", "Ils ressaisissent la même chose à deux endroits", "Personne ne sait ce qu'il reste en stock"], q: "Montrez-moi comment vous faites aujourd'hui. Qu'est-ce qui vous fait perdre le plus de temps ?", outils: "Next.js, PWA, InvenTree à essayer pour le stock" },
  { t: "Une IA privée sur leurs documents", signes: ["Des centaines de PDF, contrats ou procédures", "Les nouveaux posent toujours les mêmes questions", "Un métier où les données ne doivent pas sortir"], q: "Quand quelqu'un cherche une information dans vos documents, il demande à qui ?", outils: "AnythingLLM, Ollama, Docling" },
  { t: "Un agent réglé pour eux", signes: ["Beaucoup de mails qui se ressemblent", "Des devis faits à la main, un par un", "Des relances oubliées"], q: "Quelle tâche vous refaites chaque semaine et que vous aimeriez ne plus faire ?", outils: "Nos agents, Activepieces" },
  { t: "La maintenance au mois", signes: ["Un site ou une appli que plus personne ne suit", "Ils ont déjà eu une panne sans savoir qui appeler"], q: "Si votre site tombe un samedi, qui le voit et qui le répare ?", outils: "Uptime Kuma, Umami, Coolify" },
];

window.OUTILS = [
  ["AnythingLLM", "Un assistant qui répond à partir des documents du client. Se branche sur Ollama.", "vendre", "Licence MIT. C'est la première démo que je veux monter."],
  ["Ollama", "Fait tourner un modèle d'IA sur place.", "vendre", "Licence MIT. La licence de chaque modèle se lit à part."],
  ["Activepieces", "Relie des logiciels entre eux : un mail arrive, une ligne se crée, une alerte part.", "vendre", "MIT, sauf ses dossiers entreprise."],
  ["Docling", "Lit les PDF et les factures et en sort du texte propre.", "vendre", "Licence MIT. S'intègre dans nos applis."],
  ["Next.js, shadcn/ui, Payload", "La base de nos sites et de nos applis.", "vendre", "Licence MIT."],
  ["InvenTree", "Gestion de stock toute faite.", "tester", "Pensé pour des pièces détachées. Peut-être trop lourd pour un petit commerce."],
  ["OpenClaw", "Un assistant qui agit tout seul sur l'ordinateur. Avant, il s'appelait Moltbot.", "tester", "Il a accès à toute la machine et a connu des problèmes de sécurité. Démo sur un PC de rechange, jamais avec des données de client."],
  ["Inferway", "Une seule clé pour utiliser beaucoup de modèles en ligne.", "tester", "Pour des essais. Ses conditions restreignent les messages non sollicités, donc ni prospection ni données de client."],
  ["n8n", "Automatisations, comme Activepieces, en plus connu.", "limite", "On peut facturer les automatisations. On ne peut pas revendre l'outil sous notre marque."],
  ["Umami, Uptime Kuma, Coolify", "Compter les visites, surveiller les pannes, héberger les applis.", "vendre", "C'est la base du contrat de maintenance."],
];

// n : numéro, t : titre, d : explication, lit / sort : entrée et sortie, code : extrait
window.PARCOURS = {
  gauche: { nom: "Sellbird", lieu: "sur mon Mac", noeuds: [
    { t: "Trouver des entreprises", code: "sellbird discover", lit: "Des annuaires et des sites publics, ville par ville", sort: "Une fiche par entreprise", d: "Il cherche dans toute l'Irlande, dans les villes et les métiers que j'ai choisis." },
    { t: "Repérer un vrai besoin", code: "signals_json = [\n  \"site ancien\",\n  \"pas de commande en ligne\"\n]", lit: "Le site de l'entreprise", sort: "Des signaux : ce qui montre qu'elle a besoin de nous", d: "Pas de signal, pas de mail. C'est ce qui évite d'écrire à tout le monde. Les deux signaux affichés sont des exemples." },
    { t: "Trouver la bonne personne", code: "email_status = \"verified\"", lit: "Les noms et adresses professionnelles publiés", sort: "Une personne, sa fonction, une adresse vérifiée ou non", d: "L'adresse est marquée vérifiée, risquée ou devinée. Une adresse devinée ne partira pas." },
    { t: "Donner une note", code: "min_write_score: 60", lit: "Les signaux et la fonction de la personne", sort: "Une note sur 100", d: "Sous 60, Sellbird n'écrit pas de mail. Tout ce que tu recevras est donc au-dessus." },
    { t: "Écrire le mail et la relance", code: "status = 'pending_review'", lit: "La fiche, les signaux, notre présentation", sort: "Un mail et sa relance, à relire", d: "Signé « Amine, Tramontana ». Il reste en attente tant que personne ne l'a relu." },
    { t: "Sortir le fichier", code: "python export_prospection.py", lit: "Les mails en attente ou approuvés", sort: "Le fichier CSV, et la liste « ne jamais écrire »", d: "Les adresses qui ont dit stop sont retirées avant même la sortie du fichier." },
  ]},
  centre: { t: "Le fichier", nom: "prospects-2026-12-23.csv", code: "entreprise;pays;contact;email_status;score;statut\nExemple Ltd;IE;Jane Doe;verified;78;approved", d: "Un simple tableau, qu'Excel sait ouvrir. Je te le donne de la main à la main. Il contient des données personnelles : il ne va ni sur GitHub, ni sur Discord. La ligne affichée est inventée." },
  droite: { nom: "Prospection.exe", lieu: "sur ton PC", noeuds: [
    { t: "Importer", code: "ImporterCSV(fichier, \"IE\")", lit: "Le fichier CSV", sort: "Une fiche par prospect, le mail gardé tel quel", d: "Un même mail n'entre jamais deux fois, et une personne déjà contactée n'est jamais recontactée." },
    { t: "Bloquer les adresses douteuses", code: "case \"guess\":   return \"devine\"\ncase \"invalid\": return \"invalide\"", lit: "Le statut de chaque adresse", sort: "Les adresses devinées ou fausses sont mises de côté", d: "Trop d'adresses fausses, et nos boîtes finissent en spam." },
    { t: "Relire et approuver", code: "if p.Statut != StApprouve {\n  continue\n}", lit: "Toi, tu lis", sort: "Approuvé, corrigé ou rejeté", d: "C'est là que j'ai le plus besoin de toi. Un mail qui sonne faux ne part pas." },
    { t: "Répartir entre les boîtes", code: "envois[b] < envois[best]\n  → best = b", lit: "Le nombre de mails déjà partis de chaque boîte", sort: "La boîte la moins utilisée du jour", d: "C'est le bot répartiteur. La relance part toujours de la même boîte que le premier mail. L'extrait est simplifié." },
    { t: "Envoyer doucement", verrou: true, code: "h >= HeureDebut && h < HeureFin", lit: "Les mails approuvés", sort: "Un mail, une pause, le suivant", d: "En semaine, aux heures de bureau irlandaises, avec une limite par boîte et par jour. Coupé pour l'instant : rien ne part tant que je ne t'ai pas donné le feu vert." },
    { t: "Lire les réponses", code: "\"STOP\" → ne jamais écrire\nréponse → brouillon Qwen", lit: "Les boîtes de réception", sort: "Un brouillon de réponse à relire", d: "Un « stop » est définitif. Pour le reste, Qwen propose une réponse et c'est toi qui l'envoies." },
  ]},
};

window.MISSIONS = [
  ["Fixer le premier rendez-vous client", "C'est le plus important. Propose deux créneaux, et demande-leur de te montrer comment ils font aujourd'hui. Le prix, on en parle après."],
  ["Faire les 7 leçons", "Compte une demi-heure. Tu peux t'arrêter et reprendre quand tu veux."],
  ["Installer l'IA et l'outil de prospection", "Six étapes, dans « Installation ». Lance le téléchargement le soir, il est gros."],
  ["Brancher les boîtes mail avec moi", "En partage d'écran, on le fait ensemble."],
  ["Importer le fichier et relire les mails", "Je te donne le fichier, toi tu lis. Si un mail sonne faux, tu le jettes. On n'envoie rien avant d'en avoir parlé."],
];

window.DOCUMENTS = [
  ["missions-amine.pdf", "Tes missions en détail", "Écrites le 23 au matin. Si elles disent autre chose que ce dashboard, c'est le dashboard qui a raison.", "PDF, 3 pages"],
  ["outils.pdf", "Les outils à vendre et à tester", "La page « Les outils », à imprimer ou à envoyer.", "PDF"],
  ["guide-prospection.html", "Le guide de prospection", "Comment écrire à un prospect, et les questions à poser en rendez-vous.", "Page web"],
  ["presentation-agence.pdf", "La présentation de l'agence", "Le vocabulaire, l'offre et l'équipe.", "PDF, 15 pages"],
];
