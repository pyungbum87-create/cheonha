"""장수 만들기: pics/에 5방향이 모인 장수를 차례로 움직임까지 만들어 게임에 넣는다. python gens.py 최대초"""
import sys,os,time,json;sys.path.insert(0,'/home/claude/cheonha/samguk_dev/field');import mount,pack_units,hd
V=['side','front','back','down','up'];OUT='/home/claude/cheonha/samguk_dev/field/source/units'
L='old/cavalry/lance_cut.png';W=lambda n:f'weapons/{n}.png' if os.path.exists(f'weapons/{n}.png') else L
WP=dict(guanyu='guandao',zhangfei='snake',lvbu='halberd',cao='sword',liubei='sword',sunquan='sword',yuanshao='sword',dongzhuo='sword',zhugeliang='sword',simayi='sword',pangtong='sword',guojia='sword',luxun='sword',sunfuren='sword',gen_d='sword',gen_f='sword',xuchu='guandao',huangzhong='guandao',weiyan='guandao',huaxiong='guandao',yanliang='guandao',pangde='guandao',ganning='guandao',dianwei='halberd',taishici='halberd',xuhuang='axe',wenchou='trident',menghuo='mace',zhangliao='halberd',gen_e='mace')
NAMES='gen_a gen_b gen_c gen_d gen_e gen_f guanyu zhaoyun zhangfei lvbu cao liubei sunquan sunce machao huangzhong zhugeliang zhouyu simayi xiahoudun zhangliao xuchu dianwei yuanshao dongzhuo ganning taishici jiangwei weiyan luxun lumeng sunfuren zhanghe xuhuang xiahouyuan caoren yanliang wenchou huaxiong pangtong guojia menghuo pangde'.split()
t0=time.time();lim=float(sys.argv[1]);done=json.load(open('gens_done.json')) if os.path.exists('gens_done.json') else []
if __name__=='__main__':
  last=300
  for n in NAMES:
    if n in done or not all(os.path.exists(f'pics/{n}_{v}.png') for v in V):continue
    if time.time()-t0+last>lim:print('시간 됨');break
    t=time.time();gen=n.startswith('gen_');bad=mount.prep(n,{v:f'pics/{n}_{v}.png' for v in V},weapon=W(WP.get(n,'spear')),general=True,team=gen)
    mount.build(n,('idle','run','attack','hit','fall','slash'));pack_units.pack(OUT,n,f'work/{n}/all.zip',plain=not gen,S=.44,Q=60);hd.make(OUT,n,not gen);os.system(f'rm -rf work/{n}/out');done.append(n);json.dump(done,open('gens_done.json','w'));last=time.time()-t+20;print(n,round(last),'초',bad or '',flush=True)
  print('완료',len(done),'/',len(NAMES))
