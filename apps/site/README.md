# Site de Tramontana

Le site public de l'agence : 10 pages en HTML, sans cookie. L'accueil est un vol en 3D que le défilement fait avancer.

**Aperçu en ligne : https://wwhabiboshdz3a7.github.io/margin/site/** (les moteurs de recherche ont pour consigne de ne pas l'indexer). Il se met à jour tout seul à chaque changement sur `main`.

```bash
node build.mjs                       # aperçu dans dist/
node build.mjs --base=/margin/site/  # le même, pour GitHub Pages
node build.mjs --prod                # version publique, refusée tant qu'il manque une information
```

Pour le voir sur son ordinateur : `python3 -m http.server 8080 -d dist`, puis http://localhost:8080.

## Où changer quoi

| Quoi | Fichier |
|---|---|
| Domaine, mail, téléphone, mentions légales, prix affichés ou non | `config.mjs` |
| Textes des pages, prix, titres et descriptions Google | `src/pages.mjs` |
| Couleurs et mise en page | `src/style.css` |
| Accueil, trajectoire de l'avion, caméra, soleil et nuit | `src/trajet.mjs` |
| Accueil, dessin du vol | `src/vol.mjs`, `src/ombrages.mjs` (couleurs, neige, nuages, piste), `assets/vol/` |
| Accueil, carte d'embarquement et lien avec le défilement | `src/accueil.js` |
| Autres pages, vues du vol en haut et en bas | `assets/vues/`, champ `vue` dans `src/pages.mjs` |
| Formulaire, mentions légales, confidentialité, balises | `build.mjs` |

Le vol est dessiné en direct par la carte graphique (WebGL 2, sans bibliothèque), à la finesse de l'écran. La scène pèse environ 4,5 Mo : le relief des Pyrénées en 198 000 triangles, la photo satellite, les ombres des montagnes selon la place du soleil, les couleurs du ciel et l'avion. Ce qui coûte cher a été calculé à l'avance avec Blender, le reste se calcule à chaque image. Si l'appareil peine, le vol baisse tout seul sa finesse.

Pour changer la trajectoire, la caméra, l'heure du soleil ou la nuit : `src/trajet.mjs`, sans rien recalculer. Une position va de -0,5 (l'avion roule) à 7 (il est posé), une unité par partie de la page. Pour refaire le relief, l'avion ou les ciels, les scripts sont hors du dépôt, dans les fichiers du projet (`site-tramontana/vol-source` et `site-tramontana/styles/source`).

Sans WebGL 2, ou en mode économie de données, une image fixe du départ reste en fond. Si le visiteur a demandé moins d'animations, chaque partie a une image fixe et la carte d'embarquement ne s'affiche pas.

## Avant la version publique

1. **Marque et domaine** : vérifier « Tramontana » à l'INPI, puis acheter le domaine.
2. **Mentions légales** : remplir `config.mjs`. La [liste officielle](https://entreprendre.service-public.gouv.fr/vosdroits/F37351) dit ce qui est obligatoire.
3. **Contact** : le formulaire prépare un mail dans la messagerie du visiteur. Il lui faut notre adresse dans `config.mjs`.
4. Construire avec `--prod`, publier `dist/` sur le domaine, puis déclarer le site dans Google Search Console et créer la fiche Google Business Profile.

## Référencement

Chaque page a son titre et sa description. En version publique s'ajoutent l'adresse canonique, les données structurées, le plan du site et `robots.txt`. Les questions fréquentes n'ont pas de balisage FAQ : Google n'affiche plus ce format depuis mai 2026.
