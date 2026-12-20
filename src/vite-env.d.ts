/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_TAFSIR?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_ENABLED?: string;
  readonly VITE_ENABLE_REMOTE_STATIONS?: string;
  readonly VITE_ENABLE_PUSH?: string;
  readonly VITE_ENABLE_TELEMETRY?: string;
  readonly VITE_ENABLE_SYNC?: string;
  readonly VITE_ENABLE_TELEGRAM_LINKS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
