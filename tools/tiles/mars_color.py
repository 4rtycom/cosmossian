#!/usr/bin/env python3
"""Cuts Mars's colour map into tiles for the close-up view.

Source: USGS Astrogeology "Mars Viking Colorized Global Mosaic 232m" (Viking Orbiter MDIM 2.1, colorized; public domain), one 3-band
8-bit GeoTIFF of 92160 x 46080, 256 pixels per degree, longitude -180 to 180 east (12 GB):
  https://planetarymaps.usgs.gov/mosaic/Mars_Viking_MDIM21_ClrMosaic_global_232m.tif
It is read in bands of 360 lines straight from the server (HTTP range requests through GDAL), so the file never has to fit on disk.

Output: <out>/<level>/<row>/<col>.jpg, 360 x 360 pixels each, levels 1 to 7. Level 7 (256 x 128 tiles) is the mosaic at its own
resolution, 232 m per pixel. Row 0 is the north, column 0 starts at 180 W.

  python3 tools/tiles/mars_color.py <url or file> out_dir      (needs numpy, opencv-python-headless, rasterio)
"""
import os, sys, time
import numpy as np, cv2, rasterio
from rasterio.windows import Window

src, out = sys.argv[1], sys.argv[2]
if src.startswith('http'):
    src = '/vsicurl/' + src
    os.environ.setdefault('GDAL_HTTP_MAX_RETRY', '8'); os.environ.setdefault('GDAL_HTTP_RETRY_DELAY', '5')
    os.environ.setdefault('CPL_VSIL_CURL_CHUNK_SIZE', str(4 << 20)); os.environ.setdefault('GDAL_CACHEMAX', '512')
T, TOP = 360, 7
W, H = 2 ** (TOP + 1) * T, 2 ** TOP * T
half = np.zeros((H // 2, W // 2, 3), np.uint8)   # level 6, filled band by band; levels 1 to 5 are made from it
n, t0 = 0, time.time()

def put(img, k, r, c):
    d = os.path.join(out, str(k), str(r)); os.makedirs(d, exist_ok=True)
    cv2.imwrite(os.path.join(d, f'{c}.jpg'), img, [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])

with rasterio.open(src) as f:
    print('size', f.width, f.height, 'bands', f.count, f.dtypes, 'transform', f.transform, flush=True)
    assert (f.width, f.height, f.count) == (W, H, 3), 'expected the 92160 x 46080 three-band mosaic'
    assert abs(f.transform.c + 180) < 0.5 or abs(f.transform.c / 3396190 * 57.29578 + 180) < 0.5, 'expected the map to start at 180 W'
    for r in range(2 ** TOP):
        for attempt in range(5):
            try:
                band = f.read(window=Window(0, r * T, W, T))            # 3 x 360 x 92160
                break
            except Exception as e:
                print('retry band', r, e, flush=True); time.sleep(10 * (attempt + 1))
        else:
            raise SystemExit(f'band {r} could not be read')
        bgr = np.ascontiguousarray(band[::-1].transpose(1, 2, 0))       # RGB planes to OpenCV's B, G, R
        for c in range(2 ** (TOP + 1)):
            put(bgr[:, c * T:(c + 1) * T], TOP, r, c); n += 1
        half[r * T // 2:(r + 1) * T // 2] = cv2.resize(bgr, (W // 2, T // 2), interpolation=cv2.INTER_AREA)
        if r % 8 == 0:
            print(f'band {r} of {2 ** TOP}, {time.time() - t0:.0f} s', flush=True)
a = half
for k in range(TOP - 1, 0, -1):
    rows, cols = 2 ** k, 2 ** (k + 1)
    assert a.shape[:2] == (rows * T, cols * T)
    for r in range(rows):
        for c in range(cols):
            put(a[r * T:(r + 1) * T, c * T:(c + 1) * T], k, r, c); n += 1
    print('level', k, 'done', flush=True)
    if k > 1:
        a = cv2.resize(a, (a.shape[1] // 2, a.shape[0] // 2), interpolation=cv2.INTER_AREA)
print(f'{n} tiles written to {out}')
