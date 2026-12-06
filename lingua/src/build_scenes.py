import json,re,glob,sys
from pypinyin import pinyin, Style, load_phrases_dict
sys.path.insert(0,'tools')
from pyutil import sandhi,char_pinyin,toneless,NOT_ERHUA,join_word,AOE
words=json.load(open('data/words.json'))
W={w['w']:w for w in words}
#load_phrases_dict({k:[[s] for s in v.split(' ')] for k,v in json.load(open('data/phrase_py.json')).items() if len(k)>1 and len(v.split(' '))==len(k)})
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
NAMES={'小王':'Xiǎo Wáng','宋代':'Sòngdài','江南小馆':'Jiāngnán Xiǎoguǎn','春节':'Chūnjié','中秋节':'Zhōngqiūjié','端午节':'Duānwǔjié','韩语':'Hányǔ','汉语':'Hànyǔ','中文':'Zhōngwén','英文':'Yīngwén','汉字':'Hànzì','韩币':'Hánbì','北京大学':'Běijīng Dàxué','北京':'Běijīng','上海':'Shànghǎi','中国':'Zhōngguó','韩国':'Hánguó','云南':'Yúnnán','天安门东':'Tiān\'ānmén Dōng','天安门':'Tiān\'ānmén','小雨':'Xiǎoyǔ','金民':'Jīn Mín','小金':'Xiǎo Jīn','美玲':'Měilíng','阿杰':'Ājié'}
CUSTOM.update({'划坏':'huá huài','都会':'dōu huì','就有的':'jiù yǒu de','走不了':'zǒu bu liǎo','出不去':'chū bu qù','成功率':'chénggōnglǜ','不可抗力':'bùkěkànglì','千分之':'qiānfēnzhī','学长':'xuézhǎng','发展中国家':'fāzhǎnzhōng guójiā','消消气':'xiāoxiao qì','客服':'kèfú','退款':'tuìkuǎn','排查':'páichá','分开放':'fēnkāi fàng','姓金':'xìng Jīn','周一':'zhōuyī','周二':"zhōu'èr",'周三':'zhōusān','周四':'zhōusì','周五':'zhōuwǔ','周六':'zhōuliù','周日':'zhōurì','聊聊':'liáoliao','谈谈':'tántan','问问':'wènwen','做做':'zuòzuo','老人们':'lǎorénmen','百分之一':'bǎifēnzhī yī','从前天':'cóng qiántiān','星期二':"xīngqī'èr",'星期三':'xīngqīsān','星期四':'xīngqīsì','星期五':'xīngqīwǔ','星期天':'xīngqītiān','星期日':'xīngqīrì','百分之':'bǎifēnzhī','从来不':'cónglái bù','睡不好':'shuì bu hǎo','火车站':'huǒchēzhàn','星期一':'xīngqīyī','星期六':'xīngqīliù','看看':'kànkan','试试':'shìshi','想想':'xiǎngxiang','听听':'tīngting','写写':'xiěxie','尝尝':'chángchang','雨伞':'yǔsǎn','找不到':'zhǎo bu dào','买不到':'mǎi bu dào','修不好':'xiū bu hǎo','修得好':'xiū de hǎo','开不了':'kāi bu liǎo','看不见':'kàn bu jiàn','睡不好':'shuì bu hǎo','下个月':'xià ge yuè','上个月':'shàng ge yuè','可爱':"kě'ài",'两个人':'liǎng gè rén','韩国人':'Hánguórén','中国人':'Zhōngguórén'})
DEI_PREV={'我','你','他','她','我们','你们','他们','咱们','就','还','也','都','不过','那','可','总','必须'}
FLAGS=[]
import jieba, logging
jieba.setLogLevel(logging.ERROR)
for _w in W: jieba.add_word(_w, freq=None)
for _w in list(CUSTOM)+list(NAMES): jieba.add_word(_w)
PROT=re.compile('('+'|'.join(sorted(map(re.escape,list(CUSTOM)+list(NAMES)),key=len,reverse=True))+')')
def rmm(t):
  """사전에 없는 덩어리를 오른쪽부터 가장 긴 단어로 자른다"""
  out=[]; j=len(t)
  while j>0:
    for L in range(min(MAXL,j),0,-1):
      x=t[j-L:j]
      if x in W or L==1: out.insert(0,x); j-=L; break
  return out
STOP=set('儿不没个了的一两得很也是在和就都还又着过把被给对零二三四五六七八九十百千万几半这那哪每本件条部种太真别再先才要会能想您你我他她它们长更')
CH=re.compile(r'[\u4e00-\u9fff]+')
def tokenize(s):
  """(조각, 종류) 목록. 종류: w=단어, p=문장부호/기타"""
  out=[]; pos=0
  for m in CH.finditer(s):
    if m.start()>pos: out.append((s[pos:m.start()],'p'))
    for t in [x for chunk in PROT.split(m.group(0)) if chunk for x in ([chunk] if chunk in CUSTOM or chunk in NAMES else jieba.lcut(chunk, HMM=False))]:
      if t in W or t in CUSTOM or t in NAMES: out.append((t,'w'))
      elif len(t)>1 and t.endswith('们') and t[:-1] in W: out+= [(t[:-1],'w'),('们','w')]
      else:
        pieces=rmm(t)
        glue = (1<len(t)<=3 and all(len(x)==1 for x in pieces) and not any(c in t for c in STOP)
                and (jieba.get_FREQ(t) or 0)>=50)
        for k,x in enumerate(pieces): out.append((x,'g' if glue and k>0 else 'w'))
    pos=m.end()
  if pos<len(s): out.append((s[pos:],'p'))
  return out
