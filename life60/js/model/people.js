// 고정 인물 3명(오랜 친구·직장 동료·동생): 신뢰·친밀·형편·미해결 약속으로 결과가 갈린다(확률보다 관계)
import { clamp } from '../core/core.js?v=11';
import { PEOPLE } from '../data.js?v=11';

// 받침에 맞는 조사(이/가, 과/와)
export const josa = (s, a, b) => s + (((s.charCodeAt(s.length - 1) - 0xac00) % 28) ? a : b);

class Person {
  constructor(id, o = {}) {
    this.id = id; this.trust = o.t ?? 55; this.close = o.c ?? 55; this.fortune = o.f ?? 0;
    this.loan = o.l || null; this.guar = o.g || null; this.cool = o.cd || 0; this.done = o.d || {};
  }
  get info() { return PEOPLE[this.id]; }
  get name() { return this.info.name; }
  get label() { return `${this.info.title} ${this.info.name}`; }
  // 형편: −2(어려움) ~ +2(잘 풀림)
  get fortuneText() { return ['많이 어려움', '어려움', '보통', '괜찮음', '잘 풀림'][Math.round(this.fortune) + 2]; }
  change(close = 0, trust = 0) { this.close = clamp(this.close + close, 0, 100); this.trust = clamp(this.trust + trust, 0, 100); }
  monthTick(rng, econ) {
    const drift = econ.phase.idx * 8; // 경기가 나쁘면 형편도 나빠지기 쉽다
    this.fortune = clamp(this.fortune * 0.97 + rng.normal(drift, 0.18), -2, 2);
    this.close = clamp(this.close - 0.25, 0, 100);
  }
  toJSON() { return { t: this.trust, c: this.close, f: this.fortune, l: this.loan, g: this.guar, cd: this.cool, d: this.done }; }
}

