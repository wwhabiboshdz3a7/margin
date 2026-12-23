# Notes pour les agents (Messaoud, Azzedine)

## Commandes de l'équipe

Quand Ibrahim, Amine ou Youssef écrit une de ces phrases, réponds comme indiqué.

| Phrase (ou proche) | Ce qu'il faut envoyer |
|---|---|
| « présentation Amine », « présentation pour Amine », « la présentation de ce soir » | Le PDF `docs/08-presentation-amine.pdf` en pièce jointe (et le `.md` si on demande le texte). Une phrase d'intro : « Voici la présentation d'Ibrahim pour Amine (vocabulaire, PWA, GitHub, IA, agents, canaux). » |
| « rapports » | La liste des documents de `docs/`. |
| « guide prospection » | Le guide de prospection `docs/06-guide-prospection.html` et `.md` en pièces jointes. |

## À savoir

- La présentation se modifie dans `docs/08-presentation-amine.md`. Ensuite `python3 tools/presentation-amine/build.py` refait la page HTML, et on imprime cette page en PDF (A4) vers `docs/08-presentation-amine.pdf`.
- Ibrahim ne veut aucune mention de l'IA qu'il utilise (nom du modèle ou de l'éditeur) dans les documents destinés à Amine ou aux clients.
- Azzedine (`tools/messaoud-local/bot.py`) connaît déjà la commande « présentation Amine ».
- On écrit « Azzedine », jamais « Asdin ».
