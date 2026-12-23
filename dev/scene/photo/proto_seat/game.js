/* 자리 소동 맛보기: 화면과 진행. 규칙은 rules.js */
{
const $=i=>document.getElementById(i),wait=ms=>new Promise(r=>setTimeout(r,ms));
let LG='ko';const T=(k,z)=>LG==='ko'?k:z;
const U=c=>c.toUpperCase();/* 소문자는 잠든 친구 */
/* 이름, 버릇, 너비(%), 그림 [평소/웃음, 못 웃음, 깜짝] */
const WHO={
 T:{n:['탄탄','团团'],w:27,a:['tuantuan','cam_fog','tuantuan'],j:'tt_cheer',z:'tuantuan_sleep',h:['만두 냄새가 나요. 내가 움직이면 고양이가 옆으로 달려와요!','身上有包子香。我一动，猫咪就会跑到我旁边！']},
 C:{n:['고양이','猫咪'],w:29,a:['cat_dry','cat_wet','cat_dry'],h:['탄탄 바로 옆이어야 웃어요. 탄탄이 움직이면 따라 달려가요!','要坐在团团旁边才会笑。团团一动就跟着跑！']},
 D:{n:['둥둥','墩墩'],w:41,a:['dundun','dundun','dundun'],h:['덩치가 커서 앞줄에 서면 뒷사람을 가려요. 앉으면 쿵! 옆줄 친구들 앞뒤가 바뀌어요.','块头大，站前排会挡住后面的人。一坐下就“咚”！旁边那列的朋友前后对调。']},
 L:{n:['리리','栗栗'],w:21,a:['lili_joy','lili_worry','lili_shock'],h:['키가 작아서 앞줄에 서야 얼굴이 보여요.','个子小，要站前排才看得见脸。']},
 K:{n:['콕콕이','刺刺'],w:28,a:['cici_joy','cici_joy','cici_shock'],h:['가시가 있어서 바로 옆 친구가 따가워해요. 푹신한 둥둥은 괜찮아요.','身上有刺，会扎到旁边的朋友。毛茸茸的墩墩不怕。']},
 Z:{n:['쫑쫑','啄啄'],w:27,a:['zhuozhuo','zhuozhuo','zhuozhuo'],h:['깜짝 놀라기 대장! 누가 바로 옆에 오면 앞뒤로 날아가 버려요.','特别容易受惊！有人来到旁边，就会前后飞走。']},
 W:{n:['방울이','滴滴'],w:24,a:['didi','didi_sick','didi'],h:['나는 어디든 좋아요!','我站哪里都可以！']},
 S:{n:['반짝','闪闪'],w:22,a:['shanshan','shan_scared','shanshan'],h:['나는 어디든 좋아요!','我站哪里都可以！']},
 P:{n:['펑펑','砰砰'],w:24,a:['pengpeng','peng_shock','peng_shock'],h:['나는 어디든 좋아요!','我站哪里都可以！']}};
/* intro: 판을 처음 열 때 소개할 친구. 비우면 WHO의 버릇을 쓴다 */
const LV=[
 {t:['설날 가족사진','春节全家福'],n:2,s:'TWDL',bg:'spring_bg',intro:[['D','덩치가 커요. 앞줄에 서면 뒤에 선 친구가 안 보여요.','块头大。站前排，后面的朋友就看不见了。'],['L','키가 작아요. 앞줄에 서야 보여요.','个子小。要站前排才看得见。'],['T','만두 요리사예요. 우리 게임의 주인공!','包子小厨师，我们的主角！'],['W','물방울 친구예요. 어디 서도 좋아해요.','水滴朋友，站哪里都开心。']],tip:'D',say:['탄탄이 둥둥 뒤에 가려졌어요! 둥둥을 위로 밀어 보세요.','团团被墩墩挡住了！把墩墩往上推推看。']},
 {t:['가게 개업 사진','开张纪念照'],n:3,s:'LPCWST',bg:'l1_bg2',intro:[['C'],['P','폭죽 만드는 장난꾸러기. 어디 서도 좋아해요.','爱热闹的小调皮，站哪里都开心。'],['S','반짝반짝 등불 친구. 어디 서도 좋아해요.','亮晶晶的灯笼朋友，站哪里都开心。']],tip:'C',say:['고양이는 탄탄 바로 옆에 있고 싶어 해요.','猫咪想待在团团旁边。']},
 {t:['꽃가게 단체사진','花店合影'],n:3,s:'TCSDLW',bg:'flower_bg',tip:'D',say:['이번엔 둥둥과 고양이가 같이 왔어요. 소동을 조심하세요!','这次墩墩和猫咪一起来了，小心混乱！']},
 {t:['우체부 쫑쫑이 왔어요','邮递员啄啄来了'],n:3,s:'TCWLDZ',bg:'s2_p_hill',intro:[['Z']],o:{who:'T',row:1,t:['탄탄은 꼭 앞줄에!','团团一定要站前排！']}},
 {t:['콕콕이네 집들이','刺刺的新家'],n:3,s:'LCDTWK',bg:'s2_p_home',intro:[['K']]},
 {t:['동네 기념사진','小镇纪念照'],n:3,s:'TCKLDZ',bg:'s2_p_hall',o:{who:'T',seat:4,t:['탄탄은 앞줄 한가운데!','团团要站在前排正中间！']}},
 {pre:1,t:['늦잠 잔 탄탄','睡懒觉的团团'],n:3,s:'DCZtLW',bg:'spring_bg',intro:[['t','쿨쿨 자고 있어요. 손으로는 못 밀어요. 소동에 휘말려야 깨요!','呼呼大睡，用手推不动。被卷进混乱里才会醒！']],tip:'t',say:['둥둥의 쿵! 이나 쫑쫑의 푸드덕! 으로 탄탄을 깨워 보세요.','用墩墩的“咚”或啄啄的“扑棱棱”叫醒团团吧。']},
 {pre:1,t:['여덟 명이 모였어요','八个朋友到齐了'],n:4,s:'WDKCZLST',bg:'s2_p_hall'},
 {pre:1,t:['잠꾸러기와 대소동','瞌睡虫大混乱'],n:4,s:'KStDWZCL',bg:'flower_bg',o:{who:'Z',edge:1,t:['쫑쫑은 맨 끝자리에!','啄啄要站在最边上！']}}];
const WHY={sleep:['쿨쿨…','呼呼…'],big:['안 보여!','看不见！'],small:['앞줄 갈래!','我要去前排！'],food:['만두 어디?','包子呢？'],prick:['따가워!','好扎！'],order:['여기 아닌데?','不是这里吧？']};
const SHOT={sleep:['자는 척 아니에요','我真的睡着了'],big:['둥둥 독사진','墩墩的个人照'],small:['리리를 찾아라','栗栗在哪里？'],food:['삐친 고양이','猫咪生气了'],prick:['아야! 따끔한 사진','哎哟！扎到了'],order:['주문이랑 다른데요?','跟说好的不一样'],mess:['이게 단체사진이야?','这也叫合影？'],chaos:['소동 순간 포착!','抓拍混乱瞬间！'],all:['드디어 한자리에!','终于到齐啦！'],jump:['다 같이 폴짝!','一起跳！']};
const KEY='seat-proto-1';let SV={star:{},alb:{},seen:{},log:{play:0,clear:0,replay:0,hint:0,undo:0,extra:0,t:0},snd:true};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o)SV={...SV,...o,log:{...SV.log,...o.log}};LG=SV.lang||'ko';}catch(e){}
const save=()=>{try{SV.lang=LG;localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}};
/* 소리 */
const AU={};for(const k of['tap','pick','nope','solve','shutter','print','gold','meow','hint','page'])(AU[k]=new Audio(`sfx/${k}.mp3`)).preload='auto';
const bgm=new Audio('sfx/play.mp3');bgm.loop=true;bgm.volume=.25;
const tone=k=>{if(!SV.snd)return;const a=AU[k];try{a.currentTime=0;a.play().catch(()=>{});}catch(e){}};
const music=()=>{if(SV.snd&&!document.hidden)bgm.play().catch(()=>{});else bgm.pause();};
document.addEventListener('visibilitychange',music);addEventListener('pointerup',music,{once:true});

