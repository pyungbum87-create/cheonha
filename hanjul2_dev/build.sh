#!/bin/bash
# 빌드: 규칙(core) + 화면(ui)을 game.js 하나로 합치고 버전 번호를 찍는다
cd "$(dirname "$0")"
B=$(TZ=Asia/Seoul date +%m%d-%H%M)
{ echo '(()=>{"use strict";'; cat src/core.js src/ui.js; echo '})();'; } | sed "s/__BUILD__/$B/g" > web/game.js
mkdir -p web/res
cp web_config.json web/config.json
ART=$(cd web/res && ls 2>/dev/null | grep -E "\.(png|jpg|jpeg|webp)$" | python3 -c "import sys,json;print(json.dumps([l.strip() for l in sys.stdin if l.strip()]))")
sed -i "s/__ART__/$ART/" web/game.js
/opt/npm-tools/node_modules/esbuild/bin/esbuild web/game.js --minify --target=es2017 --charset=utf8 --outfile=web/game.min.js --log-level=warning && mv web/game.min.js web/game.js
cat > web/index.html <<H
<!doctype html><html lang="ko"><head><meta charset="utf-8"/><meta http-equiv="Cache-Control" content="no-cache"/><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/><title>한줄팡 · 一行消 · Line Pop</title><meta name="theme-color" content="#FFF3DC"/><link rel="icon" type="image/png" href="icon-192.png"/><link rel="apple-touch-icon" href="apple-touch-icon.png"/><meta name="apple-mobile-web-app-capable" content="yes"/><meta name="mobile-web-app-capable" content="yes"/><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#FFF3DC;touch-action:none;overscroll-behavior:none}canvas{display:block;position:fixed;left:0;top:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}</style></head><body><canvas id="game"></canvas><script src="game.js?v=$B"></script></body></html>
H
for p in wx tt; do mkdir -p $p; cp web/game.js $p/game.js; rm -rf $p/res; cp -r web/res $p/res; echo '{"deviceOrientation":"portrait","showStatusBar":false}' > $p/game.json; done
echo '{"appid":"여기에_위챗_AppID","projectname":"hanjulpang","compileType":"game","setting":{"es6":true,"minified":true}}' > wx/project.config.json
echo '{"appid":"여기에_더우인_AppID","projectname":"hanjulpang","setting":{"es6":true,"minified":true}}' > tt/project.config.json
# 한 파일짜리(미리보기·공유용)
python3 - "$B" <<'P'
import sys,re
import os,base64
h=open('web/index.html').read();j=open('web/game.js').read()
imgs={f:'data:image/'+('jpeg' if f.endswith(('jpg','jpeg')) else f.rsplit('.',1)[1])+';base64,'+base64.b64encode(open('web/res/'+f,'rb').read()).decode() for f in os.listdir('web/res')}
j=j.replace("im.src='res/'+file+","im.src=(window.__IMG&&__IMG[file])||'res/'+file+")
j='window.__IMG='+__import__('json').dumps(imgs)+';'+j
h=re.sub(r'<script src="game\.js\?v=[^"]*"></script>',lambda m:'<script>'+j.replace('</script','<\\/script')+'</script>',h)
open('single.html','w').write(h)
P
echo BUILD $B
