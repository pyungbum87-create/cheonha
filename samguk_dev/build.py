# 빌드: src/ 모듈을 manifest 순서대로 합쳐 index.html 한 파일로 만든다 (삼국지 천하대결 · 천군 전투 엔진에서 갈라져 나옴)
import json, sys, os, datetime
D = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(D, 'src') + '/'
order = json.load(open(S + 'manifest.json'))
ver = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).strftime('%m-%d %H:%M')
out = '\n'.join(open(S + f).read() for f in order).replace('__BUILD__', ver)
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, '..', 'samguk', 'battle', 'index.html')
open(dst, 'w').write(out)
print('built', len(out), 'bytes from', len(order), 'modules ->', os.path.normpath(dst))
if len(sys.argv) <= 1:  # 기본 빌드면 저장 장치(sw.js) 버전도 갱신
    import subprocess; subprocess.run([sys.executable, os.path.join(D, 'stamp_sw.py')])
