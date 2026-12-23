<div align="center">

![Quran Kareem Live — QuranKareem.live 7.2.1](docs/banner-v721.jpg)

# Quran Kareem Live — القرآن الكريم مباشر

**A fast, static-first, installable Arabic RTL Progressive Web App (PWA) for 24/7 live Quran radio, offline-capable Surah recitations, timezone-accurate prayer times, Qibla compass, daily Azkar, and digital Tasbeeh — zero ads, zero tracking.**

[![Version](https://img.shields.io/badge/Version-7.2.1-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/blob/main/CHANGELOG.md)
[![Live](https://img.shields.io/badge/Live-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![Telegram](https://img.shields.io/badge/Telegram_Mini_App-@Quran__Live24h-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://t.me/Quran_Live24h_bot/app)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG_2.2_AA-0_Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/V7.1_ACCESSIBILITY_REPORT.md)
[![Stack](https://img.shields.io/badge/React_19_·_TypeScript-Vite_6-D4AF37?style=for-the-badge&labelColor=0E0D0A)](package.json)

[🌐 Launch App](https://qurankareem.live) · [📱 Telegram Mini App](https://t.me/Quran_Live24h_bot/app) · [📣 Channel @Quran_Live24h](https://t.me/Quran_Live24h) · [🇸🇦 النسخة العربية](README.md)

</div>

---

## Screenshots (`7.2.1`)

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

![QuranKareem.live 7.2.1 Feature Showcase](docs/features-showcase-v721.jpg)

</div>

- **24/7 Live Quran Radio & Smart Failover**: 38 primary stations + 59 verified worldwide stations across 8 countries, powered by `FailoverEngine` (weighted health scoring, 5-minute circuit-breaker cooldown, exponential backoff with jitter) plus the `cairo-quran-relay` Cloudflare streaming proxy (`200 OK audio/mpeg`) for reliable Cairo playback inside Android Telegram WebView.
- **Full Recitations & Offline Playback**: MP3 Quran API v3 for all 114 Surahs with explicit offline downloads (`quran-offline-audio-v1`), custom `injectManifest` Service Worker (`src/sw.ts`) supporting **HTTP 206 Range requests** for offline seeking, offline Next/Prev navigation, and 1-tap resume.
- **Background-Resilient Unified Audio Engine**: Finite-state machine (`AudioEngine`) split with `audioFade.ts` (guaranteed Promise resolution on cancel, zero throttled fades when hidden) and `mediaSession.ts` (absolute artwork URLs, lock-screen controls), post-import `hls.js` cancellation guard, and `ended`/`stalled`/`waiting` recovery for screen-lock and sleep playback.
- **Timezone-Safe Prayer Times & Qibla Compass**: Local `Adhan` calculations across 39 country methods using the **selected city's IANA timezone** for calendar date resolution (eliminating +24h cross-timezone countdown drift), Sunrise separated from obligatory prayers, astronomical next-day Fajr, labeled `ساعة · دقيقة · ثانية` countdowns, and a multi-tier Qibla compass with circular EMA smoothing.
- **Azkar, Documented Duas & Tasbeeh**: Morning/Evening Azkar and authenticated Duas with automatic **midnight rollover** (`syncAzkarDate`), Warm Gold confirmation dialogs, and configurable digital Tasbeeh (`33`, `66`, `99`, `100`, `1000`).
- **Search, History Navigation & Deep Links**: Instant Arabic search (`/` or `Ctrl+K`), proper browser/Android Back button support via `history.pushState`/`popstate`, full `?s=` and `#hash` deep links, and full-bleed maskable PWA icons.
- **Telegram Mini App & Auto-Scheduler**: Conditionally lazy-loads the Telegram SDK only inside Telegram, paired with a GitHub Actions scheduler (`scripts/telegram-post.mjs`) publishing authentic Azkar, Sahihain Hadiths, and Hijri occasions (`HIJRI_OFFSET`) to `@Quran_Live24h`.
- **Privacy First & Warm Gold Identity**: System-theme auto-detection on first visit, self-hosted WOFF2 fonts (**Cairo** · **Amiri** · **Readex Pro**), transparent privacy notice, full reset clearing localStorage + IndexedDB + Cache Storage, and verified **0 Axe-core violations** (`36/36` unit tests, `8/8` Playwright E2E tests).

---

## Commands

```bash
npm ci
npm run dev
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run validate:stations
npm run build
npm run test:e2e
npm run preview
```

---

<div align="center">

[**Khaled Sameh**](https://www.linkedin.com/in/k5aloood) · `qurankareem.live` · `7.2.1`

</div>
