import re, glob
h = open('dist/index.html').read()
js_path = glob.glob('dist/assets/*.js')[0]
js = open(js_path).read().replace('</script', '<\\/script')
h = re.sub(r'<script type="module" crossorigin src="[^"]+"></script>', lambda m: '', h)
h = h.replace('</body>', '<script type="module">' + js + '</script>\n</body>')
open('dist/game.html', 'w').write(h)
print(len(h))
