#!/bin/zsh
# À lancer une seule fois sur le Mac : Azzedine démarre ensuite tout seul à l'ouverture de la session,
# se relance s'il s'arrête et suit GitHub sans rien à refaire.
#   installer.sh amine=CODE youssef=CODE        (codes des espaces, facultatifs, gardés hors de Git)
# Il a sa propre copie du dépôt dans ~/.azzedine : macOS interdit à un programme lancé en arrière-plan
# de lire ~/Documents, et le travail en cours dans l'autre copie ne peut pas bloquer ses mises à jour.
# Relancer ce script recopie les documents privés modifiés depuis.
set -e
SOURCE="${AZZEDINE_SOURCE:-$HOME/Documents/hackatons/margin}"
DEST="$HOME/.azzedine/margin"
BOT="$DEST/tools/messaoud-local"
AGENT="agence.azzedine"
PLIST="$HOME/Library/LaunchAgents/$AGENT.plist"

[ -f "$BOT/.env" ] || [ -f "$SOURCE/tools/messaoud-local/.env" ] || {
  echo "Je ne trouve pas le fichier .env d'Azzedine dans $SOURCE/tools/messaoud-local. Rien n'a été changé."; exit 1; }

umask 077
mkdir -p "$HOME/.azzedine" "$HOME/Library/LaunchAgents"
if [ -d "$DEST/.git" ]; then
  git -C "$DEST" fetch -q origin main && git -C "$DEST" reset -q --hard origin/main
else
  git clone -q --single-branch --branch main https://github.com/wwhabiboshdz3a7/margin.git "$DEST"
fi

# Ce qui n'est pas sur GitHub : le token, la mémoire et les documents privés
for f in .env state.json; do
  [ -f "$BOT/$f" ] || [ ! -f "$SOURCE/tools/messaoud-local/$f" ] || cp "$SOURCE/tools/messaoud-local/$f" "$BOT/$f"
done
mkdir -p "$DEST/.messaoud"
if [ -d "$SOURCE/.messaoud" ]; then
  garder=()
  # une fois installé, c'est lui qui tient sa mémoire (« retiens … ») : on ne l'écrase pas
  [ -f "$DEST/.messaoud/memoire-projet.md" ] && garder=(--exclude memoire-projet.md)
  rsync -a --update "${garder[@]}" "$SOURCE/.messaoud/" "$DEST/.messaoud/"
fi

/usr/bin/env python3 - "$DEST/.messaoud/liens.json" "$@" <<'PY'
import json, os, re, sys
chemin, *codes = sys.argv[1:]
liens = json.load(open(chemin)) if os.path.exists(chemin) else {}
for c in codes:
    m = re.fullmatch(r"(amine|youssef)=([a-z0-9]{27})", c)
    if not m:
        sys.exit("Code mal recopié : " + c.split("=")[0])
    liens[m[1]] = f"https://wwhabiboshdz3a7.github.io/margin/{m[1]}/#cle={m[2]}"
json.dump(liens, open(chemin, "w"), indent=1)
PY

# Arrête l'ancien Azzedine lancé à la main, et seulement lui
for p in $(pgrep -f 'bot\.py' || true); do
  if lsof -a -p "$p" -d cwd -Fn 2>/dev/null | grep -q 'tools/messaoud-local$'; then kill "$p" || true; fi
done

cat > "$PLIST" <<FIN
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$AGENT</string>
  <key>ProgramArguments</key><array><string>/bin/zsh</string><string>$BOT/lancer.sh</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$HOME/.azzedine/azzedine.log</string>
  <key>StandardErrorPath</key><string>$HOME/.azzedine/azzedine.log</string>
</dict></plist>
FIN
: > "$HOME/.azzedine/azzedine.log"
launchctl bootout "gui/$(id -u)/$AGENT" 2>/dev/null || true
sleep 2
launchctl bootstrap "gui/$(id -u)" "$PLIST"

echo "Azzedine démarre, le premier lancement prend une ou deux minutes…"
for i in {1..90}; do
  if grep -q "connecté en tant que" "$HOME/.azzedine/azzedine.log"; then
    echo "C'est bon : Azzedine est en ligne, et il démarrera tout seul avec le Mac."
    exit 0
  fi
  sleep 2
done
echo "Il n'est pas encore en ligne. Voici ce qu'il dit :"
tail -n 15 "$HOME/.azzedine/azzedine.log"
exit 1