export class People {
  #list;
  constructor() { this.#list = Object.keys(PEOPLE).map((id) => new Person(id)); }
  get list() { return [...this.#list]; }
  get(id) { return this.#list.find((p) => p.id === id); }
  get avgClose() { return this.#list.reduce((s, p) => s + p.close, 0) / this.#list.length; }
  // 빌려준 돈 합계(순자산에는 넣지 않고 따로 보여 준다)
  get lent() { return this.#list.reduce((s, p) => s + (p.loan?.amt || 0), 0); }
  monthTick(rng, econ) { this.#list.forEach((p) => p.monthTick(rng, econ)); }
  // 친구·동료 챙기기 행동: 가장 소원한 사람부터
  meet() { const p = [...this.#list].sort((a, b) => a.close - b.close)[0]; p.change(8, 1); return p; }

  // 이번 달 사람 사건(있으면). 약속이 걸린 사건이 먼저
  draw(g, rng) {
    const m = g.month; const infl = g.econ.inflIndex; const r = (a) => Math.round(a * infl / 10) * 10;
    for (const p of this.#list) {
      if (p.loan && m >= p.loan.due) return this.#loanDue(p, g, rng);
      if (p.guar && m >= p.guar.check) return this.#guarCheck(p, r);
    }
    if (!rng.chance(0.09)) return null;
    const ok = (p, key, gap = 36) => !(p.done[key] > m - gap);
    const cands = [];
    const friend = this.get('friend'); const co = this.get('coworker'); const sib = this.get('sibling');
    for (const p of [friend, co, sib]) {
      if (!p.loan && g.age >= 27 && g.age <= 56 && ok(p, 'ask', 48) && p.fortune < 0.6) cands.push(['ask', p]);
    }
    if (g.age >= 30 && g.age <= 52 && !friend.guar && ok(friend, 'guar', 120)) cands.push(['guar', friend]);
    if (g.age >= 27 && g.age <= 40 && ok(friend, 'wed', 999)) cands.push(['wed', friend]);
    if (g.age >= 27 && g.age <= 42 && ok(co, 'wed', 999) && g.career.employed) cands.push(['wed', co]);
    if (g.career.employed && ok(co, 'favor', 24)) cands.push(['favor', co]);
    if (g.age >= 33 && g.age <= 52 && !sib.loan && ok(sib, 'biz', 999)) cands.push(['sibBiz', sib]);
    if (g.family.married && ok(friend, 'spend', 36) && g.stats.get('family') < 70) cands.push(['spend', null]);
    if (g.family.married && g.family.dualIncome && g.age >= 50 && ok(friend, 'spRetire', 999)) cands.push(['spRetire', null]);
    if (g.parents.inherited && ok(sib, 'inh', 999)) cands.push(['inherit', sib]);
    if (!g.career.employed && !g.career.selfEmployed && friend.close >= 70 && friend.fortune >= 0 && ok(friend, 'ref', 60)) cands.push(['referral', friend]);
    if (g.cash < 0 && sib.close >= 65 && sib.fortune >= 0 && ok(sib, 'help', 60)) cands.push(['help', sib]);
    if (!cands.length) return null;
    const [kind, p] = rng.pick(cands);
    const mark = (key) => { (p || friend).done[key] = m; };
    const art = p ? p.info.art : 'fam_conflict';
    switch (kind) {
      case 'ask': {
        mark('ask'); const amt = r(rng.pick([150, 300, 500]) * (p.id === 'sibling' ? 1.5 : 1));
        return { id: 'pAsk', art, title: `${josa(p.label, '이', '가')} ${amt.toLocaleString()}만원을 빌려 달라고 한다`, msg: `형편: ${p.fortuneText} · 그동안 믿음: ${p.trust >= 65 ? '두터움' : p.trust >= 45 ? '보통' : '불안'}`, opts: [
          { k: 'all', label: '전액 빌려준다', note: `−${amt.toLocaleString()}만원`, cash: -amt, minCash: amt, special: 'pLend', npc: p.id, amt, msg: '몇 번이고 고맙다고 했다.' },
          { k: 'half', label: '절반만', note: `−${Math.round(amt / 2).toLocaleString()}만원`, cash: -Math.round(amt / 2), minCash: Math.round(amt / 2), special: 'pLend', npc: p.id, amt: Math.round(amt / 2), msg: '형편껏 도왔다.' },
          { k: 'no', label: '거절한다', special: 'pClose', npc: p.id, d: -6, msg: '서운한 눈치였지만 이해해 줬다.' }] };
      }
      case 'guar': {
        mark('guar'); const amt = r(2000);
        return { id: 'pGuar', art, title: `${josa(p.label, '이', '가')} 대출 보증을 서 달라고 한다(${amt.toLocaleString()}만원)`, msg: '보증은 돈을 빌려주는 것과 같다. 친구가 못 갚으면 내가 갚아야 한다.', opts: [
          { k: 'yes', label: '보증을 선다', note: '나중에 갚아야 할 수도', special: 'pGuar', npc: p.id, amt, msg: '서류에 도장을 찍었다.' },
          { k: 'no', label: '정중히 거절', special: 'pClose', npc: p.id, d: -8, msg: '“보증만은 안 된다”고 솔직히 말했다.' }] };
      }
      case 'wed': {
        mark('wed');
        return { id: 'pWed', art: 'fam_events', title: `${josa(p.label, '이', '가')} 결혼한다! 축의금은?`, opts: [
          { k: 'big', label: '50만원', cash: -r(50), minCash: r(50), special: 'pClose', npc: p.id, d: 7, msg: '두고두고 고마워했다.' },
          { k: 'mid', label: '30만원', cash: -r(30), minCash: r(30), special: 'pClose', npc: p.id, d: 4, msg: '반갑게 인사를 나눴다.' },
          { k: 'low', label: '10만원', cash: -r(10), special: 'pClose', npc: p.id, d: -2, msg: '조금 머쓱했다.' }] };
      }
      case 'favor': {
        mark('favor');
        return { id: 'pFavor', art, title: `${josa(p.label, '이', '가')} 급한 일을 대신 맡아 달라고 한다`, opts: [
          { k: 'yes', label: '도와준다', note: '야근', effect: { stress: 5, perf: 3 }, special: 'pClose', npc: p.id, d: 8, t: 3, msg: '“이 은혜 꼭 갚을게.”' },
          { k: 'no', label: '내 일도 바쁘다', special: 'pClose', npc: p.id, d: -4, msg: '어쩔 수 없다.' }] };
      }
      case 'sibBiz': {
        mark('biz'); const amt = r(1000);
        return { id: 'pSibBiz', art, title: `${josa(p.label, '이', '가')} 가게를 차린다며 ${amt.toLocaleString()}만원을 부탁한다`, msg: `동생 형편: ${p.fortuneText}`, opts: [
          { k: 'all', label: '빌려준다', note: `−${amt.toLocaleString()}만원`, cash: -amt, minCash: amt, special: 'pLend', npc: p.id, amt, long: true, msg: '동생이 눈시울을 붉혔다.' },
          { k: 'half', label: '절반만', note: `−${Math.round(amt / 2).toLocaleString()}만원`, cash: -Math.round(amt / 2), minCash: Math.round(amt / 2), special: 'pLend', npc: p.id, amt: Math.round(amt / 2), long: true, msg: '나머지는 대출로 하라고 했다.' },
          { k: 'no', label: '말린다', special: 'pClose', npc: p.id, d: -10, msg: '“형제끼리 너무한다”는 말을 들었다.' }] };
      }
      case 'spend': {
        mark('spend');
        return { id: 'pSpend', art: 'fam_conflict', title: `${g.spouse.title}와 돈 쓰는 문제로 다퉜다`, opts: [
          { k: 'plan', label: '같이 예산을 세운다', special: 'pFrugal', effect: { family: 4, stress: 2 }, msg: '1년 동안 생활비를 아끼기로 했다.' },
          { k: 'give', label: '내가 양보한다', cash: -r(200), effect: { family: 6 }, msg: '사고 싶던 걸 사 줬다.' },
          { k: 'each', label: '각자 쓰자', effect: { family: -5, stress: -2 }, msg: '냉랭한 저녁이었다.' }] };
      }
      case 'spRetire': {
        mark('spRetire');
        return { id: 'pSpRetire', art: 'hh_retire', title: `${g.spouse.title}가 회사를 그만두게 됐다`, opts: [
          { k: 'rest', label: '좀 쉬라고 한다', special: 'pSpouseOff', effect: { family: 8 }, msg: '오랜만에 함께 산책을 했다.' },
          { k: 'job', label: '재취업을 돕는다', special: 'pSpouseJob', effect: { stress: 3 }, msg: '함께 이력서를 다듬었다.' }] };
      }
      case 'used': {
        mark('used'); const amt = r(80);
        return { id: 'pUsed', art: 'item_phone', title: '중고거래로 새것 같은 노트북이 절반 값에 올라왔다', msg: '판매자가 선입금만 된다고 한다.', safe: 'meet', opts: [
          { k: 'pay', label: '선입금한다', note: `−${amt}만원`, minCash: amt, odds: { p: 0.3, win: { cash: -amt, effect: { stress: -3 }, msg: '진짜였다! 운이 좋았다.' }, lose: { cash: -amt, effect: { stress: 8 }, msg: '판매자가 사라졌다. 사기였다.' } } },
          { k: 'meet', label: '직거래만 한다', msg: '직거래를 하자니 답이 끊겼다. 다행이다.' }] };
      }
      case 'inherit': {
        mark('inh'); const amt = r(1500);
        return { id: 'pInherit', art: 'fam_conflict', title: `${josa(p.label, '이', '가')} 상속을 더 받아야 한다고 한다`, opts: [
          { k: 'share', label: '조금 더 나눠 준다', note: `−${amt.toLocaleString()}만원`, cash: -amt, minCash: amt, special: 'pClose', npc: p.id, d: 15, t: 5, msg: '형제 사이가 지켜졌다.' },
          { k: 'law', label: '법대로 나눈다', special: 'pClose', npc: p.id, d: -25, msg: '명절에 얼굴 보기가 어색해졌다.' }] };
      }
      case 'referral': {
        mark('ref');
        return { id: 'pRef', art, title: `${josa(p.label, '이', '가')} 자기 회사에 자리가 났다며 연락했다`, opts: [
          { k: 'yes', label: '들어간다', special: 'pJob', npc: p.id, msg: '오랜 우정이 일자리로 돌아왔다.' },
          { k: 'no', label: '내 길을 찾겠다', msg: '고맙지만 사양했다.' }] };
      }
      case 'help': {
        mark('help'); const amt = r(300);
        return { id: 'pHelp', art, title: `${josa(p.label, '이', '가')} 힘들 때 쓰라며 ${amt.toLocaleString()}만원을 보냈다`, cash: amt, opts: [
          { k: 'yes', label: '고맙게 받는다', cash: amt, special: 'pClose', npc: p.id, d: 6, msg: '나중에 꼭 갚기로 했다.' },
          { k: 'no', label: '마음만 받는다', special: 'pClose', npc: p.id, d: 3, msg: '아직은 버틸 만하다.' }] };
      }
      default: return null;
    }
  }
  // 빌려준 돈 상환일: 형편과 믿음에 따라 갈린다
  #loanDue(p, g, rng) {
    const L = p.loan; const pays = p.fortune >= 0 && rng.chance(0.45 + p.trust / 200 + p.fortune * 0.15);
    if (pays) {
      const back = Math.round(L.amt * (1 + (p.fortune > 1 ? 0.15 : 0.05)));
      p.loan = null; p.change(6, 10);
      return { id: 'pRepaid', chain: true, art: 'fin_cashstack', title: `${josa(p.label, '이', '가')} 빌려 간 돈을 갚았다${back > L.amt ? '(이자까지!)' : ''}`, money: [back, back], effect: { stress: -4 } };
    }
    if (p.fortune <= -1.4 && L.delays >= 1) {
      p.loan = null; p.change(-10, -15); g.flags.setback = true;
      return { id: 'pLost', chain: true, art: 'bad_bizfail', title: `${p.label}의 사정이 크게 어려워졌다. 빌려준 돈은 돌아오기 어렵다`, msg: `${L.amt.toLocaleString()}만원을 잃었다.`, effect: { stress: 8 } };
    }
    return { id: 'pDelay', chain: true, art: p.info.art, title: `${josa(p.label, '이', '가')} 돈 갚는 날을 미뤄 달라고 한다`, msg: `빌려준 돈 ${L.amt.toLocaleString()}만원 · 형편 ${p.fortuneText}`, opts: [
      { k: 'wait', label: '기다려 준다', special: 'pWait', npc: p.id, msg: '“꼭 갚을게. 정말 고마워.”' },
      { k: 'press', label: '독촉한다', special: 'pPress', npc: p.id, msg: '일부를 받아냈지만 사이가 멀어졌다.' },
      { k: 'forgive', label: '없던 일로 한다', special: 'pForgive', npc: p.id, msg: '돈보다 사람을 남기기로 했다.' }] };
  }
  // 보증: 친구 형편이 나쁘면 내가 갚는다
  #guarCheck(p, r) {
    const G = p.guar; p.guar = null;
    if (p.fortune < -0.8) { p.change(-5, -20); return { id: 'pGuarCall', chain: true, art: 'crisis_debt', title: `${josa(p.label, '이', '가')} 대출을 못 갚아 보증인인 내게 청구가 왔다`, money: [-G.amt, -G.amt], effect: { stress: 15 }, flag: 'setback' }; }
    p.change(5, 10);
    return { id: 'pGuarOk', chain: true, art: 'ach_contract', title: `${josa(p.label, '이', '가')} 대출을 다 갚았다며 보증을 풀어 줬다`, effect: { stress: -5 } };
  }
  // 선택 처리(Game의 특별 처리에서 부른다)
  lend(id, amt, month, rng, long) { const p = this.get(id); p.loan = { amt, due: month + rng.int(...(long ? [24, 48] : [8, 24])), delays: 0 }; p.change(6, 0); }
  guarantee(id, amt, month, rng) { const p = this.get(id); p.guar = { amt, check: month + rng.int(18, 48) }; p.change(8, 0); }
  wait(id, month, rng) { const p = this.get(id); p.loan.due = month + rng.int(8, 16); p.loan.delays++; p.change(4, 0); }
  press(id) { const p = this.get(id); const got = Math.round(p.loan.amt * 0.5); p.loan = null; p.change(-20, 0); return got; }
  forgive(id) { const p = this.get(id); p.loan = null; p.change(12, 0); }
  toJSON() { return Object.fromEntries(this.#list.map((p) => [p.id, p.toJSON()])); }
  load(o) { this.#list = Object.keys(PEOPLE).map((id) => new Person(id, (o || {})[id])); }
}
