/* 자리 소동 맛보기: 화면과 진행. 규칙은 rules.js */
{
const $=i=>document.getElementById(i),wait=ms=>new Promise(r=>setTimeout(r,ms));
let LG='ko';const T=(k,z)=>LG==='ko'?k:z;
/* 이름, 버릇, 너비(%), 그림 [평소/웃음, 못 웃음, 깜짝] */
const WHO={
 T:{n:['탄탄','团团'],w:27,a:['tuantuan','cam_fog','tuantuan'],j:'tt_cheer',h:['만두 냄새가 나요. 내가 움직이면 고양이가 옆으로 달려와요!','身上有包子香。我一动，猫咪就会跑到我旁边！']},
 C:{n:['고양이','猫咪'],w:29,a:['cat_dry','cat_wet','cat_dry'],h:['탄탄 바로 옆이어야 웃어요. 탄탄이 움직이면 따라 달려가요!','要坐在团团旁边才会笑。团团一动就跟着跑！']},
 D:{n:['둥둥','墩墩'],w:41,a:['dundun','dundun','dundun'],h:['덩치가 커서 앞줄에 서면 뒷사람을 가려요. 앉으면 쿵! 옆줄 친구들 앞뒤가 바뀌어요.','块头大，站前排会挡住后面的人。一坐下就“咚”！旁边那列的朋友前后对调。']},
 L:{n:['리리','栗栗'],w:21,a:['lili_joy','lili_worry','lili_shock'],h:['키가 작아서 앞줄에 서야 얼굴이 보여요.','个子小，要站前排才看得见脸。']},
 K:{n:['콕콕이','刺刺'],w:28,a:['cici_joy','cici_joy','cici_shock'],h:['가시가 있어서 바로 옆 친구가 따가워해요. 푹신한 둥둥은 괜찮아요.','身上有刺，会扎到旁边的朋友。毛茸茸的墩墩不怕。']},
 Z:{n:['쫑쫑','啄啄'],w:27,a:['zhuozhuo','zhuozhuo','zhuozhuo'],h:['깜짝 놀라기 대장! 누가 바로 옆에 오면 앞뒤로 날아가 버려요.','特别容易受惊！有人来到旁边，就会前后飞走。']},
 W:{n:['방울이','滴滴'],w:24,a:['didi','didi_sick','didi'],h:['나는 어디든 좋아요!','我站哪里都可以！']},
 S:{n:['반짝','闪闪'],w:22,a:['shanshan','shan_scared','shanshan'],h:['나는 어디든 좋아요!','我站哪里都可以！']},
 P:{n:['펑펑','砰砰'],w:24,a:['pengpeng','peng_shock','peng_shock'],h:['나는 어디든 좋아요!','我站哪里都可以！']}};
const LV=[
 {t:['설날 가족사진','春节全家福'],n:2,s:'TWDL',bg:'spring_bg',tip:'D',say:['둥둥이 앞에 서서 탄탄이 안 보여요! 둥둥을 뒤로 밀어 보세요.','墩墩挡住了团团！把墩墩往后推一推吧。']},
 {t:['가게 개업 사진','开张纪念照'],n:3,s:'LPCWST',bg:'l1_bg2',tip:'C'},
 {t:['꽃가게 단체사진','花店合影'],n:3,s:'TCSDLW',bg:'flower_bg',tip:'L'},
 {t:['우체부 쫑쫑이 왔어요','邮递员啄啄来了'],n:3,s:'TCWLDZ',bg:'s2_p_hill',tip:'Z',o:{who:'T',row:1,t:['탄탄은 꼭 앞줄에!','团团一定要站前排！']}},
 {t:['콕콕이네 집들이','刺刺的新家'],n:3,s:'LCDTWK',bg:'s2_p_home',tip:'K'},
 {t:['동네 기념사진','小镇纪念照'],n:3,s:'TCKLDZ',bg:'s2_p_hall',tip:'T',o:{who:'T',seat:4,t:['탄탄은 앞줄 한가운데!','团团要站在前排正中间！']}}];
const WHY={big:['안 보여!','看不见！'],small:['앞줄 갈래!','我要去前排！'],food:['만두 어디?','包子呢？'],prick:['따가워!','好扎！'],order:['여기 아닌데?','不是这里吧？']};
const SHOT={big:['둥둥 독사진','墩墩的个人照'],small:['리리를 찾아라','栗栗在哪里？'],food:['삐친 고양이','猫咪生气了'],prick:['아야! 따끔한 사진','哎哟！扎到了'],order:['주문이랑 다른데요?','跟说好的不一样'],mess:['이게 단체사진이야?','这也叫合影？'],chaos:['소동 순간 포착!','抓拍混乱瞬间！'],all:['드디어 한자리에!','终于到齐啦！'],jump:['다 같이 폴짝!','一起跳！']};
const KEY='seat-proto-1';let SV={star:{},alb:{},log:{play:0,clear:0,replay:0,hint:0,undo:0,extra:0,t:0},snd:true};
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
const seat=(p,n)=>({x:n===2?(p%n?70:30):[19,50,81][p%n],y:p<n?20:3,back:p<n});
const zOf=(c,p,n)=>(p<n?1:10)+(c==='D'?0:p%n===1?2:1);
function pose(c,bad,joy){const w=WHO[c];return joy&&w.j?w.j:w.a[bad?1:0];}
/* 사진 한 장 그리기 (사진첩에도 같은 함수를 쓴다) */
function shotHTML(ph){const n=ph.n;return `<div class="shot" style="background-image:url(${img(ph.bg)})"><div class="bench"></div>${ph.s.map((c,p)=>{const q=seat(p,n),bad=ph.bad.includes(c),up=ph.jump?9+(p*37%7):ph.chaos?(p*53%4)*5:0,rot=ph.chaos?(p*71%5-2)*9:0;return `<span class="c" style="left:${q.x}%;bottom:${q.y+up}%;width:${WHO[c].w}%;z-index:${zOf(c,p,n)}"><img alt="" src="${img(ph.chaos?WHO[c].a[2]:pose(c,bad,!bad))}" style="rotate:${rot}deg"></span>`;}).join('')}</div>`;}
const photo=(ph,cls='')=>`<figure class="photo ${cls}">${shotHTML(ph)}<figcaption>${T(...SHOT[ph.k])}</figcaption></figure>`;
function snap(k,o={}){const ph={k,s:G.s.slice(),n:G.n,bg:G.bg,bad:Object.keys(Rules.trouble(G.s,G.n,G.o)),...o};const isNew=!SV.alb[k];SV.alb[k]=ph;save();return{ph,isNew};}

function start(i,extra){if(i>=0){idx=i;const L=LV[i];G={i,t:L.t,n:L.n,s:[...L.s],bg:L.bg,o:L.o,tip:L.tip,say:L.say};if(SV.star[i])SV.log.replay++;}
 else{idx=-1;SV.log.extra++;G={i:-1,...extra};}
 SV.log.play++;save();G.s0=G.s.slice();G.min=Rules.solve(G.s,G.n,G.o).d;G.hist=[];G.moves=0;busy=false;sel=null;$('veil').hidden=true;build();if(G.tip)tip(G.tip,G.say);}
/* 한 판 더: 풀 수 있고 3수 이상인 배치를 그때그때 뽑는다 */
function extraLevel(){const casts=['TCDLZW','KDTCLW','TCDLKZ','TCDLKS','TPDLZC'],os=[null,LV[3].o,LV[5].o,{who:'Z',edge:1,t:['쫑쫑은 맨 끝자리에!','啄啄要站在最边上！']},{who:'L',seat:4,t:['오늘은 리리가 한가운데!','今天栗栗站正中间！']}],bgs=LV.slice(1).map(l=>l.bg),r=a=>a[Math.random()*a.length|0];
 for(let k=0;k<400;k++){const s=[...r(casts)];for(let i=5;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]];}const o=r(os);if(o&&!s.includes(o.who))continue;const v=Rules.solve(s,3,o);if(v&&v.d>=3&&v.d<=4)return{t:['오늘의 소동','今天的小混乱'],n:3,s,bg:r(bgs),o};}
 return{t:LV[5].t,n:3,s:[...LV[5].s],bg:LV[5].bg,o:LV[5].o};}

