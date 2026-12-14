/* ---------- 성장(전공)·장 열림·보급 상자: 한 묶음(같은 주소) 안의 모든 장이 같이 씀 ---------- */
class Meta {
  static KEY = 'kr_war_meta_v1';
  static GRADE_PTS = { S: 300, A: 200, B: 120, C: 70, D: 30 };
  static UPS = [
    { k: 'hp', name: '장수 단련', desc: '장수 체력 +12%', max: 5, cost: l => 150 + l * 150 },
    { k: 'mor', name: '군율', desc: '아군 사기 +3', max: 5, cost: l => 200 + l * 150 },
    { k: 'aid', name: '원군 약조', desc: '원군 부르기 규모 +25%', max: 3, cost: l => 300 + l * 200 },
    { k: 'arrow', name: '화살 비축', desc: '화살이 한정된 판에서 화살 +15%', max: 3, cost: l => 200 + l * 150 },
  ];
  static load() { try { return Object.assign({ pts: 0, best: {}, up: {}, supply: 0, seen: {} }, JSON.parse(localStorage.getItem(Meta.KEY) || '{}')); } catch (e) { return { pts: 0, best: {}, up: {}, supply: 0, seen: {} }; } }
  static save(m) { try { localStorage.setItem(Meta.KEY, JSON.stringify(m)); } catch (e) { } }
  static lv(k) { return Meta.load().up[k] || 0; }
  static buy(k) { const m = Meta.load(), U = Meta.UPS.find(u => u.k === k), l = m.up[k] || 0; if (!U || l >= U.max || m.pts < U.cost(l)) return false; m.pts -= U.cost(l); m.up[k] = l + 1; Meta.save(m); return true; }
  static rank(g) { return 'DCBAS'.indexOf(g); }
  // 결과: 전공을 주고 최고 등급을 적음. 처음 깨면 +50%
  static award(key, g) { const m = Meta.load(), first = !m.best[key], base = Meta.GRADE_PTS[g] || 0, pts = Math.round(base * (first ? 1.5 : 1)); m.pts += pts; if (!m.best[key] || Meta.rank(g) > Meta.rank(m.best[key])) m.best[key] = g; Meta.save(m); return { pts, first }; }
  static bonusPts(n) { const m = Meta.load(); m.pts += n; Meta.save(m); }
  static unlocked(i) { if (i === 0) return true; const m = Meta.load(), prev = CAMPAIGN[i - 1]; return !!(prev && m.best[prev.k]); }
  // 출전할 때 한 번: 장수 체력·사기·화살·보급 상자
  static applyTo(stage) {
    if (!stage || stage.metaApplied) return; stage.metaApplied = true; const m = Meta.load(), up = m.up;
    const h = stage.hero; if (h && !h.commander) { h.maxHp = Math.round(h.maxHp * (1 + .12 * (up.hp || 0))); h.hp = h.maxHp; }
    stage.metaMor = 3 * (up.mor || 0) + (m.supply ? 10 : 0); stage.aidMul = 1 + .25 * (up.aid || 0);
    if (stage.quiver != null) { stage.quiver = Math.round(stage.quiver * (1 + .15 * (up.arrow || 0))); }
    if (m.supply) { m.supply = 0; Meta.save(m); stage.ev && stage.ev('보급 상자를 풀어 군사들의 사기가 올랐다', 2); }
  }
  // 결과 화면 아래 상자(전공·2배 광고·전체 지도)
  static resultBox(key) {
    setTimeout(() => {
      const box = document.getElementById('metaBox'); if (!box || box.dataset.done) return; box.dataset.done = 1;
      const gEl = document.querySelector('.grade'), g = gEl ? gEl.textContent.trim() : 'D', r = Meta.award(key, g);
      const draw = (extra = '') => { box.innerHTML = `<div class="mb"><b>전공 +${r.pts}${extra}</b>${r.first ? ' <i>처음 깸 +50%</i>' : ''}<small>모은 전공 ${Meta.load().pts.toLocaleString()} · 최고 등급 ${Meta.load().best[key] || '-'}</small></div>${Meta.inBundle() ? '<a class="go mbBack" href="../../index.html">전체 지도로 ›</a>' : ''}`; };
      draw();
      if (typeof ADS !== 'undefined' && ADS.left() > 0 && r.pts > 0) { const b = document.createElement('button'); b.className = 'go mbAd'; b.innerHTML = `광고 보고 전공 2배 <small>오늘 ${ADS.left()}번 남음</small>`; b.onclick = () => ADS.show('전공 2배').then(ok => { if (ok) { Meta.bonusPts(r.pts); b.remove(); draw(` (+${r.pts} 광고)`); } }); box.appendChild(b); }
    }, 0);
    return '<div id="metaBox"></div>';
  }
  static inBundle() { return /\/ch\/[^/]+\/(index\.html)?$/.test(location.pathname); }
}
document.head.insertAdjacentHTML('beforeend', `<style>#metaBox{margin:10px 0}#metaBox .mb{padding:10px 12px;border-radius:12px;background:#2a1d0c;border:1px solid #d9b25a66;font:14px "Noto Sans KR";color:#ffe7b0}#metaBox .mb b{font-size:17px}#metaBox .mb i{font-style:normal;font-size:12px;padding:1px 7px;border-radius:8px;background:#d9b25a;color:#1b1408;margin-left:6px}#metaBox small{display:block;color:#cdbb92;margin-top:3px}#metaBox .go{display:block;text-align:center;text-decoration:none;margin-top:8px}#metaBox .mbAd small{display:block;font-size:11px;font-weight:600}</style>`);
