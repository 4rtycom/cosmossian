#!/usr/bin/env python3
"""Cuts Mars's elevation map into tiles, the same way as the Moon's (tools/tiles/moon_elev.py).

Source: USGS Astrogeology "Mars MGS MOLA DEM 463m" (Mars Orbiter Laser Altimeter on Mars Global Surveyor; MOLA Science Team,
Goddard Space Flight Center; public domain), a 46080 x 23040 GeoTIFF, 128 samples per degree, signed 16-bit metres above the areoid:
  https://planetarymaps.usgs.gov/mosaic/Mars_MGS_MOLA_DEM_mosaic_global_463m.tif   (2 GB)

Output: <out>/<level>/<row>/<col>.png, 360 x 360 samples each. Level k splits Mars into 2^(k+1) columns and 2^k rows, so level 0 is
2 tiles (4 samples per degree) and level 6 is 8192 tiles (128 per degree, 463 m per sample). Row 0 is the north, column 0 starts at
longitude -180 (east longitude). Each sample is half-metres + 20000 in 16 bits, red = high byte, green = low byte: the Moon's encoding,
which covers Mars's -8.2 to +21.2 km.

  python3 tools/tiles/mars_elev.py Mars_MGS_MOLA_DEM_mosaic_global_463m.tif out_dir [max_level]   (needs numpy, opencv, rasterio)
"""
import os, sys
import numpy as np, cv2, rasterio

src, out = sys.argv[1], sys.argv[2]
top = int(sys.argv[3]) if len(sys.argv) > 3 else 6
T = 360
with rasterio.open(src) as f:
    print('size', f.width, f.height, 'crs', f.crs, 'transform', f.transform, 'nodata', f.nodata, 'scales', f.scales, 'offsets', f.offsets, flush=True)
    a = f.read(1)
    scale, offset = (f.scales[0] or 1.0), (f.offsets[0] or 0.0)
    left = f.transform.c
    R = 3396190.0
    try:
        R = float(f.crs.to_dict().get('R', f.crs.to_dict().get('a', R)))
    except Exception:
        pass
assert a.shape == (23040, 46080), 'expected the 46080 x 23040 map, got %s' % (a.shape,)
# where the first column is: metres along the equator, or degrees
lon0 = left if abs(left) <= 360 else np.degrees(left / R)
print('first column at longitude', lon0, flush=True)
if abs(lon0 - 0) < 1 or abs(lon0 - 360) < 1:   # 0..360 east: put -180 first
    a = np.roll(a, a.shape[1] // 2, axis=1)
else:
    assert abs(lon0 + 180) < 1, 'unexpected first longitude %s' % lon0
h = a.astype(np.float32) * scale + offset          # metres
if f.nodata is not None:
    h[a == f.nodata] = 0
print('heights', float(h.min()), float(h.max()), flush=True)
assert -9500 < h.min() < -7000 and 20000 < h.max() < 23000, 'heights out of the expected range'
v = np.clip(np.round(h * 2 + 20000), 0, 65535).astype(np.uint16)
del a, h
n = 0
for k in range(6, -1, -1):
    if k <= top:
        rows, cols = 2 ** k, 2 ** (k + 1)
        assert v.shape == (rows * T, cols * T)
        for r in range(rows):
            d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
            for c in range(cols):
                t = v[r * T:(r + 1) * T, c * T:(c + 1) * T]
                rgb = np.zeros((T, T, 3), np.uint8); rgb[..., 2] = t >> 8; rgb[..., 1] = t & 255  # OpenCV writes B, G, R
                cv2.imwrite(os.path.join(d, f'{c}.png'), rgb, [cv2.IMWRITE_PNG_COMPRESSION, 9]); n += 1
        print('level', k, 'done', flush=True)
    if k:  # halve: each sample is the mean of four
        v = ((v[0::2, 0::2].astype(np.uint32) + v[1::2, 0::2] + v[0::2, 1::2] + v[1::2, 1::2] + 2) // 4).astype(np.uint16)
print(f'{n} tiles written to {out}')
