#!/usr/bin/env python3
"""Cuts Earth's colour map into tiles for the close-up view.

Source: NASA Earth Observatory "Blue Marble: Next Generation" base map (Reto Stöckli; MODIS on Terra), July 2004, 500 m per pixel,
eight JPEG quarters of 21600 x 21600, each 90 x 90 degrees: A to D from 180 W eastwards, 1 north of the equator, 2 south:
  https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x21600x21600.<A1..D2>.jpg
The plain base map has no shading baked in, so the explorer can light the relief itself from the Sun's real direction.

Output: <out>/<level>/<row>/<col>.jpg, 360 x 360 pixels each, levels 1 to 7 (level 7: 256 x 128 tiles, about 430 m per pixel,
the source resampled up from 500 m so the tiles line up with the elevation tiles' grid). Row 0 is the north, column 0 starts at 180 W.

  python3 tools/tiles/earth_color.py <folder with the eight JPEGs> out_dir      (needs numpy, opencv-python-headless)
"""
import os, sys
os.environ.setdefault('OPENCV_IO_MAX_IMAGE_PIXELS', str(2 ** 40))
import numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
T, TOP = 360, 7
n = 0
for qc, letter in enumerate('ABCD'):
    for qr, num in enumerate('12'):
        f = os.path.join(src, f'world.200407.3x21600x21600.{letter}{num}.jpg')
        a = cv2.imread(f, cv2.IMREAD_COLOR)
        assert a is not None and a.shape[:2] == (21600, 21600), f'cannot read {f}'
        side = 2 ** (TOP - 1) * T                                   # 64 tiles of 360 across a quarter at level 7
        a = cv2.resize(a, (side, side), interpolation=cv2.INTER_CUBIC)
        for k in range(TOP, 0, -1):
            m = 2 ** (k - 1)                                        # tiles across a quarter at level k
            assert a.shape[0] == m * T
            for i in range(m):
                for j in range(m):
                    r, c = qr * m + i, qc * m + j
                    d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
                    cv2.imwrite(os.path.join(d, f'{c}.jpg'), a[i * T:(i + 1) * T, j * T:(j + 1) * T], [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
                    n += 1
            if k > 1:
                a = cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA)
        print('quarter', letter + num, 'done', flush=True)
        del a
print(f'{n} tiles written to {out}')
