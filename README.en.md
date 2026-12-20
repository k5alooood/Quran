<div align="center">

![Quran Kareem Live — QuranKareem.live v8.0.0](docs/banner-v8.jpg)

# Quran Kareem Live — القرآن الكريم مباشر

**An ad-free, static-first Arabic RTL Progressive Web App (PWA) for 24/7 live Quran radio, the 604-page Madinah Mushaf in official KFGQPC Uthmanic Hafs v18 typography, offline recitations, accurate prayer times, Qibla compass, and daily Azkar.**

[![Version](https://img.shields.io/badge/Version-v9.0.0-D4AF37?style=for-the-badge&labelColor=0E0D0A)](CHANGELOG.md)
[![Live](https://img.shields.io/badge/Live-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![Mushaf](https://img.shields.io/badge/Mushaf-KFGQPC%20Hafs%20v18-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/QURAN_CONTENT_SOURCES.md)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/ACCESSIBILITY_REPORT.md)
[![Security](https://img.shields.io/badge/Prod%20Audit-0%20Vulnerabilities-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/DEPENDENCY_AUDIT.md)

[🌐 Launch App](https://qurankareem.live) · [📱 Telegram Mini App](https://t.me/Quran_Live24h_bot/app) · [📢 Telegram Channel](https://t.me/Quran_Live24h) · [🇸🇦 النسخة العربية](README.md) · [📋 V8.0 Audit Report](docs/FINAL_AUDIT.md)

</div>

---

## V9.0.0 Highlights

- **Release & Integration Docs**: [Arabic QA Report](docs/v9/QA-REPORT-AR.md) · [Changelog](CHANGELOG.md) · [API Docs (OpenAPI 3.1)](docs/v9/API.md) · [Server Handoff](docs/v9/SERVER-HANDOFF.md) · [Upgrade & Rollback](docs/v9/UPGRADE-ROLLBACK.md).
- **Verified Upgrade (`8.0.0 → 9.0.0`)**: Verified 604-page/6236-verse Mushaf index, IANA timezone prayer calculation, 44 static SEO routes + `404.html`, Khatma `/khatma/`, Mushaf offline queue, local Quran search, Tafsir (16/91), PNG ayah cards, Hijri calendar, local stats, Car Mode, unified API client (disabled by default via `VITE_API_ENABLED=false`), and isolated local HTTP mock server.

<div align="center">

![QuranKareem.live v8.0 Visual Showcase](docs/features-showcase-v8.jpg)

</div>

- **604-Page Madinah Mushaf (`KFGQPC Uthmanic Script HAFS v18`)**: Self-hosted lazy-loaded `UthmanicHafs.woff2` paired with official `qpc_uthmani_hafs` text, real page-by-page navigation (`1–604`) cached offline in Dexie.js v3, automatic page turning during verified audio playback with silent next-page prefetch, swipe/keyboard flipping, viewport-adaptive `clamp()` typography across Fold/Phone/Tablet/Desktop, bookmarks, and Memorization Mode.
- **Live Quran Radio & Identity-Safe Failover**: 38 primary + 59 unique worldwide stations with `FailoverEngine` health scoring, circuit breaker, and exponential backoff with jitter.
- **Offline Recitations & Listening Suite**: MP3 Quran API v3 (114 Surahs) with explicit caching in `quran-offline-audio-v1` and HTTP 206 Range seeking, Downloads Manager with storage quota readout, Sleep Timer, Listening History, Playlists & Queue, and Web Share / timestamp deep links.
- **Accurate Prayer Times & Qibla Compass**: Local `Adhan JS` calculations separating Sunrise from obligatory prayers, computing true astronomical next-day Fajr, guarding location updates with `locationEpoch`, and offering a multi-tier Qibla compass with circular smoothing.
- **7-Tab Azkar, Local Backup & Static SEO**: Expanded verified Azkar & Duas, JSON backup export/import, Arabic info/privacy pages, and 29 generated static SEO routes + `404.html` + 30-URL `sitemap.xml` on root paths (`base: '/'`).

---

## Multi-Device Screenshots (`v8.0.0`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>Mobile (Dark)</strong></td>
      <td align="center"><strong>Mobile (Light)</strong></td>
      <td align="center"><strong>Mushaf p.1 (Dark)</strong></td>
      <td align="center"><strong>Mushaf p.2 (Light)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v7-mobile-dark.png" width="190" alt="Mobile Dark Theme" /></td>
      <td><img src="docs/screenshots/v7-mobile-light.png" width="190" alt="Mobile Light Theme" /></td>
      <td><img src="docs/screenshots/v8-mushaf-dark.png" width="190" alt="Mushaf Page 1 Dark" /></td>
      <td><img src="docs/screenshots/v8-mushaf-page2-light.png" width="190" alt="Mushaf Page 2 Al-Baqarah Light" /></td>
    </tr>
  </table>
  <br />
  <table>
    <tr>
      <td align="center"><strong>Foldable Inner (680px)</strong></td>
      <td align="center"><strong>Tablet (768px)</strong></td>
      <td align="center"><strong>Desktop (1440px)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v8-mushaf-fold-inner.png" width="240" alt="Foldable Inner View" /></td>
      <td><img src="docs/screenshots/v8-mushaf-tablet.png" width="240" alt="Tablet View" /></td>
      <td><img src="docs/screenshots/v8-mushaf-desktop.png" width="380" alt="Desktop View" /></td>
    </tr>
  </table>
</div>

---

## Verified Metrics & Commands

- **Unit Tests**: `9/9` files · `31/31` tests (`Vitest 4.1.12`)
- **E2E & Accessibility**: `9/9` Playwright + `@axe-core/playwright` (`0` violations)
- **Initial Bundle**: `103.41 KiB` gzip (`entry + vendor`), budget passed
- **Production Audit**: `0` vulnerabilities (`npm audit --omit=dev`)

```bash
npm ci
npm run format:check
npm run typecheck
npm run lint
npm run test
npm run validate:stations
npm run build
npm run validate:seo
npm run check:perf
npm run test:e2e
```

---

<div align="center">

**Developed by [Khalid Sameh](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
