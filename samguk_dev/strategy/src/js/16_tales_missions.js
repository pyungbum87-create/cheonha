/* ---------------- 열전: 원작의 명장면을 그 장수가 되어 직접 치른다 ----------------
   단계마다 일기토·돌파·호통·간파·갑옷 벗기 같은 선택이 있고, 체력은 다음 단계로 이어진다. */
const TALES = [
  { id:'hx', n:'술이 식기 전에', y:190, hero:'guanyu', bg:'bg_camp', d:'사수관 앞. 화웅이 연합군 장수를 잇달아 베었다. 따라 둔 술이 식기 전에 그 목을 가져와야 한다.',
    intro:[['cao','이 술을 들고 나가시오.'], ['guanyu','술은 따라 두시오. 다녀와서 마시겠소.']],
    st:[ { foe:'huaxiong', maxR:3, goal:'win', t:'세 합 안에 화웅을 꺾는다', pre:[['huaxiong','이름도 없는 마궁수가 감히!']] } ],
    win:[['cao','술이 아직 따뜻하구려!']], lose:[[null, '술은 식었고, 화웅의 웃음소리만 남았다.']] },
  { id:'sy', n:'호뢰관 삼영전', y:190, hero:'zhangfei', bg:'s_b190_hulao', d:'천하무쌍 여포. 혼자서는 버틸 수 없다. 버티다 보면 형님들이 온다.',
    intro:[['lvbu','덤빌 놈이 고작 너 하나냐!'], ['zhangfei','연인 장익덕이 여기 있다! 성 셋 가진 종놈아, 덤벼라!']],
    st:[ { foe:'lvbu', maxR:4, goal:'survive', t:'네 합을 버틴다 (무승부도 좋다)' },
         { foe:'lvbu', carry:1, maxR:3, goal:'survive', boost:22, t:'관우가 청룡도를 들고 합세했다 (무력 +22)', pre:[['guanyu','셋째야, 내가 왔다!']] },
         { foe:'lvbu', carry:1, maxR:3, goal:'survive', boost:34, t:'유비까지 쌍고검을 뽑았다 (무력 +34). 버티면 여포가 물러난다', pre:[['liubei','두 아우와 함께라면 두려울 것 없다!']] } ],
    win:[['lvbu','…오늘은 이만 하자!'], [null, '여포가 말머리를 돌려 관으로 달아났다. 세 영웅의 이름이 천하에 퍼진다.']], lose:[[null, '방천화극 앞에 끝내 무릎을 꿇었다.']] },
  { id:'ts', n:'신정의 맞수', y:195, hero:'taishici', bg:'bg_field_dawn', d:'정찰 나온 손책과 단기로 마주쳤다. 서로의 투구와 단극을 빼앗을 만큼의 승부.',
    intro:[['taishici','네가 손책이냐! 동래 태사자가 상대해 주마!'], ['sunce','좋다, 오랜만에 피가 끓는구나!']],
    st:[ { foe:'sunce', maxR:6, goal:'survive', t:'여섯 합 동안 쓰러지지 않는다' } ],
    win:[['sunce','훗날 그대와 함께 천하를 달리고 싶구나.']], lose:[[null, '손책의 창끝이 투구를 날려 보냈다.']] },
  { id:'gw', n:'다섯 관문 여섯 장수', y:200, hero:'guanyu', bg:'s_e200_wuguan', d:'형님에게 돌아가는 길. 통행증은 없다. 관문마다 막아서는 장수를 지나야 한다.',
    intro:[['guanyu','형님께서 계신 곳이라면 천 리라도 간다.']],
    st:[ { foe:'kongxiu', goal:'win', t:'동령관 · 공수를 넘는다', pre:[['kongxiu','승상의 문서가 없으면 한 발짝도 못 지나간다!']] },
         { foe:'mengtan', heal:8, goal:'win', t:'낙양 · 맹탄을 넘는다' },
         { foe:'bianxi', heal:8, goal:'win', ambush:1, t:'사수관 · 절에서 잔치를 연다는 변희. 수상하다', pre:[['bianxi','장군, 먼 길 오셨으니 절에서 한잔하시지요.']] },
         { foe:'wangzhi', heal:8, goal:'win', ambush:1, t:'형양 · 숙소에 장작이 쌓여 있다', pre:[['wangzhi','편히 쉬다 가시오. (밤이 되면 불을 놓아라…)']] },
         { foe:'qinqi', heal:8, goal:'win', t:'황하 나루 · 진기를 넘으면 강을 건넌다' } ],
    win:[['guanyu','형님, 운장이 돌아왔습니다.'], [null, '다섯 관문을 지나 여섯 장수를 넘었다.']], lose:[[null, '관문 앞에서 발이 묶였다.']] },
  { id:'zy', n:'장판 단기구출', y:208, hero:'zhaoyun', bg:'s_b208_changban', d:'백만 대군 한가운데. 품에는 어린 주군이 있다. 장판교까지 살아서 가야 한다.',
    intro:[[null, '무너진 담 아래, 미부인이 아두를 건넨다.'], ['zhaoyun','주군의 핏줄은 이 조자룡이 지킨다!']],
    st:[ { foe:'xiahouen', goal:'win', t:'청강검을 찬 하후은이 길을 막는다', pre:[['xiahouen','어린애를 안고 어딜 가느냐!']] },
         { foe:'caochun', heal:5, goal:'survive', breakthru:1, t:'호표기가 에워싼다 · 맞서거나, 뚫고 지나간다' },
         { foe:'zhanghe', heal:5, goal:'survive', breakthru:1, t:'장합이 뒤를 쫓는다 · 버티거나, 흙구덩이를 박차고 뛰어넘는다', pre:[['zhanghe','거기 서라, 백마의 장수!']] } ],
    win:[['zhangfei','자룡! 어서 다리를 건너라, 뒤는 내가 맡는다!'], [null, '품 안의 아두는 곤히 잠들어 있었다.']], lose:[[null, '포위가 끝내 좁혀 들었다.']] },
  { id:'zb', n:'장판교의 호통', y:208, hero:'zhangfei', bg:'s_b208_changban', d:'다리 위에 홀로 섰다. 뒤에는 피난민과 형님. 앞에는 조조의 대군.',
    intro:[['zhangfei','(뒤 숲에 말꼬리에 나뭇가지를 매달아 먼지를 일으켜라. 복병이 있는 듯 보이게.)']],
    st:[ { foe:'caochun', shout:1, goal:'win', t:'선봉이 다리 앞에 닿았다 · 호통으로 물리치거나 맞붙는다' },
         { foe:'zhanghe', shout:1, goal:'survive', t:'장합이 창을 겨눈다 · 호통이냐 일기토냐' },
         { foe:'xuchu', shout:2, goal:'survive', t:'조조 본대가 멈췄다 · 마지막 호통', pre:[['cao','저자가 장익덕인가… 함부로 다가가지 마라.']] } ],
    win:[['zhangfei','연인 장익덕이 여기 있다! 누가 나와 죽기로 싸우겠느냐!'], [null, '조조군이 물러갔다. 장비는 다리를 끊고 돌아섰다.']], lose:[[null, '다리가 뚫렸다.']] },
  { id:'xm', n:'웃통 벗은 호치', y:211, hero:'xuchu', bg:'s_b211_tongguan', d:'동관. 서량의 금마초가 조조를 노린다. 백 합이 넘도록 끝나지 않는 승부.',
    intro:[['machao','조조의 호치가 누구냐! 나와라!'], ['xuchu','내가 허중강이다!']],
    st:[ { foe:'machao', maxR:5, goal:'survive', t:'다섯 합을 버틴다' },
         { foe:'machao', carry:1, maxR:5, goal:'survive', strip:1, t:'진으로 돌아와 숨을 돌렸다 · 갑옷을 벗고 다시 나갈 수도 있다' } ],
    win:[['machao','…호치라는 이름, 헛말이 아니구나.'], [null, '날이 저물도록 승부는 나지 않았다.']], lose:[[null, '마초의 창이 어깨를 꿰뚫었다.']] }
];