const img=k=>`img/${k}.webp`,st=$('stage');
let G=null,E={},busy=false,sel=null,idx=0,tick=Date.now();
const seat=(p,n)=>({x:n===2?(p%n?70:30):n===4?[14,38,62,86][p%n]:[19,50,81][p%n],y:p<n?25:6,back:p<n});
const wide=(c,n)=>WHO[U(c)].w*(n===4?.8:1);
const zOf=(c,p,n)=>(p<n?1:10)+(U(c)==='D'?0:p%2?2:1);
function pose(c,bad,joy){const w=WHO[U(c)];return Rules.asleep(c)?w.z:joy&&w.j?w.j:w.a[bad?1:0];}
/* 사진 한 장 그리기 (사진첩에도 같은 함수를 쓴다) */
function shotHTML(ph){const n=ph.n;return `<div class="shot" style="background-image:url(${img(ph.bg)})"><div class="bench"></div>${ph.s.map((c,p)=>{const q=seat(p,n),bad=ph.bad.includes(U(c)),up=ph.jump?9+(p*37%7):ph.chaos?(p*53%4)*5:0,rot=ph.chaos?(p*71%5-2)*9:0;return `<span class="c" style="left:${q.x}%;bottom:${q.y+up}%;width:${wide(c,n)}%;z-index:${zOf(c,p,n)}"><img alt="" src="${img(ph.chaos&&!Rules.asleep(c)?WHO[U(c)].a[2]:pose(c,bad,!bad))}" style="rotate:${rot}deg"></span>`;}).join('')}</div>`;}
const photo=(ph,cls='')=>`<figure class="photo ${cls}">${shotHTML(ph)}<figcaption>${T(...SHOT[ph.k])}</figcaption></figure>`;
function snap(k,o={}){const ph={k,s:G.s.slice(),n:G.n,bg:G.bg,bad:Object.keys(Rules.trouble(G.s,G.n,G.o)),...o};const isNew=!SV.alb[k];SV.alb[k]=ph;save();return{ph,isNew};}

