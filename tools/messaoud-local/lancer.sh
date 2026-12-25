#!/bin/zsh
# Lance Azzedine (IA locale). Peut tourner en même temps que Messaoud.
# Une fois installé (installer.sh), le Mac lance ce script tout seul à l'ouverture de la session.
cd "$(dirname "$0")"
ICI="$PWD"
CHEZ_LUI="$HOME/.azzedine/margin"
AGENT="agence.azzedine"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"   # au démarrage du Mac, le PATH est presque vide

if [ "$ICI" != "$CHEZ_LUI/tools/messaoud-local" ] && [ -f "$HOME/Library/LaunchAgents/$AGENT.plist" ]; then
  # déjà installé : on relance celui-là, sinon Azzedine répondrait deux fois
  launchctl kickstart -k "gui/$(id -u)/$AGENT" && echo "Azzedine est relancé. Il démarre maintenant tout seul avec le Mac."
  exit
fi

if [ "$ICI" = "$CHEZ_LUI/tools/messaoud-local" ]; then
  # Cette copie du dépôt ne sert qu'à lui : elle suit GitHub à l'identique. Sans réseau, il garde la version d'avant.
  export GIT_TERMINAL_PROMPT=0
  git fetch -q origin main && git reset -q --hard origin/main
fi

# (Ré)installe les dépendances au premier lancement et quand leur liste change
if ! cmp -s requirements.txt .venv/installe.txt; then
  [ -x .venv/bin/python ] || python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt && cp requirements.txt .venv/installe.txt
fi
pgrep -x ollama >/dev/null || (ollama serve >/dev/null 2>&1 &)
exec .venv/bin/python -u bot.py
