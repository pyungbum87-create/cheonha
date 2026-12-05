// =====================================================================
// 삼국지 천하대결 · 전략 화면(난세2)과 전투 화면을 잇는 다리 (2026-12-06)
// 전략 화면이 이 전투 화면을 battle/?ext=1 로 띄우고 postMessage로 "싸울 상황(BattleRequest)"을 보낸다.
// 전투가 끝나면 "결과(BattleResult)"를 돌려보낸다. 전투 규칙은 그대로, 판 데이터만 상황에 맞게 만든다.
//
// BattleRequest = { type:"sgtd-battle", req:{ title, kind:"field"|"siege", ps:"att"|"def",
//   my:{ troops, name, unit }, foe:{ troops, name, unit }, terrain:"plain"|"mountain"|"river"|"forest"|"pass", season } }
// BattleResult  = { type:"sgtd-result", res:{ win, myLeft, foeLeft, myLossR, foeLossR, t, heroDown } }
// =====================================================================
class ExtBattle {
  static get on() { try { return new URLSearchParams(location.search).get("ext") === "1"; } catch (e) { return false; } }
  /* 병종 비율: 전략 화면의 주력 병종을 조금 더 많이 */
  static mix(unit) {
    const m = { shield: 0.26, spear: 0.34, archer: 0.22, cavalry: 0.18 }, main = { spear: "spear", cav: "cavalry", bow: "archer", shield: "shield", inf: "shield" }[unit];
    if (main) { for (const k in m) m[k] *= 0.8; m[main] += 0.2; }
    return m;
  }
  static stage(q) {
    const MY_UNITS = 300, dm = Math.max(1, Math.round((q.my.troops || 3000) / MY_UNITS)), foeUnits = Math.max(40, Math.min(450, Math.round((q.foe.troops || 3000) / dm)));
    const siege = q.kind === "siege", weDefend = siege && q.ps === "def", FH = siege ? 1700 : 1800, M = 375;
    const fm = ExtBattle.mix(q.foe.unit), enemy = [];
    const put = (type, n, x, y, st) => { if (n > 0) enemy.push({ type, n, x, y, ai: { start: st } }); };
    if (siege && !weDefend) { /* 우리가 성을 친다: 적은 성벽 위 궁병 + 성 안 수비대 */
      put("archer", Math.round(foeUnits * 0.3), M, 560, 0); put("spear", Math.round(foeUnits * 0.4), M, 330, 0); put("shield", Math.round(foeUnits * 0.3), M, 250, 0);
    } else {
      put("shield", Math.round(foeUnits * fm.shield), M - 170, 420, 0); put("spear", Math.round(foeUnits * fm.spear), M + 170, 420, 0);
      put("archer", Math.round(foeUnits * fm.archer), M, 300, 3); put("cavalry", Math.round(foeUnits * fm.cavalry), M + 230, 560, 0);
    }
    const hills = q.terrain === "mountain" || q.terrain === "pass" ? [{ x: M, y: FH - 290, rx: 360, ry: 230, h: 42 }, { x: 120, y: 760, rx: 200, ry: 150, h: 30 }] : q.terrain === "forest" ? [{ x: 640, y: 900, rx: 200, ry: 150, h: 26 }] : [];
    const cityWall = siege ? (weDefend ? { y: 1180, depth: 130, top: 62, gate: { x: M, w: 84, hp: 320 }, attSide: 1 } : { y: 760, depth: 130, top: 62, gate: { x: M, w: 84, hp: 260 }, attSide: 0 }) : undefined;
    return { ch: 4, cap: 334, dm, enemyCap: 450, n3: true, ext: true, bio: "field2", FH, camMin: siege ? 2.3 : 2.2, name: q.title || (siege ? (weDefend ? "수성전" : "공성전") : "야전"),
      intro: [q.title || "결전", `${q.my.name || "아군"} ${(q.my.troops || 0).toLocaleString()} 대 ${q.foe.name || "적군"} ${(q.foe.troops || 0).toLocaleString()}`],
      hills, cityWall, objectives: siege && weDefend ? [{ type: "survive", sec: 240, why: "성을 지켜 냈다" }] : undefined,
      enemy: () => JSON.parse(JSON.stringify(enemy)), reward: { food: 0, say: "" }, _my: ExtBattle.mix(q.my.unit) };
  }
  static start(q) {
    ExtBattle.req = q;
    const T = ExtBattle.stage(q); JST.push(T); const st = JST.length - 1;
    jJump(st);
    { const room = 334 - JP.comp.length, m = T._my; JP.army = { spear: Math.round(room * m.spear), shield: Math.round(room * m.shield), archer: Math.round(room * m.archer), cavalry: 0 }; JP.army.cavalry = room - JP.army.spear - JP.army.shield - JP.army.archer; JP.vet = jZeroV(); for (const k of JTYPES) JP.vet[k] = [JP.army[k], 0, 0, 0, 0, 0]; }
    jStart();
  }
  /* 전투가 끝나면 결과를 전략 화면으로 보낸다 */
  static finish(W) {
    const r = W.result || {}, s0 = (W.stats.start[0] || 0) + (W.stats.deployed[0] || 0), s1 = (W.stats.start[1] || 0) + (W.stats.deployed[1] || 0);
    const res = { win: !!r.win, why: r.why || "", t: r.t || 0, myLossR: s0 ? Math.min(1, (W.stats.lost[0] || 0) / s0) : 0, foeLossR: s1 ? Math.min(1, (W.stats.lost[1] || 0) / s1) : 0, heroDown: !!W.heroDown };
    panel(`<div class="resbox" style="text-align:center"><h2>${res.win ? "승리" : "패배"}</h2><p>${String(res.why).replace(/[<>&]/g, "")}</p><p style="color:var(--sub)">전략 화면으로 돌아갑니다…</p></div>`);
    try { parent.postMessage({ type: "sgtd-result", res }, location.origin); } catch (e) {}
  }
  static listen() {
    if (!ExtBattle.on) return;
    window.addEventListener("message", e => { if (e.origin !== location.origin || !e.data || e.data.type !== "sgtd-battle") return; ExtBattle.start(e.data.req); });
    try { parent.postMessage({ type: "sgtd-ready" }, location.origin); } catch (e) {}
  }
}
