# Installer Sellbird sur un PC Windows

Guide technique, à suivre avec Ibrahim en partage d'écran. Vérifié dans le code de Sellbird au commit `b9787e4` (11 décembre 2026). **Pas encore essayé sur un vrai PC Windows.**

## 1. Installer

Dans PowerShell :

```powershell
winget install -e --id Git.Git
winget install -e --id Python.Python.3.13
irm https://claude.ai/install.ps1 | iex
```

Ferme PowerShell, rouvre-le, puis :

```powershell
cd $HOME\Documents
git clone https://github.com/ethanplusai/sellbird.git
cd sellbird
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
copy .env.example .env
```

Si PowerShell refuse `Activate.ps1`, lance `Set-ExecutionPolicy -Scope Process Bypass` puis recommence.

## 2. Choisir l'IA

Sellbird n'a que deux réglages officiels : un abonnement Claude, ou un abonnement ChatGPT avec Codex. **Codex est refusé sous Windows.** Il n'y a pas de réglage pour une clé compatible OpenAI ni pour un modèle local.

Il existe un détour. Sellbird appelle le programme `claude` et lui laisse les variables d'adresse et de clé. On peut donc l'envoyer vers un autre service qui parle le même format.

| Choix | Dans `.env` | `brain.model` |
|---|---|---|
| A. Abonnement (officiel) | rien, puis `claude login` | vide |
| B. OpenRouter | voir plus bas | `qwen/qwen4-35b-a3b` |
| C. Ollama, sur le PC | voir plus bas | `qwen3.5:9b` |

**B. OpenRouter** (l'adresse finit par `/api`, pas `/api/v1`) :

```
ANTHROPIC_BASE_URL=https://openrouter.ai/api
ANTHROPIC_AUTH_TOKEN=la-clé-openrouter
ANTHROPIC_API_KEY=
```

**Inferway** propose aussi le format attendu (`/v1/messages`). L'adresse serait `https://api.inferway.ai`, mais ce n'est pas testé, et ses conditions restreignent les messages non sollicités. À garder pour des essais sans envoi : voir le [comparatif](../../docs/11-choix-ia.md).

**C. Ollama** :

```
ANTHROPIC_BASE_URL=http://localhost:11434
ANTHROPIC_AUTH_TOKEN=ollama
ANTHROPIC_API_KEY=
```

Pour C, augmente aussi le contexte d'Ollama, souvent trop court par défaut : `setx OLLAMA_CONTEXT_LENGTH 16384`, puis relance Ollama.

Puis, dans `sellbird.local.yaml` (créé à l'étape 3) :

```yaml
brain:
  provider: claude
  model: qwen/qwen4-35b-a3b
```

Ce qu'il faut savoir sur B et C :

- **Testé** : le module d'IA de Sellbird, lancé avec ces variables et ces noms de modèles vers un faux serveur local, reçoit et lit la réponse.
- **Pas testé** : la qualité des mails avec un vrai Qwen. Compare dix brouillons avec ceux du Mac avant d'envoyer.
- OpenRouter prévient que ce programme n'est garanti qu'avec les modèles de son éditeur. Une mise à jour peut casser le détour.
- Sans abonnement connecté, Sellbird ne lit plus de quota. Il se limite à son propre compteur d'appels. Mets donc une limite de dépense sur la clé.

## 3. Régler

```powershell
sellbird train https://adresse-du-site
sellbird signals --confirm free
sellbird discover
sellbird dashboard
```

Laisse cette fenêtre ouverte. Dans une deuxième fenêtre, avec `.venv` activé : `sellbird run`.

À vérifier avant le premier envoi :

- `require_approval: true` : rien ne part sans clic ;
- `min_write_score: 60` ;
- `max_daily_sends` : 5 à 10 au début, 20 à 25 ensuite ;
- `postal_address` rempli ;
- une clé Reoon dans `.env` : sans vérificateur, les adresses devinées ne sont jamais utilisées ;
- une zone différente de celle d'Ibrahim (Irlande) ;
- les fuseaux horaires sur `Europe/Paris` ;
- signature « Amine, Tramontana ».

## 4. Sécurité

Le fichier `.env` contient les clés et les mots de passe. Il ne va ni sur GitHub, ni sur WhatsApp, ni sur Discord. Une clé par personne, pour pouvoir en couper une seule.

Sources : [Sellbird](https://github.com/ethanplusai/sellbird), [OpenRouter](https://openrouter.ai/docs/guides/claude-code-integration), [Ollama](https://docs.ollama.com/api/anthropic-compatibility.md).
