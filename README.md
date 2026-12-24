# Tramontana

Dépôt de l'agence d'Ibrahim, Amine et Youssef : documents, outils et projets clients. « Tramontana » est un nom provisoire, Youssef garde le choix final.

**On fait** des sites, des applications et des solutions d'IA sur mesure pour les entreprises, depuis Toulouse.

## Qui s'en sert

- **Ibrahim** travaille ici. L'état du projet est dans `.messaoud/docs/12-etat-du-projet.md`, sur son Mac.
- **Azzedine et Messaoud** lisent la dernière version de `main` : tout ce qui est fusionné, ils le savent.
- **Amine et Youssef** n'ont pas de compte GitHub. Ils demandent les documents à Azzedine sur Discord : « rapports », « rapport 9 », « guide prospection », « mes missions », « quoi de neuf ».

## Documents

| | Document | Contenu |
|---|---|---|
| 01 | [Présentation du projet](docs/01-presentation-du-projet.md) | Positionnement, offre, équipe, feuille de route |
| 02 | [Canaux d'acquisition](docs/02-canaux-acquisition.md) | Les 10 façons de trouver des clients |
| 03 | [Directions artistiques](docs/03-directions-artistiques.md) | Première série de noms et de styles |
| 04 | [Étude de marché Europe](docs/04-etude-marche-europe.md) | France, Espagne, Portugal, Italie, Andorre |
| 05 | [Aides publiques](docs/05-aides-publiques.md) | Pour l'agence et pour nos clients |
| 06 | [Guide de prospection](docs/06-guide-prospection.md) | Client entrant, boîte mail, outil ([version web](docs/06-guide-prospection.html)) |
| 07 | [Offre et IA](docs/07-offre-et-ia.md) | Ce qu'on vend, nos trois façons de faire de l'IA |
| 08 | [Présentation pour Amine](docs/08-presentation-amine.md) | Le vocabulaire du métier ([PDF](docs/08-presentation-amine.pdf)) |
| 11 | [Choix de l'IA](docs/11-choix-ia.md) | Clé en ligne ou Qwen local, prix et modèles |
| 13 | [Direction artistique](docs/13-direction-artistique.md) | Logo, couleurs, police et décor de Tramontana |

## Outils

| Outil | À quoi ça sert |
|---|---|
| [apps/hub](apps/hub/) | L'appli interne : devis, clients, fichiers (web, Windows, Mac) |
| [apps/site](apps/site/) | Le site public de l'agence ([aperçu](https://wwhabiboshdz3a7.github.io/margin/site/)) |
| [apps/prospection](apps/prospection/) | Trouver des entreprises, rédiger, relire et envoyer les mails |
| [apps/assistant-qwen](apps/assistant-qwen/) | Installer l'IA locale sur Windows en un double-clic |
| [tools/sellbird](tools/sellbird/) | Guide d'installation de Sellbird |
| [tools/messaoud-local](tools/messaoud-local/) | Azzedine, le bot Discord |
| [tools/site-amine](tools/site-amine/), [tools/rapports-page](tools/rapports-page/) | Les pages en ligne pour l'équipe |

Les `.exe` se téléchargent dans l'onglet **Actions**, en bas de la dernière exécution (*Artifacts*).

## Organisation

```
docs/      documents de l'agence
apps/      nos applications (apps/da : les 20 directions artistiques, en ligne sur GitHub Pages)
tools/     scripts, bots et guides
clients/   le modèle de fiche client ; les vraies fiches restent hors du dépôt
```

## Règles

- **Le dépôt est public.** La grille tarifaire, les missions, l'état du projet et les fiches clients restent dans `.messaoud/` sur le Mac d'Ibrahim, hors Git. Azzedine les lit là.
- Jamais de clé, de mot de passe, d'attestation ni de données de prospects dans le dépôt.
- Une branche par sujet, puis une pull request. `main` est la version officielle, et Azzedine la lit.

L'ancienne application « Margin » reste dans l'historique : `git checkout fab44bc`.
