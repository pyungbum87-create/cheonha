#!/usr/bin/env python3
"""Claude Code 훅 (.claude/settings.json 에서 부름).
파일을 고친 직후(PostToolUse) 그 파일이 속한 게임만 분리·객체지향 검사를 돌려,
어긋나면 Claude 에게 바로 알려 고치게 한다(종료 코드 2 = Claude 에게 전달)."""
import json, os, subprocess, sys
sys.dont_write_bytecode = True
try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)
path = (data.get('tool_input') or {}).get('file_path') or ''
root = os.environ.get('CLAUDE_PROJECT_DIR') or os.getcwd()
if not path.startswith(root) or not path.endswith(('.js', '.html', '.htm', '.mjs', 'games.json')):
    sys.exit(0)
rel = os.path.relpath(path, root)
sys.path.insert(0, os.path.join(root, 'tools'))
os.chdir(root)
from isolation_check import unit_of  # noqa: E402
unit = unit_of(rel)
if unit in (None, '공용') and not rel.endswith('games.json'):
    sys.exit(0)
out = []
iso = subprocess.run([sys.executable, 'tools/isolation_check.py'], capture_output=True, text=True)
if iso.returncode:
    out.append(iso.stdout)
if unit not in (None, '공용'):
    oop = subprocess.run([sys.executable, 'tools/oop_check.py', unit], capture_output=True, text=True)
    if oop.returncode:
        out.append(oop.stdout)
if out:
    sys.stderr.write(f'[베파 검사] {rel} 수정 후 검사에서 문제가 나왔습니다. 고친 뒤 계속하세요.\n' + '\n'.join(out))
    sys.exit(2)
sys.exit(0)
