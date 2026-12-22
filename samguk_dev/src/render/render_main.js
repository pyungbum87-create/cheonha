// [render_main.js] 한 화면 그리기(render): 땅 위 병사·효과를 WebGL로 (2026-12-07 정리: 큰 파일에서 나눔 · 순서는 manifest.json)
function render(W, alpha) {
  sN = 0; aN = 0; culled = 0; drawnU = 0;
  const z = cam.z, uscale = z * 1.0, now = performance.now(), fdt = Math.min(0.1, (now - (render.lt || now)) / 1000) || 1 / 60; render.lt = now;
  // 기병 대장 = 기병 부대마다 첫 번째 생존 병사 (등 깃발로 부대 식별)
  if (ARTI.ok) { ANIM.capt.fill(0, 0, W.hi); for (const S of W.squads) if (MOUNTED.has(S.type)) for (const m of S.members) if (W.alive[m] && !W.die[m]) { ANIM.capt[m] = 1; break; } }
  // 겹침 생략용 칸 (화면 기준)
  const cs = Math.max(5, 9 * z), gw = Math.ceil(SW / cs) + 2, gh = Math.ceil(SH / cs) + 2;
  if (!render.cnt || render.cnt.length < gw * gh) render.cnt = new Uint8Array(gw * gh); else render.cnt.fill(0, 0, gw * gh);
  const cnt = render.cnt;
  if (CORPSE.wid !== W) { CORPSE.wid = W; CORPSE.list.length = 0; CORPSE.last = new Int32Array(MAXI).fill(-1); }
  for (let k = CORPSE.list.length - 1; k >= 0; k--) { const C = CORPSE.list[k], age = (now - C.t0) / C.life; if (age >= 1) { CORPSE.list.splice(k, 1); continue; } if (age < 0) continue;
    const [sx, sy] = w2s(C.wx, C.wy); if (sx < -30 || sx > SW + 30 || sy < topH - 40 || sy > SH - botH + 40) continue;
    keyA[sN] = -45; putS(stage, sN++, sx + C.dx * z, sy + C.dy * z, C.w * z, C.h * z, C.u0, C.v0, C.u1, C.v1, C.tilt, 0, 0.6 * (1 - age * age), 1, C.c[0] * 0.55, C.c[1] * 0.55, C.c[2] * 0.55); }
  for (let i = 0; i < W.hi; i++) {
    if (!W.alive[i] || W.squads[W.sq[i]].hidden) continue; /* 2026-12-06 숲 속 복병은 안 보임 */
    const wx = W.px[i] + (W.x[i] - W.px[i]) * alpha, wy = W.py[i] + (W.y[i] - W.py[i]) * alpha;
    const [sx, sy] = w2s(wx, wy);
    if (sx < -30 || sx > SW + 30 || sy < topH - 40 || sy > SH - botH + 40) continue;
    const dying = W.die[i] > 0;
    if (!dying) { const cx = (sx / cs) | 0, cy = (sy / cs) | 0; if (cx >= 0 && cy >= 0 && cx < gw && cy < gh) { const k = cy * gw + cx; if (cnt[k] >= (ARTI.ok ? 4 : 3)) { culled++; continue; } cnt[k]++; } }
    drawnU++;
    const t = W.type[i], name = TYPES[t], side = W.side[i], c = TCOL[side];
    if (W.squads[W.sq[i]].name === "군량 수레" && bioImg("x_cart")) continue; /* 수레는 그림으로 (바닥 층에서 그림) */
    const S = W.squads[W.sq[i]], waver = S.morale < CFG.morale.waver ? Math.sin(now / 60 + i) * 0.25 : 0;
    const a = dying ? Math.max(0, W.die[i] / 0.45) : 1, fl = W.hit[i] > 0 ? 0.3 : 0; /* 2026-12-05 하얀 유령 실루엣 → 약하게(0.6→0.3), 상아색 */
    if (ARTI.ok) {
      if (ANIM.gen[i] !== W.gen[i]) { ANIM.gen[i] = W.gen[i]; ANIM.lx[i] = wx; ANIM.ly[i] = wy; ANIM.dist[i] = 0; ANIM.pcd[i] = W.cd[i]; ANIM.hitT[i] = -9; ANIM.vx[i] = 0; ANIM.vy[i] = 0; }
      const mdx = wx - ANIM.lx[i], mdy = wy - ANIM.ly[i], md = Math.hypot(mdx, mdy); ANIM.lx[i] = wx; ANIM.ly[i] = wy; if (md < 20) ANIM.dist[i] += md;
      const k2 = Math.min(1, fdt * 8); ANIM.vx[i] += (mdx / Math.max(fdt, 1e-3) - ANIM.vx[i]) * k2; ANIM.vy[i] += (mdy / Math.max(fdt, 1e-3) - ANIM.vy[i]) * k2;
      const spd = Math.hypot(ANIM.vx[i], ANIM.vy[i]);
      if (W.cd[i] > ANIM.pcd[i] + 0.25) { ANIM.hitT[i] = now / 1000; if (name !== "archer" && !dying && FXS.spark.length < 64 && SPR.spark0) FXS.spark.push({ x: wx + W.fx[i] * 11, y: wy + W.fy[i] * 11, t0: now }); } ANIM.pcd[i] = W.cd[i]; // 공격 직후 쿨다운이 다시 차오름 = 타격 순간
      const uk = name === "hero" ? "jin" : name === "cavalry" && ANIM.capt[i] ? "captain" : name, M = ART.meta[uk];
      let an = "idle", fr = 0; const sinceHit = now / 1000 - ANIM.hitT[i], moving = spd > 6;
      if (!dying && sinceHit < 0.3) { an = "attack"; fr = 2 + Math.min(2, (sinceHit / 0.1) | 0); }           // 3번째 장 = 타격 → 4·5번째
      else if (!dying && W.tgt[i] >= 0 && !moving && W.cd[i] < 0.2) { an = "attack"; fr = W.cd[i] >= 0.1 ? 0 : 1; } // 타격 0.2초 전부터 1·2번째
      else if (moving && !dying) { an = name === "cavalry" ? "run" : "walk"; if (name === "cavalry" && FXS.dust.length < 64 && SPR.dust0 && Math.random() < fdt * 0.8) FXS.dust.push({ x: wx - ANIM.vx[i] / spd * 8, y: wy - ANIM.vy[i] / spd * 8, t0: now }); }
      const TT = S.officer ? S.officer.tint : TT1; // 부장: 색 입히기
      let fxv = W.fx[i], fyv = W.fy[i]; if (moving && an !== "attack") { fxv = ANIM.vx[i] / spd; fyv = ANIM.vy[i] / spd; }
      if (!(fxv === fxv) || !(fyv === fyv)) { fxv = 0; fyv = side ? 1 : -1; }
      // ART-2 시험: 0장 마을에서는 새 인물 그림(정지 그림 1장) + 코드 움직임 — 걸음 흔들림·베기 기울임·맞으면 밀림
      const gk = gSkin(S); let skn = gk ? "ch_" + gk : (W.def.journey && (!W.def.ch || S.skin === "wolf" || (S.npc && S.skin && ANM[S.skin] && ANM[S.skin].clips))) /* 2026-12-04: 1장~ 피난민·백성도 자기 그림(삿갓) */ || ((S.hero || S.compRef) && ANM[S.hero ? (HeroArt.mine(W.def) || heroSkin(W.def.rank)).slice(3) : "c" + S.type] && ANM[S.hero ? (HeroArt.mine(W.def) || heroSkin(W.def.rank)).slice(3) : "c" + S.type].clips) ? (S.hero ? (HeroArt.mine(W.def) || heroSkin(W.def.rank)) : S.compRef ? "ch_c" + S.type : S.skin && (name !== "cavalry" || S.skin === "chief" || S.skin === "wolf") ? "ch_" + S.skin : null) : null; let pose = 1; const skn0 = skn; // 십인장부터 갑옷 차림
      if (gk) { const won = W.result && (W.result.win ? !S.side : S.side), P2 = dying ? "_down" : S.bwT > 0 && GSP[gk] ? GSP[gk] : W.hit[i] > 0.02 || now / 1000 - (ANIM.hurtT ? ANIM.hurtT[i] : -9) < 0.22 ? "_hurt" : an === "attack" && fr >= 2 ? "_atk" : won ? (gk === "gcheol" ? "_taunt" : GSP[gk] ? "_command" : "_cheer") : ""; if (W.hit[i] > 0.02) { if (!ANIM.hurtT) ANIM.hurtT = new Float32Array(MAXI).fill(-9); ANIM.hurtT[i] = now / 1000; } if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } /* 장수 전용: 필살·맞음·공격·승리 */
      else if (skn && S.hero) { const dv = W.dodgeV || [1, 0], P2 = HeroArt.pose(skn, dying ? "_down" : W.dodgeT > 0 ? "" /* 회피: 구르기 그림은 안 씀. 1단계 비키기 / 2단계 번개 대시 (아래 DSH) */ : now - (UI.muT || 0) < 450 && REG[skn + HeroArt.pose(skn, "_musou")] ? "_musou" : now - (UI.ctT || 0) < 320 && REG[skn + HeroArt.pose(skn, "_counter")] ? "_counter" : now - (UI.hsT || 0) < (UI.hsP === "_atk3" ? 300 : 230) ? (UI.hsP && REG[skn + HeroArt.pose(skn, UI.hsP)] ? UI.hsP : "_atk") : now - HURT.t < 260 ? "_hurt" : W.result && W.result.win ? "_cheer" : ""); if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } // 자세 바꾸기 (정지 그림 여러 장)
      else if (skn && skn !== "ch_brute" && skn !== "ch_chief") { const P2 = dying ? "_down" : W.hit[i] > 0.02 || now / 1000 - (ANIM.hurtT ? ANIM.hurtT[i] : -9) < 0.22 ? "_hurt" : an === "attack" && fr >= 2 ? "_atk" : S.compRef && W.result && W.result.win ? "_cheer" : ""; if (W.hit[i] > 0.02) { if (!ANIM.hurtT) ANIM.hurtT = new Float32Array(MAXI).fill(-9); ANIM.hurtT[i] = now / 1000; } if (P2 && REG[skn + P2]) { pose = CHAF[skn.slice(3) + P2] || 1; skn += P2; } } // 동료·적: 칠 때·쓰러질 때
      if (skn === "ch_brute" && dying && REG.ch_brute_down) { skn = "ch_brute_down"; pose = CHAF.brute_down || 1; } else if (skn === "ch_brute" && S.bwT > 0 && REG.ch_brute_atk) { skn = "ch_brute_atk"; pose = CHAF.brute_atk || 1; } else if (skn === "ch_brute" && S.bcd > 3.6 && REG.ch_brute_slam) { skn = "ch_brute_slam"; pose = CHAF.brute_slam || 1; }
      if (skn === "ch_chief" || skn === "ch_wolf") { const P3 = dying ? "_down" : S.bwT > 0 ? "_wind" : (S.bcd > 4.1 || (an === "attack" && fr >= 2)) ? "_chop" : ""; if (P3 && REG[skn + P3]) { pose = CHAF[skn.slice(3) + P3] || 1; skn += P3; } } // 두목: 치켜듦 → 내려찍음
      if (skn && !/_(atk|hurt|down|roll\d|wind|chop|slam|sweep|strike|taunt|command|cheer)$/.test(skn)) { // 방향 그림: 아래·오른아래(기본)·오른쪽·오른위·위 (왼쪽은 뒤집기)
        if (!ANIM.dir) ANIM.dir = new Uint8Array(MAXI); const ax = Math.abs(fxv); let bi = (ANIM.dir[i] || 2) - 1, bd = -9; const cur = bi;
        for (let q = 0; q < 5; q++) { const v = DIR5[q], dd = ax * v[1] + fyv * v[2] + (q === cur ? 0.08 : 0); if (dd > bd) { bd = dd; bi = q; } }
        ANIM.dir[i] = bi + 1; const dn = DIR5[bi][0]; if (dn !== "SE" && REG[skn + "_w" + dn]) { pose = CHAF[skn.slice(3) + "_w" + dn] || 1; skn += "_w" + dn; } }
      const lying = skn && skn.endsWith("_down"), RG = skn && REG[skn];
      if (RG && skn0) { const HB = namedH(S), dn = ANIM.dir ? DIR5[(ANIM.dir[i] || 2) - 1][0] : "SE";
        let AF = animPick(i, skn0.slice(3), skn.slice(skn0.length), an === "walk" || an === "run" ? moving && !dying : false, dn, ANIM.dist[i], HB, now, dying ? 1 - a : undefined), DSH = null;
        if (S.hero && !dying && W.dodgeT > 0 && W.dodgeV) { const ac2 = skn0.slice(3), C2 = ANM[ac2] && ANM[ac2].clips, v = W.dodgeV, m = Math.hypot(v[0], v[1]) || 1, ux = v[0] / m, uy = v[1] / m, e = 0.33 - W.dodgeT, T2 = (W.def.dodgeTier || 1) >= 2;
          /* 1단계 슬쩍 비키기: 적(보던 쪽)을 바라본 채 옆걸음 그림으로 미끄러짐. 2단계 번개 대시: 가는 방향 걷기 그림 중 보폭 큰 장 + 잔상 */
          const ad = Math.abs(ux), d2 = T2 ? (ad > 0.92 ? "E" : (uy < 0 ? "N" : "S") + (ad > 0.38 ? "E" : "")) : "E", c2 = C2 && (C2["w" + d2] || C2.wE), FR = T2 ? DASHF : SIDEF;
          const RS = T2 && C2 && C2[ac2 + "_roll1>" + ac2 + "_roll2"] ? [ac2 + "_roll1>" + ac2 + "_roll2", ac2 + "_roll2>" + ac2 + "_roll3", ac2 + "_roll3>" + ac2] : null; /* 2026-12-04 사장님 선택 2안: 2단계 = 비스듬히 구르기 + 번개 잔상 (옆 구르기 그림 3단계, 옆모습만 보임) */
          if (RS) { const sg = Math.min(2, (e / 0.11) | 0), rc = C2[RS[sg]], pp = Math.min(0.999, (e - sg * 0.11) / 0.11), rfl = ux < -0.05 ? true : ux > 0.05 ? false : !!ANIM.lfl;
            AF = { c: ac2, nm: RS[sg], k: Math.min(rc.n - 1, Math.floor(pp * rc.n)), m: rc }; DSH = { fl: rfl, sx: 1, sy: 1, rot: (uy < 0 ? -1 : 1) * (rfl ? -1 : 1) * 0.38 * Math.sin(Math.PI * Math.min(1, e / 0.33)) * (1 - ad), t2: true }; }
          else if (c2) { AF = { c: ac2, nm: C2["w" + d2] ? "w" + d2 : "wE", k: Math.min(c2.n - 1, FR[Math.min(FR.length - 1, (e / 0.066) | 0)]), m: c2 }; const r = e < 0.03 ? 0 : e < 0.25 ? 1 : 1 + (e - 0.25) / 0.08, q = T2 ? 1 : 0.5, lean = T2 ? (ad > 0.38 && ad <= 0.92 ? Math.sign(ux) * 0.14 : 0) : ux * 0.17; /* 비키기는 가는 쪽으로 최대 10° 기울기 */
            DSH = { fl: T2 ? ux < -0.05 : !!ANIM.lfl, sx: e < 0.03 ? 1 + 0.06 * q : e < 0.25 ? 1 - 0.04 * q : 1 - 0.04 * q + 0.04 * q * Math.min(1, r - 1), sy: e < 0.03 ? 1 - 0.08 * q : e < 0.25 ? 1 + 0.06 * q : 1 + 0.06 * q - 0.06 * q * Math.min(1, r - 1), rot: e >= 0.03 && e < 0.25 ? lean : 0, t2: T2 }; } }
        const AR = AF && REG["A:" + AF.c + ":" + AF.nm + ":" + AF.k];
        if (AR) { const fl2 = DSH ? DSH.fl : fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]); if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = fl2 ? 1 : 0;
          const kk = HB * z / (AF.m.b || 96), qx = DSH ? DSH.sx : 1, qy = DSH ? DSH.sy : 1, w = AR.w * kk * qx, hh = AR.h * kk * qy, ax = (fl2 ? AR.w - AF.m.ax : AF.m.ax) * kk * qx, hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
          const cx = sx - ax + w / 2 + kx, cy = sy - AF.m.ay * kk * qy + hh / 2 + ky, rr = DSH ? DSH.rot : 0;
          if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180 && AF.k === AF.m.n - 1) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, tilt: 0, c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
          keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, HB * z * 0.6, HB * z * 0.13, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.35 * (dying ? a : 1), 0, 0, 0, 0);
          if (S.hero) { const dz = W.dodgeT > 0 && !dying; if (!dz) ANIM.lfl = fl2; /* 비키기 때 바라볼 쪽 = 회피 직전에 보던 쪽 */ /* 잔상: 2단계 번개 대시만. 40ms마다 남기고 0.15초에 사라짐, 정확한 회피면 금빛 */
            if (dz && DSH && DSH.t2 && now - (GHO.lt || 0) > 38) { GHO.lt = now; GHO.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, rot: rr, t0: now }); if (GHO.length > 3) GHO.shift(); }
            if (ANIM.dz && !dz) DUST.push({ k: "dust_s", x: wx, y: wy - 4, t0: now, dur: 220, w0: 18, w1: 34 }); ANIM.dz = dz; /* 멈출 때 먼지 */
            const gold = now - (PERF.t || -9e9) < 600;
            for (const g of GHO) { const ag = (now - g.t0) / 150; if (ag >= 1 || ag < 0) continue; const [gx, gy] = w2s(g.wx, g.wy); if (Math.abs(gx - sx) < 2 && Math.abs(gy - sy) < 2) continue;
              keyA[sN] = sy - 0.6; putS(stage, sN++, gx + g.dx * z, gy + g.dy * z, g.w * z, g.h * z, g.u0, g.v0, g.u1, g.v1, g.rot, 0.5, 0.45 * (1 - ag) * (1 - ag), 0, gold ? 1 : 0.6, gold ? 0.85 : 0.85, gold ? 0.5 : 1); } }
          keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, fl2 ? AR.u1 : AR.u0, AR.v0, fl2 ? AR.u0 : AR.u1, AR.v1, rr, fl, dying ? Math.max(a, 0.55) : 1, 0, TT[0], TT[1], TT[2]);
          continue; } }
      if (RG) { const HW = namedH(S) * pose, h = HW * z, w = h * RG.w / RG.h, flip = fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]);
        if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = flip ? 1 : 0;
        const ph = ANIM.dist[i] / (HW * 0.42) * Math.PI, walkOn = an === "walk" && !dying, bob = walkOn ? Math.abs(Math.sin(ph)) * 2.2 * z : Math.sin(now / 420 + i) * 0.5 * z, sway = walkOn ? Math.sin(ph) * 0.06 : 0;
        const atk = !dying && an === "attack" ? (fr >= 2 ? Math.max(0, 1 - sinceHit / 0.3) : (fr === 1 ? -0.4 : -0.2)) : 0, lean = atk * 0.32 * (flip ? -1 : 1), lunge = atk * 4 * z * (flip ? -1 : 1);
        const hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
        const fall = dying ? 1 - a : 0, tilt = lying ? 0 : dying ? Math.min(1, fall * 1.6) * 1.45 * (flip ? 1 : -1) : sway * (flip ? -1 : 1) + lean, sq = 1 - (walkOn ? Math.abs(Math.sin(ph)) * 0.03 : 0) - 0.06 * hk;
        const hh = h * sq, cx = sx + lunge + kx, cy = sy - hh * (lying ? 0.4 : 0.5) - (lying ? 0 : bob) + ky + (dying && !lying ? h * 0.25 * fall : 0);
        if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: 0, dy: lying ? -h / z * 0.4 : -h / z * 0.25, w: w / z, h: h / z, u0: flip ? RG.u1 : RG.u0, v0: RG.v0, u1: flip ? RG.u0 : RG.u1, v1: RG.v1, tilt: lying ? 0 : 1.45 * (flip ? 1 : -1), c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
        keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, w * 0.75, h * 0.16, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.35 * (dying ? a : 1), 0, 0, 0, 0); // 발밑 그림자
        keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, flip ? RG.u1 : RG.u0, RG.v0, flip ? RG.u0 : RG.u1, RG.v1, tilt, fl, dying ? Math.max(a, 0.55) : 1, 0, (dying ? 0.6 : 1) * TT[0], (dying ? 0.6 : 1) * TT[1], (dying ? 0.6 : 1) * TT[2]);
        continue; }
      { const mk = name === "spear" ? (side ? "m_espear" : "m_aspear") : name === "shield" ? (side ? "m_eshield" : "m_ashield") : name === "archer" ? (side ? "m_earcher" : "m_aarcher") : name === "cavalry" && !ANIM.capt[i] && !S.boss ? (side ? "m_ecav" : "m_acav") : null, MA = mk && ANM[mk] && ANM[mk].clips;
        if (MA) { // 1장 대군: 런팟 연속 동작 (아군 붉은색·적 남색 그림, 옆모습 공격·쓰러짐)
          const HB = (mk.endsWith("spear") ? 38 : mk.endsWith("cav") ? 48 : 31) /* 2026-12-06 사장님 "병사 더 크게"·상담: 보병 키를 맞추고 약 15% 키움, 기병은 보병의 약 1.5배 */ * (W.def.prologue ? 1.12 : 1) /* 2026-12-05 프롤로그 병사 조금 크게 */ * (S.big ? 1.4 : ANIM.capt[i] ? 1.12 : 1) * (S.officer ? S.officer.scale : 1), ver = Math.abs(fyv) > Math.abs(fxv) * 1.2, d3 = ver ? (fyv < 0 ? "N" : "S") : "E", fl2 = fxv < -0.05 || (Math.abs(fxv) <= 0.05 && ANIM.fl && ANIM.fl[i]);
          if (!ANIM.fl) ANIM.fl = new Uint8Array(MAXI); ANIM.fl[i] = fl2 ? 1 : 0;
          const f = (nm, p) => { const c0 = MA[nm]; return c0 ? { nm, m: c0, k: Math.max(0, Math.min(c0.n - 1, Math.floor(p * c0.n))) } : null; }, wE = mk + "_wE";
          let F2 = null;
          if (dying) F2 = f(wE + ">" + mk + "_down", Math.min(1, (1 - a) * 2.2));
          else if (an === "attack") { if (mk.endsWith("archer")) F2 = sinceHit < 0.3 ? f(mk + "_draw>" + mk + "_loose", sinceHit / 0.15) : f(wE + ">" + mk + "_draw", (0.2 - W.cd[i]) / 0.2);
            else F2 = sinceHit < 0.1 ? f(wE + ">" + mk + "_atk", 0.5 + sinceHit / 0.2) : sinceHit < 0.3 ? f(wE + ">" + mk + "_atk", 1 - (sinceHit - 0.1) / 0.2) : f(wE + ">" + mk + "_atk", (0.2 - W.cd[i]) / 0.4); }
          if (!F2) F2 = f("w" + d3, moving ? ((ANIM.dist[i] / (HB * 0.9)) % 1 + 1) % 1 : 0);
          const AR = F2 && REG["A:" + mk + ":" + F2.nm + ":" + F2.k];
          if (AR) { const kk = HB * z / (F2.m.b || 56), w = AR.w * kk, hh = AR.h * kk, ax = (fl2 ? AR.w - F2.m.ax : F2.m.ax) * kk, hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3 * z * hk, ky = -W.fy[i] * 3 * z * hk;
            const cx = sx - ax + w / 2 + kx + waver * 4 * z, cy = sy - F2.m.ay * kk + hh / 2 + ky, ca = dying ? Math.max(a, 0.55) : 1;
            if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180 && F2.k === F2.m.n - 1) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z, dy: (cy - sy) / z, w: w / z, h: hh / z, u0: fl2 ? AR.u1 : AR.u0, v0: AR.v0, u1: fl2 ? AR.u0 : AR.u1, v1: AR.v1, tilt: 0, c: [1, 1, 1], t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
            if (side === 0 && !dying && W.vb[i] >= 2 && drawnU < 260) P.push({ x: wx, y: wy + 2, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 9, c: W.vb[i] >= 5 ? [1, 0.78, 0.25] : [0.8, 0.86, 0.95], add: true });
            keyA[sN] = sy - 0.5; putS(stage, sN++, sx, sy - 1 * z, HB * z * 0.75, HB * z * 0.2, REG.dot.u0, REG.dot.v0, REG.dot.u1, REG.dot.v1, 0, 0, 0.3 * ca, 0, 0.16, 0.1, 0.05); /* 2026-12-05 일반 병사도 발밑 그림자(바닥에 붙어 보이게, 짙은 갈색) */
            keyA[sN] = sy; putS(stage, sN++, cx, cy, w, hh, fl2 ? AR.u1 : AR.u0, AR.v0, fl2 ? AR.u0 : AR.u1, AR.v1, 0, fl, ca, 0, TT[0], TT[1], TT[2]); continue; } } }
      const mv = name === "cavalry" ? "run" : "walk", an2 = an === "idle" ? mv : an; // 서 있기 = 그 방향 걷기 첫 장 (위·아래를 볼 때도 방향 유지)
      const [d0, flip] = pickDir(M, an2, fxv, fyv), d = d0 || "E", L = (M.fr[an2] && M.fr[an2][d]) || M.fr[mv].E;
      if (!L) { if (!render.err) { render.err = 1; console.error("art", uk, an, d0, fxv, fyv, JSON.stringify(Object.keys(M.fr))); } continue; }
      if (an === "walk" || an === "run") { const wb = WORLD_BODY[uk] / M.body, strideW = M.stride * wb; fr = Math.floor((ANIM.dist[i] / strideW) * L.length) % L.length; }
      const cell = L[Math.min(fr, L.length - 1)], sc = WORLD_BODY[uk] / M.body * z * (S.boss ? 1.45 : S.hero ? 1.5 : S.big ? 1.5 : 1), w = cell[2] * sc, h = cell[3] * sc;
      const pvx = flip ? 1 - M.pv[0] : M.pv[0], cx = sx + (0.5 - pvx) * w + waver * 4 * z, cy = sy + (0.5 - M.pv[1]) * h;
      const u0 = cell[0] / ATL.aw, u1 = (cell[0] + cell[2]) / ATL.aw, v0 = cell[1] / ATL.ah, v1 = (cell[1] + cell[3]) / ATL.ah;
      // F: 피격 반응(뒤로 살짝 밀림·눌림) + 쓰러짐(크게 기울며 뒤로) + 잠시 남는 쓰러진 병사
      const hk = !dying && W.hit[i] > 0 ? W.hit[i] / 0.12 : 0, kx = -W.fx[i] * 3.5 * z * hk, ky = -W.fy[i] * 3.5 * z * hk;
      const fall = dying ? 1 - a : 0, tilt = dying ? Math.min(1, fall * 1.6) * 1.45 * (flip ? -1 : 1) : 0, fx2 = -W.fx[i] * 6 * z * fall, fy2 = -W.fy[i] * 6 * z * fall + h * 0.18 * fall;
      const hh = h * (1 - 0.07 * hk), ca = dying ? Math.max(a, 0.55) : 1;
      if (dying && CORPSE.last[i] !== W.gen[i] && CORPSE.list.length < 180) { CORPSE.last[i] = W.gen[i]; CORPSE.list.push({ wx, wy, dx: (cx - sx) / z - W.fx[i] * 6, dy: (cy - sy) / z - W.fy[i] * 6 + h / z * 0.18, w: w / z, h: h / z, u0: flip ? u1 : u0, v0, u1: flip ? u0 : u1, v1, tilt: 1.45 * (flip ? -1 : 1), c, t0: now + W.die[i] * 1000, life: S.boss ? 10000 : 6000 }); }
      if (side === 0 && !dying && W.vb[i] >= 2 && drawnU < 260) P.push({ x: wx, y: wy + 2, vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 9, c: W.vb[i] >= 5 ? [1, 0.78, 0.25] : [0.8, 0.86, 0.95], add: true });
      keyA[sN] = sy; putS(stage, sN++, cx + kx + fx2, cy + ky + fy2, w, hh, flip ? u1 : u0, v0, flip ? u0 : u1, v1, tilt, fl, ca, dying ? 2 : 1, c[0], c[1], c[2]);
      continue;
    }
    const sz = (name === "cavalry" ? 17 : name === "shield" ? 13 : 12) * uscale, hgt = name === "cavalry" ? sz * 1.5 : sz;
    const walk = Math.sin(now / 110 + i) * (name === "cavalry" ? 0.12 : 0.07);
    const rot = Math.atan2(W.fx[i], -W.fy[i]) + walk;
    stage[sN * FL] = 0; keyA[sN] = sy; put(stage, sN++, sx, sy, sz * (dying ? 1.2 : 1), hgt * (dying ? 0.6 : 1), name, rot + waver, fl, a, c[0] * (dying ? 0.6 : 1), c[1] * (dying ? 0.6 : 1), c[2] * (dying ? 0.6 : 1));
  }
  if (ARTI.ok && GEN.on && ART.meta.jin && W.heroI === undefined) drawGeneral(W, alpha, z, now, fdt);
  if (W.heroI !== undefined && W.alive[W.heroI] && !W.die[W.heroI]) P.push({ x: W.x[W.heroI], y: W.y[W.heroI], vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 34, c: [1, 0.85, 0.4], add: true });
  for (const S of W.squads) if (S.boss && S.alive) for (const m of S.members) if (W.alive[m] && !W.die[m]) { // 적장 표시: 붉은 고리 + 체력 막대
    P.push({ x: W.x[m], y: W.y[m], vx: 0, vy: 0, l: 0.03, l0: 0.03, s: 30, c: [1, 0.25, 0.15], add: true });
    const [bx, by] = w2s(W.x[m], W.y[m] - 52), f = Math.max(0, W.hp[m] / (CFG.units[S.type].hp * (S.boss.hp || 15)));
    BOSSUI.push({ x: bx, y: by, f, name: S.boss.name }); break; }
  if (W.def.raid) for (const p of W.points) { const burning = p.owner === 0, igniting = !burning && p.prog > 0 && p.capBy === 0; if (!burning && !igniting) continue; // 불탄 망루: 불길·불티·연기 (화면 전용)
    const age = burning ? (now - (p._bt || (p._bt = now))) / 1000 : 0, big = burning ? Math.max(0.35, 1 - age / 14) : 0.35 * p.prog / (W.def.capHold || CFG.capture.hold), n = Math.random() < fdt * 40 * big ? 2 : 0;
    for (let q = 0; q < n && P.length < 4800; q++) { const ox = (Math.random() - 0.5) * 34, hot = Math.random(); P.push({ x: p.x + ox, y: p.y - 8 - Math.random() * 40, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 50, l: 0.55, l0: 0.55, s: 12 + 14 * big * Math.random(), c: hot < 0.4 ? [1, 0.85, 0.35] : [1, 0.45, 0.12], add: true }); }
    if (burning && Math.random() < fdt * 6 && P.length < 4800) P.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 60, vx: 6 + Math.random() * 8, vy: -22, l: 2.2, l0: 2.2, s: 18, c: [0.18, 0.17, 0.16], add: false }); }
  // 화살 (호를 그리며 날아감)
  for (const ar of W.arrows) { if (ARTI.ok && !SHOT.has(ar)) { SHOT.add(ar); const dx = ar.x1 - ar.x0, dy = ar.y1 - ar.y0, dd = Math.hypot(dx, dy) || 1; for (let q = 0; q < 3; q++) P.push({ x: ar.x0 + dx / dd * 8, y: ar.y0 + dy / dd * 8 - 15, vx: dx / dd * 40 + (Math.random() - 0.5) * 20, vy: dy / dd * 40 + (Math.random() - 0.5) * 20, l: 0.18, l0: 0.18, s: 5, c: [1, 0.9, 0.6], add: true }); }
    const k = Math.min(1, (ar.t + alpha * W.dt) / ar.dur), x = ar.x0 + (ar.x1 - ar.x0) * k, y = ar.y0 + (ar.y1 - ar.y0) * k - Math.sin(k * Math.PI) * 30 - (ARTI.ok ? (1 - k) * 15 : 0); const [sx, sy] = w2s(x, y);
    if (REG.arrowImg) { const L = 16 * z, tx = ar.x1 - ar.x0, ty = ar.y1 - ar.y0 - Math.cos(k * Math.PI) * 60; keyA[sN] = sy; put(stage, sN++, sx, sy, L, Math.max(1.2, L * REG.arrowImg.h / REG.arrowImg.w), "arrowImg", Math.atan2(ty, tx), 0, 1, 1, 1, 1); }
    else if (aN < 6000) put(addB, aN++, sx, sy, 1.6 * z, 9 * z, "white", Math.atan2(ar.x1 - ar.x0, -(ar.y1 - ar.y0 - Math.cos(k * Math.PI) * 60)), 0, 0.8, 0.95, 0.9, 0.75); }
  // 타격 불꽃 (3번째 장 순간, 0.24초) · 흙먼지 (0.5초)
  for (let k = FXS.spark.length - 1; k >= 0; k--) { const f = FXS.spark[k], fr = ((now - f.t0) / 60) | 0; if (fr > 3) { FXS.spark.splice(k, 1); continue; } const R = REG["spark" + fr]; if (!R) continue; const [sx, sy] = w2s(f.x, f.y - 12), hh = 30 * z; if (aN < 6000) put(addB, aN++, sx, sy, hh * R.w / R.h, hh, "spark" + fr, 0, 0, 1, 1, 1, 1); }
  for (let k = FXS.dust.length - 1; k >= 0; k--) { const f = FXS.dust[k], fr = ((now - f.t0) / 125) | 0; if (fr > 3) { FXS.dust.splice(k, 1); continue; } const R = REG["dust" + fr]; if (!R) continue; const hh = 26 * z, [sx, sy] = w2s(f.x, f.y); keyA[sN] = sy - 1; put(stage, sN++, sx, sy - hh * 0.28, hh * R.w / R.h, hh, "dust" + fr, 0, 0, 0.75, 1, 1, 1); }
  // G2 장군 발동 중: 해당 부대 발밑 금빛
  if (W.g2gen) for (const S of W.squads) { if (S.side !== 0 || !S.alive) continue; const on = g2On(W, "jin") || g2On(W, "gang") || g2On(W, "han") || (g2On(W, "baek") && !MOUNTED.has(S.type)) || (g2On(W, "yun") && MOUNTED.has(S.type)); if (!on) continue;
    const [sx, sy] = w2s(S.cx, S.cy), r = Math.max(30, fwidth(S)[0]) * z; if (aN < 6000) put(addB, aN++, sx, sy, r * 1.3, r * 0.8, "dot", 0, 0, 0.22 + 0.08 * Math.sin(now / 120), 1, 0.78, 0.3); }
  // 입자
  const dtv = 1 / 60;
  let pDead = 0; for (let k = P.length - 1; k >= 0; k--) { const p = P[k]; p.l -= dtv; if (p.l <= 0) { pDead++; continue; } p.x += p.vx * dtv; p.y += p.vy * dtv; const [sx, sy] = w2s(p.x, p.y), a = p.l / p.l0;
    if (p.add) { if (aN < 6000) put(addB, aN++, sx, sy, p.s * z, p.s * z, "dot", 0, 0, a, ...p.c); } else { keyA[sN] = sy; put(stage, sN++, sx, sy, p.s * z * (1.5 - a * 0.5), p.s * z * (1.5 - a * 0.5), "dot", 0, 0, a * 0.5, ...p.c); } }
  if (pDead) { let j = 0; for (let k = 0; k < P.length; k++) if (P[k].l > 0) P[j++] = P[k]; P.length = j; } /* 2026-12-07 끊김: 다 탄 알갱이를 하나씩 splice(배열 당기기 수백 번) → 한 번에 앞으로 모음 */
  sortStage();
  gl.viewport(0, 0, glC.width, glC.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.uniform2f(U.uRes, SW, SH);
  gl.bindTexture(gl.TEXTURE_2D, texA); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); drawBuf(up, sN);
  gl.blendFunc(gl.ONE, gl.ONE); if (aN) drawBuf(addB, aN);
}
// G1.3 바닥: 풀 타일 + 전선 중앙 흙 띠, 가장자리 소품(고정 시드), 양군 본진 뒤 깃발 2개씩 — 화면 전용
const TILE_W = 150; // 타일 한 장 = 월드 150 (병사 키 26)
// 근접 시점 마을 그림 시험 (ART-1): 풀밭·흙길 타일 + 초가집·우물·울타리·수레·짚단
const VIL = {}; for (const k in VILA) { const im = new Image(); im.src = VILA[k]; VIL[k] = im; }
const VPROPS = [["house0", 120, 380, 110, 0], ["fence", 215, 395, 28, 0], ["house1", 640, 600, 96, 1], ["cart", 545, 690, 42, 1], ["hay", 690, 760, 38, 0], ["house1", 105, 1300, 96, 0], ["fence", 200, 1320, 28, 1], ["house0", 650, 1320, 110, 1], ["hay", 560, 1360, 36, 1], ["well", 560, 900, 54, 0], ["cart", 150, 760, 42, 0], ["fence", 640, 380, 28, 1]]; // [그림, x, y(발밑), 높이, 좌우반전]
const JCMP = { k: 0.55, cx: 375, cy: 1080 }; /* 0장 전장 줄이기: 장수 시작점 쪽으로 좌표를 0.55배로 모음 (journey.js jCompact와 같은 값) */