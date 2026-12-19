# Usage: python scripts/hero-swipe-frames.py "assets/frames 2" public/images/hero/swipe
# Puts the "Kaleina desliza el celular" render (assets/frames 2, a closer
# framing and a slightly different grade) into the hero sequence's own frame,
# so its first frame lands on the last one of the first sequence:
# - geometry: affine fitted with OpenCV's ECC on kaleina-cae-000 against
#   kaleina-105 (scale ~0.913 x 0.931, offset ~(183, 103) px);
# - colour: 3x3 matrix + offset fitted on the pixels both frames cover.
# Needs: pip install opencv-python-headless pillow numpy
import sys, glob, os
import numpy as np
import cv2
from PIL import Image

# Maps hero-frame coordinates to source coordinates (cv2 WARP_INVERSE_MAP).
WARP = np.array([[1.095474, 0.000573, -200.494247], [-0.002473, 1.074254, -110.704529]], np.float32)
# Rows: R, G, B, 1 -> output R, G, B (values in 0..1).
COLOR = np.array([[1.022704, 0.125356, -0.052077], [0.043162, 0.820807, 0.090356], [-0.016591, 0.079987, 1.005721], [-0.025472, -0.028708, -0.017770]], np.float32)

src, out = sys.argv[1], sys.argv[2]
for i, f in enumerate(sorted(glob.glob(os.path.join(src, 'kaleina-cae-*.webp')))):
    im = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
    a = im[..., 3:4]
    rgb = np.clip(np.concatenate([im[..., :3], np.ones_like(a)], -1) @ COLOR, 0, 1)
    pm = np.concatenate([rgb * a, a], -1)
    w = cv2.warpAffine(pm, WARP, (1920, 1080), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP,
                       borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    alpha = np.clip(w[..., 3:4], 0, 1)
    col = np.where(alpha > 1e-4, w[..., :3] / np.maximum(alpha, 1e-4), 0)
    px = (np.clip(np.concatenate([col, alpha], -1), 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(px, 'RGBA').save(os.path.join(out, f'swipe-{i:03d}.webp'), 'WEBP', quality=80, method=6)
