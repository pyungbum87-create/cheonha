/* =====================================================================
   [27_safety.js] 오류 막는 장치 (2026-12-07 정리 4단계)
   - SaveCheck.repair(G): 저장을 불러올 때 망가진 값(숫자 아님·없는 성·없는 군단 목적지·알 수 없는 단계)을 고쳐서 멈춤을 막는다
   - Safe.render(): 화면 그리기에서 오류가 나도 빈 화면으로 멈추지 않고 한 번 다시 그리며 오류를 한 줄 남긴다
   - Safe.errLine(): 폰에서 오류가 나면 화면 맨 아래에 빨간 한 줄(사장님이 캡처해 주실 수 있게) — 전투 화면과 같은 방식
   ===================================================================== */
const PHASES = new Set(['act', 'report', 'event', 'battle', 'battleEnd', 'succession', 'over']); /* 게임이 쓰는 단계 전부 */
class SaveCheck {
  static num(v, d){ return Number.isFinite(v) ? v : d; }
  /** 고친 곳 목록을 돌려준다(빈 목록 = 멀쩡함) */
  static repair(G){
    const fixed = [], C = G.cities || {}, cid = Object.keys(C)[0];
    for (const c of Object.values(C)){ const t = SaveCheck.num(c.troops, 0); if (t !== c.troops || t < 0){ c.troops = Math.max(0, t); fixed.push('성 병력 ' + c.id); } }
    for (const p of Object.values(G.people || {})) if (p && /\)\s*$/.test(p.n || '')) p.n = baseName(p.n); /* 예전 저장: 이름 뒤 괄호 지움(조용히) */
    if (!Number.isFinite(G.gold)){ G.gold = 0; fixed.push('금'); }
    if (G.hp !== undefined && !Number.isFinite(G.hp)){ G.hp = 100; fixed.push('체력'); }
    if (Array.isArray(G.armies)){ const before = G.armies.length;
      G.armies = G.armies.filter(a => a && (C[a.to] || C[a.home]));
      for (const a of G.armies){ if (!Number.isFinite(a.troops)){ a.troops = 0; fixed.push('군단 병력 ' + a.id); } if (!C[a.to] && C[a.home]){ a.to = a.home; a.state = 'return'; fixed.push('군단 목적지 ' + a.id); } }
      if (G.armies.length !== before) fixed.push(`없는 성을 가리키던 군단 ${before - G.armies.length}개`); }
    for (const p of Object.values(G.people || {})) if (p && p.active && p.alive && !C[p.city]){ const own = Object.values(C).find(c => c.owner && c.owner === p.fac); p.city = own ? own.id : cid; fixed.push('인물 위치 ' + p.id); }
    if (G.battle && (!C[G.battle.to] || !G.battle.att || !G.battle.def)){ G.battle = null; G.phase = 'act'; fixed.push('끝나지 않은 전투'); }
    if (!PHASES.has(G.phase)){ fixed.push('단계 ' + G.phase); G.phase = 'act'; }
    if (fixed.length) console.warn('저장 고침', fixed);
    return fixed;
  }
}
class Safe {
  static seen = new Set();
  static errLine(m){ if (SIM || !m || Safe.seen.has(m) || Safe.seen.size > 5) return; Safe.seen.add(m);
    let d = document.getElementById('errLine'); if (!d){ d = document.createElement('div'); d.id = 'errLine'; d.style.cssText = 'position:fixed;left:6px;right:6px;bottom:2px;z-index:9999;font:11px/1.3 monospace;color:#ff9a8a;background:rgba(0,0,0,.6);padding:2px 6px;pointer-events:none;white-space:pre-wrap'; document.body.appendChild(d); }
    d.textContent = ('오류: ' + m).slice(0, 300); }
  static listen(){ if (SIM || typeof window === 'undefined' || !window.addEventListener) return;
    window.addEventListener('error', e => Safe.errLine(e.message + (e.lineno ? ' @' + e.lineno : '')));
    window.addEventListener('unhandledrejection', e => Safe.errLine(String(e.reason && e.reason.message || e.reason))); }
  /** 그리기 오류: 한 번은 다시 그려 보고, 그래도 안 되면 오류 한 줄만 남긴다 (빈 화면으로 멈추지 않게) */
  static render(fn){ try { fn(); } catch(e){ console.error('render', e); Safe.errLine('화면: ' + e.message); if (Safe.again) return; Safe.again = true; try { if (G && G.anim) G.anim = null; fn(); } catch(e2){ console.error(e2); } finally { Safe.again = false; } } }
}
Safe.listen();

/* ---------------- 앱처럼 화면 고정 (2027-01-01 사장님 "사파리에서 빠르게 누르면 확대된다") ----------------
   사파리는 화면 설정의 확대 금지를 무시하므로, 두 손가락 벌리기(gesture*)와 두 손가락 이동을 직접 막는다. 지도처럼 스스로 확대하는 곳은 포인터로 처리해 영향이 없다. */
class AppLock {
  static on(d){ const stop = e => e.preventDefault(), o = { passive:false }; for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) d.addEventListener(t, stop, o); d.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, o); }
}
if (!SIM && typeof document!=='undefined') AppLock.on(document);
