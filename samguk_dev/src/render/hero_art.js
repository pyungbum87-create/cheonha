// [hero_art.js] 전용 전투 그림이 있는 장수 (2026-12-22 사장님 "장수가 다 비슷해 보인다" → 초상화와 닮은 전용 그림, 런팟 없이 지피티 그림 + tools/hero/hero_sheet.py)
/** 전용 그림 장수. 적장·도우미는 물론 내가 조작하는 장수(W.def.heroLook)도 같은 그림을 쓴다.
 *  새 장수: hero_sheet.py로 시트를 만들고 manifest.json에 assets/hero_<id>.js를 더한 뒤 OWN에 id를 적는다 */
class HeroArt {
  static OWN = new Set(["gguanyu"]);
  /** 내 장수 전용 자세 이름 → 이 그림에 있는 자세 */
  static ALIAS = { _atk2: "_sweep", _atk3: "_atk", _musou: "_sweep", _counter: "_sweep", _cheer: "_command" };
  static has(k) { return HeroArt.OWN.has(k) && !!REG["ch_" + k]; }
  /** 내가 조작하는 장수의 그림 (없으면 null → 예전 붉은 망토) */
  static mine(def) { const k = def && def.heroLook; return k && HeroArt.has(k) ? "ch_" + k : null; }
  static pose(skn, p) { return HeroArt.OWN.has(skn.slice(3)) ? HeroArt.ALIAS[p] || p : p; }
}
for (const k of HeroArt.OWN) GSP[k] = "_sweep"; /* 필살 = 크게 휘두르기 */