function build(){st.style.backgroundImage=`url(${img(G.bg)})`;st.innerHTML='<div class="bench"></div>';E={};
 for(const c of G.s){const b=document.createElement('button');b.className='c idle';b.dataset.c=c;b.style.cssText=`width:${WHO[c].w}%;--d:${-Math.random()*2.6}s`;b.innerHTML='<img alt="">';b.setAttribute('aria-label',T(...WHO[c].n));st.append(b);E[c]=b;}
 const f=document.createElement('div');f.id='flash';st.append(f);place(G.s);faces();hud();}
function place(s){s.forEach((c,p)=>{const q=seat(p,G.n),e=E[c];e.style.left=q.x+'%';e.style.bottom=q.y+'%';e.style.zIndex=zOf(c,p,G.n);});}
function clear(q){st.querySelectorAll(q).forEach(e=>e.remove());}
function bubble(c,txt,s=G.s){const q=seat(s.indexOf(c),G.n),b=document.createElement('div');b.className='b';b.textContent=txt;b.style.left=Math.min(84,Math.max(16,q.x))+'%';
 const im=E[c].firstChild,h=E[c].offsetWidth*((im.naturalHeight/im.naturalWidth)||1.15)/st.clientHeight*100;b.style.top=Math.max(9,100-q.y-h+(q.back?1:5))+'%';st.append(b);return b;}
