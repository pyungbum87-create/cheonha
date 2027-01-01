/* ---------------- 출시 기본 틀: 소리 · 진동 · 통계 · 광고 · 설정 ---------------- */
const BUILD = '@@BUILD@@';
function opt(){ if (!META.opt) META.opt = { music:1, sfx:1, vib:1 }; if (META.opt.council===undefined) META.opt.council = 1; return META.opt; }
function track(name, data){ if (SIM) return; try { const q = (window.__nanseEvents = window.__nanseEvents || []); q.push({ name, data:data||{}, t:Date.now() }); if (q.length>200) q.shift(); if (typeof window.nanseTrack==='function') window.nanseTrack(name, data||{}); } catch(e) {} }
let vibT = 0;
function vib(ms){ if (SIM || !opt().vib) return; const n = Date.now(); if (n-vibT<80) return; vibT = n; try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} }
const Snd = (() => {
  let ac = null, mg = null, sg = null, timer = null, step = 0, mode = 'calm', want = false;
  const SC = { calm:[293.66,329.63,392,440,523.25,587.33,659.25], war:[220,261.63,293.66,329.63,392,440,523.25] };
  const SEQ = { calm:[0,-1,2,-1,4,3,-1,2, 1,-1,2,-1,0,-1,-1,-1, 4,-1,5,-1,6,5,-1,4, 3,-1,2,-1,1,-1,-1,-1], war:[0,0,3,-1,0,0,4,-1, 0,0,3,-1,5,4,3,-1, 2,2,4,-1,2,2,5,-1, 6,5,4,3,2,-1,0,-1] };
  function init(){ if (ac || SIM) return; try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); mg = ac.createGain(); mg.gain.value = .5; mg.connect(ac.destination); sg = ac.createGain(); sg.gain.value = .8; sg.connect(ac.destination); } catch(e) { ac = null; } }
  function pluck(f, t, dur, vol, dest, type){ const o = ac.createOscillator(), g = ac.createGain(); o.type = type||'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t+.012); g.gain.exponentialRampToValueAtTime(.0008, t+dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+.03); }
  function drum(t, vol, dest){ const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t+.16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t+.24); o.connect(g); g.connect(dest); o.start(t); o.stop(t+.27); }
  let nb = null;
  function noise(t, dur, vol, ft, f0, f1, q){ if (!nb){ nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = ft || 'bandpass'; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + dur); s.connect(f); f.connect(g); g.connect(sg); s.start(t, Math.random()*.5); s.stop(t + dur + .02); }
  function sweep(f0, f1, t, dur, vol, type){ const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(sg); o.start(t); o.stop(t + dur + .03); }
  const FX = {
    clash: t => { [1250, 1870, 2630, 3410].forEach((f, i) => pluck(f*(1 + Math.random()*.02), t, .35 - i*.05, .05, sg, i%2 ? 'square' : 'triangle')); noise(t, .09, .22, 'highpass', 3000); },
    slash: t => { noise(t, .2, .3, 'bandpass', 1800, 6500, 2.5); noise(t + .03, .12, .12, 'highpass', 5000); },
    special: t => { sweep(220, 880, t, .35, .12, 'sawtooth'); drum(t + .3, .6, sg); noise(t + .3, .35, .35, 'bandpass', 1200, 7000, 2); [1250, 1870, 2630].forEach(f => pluck(f, t + .3, .5, .05, sg)); },
    hooves: t => { for (let i = 0; i < 8; i++){ const tt = t + i*.11 + (i%2)*.035; drum(tt, .22, sg); noise(tt, .06, .08, 'lowpass', 400); } },
    arrow: t => { for (let i = 0; i < 5; i++) noise(t + i*.07, .28, .14, 'bandpass', 2600, 500, 4); },
    fire: t => { noise(t, 1.1, .2, 'lowpass', 900, 300); for (let i = 0; i < 10; i++) noise(t + Math.random()*.9, .03, .25, 'highpass', 2500); },
    horn: t => { [146.83, 220].forEach((f, i) => { const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f*.96, t); o.frequency.linearRampToValueAtTime(f, t + .25); lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .05 : .09, t + .3); g.gain.linearRampToValueAtTime(i ? .04 : .07, t + .9); g.gain.exponentialRampToValueAtTime(.0008, t + 1.3); o.connect(lp); lp.connect(g); g.connect(sg); o.start(t); o.stop(t + 1.35); }); },
    drum: t => { drum(t, .55, sg); drum(t + .22, .4, sg); drum(t + .44, .6, sg); },
    shield: t => { drum(t, .45, sg); noise(t, .12, .2, 'lowpass', 700); pluck(320, t, .15, .06, sg, 'square'); },
    skill: t => { [659.25, 880, 1318.5].forEach((f, i) => pluck(f, t + i*.07, .5, .09, sg, 'sine')); },
    coin: t => { pluck(1567.98, t, .18, .08, sg, 'square'); pluck(2093, t + .07, .4, .07, sg, 'square'); },
    capture: t => { for (let i = 0; i < 6; i++){ noise(t + i*.05 + Math.random()*.02, .05, .18, 'highpass', 3500); pluck(1900 + Math.random()*600, t + i*.05, .06, .03, sg, 'square'); } drum(t + .35, .3, sg); },
    gong: t => { [110, 164.8, 221, 330].forEach((f, i) => pluck(f, t, 2.4 - i*.4, .1 - i*.02, sg, 'sine')); noise(t, .3, .05, 'bandpass', 600); },
    step: t => { noise(t, .07, .12, 'lowpass', 500); },
    taunt: t => { sweep(260, 140, t, .4, .1, 'sawtooth'); }
  };
  function tick(){ if (!ac || !opt().music || document.hidden) return; const war = mode==='war', seq = SEQ[mode], sc = SC[mode], n = seq[step % seq.length], t = ac.currentTime + .05;
    if (n>=0){ pluck(sc[n], t, war?.5:1.5, war?.11:.1, mg); if (!war && step%8===0) pluck(sc[n]/2, t, 2.2, .06, mg, 'sine'); }
    if (war && step%4===0) drum(t, .28, mg); if (war && step%8===6) drum(t, .16, mg);
    step++; }
  function loop(){ clearInterval(timer); timer = null; if (!want || !ac) return; timer = setInterval(tick, mode==='war' ? 210 : 430); }
  return {
    kick(){ init(); if (!ac) return; if (ac.state==='suspended') ac.resume(); if (!want){ want = true; loop(); } },
    mode(m){ if (m===mode) return; mode = m; step = 0; loop(); },
    pause(){ clearInterval(timer); timer = null; try { ac && ac.suspend(); } catch(e) {} },
    resume(){ if (!want || !ac) return; try { ac.resume(); } catch(e) {} loop(); },
    sfx(k){ if (!ac || !opt().sfx || SIM) return; const t = ac.currentTime + .01;
      if (k==='tap') pluck(880, t, .07, .05, sg, 'sine');
      else if (k==='ok'){ pluck(587.33, t, .25, .12, sg); pluck(880, t+.09, .35, .1, sg); }
      else if (k==='bad'){ pluck(196, t, .35, .14, sg, 'sawtooth'); pluck(155.56, t+.12, .45, .12, sg, 'sawtooth'); }
      else if (k==='hit'){ drum(t, .5, sg); pluck(90, t, .18, .16, sg, 'square'); }
      else if (k==='month'){ pluck(392, t, .5, .1, sg); pluck(293.66, t+.14, .8, .08, sg); }
      else if (k==='win'){ [392,523.25,659.25,783.99].forEach((f,i) => pluck(f, t+i*.13, .6, .14, sg)); drum(t, .4, sg); }
      else if (k==='lose'){ [392,349.23,293.66,220].forEach((f,i) => pluck(f, t+i*.2, .8, .12, sg)); }
      else if (FX[k]) try { FX[k](t); } catch(e) {} }
  };
})();
if (!SIM){
  document.addEventListener('pointerdown', e => { Snd.kick(); if (e.target.closest && e.target.closest('button,[role=button],.chip[data-sheet]')) Snd.sfx('tap'); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden){ try { if (G && G.phase!=='over') save(); } catch(e) {} Snd.pause(); track('app_hide'); } else Snd.resume(); });
}
/* 보상형 광고: 실제 광고는 window.NANSE_AD(자리이름, 보상함수, 실패함수)를 연결하면 그쪽으로 간다. 없으면 2초 시험 광고. */
const AD_DAILY = 3; // (예전 값) 지금은 난이도별 adCap
const adCapNow = () => (G ? dif() : DIFF.normal[2]).adCap;
function adGold(){ // 그때 처지에 맞는 군자금: 군주는 한 달 수입, 장수는 계급, 재야는 기본
  let g = G.role==='ruler' ? Math.max(300, (G.lastIncome||300)*1.2) : G.role==='officer' ? 250 + G.rank*120 : 250;
  return Math.round(g * dif().adMul / 50) * 50;
}
/* 하루의 경계는 그 기기의 자정 00:00 (2026-12-26: 전에는 세계표준시라 한국에서 아침 9시에 바뀌었음) */
function adDay(){ const t = new Date(), d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; if (!META.ad || META.ad.d!==d) META.ad = { d, n:0 }; return META.ad; }
const adLeft = () => Math.max(0, adCapNow() - adDay().n);
/* 상황 광고: 후원(금)과 따로 센다. 위급할 때 원군, 행동력이 바닥났을 때, 싸움에 졌을 때 */
const AD_CAPS = { aid:6, ap:6, rally:6 };
const adLeftS = k => Math.max(0, AD_CAPS[k] - ((adDay().s||{})[k]||0));
function adUse(k){ const d = adDay(); d.s = d.s || {}; d.s[k] = (d.s[k]||0) + 1; saveMeta(); }
const monthIdx = () => G.year*12 + G.month;
function aidTroops(){
  if (G.role==='ruler'){ const tot = citiesOf(G.pfac).reduce((a, c) => a + c.troops, 0); return clamp(Math.round(tot*.08/100)*100, 600, 5000); }
  if (G.role==='officer') return 300 + Math.round(G.rank*3)*50;
  return 300;
}
function aidGold(){ return Math.max(100, Math.round(adGold()*.5/50)*50); }
function giveTroops(n){
  if (G.role==='ruler'){ const cs = citiesOf(G.pfac); const c = cs.find(x => x.id===G.city) || city(capitalOf(G.pfac)) || cs[0]; if (c) c.troops += n; }
  else G.troops = (G.troops||0) + n;
}
function inDanger(){
  if (!G.pfac || G.role!=='ruler') return G.gold < 150 || (G.role!=='ronin' && (G.troops||0) < 300);
  const cs = citiesOf(G.pfac); if (!cs.length) return false;
  const hit = G.armies.some(a => a.fac!==G.pfac && city(a.to).owner===G.pfac && a.state!=='return');
  return cs.length <= 2 || G.gold < 200 || (hit && cs.length <= 4);
}
const AD_QUIET = 6;
function adOffer(){
  if (!G || G.phase!=='act' || G.taleBack || G.jail) return null;
  const fl = G.flags || (G.flags = {}), mi = monthIdx();
  if (fl.adFrom==null) fl.adFrom = (G.year===G.scen && G.month <= 2) ? mi + AD_QUIET : 0;
  if (mi < fl.adFrom) return null; /* 2026-12-22 새로 시작한 첫 여섯 달은 광고 띠를 띄우지 않는다 */
  if (G.ap <= 0 && adLeftS('ap') && fl.adApM!==mi) return { k:'ap', t:'밤을 새워 일한다', s:'행동력 +1' };
  if (inDanger() && adLeftS('aid') && fl.adAidM!==mi) return { k:'aid', t:'급보 · 원군을 청한다', s:`병력 +${fmt(aidTroops())} · 금 +${fmt(aidGold())}` };
  return null;
}
function adOfferClaim(){
  const o = adOffer(); if (!o) return render();
  showAd(o.k, () => {
    if (!adLeftS(o.k)) return; adUse(o.k); const mi = monthIdx();
    if (o.k==='ap'){ G.flags.adApM = mi; G.ap++; toast('밤을 새워 한 가지 일을 더 할 수 있다.', [['행동력 +1', true]]); }
    else { G.flags.adAidM = mi; const tr = aidTroops(), g = aidGold(); giveTroops(tr); G.gold += g; Snd.sfx('coin'); toast('의병과 군자금이 모여들었다.', [[`병력 +${fmt(tr)}`, true], [`금 +${fmt(g)}`, true]]); }
    save(); render();
  });
}
function adAsk(){
  const o = adOffer(), L = adLeft();
  const bg = sheet(`<h3>군자금이 모자랄 때</h3><p class="small muted">광고를 보면 후원자가 금을 보낸다. 횟수는 날마다 밤 12시(00:00)에 다시 찬다.</p>
    <button class="mad" id="aqGold" ${L > 0 ? '' : 'disabled'}><span class="mg">금</span><span class="grow"><b>군자금 +${fmt(adGold())}</b><small>광고 보기 · 오늘 ${L}/${adCapNow()}</small></span><span class="mplay">▶</span></button>
    ${o ? `<button class="mad" id="aqOffer"><span class="mg">${o.k==='ap' ? '행' : '병'}</span><span class="grow"><b>${o.t}</b><small>${o.s} · 광고 보기 · 오늘 ${adLeftS(o.k)}회</small></span><span class="mplay">▶</span></button>` : ''}
    <p class="tiny muted">위급할 때(성이 적거나 금이 바닥날 때)는 원군 요청, 행동력이 다 떨어지면 밤샘 일, 싸움에 지면 패잔병 수습 광고가 따로 열린다.</p>
    <button class="btn2" data-close>닫기</button>`);
  const g = bg.querySelector('#aqGold'); if (g) g.onclick = () => { bg.remove(); adGoldClaim(); };
  const f = bg.querySelector('#aqOffer'); if (f) f.onclick = () => { bg.remove(); adOfferClaim(); };
}
function adRallyClaim(){
  const B = G.battle; if (!B || B.rallied || !adLeftS('rally')) return render();
  showAd('rally', () => { if (!adLeftS('rally')) return; adUse('rally'); B.rallied = 1; const tr = Math.round(aidTroops()*.8/50)*50; giveTroops(tr); toast('흩어진 병사들을 다시 모았다.', [[`병력 +${fmt(tr)}`, true]]); save(); render(); });
}
function showAd(spot, reward){
  track('ad_open', { spot });
  const done = () => { track('ad_reward', { spot }); reward(); };
  if (typeof window.NANSE_AD==='function'){ try { window.NANSE_AD(spot, done, () => { toast('광고를 불러오지 못했다. 잠시 뒤 다시 해 보자.', [], true); render(); }); return; } catch(e) {} }
  const bg = sheet(`<h3>시험 광고</h3><p class="small muted">실제 광고가 연결되기 전의 자리 표시다. 잠시만 기다리면 보상을 받는다.</p><p style="text-align:center;font-family:var(--display);font-size:28px" id="adN">2</p>`);
  let n = 2; const iv = setInterval(() => { n--; const el = bg.querySelector('#adN'); if (el) el.textContent = Math.max(n,0); if (n<=0){ clearInterval(iv); bg.remove(); done(); } }, 1000);
}
function adGoldClaim(){ if (adLeft() <= 0) return toast('오늘의 후원은 모두 받았다. 내일 다시 온다.', [], true), render(); showAd('gold', () => { if (adLeft() <= 0) return; const g = adGold(); adDay().n++; saveMeta(); G.gold += g; Snd.sfx('coin'); toast('후원자가 군자금을 보내왔다.', [[`금 +${fmt(g)}`, true]]); save(); render(); }); }
function openSettings(){
  const o = opt(), row = (k, ic, t, sub) => `<button class="mrow" data-opt="${k}" role="switch" aria-checked="${!!o[k]}"><span class="mi">${ic}</span><span class="grow"><b>${t}</b><small>${sub}</small></span><span class="tgl ${o[k]?'on':''}"><i></i></span></button>`;
  const lnk = (id, ic, t, sub, cls) => `<button class="mrow ${cls||''}" id="${id}"><span class="mi">${ic}</span><span class="grow"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="mch">›</span></button>`;
  const bg = sheet(`<div class="cu-head"><h3>설정</h3><button class="icon" data-close aria-label="닫기">✕</button></div>
    <p class="msec">소리와 손맛</p><div class="mlist">${row('music','♪','배경 음악','평시와 전시에 따라 곡이 바뀐다')}${row('sfx','♫','효과음','칼 부딪침, 말발굽, 북소리')}${row('vib','≋','진동','전투와 결과에 맞춰 짧게')}</div>
    <p class="msec">진행</p><div class="mlist">${row('council','평','평정','매달 정청 회의를 연다')}${row('oldbt','전','예전 전투 화면','장수를 직접 움직이던 방식으로 싸운다')}</div>
    <p class="msec">기록</p><div class="mlist">${lnk('sBk','⧉','백업 · 내 장수 코드','파일로 내보내기와 불러오기')}${lnk('sPriv','ⓘ','개인정보 안내','')}${lnk('sReset','⚠','모든 기록 지우기','저장 칸 · 명성 · 업적 · 내 장수','danger')}</div>
    <p class="tiny muted" style="text-align:center;margin-top:12px">버전 ${BUILD}</p>`);
  bg.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => { const k = b.dataset.opt; o[k] = o[k] ? 0 : 1; saveMeta(); bg.remove(); if (k==='music' && o[k]) Snd.resume(); openSettings(); });
  bg.querySelector('#sBk').onclick = () => { bg.remove(); openBackup(); };
  bg.querySelector('#sPriv').onclick = () => { bg.remove(); sheet(`<h3>개인정보 안내</h3><p class="small">이 게임은 이름·연락처·위치 같은 개인정보를 모으지 않는다. 진행 상황과 설정은 이 기기의 브라우저 안에만 저장되며 밖으로 보내지 않는다. 브라우저 기록을 지우면 저장도 함께 사라진다.</p><p class="small muted">광고나 통계 도구가 연결되면 그 도구의 방침이 이 안내에 추가된다.</p><button class="btn2" data-close>닫기</button>`); };
  let armed = false; const rs = bg.querySelector('#sReset');
  rs.onclick = () => { if (!armed){ armed = true; rs.querySelector('b').textContent = '한 번 더 누르면 모두 지운다'; rs.classList.add('armed'); return; }
    try { for (let i=0;i<SLOTS;i++){ localStorage.removeItem(slotKey(i)); IDB.put(slotKey(i), null); } localStorage.removeItem('sgtd_n5-meta'); IDB.put('meta', null); } catch(e) {} setTimeout(() => location.reload(), 300); };
}
const TIPS = { army:'<b>군단</b> 화면이다. 군주는 맨 위 <b>민정</b>에서 민심을 돌보고(구휼·세금 감면·잔치·순행), <b>군무 본부</b>에서 위험한 성부터 원군·징병·성벽 보수를 바로 하고, 전선과 친위군을 한눈에 본다. 아래에는 출진 중인 군단과 다가오는 적이 있다.', people:'<b>인물</b> 화면이다. 인연을 쌓으면 의형제·혼인·등용 길이 열린다. 인연 50부터 혼담, 75부터는 하야할 때 따라나설 수도 있다.', family:'<b>가문</b> 화면이다. 혼인해 자식을 얻고, 자식을 가르쳐 장수로 출사시키거나 다른 가문과 혼인시킨다. 내가 죽으면 후계가 가문을 잇는다.', battle:'<b>전투</b>는 두 가지로 치른다. <b>전장 지휘</b>는 부대를 하나씩 움직이는 싸움이고, <b>빠른 결판</b>은 병종 상성(기병›궁병›창병›기병)으로 3합에 끝낸다.', tb:'<b>전장 지휘</b><br>· 아군을 누르면 푸른 칸으로 이동, 붉은 칸의 적을 <b>한 번 누르면 예상 피해</b>, 한 번 더 누르면 공격한다.<br>· 적을 누르면 다음 차례에 그 부대가 닿는 <b>위협 범위</b>가 붉게 보인다.<br>· 장수마다 <b>전법</b>(돌격·일제사격·철벽·혼란·고무·화계)이 있다. 기력이 70 모이면 금빛으로 빛난다.<br>· 별 세 개: 이기기, 5턴 안에, 무너진 부대 없이. 별마다 공적이 붙는다.', duel:'<b>일기토</b><br>강타›받아치기›속공›강타. 이길 때마다 기세(●)가 쌓이고, 두 번 연달아 이기면 <b>필살</b>을 쓸 수 있다. 적의 기세가 넘치면 받아치기로 필살을 절반만 맞는다. 지략이 높으면 적의 수가 미리 보인다.<br>· <b>책략</b>(도발·거짓 패주·숨 고르기)은 하나씩 한 번 쓸 수 있다. 무력 차이가 작을수록 잘 통하고, 크게 밀리면 거의 안 통한다.' };
function tipOnce(id){ if (SIM || document.getElementById('tut')) return; if (!META.tips) META.tips = {}; if (META.tips[id] || !TIPS[id] || document.querySelector('.sheet-bg')) return; META.tips[id] = 1; saveMeta(); track('tip', { id }); sheet(`<h3>처음 온 곳</h3><p class="small">${TIPS[id]}</p><button class="btn2" data-close>알겠다</button>`); }
function shareResult(text){ track('share'); try { if (navigator.share){ navigator.share({ title:'난세일생', text, url:location.href }).catch(()=>{}); return; } navigator.clipboard.writeText(text+' '+location.href).then(() => { const b = document.getElementById('shareBtn'); if (b) b.textContent = '복사했다 · 붙여넣어 자랑하기'; }); } catch(e) {} }
function revive(){
  const at = G.deadAt; G.dead = null; G.deadAt = null; G.hp = 45; G.flags.revGen = G.gen;
  news(`${J(me().n,'이')} 죽음의 문턱에서 돌아왔다.`, true, true);
  if (at==='report') startMonth(false); else if (at==='battle') nextQueue(); else G.phase = 'act';
  if (G.phase==='succession') G.phase = 'act';
  toast('하늘이 아직 그대를 부르지 않았다. 체력 45로 다시 일어섰다.', [['천명',true]]); save(); render();
}