function start(i,extra){if(i>=0){idx=i;const L=LV[i];G={i,t:L.t,n:L.n,s:[...L.s],bg:L.bg,o:L.o,tip:L.tip,say:L.say,intro:L.intro};if(SV.star[i])SV.log.replay++;}
 else{idx=-1;SV.log.extra++;G={i:-1,...extra};}
 SV.log.play++;save();G.s0=G.s.slice();G.min=Rules.solve(G.s,G.n,G.o).d;G.hist=[];G.moves=0;busy=false;sel=null;$('veil').hidden=true;build();dr=pend=null;if(G.intro&&!SV.seen['i'+i])intro(i);else begin();}
function begin(){if(G.tip)tip(G.tip,G.say);if(G.i===0&&!SV.star[0]){const h=document.createElement('div');h.id='hand';st.append(h);}}
/* 한 판 더: 풀 수 있고 3수 이상인 배치를 그때그때 뽑는다 */
function extraLevel(){const four=Math.random()<.3,n=four?4:3,casts=four?['TCDLKZWS','TCDLKZWP','tCDLKZWS']:['tCDLKZ','tCDLWZ','TCDLZW','KDTCLW','TCDLKZ','TCDLKS','TPDLZC'],os=[null,LV[3].o,LV[5].o,{who:'Z',edge:1,t:['쫑쫑은 맨 끝자리에!','啄啄要站在最边上！']},{who:'L',seat:4,t:['오늘은 리리가 한가운데!','今天栗栗站正中间！']}],bgs=LV.slice(1).map(l=>l.bg),r=a=>a[Math.random()*a.length|0];
 for(let k=0;k<400;k++){const s=[...r(casts)];for(let i=s.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]];}const o=r(os);if(o&&(!s.some(c=>U(c)===o.who)||o.seat!==undefined&&four))continue;const v=Rules.solve(s,n,o,4);if(v&&v.d>=3&&v.d<=4)return{t:['오늘의 소동','今天的小混乱'],n,s,bg:r(bgs),o};}
 return{t:LV[5].t,n:3,s:[...LV[5].s],bg:LV[5].bg,o:LV[5].o};}

function build(){st.style.backgroundImage=`url(${img(G.bg)})`;st.innerHTML='<div class="bench"></div>';E={};
 for(const x of G.s){const c=U(x),b=document.createElement('button');b.className='c idle';b.dataset.c=c;b.style.cssText=`width:${wide(c,G.n)}%;--d:${-Math.random()*2.6}s`;b.innerHTML='<img alt=""><span class="nm"></span>';b.setAttribute('aria-label',T(...WHO[c].n));st.append(b);E[c]=b;}
 const f=document.createElement('div');f.id='flash';st.append(f);place(G.s);faces();hud();}
function place(s){s.forEach((x,p)=>{const q=seat(p,G.n),e=E[U(x)];e.style.left=q.x+'%';e.style.bottom=q.y+'%';e.style.zIndex=zOf(x,p,G.n);e.classList.toggle('back',q.back);});}
const face=(c,k)=>{E[c].firstChild.src=img(k);E[c].pose=k;};
const cls=(c,k)=>{E[c].className='c '+k+(E[c].classList.contains('back')?' back':'');};
function clear(q){st.querySelectorAll(q).forEach(e=>e.remove());}
const where=c=>G.s.findIndex(x=>U(x)===c);
function bubble(c,txt){const q=seat(where(c),G.n),b=document.createElement('div');b.className='b';b.textContent=txt;b.style.left=Math.min(87,Math.max(13,q.x))+'%';
 const m=MASK[E[c].pose],h=E[c].offsetWidth*m.h/m.w/st.clientHeight*100;b.style.top=Math.max(9,100-q.y-h+(q.back?-6:4))+'%';st.append(b);return b;}
