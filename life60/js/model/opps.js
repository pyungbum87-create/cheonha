// 기회 사건(동업·지인 투자·중고거래): 생길 때 속사정(좋음·보통·위험·사기)을 정해 두고, 조사하면 단서가 보인다
// 조사해도 성공이 보장되지는 않는다. ‘원금 보장 고수익’ 같은 명백한 사기 신호는 data.js의 scam 사건으로 따로 남긴다
import { OPP_KINDS } from '../data.js?v=11';

const STATES = ['good', 'normal', 'risky', 'scam'];

export class Opportunities {
  #live = []; #cool = {};
  get live() { return this.#live.map((x) => ({ ...x })); }
  get invested() { return this.#live.reduce((s, x) => s + (x.amt || 0), 0); }
  // 새 기회 하나(속사정은 여기서 확정, 저장해도 바뀌지 않음)
  spawn(g, rng) {
    const kinds = Object.keys(OPP_KINDS).filter((k) => { const K = OPP_KINDS[k]; return g.age >= K.age[0] && g.age <= K.age[1] && !(this.#cool[k] > g.month); });
    if (!kinds.length) return null;
    const kind = rng.pick(kinds); const K = OPP_KINDS[kind]; this.#cool[kind] = g.month + K.cool;
    const friend = g.people.get('friend');
    // 동업은 친구의 믿음·형편이 좋을수록 좋은 기회일 가능성이 크다
    const w = [...K.odds]; if (K.friend) { w[0] += (friend.trust - 50) / 200 + friend.fortune * 0.05; w[3] -= (friend.trust - 50) / 400; }
    const state = STATES[pickIndex(w.map((x) => Math.max(0.02, x)), rng)];
    const tpl = rng.pick(K.items); const amt = Math.round(tpl.amt * g.econ.inflIndex / 10) * 10;
    return { kind, state, name: tpl.name, art: tpl.art, amt, small: Math.round(amt * (K.smallShare || 0) / 10) * 10, look: Math.round(K.look * g.econ.inflIndex), month: g.month,
      free: rng.pick(K.clues[state].free), deep: rng.shuffle([...K.clues[state].deep]).slice(0, 2) };
  }
  // 투자(동업·지인 투자): 결과는 몇 달 뒤 정해진다(경기·내 기술도 반영)
  commit(o, amt, g, rng) {
    const K = OPP_KINDS[o.kind]; this.#live.push({ kind: o.kind, state: o.state, name: o.name, art: o.art || K.art, from: g.month, amt, due: g.month + rng.int(...K.after), small: amt < o.amt });
  }
  // 중고거래: 바로 결과
  buyUsed(o, g, rng) {
    const r = OPP_KINDS.used.result[o.state];
    const extra = Math.round(o.amt * rng.range(...r.extra));
    return { cash: -o.amt - extra, ...r, extra };
  }
  // 이번 달 끝나는 투자 결과
  settle(g, rng) {
    const out = []; const econ = g.econ.phase.idx * 15;
    this.#live = this.#live.filter((x) => {
      if (g.month < x.due) return true;
      const R = OPP_KINDS[x.kind].result[x.state]; const skill = (g.stats.get('skill') - 50) / 400;
      const mult = Math.max(0, rng.range(...R.mult) + econ + (OPP_KINDS[x.kind].friend ? skill : 0));
      out.push({ ...x, back: Math.round(x.amt * mult), text: R.text, good: mult >= 1 });
      return false;
    });
    return out;
  }
  toJSON() { return { l: this.#live, c: this.#cool }; }
  load(o) { this.#live = o?.l || []; this.#cool = o?.c || {}; }
}

function pickIndex(w, rng) { let r = rng.next() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; }
