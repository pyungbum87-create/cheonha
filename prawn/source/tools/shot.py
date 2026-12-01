# 사용: shot.py 출력.png [초] [js 동작]
import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
out = sys.argv[1]; wait = float(sys.argv[2]) if len(sys.argv) > 2 else 4; js = sys.argv[3] if len(sys.argv) > 3 else ''
srv = subprocess.Popen(['python3', '-m', 'http.server', '8765', '-d', 'dist'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.6)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1280, 'height': 720})
        logs = []
        pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}'))
        pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
        pg.goto('http://localhost:8765/index.html')
        pg.wait_for_timeout(1500)
        pg.evaluate("document.getElementById('intro').classList.add('hide')")
        if js: print('JS:', pg.evaluate(js))
        pg.wait_for_timeout(int(wait * 1000))
        pg.screenshot(path=out)
        seen=set(); [print(l[:1500]) for l in logs if not (l[:80] in seen or seen.add(l[:80]))]
        b.close()
finally:
    srv.terminate()
