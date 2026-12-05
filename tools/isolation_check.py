#!/usr/bin/env python3
"""게임 분리 검사 (2026-12-01).

이 저장소의 게임은 모두 같은 주소(pyungbum87-create.github.io)라 브라우저 저장 공간·오프라인 캐시를
함께 쓴다. 한 게임을 고쳤는데 다른 게임이 바뀌지 않도록 아래를 검사한다.

  1. 모든 폴더가 tools/games.json 장부의 게임(단위) 하나에만 속하는가
  2. 저장 이름(localStorage·IndexedDB)이 자기 게임 앞말로 시작하는가, 다른 게임 앞말과 겹치지 않는가
  3. 전체 삭제(localStorage.clear)나 앞말 없이 훑어 지우기가 없는가
  4. 오프라인 장치(sw.js)가 자기 캐시만 지우는가, 맨 위 sw.js가 다른 게임 주소를 가로채지 않는가
  5. 다른 게임 폴더의 파일을 불러 쓰지 않는가(../ 로 자기 폴더 밖, /cheonha/<다른 폴더>/)
  6. 앱 설치 정보(manifest)의 범위가 자기 폴더인가
  7. (--staged) 한 번의 저장(커밋)이 게임 두 개 이상을 함께 바꾸지 않는가

사용법 (저장소 맨 위에서):
  python3 tools/isolation_check.py            # 전체 검사
  python3 tools/isolation_check.py --staged   # 커밋 직전 검사(.githooks/pre-commit 이 자동 실행)
  일부러 여러 게임을 함께 고칠 때만: MULTI_GAME_OK="사유" git commit ...
"""
import json, os, re, subprocess, sys

ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip() or '.'
os.chdir(ROOT)
REG = json.load(open('tools/games.json', encoding='utf8'))
UNITS = REG['units']
SHARED = REG['_공용']
CODE_EXT = re.compile(r'\.(html?|js|mjs)$')
B64 = re.compile(r'[A-Za-z0-9+/=]{300,}')
errors, warns = [], []


def git_files(staged=False):
    if staged:
        out = subprocess.run(['git', '-c', 'core.quotepath=false', 'diff', '--cached', '--name-only', '--diff-filter=ACMRD'], capture_output=True, text=True).stdout
    else:
        out = subprocess.run(['git', '-c', 'core.quotepath=false', 'ls-files'], capture_output=True, text=True).stdout
    return [f for f in out.split('\n') if f]


def unit_of(path):
    """파일 경로 → 게임 이름. 공용이면 '공용', 장부에 없으면 None."""
    if any(path == s or (s.endswith('/') and path.startswith(s)) for s in SHARED):
        return '공용'
    best, blen = None, -1
    for u, d in UNITS.items():
        for p in d['paths']:
            if p == '@root-files':
                if '/' not in path and blen < 0:
                    best, blen = u, 0
            elif path.startswith(p) and len(p) > blen:
                best, blen = u, len(p)
    return best


def read(f):
    try:
        if os.path.getsize(f) > 40_000_000:
            return ''
        return B64.sub('B64', open(f, encoding='utf8', errors='ignore').read())
    except OSError:
        return ''


def check_registry():
    allp = {}
    for u, d in UNITS.items():
        for p in d['storage']:  # IndexedDB 이름은 저장 이름과 다른 공간이라 따로 본다
            for u2, d2 in UNITS.items():
                if u2 == u:
                    continue
                for q in d2['storage']:
                    if p.startswith(q) or q.startswith(p):
                        errors.append(f'[장부] {u}의 저장 앞말 "{p}"와 {u2}의 "{q}"가 겹칩니다. 한쪽 게임의 초기화가 다른 게임 저장을 지울 수 있습니다.')
        for c in d['caches']:
            for u2, d2 in UNITS.items():
                if u2 != u and any(c.startswith(q) or q.startswith(c) for q in d2['caches']):
                    errors.append(f'[장부] {u}의 캐시 앞말 "{c}"가 {u2}와 겹칩니다.')
        for p in d['paths']:
            if p in allp:
                errors.append(f'[장부] 폴더 {p}가 {allp[p]}와 {u} 두 곳에 적혀 있습니다.')
            allp[p] = u


KEY_CALL = re.compile(r'(localStorage|sessionStorage)\s*\.\s*(getItem|setItem|removeItem)\(\s*([\'"`])([^\'"`$]+)')
SCAN = re.compile(r'Object\.keys\(\s*localStorage\s*\)|for\s*\(\s*(?:const|let|var)\s+\w+\s+in\s+localStorage|localStorage\.key\(')


