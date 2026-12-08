# 빌드: src/ 모듈을 manifest 순서대로 합쳐 index.html 한 파일로 만든다 (삼국지 천하대결 · 천군 전투 엔진에서 갈라져 나옴)
import json, sys, os, datetime
D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'src') + '/'
order = json.load(open(S + 'manifest.json'))
ver = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).strftime('%m-%d %H:%M')
out = '\n'.join(open(S + f).read() for f in order).replace('__BUILD__', ver)
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, '..', 'samguk', 'battle', 'index.html')
# 2026-12-08 시작 속도: 안에 박힌 그림(base64 약 3.4MB, 압축이 안 돼 내려받기 2.8MB)을 img/ 파일로 뺀다.
# 코드만 바뀌면 다시 받는 건 글자 부분(약 200KB 압축)뿐이고, 그림은 폰 저장 장치(sw.js)가 계속 씀. 이름 = 내용 해시라 그림이 바뀌면 이름도 바뀜.
import re, hashlib
IMG = os.path.join(os.path.dirname(dst), 'img'); os.makedirs(IMG, exist_ok=True); keep = set()
def _ext(m):
    import base64
    t, b = m.group(1), m.group(2); raw = base64.b64decode(b); n = hashlib.sha1(raw).hexdigest()[:12] + ('.webp' if t == 'webp' else '.png')
    if n not in keep:
        keep.add(n); f = os.path.join(IMG, n)
        if not os.path.exists(f): open(f, 'wb').write(raw)
    return 'img/' + n
out = re.sub(r'data:image/(webp|png);base64,([A-Za-z0-9+/=]+)', _ext, out)
for f in os.listdir(IMG):
    if f not in keep: os.remove(os.path.join(IMG, f))
open(dst, 'w').write(out)
print('built', len(out), 'bytes from', len(order), 'modules ->', os.path.normpath(dst))
if len(sys.argv) <= 1:  # 기본 빌드면 저장 장치(sw.js) 버전도 갱신
    import subprocess; subprocess.run([sys.executable, os.path.join(D, 'stamp_sw.py')])
