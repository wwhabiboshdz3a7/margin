# Prospection : emails à froid préparés par une IA locale

Outil de l'agence pour Youssef et Amine, sur le modèle de [Sellbird](https://github.com/ethanplusai/sellbird), avec l'IA au choix : **sur le PC** avec Ollama (Qwen), gratuite et sans rien envoyer dehors, ou **en ligne** avec une clé compatible OpenAI (OpenRouter par exemple).

1. **Trouver** des entreprises : grandes entreprises et ETI de France par département (annuaire officiel INSEE, gratuit), entreprises d'une ville en Espagne, Italie ou Portugal (OpenStreetMap, gratuit), ou import d'un fichier CSV.
2. **Préparer avec l'IA** : l'outil lit leur site, trouve l'adresse de contact, vérifie que le domaine reçoit des emails, puis Qwen donne **une note sur 100**, **une note pour l'équipe** (pourquoi, quel projet leur proposer) et **un email personnalisé** dans la langue du pays, avec une relance.
3. **Relire** : on corrige, on approuve ou on rejette, prospect par prospect.
4. **Lancer l'envoi** : un bouton, et les emails approuvés partent tout seuls depuis votre boîte mail, au rythme réglé, avec relance automatique si pas de réponse.

## Installation (Windows)

1. Avoir Ollama et un modèle Qwen : le plus simple est de lancer d'abord **Assistant-Agence.exe** (dossier `qwen-youssef`), qui installe tout et crée le modèle « agence ».
2. Copier **Prospection.exe** dans un dossier (par ex. `Documents\Prospection`) et double-cliquer dessus. Windows peut afficher « Windows a protégé votre ordinateur » : *Informations complémentaires* > *Exécuter quand même* (l'exe n'est pas signé).
3. La page s'ouvre dans le navigateur (`http://127.0.0.1:8765`). **Laisser la fenêtre noire ouverte** : la fermer arrête l'outil et l'envoi.
4. Onglet **Réglages** : nom de l'agence, qui signe, adresse postale, signature, ce que vous vendez, la boîte d'envoi, puis *Tester l'IA*, *Tester SMTP* et *M'envoyer un test*.

Les données restent dans le dossier `donnees` à côté de l'exe (`prospection.json`, mot de passe de la boîte compris) : ne pas le partager.

Construire l'exe soi-même : `GOOS=windows GOARCH=amd64 go build -ldflags "-s -w" -o Prospection.exe .` (Go 1.22+, aucune dépendance). Le workflow GitHub « Prospection » le construit aussi à chaque modification (onglet Actions > Artifacts). Tests : `go test ./...`.

## Quelle IA ?

Réglages > **IA** > « Où tourne l'IA » :

- **Sur ce PC (Ollama)** : le modèle « agence » créé par l'Assistant Qwen, qui choisit le Qwen selon le PC. Avec 12 Go de mémoire vidéo et 32 Go de RAM (PC d'Amine), c'est `qwen3.6:35b` : 35B dont 3B actifs, réparti entre la carte et la RAM. Avec une carte de 8 Go, il marche encore mais plus lentement ; `qwen3.5:9b` tient alors entièrement dans la carte. Si le modèle des réglages n'est pas installé, l'outil prend le meilleur Qwen présent. Le modèle reste chargé 30 minutes entre deux prospects.
- **En ligne** : adresse de l'API (jusqu'à `/v1`), clé et modèle. Par défaut OpenRouter avec `qwen/qwen4-35b-a3b`. Le nom de l'entreprise, le contact et un extrait de son site partent chez l'hébergeur. L'outil demande à OpenRouter d'écarter ceux qui collectent les données. Mettre une limite de dépense sur la clé.

Comparatif et prix : [docs/11-choix-ia.md](../../docs/11-choix-ia.md). La clé est rangée en clair dans `donnees`, comme le mot de passe de la boîte.

## Quelle boîte mail ?

**Pas besoin de Google Workspace** : n'importe quelle boîte qui donne un accès SMTP marche. Ce qui compte, c'est **un domaine secondaire** (par ex. `agence-xyz.fr` si le site est `agence-xyz.com`) pour ne pas abîmer la réputation du domaine principal si des emails finissent en spam.

