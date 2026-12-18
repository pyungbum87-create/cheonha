// 가족·친구·동료가 보내는 한 줄 메시지. 숫자가 아니라 "사람의 인생"을 살고 있다는 느낌을 준다.
// 보내는 사람(Speaker)과 조건(MSG_CONDS)은 표로 두고, 문장은 data.js MESSAGES에 있다.
import { MESSAGES, PEOPLE, NAMES } from '../data.js?v=10';

// 보내는 사람: 지금 그 사람이 있는지, 이름·얼굴
const SPEAKERS = {
  spouse: (g) => g.spouse && { name: g.spouse.title, face: `${g.spouse.art}_neutral` },
  kid: (g) => { const k = g.family.kidsAtHome.filter((x) => x.age >= 6).slice(-1)[0]; return k && { name: `${k.name}(${k.age}세)`, face: g.family.kidArt(k), kid: k }; },
  teen: (g) => { const k = g.family.kidsAtHome.find((x) => x.age >= 14); return k && { name: `${k.name}(${k.age}세)`, face: g.family.kidArt(k), kid: k }; },
  adultKid: (g) => { const k = g.family.kids.find((x) => x.age >= 22); return k && { name: `${k.name}(${k.age}세)`, face: g.family.kidArt(k), kid: k }; },
  parent: (g) => g.parents.alive && { name: '엄마', face: g.parents.art },
  friend: () => ({ name: PEOPLE.friend.name, face: `${PEOPLE.friend.art}_face` }),
  coworker: (g) => g.career.employed && { name: PEOPLE.coworker.name, face: `${PEOPLE.coworker.art}_face` },
  sibling: () => ({ name: PEOPLE.sibling.name, face: `${PEOPLE.sibling.art}_face` }),
  news: () => ({ name: '오늘의 뉴스', face: 'menu_invest', news: true }),
};

// 언제 보낼 수 있는지
const MSG_CONDS = {
  any: () => true,
  stressHigh: (g) => g.stats.get('stress') >= 65,
  healthLow: (g) => g.stats.get('health') < 50,
  familyLow: (g) => g.stats.get('family') < 45,
  familyHigh: (g) => g.stats.get('family') >= 70,
  single: (g) => !g.family.married,
  singleOld: (g) => !g.family.married && g.age >= 33,
  poor: (g) => g.cash < 0,
  rich: (g) => g.netWorth >= 30000,
  overtime: (g) => g.lastActions.some((x) => x[2] === 'hard'),
  winter: (g) => [12, 1, 2].includes(g.monthOfYear),
  summer: (g) => [6, 7, 8].includes(g.monthOfYear),
  newYear: (g) => g.monthOfYear === 1,
  chuseok: (g) => g.monthOfYear === 9,
  hasBiz: (g) => g.biz.count > 0,
  noHome: (g) => !g.housing.owned && g.age >= 35,
  ownHome: (g) => g.housing.owned,
  fifties: (g) => g.age >= 50,
  boom: (g) => g.econ.phase.idx > 0.008,
  slump: (g) => g.econ.phase.idx < 0,
  hasCar: (g) => !!g.stuff.car,
};

export class MessageBox {
  #last = {}; // 같은 문장을 너무 자주 보지 않게(문장 번호 → 보낸 달)
  // 이번 달 메시지 하나(없으면 null). 사건이 있는 달에는 부르지 않는다
  pick(g, rng, chance = 0.4) {
    if (rng.next() > chance) return null;
    const pool = MESSAGES.map((m, i) => ({ m, i })).filter(({ m, i }) => (MSG_CONDS[m.cond || 'any'] || MSG_CONDS.any)(g) && !(this.#last[i] > g.month - 36) && SPEAKERS[m.from]?.(g));
    if (!pool.length) return null;
    const w = pool.map(({ m }) => (m.cond && m.cond !== 'any' ? 3 : 1));
    let r = rng.next() * w.reduce((a, b) => a + b, 0); let pickd = pool[0];
    for (let j = 0; j < pool.length; j++) { r -= w[j]; if (r <= 0) { pickd = pool[j]; break; } }
    const sp = SPEAKERS[pickd.m.from](g); this.#last[pickd.i] = g.month;
    const text = pickd.m.text.replace('{me}', g.name.slice(-2)).replace('{friend}', PEOPLE.friend.name).replace('{kid}', sp.kid ? sp.kid.name : '')
      .replace('{spouse}', g.spouse ? g.spouse.title : '').replace('{wife}', NAMES.wife || '');
    return { name: sp.name, face: sp.face, text, news: !!sp.news };
  }
  toJSON() { return this.#last; }
  load(o) { this.#last = o || {}; }
}