/* ---------------- 계속 할 이유: 옥 · 매일 과제 · 출석 · 가보 · 숙명의 별 · 가훈 ---------------- */
const jade = () => META.jade || 0;
function addJade(n){ META.jade = jade() + n; saveMeta(); }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
const DAILY = { month12:['달 12번 넘기기','month',12,5], month30:['달 30번 넘기기','month',30,8], win2:['전투 2번 이기기','win',2,6], win4:['전투 4번 이기기','win',4,10], siege1:['성 1개 함락하기','siege',1,8], duel1:['일기토 1번 이기기','duel',1,6], plot2:['계략 2번 성공하기','plot',2,6], start1:['새 인물로 이야기 시작하기','start',1,4] };
const ATT = [3,3,5,5,8,8,15];
function daily(){
  const t = today();
  if (!META.day || META.day.d!==t){
    let seed = 0; for (const ch of t) seed = (seed*31 + ch.charCodeAt(0)) % 2147483647;
    const rnd = () => (seed = (seed*48271) % 2147483647) / 2147483647;
    const groups = [['month12','month30'],['win2','win4','siege1'],['duel1','plot2','start1']];
    META.day = { d:t, ms:groups.map(g => ({ id:g[Math.floor(rnd()*g.length)], n:0, got:0 })), att:0 };
    const a = META.att || { n:0, last:'' }; const y = new Date(Date.now()-864e5), ys = `${y.getFullYear()}-${y.getMonth()+1}-${y.getDate()}`;
    if (a.last!==ys || a.n>=7) a.n = 0; META.att = a; saveMeta();
  }
  return META.day;
}
function mp(kind, n){ if (SIM || !n) return; const d = daily(); let ch = false; for (const m of d.ms){ const D = DAILY[m.id]; if (D[1]===kind && m.n<D[2]){ m.n = Math.min(D[2], m.n+n); ch = true; } } if (ch) saveMeta(); }
const dailyDot = () => { const d = daily(); return !d.att || d.ms.some(m => !m.got && m.n>=DAILY[m.id][2]); };
let watchRef = null, watchV = null;
function watch(){ if (SIM || !G) return; const v = { win:G.wins||0, siege:(G.flags&&G.flags.sieges)||0, duel:G.duels||0, plot:G.plotWins||0 };
  if (watchRef===G && watchV) for (const k of Object.keys(v)) if (v[k]>watchV[k]) mp(k, v[k]-watchV[k]);
  watchRef = G; watchV = v; }