function faces(){clear('.b');const m=Rules.trouble(G.s,G.n,G.o),win=!Object.keys(m).length;for(const x of G.s){const c=U(x);face(c,pose(x,c in m,win));cls(c,win?'joy':'idle');E[c].lastChild.textContent=T(...WHO[c].n);if(c in m)bubble(c,T(...WHY[m[c]]));}
 G.smile=G.s.length-Object.keys(m).length;
 G.win=win;$('shoot').className=win?'ready':'';shootText();}
function shootText(){$('shoot').innerHTML=G.win?`${T('하나, 둘, 셋!','一、二、三！')}<small>${T('모두 웃고 있어요. 지금 찍어요!','大家都笑了，快拍！')}</small>`:`${T('찰칵!','咔嚓！')}<small>${T('엉망이어도 찍을 수 있어요','乱糟糟也能拍')}</small>`;}
const starStr=k=>'★'.repeat(k)+'<i>'+'★'.repeat(3-k)+'</i>';
function hud(){$('title').textContent=T(...G.t);$('sub').textContent=(G.i<0?T('끝없는 판','无限关卡'):LV[G.i].pre?T(`뒤쪽 미리보기 ${G.i-5}`,`后期预览 ${G.i-5}`):T(`${G.i+1}판`,`第${G.i+1}关`))+' · '+T('판 고르기','选关');$('lang').textContent=T('中文','한국어');$('help').setAttribute('aria-label',T('놀이 방법','玩法'));$('albumB').textContent=T('사진첩','相册');
 $('order').innerHTML=(G.o?`<img alt="" src="${img(pose(G.o.who))}"><p>${T('오늘의 주문: ','今天的要求：')}${T(...G.o.t)}</p>`:`<p>${T('모두 웃게 자리를 바꿔 주세요','换换位置，让大家都笑起来')}</p>`)+`<b>${T(`웃는 친구 ${G.smile}/${G.s.length}`,`笑脸 ${G.smile}/${G.s.length}`)}<small>${T(`${G.moves}번 밀었어요 (별 셋: ${G.min}번)`,`推了${G.moves}次（三星：${G.min}次）`)}</small></b>`;
 $('undo').textContent=T('되돌리기','撤销');$('hint').textContent=T('힌트','提示');$('again').textContent=T('처음부터','重来');$('undo').disabled=!G.hist.length;}
function tip(c,say){clear('#tip');const d=document.createElement('div');d.id='tip';d.innerHTML=`<img alt="" src="${img(pose(c))}"><span>${say?T(...say):T(...WHO[U(c)].n)+': '+T(...WHO[U(c)].h)}</span>`;st.append(d);}
function boom(c,txt){const q=seat(where(c),G.n),d=document.createElement('div');d.className='boom';d.textContent=txt;d.style.left=Math.min(80,Math.max(20,q.x))+'%';d.style.top=(q.back?52:70)+'%';st.append(d);setTimeout(()=>d.remove(),620);}
function act(c,k){const e=E[c];if(!e)return;cls(c,'');void e.offsetWidth;cls(c,k);}

