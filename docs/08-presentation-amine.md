# Présentation pour Amine : comment marche notre métier

*21 décembre 2026. Écrit par Ibrahim pour Amine, à présenter ensemble. Le but : que tu aies tout le vocabulaire et les idées claires avant de parler à un client. Pas besoin de tout retenir ce soir, tu pourras relire ce document quand tu veux (demande « présentation Amine » à Messaoud ou à Azzedine).*

## 1. Pourquoi cette présentation

Amine, tu vas être celui qui parle aux clients. Tu n'as pas besoin de savoir coder. Par contre, tu dois comprendre ce qu'on vend, les mots qu'un DSI va employer, et savoir répondre sans te faire coincer. Le principe :

- **Toi**, tu ouvres les portes, tu comprends le besoin, tu signes.
- **Moi (Ibrahim)**, je construis : le code, l'IA, les agents, la mise en ligne.
- **Youssef**, il fait le design avec l'IA : l'identité, les maquettes, les écrans.
- Quand une question technique te dépasse, tu dis : « Je note, mon associé technique vous répond sous 24 h. » C'est pro, et personne ne t'en voudra.

## 2. Ce qu'on vend, en clair

| Produit | Ce que c'est | Exemple à donner au client |
|---|---|---|
| **Site** | Des pages web pour présenter une entreprise ou vendre. On ne fait pas de vitrine pas chère, on fait des sites qui rapportent. | Site multilingue avec prise de rendez-vous et espace client |
| **Application web** | Un logiciel qui s'ouvre dans le navigateur (Chrome, Safari) avec des comptes, des données, des actions. | Gestion des stocks, des devis, des plannings |
| **PWA** | Une application web qu'on installe sur le téléphone comme une vraie appli, sans passer par l'App Store ni Google Play. | Appli terrain pour des techniciens |
| **Application bureau** | Un logiciel qu'on installe sur un PC ou un Mac (.exe, .dmg). | Notre propre appli interne |
| **Solution IA** | Un assistant ou un agent qui lit, trie, rédige, répond, à partir des données du client. | Assistant qui répond aux questions sur 2 000 PDF techniques |
| **Maintenance au mois** | On garde l'outil en vie : mises à jour, sécurité, petites évolutions. C'est le revenu qui tombe chaque mois. | 800 à 5 000 € HT par mois selon la taille |

**La phrase à retenir :** on ne vend pas des pages, on vend du temps gagné et de l'argent économisé.

## 3. Le vocabulaire de base

Tu connais déjà une partie de ces mots. L'idée, c'est d'avoir la même définition que moi.

### Le web

- **Front-end** : la partie que l'utilisateur voit et touche (écrans, boutons). « La vitrine du magasin. »
- **Back-end** : la partie cachée qui calcule, stocke et protège. « L'arrière-boutique et la réserve. »
- **Base de données** : là où les informations sont rangées (clients, commandes, stocks).
- **Serveur** : un ordinateur allumé en permanence qui fait tourner le back-end.
- **Hébergement** : louer la place sur un serveur. Nous, on utilise par exemple Netlify pour mettre des pages en ligne.
- **Nom de domaine** : l'adresse du site (agence.fr). On l'achète à l'année chez un registraire (IONOS, OVH…).
- **Cloud** : les serveurs de grands fournisseurs (Amazon, Google, Microsoft, OVH) qu'on loue au lieu d'acheter.
- **Responsive** : le site s'adapte au téléphone, à la tablette et à l'ordinateur.
- **API** : une porte d'entrée pour que deux logiciels se parlent. Exemple : notre appli demande à l'API de la banque le solde d'un compte. « Le guichet entre deux services. »
- **Clé API** : le badge qui ouvre cette porte. Elle est secrète, elle reste sur le serveur, jamais dans l'appli du client.
- **Intégration** : brancher notre outil sur ceux que le client a déjà (ERP, CRM, SAP, SharePoint, Outlook).
- **ERP / CRM** : l'ERP gère l'entreprise (stocks, factures, production), le CRM gère les clients et les ventes (Salesforce, HubSpot).
- **SSO** : se connecter avec le compte de l'entreprise (Microsoft, Google) au lieu d'un nouveau mot de passe. Les grandes boîtes le demandent souvent.
- **RGPD** : la loi européenne sur les données personnelles. Le client veut savoir où sont ses données (réponse type : « hébergées en Europe »).
- **Open source** : un logiciel dont le code est public et qu'on peut réutiliser, selon sa licence.

