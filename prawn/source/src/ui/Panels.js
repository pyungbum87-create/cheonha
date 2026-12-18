import { i18n, t } from './i18n.js';
import { SPECIES, PRIZES, PRIZE_TIERS, SIZE_GRADES, BAITS, POINTS } from '../config/balance.js';
import { prizeImg, speciesImg, baitImg, lotImg } from './assets.js';
import { Confetti } from './Confetti.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const n = (o) => esc(i18n.n(o));
const day = (ts) => { const d = new Date(ts); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };

// 공통 모달 틀
class Modal {
  constructor(id) {
    this.el = document.createElement('div'); this.el.id = id; this.el.className = 'modal hide';
    this.el.innerHTML = `<div class="sheet"><button class="x" aria-label="close">✕</button><div class="body"></div></div>`;
    document.body.appendChild(this.el);
    this.body = this.el.querySelector('.body');
    this.el.querySelector('.x').onclick = () => this.close();
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.onclick = (e) => { if (e.target === this.el) this.close(); };
  }
  open() { this.render(); this.el.classList.remove('hide'); }
  close() { this.el.classList.add('hide'); }
  get isOpen() { return !this.el.classList.contains('hide'); }
}

// 경품 추첨 (지피티 상의): 결과는 누르는 순간 확정, 연출은 보여주기만 (가짜 아슬아슬 연출 없음)
// 흔들기 0.5초 → 쪽지 나옴 0.45초 → 펼침 0.4초 → 공개(등급별 빛·꽃가루·소리). 화면을 누르면 건너뜀.
const FX = {
  D: { conf: 0, cols: [], hold: 0 },
  C: { conf: 0, cols: [], hold: 0 },
  B: { conf: 14, cols: ['#7cc8ff', '#ffffff', '#3fa0e0'], hold: 0 },
  A: { conf: 30, cols: ['#ffd24a', '#e8553a', '#ffffff', '#ff8a3a'], hold: 300 },
  S: { conf: 60, cols: ['#ffd24a', '#fff3b0', '#e8553a', '#ffffff', '#c8102e'], hold: 900 },
};
export class LotteryPanel extends Modal {
  constructor(store, audio, onChange) { super('lottery'); this.store = store; this.audio = audio; this.onChange = onChange; this.stage = 'idle'; this.result = null; }