function faces(){clear('.b');const m=Rules.trouble(G.s,G.n,G.o),win=!Object.keys(m).length;for(const c of G.s){E[c].firstChild.src=img(pose(c,c in m,win));E[c].className='c '+(win?'joy':'idle');if(c in m)bubble(c,T(...WHY[m[c]]));}
 G.win=win;$('shoot').className=win?'ready':'';shootText();}
function shootText(){$('shoot').innerHTML=G.win?`${T('하나, 둘, 셋!','一、二、三！')}<small>${T('모두 웃고 있어요. 지금 찍어요!','大家都笑了，快拍！')}</small>`:`${T('찰칵!','咔嚓！')}<small>${T('엉망이어도 찍을 수 있어요','乱糟糟也能拍')}</small>`;}
const starStr=k=>'★'.repeat(k)+'<i>'+'★'.repeat(3-k)+'</i>';
function hud(){$('title').textContent=T(...G.t);$('sub').textContent=G.i<0?T('끝없이 나오는 판','无限关卡'):T(`맛보기 ${G.i+1} / 6`,`试玩 ${G.i+1} / 6`);$('lang').textContent=T('中文','한국어');$('snd').textContent=SV.snd?T('소리 켬','声音开'):T('소리 끔','声音关');$('albumB').textContent=T('사진첩','相册');
 const done=LV.every((_,i)=>SV.star[i]);
 $('levels').innerHTML=LV.map((l,i)=>`<button data-l="${i}" aria-current="${i===G.i}" ${i&&!SV.star[i-1]?'disabled':''}>${i+1}<small>${'★'.repeat(SV.star[i]||0)}</small></button>`).join('')+`<button data-l="x" aria-current="${G.i<0}" ${done?'':'disabled'} aria-label="${T('한 판 더','再来一关')}">+</button>`;
 $('order').innerHTML=(G.o?`<img alt="" src="${img(pose(G.o.who))}"><p>${T('오늘의 주문: ','今天的要求：')}${T(...G.o.t)}</p>`:`<p>${T('모두 웃게 자리를 바꿔 주세요','换换位置，让大家都笑起来')}</p>`)+`<b>${T(`${G.moves}번 · 별 셋은 ${G.min}번`,`${G.moves}步 · 三星${G.min}步`)}</b>`;
 $('undo').textContent=T('되돌리기','撤销');$('hint').textContent=T('힌트','提示');$('again').textContent=T('처음부터','重来');$('undo').disabled=!G.hist.length;}
