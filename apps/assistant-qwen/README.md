# Assistant Agence : Qwen en local pour Youssef

Un double-clic installe Ollama si besoin, télécharge le bon modèle Qwen pour la carte graphique,
crée l'assistant « agence » (design + commercial, en français) et ouvre la discussion. Illimité et hors ligne
une fois le modèle téléchargé.

## Utilisation (Windows)

1. Copier le dossier sur le PC.
2. Double-cliquer **Assistant-Agence.exe** (ou **Lancer-Assistant.bat**, qui fait la même chose).
   Windows peut afficher « Windows a protégé votre ordinateur » : cliquer *Informations complémentaires* puis *Exécuter quand même*
   (l'exe n'est pas signé).
3. La première fois, le téléchargement prend un moment (5 à 37 Go selon le modèle). Les fois suivantes, ça démarre en quelques secondes.
4. Écrire puis Entrée. `/bye` pour quitter, `/clear` pour une nouvelle conversation.

## Modèle choisi automatiquement

| Mémoire vidéo (NVIDIA, AMD ou Intel) | Modèle | Taille |
|---|---|---|
| 40 Go et plus | `qwen4` (35B, 3B actifs) | 37 Go |
| 20 à 39 Go (RTX 3090/4090/5090) | `qwen3.8:27b` | 18 Go |
| 8 à 19 Go **et** carte + RAM ≥ 40 Go (ex. 12 Go de VRAM + 32 Go de RAM) | `qwen3.6:35b` (35B, 3B actifs, réparti entre carte et RAM) | 24 Go |
| 8 à 19 Go, moins de RAM | `qwen3.5:9b` | ~7 Go |
| moins / carte non détectée | `qwen3:8b` | ~5 Go |

`qwen3.6:35b` est un modèle « MoE » : 35 milliards de paramètres, mais seulement 3 milliards travaillent à chaque mot. Il déborde de la carte graphique sur la RAM et reste rapide, avec une qualité d'écriture bien meilleure que le 9B. S'il est trop lent sur un PC (carte de 8 Go par exemple), forcer `-Modele qwen3.5:9b`, qui tient entièrement dans la carte.

« Qwen 3.7 » n'existe pas sur Ollama. Les versions actuelles sont qwen3.5, 3.6, 3.8 et qwen4.

## Carte AMD (RX 7700 XT)

Ollama prend en charge la RX 7700 XT sous Windows. Il faut juste un pilote Radeon (Adrenalin) à jour avant le premier lancement.
Les modèles 27B (18 Go) ne tiennent pas dans 12 Go : ils marcheraient en débordant sur la RAM, mais beaucoup plus lentement.

## Options

Depuis un terminal dans le dossier :

```
Lancer-Assistant.bat -Modele qwen3.8:27b      # forcer un modèle
Lancer-Assistant.bat -Modele pseudo/mon-modele   # un modèle perso publié sur ollama.com
Lancer-Assistant.bat -SansReflexion            # réponses plus rapides, sans phase de réflexion
```

L'appli Ollama (icône dans la barre des tâches) a aussi sa propre fenêtre de chat : on peut y choisir le modèle « agence ».

## Fichiers

- `Assistant-Agence.exe` : lanceur (contient le script ci-dessous).
- `Lancer-Assistant.bat` + `lancer-qwen.ps1` : même chose en version lisible et modifiable.
- `main.go` : source de l'exe, à construire avec `GOOS=windows GOARCH=amd64 go build -o Assistant-Agence.exe .` (l'exe n'est pas dans le dépôt).
