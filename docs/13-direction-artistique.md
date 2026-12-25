# Direction artistique de Tramontana

Choisie le 24 décembre 2026 parmi les 20 propositions.

## L'idée

La tramontane est un vent du nord qui chasse les nuages. L'image de l'agence est l'objet qui rend ce vent visible : une **manche à air** rayée noir et blanc, dans un ciel dégagé.

## Le logo

Un mât et trois bandes qui rétrécissent. Une seule couleur : noir sur blanc ou sur ciel, blanc sur noir. Le dessin est dans `apps/site/src/logo.mjs`, l'icône dans `apps/hub/web/icons/icon.svg`.

## Les couleurs

| Nom | Code | Usage |
|---|---|---|
| Noir | `#0A0A0A` | Textes, boutons, grandes bandes |
| Blanc | `#FFFFFF` | Fond des pages de lecture |
| Ciel | `#74C5FF` | En-tête, accueil, appels à l'action |
| Ciel pâle | `#D3ECFF` | Sections secondaires |
| Nuit | `#060E1C` | Bas de l'accueil, « Prenez votre envol » |

Le texte est toujours noir sur ciel, jamais blanc : le contraste serait trop faible.

## La police

**Archivo**, une seule famille, gratuite (licence OFL). Les titres sont en version large (118 %), graisse 750, lettres serrées. Les textes sont en largeur normale, graisse 400. Elle est hébergée avec le site, sans appel à Google Fonts.

## Le décor animé

Style choisi par Ibrahim le 25 décembre : réaliste. Le vol est dessiné en direct en 3D (WebGL), pas en vidéo ni en suite d'images, pour rester net et fluide sur téléphone. L'accueil est un seul vol, que le défilement fait avancer. Le contenu est posé autour.

1. Chargement : une carte d'embarquement se déchire, l'avion roule et décolle.
2. Départ : il monte et traverse les nuages.
3. Applications : il survole les Pyrénées enneigées au soleil, jusqu'au couchant.
4. IA : il fait nuit, les hublots sont allumés.
5. Sites : le jour se lève.
6. Méthode et questions : la caméra passe derrière l'avion, puis retour dans les nuages.
7. Arrivée : atterrissage pendant que le soleil passe derrière les montagnes, « Prenez votre envol avec nous ».

Le relief et la neige viennent de vraies données des Pyrénées. L'avion est un A320 blanc, dérive à bandes noires et blanches, « Tramontana » sur le fuselage. Les autres pages montrent des vues du même vol, avec l'avion de nuit en bas. Si le visiteur a demandé moins d'animations dans son système, il voit des images fixes.

## Les formes

- Les boutons et les grands blocs rétrécissent vers la droite, comme la manche à air.
- Aplats francs, angles droits, filets noirs. Pas d'ombre portée ni de coin arrondi.
- Le même vol partout : vrai relief, vraie lumière. Pas de dessin simplifié ni de 3D à facettes.

## Où elle est appliquée

- Le site : [apps/site](../apps/site/)
- L'appli interne : identité « Tramontana » dans `apps/hub/web/brand.js`. Les 9 autres identités restent dans le menu.
