#!/bin/zsh
# Lance Messaoud en IA locale. Arrête d'abord la version Claude (même token).
cd "$(dirname "$0")"
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; }
pgrep -x ollama >/dev/null || (ollama serve >/dev/null 2>&1 &)
exec .venv/bin/python bot.py
