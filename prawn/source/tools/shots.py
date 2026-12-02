import time, subprocess, sys
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['python3','-m','http.server','8765','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(0.5)
steps = open(sys.argv[1]).read().split('\n---\n')
W = int(sys.argv[2]) if len(sys.argv)>2 else 1280; H = int(sys.argv[3]) if len(sys.argv)>3 else 720
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':W,'height':H}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("document.getElementById('intro').classList.add('hide')")
    for i, st in enumerate(steps):
        r = pg.evaluate(st); pg.wait_for_timeout(int(__import__('os').environ.get('WAIT','1800')))
        pg.screenshot(path=f'/tmp/shot{i}.png'); print(i, r)
    print('ERR', errs[:5])
    b.close()
srv.terminate()
