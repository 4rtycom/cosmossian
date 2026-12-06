#!/usr/bin/env python3
"""Pack Mars's measured heights (MOLA, Mars Global Surveyor) into the height map the surface shader uses.

Source: megt90n000cb.img, the MOLA Mission Experiment Gridded Data Record at 4 samples per degree
(NASA PDS, public domain): 1440 x 720 big-endian 16-bit metres above the areoid, first row at 90 N,
first column at 0 E. A copy is in github.com/jaanga/mars (heightmaps/).
    python3 tools/data/mars_elev.py megt90n000cb.img public/tex/mars_elev.png

Output: 2048 x 1024 PNG, longitude 0 in the middle like the colour map, north at the top.
Height = HMIN + (red*256 + green) / 65535 * (HMAX - HMIN) metres; steps of 16 (7 m) keep the file small.
The grid is enlarged smoothly from 1440 x 720, which adds no detail: one measured sample is 15 km at the equator.
"""
import sys
import numpy as np, cv2
HMIN, HMAX = -8500.0, 21500.0
src, out = sys.argv[1], sys.argv[2]
h = np.fromfile(src, dtype='>i2').astype(np.float32).reshape(720, 1440)
print('range', h.min(), h.max(), 'highest at row/col', np.unravel_index(h.argmax(), h.shape))
h = np.roll(h, 720, axis=1)                                   # 0 E to the middle
pad = np.hstack([h[:, -8:], h, h[:, :8]])                     # wrap in longitude so the seam stays smooth
big = cv2.resize(pad, (int(round(pad.shape[1] * 2048 / 1440)), 1024), interpolation=cv2.INTER_CUBIC)
off = (big.shape[1] - 2048) // 2; big = big[:, off:off + 2048]
v = np.clip((big - HMIN) / (HMAX - HMIN), 0, 1) * 65535
v = (np.round(v / 16) * 16).clip(0, 65535).astype(np.uint16)
img = np.zeros((1024, 2048, 3), np.uint8); img[..., 2] = v >> 8; img[..., 1] = v & 255   # OpenCV is BGR
cv2.imwrite(out, img, [cv2.IMWRITE_PNG_COMPRESSION, 9])
print(out)