const HEIR = [
  ['gold','금','군자금 궤','시작할 때 금 +200', [20,40,80]],
  ['troop','병','사병 명부','시작할 때 병력 +500', [20,40,80]],
  ['train','법','가전 병법서','시작할 때 훈련 +8', [15,30,60]],
  ['blood','혈','족보','대를 이을 때 후계의 모든 능력 +1', [30,60,120]],
  ['med','약','명의의 처방','해마다 정월에 체력 +4', [25,50,100]],
  ['tie','연','세교','시작할 때 동료 인연 +5', [15,30,60]]
];
const hl = id => (META.heir && META.heir[id]) || 0;
function applyHeirStart(){ if (SIM) return; const g = hl('gold')*200, t = hl('troop')*500;
  G.gold += g; if (G.role==='ruler'){ const c = city(G.city); if (c && c.owner===G.pfac) c.troops += t; } else G.troops += t;
  G.train = clamp(G.train + hl('train')*8); if (hl('tie')) mates().forEach(p => addBond(p.id, hl('tie')*5)); }
const STAR_J = [10,20,50];
function starsOf(pid){ return (META.stars && META.stars[pid]) || 0; }
const starTotal = () => Object.values(META.stars||{}).reduce((a,b)=>a+b,0);
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3-n);
const CREED = [
  ['mu','상무','상무','무용 +4 · 훈련 +10', () => { me().m = clamp(me().m+4); G.train = clamp(G.train+10); }],
  ['mun','숭문','숭문','지략 +4 · 용병 +2', () => { me().i = clamp(me().i+4); me().l = clamp(me().l+2); }],
  ['deok','인덕','인덕','인망 +4 · 모든 동료 인연 +10', () => { me().c = clamp(me().c+4); mates().forEach(p => addBond(p.id, 10)); }],
  ['bu','치부','치부','금 +600', () => { G.gold += 600; }],
  ['byeong','양병','양병','병력 +2,000', () => { if (G.role==='ruler'){ const c = city(G.city); if (c && c.owner===G.pfac) c.troops += 2000; else G.troops += 2000; } else G.troops += 2000; }],
  ['su','양생','양생','체력 100 · 용병 +3', () => { G.hp = 100; me().l = clamp(me().l+3); }]
];
function openCreed(){
  if (SIM || !G || G.phase==='over' || G.phase==='succession') return;
  const have = G.creeds || (G.creeds = []); const pool = shuffle(CREED.filter(c => !have.includes(c[0]))).slice(0,3); if (!pool.length) return;
  const bg = sheet(`<h3>${G.gen}대의 가훈을 세운다</h3><p class="small muted">새 가주가 가문에 한 줄을 더한다. 하나를 고르면 바로 힘이 된다. 가훈은 가문 화면에 남는다.</p>
    ${pool.map(c => `<button class="choice" data-creed="${c[0]}"><span class="seal" style="width:44px;height:44px;font-size:18px">${c[1]}</span><span class="grow"><b>${c[2]}</b><br><span class="small muted">${c[3]}</span></span></button>`).join('')}`);
  bg.querySelectorAll('[data-creed]').forEach(b => b.onclick = () => { const c = CREED.find(x => x[0]===b.dataset.creed); bg.remove(); have.push(c[0]); c[4](); toast(`가훈 「${c[2]}」을 세웠다.`, [[c[3], true]]); save(); render(); });
}
function openDaily(){
  const d = daily(), a = META.att;
  const bg = sheet(`<h3>매일 과제 <span class="small muted">금화 ${jade()}</span></h3>
    ${d.ms.map((m,i) => { const D = DAILY[m.id], ok = m.n>=D[2]; return `<div class="prow"><span class="nm">${D[0]}<br><span class="small muted">${m.n} / ${D[2]}</span></span><button class="${ok&&!m.got?'btn2':'ghost'}" data-dm="${i}" ${ok&&!m.got?'':'disabled'}>${m.got?'받음':`금화 ${D[3]}`}</button></div>`; }).join('')}
    <h3 style="margin-top:10px">7일 출석</h3><div class="row" style="flex-wrap:wrap;gap:4px">${ATT.map((v,i) => `<span class="chip" style="${i<a.n?'opacity:.45':''}${i===a.n&&!d.att?';outline:2px solid var(--red)':''}">${i+1}일 금화${v}</span>`).join('')}</div>
    <button class="btn" id="attBtn" ${d.att?'disabled':''}>${d.att?'오늘 출석 완료 · 내일 또 오기':`오늘 출석 · 금화 ${ATT[a.n]} 받기`}</button><button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { const m = d.ms[+b.dataset.dm]; if (m.got) return; m.got = 1; addJade(DAILY[m.id][3]); track('daily_claim', { id:m.id }); Snd.sfx('ok'); bg.remove(); openDaily(); });
  bg.querySelector('#attBtn').onclick = () => { if (d.att) return; d.att = 1; addJade(ATT[a.n]); a.n++; a.last = today(); saveMeta(); track('attend', { day:a.n }); Snd.sfx('ok'); bg.remove(); openDaily(); };
  bg.addEventListener('click', e => { if (e.target.closest('[data-close]') && !G) renderTitle(); });
}
function openHeir(){
  const bg = sheet(`<h3>가보 <span class="small muted">금화 ${jade()}</span></h3><p class="small muted">금화로 가보를 갖추면 모든 새 이야기에 영원히 힘이 된다. 금화는 매일 과제·출석·숙명의 별·업적으로 얻는다.</p>
    ${HEIR.map(h => { const lv = hl(h[0]), mx = lv>=h[4].length, cost = h[4][lv]; return `<div class="prow"><span class="seal" style="width:36px;height:36px;font-size:21px">${h[1]}</span><span class="nm">${h[2]} <span class="small muted">${lv}/${h[4].length}단</span><br><span class="small muted">${h[3]} (단마다)</span></span><button class="${!mx&&jade()>=cost?'btn2':'ghost'}" data-hb="${h[0]}" ${!mx&&jade()>=cost?'':'disabled'}>${mx?'완성':`금화 ${cost}`}</button></div>`; }).join('')}
    <button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-hb]').forEach(b => b.onclick = () => { const h = HEIR.find(x => x[0]===b.dataset.hb), lv = hl(h[0]), cost = h[4][lv]; if (cost==null || jade()<cost) return; META.heir = META.heir || {}; META.heir[h[0]] = lv+1; addJade(-cost); track('heir_buy', { id:h[0], lv:lv+1 }); Snd.sfx('ok'); bg.remove(); openHeir(); });
  bg.addEventListener('click', e => { if (e.target.closest('[data-close]') && !G) renderTitle(); });
}
function startNew(pid, sc, md, after){
  const go = slot => { if (typeof pid==='object') newRegressor(pid); else newGame(pid, sc, md); applyHeirStart(); mp('start', 1); G.slot = slot; track('game_start', { pid: typeof pid==='object' ? 'reg' : pid, scen:sc, mode:md, diff:G.diff }); save(); render(); if (after){ after(); render(); } };
  const f = freeSlot(); if (f>=0) return go(f);
  const rows = []; for (let i=0;i<SLOTS;i++) rows.push(`<button class="btn2" data-ow="${i}" style="text-align:left">칸 ${i+1} · ${esc(slotLabel(loadSlot(i)))}</button>`);
  const bg = sheet(`<h3>저장 칸이 가득 찼다</h3><p class="small muted">덮어쓸 칸을 고르면 그 칸의 기록은 사라진다.</p>${rows.join('')}<button class="btn2" data-close>취소</button>`);
  bg.querySelectorAll('[data-ow]').forEach(b => b.onclick = () => { bg.remove(); go(+b.dataset.ow); });
}
/* ---------- 회귀자 만들기 ---------- */
let regDraft = { know:'1', name:'이현', role:'ronin', focus:'ji', fac:null, city:null, face:null };
function regForm(sc){
  const d = regDraft, facs = regFacs(sc), cities = regCities(sc, d.role);
  if (d.face===null) d.face = FACES[0] || '';
  if (d.role==='officer' && !facs.some(([f]) => f===d.fac)) d.fac = facs[0] ? facs[0][0] : null;
  if (d.role!=='officer' && !cities.includes(d.city)) d.city = d.role==='ruler' ? cities[0] || null : (cities.includes('ji') ? 'ji' : cities[0]);
  const seg = (k, v, t, sub) => `<button class="segb" aria-pressed="${d[k]===v}" data-rg="${k}" data-rv="${v}"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</button>`;
  const cityName = id => CITY_RAW.find(r => r[0]===id)[1];
  const facName0 = ([f, r]) => PEOPLE_DEF.find(x => x[0]===r)[1] + '군';
  return `<div class="card" style="gap:8px">
    <span class="lbl">나만의 인물로 시작하기</span>
    <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${seg('know','1','회귀자','앞일을 기억한다')}${seg('know','0','평범한 사람','정사대로 흘러간다')}</div>
    <p class="small">${d.know==='0' ? '앞일을 모르는 이름 없는 젊은이로 시작한다. 현실 모드에서는 장수들이 정사의 주군을 찾아가고, 천하는 역사의 흐름을 따른다.' : '삼국지를 수없이 읽고 즐기던 그대가, 어느 날 눈을 뜨니 그 난세 한가운데 서 있다. 앞일을 아는 것이 무기지만, 역사를 바꿀수록 기억은 흐려진다.'}</p>
    <label class="small">이름 <input id="rgName" maxlength="6" value="${esc(d.name)}" style="font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--paper2);width:9em"></label>
    <span class="lbl">신분</span>
    <div class="three">${Object.entries(REG_ROLES).map(([k,[t]]) => seg('role', k, t)).join('')}</div>
    <p class="small muted">${REG_ROLES[d.role][1]}${d.role==='ruler' && !cities.length ? ' <b style="color:var(--red)">이 시점에는 주인 없는 성이 없다. 무명으로 시작해 거병하라.</b>' : ''}</p>
    ${d.role==='officer' ? `<span class="lbl">섬길 세력</span><div class="three">${facs.map(fr => seg('fac', fr[0], facName0(fr))).join('')}</div>` : ''}
    ${d.role!=='officer' && cities.length ? `<span class="lbl">${d.role==='ruler'?'일어설 성 (주인 없는 성)':'눈을 뜬 곳'}</span><select id="rgCity" aria-label="시작할 성" style="font:inherit;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--paper2)">${cities.map(c => `<option value="${c}" ${c===d.city?'selected':''}>${cityName(c)}</option>`).join('')}</select>` : ''}
    <span class="lbl">얼굴</span>${facePick(d.face, false, true)}
    ${d.know==='0' ? '' : `<span class="lbl">회귀 전에 잘하던 것</span>
    <div class="three">${Object.entries(FOCUS).map(([k,[t,sub,st]]) => seg('focus', k, t, ST[st]+' 성장 빠름')).join('')}</div>
    <p class="small muted">${FOCUS[d.focus][1]}. 다른 인물들은 역사 속 수명대로 세상을 떠나지만, 그대의 기억으로 그 운명을 바꿀 수 있다.</p>`}
    <button class="btn" id="rgGo" ${d.role==='ruler' && !cities.length ? 'disabled' : ''}>난세로 들어간다</button>
  </div>`;
}
function bindRegForm(sc, pr){
  const nm = document.getElementById('rgName'); if (nm) nm.oninput = () => { regDraft.name = nm.value.trim().slice(0, 6); };
  $app.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => { regDraft[b.dataset.rg] = b.dataset.rv; renderTitle(); });
  $app.querySelectorAll('[data-face]').forEach(b => b.onclick = () => { regDraft.face = b.dataset.face; renderTitle(); });
  const cs = document.getElementById('rgCity'); if (cs) cs.onchange = () => { regDraft.city = cs.value; };
  const go = document.getElementById('rgGo');
  if (go) go.onclick = () => { const d = regDraft; if (!d.name) d.name = '이현'; startNew({ ...d, sc, mode:'real' }, sc, 'real', () => { G.tutPending = 1; }); };
}
/* ---------------- 내 장수: 직접 만든 장수를 기기에 저장해 두고, 게임 중 휘하로 부른다 ---------------- */
const CU_MAX = 10, CU_POINTS = 60, CU_STMAX = 18, CU_STMIN = 3;
const CU_STATS = [['mu','무용'],['yong','용병'],['ji','지략'],['jeong','정무'],['in','인망']];
const CU_TRAITS = [['ilgi','일기당천'],['gima','기마술'],['sujeon','수전'],['gung','궁술'],['hwagye','화계'],['gangye','간계'],['ganpa','간파'],['susung','수성'],['gongsung','공성'],['sinsok','신속'],['chise','치세'],['dukmang','덕망'],['yongmaeng','용맹'],['chungjeol','충절'],['jangsu','강건']];
const CU_PERS = [['uiri','의리'],['sinjung','신중'],['yongjang','용장'],['gyohwal','교활'],['onhwa','온화']];
const CU_W = [['do','대도'],['mo','창·모'],['geuk','극'],['geom','검'],['gung','활'],['pyeon','편·추']];
const CU_LOOK = { skin:[['a','밝음'],['e','흰'],['b','구릿빛'],['d','검붉음'],['c','붉음']], hat:[['helmet','투구'],['cap','관모'],['band','두건'],['scholar','윤건'],['topknot','상투'],['crown','면류관']],
  hc:[['#666666','쇠'],['#2b2b2b','먹'],['#a8382a','붉은'],['#3d7a52','푸른'],['#2f5d9e','쪽빛'],['#c9a227','금빛'],['#d9dde2','은빛']],
  beard:[['none','없음'],['stub','짧은'],['mustache','콧수염'],['goatee','턱수염'],['full','구레나룻'],['long','긴 수염'],['wild','범 수염']], eye:[['sharp','날카로운'],['calm','차분한'],['round','부리부리한'],['closed','가는']] };
