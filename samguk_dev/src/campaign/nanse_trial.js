// =====================================================================
// 삼국지 천하대결 · 시험 판 2개 (2026-12-06): 수성(성벽·성문) / 언덕 위 매복(높이·내리막 돌격)
// 판 데이터만. 지형 규칙은 sim/battlefield.js, 그림은 render/render.js FieldPainter.
// =====================================================================
{
const M = 375, S = (type, n, x, y, st, o = {}) => Object.assign({ type, n, x, y, ai: { start: st } }, o);
const N3 = { ch: 4, cap: 334, dm: 30, enemyCap: 450, n3: true, bio: "field2" };
JST.push(
  { ...N3, name: "시험 · 성문을 지켜라", FH: 1700, camMin: 2.3, story: "적의 총공세에서 성문을 지킨다.",
    intro: ["수성 · 성문을 지켜라", "성벽 위 궁병이 쏘는 동안, 성문이 부서지면 안쪽에서 막아라"],
    cityWall: { y: 1180, depth: 130, top: 62, gate: { x: M, w: 200, hp: 220 }, ladders: [190, 560], ladderAt: 14 },
    objectives: [{ type: "survive", sec: 240, why: "성을 지켜 냈다" }],
    enemy: () => [S("spear", 160, M - 180, 330, 0), S("shield", 160, M + 180, 330, 0), S("spear", 140, M, 470, 2), S("archer", 100, M, 230, 4)],
    reward: { food: 0, say: "성을 지켜 냈다." } },
  { ...N3, name: "시험 · 언덕 위 매복", FH: 1900, camMin: 2.2, story: "언덕 위에 숨어 있다가 아래를 지나는 적에게 내려친다.",
    intro: ["야전 · 언덕에서 내려친다", "적이 언덕 아래로 오면 돌격하라 · 내리막은 빨라진다"],
    hills: [{ x: M, y: 1610, rx: 380, ry: 170, h: 40 }, { x: 650, y: 880, rx: 230, ry: 120, h: 30 }],
    enemy: () => [S("spear", 170, M - 150, 520, 0), S("shield", 150, M + 150, 520, 0), S("archer", 90, M, 400, 0), S("cavalry", 80, M + 220, 640, 0)],
    reward: { food: 0, say: "언덕 돌격으로 적을 무너뜨렸다." } }
);
}
