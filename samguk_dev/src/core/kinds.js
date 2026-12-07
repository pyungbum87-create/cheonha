// [kinds.js] 명령·병종 종류를 이름 붙은 묶음으로 (2026-12-07 정리 3단계: 여기저기 흩어진 `kind === "..."` 갈래 대신 뜻이 있는 이름으로)
// 새 명령·병종을 더할 때 이 묶음에만 넣으면 이동·공격·그리기가 함께 따라간다 (빠뜨려서 생기는 오류 방지).
/** 명령 묶음 */
const ORD = {
  RUSH: new Set(["move", "charge"]),                       // 대열 속도를 맞춰 달려가는 명령(가장 느린 군단에 맞춤)
  TRAVEL: new Set(["move", "charge", "retreat", "flank"]), // 목표 지점까지 실제로 움직이는 명령
  FIRM: new Set(["retreat", "defend"])                     // 맞붙어도 적 쪽으로 끌려가지 않는 명령
};
/** 병종 묶음 */
const RANGED = new Set(["archer"]);   // 활을 쏘는 병종
const MOUNTED = new Set(["cavalry"]); // 말 탄 병종(대열 간격 넓음·돌격 강함)
