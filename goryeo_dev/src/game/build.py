s=open('src.html').read()
open('index.html','w').write(s.replace('__ZY__',open('zy.json').read()).replace('__ANCH__',open('anchors.json').read()))
