# Tramontana — le poste de l'agence

Une appli pour tout déposer au même endroit (fichiers et dossiers clients, en une fois)
et pour travailler avec deux **bots assistants à règles** (pas d'IA) :

- **Messaoud** : devis estimatifs, relances J+3 / J+7 / J+14, mails de prospection
  en français, espagnol, italien et portugais, réponses aux objections.
- **Azzedine** : recherche de fichiers, fichiers par client, résumé, doublons,
  création de client, checklists (vente, lancement, livraison, appel découverte).

Elle existe en deux formes qui partagent le même code (`web/`) :

| Forme | Où | Comment |
|---|---|---|
| PWA (navigateur, téléphone) | `web/` | Servir le dossier en HTTPS, puis « Installer l'appli » |
| Bureau Windows (.exe) et Mac (.dmg) | `desktop/` | Construits par GitHub Actions (voir plus bas) |

## Les 10 DA dans l'appli

Le menu **Identité** montre les 10 directions artistiques du rapport
(`docs/03-directions-artistiques.md`), renommées pour l'international :
Tramontana, Cotto, Cobalto, Squadra, Basalto, Norte, Arco, Ardesia, Officina et Nervura.
Un clic habille toute l'appli
avec la DA : nom, accroche, logo, couleurs, polices, icône de l'onglet et signature
des mails des bots. Le choix est gardé sur l'appareil.

Les polices viennent de Google Fonts : hors ligne, l'appli garde les polices du système.

## Si Youssef choisit une autre DA

1. `web/brand.js` : mettre son id dans `DEFAULT` (par ex. `"norte"`).
2. `web/manifest.webmanifest` : `name` et `short_name`.
3. `desktop/package.json` : `productName` (deux fois) et `appId`.
4. Régénérer les icônes PNG (192, 512, et `desktop/build/icon.png` en 1024) à partir du logo de la DA.

## Changer ce que disent les bots

Tout est dans `web/rules.js` : TJM, jours par type de projet, options, modèles de mails,
objections, checklists. Pas besoin de toucher au reste.

## Lancer en local

```bash
# PWA
cd apps/hub/web && python3 -m http.server 8080   # puis http://localhost:8080

# Appli bureau
cd apps/hub/desktop && npm install && npm start
```

## Récupérer le .exe et le .dmg

Chaque push qui touche `apps/hub/` lance le workflow **Appli bureau (Windows + Mac)**.
Dans l'onglet *Actions* du dépôt, ouvrir le dernier run, section *Artifacts* :
`tramontana-windows` (installeur .exe) et `tramontana-mac` (.dmg).

On peut aussi construire à la main : `npm run dist:win` sur un PC Windows,
`npm run dist:mac` sur un Mac.

## Données

Tout est stocké **sur l'appareil** (IndexedDB) : rien ne part sur Internet,
mais rien n'est partagé non plus entre Ibrahim, Youssef et Amine. Chaque appareil
a sa propre base.

## Hypothèses de cette première version (à valider)

- Nom et DA provisoires : **Tramontana** (nom validé par Ibrahim le 22 déc. 2026, [DA refaite](../../docs/13-direction-artistique.md) le 23). Youssef garde le choix final : le menu Identité garde les 10 DA.
- Les deux bots sont Messaoud (commercial) et Azzedine (organisation), d'après
  « Messaoud et Azzedine sont mes agents spécialisés dans l'assistance ».
- Prix : 350 € HT par jour, d'après la grille tarifaire (document privé, hors du dépôt). Les jours maximum
  par projet dans `rules.js` restent des estimations.
- Pas de synchronisation entre vous trois pour l'instant (voir « Données »).
- Les applis bureau ne sont pas signées : Windows affichera « Windows a protégé
  votre ordinateur » (cliquer *Informations complémentaires → Exécuter quand même*),
  et sur Mac il faut faire clic droit → *Ouvrir* la première fois.
