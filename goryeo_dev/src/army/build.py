s=open('src.html').read();open('index.html','w').write(s.replace('__ATLAS__',open('atlas.json').read()))