| Fournisseur | SMTP | IMAP | Remarque |
|---|---|---|---|
| Google Workspace | `smtp.gmail.com` 587 | `imap.gmail.com` 993 | Mot de passe d'application (validation en 2 étapes requise). La meilleure délivrabilité. |
| Zoho Mail | `smtp.zoho.eu` 465 | `imap.zoho.eu` 993 | Moins cher, correct. |
| OVH (e-mail Pro / MX Plan) | `ssl0.ovh.net` 465 | `ssl0.ovh.net` 993 | Pratique si le domaine est chez OVH. |
| Infomaniak | `mail.infomaniak.com` 587 | `mail.infomaniak.com` 993 | Hébergeur suisse. |
| IONOS | `smtp.ionos.fr` 587 | `imap.ionos.fr` 993 | |
| Microsoft 365 | `smtp.office365.com` 587 | `outlook.office365.com` 993 | L'envoi SMTP par mot de passe doit être activé par l'admin, et Microsoft le retire peu à peu : à éviter. |

**À éviter : Outlook.com / Hotmail, Yahoo, Laposte.net, Orange, Free, Gmail perso.** Ces boîtes gratuites ne « bloquent » pas moins, au contraire : leurs conditions interdisent l'envoi commercial, elles coupent le compte au moindre signalement, Outlook.com n'autorise plus l'envoi SMTP par mot de passe sur les nouveaux comptes, et on ne peut pas y mettre les signatures SPF / DKIM / DMARC de votre domaine. Un email d'entreprise envoyé depuis `@yahoo.fr` paraît aussi peu sérieux à une grande entreprise.

Pour ne pas finir en spam :

- Configurer **SPF, DKIM et DMARC** du domaine secondaire (le fournisseur donne les lignes à copier dans la zone DNS).
- **Chauffer** la boîte 2 à 3 semaines avant (service de préchauffage type TrulyInbox, Lemwarm, Warmy), puis commencer à 10–20 emails par jour et monter à 30–50 maximum par boîte.
- Garder les réglages par défaut : texte brut, pas de lien ni de pièce jointe dans le premier email, 4 minutes au moins entre deux envois.
- Plus de volume = plusieurs boîtes (une par personne : youssef@, amine@), pas une seule boîte qui envoie plus.

## Plusieurs boîtes en rotation

Dans Réglages > « Boîtes en rotation », une ligne par boîte : l'adresse puis son mot de passe d'application. Les emails partent à tour de rôle depuis la boîte la moins utilisée du jour, chacune avec sa propre limite par jour ; la relance part toujours de la boîte du premier email, pour rester dans le même fil. Une boîte qui renvoie une erreur de serveur est écartée et les autres continuent. Les réponses sont lues dans toutes les boîtes.

- Gmail et Outlook se règlent seuls (smtp.gmail.com / imap.gmail.com). Pour Gmail : validation en deux étapes, puis « Mots de passe des applications ».
- Gmail gratuit : 20 envois par jour et par boîte au plus, sinon Google bloque le compte. Pour monter en volume, des boîtes sur un domaine secondaire (Google Workspace, Zoho, IONOS…).

## Ce que l'outil fait pour rester dans les règles

Résumé, pas un avis juridique :

- **France** : email B2B sans consentement préalable permis s'il concerne la fonction de la personne (CNIL). Chaque email porte l'identité de l'agence, son adresse postale, l'origine des coordonnées (RGPD art. 14) et un moyen simple de se désinscrire.
- **Espagne et Italie** : consentement préalable exigé, même entre entreprises (LSSI art. 21 ; Codice privacy art. 130). **L'outil bloque l'envoi** vers ces pays tant que la case « consentement » n'est pas cochée avec sa preuve (où, quand). Pour ces pays, mieux vaut LinkedIn, le téléphone, les salons, puis l'email une fois le contact établi. La liste des pays est modifiable dans Réglages.
- **Portugal** : permis vers une adresse générique d'entreprise (`info@`, `geral@`) avec désinscription ; consentement pour l'adresse nominative d'un salarié.
- **Désinscription** : en-tête `List-Unsubscribe` (bouton « Se désabonner » de Gmail et Outlook) et phrase dans la langue du prospect (« répondez STOP », « BAJA », « CANCELLA », « REMOVER »). Si la boîte IMAP est renseignée, l'outil relit les réponses toutes les 15 minutes : un STOP désinscrit et met l'adresse en liste noire, une vraie réponse arrête la relance, un rebond écarte l'adresse. Les réponses automatiques d'absence sont ignorées. L'outil ne lit qu'en lecture seule : les messages restent non lus.
- **Rythme** : limite par jour, pause aléatoire entre deux emails, envoi seulement du lundi au vendredi aux heures de bureau du pays du prospect. En cas d'erreur du serveur d'envoi, l'envoi s'arrête au lieu d'insister.
- Rien ne part sans avoir été **approuvé** à la main, et un prospect déjà contacté n'est jamais réécrit ni recontacté.

