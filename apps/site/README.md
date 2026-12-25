# Site de Tramontana

Le site public de l'agence : 10 pages en HTML, sans dépendance ni cookie, avec un décor animé par le défilement.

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
| Décor : ciel, montagnes, piste, avion | `src/scene.mjs` |
| Mouvement de la manche à air | `src/manche.mjs` |
| Ce qui bouge pendant le défilement | `src/main.js` |
| Formulaire, mentions légales, confidentialité, balises | `build.mjs` |

## Avant la version publique

1. **Marque et domaine** : vérifier « Tramontana » à l'INPI, puis acheter le domaine.
2. **Mentions légales** : remplir `config.mjs`. La [liste officielle](https://entreprendre.service-public.gouv.fr/vosdroits/F37351) dit ce qui est obligatoire.
3. **Contact** : le formulaire prépare un mail dans la messagerie du visiteur. Il lui faut notre adresse dans `config.mjs`.
4. Construire avec `--prod`, publier `dist/` sur le domaine, puis déclarer le site dans Google Search Console et créer la fiche Google Business Profile.

## Référencement

Chaque page a son titre et sa description. En version publique s'ajoutent l'adresse canonique, les données structurées, le plan du site et `robots.txt`. Les questions fréquentes n'ont pas de balisage FAQ : Google n'affiche plus ce format depuis mai 2026.
