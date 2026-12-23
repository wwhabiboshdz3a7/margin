# Tableau de l'agence

Une seule adresse pour tout retrouver : les choses à faire, les chiffres de Sellbird, l'activité GitHub, l'espace d'Amine, l'achat-revente, les 20 DA et les documents. Hébergé par Cloudflare, mis à jour à chaque fusion dans `main`.

Personne n'entre sans code. Ibrahim voit tout. Amine arrive dans son espace et ne peut ouvrir que lui.

## Mise en ligne, une seule fois

1. Dans [Cloudflare, Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) : **Create application**, **GitHub**, puis choisir `margin`. Le nom doit être `tableau`. Laisser les autres réglages. **Save and Deploy**.
2. Dans le Worker `tableau`, **Settings > Variables and Secrets**, ajouter les secrets :

| Nom | Obligatoire | À quoi il sert |
|---|---|---|
| `CODE_IBRAHIM` | oui | Le code d'Ibrahim, 12 caractères minimum |
| `CODE_AMINE` | non | Le code d'Amine, 12 caractères minimum, différent du premier |
| `JETON_SELLBIRD` | non | Laisse Sellbird envoyer ses totaux, 12 caractères minimum |
| `JETON_GITHUB` | dépôt privé | Jeton GitHub limité à `margin`, lecture seule : Contents, Pull requests, Metadata |

Sans `CODE_IBRAHIM`, le tableau reste fermé. Changer un code déconnecte tous les appareils qui l'utilisaient.

L'espace de stockage `DONNEES` se crée tout seul au premier déploiement.

## Brancher Sellbird

Dans le `.env` de Sellbird, sur le Mac : `TABLEAU_URL` (l'adresse du tableau, sans `/` à la fin) et `TABLEAU_JETON` (la valeur de `JETON_SELLBIRD`). Seuls six totaux sont acceptés. Le serveur refuse tout envoi qui contient autre chose, donc aucun prospect ne peut arriver ici.

## Modifier

| Pour changer | Fichier |
|---|---|
| Une tâche, un document, les chiffres de secours | `public/donnees.js` |
| L'accueil | `public/index.html`, `tableau.css`, `tableau.js` |
| L'espace d'Amine, l'achat-revente | la source dans le dossier du projet, puis `python3 apps/tableau/importer.py <dossier dashboards>` |
| Les accès | `worker.js` |

**Le code ne protège que le site.** Tant que le dépôt est public, tout ce qui est dans `public/` se lit sur GitHub. Le prix plancher, les prospects et les papiers de l'entreprise n'y vont pas. `importer.py` retient aussi les 100 idées et le rapport par pays : vider sa liste `RETENUS` quand le dépôt est privé.

## Essayer sur son ordinateur

Créer `.dev.vars` à la racine (ignoré par Git) avec `CODE_IBRAHIM=...`, puis lancer `npx wrangler dev` à la racine et ouvrir l'adresse affichée.
