// =====================================================================
// 3. 헤드리스 실행 (전술 비교 실험·품질 무관 검증)
// =====================================================================
function runHeadless(def, seed, opts) {
  const W = createWorld(def, seed, opts);
  while (!W.over && W.t < W.T + 1) step(W);
  return W;
}
