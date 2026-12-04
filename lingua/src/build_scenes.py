import json,re,glob,sys
from pypinyin import pinyin, Style, load_phrases_dict
words=json.load(open('data/words.json'))
W={w['w']:w for w in words}
load_phrases_dict({k:[[s] for s in v.split(' ')] for k,v in json.load(open('data/phrase_py.json')).items() if len(k)>1 and len(v.split(' '))==len(k)})
MAXL=max(len(k) for k in W)
def seg(s):
  i=0;out=[]
  while i<len(s):
    for L in range(min(MAXL,len(s)-i),0,-1):
      t=s[i:i+L]
      if t in W or L==1: out.append(t);i+=L;break
  return out
PUN=set('，。！？、：；“”"（）…—,.!? ')
CUSTOM={'要不要':'yào bu yào','有没有':'yǒu méi yǒu','是不是':'shì bu shì','能不能':'néng bu néng','会不会':'huì bu huì','需不需要':'xū bu xūyào','东西':'dōngxi','退还':'tuìhuán','还给':'huán gěi','一下子':'yíxiàzi'}
DEI_PREV={'我','你','他','她','我们','你们','他们','咱们','就','还','也','都','不过','那','可','总','必须'}
def py(s):
  toks=[]
  i=0
  while i<len(s):
    hit=None
    for k in sorted(CUSTOM,key=len,reverse=True):
      if s.startswith(k,i): hit=k;break
    if hit: toks.append(hit); i+=len(hit); continue
    piece=seg(s[i:])[0]; toks.append(piece); i+=len(piece)
  r=[]
  for j,t in enumerate(toks):
    prev=toks[j-1] if j else ''; nxt=toks[j+1] if j+1<len(toks) else ''
    if t in PUN or not re.search(r'[\u4e00-\u9fff]',t): r.append(t);continue
    if t in CUSTOM: r.append(CUSTOM[t]);continue
    if t=='儿' and r and prev not in PUN: r[-1]=r[-1]+'r';continue
    if t=='得': r.append('děi' if prev in DEI_PREV else 'de');continue
    if t=='还' and (not nxt or nxt in PUN): r.append('huán');continue
    if t in W and len(t)>1: r.append(W[t]['p'].replace(' ',''))
    else: r.append(''.join(x[0] for x in pinyin(t,style=Style.TONE)))
  s=' '.join(r)
  s=re.sub(r' ([，。！？、：；,.!?…”）])',r'\1',s).replace('“ ','“')
  for a,b in (('，',', '),('。','. '),('！','! '),('？','? '),('、',', '),('：',': '),('；','; '),('“','"'),('”','"'),('…','… ')): s=s.replace(a,b)
  return re.sub(r'\s+',' ',s).strip()
def toks(s):
  return [t for t in seg(s) if t in W]
scenes=[];issues=[]
for f in sorted(glob.glob('data/scenes_l*.txt')):
  cur=None
  for ln in open(f,encoding='utf8'):
    ln=ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'): continue
    if ln.startswith('@'):
      a=[x.strip() for x in ln[1:].split('|')]
      cur={'id':a[0],'place':a[1],'lv':int(a[2]),'title':a[3],'npc':a[4],'goal':a[5],'t':[]}
      scenes.append(cur);continue
    kind,rest=ln[:2],ln[2:].strip()
    zh,ko=[x.strip() for x in rest.rsplit('|',1)] if '|' in rest.replace('||','') else (rest,'')
    # careful split: last ' | '
    zh,ko=[x.strip() for x in rest.rsplit(' | ',1)]
    if kind=='N:':
      cur['t'].append({'s':'n','zh':zh,'py':py(zh),'ko':ko,'w':toks(zh)})
    else:
      m=re.search(r'\[([^\]]+)\]',zh); m2=re.search(r'\{(.+)\}',zh)
      if m:
        opts=m.group(1).split('|'); full=zh.replace(m.group(0),opts[0])
        cur['t'].append({'s':'v','zh':full,'py':py(full),'ko':ko,'pre':zh[:m.start()],'post':zh[m.end():],'o':opts,'w':toks(full)})
        for o in opts:
          if o not in W: issues.append((cur['id'],'opt not in HSK',o))
      elif m2:
        opts=m2.group(1).split('||')
        cur['t'].append({'s':'c','zh':opts[0],'py':py(opts[0]),'ko':ko,'o':opts,'opy':[py(o) for o in opts],'w':toks(opts[0])})
      else: issues.append((cur['id'],'bad P',zh))
  # level check
for sc in scenes:
  hi=set()
  for t in sc['t']:
    for tk in seg(t['zh']):
      if re.search(r'[一-鿿]',tk) and (tk not in W): hi.add(tk+'(?)')
      elif tk in W and W[tk]['l']>sc['lv']+1: hi.add(f"{tk}({W[tk]['l']})")
  if hi: issues.append((sc['id'],'above level',' '.join(sorted(hi))))
print(len(scenes),'scenes'); [print(*i) for i in issues]
json.dump(scenes,open('data/scenes.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(scenes[0]['t'][1])
