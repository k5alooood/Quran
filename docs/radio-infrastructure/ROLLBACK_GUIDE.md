# Rollback Guide

A full pre-upgrade snapshot was saved to:
`backups/pre-radio-upgrade-20261211/`

## Rollback Steps (PowerShell)
```powershell
$bak = "backups\pre-radio-upgrade-20261211"
Copy-Item "$bak\VERSION", "$bak\index.html", "$bak\sw.js", "$bak\manifest.json" . -Force
Copy-Item "$bak\js\*" js\ -Force
Copy-Item "$bak\css\*" css\ -Force
```
After restoring, bump `CACHE_S` / `CACHE_P` in `sw.js` if needed so existing PWA clients receive the restored assets.
