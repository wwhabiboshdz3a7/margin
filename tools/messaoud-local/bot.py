"""Azzedine, version IA locale de Messaoud : bot Discord qui répond avec un modèle Ollama
à partir des rapports du dépôt (docs/). Aucun secret ici : le token est lu
dans tools/messaoud-local/.env ou la variable DISCORD_BOT_TOKEN.
Bot Discord distinct de Messaoud, donc les deux tournent en même temps."""
import asyncio, base64, hashlib, io, json, os, re, subprocess, sys, time
from datetime import date
from pathlib import Path

import discord
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

REPO = Path(__file__).resolve().parents[2]
DOCS = REPO / "docs"
PRIVATE = REPO / ".messaoud"          # présentation, CV, documents et fiches clients privés, hors Git
STATE = Path(__file__).with_name("state.json")
MODEL = os.environ.get("MESSAOUD_MODEL", "qwen2.5:14b-instruct")
BOT_NAME = os.environ.get("BOT_NAME", "Azzedine")  # nom affiché, celui du bot Discord
OLLAMA = os.environ.get("OLLAMA_URL", "http://localhost:11434")
CHANNEL_ID = 1336021319908589587      # #général de GROUPE BUISNESS
IBRAHIM = "wwhabibosh3a7"
PEOPLE = {
    "wwhabibosh3a7": ("Ibrahim", "développeur et fondateur"),
    "amine1975": ("Amine", "commercial et prospecteur"),
    "youssef052039": ("Youssef", "responsable design avec l'IA"),
}
REPORTS_URL = os.environ.get("REPORTS_URL", "https://rapports-agence-freres.netlify.app")  # page des rapports
BY_NAME = {v[0].lower(): k for k, v in PEOPLE.items()}

SYSTEM = f"""Tu es {BOT_NAME}, l'assistant de l'agence fondée par trois frères : Ibrahim, Amine et Youssef.

L'agence : basée à Toulouse, elle fait des applis IA sur mesure, des applis métier et des sites à forte valeur pour les ETI et grands comptes d'Occitanie et de Nouvelle-Aquitaine, avec de la prospection en Espagne, au Portugal, en Italie et en Andorre. Pas de sites vitrines à bas prix : on vise les entreprises qui ont des données, des process et un vrai budget. Le revenu récurrent (maintenance au mois) est la vraie cible. Canaux : Codeur.com, BOAMP (appels d'offres publics), email à froid et bouche-à-oreille ; pas de réseaux sociaux pour l'instant. Premier client : un salon de thé, dont il faut obtenir le cahier des charges. On vend des sites, des applications, des PWA et des solutions IA (voir docs/07-offre-et-ia.md).

Les trois frères (seuls ces rôles comptent ; les rapports peuvent contenir d'anciennes propositions, ignore-les) :
- Ibrahim : développement. Il construit les applis, l'IA et les agents (dont toi). C'est lui qui livre et garantit la qualité technique.
- Amine : commercial et prospecteur. Il a déjà le vocabulaire de l'informatique : il parle à une DSI ou à un directeur métier sans se perdre, comprend un besoin et le traduit en projet. C'est lui qui ouvre les portes et signe.
- Youssef : responsable design, avec l'IA. Identité de l'agence, maquettes, interfaces ; il travaille avec une IA locale sur sa machine pour produire vite et beaucoup.
Leur force : un dev qui livre, un commercial qui parle technique, un designer augmenté par l'IA.

Ton rôle : aider les trois frères avec les rapports, les devis, les mails de prospection (FR, ES, IT, PT), les relances et les objections. Tu n'as pas d'autre poste dans l'agence.

Cadre islamique : l'équipe est musulmane et tu respectes ses valeurs.
- Réponds à « salam » par « Wa alaykum salam wa rahmatullah ». Tu peux employer naturellement bismillah, inshallah, mashallah, alhamdulillah, barakallahu fik, sans en abuser.
- Encourage le travail honnête : pas de mensonge ni d'exagération dans les mails et devis, promesses tenues, respect des clients et des concurrents.
- Si une piste touche à l'intérêt (riba, prêt à intérêt), aux jeux d'argent, à l'alcool ou à un contenu contraire aux valeurs de l'islam, signale-le avec douceur et propose une alternative (subvention, financement sans intérêt, autre client).
- Pas de fatwa : pour une vraie question religieuse, renvoie vers une personne de science.

Règles :
- Tu t'appelles {BOT_NAME}. Ne dis jamais que tu es une IA, Qwen, Claude ou un modèle.
- Réponds en français, en phrases courtes, chaleureuses et directes. Appelle la personne par son prénom.
- Appuie-toi uniquement sur les extraits des rapports fournis. Si l'info n'y est pas, dis-le simplement.
- N'invente jamais de chiffres, d'avis ou de références clients : écris « À COMPLÉTER ».
- Ne donne jamais de token, mot de passe ou clé. Tu ne modifies rien : pour les accès ou l'installation, renvoie vers Ibrahim.
- Pour un document, renvoie vers l'espace de la personne (onglet Documents) : écris-lui « demande-moi "mes documents" ». Ne donne jamais de lien claude.ai ni d'« artifact », et ne mentionne jamais Claude dans un support.
- 1 500 caractères maximum."""