/* 열전 추가분: 일기토만이 아니라 선택·타이밍·전투가 섞인 장면들 */
TALES.push(
  { id:'ym', n:'원문의 화살', y:196, hero:'lvbu', bg:'bg_camp', d:'유비와 기령 사이에 끼어든 여포. 백오십 보 밖 극의 곁날을 맞히면 싸움을 멈추라 한다.',
    intro:[['lvbu','내 화살이 저 극의 곁날을 맞히면, 양쪽 모두 군을 물려라.']],
    st:[ { type:'timing', t:'백오십 보 밖, 원문에 세운 극', d:'바람이 잦아드는 순간 시위를 놓는다', zone:[.46, .56], spd:900, stat:'m', tries:2, ok:{ log:'화살이 곁날 한가운데를 맞혔다! 장수들이 숨을 삼킨다.' }, no:{ log:'화살이 빗나갔다.' } },
         { type:'choice', t:'기령이 칼자루를 놓지 않는다', opts:[ { t:'호통으로 누른다', stat:'m', diff:80, ok:{ log:'기령이 칼을 거두었다.' }, no:{ log:'기령이 이를 악물고 버틴다.', hp:-5 } }, { t:'술잔을 들어 달랜다', stat:'c', diff:45, ok:{ log:'양쪽 장수가 마지못해 잔을 들었다.' }, no:{ log:'술잔이 엎어졌다.', fail:1 } } ] } ],
    win:[['lvbu','하하! 하늘이 싸우지 말라 하는구나!']], lose:[[null, '극 곁을 스친 화살이 땅에 박혔다. 칼집에서 칼들이 빠져나온다.']] },
  { id:'hf', n:'팔백 기의 돌격', y:215, hero:'zhangliao', bg:'s_b215_hefei', d:'합비. 손권의 십만 대군 앞에 장료의 결사대는 팔백. 새벽에 먼저 친다.',
    intro:[['zhangliao','적이 다 모이기 전에 꺾어야 한다. 나를 따르라!']],
    st:[ { type:'battle', t:'새벽 돌격 · 오군 선봉을 꿰뚫는다', my:800, foe:9000, morale:130, boost:'charge', u:'cav', foeName:'오군 선봉', foeId:'chenwu', goal:'survive' },
         { type:'choice', t:'손권의 깃발이 보인다. 그런데 아군 몇이 포위되었다', opts:[ { t:'곧장 손권에게 달려간다', stat:'m', diff:88, ok:{ log:'손권이 언덕으로 달아났다! 오군이 술렁인다.', foeHp:20 }, no:{ log:'호위 장수들이 앞을 막는다.', duel:1 } }, { t:'되돌아가 포위된 아군을 구한다', stat:'l', diff:70, ok:{ log:'"장군께서 우리를 버리셨는가!" — 아니다. 다시 돌아왔다!', hp:-8 }, no:{ log:'구했지만 크게 다쳤다.', hp:-20 } } ] },
         { foe:'lingtong', maxR:4, goal:'survive', t:'소요진 다리 · 능통이 막아선다' } ],
    win:[[null, '이날 이후 강동의 아이들은 장료의 이름만 들어도 울음을 그쳤다고 한다.']], lose:[[null, '대군의 물결이 결사대를 삼켰다.']] },
  { id:'dj', n:'정군산의 노장', y:219, hero:'huangzhong', bg:'s_b219_dingjun', d:'높은 곳을 차지했다. 법정이 깃발을 흔들 때까지 기다렸다가, 지친 하후연을 친다.',
    intro:[['fazheng','제가 흰 깃발을 들면 기다리시고, 붉은 깃발을 들면 치십시오.'], ['huangzhong','늙은이라 얕보는 자들에게 보여 주지.']],
    st:[ { type:'timing', t:'산 위에서 때를 기다린다', d:'붉은 깃발이 오르고 적이 지친 순간에 친다. 너무 이르면 맞서고, 늦으면 놓친다', zone:[.62, .78], spd:1400, stat:'l', tries:1, ok:{ log:'붉은 깃발! 북소리와 함께 산을 내리닫는다.', foeHp:30 }, no:{ log:'때를 놓쳤다. 적이 대열을 갖추었다.', hp:-10 } },
         { foe:'xiahouyuan', goal:'win', boost:8, t:'하후연과 맞선다 (내리닫는 기세 무력 +8)' } ],
    win:[['huangzhong','보았느냐! 이 칼은 아직 녹슬지 않았다!']], lose:[[null, '하후연의 칼이 노장의 투구를 스쳤다.']] },
  { id:'cb', n:'동남풍', y:208, hero:'zhouyu', bg:'s_b208_chibi', d:'적벽. 조조의 배는 이미 쇠사슬로 묶였다. 남은 것은 거짓 항복과 바람.',
    intro:[['zhouyu','모든 것이 갖추어졌으나, 동풍만이 모자라는구나.']],
    st:[ { type:'choice', t:'황개가 거짓 항복을 자청한다', opts:[ { t:'장수들 앞에서 매질한다 (고육계)', stat:'c', diff:55, ok:{ log:'피투성이 황개의 항복 서신을 조조가 믿었다.' }, no:{ log:'조조가 반쯤만 믿는다.', hp:-10 } }, { t:'서신만 보낸다', stat:'i', diff:85, ok:{ log:'서신이 통했다.' }, no:{ log:'조조가 의심하고 경계를 높였다.', hp:-15 } } ] },
         { type:'timing', t:'제단의 바람을 기다린다', d:'깃발이 서북으로 눕는 순간 불배를 띄운다', zone:[.7, .82], spd:1100, stat:'i', tries:2, ok:{ log:'동남풍이다! 불배 스무 척이 미끄러지듯 나아간다.' }, no:{ log:'바람이 아직 아니다.' } },
         { type:'battle', t:'불배가 쇠사슬로 묶인 함대를 덮친다', my:30000, foe:80000, morale:120, boost:'fire', boostK:2.2, u:'navy', foeName:'조조 수군', foeId:'cao', goal:'win' } ],
    win:[['zhouyu','강 위가 대낮처럼 밝구나…'], [null, '적벽의 불길은 사흘 밤낮 꺼지지 않았다.']], lose:[[null, '불길이 바람을 거슬러 아군 배로 번졌다.']] },
  { id:'kc', n:'빈 성의 거문고', y:228, hero:'zhugeliang', bg:'bg_gate', d:'서성. 군사는 모두 나가고 남은 것은 늙은 병사 이천. 사마의 십오만이 다가온다.',
    intro:[['zhugeliang','성문을 모두 열고 길을 쓸어라. 나는 성루에서 거문고를 타겠다.']],
    st:[ { type:'choice', t:'사마의의 선봉이 성문 앞에 닿았다', opts:[ { t:'성문을 열고 백성 차림의 병사에게 길을 쓸게 한다', stat:'i', diff:70, ok:{ log:'선봉이 멈칫했다.' }, no:{ log:'선봉 장수가 웃으며 앞으로 나온다.', hp:-15 } }, { t:'성문을 닫고 깃발을 숨긴다', stat:'l', diff:90, ok:{ log:'성은 텅 빈 듯 조용하다. 선봉이 의심한다.' }, no:{ log:'선봉이 성벽을 오르기 시작했다!', fail:1 } } ] },
         { type:'timing', t:'성루에서 거문고를 탄다', d:'한 음도 흔들림 없이. 손끝이 떨리는 순간을 피해 다음 소절로 넘어간다', zone:[.4, .6], spd:800, stat:'i', tries:2, ok:{ log:'거문고 소리가 맑다. 사마의가 말고삐를 당긴다.' }, no:{ log:'한 음이 떨렸다.', hp:-15 } },
         { type:'choice', t:'사마의의 아들이 "빈 성입니다!" 하고 외친다', opts:[ { t:'아무렇지 않게 술을 따른다', stat:'i', diff:80, ok:{ log:'"공명은 평생 조심스러운 사람이다. 반드시 복병이 있다." 사마의가 군을 돌렸다!' }, no:{ log:'사마의의 눈빛이 흔들린다…', fail:1 } } ] } ],
    win:[['zhugeliang','…등에 식은땀이 흘렀구나. 다시는 못 할 일이다.']], lose:[[null, '활짝 열린 성문으로 위군이 밀려들었다.']] },
  { id:'dd', n:'칼 한 자루 들고 가는 잔치', y:215, hero:'guanyu', bg:'bg_banquet', d:'노숙이 형주를 돌려 달라며 잔치에 불렀다. 장막 뒤에는 칼잡이가 숨어 있다.',
    intro:[['lusu','장군, 형주를 빌려 간 지 오래입니다. 오늘은 그 이야기를 합시다.']],
    st:[ { type:'choice', t:'노숙이 형주 반환을 다그친다', opts:[ { t:'수염을 쓸며 꾸짖는다', stat:'m', diff:75, ok:{ log:'자리의 공기가 얼어붙었다. 아무도 먼저 칼을 뽑지 못한다.' }, no:{ log:'장막 뒤에서 칼 소리가 난다.', hp:-10 } }, { t:'술잔을 들고 말을 돌린다', stat:'c', diff:65, ok:{ log:'노숙이 웃으며 잔을 받는다.' }, no:{ log:'노숙의 얼굴이 굳는다.', hp:-5 } } ] },
         { type:'choice', t:'잔치가 끝날 무렵, 문밖에 칼잡이들이 늘어섰다', opts:[ { t:'노숙의 손목을 잡고 함께 강가로 걷는다', stat:'m', diff:70, ok:{ log:'노숙을 놓아주자 주창의 배가 이미 닿아 있었다.' }, no:{ log:'칼잡이 하나가 달려든다!', duel:1 } }, { t:'주창에게 신호를 보내 배를 댄다', stat:'i', diff:60, ok:{ log:'배가 강가에 닿았다. 유유히 올랐다.' }, no:{ log:'신호가 늦었다. 길을 뚫어야 한다.', duel:1 } } ], foe:'zhoutai' } ],
    win:[['guanyu','노숙, 오늘 술은 좋았소.']], lose:[[null, '강동의 칼끝이 겨누어졌다.']] },
  { id:'qz', n:'일곱 번 잡고 일곱 번 놓다', y:225, hero:'zhugeliang', bg:'s_b225_nanman', d:'남만왕 맹획. 몸이 아니라 마음을 꺾어야 다시는 등을 돌리지 않는다.',
    intro:[['menghuo','이번엔 운이 나빴을 뿐이다! 다시 싸우면 내가 이긴다!']],
    st:[ { type:'choice', t:'첫째 · 골짜기에 군을 숨긴다', opts:[ { t:'거짓으로 져서 끌어들인다', stat:'i', diff:55, ok:{ log:'맹획을 사로잡았다. 웃으며 풀어 주었다.' }, no:{ log:'맹획이 눈치채고 물러났다.', hp:-8 } } ] },
         { type:'choice', t:'넷째 · 독천 넷이 길을 막는다', opts:[ { t:'샘의 물을 피하는 길을 찾는다', stat:'i', diff:70, ok:{ log:'은자가 해독할 풀을 일러 주었다.' }, no:{ log:'병사들이 독에 쓰러졌다.', hp:-20 } } ] },
         { type:'battle', t:'여섯째 · 등갑군을 불로 잡는다', my:15000, foe:20000, boost:'fire', boostK:2, u:'spear', foeName:'등갑군', foeId:'menghuo', goal:'win' },
         { type:'choice', t:'일곱째 · 맹획을 또 풀어 준다', opts:[ { t:'마음으로 대한다', stat:'c', diff:60, ok:{ log:'"승상의 하늘 같은 위엄, 남인은 다시는 배반하지 않겠습니다."' }, no:{ log:'맹획이 이를 갈며 돌아갔다.', fail:1 } } ] } ],
    win:[['menghuo','…이제 알겠소. 졌소.']], lose:[[null, '남중은 다시 들끓었다.']] },
  { id:'bm', n:'백마의 일격', y:200, hero:'guanyu', bg:'s_b200_baima', d:'백마. 원소의 맹장 안량이 깃발 아래 서 있다. 만 군 사이로 말을 몰아 단숨에 벤다.',
    intro:[['cao','안량을 당해낼 자가 없구려…'], ['guanyu','저 자는 머리를 팔려고 꽂아 둔 것과 같습니다.']],
    st:[ { type:'timing', t:'적진을 가르며 달린다', d:'안량이 고개를 돌리는 찰나에 청룡도를 내리친다', zone:[.48, .58], spd:700, stat:'m', tries:1, ok:{ log:'안량이 칼을 들기도 전에 청룡도가 떨어졌다!', foeHp:60 }, no:{ log:'안량이 알아채고 칼을 들었다!' } },
         { foe:'yanliang', maxR:2, goal:'win', t:'두 합 안에 끝낸다' } ],
    win:[[null, '안량의 머리를 들고 만 군 사이를 빠져나왔다. 원소군이 길을 비켰다.']], lose:[[null, '안량의 호위가 겹겹이 몰려들었다.']] },
  { id:'sr', n:'삼영전 · 여포의 눈으로', y:190, hero:'lvbu', bg:'s_b190_hulao', d:'호뢰관. 고리눈의 장수 하나는 우습다. 그런데 하나가 더, 또 하나가 더 온다.',
    intro:[['lvbu','덤빌 놈은 다 덤벼라!']],
    st:[ { foe:'zhangfei', maxR:4, goal:'survive', t:'장비와 맞붙는다' },
         { foe:'guanyu', maxR:3, goal:'survive', foeBoost:10, t:'관우가 끼어들었다 (적 무력 +10)' },
         { type:'choice', t:'유비까지 칼을 뽑았다. 셋을 상대로', opts:[ { t:'유비 쪽 틈을 찔러 빠져나간다', stat:'m', diff:90, ok:{ log:'극을 한 번 휘둘러 길을 열고 관으로 돌아갔다.' }, no:{ log:'세 자루 병기가 동시에 날아든다!', hp:-25 } }, { t:'적토마를 믿고 내달린다', stat:'l', diff:40, ok:{ log:'적토마가 바람처럼 내달렸다.' }, no:{ log:'말이 헛디뎠다.', hp:-15 } } ] } ],
    win:[['lvbu','셋이서 하나를 못 잡는구나! 하하하!']], lose:[[null, '세 형제의 병기에 포위되었다.']] },
  { id:'hr', n:'화용도', y:208, hero:'cao', bg:'s_e208_huarong', d:'적벽에서 불타 달아나는 길. 두 갈래 길 중 하나를 골라야 한다.',
    intro:[['cao','…아직 끝나지 않았다. 길을 찾아라.']],
    st:[ { type:'choice', t:'큰길에는 연기가 없고, 좁은 화용도에는 연기가 피어오른다', opts:[ { t:'연기 나는 화용도로 (허를 찌른다)', stat:'i', diff:60, ok:{ log:'"공명이 일부러 연기를 피웠겠지." 그러나 길목에는…' }, no:{ log:'길이 진흙탕이다. 병사들이 쓰러진다.', hp:-15 } }, { t:'큰길로', stat:'l', diff:85, ok:{ log:'큰길로 빠져나왔다.', skip:1 }, no:{ log:'큰길에 복병이 있었다!', hp:-25 } } ] },
         { type:'choice', t:'관우가 길을 막았다', opts:[ { t:'옛 은혜를 떠올리게 한다', stat:'c', diff:60, ok:{ log:'관우가 말머리를 돌렸다. 길이 열렸다.' }, no:{ log:'관우의 눈빛이 흔들리지 않는다.', duel:1 } }, { t:'목숨을 걸고 맞선다', stat:'m', diff:95, ok:{ log:'허저와 함께 길을 뚫었다.', hp:-20 }, no:{ log:'청룡도 앞에 길이 막혔다.', duel:1 } } ], foe:'guanyu' } ],
    win:[['cao','하하하! 다들 울상이로구나. 살아 있으면 다시 일어선다!']], lose:[[null, '화용도가 조조의 무덤이 되었다.']] },
  { id:'gn', n:'백 기의 야습', y:213, hero:'ganning', bg:'bg_camp', d:'유수구. 기병 백으로 조조의 진영 사십 리를 휩쓸고 한 명도 잃지 않고 돌아온다.',
    intro:[['ganning','오늘 밤 술은 내가 산다. 백 명이 나가서 백 명이 돌아온다!']],
    st:[ { type:'battle', t:'밤의 조조 진영을 휩쓴다', my:100, foe:3000, morale:130, boost:'ambush', boostK:3, u:'cav', foeName:'조조 진영', foeId:'zhangliao', goal:'survive' },
         { type:'timing', t:'횃불이 켜지기 전에 빠져나간다', d:'적 진영의 북이 울리기 전 순간', zone:[.3, .45], spd:900, stat:'l', tries:1, ok:{ log:'한 명도 잃지 않고 돌아왔다!' }, no:{ log:'몇 기가 뒤처졌다.', hp:-10 } } ],
    win:[['sunquan','맹덕에게 장료가 있다면, 나에게는 흥패가 있다!']], lose:[[null, '조조 진영의 횃불이 길을 막았다.']] },
  { id:'mz', n:'횃불 아래의 승부', y:214, hero:'machao', bg:'bg_wallnight', d:'가맹관. 해가 졌지만 두 사람 모두 물러설 생각이 없다.',
    intro:[['zhangfei','해가 졌다고 물러날 줄 아느냐! 횃불을 밝혀라!'], ['machao','바라던 바다!']],
    st:[ { foe:'zhangfei', maxR:5, goal:'survive', t:'낮의 승부 다섯 합' },
         { type:'choice', t:'횃불이 켜졌다', opts:[ { t:'말을 바꿔 탄다', stat:'l', diff:50, ok:{ log:'새 말의 숨이 고르다.', hp:12 }, no:{ log:'말을 바꿀 틈이 없다.' } }, { t:'그대로 나간다', stat:'m', diff:60, ok:{ log:'기세가 꺾이지 않았다.', hp:5 }, no:{ log:'' } } ] },
         { foe:'zhangfei', carry:1, maxR:5, goal:'survive', t:'밤의 승부 다섯 합' } ],
    win:[[null, '새벽까지 승부는 나지 않았다. 둘은 서로의 이름을 오래 기억했다.']], lose:[[null, '장팔사모가 창을 튕겨 냈다.']] },
  { id:'zh', n:'한수의 빈 진영', y:219, hero:'zhaoyun', bg:'bg_camp', d:'황충을 구하고 돌아온 진영. 조조 대군이 뒤쫓아 온다. 문을 닫을까, 열까.',
    intro:[['zhaoyun','진문을 활짝 열고 깃발을 눕혀라. 북도 치지 마라.']],
    st:[ { type:'choice', t:'조조군이 진영 앞에 닿았다', opts:[ { t:'홀로 창을 들고 진문 앞에 선다', stat:'m', diff:75, ok:{ log:'조조가 복병을 의심해 머뭇거린다.' }, no:{ log:'조조군이 몰려든다!', hp:-15 } } ] },
         { type:'battle', t:'물러나는 적에게 쇠뇌를 퍼붓는다', my:3000, foe:30000, morale:125, boost:'ambush', boostK:2.4, u:'bow', foeName:'조조군', foeId:'xuhuang', goal:'survive', view:'wall' } ],
    win:[['liubei','자룡의 온몸이 담덩어리로구나!']], lose:[[null, '진영이 무너졌다.']] },
  { id:'pd', n:'관을 메고 나간 장수', y:219, hero:'pangde', bg:'s_b219_fancheng', d:'번성. 관을 앞세우고 관우와 맞선다. 그런데 가을비가 그치지 않는다.',
    intro:[['pangde','이 관에 관우가 들어가든, 내가 들어가든!']],
    st:[ { foe:'guanyu', maxR:5, goal:'survive', t:'관우와 백 합 (다섯 합 버티기)' },
         { type:'timing', t:'화살 한 발', d:'물러나는 관우의 이마를 노린다', zone:[.5, .6], spd:800, stat:'m', tries:1, ok:{ log:'화살이 관우의 팔에 꽂혔다!', foeHp:25 }, no:{ log:'화살이 빗나갔다.' } },
         { type:'choice', t:'한수가 넘쳐 진영이 잠긴다', opts:[ { t:'작은 배를 빼앗아 번성으로 간다', stat:'m', diff:85, ok:{ log:'배를 빼앗아 물살을 거슬렀다.' }, no:{ log:'배가 뒤집혔다.', fail:1 } } ] } ],
    win:[[null, '물살을 거슬러 번성에 닿았다. 관을 멘 장수의 이름이 남았다.']], lose:[[null, '물에 빠진 방덕이 사로잡혔다.']] }
);
// 두 번째부터는 비틀린 역사: 같은 장면, 다른 적과 조건
const TALE_ALT = {
  hx:{ d:'화웅 대신 여포가 나왔다', st:[ { foe:'lvbu', maxR:3, goal:'survive', t:'세 합 동안 여포를 버틴다', pre:[['lvbu','술이 식든 말든, 네 목은 여기 두고 가라.']] } ] },
  zy:{ d:'장합 대신 허저와 서황이 쫓는다', st:[ { foe:'xiahouen', goal:'win', t:'하후은이 길을 막는다' }, { foe:'xuchu', heal:5, goal:'survive', breakthru:1, t:'허저가 앞을 막는다' }, { foe:'xuhuang', heal:5, goal:'survive', breakthru:1, t:'서황이 큰 도끼를 들고 쫓는다' } ] },
  gw:{ d:'마지막 나루에서 하후돈이 쫓아왔다', st:[ { foe:'kongxiu', goal:'win', t:'동령관 · 공수' }, { foe:'bianxi', heal:8, goal:'win', ambush:1, t:'사수관 · 변희의 절' }, { foe:'qinqi', heal:8, goal:'win', t:'황하 나루 · 진기' }, { foe:'xiahoudun', heal:5, maxR:4, goal:'survive', t:'하후돈이 말을 달려 쫓아왔다' } ] },
  sy:{ d:'관우가 늦는다. 장비 혼자 더 버텨야 한다', st:[ { foe:'lvbu', maxR:5, goal:'survive', t:'다섯 합을 홀로 버틴다' }, { foe:'lvbu', carry:1, maxR:4, goal:'survive', boost:30, t:'관우와 유비가 함께 왔다 (무력 +30)' } ] },
  hf:{ d:'감녕이 다리를 끊어 놓았다', st:[ { type:'battle', t:'새벽 돌격', my:800, foe:12000, morale:130, boost:'charge', u:'cav', foeName:'오군', foeId:'ganning', goal:'survive' }, { type:'timing', t:'끊어진 다리를 말로 뛰어넘는다', d:'말이 박차는 순간', zone:[.55, .65], spd:700, stat:'l', tries:1, ok:{ log:'말이 끊어진 다리를 날아 넘었다!' }, no:{ log:'말이 물에 빠졌다.', fail:1 } } ] },
  kc:{ d:'사마의가 이번에는 의심하지 않는다. 시간을 끌어 조운의 원군을 기다린다', st:[ { type:'timing', t:'거문고로 시간을 끈다', d:'한 소절씩, 흔들림 없이', zone:[.42, .58], spd:700, stat:'i', tries:3, ok:{ log:'사마의가 아직 망설인다.' }, no:{ log:'음이 떨렸다.', hp:-15 } }, { type:'battle', t:'조운의 원군이 닿았다 · 성문에서 맞받아친다', my:5000, foe:30000, morale:120, boost:'ambush', boostK:2.2, u:'spear', foeName:'위군 선봉', foeId:'zhanghe', goal:'survive', view:'wall' } ] }
};
const taleById = id => TALES.find(t => t.id===id);
const taleSt = (B) => { const T = taleById(B.tale.id); return B.tale.alt && TALE_ALT[T.id] ? TALE_ALT[T.id].st : T.st; };
function taleStart(id, alt){
  const T = taleById(id), H = T && person(T.hero); if (!T || !H || G.battle || G.taleBack) return;
  const S0 = (alt && TALE_ALT[id] ? TALE_ALT[id].st : T.st)[0], f0 = S0.foe || S0.foeId || T.hero;
  G.taleBack = { pid: G.pid, hp: G.hp, phase: G.phase };
  G.pid = T.hero; G.hp = 100;
  const B = { kind:'tale', title:`열전 · ${T.n}`, to:G.city, att: mkSide(T.hero, 1000, 80, H.fac, true), def: mkSide(f0, 1000, 80, (person(f0)||{}).fac, false), round:1, log:[], ps:'att', stage:null, cmdPlayer:true,
    tale:{ id, i:0, hp:100, fh:null, log:[], alt: !!(alt && TALE_ALT[id]) } };
  G.battle = B; G.phase = 'battle';
  talkQ({ title:`${T.y}년 · ${T.n}`, bg:T.bg, lines:T.intro });
}
function taleStage(B){ return taleSt(B)[B.tale.i]; }
function taleDuel(B, opt){
  const st = taleStage(B), tl = B.tale, fid = st.foe || st.foeId, fp = person(fid);
  B.def = mkSide(fid, 1000, 80, fp && fp.fac, false);
  B.att.duel = false;
  duelStart(B);
  const ds = B.ds; ds.mh = tl.hp; ds.maxR = st.maxR || 5;
  if (st.carry && tl.fh!=null) ds.fh = tl.fh;
  if (tl.fdmg){ ds.fh = Math.max(10, ds.fh - tl.fdmg); tl.fdmg = 0; }
  ds.my += (typeof st.boost==='number' ? st.boost : 0) + (opt && opt.boost || 0); ds.fm += st.foeBoost || 0;
  if (opt && opt.foeHp) ds.fh = Math.max(10, ds.fh - opt.foeHp);
  if (opt && opt.strip){ ds.my += 14; ds.fI = (ds.fI||1)*1.25; }
  if (opt && opt.weak) ds.my -= opt.weak;
  ds.h0 = [ds.mh, ds.fh];
  if (st.pre && !opt) talkQ({ title: st.t, bg: taleById(tl.id).bg, lines: st.pre });
}
function taleChoose(k){
  const B = G.battle; if (!B || !B.tale || B.ds) return;
  const st = taleStage(B), tl = B.tale, p = me(), fp = person(st.foe), fm = fp ? fp.m : 60;
  if (k==='duel') return taleDuel(B);
  if (k==='strip') return taleDuel(B, { strip:1 });
  if (k==='break'){ const ch = clamp(.35 + (p.m - fm)/120 + (hasT(p,'gima') ? .12 : 0) + tl.hp/400, .15, .9);
    if (Math.random() < ch){ tl.hp = Math.max(1, tl.hp - 12); Snd.sfx('hooves'); tl.log.push(`${st.t.split(' · ')[0]} — 적진을 뚫고 지나갔다 (체력 -12)`); return taleNext(B, true); }
    tl.hp = Math.max(1, tl.hp - 18); Snd.sfx('bad'); tl.log.push('돌파하다 가로막혔다 (체력 -18). 맞서 싸울 수밖에 없다.'); return taleDuel(B, { weak:5 }); }
  if (k==='shout'){ const ch = clamp(.3 + (p.m - fm)/90 + (st.shout===2 ? .25 : 0) + (hasT(p,'yongmaeng') ? .1 : 0), .1, .92);
    Snd.sfx('taunt');
    if (Math.random() < ch){ tl.log.push(`호통 한 번에 ${fp ? fp.n : '적'}의 말이 뒷걸음질쳤다!`); talkQ({ title:'호통', bg:taleById(tl.id).bg, lines:[[G.pid, pick(['연인 장익덕이 여기 있다! 덤빌 놈은 나와라!', '싸우려거든 싸우고, 물러가려거든 썩 물러가라!'])], [st.foe, '…!']] }); return taleNext(B, true); }
    tl.log.push('호통이 먹히지 않았다. 적이 달려든다!'); return taleDuel(B, { weak:6 }); }
  if (k==='detect'){ const ch = clamp(.35 + (p.i - (fp ? fp.i : 50))/90, .15, .9);
    if (Math.random() < ch){ tl.log.push('함정을 간파했다! 먼저 들이쳐 적장의 기세를 꺾었다.'); Snd.sfx('skill'); return taleDuel(B, { foeHp:25 }); }
    tl.hp = Math.max(1, tl.hp - 15); Snd.sfx('fire'); tl.log.push('함정에 걸렸다 (체력 -15). 불길을 뚫고 적장과 맞선다.'); return taleDuel(B, { weak:4 }); }
  if (k==='quit') return taleEnd(B, false, true);
  if (k.startsWith('opt')) return taleOpt(B, +k.slice(3));
  if (k==='tap') return taleTap(B);
  if (k.startsWith('tac:')) return taleFight(B, k.slice(4));
}
// 선택 단계: 능력 판정으로 갈린다
const optCh = (o) => clamp(.5 + (me()[o.stat] - o.diff)/60, .08, .95);
function taleOpt(B, i){
  const st = taleStage(B), tl = B.tale, o = st.opts && st.opts[i]; if (!o) return;
  const ok = Math.random() < optCh(o), r = ok ? o.ok : o.no;
  if (r.hp) tl.hp = clamp(tl.hp + r.hp, 1, 100); if (r.foeHp) tl.fdmg = (tl.fdmg||0) + r.foeHp;
  if (r.log) tl.log.push(r.log); Snd.sfx(ok ? 'skill' : 'bad');
  if (r.fail) return taleEnd(B, false);
  if (r.duel){ const save = st.foe; st.foe = st.foe || 'xuchu'; taleDuel(B, { weak:4 }); st.foe = save; return; }
  if (r.skip) tl.i++;
  return taleNext(B, true);
}
// 타이밍 단계: 움직이는 바늘이 목표 구간에 들어왔을 때 누른다
function tnPos(st, e){ const P = st.spd || 900, ph = (e % (2*P))/P; return ph <= 1 ? ph : 2 - ph; }
function taleTap(B){
  const st = taleStage(B), tl = B.tale; if (st.type!=='timing') return;
  const pos = tnPos(st, Date.now() - (tl.tm0 || Date.now())), pad = clamp((me()[st.stat||'m'] - 60)/600, -.02, .05);
  const ok = pos >= st.zone[0] - pad && pos <= st.zone[1] + pad;
  tl.tries = (tl.tries||0) + 1;
  if (ok){ Snd.sfx('slash'); if (st.ok.hp) tl.hp = clamp(tl.hp + st.ok.hp, 1, 100); if (st.ok.foeHp) tl.fdmg = (tl.fdmg||0) + st.ok.foeHp; tl.log.push(st.ok.log); tl.tries = 0; tl.tm0 = null; return taleNext(B, true); }
  Snd.sfx('bad'); tl.log.push(st.no.log + ` (${Math.round(pos*100)} — 목표 ${Math.round(st.zone[0]*100)}~${Math.round(st.zone[1]*100)})`);
  if (st.no.hp) tl.hp = clamp(tl.hp + st.no.hp, 1, 100);
  if (st.no.fail) return taleEnd(B, false);
  if (tl.tries >= (st.tries||1)){ tl.tries = 0; tl.tm0 = null;  return taleNext(B, true); }
  tl.tm0 = Date.now();
}
// 전투 단계: 병력을 이끌고 3합
function taleBattleSetup(B){
  const st = taleStage(B), tl = B.tale; if (tl.bs===tl.i) return; tl.bs = tl.i;
  const H = me(), fp = person(st.foeId);
  B.att = mkSide(G.pid, st.my, 90, H.fac, true); B.att.morale = st.morale || 100; setUnit(B.att, st.u || 'cav');
  B.def = mkSide(st.foeId, st.foe, 70, fp && fp.fac, false); B.def.name = st.foeName || B.def.name; setUnit(B.def, 'spear');
  B.att.support = Math.max(0, st.foe/st.my*.8 - 1); // 소수 정예: 영웅의 장면이니 병력 차이를 기세로 메운다
  B.round = 1; B.done = false; B.winner = null; B.last = null; B.log = [];
}
function taleFight(B, t){
  const st = taleStage(B), tl = B.tale; if (st.type!=='battle' || !TAC[t]) return;
  taleBattleSetup(B);
  if (st.boost && B.round===1) B.boost = { side:'att', tac:st.boost, k: st.boostK || 1.6 };
  const before = [B.att.troops, B.def.troops];
  fight(B, t, aiTac(B.def));
  makeAnim('fight', B, before); if (st.view && B.anim){ B.anim.view = st.view; B.anim.wall = 60; }
  if (B.done){
    const ok = st.goal==='win' ? B.winner==='att' : (B.winner==='att' || B.att.troops > B.att.max*.25);
    tl.log.push(`${st.t.split(' · ')[0]} — ${ok ? (B.winner==='att' ? '대승' : '버텨 냈다') : '패퇴'}`);
    B.done = false; tl.bs = -1;
    if (!ok) return taleEnd(B, false);
    return taleNext(B, true);
  }
}
function taleAfterDuel(B, out){
  const st = taleStage(B), tl = B.tale, ds = B.ds;
  tl.hp = Math.max(0, ds.mh); tl.fh = ds.fh;
  const ok = out==='win' || (st.goal==='survive' && out==='draw') || (st.goal==='survive' && out!=='fled' && ds.mh > 0 && ds.r > ds.maxR);
  tl.log.push(`${st.t.split(' · ')[0]} — ${out==='win' ? '승리' : ok ? '버텨 냈다' : out==='fled' ? '물러섰다' : '패배'}`);
  B.ds = null;
  if (!ok) return taleEnd(B, false);
  taleNext(B, false);
}
function taleNext(B, skipped){
  const T = taleById(B.tale.id), tl = B.tale;
  tl.i++; if (!(taleStage(B)||{}).carry) tl.fh = null;
  if (tl.i >= taleSt(B).length) return taleEnd(B, true);
  const st = taleStage(B); if (st.heal) tl.hp = Math.min(100, tl.hp + st.heal);
}
function taleEnd(B, ok, quit){
  const T = taleById(B.tale.id), tl = B.tale;
  tl.done = ok ? 'win' : quit ? 'quit' : 'lose';
  if (ok && tl.alt){ META.taleAlt = META.taleAlt || {}; const first = !META.taleAlt[T.id]; META.taleAlt[T.id] = 1; if (first){ addJade(10); tl.reward = '비틀린 역사 첫 완수 · 금화 +10'; } saveMeta(); Snd.sfx('win'); }
  else if (ok){ META.tales = META.tales || {}; const first = !META.tales[T.id]; META.tales[T.id] = (META.tales[T.id]||0) + 1;
    if (first){ addJade(8); tl.reward = '처음 완수 · 금화 +8'; } saveMeta(); Snd.sfx('win'); }
  else if (!quit) Snd.sfx('lose');
  talkQ({ title:`열전 · ${T.n}`, bg:T.bg, lines: ok ? T.win : T.lose });
}
function taleClose(){
  const back = G.taleBack; if (!back) return;
  G.pid = back.pid; G.hp = back.hp; G.battle = null; G.phase = back.phase==='battle' ? 'act' : (back.phase || 'act'); G.taleBack = null; G.dead = null;
}
function taleHtml(B){
  const T = taleById(B.tale.id), tl = B.tale, st = taleStage(B), fp = st && person(st.foe || st.foeId);
  const steps = taleSt(B).map((s, i) => `<span class="tstep ${i < tl.i ? 'done' : i===tl.i && !tl.done ? 'on' : ''}">${i+1}</span>`).join('');
  const log = tl.log.slice(-4).map(l => `<div>${esc(l)}</div>`).join('');
  if (tl.done) return `<div class="tale"><div class="row between"><h3>열전 · ${esc(T.n)}</h3><span class="tsteps">${steps}</span></div>
    <p class="result ${tl.done==='win' ? '' : 'bad'}">${tl.done==='win' ? '명장면을 완수했다!' : tl.done==='quit' ? '이야기를 접었다.' : '이번에는 역사를 따라가지 못했다.'}</p>${tl.reward ? `<p class="chips"><span class="chip up">${tl.reward}</span></p>` : ''}
    <div class="log">${log}</div><button class="btn" id="taleClose">본래 이야기로 돌아간다</button></div>`;
  const b = (k, t, d) => `<button class="tac" data-tale="${k}"><b>${t}</b><small>${d}</small></button>`;
  const head = `<div class="row between"><h3>열전 · ${esc(T.n)}${tl.alt ? ' <span class="chip gold">비틀린 역사</span>' : ''}</h3><span class="tsteps">${steps}</span></div>
    <div class="row" style="gap:10px;align-items:center">${pp(me(), 48)}<div class="grow"><b>${esc(me().n)}</b> <span class="chip ${tl.hp < 35 ? 'down' : ''}">체력 ${Math.round(tl.hp)}</span><div class="hpbar"><i style="width:${tl.hp}%"></i></div></div>${fp ? pp(fp, 48) : ''}</div>
    <p class="small"><b>${tl.i+1}단계</b> · ${esc(st.t)}</p>`;
  const foot = `${log ? `<div class="log">${log}</div>` : ''}<button class="btn2" data-tale="quit">이야기를 접는다</button></div>`;
  if (st.type==='choice') return `<div class="tale">${head}<div class="tacs jail">${st.opts.map((o, i) => b('opt' + i, esc(o.t), `${({m:'무력',i:'지략',l:'통솔',c:'인덕'})[o.stat]} 판정 · 성공 ${Math.round(optCh(o)*100)}%`)).join('')}</div>${foot}`;
  if (st.type==='timing'){ if (!tl.tm0) tl.tm0 = Date.now(); const e = Date.now() - tl.tm0, P = st.spd || 900;
    return `<div class="tale">${head}<p class="small muted">${esc(st.d)}</p><div class="tbar" style="--spd:${P}ms"><i class="tz" style="left:${st.zone[0]*100}%;width:${(st.zone[1]-st.zone[0])*100}%"></i><i class="tn" style="animation-delay:-${e}ms"></i></div>
      <button class="btn tap" data-tale="tap">지금!</button><p class="tiny muted">남은 기회 ${(st.tries||1) - (tl.tries||0)}번 · ${({m:'무력',i:'지략',l:'통솔',c:'인덕'})[st.stat||'m']}이 높을수록 목표가 넓어진다</p>${foot}`; }
  if (st.type==='battle'){ taleBattleSetup(B); const M = B.att, F = B.def;
    return `<div class="tale">${head}<div class="intel"><span>아군 <b>${fmt(M.troops)}</b> · 사기 ${Math.round(M.morale)}</span><span>${esc(F.name)} <b>${fmt(F.troops)}</b> · 사기 ${Math.round(F.morale)}</span><span>${Math.min(B.round, 3)} / 3합</span>${st.boost ? `<span>준비된 계책: <b>${TAC[st.boost][0]}</b></span>` : ''}</div>
      <div class="tacs">${['charge','fire','ambush','wall'].map(k => b('tac:' + k, `<span class="gl">${TGL[k]}</span>${TAC[k][0]}${st.boost===k && B.round===1 ? ' <span class="chip up">계책</span>' : ''}`, '')).join('')}</div>
      <p class="tiny muted">목표: ${st.goal==='win' ? '적을 무너뜨린다' : '병력의 4분의 1 이상을 지킨다'} · 상성 돌격›화공›방진›기습›돌격</p>${foot}`; }
  const opts = [b('duel', '일기토', fp ? `${esc(fp.n)}과(와) 맞붙는다 · 목표: ${st.goal==='win' ? '이긴다' : '쓰러지지 않는다'}${st.maxR ? ` (${st.maxR}합)` : ''}` : '맞붙는다')];
  if (st.breakthru) opts.push(b('break', '돌파한다', '무력·기마술로 적진을 뚫는다. 실패하면 다치고 싸워야 한다'));
  if (st.shout) opts.push(b('shout', '호통친다', `기세로 적을 물린다${st.shout===2 ? ' (복병 먼지 덕에 잘 통한다)' : ''}. 실패하면 불리하게 싸운다`));
  if (st.ambush) opts.unshift(b('detect', '함정을 살핀다', '지략으로 계략을 꿰뚫는다. 통하면 먼저 친다, 아니면 다친 채 싸운다'));
  if (st.strip) opts.push(b('strip', '갑옷을 벗고 나간다', '무력 +14, 대신 받는 피해가 1.25배'));
  return `<div class="tale">${head}${st.carry && tl.fh!=null && fp ? `<p class="tiny">${esc(fp.n)} 체력 ${Math.round(tl.fh)}</p>` : ''}
    <div class="tacs jail">${opts.join('')}</div>${foot}`;
}
function openTales(){
  const done = META.tales || {};
  const rows = TALES.slice().sort((a, b) => a.y - b.y).map(T => { const H = person(T.hero), alt = done[T.id] && TALE_ALT[T.id]; return `<button class="tale-row" data-tl="${T.id}">${H ? pp(H, 44) : ''}<span class="grow"><b>${esc(T.n)}</b> <small class="muted">${T.y}년 · ${H ? esc(H.n) : ''}</small><small class="d">${esc(T.d)}</small></span>${done[T.id] ? '<span class="chip up">완수</span>' : ''}</button>${alt ? `<button class="tale-row alt" data-tl="${T.id}" data-alt="1"><span class="grow"><b>↳ 비틀린 역사</b><small class="d">${esc(TALE_ALT[T.id].d)}</small></span>${(META.taleAlt||{})[T.id] ? '<span class="chip up">완수</span>' : ''}</button>` : ''}`; }).join('');
  const bg = sheet(`<h3>열전 · 명장면 도전</h3><p class="small muted">그 장수가 되어 원작의 장면을 직접 치른다. 지금 이야기에는 영향이 없고, 처음 완수하면 금화를 받는다.</p>${rows}<button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { if (G.battle || G.phase!=='act' || G.jail) return toast('지금은 열전을 열 수 없다. 하던 일을 마치고 오자.', [], true), render(); bg.remove(); taleStart(b.dataset.tl, !!b.dataset.alt); render(); });
}
/* ---------------- 원작의 일기토: 일기토만 하는 짧은 싸움 ---------------- */
function beginHDuel(o){
  const foe = person(o.foe); if (!foe || !active(foe)){ G.phase = 'act'; return; }
  const att = mkSide(G.pid, 1000, 60, G.pfac, true), def = mkSide(o.foe, 1000, 60, foe.fac, false);
  G.battle = { kind:'hduel', to:o.at, att, def, round:1, log:[`${J(foe.n,'과')} 일기토!`], ps:'att', stage:null, cmdPlayer:true, hduel:o };
  G.phase = 'battle';
  duelStart(G.battle);
  if (SIM) duelAuto(G.battle);
}
function finishHDuel(B){
  const o = B.hduel, foe = person(o.foe), L = B.lastDuel || {}, res = { lines:[], chips:[], win:false, captive:null };
  if (L.win){
    res.win = true; G.merit += 25; res.chips.push(['공적 +25', true]); if (G.pfac) res.chips.push([`신뢰 ${trustAdd(5)>0?'+':''}5`, true]);
    if (foe && foe.alive && (foe.d<=G.year || !L.cap) && Math.random() < (foe.d<=G.year ? .9 : .4)){ killNpc(foe, '전사'); res.lines.push(`${J(foe.n,'이')} 그대의 손에 쓰러졌다!`); }
    else if (foe && foe.alive && L.cap) { res.captive = foe.id; res.lines.push(`${J(foe.n,'을')} 사로잡았다!`); }
    else res.lines.push(`${J(foe.n,'을')} 물리쳤다!`);
    news(`${J(me().n,'이')} 일기토에서 ${J(foe.n,'을')} 꺾었다. (${o.n})`, true, true);
  } else if (L.draw) res.lines.push('승부를 가리지 못한 채 서로 물러났다.');
  else if (L.died) res.lines.push('그대는 끝내 일어나지 못했다.');
  else { res.lines.push(`${foe.n}의 무용을 당해내지 못했다.`); if (foe && foe.d===G.year) foe.d = G.year + ri(3,10); }
  if (o.front){ const S = frState(o.front); S.p = clamp(S.p + (L.win ? 18 : L.draw ? 0 : -12), -100, 100); res.chips.push([`전선 ${L.win ? '+18' : L.draw ? '±0' : '-12'}`, !!L.win]); }
  if (G.reg && !o.front){ const histWin = o.sub || o.r.startsWith(me().n); if (!!L.win !== !!histWin){ G.reg.hist = Math.max(0, G.reg.hist - 4); res.chips.push(['역사 일치도 -4', false]); } }
  B.res = res;
}
function captiveDo(kind){
  const B = G.battle, p = person(B.res.captive); if (!p) return;
  let msg;
  if (kind==='recruit' && G.pfac){
    const isRuler = aliveFacs().some(f => f.ruler===p.id);
    const ch = clamp((.35 + (me().c-60)/100 + bond(p.id)/200 - (isRuler?.3:0))*CoreLoyal.k(p), .05, .9);
    if (Math.random() < ch){
      if (isRuler){ const f = aliveFacs().find(f=>f.ruler===p.id); p.fac = G.pfac; succeedFaction(f.id); }
      p.fac = G.pfac; p.city = G.inArmy ? (capitalOf(G.pfac)||G.city) : G.city; p.loy = 50; addBond(p.id, 10);
      msg = `${J(p.n,'이')} 고개를 숙이고 그대의 편이 되었다.`; news(`${J(p.n,'이')} ${facName(G.pfac)}에 항복했다.`, true, true);
    } else { msg = `${J(p.n,'은')} 끝내 거부했다. 그대는 그를 풀어주었다.`; release(p); }
  } else if (kind==='execute'){
    killNpc(p, '처형');
    for (const [a,b,v] of BONDS){ const o = a===p.id ? b : b===p.id ? a : null; if (o && v>=70 && G.bond[o]!==undefined) addBond(o, -40); }
    msg = `${J(p.n,'을')} 처형했다. 그와 가까웠던 이들이 그대를 원망한다.`;
  } else { addBond(p.id, 25); release(p); msg = `${J(p.n,'을')} 풀어주었다. 그는 이 은혜를 잊지 않을 것이다.`; }
  B.res.captive = null; B.res.capMsg = msg;
}
function release(p){ const c = capitalOf(p.fac); if (c) p.city = c; else p.fac = 'free'; }
function createPlayerFaction(){
  const id = 'pf' + (++G.nid);
  G.facs[id] = { id, seal:SEALS[G.surname] || '의', color:'#3a3530', ruler:G.pid, alive:true, gold:0, ally:{} };
  G.pfac = id; G.role = 'ruler'; me().fac = id; G.tutPending = 1; G.rank = 0; G.mission = null; G.campaign = null; G.trust = 65; G.flags.king = 1;
  for (const p of (G.retinue||[]).map(person).filter(p => p && p.fac==='free' && active(p))){ p.fac = id; p.loy = Math.max(p.loy, 80); } G.retinue = [];
  news(`${J(me().n,'이')} 스스로 일어나 세력을 세웠다!`, true, true);
  return id;
}
/* 재야 거병: 즉시 싸움 */
function beginRaise(tid){
  const t = city(tid);
  const dg = (bestGen(tid, t.owner)||{}).id || null;
  const att = mkSide(G.pid, G.troops, G.train, null, true); att.name = me().n;
  const def = mkSide(dg, t.troops, 50, t.owner, false); def.morale = t.morale ?? 100;
  setUnit(def, aiUnit(def, tid));
  G.battle = { kind:'raise', to:tid, att, def, round:1, log:[`${me().n}의 의병이 ${J(t.n,'을')} 친다!`], ps:'att', stage:'unit', cmdPlayer:true };
  G.phase = 'battle'; battleIntro(G.battle);
}
function finishRaise(B){
  const t = city(B.to), res = { lines:[], chips:[], win:false, captive:null };
  if (B.winner==='att'){
    res.win = true;
    createPlayerFaction();
    const old = t.owner, remain = B.att.troops;
    transferCity(t, G.pfac, remain);
    G.troops = 0; G.city = t.id; me().city = t.id; G.wins++; G.merit += 30;
    res.lines.push(`${J(t.n,'을')} 손에 넣었다! 그대의 깃발이 올랐다.`); res.chips.push(['군주 즉위', true]);
    news(`${J(me().n,'이')} ${J(t.n,'을')} 차지하고 일어섰다.`, true, true);
    if (B.def.gid && active(person(B.def.gid)) && Math.random()<.5) res.captive = B.def.gid;
  } else {
    G.troops = Math.round(B.att.troops); t.troops = Math.round(B.def.troops);
    res.lines.push(`${t.n} 공략에 실패했다. 남은 의병 ${fmt(G.troops)}.`);
  }
  B.res = res;
}

/* ---------------- 임무 (장수) ---------------- */
const supportAmt = () => 1500 + G.rank*1000;
function newMission(){
  G.campaign = null;
  if (G.role!=='officer'){ G.mission = null; return; }
  const opts = [];
  const adjE = city(G.city).adj.map(city).filter(c => hostile(G.pfac, c.owner) || !c.owner);
  if (adjE.length){ const t = adjE.sort((a,b)=>a.troops-b.troops)[0]; opts.push({ t:'capture', target:t.id, goal:1 }, { t:'capture', target:t.id, goal:1 }); }
  opts.push({ t:'merit', goal:30+G.rank*12, base:G.merit });
  if (adjE.some(c => c.owner)) opts.push({ t:'plot', goal:2, base:G.plotWins||0 });
  opts.push({ t:'troops', goal:Math.min(troopCap(), G.troops+1000) });
  if (city(G.city).adj.some(a => hostile(G.pfac, city(a).owner))) opts.push({ t:'defend', city:G.city, goal:1 });
  const m = npcs().filter(p => p.fac===G.pfac && bond(p.id)<45);
  if (m.length){ const q = pick(m); opts.push({ t:'bond', npc:q.id, goal:60 }); }
  const pickM = pick(opts);
  G.mission = { ...pickM, months: pickM.t==='capture' ? 10 : pickM.t==='defend' ? 6 : 8 };
  if (G.mission.t==='capture') G.campaign = { target:G.mission.target, until:mi()+G.mission.months, support:supportAmt(), deps:3 };
}
function missionProg(){
  const m = G.mission; if (!m) return 0;
  return m.t==='capture' ? (city(m.target).owner===G.pfac ? 1 : 0) : m.t==='merit' ? G.merit-m.base : m.t==='plot' ? (G.plotWins||0)-m.base : m.t==='troops' ? G.troops
       : m.t==='defend' ? (city(m.city).owner===G.pfac ? 1 : 0) : bond(m.npc);
}
function missionText(m){
  return m.t==='capture' ? `${J(city(m.target).n,'을')} 손에 넣어라` : m.t==='merit' ? `공적 ${m.goal}을 쌓아라` : m.t==='plot' ? `적 성에 계략을 ${m.goal}번 성공시켜라` : m.t==='troops' ? `병력을 ${fmt(m.goal)}까지 늘려라`
       : m.t==='defend' ? `${J(city(m.city).n,'을')} 끝까지 지켜라` : `${person(m.npc).n}과(와) 인연 ${m.goal} 이상 맺어라`;
}
function evalMission(){
  const m = G.mission; if (!m) return;
  m.months--;
  const ok = m.t==='defend' ? (m.months<=0 && missionProg()>=1) : missionProg() >= m.goal;
  if (m.t==='defend' && missionProg()<1){ failMission(); return; }
  if (!ok && m.months>0) return;
  if (ok){
    const up = G.rank<5; if (up) G.rank++;
    G.gold += 200; trustAdd(10); G.merit += 25;
    news(`임무 완수! ${up ? RANKS[G.rank]+' 자리에 올랐다.' : '큰 상이 내려졌다.'} (금 +200, 신뢰 +10)`, true, true); if (up) promoTalk();
    if (G.rank>=2 && !G.gov){
      const capC = capitalOf(G.pfac);
      const c = [city(G.city), ...citiesOf(G.pfac)].find(c => c.owner===G.pfac && !c.gov && c.id!==capC);
      if (c){ G.gov = c.id; c.gov = G.pid; news(`${c.n} 태수로 임명되었다. 그 성에서 내정을 펼칠 수 있다.`, true, true); }
    }
    newMission();
  } else failMission();
}
function failMission(){
  let d = -15; if (me().tr==='충의') d = -9;
  G.trust = clamp(G.trust+d);
  news(`임무 실패. 주공 ${lordName()}께서 크게 꾸짖으셨다. (신뢰 ${d})`, true, true);
  if (G.trust<35 && G.rank>0){ G.rank--; if (G.gov){ city(G.gov).gov = null; G.gov = null; } news(`${RANKS[G.rank]}(으)로 강등되었다.`, true, true); }
  newMission();
}

