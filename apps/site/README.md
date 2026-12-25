# Site de Tramontana

Le site public de l'agence : 10 pages en HTML, sans cookie. L'accueil est un film que le défilement fait avancer.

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
| Accueil, le film du vol : chargement et affichage des images | `src/film.mjs`, `assets/film/` |
| Accueil, carte d'embarquement et lien avec le défilement | `src/accueil.js` |
| Autres pages, vues du vol en haut et en bas | `assets/vues/`, champ `vue` dans `src/pages.mjs` |
| Formulaire, mentions légales, confidentialité, balises | `build.mjs` |

Le film est une suite d'images WebP calculées à l'avance avec Blender : 300 images de 1280 × 720 pour les écrans larges (`large/`, 40 par partie de la page) et 180 de 576 × 1152 pour les téléphones (`haut/`, 24 par partie). La première correspond à la position -0,5 (l'avion roule), la dernière à 7 (il a atterri). Le défilement choisit l'image, et deux images voisines sont fondues entre elles.

Pour changer la trajectoire, la lumière ou la caméra, il faut recalculer les images (environ 1 h 30 sur 4 cœurs). Les scripts, le relief, la photo satellite et le modèle d'avion sont conservés hors du dépôt, dans les fichiers du projet (`site-tramontana/film-source` et `site-tramontana/styles/source`). La trajectoire est dans `cles.py`.

Si les images ne se chargent pas, une vue fixe du décollage reste en fond. Si le visiteur a demandé moins d'animations, chaque partie a une image fixe et la carte d'embarquement ne s'affiche pas. En mode économie de données, une image sur quatre est chargée.

## Avant la version publique

1. **Marque et domaine** : vérifier « Tramontana » à l'INPI, puis acheter le domaine.
2. **Mentions légales** : remplir `config.mjs`. La [liste officielle](https://entreprendre.service-public.gouv.fr/vosdroits/F37351) dit ce qui est obligatoire.
3. **Contact** : le formulaire prépare un mail dans la messagerie du visiteur. Il lui faut notre adresse dans `config.mjs`.
4. Construire avec `--prod`, publier `dist/` sur le domaine, puis déclarer le site dans Google Search Console et créer la fiche Google Business Profile.

## Référencement

Chaque page a son titre et sa description. En version publique s'ajoutent l'adresse canonique, les données structurées, le plan du site et `robots.txt`. Les questions fréquentes n'ont pas de balisage FAQ : Google n'affiche plus ce format depuis mai 2026.
