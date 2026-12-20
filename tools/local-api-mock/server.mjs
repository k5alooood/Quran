import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.MOCK_PORT || 4190);
const HOST = '127.0.0.1';
const DEFAULT_SCENARIO = process.env.MOCK_SCENARIO || 'healthy';

const MOCK_STATIONS_PAYLOAD = {
  schemaVersion: 1,
  version: 901,
  updatedAtUtc: '2026-12-20T12:00:00Z',
  stations: [
    {
      id: 'eg',
      name: 'إذاعة القرآن الكريم — القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
      bk: 'https://n0e.radiojar.com/8s5u5tpdtwzuv',
      type: 'mp3',
      healthStatus: 'healthy',
      lastCheckedUtc: '2026-12-20T11:55:00Z',
    },
    {
      id: 'shj',
      name: 'إذاعة القرآن الكريم — الشارقة',
      cat: 'رسمية',
      country: '🇦🇪',
      url: 'https://live.kwikmotion.com/smcquranlive/quranradiolive/playlist.m3u8',
      bk: 'https://l3.itworkscdn.net/smcquranlive/quranradiolive/playlist.m3u8',
      type: 'hls',
      healthStatus: 'healthy',
      lastCheckedUtc: '2026-12-20T11:55:00Z',
    },
  ],
};

const STATIONS_ETAG = `"${crypto
  .createHash('sha256')
  .update(JSON.stringify(MOCK_STATIONS_PAYLOAD))
  .digest('hex')
  .slice(0, 16)}"`;

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

function writeJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Request-Id': `mock-${Date.now()}`,
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function applyCors(req, res, scenario) {
  if (scenario === 'cors-denied') {
    return;
  }
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, If-None-Match, Idempotency-Key, x-mock-scenario',
  );
  res.setHeader('Access-Control-Expose-Headers', 'ETag, Retry-After, X-Request-Id');
}

export function createMockServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const scenario = String(req.headers['x-mock-scenario'] || DEFAULT_SCENARIO).toLowerCase();

    applyCors(req, res, scenario);

    if (req.method === 'OPTIONS') {
      res.writeHead(scenario === 'cors-denied' ? 403 : 204);
      res.end();
      return;
    }

    if (scenario === 'slow') {
      await new Promise((r) => setTimeout(r, 1200));
    }

    if (scenario === 'error503') {
      writeJson(res, 503, {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Simulated 503 maintenance',
          retryable: true,
        },
      });
      return;
    }

    if (scenario === 'rate-limit-429') {
      writeJson(
        res,
        429,
        {
          error: {
            code: 'RATE_LIMITED',
            message: 'Simulated 429 rate limit',
            retryable: true,
          },
        },
        { 'Retry-After': '1' },
      );
      return;
    }

    if (scenario === 'corrupt-json') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end('{invalid-json');
      return;
    }

    if (scenario === 'unknown-schema') {
      writeJson(res, 200, { unexpectedField: true, items: [] });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/health') {
      writeJson(res, 200, {
        status: 'ok',
        version: '9.0.0-mock',
        serverTimeUtc: new Date().toISOString(),
        features: { stations: true, push: true, telemetry: true },
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/stations') {
      if (req.headers['if-none-match'] === STATIONS_ETAG) {
        res.writeHead(304, { ETag: STATIONS_ETAG });
        res.end();
        return;
      }
      writeJson(res, 200, MOCK_STATIONS_PAYLOAD, {
        ETag: STATIONS_ETAG,
        'Cache-Control': 'public, max-age=300',
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/push/vapid-public-key') {
      writeJson(res, 200, {
        publicKey:
          'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/push/subscribe') {
      const body = await readBody(req);
      let parsed;
      try {
        parsed = JSON.parse(body);
      } catch {
        writeJson(res, 400, {
          error: { code: 'BAD_JSON', message: 'Invalid JSON body', retryable: false },
        });
        return;
      }
      if (!parsed?.subscription?.endpoint) {
        writeJson(res, 400, {
          error: {
            code: 'INVALID_SUBSCRIPTION',
            message: 'Missing subscription endpoint',
            retryable: false,
          },
        });
        return;
      }
      writeJson(res, 201, {
        subscriptionId: `sub-${crypto.randomBytes(6).toString('hex')}`,
        status: 'active',
        serverTimeUtc: new Date().toISOString(),
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/push/unsubscribe') {
      await readBody(req);
      res.writeHead(204);
      res.end();
      return;
    }

    if (
      req.method === 'POST' &&
      (url.pathname === '/api/presence' ||
        url.pathname === '/api/events/install' ||
        url.pathname === '/api/events/play')
    ) {
      await readBody(req);
      res.writeHead(204);
      res.end();
      return;
    }

    writeJson(res, 404, {
      error: { code: 'NOT_FOUND', message: 'Unknown mock endpoint', retryable: false },
    });
  });
}

// Run standalone only when executed directly
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, '/')}`).href) {
  const server = createMockServer();
  server.listen(PORT, HOST, () => {
    console.log(`[local-api-mock] listening on http://${HOST}:${PORT} (scenario=${DEFAULT_SCENARIO})`);
  });
}