## Importer des mails déjà écrits (Sellbird ou autre)

Onglet **Trouver > Importer un fichier**. Pour envoyer depuis un autre PC une liste préparée ailleurs (par exemple 2 000 prospects irlandais préparés avec Sellbird), il suffit du fichier CSV : l'outil garde les mails **tels quels**, sans IA ni réécriture.

- Séparateur `;` (Excel en français) ou `,`. Colonnes reconnues (en français ou telles que Sellbird les exporte) : `entreprise` / `company_name`, `email`, `contact` ou `first_name` + `last_name`, `fonction` / `title`, `pays` / `country`, `ville`, `secteur` / `industry`, `site` / `website`, `score` (sur 100 ou de 0 à 1), `note` / `raison` / `personalization`, `statut` / `status`, `objet` / `subject`, `corps` / `body` / `mail complet`, `relance_objet`, `relance`, `email_status`, `consentement`, `preuve`.
- **Statut** : `approved` arrive approuvé, un brouillon arrive « à relire », et tout ce qui a déjà été contacté (`sent`, `contacted`, `replied`…) n'est jamais renvoyé ni relancé d'ici. `opted_out` va dans la liste « ne jamais écrire ».
- **Adresse** : `verified` passe, `risky` passe aussi, `guess` (adresse devinée) est bloquée tant qu'elle n'est pas corrigée, `invalid` est bloquée. Sans `email_status`, le domaine est vérifié juste avant l'envoi.
- **Pied légal** : si le mail importé contient déjà la désinscription (« reply STOP », « unsubscribe »…), il part tel quel ; sinon l'outil ajoute le sien, dans la langue du pays.
- La liste « ne jamais écrire » de Sellbird (`sellbird-never-email.csv`, colonnes `kind`, `value`) s'importe de la même façon et bloque ces adresses et domaines.
- **Doublons** : un même email n'est jamais importé deux fois. Deux personnes d'une même entreprise sont gardées, mais un seul mail part par entreprise (même domaine) et par jour.

Le fichier de prospects ne va jamais dans GitHub : il reste sur le PC, avec les données de l'outil.

## Envoi coupé par défaut

Rien ne peut partir tant que la case **Réglages > Autoriser l'envoi** n'est pas cochée : le bouton « Lancer l'envoi » et l'envoi des réponses sont refusés. L'onglet Envoi montre avant cela le plan : combien de mails sont prêts, combien partent par jour avec les boîtes réglées (5 boîtes à 25 = 125 par jour ouvré) et la date de fin estimée.

## Réponses des prospects

Quand un prospect répond, l'outil garde le début de sa réponse dans sa fiche (filtre « Ont répondu »). **Brouillon avec l'IA** propose une réponse (avec l'IA choisie dans Réglages : Qwen sur le PC ou une clé compatible OpenAI) ; on la relit, on la corrige, puis **Envoyer la réponse** l'envoie depuis la même boîte, dans le même fil. Le bouton « Réponses IA » de la liste prépare les brouillons de toutes les réponses reçues d'un coup. L'IA ne répond jamais seule.

## Fichier CSV : export

Réglages > *Exporter les prospects (CSV)* pour tout récupérer.

## Organisation du code

| Fichier | Rôle |
|---|---|
| `main.go` | Serveur local (127.0.0.1 seulement), API, tâches de fond |
| `sources.go` | Annuaire des entreprises (France), OpenStreetMap, import CSV |
| `enrich.go` | Lecture des sites, recherche de l'email, vérification MX |
| `ai.go` | Appels à Ollama : note, email et relance en JSON |
| `compliance.go` | Règles par pays, pied de page légal, mots de désinscription |
| `mailer.go` | Construction des emails et envoi SMTP (465 ou STARTTLS) |
| `imap.go` | Lecture des réponses, désinscriptions et rebonds |
| `import.go` | Import CSV (dont exports Sellbird avec mails déjà écrits, liste « ne jamais écrire ») |
| `reponse.go` | Réponses : brouillon par l'IA, envoi dans le même fil, plan d'envoi |
| `campagne.go` | Boucle d'envoi : rythme, limite, heures de bureau, relances |
| `web/` | Interface (HTML/CSS/JS sans dépendance, embarquée dans l'exe) |
