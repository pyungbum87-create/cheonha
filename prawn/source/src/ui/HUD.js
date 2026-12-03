import { i18n, t } from './i18n.js';
import { SPECIES, BAITS, SPOTS, PRIZES, TICKET_RULES } from '../config/balance.js';
import { baitImg } from './assets.js';

// 화면 UI: 낚시 중에는 찌를 가리지 않게 가장자리에 작게
export class HUD {
  constructor(root, store) { this.root = root; this.store = store; this.$ = (s) => root.querySelector(s); }

  bind(h) {
    this.h = h;
    this.$('#start').onclick = () => { this.$('#intro').classList.add('hide'); h.onStart(); };
    this.$('#rebait').onclick = () => h.onRebait();
    this.$('#netBtn').onclick = () => h.onNet(true);
    this.$('#netSum').onclick = (e) => { if (e.target.closest('button')) h.onNet(false); };
    this.$('#menuBtn').onclick = () => this.#toggle('#menu');
    this.$('#menuClose').onclick = () => this.$('#menu').classList.add('hide');
    this.$('#fs').onclick = () => h.onFullscreen();
    this.$('#lotBtn').onclick = () => { this.$('#menu').classList.add('hide'); h.onLottery(); };
    this.$('#dexBtn').onclick = () => { this.$('#menu').classList.add('hide'); h.onDex(); };
    this.$('#clockChip').onclick = () => h.onSettle();
    this.$('#settleBtn').onclick = () => { this.$('#menu').classList.add('hide'); h.onSettle(); };
    this.$('#resetBtn').onclick = () => this.$('#resetBox').classList.toggle('hide');
    this.$('#resetNo').onclick = () => this.$('#resetBox').classList.add('hide');
    this.$('#resetRound').onclick = () => { this.$('#resetBox').classList.add('hide'); this.$('#menu').classList.add('hide'); h.onReset('round'); };
    // 전부 지우기는 한 번 더 눌러야 실행 (실수 방지)
    this.$('#resetAll').onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('resetSure'); setTimeout(() => { delete b.dataset.sure; b.textContent = t('resetAll'); }, 4000); return; } h.onReset('all'); };
    this.$('#vsBtn').onclick = () => { this.$('#menu').classList.add('hide'); h.onVersus(); };
    this.$('#vsBoard').onclick = () => h.onVersus();
    this.$('#ticketChip').onclick = () => h.onLottery();
    for (const el of this.root.querySelectorAll('[data-diff]')) el.onclick = () => { h.onDifficulty(el.dataset.diff); this.#mark(); };
    for (const el of this.root.querySelectorAll('[data-lang]')) el.onclick = () => { i18n.set(el.dataset.lang); this.#mark(); this.refresh(); };
    this.$('#volAmb').oninput = (e) => h.onVolume('amb', +e.target.value);
    this.$('#volSfx').oninput = (e) => h.onVolume('sfx', +e.target.value);
    this.$('#volAmb').value = this.store.data.vol.amb; this.$('#volSfx').value = this.store.data.vol.sfx;
    this.$('#baitBtn').onclick = () => this.#toggle('#baitPanel');
    this.$('#spotBtn').onclick = () => this.#toggle('#spotPanel');
    this.$('#aimL').onclick = () => h.onAim(-0.09); this.$('#aimR').onclick = () => h.onAim(0.09);
    this.$('#hookBtn').onclick = () => { h.onDouble(!this.store.data.double); this.refresh(); };
    this.$('#depthBtn').onclick = () => this.#toggle('#depthPanel');
    // 수심·찌맞춤(调漂) 패널: +/−1cm, 자동 맞춤, 미끼 크기
    this.$('#depthPanel').onclick = (e) => {
      const b = e.target.closest('[data-dep],[data-size]'); if (!b) return;
      if (b.dataset.dep === 'auto') h.onDepthAuto(!this.dInfo?.auto); else if (b.dataset.dep) h.onDepth(+b.dataset.dep);
      if (b.dataset.size) { h.onBaitSize(b.dataset.size); this.refresh(); }
    };
    this.$('#baitPanel').onclick = (e) => { const b = e.target.closest('[data-bait]'); if (b) { h.onBait(b.dataset.bait); this.$('#baitPanel').classList.add('hide'); this.refresh(); } };
    this.$('#spotPanel').onclick = (e) => { const b = e.target.closest('[data-spot]'); if (b) { h.onSpot(b.dataset.spot); this.$('#spotPanel').classList.add('hide'); this.refresh(); } };
    for (const el of this.root.querySelectorAll('.hud button, .panel, .intro, #netSum')) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    i18n.apply(); this.#mark(); this.refresh();
  }
  #toggle(sel) { for (const s of ['#menu', '#baitPanel', '#spotPanel', '#depthPanel']) if (s !== sel) this.$(s).classList.add('hide'); this.$(sel).classList.toggle('hide'); }
  #mark() {
    for (const el of this.root.querySelectorAll('[data-diff]')) el.classList.toggle('on', el.dataset.diff === this.store.data.difficulty);
    for (const el of this.root.querySelectorAll('[data-lang]')) el.classList.toggle('on', el.dataset.lang === i18n.lang);
  }

  // 수심 정보(0.25초마다): 버튼 글자 + 열려 있으면 패널 숫자 갱신
  depthInfo(d) {
    this.dInfo = d; const cm = (v) => (v * 100).toFixed(1);
    this.$('#depthBtn').textContent = `${t('depth')} · ${d.auto ? t('auto') : (d.gap * 100 < 0.6 ? t('onBottom') : cm(d.gap) + 'cm')}`;
    const P = this.$('#depthPanel'); if (P.classList.contains('hide')) return;
    const sz = this.store.data.baitSize || 'M';
    P.innerHTML = `<h3>${t('depthTitle')}</h3>
      <div class="dread"><span>${t('hookGap')}</span><b>${d.gap * 100 < 0.6 ? t('onBottom') : cm(d.gap) + ' cm'}</b>
        <span>${t('exposedBeads')}</span><b>${d.exposed}${t('beadUnit')}</b><span>${t('baitLeft')}</span><b>${Math.round(d.bait * 100)}%</b></div>
      <div class="meter"><i style="width:${Math.round(d.bait * 100)}%"></i></div>
      <div class="row"><button data-dep="-1">▲ 1cm</button><button data-dep="1">▼ 1cm</button><button data-dep="auto" class="${d.auto ? 'on' : ''}">${t('auto')}</button></div>
      <h3>${t('baitSize')}</h3><div class="row">${['S', 'M', 'L'].map((k) => `<button data-size="${k}" class="${k === sz ? 'on' : ''}">${t('size' + k)}</button>`).join('')}</div>
      <small>${t('depthHelp')}</small>`;
  }

  refresh() {
    const d = this.store.data, n = (o) => i18n.n(o);
    i18n.apply();
    this.$('#count').textContent = d.count;
    this.$('#weight').textContent = d.weight >= 1000 ? (d.weight / 1000).toFixed(2) + 'kg' : d.weight + 'g';
    const s = Math.max(0, Math.round(d.sessionLeft));
    // 이용 시간이 없으면 시계 자리가 "▶ 낚시 시작" 버튼이 됨
    const idle = !(d.sessStart && d.sessionLeft > 0);
    this.$('#clockChip').classList.toggle('idle', idle);
    this.$('#clock').textContent = idle ? t('ssIdle') : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    this.$('#tickets').textContent = d.tickets;
    this.$('#pointsV').textContent = `${this.wallet ? this.wallet.balance : d.points ?? 0}P`;
    this.$('#netBtn').textContent = `${t('net')} ${d.count}`;
    this.$('#best').textContent = d.best ? d.best + 'g' : '-';
    const bait = BAITS.find((b) => b.id === d.bait) || BAITS[0], spot = SPOTS.find((x) => x.id === d.spot) || SPOTS[0];
    const bimg = (b) => (baitImg(b.id) ? `<img class="bi" src="${baitImg(b.id)}" alt="">` : `<i class="sw" style="background:#${b.color.toString(16).padStart(6, '0')}"></i>`);
    this.$('#baitBtn').innerHTML = `${bimg(bait)}${n(bait.name)}`;
    this.$('#spotBtn').textContent = `${t('spot')} · ${n(spot.name)}`;
    const hk = (x) => `<path d="M${x} 2v9a3 3 0 0 1-6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    this.$('#hookBtn').innerHTML = `<svg width="${d.double ? 22 : 12}" height="16" viewBox="0 0 ${d.double ? 22 : 12} 16" style="vertical-align:-3px;margin-right:5px">${hk(9)}${d.double ? hk(19) : ''}</svg>${d.double ? t('doubleHook') : t('single')}`;
    this.$('#baitPanel').innerHTML = `<h3>${t('baitPick')}</h3>` + BAITS.map((b) => `<button data-bait="${b.id}" class="${b.id === bait.id ? 'on' : ''}">${bimg(b)}${n(b.name)}</button>`).join('');
    this.$('#spotPanel').innerHTML = `<h3>${t('spotPick')}</h3>` + SPOTS.map((x) => `<button data-spot="${x.id}" class="${x.id === spot.id ? 'on' : ''}">${n(x.name)}</button>`).join('');
    const pz = this.$('#prizes');
    const pn = (p) => { const x = PRIZES.find((q) => q.id === p.id); return x ? n(x.name) : t(p.prize || ''); };
    pz.innerHTML = d.prizes.length ? d.prizes.slice(-8).reverse().map((p) => `<li>${pn(p)} <small>${p.from === 'lottery' ? t('openLottery') : t(p.from)}</small></li>`).join('') : `<li class="muted">${t('none')}</li>`;
    // 추첨권 칩: 장수 + 다음 장까지 누적 무게 진행 막대
    const need = d.tw0 ? TICKET_RULES.everyTotal : TICKET_RULES.firstTotal;
    this.$('#ticketChip').classList.remove('hide'); this.$('#ticketN').textContent = d.tickets;
    this.$('#ticketChip').classList.toggle('has', d.tickets > 0);
    this.$('#ticketBar').style.width = `${Math.min(100, ((d.tw || 0) / need) * 100)}%`;
    this.$('#ticketNext').textContent = `${d.tw || 0}/${need}g`;
    this.$('#log').innerHTML = d.log.slice(0, 8).map((x) => `<li>${n(SPECIES[x.sp || 'prawn'].name)} ${x.l}cm · ${x.w}g${x.tag ? ' · 🎁' : ''}</li>`).join('') || `<li class="muted">${t('none')}</li>`;
  }
  setPhase(text) { const el = this.$('#phase'); el.textContent = text; el.classList.toggle('hide', !text); }
  toast(text) { const el = this.$('#toast'); el.textContent = text; el.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('show'), 1900); }
  // 살림망 요약(2D): 이번 판에 잡은 마릿수·무게·종류별·최대
  netSummary(show) {
    const el = this.$('#netSum'); el.classList.toggle('hide', !show); this.$('#netBtn').classList.toggle('hide', show);
    if (!show) return;
    const d = this.store.data, n = (o) => i18n.n(o), sp = d.species || {};
    const rows = Object.keys(SPECIES).filter((k) => sp[k]).map((k) => `<span>${n(SPECIES[k].name)} ${sp[k]}</span>`).join('');
    el.innerHTML = `<h4>${t('netTitle')}</h4>${d.count ? `<b>${d.count}${t('netTotal')} · ${d.weight >= 1000 ? (d.weight / 1000).toFixed(2) + 'kg' : d.weight + 'g'}</b><div class="row">${rows}</div><div class="row"><span>${t('netBest')} ${d.best}g</span></div>` : `<div class="row">${t('netEmpty')}</div>`}<button>${t('netClose')}</button>`;
  }
  // 상단 알림판: "누가 무엇을 몇 g 낚았다". 최대 3줄, 한 줄 4.5초(큰 것 6초)
  feed({ who, me = false, species, cls, weight, big = false, extra = '' }) {
    const box = this.$('#feed'), n = (o) => (typeof o === 'string' ? o : i18n.n(o));
    const el = document.createElement('div'); el.className = `f${me ? ' me' : ''}${big ? ' big' : ''}`;
    const size = cls ? n(cls) + ' ' : '';
    el.innerHTML = t(me ? 'feedMe' : 'feedLine').replace('{who}', `<b>${n(who || '')}</b>`).replace('{what}', `${size}${n(SPECIES[species].name)}`).replace('{w}', `<em>${weight}g</em>`) + (extra ? ` ${extra}` : '');
    box.prepend(el); requestAnimationFrame(() => el.classList.add('in'));
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, big ? 6000 : 4500);
  }
  // 대결 중 순위표(왼쪽) + 남은 시간
  versusBoard(v) {
    const el = this.$('#vsBoard'), st = v.state;
    if (!v.active || !st) { el.classList.add('hide'); return; }
    const m = st.match, left = v.left, mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(Math.floor(left % 60)).padStart(2, '0');
    const head = m.state === 'run' ? `⏱ ${mm}:${ss}` : m.state === 'count' ? t('vsCount') : m.state === 'end' ? t('vsEnded') : t('vsLobby');
    const rows = st.players.slice().sort((a, b) => b.total - a.total).slice(0, 6)
      .map((p, i) => `<div class="${p.id === v.me ? 'me' : ''}"><i>${i + 1}</i><span>${p.name.replace(/[<>&]/g, '')}</span><b>${p.total}g</b></div>`).join('');
    el.innerHTML = `<div class="h">${v.status === 'on' ? '' : '⚠ '}${head}</div>${rows}`; el.classList.remove('hide');
  }
  hideCard() { clearTimeout(this._ct); this.$('#card').classList.remove('show'); }
  catchCard(c, showMs) {
    const n = (o) => i18n.n(o), el = this.$('#card');
    const sz = c.species === 'prawn' ? n(c.cls.label) + ' ' : '';
    el.innerHTML = `<div class="k">${c.tag ? t('prizeShrimp') : t('caught')}</div><b>${sz}${n(SPECIES[c.species].name)}</b><div>${(c.len * 100).toFixed(1)}cm · ${c.weight}g</div>${c.tag ? `<div class="tag">${t(c.tag.name)} → ${t(c.tag.prize)}</div>` : ''}${showMs ? `<div class="k nx">${t('tapNext')}</div>` : ''}`;
    el.classList.toggle('prize', !!c.tag); el.classList.toggle('low', !!showMs);
    el.classList.add('show'); clearTimeout(this._ct); if (!showMs) this._ct = setTimeout(() => el.classList.remove('show'), c.tag ? 4200 : 2600);
    this.refresh();
  }
  guide(r) { this.$('#guide').style.opacity = r > 0.75 ? 1 : 0; }
  // 걸렸을 때 화면 가장자리에 장력(묵직함) 표시
  tension(v) { this.$('#load').style.opacity = Math.min(0.9, v * 0.6); }
  haptic(p) { try { navigator.vibrate?.(p); } catch { /* 미지원 */ } }
}
