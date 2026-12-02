import { POINTS } from '../config/balance.js';

// 판의 목표 손익(1시간 기준 P)을 정하는 규칙. 서버(server.js)에도 같은 식이 있음 → 둘을 함께 고칠 것
// n: 지금 낚시터 인원(혼자면 1), losses: 이 손님의 연속 손해 판 수
// carry: 지난 판들에서 목표보다 더 번(+) / 덜 번(-) 누적값(1시간 기준 P). 실력이 좋아 계속 목표를 넘으면
//        다음 보통 판 목표를 그만큼 낮춰, 길게 보면 누구든 평균이 '사장 몫'만큼 마이너스로 수렴
export function sessionTarget(n, losses, carry = 0, rnd = Math.random) {
  const H = POINTS.house, k = Math.max(1, Math.min(H.seats, Math.round(n)));
  if (losses >= H.winAfterLosses) return H.winRange[0] + (H.winRange[1] - H.winRange[0]) * rnd();
  const c = H.center[k - 1] - H.carryGain * carry;
  return Math.max(H.floor, c - H.spread + 2 * H.spread * rnd());
}
// 판이 끝나면 carry 갱신: 이번 판 손익(1시간 기준) - 길게 본 목표(-사장 몫)를 더함
// → 실력이 좋아 계속 많이 벌면 carry가 쌓여 다음 보통 판 목표가 내려가고, 못 하면 조금 올라감
//   (한 판 영향은 ±carryStep까지, 전체는 carryMin~carryMax)
export function nextCarry(carry, net, min, n = 1) {
  const H = POINTS.house, err = Math.max(-H.carryStep, Math.min(H.carryStep, (net * 60) / Math.max(15, min) + houseTake(n)));
  return Math.max(H.carryMin, Math.min(H.carryMax, (carry || 0) + err));
}
// 보상판(2판 연속 손해 뒤 판)인데 그래도 손해로 끝나면, 사장님 서비스로 최소 이득(winRange[0], 1시간 기준)까지 채워 줌
// → '3판 연속 손해'가 생기지 않음. 서버도 같은 식으로 계산(서버 값이 기준)
export function serviceTopUp(comp, total, fee, min) {
  if (!comp) return 0;
  return Math.max(0, Math.ceil(fee + (POINTS.house.winRange[0] * min) / 60) - total);
}
// 사장 몫(1명·1시간당 P): 혼자 5P → 8명 가득 10P
export function houseTake(n) { const H = POINTS.house, k = Math.max(1, Math.min(H.seats, n)); return H.takeMin + ((H.takeMax - H.takeMin) * (k - 1)) / (H.seats - 1); }
