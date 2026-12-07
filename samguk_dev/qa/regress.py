#!/usr/bin/env python3
"""삼국지 회귀 시험 묶음 (2026-12-07, 정리 1단계 안전망)
정리(파일 쪼개기·설계 빚 줄이기) 전후로 게임 결과가 한 글자도 안 바뀌었는지 본다.
  python3 qa/regress.py            → 지문을 qa/golden.json 과 비교 (다르면 어느 판이 다른지 출력, 종료코드 1)
  python3 qa/regress.py --update   → 지금 결과를 기준으로 저장 (일부러 규칙을 바꿨을 때만)
  --quick : 전략 자동진행만 / --no-e2e : 화면 흐름 시험 생략
담는 것: ① 실시간 전투 24판 결과 지문(시드 고정, 같은 시드 = 같은 결과)
        ② 전략 화면 자동 진행 14판(난수 고정) 지문  ③ 화면 흐름(일기토→전투, 수성 출격, 난전) 오류 0
필요: 저장소 루트에서 http.server 8766 (스크립트가 없으면 띄움)"""
import asyncio, json, os, subprocess, sys, hashlib, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..")); GOLD = os.path.join(HERE, "golden.json")
URL = "http://localhost:8766/samguk/battle/index.html?ext=1&dev=1"
G1 = {"gid": "p", "name": "이현", "m": 80, "i": 60, "l": 70}; G2 = {"gid": "guanyu", "name": "관우", "m": 98, "i": 72, "l": 92}; G3 = {"gid": "wenchou", "name": "문추", "m": 88, "i": 30, "l": 60}
def req(kind, ps="att", terr="plain", wall=0, mt=7000, ft=7000, mu="spear", fu="spear", foe=G2, **kw):
    r = {"v": 2, "kind": kind, "ps": ps, "title": "회귀", "battleId": f"rg-{kind}-{ps}-{terr}-{wall}-{mt}-{ft}", "terrain": terr, "wall": wall,
         "my": {"troops": mt, "name": "아군", "unit": mu, "general": G1}, "foe": {"troops": ft, "name": "적군", "unit": fu, "general": foe}}
    r.update(kw); return r
MT = lambda sc, k=1, cap=84, rein=[28], wx="": {"scene": sc, "wx": wx, "tierName": "호각", "tier": {"k": k, "cap": cap, "dmg": 2.5, "hp": 100, "rein": rein, "T": 80}}
CASES = [
  ("야전 평지", req("field")), ("야전 숲", req("field", terr="forest")), ("야전 강", req("field", terr="river")), ("야전 산", req("field", terr="mountain")),
  ("야전 수비", req("field", ps="def")), ("야전 기병vs궁", req("field", mu="cav", fu="bow")), ("야전 화공", req("field", boost={"mine": True, "tac": "fire"})),
  ("야전 소수", req("field", mt=3000, ft=9000)),
  ("공성 토성", req("siege", wall=40, mt=9000, ft=6000)), ("공성 평성", req("siege", wall=70, mt=9000, ft=6000)), ("공성 대성", req("siege", wall=110, mt=10000, ft=6000)),
  ("공성 산성", req("siege", terr="mountain", wall=70, mt=9000, ft=6000)), ("공성 관문", req("siege", terr="pass", wall=70, mt=9000, ft=6000)), ("공성 강성", req("siege", terr="river", wall=70, mt=9000, ft=6000)),
  ("수성 평성", req("siege", ps="def", wall=70, mt=6000, ft=9000)), ("수성 산성", req("siege", ps="def", terr="mountain", wall=70, mt=6000, ft=9000)), ("수성 대성", req("siege", ps="def", wall=110, mt=5000, ft=10000)),
  ("일기토 관우", req("duel", mt=5000, ft=5000)), ("일기토 문추", req("duel", mt=5000, ft=5000, foe=G3)),
  ("난전 야전", req("melee", melee=MT("field"))), ("난전 공성", req("melee", melee=MT("att"))), ("난전 수성 바위", req("melee", melee=MT("def", wx="rock"))),
  ("난전 사지 눈", req("melee", melee=MT("field", k=3, cap=120, rein=[22, 50], wx="snow"))), ("난전 유리 비", req("melee", melee=MT("att", k=0, cap=58, rein=[40], wx="rain"))),
]
RUN = """(()=>{const A=__api,W=A.W; W.heroBot='rush'; W.allyAI=true; for(let i=0;i<20*300&&!W.over;i++) A.step(W);
  const r=W.result||{}; return {hash:r.hash||null, win:!!r.win, why:r.why||'', t:r.t||W.t, lost:W.stats.lost, left:W.counts, pts:(W.points||[]).map(p=>p.owner).join('')};})()"""
