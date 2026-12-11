#!/usr/bin/env python3
"""Cuts the Moon's colour map into tiles for the close-up view.

Source: NASA Scientific Visualization Studio, CGI Moon Kit (2019), "lroc_color_poles.tif": the Lunar Reconnaissance Orbiter's Wide
Angle Camera colour mosaic with the poles filled in, 27360 x 13680 pixels, 76 per degree (about 400 m), longitude -180 to 180,
equirectangular, 8-bit RGB (494 MB). Credit: NASA's Scientific Visualization Studio (Ernie Wright, Noah Petro).
  https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles.tif

Output: <out>/<level>/<row>/<col>.jpg, 360 x 360 pixels each, levels 1 to 5 (level 5: 64 x 32 tiles, 64 pixels per degree, the
map's own sharpness). Row 0 is the north, column 0 starts at 180 W, the same layout as the Moon's height tiles.

  python3 tools/tiles/moon_color.py lroc_color_poles.tif out_dir      (needs numpy, opencv-python-headless)
"""
import os, sys
import numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
T, TOP = 360, 5
os.environ.setdefault('OPENCV_IO_MAX_IMAGE_PIXELS', str(1 << 40))
img = cv2.imread(src, cv2.IMREAD_COLOR)
assert img is not None, 'could not read ' + src
print('source', img.shape, flush=True)
assert abs(img.shape[1] - 2 * img.shape[0]) <= 2, 'expected a 2:1 equirectangular map'
v = cv2.resize(img, (2 ** (TOP + 1) * T, 2 ** TOP * T), interpolation=cv2.INTER_AREA)
del img
n = 0
for k in range(TOP, 0, -1):
    rows, cols = 2 ** k, 2 ** (k + 1)
    assert v.shape[:2] == (rows * T, cols * T)
    for r in range(rows):
        d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
        for c in range(cols):
            cv2.imwrite(os.path.join(d, f'{c}.jpg'), v[r * T:(r + 1) * T, c * T:(c + 1) * T], [cv2.IMWRITE_JPEG_QUALITY, 88, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]); n += 1
    print('level', k, 'done', flush=True)
    v = cv2.resize(v, (v.shape[1] // 2, v.shape[0] // 2), interpolation=cv2.INTER_AREA)
print(f'{n} tiles written to {out}')