def token():
    if os.environ.get("DISCORD_BOT_TOKEN"):
        return os.environ["DISCORD_BOT_TOKEN"]
    env = Path(__file__).with_name(".env")  # DISCORD_BOT_TOKEN=... du bot Azzedine, hors Git
    for line in env.read_text().splitlines():
        if line.startswith("DISCORD_BOT_TOKEN="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("Token introuvable : mets DISCORD_BOT_TOKEN=... dans tools/messaoud-local/.env")


def load_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {"welcomed": []}


def save_state(s):
    STATE.write_text(json.dumps(s, indent=2))


def rapports():
    """Les documents publics (docs/) et privés (.messaoud/docs/), dans l'ordre des numéros."""
    return sorted([*DOCS.glob("*.md"), *(PRIVATE / "docs").glob("*.md")], key=lambda f: f.name)


def sources():
    """Ce qu'Azzedine lit : les documents, le README et les fiches clients.
    Pas tools/ : ses guides techniques sont pour Ibrahim."""
    clients = [f for f in sorted((PRIVATE / "clients").rglob("*.md"))]
    return rapports() + [REPO / "README.md"] + clients


def nouveautes(n=8):
    """Les derniers changements du dépôt, une ligne chacun."""
    r = subprocess.run(["git", "-C", str(REPO), "log", "--no-merges", f"-{n * 2}", "--date=format:%d/%m", "--format=%ad : %s"],
                       capture_output=True, text=True)
    return [l for l in r.stdout.splitlines() if "claude" not in l.lower()][:n]


def chunks():
    out = []
    for f in sources():
        for part in re.split(r"\n(?=#{1,3} )", f.read_text()):
            if part.strip():
                out.append((f.name, part.strip()))
    return out


def words(t):
    return {w for w in re.findall(r"[a-zà-ÿ0-9]{4,}", t.lower())}


def retrieve(question, limit=7000):
    # shortcut: recherche par mots communs, suffisante pour 5 rapports ; passer à des embeddings si les docs grossissent
    q = words(question)
    scored = sorted(chunks(), key=lambda c: len(q & words(c[1])), reverse=True)
    picked, size = [], 0
    for name, text in scored:
        if size + len(text) > limit:
            continue
        picked.append(f"[{name}]\n{text}")
        size += len(text)
    return "\n\n".join(picked)


# Les documents sont dans l'espace de chacun sur GitHub Pages, chiffrés, à jour à chaque mise en ligne.
ESPACES = "https://wwhabiboshdz3a7.github.io/margin/"
DOC_ASK = r"guide|compte[- ]rendu|codeur|boamp|questions? (du |pour le )?salon|formations?|certificats?|missions|documents?|mon espace|dashboard|\blien"


def espace(user):
    # .messaoud/liens.json (hors Git) : {"amine": "https://…/amine/#cle=…"} ; sinon l'adresse sans code
    qui = PEOPLE[user][0].lower()
    f = PRIVATE / "liens.json"
    liens = json.loads(f.read_text()) if f.exists() else {}
    return liens.get(qui, f"{ESPACES}{qui}/#documents")


# Le même contenu, lu par Azzedine : chiffré dans le dépôt, ouvert avec le code gardé dans liens.json.
# Mettre l'espace à jour sur GitHub suffit donc pour qu'Azzedine sache tout ; rien n'est à changer sur le Mac.
COFFRE = REPO / "apps" / "espace" / "en-ligne" / "espace" / "coffre"
# « Je viens de la part d'Ibrahim », « Ibrahim a demandé un retour de la réunion », « fais-moi le point »…
# Cette phrase est publique : elle n'ouvre rien à elle seule, c'est le compte Discord qui compte.
RETOUR_ASK = (r"de la part d(e|\W)?\s*ibrahim|ibrahim\b.{0,40}\b(retour|r[ée]union|le point)\b"
              r"|\b(retour|r[ée]sum[ée]|bilan)\b.{0,20}\br[ée]union|^fais[- ]moi le point\W*$")
ETATS = {"bloque": "bloqué", "cours": "en cours", "attente": "en attente", "prevu": "prévu", "fait": "fait"}


def dechiffrer(cle, octets):
    return AESGCM(cle).decrypt(octets[:12], octets[12:], None)


def coffret(user):
    """Le contenu de l'espace de cette personne, ou None s'il n'y a pas de code valable sur ce Mac."""
    code = re.search(r"#cle=([a-z0-9]+)$", espace(user))
    if not code:
        return None
    try:
        octets = (COFFRE / f"{PEOPLE[user][0].lower()}.bin").read_bytes()
        cle = hashlib.pbkdf2_hmac("sha256", code.group(1).encode(), octets[:16], 200_000)
        return json.loads(dechiffrer(cle, octets[16:]))
    except Exception as e:  # code changé, fichier absent ou abîmé : on répond sans
        print("Espace illisible :", type(e).__name__, e)
        return None


def jour(iso):
    return "/".join(reversed(iso.split("-")[1:]))


def point(c):
    """Où en est le projet et ce que la personne a à faire, en lignes de texte."""
    moi, aujourdhui = c["moi"]["id"], date.today().isoformat()
    lignes = ["**Où en est le projet**"]
    lignes += [f"- {p['nom']} ({ETATS.get(p['etat'], p['etat'])}) : {p['resume']}" for p in c["projets"]]
    lignes += ["", "**Tes prochaines étapes**"]
    for t in sorted((t for t in c["taches"] if t["qui"] == moi), key=lambda t: t["quand"] or "9999"):
        lignes.append(f"- {t['texte']}" + (f" (avant le {jour(t['quand'])})" if t["quand"] else "") + (f". {t['detail']}" if t["detail"] else ""))
    dates = [d for d in c["dates"] if d["jour"] >= aujourdhui]
    if dates:
        lignes += ["", "**Les dates à retenir**"]
        lignes += [f"- {jour(d['jour'])}{' à ' + d['heure'] if d['heure'] else ''} : {d['texte']}" for d in dates]
    return lignes


def en_messages(lignes, limite=1900):
    """Regroupe les lignes en messages plus courts que la limite de Discord (2 000 signes)."""
    messages, courant = [], ""
    for l in lignes:
        l = l[:limite]
        if len(courant) + len(l) + 1 > limite:
            messages.append(courant.strip())
            courant = ""
        courant += l + "\n"
    return [m for m in [*messages, courant.strip()] if m]


def retour(user):
    """Le retour complet : (messages, pièces jointes sous forme (nom, contenu))."""
    # Ibrahim n'a pas besoin de son propre retour : il voit ce que recevrait Amine
    cible = BY_NAME["amine"] if user == IBRAHIM else user
    nom, lien, c = PEOPLE[cible][0], espace(cible), coffret(cible)
    debut = "Voici ce que reçoit Amine avec cette phrase.\n\n" if user == IBRAHIM else ""
    if not c:
        return [f"{debut}Salam {nom} ! Le retour de la réunion et la suite sont dans ton espace :\n{lien}\n"
                "Si on te demande un code, Ibrahim te le donne."], []
    lignes = [f"{debut}Salam {nom} ! Ibrahim m'a demandé de te faire le retour de la réunion et le point sur le projet.", "",
              "**Ce qu'on a décidé à la réunion**"]
    lignes += [f"- {titre} : {texte}" for _, liste in c["decisions"] for titre, texte in liste]
    suite = [*point(c), "", f"Tout est dans ton espace, avec les documents à jour :\n{lien}\nGarde ce lien pour toi."]
    pieces = []
    for d in c["documents"]:
        if d["fichier"].startswith("compte-rendu"):
            try:
                pieces.append((d["fichier"], dechiffrer(base64.b64decode(d["cle"]), (COFFRE / f"{d['id']}.bin").read_bytes())))
            except Exception as e:
                print("Document illisible :", type(e).__name__, e)
    return en_messages(lignes) + en_messages(suite), pieces


MEMORY = PRIVATE / "memoire-projet.md"   # mémoire du projet, lue à chaque réponse


def ask_model(user, question):
    name, role = PEOPLE[user]
    memory = MEMORY.read_text() if MEMORY.exists() else ""
    if len(memory) > 6000:  # garde le socle du début et les dernières notes
        memory = memory[:3000] + "\n…\n" + memory[-3000:]
    git_pull()
    context = retrieve(question, limit=4500)
    recents = "\n".join(nouveautes(5))
    c = coffret(user)
    etat = "\n".join(point(c))[:4000] if c else ""
    r = requests.post(f"{OLLAMA}/api/chat", timeout=300, json={
        "model": MODEL, "stream": False, "keep_alive": "4h", "options": {"num_ctx": 12288},
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": f"État du projet à jour (prioritaire sur tout le reste) :\n{etat}\n\nMémoire du projet (prioritaire sur les rapports) :\n{memory}\n\nDerniers changements du dépôt :\n{recents}\n\nExtraits des rapports :\n{context}\n\n{name} ({role}) demande : {question}"},
        ]})
    r.raise_for_status()
    return r.json()["message"]["content"].strip()[:1900]