def check_files(files):
    tops = set()
    for f in files:
        u = unit_of(f)
        if u is None:
            errors.append(f'[장부] {f} 가 어느 게임에도 속하지 않습니다. tools/games.json 에 폴더를 추가하세요.')
            continue
        tops.add(u)
        if u == '공용' or not CODE_EXT.search(f) or not os.path.exists(f):
            if f.endswith(('.webmanifest', 'manifest.json')) and os.path.exists(f) and u not in ('공용', 'cheonha'):
                check_manifest(f, u)
            continue
        s = read(f)
        d = UNITS[u]
        own = tuple(d['storage'])
        legacy = tuple(d.get('legacy_read', []))
        for m in KEY_CALL.finditer(s):
            op, key = m.group(2), m.group(4)
            if key.startswith(own):
                continue
            if op in ('getItem', 'removeItem') and legacy and key.startswith(legacy):
                continue
            errors.append(f'[저장] {f}: 저장 이름 "{key}"가 {u}의 앞말 {list(own)}로 시작하지 않습니다.')
        for m in re.finditer(r'(localStorage|sessionStorage)\.clear\(\)', s):
            errors.append(f'[저장] {f}: {m.group(0)} 는 같은 주소의 모든 게임 저장을 지웁니다. 자기 앞말 저장만 지우세요.')
        for m in SCAN.finditer(s):
            near = s[m.start():m.end() + 300]
            if not any(p in near for p in own):
                errors.append(f'[저장] {f}: 저장 목록을 훑는 코드 근처에 자기 앞말 {list(own)} 확인이 없습니다 → 다른 게임 저장을 건드릴 수 있음.')
        for m in re.finditer(r'indexedDB\.(open|deleteDatabase)\(\s*[\'"`]([^\'"`]+)', s):
            if m.group(2) not in d.get('idb', []) and not m.group(2).startswith(own):
                errors.append(f'[저장] {f}: IndexedDB 이름 "{m.group(2)}"가 장부(idb)에 없습니다.')
        check_refs(f, u, s)
        if f.endswith('sw.js'):
            check_sw(f, u, s)
    return tops


REF = re.compile(r'''(?:src|href|import|from|fetch\(|register\(|url\()\s*=?\s*['"(]?\s*['"]([^'"\s]+)['"]''')


def check_refs(f, u, s):
    base = os.path.dirname(f)
    for m in REF.finditer(s):
        ref = m.group(1)
        if re.match(r'^(https?:|data:|blob:|#|mailto:|javascript:)', ref):
            continue
        if ref.startswith('/cheonha/'):
            target = ref[len('/cheonha/'):]
        elif ref.startswith('../'):
            target = os.path.normpath(os.path.join(base, ref.split('?')[0]))
        else:
            continue
        tu = unit_of(target if '/' in target or '.' in target else target + '/')
        if tu not in (u, '공용', None) or target.startswith('..'):
            errors.append(f'[참조] {f}: "{ref}" 는 다른 게임({tu}) 파일입니다. 필요한 파일은 자기 폴더에 복사해 쓰세요.')


def check_sw(f, u, s):
    own = tuple(UNITS[u]['caches'])
    for m in re.finditer(r'CACHE\s*=\s*[\'"]([^\'"]+)', s):
        if not m.group(1).startswith(own):
            errors.append(f'[오프라인] {f}: 캐시 이름 "{m.group(1)}"가 {u} 장부 앞말 {list(own)}로 시작하지 않습니다.')
    for m in re.finditer(r'caches\.delete\(', s):
        ctx = s[max(0, m.start() - 400):m.start()]
        if not any(p in ctx for p in own) and 'CACHE' not in ctx:
            errors.append(f'[오프라인] {f}: 캐시를 지우는 코드가 자기 앞말 확인 없이 지웁니다.')
    if f == 'sw.js':
        m = re.search(r'const OWN=/(.+)/;', s)
        if not m:
            errors.append('[오프라인] 맨 위 sw.js 에 OWN 범위 규칙이 없습니다.')
        else:
            rx = re.compile(m.group(1).replace('\\/', '/'))
            for d in UNITS:
                for p in UNITS[d]['paths']:
                    if d == 'cheonha' or p == '@root-files' or p.startswith('dev/'):
                        continue
                    for t in (p.rstrip('/'), p, p + 'index.html'):
                        if rx.match(t):
                            errors.append(f'[오프라인] 맨 위 sw.js 가 다른 게임 주소 "{t}"를 가로챕니다(오프라인에서 천하등용이 대신 뜸).')


def check_manifest(f, u):
    s = open(f, encoding='utf8', errors='ignore').read()
    for k in ('scope', 'start_url'):
        m = re.search(r'"%s"\s*:\s*"([^"]*)"' % k, s)
        if m and (m.group(1).startswith('/') or m.group(1).startswith('..')):
            errors.append(f'[설치] {f}: {k}="{m.group(1)}" 는 자기 폴더 밖입니다. "./" 를 쓰세요.')


def main():
    staged = '--staged' in sys.argv
    check_registry()
    files = git_files(staged)
    tops = check_files([f for f in files if os.path.exists(f)] if not staged else files)
    if staged:
        games = sorted(t for t in tops if t not in ('공용', None))
        if len(games) > 1:
            why = os.environ.get('MULTI_GAME_OK', '').strip()
            if why:
                warns.append(f'[커밋] 게임 {len(games)}개를 함께 바꿉니다({", ".join(games)}). 사유: {why}')
            else:
                errors.append(f'[커밋] 한 번에 게임 {len(games)}개를 바꾸려 합니다: {", ".join(games)}. '
                              f'게임마다 따로 커밋하세요. 일부러 함께 고치는 경우만 MULTI_GAME_OK="사유" 를 붙입니다.')
    for w in warns:
        print('⚠️ ', w)
    if errors:
        print(f'❌ 게임 분리 검사 실패 {len(errors)}건')
        for e in errors[:60]:
            print('  -', e)
        sys.exit(1)
    print(f'✅ 게임 분리 검사 통과 ({"커밋할 파일 " + str(len(files)) + "개" if staged else "전체 " + str(len(UNITS)) + "개 게임"})')


if __name__ == '__main__':
    main()
