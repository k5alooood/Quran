# Vendored Libraries Inventory

| File | Size (Bytes) | SHA-256 | Loading Strategy |
|---|---:|---|---|
| `vendor/adhan.umd.min.js` | 16,000 | `6161C09D5EB3E975C04C6BC136BECE212973F5EB225CDDECC9F74E01BADE572C` | `defer` in `index.html`, SW `PRECACHE` & `ASSETS` |
| `vendor/hls.min.js` | 413,952 | `A91C218FD92B39C2C929B1A08400BC8E85DF34A5D474DECE920103A2C51675DF` | Lazy-loaded on first HLS stream, cached on-demand in `CACHE_S` |
