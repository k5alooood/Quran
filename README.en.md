<div align="center">

![Quran Kareem Live — QuranKareem.live v9.0.0](docs/banner-v9.jpg)

# Quran Kareem Live — القرآن الكريم مباشر

**An ad-free, privacy-first Arabic RTL Progressive Web App (PWA) for 24/7 live Quran radio, the verified 604-page / 6,236-verse Madinah Mushaf in official KFGQPC Uthmanic Hafs v18 typography, offline recitations & Mushaf pages, daily Khatma plans, IANA-timezone prayer times, Hijri calendar, Qibla compass, Azkar, and distraction-free Car Mode.**

[![Version](https://img.shields.io/badge/Version-v9.0.0-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/releases/tag/v9.0.0)
[![Live](https://img.shields.io/badge/Live-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![Mushaf](https://img.shields.io/badge/Mushaf-604%20Pages%20·%206236%20Verses-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/QURAN_CONTENT_SOURCES.md)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/TEST-MATRIX.md)
[![Tests](https://img.shields.io/badge/Tests-79%20Unit%20·%2033%20E2E-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/QA-REPORT-AR.md)
[![Security](https://img.shields.io/badge/Prod%20Audit-0%20Vulnerabilities-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/QA-REPORT-AR.md)

[🌐 Launch App](https://qurankareem.live) · [📱 Telegram Mini App](https://t.me/Quran_Live24h_bot/app) · [📢 Telegram Channel](https://t.me/Quran_Live24h) · [🇸🇦 النسخة العربية](README.md) · [📋 V9.0 QA Report (AR)](docs/v9/QA-REPORT-AR.md)

</div>

---

## V9.0.0 Pillars

<div align="center">

![QuranKareem.live v9.0 Visual Showcase](docs/features-showcase-v9.jpg)

</div>

- **Verified 604-Page Madinah Mushaf (`KFGQPC Uthmanic Hafs v18`)**: Authoritative local `verse_key -> page` index (`604` pages / `6,236` verses), exact deep-link navigation (`?s=2&ayah=255`), strict Zod + full pagination validation owned by Dexie, safe plain-text **Tafsir connector** (Al-Muyassar `16` & As-Sa'di `91`), local **PNG Ayah Card generator** with word-boundary splitting (zero dropped words), and a resumable **Mushaf Offline Download Queue** (`/downloads/`).
- **Live Quran Radio & Offline Recitations**: 38 primary + 59 worldwide stations (live probe: `126/130` unique URLs OK, `38/38` primary stations working, Sharjah `shj` updated to verified HLS), identity-safe failover, MP3Quran API v3 with `quran-offline-audio-v1` + **HTTP 206 Range**, Sleep Timer, Playlists, Listening History, and stable reciter slug resolution beyond the first 60 reciters.
- **Khatma, Prayer Times, Hijri Calendar & Qibla**: Cumulative-boundary daily **Khatma** plans (`/khatma/`, `30` days = `4×21 + 26×20`, safe out-of-order redistribution), **IANA-timezone** `Adhan JS` calculations with preview-only `/prayer-times/<city>/` deep links and app-wide alert coordinator, Umm al-Qura **Hijri Calendar** (`/calendar/`), and multi-tier Qibla compass.
- **Local Stats, Car Mode, Search & Azkar**: 7 verified Azkar tabs + Tasbeeh (`/tasbih/`), privacy-local stats (`/stats/`) with cross-tab lease preventing double counting, distraction-free **Car Mode** (`/car-mode/`, `>=64px` touch targets, no GPS), and unified local Quran search with transparent `X/604` coverage reporting.
- **Privacy, Routing & Static SEO**: Consent-gated location/Nominatim, separated preferences reset vs full data wipe, atomic Zod JSON backup with rollback, lazy Telegram SDK loading, optional AMOLED & Data Saver modes, and a unified route registry generating **44 static HTML routes** (`37` indexable + `7` `noindex`) + `404.html`.
- **Future Backend-Ready Layer (`VITE_API_ENABLED=false` by default)**: Unified HTTPS-only API client (`src/lib/api.ts`), **OpenAPI 3.1** spec, isolated loopback mock (`tools/local-api-mock/server.mjs`), Web Push client + `src/sw.ts` handlers, opt-in DNT/GPC-aware telemetry, SWR remote stations (`Dexie v4` + `ETag/304`), WebCrypto **`PBKDF2-SHA256` + `AES-256-GCM`** `SyncProvider`, `PlatformAdapter`, disabled Cloudflare Worker template, and Capacitor guide.

---

## Verified V9.0.0 Quality Metrics

| Gate | Result |
|---|---|
| Unit & API Contract (`Vitest`) | **`19/19` files — `79/79` passed** |
| E2E & Accessibility (`Playwright + Axe-core`) | **`33/33` passed across Chromium, Firefox & WebKit (`0` WCAG 2.2 AA violations)** |
| Initial Bundle (`check:perf`) | **`entry: 46.07 KiB` · `app+vendor: 114.03 KiB` · `css: 10.89 KiB`** |
| Precache & Static SEO (`validate:seo`) | **`92` entries (`1912.12 KiB`) · `44` routes + `404.html`** |
| Security (`npm audit`) | **`0` prod vulnerabilities · `0` high/critical** (`3` moderate dev-only in `workbox-build`) |
| `dist/` Secret & Mock Scan | **`0` hits · `CNAME = qurankareem.live`** |

> **Status transparency:** Real-device tests (Galaxy S25+, iPhone Safari PWA, live Telegram Mini App, UAE-region `ad` HLS), live VAPID Push server, and iOS Capacitor `.ipa` builds (require macOS/Xcode) are documented as external follow-ups in [QA-REPORT-AR.md](docs/v9/QA-REPORT-AR.md).

---

## Screenshots (`v9.0.0`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>Home (Dark · Mobile)</strong></td>
      <td align="center"><strong>Home (Light · Mobile)</strong></td>
      <td align="center"><strong>Daily Khatma</strong></td>
      <td align="center"><strong>Car Mode (&gt;=64px)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/v9/screenshots/after/v9-mobile-dark.png" width="185" alt="Home dark mobile" /></td>
      <td><img src="docs/v9/screenshots/after/v9-mobile-light.png" width="185" alt="Home light mobile" /></td>
      <td><img src="docs/v9/screenshots/after/v9-khatma-mobile.png" width="185" alt="Khatma planner" /></td>
      <td><img src="docs/v9/screenshots/after/v9-carmode-mobile.png" width="185" alt="Car Mode" /></td>
    </tr>
  </table>
  <br />
  <img src="docs/v9/screenshots/after/v9-desktop-light.png" width="760" alt="Desktop light view" />
</div>

---

## Commands

```bash
npm ci                     # Install locked dependencies
npm run dev                # Start Vite dev server
npm run format:check       # Prettier check (LF)
npm run lint               # ESLint check
npm run typecheck          # Strict TypeScript check (tsc -b)
npm run test               # Vitest unit & API contract tests (79/79)
npm run validate:stations  # Station identity check (pass --live for live probe)
npm run build              # Production build + 44 static SEO pages in dist/
npm run validate:seo       # Validate CNAME, robots.txt, 404.html, sitemap.xml
npm run check:perf         # Check initial bundle gzip budgets
npm run test:e2e           # Playwright + Axe across Chromium, Firefox, WebKit
```

---

## Documentation

- [Arabic QA Report](docs/v9/QA-REPORT-AR.md) · [Test Matrix](docs/v9/TEST-MATRIX.md) · [Changelog](CHANGELOG.md) · [Upgrade & Rollback](docs/v9/UPGRADE-ROLLBACK.md) · [Station Health V9](docs/v9/STATION-HEALTH-V9.md)
- [OpenAPI 3.1](docs/v9/openapi.yaml) · [API Docs](docs/v9/API.md) · [Server Handoff](docs/v9/SERVER-HANDOFF.md) · [Telegram & Admin Isolation](docs/v9/TELEGRAM-AND-ADMIN.md) · [Capacitor Guide](infra/capacitor/README.md) · [Cloudflare Worker Template](infra/cloudflare-worker/README.md)

---

<div align="center">

**Designed & Engineered by [Khalid Sameh](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
