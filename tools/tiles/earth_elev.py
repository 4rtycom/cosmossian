#!/usr/bin/env python3
"""Cuts Earth's relief into tiles for the close-up view.

Source: NOAA NCEI "ETOPO 2022" global relief model, 30 arc-second ice-surface version (land, ice sheets and sea floor in one grid,
metres above the geoid), one GeoTIFF of 43200 x 21600:
  https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/30s/30s_surface_elev_gtif/ETOPO_2022_v1_30s_N90W180_surface.tif

Output: <out>/<level>/<row>/<col>.png, 360 x 360 samples each, levels 0 to 6 (level 6: 128 x 64 tiles, the source resampled to
128 samples per degree, about 870 m at the equator). Row 0 is the north, column 0 starts at 180 W. Each sample is metres + 20000 in
16 bits (red = high byte, green = low byte): -10.9 km in the Mariana Trench to +8.8 km on Everest.

  python3 tools/tiles/earth_elev.py ETOPO_2022_v1_30s_N90W180_surface.tif out_dir      (needs numpy, opencv, rasterio)
"""
import os, sys
import numpy as np, cv2, rasterio
from rasterio.enums import Resampling

src, out = sys.argv[1], sys.argv[2]
T, TOP = 360, 6
with rasterio.open(src) as f:
    print('size', f.width, f.height, 'transform', f.transform, 'nodata', f.nodata, flush=True)
    assert abs(f.transform.c + 180) < 0.01 and abs(f.transform.f - 90) < 0.01, 'expected a grid from 180 W, 90 N'
    H, W = 2 ** TOP * T, 2 ** (TOP + 1) * T
    h = f.read(1, out_shape=(H, W), resampling=Resampling.bilinear).astype(np.float32)
print('heights', float(h.min()), float(h.max()), flush=True)
assert -11500 < h.min() < -10000 and 8000 < h.max() < 9000, 'heights out of the expected range'
v = np.clip(np.round(h) + 20000, 0, 65535).astype(np.uint16)
del h
n = 0
for k in range(TOP, -1, -1):
    rows, cols = 2 ** k, 2 ** (k + 1)
    assert v.shape == (rows * T, cols * T)
    for r in range(rows):
        d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
        for c in range(cols):
            t = v[r * T:(r + 1) * T, c * T:(c + 1) * T]
            rgb = np.zeros((T, T, 3), np.uint8); rgb[..., 2] = t >> 8; rgb[..., 1] = t & 255  # OpenCV writes B, G, R
            cv2.imwrite(os.path.join(d, f'{c}.png'), rgb, [cv2.IMWRITE_PNG_COMPRESSION, 9]); n += 1
    print('level', k, 'done', flush=True)
    if k:
        v = ((v[0::2, 0::2].astype(np.uint32) + v[1::2, 0::2] + v[0::2, 1::2] + v[1::2, 1::2] + 2) // 4).astype(np.uint16)
print(f'{n} tiles written to {out}')
