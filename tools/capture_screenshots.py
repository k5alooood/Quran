"""Capture fresh 4-panel mobile/desktop composite screenshots in light & dark mode for README."""
import json, os, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT_DIR = os.path.join(ROOT, 'docs', 'screenshots')
os.makedirs(OUT_DIR, exist_ok=True)
PORT = '8893'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT], cwd=ROOT,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
BASE = f'http://127.0.0.1:{PORT}/index.html'
LOC = {"ts": int(time.time() * 1000), "data": {"lat": 30.0444, "lon": 31.2357, "city": "القاهرة", "country": "مصر", "countryCode": "EG", "timezone": "Africa/Cairo", "src": "ip"}}

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for theme in ('light', 'dark'):
            ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
            ctx.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            pg = ctx.new_page()
            pg.set_default_timeout(5000)
            init = (
                f"localStorage.setItem('qr_theme','{theme}');"
                f"localStorage.setItem('qr_theme_mode','manual');"
                f"localStorage.setItem('quran-pwa-install-dismissed-v24',String(Date.now()));"
                f"localStorage.setItem('qr_location_v3',{json.dumps(json.dumps(LOC))});"
            )
            pg.add_init_script(init)
            pg.goto(BASE)
            pg.wait_for_timeout(1500)

            panels = []
            # Panel 1: Hero & Now Playing
            p1 = os.path.join(OUT_DIR, f'_{theme}_1.png')
            pg.screenshot(path=p1)
            panels.append(Image.open(p1))

            # Panel 2: Stations
            pg.evaluate("document.getElementById('stationsCard').scrollIntoView({block:'start'})")
            pg.wait_for_timeout(300)
            p2 = os.path.join(OUT_DIR, f'_{theme}_2.png')
            pg.screenshot(path=p2)
            panels.append(Image.open(p2))

            # Panel 3: Prayer Times
            pg.evaluate("document.getElementById('prayerSection').scrollIntoView({block:'start'})")
            pg.wait_for_timeout(300)
            p3 = os.path.join(OUT_DIR, f'_{theme}_3.png')
            pg.screenshot(path=p3)
            panels.append(Image.open(p3))

            # Panel 4: Tasbih & Azkar
            pg.evaluate("document.getElementById('worshipSection').scrollIntoView({block:'start'})")
            pg.wait_for_timeout(300)
            p4 = os.path.join(OUT_DIR, f'_{theme}_4.png')
            pg.screenshot(path=p4)
            panels.append(Image.open(p4))

            # Stitch RTL (right-to-left: Panel 1 on far right) with 24px gap
            gap = 24
            bg_color = (240, 241, 238) if theme == 'light' else (14, 13, 10)
            w, h = panels[0].size
            canvas = Image.new('RGB', (w * 4 + gap * 5, h + gap * 2), bg_color)
            for idx, im in enumerate(reversed(panels)):
                canvas.paste(im, (gap + idx * (w + gap), gap))
            # Resize cleanly to ~1600px width to keep repo lightweight
            target_w = 1600
            target_h = round(canvas.height * (target_w / canvas.width))
            canvas = canvas.resize((target_w, target_h), Image.Resampling.LANCZOS)
            canvas.save(os.path.join(OUT_DIR, f'{theme}.png'), optimize=True)
            for tmp_p in (p1, p2, p3, p4):
                try:
                    os.remove(tmp_p)
                except OSError:
                    pass
            ctx.close()
            print(f'Saved docs/screenshots/{theme}.png ({target_w}x{target_h})')
        b.close()
finally:
    srv.terminate()
