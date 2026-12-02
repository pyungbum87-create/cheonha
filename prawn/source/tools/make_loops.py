"""현장 녹음 mp3 → 게임용 OGG. 루프는 끝 X초를 처음에 교차 페이드로 겹쳐 끊김 없이 반복되게 만든다."""
import subprocess, sys, numpy as np
U = '/mnt/user-data/uploads/'
OUT = sys.argv[1]
def load(f, sr, ch):
    raw = subprocess.run(['ffmpeg','-v','error','-i',U+f,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()
def save(a, sr, ch, name, br, lufs):
    tmp = f'/tmp/aud/{name}.f32'; a.astype(np.float32).tofile(tmp)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac',str(ch),'-i',tmp,
        '-af',f'loudnorm=I={lufs}:TP=-2:LRA=11:linear=true','-ar',str(sr),'-c:a','libvorbis','-b:a',br,f'{OUT}/{name}.ogg'],check=True)
def loop(a, sr, start, length, xf):
    s, L, X = int(start*sr), int(length*sr), int(xf*sr)
    seg = a[s:s+L+X]
    body = seg[:L].copy()
    t = np.linspace(0, 1, X)[:, None]
    # 끝부분(L..L+X)을 처음(0..X)에 등전력 교차 페이드
    body[:X] = seg[L:L+X] * np.cos(t*np.pi/2) + seg[:X] * np.sin(t*np.pi/2)
    return body
def hp_fade(a, sr, fin=0.005, fout=0.15):
    n1, n2 = int(fin*sr), int(fout*sr); a = a.copy()
    a[:n1] *= np.linspace(0,1,n1)[:,None]; a[-n2:] *= np.linspace(1,0,n2)[:,None]; return a
SR = 44100
jobs = [
  # 파일, 이름, 채널, 시작, 길이, 교차, 비트레이트, 목표 음량
  ('9a582acc-870769_18412227-hq.mp3', 'amb_air',   1, 8.0, 36.0, 2.0, '64k', -20),
  ('76dddba4-452408_612689-hq.mp3',   'amb_crowd', 2, 1.0, 36.0, 2.5, '80k', -20),
  ('25636143-873136_16682330-hq.mp3', 'amb_ac',    1, 0.5, 14.0, 1.5, '48k', -24),
  ('27f33e3f-679146_6803900-hq.mp3',  'amb_pool',  2, 58.0, 36.0, 2.5, '72k', -22),
]
for f, name, ch, st, ln, xf, br, lufs in jobs:
    save(loop(load(f, SR, ch), SR, st, ln, xf), SR, ch, name, br, lufs)
a = load('63a47513-389987_6987210-hq.mp3', SR, 1)
save(hp_fade(a[:int(2.6*SR)], SR), SR, 1, 'catch_splash', '64k', -18)