const CU_LBL = { skin:'피부', hat:'쓰개', hc:'쓰개 색', beard:'수염', eye:'눈매' };
const OLDT = { ilgi:'맹장', yongmaeng:'맹장', gangye:'지장', ganpa:'지장', hwagye:'지장', dukmang:'인덕', chise:'인덕', chungjeol:'충의', gima:'기병', jangsu:'장수', susung:'강철' };
const cuList = () => META.custom || (META.custom = []);
const cuUsed = c => CU_STATS.reduce((a,[k]) => a + c.st[k], 0);
const FACES = PORTRAITS.filter(x => x.startsWith('face'));
const faceList = female => FACES.filter(x => female ? +x.slice(4) >= 13 : +x.slice(4) <= 12);
const facePick = (cur, female, all) => `<div class="facepick">${(all ? [...faceList(false), ...faceList(true)] : faceList(female)).map(x => `<button class="fp" data-face="${x}" aria-pressed="${cur===x}" aria-label="얼굴 ${x.replace(/\D/g, '')}"><img loading="lazy" decoding="async" src="portraits/${x}.webp" alt=""></button>`).join('')}</div>`;
function cuBlank(){ return { id:'cu'+Date.now().toString(36), n:'', female:false, age:22, st:{ mu:10, yong:10, ji:10, jeong:10, in:10 }, tr:['ilgi'], pers:'uiri', w:'do', look:{ img:'face01', skin:'a', hat:'helmet', hc:'#666666', beard:'mustache', bc:'', eye:'sharp', extra:'' } }; }
const cuPt = (c, size) => ptHTML(c.look, c.age, c.female, '#7a3b2a', size, 'sq');
function openCustom(){
  const L = cuList();
  const rows = L.map(c => `<div class="prow">${cuPt(c, 40)}<span class="nm">${esc(c.n)}</span><span class="mini">${c.female?'여':'남'} · ${c.age}세 · ${CU_STATS.map(([k,n]) => n[0]+c.st[k]*5).join(' ')}<br>${c.tr.map(t => CU_TRAITS.find(x=>x[0]===t)[1]).join('·')}</span><button class="ghost" data-cue="${c.id}">고치기</button></div>`).join('');
  const bg = sheet(`<h3>내 장수</h3><p class="small muted">직접 만든 장수는 이 기기에 저장되어 모든 판에서 쓸 수 있다. 게임 중 메뉴의 <b>내 장수 부르기</b>로 휘하에 들인다. (${L.length}/${CU_MAX})</p>
    ${rows || '<p class="small muted">아직 만든 장수가 없다.</p>'}
    <button class="btn" id="cuNew" ${L.length>=CU_MAX?'disabled':''}>새 장수 만들기</button><button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-cue]').forEach(b => b.onclick = () => { bg.remove(); const c = L.find(x => x.id===b.dataset.cue); openCuEdit(JSON.parse(JSON.stringify(c)), false); });
  bg.querySelector('#cuNew').onclick = () => { bg.remove(); openCuEdit(cuBlank(), true); };
}
function openCuEdit(c, isNew){
  const left = CU_POINTS - cuUsed(c);
  const seg = (k, v, t, on) => `<button class="segb" aria-pressed="${on}" data-${k}="${v}"><b>${t}</b></button>`;
  const lookRow = k => { const opts = CU_LOOK[k], i = Math.max(0, opts.findIndex(o => o[0]===c.look[k])); return `<button class="ghost" data-lk="${k}" style="display:flex;justify-content:space-between;width:100%"><span>${CU_LBL[k]}</span><b>${opts[i][1]} ▸</b></button>`; };
  const bg = sheet(`<div class="cu-head"><h3>${isNew?'새 장수 만들기':'장수 고치기'}</h3><button class="icon" data-close aria-label="닫기">✕</button></div>
    <div class="cu-hero">${cuPt(c, 200)}<div class="cu-id">
      <input id="cuName" maxlength="6" placeholder="이름 (예: 한결)" value="${esc(c.n)}">
      <div class="row">${seg('sx','m','남',!c.female)}${seg('sx','f','여',c.female)}</div>
      <div class="row between"><span class="small">나이 <b>${c.age}</b>세</span><span class="row"><button class="ghost" data-age="-1">−</button><button class="ghost" data-age="1">+</button></span></div>
      <p class="tiny muted" style="margin:0">${CU_STATS.map(([k,n]) => n+' '+c.st[k]*5).join(' · ')}</p></div></div>
    <span class="lbl">얼굴</span>${facePick(c.look.img, c.female)}
    ${c.look.img ? '' : '<span class="lbl">생김새</span>'}${c.look.img ? '' : (c.female ? ['skin','eye'] : Object.keys(CU_LOOK)).map(lookRow).join('')}
    <span class="lbl">능력 (남은 포인트 <b style="color:${left?'var(--red)':'var(--good)'}">${left*5}</b> / 총 ${CU_POINTS*5}, 항목당 ${CU_STMIN*5}~${CU_STMAX*5})</span>
    ${CU_STATS.map(([k,n]) => `<div class="row between"><span class="small" style="width:3.5em">${n}</span><div class="grow" style="height:7px;border-radius:4px;background:#26201c18;overflow:hidden"><div style="height:7px;width:${c.st[k]/20*100}%;background:var(--ink)"></div></div><b style="width:2em;text-align:right">${c.st[k]*5}</b><button class="ghost" data-st="${k}" data-d="-1">−5</button><button class="ghost" data-st="${k}" data-d="1">+5</button></div>`).join('')}
    <span class="lbl">특성 (2개까지)</span>
    <div class="chips">${CU_TRAITS.map(([k,n]) => `<button class="chip${c.tr.includes(k)?' gold':''}" data-tr="${k}" style="border:0">${n}</button>`).join('')}</div>
    <span class="lbl">성격</span><div class="three">${CU_PERS.map(([k,n]) => seg('ps',k,n,c.pers===k)).join('')}</div>
    <span class="lbl">무기</span><div class="three">${CU_W.map(([k,n]) => seg('wp',k,n,c.w===k)).join('')}</div>
    ${!isNew && grTxt(c) ? `<div class="card" style="background:#eef6ea"><b class="small">판에서 쌓은 성장</b> <span class="small">${grTxt(c)}</span><p class="tiny muted" style="margin:2px 0 4px">다음 판에 불러도 그대로 남는다.</p><button class="btn2" id="cuGrReset">성장 초기화</button></div>` : ''}
    ${isNew?'':'<div class="row"><button class="btn2 grow" id="cuCopy">공유 코드 복사</button><button class="btn2 grow" id="cuDel">이 장수 지우기</button></div>'}
    <div class="cu-foot"><button class="btn" id="cuSave">${left<0?'포인트를 넘었다':left>0?`저장 (남은 포인트 ${left*5})`:'저장'}</button></div>`);
  bg.querySelector('.sheet').classList.add('tall');
  const again = () => { const n = bg.querySelector('#cuName'); c.n = n.value.trim().slice(0,6); const y = bg.querySelector('.sheet').scrollTop; bg.remove(); const nb = openCuEdit(c, isNew); const sh = nb && nb.querySelector('.sheet'); if (sh){ sh.style.animation = 'none'; sh.scrollTop = y; } };
  bg.querySelector('#cuName').oninput = e => { c.n = e.target.value.trim().slice(0,6); };
  bg.querySelectorAll('[data-sx]').forEach(b => b.onclick = () => { c.female = b.dataset.sx==='f'; c.look.img = faceList(c.female)[0]; again(); });
  bg.querySelectorAll('[data-face]').forEach(b => b.onclick = () => { if (b.dataset.face) c.look.img = b.dataset.face; else delete c.look.img; again(); });
  bg.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { c.age = clamp(c.age + +b.dataset.age, 16, 45); again(); });
  bg.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const k = b.dataset.st, d = +b.dataset.d, v = c.st[k] + d;
    if (v < CU_STMIN || v > CU_STMAX || (d>0 && cuUsed(c) >= CU_POINTS)) return; c.st[k] = v; again(); });
  bg.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { const k = b.dataset.tr; if (c.tr.includes(k)) c.tr = c.tr.filter(x => x!==k); else { c.tr.push(k); if (c.tr.length>2) c.tr.shift(); } again(); });
  bg.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { c.pers = b.dataset.ps; again(); });
  bg.querySelectorAll('[data-wp]').forEach(b => b.onclick = () => { c.w = b.dataset.wp; again(); });
  bg.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => { const k = b.dataset.lk, o = CU_LOOK[k], i = o.findIndex(x => x[0]===c.look[k]); c.look[k] = o[(i+1) % o.length][0]; again(); });
  bg.querySelector('#cuSave').onclick = () => { c.n = bg.querySelector('#cuName').value.trim().slice(0,6);
    if (!c.n){ note('이름을 지어 주자.', [], true); return; } if (cuUsed(c) > CU_POINTS) return;
    const L = cuList(), i = L.findIndex(x => x.id===c.id); if (i>=0) L[i] = c; else if (L.length < CU_MAX) L.push(c);
    saveMeta(); track('custom_save'); bg.remove(); openCustom(); };
  const cp = bg.querySelector('#cuCopy'); if (cp) cp.onclick = () => { const code = cuCode(c); try { navigator.clipboard.writeText(code); note('공유 코드를 복사했다.', [['복사',true]]); } catch(e) { sheet(`<h3>공유 코드</h3><textarea style="width:100%;height:90px">${code}</textarea><button class="btn2" data-close>닫기</button>`); } };
  const grr = bg.querySelector('#cuGrReset'); if (grr) grr.onclick = () => { delete c.gr; const L = cuList(), i = L.findIndex(x => x.id===c.id); if (i>=0){ delete L[i].gr; saveMeta(); } again(); };
  const del = bg.querySelector('#cuDel'); if (del) del.onclick = () => { META.custom = cuList().filter(x => x.id!==c.id); saveMeta(); bg.remove(); openCustom(); };
  return bg;
}
// 내 장수가 판 안에서 자란 만큼은 기기에 남는다 (초기화하기 전까지)
function cuKeepGrowth(){
  const L = META.custom; if (!L || !L.length || !G || !G.people) return;
  let ch = false;
  for (const c of L){ const p = G.people[c.id]; if (!p || !p.custom) continue;
    const base = { m:c.st.mu*5, i:c.st.ji*5, l:c.st.yong*5, c:c.st.in*5, g:c.st.jeong*5 }, gr = {};
    for (const k of Object.keys(base)) gr[k] = Math.max((c.gr||{})[k]||0, Math.round((p[k]||0) - base[k]));
    if (JSON.stringify(gr)!==JSON.stringify(c.gr||{})){ c.gr = gr; ch = true; } }
  if (ch) saveMeta();
}
const grTxt = c => c.gr ? Object.entries(c.gr).filter(([, v]) => v > 0).map(([k, v]) => `${({m:'무',i:'지',l:'용',c:'인',g:'정'})[k]}+${v}`).join(' ') : '';
function cuSummon(c){
  if (!G || G.people[c.id]) return false;
  const b = G.year - c.age;
  const gr = c.gr || {};
  const p = { id:c.id, n:c.n, fac:'free', city:G.city, b, d:b+68, m:clamp(c.st.mu*5 + (gr.m||0)), i:clamp(c.st.ji*5 + (gr.i||0)), l:clamp(c.st.yong*5 + (gr.l||0)), c:clamp(c.st.in*5 + (gr.c||0)), g:clamp(c.st.jeong*5 + (gr.g||0)),
    tr: OLDT[c.tr.find(t => OLDT[t])] || '명장', tr2:c.tr.slice(), ap:G.year, alive:true, active:true, loy:95, army:null, look:{ ...c.look }, female:!!c.female, custom:1, wtype:c.w, pers:c.pers, gr0:{ ...gr } };
  if (G.pfac && (G.role==='ruler' || G.role==='officer')){ p.fac = G.pfac; if (city(p.city).owner!==G.pfac) p.city = capitalOf(G.pfac) || p.city; }
  G.people[p.id] = p; addBond(p.id, 70);
  if (!G.pfac){ G.retinue = G.retinue || []; G.retinue.push(p.id); }
  news(G.role==='ruler' ? `${J(c.n,'이')} 그대의 휘하에 들어왔다.` : `${J(c.n,'이')} 그대를 찾아와 곁을 지키겠다고 한다.`, true, true);
  return true;
}
function openSummon(){
  const L = cuList();
  const rows = L.map(c => { const inG = !!G.people[c.id]; return `<div class="prow">${cuPt(c, 40)}<span class="nm">${esc(c.n)}</span><span class="mini">${CU_STATS.map(([k,n]) => n[0]+c.st[k]*5).join(' ')}</span><button class="ghost" data-sm="${c.id}" ${inG?'disabled':''}>${inG?'함께하는 중':'부르기'}</button></div>`; }).join('');
  const bg = sheet(`<h3>내 장수 부르기</h3><p class="small muted">${G.role==='ruler'?'부른 장수는 바로 그대의 휘하 장수가 된다.':G.role==='officer'?'부른 장수는 같은 주군을 섬기는 동료가 되어 그대 곁에 선다.':'부른 장수는 그대를 따르는 동료가 된다. 거병하면 그대의 장수가 된다.'} 한 판에 장수마다 한 번씩 부를 수 있다.</p>
    ${rows || '<p class="small muted">만든 장수가 없다. 처음 화면의 <b>내 장수</b>에서 만들 수 있다.</p>'}<button class="btn2" data-close>닫기</button>`);
  bg.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { const c = L.find(x => x.id===b.dataset.sm); if (cuSummon(c)){ bg.remove(); toast(`${c.n}이(가) 함께한다.`, [['내 장수',true]]); save(); render(); } });
}
/* 2026-12-07 시작 속도: 그림·글꼴을 폰에 저장해 두고 두 번째 실행부터 다시 받지 않는다(이 게임 폴더·sgtd- 캐시만) */
if (!SIM && typeof navigator!=='undefined' && 'serviceWorker' in navigator && /^(https:|http:\/\/localhost)/.test(location.href))
  addEventListener('load', () => { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch(e) {} }, { once:true });
