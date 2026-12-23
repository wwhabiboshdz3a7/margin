# Lanceur Qwen local (Ollama) - Projet Agence
# Installe Ollama si besoin, choisit le modèle selon la carte graphique,
# crée l'assistant "agence" (design + commercial) et ouvre la discussion.
#
# Forcer un modèle :  .\lancer-qwen.ps1 -Modele qwen3.8:27b
# (ou le nom de ton modèle perso publié sur ollama.com, ex. "pseudo/mon-modele")

param(
    [string]$Modele = "",
    [switch]$SansReflexion
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Host.UI.RawUI.WindowTitle = "Assistant Agence - Qwen local"

function Info($t)   { Write-Host "  $t" -ForegroundColor Cyan }
function Ok($t)     { Write-Host "  OK  $t" -ForegroundColor Green }
function Alerte($t) { Write-Host "  !!  $t" -ForegroundColor Yellow }

Write-Host ""
Write-Host "  === Assistant Agence : modèle Qwen en local ===" -ForegroundColor White
Write-Host ""

# 1. Ollama installé ?
function Trouver-Ollama {
    $cmd = Get-Command ollama -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $chemin = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
    if (Test-Path $chemin) { return $chemin }
    return $null
}

$ollama = Trouver-Ollama
if (-not $ollama) {
    Info "Ollama n'est pas installé. Installation en cours..."
    $winget = Get-Command winget -ErrorAction SilentlyContinue
    if ($winget) {
        winget install --id Ollama.Ollama -e --accept-source-agreements --accept-package-agreements
    } else {
        $setup = Join-Path $env:TEMP "OllamaSetup.exe"
        Info "Téléchargement de l'installateur officiel..."
        Invoke-WebRequest "https://ollama.com/download/OllamaSetup.exe" -OutFile $setup
        Start-Process $setup -ArgumentList "/SILENT" -Wait
    }
    $ollama = Trouver-Ollama
    if (-not $ollama) {
        Alerte "Installation non trouvée. Installe Ollama depuis https://ollama.com/download puis relance."
        Read-Host "Entrée pour quitter"; exit 1
    }
}
Ok "Ollama : $ollama"

# 2. Serveur Ollama démarré ?
function Serveur-Actif {
    try { Invoke-RestMethod "http://127.0.0.1:11434/api/version" -TimeoutSec 2 | Out-Null; return $true }
    catch { return $false }
}
if (-not (Serveur-Actif)) {
    Info "Démarrage du serveur Ollama..."
    Start-Process $ollama -ArgumentList "serve" -WindowStyle Hidden
    for ($i = 0; $i -lt 30 -and -not (Serveur-Actif); $i++) { Start-Sleep -Seconds 1 }
    if (-not (Serveur-Actif)) { Alerte "Le serveur Ollama ne répond pas."; Read-Host "Entrée pour quitter"; exit 1 }
}
Ok "Serveur Ollama actif"

# 3. Choix du modèle selon la mémoire vidéo (NVIDIA, AMD, Intel)
$vramGo = 0
$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($smi) {
    try {
        $mo = (& nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits | Select-Object -First 1).Trim()
        $vramGo = [math]::Round([int]$mo / 1024)
    } catch { }
}
if ($vramGo -eq 0) {
    # AMD / Intel : la valeur WMI (AdapterRAM) plafonne à 4 Go, on lit donc le registre du pilote.
    try {
        $cle = "HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}"
        $max = 0
        foreach ($k in (Get-ChildItem $cle -ErrorAction SilentlyContinue | Where-Object { $_.PSChildName -match '^\d{4}$' })) {
            $p = Get-ItemProperty $k.PSPath -ErrorAction SilentlyContinue
            if (-not $p) { continue }
            $v = $p.'HardwareInformation.qwMemorySize'
            if (-not $v) { $v = $p.'HardwareInformation.MemorySize'; if ($v -is [byte[]]) { $v = [BitConverter]::ToUInt32($v, 0) } }
            if ($v -and [uint64]$v -gt $max) { $max = [uint64]$v; $nomGpu = $p.'DriverDesc' }
        }
        if ($max -gt 0) { $vramGo = [math]::Round($max / 1GB) }
    } catch { }
}
if ($vramGo -gt 0) { Ok ("Carte graphique : " + ("$nomGpu " -replace "^ $", "") + "$vramGo Go de mémoire vidéo") }
else { Alerte "Mémoire vidéo non détectée. Petit modèle par défaut (forçable avec -Modele)." }

# Mémoire vive : un modèle « MoE » (35B dont 3B actifs) peut se répartir entre carte graphique et RAM
# et rester rapide, car seule une petite partie travaille à chaque mot.
$ramGo = 0
try { $ramGo = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB) } catch { }
if ($ramGo -gt 0) { Ok "Mémoire vive : $ramGo Go" }

if (-not $Modele) {
    if     ($vramGo -ge 40)                                  { $Modele = "qwen4" ;        $ctx = 65536 }
    elseif ($vramGo -ge 20)                                  { $Modele = "qwen3.8:27b" ;  $ctx = 32768 }
    elseif ($vramGo -ge 8 -and ($vramGo + $ramGo) -ge 40)    { $Modele = "qwen3.6:35b" ;  $ctx = 16384 }  # ex. 12 Go de VRAM + 32 Go de RAM
    elseif ($vramGo -ge 8)                                   { $Modele = "qwen3.5:9b" ;   $ctx = 16384 }
    else                                                     { $Modele = "qwen3:8b" ;     $ctx = 16384 }
} else { $ctx = 32768 }
Ok "Modèle choisi : $Modele"

# 4. Téléchargement (une seule fois, reprend s'il a été coupé)
Info "Téléchargement / vérification du modèle (la première fois peut être long)..."
& $ollama pull $Modele
if ($LASTEXITCODE -ne 0) {
    Alerte "Échec du téléchargement de $Modele. Mets Ollama à jour (https://ollama.com/download) puis relance."
    Read-Host "Entrée pour quitter"; exit 1
}

# 5. Assistant "agence" avec consignes design + commercial
$consignes = @"
Tu es l'assistant de notre agence web (sites, applications, applications IA) basée à Toulouse.
Tu aides sur deux sujets : le design (identité visuelle, maquettes, UX, choix de couleurs et typos)
et le commercial (prospection, cold emails, propositions, devis, relances, réponses aux objections).
Tu réponds en français, de façon directe et concrète, sans remplissage.
Quand on te demande un texte à envoyer, donne-le prêt à copier. Quand une info manque, pose une question courte.
"@
$modelfile = Join-Path $env:TEMP "agence-modelfile.txt"
@"
FROM $Modele
PARAMETER num_ctx $ctx
PARAMETER temperature 0.7
SYSTEM """$consignes"""
"@ | ForEach-Object { [IO.File]::WriteAllText($modelfile, $_, (New-Object System.Text.UTF8Encoding $false)) }

& $ollama create agence -f $modelfile | Out-Null
if ($LASTEXITCODE -ne 0) { Alerte "Création de l'assistant impossible, on lance le modèle brut."; $nom = $Modele } else { $nom = "agence" }
Ok "Assistant prêt : $nom"

# 6. Discussion
Write-Host ""
Write-Host "  Tape ton message puis Entrée.  /bye pour quitter,  /clear pour repartir de zéro." -ForegroundColor White
Write-Host '  Astuce : commence et termine par """ pour écrire sur plusieurs lignes.' -ForegroundColor DarkGray
Write-Host ""
if ($SansReflexion) { & $ollama run $nom --think=false } else { & $ollama run $nom }
