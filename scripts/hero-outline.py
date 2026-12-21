# Usage: python scripts/hero-outline.py public/images/hero/frames public/images/hero/swipe
# Cleans the cut of the hero's image sequences and draws a thin black outline
# around the figure, in place (run it once on fresh renders, not twice):
# - clean cut: frames 5-85 of the first render came with a half-opaque 1px
#   line along the bottom row and the left column (a keying artifact), seen as
#   a dark hairline across the card. An edge pixel can't be more opaque than
#   the one next to it inside the frame, so empty neighbours erase the line and
#   a figure that really leaves the frame keeps its edge;
# - outline: a black band RADIUS px wide behind the figure (anti-aliased, from
#   a distance transform of its alpha), so it reads the same on the lavender
#   card and on white. Where the figure is cut by the frame edge (the bottom)
#   there is no band: the figure continues beyond it.
# Needs: pip install opencv-python-headless pillow numpy
import sys, glob, os
import numpy as np
import cv2
from PIL import Image

RADIUS = 1.5
QUALITY = 84


def clean_edges(a):
    a = a.copy()
    a[-1] = np.minimum(a[-1], a[-2])
    a[0] = np.minimum(a[0], a[1])
    a[:, 0] = np.minimum(a[:, 0], a[:, 1])
    a[:, -1] = np.minimum(a[:, -1], a[:, -2])
    return a


SS = 4  # supersampling for the band's edge


def outline(path):
    im = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    rgb, a = im[..., :3], clean_edges(im[..., 3]) / 255
    # The band is the figure's own alpha grown by RADIUS px (a grey dilation
    # with a disc, done at SS times the size), so its outer edge keeps the
    # render's anti-aliasing. The first version thresholded the alpha at 0.5
    # and took a coarse distance transform: a stair-stepped edge that read as
    # pixelated around the figure.
    h, w = a.shape
    big = cv2.resize(a, (w * SS, h * SS), interpolation=cv2.INTER_LINEAR)
    r = int(round(RADIUS * SS))
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    o = cv2.resize(cv2.dilate(big, disc), (w, h), interpolation=cv2.INTER_AREA)
    o = np.clip(o, 0, 1)
    # figure over the black band
    out_a = a + o * (1 - a)
    out_rgb = np.where(out_a[..., None] > 1e-4, rgb * a[..., None] / np.maximum(out_a[..., None], 1e-4), 0)
    out = np.dstack([np.clip(out_rgb, 0, 255), np.clip(out_a * 255, 0, 255)]).round().astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(path, 'WEBP', quality=QUALITY, method=6, exact=False)


for folder in sys.argv[1:]:
    files = sorted(glob.glob(os.path.join(folder, '*.webp')))
    for f in files:
        outline(f)
    print(folder, len(files))
