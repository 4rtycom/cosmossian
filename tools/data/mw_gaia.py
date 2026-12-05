#!/usr/bin/env python3
"""Pack the Gaia EDR3 map of young-star overdensity around the Sun for the galaxy view.

Source: github.com/epoggio/Spiral_arms_EDR3 (Poggio et al. 2021, A&A 651, A104), GPL-3.0.
    git clone https://github.com/epoggio/Spiral_arms_EDR3 SRC
    python3 tools/data/mw_gaia.py SRC/SpiralArmsP21/data public/data/mw-gaia-ums.bin

The map is 121 x 121 cells of 0.1 kpc, the Sun in the middle, X toward the Galactic centre, Y toward
galactic longitude 90 degrees. Value = density of upper-main-sequence stars over the smoothed mean, minus 1
(local bandwidth 0.3 kpc, as in the paper's figure 1B). Cells outside the surveyed area are exactly 0.

Output: 'MWG1', n (uint16), spare (uint16), half-width in kpc (float32), value range (float32),
then n*n bytes of overdensity (0..255 = -range..+range, index X*n+Y) and n*n bytes of coverage (0..255).
"""
import sys, struct
import numpy as np
from scipy import ndimage

src, out = sys.argv[1], sys.argv[2]
g = np.load(src + '/overdens_grid_locscale03.npy', allow_pickle=False)
x = np.load(src + '/xvalues.npy', allow_pickle=False)
n = g.shape[0]; assert g.shape == (n, n) and abs(x[0] + 6) < 1e-6 and abs(x[-1] - 6) < 1e-6
RANGE = 1.2
inside = ndimage.binary_erosion(g != 0, iterations=3)          # stay clear of the ragged edge
cover = np.clip(ndimage.gaussian_filter(inside.astype(float), 3.0) * 2 - 1, 0, 1) * inside
cover = cover / cover.max()
over = np.clip(np.round((g / RANGE * 0.5 + 0.5) * 255), 0, 255).astype(np.uint8)
with open(out, 'wb') as f:
    f.write(b'MWG1' + struct.pack('<HHff', n, 0, 6.0, RANGE))
    f.write(over.tobytes()); f.write(np.round(cover * 255).astype(np.uint8).tobytes())
print(out, n, 'cells,', 12 + 2 * n * n, 'bytes, covered cells:', int((cover > 0.5).sum()))
