"""Responsive, Quick-Search, Islamic Loader & Failover E2E verification across viewports."""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = '8897'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT], cwd=ROOT,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
BASE = f'http://127.0.0.1:{PORT}/index.html'
LOC = {"ts": int(time.time() * 1000), "data": {"lat": 30.0444, "lon": 31.2357, "city": "القاهرة", "country": "مصر", "countryCode": "EG", "timezone": "Africa/Cairo", "src": "ip"}}
res = []

def check(name, ok, detail=''):
    res.append((name, bool(ok), detail))

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()

        viewports = [(320, 568), (375, 812), (390, 844), (768, 1024), (1024, 768), (1280, 800), (1440, 900)]
        for theme in ('dark', 'light'):
            for w, h in viewports:
                ctx = browser.new_context(viewport={'width': w, 'height': h})
                ctx.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
                pg = ctx.new_page()
                pg.set_default_timeout(5000)
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
                init = f"localStorage.setItem('qr_theme','{theme}');localStorage.setItem('qr_theme_mode','manual');localStorage.setItem('qr_location_v3',{json.dumps(json.dumps(LOC))});"
                pg.add_init_script(init)
                pg.goto(BASE)
                pg.wait_for_timeout(1200)

                overflow = pg.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
                np_ok = pg.evaluate('''() => {
                    const card = document.getElementById('npCard');
                    const btn = document.getElementById('pbtn');
                    const qs = document.getElementById('quickSearchBtn');
                    if (!card || !btn || !qs) return false;
                    const cr = card.getBoundingClientRect();
                    const br = btn.getBoundingClientRect();
                    const qr = qs.getBoundingClientRect();
                    return cr.width > 0 && cr.right <= window.innerWidth + 1 && br.width >= 44 && qr.width >= 36;
                }''')
                check(f'{theme} {w}x{h}: no horizontal overflow & player/search fit', not overflow and np_ok and len(errs) == 0,
                      f'overflow={overflow} np_ok={np_ok} errs={errs}')
                ctx.close()

        # Functional test: Quick Search Modal + Islamic Loader + Failover API
        ctx = browser.new_context(viewport={'width': 390, 'height': 844})
        ctx.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg = ctx.new_page()
        pg.set_default_timeout(5000)
        pg.goto(BASE)
        pg.wait_for_timeout(1200)

        has_arc_loader = pg.evaluate('!!document.querySelector("#spwrap .s-arc-1") && !!document.querySelector("#spwrap .s-dot")')
        check('Original acoustic arc loader present in #spwrap', has_arc_loader)

        pg.click('#quickSearchBtn')
        pg.wait_for_timeout(150)
        modal_open = pg.evaluate('!document.getElementById("quickSearchModal").classList.contains("hidden")')
        check('Quick search modal opens on button click', modal_open)

        pg.fill('#qsInput', 'القاهرة')
        pg.wait_for_timeout(100)
        st_match = pg.evaluate('document.getElementById("qsResults").textContent.includes("القاهرة")')
        check('Quick search filters radio stations (القاهرة)', st_match)

        pg.fill('#qsInput', 'الفاتحة')
        pg.wait_for_timeout(100)
        su_match = pg.evaluate('document.getElementById("qsResults").textContent.includes("الفاتحة")')
        check('Quick search filters Quran surahs (الفاتحة)', su_match)

        pg.keyboard.press('Escape')
        pg.wait_for_timeout(150)
        modal_closed = pg.evaluate('document.getElementById("quickSearchModal").classList.contains("hidden")')
        check('Quick search modal closes on Escape', modal_closed)

        has_api = pg.evaluate('typeof window.FailoverEngine?.rankCandidates === "function" && typeof window.QuranRadioAPI?.getHealthSnapshot === "function"')
        check('FailoverEngine & QuranRadioAPI health snapshot exposed', has_api)

        # Language switcher (AR -> EN -> AR) in dropdown menu
        pg.click('#menuBtn')
        pg.wait_for_timeout(150)
        pg.click('#langBtn')
        pg.wait_for_timeout(200)
        en_ok = pg.evaluate('document.documentElement.lang === "en" && document.documentElement.dir === "ltr" && document.querySelector(".logo span").textContent.includes("Quran Kareem Live")')
        check('Dropdown language switcher toggles full English LTR mode', en_ok)
        pg.click('#menuBtn')
        pg.wait_for_timeout(150)
        pg.click('#langBtn')
        pg.wait_for_timeout(200)
        ar_ok = pg.evaluate('document.documentElement.lang === "ar" && document.documentElement.dir === "rtl"')
        check('Dropdown language switcher toggles back to Arabic RTL mode', ar_ok)

        # Friday -> Jumu'ah check (today is Friday 2026-12-11)
        is_fri = pg.evaluate('new Date().getDay() === 5')
        if is_fri:
            has_jumuah = pg.evaluate('[...document.querySelectorAll(".pt-p-name")].some(el => el.textContent.trim() === "الجمعة")')
            check('Friday automatically converts Dhuhr to الجمعة', has_jumuah)

        ctx.close()
        # iPhone touch simulation check
        ictx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        ictx.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        ipg = ictx.new_page()
        ierrs = []
        ipg.on('pageerror', lambda e: ierrs.append(str(e)[:120]))
        ipg.goto(BASE)
        ipg.wait_for_timeout(1200)
        ioverflow = ipg.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
        check('iPhone touch viewport (390x844) renders cleanly with 0 errors & 0 overflow', not ioverflow and len(ierrs) == 0, f'overflow={ioverflow} errs={ierrs}')
        ictx.close()
        browser.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in res if ok)
failed = sum(1 for _, ok, _ in res if not ok)
for name, ok, detail in res:
    if not ok:
        print(f'FAIL: {name} -> {detail}')
print(f'TOTAL {len(res)}  PASS {passed}  FAIL {failed}')
sys.exit(1 if failed else 0)
