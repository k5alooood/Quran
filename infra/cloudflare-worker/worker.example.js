/**
 * Optional Cloudflare Worker template (NOT deployed, NOT bundled in dist/).
 * Restricts origins and upstream host strictly via allowlist — NEVER an open proxy.
 */

const ALLOWED_ORIGINS = new Set(['https://qurankareem.live']);
const ALLOWED_PATH_PREFIXES = ['/api/health', '/api/stations', '/api/push/', '/api/presence', '/api/events/'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!ALLOWED_PATH_PREFIXES.some((p) => url.pathname.startsWith(p))) {
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Denied', retryable: false } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    const origin = request.headers.get('Origin') || '';
    const corsAllowed = ALLOWED_ORIGINS.has(origin);
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: corsAllowed ? 204 : 403,
        headers: corsAllowed
          ? {
              'Access-Control-Allow-Origin': origin,
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, If-None-Match, Idempotency-Key',
              Vary: 'Origin',
            }
          : {},
      });
    }

    const upstreamBase = env.UPSTREAM_API_ORIGIN || 'https://api.qurankareem.live';
    const upstreamUrl = new URL(url.pathname + url.search, upstreamBase);
    if (upstreamUrl.protocol !== 'https:' || upstreamUrl.origin !== new URL(upstreamBase).origin) {
      return new Response('Forbidden', { status: 403 });
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(upstreamUrl.toString(), {
        method: request.method,
        headers: {
          'Content-Type': request.headers.get('Content-Type') || 'application/json',
          ...(request.headers.get('If-None-Match') ? { 'If-None-Match': request.headers.get('If-None-Match') } : {}),
          ...(request.headers.get('Idempotency-Key') ? { 'Idempotency-Key': request.headers.get('Idempotency-Key') } : {}),
        },
        body: request.method === 'POST' ? await request.text() : undefined,
        signal: ctrl.signal,
      });

      const outHeaders = new Headers(res.headers);
      if (corsAllowed) {
        outHeaders.set('Access-Control-Allow-Origin', origin);
        outHeaders.set('Vary', 'Origin');
      }
      outHeaders.set('X-Content-Type-Options', 'nosniff');
      return new Response(res.body, { status: res.status, headers: outHeaders });
    } finally {
      clearTimeout(timer);
    }
  },
};
