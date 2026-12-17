"""Rebuild the editable source to a separate self-contained HTML. Python 3.9+."""
import base64
import hashlib
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent.parent
SRC=ROOT/'source'
template=(SRC/'index.template.html').read_text(encoding='utf-8')
for token,filename in (('@@STYLE@@','style.css'),('@@SCRIPT@@','game.js')):
    if template.count(token)!=1:
        raise ValueError('Missing or duplicate placeholder: '+token)
    template=template.replace(token,(SRC/filename).read_text(encoding='utf-8'))
for part in ('flavors','plating','market','cookwork','story','counter','jeyuk_model','jeyuk_art','jeyuk_station'):
    template=template.replace('// @@'+part.upper()+'@@', (SRC/(part+'.js')).read_text(encoding='utf8'))
def embed(m):
    filename=m[1]
    data=(SRC/'assets'/filename).read_bytes()
    mime={'webp':'image/webp','png':'image/png'}[filename.rsplit('.',1)[-1]]
    return 'data:'+mime+';base64,'+base64.b64encode(data).decode('ascii')
result=re.sub(r'@@ASSET:([a-zA-Z0-9_.-]+)@@',embed,template)
if '@@ASSET:' in result:
    raise ValueError('Invalid asset placeholder')
out=ROOT/'play'/'shop-v17.html'
out.parent.mkdir(exist_ok=True)
data=result.encode('utf-8')
out.write_bytes(data)
print(out)
print('SHA-256',hashlib.sha256(data).hexdigest())
assert out.read_bytes()==data

# 저장소 안에서 빌드하면 테스트 주소용 파일도 함께 갱신한다.
web=ROOT.parent/'golmok'
if ROOT.name=='golmok_dev' and web.is_dir():
    (web/'index.html').write_bytes(data)
    print(web/'index.html')
