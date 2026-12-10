"""Render crisp PNG favicons and PWA icons from icon.svg & icon-simple.svg via Chromium."""
import base64, os
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
svg_full = open(os.path.join(ROOT, 'icon.svg'), 'rb').read()
svg_simple = open(os.path.join(ROOT, 'icon-simple.svg'), 'rb').read()
b64_full = base64.b64encode(svg_full).decode('ascii')
b64_simple = base64.b64encode(svg_simple).decode('ascii')

# Maskable SVG: solid #0e0d0a background + artwork scaled to 66% centered (well inside 80% safe circle)
maskable_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect x="0" y="0" width="512" height="512" fill="#0e0d0a"/>
  <image href="data:image/svg+xml;base64,{b64_full}" x="87" y="87" width="338" height="338"/>
</svg>'''.encode('utf-8')
b64_mask = base64.b64encode(maskable_svg).decode('ascii')

# iOS 180px opaque SVG: solid #0e0d0a square background + icon centered
ios_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect x="0" y="0" width="512" height="512" fill="#0e0d0a"/>
  <image href="data:image/svg+xml;base64,{b64_full}" x="24" y="24" width="464" height="464"/>
</svg>'''.encode('utf-8')
b64_ios = base64.b64encode(ios_svg).decode('ascii')

TARGETS = [
    ('favicon-16.png', 16, b64_simple, True),
    ('favicon-32.png', 32, b64_simple, True),
    ('favicon-48.png', 48, b64_simple, True),
    ('icon-180.png', 180, b64_ios, False),
    ('icon-192.png', 192, b64_full, True),
    ('icon-512.png', 512, b64_full, True),
    ('icon-maskable-192.png', 192, b64_mask, False),
    ('icon-maskable-512.png', 512, b64_mask, False),
]

with sync_playwright() as p:
    b = p.chromium.launch()
    for fname, size, b64, transparent in TARGETS:
        ctx = b.new_context(viewport={'width': size, 'height': size}, device_scale_factor=1)
        pg = ctx.new_page()
        pg.set_content(f'<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:transparent"><img src="data:image/svg+xml;base64,{b64}" width="{size}" height="{size}" style="display:block"/></body></html>')
        pg.wait_for_timeout(100)
        pg.screenshot(path=os.path.join(ROOT, fname), omit_background=transparent)
        ctx.close()
        print(f'Generated {fname} ({size}x{size}, transparent={transparent})')
    b.close()
