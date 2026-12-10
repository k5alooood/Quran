# Stream Validation Report

**Date:** 2026-12-11  
**Tools Used:** `tools/validate_streams.py`, `tools/build_worldwide_db.py` (Python HTTP/TLS + `ffprobe` audio stream verification)

## Summary Metrics
- **Seed & Reciter URLs Probed:** 20
- **Additional Worldwide Candidates Probed:** 55
- **Total Streams Probed:** 75
- **Verified HTTPS Streams:** 60 (`data/verified-streams.json`)
- **Failed / Quarantined Streams:** 15 (`data/failed-streams.json`)
- **Discovered Unprobed MP3Quran Reciters:** 187 (`data/unverified-streams.json`)
- **Countries Researched:** 65 (`data/country-coverage.json`)
- **Countries with Verified Streams:** 8 (`SA`, `AE`, `EG`, `KW`, `QA`, `BH`, `LB`, `MA`)

## Key Findings
- **Egypt (Cairo):** `https://stream.radiojar.com/8s5u5tpdtwzuv` returns HTTP 200 redirecting to `http://n0c.radiojar.com/...` (`audio/mpeg`). Backup `n8.radiojar.com` failed DNS (`getaddrinfo failed`).
- **UAE (Sharjah):** `https://live.kwikmotion.com/smcquranlive/quranradiolive/playlist.m3u8` verified `200 OK` (`aac`, `274ms`); `l3.itworkscdn.net` failed DNS (`11002`).
- **Saudi Arabia:** `https://live.kwikmotion.com/sbrksaquranradiolive/ksaquranradio/playlist.m3u8` verified `200 OK` (`aac`, `429ms`).
- **Palestine (Nablus):** `http://www.quran-radio.org:8002/` is HTTP-only and failed DNS; excluded from active HTTPS production catalog.
- **All 9 Reciter Seed Streams:** Verified `200 OK` (`aac` / `mp3`).
