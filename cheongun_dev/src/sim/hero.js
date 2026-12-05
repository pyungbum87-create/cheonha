// ===== M1: 주인공 (조이스틱 이동·자동 3단 베기·무쌍·넉백). 입력은 명령 큐로 들어와 결정론 유지 =====
// M1-b 프롤로그: 조작 교육 → 기병 측면 돌파 → 본진 붕괴 → 남쪽 탈출 (전투 계산 안에서 진행 = 결정론)
function proStep(W) {
  const P = W.pro || (W.pro = { st: 0, t: 0, rt: 0 }), hk = W.stats.heroKills || 0, say = t => W.fxq.push({ k: "banner", text: t });
  P.rt += W.dt; if (P.st < 4 && P.rt > 10 && W.counts[0] + W.counts[1] < 1100) { P.rt = 0; spawnSquad(W, 1, { type: W.R() < 0.5 ? "spear" : "shield", n: 45, x: 150 + W.R() * 450, y: 120, ai: { start: 0 } }); } // 반란군 증원이 계속 몰려옴
  if (P.st < 6 && W.heroI !== undefined && W.alive[W.heroI] && W.hp[W.heroI] < CFG.units.hero.hp * 0.3) W.hp[W.heroI] = CFG.units.hero.hp * 0.3; // 교육 구간에는 쓰러지지 않음 (패전 전까지)
  { const c = W.counts[0] + W.counts[1]; if (!W.stats.peak || c > W.stats.peak) W.stats.peak = c; }
  if (W.def.proSkip && P.st === 0 && W.t > 0.3) { P.st = 5; P.t5 = W.t - 8; W.hp[W.heroI] = CFG.units.hero.hp; spawnSquad(W, 1, { type: "cavalry", n: 110, x: 30, y: 1250, ai: { start: 0, charge: true } }); spawnSquad(W, 1, { type: "cavalry", n: 110, x: 720, y: 1250, ai: { start: 0, charge: true } }); }
  if (P.st === 0 && W.t > 2) { P.st = 1; say("앞으로! 가까이 가면 자동으로 벤다"); }
  if (P.st === 1 && hk >= 1) { P.st = 2; say("3번째 베기는 한 바퀴 돌려 벤다"); }
  if (P.st === 2 && hk >= 15) { P.st = 3; W.musou = 100; P.t3 = W.t; say("무쌍 게이지 가득! 오른쪽 아래 무쌍"); }
  if (P.st === 3 && (W.musou < 100 || W.t - P.t3 > 12)) { P.st = 4; P.t4 = W.t; }
  if ((P.st === 4 && W.t - P.t4 > 14 && W.t > 60) || (P.st < 4 && W.t > 100)) { P.st = 5; P.t5 = W.t; say("적 기병대가 측면을 뚫었다!");
    spawnSquad(W, 1, { type: "cavalry", n: 110, x: 30, y: 1250, ai: { start: 0, charge: true } }); spawnSquad(W, 1, { type: "cavalry", n: 110, x: 720, y: 1250, ai: { start: 0, charge: true } }); }
  if (P.st === 5 && W.t - P.t5 > 9) { P.st = 6; say("본진이 무너졌다! 후퇴하라! 남쪽으로!");
    for (const S of W.squads) if (S.side === 0 && !S.hero && S.alive) { S.routed = true; issue(W, S, { kind: "retreat" }, "ai"); }
    for (let k = 0; k < 3; k++) spawnSquad(W, 1, { type: "spear", n: 70, x: 150 + k * 225, y: 160, ai: { start: 0 } }); }
  /* 2026-12-05 사장님 "남쪽으로 도망칠 때 기병 몰려오면 끊김": 패주 뒤 장수보다 1000 넘게 뒤(북쪽, 화면 밖)에 남은 병사는 계산에서 뺌 (쓰러짐 처리 없이 사라짐) */
  if (P.st >= 6 && W.heroI !== undefined && W.tick % 15 === 0) { const lim = W.y[W.heroI] - 1000; const bot = W.FH - 70; for (let i = 0; i < W.hi; i++) if (i !== W.heroI && W.alive[i] && W.die[i] <= 0 && (W.y[i] < lim || (W.side[i] === 0 && W.y[i] > bot))) W.die[i] = 0.001; } /* 남쪽 끝에 닿은 패잔병은 빠져나간 것으로 (끝에 몰려 뭉치며 계산이 무거워지던 것) */
  if (P.st === 6 && W.heroI !== undefined && W.y[W.heroI] > W.FH - 90) { P.st = 7; endBattle(W, true, "탈출"); }
}