def analyze(s):
  toks=tokenize(s)
  ctx=char_pinyin(s)
  units=[]; pos=0; tk=[]; gl=[]
  for j,(t,kind) in enumerate(toks):
    cp=ctx[pos:pos+len(t)]; pos+=len(t); tk.append(t); n0=len(units)
    if kind=='p':
      units.append([j,t,t.strip()]); continue
    prev=toks[j-1][0] if j else ''; nxt=toks[j+1][0] if j+1<len(toks) else ''
    if t in NAMES: units.append([j,t,NAMES[t]]); continue
    if t in CUSTOM: units.append([j,t,CUSTOM[t]]); continue
    if t=='们' and units: units[-1][2]+='men'; continue
    if t=='儿' and units and prev not in NOT_ERHUA and kind=='w' and toks[j-1][1]=='w': units[-1][2]+='r'; continue
    if t=='得': units.append([j,t,'děi' if prev in DEI_PREV else 'de']); continue
    if t=='还' and (not nxt or not CH.match(nxt)): units.append([j,t,'huán']); continue
    if t=='不' and prev and prev==nxt: units.append([j,t,'bu']); continue
    if t in W and len(t)>1:
      wp=W[t]['p']
      if toneless(wp)!=toneless(' '.join(cp)) and '儿' not in t: FLAGS.append((s,t,wp,' '.join(cp)))
      units.append([j,t,join_word(wp)]); continue
    if t=='哇': units.append([j,t,'wā']); continue
    if t=='更': units.append([j,t,'gèng']); continue
    if t=='和': units.append([j,t,'hé']); continue
    if t=='地': units.append([j,t,'de']); continue
    if t=='只': units.append([j,t,'zhī' if prev and prev[-1] in '这那一两几每三四五六七八九十' else 'zhǐ']); continue
    if t=='长': units.append([j,t,'zhǎng' if nxt in ('大','得','高','胖') else 'cháng']); continue
    units.append([j,t,cp[0] if cp else t])
  kinds=[k for _,k in toks]
  syl=sandhi([u[1] for u in units],[u[2] for u in units])
  NUMC='一二三四五六七八九十百千万零'
  parts=[]
  for k,(u,y) in enumerate(zip(units,syl)):
    if parts and kinds[u[0]]=='g': parts[-1]+=("'" if y[:1] in AOE else '')+y
    elif parts and len(u[1])==1 and u[1] in NUMC and len(units[k-1][1])==1 and units[k-1][1] in NUMC: parts[-1]+=("'" if y[:1] in AOE else '')+y
    else: parts.append(y)
  out=' '.join(x for x in parts if x)
  out=re.sub(r' ([，。！？、：；,.!?…”）])',r'\1',out)
  for a,b in (('，',', '),('。','. '),('！','! '),('？','? '),('、',', '),('：',': '),('；','; '),('“','"'),('”','"'),('（','('),('）',')'),('……','\x00 '),('…','… '),('\x00','……')): out=out.replace(a,b)
  out=re.sub(r'"\s*([^"]*?)\s*"',r'"\1"',out).replace('( ','(').replace(' )',')')
  return re.sub(r'\s+',' ',out).strip(), tk
def py(s): return analyze(s)[0]
def tks(s): return analyze(s)[1]
def toks(s):
  return [t for t in tks(s) if t in W]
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
      cur['t'].append({'s':'n','zh':zh,'py':py(zh),'tk':tks(zh),'ko':ko,'w':toks(zh)})
    else:
      m=re.search(r'\[([^\]]+)\]',zh); m2=re.search(r'\{(.+)\}',zh)
      if m:
        opts=m.group(1).split('|'); full=zh.replace(m.group(0),opts[0])
        cur['t'].append({'s':'v','zh':full,'py':py(full),'tk':tks(full),'ko':ko,'pre':zh[:m.start()],'post':zh[m.end():],'o':opts,'w':toks(full)})
        for o in opts:
          if o not in W: issues.append((cur['id'],'opt not in HSK',o))
      elif m2:
        opts=m2.group(1).split('||')
        cur['t'].append({'s':'c','zh':opts[0],'py':py(opts[0]),'tk':tks(opts[0]),'ko':ko,'o':opts,'opy':[py(o) for o in opts],'otk':[tks(o) for o in opts],'w':toks(opts[0])})
      else: issues.append((cur['id'],'bad P',zh))
  # level check
for sc in scenes:
  hi=set()
  for t in sc['t']:
    for tk in seg(t['zh']):
      if re.search(r'[一-鿿]',tk) and (tk not in W): hi.add(tk+'(?)')
      elif tk in W and W[tk]['l']>sc['lv']+1: hi.add(f"{tk}({W[tk]['l']})")
  if hi: issues.append((sc['id'],'above level',' '.join(sorted(hi))))
print(len(scenes),'scenes'); [print(*i) for i in issues if i[1]!='above level']
print('FLAGS',len(FLAGS)); [print('F',*f) for f in FLAGS]
json.dump(scenes,open('data/scenes.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))

