#!/usr/bin/env python3
"""samguk/sw.js 캐시 버전을 게임 파일 내용으로 다시 매긴다. 파일마다 지문을 적어 두어 폰은 바뀐 파일만 새로 받는다.
빌드 뒤(전투 build.py는 자동, 전략 index.html 복사 뒤엔 직접) 실행: python3 samguk_dev/stamp_sw.py"""
import hashlib, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "samguk")
h = hashlib.sha1(); H = {}
for d, _, fs in sorted(os.walk(ROOT)):
    for f in sorted(fs):
        p = os.path.join(d, f)
        if f == "sw.js" or f.startswith("_"): continue
        rel, b = os.path.relpath(p, ROOT).replace(os.sep, "/"), open(p, "rb").read()
        h.update(rel.encode()); h.update(b)
        if not f.endswith((".html", ".webmanifest")): H[rel] = hashlib.sha1(b).hexdigest()[:8]
v = "sgtd-" + h.hexdigest()[:10]
p = os.path.join(ROOT, "sw.js"); s = open(p, encoding="utf8").read()
s2 = re.sub(r"const VER = '[^']*';", f"const VER = '{v}';", s, count=1)
s2 = re.sub(r"(?m)^const H = \{.*\};$", lambda m: "const H = " + json.dumps(H, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + ";", s2, count=1)
if s2 != s: open(p, "w", encoding="utf8").write(s2)
print("sw.js", v)