async def battles():
    from playwright.async_api import async_playwright
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, q in CASES:
            pg = await b.new_page(viewport={"width": 412, "height": 915}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
            try:
                await pg.goto(URL); await pg.wait_for_timeout(1200)
                await pg.evaluate(f"window.postMessage({{type:'sgtd-battle',req:{json.dumps(q, ensure_ascii=False)}}}, location.origin)"); await pg.wait_for_timeout(900)
                await pg.evaluate("window.requestAnimationFrame=()=>0")  # 화면 갱신을 멈춰야 결과가 시드만으로 정해진다(화면 쪽 시간 기반 처리 배제)
                await pg.get_by_text("전투 시작").first.click(); await pg.evaluate("__api.UI.hstop=performance.now()+1e9")
                r = await pg.evaluate(RUN)
            except Exception as e: r = {"error": str(e)[:160]}
            if errs: r["errors"] = errs[:3]
            out[name] = r; print(f"  {name}: {r.get('why') or r.get('error')} t={r.get('t') and round(r['t'],1)}", flush=True)
            await pg.close()
        await b.close()
    return out
def strategy():
    p = subprocess.run(["node", "tools/regress_strategy.js", "14", "500"], cwd=os.path.join(ROOT, "samguk_dev", "strategy"), capture_output=True, text=True, timeout=600)
    print("  " + p.stderr.strip().replace("\n", "\n  "))
    d = json.loads(next(l for l in p.stdout.split("\n") if l.startswith('{"stats"'))); d["ok"] = p.returncode == 0; return d
def e2e():
    res = {}
    for f in ["e2e_multi.py", "sortie_t.py", "mel_e2e.py"]:
        path = os.path.join(HERE, f)
        if not os.path.exists(path): res[f] = "없음"; continue
        p = subprocess.run([sys.executable, path], capture_output=True, text=True, timeout=400, cwd=HERE)
        last = (p.stdout.strip().split("\n") or [""])[-1]
        ok = p.returncode == 0 and ("[]" in last or "errors []" in last)
        res[f] = "통과" if ok else f"실패: {last[:200]} {p.stderr[-300:]}"; print(f"  {f}: {res[f]}", flush=True)
    return res
def server():
    if subprocess.run(["pgrep", "-f", "http.server 8766"], capture_output=True).returncode != 0:
        subprocess.Popen([sys.executable, "-m", "http.server", "8766", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); time.sleep(1.5)
def main():
    upd, quick, noe = "--update" in sys.argv, "--quick" in sys.argv, "--no-e2e" in sys.argv
    server(); t0 = time.time(); cur = {}
    print("② 전략 자동 진행"); cur["strategy"] = strategy()
    if not quick: print("① 실시간 전투"); cur["battles"] = asyncio.run(battles())
    flows = {} if (quick or noe) else (print("③ 화면 흐름") or e2e())
    if upd:
        if quick: old = json.load(open(GOLD, encoding="utf-8")); old.update(cur); cur = old  # --quick 갱신은 전략 쪽만 바꾸고 전투 기준은 그대로 둔다
        json.dump(cur, open(GOLD, "w", encoding="utf-8"), ensure_ascii=False, indent=1); print(f"기준 저장: {GOLD} ({time.time()-t0:.0f}초)"); return
    gold = json.load(open(GOLD, encoding="utf-8")); diffs = []
    for k in cur:
        if k == "battles":
            for n, r in cur[k].items():
                if gold.get(k, {}).get(n) != r: diffs.append(f"전투 「{n}」 기준 {json.dumps(gold.get(k,{}).get(n),ensure_ascii=False)[:160]} → 지금 {json.dumps(r,ensure_ascii=False)[:160]}")
        else:
            gp = {x["run"]: x for x in gold[k]["prints"]}
            for x in cur[k]["prints"]:
                if gp.get(x["run"]) != x: diffs.append(f"전략 판 {x['run']}({x['who']} {x['sc']}) 다름: 기준 {json.dumps(gp.get(x['run']),ensure_ascii=False)[:150]} → 지금 {json.dumps(x,ensure_ascii=False)[:150]}")
            if not cur[k]["ok"]: diffs.append("전략 자동 진행에서 오류")
    bad_flow = [f"{k}: {v}" for k, v in flows.items() if v != "통과"]
    print(f"\n결과 ({time.time()-t0:.0f}초): 지문 차이 {len(diffs)}건 · 화면 흐름 실패 {len(bad_flow)}건")
    for d in diffs + bad_flow: print("  ✗ " + d)
    if not diffs and not bad_flow: print("  ✓ 정리 전과 똑같다")
    sys.exit(1 if diffs or bad_flow else 0)
if __name__ == "__main__": main()
