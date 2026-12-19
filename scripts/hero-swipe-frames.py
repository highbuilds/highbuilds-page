# Usage: python scripts/hero-swipe-frames.py "assets/frames 2" public/images/hero/swipe
# Puts the "Kaleina desliza el celular" render (assets/frames 2, a closer
# framing) into the hero sequence's own frame: scale 0.915, offset (180, 116)
# px, fitted on the alpha of kaleina-cae-000 against kaleina-105.
import sys, glob, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
S, DX, DY = 0.915, 180, 116
for i, f in enumerate(sorted(glob.glob(os.path.join(src, 'kaleina-cae-*.webp')))):
    im = Image.open(f).convert('RGBA')
    w, h = round(im.width * S), round(im.height * S)
    im = im.resize((w, h), Image.LANCZOS)
    c = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0))
    c.alpha_composite(im.crop((0, 0, min(w, 1920 - DX), min(h, 1080 - DY))), (DX, DY))
    c.save(os.path.join(out, f'swipe-{i:03d}.webp'), 'WEBP', quality=80, method=6)