function tip(c,say){clear('#tip');const d=document.createElement('div');d.id='tip';d.innerHTML=`<img alt="" src="${img(pose(c))}"><span>${say?T(...say):T(...WHO[c].n)+': '+T(...WHO[c].h)}</span>`;st.append(d);}
function boom(c,txt){const q=seat(G.s.indexOf(c),G.n),d=document.createElement('div');d.className='boom';d.textContent=txt;d.style.left=Math.min(80,Math.max(20,q.x))+'%';d.style.top=(q.back?52:70)+'%';st.append(d);setTimeout(()=>d.remove(),620);}
function act(c,k){const e=E[c];if(!e)return;e.className='c';void e.offsetWidth;e.className='c '+k;}

async function move(a,b){if(busy)return;busy=true;const me=G;clear('.spot');clear('#tip');clear('.b');sel=null;const r=Rules.run(G.s,a,b,G.n);G.hist.push(G.s);G.moves++;hud();
 $('shoot').className='';G.win=false;shootText();
 for(const q of r.steps){if(G!==me)return;const old=G.s;G.s=q.s;G.mid=r.steps.length>1;const moved=q.s.filter((c,p)=>old[p]!==c);
  if(q.k==='thud'){act('D','thud');tone('nope');boom('D',T('쿵!','咚！'));st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake');await wait(130);}
  if(q.k==='run'){tone('meow');}
  if(q.k==='fly')tone('page');if(q.k==='move')tone('pick');
  for(const c of moved){E[c].firstChild.src=img(WHO[c].a[2]);act(c,'hop');}
  place(q.s);if(q.k==='run')bubble('C',T('만두다!','包子！'));if(q.k==='fly')bubble('Z',T('푸드덕!','扑棱棱！'));
  await wait(q.k==='move'?360:560);clear('.b');}
 if(G!==me)return;G.mid=false;busy=false;faces();hud();if(G.win)tone('solve');}

/* 손가락: 밀면 그쪽 친구와 바꾸고, 톡 누르면 버릇을 보여 준다 */
let dr=null;
const nbr=p=>Rules.pairs(G.n).filter(q=>q.includes(p)).map(q=>q[0]===p?q[1]:q[0]);
function spots(p,on){clear('.spot');for(const t of nbr(p)){const q=seat(t,G.n),d=document.createElement('div');d.className='spot'+(t===on?' on':'')+(q.back?'':' f');d.style.left=q.x+'%';d.style.bottom=q.y+'%';st.append(d);}}
/* 그림의 빈 모서리가 아니라 몸을 잡게 한다 */
function pick(x,y){let best=null,bd=9;for(const e of document.elementsFromPoint(x,y)){if(!e.classList.contains('c'))continue;const r=e.getBoundingClientRect(),d=Math.hypot((x-r.left-r.width/2)/r.width*2,(y-r.top-r.height/2)/r.height*2);if(d<.95)return e;if(d<bd){bd=d;best=e;}}return best;}
st.addEventListener('pointerdown',e=>{const b=pick(e.clientX,e.clientY);if(!b||busy||st.querySelector('#count')||dr)return;const c=b.dataset.c;dr={c,p:G.s.indexOf(c),x:e.clientX,y:e.clientY,id:e.pointerId,to:-1,far:0};try{st.setPointerCapture(e.pointerId);}catch(_){}tone('tap');b.classList.add('drag');spots(dr.p);});
st.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const w=st.clientWidth,dx=(e.clientX-dr.x)/w*100,dy=(e.clientY-dr.y)/w*100,q=seat(dr.p,G.n);dr.far=Math.max(dr.far,Math.hypot(dx,dy));E[dr.c].style.left=q.x+dx+'%';E[dr.c].style.bottom=q.y-dy+'%';E[dr.c].style.zIndex=50;
 let to=-1;if(Math.hypot(dx,dy)>7){const h=Math.abs(dx)>Math.abs(dy),t=h?dr.p+(dx>0?1:-1):dr.p+(dy>0?G.n:-G.n);if(nbr(dr.p).includes(t))to=t;}if(to!==dr.to){dr.to=to;spots(dr.p,to);}});
