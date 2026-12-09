#!/usr/bin/env bash
set -euo pipefail

# Extraction des vidéos sources ./videos/<scene>.mp4 vers ./frames/<scene>/0001.webp
# et génération de ./data/frames.json
# Usage : bash scripts/extract-frames.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VIDEOS_DIR="$ROOT_DIR/videos"
FRAMES_DIR="$ROOT_DIR/frames"
DATA_DIR="$ROOT_DIR/data"
OUTPUT_JSON="$DATA_DIR/frames.json"

FPS=24
WIDTH_DESKTOP=1280   # largeur des vidéos sources (inutile d'agrandir)
WIDTH_MOBILE=720
QUALITY=72
# Ordre des scènes = ordre des sections du site
SCENES=("hero" "about" "walk" "skills" "missions" "parcours" "contact")

# Filigranes à masquer (vidéos générées avec CapCut) : "scene=x:y:largeur:hauteur"
# Coordonnées en pixels sur la vidéo source 1280x720.
DELOGO=("hero=12:14:132:38")

delogo_filter() {
  local scene="$1"
  for entry in "${DELOGO[@]}"; do
    if [[ "${entry%%=*}" == "$scene" ]]; then
      IFS=: read -r x y w h <<< "${entry#*=}"
      echo "delogo=x=${x}:y=${y}:w=${w}:h=${h},"
      return
    fi
  done
}

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Erreur : ffmpeg n'est pas installé ou introuvable dans le PATH." >&2
  exit 1
fi

mkdir -p "$FRAMES_DIR" "$DATA_DIR"

echo "Extraction des séquences vidéo (${FPS} fps, WebP qualité ${QUALITY})..."

json_entries=()

for scene in "${SCENES[@]}"; do
  video_file="$VIDEOS_DIR/${scene}.mp4"
  scene_dir="$FRAMES_DIR/${scene}"
  mobile_dir="$scene_dir/mobile"

  if [[ ! -f "$video_file" ]]; then
    echo "⚠️  Vidéo absente : $video_file (scène '$scene' ignorée, count=0)"
    json_entries+=("    \"${scene}\": { \"count\": 0, \"mobileCount\": 0, \"path\": \"frames/${scene}\", \"mobilePath\": \"frames/${scene}/mobile\" }")
    continue
  fi

  rm -rf "$scene_dir"
  mkdir -p "$scene_dir" "$mobile_dir"

  pre="$(delogo_filter "$scene")"

  echo "🎬 Extraction desktop (${WIDTH_DESKTOP}px) : $video_file -> $scene_dir"
  ffmpeg -nostdin -y -loglevel warning -i "$video_file" \
    -vf "${pre}fps=${FPS},scale=${WIDTH_DESKTOP}:-2:flags=lanczos" \
    -c:v libwebp -quality "${QUALITY}" -preset picture -an \
    "$scene_dir/%04d.webp"

  echo "📱 Extraction mobile (${WIDTH_MOBILE}px) : $video_file -> $mobile_dir"
  ffmpeg -nostdin -y -loglevel warning -i "$video_file" \
    -vf "${pre}fps=${FPS},scale=${WIDTH_MOBILE}:-2:flags=lanczos" \
    -c:v libwebp -quality "${QUALITY}" -preset picture -an \
    "$mobile_dir/%04d.webp"

  desktop_count=$(find "$scene_dir" -maxdepth 1 -type f -name '*.webp' | wc -l | tr -d ' ')
  mobile_count=$(find "$mobile_dir" -maxdepth 1 -type f -name '*.webp' | wc -l | tr -d ' ')

  echo "✅ $scene : ${desktop_count} images desktop, ${mobile_count} images mobile."
  json_entries+=("    \"${scene}\": { \"count\": ${desktop_count}, \"mobileCount\": ${mobile_count}, \"path\": \"frames/${scene}\", \"mobilePath\": \"frames/${scene}/mobile\" }")
done

{
  echo "{"
  echo "  \"fps\": ${FPS},"
  echo "  \"quality\": ${QUALITY},"
  echo "  \"desktopWidth\": ${WIDTH_DESKTOP},"
  echo "  \"mobileWidth\": ${WIDTH_MOBILE},"
  echo "  \"scenes\": {"
  for i in "${!json_entries[@]}"; do
    if [[ $i -lt $((${#json_entries[@]} - 1)) ]]; then
      echo "${json_entries[$i]},"
    else
      echo "${json_entries[$i]}"
    fi
  done
  echo "  }"
  echo "}"
} > "$OUTPUT_JSON"

echo "📄 Manifeste généré : $OUTPUT_JSON"