  #roll() {
    let r = Math.random() * 100, tier = PRIZE_TIERS[PRIZE_TIERS.length - 1];
    for (const tt of PRIZE_TIERS) { if ((r -= tt.p) <= 0) { tier = tt; break; } }
    const pool = PRIZES.filter((p) => p.tier === tier.id);
    return { tier, prize: pool[Math.floor(Math.random() * pool.length)] };
  }

  render() {
    const d = this.store.data, R = this.result, st = this.stage;
    const odds = PRIZE_TIERS.map((tt) => `<span><i style="background:${tt.color}"></i>${n(tt.name)} ${tt.p}%</span>`).join('');
    const reveal = st === 'reveal' && R;
    this.body.innerHTML = `
      <h2>${t('lotteryTitle')}</h2>
      <div class="lstage ${reveal ? 't' + R.tier.id : ''}" style="background-image:linear-gradient(rgba(12,9,6,.28),rgba(12,9,6,.62)),url(${lotImg('bg')})">
        <div class="rays"></div>
        <canvas class="conf"></canvas>
        <div class="lbox ${st === 'shake' ? 'shake' : ''}"><img class="lbimg" src="${lotImg('box')}" alt="">
          ${st === 'slip' || st === 'unfold' ? `<img class="slip" src="${lotImg('slip')}" alt="">` : ''}</div>
        ${st === 'unfold' ? `<div class="paper folding" style="background-image:url(${lotImg('paper')})"></div>` : ''}
        ${reveal ? `<div class="paper open" style="background-image:url(${lotImg('paper')})">${R.tier.id === 'S' || R.tier.id === 'A' ? `<img class="ribbon" src="${lotImg('ribbon')}" alt="">` : ''}<b class="tier" style="background:${R.tier.color}">${n(R.tier.name)}</b>
          ${prizeImg(R.prize.id) ? `<img class="pimg" src="${prizeImg(R.prize.id)}" alt="">` : ''}
          <div class="pname">${n(R.prize.name)}</div><div class="pp">${POINTS.prize[R.prize.id] ? '+' + POINTS.prize[R.prize.id] + 'P' : ''}</div>${R.prize.id === 'freeHour' ? `<small>${t('freeHourAdded')}</small>` : ''}</div>` : ''}
      </div>
      <button class="draw" ${d.tickets > 0 && (st === 'idle' || st === 'reveal') ? '' : 'disabled'}>${t('draw')} · ${t('tickets')} ${d.tickets}${t('ea')}</button>
      <div class="odds">${odds}</div>
      <p class="note">${t('lotteryNote')}</p>`;
    this.body.querySelector('.draw').onclick = () => this.#draw();
    this.body.querySelector('.lstage').onclick = () => this.#skip();
    this.conf = new Confetti(this.body.querySelector('.conf'));
  }

  #wait(ms) { return new Promise((ok) => { this.skipTo = ok; this.tm = setTimeout(ok, ms); }); }
  #skip() { if (this.stage !== 'idle' && this.stage !== 'reveal') { this.fast = true; clearTimeout(this.tm); this.skipTo?.(); } }

  async #draw() {
    const d = this.store.data;
    if (d.tickets <= 0 || (this.stage !== 'idle' && this.stage !== 'reveal')) return;
    d.tickets--; this.fast = false;
    // 결과는 지금 확정하고 저장 (연출을 건너뛰거나 창을 닫아도 같음)
    const R = this.#roll(); this.result = R;
    d.prizes.push({ id: R.prize.id, from: 'lottery', at: Date.now() });
    if (R.prize.id === 'freeHour') d.sessionLeft += 3600;
    this.store.save(); this.onChange?.();
    const go = async (stage, ms, fx) => { this.stage = stage; this.render(); fx?.(); if (!this.fast) await this.#wait(ms); };
    await go('shake', 520, () => { for (let i = 0; i < 5; i++) setTimeout(() => this.audio.rustle?.(), i * 95); });
    await go('slip', 450, () => this.audio.flap());
    await go('unfold', 380, () => this.audio.rustle?.());
    this.stage = 'reveal'; this.render();
    const F = FX[R.tier.id];
    this.audio.fanfare?.(R.tier.id);
    try { navigator.vibrate?.(R.tier.id === 'S' ? [30, 60, 30] : R.tier.id === 'A' ? [30] : R.tier.id === 'B' ? [15] : []); } catch { /* 미지원 */ }
    if (F.conf) { this.conf.burst(F.conf, F.cols); if (R.tier.id === 'S') setTimeout(() => this.conf.burst(40, F.cols, { x: 0.2, power: 0.8 }), 450), setTimeout(() => this.conf.burst(40, F.cols, { x: 0.8, power: 0.8 }), 700); }
  }
  close() { super.close(); clearTimeout(this.tm); this.stage = 'idle'; this.result = null; }
}

// 도감: 생물(5종 × 크기 4등급 = 20칸) + 경품 컬렉션
export class CollectionPanel extends Modal {
  constructor(store) { super('dex'); this.store = store; this.tab = 'sp'; }

