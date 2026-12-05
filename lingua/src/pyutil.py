"""병음 공통 도구: 성조 읽기, 一·不 성조 변화, 儿화 합치기, 표기 정리"""
import re, unicodedata
from pypinyin import pinyin, Style
TONES={'ā':1,'á':2,'ǎ':3,'à':4,'ē':1,'é':2,'ě':3,'è':4,'ī':1,'í':2,'ǐ':3,'ì':4,'ō':1,'ó':2,'ǒ':3,'ò':4,'ū':1,'ú':2,'ǔ':3,'ù':4,'ǖ':1,'ǘ':2,'ǚ':3,'ǜ':4}
def tone(syl):
  for c in syl:
    if c in TONES: return TONES[c]
  return 5
def toneless(s):
  s=s.replace('u:','ü')
  return ''.join(c for c in unicodedata.normalize('NFD',s) if unicodedata.category(c)!='Mn').replace(' ','').replace("'",'').lower()
def clean(p):
  p=p.replace('u:','ü').replace('U:','Ü')
  p=re.sub(r'r5\b','r',p); p=re.sub(r'(\w)5\b',r'\1',p)
  p=re.sub(r' r\b','r',p)   # 데이터의 'wán r' -> 'wánr'
  return re.sub(r'\s+',' ',p).strip()
NUM='一二三四五六七八九十零百千万'
def sandhi(chars, syls):
  """chars: 글자 목록, syls: 같은 길이의 병음 음절 목록. 一·不 성조 변화 적용."""
  out=list(syls)
  for i,(c,s) in enumerate(zip(chars,syls)):
    nxt=syls[i+1] if i+1<len(syls) else None
    nc=chars[i+1] if i+1<len(chars) else ''
    pc=chars[i-1] if i>0 else ''
    if not nxt or not re.search('[a-zü]',nxt or ''): continue
    t=tone(nxt)
    if c=='不' and s=='bù' and t==4: out[i]='bú'
    if c=='一' and s=='yī':
      if (pc and pc in '第十初') or ''.join(chars[max(0,i-2):i])=='星期' or (nc and (nc in '月号日' or nc in '一二三四五六七八九十零')) or (pc and pc in NUM): continue
      if t==4: out[i]='yí'
      elif t in (1,2,3): out[i]='yì'
  return out
def char_pinyin(text):
  """문맥을 보는 글자별 병음(pypinyin 문장 단위)"""
  return [x[0] for x in pinyin(text,style=Style.TONE,errors=lambda s:list(s))]

NOT_ERHUA={'女儿','孤儿','少儿','婴儿','幼儿','儿','儿女','儿子','儿童','健儿','胎儿','宠儿','混血儿','新生儿'}
def merge_erhua(word, syls):
  """글자 '儿'이 儿화일 때 앞 음절에 r을 붙인다"""
  if word in NOT_ERHUA or not word.endswith('儿') or len(word)<2: return syls
  out=[]; 
  for c,sy in zip(word,syls):
    if c=='儿' and out and len(out)==len(word)-1 and sy in ('ér','er','r'): out[-1]+='r'
    else: out.append(sy)
  return out

AOE=set('aāáǎàoōóǒòeēéěè')
def join_word(p):
  """단어 병음을 붙여 쓰되, a·o·e로 시작하는 음절 앞에는 ' 를 넣는다 (kě'ài)"""
  syl=[x for x in p.split(' ') if x]
  out=syl[0] if syl else ''
  for x in syl[1:]:
    out+=("'" if x[0] in AOE else '')+x
  return out