function up(e){if(!dr||e.pointerId!==dr.id)return;const d=dr;dr=null;E[d.c].classList.remove('drag');clear('.spot');place(G.s);if(e.type==='pointercancel')return;
 if(d.to>=0){move(d.p,d.to);return;}
 if(d.far<4){if(sel!==null&&sel!==d.p&&nbr(sel).includes(d.p)){move(sel,d.p);return;}sel=sel===d.p?null:d.p;if(sel!==null){spots(sel);tip(d.c);}else clear('#tip');}
 else{sel=null;tone('nope');act(d.c,'no');}}
st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
/* 글자판으로 고르기 */
st.addEventListener('click',e=>{if(e.detail!==0||busy)return;const b=e.target.closest('.c');if(!b)return;const p=G.s.indexOf(b.dataset.c);if(sel!==null&&nbr(sel).includes(p)){move(sel,p);return;}sel=p;spots(p);tip(b.dataset.c);});

$('undo').onclick=()=>{if(busy||!G.hist.length)return;G.s=G.hist.pop();G.moves--;SV.log.undo++;sel=null;clear('.spot');clear('#tip');tone('tap');place(G.s);faces();hud();save();};
$('again').onclick=()=>{if(busy)return;G.s=G.s0.slice();G.hist=[];G.moves=0;sel=null;clear('.spot');clear('#tip');tone('tap');place(G.s);faces();hud();};
$('hint').onclick=()=>{if(busy||G.win)return;const v=Rules.solve(G.s,G.n,G.o);SV.log.hint++;save();tone('hint');const[a,b]=v.first;sel=null;clear('.spot');clear('#tip');for(const p of[a,b]){const q=seat(p,G.n),d=document.createElement('div');d.className='spot on'+(q.back?'':' f');d.style.left=q.x+'%';d.style.bottom=q.y+'%';st.append(d);act(G.s[p],'no');}
 const d=document.createElement('div');d.id='tip';d.textContent=T(`${WHO[G.s[a]].n[0]} ↔ ${WHO[G.s[b]].n[0]}! 이다음엔 ${v.d-1}번 남아요.`,`${WHO[G.s[a]].n[1]} ↔ ${WHO[G.s[b]].n[1]}！之后还剩${v.d-1}步。`);st.append(d);};
const flash=()=>{const f=$('flash');f.className='';void f.offsetWidth;f.className='go';tone('shutter');};
const MESS=['big','prick','food','small','order'];
$('shoot').onclick=()=>{if(st.querySelector('#count'))return;
 if(busy){if(G.mid){const r=snap('chaos',{chaos:1});flash();G.got=1;boom(G.s[1],T('포착!','抓拍！'));}return;}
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
 const last=G.i===5||G.i<0;setTimeout(()=>{tone(k===3?'gold':'print');card(`${photo(r.ph)}<div class="stars">${starStr(k)}</div><h2>${nice?T('딱 맞췄어요!','时机完美！'):T('모두 웃었어요!','大家都笑啦！')}</h2><p>${k===3?T(`${G.moves}번 만에! 가장 적은 수예요.`,`只用了${G.moves}步，最少步数！`):T(`${G.moves}번에 성공. 가장 적은 수는 ${G.min}번이에요.`,`${G.moves}步完成，最少可以${G.min}步。`)}</p><div class="row"><button data-a="retry">${T('다시 하기','再玩一次')}</button><button class="main" data-a="${last?'extra':'next'}">${last?T('한 판 더!','再来一关！'):T('다음 판','下一关')}</button></div>${last?`<button class="one" data-a="end">${T('그만하고 기록 보기','结束，看记录')}</button>`:''}`);},420);}
