"""The dust within 1.25 kiloparsecs of the Sun, in 3D, for the Interstellar view.

Source: Edenhofer et al. 2024, A&A 685, A82, "A parsec-scale Galactic 3D dust map out to 1.25 kpc from the Sun"
(Gaia XP extinctions of 54 million stars; mean map, read with the dustmaps package). The map is sampled on a box in
heliocentric Galactic coordinates (x towards the Galactic centre, y towards l = 90 degrees, z towards the north Galactic pole)
and written as one byte per cell:

  public/data/dust3d.bin   NX * NY * NZ bytes, x fastest, then y, then z; value = 255 * sqrt(density / dmax)
  public/data/dust3d.json  grid size, box in parsecs and dmax (extinction density in E(ZGR23) per parsec)

Cells nearer than 69 pc or further than 1250 pc from the Sun, where the map has no data, are 0.
Run: python3 tools/data/dust3d.py   (needs dustmaps, astropy, numpy; downloads about 3.2 GB once)
"""
import json, os
import numpy as np

NX, NY, NZ = 192, 192, 64
X0, X1, Z0, Z1 = -1250.0, 1250.0, -400.0, 400.0
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data')


def main():
    from dustmaps.config import config
    config['data_dir'] = os.environ.get('DUST_DIR', os.path.expanduser('~/dustmaps'))
    os.makedirs(config['data_dir'], exist_ok=True)
    import dustmaps.edenhofer2023 as e23
    e23.fetch()
    from astropy.coordinates import SkyCoord
    import astropy.units as u
    q = e23.Edenhofer2023Query(integrated=False)
    db = q.distance_bounds
    db = db.to_value(u.pc) if hasattr(db, 'to_value') else np.asarray(db, float)
    lo, hi = float(db[0]), float(db[-1])
    print('distance bounds', lo, hi)

    xs = X0 + (np.arange(NX) + 0.5) * (X1 - X0) / NX
    zs = Z0 + (np.arange(NZ) + 0.5) * (Z1 - Z0) / NZ
    vol = np.zeros((NZ, NY, NX), np.float32)
    for k, z in enumerate(zs):
        Y, X = np.meshgrid(xs, xs, indexing='ij')  # y rows, x columns
        Z = np.full_like(X, z)
        r = np.sqrt(X * X + Y * Y + Z * Z)
        ok = (r > lo) & (r < hi)
        d = np.zeros_like(X)
        if ok.any():
            xo, yo, zo = X[ok], Y[ok], Z[ok]
            c = SkyCoord(l=np.degrees(np.arctan2(yo, xo)) % 360 * u.deg, b=np.degrees(np.arctan2(zo, np.hypot(xo, yo))) * u.deg,
                         distance=r[ok] * u.pc, frame='galactic')
            v = np.asarray(q.query(c), dtype=np.float32)
            d[ok] = np.nan_to_num(v, nan=0.0, posinf=0.0, neginf=0.0)
        vol[k] = np.clip(d, 0, None)
        if k % 8 == 0:
            print('slice', k, 'of', NZ, 'max', float(vol[k].max()), flush=True)

    dmax = float(np.percentile(vol[vol > 0], 99.95)) if (vol > 0).any() else 1.0
    b = np.round(255 * np.sqrt(np.clip(vol / dmax, 0, 1))).astype(np.uint8)
    os.makedirs(OUT, exist_ok=True)
    b.tofile(os.path.join(OUT, 'dust3d.bin'))
    meta = {'nx': NX, 'ny': NY, 'nz': NZ, 'x': [X0, X1], 'y': [X0, X1], 'z': [Z0, Z1], 'unit': 'pc', 'frame': 'galactic heliocentric',
            'dmax': dmax, 'value': 'E(ZGR23) per pc = dmax * (byte/255)^2', 'source': 'Edenhofer et al. 2024, A&A 685, A82 (mean map)'}
    with open(os.path.join(OUT, 'dust3d.json'), 'w') as f:
        json.dump(meta, f)
    # a check: the total extinction from the Sun towards the Galactic centre and towards the pole, through this grid
    print(json.dumps(meta))
    print('cells with dust', int((b > 0).sum()), 'of', b.size)


if __name__ == '__main__':
    main()
