# Usage: python scripts/hero-swipe-frames.py "assets/frames 2" public/images/hero/frames/kaleina-105.webp public/images/hero/swipe
# Puts the "Kaleina desliza el celular" render (assets/frames 2, a closer
# framing and a slightly different grade) into the hero sequence's own frame,
# so its first frame lands on the last one of the first sequence (kaleina-105)
# with no visible cut:
# - despill: the render was keyed off green and its soft edges keep a green
#   cast, a cyan fringe on the violet card; green is capped at max(red, blue);
# - geometry: homography fitted with OpenCV's ECC on kaleina-cae-000 against
#   kaleina-105 (closer framing: scale ~0.93);
# - colour: 3x3 matrix + offset fitted on interior pixels both frames cover;
# - seam: the pose is not identical to the pixel (hair, hands), so the first
#   SEAM frames are morphed onto kaleina-105 by a dense optical flow and
#   dissolved from it, both fading out: frame 0 is the hero's last frame and the
#   difference melts over SEAM frames instead of jumping.
# Needs: pip install opencv-python-headless pillow numpy
import sys, glob, os
import numpy as np
import cv2
from PIL import Image

SEAM = 10
W, H = 1920, 1080
# Starting guess (hero coords -> source coords), refined by ECC below.
H0 = np.array([[1.0787, -0.0010, -186.5], [-0.0048, 1.0656, -106.4], [-5.5e-6, -6e-7, 1]], np.float32)

src_dir, hero_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
load = lambda f: np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
gray = lambda x: cv2.cvtColor((np.clip(x[..., :3], 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255


def despill(x):
    x = x.copy()
    x[..., 1] = np.minimum(x[..., 1], np.maximum(x[..., 0], x[..., 2]))
    return x


def warp(x, M):
    a = x[..., 3:4]
    pm = cv2.warpPerspective(np.concatenate([x[..., :3] * a, a], -1), M, (W, H),
                             flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP,
                             borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    al = np.clip(pm[..., 3:4], 0, 1)
    return np.concatenate([np.clip(np.where(al > 1e-4, pm[..., :3] / np.maximum(al, 1e-4), 0), 0, 1), al], -1)


def grade(x, C):
    y = x.copy()
    y[..., :3] = np.clip(np.concatenate([x[..., :3], np.ones_like(x[..., :1])], -1) @ C, 0, 1)
    return y


hero = load(hero_path)
frames = sorted(glob.glob(os.path.join(src_dir, 'kaleina-cae-*.webp')))
first = despill(load(frames[0]))

# Fit geometry and colour, alternating (each sharpens the other).
M, C = H0, None
inner = cv2.erode((hero[..., 3] > .99).astype(np.uint8) * 255, np.ones((15, 15), np.uint8))
edges = np.abs(cv2.Laplacian(cv2.GaussianBlur(gray(hero), (0, 0), 1.5), cv2.CV_32F))
for _ in range(3):
    g = first if C is None else grade(first, C)
    _, M = cv2.findTransformECC(gray(hero), gray(g), M, cv2.MOTION_HOMOGRAPHY,
                                (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 500, 1e-8), inner, 5)
    w = warp(first, M)
    m = (hero[..., 3] > .99) & (w[..., 3] > .99)
    m &= edges < np.percentile(edges[m], 70)
    X = np.concatenate([w[..., :3][m], np.ones((m.sum(), 1), np.float32)], -1)
    C = np.linalg.lstsq(X, hero[..., :3][m], rcond=None)[0].astype(np.float32)

# Residual flow: for each hero pixel, where the same point sits in the fitted
# frame 0. Measured on both frames over the card's violet so the outline counts.
bg = np.array([0xb1, 0x9c, 0xf8], np.float32) / 255
over = lambda x: (np.clip(x[..., :3] * x[..., 3:] + bg * (1 - x[..., 3:]), 0, 1) * 255).astype(np.uint8)
f0 = grade(warp(first, M), C)
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
flow = dis.calc(cv2.cvtColor(over(hero), cv2.COLOR_RGB2GRAY), cv2.cvtColor(over(f0), cv2.COLOR_RGB2GRAY), None)
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))


def remap(x, k):
    a = x[..., 3:4]
    pm = cv2.remap(np.concatenate([x[..., :3] * a, a], -1), gx + flow[..., 0] * k, gy + flow[..., 1] * k,
                   cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    al = np.clip(pm[..., 3:4], 0, 1)
    return np.concatenate([np.where(al > 1e-4, pm[..., :3] / np.maximum(al, 1e-4), 0), al], -1)


hero_pm = np.concatenate([hero[..., :3] * hero[..., 3:], hero[..., 3:]], -1)
for i, f in enumerate(frames):
    x = grade(warp(despill(load(f)), M), C)
    if i < SEAM:
        t = i / SEAM
        t = t * t * (3 - 2 * t)  # smoothstep
        x = remap(x, 1 - t)
        pm = np.concatenate([x[..., :3] * x[..., 3:], x[..., 3:]], -1) * t + hero_pm * (1 - t)
        al = np.clip(pm[..., 3:4], 0, 1)
        x = np.concatenate([np.where(al > 1e-4, pm[..., :3] / np.maximum(al, 1e-4), 0), al], -1)
    px = (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(px, 'RGBA').save(os.path.join(out, f'swipe-{i:03d}.webp'), 'WEBP', quality=80, method=6)
print('homography', M.tolist())
print('colour', C.tolist())
