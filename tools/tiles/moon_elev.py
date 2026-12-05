#!/usr/bin/env python3
"""Cuts the Moon's elevation map into tiles.

Source: NASA SVS "CGI Moon Kit" ldem_64_uint.tif (23040 x 11520, LRO laser altimeter, 64 samples per degree,
unsigned 16-bit, half-metres above a sphere of radius 1727.4 km, centred on longitude 0):
  https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/ldem_64_uint.tif   (506 MB)

Output: <out>/<level>/<row>/<col>.png, 360 x 360 samples each. Level k splits the Moon into 2^(k+1) columns and 2^k rows, so
level 0 is 2 tiles (4 samples per degree) and level 5 is 2048 tiles (64 per degree, 474 m per sample). Row 0 is the north, column 0
starts at longitude -180. Each sample keeps its 16 bits: red = high byte, green = low byte (a PNG a browser can decode without loss).

  python3 tools/tiles/moon_elev.py ldem_64_uint.tif out_dir [max_level]      (needs numpy, opencv-python-headless)
"""
import os, sys
import numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
top = int(sys.argv[3]) if len(sys.argv) > 3 else 5
T = 360
a = cv2.imread(src, cv2.IMREAD_UNCHANGED)
assert a is not None and a.dtype == np.uint16 and a.shape == (11520, 23040), 'expected the 23040 x 11520 unsigned 16-bit map'
n = 0
for k in range(5, -1, -1):
    if k <= top:
        rows, cols = 2 ** k, 2 ** (k + 1)
        assert a.shape == (rows * T, cols * T)
        for r in range(rows):
            d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
            for c in range(cols):
                t = a[r * T:(r + 1) * T, c * T:(c + 1) * T]
                rgb = np.zeros((T, T, 3), np.uint8); rgb[..., 2] = t >> 8; rgb[..., 1] = t & 255  # OpenCV writes B, G, R
                cv2.imwrite(os.path.join(d, f'{c}.png'), rgb, [cv2.IMWRITE_PNG_COMPRESSION, 9]); n += 1
    if k:  # halve: each sample is the mean of four
        a = ((a[0::2, 0::2].astype(np.uint32) + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2] + 2) // 4).astype(np.uint16)
print(f'{n} tiles written to {out}')
