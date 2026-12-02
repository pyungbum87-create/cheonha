import os
A='/home/claude/art_test/'
R=[]
def add(cat,name,a,b,kind,note=''):
    for k in (a,b): assert os.path.exists(f'{A}spr_{k}.png'),k
    R.append((cat,name,a,b,kind,note))
named=['hero','hero2','hero3','hero4','hero5','hero6','cspear','cshield','thug','bandit','brute','chief','wolf','nk']
base=lambda c: c if os.path.exists(f'{A}spr_{c}.png') else c+'_wSE'
for c in named:
    for d in ['S','SE','E','NE','N']:
        k=f'{c}_w{d}' if os.path.exists(f'{A}spr_{c}_w{d}.png') else base(c)
        add('A 걷기(반복)',f'{c} {d}',k,k,'반복')
for c in named: add('B 대기 숨쉬기(반복)',c,base(c),base(c),'반복','지피티 지적 반영')
for c in ['m_aspear','m_ashield','m_espear','m_eshield','m_earcher','m_ecav','m_aarcher','m_acav','n_harch','n_lcav','n_hcav']:
    for d in ['S','E','N']: add('C 대군 걷기(반복)',f'{c} {d}',f'{c}_w{d}',f'{c}_w{d}','반복')
for c in ['hero','hero2','hero3','hero4','hero5','hero6']:
    for nm,a,b in [('1타',c,c+'_atk'),('2타',c+'_atk',c+'_atk2'),('3타',c+'_atk2',c+'_atk3'),('1타 복귀',c+'_atk',c),('2타 복귀',c+'_atk2',c),('3타 복귀',c+'_atk3',c),('맞기',c,c+'_hurt'),('쓰러짐',c,c+'_down'),('환호',c,c+'_cheer'),('구르기1→2',c+'_roll1',c+'_roll2'),('구르기2→3',c+'_roll2',c+'_roll3'),('구르기 후 일어남',c+'_roll3',c)]:
        add('D 주인공',f'{c} {nm}',a,b,'한 번')
for c in ['hero','hero2','hero3','hero4','hero5','hero6']:
    for nm,a,b in [('필살',c,c+'_musou'),('필살 복귀',c+'_musou',c),('반격',c,c+'_counter'),('반격 복귀',c+'_counter',c)]: add('D 주인공',c+' '+nm,a,b,'한 번')
for c,ex in [('cspear',['atk','hurt','down','cheer']),('cshield',['atk','hurt','down','cheer']),('thug',['atk','hurt','down']),('bandit',['atk','hurt','down'])]:
    for e in ex: add('E 동료·적',f'{c} {e}',c,f'{c}_{e}','한 번')
    add('E 동료·적',f'{c} 공격 복귀',f'{c}_atk',c,'한 번')
for e in ['atk','slam','down']: add('E 동료·적','brute '+e,'brute','brute_'+e,'한 번')
add('E 동료·적','brute 공격 복귀','brute_atk','brute','한 번'); add('E 동료·적','brute 내려찍기 복귀','brute_slam','brute','한 번')
for c,b0 in [('chief','chief'),('wolf','wolf_wSE')]:
    add('E 동료·적',c+' 들어올림',b0,c+'_wind','한 번'); add('E 동료·적',c+' 내려찍기',c+'_wind',c+'_chop','한 번'); add('E 동료·적',c+' 복귀',c+'_chop',b0,'한 번'); add('E 동료·적',c+' 쓰러짐',b0,c+'_down','한 번')
add('E 동료·적','wolf 맞기','wolf_wSE','wolf_hurt','한 번')
for e in ['atk','hurt','down']: add('E 동료·적','nk '+e,'nk_wSE','nk_'+e,'한 번','말 탄 자세로 다시 받음' if e!='atk' else '말 탄 자세')
add('E 동료·적','nk 공격 복귀','nk_atk','nk_wSE','한 번')
for c,a in [('m_aspear','atk'),('m_espear','atk'),('m_ashield','atk'),('m_eshield','atk'),('m_ecav','atk'),('m_acav','atk'),('n_lcav','atk'),('n_hcav','atk')]: add('F 대군 공격',f'{c} 공격',f'{c}_wE',f'{c}_{a}','한 번','복귀는 거꾸로 재생')
for c in ['m_earcher','m_aarcher','n_harch']: add('F 대군 공격',c+' 당김',c+'_wE',c+'_draw','한 번'); add('F 대군 공격',c+' 발사',c+'_draw',c+'_loose','한 번')
for c in ['m_aspear','m_espear','m_ashield','m_eshield','m_earcher','m_ecav','m_aarcher','m_acav','n_harch','n_lcav','n_hcav']:
    if os.path.exists(f'{A}spr_{c}_down.png'): add('G 대군 쓰러짐',c,f'{c}_wE',f'{c}_down','한 번','지피티 지적 반영')
for c in ['hero','hero2','hero3','hero4','hero5','hero6','cspear','cshield','thug','bandit']: add('I 맞기 복귀',c,c+'_hurt',c,'한 번','지피티: 거꾸로 재생은 반동이 어색')
add('I 맞기 복귀','wolf','wolf_hurt','wolf_wSE','한 번'); add('I 맞기 복귀','nk','nk_hurt','nk_wSE','한 번')
add('H 배','노 당김','row_catch','row_finish','한 번'); add('H 배','노 되돌림','row_finish','row_catch','한 번')
for k in ['sail_t','sail_e','pennant_a','banner_e']: add('H 배',k+' 펄럭임',k,k,'반복')
from collections import Counter
n=len(R); mins=8+n; hrs=mins/60*1.2; c=Counter(r[0] for r in R)
md=['# 런팟 일괄 처리 목록 v2 (지피티 검수 반영)','',f'- 영상 수: **{n}개**',f'- 예상: 약 {hrs:.1f}시간, 약 **${hrs*0.63:.2f}** (A40 $0.63/시간, 권장 충전 $5)','- 왼쪽 방향은 오른쪽 뒤집기, 대군 공격 복귀만 거꾸로 재생(영상 안 만듦)', '- 진행: 서버 한 번만 켜고, 대표 동작 10개를 먼저 뽑아 확인한 뒤 같은 서버에서 나머지를 이어서 처리(모델 다시 받지 않음)','','| 분류 | 개수 |','|---|---|']+[f'| {k} | {v} |' for k,v in c.items()]+['','| # | 분류 | 이름 | 시작 | 끝 | 종류 | 비고 |','|---|---|---|---|---|---|---|']+[f'| {i} | {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]} |' for i,r in enumerate(R,1)]
open('/home/claude/m1/runpod_pairs.md','w').write('\n'.join(md)); print(n,round(hrs,2),round(hrs*0.63,2),dict(c))
