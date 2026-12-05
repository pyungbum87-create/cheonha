"""Real-ESRGAN(ncnn, CPU) 업스케일. 사용: python3 esr.py 입력 출력 [--model realesrgan-x4plus|realesrgan-x4plus-anime|realesr-animevideov3-x2] [--out 2] [--tile 128] [--wrap]
--wrap: 이음새 없는 바닥 무늬용(가장자리를 반대편 무늬로 24px 덧대 키운 뒤 가운데만 잘라 이음새 유지). 알파는 LANCZOS로 따로 키움."""
import sys, argparse, numpy as np, ncnn
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument("inp"); ap.add_argument("out")
ap.add_argument("--model", default="realesrgan-x4plus"); ap.add_argument("--out_scale", "--out", type=float, default=2)
ap.add_argument("--tile", type=int, default=128); ap.add_argument("--wrap", action="store_true"); ap.add_argument("--models", default="/tmp/esr/models")
a = ap.parse_args()
net = ncnn.Net(); net.opt.use_vulkan_compute = False; net.opt.num_threads = 2
net.load_param(f"{a.models}/{a.model}.param"); net.load_model(f"{a.models}/{a.model}.bin")
S = 2 if a.model.endswith("x2") else 3 if a.model.endswith("x3") else 4
def run(rgb):  # HxWx3 uint8 -> (H*S)x(W*S)x3 uint8, 타일로 나눠 처리
    H, W = rgb.shape[:2]; P = 10; T = a.tile; out = np.zeros((H * S, W * S, 3), np.float32)
    for y0 in range(0, H, T):
        for x0 in range(0, W, T):
            y1, x1 = min(H, y0 + T), min(W, x0 + T); ya, xa, yb, xb = max(0, y0 - P), max(0, x0 - P), min(H, y1 + P), min(W, x1 + P)
            t = np.ascontiguousarray(rgb[ya:yb, xa:xb].astype(np.float32).transpose(2, 0, 1) / 255.0)
            ex = net.create_extractor(); ex.input("data", ncnn.Mat(t)); _, o = ex.extract("output"); o = np.array(o).transpose(1, 2, 0)
            out[y0 * S:y1 * S, x0 * S:x1 * S] = o[(y0 - ya) * S:(y0 - ya + y1 - y0) * S, (x0 - xa) * S:(x0 - xa + x1 - x0) * S]
    return np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)
im = Image.open(a.inp); has_a = im.mode in ("RGBA", "LA") or "transparency" in im.info; im = im.convert("RGBA"); w, h = im.size
rgba = np.array(im); rgb = rgba[..., :3]
if a.wrap: M = 24; big = run(np.pad(rgb, ((M, M), (M, M), (0, 0)), mode="wrap"))[M * S:(M + h) * S, M * S:(M + w) * S]
else:
    if has_a:  # 투명 가장자리 색 번짐 방지: 투명 부분을 가까운 색으로 채움(간단히 평균색)
        m = rgba[..., 3] > 8; bgc = rgb[m].mean(0) if m.any() else np.zeros(3); rgb = np.where(m[..., None], rgb, bgc).astype(np.uint8)
    big = run(rgb)
def match(big, src, bm_=None, sm_=None):  # 색 맞춤: 업스케일 뒤 채널별 평균·퍼짐을 원본에 맞춤(Real-ESRGAN은 색이 살짝 진해짐). 투명 그림은 보이는 부분만 비교
    b = big.astype(np.float32); s = src.astype(np.float32)
    for ch in range(3):
        bv = b[..., ch][bm_] if bm_ is not None else b[..., ch]; sv = s[..., ch][sm_] if sm_ is not None else s[..., ch]
        b[..., ch] = (b[..., ch] - bv.mean()) * ((sv.std() + 1e-3) / (bv.std() + 1e-3)) + sv.mean()
    return np.clip(b, 0, 255).astype(np.uint8)
if has_a:
    am = rgba[..., 3] > 8; bam = np.array(Image.fromarray(rgba[..., 3]).resize((big.shape[1], big.shape[0]), Image.NEAREST)) > 8
    big = match(big, rgba[..., :3], bam, am) if am.any() else big
else: big = match(big, rgba[..., :3])
out = Image.fromarray(big).resize((round(w * a.out_scale), round(h * a.out_scale)), Image.LANCZOS)
if has_a: out.putalpha(Image.fromarray(rgba[..., 3]).resize(out.size, Image.LANCZOS))
out.save(a.out, quality=90) if a.out.endswith((".webp", ".jpg")) else out.save(a.out); print(a.out, out.size)
