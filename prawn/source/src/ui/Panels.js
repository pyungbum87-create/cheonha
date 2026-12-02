import { i18n, t } from './i18n.js';
import { SPECIES, PRIZES, PRIZE_TIERS, SIZE_GRADES, BAITS } from '../config/balance.js';
import { prizeImg, speciesImg, baitImg } from './assets.js';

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

// 경품 추첨: 빨간 抽奖箱을 흔들어 종이 번호표를 꺼내 펼치는 연출 (꽝 없음, 확률 공개)
export class LotteryPanel extends Modal {
  constructor(store, audio, onChange) { super('lottery'); this.store = store; this.audio = audio; this.onChange = onChange; this.busy = false; this.result = null; }

  #roll() {
    let r = Math.random() * 100, tier = PRIZE_TIERS[PRIZE_TIERS.length - 1];
    for (const tt of PRIZE_TIERS) { if ((r -= tt.p) <= 0) { tier = tt; break; } }
    const pool = PRIZES.filter((p) => p.tier === tier.id);
    return { tier, prize: pool[Math.floor(Math.random() * pool.length)] };
  }

  render() {
    const d = this.store.data, R = this.result;
    const odds = PRIZE_TIERS.map((tt) => `<span><i style="background:${tt.color}"></i>${n(tt.name)} ${tt.p}%</span>`).join('');
    this.body.innerHTML = `
      <h2>${t('lotteryTitle')}</h2>
      <div class="lbox ${this.busy ? 'shake' : ''}"><div class="lid"></div><div class="hole"></div><div class="lbl">抽奖箱</div>${this.busy ? '<div class="slip fly"></div>' : ''}</div>
      ${R ? `<div class="paper"><b class="tier" style="background:${R.tier.color}">${n(R.tier.name)}</b>
        ${prizeImg(R.prize.id) ? `<img src="${prizeImg(R.prize.id)}" alt="">` : `<div class="ticket">${n(R.prize.name)}</div>`}
        <div class="pname">${n(R.prize.name)}</div>${R.prize.id === 'freeHour' ? `<small>${t('freeHourAdded')}</small>` : ''}</div>` : ''}
      <button class="draw" ${d.tickets > 0 && !this.busy ? '' : 'disabled'}>${t('draw')} · ${t('tickets')} ${d.tickets}${t('ea')}</button>
      <div class="odds">${odds}</div>
      <p class="note">${t('lotteryNote')}</p>`;
    this.body.querySelector('.draw').onclick = () => this.#draw();
  }

  #draw() {
    const d = this.store.data;
    if (this.busy || d.tickets <= 0) return;
    d.tickets--; this.busy = true; this.result = null; this.render();
    for (let i = 0; i < 6; i++) setTimeout(() => this.audio.flap(), i * 110);
    setTimeout(() => {
      const R = this.#roll(); this.result = R; this.busy = false;
      d.prizes.push({ id: R.prize.id, from: 'lottery', at: Date.now() });
      if (R.prize.id === 'freeHour') d.sessionLeft += 3600;
      this.store.save();
      if ('SA'.includes(R.tier.id)) this.audio.prize(); else this.audio.clink();
      this.render(); this.onChange?.();
    }, 1100);
  }
}

// 도감: 생물(5종 × 크기 4등급 = 20칸) + 경품 컬렉션
export class CollectionPanel extends Modal {
  constructor(store) { super('dex'); this.store = store; this.tab = 'sp'; }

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
      }).join('');
    } else {
      html = '<div class="pgrid">' + PRIZES.map((p) => {
        const tier = PRIZE_TIERS.find((x) => x.id === p.tier), c = own[p.id] || 0, img = prizeImg(p.id);
        return `<div class="pz ${c ? '' : 'unk'}"><i style="background:${tier.color}">${n(tier.name)}</i>${img ? `<img src="${img}" alt="">` : `<div class="ticket">${n(p.name)}</div>`}<span>${c ? n(p.name) : '???'}</span>${c > 1 ? `<em>×${c}</em>` : ''}</div>`;
      }).join('') + '</div>';
    }
    this.body.innerHTML = head + `<div class="list">${html}</div>`;
    for (const b of this.body.querySelectorAll('[data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.render(); };
  }
}

// 포획 기록을 도감에 반영 (크기 등급 = 그 종 길이 범위의 4등분)
export function recordDex(store, c, baitId) {
  const d = store.data; d.dex = d.dex || {};
  const sp = SPECIES[c.species]; const lens = sp.classes.flatMap((k) => k.len);
  const lo = Math.min(...lens), hi = Math.max(...lens);
  const g = Math.max(0, Math.min(3, Math.floor(((c.len - lo) / (hi - lo)) * 4)));
  const e = (d.dex[c.species] = d.dex[c.species] || { count: 0, best: 0, bestLen: 0, first: Date.now(), grades: [false, false, false, false], tags: 0, baits: {} });
  e.count++; e.best = Math.max(e.best, c.weight); e.bestLen = Math.max(e.bestLen, c.len); e.grades[g] = true;
  if (c.tag) e.tags++;
  e.baits[baitId] = (e.baits[baitId] || 0) + 1;
}
