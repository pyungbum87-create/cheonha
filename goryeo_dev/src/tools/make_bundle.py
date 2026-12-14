# 출시용 한 묶음: 첫 화면(전체 지도·성장·보급 상자) + 15장을 한 주소 아래에 모음 → 전공·등급·성장이 모든 장에 이어짐
import os, re, shutil, hashlib
H = '/home/claude'; OUT = f'{H}/full'
DIRS = {'anyung': 'ch0', 'seohui': 'seohui', 'hh1': 'ch1', 'samsu': 'samsu', 'tongju': 'tongju', 'gwakju': 'gwakju', 'bogeup': 'bogeup', 'seogyeong': 'seogyeong', 'namhaeng': 'namhaeng', 'murodae': 'ch3', 'aejeon': 'ch4', 'hh2': 'ch5', 'jaju': 'jaju', 'cheokhu': 'cheokhu', 'guju': 'guju'}
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(f'{OUT}/img'); os.makedirs(f'{OUT}/snd')
for f in os.listdir(f'{H}/guju/snd'): shutil.copy(f'{H}/guju/snd/{f}', f'{OUT}/snd/{f}')
seen = {}
def img(src):   # 같은 그림은 한 번만 넣음
    h = hashlib.md5(open(src, 'rb').read()).hexdigest()[:10]; name = f'{h}.webp'
    if h not in seen: shutil.copy(src, f'{OUT}/img/{name}'); seen[h] = name
    return name
for k, d in DIRS.items():
    s = open(f'{H}/{d}/index.html').read(); os.makedirs(f'{OUT}/ch/{k}')
    for f in os.listdir(f'{H}/{d}/img'):
        n = img(f'{H}/{d}/img/{f}'); s = s.replace(f"'img/{f}'", f"'../../img/{n}'").replace(f'url(img/{f})', f'url(../../img/{n})')
    s = s.replace("'snd/", "'../../snd/")
    assert "'img/" not in s and "url(img/" not in s, (k, re.findall(r".{20}'img/.{20}", s)[:2])
    open(f'{OUT}/ch/{k}/index.html', 'w').write(s)
# 첫 화면: 이야기 표·소리·광고·성장 모듈은 guju에서 그대로 가져옴(같은 코드)
g = open(f'{H}/guju/index.html').read()
a = g.index('<script>/* plinkfx'); b = g.index('/* ADS-END */') + len('/* ADS-END */')
lib = g[a:b] + '\n</script>'
lib = lib.replace("'snd/", "'snd/")
lib = lib.replace('href="../../index.html">전체 지도로', 'href="index.html">전체 지도로')  # 첫 화면에서는 자기 자신
hub = open(f'{H}/tools/hub_src.html').read().replace('__LIB__', lib)
open(f'{OUT}/index.html', 'w').write(hub)
print('chapters', len(DIRS), 'images', len(seen), 'MB', round(sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs) / 1e6, 1))
