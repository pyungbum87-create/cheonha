#!/usr/bin/env python3
"""samguk/sw.js 캐시 버전을 게임 파일 내용으로 다시 매긴다. 파일이 바뀌면 버전이 바뀌어 폰이 새 그림을 받는다.
빌드 뒤(전투 build.py는 자동, 전략 index.html 복사 뒤엔 직접) 실행: python3 samguk_dev/stamp_sw.py"""
import hashlib, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "samguk")
h = hashlib.sha1()
for d, _, fs in sorted(os.walk(ROOT)):
    for f in sorted(fs):
        p = os.path.join(d, f)
        if f == "sw.js" or f.startswith("_"): continue
        h.update(os.path.relpath(p, ROOT).encode()); h.update(open(p, "rb").read())
v = "sgtd-" + h.hexdigest()[:10]
p = os.path.join(ROOT, "sw.js"); s = open(p, encoding="utf8").read()
s2 = re.sub(r"const CACHE = '[^']*';", f"const CACHE = '{v}';", s, count=1)
if s2 != s: open(p, "w", encoding="utf8").write(s2)
print("sw.js", v)
