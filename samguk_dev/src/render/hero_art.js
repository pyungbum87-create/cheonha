// [hero_art.js] 전용 전투 그림이 있는 장수 (2026-12-22 사장님 "장수가 다 비슷해 보인다" → 초상화와 닮은 전용 그림, 런팟 없이 지피티 그림 + tools/hero/hero_sheet.py)
/** 전용 그림 장수. 적장·도우미는 물론 내가 조작하는 장수(W.def.heroLook)도 같은 그림을 쓴다.
 *  새 장수: tools/hero/hero_sheet.py <원본폴더> g<인물id> 하나로 끝 (시트 저장 + 아래 OWN과 전략 화면 BODY.own에 이름 추가) */
class HeroArt {
  static OWN = new Set("gguanyu gzhaoyun gsunce gyuanshao gzhangfei glvbu gliubei gcao gmachao ghuangzhong gzhugeliang gsunquan gzhouyu gsimayi gxiahoudun gzhangliao gxuchu gdianwei gganning gtaishici gdongzhuo gjiangwei gweiyan gluxun glumeng gsunfuren gzhanghe gxuhuang gxiahouyuan gcaoren gyanliang gwenchou ghuaxiong gpangtong gguojia gmenghuo gpangde".split(" "));
  /** 걷기 한 바퀴에 나아가는 거리(키의 배수). 시트의 보폭을 좁힌 만큼(hero_sheet.py STEP) 짧다 → 발이 미끄러지지 않음 */
  static STEP = { S: 0.84, SE: 0.92, E: 1.02, NE: 0.92, N: 0.84 };
  /** 내 장수 전용 자세 이름 → 이 그림에 있는 자세 */
  static ALIAS = { _atk2: "_sweep", _atk3: "_atk", _musou: "_sweep", _counter: "_sweep", _cheer: "_command" };
  static has(k) { return HeroArt.OWN.has(k); }
  /** 시트의 "=<자세>" 칸을 정지 그림(ch_<id><자세>)으로 등록. 판에 나오는 장수만 받으므로 아틀라스가 커지지 않는다 */
  static still(k, clips) { for (const nm in clips) if (nm[0] === "=") { const p = k + nm.slice(1); SPR["ch_" + p] = SPR["A:" + k + ":" + nm + ":0"]; delete SPR["A:" + k + ":" + nm + ":0"]; CHAF[p] = clips[nm].f[0][3] / clips[nm].b; } }
  /** 내가 조작하는 장수의 그림 (없으면 null → 예전 붉은 망토) */
  static mine(def) { const k = def && def.heroLook; return k && HeroArt.has(k) && REG["ch_" + k] ? "ch_" + k : null; }
  static pose(skn, p) { return HeroArt.OWN.has(skn.slice(3)) ? HeroArt.ALIAS[p] || p : p; }
}
for (const k of HeroArt.OWN) GSP[k] = "_sweep"; /* 필살 = 크게 휘두르기 */
