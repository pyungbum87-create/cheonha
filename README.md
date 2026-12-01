# cheonha
## 게임 분리 규칙 (2026-12-01) — 한 게임을 고쳐도 다른 게임이 바뀌지 않게
- **장부:** `tools/games.json`에 게임마다 폴더, 저장 이름 앞말, 오프라인 캐시 앞말을 적는다. 새 게임 폴더는 여기에 먼저 추가한다(없으면 커밋이 막힘).
- **한 커밋 = 한 게임.** 두 게임 이상을 한 번에 커밋하지 않는다. 일부러 함께 고칠 때만 `MULTI_GAME_OK="사유" git commit ...`.
- 다른 게임 폴더의 파일을 불러 쓰지 않는다(`../다른게임/`, `/cheonha/다른게임/` 금지). 필요하면 자기 폴더에 복사한다.
- 오프라인 장치(sw.js)는 자기 폴더 안에 두고, 자기 앞말 캐시만 지운다. 맨 위 `sw.js`(천하등용)는 맨 위 파일·art·audio·sd만 다룬다.
- town·town2·scene은 `dev/scene` 원본 하나로 함께 빌드하는 한 게임(장부 `town`)이다.
- **자동 검사(훅):** `.githooks/pre-commit`이 커밋 직전에 `tools/isolation_check.py --staged`(게임 분리)와 `tools/oop_check.py --staged`(객체지향 설계)를 돌린다. 실패하면 커밋이 멈춘다. 받은 뒤 한 번 켜기: `git config core.hooksPath .githooks`. Claude Code(터미널·데스크탑 Code 탭)에서는 `.claude/settings.json`이 자동으로 켜고, 파일을 고칠 때마다 그 게임을 검사한다.
- **객체지향 검사:** 기존 게임은 `tools/oop_baseline.json` 숫자보다 늘면 실패(빚 늘리지 않기). 정리해서 줄면 `python3 tools/oop_check.py --lower <게임>`으로 기준을 낮춘다. 장부에 기준이 없는 새 게임은 엄격 기준(종류별 분기 10 이하, 함수 덮어쓰기·남의 체력 직접 수정·wx/tt 직접 호출 0, 300줄 이상이면 클래스 사용).
- 2026-12-01 수정: 맨 위 sw.js가 다른 게임 19개 주소까지 붙잡아, 오프라인에서 `/cheonha/garden`처럼 `/` 없이 열면 천하등용이 뜨던 문제 → 천하등용 파일만 다루도록 범위를 좁힘(캐시 `cheonha-main-15`).

## 저장 공간 규칙 (2026-11-28)
이 저장소의 모든 게임은 같은 주소(pyungbum87-create.github.io)라서 **브라우저 저장 공간(localStorage·IndexedDB)을 함께 씁니다.**
- 저장 이름은 게임마다 고유한 앞말을 붙인다(예: `nanse5-`, `dr_`, `vegdef3d_`, `doomsday_`). 다른 게임과 같은 이름을 쓰지 않는다. 게임을 복사해 새 폴더를 만들면 저장 이름도 바꾼다.
- `localStorage.clear()` 금지. 초기화는 자기 앞말로 시작하는 저장만 지운다.
- 점검: `python3 nanse2/tools/storage_scan.py` (전체 삭제·훑어 지우기·이름 충돌 목록)
- 2026-11-28 수정: doomsday 초기화가 전체를 지우던 것 → `doomsday`로 시작하는 저장만 / garden3d가 garden과 같은 `vegdef_`를 쓰던 것 → `vegdef3d_`(처음 한 번 옮겨 담기) / town2가 town과 같은 `tt-photo-v2`를 쓰던 것 → `tt-photo-v2-town2`(처음 한 번 옮겨 담기)