### Le projet

- **Cahier des charges** : la liste de ce que le client veut. Plus il est clair, moins il y a de disputes.
- **MVP** : la première version utile, avec le strict nécessaire, livrée vite pour tester.
- **POC (preuve de concept)** : une démo qui prouve que l'idée marche, avant de payer le gros projet.
- **Devis / TJM** : le TJM, c'est le taux journalier (le prix d'une journée de travail). Un devis = nombre de jours x TJM, plus les options.
- **Recette** : la phase où le client teste et valide avant la mise en ligne.
- **Mise en production** : quand l'outil passe en vrai, pour les vrais utilisateurs.
- **TMA** : tierce maintenance applicative, le nom « grand compte » de la maintenance au mois.
- **SLA** : l'engagement de délai (« on corrige un bug bloquant en moins de 4 h ouvrées »).

## 4. La PWA, expliquée simplement

Une **PWA** (Progressive Web App, « application web progressive »), c'est un site qui se comporte comme une appli :

- on l'**installe** depuis le navigateur (« Ajouter à l'écran d'accueil »), elle a son icône sur le téléphone ;
- elle s'ouvre **en plein écran**, sans barre d'adresse ;
- elle peut **marcher hors connexion** (elle garde une copie des données) ;
- elle peut envoyer des **notifications** (sur iPhone, une fois installée sur l'écran d'accueil).

**Pourquoi c'est un bon argument de vente :**

- **Un seul code** pour iPhone, Android et ordinateur, donc moins cher qu'une appli iPhone + une appli Android.
- **Pas d'App Store** : pas de validation Apple ou Google à attendre, pas de commission, mise à jour instantanée.
- **Parfait pour les outils internes** (techniciens, commerciaux, entrepôt) : on n'a pas besoin d'être visible dans un store.

**Les limites, à dire honnêtement :** certaines fonctions très poussées du téléphone (Bluetooth avancé, certains capteurs) passent mieux en appli native. Et si le client veut absolument être dans l'App Store pour son image, il faut une appli native ou un emballage spécial.

**Exemple chez nous :** notre appli interne d'agence est une PWA. La même base devient aussi une appli bureau Windows et Mac (avec un outil qui s'appelle Electron).

## 5. GitHub : où vit notre travail

### Git et GitHub

- **Git** est un outil qui garde **l'historique** de chaque fichier. Chaque modification est enregistrée, on peut toujours revenir en arrière. « Un Google Drive avec une machine à remonter le temps. »
- **GitHub** est le site où on range tout ça en ligne et où on travaille à plusieurs.

### Les mots de GitHub

- **Dépôt (repository, « repo »)** : un dossier de projet. Le nôtre s'appelle `margin` : c'est le dépôt de toute l'agence.
- **Commit** : une modification enregistrée, avec un petit message qui dit ce qui a changé.
- **Branche** : une copie de travail à côté de la version officielle. On teste sans rien casser.
- **main** : la branche officielle, la version qui fait foi.
- **Pull request (PR)** : une demande pour faire entrer une branche dans `main`. On relit, puis on **fusionne** (merge).
- **Actions** : des robots de GitHub qui font des tâches tout seuls, par exemple fabriquer le .exe de notre appli à chaque changement.
- **Déploiement** : envoyer la nouvelle version en ligne (chez nous, souvent sur Netlify).

### Comment notre dépôt est rangé

```
docs/      nos documents (présentation, canaux, DA, marché, aides, prospection, offre, et ce document)
clients/   un dossier par client : clients/<nom-client>/<projet>/
tools/     nos outils internes (le bot Azzedine, la page des rapports…)
```

### Ce que je te demande sur GitHub

- **Tu peux tout lire**, c'est fait pour ça. Les documents de `docs/` sont aussi lisibles sur la page des rapports.
- **Ne modifie rien toi-même pour l'instant** : un fichier déplacé peut casser un bot ou une mise en ligne. Si tu veux changer un texte, dis-le-moi ou demande-le à Messaoud / Azzedine.
- **Si tu vois « Claude » dans GitHub** (comme co-auteur des modifications), c'est normal : c'est l'IA avec laquelle je travaille. J'ai l'abonnement Claude Max, je m'en sers pour le code et pour trier des documents.

