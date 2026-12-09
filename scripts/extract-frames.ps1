# Extraction des vidéos ./videos/<scene>.mp4 vers ./frames/<scene>/0001.webp
# et génération de ./data/frames.json (version Windows / PowerShell).
# Usage :  powershell -ExecutionPolicy Bypass -File scripts\extract-frames.ps1
# Prérequis : ffmpeg dans le PATH  ->  winget install Gyan.FFmpeg

$ErrorActionPreference = 'Stop'

$Root      = Split-Path -Parent $PSScriptRoot
$VideosDir = Join-Path $Root 'videos'
$FramesDir = Join-Path $Root 'frames'
$OutJson   = Join-Path $Root 'data\frames.json'

$Fps          = 24
$WidthDesktop = 1280
$WidthMobile  = 720
$Quality      = 72
# Ordre des scènes = ordre des sections du site
$Scenes = @('hero', 'about', 'walk', 'skills', 'missions', 'parcours', 'contact')
# Filigranes à masquer (vidéos CapCut), coordonnées sur la vidéo source 1280x720
$Delogo = @{ 'hero' = 'delogo=x=12:y=14:w=132:h=38,' }

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Error "ffmpeg est introuvable. Installez-le avec : winget install Gyan.FFmpeg"
}

New-Item -ItemType Directory -Force -Path $FramesDir | Out-Null
$entries = @()

foreach ($scene in $Scenes) {
  $video     = Join-Path $VideosDir "$scene.mp4"
  $sceneDir  = Join-Path $FramesDir $scene
  $mobileDir = Join-Path $sceneDir 'mobile'

  if (-not (Test-Path $video)) {
    Write-Host "Vidéo absente : $video (scène '$scene' ignorée)"
    $entries += "    `"$scene`": { `"count`": 0, `"mobileCount`": 0, `"path`": `"frames/$scene`", `"mobilePath`": `"frames/$scene/mobile`" }"
    continue
  }

  if (Test-Path $sceneDir) { Remove-Item -Recurse -Force $sceneDir }
  New-Item -ItemType Directory -Force -Path $mobileDir | Out-Null
  $pre = if ($Delogo.ContainsKey($scene)) { $Delogo[$scene] } else { '' }

  Write-Host "Extraction $scene (desktop ${WidthDesktop}px, mobile ${WidthMobile}px)..."
  ffmpeg -nostdin -y -loglevel warning -i $video -vf "${pre}fps=$Fps,scale=${WidthDesktop}:-2:flags=lanczos" -c:v libwebp -quality $Quality -preset picture -an (Join-Path $sceneDir '%04d.webp')
  ffmpeg -nostdin -y -loglevel warning -i $video -vf "${pre}fps=$Fps,scale=${WidthMobile}:-2:flags=lanczos" -c:v libwebp -quality $Quality -preset picture -an (Join-Path $mobileDir '%04d.webp')

  $count  = (Get-ChildItem $sceneDir -Filter *.webp -File).Count
  $mcount = (Get-ChildItem $mobileDir -Filter *.webp -File).Count
  Write-Host "  -> $count images desktop, $mcount images mobile"
  $entries += "    `"$scene`": { `"count`": $count, `"mobileCount`": $mcount, `"path`": `"frames/$scene`", `"mobilePath`": `"frames/$scene/mobile`" }"
}

$json = "{`n  `"fps`": $Fps,`n  `"quality`": $Quality,`n  `"desktopWidth`": $WidthDesktop,`n  `"mobileWidth`": $WidthMobile,`n  `"scenes`": {`n" + ($entries -join ",`n") + "`n  }`n}`n"
[System.IO.File]::WriteAllText($OutJson, $json, (New-Object System.Text.UTF8Encoding $false))
Write-Host "Manifeste généré : $OutJson"
