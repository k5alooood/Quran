param(
  [string]$RtmpUrl = $env:TELEGRAM_RTMP_URL,
  [string]$BannerPath = (Join-Path $PSScriptRoot "..\docs\banner-v7.jpg")
)

if (-not $RtmpUrl) {
  Write-Error "Please provide -RtmpUrl or set `$env:TELEGRAM_RTMP_URL (e.g. rtmps://dc4-1.rtmp.t.me/s/YOUR_KEY)."
  exit 1
}

if (-not (Test-Path $BannerPath)) {
  Write-Error "Banner image not found at: $BannerPath"
  exit 1
}

# Prevent duplicate ffmpeg instances from fighting over the same Telegram Stream Key
Get-Process ffmpeg -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

$streams = @(
  "https://stream.radiojar.com/8s5u5tpdtwzuv"
)

$idx = 0
Write-Host "Starting QuranKareem.live Telegram Channel RTMPS stream (Ctrl+C to stop)..." -ForegroundColor Yellow

while ($true) {
  $src = $streams[$idx % $streams.Count]
  Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Connecting (2-stage buffered pipe) to: $src" -ForegroundColor Cyan

  $pipeline = "ffmpeg -hide_banner -loglevel error -reconnect 1 -reconnect_streamed 1 -reconnect_delay_max 5 -i `"$src`" -f s16le -ar 44100 -ac 2 - | ffmpeg -hide_banner -loglevel warning -stats -thread_queue_size 1024 -re -loop 1 -framerate 30 -i `"$BannerPath`" -thread_queue_size 1024 -re -f s16le -ar 44100 -ac 2 -i pipe:0 -map 0:v -map 1:a -c:v libx264 -preset ultrafast -tune zerolatency -x264-params keyint=60:min-keyint=60:scenecut=0:rc-lookahead=0:nal-hrd=cbr -vf scale=640:360,format=yuv420p -r 30 -b:v 600k -minrate 600k -maxrate 600k -bufsize 1200k -c:a aac -profile:a aac_low -b:a 128k -ar 44100 -ac 2 -flvflags no_duration_filesize -f flv `"$RtmpUrl`""

  & cmd.exe /c $pipeline

  Get-Process ffmpeg -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  $idx++
  Write-Warning "Stream ended or dropped. Reconnecting in 3 seconds..."
  Start-Sleep -Seconds 3
}
