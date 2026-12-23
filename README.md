# Agence — dépôt principal

Dépôt de l'agence d'Ibrahim, Youssef et Amine : documents internes et projets clients.

> Le nom définitif de l'agence n'est pas encore choisi : voir [docs/03-directions-artistiques.md](docs/03-directions-artistiques.md).

## Documents

| Document | Contenu |
|---|---|
| [01 — Présentation du projet](docs/01-presentation-du-projet.md) | Positionnement, offre, équipe et agents, feuille de route |
| [02 — Canaux d'acquisition](docs/02-canaux-acquisition.md) | Les 10 canaux pour trouver des clients |
| [03 — Directions artistiques](docs/03-directions-artistiques.md) | 10 noms et 10 DA pour l'agence |
| [04 — Étude de marché Europe](docs/04-etude-marche-europe.md) | France, Espagne, Portugal, Italie, Andorre |
| [05 — Aides publiques](docs/05-aides-publiques.md) | Aides pour l'agence et pour nos clients |
| [06 — Guide de prospection](docs/06-guide-prospection.md) | Pour Amine : par où commencer, l'IA, installer l'outil ([version web](docs/06-guide-prospection.html)) |
| [07 — Offre et IA](docs/07-offre-et-ia.md) | Ce qu'on vend concrètement, nos trois façons de faire de l'IA |
| [08 — Présentation pour Amine](docs/08-presentation-amine.md) | Vocabulaire, PWA, GitHub, IA, agents, canaux. [Version PDF](docs/08-presentation-amine.pdf) |

## Outils

| Outil | Contenu |
|---|---|
| [apps/prospection](apps/prospection/) | Prospection par email : liste de prospects, note et email personnalisé rédigés par une IA locale (Ollama/Qwen), relecture, puis envoi automatique |

## Organisation

```
docs/      documents internes de l'agence
clients/   un dossier par client : clients/<nom-client>/<projet>/
apps/      outils internes de l'agence
```

L’ancienne application « Margin » reste dans l’historique Git : dernier commit `fab44bc` (« Add demo and hosted links »). Pour la récupérer : `git checkout fab44bc`.