function card(h){$('card').innerHTML=h;$('veil').hidden=false;$('card').querySelector('.main')?.focus({preventScroll:true});}
function album(){const ks=Object.keys(SHOT);card(`<h2>${T('소동 사진첩','混乱相册')} ${ks.filter(k=>SV.alb[k]).length} / ${ks.length}</h2><p>${T('소동이 번지는 순간에 찰칵을 눌러 보세요.','混乱发生的瞬间按一下咔嚓试试。')}</p><div id="grid">${ks.map(k=>SV.alb[k]?photo(SV.alb[k]):`<figure class="photo none"><div class="shot">?</div><figcaption>${T('아직 없어요','还没拍到')}</figcaption></figure>`).join('')}</div><button class="one main" data-a="close">${T('돌아가기','返回')}</button><button class="one" data-a="end">${T('시험 기록 보기','查看试玩记录')}</button>`);}
function logText(){const l=SV.log,m=l.t/60000;return T(`놀이 시간 ${m.toFixed(1)}분\n시작한 판 ${l.play} · 성공 ${l.clear}\n깬 판을 또 한 횟수 ${l.replay}\n'한 판 더' 누른 횟수 ${l.extra}\n힌트 ${l.hint} · 되돌리기 ${l.undo}\n별 ${Object.values(SV.star).reduce((a,b)=>a+b,0)} / 18 · 사진 ${Object.keys(SV.alb).length} / 9`,`游玩时间 ${m.toFixed(1)}分钟\n开始 ${l.play}关 · 完成 ${l.clear}关\n通关后重玩 ${l.replay}次\n“再来一关” ${l.extra}次\n提示 ${l.hint} · 撤销 ${l.undo}\n星星 ${Object.values(SV.star).reduce((a,b)=>a+b,0)} / 18 · 照片 ${Object.keys(SV.alb).length} / 9`);}
function end(){card(`<h2>${T('시험 기록','试玩记录')}</h2><div id="log">${logText()}</div><p>${T('이 기록은 이 휴대폰에만 남아요.','记录只保存在这台设备上。')}</p><div class="row"><button data-a="copy">${T('기록 복사','复制记录')}</button><button class="main" data-a="close">${T('돌아가기','返回')}</button></div><button class="one" data-a="reset">${T('기록 지우고 처음부터 (두 번 누르기)','清空记录重新开始（按两次）')}</button>`);}
let arm=0;
$('veil').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;tone('tap');
 if(a==='close')$('veil').hidden=true;if(a==='next')start(G.i+1);if(a==='retry'){if(G.i>=0)start(G.i);else start(-1,{t:G.t,n:G.n,s:G.s0.slice(),bg:G.bg,o:G.o});}if(a==='extra')start(-1,extraLevel());if(a==='album')album();if(a==='end')end();
 if(a==='copy')navigator.clipboard.writeText(logText()).then(()=>b.textContent=T('복사했어요','已复制')).catch(()=>b.textContent=T('글자를 길게 눌러 복사해 주세요','请长按文字复制'));
 if(a==='reset'){if(Date.now()-arm>3000){arm=Date.now();b.textContent=T('한 번 더 누르면 지워져요','再按一次就清空');}else{SV={star:{},alb:{},log:{play:0,clear:0,replay:0,hint:0,undo:0,extra:0,t:0},snd:SV.snd};start(0);}}};
$('levels').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||b.disabled||busy)return;tone('tap');b.dataset.l==='x'?start(-1,extraLevel()):start(+b.dataset.l);};
$('albumB').onclick=()=>{if(!busy)album();};$('snd').onclick=()=>{SV.snd=!SV.snd;save();music();hud();};
$('lang').onclick=()=>{if(busy)return;LG=T('zh','ko');document.documentElement.lang=LG==='zh'?'zh-CN':'ko';save();clear('#tip');faces();hud();};
setInterval(()=>{const n=Date.now();if(!document.hidden&&n-tick<3000)SV.log.t+=n-tick;tick=n;save();},1000);
for(const c in WHO)for(const k of new Set([...WHO[c].a,WHO[c].j].filter(Boolean)))new Image().src=img(k);
document.documentElement.lang=LG==='zh'?'zh-CN':'ko';
const first=LV.findIndex((_,i)=>!SV.star[i]);start(first<0?5:first);
window.__p={get G(){return G;},get busy(){return busy;},seat,start,extraLevel};
}
