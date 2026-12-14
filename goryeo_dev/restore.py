# 압축을 푼 폴더에서: python3 restore.py /home/claude  → 원래 폴더 구조로 복원
import json, os, shutil, sys
dst = sys.argv[1] if len(sys.argv) > 1 else 'restored'
here = os.path.dirname(os.path.abspath(__file__))
shutil.copytree(os.path.join(here, 'src'), dst, dirs_exist_ok=True)
for rel, a in json.load(open(os.path.join(here, 'manifest.json'))).items():
    p = os.path.join(dst, rel); os.makedirs(os.path.dirname(p), exist_ok=True); shutil.copy(os.path.join(here, a), p)
print('복원 완료:', dst)
