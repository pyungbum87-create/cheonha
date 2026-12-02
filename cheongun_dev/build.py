# 빌드: src/ 모듈을 manifest 순서대로 합쳐 index.html 한 파일로 만든다 (아티팩트·미니게임 배포용)
import json,sys
S='/home/claude/m1/src/'
order=json.load(open(S+'manifest.json'))
import datetime
ver=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).strftime('%m-%d %H:%M')
out='\n'.join(open(S+f).read() for f in order).replace('__BUILD__',ver)  # 화면에 빌드 시각 표시 (폰에서 최신판인지 확인용)
open(sys.argv[1] if len(sys.argv)>1 else '/home/claude/m1/index.html','w').write(out)
print('built',len(out),'bytes from',len(order),'modules')
