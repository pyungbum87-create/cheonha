"""맛보기 묶기: 쓰는 그림과 소리만 out/ 폴더에 모은다. python3 build.py <만들 폴더>"""
import re,sys,shutil,pathlib
from PIL import Image
H=pathlib.Path(__file__).parent;O=pathlib.Path(sys.argv[1]);js=(H/'game.js').read_text()
(O/'img').mkdir(parents=True,exist_ok=True);(O/'sfx').mkdir(exist_ok=True)
for f in('index.html','game.js','rules.js'):shutil.copy(H/f,O/f)
names=set(re.findall(r"bg:'(\w+)'",js))|{n for a in re.findall(r"a:\[([^\]]+)\]",js) for n in re.findall(r"'(\w+)'",a)}|set(re.findall(r"j:'(\w+)'",js))
for n in sorted(names):
    p=next(q for q in(H/f'../art/{n}.webp',H/f'../../art/{n}.webp') if q.exists());im=Image.open(p);im=im.convert('RGB' if '_bg' in n or n.startswith('s2_p') else 'RGBA');im.thumbnail((900,900) if im.mode=='RGB' else (380,380));im.save(O/'img'/f'{n}.webp',quality=84)
for k in re.search(r"for\(const k of\[(.*?)\]\)\(AU",js).group(1).replace("'",'').split(',')+['play']:
    p=H/f'../sfx/{k}.mp3';shutil.copy(p if p.exists() else H/f'../music/{k}.mp3',O/'sfx'/f'{k}.mp3')
