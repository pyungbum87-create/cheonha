/* ---------------- 2026-12-22 첫걸음: 글 10장 대신 직접 눌러 보며 배우는 안내 ----------------
   한 번에 한 가지만, 눌러야 할 단추를 빛나게 하고 누르면 다음으로 넘어간다. 게임은 멈추지 않는다.
   신분마다 처음 한 번만(META.tut). 예전 글 안내(TUT)는 「게임 방법」에서 다시 볼 수 있다. */
const FS = {
  ruler:[ ['[data-act="train"]', '군사 훈련', '훈련이 낮으면 싸움에서 진다. 빛나는 단추를 눌러라.'],
    ['[data-act="develop"],[data-act="draft"]', '성 키우기', '내정은 세금을, 징병은 병사를 늘린다. 하나를 골라라.'],
    ['#nextBtn', '다음 달', '할 일을 마치면 한 달을 넘긴다. 점은 남은 행동력이다.'],
    ['[data-view="people"]', '사람 찾기', '혼자서는 나라를 못 지킨다. 재야의 인물을 만나라.'],
    ['#cnBtn', '회의', '달마다 신하들이 좋은 수를 권한다. 막히면 회의를 열어라.'] ],
  officer:[ ['.dirb', '지침', '주공이 맡긴 일이 여기 있다. 해내면 승진한다.'],
    ['[data-act="train"],[data-sheet="study"]', '훈련과 수련', '훈련은 군사를, 수련은 그대를 강하게 한다.'],
    ['#nextBtn', '다음 달', '할 일을 마치면 한 달을 넘긴다. 점은 남은 행동력이다.'],
    ['[data-view="people"]', '인연 쌓기', '동료와 친해지면 싸움을 돕고 부탁을 들고 온다.'] ],
  ronin:[ ['[data-act="work"],[data-sheet="study"]', '살아가기', '품팔이로 금을 벌거나 수련으로 능력을 키운다.'],
    ['#nextBtn', '다음 달', '할 일을 마치면 한 달을 넘긴다. 점은 남은 행동력이다.'],
    ['[data-view="people"]', '사람 만나기', '친해 둔 이들은 그대가 일어설 때 함께한다.'],
    ['[data-mycity]', '길 정하기', '성에서 주인을 섬기거나(사관), 의병 500을 모아 스스로 일어선다(거병).'] ]
};
class FirstSteps {
  static cur(){ const s = G && G.fs; return s && FS[s.r] && s.r===G.role ? FS[s.r][s.i] || null : null; }
  static on(){ return !SIM && !!FirstSteps.cur(); }
  static start(){
    const r = G.role; META.tut = META.tut || {}; if (SIM || !FS[r] || META.tut[r]) return;
    META.tut[r] = 1; saveMeta(); track('first_steps', { role:r }); G.fs = { r, i:0 }; save(); render();
  }
  static stop(){ if (!G || !G.fs) return; track('first_steps_end', { step:G.fs.i }); G.fs = null; save(); render(); }
  /** 위쪽 상태창 바로 아래 한 줄 */
  static bar(){
    const c = FirstSteps.on() && G.phase==='act' ? FirstSteps.cur() : null; if (!c) return '';
    return `<div class="fsbar" role="status"><span class="fsn">첫걸음 ${G.fs.i + 1}/${FS[G.fs.r].length}</span><span class="grow"><b>${c[1]}</b><small>${c[2]}</small></span><button id="fsX" aria-label="첫걸음 안내 그만 보기">그만</button></div>`;
  }
  /** 화면을 그린 뒤: 눌러야 할 단추를 빛나게. 다른 화면에 있으면 지도 단추를 */
  static paint(){
    if (!FirstSteps.on() || G.phase!=='act') return;
    const x = document.getElementById('fsX'); if (x) x.onclick = FirstSteps.stop;
    const ok = [...$app.querySelectorAll(FirstSteps.cur()[0])].filter(e => e.offsetParent && !e.disabled);
    if (ok.length) ok.forEach(e => e.classList.add('fs-hl'));
    else { const m = $app.querySelector('[data-view="map"]'); if (m && G.view!=='map') m.classList.add('fs-hl'); else FirstSteps.miss(); }
  }
  /** 창만 열리고 화면을 다시 그리지 않는 단추(지침·회의)도 안내가 바로 넘어가게 */
  static refresh(){
    $app.querySelectorAll('.fs-hl').forEach(e => e.classList.remove('fs-hl'));
    const b = $app.querySelector('.fsbar'); if (b) b.outerHTML = FirstSteps.bar(); FirstSteps.paint();
  }
  /** 지금 누를 수 없는 단추(금·행동력 부족, 신하 없음)면 그 걸음은 건너뛴다. 행동력이 없으면 '다음 달'까지 */
  static miss(){ G.fs.i++; if (!FirstSteps.cur()) G.fs = null; setTimeout(render, 0); }
  static tap(e){
    if (!FirstSteps.on() || G.phase!=='act' || !e.target.closest || !e.target.closest('#app,.app')) return;
    const c = FirstSteps.cur(), b = e.target.closest(c[0]); if (!b || b.disabled) return;
    G.fs.i++; if (!FirstSteps.cur()){ G.fs = null; track('first_steps_done', {}); }
    setTimeout(FirstSteps.refresh, 0);
  }
}
if (!SIM) document.addEventListener('click', FirstSteps.tap, true);