async function move(a,b){if(busy)return;busy=true;const me=G;clear('.spot');clear('#tip');clear('#hand');clear('.b');sel=null;const r=Rules.run(G.s,a,b,G.n);G.hist.push(G.s);G.moves++;hud();
 $('shoot').className='';G.win=false;shootText();
 for(const q of r.steps){if(G!==me)return;const old=G.s;G.s=q.s;G.mid=r.steps.length>1;const moved=q.s.filter((c,p)=>old[p]!==c).map(U);
  if(q.k==='thud'){act('D','thud');tone('nope');boom('D',T('쿵!','咚！'));st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake');await wait(130);}
  if(q.k==='run'){tone('meow');}
  if(q.k==='fly')tone('page');if(q.k==='move')tone('pick');
  for(const c of moved){if(!Rules.asleep(q.s[where(c)]))face(c,WHO[c].a[2]);act(c,'hop');}
  place(q.s);if(q.woke)for(const c of q.woke)bubble(c,T('앗, 깼다!','啊，醒了！'));if(q.k==='run')bubble('C',T('만두다!','包子！'));if(q.k==='fly')bubble('Z',T('푸드덕!','扑棱棱！'));
  await wait(q.k==='move'?320:500);clear('.b');}
 if(G!==me)return;G.mid=false;busy=false;faces();hud();if(G.win)tone('solve');
 /* 처음 겪은 소동은 왜 그랬는지 알려 준다 */
 const nw=r.steps.find(q=>TEACH[q.k]&&!SV.seen[q.k]);if(nw){SV.seen[nw.k]=1;save();tip(nw.who,TEACH[nw.k]);}
 if(pend){const e=pend;pend=null;grab(e);}}
const TEACH={thud:['쿵! 둥둥이 자리를 옮기면 바로 옆 친구들의 앞뒤가 바뀌어요.','咚！墩墩一换位置，旁边的朋友就会前后对调。'],run:['만두다! 탄탄이 움직이면 고양이가 옆으로 달려와요.','包子！团团一动，猫咪就会跑到旁边。'],fly:['푸드덕! 누가 옆에 오면 쫑쫑은 앞뒤로 날아가요.','扑棱棱！有人来到旁边，啄啄就会前后飞走。']};

/* 손가락: 밀면 그쪽 친구와 바꾸고, 톡 누르면 버릇을 보여 준다 */
let dr=null,pend=null;
const nbr=p=>Rules.legal(G.s,G.n).filter(q=>q.includes(p)).map(q=>q[0]===p?q[1]:q[0]);
function spots(p,on){clear('.spot');for(const t of nbr(p)){const q=seat(t,G.n),d=document.createElement('div');d.className='spot'+(t===on?' on':'')+(q.back?'':' f');d.style.left=q.x+'%';d.style.bottom=q.y+'%';st.append(d);}}
/* 눈에 보이는 것을 그대로 잡는다: 이름표 → 그림의 색칠된 곳(masks.js) → 가장 가까운 그림 */
function pick(x,y){const l=Object.values(E).sort((a,b)=>b.style.zIndex-a.style.zIndex);
 for(const e of l){const r=e.lastChild.getBoundingClientRect();if(x>r.left-4&&x<r.right+4&&y>r.top-5&&y<r.bottom+5)return e;}
 let best=null,bd=st.clientWidth*.07;
 for(const e of l){const m=MASK[e.pose],r=e.getBoundingClientRect(),cw=r.width/m.w,ch=r.height/m.h,cx=Math.floor((x-r.left)/cw),cy=Math.floor((y-r.top)/ch);
  if(cx>=0&&cy>=0&&cx<m.w&&cy<m.h&&m.b[cy*m.w+cx]==='1')return e;
  for(let i=0;i<m.b.length;i++)if(m.b[i]==='1'){const d=Math.hypot(r.left+(i%m.w+.5)*cw-x,r.top+((i/m.w|0)+.5)*ch-y);if(d<bd){bd=d;best=e;}}}
 return best;}
function grab(e){const b=pick(e.clientX,e.clientY);if(!b||dr||st.querySelector('#count'))return;const c=b.dataset.c,p=where(c);
 if(Rules.asleep(G.s[p])){sel=null;clear('.spot');tone('nope');act(c,'no');tip(G.s[p],['쿨쿨… 손으로는 못 밀어요. 옆에서 소동을 일으켜 깨워 주세요!','呼呼……用手推不动，在旁边制造混乱叫醒他吧！']);return;}
 dr={c,p,x:e.clientX,y:e.clientY,id:e.pointerId,to:-1,far:0};try{st.setPointerCapture(e.pointerId);}catch(_){}clear('#hand');tone('tap');b.classList.add('drag');spots(p);}
/* 소동이 도는 중에 누르면 기억해 두었다가 끝나자마자 잡는다 */
st.addEventListener('pointerdown',e=>{if(busy){pend={clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId};return;}grab(e);});
st.addEventListener('pointermove',e=>{if(pend&&pend.pointerId===e.pointerId)return;if(!dr||e.pointerId!==dr.id)return;const w=st.clientWidth,dx=(e.clientX-dr.x)/w*100,dy=(e.clientY-dr.y)/w*100,q=seat(dr.p,G.n);dr.far=Math.max(dr.far,Math.hypot(dx,dy));E[dr.c].style.left=q.x+dx+'%';E[dr.c].style.bottom=q.y-dy+'%';E[dr.c].style.zIndex=50;
 let to=-1;if(Math.hypot(dx,dy)>5){const h=Math.abs(dx)>Math.abs(dy),t=h?dr.p+(dx>0?1:-1):dr.p+(dy>0?G.n:-G.n);if(nbr(dr.p).includes(t))to=t;}if(to!==dr.to){dr.to=to;spots(dr.p,to);}});
function up(e){pend=null;if(!dr||e.pointerId!==dr.id)return;const d=dr;dr=null;E[d.c].classList.remove('drag');clear('.spot');place(G.s);if(e.type==='pointercancel')return;
 if(d.to>=0){move(d.p,d.to);return;}
 if(d.far<=5){if(sel!==null&&sel!==d.p&&nbr(sel).includes(d.p)){move(sel,d.p);return;}sel=sel===d.p?null:d.p;if(sel!==null){spots(sel);tip(d.c);}else clear('#tip');}
 else{sel=null;tone('nope');act(d.c,'no');}}
st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
/* 글자판으로 고르기 */
st.addEventListener('click',e=>{if(e.detail!==0||busy)return;const b=e.target.closest('.c');if(!b)return;const p=where(b.dataset.c);if(Rules.asleep(G.s[p])){act(b.dataset.c,'no');return;}if(sel!==null&&nbr(sel).includes(p)){move(sel,p);return;}sel=p;spots(p);tip(b.dataset.c);});

$('undo').onclick=()=>{if(busy||!G.hist.length)return;G.s=G.hist.pop();G.moves--;SV.log.undo++;sel=null;clear('.spot');clear('#tip');tone('tap');place(G.s);faces();hud();save();};
$('again').onclick=()=>{if(busy)return;G.s=G.s0.slice();G.hist=[];G.moves=0;sel=null;clear('.spot');clear('#tip');tone('tap');place(G.s);faces();hud();};
$('hint').onclick=()=>{if(busy||G.win)return;const v=Rules.solve(G.s,G.n,G.o);if(!v)return;SV.log.hint++;save();tone('hint');const[a,b]=v.first;sel=null;clear('.spot');clear('#tip');for(const p of[a,b]){const q=seat(p,G.n),d=document.createElement('div');d.className='spot on'+(q.back?'':' f');d.style.left=q.x+'%';d.style.bottom=q.y+'%';st.append(d);act(U(G.s[p]),'no');}
 const d=document.createElement('div');d.id='tip';d.textContent=T(`${WHO[G.s[a]].n[0]} ↔ ${WHO[G.s[b]].n[0]}! 이다음엔 ${v.d-1}번 남아요.`,`${WHO[G.s[a]].n[1]} ↔ ${WHO[G.s[b]].n[1]}！之后还剩${v.d-1}步。`);st.append(d);};
const flash=()=>{const f=$('flash');f.className='';void f.offsetWidth;f.className='go';tone('shutter');};
const MESS=['sleep','big','prick','food','small','order'];
$('shoot').onclick=()=>{if(st.querySelector('#count'))return;
 if(busy){if(G.mid){const r=snap('chaos',{chaos:1});flash();G.got=1;boom(U(G.s[1]),T('포착!','抓拍！'));}return;}
 if(G.win){countdown();return;}
 const m=Object.values(Rules.trouble(G.s,G.n,G.o));const k=m.length>=4?'mess':MESS.find(x=>m.includes(x)&&!SV.alb[x])||MESS.find(x=>m.includes(x));const r=snap(k);flash();
 setTimeout(()=>{tone('print');card(`${photo(r.ph)}<h2>${r.isNew?T('웃긴 사진을 모았어요!','收集到一张搞笑照！'):T('또 찍혔어요!','又拍到了！')}</h2><p>${T('아직 못 웃는 친구가 있어요.','还有朋友没笑呢。')}</p><div class="row"><button class="main" data-a="close">${T('계속 바꾸기','继续换位')}</button><button data-a="album">${T('사진첩','相册')}</button></div>`);},350);};
/* 하나 둘 셋: 줄어드는 동그라미가 겹칠 때 누르면 다 같이 뛴다. 놓쳐도 성공 */
async function countdown(){const me=G,b=document.createElement('button');b.id='count';b.innerHTML='<i></i><i></i><b></b>';b.setAttribute('aria-label',T('찰칵','咔嚓'));st.append(b);const ring=b.children[1],num=b.children[2],t0=performance.now(),D=2100;let hit=null,last='';
 b.onpointerdown=e=>{e.stopPropagation();const d=performance.now()-t0;if(d>500&&hit===null)hit=d;};b.onclick=e=>{if(e.detail===0&&hit===null)hit=performance.now()-t0;};
 const sh=$('shoot');const alt=()=>{const d=performance.now()-t0;if(d>500&&hit===null)hit=d;};sh.addEventListener('pointerdown',alt);
 sh.innerHTML=`${T('지금!','按！')}<small>${T('동그라미가 겹칠 때 톡','两个圈重合时点一下')}</small>`;
 while(hit===null&&performance.now()-t0<D+450&&G===me){const d=performance.now()-t0,w=T('하나,둘,셋!','一,二,三！').split(',')[Math.min(2,d/(D/3)|0)];if(w!==last){last=w;num.textContent=w;tone('tap');}ring.style.transform=`scale(${Math.max(.8,1+1.25*(1-d/D))})`;await wait(16);}
 sh.removeEventListener('pointerdown',alt);b.remove();if(G!==me)return;const nice=hit!==null&&Math.abs(hit-D)<260;finish(nice);}
function finish(nice){flash();const k=G.moves<=G.min?3:G.moves<=G.min+2?2:1,r=snap(nice?'jump':'all',nice?{jump:1}:{});SV.log.clear++;if(G.i>=0)SV.star[G.i]=Math.max(SV.star[G.i]||0,k);save();hud();faces();
 const last=G.i===LV.length-1||G.i<0;setTimeout(()=>{tone(k===3?'gold':'print');card(`${photo(r.ph)}<div class="stars">${starStr(k)}</div><h2>${nice?T('딱 맞췄어요!','时机完美！'):T('모두 웃었어요!','大家都笑啦！')}</h2><p>${k===3?T(`${G.moves}번 만에! 가장 적은 수예요.`,`只用了${G.moves}步，最少步数！`):T(`${G.moves}번에 성공. 가장 적은 수는 ${G.min}번이에요.`,`${G.moves}步完成，最少可以${G.min}步。`)}</p><div class="row"><button data-a="retry">${T('다시 하기','再玩一次')}</button><button class="main" data-a="${last?'extra':'next'}">${last?T('한 판 더!','再来一关！'):G.i===5?T('뒤쪽 판 맛보기','试试后期关卡'):T('다음 판','下一关')}</button></div>${last?`<button class="one" data-a="end">${T('그만하고 기록 보기','结束，看记录')}</button>`:''}`);},420);}
function card(h){$('card').innerHTML=h;$('veil').hidden=false;$('card').querySelector('.main')?.focus({preventScroll:true});}
function album(){const ks=Object.keys(SHOT);card(`<h2>${T('소동 사진첩','混乱相册')} ${ks.filter(k=>SV.alb[k]).length} / ${ks.length}</h2><p>${T('소동이 번지는 순간에 찰칵을 눌러 보세요.','混乱发生的瞬间按一下咔嚓试试。')}</p><div id="grid">${ks.map(k=>SV.alb[k]?photo(SV.alb[k]):`<figure class="photo none"><div class="shot">?</div><figcaption>${T('아직 없어요','还没拍到')}</figcaption></figure>`).join('')}</div><button class="one main" data-a="close">${T('돌아가기','返回')}</button><button class="one" data-a="end">${T('시험 기록 보기','查看试玩记录')}</button>`);}
function logText(){const l=SV.log,m=l.t/60000;return T(`놀이 시간 ${m.toFixed(1)}분\n시작한 판 ${l.play} · 성공 ${l.clear}\n깬 판을 또 한 횟수 ${l.replay}\n'한 판 더' 누른 횟수 ${l.extra}\n힌트 ${l.hint} · 되돌리기 ${l.undo}\n별 ${Object.values(SV.star).reduce((a,b)=>a+b,0)} / ${LV.length*3} · 사진 ${Object.keys(SV.alb).length} / 10`,`游玩时间 ${m.toFixed(1)}分钟\n开始 ${l.play}关 · 完成 ${l.clear}关\n通关后重玩 ${l.replay}次\n“再来一关” ${l.extra}次\n提示 ${l.hint} · 撤销 ${l.undo}\n星星 ${Object.values(SV.star).reduce((a,b)=>a+b,0)} / ${LV.length*3} · 照片 ${Object.keys(SV.alb).length} / 10`);}
function end(){card(`<h2>${T('시험 기록','试玩记录')}</h2><div id="log">${logText()}</div><p>${T('이 기록은 이 휴대폰에만 남아요.','记录只保存在这台设备上。')}</p><div class="row"><button data-a="copy">${T('기록 복사','复制记录')}</button><button class="main" data-a="close">${T('돌아가기','返回')}</button></div><button class="one" data-a="reset">${T('기록 지우고 처음부터 (두 번 누르기)','清空记录重新开始（按两次）')}</button>`);}
const line=(c,k,z)=>{const w=WHO[U(c)];return `<li><img alt="" src="${img(pose(c))}"><div><b>${T(...w.n)}</b>${k?T(k,z):T(...w.h)}</div></li>`;};
function intro(i){card(`<h2>${T('오늘 온 친구들','今天来的朋友')}</h2><ul class="who">${LV[i].intro.map(a=>line(...a)).join('')}</ul><button class="one main" data-a="go">${T('사진 찍으러 가요!','去拍照吧！')}</button>`);}
function rule(first){card(`<h2>${T('이렇게 놀아요','怎么玩')}</h2><ol class="how"><li><div class="pic"><img alt="" src="${img('dundun')}"><i class="ar"></i><img alt="" src="${img('lili_joy')}"></div><p>${T('친구를 옆이나 앞뒤로 밀면 자리가 바뀌어요.','把朋友往旁边或前后推，就能换位置。')}</p></li><li><div class="pic"><img alt="" src="${img('tuantuan')}"><img alt="" src="${img('cat_wet')}"></div><p>${T('친구마다 버릇이 있어요. 자리가 마음에 안 들면 찡그리고, 소동도 일으켜요!','每个朋友都有小习惯。不满意会皱眉，还会引发混乱！')}</p></li><li><div class="pic"><img alt="" src="${img('cici_joy')}"><img alt="" src="${img('tt_cheer')}"><img alt="" src="${img('cat_dry')}"></div><p>${T('모두 웃으면 찰칵! 단체사진 완성이에요.','大家都笑了就“咔嚓”！合影完成。')}</p></li></ol><button class="one main" data-a="${first?'first':'close'}">${first?T('시작하기','开始'):T('알겠어요','知道了')}</button>${first?'':`<div class="row"><button data-a="folk">${T('친구들 버릇 보기','看看朋友们的习惯')}</button><button data-a="snd">${SV.snd?T('소리 끄기','关闭声音'):T('소리 켜기','打开声音')}</button></div>`}`);}
function folk(){card(`<h2>${T('동네 친구들','小镇朋友')}</h2><ul class="who">${Object.keys(WHO).map(c=>line(c)).join('')}</ul><button class="one main" data-a="close">${T('돌아가기','返回')}</button>`);}
function levels(){const open=i=>!i||SV.star[i-1]||LV[i].pre,b=i=>`<button data-l="${i}" aria-current="${i===G.i}" ${open(i)?'':'disabled'}>${LV[i].pre?i-5:i+1}<small>${'★'.repeat(SV.star[i]||0)}</small></button>`,done=[0,1,2,3,4,5].every(i=>SV.star[i]);
 card(`<h2>${T('판 고르기','选关')}</h2><p>${T('처음부터 차례대로','从头开始')}</p><div class="lv">${[0,1,2,3,4,5].map(b).join('')}</div><p>${T('나중에 나올 어려운 판 미리보기 (바로 해 볼 수 있어요)','后期难关预览（可以直接玩）')}</p><div class="lv">${[6,7,8].map(b).join('')}</div><button class="one" data-l="x" ${done?'':'disabled'}>${T(done?'한 판 더! (끝없이 나와요)':'한 판 더! (6판을 깨면 열려요)',done?'再来一关！（无限）':'再来一关！（通过6关后开放）')}</button><button class="one main" data-a="close">${T('돌아가기','返回')}</button>`);}
let arm=0;
$('veil').onclick=e=>{const lv=e.target.closest('[data-l]');if(lv&&!lv.disabled){tone('tap');lv.dataset.l==='x'?start(-1,extraLevel()):start(+lv.dataset.l);return;}const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;tone('tap');
 if(a==='close')$('veil').hidden=true;if(a==='go'){SV.seen['i'+G.i]=1;save();$('veil').hidden=true;begin();}if(a==='first'){SV.seen.rule=1;save();start(G.i);}if(a==='folk')folk();if(a==='snd'){SV.snd=!SV.snd;save();music();rule();}if(a==='next')start(G.i+1);if(a==='retry'){if(G.i>=0)start(G.i);else start(-1,{t:G.t,n:G.n,s:G.s0.slice(),bg:G.bg,o:G.o});}if(a==='extra')start(-1,extraLevel());if(a==='album')album();if(a==='end')end();
 if(a==='copy')navigator.clipboard.writeText(logText()).then(()=>b.textContent=T('복사했어요','已复制')).catch(()=>b.textContent=T('글자를 길게 눌러 복사해 주세요','请长按文字复制'));
 if(a==='reset'){if(Date.now()-arm>3000){arm=Date.now();b.textContent=T('한 번 더 누르면 지워져요','再按一次就清空');}else{SV={star:{},alb:{},seen:{},log:{play:0,clear:0,replay:0,hint:0,undo:0,extra:0,t:0},snd:SV.snd};start(0);}}};
$('pickB').onclick=()=>{if(!busy)levels();};$('help').onclick=()=>{if(!busy)rule();};
$('albumB').onclick=()=>{if(!busy)album();};
$('lang').onclick=()=>{if(busy)return;LG=T('zh','ko');document.documentElement.lang=LG==='zh'?'zh-CN':'ko';save();clear('#tip');faces();hud();};
setInterval(()=>{const n=Date.now();if(!document.hidden&&n-tick<3000)SV.log.t+=n-tick;tick=n;save();},1000);
for(const c in WHO)for(const k of new Set([...WHO[c].a,WHO[c].j,WHO[c].z].filter(Boolean)))new Image().src=img(k);
document.documentElement.lang=LG==='zh'?'zh-CN':'ko';
const first=LV.findIndex((_,i)=>!SV.star[i]);start(first<0?0:first);if(!SV.seen.rule){SV.log.play--;rule(1);}
window.__p={pick,get G(){return G;},get busy(){return busy;},seat,start,extraLevel};
}
