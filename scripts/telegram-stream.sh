#!/usr/bin/env bash
set -u

RTMP_URL="${TELEGRAM_RTMP_URL:-${1:-}}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BANNER_PATH="${BANNER_PATH:-$SCRIPT_DIR/../docs/banner-v7.jpg}"

if [ -z "$RTMP_URL" ]; then
  echo "Usage: TELEGRAM_RTMP_URL='rtmps://...' $0" >&2
  exit 1
fi

STREAMS=(
  "https://stream.radiojar.com/8s5u5tpdtwzuv"
)

IDX=0
while true; do
  SRC="${STREAMS[$((IDX % ${#STREAMS[@]}))]}"
  echo "[$(date '+%H:%M:%S')] Connecting (2-stage buffered pipe) to: $SRC"
  ffmpeg -hide_banner -loglevel error -reconnect 1 -reconnect_streamed 1 -reconnect_delay_max 5 -i "$SRC" -f s16le -ar 44100 -ac 2 - | \
    ffmpeg -hide_banner -loglevel warning -stats \
      -thread_queue_size 1024 -re -loop 1 -framerate 30 -i "$BANNER_PATH" \
      -thread_queue_size 1024 -re -f s16le -ar 44100 -ac 2 -i pipe:0 \
      -map 0:v -map 1:a \
      -c:v libx264 -preset ultrafast -tune zerolatency -x264-params "keyint=60:min-keyint=60:scenecut=0:rc-lookahead=0:nal-hrd=cbr" \
      -vf "scale=640:360,format=yuv420p" -r 30 -b:v 600k -minrate 600k -maxrate 600k -bufsize 1200k \
      -c:a aac -profile:a aac_low -b:a 128k -ar 44100 -ac 2 \
      -flvflags no_duration_filesize -f flv "$RTMP_URL" || true
  IDX=$((IDX + 1))
  sleep 3
done
