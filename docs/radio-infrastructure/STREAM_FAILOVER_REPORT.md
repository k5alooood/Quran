# Stream Failover Report

**Module:** `js/failoverEngine.js` integrated with `js/app.js`  
**Unit Tests:** `tests/unit/failoverEngine.test.js` (`14/14 PASS`)

## Capabilities
1. **URL Security Gate (`isSafeStreamUrl`):** Enforces `https:` protocol; rejects `http:`, `javascript:`, `data:`, and malformed URLs.
2. **Dynamic Health Scoring (`scoreStream`):** Weighted model (35% playback rate, 25% recent availability, 15% startup latency, 15% stability, 10% compatibility) with 5-minute cooldown (`COOLDOWN_MS = 300000`) after 2 consecutive failures.
3. **Same-Station Failover Only:** `rankCandidates(station)` strictly ranks candidate URLs belonging to the same station/reciter — never substitutes an unrelated broadcaster.
4. **Cancellation Tokens (`playSessionId`):** Prevents stale async HLS/audio callbacks from overriding newer rapid station selections.
5. **Network-Aware Recovery:** `online`/`offline` listeners halt wasted retries offline and resume playback on reconnect only if `wantPlaying` is true (respecting intentional user pause).
6. **Bounded Exponential Backoff:** `[2000, 5000, 10000, 20000, 30000]` ms with jitter.