## 6. L'IA : comment elle est fabriquée

### Un modèle d'IA, c'est quoi

Un **modèle** (on dit aussi **LLM**, « grand modèle de langage ») est un programme qui a appris à prédire la suite d'un texte. À force de prédire le mot suivant sur des milliards de pages, il a appris à rédiger, résumer, traduire, coder et raisonner.

### Les étapes de fabrication

1. **Collecter les données** : d'énormes quantités de textes, de code et d'images.
2. **Pré-entraîner** : le modèle lit tout ça pendant des semaines ou des mois, sur des milliers de cartes graphiques. Ça coûte des dizaines à des centaines de millions d'euros. Seuls les grands laboratoires le font (Anthropic avec Claude, OpenAI avec ChatGPT, Google avec Gemini, Mistral en France, Alibaba avec Qwen, Meta avec Llama).
3. **Affiner** (fine-tuning) : on lui apprend à suivre des consignes et à répondre poliment et utilement, avec des exemples et des retours humains.
4. **Publier** : soit en accès payant par une API (Claude, ChatGPT), soit en **open source** (Qwen, Mistral, Llama) qu'on peut télécharger et faire tourner chez soi.

**Le point clé :** nous, on ne fabrique pas de modèle. On **choisit** le bon modèle, on l'**adapte** au métier du client et on **construit l'outil autour**.

### Les mots de l'IA

- **Prompt** : la consigne qu'on donne à l'IA.
- **Token** : un morceau de mot. Les IA payantes sont facturées au nombre de tokens lus et écrits.
- **Contexte** : ce que le modèle a sous les yeux au moment de répondre (la conversation, les documents fournis). Il est limité en taille.
- **Hallucination** : quand l'IA invente une réponse fausse avec assurance. On la limite en lui donnant les bons documents et en faisant relire par un humain.
- **RAG** : on donne à l'IA les **documents du client** au moment de la question, pour qu'elle réponde à partir d'eux et pas de sa mémoire. C'est la base d'un « assistant sur vos documents ».
- **IA locale** : le modèle tourne sur l'ordinateur ou le serveur du client (avec un outil comme Ollama). Les données ne sortent pas de chez lui. Youssef a déjà Qwen en local sur son PC.
- **IA par API** : on envoie la question au fournisseur (Anthropic, OpenAI, Mistral) qui répond. Plus puissant, facturé à l'usage.

## 7. Les agents : ce que c'est et comment on en crée un

### Agent, assistant, modèle : la différence

Un **agent**, c'est un modèle d'IA à qui on donne quatre choses :

