import json,sys,re
sys.path.insert(0,'tools')
from pref_py import PREF
from pyutil import clean,toneless,sandhi,char_pinyin,merge_erhua,join_word
from pypinyin import pinyin, Style
SRC=sys.argv[1]
OVR={'炮':'pào','大都':'dà dōu','折':'zhé','好处':'hǎo chù','结果':'jié guǒ','教学':'jiào xué','坏处':'huài chù','吧':'ba','得':'dé','长':'cháng','还':'hái','地':'de','着':'zhe','行':'xíng','数':'shù','调':'diào','空':'kōng','了':'le','的':'de','和':'hé','乐':'lè','重':'zhòng','觉得':'jué de','睡觉':'shuì jiào','差':'chà','只':'zhǐ','好':'hǎo','种':'zhǒng','少':'shǎo','为':'wèi','看':'kàn','传':'chuán','将':'jiāng','背':'bèi','便宜':'pián yi','教':'jiāo','假':'jiǎ','场':'chǎng','角':'jiǎo','钟':'zhōng','干':'gàn','干净':'gān jìng','一会儿':'yí huìr','一下儿':'yí xiàr','一点儿':'yì diǎnr','一块儿':'yí kuàir','好玩儿':'hǎo wánr','玩儿':'wánr','哪儿':'nǎr','那儿':'nàr','这儿':'zhèr','面条儿':'miàn tiáor','男孩儿':'nán háir','女孩儿':'nǚ háir','小孩儿':'xiǎo háir','没事儿':'méi shìr','有点儿':'yǒu diǎnr','有空儿':'yǒu kòngr','有一点儿':'yǒu yì diǎnr','快点儿':'kuài diǎnr','画儿':'huàr','空儿':'kòngr','干活儿':'gàn huór','笑话儿':'xiào huar','老头儿':'lǎo tóur','那会儿':'nà huìr','不一会儿':'bù yí huìr'}
def load_ko():
  d={}
  import glob
  for fn in sorted(glob.glob('data/ko_l*.txt')):
    for line in open(fn,encoding='utf8'):
      line=line.strip()
      if '=' in line:
        k,v=line.split('=',1); d[k]=v
  return d
KO=load_ko()
KEEP_DS={'待会儿','用得着','用不着','不得了','谁','长','觉','咳','地'}
def ds_py(w):
  s=w['simplified']
  forms=[f['transcriptions']['pinyin'] for f in w['forms']]
  low=[f for f in forms if f[:1].islower()] or forms
  pp=' '.join(char_pinyin(s))
  if s in KEEP_DS: base=low[0]
  else:
    match=[f for f in low if toneless(clean(f))==toneless(clean(pp))]
    base=match[0] if match else pp
  base=base.lower().replace('u:','ü')
  base=re.sub(r'(\w)5\b',r'\1',base)
  syl=base.split(' ')
  # 데이터가 'diǎnr'처럼 합쳐 둔 경우 풀어서 글자 수와 맞춘다
  ex=[]
  for x in syl:
    if x.endswith('r') and x not in ('ér','er') and len(x)>1 and '儿' in s: ex+= [x[:-1],'ér']
    elif x=='r': ex.append('ér')
    else: ex.append(x)
  if len(ex)==len(s): syl=sandhi(list(s),ex); syl=merge_erhua(s,syl)
  return clean(' '.join(syl))
def en(w):
  for f in w['forms']:
    if f['transcriptions']['pinyin'][:1].islower():
      m=[x for x in f['meanings'] if not x.startswith('surname') and 'variant of' not in x and not x.startswith('used in')]
      if m: return '; '.join(m[:2])[:60]
  return '; '.join(w['forms'][0]['meanings'][:2])[:60]
out=[];diff=[]
for lv in range(1,8):
  for w in json.load(open(f'{SRC}/wordlists/exclusive/new/{lv}.json')):
    s=w['simplified']
    pp=' '.join(x[0] for x in pinyin(s,style=Style.TONE))
    py=OVR.get(s) or PREF.get(s) or ds_py(w).lower()
    if len(s)==3 and s[1] in '不得' and s not in OVR and s not in PREF:
      sy=py.split(' ')
      if len(sy)==3: sy[1]='bu' if s[1]=='不' else 'de'; py=' '.join(sy)
    py=join_word(py)
    if lv<=3 and len(s)>1 and s not in OVR and pp.replace(' ','')!=ds_py(w).replace(' ','').lower(): diff.append((s,pp,ds_py(w)))
    pos=w.get('pos') or []
    out.append({'w':s,'p':py,'l':lv,'v':1 if 'v' in pos else 0,'k':KO.get(s,''),'e':'' if s in KO else en(w)})
missing=[o['w'] for o in out if o['l']<=6 and not o['k']]
print('total',len(out),'missingKO',len(missing),missing[:20])

json.dump(out,open('data/words.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))

json.dump({o['w']:o['p'] for o in out},open('data/phrase_py.json','w',encoding='utf8'),ensure_ascii=False)
