import sys; sys.path.insert(0, '/home/claude/tools')
from add_ads import patch_text
s = patch_text(open('src.html').read())
open('index.html', 'w').write(s.replace('__ATLAS__', open('atlas.json').read()))
