// ===== 2026-12-04 진형 (사장님 요청 + 지피티 '진형 UI 추천'): 장수 둘레 아군 부대의 대형과 전투 특성 =====
// 버튼 하나를 누르면 둘레에 4개가 펼쳐지고(시간 0.5배) 손을 뗀 쪽으로 고름. 위 어린진 · 아래 방원진 · 왼 학익진 · 오른 장사진
// 바꾼 뒤 3초는 다시 못 바꾸고, 0.8초 재정렬 동안은 진형 효과가 없음(바꾸는 순간이 약점)
// asp = 가로/세로 비율(클수록 넓게), bend = 양 끝을 뒤(+)·앞(-)으로 굽힘 → 쐐기·학 날개 모양
const FORMS = {
  round: { nm: "방원진", say: "방원진 · 둥글게 버틴다", tip: "받는 피해 25%↓ · 느려짐", atk: 0.9, take: 0.75, spd: 0.8, asp: 1.0, bend: 0 },
  wedge: { nm: "어린진", say: "어린진 · 쐐기로 뚫는다", tip: "공격 25%↑ · 받는 피해↑", atk: 1.25, take: 1.15, spd: 1, asp: 1.4, bend: 0.7 },
  wing: { nm: "학익진", say: "학익진 · 날개를 펼쳐 감싼다", tip: "공격 12%↑ · 넓게 · 조금 느림", atk: 1.12, take: 1, spd: 0.9, asp: 4.5, bend: -0.45 },
  column: { nm: "장사진", say: "장사진 · 길게 늘어서 내달린다", tip: "빨라짐 35% · 공격↓ · 받는 피해↑", atk: 0.85, take: 1.15, spd: 1.35, asp: 0.3, bend: 0 }
};
const FORM_NONE = { atk: 1, take: 1, spd: 1 };
const FORM_CFG = { cd: 3, regroup: 0.8 };
const FORM_DIR = { up: "wedge", down: "round", left: "wing", right: "column" };
const FORM_ORDER = ["round", "wedge", "wing", "column"]; /* 해금 순서: 1장 첫 판 2개 → 3번째 판 학익진 → 5번째 판 장사진 */
function formOf(W, S) { return S && S.side === 0 && !S.hero && W.form ? FORMS[W.form] : FORM_NONE; }
function formDmgMul(W, S, T) { if (!W.form || W.formRe > W.t) return 1; return formOf(W, S).atk * formOf(W, T).take; }
function heroForm(W, c) { const k = c.f; if (!FORMS[k] || !(W.def.forms || []).includes(k) || (W.formCd || 0) > 0 || W.form === k) return; W.form = k; W.formCd = FORM_CFG.cd; W.formRe = W.t + FORM_CFG.regroup; formApply(W); W.fxq.push({ k: "form", f: k }); }
function formApply(W) { const F = FORMS[W.form]; if (!F) return; for (const S of W.squads) if (S.side === 0 && !S.hero && S.fK !== W.form) { S.fK = W.form; S.fAsp = F.asp; S.fBend = F.bend; S.fSpd = S.guard ? 1 : F.spd; } }
function formTick(W, dt) { W.formCd = Math.max(0, (W.formCd || 0) - dt); if (W.form) formApply(W); /* 중간에 들어온 증원 부대도 같은 진형 */ }
HERO_CMDS.form = heroForm;
