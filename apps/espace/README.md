# Les dashboards de Tramontana

Un espace par personne, sur GitHub Pages : `ibrahim/`, `amine/` et `youssef/`.

Ce dépôt est public. Le contenu et les documents sont donc chiffrés (AES-256-GCM) dans `en-ligne/espace/coffre/`, et chaque personne les ouvre avec son code. **Aucun texte interne, aucun code et aucun document en clair ne doit entrer ici.**

```bash
node construire.mjs <dossier privé>
```

Le dossier privé contient `contenu.mjs` (les textes) et `documents/` (les PDF). La commande y garde aussi les codes et refait `en-ligne/`. Pour changer le code de quelqu'un, efface sa ligne dans `codes.json` et relance. Les anciennes versions restent dans l'historique du dépôt et s'ouvrent encore avec l'ancien code.

Les cases cochées, les notes et les fichiers déposés restent sur l'appareil de chacun.
