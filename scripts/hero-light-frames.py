# Usage: python scripts/hero-light-frames.py
# Lighter copies of the hero sequences, from public/images/hero/{frames,swipe}:
# - {frames,swipe}-m (phones): cropped to CROP (nothing is drawn left of it in any
#   frame), scaled to about what a phone draws at 2x, and only every STEP-th frame
#   plus the last one of each sequence (where the first one meets the swipe);
# - {frames,swipe}-l (slow connections): every frame at full size, as AVIF.
# Keep CROP's left edge and STEP in sync with PHONE_SET in
# src/components/hero/hero-scene.ts, and bump FRAMES_VERSION in geometry.ts
# whenever any frame changes (they are cached for a year).
# Needs: pip install pillow (11.3 or later, for AVIF)
import glob
import os
import shutil
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

CROP = (690, 0, 1920, 1080)
SIZE = (861, 756)
STEP = 2
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'images', 'hero')


def phone(src, out):
    im = Image.open(src).convert('RGBA')
    left = im.getchannel('A').getbbox()[0]
    assert left >= CROP[0], f'{src}: content at column {left}, left of the crop'
    im.crop(CROP).resize(SIZE, Image.LANCZOS).save(out, 'WEBP', quality=70, alpha_quality=80, method=6)


def light(src, out):
    Image.open(src).convert('RGBA').save(out, 'AVIF', quality=55, speed=5, max_threads=1)


def build(pool, name, suffix, ext, encode, step):
    src = sorted(glob.glob(os.path.join(ROOT, name, '*.webp')))
    kept = [f for i, f in enumerate(src) if i % step == 0 or i == len(src) - 1]
    folder = os.path.join(ROOT, name + suffix)
    shutil.rmtree(folder, ignore_errors=True)
    os.makedirs(folder)
    outs = [os.path.join(folder, os.path.splitext(os.path.basename(f))[0] + ext) for f in kept]
    list(pool.map(encode, kept, outs))  # list(): raises what a worker raised
    print(f'{name}{suffix}: {len(outs)} frames, {sum(map(os.path.getsize, outs)) / 1024:.0f} KB')


if __name__ == '__main__':
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 2)) as pool:
        for name in ('frames', 'swipe'):
            build(pool, name, '-m', '.webp', phone, STEP)
            build(pool, name, '-l', '.avif', light, 1)
