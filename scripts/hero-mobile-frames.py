# Usage: python scripts/hero-mobile-frames.py
# Phone set of the hero sequences: public/images/hero/{frames,swipe} ->
# {frames,swipe}-m. Each frame is cropped to CROP (nothing is drawn left of it in
# any frame) and scaled to SIZE, about what a phone draws at 2x, and only every
# STEP-th frame is kept, plus the last one of each sequence (the first sequence's
# last frame meets the swipe's first).
# Keep CROP's left edge and STEP in sync with PHONE_SET in src/components/hero/hero-scene.ts,
# and bump FRAMES_VERSION in geometry.ts whenever any frame changes (they are cached for a year).
# Needs: pip install pillow
import glob
import os
import shutil
from PIL import Image

CROP = (690, 0, 1920, 1080)
SIZE = (861, 756)
STEP = 2
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'images', 'hero')

for name in ('frames', 'swipe'):
    src = sorted(glob.glob(os.path.join(ROOT, name, '*.webp')))
    out = os.path.join(ROOT, f'{name}-m')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    total = 0
    kept = [f for i, f in enumerate(src) if i % STEP == 0 or i == len(src) - 1]
    for f in kept:
        im = Image.open(f).convert('RGBA')
        left = im.getchannel('A').getbbox()[0]
        assert left >= CROP[0], f'{f}: content at column {left}, left of the crop'
        path = os.path.join(out, os.path.basename(f))
        im.crop(CROP).resize(SIZE, Image.LANCZOS).save(path, 'WEBP', quality=70, alpha_quality=80, method=6)
        total += os.path.getsize(path)
    print(f'{name}: {len(kept)} frames, {total / 1024:.0f} KB')
