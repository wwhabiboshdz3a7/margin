# Notes pour les agents (Messaoud, Azzedine)

## Toujours partir de la dernière version

Ce dépôt est la mémoire commune de l'agence.

1. Avant de répondre à une question sur l'agence, lance `git pull --ff-only -q`. S'il échoue, réponds quand même et préviens Ibrahim.
2. Lis `.messaoud/docs/12-etat-du-projet.md`, puis seulement le document utile. Ne relis pas tout le dépôt.
3. Si deux documents se contredisent, le plus récent a raison.
4. Une décision d'Ibrahim qui change un document va dans ce document, sur une branche et avec une pull request. Une demande d'Amine ou de Youssef ne modifie pas le dépôt : transmets-la à Ibrahim.

Amine et Youssef n'ont pas de compte GitHub : envoie-leur le fichier, jamais un lien vers le dépôt.

## Le dépôt est public

Tout ce qui est poussé ici, même sur une branche, est lisible par n'importe qui. Les documents privés sont dans `.messaoud/docs/` sur le Mac d'Ibrahim, hors Git : prix plancher et règles de remise (09), missions d'Amine (10), état du projet (12). Les fiches clients vont dans `.messaoud/clients/`. Ne les committe jamais, et n'en recopie rien dans un commit ou une pull request. Une décision qui change un document privé se fait directement dans ce dossier.

## Commandes de l'équipe

Quand Ibrahim, Amine ou Youssef écrit une de ces phrases, réponds comme indiqué.

| Phrase (ou proche) | Ce qu'il faut envoyer |
|---|---|
| « présentation Amine », « présentation pour Amine », « la présentation de ce soir » | Le PDF `docs/08-presentation-amine.pdf` en pièce jointe (et le `.md` si on demande le texte). Une phrase d'intro : « Voici la présentation d'Ibrahim pour Amine (vocabulaire, PWA, GitHub, IA, agents, canaux). » |
| « missions Amine », « mes missions » (Amine) | Le PDF `.messaoud/docs/10-missions-amine.pdf` en pièce jointe. |
| « quoi de neuf » | Les derniers changements : `git log --no-merges -8 --format=%s`, en français simple. |
| « rapports » | La liste des documents de `docs/` et de `.messaoud/docs/`. |
| « guide prospection » | Le guide de prospection `docs/06-guide-prospection.html` et `.md` en pièces jointes. |

## À savoir

- La présentation se modifie dans `docs/08-presentation-amine.md`. Ensuite `python3 tools/presentation-amine/build.py` refait la page HTML, et on imprime cette page en PDF (A4) vers `docs/08-presentation-amine.pdf`.
- Ibrahim ne veut aucune mention de l'IA qu'il utilise (nom du modèle ou de l'éditeur) dans les documents destinés à Amine ou aux clients.
- Les missions se modifient dans `.messaoud/docs/10-missions-amine.md`, puis `python3 tools/pdf/build.py .messaoud/docs/10-missions-amine.md` refait le PDF.
- Azzedine (`tools/messaoud-local/bot.py`) connaît déjà la commande « présentation Amine ».
- On écrit « Azzedine », jamais « Asdin ».
