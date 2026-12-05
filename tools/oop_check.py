#!/usr/bin/env python3
"""객체지향 설계 검사 (SOLID + 캡슐화·상속·다형성·추상화) — 2026-12-01.

베파 스킬 5-1절 기준을 코드에서 셀 수 있는 신호로 바꿔 검사한다.

  type_branches  종류별 분기  if (x.kind === 'deer') …        → 다형성·개방-폐쇄 위반 신호
  monkey_patches 함수 덮어쓰기 const _f = f; f = function(){…} → 개방-폐쇄·단일 책임 위반 신호
  outside_writes 남의 체력 직접 수정  enemy.hp -= 10 (this. 아님) → 캡슐화 위반 신호
  platform_calls 위챗·더우인(wx./tt.) 직접 호출, platform/adapter 파일 밖 → 의존 역전 위반 신호
  classes        클래스 수 (추상화·상속 사용 여부, 참고용)

기존 게임은 "빚 늘리지 않기(래칫)": tools/oop_baseline.json 의 숫자보다 늘면 실패, 줄면 칭찬 후 기준 낮추기 안내.
새 게임(기준에 없음)은 엄격 기준: type_branches ≤ 10, monkey_patches 0, outside_writes 0, platform_calls 0,
코드 300줄 이상이면 클래스 1개 이상.

사용법 (저장소 맨 위에서):
  python3 tools/oop_check.py                 # 전체 게임 보고
  python3 tools/oop_check.py garden3d        # 한 게임
  python3 tools/oop_check.py --staged        # 커밋하는 게임만 (pre-commit 이 자동 실행)
  python3 tools/oop_check.py --lower garden3d   # 정리해서 줄어든 숫자로 기준 낮추기(늘리기는 불가)
"""
import json, os, re, subprocess, sys

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip() or '.'
os.chdir(ROOT)
sys.dont_write_bytecode = True
sys.path.insert(0, 'tools')
from isolation_check import unit_of, UNITS  # noqa: E402

BASE_F = 'tools/oop_baseline.json'
B64 = re.compile(r'[A-Za-z0-9+/=]{300,}')
SKIP = re.compile(r'(^|/)(ref|lab|node_modules|vendor|lib)/|\.min\.js$|three(\.module)?\.js$')
ADAPTER = re.compile(r'platform|adapter|bridge', re.I)
METRICS = {
    'type_branches': re.compile(r'''(?:\.(?:kind|type)|\b(?:kind|type|k))\s*[!=]==?\s*['"][\w가-힣-]+['"]'''),
    'monkey_patches': re.compile(r'(?:const|let|var)\s+(_\w+)\s*=\s*([\w.]+)\s*;\s*\2\s*=\s*function|[\w.$]+\s*=\s*\(\s*\w+\s*=>\s*function'),
    'outside_writes': re.compile(r'(?<!this)(?<![\w$])(?!this\b)[A-Za-z_$][\w$]*(?:\[[^\]]+\])?\.(?:hp|health)\s*(?:-=|\+=|=(?!=))'),
    'platform_calls': re.compile(r'(?<![\w.$])(?:wx|tt|qq|swan)\.[a-zA-Z]+\('),
}
STRICT = {'type_branches': 10, 'monkey_patches': 0, 'outside_writes': 0, 'platform_calls': 0}


def code_files(unit):
    files = subprocess.run(['git', '-c', 'core.quotepath=false', 'ls-files'], capture_output=True, text=True).stdout.split('\n')
    return [f for f in files if f and re.search(r'\.(html?|js|mjs)$', f) and unit_of(f) == unit and not SKIP.search(f)
            and os.path.exists(f) and os.path.getsize(f) < 40_000_000 and not f.endswith('sw.js')]


def measure(unit):
    r = {k: 0 for k in METRICS}
    r['classes'] = 0
    lines = 0
    for f in code_files(unit):
        s = B64.sub('B64', open(f, encoding='utf8', errors='ignore').read())
        if f.endswith(('.html', '.htm')):
            s = '\n'.join(re.findall(r'<script[^>]*>(.*?)</script>', s, re.S))
        lines += s.count('\n')
        for k, rx in METRICS.items():
            if k == 'platform_calls' and ADAPTER.search(f):
                continue
            r[k] += len(rx.findall(s))
        r['classes'] += len(re.findall(r'\bclass\s+[A-Z]\w*', s))
    r['lines'] = lines
    return r


def staged_units():
    out = subprocess.run(['git', '-c', 'core.quotepath=false', 'diff', '--cached', '--name-only', '--diff-filter=ACMR'], capture_output=True, text=True).stdout
    return sorted({unit_of(f) for f in out.split('\n') if f and re.search(r'\.(html?|js|mjs)$', f)} - {None, '공용'})


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    base = json.load(open(BASE_F, encoding='utf8')) if os.path.exists(BASE_F) else {}
    if '--lower' in sys.argv:
        for u in args:
            cur = measure(u)
            old = base.get(u)
            if old and any(cur[k] > old[k] for k in METRICS):
                print(f'❌ {u}: 기준보다 늘어난 항목이 있어 낮출 수 없습니다.')
                sys.exit(1)
            base[u] = {k: cur[k] for k in METRICS}
            print(f'✅ {u} 기준 갱신: {base[u]}')
        json.dump(base, open(BASE_F, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        return
    if '--init' in sys.argv:  # 처음 한 번: 현재 게임 전부를 기준으로 기록
        for u in UNITS:
            m = measure(u)
            base[u] = {k: m[k] for k in METRICS}
        json.dump(base, open(BASE_F, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print('기준 기록 완료', len(base))
        return
    units = staged_units() if '--staged' in sys.argv else (args or list(UNITS))
    fails, report = [], []
    for u in units:
        m = measure(u)
        if u in base:
            b = base[u]
            worse = {k: (b[k], m[k]) for k in METRICS if m[k] > b[k]}
            better = {k: (b[k], m[k]) for k in METRICS if m[k] < b[k]}
            line = f'{u:14} ' + ' '.join(f'{k}={m[k]}' for k in METRICS) + f' classes={m["classes"]}'
            if worse:
                fails.append(f'{u}: 설계 빚이 늘었습니다 ' + ', '.join(f'{k} {a}→{c}' for k, (a, c) in worse.items()))
            if better:
                line += '  👍 줄어듦: ' + ', '.join(f'{k} {a}→{c}' for k, (a, c) in better.items()) + f' (python3 tools/oop_check.py --lower {u})'
            report.append(line)
        else:
            bad = {k: m[k] for k, lim in STRICT.items() if m[k] > lim}
            if m['lines'] >= 300 and m['classes'] == 0:
                bad['classes'] = '0 (클래스로 설계 필요)'
            report.append(f'{u:14} (새 게임·엄격 기준) ' + ' '.join(f'{k}={m[k]}' for k in METRICS) + f' classes={m["classes"]}')
            if bad:
                fails.append(f'{u}: 새 게임 기준 미달 {bad}')
    print('\n'.join(report))
    if fails:
        print('❌ 객체지향 설계 검사 실패')
        for f in fails:
            print('  -', f)
        print('  기준: 베파 스킬 5-1절. 종류별 분기 → 다형성, 덮어쓰기 → 새 클래스, 남의 hp 수정 → takeDamage(), wx/tt → platform 어댑터.')
        sys.exit(1)
    print('✅ 객체지향 설계 검사 통과' + (f' ({", ".join(units)})' if units else ' (검사할 게임 코드 없음)'))


if __name__ == '__main__':
    main()
