import sys; sys.path.insert(0, '/home/claude/tools')
from add_ads import patch_text   # 보상형 광고 '원군 부르기'는 빌드할 때 넣음(원본 src.html은 그대로)
s = patch_text(open('src.html').read())
open('index.html', 'w').write(s.replace('__ATLAS__', open('atlas.json').read()))
