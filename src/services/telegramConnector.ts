import { runtimeEnv } from '@/lib/env';

/**
 * Public read-only Telegram connector.
 * Contains ZERO bot tokens, admin actions, FFmpeg commands, or posting logic.
 */
export const TELEGRAM_PUBLIC_LINKS = {
  channelHandle: '@Quran_Live24h',
  channelUrl: 'https://t.me/Quran_Live24h',
  miniAppUrl: 'https://t.me/Quran_Live24h_bot/app',
} as const;

export function getTelegramPublicConfig(enabled = runtimeEnv.telegramLinksEnabled) {
  return {
    enabled,
    ...TELEGRAM_PUBLIC_LINKS,
  };
}