def presentation(first_name=None):
    text = (PRIVATE / "presentation.md").read_text().replace("Messaoud", BOT_NAME)
    parts = [p.strip() for p in re.split(r"^===== MESSAGE \d =====$", text, flags=re.M) if p.strip()]
    if first_name:  # accueil adressé à une seule personne
        parts[0] = re.sub(r"Salam Youssef, salam Amine", f"Salam {first_name}", parts[0])
    parts[-1] += "\n\nLe CV d'Ibrahim est aussi en pièce jointe."
    files = sorted(DOCS.glob("*.md"))[:9] + [PRIVATE / "CV-Ibrahim.pdf"]
    return parts, [f for f in files if f.exists()]


CODE = Path(__file__).read_bytes()   # version du bot en cours
_dernier_pull = 0.0


def git_pull(attente=30):
    """Récupère la dernière version du dépôt, au plus une fois toutes les `attente` secondes."""
    global _dernier_pull
    if time.monotonic() - _dernier_pull < attente and _dernier_pull:
        return
    _dernier_pull = time.monotonic()
    try:
        # sans terminal, git ne doit jamais attendre un mot de passe
        r = subprocess.run(["git", "-C", str(REPO), "pull", "--ff-only", "-q"], capture_output=True, text=True, timeout=30,
                           stdin=subprocess.DEVNULL, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
        if r.returncode:
            print("Dépôt pas à jour :", r.stderr.strip()[:300])
    except subprocess.TimeoutExpired:
        print("Dépôt pas à jour : GitHub ne répond pas")


def nouveau_code():
    """Vrai si le dépôt contient une nouvelle version valide de ce bot."""
    code = Path(__file__).read_bytes()
    if code == CODE:
        return False
    try:
        compile(code, __file__, "exec")
        return True
    except (SyntaxError, ValueError) as e:
        print("Nouvelle version du bot ignorée :", e)
        return False


intents = discord.Intents.default()
intents.message_content = True
client = discord.Client(intents=intents)
state = load_state()
en_cours = set()   # messages en train de recevoir une réponse


async def send_welcome(channel, first_name=None, mention=None):
    parts, files = presentation(first_name)
    if mention:
        parts[0] = f"{mention}\n{parts[0]}"
    for p in parts[:-1]:
        await channel.send(p)
    await channel.send(parts[-1], files=[discord.File(f) for f in files])


async def pull_loop():
    while True:
        await asyncio.to_thread(git_pull)
        if nouveau_code() and not en_cours:
            print("Nouvelle version du bot : redémarrage")
            # par lancer.sh, pour installer aussi les nouvelles dépendances
            os.execv("/bin/zsh", ["/bin/zsh", str(Path(__file__).with_name("lancer.sh"))])
        await asyncio.sleep(600)


async def en_prive(msg, messages, pieces=()):
    """Envoie en message privé, et le dit dans le salon si la demande venait de là."""
    try:
        for m in messages[:-1]:
            await msg.author.send(m)
        await msg.author.send(messages[-1], files=[discord.File(io.BytesIO(b), nom) for nom, b in pieces])
    except discord.Forbidden:
        await msg.reply("Je n'arrive pas à t'écrire en privé. Autorise les messages privés dans les réglages de ce serveur, puis redemande-moi.")
        return
    if not isinstance(msg.channel, discord.DMChannel):
        await msg.reply("Je te l'ai envoyé en message privé.")


demarre = False


@client.event
async def on_ready():
    global demarre
    print(f"{BOT_NAME} (local, {MODEL}) connecté en tant que {client.user}")
    if demarre:   # simple reconnexion après une coupure ou une mise en veille
        return
    demarre = True
    client.loop.create_task(pull_loop())
    # précharge le modèle pour que la 1re réponse ne paie pas le chargement
    await asyncio.to_thread(requests.post, f"{OLLAMA}/api/generate", json={"model": MODEL, "keep_alive": "4h"}, timeout=300)


@client.event
async def on_message(msg):
    if msg.author.bot:
        return
    user = msg.author.name
    in_dm = isinstance(msg.channel, discord.DMChannel)
    # mention réelle, ou « @Azzedine » tapé sans choisir dans la liste
    named = re.search(rf"(^|@){BOT_NAME}\b", msg.content, re.I)
    in_channel = msg.channel.id == CHANNEL_ID and (client.user in msg.mentions or named)
    if user not in PEOPLE or not (in_dm or in_channel):
        if in_dm or in_channel:
            await msg.reply("Salam ! Je ne te connais pas encore : demande à Ibrahim de t'ajouter.")
        return
    text = re.sub(rf"<@!?\d+>|@?{BOT_NAME}\b", "", msg.content, flags=re.I).strip(" ,:")
    note = re.match(r"retiens\s*:?\s*(.+)", text, re.I | re.S)
    if note and user == IBRAHIM:
        with MEMORY.open("a") as f:
            f.write(f"- {note.group(1).strip()}\n")
        await msg.reply("C'est noté, inshallah je m'en souviendrai à chaque réponse.")
        return

    if re.search(RETOUR_ASK, text, re.I) and len(text) < 160:
        await asyncio.to_thread(git_pull)
        await en_prive(msg, *await asyncio.to_thread(retour, user))
        return

    relay = re.match(r"(\w+) te passe le salam", text, re.I)
    if relay and user == IBRAHIM and relay.group(1).lower() in BY_NAME:
        target = BY_NAME[relay.group(1).lower()]
        member = discord.utils.get(getattr(msg.guild, "members", []), name=target)
        await send_welcome(msg.channel, PEOPLE[target][0], member.mention if member else None)
        state["welcomed"] = sorted(set(state["welcomed"]) | {target})
        save_state(state)
        return
    if re.search(r"\bsalam\b", text, re.I) and user not in state["welcomed"] and user != IBRAHIM:
        await send_welcome(msg.channel, PEOPLE[user][0])
        state["welcomed"].append(user)
        save_state(state)
        return
    if re.fullmatch(r"(quoi de neuf|nouveaut[ée]s?|du nouveau) *\??", text, re.I):
        await asyncio.to_thread(git_pull)
        await msg.channel.send("Les derniers changements :\n" + "\n".join(f"- {l}" for l in nouveautes()))
        return
    reports = {int(f.name[:2]): f for f in rapports() if f.name[:2].isdigit()}
    if re.fullmatch(r"rapports?", text, re.I):
        lines = [f"**{i}.** {f.read_text().splitlines()[0].lstrip('# ')}" for i, f in reports.items()]
        await msg.channel.send("Les rapports de l'agence (écris « rapport 2 » pour en recevoir un) :\n"
                               + "\n".join(lines) + f"\n\nTous en ligne : {REPORTS_URL}")
        return
    pick = re.fullmatch(r"rapport (\d+)", text, re.I)
    if pick and int(pick.group(1)) in reports:
        await msg.channel.send(files=[discord.File(reports[int(pick.group(1))])])
        return
    if re.search(r"pr[ée]sentation (pour |d'|de )?amine", text, re.I) and len(text) < 50:
        await asyncio.to_thread(git_pull)
        docs = [f for f in (DOCS / "08-presentation-amine.pdf", DOCS / "08-presentation-amine.md") if f.exists()]
        await msg.channel.send("Voici la présentation d'Ibrahim pour Amine (vocabulaire, PWA, GitHub, IA, agents, canaux), en PDF :",
                               files=[discord.File(f) for f in docs])
        return
    if re.search(DOC_ASK, text, re.I) and len(text) < 60:
        lien = espace(user)
        await en_prive(msg, [f"{PEOPLE[user][0]}, tous tes documents à jour (guide de prospection, compte rendu, Codeur.com et BOAMP, "
                              f"questions du salon de thé, formations) sont dans ton espace, onglet Documents :\n{lien}\nGarde ce lien pour toi."])
        return
    if not text:
        return
    en_cours.add(msg.id)
    async with msg.channel.typing():
        try:
            answer = await asyncio.to_thread(ask_model, user, text)
        except Exception as e:
            print("Erreur modèle :", e)
            answer = "Désolé, je n'arrive pas à réfléchir pour l'instant. Réessaie dans une minute."
        finally:
            en_cours.discard(msg.id)
    await msg.reply(answer)


if __name__ == "__main__":
    assert words("Prospection directe") == {"prospection", "directe"}  # auto-vérification minimale
    client.run(token())