  // 왕새우(150g 이상, 희귀 등급) 기념 카드 — 한 번이라도 낚으면 사진과 마릿수 표시
  #kingCard(e) {
    const k = e?.kings || 0, img = speciesImg('king');
    return `<div class="card king ${k ? '' : 'unk'}">${img ? `<img src="${img}" alt="">` : ''}
      <div class="info"><b>${k ? t('dexKing') : '???'}</b>
      <div class="row">${k ? `<span>${t('dexCount')} <b>${k}</b></span><span>${t('best')} <b>${e.best}g</b></span>` : `<span>${t('dexKingHint')}</span>`}</div></div></div>`;
  }

  render() {
    const d = this.store.data, dex = d.dex || {};
    const got = Object.values(dex).reduce((s, e) => s + (e.grades || []).filter(Boolean).length, 0);
    const own = {}; for (const p of d.prizes) if (p.id) own[p.id] = (own[p.id] || 0) + 1;
    const head = `<h2>${t('dexTitle')}</h2><div class="tabs"><button data-tab="sp" class="${this.tab === 'sp' ? 'on' : ''}">${t('dexSpecies')} ${got}/20</button><button data-tab="pz" class="${this.tab === 'pz' ? 'on' : ''}">${t('dexPrizes')} ${Object.keys(own).length}/${PRIZES.length}</button></div>`;
    let html;
    if (this.tab === 'sp') {
      html = Object.entries(SPECIES).map(([id, sp]) => {
        const e = dex[id];
        const img = speciesImg(id);
        const grades = SIZE_GRADES.map((g, i) => `<i class="${e?.grades?.[i] ? 'on' : ''}">${n(g)}</i>`).join('');
        const topBait = e?.baits ? Object.entries(e.baits).sort((a, b) => b[1] - a[1])[0] : null;
        const bait = topBait ? BAITS.find((b) => b.id === topBait[0]) : null;
        return `<div class="card ${e ? '' : 'unk'}">${img ? `<img src="${img}" alt="">` : ''}
          <div class="info"><b>${e ? n(sp.name) : '???'}</b>
          ${e ? `<div class="row"><span>${t('dexCount')} <b>${e.count}</b></span><span>${t('best')} <b>${e.best}g</b></span><span>${(e.bestLen * 100).toFixed(1)}cm</span></div>
          <div class="row"><span>${t('dexFirst')} ${day(e.first)}</span>${e.tags ? `<span>🎁 ${e.tags}</span>` : ''}${bait ? `<span>${bait && baitImg(bait.id) ? `<img class="mini" src="${baitImg(bait.id)}" alt="">` : ''}${n(bait.name)}</span>` : ''}</div>` : `<div class="row muted">${t('dexUnknown')}</div>`}
          <div class="grades">${grades}</div></div></div>`;
      }).join('') + this.#kingCard(dex.prawn);
    } else {
      html = '<div class="pgrid">' + PRIZES.map((p) => {
        const tier = PRIZE_TIERS.find((x) => x.id === p.tier), c = own[p.id] || 0, img = prizeImg(p.id);
        return `<div class="pz ${c ? '' : 'unk'}"><i style="background:${tier.color}">${n(tier.name)}</i>${img ? `<img src="${img}" alt="">` : `<div class="ticket">${n(p.name)}</div>`}<span>${n(p.name)}</span><small class="pp">${POINTS.prize[p.id] ? POINTS.prize[p.id] + 'P' : '+60' + t('vsMin')}</small>${c > 1 ? `<em>×${c}</em>` : ''}</div>`;
      }).join('') + '</div>';
    }
    this.body.innerHTML = head + `<div class="list">${html}</div>`;
    for (const b of this.body.querySelectorAll('[data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.render(); };
  }
}

// 포획 기록을 도감에 반영 (크기 등급 = 그 종 길이 범위의 4등분)
export function recordDex(store, c, baitId) {
  const d = store.data; d.dex = d.dex || {};
  const sp = SPECIES[c.species]; const lens = sp.classes.filter((k) => !k.rare).flatMap((k) => k.len);
  const lo = Math.min(...lens), hi = Math.max(...lens);
  const g = Math.max(0, Math.min(3, Math.floor(((c.len - lo) / (hi - lo)) * 4)));
  const e = (d.dex[c.species] = d.dex[c.species] || { count: 0, best: 0, bestLen: 0, first: Date.now(), grades: [false, false, false, false], tags: 0, baits: {} });
  if (!e.grades[g]) d.sessDex = (d.sessDex || 0) + 1;
  e.count++; e.best = Math.max(e.best, c.weight); e.bestLen = Math.max(e.bestLen, c.len); e.grades[g] = true;
  if (c.tag) e.tags++;
  if (c.cls?.rare) e.kings = (e.kings || 0) + 1;
  e.baits[baitId] = (e.baits[baitId] || 0) + 1;
}

// 가족 대결: 접속(서버 주소·이름·방) → 대기실(참가자, 방장이 시간 고르고 시작) → 결과
const fmtW = (w) => (w >= 1000 ? (w / 1000).toFixed(2) + 'kg' : w + 'g');
export class VersusPanel extends Modal {
  constructor() { super('versus'); this.v = null; }
  bind(v) { this.v = v; }
  update(v) { this.v = v; if (this.isOpen) this.render(); }
  showResult(v) { this.v = v; this.tab = 'result'; this.open(); }
  render() {
    const v = this.v, cfg = v.cfg, st = v.state, on = v.status === 'on';
    let html = `<h2>${t('vsTitle')}</h2>`;
    if (this.tab === 'result' && v.result) {
      html += `<div class="vsres">${v.result.map((r, i) => `<div class="r ${r.id === v.me ? 'me' : ''}"><b>${['🥇', '🥈', '🥉'][i] || i + 1}</b><span>${esc(r.name)}</span><em>${fmtW(r.total)}</em><small>${r.count}${t('netTotal')} · ${t('netBest')} ${r.best}g</small></div>`).join('')}</div>
        <p class="note">${t('vsReward')}</p><button class="vsok">${t('close')}</button>`;
      this.body.innerHTML = html; this.body.querySelector('.vsok').onclick = () => { this.tab = null; this.render(); };
      return;
    }
    if (v.status === 'off') {
      html += `<label class="f">${t('vsServer')}<input id="vsServer" placeholder="xxxx.cpolar.cn" value="${esc(cfg.server || '')}" autocapitalize="off" autocomplete="off"></label>
        <label class="f">${t('vsName')}<input id="vsName" maxlength="10" value="${esc(cfg.name || '')}"></label>
        <label class="f">${t('vsRoom')}<input id="vsRoom" maxlength="8" value="${esc(cfg.room || 'FAMILY')}" autocapitalize="characters"></label>
        ${v.err ? `<p class="warn">${t('vsErr_' + v.err) || v.err}</p>` : ''}
        <button class="vsgo">${t('vsJoin')}</button><p class="note">${t('vsHelp')}</p>`;
      this.body.innerHTML = html;
      this.body.querySelector('.vsgo').onclick = () => {
        const g = (id) => this.body.querySelector(id).value.trim();
        if (!g('#vsName')) { this.body.querySelector('#vsName').focus(); return; }
        v.join(g('#vsServer'), g('#vsName'), g('#vsRoom') || 'FAMILY');
      };
      return;
    }
    const m = st?.match, players = (st?.players || []).slice().sort((a, b) => b.total - a.total);
    html += `<div class="vsst">${on ? `🟢 ${t('vsOnline')} · ${t('vsRoom')} <b>${esc(st?.room || cfg.room)}</b>` : `🟡 ${t('vsConnecting')}`}</div>
      <div class="vslist">${players.map((p, i) => `<div class="r ${p.id === v.me ? 'me' : ''} ${p.online ? '' : 'off'}"><b>${i + 1}</b><span>${esc(p.name)}${p.host ? ' 👑' : ''}</span><em>${fmtW(p.total)}</em><small>${p.count}${t('netTotal')}</small></div>`).join('')}</div>`;
    if (m?.state === 'run' || m?.state === 'count') html += `<p class="vsrun">${t('vsRunning')}</p>${v.isHost ? `<button class="vsstop">${t('vsStop')}</button>` : ''}`;
    else if (v.isHost) html += `<div class="seg vsmin">${[10, 15, 30, 60].map((x) => `<button data-min="${x}" class="${x === (this.min || 15) ? 'on' : ''}">${x}${t('vsMin')}</button>`).join('')}</div><button class="vsstart">${t('vsStart')}</button>`;
    else html += `<p class="note">${t('vsWaitHost')}</p>`;
    html += `<button class="vsleave">${t('vsLeave')}</button>`;
    this.body.innerHTML = html;
    this.body.querySelector('.vsleave').onclick = () => v.leave();
    this.body.querySelector('.vsstop')?.addEventListener('click', () => v.stop());
    this.body.querySelector('.vsstart')?.addEventListener('click', () => { v.start(this.min || 15); this.close(); });
    for (const b of this.body.querySelectorAll('[data-min]')) b.onclick = () => { this.min = +b.dataset.min; this.render(); };
  }
}

// 1시간 정산표: 이용료, 잡은 생물 가치, 받은 경품, 손익, 지갑 잔액
export class SettlementPanel extends Modal {
  constructor() { super('settle'); this.r = null; this.final = false; this.onNext = null; }
  show(r, final, onNext) { this.r = r; this.final = final; this.onNext = onNext; this.open(); }
  close() { super.close(); if (this.final) { this.final = false; this.onNext?.(); } }
  render() {
    const r = this.r, sp = (k) => n(SPECIES[k].name), sign = (v) => (v > 0 ? '+' : '') + v + 'P';
    const mm = Math.floor(r.used / 60), ss = String(Math.floor(r.used % 60)).padStart(2, '0');
    const prizeList = r.prizes.length ? r.prizes.map((x) => `<li><span>${n(x.name)}${x.id === 'freeHour' ? ` <small>(${t('stFreeHour')})</small>` : ''}</span><b>${sign(x.p)}</b></li>`).join('') : `<li class="muted">${t('none')}</li>`;
    const catchList = r.catchRows.length ? r.catchRows.map((x) => `<li><span>${sp(x.sp)} ${x.g}g</span><b>${sign(x.p)}</b></li>`).join('') : `<li class="muted">${t('none')}</li>`;
    const mood = r.net >= r.fee * 0.3 ? t('stGreat') : r.net >= 0 ? t('stEven') : t('stLoss');
    this.body.innerHTML = `<h2>${t(this.final ? 'stTitleEnd' : 'stTitleNow').replace('{m}', r.min)}</h2>
      <div class="st-top"><div><small>${t('stTime')}</small><b>${mm}:${ss}</b></div><div><small>${t('count')}</small><b>${r.count}</b></div><div><small>${t('weight')}</small><b>${r.weight}g</b></div></div>
      ${this.final ? `<div class="scale"><small>${t('stScale')}</small><b>${(r.weight / 1000).toFixed(3)}</b><i>kg</i><em>${(r.weight / 500).toFixed(2)} 斤</em></div>` : ''}
      <ul class="st"><li class="h"><span>${t('stFee').replace('{m}', r.min)}</span><b class="neg">${r.fee ? '-' + r.fee + 'P' : t('stFree')}</b></li>
        <li class="h"><span>${t('stCatch')}</span><b>${sign(r.catchP)}</b></li>${catchList}
        <li class="h"><span>${t('stPrize')}</span><b>${sign(r.prizeP)}</b></li>${prizeList}
        ${r.svc > 0 ? `<li class="h"><span>${t('stSvc')}</span><b class="pos">${sign(r.svc)}</b></li>` : ''}
        <li class="tot"><span>${t('stNet')}</span><b class="${r.net >= 0 ? 'pos' : 'neg'}">${sign(r.net)}</b></li></ul>
      <p class="st-mood">${mood}</p>
      <div class="st-sub"><span>${t('best')} ${r.best}g</span><span>${t('stDouble')} ${r.doubles}</span><span>${t('tickets')} +${r.tickets}</span><span>${t('stDex')} +${r.newDex}</span></div>
      <p class="st-bal">${t('stBalance')} <b>${r.balance}P</b>${this.final ? '' : ` <small>(${t('stPending')})</small>`}</p>
      ${this.final ? `<button class="st-next">${t('stNext')}</button>` : ''}
      <p class="note">${t('stNote')}</p>`;
    this.body.querySelector('.st-next')?.addEventListener('click', () => this.close());
  }
}

// 낚시 시작: 시간 고르기(15/30/60분, 이용료 차감) + 포인트 충전(혼자: 바로 / 가족 대결: 사장님 승인 대기)
export class SessionPanel extends Modal {
  constructor({ settlement, onStart }) { super('session'); this.s = settlement; this.onStart = onStart; this.min = 30; this.msg = ''; }
  render() {
    const w = this.s.wallet, fee = (m) => this.s.fee(m), bal = w.balance;
    const L = (this.s.store.data.ledger || []).slice(-4).reverse();
    this.body.innerHTML = `<h2>${t('ssTitle')}</h2>
      <p class="ss-bal">${t('stBalance')} <b>${bal}P</b>${w.pending ? ` <small class="warn">(${t('ssPending').replace('{n}', w.pending)})</small>` : ''}</p>
      <h4>${t('ssTime')}</h4>
      <div class="seg ss-min">${POINTS.durations.map((m) => `<button data-m="${m}" class="${m === this.min ? 'on' : ''}">${m}${t('vsMin')}<small>${this.s.free ? t('freeTag') : fee(m) + 'P'}</small></button>`).join('')}</div>
      <button class="ss-go" ${bal >= fee(this.min) ? '' : 'disabled'}>${this.s.free ? t('ssStartFree').replace('{m}', this.min) : t('ssStart').replace('{m}', this.min).replace('{fee}', fee(this.min))}</button>
      ${bal < fee(this.min) ? `<p class="warn" style="text-align:center">${t('ssLack')}</p>` : ''}
      ${this.s.free ? `<p class="note">${t('ssFree')}</p>` : `<h4>${t('ssCharge')}</h4>
      <div class="seg ss-amt">${[50, 100, 200].map((a) => `<button data-a="${a}">+${a}P</button>`).join('')}</div>
      <div class="ss-row"><input id="ssAmt" type="number" min="1" max="1000" inputmode="numeric" placeholder="${t('ssCustom')}"><button class="ss-ch">${t(w.remote ? 'ssRequest' : 'ssChargeBtn')}</button></div>
      <p class="note">${t(w.remote ? 'ssRemoteNote' : 'ssLocalNote')}</p>`}
      ${this.msg ? `<p class="ss-msg">${this.msg}</p>` : ''}
      <button class="ss-later">${t('ssLater')}</button>
      ${L.length ? `<ul class="st ss-led">${L.map((x) => `<li><span>${new Date(x.at).toLocaleTimeString().slice(0, 5)} ${t('led_' + x.type)}${x.note ? ' · ' + x.note : ''}</span><b class="${x.amt >= 0 ? 'pos' : 'neg'}">${x.amt > 0 ? '+' : ''}${x.amt}P</b></li>`).join('')}</ul>` : ''}`;
    for (const b of this.body.querySelectorAll('[data-m]')) b.onclick = () => { this.min = +b.dataset.m; this.msg = ''; this.render(); };
    const charge = async (a) => {
      if (!(a > 0 && a <= 1000)) return;
      const r = await w.charge(a);
      this.msg = r.ok ? t('ssCharged').replace('{n}', a) : r.pending ? t('ssRequested').replace('{n}', a) : t('ssFail');
      this.render();
    };
    for (const b of this.body.querySelectorAll('[data-a]')) b.onclick = () => charge(+b.dataset.a);
    const ch = this.body.querySelector('.ss-ch'); if (ch) ch.onclick = () => charge(Math.floor(+this.body.querySelector('#ssAmt').value));
    this.body.querySelector('.ss-later').onclick = () => this.close();
    this.body.querySelector('.ss-go').onclick = async () => { if (await this.onStart(this.min)) this.close(); else { this.msg = t('ssLack'); this.render(); } };
  }
}
