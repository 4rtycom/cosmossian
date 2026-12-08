"""Roman's first images (NASA, released 7 December 2026) for the photo viewer and the nebula flights.

Downloads the published JPEGs from STScI, scales them to the sizes the page uses and writes:
  public/tex/roman/<key>.jpg      longest side 4096 (desktops)
  public/tex/roman/<key>_2k.jpg   longest side 2048 (shown first, and on phones)
  public/tex/roman/<key>_d.png    512-wide relief map, only for the two nebulae you can fly through
  public/tex/roman/stars.json     the brightest compact sources in those two, for the lights inside the cloud

The relief map has the same three channels as the ones in public/tex/neb/: red = how thick the glowing gas is,
green = dark dust (gas darker than its surroundings), blue = how crowded with stars it is. It is worked out from the
picture itself, so it is a model, not a measurement.

Run: python3 tools/data/roman_photos.py   (needs numpy, scipy, pillow; about 130 MB of downloads)
"""
import io, json, os, sys, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'tex', 'roman')

# key, source (largest published JPEG under ~35 MB), relief map?
SRC = [
    ('carina', 'https://stsci-opo.org/STScI-01M9127D0NP9VQR3GVYXKY7AYM.jpg', True),   # 6000 x 3731
    ('orion', 'https://stsci-opo.org/STScI-01M912197P56F57W76FA1F75HH.jpg', True),    # 6695 x 7000
    ('lmc', 'https://stsci-opo.org/STScI-01M912A0QA0JKBN3A99GAVHWZQ.jpg', False),     # 6000 x 3583
    ('mwcore', 'https://stsci-opo.org/STScI-01M91239P2E7R443PXVB8R7Y3H.jpg', False),  # 3617 x 4000
    ('fornaxa', 'https://stsci-opo.org/STScI-01M8Y2ZAZZD6E7TYB794ZE8H14.jpg', False), # 2000 x 1321
    ('abell3128', 'https://stsci-opo.org/STScI-01M8YEMK659BN4196TCBV7WECY.jpg', False),  # 2000 x 1355
]


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'cosmossian-build (github.com/4rtycom/cosmossian)'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return Image.open(io.BytesIO(r.read())).convert('RGB')


def fit(im, side):
    w, h = im.size
    k = min(1.0, side / max(w, h))
    return im if k >= 1 else im.resize((round(w * k), round(h * k)), Image.LANCZOS)


def norm(a, lo=2, hi=98):
    p0, p1 = np.percentile(a, [lo, hi])
    return np.clip((a - p0) / max(p1 - p0, 1e-6), 0, 1)


def relief(im):
    """512-wide map: R gas thickness, G dust, B star crowding (same meaning as public/tex/neb/*_d.png)."""
    w, h = im.size
    small = im.resize((512, max(1, round(512 * h / w))), Image.LANCZOS)
    a = np.asarray(small, dtype=np.float32) / 255.0
    L = 0.3 * a[..., 0] + 0.55 * a[..., 1] + 0.15 * a[..., 2]
    # stars: compact peaks above their close surroundings; take them out before judging the gas
    fine = L - ndimage.median_filter(L, size=5)
    pts = np.clip(fine, 0, None)
    gasL = np.minimum(L, ndimage.median_filter(L, size=5) + 0.02)
    gas = norm(ndimage.gaussian_filter(gasL, 9), 5, 99.5) ** 0.9
    # dust: gas darker than the gas around it, at the scale of lanes and globules
    dust = ndimage.gaussian_filter(np.clip(ndimage.gaussian_filter(gasL, 22) - ndimage.gaussian_filter(gasL, 4), 0, None), 3)
    dust = norm(dust, 55, 99.7) ** 1.3
    stars = norm(ndimage.gaussian_filter(pts, 18), 1, 99.5) ** 0.6
    # a soft rounded border, so the cloud thins out towards the edge of the picture like the others
    yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]
    ex, ey = (xx / (L.shape[1] - 1) - 0.5) * 2, (yy / (L.shape[0] - 1) - 0.5) * 2
    er = np.maximum(np.hypot(ex, ey) * 0.86, np.maximum(np.abs(ex), np.abs(ey)))
    edge = np.clip((1.0 - er) / 0.3, 0, 1) ** 1.5
    rgb = np.stack([gas * edge, dust * edge, stars * edge], -1)
    return Image.fromarray((rgb * 255 + 0.5).astype(np.uint8))


def brightest(im, n=4):
    """The n brightest compact sources, as [x, y, brightness] with x, y from 0 to 1 (y up, like the other entries)."""
    w, h = im.size
    small = im.resize((1024, max(1, round(1024 * h / w))), Image.LANCZOS)
    L = np.asarray(small.convert('L'), dtype=np.float32) / 255.0
    # a star is a sharp peak that is also bright in itself; ignore a 6% border where mosaics have seams
    pk = (ndimage.gaussian_filter(L, 2) - ndimage.gaussian_filter(L, 12)) * ndimage.gaussian_filter(L, 2)
    b = int(0.06 * min(L.shape))
    pk[:b] = 0; pk[-b:] = 0; pk[:, :b] = 0; pk[:, -b:] = 0
    loc = (pk == ndimage.maximum_filter(pk, size=61)) & (pk > 0)
    ys, xs = np.nonzero(loc)
    order = np.argsort(-pk[ys, xs])[:n]
    top = pk[ys[order[0]], xs[order[0]]] if len(order) else 1
    return [[round(xs[i] / L.shape[1], 3), round(1 - ys[i] / L.shape[0], 3), round(float(pk[ys[i], xs[i]] / top), 2)] for i in order]


def main():
    os.makedirs(OUT, exist_ok=True)
    stars = {}
    for key, url, deep in SRC:
        print('fetch', key, flush=True)
        im = fetch(url)
        print('  ', im.size, flush=True)
        fit(im, 4096).save(os.path.join(OUT, key + '.jpg'), quality=86, optimize=True, progressive=True)
        fit(im, 2048).save(os.path.join(OUT, key + '_2k.jpg'), quality=84, optimize=True, progressive=True)
        if deep:
            relief(im).save(os.path.join(OUT, key + '_d.png'), optimize=True)
            stars[key] = brightest(im)
    with open(os.path.join(OUT, 'stars.json'), 'w') as f:
        json.dump(stars, f)
    print(json.dumps(stars))


if __name__ == '__main__':
    sys.exit(main())
