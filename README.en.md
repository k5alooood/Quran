<div align="center">

![Quran Kareem Live — QuranKareem.live v7.1.0](docs/banner-v7.jpg)

# Quran Kareem Live — القرآن الكريم مباشر

**A fast, static-first, installable Arabic RTL Progressive Web App (PWA) for 24/7 live Quran radio, offline-capable Surah recitations, prayer times, Qibla compass, daily Azkar, and digital Tasbeeh.**

[![Version](https://img.shields.io/badge/Version-v7.1.0-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/releases/tag/v7.1.0)
[![Live](https://img.shields.io/badge/Live-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/V7.1_ACCESSIBILITY_REPORT.md)
[![Stack](https://img.shields.io/badge/React%2019%20%C2%B7%20TypeScript-Vite%206-D4AF37?style=for-the-badge&labelColor=0E0D0A)](package.json)

[🌐 Launch App](https://qurankareem.live) · [🇸🇦 النسخة العربية](README.md) · [📋 Engineering Report](docs/V7.1_ENGINEERING_REPORT.md)

</div>

---

## Screenshots (`v7.1.0`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>Mobile (Dark)</strong></td>
      <td align="center"><strong>Mobile (Light)</strong></td>
      <td align="center"><strong>Desktop (Sidebar)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v7-mobile-dark.png" width="220" alt="Mobile Dark Theme" /></td>
      <td><img src="docs/screenshots/v7-mobile-light.png" width="220" alt="Mobile Light Theme" /></td>
      <td><img src="docs/screenshots/v7-desktop-light.png" width="420" alt="Desktop Light Theme" /></td>
    </tr>
  </table>
</div>

---

## Core Capabilities

<div align="center">

![QuranKareem.live v7.1 Feature Showcase](docs/features-showcase-v7.jpg)

</div>

- **Live Quran Radio & Smart Failover**: 38 primary stations + 59 verified worldwide stations across 8 countries, powered by `FailoverEngine` with weighted health scoring, 5-minute circuit-breaker cooldown, and exponential backoff with jitter.
- **Full Recitations & Offline Playback**: MP3 Quran API v3 integration for all 114 Surahs with explicit offline downloads (`quran-offline-audio-v1`), custom `injectManifest` Service Worker (`src/sw.ts`) supporting **HTTP 206 Range requests** for offline seeking, offline Next/Prev Surah navigation, and 1-tap resume of the last recitation.
- **Unified Audio Engine**: Finite-state machine (`AudioEngine`) preventing radio/recitation overlap, pause/resume race conditions, and stale callbacks, with smooth fade-in/fade-out transitions, lazy-loaded `HLS.js` with `NotAllowedError` handling, Media Session API, and Focus Mode.
- **Prayer Times & Multi-Tier Qibla Compass**: Local `Adhan` calculations across 39 country methods, Shafi/Hanafi Asr madhhab, Arabic city localization, optional Takbeer alerts, and a lazy-loaded Qibla compass supporting W3C `AbsoluteOrientationSensor`, `deviceorientationabsolute`, `iOS Safari` permission flow, circular EMA smoothing, and in-modal GPS refresh.
- **Azkar, Documented Duas & Tasbeeh**: Preserved Morning/Evening Azkar, authenticated Duas, daily progress persistence, custom Warm Gold confirmation dialogs, and configurable digital Tasbeeh (`33`, `66`, `99`, `100`, `1000`).
- **Unified Arabic Search (`/` or `Ctrl+K`) & Deep Links**: Diacritic-insensitive, Alef-normalized search across stations, Surahs, and cached reciters, plus full `?s=` and `#hash` deep-link support.
- **Warm Gold Identity & WCAG 2.2 AA**: Verified 0 Axe-core violations across mobile and desktop in both dark (`#0E0D0A` / `#D4AF37`) and light (`#F0F1EE` / `#7A5A16`) themes (`25/25` unit tests, `7/7` Playwright E2E tests).

---

## Commands

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run test:e2e
npm run validate:stations
npm run build
npm run preview
```

---

<div align="center">

**Developed by [Khalid Sameh](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
