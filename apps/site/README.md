# Site de Tramontana

Le site public de l'agence : 10 pages en HTML, sans dépendance ni cookie. **Il n'est pas en ligne.**

```bash
node build.mjs          # aperçu dans dist/, et tout le site en un fichier dans dist-apercu/
node build.mjs --prod   # version publique, refusée tant qu'il manque une information
```

Pour le voir : `python3 -m http.server 8080 -d dist`, puis http://localhost:8080.

## Où changer quoi

| Quoi | Fichier |
|---|---|
| Domaine, mail, téléphone, mentions légales, prix affichés ou non | `config.mjs` |
| Textes des pages, titres et descriptions Google | `src/pages.mjs` |
| Couleurs et mise en page | `src/style.css` |
| Manche à air (dessin et animation) | `src/manche.mjs` |
| Formulaire, mentions légales, confidentialité, balises | `build.mjs` |

Les prix viennent de la grille tarifaire (document privé, hors du dépôt). Si la grille change, corriger aussi `src/pages.mjs`.

## Avant la mise en ligne

1. **Choix de Youssef** sur la direction artistique ([docs/13](../../docs/13-direction-artistique.md)).
2. **Marque et domaine** : vérifier « Tramontana » à l'INPI, puis acheter le domaine.
3. **Activité d'Amine** : elle est déclarée comme apporteur d'affaires. Il faut y ajouter la création de sites, d'applications et de solutions d'IA sur le [Guichet unique](https://www.inpi.fr/realiser-demarches/formalites-dentreprises/modifier-son-entreprise-individuelle), dans le mois qui suit le changement.
4. **Mentions légales** : remplir `config.mjs` (nom suivi de « EI », adresse, mail, téléphone, numéro RCS ou RNE, TVA, hébergeur). La [liste officielle](https://entreprendre.service-public.gouv.fr/vosdroits/F37351) prévoit jusqu'à 75 000 € d'amende si elles manquent.
5. **Formulaire** : il est prêt pour Netlify Forms. Chez un autre hébergeur, il faut le brancher ailleurs.
6. Construire avec `--prod`, mettre en ligne `dist/`, puis déclarer le site dans Google Search Console et créer la fiche Google Business Profile.

## Référencement

Chaque page a son titre, sa description, une adresse canonique, un fil d'Ariane et des données structurées (agence, service, article). Le plan du site et `robots.txt` sont produits en version publique. L'aperçu demande à Google de ne pas l'indexer.

Les questions fréquentes n'ont pas de balisage FAQ : Google n'affiche plus ce format depuis mai 2026.
