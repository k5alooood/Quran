import type { PlaybackSession } from '@/types/domain';

function resolveAssetUrl(relativePath: string): string {
  if (typeof window === 'undefined' || !window.location?.href) return relativePath;
  try {
    return new URL(relativePath, window.location.href).href;
  } catch {
    return relativePath;
  }
}

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrevTrack: (() => void) | null;
  onNextTrack: (() => void) | null;
  onSeekBackward: () => void;
  onSeekForward: () => void;
}

export function updateMediaSessionState(
  playbackState: MediaSessionPlaybackState,
  info: { title: string; subtitle: string; mode: PlaybackSession['mode'] },
  handlers: MediaSessionHandlers,
): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.playbackState = playbackState;
    if (playbackState === 'none') return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: info.title,
      artist: info.subtitle,
      album: 'القرآن الكريم مباشر',
      artwork: [
        { src: resolveAssetUrl('./icon-192.png'), sizes: '192x192', type: 'image/png' },
        { src: resolveAssetUrl('./icon-512.png'), sizes: '512x512', type: 'image/png' },
      ],
    });
    navigator.mediaSession.setActionHandler('play', handlers.onPlay);
    navigator.mediaSession.setActionHandler('pause', handlers.onPause);
    navigator.mediaSession.setActionHandler('stop', handlers.onStop);

    if (info.mode === 'recitation') {
      navigator.mediaSession.setActionHandler('previoustrack', handlers.onPrevTrack);
      navigator.mediaSession.setActionHandler('nexttrack', handlers.onNextTrack);
      navigator.mediaSession.setActionHandler('seekbackward', handlers.onSeekBackward);
      navigator.mediaSession.setActionHandler('seekforward', handlers.onSeekForward);
    } else {
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
    }
  } catch {
    // MediaSession unsupported or blocked
  }
}

export function setMediaSessionPosition(
  currentTime: number,
  duration: number,
  playbackRate = 1,
): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  if (typeof navigator.mediaSession.setPositionState !== 'function') return;
  if (!Number.isFinite(duration) || duration <= 0) return;
  try {
    navigator.mediaSession.setPositionState({
      duration,
      position: Math.min(duration, Math.max(0, currentTime)),
      playbackRate: playbackRate || 1,
    });
  } catch {
    // Unsupported or invalid position state
  }
}
