#!/bin/bash
# 새 전투 빌드: source → samguk/field (그림은 그대로 복사, 코드는 한 파일로 묶음)
set -e
cd "$(dirname "$0")"; OUT=../../samguk/field
[ -d node_modules ] || npm install --silent
mkdir -p $OUT; cp -r source/. $OUT/; rm -rf $OUT/js
npx esbuild source/js/main.js --bundle --format=iife --minify --charset=utf8 --outfile=$OUT/field.min.js --log-level=warning
python3 - <<'P'
import re,hashlib
h=open('source/index.html').read();v=hashlib.md5(open('../../samguk/field/field.min.js','rb').read()).hexdigest()[:8]
h=re.sub(r'<script type="importmap">[\s\S]*?<script type="module"[^>]*></script>',f'<script src="field.min.js?v={v}"></script>',h);F=''.join(re.findall(r'@font-face\{[^}]*\}',open('../../samguk/index.html').read())).replace('url(fonts/','url(../fonts/');h=h.replace('/*FONTS*/',F);open('../../samguk/field/index.html','w').write(h)
P
du -sh $OUT