1. **un rôle** (« tu es l'assistant commercial de l'agence ») ;
2. **des consignes** (ton, règles, ce qu'il a le droit de faire ou pas) ;
3. **une mémoire** (les documents, l'historique du projet) ;
4. **des outils** (envoyer un mail, lire un fichier, chercher sur le web, remplir un devis).

Le modèle, c'est le cerveau. L'agent, c'est le cerveau avec un poste de travail.

### Nos agents à nous

| Agent | Ce qu'il fait |
|---|---|
| **Messaoud** | Mon bras droit : recherche, rapports, devis, organisation. Il est sur notre Discord. |
| **Azzedine** | Deuxième assistant : prospection, fichiers, relances. Il tourne en local avec Qwen et relit nos documents à chaque réponse. |
| **Jarvis** | Agent vocal : points rapides, notes, comptes rendus. |
| **Lyra et Alpha** | Bots de développement : ils écrivent et vérifient du code avec moi. |

Messaoud et Azzedine ne sont pas des modèles : ils tournent sur des modèles existants, et c'est moi qui leur donne le rôle, la mémoire et les outils.

### Créer un agent pour un client, en 6 étapes

1. **Trouver la tâche qui fait perdre du temps** (trier 300 mails par jour, répondre toujours aux mêmes questions, chercher dans des docs).
2. **Choisir le modèle** : open source chez le client si ses données sont sensibles, ou modèle puissant par API sinon.
3. **Lui donner la mémoire** : les documents, la FAQ, les fiches produits du client (RAG).
4. **Lui donner les outils** : accès à la messagerie, au CRM, à l'ERP, toujours avec des droits limités.
5. **Tester** sur de vrais cas avec le client, corriger les consignes.
6. **Mettre en production et maintenir** : suivi, mises à jour, nouvelles tâches. C'est là qu'arrive la maintenance au mois.

### Nos trois façons de vendre de l'IA

1. **IA open source installée chez le client** : elle lui appartient, ses données ne sortent pas. On vérifie que la licence autorise l'usage commercial.
2. **Nos propres agents** réglés pour lui, comme Messaoud et Azzedine.
3. **Un grand modèle via une clé API** : le client paie l'usage chez le fournisseur, la clé reste sur le serveur.

## 8. Comment tu pourras m'aider sur le développement

Tu n'es pas développeur, mais tu peux me faire gagner beaucoup de temps :

- **Bouts de code à retravailler** : je pourrai t'envoyer des morceaux (textes d'un site, traductions, petites modifications) que tu retravailles avec l'IA, puis je vérifie avant de mettre en ligne.
- **Un LLM personnalisé pour toi** : je vais te mettre en place un assistant réglé pour ton travail (prospection, réponses aux clients, explications techniques), comme celui de Youssef.
- **Tester nos outils** : tu es le premier client. Si un écran n'est pas clair pour toi, il ne le sera pas pour un client.
- **Remonter les besoins** : chaque question bizarre d'un prospect est une idée de produit.

À savoir : mon abonnement Claude Max couvre mon travail avec Claude (code, tri de documents). Une **clé API** Claude pour brancher Claude dans une appli client, c'est un compte à part, payé à l'usage. On en prendra une quand un projet le demandera.

## 9. Les canaux pour trouver des clients

Dans l'ordre :

1. **Email à froid** : le canal principal, c'est toi qui le mènes. On écrit à des décideurs nommés (DSI, directeur des opérations, DAF) dans des entreprises de 50 salariés et plus, avec une démo concrète. On envoie depuis un domaine secondaire, chauffé 2 à 3 semaines avant. Voir le guide de prospection (document 06).
2. **Codeur.com** : des entreprises y publient leurs projets, on répond par devis. Environ 32 € HT par mois plus 4 % sur les projets gagnés. Bon pour les premiers projets, les premiers avis et la trésorerie.
3. **Bouche-à-oreille** : après chaque livraison, on demande un témoignage et deux contacts.

Ensuite, plus tard : partenariats avec des ESN et des experts-comptables, l'écosystème local (French Tech, CCI, salons), les appels d'offres, les ateliers IA en entreprise. **LinkedIn n'est pas une priorité** : un profil propre suffit, parce que le prospect ira vérifier qui on est.

**Attention au droit :** en France, l'email à froid entre entreprises est permis s'il concerne le métier de la personne et contient un lien de désinscription. **En Espagne et en Italie, c'est beaucoup plus strict** : là-bas, on passe plutôt par le téléphone et des partenaires locaux.

## 10. Les réponses toutes prêtes

- **« Vous êtes combien ? »** : « Trois associés, et une équipe d'agents IA qui fait le volume. Chaque livrable est relu par un humain. »
- **« Où sont nos données ? »** : « En Europe, ou chez vous si vous préférez une IA installée sur vos serveurs. »
- **« Pourquoi pas ChatGPT directement ? »** : « ChatGPT ne connaît ni vos documents, ni vos outils, ni vos règles. On construit l'assistant qui les connaît, et qui reste sous votre contrôle. »
- **« Ça coûte combien ? »** : « Ça dépend du périmètre. On commence souvent par un diagnostic ou une démo, pour chiffrer juste. »
- **« Et si ça bugue après la livraison ? »** : « On propose une maintenance au mois avec un délai d'intervention garanti. »
- **Question trop technique** : « Bonne question, je la note et mon associé technique vous répond sous 24 h. »

## 11. Pour ce soir

1. On parcourt ce document ensemble (20 minutes).
2. Tu me poses toutes tes questions, même celles qui te paraissent bêtes.
3. On choisit ensemble les trois premiers types d'entreprises à démarcher.
4. Je te montre le dépôt GitHub en vrai et notre appli d'agence.
