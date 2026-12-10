# Radio Source Documentation

| Source | Endpoint | Items Discovered |
|---|---|---:|
| User Seed Stations & Reciters | Manual seed list | 20 |
| MP3Quran Arabic Radio API | `https://www.mp3quran.net/api/radio/radio_ar.json` | 191 |
| MP3Quran English Radio API | `https://www.mp3quran.net/api/radio/radio_en.json` | 186 |
| MP3Quran v3 Radios | `https://www.mp3quran.net/api/v3/radios?language=ar` | 177 |
| MP3Quran v3 Live TV | `https://www.mp3quran.net/api/v3/live-tv?language=ar` | 2 |
| Radio-Browser (`tag=quran` + `byname=quran`) | `https://all.api.radio-browser.info/` | 371 raw |

All generated catalogs are stored in `data/`:
- `quran-national-radio.json`, `quran-community-radio.json`, `quran-reciters-radio.json`, `quran-mosque-radio.json`, `worldwide-quran-radio.json`
- `verified-streams.json`, `unverified-streams.json`, `failed-streams.json`, `stream-health.json`, `country-coverage.json`, `stream-sources.json`, `worldwide-quran-radio.m3u`
