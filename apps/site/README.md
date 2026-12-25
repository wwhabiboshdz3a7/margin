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
| Accueil, le vol en 3D : relief, avion, caméra, heures du jour | `src/vol.mjs` |
| Accueil, carte d'embarquement et lien avec le défilement | `src/accueil.js` |
| Autres pages, décor dessiné en haut et en bas | `src/scene.mjs`, `src/manche.mjs`, `src/main.js` |
| Formulaire, mentions légales, confidentialité, balises | `build.mjs` |

La trajectoire est le tableau `cles` en haut de `src/vol.mjs` : une ligne par moment du vol, avec la place de l'avion, l'angle de la caméra et l'heure.

La 3D utilise [three.js](https://threejs.org) 0.188 (licence MIT), réduit à ce qui sert et rangé dans `assets/vendor/`. Sans carte graphique, un ciel en dégradé le remplace. Si le visiteur a demandé moins d'animations, chaque partie a une image fixe et la carte d'embarquement ne s'affiche pas.

## Avant la version publique

1. **Marque et domaine** : vérifier « Tramontana » à l'INPI, puis acheter le domaine.
2. **Mentions légales** : remplir `config.mjs`. La [liste officielle](https://entreprendre.service-public.gouv.fr/vosdroits/F37351) dit ce qui est obligatoire.
3. **Contact** : le formulaire prépare un mail dans la messagerie du visiteur. Il lui faut notre adresse dans `config.mjs`.
4. Construire avec `--prod`, publier `dist/` sur le domaine, puis déclarer le site dans Google Search Console et créer la fiche Google Business Profile.

## Référencement

Chaque page a son titre et sa description. En version publique s'ajoutent l'adresse canonique, les données structurées, le plan du site et `robots.txt`. Les questions fréquentes n'ont pas de balisage FAQ : Google n'affiche plus ce format depuis mai 2026.
