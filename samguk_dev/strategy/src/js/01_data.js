(() => {
'use strict';
const SIM = !!globalThis.__SIM;
/* ===================================================================== 
   DATA
   ===================================================================== */
// id, 이름, x, y, 개발도, 인접 (실제 위치를 지도 좌표로 옮김)
const CITY_RAW = [
  ['yp','양평',160,13,4,['bp']],
  ['bp','북평',131,21,5,['yp','ji']],
  ['ji','계',114,22,6,['bp','np','jny']],
  ['np','남피',116,35,6,['ji','py','ye']],
  ['py','평원',113,42,4,['np','bh','pu']],
  ['bh','북해',132,45,5,['py','xp']],
  ['ye','업',99,47,8,['np','sd','pu']],
  ['jny','진양',86,36,5,['ji','sd','hn']],
  ['sd','상당',90,48,4,['jny','ye','ly']],
  ['pu','복양',106,52,5,['ye','py','cl','xb']],
  ['cl','진류',101,59,5,['pu','ly','xc','qi']],
  ['xb','소패',117,58,4,['pu','xp','qi']],
  ['xp','하비',125,62,6,['bh','xb','sc','jy']],
  ['ly','낙양',86,58,7,['sd','cl','hn','xc','wn']],
  ['hn','홍농',75,59,4,['ly','ca','jny']],
  ['ca','장안',61,61,7,['hn','ad','ts','hz']],
  ['ad','안정',46,52,3,['ca','ts','ww']],
  ['ts','천수',38,60,4,['ad','ca','hz','ww']],
  ['ww','무위',17,36,4,['ts','ad']],
  ['xc','허창',96,64,7,['cl','ly','rn','wn','qi']],
  ['qi','초',110,65,4,['cl','xb','xc','rn','sc']],
  ['rn','여남',101,71,5,['xc','qi','sc','xn','jx']],
  ['wn','완',86,69,6,['ly','xc','xn','sy']],
  ['xn','신야',90,76,3,['wn','rn','xy']],
  ['xy','양양',84,82,7,['xn','sy','jl','jx']],
  ['sy','상용',73,75,3,['wn','xy','hz','ya']],
  ['hz','한중',48,70,5,['ca','ts','sy','zt']],
  ['zt','재동',35,80,3,['hz','cd']],
  ['cd','성도',27,88,8,['zt','jz','jg']],
  ['jz','강주',45,95,5,['cd','ya','jg']],
  ['ya','영안',64,86,3,['jz','sy','jl']],
  ['jg','건녕',25,122,3,['cd','jz','jzh']],
  ['jl','강릉',83,91,6,['xy','ya','jx','wl']],
  ['jx','강하',99,87,5,['xy','rn','jl','chs','cs','lu']],
  ['wl','무릉',77,100,3,['jl','chs','ll']],
  ['chs','장사',90,104,5,['jx','wl','ll','gy','yz']],
  ['ll','영릉',79,117,3,['wl','chs','gy']],
  ['gy','계양',91,121,3,['ll','chs','nh']],
  ['sc','수춘',117,73,6,['xp','qi','rn','lu']],
  ['lu','여강',119,83,4,['sc','jx','cs','jy']],
  ['cs','시상',110,93,4,['jx','lu','yz']],
  ['yz','예장',111,103,4,['cs','chs','kj']],
  ['jy','건업',131,77,6,['xp','lu','wx']],
  ['wx','오',143,82,6,['jy','kj']],
  ['kj','회계',142,92,5,['wx','yz']],
  ['nh','남해',95,138,4,['gy','jzh']],
  ['jzh','교지',40,153,3,['nh','jg']]
];
const TERRAIN = { yp:'plain', bp:'plain', ji:'plain', np:'plain', py:'plain', bh:'plain', ye:'plain', jny:'mountain', sd:'mountain', pu:'plain', cl:'plain', xb:'plain', xp:'river',
  ly:'pass', hn:'pass', ca:'pass', ad:'plain', ts:'mountain', ww:'plain', xc:'plain', qi:'plain', rn:'plain', wn:'plain', xn:'plain', xy:'river', sy:'mountain', hz:'mountain',
  zt:'pass', cd:'mountain', jz:'river', ya:'river', jg:'mountain', jl:'river', jx:'river', wl:'mountain', chs:'river', ll:'mountain', gy:'mountain', sc:'river', lu:'river',
  cs:'river', yz:'river', jy:'river', wx:'river', kj:'mountain', nh:'river', jzh:'mountain' };
const UNIFY_N = CITY_RAW.length; /* 2026-12-14 사장님: 통일은 '일부'가 아니라 천하의 모든 성 (전에는 4분의 3) */
// id, 인장, 색
/*@@DATA_START@@*/
// 아래는 tools/gen_data.js 가 data/ 폴더에서 만든다. 직접 고치지 말 것.
const FAC_RAW = [["wei","조","#2f5d9e"],["shu","유","#2f8a57"],["wu","손","#c2412d"],["yuan","원","#e0b020"],["ys","술","#e8731c"],["lb","표","#18a8b0"],["lz","장","#c8388a"],["zl","노","#9cc22a"],["md","마","#8a5426"],["dz","탁","#1f2a6e"],["gsz","찬","#78c4f0"],["tq","겸","#5b6b1a"],["lvb","여","#7d3fb0"],["gsd","도","#f09aa8"],["zx","수","#5b6b1a"],["lj","각","#1f2a6e"],["sx","섭","#f09aa8"],["kr","공","#5b6b1a"],["han","한","#8a2b2b"],["hj","황","#e0b020"]];
const SCEN = {"184":{"y":184,"short":"황건적의 난","desc":"창천이 이미 죽었으니 황천이 일어나리라. 장각의 황건적이 청·유·서·기·형·양·연·예 여덟 주에서 한꺼번에 들고일어났다. 조정은 낙양을 지키며 의용군을 모으고, 탁군의 돗자리 장수는 칼을 쥔다.","own":{"han":["yp","jny","ly","hn","ca","ad","ts","xy","sy","hz","zt","cd","ya","jl","jx","wl","chs","ll","gy","cs","yz","jy","wx","kj"],"hj":["ye","np","py","bh","ji","bp","xp","xb","wn","xn","sc","lu","pu","cl","xc","rn","qi","sd"]},"rulers":{"han":"hejin","hj":"zhangjiao"},"picks":[["zhangjiao",0]]},"190":{"y":190,"short":"반동탁 연합","desc":"동탁이 낙양과 장안을 쥐었다. 제후들이 들고일어나고, 유비는 아직 공손찬의 객장이다. 주인 없는 땅이 많다.","own":{"dz":["ly","ca","hn","ad","ts"],"yuan":["np","ye"],"gsz":["bp","ji"],"wei":["cl"],"ys":["wn"],"tq":["xp","xb"],"wu":["chs"],"lb":["xy","jl","jx"],"lz":["cd","zt","jz"],"zl":["hz"],"md":["ww"],"gsd":["yp"],"kr":["bh"]},"rulers":{"dz":"dongzhuo","yuan":"yuanshao","gsz":"gongsunzan","wei":"cao","ys":"yuanshu","tq":"taoqian","wu":"sunjian","lb":"liubiao","lz":"liuyan","zl":"zhanglu","md":"mateng","gsd":"gongsundu","kr":"kongrong"},"picks":[["cao",0],["sunjian",0],["gongsunzan",0],["dongzhuo",500],["yuanshao",500],["mateng",900],["liubiao",1400],["yuanshu",2000],["taoqian",2600],["liuyan",2600],["kongrong",3000],["gongsundu",3200],["zhanglu",3200]]},"196":{"y":196,"short":"군웅할거","desc":"동탁은 죽고 천하는 갈라졌다. 조조가 허창에 황제를 모셨고, 여포가 서주를 빼앗았다. 손책은 강동을 휩쓴다.","own":{"wei":["xc","cl","pu","qi"],"shu":["xb"],"lvb":["xp"],"wu":["jy","wx","kj"],"yuan":["ye","np","py","bh","jny","sd"],"gsz":["ji","bp"],"gsd":["yp"],"ys":["sc","rn","lu"],"lb":["xy","jl","jx","chs","wl","ll","gy","xn"],"zx":["wn"],"lz":["cd","zt","jz","ya","jg"],"zl":["hz"],"md":["ww","ad","ts"],"lj":["ca","hn"],"sx":["jzh","nh"]},"rulers":{"wei":"cao","shu":"liubei","lvb":"lvbu","wu":"sunce","yuan":"yuanshao","gsz":"gongsunzan","gsd":"gongsundu","ys":"yuanshu","lb":"liubiao","zx":"zhangxiu","lz":"liuzhang","zl":"zhanglu","md":"mateng","lj":"lijue","sx":"shixie"},"picks":[["cao",0],["liubei",0],["sunce",0],["lvbu",300],["yuanshao",500],["gongsunzan",700],["mateng",900],["zhangxiu",1200],["liubiao",1400],["yuanshu",2000],["lijue",2400],["liuzhang",2600],["shixie",3000],["gongsundu",3200],["zhanglu",3200]]},"200":{"y":200,"short":"관도대전","desc":"하북의 원소와 중원의 조조가 관도에서 맞선다. 손책은 강동을 다지고, 유비는 여남에 몸을 숨겼다. 관우는 잠시 조조 곁에 있다.","own":{"wei":["xc","cl","pu","qi","xb","xp","ly","hn","ca","wn","sc"],"yuan":["ye","np","py","bh","jny","sd","ji","bp"],"shu":["rn"],"wu":["jy","wx","kj","lu","yz","cs"],"lb":["xy","xn","jl","jx","chs","wl","ll","gy"],"lz":["cd","zt","jz","ya","jg"],"zl":["hz","sy"],"md":["ww","ad","ts"],"gsd":["yp"],"sx":["jzh","nh"]},"rulers":{"wei":"cao","yuan":"yuanshao","shu":"liubei","wu":"sunce","lb":"liubiao","lz":"liuzhang","zl":"zhanglu","md":"mateng","gsd":"gongsundu","sx":"shixie"},"picks":[["cao",0],["yuanshao",0],["sunce",0],["liubei",300],["liubiao",900],["mateng",900],["liuzhang",1400],["shixie",2000],["zhanglu",2600],["gongsundu",3200]]},"207":{"y":207,"short":"삼고초려","desc":"조조가 북방을 평정했다. 신야의 유비는 와룡을 찾아가고, 강동의 손권은 때를 기다린다. 적벽의 불길이 가깝다.","own":{"wei":["ye","np","py","bh","jny","sd","ji","bp","xc","cl","pu","qi","xb","xp","ly","hn","ca","wn","sc","rn"],"lb":["xy","jl","jx","chs","wl","ll","gy"],"shu":["xn"],"wu":["jy","wx","kj","lu","yz","cs"],"lz":["cd","zt","jz","ya","jg"],"zl":["hz","sy"],"md":["ww","ad","ts"],"gsd":["yp"],"sx":["jzh","nh"]},"rulers":{"wei":"cao","shu":"liubei","wu":"sunquan","lb":"liubiao","lz":"liuzhang","zl":"zhanglu","md":"mateng","gsd":"gongsunkang","sx":"shixie"},"picks":[["cao",0],["liubei",0],["sunquan",0],["liubiao",900],["mateng",900],["liuzhang",1400],["shixie",2000],["zhanglu",2600],["gongsunkang",3200]]},"219":{"y":219,"short":"형주 쟁탈","desc":"천하는 셋으로 나뉘었다. 유비는 한중을 얻어 왕을 칭하고, 관우는 강릉에서 북쪽 번성을 노린다. 손권은 형주를 노려본다.","own":{"wei":["ye","np","py","bh","jny","sd","ji","bp","xc","cl","pu","qi","xb","xp","ly","hn","ca","wn","sc","rn","xn","xy","ad","ts","ww"],"shu":["cd","zt","jz","ya","jg","hz","sy","jl","wl","ll"],"wu":["jy","wx","kj","lu","yz","cs","jx","chs","gy","jzh","nh"],"gsd":["yp"]},"rulers":{"wei":"cao","shu":"liubei","wu":"sunquan","gsd":"gongsunkang"},"picks":[["cao",0],["liubei",0],["sunquan",0],["gongsunkang",2600]]},"228":{"y":228,"short":"출사표","desc":"제갈량이 출사표를 올리고 북벌에 나선다. 위는 조예가, 오는 손권이 지킨다. 노장들은 떠나고 새 영웅들이 자란다.","own":{"wei":["ye","np","py","bh","jny","sd","ji","bp","xc","cl","pu","qi","xb","xp","ly","hn","ca","wn","sc","rn","xn","xy","ad","ts","ww","sy"],"shu":["cd","zt","jz","ya","jg","hz"],"wu":["jy","wx","kj","lu","yz","cs","jx","chs","gy","jzh","nh","jl","wl","ll"],"gsd":["yp"]},"rulers":{"wei":"caorui","shu":"liushan","wu":"sunquan","gsd":"gongsunyuan"},"picks":[["caorui",0],["liushan",0],["sunquan",0],["gongsunyuan",2600]]}};
const SCEN_YEARS = Object.keys(SCEN).map(Number);
// 인물 압축 표기: id;이름;출생;사망;무용;지략;용병;인망;정무(1~20);특성;경력;등장연도;새특성(.구분);여성
const P_RAW = `hejin;하진;140;189;40;20;45;50;30;d;184 han ly
zhangrang;장양;135;189;10;62;10;15;40;b;184 han ly;;gangye
lushi;노식;139;192;36;74;82;86;80;f;184 han ly;;chungjeol.dukmang
huangfusong;황보숭;130;195;56;72;88;76;66;b;184 han ly|190 dz ca;;hwagye.susung
zhujun;주준;130;195;60;64;82;66;64;c;184 han ly|190 free ly;;gongsung
wangyun;왕윤;137;192;20;84;30;68;80;b;184 han ly|190 dz ly;;gangye.chungjeol
caiyong;채옹;133;192;5;65;5;75;70;d;184 free kj|190 dz ly
dongcheng;동승;150;200;45;45;50;57;45;f;184 han hn|190 dz hn|196 wei xc;;chungjeol
yangbiao;양표;142;225;10;65;15;75;83;d;184 han ly|190 dz ly|196 wei xc;;chise
dingyuan;정원;140;189;65;35;66;50;45;g;184 han jny;;gima
liuyu;유우;140;193;15;55;35;93;88;d;184 han ji|190 free ji;;chise.dukmang
zhongyao;종요;151;230;18;80;46;74;90;d;184 free xc|190 dz ca|196 wei ca|200 wei ca;;chise
diaochan;초선;173;233;20;78;22;90;40;b;184 free ly|190 dz ly|196 lvb xp;;gangye;1
caiyan;채염;177;237;5;70;5;60;55;b;184 free kj|190 dz ly|196 free ad|200 free ad;;;1
zhangjiao;장각;140;184;30;82;72;96;50;d;184 hj ye;;dukmang.gangye
zhangbao_hj;장보;145;184;50;67;60;60;30;b;184 hj ye;;gangye
zhangliang_hj;장량;147;184;60;50;60;55;30;a;184 hj ye
chengyuanzhi;정원지;150;184;55;20;45;30;15;a;184 hj ye;;yongmaeng
dengmao;등무;152;184;48;15;40;20;10;a;184 hj ye
hanzhong;한충;150;184;50;30;50;30;20;a;184 hj wn
sunzhong;손중;150;184;50;25;45;30;20;a;184 hj wn
zhaohong;조홍(조홍);150;184;50;30;50;35;20;a;184 hj wn
peiyuanshao;배원소;165;191;55;15;30;35;10;a;184 hj ye|190 free ly
zhoucang;주창;170;220;80;35;52;58;20;f;184 hj ye|207 shu xn|219 shu jl;;chungjeol.sujeon
liaohua;요화;180;264;70;58;70;62;50;f;184 free xy|207 shu xn|219 shu jl|228 shu hz;;chungjeol.jangsu
liubi;유벽;160;201;55;30;50;45;30;a;184 hj rn|196 free rn|200 shu rn
gongdu;공도;160;201;50;30;45;35;25;a;184 hj rn|196 free rn|200 shu rn
guanhai;관해;155;194;75;25;50;35;15;a;184 hj bh|190 free bh;;yongmaeng
heyi;하의;155;196;55;20;45;35;15;a;184 hj rn|190 free rn
huangshao;황소;155;196;50;20;40;30;15;a;184 hj rn|190 free rn
heman;하만;160;196;68;15;35;25;10;a;184 hj rn|190 free rn
zhangyan;장연;160;230;60;55;77;75;40;c;184 hj ye|190 free sd|196 free sd|200 free sd;;sinsok
dongzhuo;동탁;139;192;80;64;82;18;30;g;184 han hn|190 dz ly;;gima.yamang
liru;이유;150;192;18;92;48;26;62;b;184 han hn|190 dz ly;;gangye.hwagye
huaxiong;화웅;150;191;90;32;71;40;20;a;184 han hn|190 dz ly;;ilgi.yongmaeng
lijue;이각;150;198;65;35;66;20;20;g;184 han hn|190 dz ca|196 lj ca;;gima
guosi;곽사;150;197;65;30;61;20;15;g;184 han hn|190 dz ca|196 lj hn;;gima
zhangji;장제;150;196;60;40;66;40;35;g;184 han hn|190 dz hn|196 lj hn;;gima
fanchou;번조;150;195;65;25;61;30;20;g;184 han hn|190 dz hn|196 lj ca;;gima
xurong;서영;155;192;58;65;82;40;35;c;184 han hn|190 dz ly;;sinsok
huzhen;호진;155;191;65;20;50;25;15;a;184 han hn|190 dz ly
lisu;이숙;155;192;55;50;45;35;30;a;184 han jny|190 dz ly
niufu;우보;150;192;55;25;55;25;20;a;184 han hn|190 dz ca
dongmin;동민;145;192;40;25;35;25;30;a;184 han hn|190 dz ca
jiaxu;가후;147;223;22;96;76;58;72;b;184 free ww|190 dz ca|196 zx wn|200 wei xc|219 wei ly;;gangye.ganpa.jangsu
lvbu;여포;161;199;100;27;87;30;15;a;184 han jny|190 dz ly|196 lvb xp;;ilgi.gima.gung.yamang
chengong;진궁;155;199;30;90;72;60;72;b;184 free pu|190 wei cl|196 lvb xp;;ganpa.gangye.chungjeol
gaoshun;고순;160;199;84;50;88;66;40;f;184 free jny|190 dz ly|196 lvb xp;;chungjeol.gongsung
zhangliao;장료;169;222;93;80;94;78;58;g;184 han jny|190 dz ly|196 lvb xp|200 wei xc|207 wei sc;;sinsok.gima.ilgi
zangba;장패;162;231;80;46;74;66;52;a;184 free pu|196 lvb xb|200 wei xp|207 wei bh
haomeng;학맹;160;196;55;25;50;20;15;a;184 free jny|190 dz ly|196 lvb xp
caoxing;조성;160;199;59;25;50;30;20;a;184 free jny|190 dz ly|196 lvb xp;;gung
chenglian;성렴;160;198;66;20;55;30;20;a;184 free jny|190 dz ly|196 lvb xp;;gung
weixu;위속;160;215;55;25;55;30;25;a;184 free jny|190 dz ly|196 lvb xp|200 wei xc
songxian;송헌;160;215;55;25;50;30;20;a;184 free jny|190 dz ly|196 lvb xp|200 wei xc
houcheng;후성;160;215;50;30;50;30;25;a;184 free jny|190 dz ly|196 lvb xp|200 wei xc
chenggui;진규;135;205;5;82;15;65;75;b;184 free xp|190 tq xp|196 lvb xp|200 wei xp;;gangye
chendeng;진등;170;208;30;87;70;70;83;b;184 free xp|190 tq xp|196 lvb xp|200 wei xp;;gangye.chise
yanshi;엄씨;165;225;5;40;5;50;30;d;184 free jny|190 dz ly|196 lvb xp;;;1
lvbudaughter;여포의 딸;183;243;45;25;21;45;15;g;196 lvb xp;;gima;1
zhangxiu;장수(장수);168;207;83;46;75;59;42;g;184 free ww|190 dz wn|196 zx wn|200 wei wn;;gima
huchenger;호거아;170;197;75;25;35;30;10;a;184 free ww|190 dz hn|196 zx wn
zoushi;추씨;175;235;5;40;5;70;25;d;190 dz hn|196 zx wn;;;1
yangfeng;양봉;155;197;60;30;55;35;25;a;184 free jny|190 dz ca|196 free ly
hanxian;한섬;155;197;55;25;50;35;20;a;184 free jny|190 free jny|196 free ly
xuhuang;서황;169;227;90;66;87;66;46;a;196 free ly|200 wei xc|219 wei xy;;ilgi.susung
cao;조조;155;220;71;95;98;91;94;b;184 han ly|190 wei cl|196 wei xc|207 wei ye|219 wei ly;;gangye.ganpa.hwagye.yamang
xiahoudun;하후돈;155;220;89;58;80;84;70;f;184 free qi|190 wei cl|196 wei xc|200 wei pu|207 wei ye|219 wei xc;;chungjeol.yongmaeng
xiahouyuan;하후연;158;219;88;50;85;64;40;g;184 free qi|190 wei cl|196 wei cl|207 wei ca;;sinsok.gima.gung
caoren;조인;168;223;85;60;88;66;52;e;184 free qi|190 wei cl|196 wei xc|219 wei xy;;susung
caohong;조홍;169;232;80;45;66;52;40;g;184 free qi|190 wei cl|196 wei xc|219 wei ca|228 wei ly;;gima
caochun;조순;170;210;72;50;76;58;48;g;184 free qi|190 wei cl|196 wei xc|200 wei xc;;gima
caoang;조앙;177;197;55;45;50;72;45;f;190 wei cl|196 wei xc;;chungjeol
caoanmin;조안민;178;197;40;25;30;35;25;a;190 wei cl|196 wei xc
caopi;조비;187;226;62;76;66;64;80;b;196 wei xc|200 wei xc|207 wei ye|219 wei ye;203;gung
xiahouen;하후은;180;208;45;20;35;25;20;a;196 wei xc|200 wei xc
yuejin;악진;160;218;82;42;76;48;32;a;184 free pu|190 wei cl|196 wei xc;;yongmaeng.gongsung
lidian;이전;174;209;74;75;76;70;70;b;184 free pu|190 wei cl|196 wei xc|207 wei sc;;ganpa
dianwei;전위;160;197;97;31;58;62;20;a;184 free cl|190 wei cl|196 wei xc;;ilgi.chungjeol.yongmaeng
xuchu;허저;170;231;96;32;65;64;22;a;184 free qi|196 wei xc|219 wei ly;192;ilgi.chungjeol
yujin;우금;159;221;76;60;84;51;50;e;184 free pu|190 wei cl|196 wei xc|200 wei pu|207 wei xc|219 wei xy;;susung
xunyu;순욱;163;212;18;96;40;90;98;d;184 free xc|190 wei cl|196 wei xc;;chise.dukmang
xunyou;순유;157;214;16;95;54;70;72;b;184 free xc|196 wei xc;;gangye.ganpa
guojia;곽가;170;207;14;98;64;64;62;b;184 free xc|190 yuan np|196 wei xc;;ganpa.gangye
chengyu;정욱;141;220;44;91;68;48;74;b;184 free pu|190 wei cl|196 wei xc|207 wei ye;;gangye.susung
liuye;유엽;170;234;15;90;50;58;70;b;184 free sc|190 free sc|196 wei xc|200 wei xc;;gongsung
manchong;만총;170;242;40;77;70;72;84;e;184 free pu|196 wei xc|207 wei rn|219 wei xy|228 wei sc;;susung.chise
maojie;모개;165;216;10;60;20;65;83;d;184 free cl|190 wei cl|196 wei xc|200 wei xc;;chise
lvqian;여건;168;232;50;55;60;60;68;d;184 free pu|190 wei cl|196 wei pu|200 wei pu;;chise
xuyou;허유;160;204;15;77;25;20;45;b;184 han ly|190 yuan np|196 yuan ye|200 yuan ye;;gangye
renjun;임준;160;204;30;50;45;55;88;d;184 free cl|190 wei cl|196 wei xc|200 wei xc;;chise
zaozhi;조지;165;215;5;55;15;45;83;d;184 free xc|190 wei cl|196 wei xc|200 wei xc;;chise
dongzhao;동소;156;236;10;77;25;55;70;b;184 free pu|190 yuan np|196 wei xc|200 wei xc;;gangye
huaxin;화흠;157;232;10;65;20;60;75;b;184 han ly|190 free yz|196 free yz|200 wei xc
wanglang;왕랑;152;228;15;60;25;60;70;b;184 han ly|190 free kj|196 free kj|200 wei xc
chenqun;진군;170;236;10;70;20;65;88;d;184 free xc|190 tq xp|196 shu xb|200 wei xc;;chise
kongxiu;공수;160;200;53;20;40;25;25;a;196 wei ly|200 wei ly
mengtan;맹탄;160;200;48;30;40;25;25;a;196 wei ly|200 wei ly
hanfu_ly;한복(낙양 태수);155;200;39;35;40;30;40;a;184 han ly|190 dz ly|196 wei ly|200 wei ly;;gung
bianxi;변희;165;200;53;40;40;25;25;a;196 wei xc|200 wei ly
wangzhi;왕식;165;200;43;47;40;30;40;b;196 wei xc|200 wei ly;;hwagye
qinqi;진기;170;200;53;20;40;25;15;a;196 wei xc|200 wei ly
caiyang;채양;150;200;63;20;50;30;20;a;184 free qi|190 wei cl|196 wei xc|200 wei xc
wangzhong;왕충;165;215;40;25;40;30;30;a;190 wei cl|196 wei xc|200 wei xc
liudai_cao;유대(조조 휘하);160;200;40;30;45;40;35;c;190 wei cl|196 wei xc|200 wei xc
bianshi;변부인;160;230;5;60;5;83;60;d;184 free ly|190 wei cl|196 wei xc|200 wei xc;;dukmang;1
dingshi;정부인;158;219;5;45;5;60;50;d;184 free qi|190 wei cl|196 wei xc|200 wei xc;;;1
liubei;유비;161;223;74;72;76;98;77;d;184 free ji|190 gsz py|196 shu xb|200 shu rn|207 shu xn|219 shu cd;;dukmang
guanyu;관우;160;220;98;72;92;93;58;a;184 free ji|190 gsz py|196 shu xb|200 wei xc|207 shu xn|219 shu jl;;ilgi.chungjeol.sujeon
zhangfei;장비;165;221;96;46;83;48;24;a;184 free ji|190 gsz py|196 shu xb|200 shu rn|207 shu xn|219 shu zt;;ilgi.yongmaeng
zhaoyun;조운;168;229;96;73;87;86;62;a;184 free np|190 gsz bp|200 shu rn|207 shu xn|219 shu hz;;ilgi.chungjeol.gima
jianyong;간옹;162;214;25;62;25;72;60;d;184 free ji|196 shu xb|200 shu rn|207 shu xn
sunqian;손건;160;215;27;66;30;76;70;d;184 free bh|196 shu xb|200 shu rn|207 shu xn
mizhu;미축;165;221;28;50;30;82;75;d;184 free xp|196 shu xb|207 shu xn|219 shu cd;;chise.chungjeol
mifang;미방;170;222;45;25;40;30;40;a;184 free xp|190 tq xp|196 shu xb|200 shu rn
guanping;관평;178;220;77;60;73;70;50;f;196 free ji|200 shu rn|207 shu xn|219 shu jl;194;chungjeol
mishi;미부인;175;208;5;45;5;72;40;f;184 free xp|190 tq xp|196 shu xb|200 shu rn;;chungjeol;1
ganshi;감부인;180;209;5;45;5;75;40;d;184 free xb|196 shu xb|200 shu rn;;;1
gongsunzan;공손찬;152;199;82;46;80;56;40;g;184 han bp|190 gsz bp|196 gsz ji;;gima.gung
gongsunyue;공손월;155;192;55;30;51;45;30;g;184 han bp|190 gsz bp;;gima
gongsunxu;공손속;175;199;50;30;51;35;25;g;190 gsz bp|196 gsz bp;;gima
yangang_gs;엄강;155;191;58;25;56;35;25;g;184 han bp|190 gsz bp;;gima
tiankai;전해;160;199;60;35;66;45;40;g;184 han bp|190 gsz ji|196 gsz ji;;gima
tianyu;전예;171;252;62;76;82;66;70;e;184 free ji|190 gsz bp|196 gsz ji|200 wei xc|207 wei bp;;susung.gima
guanjing;관정;160;199;20;50;30;25;50;b;184 han bp|190 gsz bp|196 gsz bp
liuyu_son;유화;170;220;35;50;45;60;50;d;184 han ji|190 free ji|196 yuan np
xianyufu;선우보;160;210;55;45;61;50;40;g;184 han ji|190 free ji|196 yuan ji;;gima
taoqian;도겸;132;194;25;40;45;65;60;d;184 han xp|190 tq xp
caobao;조표;155;196;55;20;45;20;25;a;184 han xp|190 tq xp
zhangkai;장개;160;195;50;20;35;15;10;a;184 hj rn|190 tq xp
sunguan;손관;165;215;60;30;55;45;35;a;184 free pu|190 free xp|196 lvb xp|200 wei xp
kongrong;공융;153;208;16;66;32;82;60;d;184 han ly|190 kr bh|196 wei xc;;dukmang
yuanshao;원소;154;202;70;69;76;86;72;d;184 han ly|190 yuan np|196 yuan ye;;dukmang.yamang
yuantan;원담;173;205;60;35;55;45;40;a;190 yuan np|196 yuan bh|200 yuan bh
yuanxi;원희;176;207;50;40;50;50;50;a;190 yuan np|196 yuan ji|200 yuan ji
yuanshang;원상;178;207;65;40;56;55;40;g;196 yuan ye|200 yuan ye;;gima
gaogan;고간;170;206;60;40;65;45;45;c;184 free ly|190 yuan np|196 yuan sd|200 yuan jny
yanliang;안량;160;200;93;38;78;52;25;a;184 free ye|190 yuan np|196 yuan ye;;ilgi.yongmaeng
wenchou;문추;160;200;92;32;76;50;22;a;184 free ye|190 yuan np|196 yuan ye;;ilgi.yongmaeng
zhanghe;장합;167;231;89;74;90;66;50;b;184 han ye|190 yuan np|196 yuan ye|207 wei ye|219 wei ca;;ganpa.gima
gaolan;고람;165;203;70;35;65;40;25;a;184 free ye|196 yuan ye
quyi;국의;160;199;66;45;80;35;30;c;184 free ye|190 yuan ye|196 yuan ye;;gung
chunyuqiong;순우경;155;200;55;25;55;35;20;a;184 han ly|190 yuan np|196 yuan ye|200 yuan ye
hanmeng;한맹;165;200;65;25;50;30;20;a;190 yuan np|196 yuan ye|200 yuan ye
jiangyiqu;장의거;165;205;60;30;55;35;25;a;190 yuan ye|196 yuan ye|200 yuan ye
jushou;저수;156;200;20;94;68;66;76;b;184 free ye|190 yuan np|196 yuan ye;;ganpa.chungjeol
tianfeng;전풍;156;200;16;95;50;52;70;b;184 free ye|190 yuan np|196 yuan ye;;ganpa.chungjeol
shenpei;심배;160;204;26;76;62;59;70;e;184 free ye|196 yuan ye;;susung.chungjeol
fengji;봉기;160;202;10;67;30;35;50;b;184 free ly|190 yuan np|196 yuan ye|200 yuan ye;;gangye
guotu;곽도;160;205;10;72;30;30;50;b;184 free xc|196 yuan ye;;gangye
xinping;신평;165;204;10;65;25;50;60;b;184 free xc|190 yuan ye|196 yuan ye|200 yuan ye
xinpi;신비;170;235;10;75;30;60;65;b;184 free xc|190 yuan ye|196 yuan ye|200 yuan ye
chenlin;진림;160;217;5;65;10;55;60;b;184 han ly|190 yuan np|196 yuan ye|200 yuan ye
hanfu;한복(한복);140;191;25;30;35;45;55;d;184 han ly|190 yuan ye
geng_wu;경무;160;191;45;45;40;37;40;f;184 han ye|190 yuan ye;;chungjeol
zhenshi;견씨;182;221;5;60;5;90;55;d;196 yuan ji|200 yuan ji;;;1
yuanshu;원술;155;199;62;56;65;50;54;c;184 han ly|190 ys wn|196 ys sc;;yamang
jiling;기령;160;199;73;30;65;35;20;a;184 free wn|190 ys wn|196 ys sc
zhangxun;장훈;160;199;55;40;65;40;35;c;184 free wn|190 ys wn|196 ys sc
leibo;뇌박;160;200;55;25;50;25;20;a;190 ys wn|196 ys sc|200 free sc
chenlan;진란;160;200;55;25;50;25;20;a;190 ys wn|196 ys sc|200 free sc
yanghong;양홍;160;199;10;67;20;35;50;b;184 free ly|190 ys wn|196 ys sc;;gangye
yanxiang;염상;160;199;10;70;15;45;55;b;184 free ly|190 ys wn|196 ys sc
hanyin;한윤;160;197;10;50;15;35;45;b;184 free ly|190 ys wn|196 ys sc
lifeng;이풍;160;197;50;25;45;25;20;a;190 ys wn|196 ys sc
liuxun;유훈;160;210;45;30;50;40;35;c;190 ys wn|196 ys lu|200 wei xc
qiaorui;교유;160;197;55;25;50;25;20;a;190 ys wn|196 ys sc
sunjian;손견;156;191;91;68;88;82;55;a;184 han xp|190 wu chs;;yongmaeng.sujeon.yamang
sunce;손책;175;200;94;70;88;90;62;a;190 wu chs|196 wu jy;191;ilgi.sinsok.yamang
sunquan;손권;182;252;64;83;70;90;82;d;196 wu wx|200 wu wx|207 wu cs|219 wu jy;196;dukmang
sunjing;손정;160;215;45;45;50;55;55;d;184 free kj|190 wu chs|196 wu kj|200 wu kj
sunben;손분;165;210;55;40;60;45;45;c;184 free kj|190 wu chs|196 wu jy|200 wu yz
wujing;오경;150;203;50;45;60;55;55;c;184 free kj|190 wu chs|196 wu jy|200 wu jy
wushi;오부인;160;202;5;70;5;83;65;d;184 free kj|190 wu chs|196 wu wx|200 wu wx;;dukmang;1
chengpu;정보;151;215;80;68;82;76;60;f;184 han xp|190 wu chs|196 wu jy|207 wu cs;;chungjeol.sujeon
huanggai;황개;150;215;81;69;75;72;54;f;184 han xp|190 wu chs|196 wu kj|207 wu cs;;chungjeol.hwagye.sujeon
hantang;한당;155;227;76;46;73;56;40;f;184 han xp|190 wu chs|196 wu jy|219 wu jy;;chungjeol.sujeon
zumao;조무;155;191;65;30;50;47;20;f;184 han xp|190 wu chs;;chungjeol
zhoutai;주태;170;225;91;40;69;62;30;f;184 free jx|196 wu jy|207 wu cs|219 wu lu;;chungjeol.sujeon
jiangqin;장흠;168;219;80;54;74;61;48;a;184 free lu|196 wu jy|207 wu cs;;sujeon
chenwu;진무;175;215;75;30;65;52;25;f;184 free lu|190 free lu|196 wu jy|200 wu jy;;chungjeol
dongxi;동습;170;217;75;30;66;45;25;a;184 free kj|190 free kj|196 wu kj|200 wu kj;;sujeon
lingcao;능조;165;203;71;30;61;40;25;a;184 free wx|190 free wx|196 wu wx|200 wu wx;;sujeon.gung
taishici;태사자;166;206;94;57;80;72;45;a;184 free bh|190 free bh|196 wu jy|200 wu yz;;ilgi.gung.chungjeol
zhouyu;주유;175;210;74;94;97;88;80;b;184 free lu|190 wu chs|196 wu jy|207 wu cs;191;hwagye.sujeon.ganpa
zhangzhao;장소;156;236;16;82;34;78;92;d;184 free xp|196 wu jy|207 wu cs|219 wu jy;;chise
zhanghong;장굉;153;212;5;75;20;65;83;d;184 free xp|190 free xp|196 wu wx|200 wu wx;;chise
lvfan;여범;160;228;35;60;50;55;70;b;184 free rn|190 free sc|196 wu wx|200 wu wx
yufan;우번;164;233;20;77;30;35;65;b;184 free kj|190 free kj|196 wu kj|200 wu kj;;ganpa
guyong;고옹;168;243;10;70;25;70;88;d;184 free wx|190 free wx|196 free wx|200 wu wx;;chise
lusu;노숙;172;217;52;90;76;84;82;b;184 free xp|200 wu jy|207 wu cs;;ganpa.dukmang
lumeng;여몽;178;220;80;85;86;72;66;a;196 wu jy|200 wu jy|219 wu lu;194;sujeon
daqiao;대교;180;240;5;45;5;80;40;d;196 free lu|200 wu wx;;;1
xiaoqiao;소교;182;242;5;55;5;80;40;d;196 free lu|200 wu wx;;;1
qiaoguo;교국로;140;205;5;50;10;65;55;d;184 free lu|196 free lu|200 wu wx
liuyao;유요;157;198;25;40;45;55;55;d;184 han ly|190 free jy|196 free yz
zerong;착융;160;195;50;35;50;20;20;a;184 free xp|190 free jy|196 free yz
xueli;설례;160;195;45;30;45;30;30;a;184 free jy|190 free jy
yumi;우미;160;195;55;25;50;30;25;a;184 free jy|190 free jy
zhangying;장영;160;195;60;25;56;35;25;a;184 free jy|190 free jy;;sujeon
fanneng;번능;160;195;55;25;50;30;20;a;184 free jy|190 free jy
yanbaihu;엄백호;155;196;55;30;55;40;25;a;184 free wx|190 free wx
yanyu;엄여;160;196;60;25;45;30;20;a;184 free wx|190 free wx
xugong;허공;155;200;35;45;45;40;45;b;184 free wx|190 free wx|196 free wx
liubiao;유표;142;208;24;64;44;80;78;d;184 han ly|190 lb xy;;chise.dukmang
kuailiang;괴량;160;210;10;82;30;60;70;b;184 free xy|190 lb xy|196 lb xy|200 lb xy;;ganpa
kuaiyue;괴월;160;214;15;87;40;55;65;b;184 free xy|190 lb xy|219 wei xy;;gangye
caimao;채모;160;208;45;50;66;35;45;c;184 free xy|190 lb xy;;sujeon
zhangyun;장윤;165;208;45;35;56;30;35;c;190 lb xy|196 lb xy|200 lb jl;;sujeon
huangzu;황조;150;208;51;40;66;35;40;c;184 han jx|190 lb jx;;sujeon.gung
wenpin;문빙;165;230;78;62;80;66;60;f;184 free xy|190 lb xy|219 wei xn|228 wei xy;;chungjeol.susung.sujeon
wangwei;왕위;160;210;20;65;40;45;55;b;190 lb xy|196 lb xy|200 lb xy
liuqi;유기;180;209;25;40;30;65;45;d;196 lb xy|200 lb jx|207 lb jx;196
liucong;유종;190;240;15;35;20;50;45;d;200 lb xy|207 lb xy;205
yiji;이적;165;225;15;65;20;65;65;b;184 free xy|190 lb xy|196 lb xy|200 lb xy
ganning;감녕;175;220;93;66;82;60;30;a;190 free jz|196 free jx|200 lb jx|207 wu cs;;ilgi.sujeon.gung.sinsok
liuyan;유언;125;194;15;60;35;68;70;d;184 han ly|190 lz cd;;yamang
liuzhang;유장;162;219;25;40;30;60;58;d;190 lz cd
liufan;유범;160;194;30;35;30;40;40;d;184 han ly|190 lz cd
zhangsong;장송;170;212;10;82;25;35;70;b;184 free cd|196 lz cd;;gangye
zhangren;장임;165;214;84;71;86;64;45;f;184 free cd|190 lz zt;;chungjeol.gung
yanyan;엄안;150;220;82;64;76;68;55;h;184 free jz|190 lz jz|219 shu jz;;gung.jangsu
fazheng;법정;176;220;24;94;71;51;71;b;196 lz cd|200 lz cd|219 shu hz;;gangye.ganpa
huangquan;황권;170;240;40;79;70;70;74;f;184 free cd|196 lz cd|219 shu cd;;chungjeol.ganpa
wanglei;왕루;165;212;10;50;20;47;45;f;184 free cd|190 lz cd|196 lz cd|200 lz cd;;chungjeol
lengbao;냉포;175;214;75;35;60;30;25;a;190 lz cd|196 lz cd|200 lz zt|207 lz zt
dengxian;등현;170;214;65;30;55;30;25;a;190 lz cd|196 lz cd|200 lz zt
wuyi;오의;175;237;65;50;70;60;50;c;190 lz cd|196 lz cd|200 lz cd|207 lz jz|219 shu cd|228 shu hz
liyan;이엄;170;234;74;70;78;47;76;c;184 free wn|190 lb xy|196 lb chs|200 lz cd|207 lz cd|219 shu jz|228 shu ya
mengda;맹달;175;228;65;65;65;38;45;a;196 lz cd|200 lz cd|207 lz cd|219 shu sy|228 wei sy;;yamang
zhanglu;장로;170;216;26;62;46;84;74;d;184 free hz|190 zl hz;;dukmang
zhangwei;장위;170;215;60;30;55;35;30;a;190 zl hz|196 zl hz|200 zl hz
yanpu;염포;165;230;15;82;30;60;70;b;190 zl hz|196 zl hz|200 zl hz|219 wei ly;;ganpa
yangsong;양송;165;215;5;45;10;15;35;b;190 zl hz|196 zl hz|200 zl hz
yangang;양앙;165;215;65;30;55;30;25;a;190 zl hz|196 zl hz|200 zl hz
yangren;양임;165;215;65;35;60;30;25;a;190 zl hz|196 zl hz|200 zl hz
mateng;마등;156;212;82;48;78;80;46;g;184 free ww|190 md ww;;gima.chungjeol
hansui;한수;145;215;72;78;78;62;56;g;184 free ww|190 md ad;;gima.gangye.yamang
machao;마초;176;222;97;40;82;73;30;a;196 md ww|200 md ww|219 shu cd;193;ilgi.gima
madai;마대;180;235;82;48;71;57;41;g;196 md ww|200 md ww|219 shu hz;;gima.chungjeol
pangde;방덕;170;219;91;55;76;66;35;a;184 free ww|190 md ww|196 md ww|200 md ww|207 md ts|219 wei xy;;ilgi.gima.chungjeol
maxiu;마휴;180;211;60;30;51;40;25;g;196 md ww|200 md ww;;gima
matie;마철;182;211;60;25;51;40;20;g;200 md ww;;gima
yanxing;염행;170;230;80;50;66;50;45;g;184 free ww|190 md ww|196 md ad|200 md ad;;gima
chengyi;성의;165;211;60;25;51;30;20;g;184 free ww|190 md ww|196 md ad|200 md ad;;gima
shixie;사섭;137;226;15;60;30;80;88;d;184 han jzh|196 sx jzh|219 wu jzh;;chise.jangsu
baoxin;포신;152;192;45;72;65;70;55;b;184 han ly|190 free pu;;ganpa
baozhong;포충;160;190;50;25;40;30;20;a;184 free pu|190 free pu
wangkuang;왕광;150;190;35;40;50;50;50;c;184 han ly|190 free jny
fangyue;방열;160;190;60;20;40;25;15;a;184 free jny|190 free jny
liudai_yan;유대(연주자사);150;192;30;35;40;45;50;d;184 han ly|190 free pu
qiaomao;교모;150;190;30;40;45;50;55;d;184 han ly|190 free pu
kongzhou;공주;150;191;15;45;30;50;50;d;184 han ly|190 free rn
zhangmiao;장막;150;195;30;45;50;73;60;d;184 han ly|190 wei cl;;dukmang
zhangchao;장초;155;195;45;40;55;57;45;f;184 free xp|190 tq xp;;chungjeol
zanghong;장홍;160;196;40;55;62;72;60;f;184 free xp|190 free bh|196 yuan bh;;chungjeol.susung
zhangyang;장양(장양);150;198;50;30;55;65;45;d;184 han jny|190 free jny|196 free jny
mugu;목고;160;199;50;30;45;30;25;a;190 free jny|196 free jny
yangchou;양추;160;198;50;40;45;20;25;a;190 free jny|196 free jny
suigu;수고;160;199;50;30;50;25;25;a;190 free jny|196 free jny
yuanyi;원유;150;195;20;40;35;50;50;d;184 han ly|190 free pu
gongsundu;공손도;150;204;55;50;71;43;65;g;184 han yp|190 gsd yp;;yamang.gima
gongsunkang;공손강;175;221;55;50;61;45;55;g;196 gsd yp|200 gsd yp|207 gsd yp;196;gima
wangzifu;왕자복;160;200;45;30;40;37;35;f;184 han ly|190 dz ca|196 wei xc|200 wei xc;;chungjeol
chongji;충집;160;200;40;30;35;37;35;f;184 han ly|190 dz ca|196 wei xc|200 wei xc;;chungjeol
wuzilan;오자란;160;200;50;25;45;32;30;f;184 han ly|190 dz ca|196 wei xc|200 wei xc;;chungjeol
wushi_han;오석;160;200;45;30;40;37;35;f;184 han ly|190 dz ca|196 wei xc|200 wei xc;;chungjeol
jiping;길평;160;200;5;50;10;47;40;f;184 free ly|196 wei xc|200 wei xc;;chungjeol
xiandi;헌제(유협);181;234;12;56;18;70;60;d;190 dz ly|196 wei xc|200 wei xc
fushou;복황후;180;214;5;50;5;70;45;d;190 dz ly|196 wei xc|200 wei xc;;;1
dongguiren;동귀비;180;200;5;40;5;60;35;d;196 wei xc|200 wei xc;;;1
zhugeliang;제갈량;181;234;35;100;92;93;97;b;196 free xy|200 free xy|219 shu cd|228 shu hz;201;hwagye.ganpa.chise.chungjeol
pangtong;방통;179;214;28;95;72;67;74;b;196 free xy|200 free xy;197;gangye.hwagye
xushu;서서;175;234;63;91;74;77;70;b;184 free xc|196 free xy|207 shu xn|219 wei ly;;ganpa
simahui;사마휘;173;208;10;82;20;80;50;b;184 free xc|190 free xy|196 free xy|200 free xy;;ganpa
simayi;사마의;179;251;40;98;96;74;90;b;196 free ly|200 free ly|207 wei xc|219 wei ye|228 wei wn;201;ganpa.gangye.jangsu
simalang;사마랑;171;217;10;65;25;65;83;d;184 free ly|190 free ly|196 wei xc|200 wei xc;;chise
luxun;육손;183;245;56;96;95;82;86;b;196 free wx|200 wu wx|219 wu jx|228 wu jx;;hwagye.ganpa
maliang;마량;187;222;25;78;35;82;80;d;200 free xy|207 lb xy|219 shu jl;;dukmang
masu;마속;190;228;58;80;60;55;66;b;200 free xy|207 lb xy|219 shu cd|228 shu hz
huangzhong;황충;148;220;93;61;81;71;50;a;184 free chs|190 lb jl|196 lb chs|219 shu hz;;ilgi.gung.jangsu
weiyan;위연;175;234;89;66;86;41;40;a;190 free xy|196 lb xy|200 lb chs|207 lb chs|219 shu hz;;yongmaeng
guanxing;관흥;195;234;80;55;70;67;40;a;200 shu rn|219 shu cd|228 shu hz;216
zhangbao;장포;195;229;83;45;68;60;35;a;200 shu rn|219 shu cd|228 shu hz;216
dengai;등애;197;264;80;90;93;52;72;c;200 free xc|228 wei wn;226;sinsok
xushao;허소;150;195;5;72;5;70;50;b;184 free rn|190 free yz;;ganpa
huatuo;화타;145;208;10;70;10;80;50;b;184 free qi|190 free qi|196 free wx|200 free xc
yuji;우길;130;200;5;75;5;88;30;d;184 free wx|190 free wx|196 free wx;;dukmang
sunfuren;손부인;190;250;50;45;41;65;35;g;196 wu wx|200 wu wx;;gima;1
huangshi_zg;황씨(제갈량의 처);183;243;10;80;20;60;65;b;196 free xy|200 free xy;;;1
zhugejin;제갈근;174;241;22;78;54;86;82;d;196 free wx|200 wu wx|228 wu jx;;dukmang
xusheng;서성;177;225;80;70;80;62;52;e;196 free wx|200 wu wx|207 wu wx|219 wu jy;;sujeon.susung
panzhang;반장;175;234;70;40;66;30;35;a;196 free jy|200 wu jy|207 wu yz|219 wu jx;;sujeon
zhuhuan;주환;177;238;78;66;85;46;50;c;196 free wx|200 wu wx|207 wu wx|219 wu jy|228 wu lu;;sujeon
kanze;감택;170;243;10;77;20;55;65;b;196 free kj|200 wu kj|207 wu wx|219 wu jy;;gangye
zhuran;주연;182;249;74;69;82;58;55;e;196 free wx|200 wu wx|207 wu wx|219 wu jy|228 wu jl;;susung.sujeon
lingtong;능통;189;217;87;50;70;68;40;a;200 wu wx|207 wu cs;205;sujeon
dingfeng;정봉;190;271;82;62;74;53;45;h;200 wu wx|219 wu lu|228 wu jy;210;sujeon.jangsu
guohuai;곽회;187;255;75;76;82;62;70;e;200 free jny|219 wei ca|228 wei ts;210;susung
caozhen;조진;185;231;79;56;80;66;55;g;200 wei xc|219 wei ca|228 wei ca;205;gima
yushe;유섭;160;190;50;15;35;25;15;a;190 ys wn
panfeng;반봉;155;190;60;15;35;25;15;a;184 han ye|190 yuan ye
mushun;목순;160;190;55;15;35;25;15;a;184 free jny|190 free jny
wuanguo;무안국;160;190;65;15;35;30;15;a;184 free bh|190 kr bh
lvgong;여공;160;200;51;50;50;25;25;a;190 lb xy|196 lb xy|200 lb xy;;gung
chensheng;진생;165;191;55;25;45;30;20;a;190 lb xy
zhanghu;장호;165;191;53;20;45;30;15;a;190 lb xy
wangfang;왕방;165;194;53;20;45;25;15;a;190 dz ca|194 lj ca
limeng;이몽;165;194;55;25;50;25;20;a;190 dz ca|194 lj ca
chezhou;차주;160;199;48;35;50;35;45;a;196 wei xc|200 wei xc
yuejiu;악취;165;197;55;20;50;25;20;a;190 ys wn|196 ys sc
lianggang;양강;165;197;50;25;50;25;20;a;190 ys wn|196 ys sc
chenji_ys;진기(원술 휘하);165;197;55;25;50;25;20;a;190 ys wn|196 ys sc
tianshi_py;전씨(복양 부호);150;200;5;57;10;40;45;b;184 free pu|190 free pu|196 free pu;;gangye
caorui;조예;205;239;25;75;60;65;75;b;228 wei ly;221
simashi;사마사;208;255;44;88;82;59;76;b;228 wei ly;226;ganpa
simazhao;사마소;211;265;42;88;76;58;82;b;228 wei ly;229;gangye
zhonghui;종회;225;264;42;92;80;38;70;b;228 wei ly;243;gangye.yamang
haozhao;학소;190;229;72;76;84;57;54;e;219 wei ca|228 wei ca;215;susung
wangshuang;왕쌍;190;228;86;32;64;44;22;a;219 wei ca|228 wei ca;215;ilgi
liushan;유선;207;271;20;27;25;66;40;h;219 shu cd|228 shu cd;223;jangsu
wangping;왕평;195;248;74;68;82;60;45;e;219 shu hz;;susung
feiyi;비의;195;253;25;82;45;85;90;d;228 shu cd;218;chise
jiangwan;장완;193;246;30;80;50;84;92;d;219 shu cd|228 shu cd;;chise
zhangyi;장익;195;264;60;55;70;50;50;c;219 shu cd|228 shu hz
jiangwei;강유;202;264;89;91;89;77;69;g;228 wei ts;218;gima.ganpa.chungjeol
menghuo;맹획;185;240;87;30;73;76;40;a;219 free jg;;yongmaeng
gongsunyuan;공손연;190;238;55;45;60;33;45;c;228 gsd yp;212;yamang
bocai;파재;150;184;62;35;60;45;20;a;184 hj xc;;yongmaeng
pengtuo;팽탈;150;184;57;25;45;35;15;a;184 hj rn;;yongmaeng
boji;복기;150;184;55;30;45;35;20;a;184 hj pu
zhangmancheng;장만성;145;184;67;40;60;55;20;a;184 hj wn;;yongmaeng
mayuanyi;마원의;145;185;40;62;50;60;45;b;184 hj ye;;gangye
zhangniujue;장우각;150;185;72;30;60;55;20;a;184 hj np;;yongmaeng
yudigen;우저근;155;205;65;25;50;35;15;a;184 hj sd|190 free sd|200 free sd
sunqing_hs;손경;158;215;55;30;50;35;20;a;184 hj sd|190 free sd|200 free ye|207 wei ye
wangdang;왕당;158;215;60;25;50;35;20;a;184 hj sd|190 free sd|200 free ye|207 wei ye
guotai;곽태;150;190;60;35;55;50;25;a;184 hj sd|188 free sd
lile;이락;155;197;62;20;45;20;10;a;184 hj sd|190 free hn|196 free hn;;yongmaeng
hucai;호재;155;197;60;20;45;20;10;a;184 hj sd|190 free hn|196 free hn
zhangrao;장요;155;196;60;25;55;45;15;a;184 hj bh|190 free bh|196 free bh
xuhe;서화;160;207;60;25;45;35;15;a;184 hj bh|190 free bh|200 free bh
simaju;사마구;160;207;55;25;45;30;15;a;184 hj py|190 free bh|200 free bh
caoxiu;조휴;174;228;70;60;76;65;55;g;190 wei cl|196 wei xc|200 wei xc|207 wei xc|219 wei ca|228 wei sc;;gima
caozhang;조창;189;223;93;35;76;55;30;a;207 wei ye|219 wei ca;;ilgi.gima
caozhi;조식;192;232;25;70;30;65;50;b;207 wei ye|219 wei ye|228 wei cl
caoshuang;조상;205;249;30;25;35;28;35;c;228 wei ly;;yamang
caoxi;조희;207;249;40;50;45;45;45;b;228 wei ly
heyan;하안;195;249;10;65;20;40;55;b;219 wei ye|228 wei ly
huanfan;환범;185;249;20;77;40;40;60;b;219 wei ye|228 wei ly;;ganpa
xiahoushang;하후상;185;225;60;65;76;60;55;c;207 wei xc|219 wei wn;;gongsung
xiahoumao;하후무;190;240;20;25;25;25;35;b;219 wei xc|228 wei ca
xiahouba;하후패;190;259;75;55;71;55;45;g;219 wei xc|228 wei ts;;gima
xiahouxuan;하후현;209;254;25;65;40;73;65;d;228 wei ly;;dukmang
wangji;왕기;190;261;45;82;81;65;70;b;219 free bh|228 wei bh;;gongsung.ganpa
zhugedan;제갈탄;195;258;50;60;72;65;60;e;219 wei ye|228 wei ly;;susung
guanqiujian;관구검;200;255;60;70;76;60;65;c;228 wei ly;;gongsung
wenqin;문흠;205;258;82;30;65;30;20;a;228 wei qi;;yongmaeng
wenyang;문앙;238;291;93;40;71;45;25;a;254 wei sc;;ilgi.gima
chentai;진태;200;260;50;77;82;70;70;e;219 wei ye|228 wei ly;;susung.ganpa
wangchang;왕창;190;259;45;70;70;65;78;d;219 wei ye|228 wei cl;;chise
wangling;왕릉;172;251;50;60;65;58;70;c;190 free sd|207 wei ly|219 wei ly|228 wei rn;;yamang
zhangji_yz;장기(옹주자사);165;223;25;80;60;75;88;d;190 free ca|196 free ca|200 wei ca|207 wei ca|219 wei ca;;chise
duji;두기;163;224;25;70;45;75;93;d;190 free ca|200 wei hn|207 wei hn|219 wei hn;;chise
jiakui;가규;174;228;40;70;70;72;88;d;190 free sd|200 free sd|207 wei hn|219 wei ye|228 wei rn;;chise.chungjeol
suze;소칙;165;223;45;65;70;67;70;f;190 free ca|207 wei ts|219 wei ww;;chungjeol
liangxi;양습;165;230;40;65;60;65;88;d;200 wei xc|207 wei jny|219 wei jny|228 wei jny;;chise
wenhui;온회;178;223;20;72;55;65;70;b;196 free jny|207 wei xc|219 wei sc;;ganpa
jiangji;장제(태위);188;249;20;89;55;55;65;b;207 wei sc|219 wei ye|228 wei ly;;ganpa.gangye
liufang;유방(중서감);175;250;10;77;25;35;65;b;200 free ji|207 wei ye|219 wei ye|228 wei ly;;gangye
sunzi;손자(중서령);175;251;10;77;30;35;65;b;200 free sd|207 wei ye|219 wei ye|228 wei ly;;gangye
gaorou;고유;174;263;25;60;40;70;88;d;196 yuan ye|200 yuan ye|207 wei ye|219 wei ye|228 wei ly;;chise
xinxianying;신헌영;191;269;5;87;10;65;60;b;219 wei ye|228 wei ly;;ganpa;1
guonvwang;곽여왕;184;235;5;72;10;40;45;b;219 wei ye|228 wei ly;;gangye;1
zhongyu;종육;200;263;20;70;35;50;65;b;219 wei ye|228 wei ly
wangsu;왕숙;195;256;5;65;15;55;70;b;219 wei ye|228 wei ly
xunyi;순의;205;274;10;65;25;45;73;d;228 wei ly;;chise
simafu;사마부;180;272;25;70;55;77;80;f;219 wei ye|228 wei ly;;chungjeol
simawang;사마망;205;271;40;65;72;55;55;e;228 wei ly;;susung
huzun;호준;190;256;60;45;65;45;45;c;219 wei xn|228 wei wn
hulie;호열;220;270;60;45;65;45;40;c;240 wei ly
sunli;손례;185;250;70;60;65;67;70;f;207 wei ye|219 wei ye|228 wei ly;;chungjeol
niujin;우금(후장군);180;238;82;30;65;50;30;a;207 wei xy|219 wei xn|228 wei wn;;yongmaeng
dailing;대릉;190;240;60;35;60;40;30;a;219 wei ca|228 wei ca
feiyao;비요;190;240;60;40;62;40;30;e;219 wei ca|228 wei ca;;susung
qinlang;진랑;198;245;45;40;50;45;35;c;219 wei ye|228 wei ly
qianzhao;견초;170;231;65;65;76;70;73;g;190 free np|196 yuan ye|200 yuan ye|207 wei ye|219 wei ji|228 wei jny;;gima.chise
yanrou;염유;175;235;55;55;66;75;55;g;193 free ji|200 wei ji|207 wei ji|219 wei ji|228 wei ji;;gima
zhaoyan;조엄;171;245;25;77;65;65;75;b;196 free xc|200 wei xc|207 wei xc|219 wei wn|228 wei ly;;ganpa
peiqian;배잠;180;244;25;70;50;65;83;d;200 free xy|207 free chs|219 wei jny|228 wei ly;;chise
weiji;위기;155;229;10;65;25;55;83;d;190 free hn|200 wei ca|207 wei xc|219 wei ye|228 wei ly;;chise
luyu_wei;노육;183;257;10;65;25;70;83;d;200 free ji|207 wei ye|219 wei ye|228 wei ly;;chise
fujia;부하;209;255;15;82;45;45;60;b;228 wei ly;;ganpa
yangfu;양부;172;240;45;70;65;72;75;f;190 free ts|207 md ts|219 wei ww|228 wei ly;;chungjeol
wangyi_f;왕이;180;230;50;65;45;57;40;f;207 free ts|219 wei ts|228 wei ts;;chungjeol;1
dengzhong;등충;228;264;72;45;65;40;30;a;246 wei ts;;yongmaeng
yanghu;양호;221;278;40;80;85;98;88;d;240 wei ly;;dukmang.chise
duyu;두예;222;285;10;92;86;60;80;b;240 wei ly;;gongsung.ganpa
weiguan;위관;220;291;15;82;45;45;70;b;238 wei ly;;ganpa
wangjun_jin;왕준;206;286;45;65;81;60;70;c;228 free hn;;sujeon
shibao;석포;200;273;45;65;70;50;65;c;219 free ye|228 wei ly
zhangte;장특;210;270;40;67;67;50;40;e;228 wei sc;;susung.gangye
zhoutai_wei;주태(신성태수);205;261;45;60;65;50;55;c;228 wei wn
wangjing;왕경;210;260;25;45;35;67;65;f;228 wei ly;;chungjeol
liufu;유복;160;208;25;75;62;85;93;d;190 free sc|196 free sc|200 wei sc;;chise.susung
shentan;신탐;170;240;40;45;50;40;45;c;200 free sy|207 zl sy|219 shu sy|228 wei wn
shenyi_sy;신의;175;235;45;47;50;30;35;b;200 free sy|207 zl sy|219 shu sy|228 wei sy;;gangye
liufeng;유봉;191;220;82;30;65;40;30;a;207 shu xn|219 shu sy;;yongmaeng
chendao;진도;170;230;75;45;75;67;45;f;196 shu xb|200 shu rn|207 shu xn|219 shu cd|228 shu ya;;chungjeol
chenzhen;진진;175;235;15;60;25;65;65;d;196 shu xb|200 shu rn|207 shu xn|219 shu cd|228 shu cd
dengzhi;등지;178;251;40;75;65;77;65;f;207 free cd|219 shu cd|228 shu hz;;chungjeol
yangyi_shu;양의;190;235;15;75;55;23;83;d;207 free xy|219 shu cd|228 shu hz;;yamang.chise
xiangchong;상총;190;240;45;55;67;70;55;e;207 free xy|219 shu cd|228 shu cd;;susung
xianglang;상랑;167;247;10;65;30;70;70;d;200 lb jl|207 lb jl|219 shu jz|228 shu hz
guoyouzhi;곽유지;190;235;5;60;15;60;65;b;219 shu cd|228 shu cd
donghe;동화;160;221;20;60;35;80;88;d;190 lz jz|196 lz cd|200 lz cd|207 lz jg|219 shu cd;;chise
dongyun;동윤;197;246;15;70;30;77;88;d;219 shu cd|228 shu cd;;chise.chungjeol
wuban;오반;180;240;65;40;65;65;35;a;207 lz cd|219 shu cd|228 shu hz
gaoxiang;고상;185;240;60;40;60;45;30;a;219 shu hz|228 shu hz
mazhong_shu;마충(안남장군);190;249;55;60;70;88;73;d;219 shu cd|228 shu jg;;chise.dukmang
zhangni;장억;195;254;77;65;75;83;60;a;219 shu zt|228 shu cd;;yongmaeng.dukmang
lihui;이회;175;231;40;77;70;65;65;b;200 free jg|207 lz jg|219 shu jg|228 shu jg;;gangye
lvkai_shu;여개;185;225;25;60;57;72;65;f;219 shu jg;;chungjeol.susung
yongkai;옹개;175;225;45;45;50;48;35;c;207 free jg|219 free jg;;yamang
gaoding;고정;180;225;60;25;50;45;20;a;207 free jg|219 free jg
huojun;곽준;178;217;55;60;77;72;50;e;207 lb jl|212 shu zt;;susung.chungjeol
huoyi;곽익;205;271;55;55;70;72;60;f;219 shu cd|228 shu cd;;chungjeol
huanghao;황호;210;264;5;47;5;3;15;b;228 shu cd;;gangye.yamang
liuchen;유심;235;263;45;45;45;77;45;f;251 shu cd;;chungjeol
zhugezhan;제갈첨;227;263;40;60;50;72;60;f;243 shu cd;;chungjeol
zhugejun;제갈균;185;235;15;55;25;55;60;b;207 free xy|219 shu cd|228 shu cd
zhaotong;조통;200;250;55;40;55;55;40;a;219 shu cd|228 shu cd
zhaoguang;조광;205;263;65;40;60;57;35;f;228 shu hz;;chungjeol
huji_shu;호제;195;256;40;55;60;60;65;c;219 shu cd|228 shu hz
yanyu_shu;염우;205;263;40;45;55;30;50;c;228 shu cd
zongyu;종예;190;264;30;60;55;65;60;d;219 shu jz|228 shu hz
luoxian;나헌;218;270;45;60;77;72;55;e;234 shu cd;;susung.chungjeol
qiaozhou;초주;199;270;5;70;10;50;65;b;228 shu cd
qinmi;진밀;160;226;5;75;10;60;60;b;196 free zt|207 free zt|219 shu cd
xujing;허정;150;222;5;55;10;73;60;d;190 free kj|196 sx jzh|200 lz cd|207 lz cd|219 shu cd;;dukmang
liuba;유파;186;222;5;75;20;45;88;d;207 free ll|219 shu cd;;chise
fuxi;풍습;180;222;55;25;55;40;25;a;219 shu jz
zhangnan_shu;장남;180;222;60;30;55;40;25;a;219 shu ya
furong;부융;180;222;65;35;55;62;30;f;219 shu ya;;chungjeol
fuqian;부첨;220;263;70;40;65;62;35;f;236 shu hz;;chungjeol
shamoke;사마가;175;222;77;20;55;50;15;a;207 free wl|219 shu wl;;yongmaeng
luji;육적;187;219;5;65;20;70;60;d;200 wu wx|207 wu wx|219 wu gy
bushi;보즐;177;247;40;70;75;75;78;d;200 wu wx|207 wu wx|219 wu gy|228 wu jx;;chise
zhugeke;제갈각;203;253;35;82;60;38;55;b;219 wu jx|228 wu jy;;ganpa.yamang
quancong;전종;198;249;55;65;71;70;60;c;219 wu kj|228 wu kj;;sujeon
lvdai;여대;161;256;55;65;75;70;78;d;200 wu wx|207 wu wx|219 wu chs|228 wu jzh;;chise.jangsu
heqi;하제;172;227;72;55;76;55;40;a;196 wu kj|200 wu kj|207 wu kj|219 wu yz;;yongmaeng.sujeon
songqian;송겸;165;222;65;25;55;40;20;a;196 wu wx|200 wu wx|207 wu jy|219 wu jy
panjun;반준;175;239;30;72;70;70;83;d;200 lb jl|207 lb jl|219 shu jl|228 wu wl;;chise.ganpa
yanjun;엄준;168;245;5;55;15;70;65;d;200 wu jy|207 wu jy|219 wu jy|228 wu jy
xuezong;설종;180;243;10;65;30;55;70;b;200 sx jzh|207 sx jzh|219 wu jzh|228 wu jzh
hucong;호종;183;243;20;72;50;50;65;b;200 wu kj|207 wu kj|219 wu jy|228 wu jy;;ganpa
shiyi_wu;시의;165;245;10;65;30;72;70;f;196 free kj|200 wu jy|207 wu jy|219 wu jy|228 wu jy;;chungjeol
zhangcheng;장승;178;244;35;65;60;70;65;d;207 wu cs|219 wu cs|228 wu jx
gutan;고담;205;246;5;65;20;50;78;d;228 wu jy;;chise
sunhuan;손환;197;222;67;50;70;65;35;a;219 wu jy;;yongmaeng
sunshao_wu;손소;188;241;65;55;77;70;50;e;207 wu jy|219 wu jy|228 wu jy;;susung
sunjiao;손교;180;219;55;55;70;70;50;c;207 wu wx|219 wu jx
sunyu_wu;손유;177;215;50;60;70;78;55;d;200 wu wx|207 wu wx;;dukmang
sunyi;손익;184;204;72;25;55;40;25;a;200 wu wx;;yongmaeng
xushi;서씨;186;240;15;72;25;62;45;f;200 wu wx|207 wu wx|219 wu wx|228 wu wx;;chungjeol.gangye;1
sundeng;손등;209;241;25;60;40;93;78;d;228 wu jy;;dukmang.chise
sunhe_wu;손화;224;253;20;55;30;60;55;d;240 wu jy
sunjun;손준;219;256;60;45;45;13;25;a;236 wu jy;;yamang
sunchen;손침;231;258;50;30;35;8;20;a;247 wu jy;;yamang
sunluban;손노반;210;258;5;62;10;13;25;b;228 wu jy;;gangye.yamang;1
bulianshi;보연사;190;238;5;45;10;78;45;d;207 wu jy|219 wu jy|228 wu jy;;dukmang;1
liuzan;유찬;183;255;77;35;65;55;25;a;207 wu kj|219 wu kj|228 wu jy;;yongmaeng
lvju;여거;205;256;65;50;65;55;45;a;228 wu wx
zhuyi_wu;주이;205;257;65;55;65;45;35;a;228 wu lu
zhoufang;주방;185;240;25;87;60;65;65;b;219 wu yz|228 wu yz;;gangye
zhonglimu;종리목;195;257;45;60;70;88;55;d;219 wu kj|228 wu nh;;dukmang
lukang;육항;226;274;50;87;92;80;70;e;242 wu jl;;susung.ganpa
lukai;육개;198;269;30;65;65;77;78;d;219 wu kj|228 wu kj;;chise.chungjeol
wucan;오찬;185;245;20;65;45;70;70;d;207 wu wx|219 wu wx|228 wu kj
luotong;낙통;193;228;40;65;60;80;73;d;219 wu wx|228 wu jx;;chise
zhuzhi;주치;156;224;45;50;65;75;73;d;190 wu chs|196 wu wx|200 wu wx|207 wu wx|219 wu wx;;chise
mazhong_wu;마충(반장의 사마);185;225;60;30;50;30;20;a;207 wu jy|219 wu jx
liuji_wu;유기(유요의 아들);185;233;20;55;35;78;65;d;207 wu wx|219 wu jy|228 wu jy;;dukmang
weizhao;위소;204;273;5;65;10;60;60;b;228 wu jy
gongsungong;공손공;180;238;20;40;35;45;50;d;207 gsd yp|219 gsd yp|228 gsd yp
beiyan;비연;195;238;55;30;55;40;30;a;219 gsd yp|228 gsd yp
yangzuo;양조;195;238;50;30;55;40;30;c;219 gsd yp|228 gsd yp`;
const TKR = {"a":"맹장","b":"지장","c":"명장","d":"인덕","e":"강철","f":"충의","g":"기병","h":"장수"};
const PEOPLE_DEF = [], JEONG = {}, TRAITS2 = {}, FEMALE = [], NAMED_IDS = new Set();
for (const ln of P_RAW.split('\n')){ const [id, n, b, d, m, i, l, c, g, t, car, ap, t2, fe] = ln.split(';'); const row = [id, n, +b, +d, +m, +i, +l, +c, TKR[t], car]; if (ap) row.push(+ap); PEOPLE_DEF.push(row); JEONG[id] = +g; TRAITS2[id] = t2 ? t2.split('.') : []; if (fe) FEMALE.push(id); NAMED_IDS.add(id); }
const EQUIP0 = {"wangyun":{"weapon":"qixing","horse":null,"book":null},"zhangjiao":{"weapon":null,"horse":null,"book":"taiping"},"dongzhuo":{"weapon":null,"horse":"chitu","book":null},"lvbu":{"weapon":"fangtian","horse":null,"book":null},"cao":{"weapon":"yitian","horse":null,"book":null},"xiahouen":{"weapon":"qinggang","horse":null,"book":null},"dianwei":{"weapon":"shuangtieji","horse":null,"book":null},"liubei":{"weapon":"shuanggu","horse":null,"book":null},"guanyu":{"weapon":"qinglong","horse":null,"book":null},"zhangfei":{"weapon":"zhangba","horse":null,"book":null},"sunjian":{"weapon":"guding","horse":null,"book":null},"chengpu":{"weapon":"tieji","horse":null,"book":null},"huanggai":{"weapon":"tiebian","horse":null,"book":null}};
const LOOK2 = {"zhangjiao":"a,band,#d9a520,long,#e8e8e8,calm,robe","zhangbao_hj":"b,band,#d9a520,full,,sharp,","zhangliang_hj":"d,band,#d9a520,wild,,round,thick","chengyuanzhi":"d,band,#d9a520,wild,,round,","dengmao":"b,band,#d9a520,full,,round,","hanzhong":"b,band,#d9a520,mustache,,sharp,","sunzhong":"d,band,#d9a520,full,,round,","zhaohong":"b,band,#d9a520,stub,,sharp,","guanhai":"d,band,#d9a520,wild,,round,thick","heyi":"b,band,#d9a520,full,,round,","huangshao":"d,band,#d9a520,stub,,round,","heman":"d,band,#d9a520,wild,,round,fat","peiyuanshao":"b,band,#d9a520,full,,round,","zhoucang":"d,band,#3a3a3a,wild,,round,thick","liaohua":"a,helmet,#7a7a7a,mustache,,sharp,","zhangyan":"b,band,#3a3a3a,full,,sharp,","liubi":"b,band,#7a6a3a,full,,round,","gongdu":"d,band,#7a6a3a,stub,,round,","hejin":"a,cap,#2b2b2b,full,,round,fat noble","zhangrang":"e,cap,#4a3a5a,none,,sharp,noble","lushi":"a,scholar,#d8d2c0,long,#bdbdbd,calm,","huangfusong":"b,helmet,#8a8a9a,long,#e8e8e8,sharp,","zhujun":"b,helmet,#7a6a5a,full,,sharp,","wangyun":"a,cap,#2b2b2b,long,#e8e8e8,calm,noble","caiyong":"a,scholar,#d8d2c0,long,#d0d0d0,calm,","dongcheng":"a,cap,#2b2b2b,full,,calm,noble","yangbiao":"a,cap,#2b2b2b,long,#d9d9d9,calm,noble","dingyuan":"b,helmet,#666666,full,,sharp,","liuyu":"a,cap,#2b2b2b,long,#e8e8e8,calm,noble","zhongyao":"a,cap,#2b2b2b,goatee,,calm,","xiandi":"e,crown,#c9a227,none,,calm,noble","lisu":"a,cap,#2b2b2b,mustache,,sharp,","huzhen":"d,helmet,#555555,full,,round,","niufu":"d,helmet,#555555,full,,round,","zhangji":"b,helmet,#666666,mustache,,sharp,","fanchou":"d,helmet,#555555,wild,,round,","xurong":"b,helmet,#6a6a6a,mustache,,sharp,","zangba":"b,helmet,#555555,full,,sharp,thick","haomeng":"d,helmet,#555555,stub,,round,","caoxing":"b,helmet,#666666,mustache,,sharp,","chenglian":"b,helmet,#666666,stub,,sharp,","weixu":"d,helmet,#5a5a5a,full,,round,","songxian":"b,helmet,#6a6a6a,mustache,,round,","houcheng":"b,helmet,#6a6a6a,goatee,,sharp,","chenggui":"a,cap,#2b2b2b,long,#e8e8e8,sharp,","chendeng":"a,cap,#2b2b2b,mustache,,sharp,","huchenger":"d,band,#555555,wild,,round,thick","yangfeng":"b,helmet,#666666,full,,round,","hanxian":"d,helmet,#555555,full,,round,","caochun":"a,helmet,#6a7a8a,mustache,,sharp,","caoang":"e,helmet,#7a8a9a,none,,calm,","xiahouen":"e,helmet,#7a8a9a,none,,round,","yuejin":"b,helmet,#555555,mustache,,sharp,","yujin":"b,helmet,#666666,full,,sharp,","lidian":"a,helmet,#6a6a6a,goatee,,calm,","xunyou":"a,cap,#2b2b2b,goatee,,calm,","chengyu":"b,cap,#2b2b2b,long,#d0d0d0,sharp,","liuye":"a,cap,#2b2b2b,mustache,,calm,","manchong":"a,cap,#2b2b2b,full,,sharp,","xuyou":"a,cap,#2b2b2b,goatee,,sharp,","maojie":"a,cap,#2b2b2b,goatee,,calm,","dongzhao":"a,cap,#2b2b2b,mustache,,sharp,","huaxin":"a,cap,#2b2b2b,goatee,,calm,","wanglang":"a,cap,#2b2b2b,long,#d0d0d0,calm,","chenqun":"a,cap,#2b2b2b,goatee,,calm,","mizhu":"a,cap,#2b2b2b,goatee,,calm,noble","sunqian":"a,cap,#2b2b2b,mustache,,calm,","jianyong":"a,cap,#2b2b2b,stub,,round,","mifang":"a,helmet,#6a6a6a,mustache,,round,","gaolan":"b,helmet,#666666,full,,sharp,","quyi":"b,helmet,#7a6a5a,full,,sharp,","chunyuqiong":"d,helmet,#555555,full,,round,fat","guotu":"a,cap,#2b2b2b,goatee,,sharp,","fengji":"a,cap,#2b2b2b,mustache,,sharp,","chenlin":"a,scholar,#d8d2c0,mustache,,calm,","xinpi":"a,cap,#2b2b2b,goatee,,calm,","gaogan":"a,helmet,#7a7a7a,mustache,,sharp,","yuanxi":"a,cap,#2b2b2b,none,,calm,","zhangxun":"b,helmet,#666666,mustache,,sharp,","leibo":"d,helmet,#555555,full,,round,","chenlan":"b,helmet,#555555,full,,round,","yanxiang":"a,cap,#2b2b2b,long,#d0d0d0,calm,","chenwu":"d,helmet,#555555,full,,round,","dongxi":"b,helmet,#666666,full,,sharp,","jiangqin":"b,helmet,#666666,mustache,,sharp,","wujing":"a,helmet,#6a6a6a,full,,calm,","zhanghong":"a,cap,#2b2b2b,long,#e0e0e0,calm,","guyong":"a,cap,#2b2b2b,goatee,,calm,","yufan":"a,cap,#2b2b2b,mustache,,sharp,","lvfan":"a,cap,#2b2b2b,goatee,,sharp,","lingcao":"b,band,#a8382a,full,,sharp,","sunjing":"a,helmet,#7a6a5a,mustache,,calm,","qiaoguo":"a,cap,#2b2b2b,long,#f0f0f0,calm,noble","liuyao":"a,cap,#2b2b2b,goatee,,calm,noble","zerong":"d,band,#555555,stub,,sharp,","yanbaihu":"d,band,#555555,full,,round,thick","yanyu":"d,band,#555555,stub,,round,","huatuo":"b,scholar,#d8d2c0,long,#e8e8e8,calm,","yuji":"a,scholar,#e9e4d4,long,#f0f0f0,closed,","simahui":"a,scholar,#e9e4d4,long,#e0e0e0,calm,fan","xushao":"a,cap,#2b2b2b,long,#d0d0d0,sharp,","simalang":"a,cap,#2b2b2b,goatee,,calm,","baoxin":"a,helmet,#6a6a6a,goatee,,calm,","zhangmiao":"a,cap,#2b2b2b,goatee,,calm,","zhangyang":"b,helmet,#666666,full,,round,","kuailiang":"a,cap,#2b2b2b,goatee,,calm,","wangwei":"a,cap,#2b2b2b,mustache,,calm,","fushou":"e,none,,none,,calm,crownF","dongguiren":"e,none,,none,,calm,crownF","bianshi":"a,none,,none,,calm,crownF","zhenshi":"e,none,,none,,calm,crownF","wushi":"a,none,,none,,calm,crownF","daqiao":"e,none,,none,,calm,twin","xiaoqiao":"e,none,,none,,calm,twin","lvbudaughter":"a,none,,none,,sharp,twin","diaochan":"e,none,,none,,calm,","caiyan":"e,none,,none,,calm,","sunfuren":"a,none,,none,,sharp,twin"};
// 무기 종류(검 제외), 이름 있는 장비 [이름, 슬롯, {능력 보너스}]
const WPN = {"hejin":"do","huangfusong":"mo","zhujun":"do","dingyuan":"mo","zhangliang_hj":"mo","chengyuanzhi":"do","dengmao":"mo","hanzhong":"do","sunzhong":"mo","zhaohong":"do","peiyuanshao":"mo","zhoucang":"do","liaohua":"mo","liubi":"do","gongdu":"do","guanhai":"do","heyi":"do","huangshao":"do","heman":"do","zhangyan":"mo","huaxiong":"do","lijue":"mo","guosi":"mo","zhangji":"mo","fanchou":"do","xurong":"mo","huzhen":"mo","niufu":"do","lvbu":"geuk","gaoshun":"mo","zhangliao":"do","zangba":"do","haomeng":"mo","caoxing":"mo","chenglian":"mo","weixu":"do","songxian":"mo","houcheng":"do","lvbudaughter":"geuk","zhangxiu":"mo","huchenger":"do","yangfeng":"mo","hanxian":"do","xuhuang":"do","xiahoudun":"mo","xiahouyuan":"do","caoren":"do","caohong":"do","caochun":"mo","yuejin":"mo","lidian":"mo","dianwei":"geuk","xuchu":"do","yujin":"do","lvqian":"mo","kongxiu":"do","mengtan":"do","bianxi":"pyeon","qinqi":"do","caiyang":"do","wangzhong":"do","liudai_cao":"mo","guanyu":"do","zhangfei":"mo","zhaoyun":"mo","mifang":"mo","guanping":"do","gongsunzan":"mo","gongsunyue":"mo","gongsunxu":"mo","yangang_gs":"mo","tiankai":"mo","tianyu":"mo","xianyufu":"mo","caobao":"mo","zhangkai":"do","sunguan":"mo","yuantan":"mo","yuanxi":"mo","yuanshang":"mo","gaogan":"mo","yanliang":"do","wenchou":"mo","zhanghe":"mo","gaolan":"do","quyi":"mo","chunyuqiong":"do","hanmeng":"mo","jiangyiqu":"do","jiling":"mo","zhangxun":"mo","leibo":"mo","chenlan":"mo","lifeng":"mo","liuxun":"mo","qiaorui":"mo","sunjian":"do","sunce":"mo","sunjing":"mo","sunben":"mo","wujing":"mo","chengpu":"mo","huanggai":"pyeon","hantang":"do","zumao":"do","zhoutai":"do","jiangqin":"mo","chenwu":"mo","dongxi":"do","lingcao":"do","taishici":"geuk","lumeng":"do","zerong":"do","xueli":"mo","yumi":"mo","zhangying":"mo","fanneng":"mo","yanbaihu":"do","yanyu":"do","caimao":"mo","zhangyun":"mo","huangzu":"gung","wenpin":"do","ganning":"do","zhangren":"mo","yanyan":"do","lengbao":"do","dengxian":"mo","wuyi":"mo","liyan":"do","mengda":"do","zhangwei":"do","yangang":"do","yangren":"mo","mateng":"mo","hansui":"mo","machao":"mo","madai":"do","pangde":"do","maxiu":"mo","matie":"mo","yanxing":"mo","chengyi":"mo","baoxin":"mo","baozhong":"mo","fangyue":"mo","zhangchao":"mo","zhangyang":"mo","mugu":"mo","yangchou":"do","suigu":"do","gongsundu":"mo","gongsunkang":"mo","wuzilan":"mo","huangzhong":"do","weiyan":"do","guanxing":"do","zhangbao":"mo","dengai":"mo","xusheng":"do","panzhang":"do","zhuhuan":"mo","zhuran":"mo","lingtong":"do","dingfeng":"do","guohuai":"mo","caozhen":"mo","yushe":"mo","panfeng":"pyeon","mushun":"mo","wuanguo":"pyeon","lvgong":"gung","chensheng":"mo","zhanghu":"do","wangfang":"mo","limeng":"mo","chezhou":"do","yuejiu":"mo","lianggang":"mo","chenji_ys":"mo","haozhao":"mo","wangshuang":"pyeon","wangping":"mo","zhangyi":"mo","jiangwei":"mo","menghuo":"do","gongsunyuan":"mo","bocai":"do","pengtuo":"do","boji":"do","zhangmancheng":"do","zhangniujue":"pyeon","yudigen":"do","sunqing_hs":"do","wangdang":"mo","guotai":"do","lile":"do","hucai":"do","zhangrao":"do","xuhe":"do","simaju":"do","caoxiu":"mo","caozhang":"gung","xiahoushang":"mo","xiahouba":"mo","guanqiujian":"mo","wenqin":"mo","wenyang":"mo","huzun":"mo","hulie":"mo","sunli":"do","niujin":"do","dailing":"mo","feiyao":"mo","qianzhao":"mo","yanrou":"gung","wangyi_f":"gung","dengzhong":"mo","wangjun_jin":"do","shibao":"do","zhangte":"mo","shentan":"do","shenyi_sy":"do","liufeng":"mo","chendao":"mo","xiangchong":"mo","wuban":"mo","gaoxiang":"mo","mazhong_shu":"mo","zhangni":"mo","yongkai":"do","gaoding":"do","huojun":"mo","huoyi":"mo","zhaotong":"mo","zhaoguang":"mo","yanyu_shu":"do","luoxian":"mo","fuxi":"mo","zhangnan_shu":"mo","furong":"mo","fuqian":"mo","shamoke":"gung","bushi":"mo","quancong":"mo","lvdai":"mo","heqi":"geuk","songqian":"geuk","sunhuan":"mo","sunshao_wu":"mo","sunjiao":"mo","sunyu_wu":"mo","sunyi":"mo","liuzan":"mo","lvju":"mo","zhuyi_wu":"mo","zhonglimu":"mo","mazhong_wu":"do","beiyan":"mo","yangzuo":"mo"};
const GEAR = {"qinglong":["청룡언월도","weapon",{"mu":2}],"zhangba":["장팔사모","weapon",{"mu":2}],"shuanggu":["쌍고검","weapon",{"mu":1,"in":1}],"fangtian":["방천화극","weapon",{"mu":2}],"qixing":["칠성보도","weapon",{"mu":1,"ji":1}],"guding":["고정도","weapon",{"mu":2}],"tieji":["철척사모","weapon",{"mu":1}],"tiebian":["철편","weapon",{"mu":1}],"shuangtieji":["쌍철극","weapon",{"mu":2}],"yitian":["의천검","weapon",{"mu":1,"in":1}],"qinggang":["청홍검","weapon",{"mu":2}],"chitu":["적토마","horse",{"yong":2}],"jueying":["절영","horse",{"yong":1}],"yuxi":["전국옥새","book",{"in":3}],"taiping":["태평요술","book",{"ji":2,"in":2}],"sunzi":["손자병법","book",{"yong":2,"ji":1}],"wuzi":["오자병법","book",{"yong":1,"ji":1}],"liutao":["육도","book",{"ji":2}],"sanlue":["삼략","book",{"yong":1,"jeong":1}]};
// 그림 초상화가 있는 인물 (portraits/<id>.webp)
const PORTRAITS = ["baoxin","baozhong","beiyan","bianshi","bianxi","bocai","boji","bulianshi","bushi","caimao","caiyan","caiyang","caiyong","cao","caoang","caoanmin","caobao","caochun","caohong","caopi","caoren","caorui","caoshuang","caoxi","caoxing","caoxiu","caozhang","caozhen","caozhi","chendao","chendeng","chenggui","chenglian","chengong","chengpu","chengyi","chengyu","chengyuanzhi","chenji_ys","chenlan","chenlin","chenqun","chensheng","chentai","chenwu","chenzhen","chezhou","chongji","chunyuqiong","dailing","daqiao","dengai","dengmao","dengxian","dengzhi","dengzhong","dianwei","diaochan","dingfeng","dingshi","dingyuan","dongcheng","dongguiren","donghe","dongmin","dongxi","dongyun","dongzhao","dongzhuo","duji","duyu","face01","face02","face03","face04","face05","face06","face07","face08","face09","face10","face11","face12","face13","face14","face15","face16","fanchou","fangyue","fanneng","fazheng","feiyao","feiyi","fengji","fujia","fuqian","furong","fushou","fuxi","ganning","ganshi","gaoding","gaogan","gaolan","gaorou","gaoshun","gaoxiang","geng_wu","gongdu","gongsundu","gongsungong","gongsunkang","gongsunxu","gongsunyuan","gongsunyue","gongsunzan","guanhai","guanjing","guanping","guanqiujian","guanxing","guanyu","guohuai","guojia","guonvwang","guosi","guotai","guotu","guoyouzhi","gutan","guyong","hanfu","hanfu_ly","hanmeng","hansui","hantang","hanxian","hanyin","hanzhong","haomeng","haozhao","hejin","heman","heqi","heyan","heyi","houcheng","huanfan","huangfusong","huanggai","huanghao","huangquan","huangshao","huangshi_zg","huangzhong","huangzu","huatuo","huaxin","huaxiong","hucai","huchenger","hucong","huji_shu","hulie","huojun","huoyi","huzhen","huzun","jiakui","jiangji","jiangqin","jiangwan","jiangwei","jiangyiqu","jianyong","jiaxu","jiling","jiping","jushou","k_caofang","k_gongsunfan","k_hemiao","k_hexian","k_lili","k_liuxun","k_macheng","k_shihui","k_shiyi","k_sunliang","k_taoshang","k_taoying","k_yuanyao","k_zhangfang","k_zhangfu","k_zhangquan","kanze","kid01","kid02","kid03","kid04","kid05","kid06","kid07","kid08","kid09","kid10","kid11","kid12","kid13","kid14","kid15","kid16","kid17","kid18","kid19","kid20","kid21","kid22","kid23","kid24","kongrong","kongxiu","kongzhou","kuailiang","kuaiyue","leibo","lengbao","lianggang","liangxi","liaohua","lidian","lifeng","lihui","lijue","lile","limeng","lingcao","lingtong","liru","lisu","liuba","liubei","liubi","liubiao","liuchen","liucong","liudai_cao","liudai_yan","liufan","liufang","liufeng","liufu","liuji_wu","liuqi","liushan","liuxun","liuyan","liuyao","liuye","liuyu","liuyu_son","liuzan","liuzhang","liyan","luji","lukai","lukang","lumeng","luotong","luoxian","lushi","lusu","luxun","luyu_wei","lvbu","lvbudaughter","lvdai","lvfan","lvgong","lvju","lvkai_shu","lvqian","machao","madai","maliang","manchong","maojie","masu","mateng","matie","maxiu","mayuanyi","mazhong_shu","mazhong_wu","mengda","menghuo","mengtan","mifang","mishi","mizhu","mugu","mushun","niufu","niujin","panfeng","pangde","pangtong","panjun","panzhang","peiqian","peiyuanshao","pengtuo","qianzhao","qiaoguo","qiaomao","qiaorui","qiaozhou","qinlang","qinmi","qinqi","quancong","quyi","renjun","shamoke","shenpei","shentan","shenyi_sy","shibao","shixie","shiyi_wu","simafu","simahui","simaju","simalang","simashi","simawang","simayi","simazhao","songqian","songxian","suigu","sunben","sunce","sunchen","sundeng","sunfuren","sunguan","sunhe_wu","sunhuan","sunjian","sunjiao","sunjing","sunjun","sunli","sunluban","sunqian","sunqing_hs","sunquan","sunshao_wu","sunyi","sunyu_wu","sunzhong","sunzi","suze","taishici","taoqian","tb_agui","tb_beigong","tb_feizhan","tb_gaoding","tb_huchuquan","tb_louban","tb_midang","tb_panlin","tb_qiuliju","tb_qubei","tb_tadun","tb_yufuluo","tb_zulang","tianfeng","tiankai","tianshi_py","tianyu","wangchang","wangdang","wangfang","wangji","wangjing","wangjun_jin","wangkuang","wanglang","wanglei","wangling","wangping","wangshuang","wangsu","wangwei","wangyi_f","wangyun","wangzhi","wangzhong","wangzifu","weiguan","weiji","weixu","weiyan","weizhao","wenchou","wenhui","wenpin","wenqin","wenyang","wuanguo","wuban","wucan","wujing","wushi","wushi_han","wuyi","wuzilan","xiahouba","xiahoudun","xiahouen","xiahoumao","xiahoushang","xiahouxuan","xiahouyuan","xiandi","xiangchong","xianglang","xianyufu","xiaoqiao","xinpi","xinping","xinxianying","xuchu","xueli","xuezong","xugong","xuhe","xuhuang","xujing","xunyi","xunyou","xunyu","xurong","xushao","xusheng","xushi","xushu","xuyou","ya01","ya02","ya03","ya04","ya05","ya06","ya07","ya08","ya09","ya10","ya11","ya12","ya13","ya14","ya15","ya16","ya17","ya18","ya19","ya20","ya21","ya22","ya23","ya24","yanbaihu","yangang","yangang_gs","yangbiao","yangchou","yangfeng","yangfu","yanghong","yanghu","yangren","yangsong","yangyi_shu","yangzuo","yanjun","yanliang","yanpu","yanrou","yanshi","yanxiang","yanxing","yanyan","yanyu","yanyu_shu","yiji","yongkai","yuanshang","yuanshao","yuanshu","yuantan","yuanxi","yuanyi","yudigen","yuejin","yuejiu","yufan","yuji","yujin","yumi","yushe","zangba","zanghong","zaozhi","zerong","zhangbao","zhangbao_hj","zhangchao","zhangcheng","zhangfei","zhanghe","zhanghong","zhanghu","zhangji","zhangji_yz","zhangjiao","zhangkai","zhangliang_hj","zhangliao","zhanglu","zhangmancheng","zhangmiao","zhangnan_shu","zhangni","zhangniujue","zhangrang","zhangrao","zhangren","zhangsong","zhangte","zhangwei","zhangxiu","zhangxun","zhangyan","zhangyang","zhangyi","zhangying","zhangyun","zhangzhao","zhaoguang","zhaohong","zhaotong","zhaoyan","zhaoyun","zhenshi","zhonghui","zhonglimu","zhongyao","zhongyu","zhoucang","zhoufang","zhoutai","zhoutai_wei","zhouyu","zhugedan","zhugejin","zhugejun","zhugeke","zhugeliang","zhugezhan","zhuhuan","zhujun","zhuran","zhuyi_wu","zhuzhi","zongyu","zoushi","zumao"];
const SCENES = ["b184_daxing","b190_hulao","b200_baima","b200_guandu","b208_changban","b208_chibi","b211_tongguan","b215_hefei","b219_dingjun","b219_fancheng","b220_maicheng","b222_yiling","b225_nanman","e192_lianhuan","e200_wuguan","e207_sangu","e208_huarong","e223_baidi","e234_wuzhang"];
const GICON = ["book","chitu","fangtian","guding","jueying","qinggang","qinglong","qixing","shuanggu","shuangtieji","taiping","tiebian","tieji","yitian","yuxi","zhangba"];
// 역사 사건(회귀자의 기억): [id, 연, 월, 이름, 성, 원작 결과, 관련 인물, 일기토, 대화 등장인물, 규모, a측 대표, b측 대표]
const HIST_EV = [["b184_daxing",184,3,"대흥산 전투","ji","장비가 등무를, 관우가 정원지를 베고 황건적 5만을 무너뜨린다.",["liubei","guanyu","zhangfei","chengyuanzhi","dengmao"],[["zhangfei","dengmao","장비 승리, 등무 전사"],["guanyu","chengyuanzhi","관우 승리, 정원지 전사"]],["liubei","zhangfei","guanyu"],"small","liubei","chengyuanzhi"],["b184_qingzhou",184,4,"청주 구원전","bh","유비가 관우·장비를 산 양쪽에 숨기고 거짓 퇴각해 황건적을 협공한다.",["liubei","guanyu","zhangfei"],[],[],"small","liubei",""],["b184_yingchuan",184,5,"영천 화공","xc","황건적이 풀숲에 진을 치자 황보숭과 주준이 바람을 타 불을 지른다. 퇴로에서 조조가 처음 등장해 적을 벤다.",["huangfusong","zhujun","cao","zhangliang_hj","zhangbao_hj"],[],[],"mid","huangfusong","zhangliang_hj"],["b184_guangzong",184,6,"광종 포위","ye","노식이 장각을 포위하지만 환관에게 뇌물을 주지 않아 모함으로 압송된다. 뒤이은 동탁은 패하고 유비 형제가 구한다.",["lushi","zhangjiao"],[],[],"mid","lushi","zhangjiao"],["b184_zhangbao_magic",184,8,"장보의 요술","ye","장보가 요술로 바람과 우레를 부르자, 유비가 짐승의 피로 요술을 깨뜨린다.",["liubei","guanyu","zhangfei","zhujun","zhangbao_hj"],[],[],"small","liubei","zhangbao_hj"],["b184_wancheng",184,10,"완성 탈환","wn","손견이 맨 먼저 성벽에 올라 조홍(조홍)을 베고, 한충과 손중도 전사한다.",["zhujun","liubei","sunjian","hanzhong","zhaohong","sunzhong"],[["sunjian","zhaohong","손견 승리"]],[],"mid","zhujun","hanzhong"],["e189_shichangshi",189,8,"십상시의 난","ly","하진이 십상시에게 살해되고, 원소·조조가 궁에 들어가 환관을 몰살한다. 동탁이 황제를 손에 넣는다.",[],[],["hejin","cao"],"event","",""],["e189_dingyuan",189,9,"여포의 배신","ly","이숙이 적토마와 황금으로 여포를 꾀어, 여포가 의부 정원을 죽이고 동탁의 수양아들이 된다.",[],[],["liru","lvbu"],"event","",""],["e190_qixing",190,1,"칠성보도 암살 미수","ly","조조가 왕윤의 칠성보도로 동탁을 찌르려다 들켜 칼을 바치는 척하고 달아난다. 도중에 여백사 일가를 죽인다.",[],[],["cao","dongzhuo"],"event","",""],["b190_sishui",190,2,"사수관 전투","ly","화웅이 포충·유섭·반봉을 베고 손견을 패주시켜 조무가 전사한다. 관우가 데운 술이 식기 전에 화웅을 벤다.",["sunjian","baozhong","guanyu","huaxiong","lisu","huzhen"],[["baozhong","huaxiong","포충 전사"],["yushe","huaxiong","유섭 전사"],["panfeng","huaxiong","반봉 전사"],["guanyu","huaxiong","관우 승리, 화웅 전사"]],["huaxiong","yuanshao","guanyu","cao"],"mid","sunjian","huaxiong"],["b190_hulao",190,3,"호뢰관 전투","ly","여포가 방열·목순을 베고 무안국의 팔을 자르며 공손찬을 쫓는다. 장비·관우·유비가 셋이서 여포와 싸워 물리친다.",["yuanshao","gongsunzan","liubei","guanyu","zhangfei","lvbu"],[["fangyue","lvbu","방열 전사"],["mushun","lvbu","목순 전사"],["wuanguo","lvbu","무안국 팔 잘림"],["gongsunzan","lvbu","공손찬 도주"],["zhangfei","lvbu","장비·관우·유비 협공, 여포 퇴각"]],["lvbu","zhangfei","guanyu","liubei"],"mid","yuanshao","lvbu"],["b190_xingyang",190,4,"형양 추격전","ly","장안으로 떠나는 동탁을 조조가 홀로 쫓다가 서영의 매복에 크게 진다. 조홍이 말을 내주어 조조가 산다.",["cao","xiahoudun","caohong","xurong"],[["xiahoudun","xurong","하후돈 승리, 서영 전사"]],[],"small","cao","xurong"],["e190_yuxi",190,4,"전국옥새","ly","불탄 낙양의 우물에서 손견이 전국옥새를 얻고 몰래 강동으로 돌아간다. 원소와 사이가 틀어진다.",[],[],["sunjian"],"event","",""],["b191_jieqiao",191,10,"반하 전투","py","문추에게 쫓기던 공손찬을 조운이 구하며 처음 등장한다. 국의가 엄강을 벤다. 유비가 와서 싸움을 멈춘다.",["yuanshao","wenchou","quyi","gongsunzan","yangang_gs","zhaoyun"],[["zhaoyun","wenchou","50~60합, 승부 없음"],["quyi","yangang_gs","국의 승리, 엄강 전사"]],[],"mid","yuanshao","gongsunzan"],["b191_xianshan",191,11,"현산 전투","xy","손견이 황조를 깨뜨리고 양양을 포위하지만, 괴량의 계책으로 여공이 현산에 매복해 손견이 돌과 화살에 맞아 전사한다.",["sunjian","sunce","chengpu","huanggai","hantang","huangzu","kuailiang","lvgong","chensheng","zhanghu"],[["hantang","zhanghu","한당 승리, 장호 전사"],["sunce","chensheng","손책이 활로 진생을 쏨"]],[],"mid","sunjian","huangzu"],["e192_lianhuan",192,4,"연환계","ca","왕윤이 초선을 이용해 동탁과 여포 사이를 갈라놓고, 여포가 동탁을 죽인다.",[],[],["wangyun","diaochan","lvbu","dongzhuo"],"event","",""],["b192_changan",192,6,"장안 함락","ca","가후의 권유로 이각·곽사가 장안을 공격한다. 여포는 패주하고 왕윤은 죽는다.",["lijue","guosi","zhangji","fanchou","lvbu","wangyun"],[],[],"mid","lijue","lvbu"],["b194_changping",194,3,"장평관 전투","ca","열일곱 살 마초가 왕방을 베고 이몽을 사로잡지만, 장안 내응이 들통나 서량군이 물러난다.",["mateng","hansui","machao","wangfang","limeng"],[["machao","wangfang","마초 승리, 왕방 전사"],["machao","limeng","마초가 이몽 생포"]],[],"small","mateng","wangfang"],["b194_xuzhou",194,4,"서주 침공","xp","도겸의 부하 장개가 조조의 아버지 조숭을 죽이자 조조가 서주를 친다. 유비가 구원 오고, 여포가 연주를 습격해 조조가 물러난다.",["cao","xiahoudun","yujin","dianwei","taoqian","caobao","liubei","guanyu","zhangfei"],[],["cao","taoqian"],"large","cao","taoqian"],["b194_beihai",194,5,"북해 구원","bh","포위된 공융을 위해 태사자가 홀로 포위를 뚫고 유비에게 구원을 청한다. 관우가 관해를 벤다.",["kongrong","taishici","liubei","guanyu","guanhai"],[["taishici","guanhai","포위 돌파"],["guanyu","guanhai","관우 승리, 관해 전사"]],[],"small","kongrong","guanhai"],["b194_puyang",194,8,"복양 전투","pu","진궁이 복양 부호 전씨를 시켜 거짓 내응을 약속한다. 성에 들어간 조조가 화공에 갇혀 크게 다치고 전위가 구해낸다.",["cao","dianwei","xiahoudun","yuejin","lidian","lvbu","chengong","gaoshun","zhangliao","zangba"],[["dianwei","lvbu","전위가 조조를 업고 탈출"]],["chengong","cao","dianwei"],"large","cao","lvbu"],["b195_dingtao",195,4,"정도 전투","pu","조조가 둑 뒤에 병사를 숨기고 부녀자를 내세워 여포를 꾀어낸 뒤 크게 이긴다. 여포는 연주를 잃고 유비에게 간다.",["cao","dianwei","xuchu","lvbu","chengong"],[],[],"mid","cao","lvbu"],["b195_xuchu",195,2,"허저 등용","rn","황건 잔당 하의·황소를 쫓던 중 조홍이 하만을 베고 이전이 황소를 사로잡는다. 하의를 붙잡은 허저와 전위가 겨루어 승부가 나지 않자 조조가 함정으로 허저를 잡아 등용한다.",["cao","dianwei","xuchu"],[["dianwei","xuchu","승부 없음"],["caohong","heman","조홍 승리, 하만 전사"]],[],"small","cao","xuchu"],["b195_shenting",195,6,"신정 일기토","jy","손책과 태사자가 신정에서 단둘이 맞붙어 서로 투구와 단극을 빼앗는다. 뒤에 손책이 태사자를 사로잡아 마음을 얻는다.",["sunce","chengpu","huanggai","hantang","taishici","liuyao"],[["sunce","taishici","백 합 넘게 승부 없음, 투구와 단극을 빼앗음"]],["taishici","sunce"],"small","sunce","taishici"],["b195_jiangdong",195,8,"강동 평정","wx","손책이 유요·착융·설례를 차례로 깨고, 엄백호와 왕랑을 몰아내 강동을 차지한다. 주태가 몸에 열두 군데 상처를 입고 손권을 구하고, 화타가 치료한다.",["sunce","zhouyu","zhoutai","jiangqin","chenwu","liuyao","zerong","xueli","yanbaihu","wanglang"],[["sunce","yanyu","손책 승리"]],[],"mid","sunce","liuyao"],["e195_xiandi_east",195,7,"헌제 동천","ly","이각·곽사가 서로 싸우는 틈에 양봉·한섬·동승이 헌제를 모시고 낙양으로 간다. 서황이 허저와 겨룬다(14회).",[],[["xuhuang","xuchu","50합 승부 없음"]],[],"event","",""],["e196_xudu",196,8,"허도 천도","xc","조조가 헌제를 허도로 모셔 천자를 끼고 제후를 호령한다. 서황이 만총의 설득으로 조조에게 간다.",[],[],[],"event","",""],["b196_xuyi",196,6,"우이 대치와 서주 상실","xp","유비가 원술군과 맞서는 동안, 서주를 지키던 장비가 술에 취해 조표를 때리고 조표가 여포를 끌어들여 서주를 잃는다.",["liubei","guanyu","jiling"],[["guanyu","jiling","30합 승부 없음"]],[],"mid","liubei","jiling"],["e196_yuanmen",196,9,"원문사극","xb","여포가 멀리 세운 극을 활로 맞히고 기령과 유비를 화해시킨다.",[],[],["lvbu","jiling"],"event","",""],["b197_wancheng",197,1,"완성 전투","wn","항복한 장수가, 조조가 숙부의 미망인 추씨를 취한 데 분노한다. 가후의 계책으로 호거아가 전위의 극을 훔치고 야습해 전위·조앙·조안민이 죽는다.",["zhangxiu","jiaxu","huchenger","cao","dianwei","caoang","caoanmin","yujin"],[],["jiaxu","dianwei","cao"],"mid","zhangxiu","cao"],["b197_sevenroutes",197,5,"원술 칠로군","xp","황제를 칭한 원술이 일곱 갈래로 서주를 친다. 진규·진등 부자가 한섬·양봉을 이간해 배반시키고 여포가 크게 이긴다.",["zhangxun","qiaorui","chenji_ys","leibo","chenlan","hanxian","yangfeng","lvbu","gaoshun","zhangliao","chengong","chendeng"],[],[],"large","zhangxun","lvbu"],["b197_shouchun",197,9,"수춘 토벌","sc","조조가 군량 부족을 감추려 군량관 왕후를 베어 사기를 다잡고 수춘을 함락한다. 원술은 회수를 건너 달아난다.",["cao","liubei","lvbu","sunce","lifeng","yuejiu","lianggang","chenji_ys"],[],[],"mid","cao","lifeng"],["b198_rangcheng",198,3,"양성 추격전","wn","가후는 처음엔 추격을 말리고, 장수가 지자 다시 추격하라 한다. 두 번째 추격은 크게 이긴다.",["zhangxiu","jiaxu","cao","xuchu"],[],[],"mid","zhangxiu","cao"],["b198_xiaopei",198,9,"소패 전투","xb","고순과 싸우던 하후돈이 조성의 화살에 왼눈을 맞자, 화살을 뽑아 눈알을 삼키고 조성을 벤다.",["gaoshun","caoxing","xiahoudun","liubei"],[["xiahoudun","gaoshun","40~50합"],["xiahoudun","caoxing","하후돈 승리, 조성 전사"]],[],"small","gaoshun","xiahoudun"],["b198_xiapi",198,12,"하비 수공","xp","곽가·순유의 계책으로 사수와 기수를 터뜨려 하비를 물에 잠근다. 후성·송헌·위속이 여포를 묶어 바치고, 여포·진궁·고순은 백문루에서 처형된다. 장료는 항복한다.",["cao","liubei","guanyu","zhangfei","xiahoudun","guojia","xunyou","lvbu","chengong","gaoshun","zhangliao","houcheng","songxian","weixu"],[],["lvbu","cao","liubei","chengong"],"large","cao","lvbu"],["e199_yidai",199,3,"의대조","xc","허전 사냥 뒤, 헌제가 옥대 속 밀서로 동승에게 조조 토벌을 명한다. 유비·마등이 서명한다.",[],[],["xiandi","dongcheng","liubei"],"event","",""],["b199_yijing",199,3,"역경 전투","bp","원소가 땅굴을 파 역경루를 무너뜨리고, 공손찬은 처자를 죽이고 스스로 불에 뛰어든다.",["yuanshao","yanliang","wenchou","zhanghe","gaolan","gongsunzan","gongsunxu","tiankai"],[],[],"large","yuanshao","gongsunzan"],["b199_yuanshu_end",199,6,"원술 최후","xp","원소에게 가려던 원술을 유비가 막는다. 장비가 기령을 베고, 원술은 꿀물 한 그릇을 찾다 피를 토하고 죽는다.",["liubei","guanyu","zhangfei","yuanshu","jiling"],[["zhangfei","jiling","장비 승리, 기령 전사"]],[],"small","liubei","yuanshu"],["b199_chezhou",199,8,"서주 탈취","xp","조조가 차주에게 유비를 죽이라 하지만 진등이 알리고, 관우가 차주를 벤다. 유비가 서주를 차지한다.",["liubei","guanyu","chendeng","chezhou"],[["guanyu","chezhou","관우 승리, 차주 전사"]],[],"small","liubei","chezhou"],["b199_liudai",199,10,"유대·왕충 격파","xp","관우가 왕충을, 장비가 꾀를 써서 유대를 사로잡는다. 유비는 둘을 놓아준다.",["guanyu","zhangfei","liudai_cao","wangzhong"],[["guanyu","wangzhong","관우가 생포"],["zhangfei","liudai_cao","장비가 계략으로 생포"]],[],"small","guanyu","liudai_cao"],["b200_xuzhou",200,1,"서주 함락","xp","유비의 야습이 간파되어 크게 지고 삼형제가 흩어진다. 하비를 지키던 관우는 토산에서 세 가지 약속을 받고 조조에게 몸을 맡긴다.",["cao","zhangliao","xuhuang","xiahoudun","liubei","guanyu","zhangfei"],[],[],"mid","cao","liubei"],["b200_baima",200,4,"백마 전투","pu","안량이 송헌·위속을 베고 서황을 물리친다. 관우가 적토마를 달려 만군 속에서 안량을 베고 머리를 가져온다.",["yanliang","cao","songxian","weixu","xuhuang","guanyu","zhangliao"],[["songxian","yanliang","송헌 전사"],["weixu","yanliang","위속 전사"],["xuhuang","yanliang","서황 패퇴"],["guanyu","yanliang","관우 승리, 안량 전사"]],["cao","guanyu"],"mid","yanliang","cao"],["b200_yanjin",200,4,"연진 전투","pu","조조가 군량과 말을 미끼로 버려 문추군을 어지럽힌다. 문추가 장료·서황을 물리치지만 관우에게 베인다.",["wenchou","liubei","cao","zhangliao","xuhuang","guanyu"],[["zhangliao","wenchou","장료 패퇴"],["xuhuang","wenchou","서황 패퇴"],["guanyu","wenchou","관우 승리, 문추 전사"]],[],"mid","wenchou","cao"],["e200_wuguan",200,6,"오관참육장","ly","유비의 소식을 들은 관우가 두 형수를 모시고 다섯 관문을 지나며 여섯 장수를 벤다.",[],[["guanyu","kongxiu","동령관, 공수 전사"],["guanyu","mengtan","낙양, 맹탄 전사"],["guanyu","hanfu_ly","낙양, 한복 전사"],["guanyu","bianxi","기수관, 변희 전사"],["guanyu","wangzhi","형양, 왕식 전사"],["guanyu","qinqi","황하 나루, 진기 전사"]],["cao","guanyu"],"event","",""],["e200_gucheng",200,7,"고성 재회","rn","장비가 관우를 의심하자, 관우가 쫓아온 채양을 북이 세 번 울리기 전에 벤다. 주창·관평이 합류하고 조운도 돌아온다.",[],[["guanyu","caiyang","관우 승리, 채양 전사"]],["zhangfei","guanyu","liubei"],"event","",""],["e200_sunce_death",200,4,"손책의 죽음","wx","사냥 중 허공의 식객에게 습격당한 손책이 우길을 죽인 뒤 환영에 시달리다 죽고, 손권이 뒤를 잇는다.",[],[],["sunce","sunquan"],"event","",""],["b200_guandu",200,10,"관도대전","cl","원소가 저수·전풍의 간언을 듣지 않는다. 허유가 조조에게 투항해 오소 군량고를 알려주고, 조조가 직접 오소를 불태운다. 순우경이 패하고 장합·고람이 투항해 원소군이 무너진다.",["yuanshao","zhanghe","gaolan","chunyuqiong","jushou","tianfeng","shenpei","xuyou","guotu","cao","xunyou","guojia","xuchu","zhangliao","xuhuang","yuejin","caoren"],[],["xuyou","cao","yuanshao"],"large","yuanshao","cao"],["b201_cangting",201,4,"창정 전투","py","정욱의 십면매복계로 조조가 원소의 대군을 다시 무너뜨린다. 원소는 피를 토하고 이듬해 죽는다.",["cao","chengyu","xuchu","xuhuang","yuanshao","yuantan","yuanshang"],[],[],"large","cao","yuanshao"],["b207_bailang",207,8,"백랑산 전투","bp","곽가의 계책으로 조조가 사막을 건너 오환을 치고, 장료가 선봉에서 답돈을 벤다. 곽가는 돌아오는 길에 병으로 죽는다.",["cao","zhangliao","guojia","yuanshang","yuanxi"],[],[],"mid","cao","yuanshang"],["e207_sangu",207,12,"삼고초려","xy","유비가 눈보라를 뚫고 세 번 초가를 찾아가 제갈량을 얻는다. 제갈량은 천하삼분의 계책을 내놓는다.",[],[],["zhangfei","liubei","zhugeliang"],"event","",""],["b208_bowang",208,6,"박망파 화공","xn","제갈량의 첫 지휘. 조운이 거짓으로 져서 하후돈을 좁은 골짜기로 끌어들이고 불을 놓는다.",["xiahoudun","yujin","lidian","liubei","zhugeliang","guanyu","zhangfei","zhaoyun"],[["zhaoyun","xiahoudun","조운이 거짓 패주로 유인"]],[],"mid","xiahoudun","liubei"],["b208_changban",208,9,"장판파","xy","조운이 홀로 적진을 누비며 아두를 품에 안고 돌아온다. 하후은을 베어 청홍검을 얻고, 미부인은 우물에 몸을 던진다. 장비가 장판교에서 호통쳐 추격을 막는다.",["cao","caoren","zhanghe","xuchu","xiahouen","liubei","zhaoyun","zhangfei","mishi"],[["zhaoyun","xiahouen","조운 승리, 청홍검을 얻음"],["zhaoyun","zhanghe","조운이 구덩이에서 뛰어올라 벗어남"]],["zhaoyun","cao","zhangfei"],"mid","cao","liubei"],["e208_caimao",208,10,"군영회","jx","주유가 옛 벗 장간을 속여 거짓 편지를 훔쳐 가게 한다. 조조는 수군 도독 채모를 의심해 벤다.",["zhouyu","caimao"],[],["zhouyu","cao"],"event","zhouyu","caimao"],["b208_chibi",208,11,"적벽대전","jx","방통이 연환계로 배를 묶게 하고, 황개가 고육계로 거짓 항복한다. 동남풍이 불자 황개의 불배가 조조의 수채를 태운다.",["zhouyu","zhugeliang","huanggai","lusu","ganning","lumeng","kanze","pangtong","cao","xuchu","zhangliao","xuhuang","wenpin"],[],["zhugeliang","huanggai","cao","zhouyu"],"large","zhouyu","cao"],["e208_huarong",208,12,"화용도","jl","패주하는 조조를 관우가 화용도에서 막지만, 옛 은혜를 생각해 길을 터 준다.",[],[],["cao","guanyu"],"event","",""],["b209_nanjun",209,3,"남군 공방전","jl","주유가 조인과 싸우다 독화살을 맞는다. 그 틈에 제갈량이 남군·형주·양양을 가로챈다.",["zhouyu","ganning","lumeng","caoren","caochun"],[],[],"mid","zhouyu","caoren"],["b209_changsha",209,6,"장사 전투","chs","관우와 황충이 백여 합을 겨룬다. 황충의 말이 넘어지자 관우가 살려 주고, 황충은 활로 투구 끈만 쏘아 갚는다. 위연이 태수를 베고 성을 바친다.",["guanyu","huangzhong","weiyan"],[["guanyu","huangzhong","백여 합 승부 없음, 서로 목숨을 살려 줌"]],["huangzhong","guanyu"],"small","guanyu","huangzhong"],["b211_tongguan",211,8,"동관 전투","hn","마초가 조조를 몰아붙여 조조는 수염을 자르고 전포를 버리고 달아난다. 허저가 웃통을 벗고 마초와 겨룬다. 가후의 이간계로 마초와 한수가 갈라선다.",["machao","hansui","pangde","madai","cao","xuchu","caohong","xuhuang","jiaxu"],[["xuchu","machao","이백여 합 승부 없음"],["caohong","machao","조홍이 조조를 구함"]],["machao","cao","xuchu"],"large","machao","cao"],["b214_luofeng",214,7,"낙봉파","zt","유비의 백마를 타고 좁은 길로 가던 방통이 낙봉파에서 장임의 복병이 쏜 화살에 맞아 죽는다. 뒤에 제갈량이 장임을 사로잡아 벤다.",["liubei","pangtong","huangzhong","weiyan","zhangren","lengbao","wuyi"],[["weiyan","lengbao","위연이 냉포를 사로잡음"]],["pangtong","zhangren"],"mid","liubei","zhangren"],["b214_jiameng",214,10,"가맹관 전투","zt","장비와 마초가 낮부터 횃불을 밝힌 밤까지 겨루어도 승부가 나지 않는다. 제갈량의 계책으로 마초가 유비에게 귀순한다.",["zhangfei","liubei","machao","madai"],[["zhangfei","machao","이백여 합 승부 없음, 밤까지 이어짐"]],[],"small","zhangfei","machao"],["b215_hefei",215,8,"합비 소요진","lu","장료가 팔백 결사대로 손권의 본진을 짓밟는다. 손권은 말을 뛰어 끊어진 다리를 건너 겨우 목숨을 건지고, 능통이 온몸에 상처를 입고 막아선다.",["sunquan","ganning","lingtong","lumeng","zhoutai","zhangliao","yuejin"],[["lingtong","zhangliao","능통이 손권을 지키며 버팀"]],["zhangliao","sunquan","ganning"],"mid","sunquan","zhangliao"],["b217_ruxu",217,2,"유수구 전투","lu","감녕이 기병 백 명으로 조조의 영채를 야습하고 한 명도 잃지 않는다. 주태가 손권을 구하다 온몸에 상처를 입는다.",["cao","zhangliao","xuhuang","sunquan","ganning","zhoutai","xusheng"],[],[],"mid","cao","sunquan"],["b219_dingjun",219,1,"정군산 전투","hz","법정이 맞은편 산에서 깃발로 신호하고, 황충이 산 위에서 내리달려 하후연을 벤다. 유비가 한중을 얻는다.",["liubei","huangzhong","fazheng","zhaoyun","xiahouyuan","zhanghe"],[["huangzhong","xiahouyuan","황충 승리, 하후연 전사"]],["fazheng","huangzhong","xiahouyuan"],"large","liubei","xiahouyuan"],["b219_hanshui",219,3,"한수 전투","hz","조운이 포위된 황충을 구해 영채로 돌아와 문을 활짝 열고 홀로 선다. 조조군은 복병을 의심해 물러나다 크게 진다.",["zhaoyun","huangzhong","cao","xuhuang","zhanghe"],[],[],"mid","zhaoyun","cao"],["b219_fancheng",219,8,"번성 수공","xy","관을 메고 나선 방덕이 관우와 겨루어 화살을 맞힌다. 관우가 가을 장마에 강둑을 터 칠군을 물에 잠근다. 우금은 항복하고 방덕은 굽히지 않다 죽는다.",["guanyu","guanping","zhoucang","liaohua","caoren","yujin","pangde","xuhuang","manchong"],[["guanyu","pangde","백여 합 승부 없음, 방덕의 화살이 관우의 팔에 맞음"],["zhoucang","pangde","주창이 물속에서 방덕을 사로잡음"]],["guanyu","yujin","pangde"],"large","guanyu","caoren"],["b220_maicheng",220,1,"맥성","jl","여몽이 흰옷으로 강을 건너 형주를 빼앗는다. 맥성에 갇힌 관우는 구원을 얻지 못하고 길을 뚫다 사로잡혀 관평과 함께 죽는다.",["panzhang","zhuran","luxun","guanyu","guanping","zhoucang","liaohua"],[],["guanping","guanyu"],"mid","panzhang","guanyu"],["e221_zhangfei",221,6,"장비의 죽음","zt","관우의 복수를 서두르던 장비가 부하를 매질하고, 술에 취해 잠든 사이 그들의 손에 죽는다.",["zhangfei"],[],["zhangfei"],"event","zhangfei",""],["b222_yiling",222,6,"이릉대전","ya","유비가 숲을 따라 칠백 리에 영채를 잇자, 육손이 때를 기다려 불을 놓는다. 유비는 백제성으로 달아나고 조운이 뒤를 끊는다.",["luxun","zhuran","xusheng","dingfeng","zhoutai","liubei","zhaoyun","guanxing","zhangbao"],[],["liubei","luxun"],"large","luxun","liubei"],["e223_baidi",223,4,"백제성 탁고","ya","병이 깊어진 유비가 제갈량에게 아들과 나라를 맡기고 세상을 떠난다.",["liubei"],[],["liubei","zhugeliang"],"event","liubei",""],["b225_nanman",225,5,"남만 정벌","jg","제갈량이 맹획을 일곱 번 사로잡고 일곱 번 놓아 주어 마음으로 복종시킨다.",["zhugeliang","zhaoyun","weiyan","madai","wangping","menghuo"],[["weiyan","menghuo","위연이 거짓 패주로 유인"]],["menghuo","zhugeliang"],"large","zhugeliang","menghuo"],["b228_xincheng",228,1,"신성 급습","sy","촉으로 돌아서려던 맹달을 사마의가 여드레 만에 천이백 리를 달려와 벤다.",["simayi","mengda"],[],[],"mid","simayi","mengda"],["b228_tianshui",228,2,"천수 전투","ts","강유가 제갈량의 계책을 꿰뚫고 조운과 맞선다. 제갈량은 반간계로 강유를 얻는다.",["zhugeliang","zhaoyun","weiyan","jiangwei"],[["zhaoyun","jiangwei","승부 없음, 조운이 강유의 창법에 놀람"]],["zhugeliang","jiangwei"],"mid","zhugeliang","jiangwei"],["b228_jieting",228,5,"가정 전투","ts","마속이 왕평의 말을 듣지 않고 산 위에 진을 쳤다가 물길이 끊겨 무너진다. 제갈량은 빈 성에서 거문고를 타 사마의를 물리고, 울면서 마속을 벤다.",["simayi","zhanghe","masu","wangping"],[],["wangping","masu","zhanghe"],"mid","simayi","masu"],["b228_chencang",228,12,"진창 공방전","ca","학소가 삼천 병사로 스무 날 넘게 제갈량의 운제·충차·땅굴을 모두 막아 낸다. 구원 온 왕쌍은 위연에게 베인다.",["zhugeliang","weiyan","jiangwei","haozhao","wangshuang"],[["weiyan","wangshuang","위연 승리, 왕쌍 전사"]],[],"mid","zhugeliang","haozhao"],["b231_mumen",231,6,"목문도","ts","물러나는 촉군을 쫓던 장합이 목문도 골짜기에서 쇠뇌 매복에 걸려 죽는다.",["zhugeliang","weiyan","jiangwei","zhanghe","simayi"],[],[],"mid","zhugeliang","zhanghe"],["b234_shangfang",234,4,"상방곡","ca","제갈량이 사마의 부자를 골짜기에 가두고 불을 놓지만, 갑자기 소나기가 내려 불이 꺼진다.",["madai","jiangwei","simayi","simashi","simazhao"],[],[],"mid","madai","simayi"],["e234_wuzhang",234,8,"오장원","ca","과로로 쓰러진 제갈량이 수명을 비는 등불을 켜지만 등불이 꺼진다. 가을바람 부는 오장원에서 별이 진다.",["zhugeliang"],[],["zhugeliang","jiangwei","simayi"],"event","zhugeliang",""],["e234_weiyan",234,9,"위연의 반란","hz","제갈량이 죽자 위연이 잔도를 불태우고 맞선다. \"누가 감히 나를 베랴\" 외치는 순간 뒤에 있던 마대가 벤다.",["madai","weiyan"],[["madai","weiyan","마대가 뒤에서 벰"]],["weiyan","madai"],"event","madai","weiyan"]];
// 역사 사건 대화 연출: {id: {bg, lines:[[인물|null, 대사]]}}
const TALKS = {"b184_daxing":{"lines":[[null,"184년 봄, 탁현. 황건의 무리 5만이 대흥산 아래로 몰려든다."],["liubei","의병은 오백뿐이오. 허나 백성을 지키려는 마음은 저들의 열 배요."],["zhangfei","형님, 말은 그만하시오! 창끝이 근질근질하오!"],["guanyu","적장 정원지는 내가 맡겠소. 형님은 깃발만 높이 드시오."],[null,"세 의형제의 첫 싸움이 시작된다."]]},"e189_shichangshi":{"bg":"bg_palace","lines":[[null,"189년 8월, 낙양 궁궐."],["hejin","환관 놈들을 쓸어버릴 때가 왔다. 내가 직접 궁에 들어가겠다."],["cao","대장군, 함정입니다. 홀로 들어가시면 안 됩니다."],["hejin","내시 몇 놈이 무엇을 하겠는가!"],[null,"하진은 궁문 안에서 십상시의 칼에 쓰러진다. 그 혼란 속에 동탁이 낙양으로 들어온다."]]},"e189_dingyuan":{"bg":"bg_camp","lines":[[null,"동탁이 적토마와 황금을 정원의 양자에게 보낸다."],["liru","여포 한 사람만 얻으면 천하에 두려울 것이 없습니다."],["lvbu","의부라… 사내가 남의 밑에서 늙을 수는 없지."],[null,"그날 밤 여포는 정원의 목을 들고 동탁에게 절한다."]]},"e190_qixing":{"bg":"bg_palace","lines":[[null,"조조가 왕윤에게서 일곱 개의 별이 박힌 보도를 빌린다."],["cao","역적의 목은 이 조맹덕이 베겠습니다."],["dongzhuo","맹덕, 거울에 칼날이 비치는구나. 무엇을 하려는 게냐?"],["cao","…승상께 바칠 보도를 고르던 참이었습니다."],[null,"조조는 그 길로 낙양을 빠져나가 고향에서 의병을 모은다."]]},"b190_sishui":{"lines":[[null,"사수관. 동탁의 맹장 화웅이 연합군 장수를 잇달아 벤다."],["huaxiong","제후들의 군대가 고작 이 정도냐!"],["yuanshao","내 상장들이 여기 있었더라면…"],["guanyu","제가 나가 화웅의 목을 가져오겠습니다."],["cao","이 술이 식기 전에 돌아오시오."],[null,"술잔이 식기도 전에, 관우가 화웅의 목을 들고 돌아온다."]]},"b190_hulao":{"lines":[[null,"호뢰관. 붉은 말을 탄 여포가 극을 비껴들고 나온다."],["lvbu","덤빌 자가 없느냐! 제후 열여덟이 모두 겁쟁이로구나."],["zhangfei","성을 세 번 바꾼 종놈아, 장익덕이 여기 있다!"],["guanyu","익덕, 혼자서는 버겁다. 내가 돕겠다."],["liubei","두 아우만 싸우게 둘 수는 없지!"],[null,"세 형제와 여포가 수십 합을 겨룬다. 여포는 끝내 말을 돌려 관 안으로 물러난다."]]},"e190_yuxi":{"lines":[[null,"불타 버린 낙양, 무너진 우물 속에서 오색 빛이 새어 나온다."],["sunjian","이것은… 나라의 옥새가 아닌가."],["sunjian","하늘이 내게 무엇을 바라는 것인가."],[null,"손견은 옥새를 숨긴 채 강동으로 돌아간다. 이 일이 훗날 그의 운명을 재촉한다."]]},"e192_lianhuan":{"bg":"bg_house","lines":[[null,"192년, 장안. 왕윤의 집 뒤뜰, 달빛 아래."],["wangyun","나라를 위해 네게 너무 큰 짐을 지우는구나."],["diaochan","대인께 받은 은혜, 이 몸으로 갚겠습니다."],["lvbu","초선을 빼앗아 간 늙은 도적…! 이제 더는 참지 않겠다."],["dongzhuo","봉선, 네가 감히…!"],[null,"여포의 극이 동탁을 꿰뚫는다. 장안의 백성들이 거리로 나와 춤을 춘다."]]},"b194_xuzhou":{"lines":[[null,"아버지가 서주 땅에서 살해당했다는 소식이 조조에게 닿는다."],["cao","도겸의 땅을 피로 씻어 아버님의 원수를 갚으리라!"],["taoqian","내 부하의 죄를 백성에게 묻지 마시오…"],[null,"조조의 대군이 서주를 휩쓴다. 그때 연주에서 여포가 일어났다는 급보가 날아든다."]]},"b194_puyang":{"lines":[[null,"복양성의 성문이 활짝 열린다. 성 안의 부호가 내응을 약속한 것이다."],["chengong","조조가 들어오거든 사방에 불을 놓아라."],["cao","…함정이다! 물러나라!"],["dianwei","주공, 제 등 뒤로 오십시오!"],[null,"불길 속에서 전위가 길을 연다. 조조는 수염을 그을린 채 간신히 빠져나온다."]]},"b195_shenting":{"lines":[[null,"신정의 고개 위. 단 두 기가 마주 선다."],["taishici","손책이냐! 동래의 태사자가 왔다!"],["sunce","좋다, 사내라면 이렇게 만나야지!"],[null,"두 사람은 백 합을 넘게 싸우며 서로의 투구와 창을 빼앗는다. 훗날 태사자는 손책의 사람이 된다."]]},"e196_yuanmen":{"bg":"bg_camp","lines":[[null,"소패 밖. 원술의 장수 기령이 대군을 끌고 왔다."],["lvbu","내가 저 진문의 극을 화살 한 대로 맞히면, 둘 다 군사를 물려라."],["jiling","백오십 보 밖이오. 어림없는 소리!"],["lvbu","하늘이 정할 일이다."],[null,"화살이 극의 작은 날을 정확히 꿰뚫는다. 양쪽 진영이 숨을 삼킨다."]]},"b197_wancheng":{"lines":[[null,"완성. 항복했던 장수가 밤중에 반란을 일으킨다."],["jiaxu","전위만 막으면 조조는 독 안의 쥐요. 그의 무기부터 빼돌리시오."],["dianwei","주공은 어서 가십시오! 이 문은 아무도 못 지나갑니다!"],["cao","전위…!"],[null,"전위는 맨손으로 적을 막다 문 앞에 선 채로 숨을 거둔다. 조조의 맏아들도 이날 전사한다."]]},"b198_xiapi":{"lines":[[null,"198년 겨울, 하비. 두 강의 물이 성을 삼킨다."],["lvbu","나를 묶은 줄이 너무 조이는구나. 좀 풀어 주시오, 조공."],["cao","현덕, 이 범을 어찌하면 좋겠소?"],["liubei","정원과 동탁의 일을 잊으셨습니까."],["lvbu","귀 큰 놈아, 가장 믿을 수 없는 건 바로 너다!"],["chengong","늙은 어머니와 처자를 부탁하오."],[null,"하비의 누각에서 천하제일의 무장이 생을 마친다."]]},"e199_yidai":{"bg":"bg_palace","lines":[[null,"황제가 몰래 내린 옷띠 속에 피로 쓴 밀서가 있었다."],["xiandi","조조의 횡포를 더는 견딜 수 없소. 충신들이여, 짐을 구하라."],["dongcheng","신, 목숨을 걸고 받들겠습니다."],["liubei","이 유비도 이름을 올리겠소."],[null,"그러나 계획은 새어 나가고, 이름을 올린 자들은 차례로 화를 입는다."]]},"b200_baima":{"lines":[[null,"백마. 원소의 맹장 안량이 조조의 장수들을 연달아 꺾는다."],["cao","운장, 저 장수를 아시오?"],["guanyu","제 목을 팔려고 내놓은 자처럼 보이는군요."],[null,"관우는 붉은 말을 달려 만군 속을 꿰뚫고, 단칼에 안량의 목을 벤다."]]},"e200_wuguan":{"lines":[[null,"관우가 조조에게 받은 금과 비단을 모두 봉해 두고 길을 떠난다."],["cao","운장의 마음은 끝내 내 것이 되지 않는구나."],["guanyu","승상의 은혜는 백마에서 갚았습니다. 이제 형님께 갑니다."],[null,"다섯 관문, 여섯 장수. 언월도가 지나간 길에 이름이 하나씩 쓰러진다."]]},"e200_gucheng":{"lines":[[null,"고성. 장비가 성문 위에서 관우를 노려본다."],["zhangfei","조조에게 항복한 배신자가 무슨 낯으로 왔소!"],["guanyu","익덕, 뒤에 쫓아오는 조조군이 보이지 않느냐."],[null,"관우는 북이 세 번 울리기 전에 추격해 온 장수의 목을 벤다. 장비가 울며 형 앞에 엎드린다."],["liubei","다시 셋이 모였구나. 하늘이 우리를 버리지 않았다."]]},"e200_sunce_death":{"bg":"bg_house","lines":[[null,"사냥길에 자객의 화살을 맞은 손책이 자리에 누웠다."],["sunce","중모야, 군사를 몰아 천하를 다투는 건 네가 나만 못하다."],["sunce","허나 인재를 아껴 강동을 지키는 건 내가 너만 못하다."],["sunquan","형님…!"],[null,"스물여섯의 젊은 패왕이 눈을 감는다. 열아홉 살 손권이 강동을 잇는다."]]},"b200_guandu":{"lines":[[null,"관도. 조조의 군량은 바닥을 보이고, 원소의 군세는 열 배다."],["xuyou","맹덕, 오소의 군량 창고가 허술하오. 내가 길을 알려 주겠소."],["cao","자원! 그대가 와 주니 대사가 이루어졌소!"],["yuanshao","오소가 불탄다고…? 장합과 고람은 어디 있느냐!"],[null,"오소의 불길이 하북의 운명을 태운다."]]},"e207_sangu":{"lines":[[null,"207년 겨울, 융중. 눈보라 속 초가 한 채."],["zhangfei","형님, 이번이 세 번째요. 또 없으면 저 집에 불을 지르겠소!"],["liubei","익덕, 말을 삼가라. 천하를 얻으려면 이만한 정성은 들여야 한다."],["zhugeliang","장군께서 세 번이나 오셨으니, 이 몸이 어찌 더 숨겠습니까."],["zhugeliang","북쪽은 하늘의 때를 얻은 조조에게, 동쪽은 땅의 이로움을 얻은 손권에게 맡기십시오. 장군은 사람의 화합으로 서천을 얻으십시오."],[null,"천하를 셋으로 나누는 계책이 이날 세상에 나온다."]]},"b208_changban":{"lines":[[null,"장판. 피난민 십만이 조조의 철기에 짓밟힌다."],["zhaoyun","주공의 아드님을 찾기 전에는 돌아가지 않겠다!"],["cao","저 백마의 장수는 누구냐? 죽이지 말고 산 채로 잡아라!"],["zhangfei","장익덕이 여기 있다! 누가 감히 나와 생사를 겨루겠느냐!"],[null,"장비의 고함이 다리 위를 울리고, 조운은 품에 아이를 안은 채 포위를 뚫는다."]]},"e208_caimao":{"bg":"bg_camp","lines":[[null,"주유의 막사에 옛 친구가 찾아와 술잔을 나눈다."],["zhouyu","오늘 밤은 군사 이야기는 하지 마세. 취해 보세나!"],[null,"취한 척 잠든 주유의 책상 위에는 채모와 장윤의 이름이 적힌 거짓 편지가 놓여 있었다."],["cao","채모, 장윤 이놈들이 나를 팔려 했단 말이냐! 목을 베라!"],["cao","…아차, 주유의 계략에 걸렸구나."]]},"b208_chibi":{"lines":[[null,"208년 겨울, 적벽. 쇠사슬로 묶인 배들이 강을 메운다."],["zhugeliang","동남풍은 내가 불러오겠소."],["huanggai","항복하는 배요! 길을 여시오!"],["cao","어째서 바람이 동남쪽에서 부는가…!"],["zhouyu","지금이다! 불을 놓아라!"],[null,"강 위의 배들이 한꺼번에 타오른다. 백만 대군이 불길 속에 무너진다."]]},"e208_huarong":{"bg":"bg_field","lines":[[null,"화용도. 적벽을 빠져나온 패잔병이 진흙길을 기어간다."],["cao","하하, 주유와 제갈량도 별것 아니구나. 여기 군사 한 무리만 숨겨 두었더라면…"],["guanyu","승상, 오랜만이오."],["cao","운장… 옛날 다섯 관문의 일을 기억하시오?"],[null,"관우는 말없이 말머리를 돌린다. 조조가 그 옆을 지나간다."]]},"b209_changsha":{"lines":[[null,"장사. 백발의 노장이 활을 들고 성을 나선다."],["huangzhong","늙었다고 얕보지 마라. 내 화살은 아직 과녁을 벗어난 적이 없다."],["guanyu","말이 넘어졌을 때 베지 않았으니, 나도 그대를 쏘지 않겠소."],[null,"두 노장이 서로의 목숨을 살려 준다. 장사는 곧 유비의 땅이 된다."]]},"b211_tongguan":{"lines":[[null,"동관. 아버지의 원수를 갚으러 서량의 기병이 몰려온다."],["machao","붉은 옷을 입은 자가 조조다! 놓치지 마라!"],["cao","…옷을 벗어라! 수염을 잘라라!"],["xuchu","승상, 배에 오르십시오! 화살은 제가 막겠습니다!"],[null,"조조는 겨우 강을 건넌다. 이후 이간계로 마초와 한수 사이를 갈라놓는다."]]},"b214_luofeng":{"lines":[[null,"낙봉파. 좁은 골짜기, 하얀 말을 탄 사람이 앞장선다."],["pangtong","이곳의 이름이 무엇이냐? …봉황이 떨어진다는 땅이라."],["zhangren","백마를 탄 자가 유비다! 쏘아라!"],[null,"화살비가 쏟아진다. 봉추가 서른여섯에 떨어진다."]]},"b215_hefei":{"lines":[[null,"합비 소요진. 손권의 십만 대군 앞에 팔백 기가 선다."],["zhangliao","장문원이 여기 있다! 손권은 나와라!"],["sunquan","다리가 끊겼다…! 말을 뛰어넘게 하라!"],["ganning","주공을 지켜라! 한 놈도 다가오지 못하게!"],[null,"이날 이후 강동에서는 장료의 이름만 들어도 우는 아이가 울음을 그쳤다."]]},"b219_dingjun":{"lines":[[null,"219년 봄, 정군산."],["fazheng","노장군, 적이 지쳤습니다. 지금 깃발을 흔들겠습니다!"],["huangzhong","일흔의 늙은이라 얕보지 마라!"],["xiahouyuan","저 늙은 장수가 산 위에서…!"],[null,"황충의 칼이 하후연을 벤다. 한중의 문이 열린다."]]},"b219_fancheng":{"lines":[[null,"219년 가을, 번성. 열흘 넘게 비가 쏟아진다."],["guanyu","강둑을 터라. 하늘이 물로 적을 치라 하신다."],["yujin","물이…! 진영이 잠긴다!"],["pangde","관을 짊어지고 왔다. 무릎을 꿇느니 죽겠다!"],[null,"일곱 군이 물에 잠기고, 관우의 이름이 중원을 뒤흔든다."]]},"b220_maicheng":{"lines":[[null,"220년 겨울, 맥성. 형주는 이미 오의 손에 넘어갔다."],["guanping","아버님, 남은 군사가 삼백도 되지 않습니다."],["guanyu","옥은 부서져도 흰빛을 잃지 않고, 대나무는 타도 마디를 굽히지 않는다."],[null,"관우 부자는 북문을 나서 서천으로 향한다. 그 길 위에 오군의 밧줄이 숨어 있었다."]]},"e221_zhangfei":{"bg":"bg_camp","lines":[[null,"221년, 낭중. 장비는 사흘 안에 흰 상복을 지으라 명한다."],["zhangfei","못 하겠다고? 내일까지 못 하면 네 목을 걸어라!"],[null,"그날 밤, 매를 맞은 두 부장이 술에 취해 잠든 장비의 막사로 숨어든다."]]},"b222_yiling":{"lines":[[null,"이릉. 유비의 진영이 숲을 따라 칠백 리에 늘어서 있다."],["liubei","글만 읽던 서생이 대장이라니. 오에는 사람이 없구나."],["luxun","적이 지치고 날이 더워졌다. 바람이 숲을 향할 때를 기다렸다."],["luxun","모든 진영에 불을 놓아라!"],[null,"칠백 리가 하룻밤에 탄다. 유비는 백제성으로 달아난다."]]},"e223_baidi":{"bg":"bg_house","lines":[[null,"223년 봄, 백제성. 유비가 마지막 숨을 고른다."],["liubei","승상의 재주는 조비의 열 배요. 아들이 도울 만하면 돕고, 아니면 그대가 스스로 취하시오."],["zhugeliang","신이 어찌 감히… 죽을 때까지 충절을 다하겠습니다."],[null,"제갈량이 이마를 바닥에 대고 운다. 촉한의 짐이 그의 어깨에 얹힌다."]]},"b225_nanman":{"lines":[[null,"남중. 맹획이 또다시 묶여 끌려온다."],["menghuo","이번엔 운이 나빴을 뿐이오! 다시 싸우면 이길 수 있소!"],["zhugeliang","풀어 주어라. 몇 번이든 기다리겠다."],[null,"일곱 번 잡혔다 일곱 번 풀려난 끝에, 맹획이 무릎을 꿇는다."],["menghuo","승상의 위엄은 하늘과 같소. 남인은 다시는 배반하지 않겠소."]]},"b228_tianshui":{"lines":[[null,"천수. 젊은 장수 하나가 촉군의 계략을 번번이 꿰뚫는다."],["zhugeliang","저 사람이 누구냐? 내 평생 배운 것을 전할 이를 찾았구나."],["jiangwei","승상의 뜻이 한실 부흥에 있다면, 이 몸이 따르겠습니다."]]},"b228_jieting":{"lines":[[null,"가정. 촉군의 생명줄이 걸린 길목."],["wangping","장군, 산 위에 진을 치면 물길이 끊깁니다!"],["masu","높은 곳에 오르면 아래를 굽어볼 수 있다. 병법도 모르는가."],["zhanghe","저 산의 물길만 끊으면 끝이다."],[null,"가정이 무너지고 북벌은 실패한다. 제갈량은 눈물을 흘리며 마속의 목을 벤다."]]},"e234_wuzhang":{"bg":"bg_camp","lines":[[null,"234년 가을, 오장원. 가을바람이 군막을 흔든다."],["zhugeliang","다시는 적을 치러 나갈 수 없겠구나… 하늘도 무심하다."],["jiangwei","승상!"],[null,"큰 별이 떨어진다. 촉군은 나무로 깎은 승상의 상을 수레에 태우고 물러난다."],["simayi","공명이 살아 있었다고…? 아니, 나무 인형이었단 말인가."]]},"e234_weiyan":{"bg":"bg_field","lines":[[null,"제갈량의 장례 행렬 앞을 위연이 막아선다."],["weiyan","누가 감히 나를 죽일 수 있겠느냐!"],["madai","여기 있다!"],[null,"마대의 칼이 위연의 목을 벤다. 제갈량이 남긴 비단 주머니의 계책이었다."]]}};
// 성격(대사 말투): uiri 의리 · sinjung 신중 · yongjang 용장 · gyohwal 교활 · onhwa 온화 · yasim 야심
const PERS = {"hejin":"yasim","zhangrang":"gyohwal","lushi":"uiri","huangfusong":"sinjung","zhujun":"yongjang","wangyun":"uiri","caiyong":"onhwa","dongcheng":"uiri","yangbiao":"sinjung","dingyuan":"yongjang","liuyu":"onhwa","zhongyao":"sinjung","diaochan":"uiri","caiyan":"onhwa","zhangjiao":"yasim","zhangbao_hj":"yasim","zhangliang_hj":"yasim","chengyuanzhi":"yongjang","dengmao":"yongjang","hanzhong":"yongjang","sunzhong":"yongjang","zhaohong":"yongjang","peiyuanshao":"uiri","zhoucang":"uiri","liaohua":"uiri","liubi":"uiri","gongdu":"yongjang","guanhai":"yongjang","heyi":"yongjang","huangshao":"yongjang","heman":"yongjang","zhangyan":"gyohwal","dongzhuo":"yasim","liru":"gyohwal","huaxiong":"yongjang","lijue":"yasim","guosi":"yasim","zhangji":"sinjung","fanchou":"yongjang","xurong":"sinjung","huzhen":"yongjang","lisu":"gyohwal","niufu":"yasim","dongmin":"yasim","jiaxu":"sinjung","lvbu":"yasim","chengong":"uiri","gaoshun":"uiri","zhangliao":"sinjung","zangba":"uiri","haomeng":"yasim","caoxing":"yongjang","chenglian":"yongjang","weixu":"gyohwal","songxian":"gyohwal","houcheng":"gyohwal","chenggui":"gyohwal","chendeng":"gyohwal","yanshi":"uiri","lvbudaughter":"yongjang","zhangxiu":"sinjung","huchenger":"yongjang","zoushi":"onhwa","yangfeng":"gyohwal","hanxian":"gyohwal","xuhuang":"sinjung","cao":"yasim","xiahoudun":"uiri","xiahouyuan":"yongjang","caoren":"sinjung","caohong":"yongjang","caochun":"uiri","caoang":"uiri","caoanmin":"onhwa","caopi":"yasim","xiahouen":"yongjang","yuejin":"yongjang","lidian":"sinjung","dianwei":"uiri","xuchu":"uiri","yujin":"sinjung","xunyu":"uiri","xunyou":"sinjung","guojia":"gyohwal","chengyu":"gyohwal","liuye":"sinjung","manchong":"sinjung","maojie":"onhwa","lvqian":"sinjung","xuyou":"gyohwal","renjun":"onhwa","zaozhi":"onhwa","dongzhao":"gyohwal","huaxin":"sinjung","wanglang":"sinjung","chenqun":"onhwa","kongxiu":"yongjang","mengtan":"yongjang","hanfu_ly":"sinjung","bianxi":"gyohwal","wangzhi":"gyohwal","qinqi":"yongjang","caiyang":"yongjang","wangzhong":"sinjung","liudai_cao":"sinjung","bianshi":"onhwa","dingshi":"uiri","liubei":"uiri","guanyu":"uiri","zhangfei":"yongjang","zhaoyun":"uiri","jianyong":"onhwa","sunqian":"onhwa","mizhu":"uiri","mifang":"gyohwal","guanping":"uiri","mishi":"uiri","ganshi":"onhwa","gongsunzan":"yongjang","gongsunyue":"uiri","gongsunxu":"yongjang","yangang_gs":"yongjang","tiankai":"uiri","tianyu":"sinjung","guanjing":"gyohwal","liuyu_son":"uiri","xianyufu":"uiri","taoqian":"onhwa","caobao":"yongjang","zhangkai":"gyohwal","sunguan":"yongjang","kongrong":"onhwa","yuanshao":"yasim","yuantan":"yasim","yuanxi":"onhwa","yuanshang":"yasim","gaogan":"yasim","yanliang":"yongjang","wenchou":"yongjang","zhanghe":"sinjung","gaolan":"sinjung","quyi":"yasim","chunyuqiong":"yongjang","hanmeng":"yongjang","jiangyiqu":"yongjang","jushou":"uiri","tianfeng":"uiri","shenpei":"uiri","fengji":"gyohwal","guotu":"gyohwal","xinping":"sinjung","xinpi":"sinjung","chenlin":"onhwa","hanfu":"onhwa","geng_wu":"uiri","zhenshi":"onhwa","yuanshu":"yasim","jiling":"yongjang","zhangxun":"sinjung","leibo":"gyohwal","chenlan":"gyohwal","yanghong":"gyohwal","yanxiang":"uiri","hanyin":"sinjung","lifeng":"yongjang","liuxun":"sinjung","qiaorui":"yongjang","sunjian":"yongjang","sunce":"yongjang","sunquan":"sinjung","sunjing":"onhwa","sunben":"sinjung","wujing":"uiri","wushi":"onhwa","chengpu":"uiri","huanggai":"uiri","hantang":"uiri","zumao":"uiri","zhoutai":"uiri","jiangqin":"uiri","chenwu":"uiri","dongxi":"yongjang","lingcao":"yongjang","taishici":"uiri","zhouyu":"sinjung","zhangzhao":"sinjung","zhanghong":"onhwa","lvfan":"uiri","yufan":"uiri","guyong":"onhwa","lusu":"onhwa","lumeng":"yongjang","daqiao":"onhwa","xiaoqiao":"onhwa","qiaoguo":"onhwa","liuyao":"sinjung","zerong":"gyohwal","xueli":"sinjung","yumi":"yongjang","zhangying":"yongjang","fanneng":"yongjang","yanbaihu":"yasim","yanyu":"yongjang","xugong":"gyohwal","liubiao":"sinjung","kuailiang":"sinjung","kuaiyue":"gyohwal","caimao":"gyohwal","zhangyun":"gyohwal","huangzu":"sinjung","wenpin":"uiri","wangwei":"uiri","liuqi":"onhwa","liucong":"onhwa","yiji":"onhwa","ganning":"yongjang","liuyan":"yasim","liuzhang":"onhwa","liufan":"sinjung","zhangsong":"gyohwal","zhangren":"uiri","yanyan":"uiri","fazheng":"gyohwal","huangquan":"uiri","wanglei":"uiri","lengbao":"yongjang","dengxian":"uiri","wuyi":"sinjung","liyan":"yasim","mengda":"yasim","zhanglu":"onhwa","zhangwei":"yongjang","yanpu":"sinjung","yangsong":"gyohwal","yangang":"yongjang","yangren":"yongjang","mateng":"uiri","hansui":"gyohwal","machao":"yongjang","madai":"uiri","pangde":"uiri","maxiu":"yongjang","matie":"yongjang","yanxing":"sinjung","chengyi":"yongjang","shixie":"onhwa","baoxin":"uiri","baozhong":"yongjang","wangkuang":"sinjung","fangyue":"yongjang","liudai_yan":"sinjung","qiaomao":"onhwa","kongzhou":"onhwa","zhangmiao":"uiri","zhangchao":"uiri","zanghong":"uiri","zhangyang":"onhwa","mugu":"uiri","yangchou":"gyohwal","suigu":"yasim","yuanyi":"onhwa","gongsundu":"yasim","gongsunkang":"yasim","wangzifu":"uiri","chongji":"uiri","wuzilan":"uiri","wushi_han":"uiri","jiping":"uiri","xiandi":"onhwa","fushou":"uiri","dongguiren":"uiri","zhugeliang":"uiri","pangtong":"gyohwal","xushu":"uiri","simahui":"onhwa","simayi":"sinjung","simalang":"onhwa","luxun":"sinjung","maliang":"onhwa","masu":"yasim","huangzhong":"uiri","weiyan":"yasim","guanxing":"uiri","zhangbao":"yongjang","dengai":"sinjung","xushao":"onhwa","huatuo":"onhwa","yuji":"onhwa","sunfuren":"yongjang","huangshi_zg":"onhwa","zhugejin":"onhwa","xusheng":"uiri","panzhang":"gyohwal","zhuhuan":"yongjang","kanze":"uiri","zhuran":"sinjung","lingtong":"uiri","dingfeng":"yongjang","guohuai":"sinjung","caozhen":"uiri","yushe":"yongjang","panfeng":"yongjang","mushun":"yongjang","wuanguo":"yongjang","lvgong":"gyohwal","chensheng":"yongjang","zhanghu":"yongjang","wangfang":"yongjang","limeng":"yongjang","chezhou":"sinjung","yuejiu":"yongjang","lianggang":"yongjang","chenji_ys":"yongjang","tianshi_py":"gyohwal","caorui":"sinjung","simashi":"sinjung","simazhao":"yasim","zhonghui":"yasim","haozhao":"uiri","wangshuang":"yongjang","liushan":"onhwa","wangping":"uiri","feiyi":"onhwa","jiangwan":"sinjung","zhangyi":"uiri","jiangwei":"uiri","menghuo":"yongjang","gongsunyuan":"yasim","bocai":"yongjang","pengtuo":"yongjang","boji":"yongjang","zhangmancheng":"yasim","mayuanyi":"gyohwal","zhangniujue":"yongjang","yudigen":"yongjang","sunqing_hs":"yongjang","wangdang":"yongjang","guotai":"yasim","lile":"yasim","hucai":"yongjang","zhangrao":"yongjang","xuhe":"yongjang","simaju":"yongjang","caoxiu":"yongjang","caozhang":"yongjang","caozhi":"onhwa","caoshuang":"yasim","caoxi":"sinjung","heyan":"yasim","huanfan":"sinjung","xiahoushang":"sinjung","xiahoumao":"yasim","xiahouba":"uiri","xiahouxuan":"uiri","wangji":"sinjung","zhugedan":"uiri","guanqiujian":"uiri","wenqin":"yongjang","wenyang":"yongjang","chentai":"sinjung","wangchang":"sinjung","wangling":"yasim","zhangji_yz":"sinjung","duji":"onhwa","jiakui":"uiri","suze":"uiri","liangxi":"sinjung","wenhui":"sinjung","jiangji":"sinjung","liufang":"gyohwal","sunzi":"gyohwal","gaorou":"uiri","xinxianying":"sinjung","guonvwang":"gyohwal","zhongyu":"sinjung","wangsu":"onhwa","xunyi":"sinjung","simafu":"uiri","simawang":"sinjung","huzun":"yongjang","hulie":"yongjang","sunli":"uiri","niujin":"yongjang","dailing":"yongjang","feiyao":"yongjang","qinlang":"onhwa","qianzhao":"uiri","yanrou":"onhwa","zhaoyan":"sinjung","peiqian":"sinjung","weiji":"sinjung","luyu_wei":"uiri","fujia":"sinjung","yangfu":"uiri","wangyi_f":"uiri","dengzhong":"yongjang","yanghu":"onhwa","duyu":"sinjung","weiguan":"gyohwal","wangjun_jin":"yasim","shibao":"gyohwal","zhangte":"gyohwal","zhoutai_wei":"yongjang","wangjing":"uiri","liufu":"onhwa","shentan":"gyohwal","shenyi_sy":"gyohwal","liufeng":"yongjang","chendao":"uiri","chenzhen":"onhwa","dengzhi":"uiri","yangyi_shu":"yasim","xiangchong":"sinjung","xianglang":"onhwa","guoyouzhi":"onhwa","donghe":"onhwa","dongyun":"uiri","wuban":"yongjang","gaoxiang":"yongjang","mazhong_shu":"onhwa","zhangni":"uiri","lihui":"gyohwal","lvkai_shu":"uiri","yongkai":"yasim","gaoding":"yongjang","huojun":"uiri","huoyi":"uiri","huanghao":"gyohwal","liuchen":"uiri","zhugezhan":"uiri","zhugejun":"onhwa","zhaotong":"uiri","zhaoguang":"uiri","huji_shu":"sinjung","yanyu_shu":"gyohwal","zongyu":"uiri","luoxian":"uiri","qiaozhou":"onhwa","qinmi":"uiri","xujing":"onhwa","liuba":"sinjung","fuxi":"yongjang","zhangnan_shu":"yongjang","furong":"uiri","fuqian":"uiri","shamoke":"yongjang","luji":"uiri","bushi":"sinjung","zhugeke":"yasim","quancong":"sinjung","lvdai":"uiri","heqi":"yongjang","songqian":"yongjang","panjun":"uiri","yanjun":"onhwa","xuezong":"sinjung","hucong":"sinjung","shiyi_wu":"uiri","zhangcheng":"uiri","gutan":"uiri","sunhuan":"yongjang","sunshao_wu":"yongjang","sunjiao":"yongjang","sunyu_wu":"onhwa","sunyi":"yongjang","xushi":"uiri","sundeng":"onhwa","sunhe_wu":"onhwa","sunjun":"yasim","sunchen":"yasim","sunluban":"gyohwal","bulianshi":"onhwa","liuzan":"yongjang","lvju":"yongjang","zhuyi_wu":"yongjang","zhoufang":"gyohwal","zhonglimu":"onhwa","lukang":"sinjung","lukai":"uiri","wucan":"uiri","luotong":"uiri","zhuzhi":"uiri","mazhong_wu":"yongjang","liuji_wu":"uiri","weizhao":"uiri","gongsungong":"sinjung","beiyan":"yongjang","yangzuo":"yongjang"};
/*@@DATA_END@@*/
function careerOf(row){ return row[9].split('|').map(s => { const [y,f,c] = s.split(' '); return [+y,f,c]; }); }
function careerAt(id, sc){ const row = PEOPLE_DEF.find(r => r[0]===id); const cs = careerOf(row); let e = cs[0]; for (const x of cs) if (x[0] <= sc) e = x; return e; }
// 옛 형식: id, 이름, 세력, 성, 출생, 사망, 무, 지, 통, 매, 특성, 등장
const PEOPLE_RAW = PEOPLE_DEF.map(r => { const c0 = careerOf(r)[0]; return [r[0], r[1], c0[1], c0[2], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[10]]; });
const HEIRS = { zhangjiao:'zhangliang_hj', zhangliang_hj:'zhangbao_hj', zhangbao_hj:'zhangyan', cao:'caopi', caopi:'caorui', liubei:'liushan', sunjian:'sunce', sunce:'sunquan', mateng:'machao', liuyan:'liuzhang', taoqian:'liubei', dongzhuo:'lijue',
  yuanshao:'yuanshang', liubiao:'liucong', gongsundu:'gongsunkang', gongsunkang:'gongsunyuan', lijue:'guosi' };
const PARENT = { caopi:'cao', caorui:'caopi', liushan:'liubei', sunce:'sunjian', sunquan:'sunjian', machao:'mateng', liuzhang:'liuyan', guanping:'guanyu', guanxing:'guanyu',
  zhangbao:'zhangfei', simashi:'simayi', simazhao:'simayi', yuanshang:'yuanshao', yuantan:'yuanshao', liuqi:'liubiao', liucong:'liubiao', gongsunkang:'gongsundu', gongsunyuan:'gongsunkang' };
const SEALS = { '조':'조','유':'유','손':'손','원':'원','동':'동','공손':'공','도':'도','마':'마','장':'장','여':'여','하후':'하','사마':'사','제갈':'갈','관':'관','주':'주','육':'육','강':'강','황':'황','태사':'자','감':'감','노':'노','방':'방','법':'법','위':'위','허':'허','전':'전','서':'서','곽':'곽','순':'순','정':'정','능':'능','이':'이','가':'가','고':'고','화':'화','한':'한','문':'문','안':'안','저':'저','기':'기','채':'채','엄':'엄','양':'양','사':'사','공':'공','악':'악','우':'우','만':'만','학':'학','왕':'왕','등':'등','종':'종','미':'미','간':'간','비':'비','진':'진','심':'심','염':'염','오':'오','냉':'냉','반':'반','맹':'맹','괴':'괴','요':'요' };
const BONDS = [
  ['liubei','guanyu',100,1],['liubei','zhangfei',100,1],['guanyu','zhangfei',100,1],['liubei','zhaoyun',85],['liubei','mizhu',80],['liubei','sunqian',75],['liubei','jianyong',80],
  ['liubei','zhugeliang',70],['liubei','xushu',75],['xushu','zhugeliang',85],['zhugeliang','jiangwei',80],['zhugeliang','masu',75],['zhugeliang','jiangwan',70],['zhugeliang','feiyi',65],['zhugeliang','weiyan',-30],
  ['guanyu','guanping',100],['guanyu','guanxing',100],['zhangfei','zhangbao',100],['guanxing','zhangbao',90,1],['guanyu','huangzhong',-15],['guanyu','zhoucang',85],
  ['sunce','zhouyu',95,1],['sunce','taishici',70],['sunquan','zhoutai',75],['sunquan','lusu',70],['zhouyu','huanggai',70],['zhouyu','chengpu',25],['zhouyu','lusu',70],
  ['lumeng','lusu',60],['lumeng','guanyu',-50],['ganning','lingtong',-50],['luxun','sunquan',60],['sunquan','zhangzhao',55],['sunquan','zhugejin',70],
  ['cao','xiahoudun',85],['cao','xiahouyuan',80],['cao','dianwei',80],['cao','xuchu',75],['cao','guojia',85],['cao','xunyu',70],['cao','xunyou',70],['cao','chengyu',70],
  ['cao','caoren',85],['cao','caohong',85],['caoren','caohong',80],['cao','yuejin',70],['cao','yujin',65],['cao','lidian',60],['cao','zhangliao',60],['cao','guanyu',40],
  ['xiahoudun','xiahouyuan',90,1],['caopi','simayi',70],['simayi','simashi',100],['simayi','simazhao',100],['simayi','dengai',60],['caorui','caozhen',70],
  ['zhangliao','guanyu',55],['zhaoyun','guanyu',60],['zhangfei','zhugeliang',15],
  ['lvbu','gaoshun',70],['lvbu','chengong',60],['lvbu','zhangliao',60],['dongzhuo','lvbu',30],['dongzhuo','liru',80],['dongzhuo','huaxiong',60],['lijue','guosi',50],
  ['mateng','machao',100],['machao','pangde',80],['machao','madai',90],['mateng','hansui',40],['yuanshao','yanliang',70],['yuanshao','wenchou',70],['yanliang','wenchou',85,1],
  ['yuanshao','tianfeng',40],['yuanshao','jushou',50],['yuanshao','yuanshang',90],['yuanshang','yuantan',-30],['liubiao','kuaiyue',70],['liubiao','caimao',60],['zhangxiu','jiaxu',80],['kongrong','taishici',60]
];
const TRAITS = {
  '맹장':'무용 판정 +10', '지장':'지략 판정 +10', '명장':'전투력 상승', '인덕':'인망 판정 +10 · 신뢰 상승 +20%',
  '강철':'체력 손실 -40% · 전사하지 않음', '충의':'신뢰 하락 -40%', '기병':'전투 공적 +30%', '장수':'노화가 느림'
};
const ST = { m:'무용', i:'지략', l:'용병', c:'인망', g:'정무' };
const SV = v => Math.max(1, Math.min(100, Math.round(v))); // 능력치는 모두 100점 척도로 보여 준다
const SURNAME2 = ['하후','제갈','사마','태사','공손'];
const GIVEN_M = ['평','흥','통','포','승','준','현','윤','강','휘','염','량','기','운','진','항','적','소','패','의','충','열','곤','현'];
const GIVEN_F = ['화','설','령','연','희','란','영','옥','향','완'];
const NOBLE = ['채','황','변','견','미','하','번','곽'];
// 선택 가능 장수: id, 구분, 해금 명성
const OFFICER_PICKS = [
  ['xiahoudun','wei',0],['zhangliao','wei',0],['xuchu','wei',0],['caoren','wei',200],['xiahouyuan','wei',300],['caohong','wei',300],['dianwei','wei',600],['yujin','wei',600],
  ['xuhuang','wei',900],['zhanghe','wei',1400],['guojia','wei',2000],['xunyu','wei',2700],['dengai','wei',3000],['simayi','wei',3600],
  ['guanyu','shu',0],['zhangfei','shu',0],['zhaoyun','shu',0],['guanping','shu',300],['machao','shu',300],['madai','shu',600],['huangzhong','shu',600],['weiyan','shu',900],
  ['masu','shu',900],['xushu','shu',1400],['fazheng','shu',1400],['pangtong','shu',2000],['jiangwei','shu',2700],['zhugeliang','shu',3600],
  ['zhouyu','wu',0],['ganning','wu',0],['taishici','wu',0],['chengpu','wu',300],['xusheng','wu',600],['huanggai','wu',600],['zhoutai','wu',900],['dingfeng','wu',900],
  ['zhuhuan','wu',1200],['lingtong','wu',1400],['lusu','wu',2000],['lumeng','wu',2700],['luxun','wu',3600]
];
const QUN_PICKS = [['lvbu','qun',0],['huaxiong','qun',300],['gaoshun','qun',600],['chengong','qun',600],['zhangren','qun',900],['menghuo','qun',900],['jiaxu','qun',1200],['tianfeng','qun',1400]];
const LEADERS = { wei:['cao','caopi','caorui'], shu:['liubei','liushan'], wu:['sunjian','sunce','sunquan'] };
const KINGDOM = { reg:['회귀자','회','#7a3b2a'], wei:['위','위','#2f5d9e'], shu:['촉','촉','#2f8a57'], wu:['오','오','#c2412d'], qun:['군웅','군','#6b5a4a'], ruler:['군주','군','#26201c'] };
function startYearFor(id, sc){ const r = PEOPLE_RAW.find(x => x[0]===id); return Math.max(sc, r[11] || r[4]+16); }
function picksFor(tab, sc){
  const S = SCEN[sc], rulers = Object.values(S.rulers);
  const ok = id => { const r = PEOPLE_RAW.find(x => x[0]===id); return r && r[5] >= sc && startYearFor(id, sc) <= sc + 18; };
  if (tab==='ruler') return S.picks.filter(([id]) => ok(id)).map(([id,cost]) => ({ id, cost, ruler:true }));
  const base = (tab==='qun' ? QUN_PICKS : OFFICER_PICKS.filter(o => o[1]===tab)).map(([id,,cost]) => ({ id, cost }));
  const lead = (LEADERS[tab]||[]).filter(id => !rulers.includes(id)).map(id => ({ id, cost:0 }));
  return [...lead, ...base.filter(o => !rulers.includes(o.id))].filter(o => ok(o.id));
}
const ALL_PICKS = () => { const m = {}; for (const sc of SCEN_YEARS) for (const t of ['wei','shu','wu','qun','ruler']) for (const o of picksFor(t, sc)) if (!(o.id in m) || o.cost < m[o.id]) m[o.id] = o.cost; return m; };

const TERR_INFO = { plain:['평지','돌격 +15%'], mountain:['산지','기습 +25% · 돌격 -15%'], river:['강','화공 +20% · 강을 건너는 공격군 -10% (오 제외)'], pass:['관문','수비군 +25%'] };
const UNITS = { cav:['기병','기'], spear:['창병','창'], bow:['궁병','궁'], navy:['수군','선'] };
const UBEATS = { spear:'cav', cav:'bow', bow:'spear' };
const UTERR = { plain:{ cav:1.2, spear:1, bow:1, navy:.75 }, mountain:{ cav:.8, spear:1.05, bow:1.15, navy:.75 },
  river:{ cav:.85, spear:.95, bow:1.05, navy:1.3 }, pass:{ cav:.9, spear:1.15, bow:1.1, navy:.75 } };
const USYN = { cav:{ charge:1.15, ambush:1.1 }, bow:{ fire:1.15 }, spear:{ wall:1.15 }, navy:{ fire:1.1 } };
const APT_MUL = { S:1.15, A:1.05, B:.95, C:.85 };
// 기병, 창병, 궁병, 수군 적성
const APT = { machao:'SBCC', mateng:'SBCC', pangde:'ABCC', lvbu:'SACC', gongsunzan:'SBBC', zhaoyun:'SABB', zhangliao:'SABB', xiahouyuan:'SBAC',
  yanliang:'SBCC', wenchou:'SBCC', guanyu:'SSBA', zhangfei:'ASCB', gaoshun:'BSBC', dianwei:'BSCC', xuchu:'BACC', huangzhong:'BBSB', taishici:'ABSB',
  zhugeliang:'CBSB', ganning:'BBBS', zhouyu:'BBAS', lumeng:'BABS', luxun:'BBAA', huanggai:'BBBA', zhoutai:'BABA', lingtong:'BBBA', chengpu:'BABA',
  caimao:'CBBA', wenpin:'BABA', sunjian:'ABBA', madai:'SBCC', zhangxiu:'ABBC', guanping:'ABBB', guanxing:'SBBC', zhangbao:'BSBC', yujin:'BSBC', yuejin:'ABCC', zhuhuan:'BABA', dingfeng:'BABA', xusheng:'BABA', panzhang:'BBBA', jiangqin:'BBBA', zhuran:'BABA', menghuo:'BSCC', caoren:'BSBC', caohong:'ABCC', zhangren:'BBAC', huangzu:'CBBA', chengong:'CBAC', wangping:'BABC', dengai:'ABAC', guohuai:'BABC', haozhao:'BSAC', sunce:'SBBA', sunquan:'BBBA', weiyan:'BSBC', jiangwei:'ABAC', xuhuang:'BSBC', zhanghe:'AABC', caoren:'BSBC',
  xiahoudun:'AABC', cao:'AABB', liubei:'BABC', dongzhuo:'ABCC', huaxiong:'ABCC', hansui:'ABCC', yanyan:'BBSC', zhangren:'BBAC' };
function aptOf(p, u){
  if (!p) return 'B';
  const up = g => ({ C:'B', B:'A', A:'S', S:'S' })[g], tk = { cav:'gima', bow:'gung', navy:'sujeon' }[u];
  const a0 = aptBase(p, u); return tk && hasT(p, tk) ? up(a0) : a0;
}
function aptBase(p, u){
  const k = { cav:0, spear:1, bow:2, navy:3 }[u];
  if (APT[p.id]) return APT[p.id][k];
  const v = u==='cav' ? p.m*.6+p.l*.4 : u==='spear' ? p.l*.6+p.m*.4 : u==='bow' ? p.i*.35+p.l*.35+p.m*.3 : p.l*.5+p.i*.5 - (['wu','lb'].includes(p.fac) ? 0 : 15);
  return v>=90 ? 'S' : v>=78 ? 'A' : v>=62 ? 'B' : 'C';
}
const aptLine = p => Object.keys(UNITS).map(u => `${UNITS[u][0][0]}${aptOf(p,u)}`).join(' ');
function unitMul(s, foe, tac, cid){
  if (!s.u) return 1;
  let k = APT_MUL[s.apt||'B'] * UTERR[TERRAIN[cid]][s.u] * ((USYN[s.u]||{})[tac] || 1);
  if (foe && foe.u){ if (UBEATS[s.u]===foe.u) k *= 1.25; else if (UBEATS[foe.u]===s.u) k *= .8; }
  return k;
}
function unitScore(s, u, cid, foeU){
  const p = s.gid ? person(s.gid) : null;
  let k = APT_MUL[aptOf(p, u)] * UTERR[TERRAIN[cid]][u] * (u==='cav' ? Horse.mul({ hs:s.hs, fid:s.fid, u }, cid) : 1);
  if (foeU){ if (UBEATS[u]===foeU) k *= 1.25; else if (UBEATS[foeU]===u) k *= .8; }
  return k;
}
function aiUnit(s, cid, foeU){
  const opts = Object.keys(UNITS).map(u => [u, unitScore(s, u, cid, foeU) * rnd(.92, 1.08)]).sort((a,b)=>b[1]-a[1]);
  return opts[0][0];
}
function setUnit(s, u){ s.u = u; s.apt = aptOf(s.gid ? person(s.gid) : null, u); }
function terrMul(cid, tac, isDef, fid){
  const t = TERRAIN[cid]; let k = 1;
  if (t==='plain' && tac==='charge') k *= 1.15;
  if (t==='mountain'){ if (tac==='ambush') k *= 1.25; if (tac==='charge') k *= .85; }
  if (t==='river'){ if (tac==='fire') k *= 1.2; if (!isDef && fid!=='wu') k *= .9; }
  if (t==='pass' && isDef) k *= 1.25;
  return k;
}

/* UTIL */
const rnd = (a,b) => a + Math.random()*(b-a);
const ri = (a,b) => Math.floor(rnd(a,b+1));
const pick = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const clamp = (v,a=0,b=100) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const fmt = n => Math.round(n).toLocaleString();
/* 조사 자동 맞춤: "이(가)·을(를)·은(는)·와(과)·(으)로·(이)라" 를 앞 글자 받침에 맞춰 바꾼다 */
function JF(s){
  if (typeof s!=='string' || s.indexOf('(')<0) return s;
  return s.replace(/([가-힣0-9A-Za-z])((?:\s?<\/[a-z0-9]+>)*)(이\(가\)|을\(를\)|은\(는\)|와\(과\)|과\(와\)|\(으\)로|\(이\)라)/g, (m, ch, tags, jo) => {
    const c = ch.charCodeAt(0); let f = 1;
    if (c>=0xAC00 && c<=0xD7A3) f = (c-0xAC00)%28;
    else if (c>=48 && c<=57) f = [16,8,0,16,0,0,1,8,8,0][c-48];
    else f = /[lmnLMNrR]/.test(ch) ? (/[lL]/.test(ch) ? 8 : 16) : 0;
    const r = { '이(가)':f?'이':'가', '을(를)':f?'을':'를', '은(는)':f?'은':'는', '와(과)':f?'과':'와', '과(와)':f?'과':'와', '(으)로':(f && f!==8)?'으로':'로', '(이)라':f?'이라':'라' }[jo];
    return ch + tags + r; });
}
if (typeof Element!=='undefined'){ const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if (d && d.set) Object.defineProperty(Element.prototype, 'innerHTML', { get:d.get, set(v){ d.set.call(this, JF(v)); }, configurable:true }); }
function J(w, t){
  const c = w.charCodeAt(w.length-1), h = c>=0xAC00 && c<=0xD7A3, f = h ? (c-0xAC00)%28 : 0;
  const tbl = { '이':['이','가'], '을':['을','를'], '은':['은','는'], '과':['과','와'], '으로':[f===8?'로':'으로','로'] };
  return w + (f ? tbl[t][0] : tbl[t][1]);
}
const surnameOf = n => SURNAME2.find(s => n.startsWith(s)) || n[0];

