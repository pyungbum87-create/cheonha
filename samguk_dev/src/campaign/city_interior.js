// [city_interior.js] 2026-12-07 성 안 시가지 (사장님 "성 안이 작고 어색 · 관아나 집을 성 안에", 지피티 상의 「성 표현 개선안」: 같은 맵 안에 건물 배치 + 시작 줌인)
// 성 안쪽(공성 = 성벽 위쪽, 수성 = 성벽 아래쪽)에 관아·민가·창고·우물을 놓는다. 건물 밑동은 지나갈 수 없는 벽("bld", 그림은 따로 그림).
// 가운데 길(성문 → 관아)은 비워 두고 양옆 가장자리에만 놓는다(병사 이동·시야 방해 최소). 그림 높이는 병사 키 26 기준 월드 단위.
class CityInterior {
  /* 건물 종류: 그림 이름, 월드 높이, 밑동(지나갈 수 없는 곳) 폭·깊이 비율 */
  static KIND = {
    gwana: { k: "x_gwana", h: 150, bw: 0.82, bd: 0.5 },
    house1: { k: "x_house1", h: 90, bw: 0.8, bd: 0.55 },
    house2: { k: "x_house2", h: 78, bw: 0.86, bd: 0.55 },
    store: { k: "x_store", h: 86, bw: 0.86, bd: 0.55 },
    well: { k: "x_well", h: 42, bw: 0.6, bd: 0.5 },
    crates: { k: "x_crates", h: 34, bw: 0.7, bd: 0.5 }
  };
  /* 그림 폭/높이 비율(그림 받기 전 밑동 계산용, 그림이 오면 그림 비율을 씀) */
  static ASPECT = { x_gwana: 1.5, x_house1: 1.12, x_house2: 2.1, x_store: 1.59, x_well: 0.98, x_crates: 1.34 }; /* 받은 그림 비율 */
  static PLAN = [["house1", 0.12], ["store", 0.4], ["house2", 0.72], ["crates", 0.92]]; /* 왼쪽 줄(깊이 비율) */
  static PLAN_R = [["house2", 0.14], ["well", 0.42], ["house1", 0.62], ["house1", 0.9]];
  /** T(판 데이터)에 성 안 건물·벽을 붙인다. gwanaY = 관아 밑동 y(공성은 점령 지점) */
  static apply(T, weDefend) {
    const L = T.cityWall; if (!L) return;
    const front = L.y - L.depth - L.top, gx = L.gate.x;
    const y0 = weDefend ? L.y + 160 : 70, y1 = weDefend ? T.FH - 40 : front - 40; /* 성 안 구역(벽에서 조금 떨어져서) */
    const out = [], walls = [], add = (kind, x, y) => { const K = CityInterior.KIND[kind], w = K.h * (CityInterior.ASPECT[K.k] || 1.3);
      out.push({ k: K.k, x, y, h: K.h, w }); walls.push([Math.round(x - w * K.bw / 2), Math.round(y - K.h * K.bd), Math.round(w * K.bw), Math.round(K.h * K.bd), "bld"]); };
    const side = (plan, x) => { for (const [kind, r] of plan) { const y = y0 + (y1 - y0) * r; if (Math.abs(x - gx) < 190 && Math.abs(y - L.y) < 260) continue; if (Math.abs(x - gx) < 150) continue; add(kind, x, Math.round(y)); } };
    side(CityInterior.PLAN, 92); side(CityInterior.PLAN_R, 658);
    const gy = weDefend ? T.FH - 30 : Math.max(150, (T._gwanaY || 430) - 70); /* 관아: 공성은 점령 지점 바로 뒤, 수성은 성 안 맨 끝 */
    out.push({ k: "x_gwana", x: gx, y: gy, h: CityInterior.KIND.gwana.h, w: CityInterior.KIND.gwana.h * 1.5, main: 1 });
    if (weDefend) walls.push([gx - 90, gy - 70, 180, 70, "bld"]); else walls.push([gx - 90, gy - 64, 180, 64, "bld"]);
    out.sort((a, b) => a.y - b.y);
    T.walls = (T.walls || []).concat(walls);
    T.defOver = Object.assign(T.defOver || {}, { city: { props: out, road: { x: gx, y0: weDefend ? L.y : gy, y1: weDefend ? gy : front, w: 120 }, inY0: weDefend ? L.y : 0, inY1: weDefend ? T.FH : front, wallSide: weDefend ? "lo" : "hi" } }); /* wallSide: 성벽이 성 안 구역의 위(lo)/아래(hi) */
  }
}
