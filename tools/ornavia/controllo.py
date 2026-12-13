# Collaudo della mappa di Valdovia: da lanciare dopo ogni rigenerazione, prima di pubblicare.
#   python3 controllo.py [percorso di ornavia.json]      (predefinito: ../../models/ornavia.json)
# Cerca: alberi sulla carreggiata, tratti di strade diverse sovrapposti alla stessa quota lontano dagli incroci,
# capi di strada liberi che puntano verso un'altra strada a pochi metri senza toccarla.
# Esce con codice 1 se trova qualcosa, e stampa le coordinate di gioco dei primi casi.
import json, gzip, base64, math, sys, os

def load(path):
    d = json.load(open(path))
    return json.loads(gzip.decompress(base64.b64decode(d['gz'])))

def dec(a, st):
    out = []; acc = [0] * st
    for i in range(0, len(a), st):
        for k in range(st): acc[k] += a[i + k]
        out.append(tuple(v / 10 for v in acc))
    return out

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'models', 'ornavia.json')
    J = load(path)
    R = []
    for r in J['roads']:
        c, o, w, ms, n, ref, b, t, p = r
        P = dec(p, 3)
        R.append({'c': c, 'w': w, 'n': n, 'b': b, 't': t, 'P': P})
    CELL = 40.0; grid = {}
    for ri, r in enumerate(R):
        P = r['P']
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]
            for gx in range(int(min(a[0], b[0]) // CELL) - 1, int(max(a[0], b[0]) // CELL) + 2):
                for gz in range(int(min(a[1], b[1]) // CELL) - 1, int(max(a[1], b[1]) // CELL) + 2):
                    grid.setdefault((gx, gz), []).append((ri, i))
    deg = {}
    for r in R:
        for p in r['P']: k = (round(p[0]), round(p[1])); deg[k] = deg.get(k, 0) + 1
    def junction(x, z, rad):
        for dx in range(-int(rad), int(rad) + 1):
            for dz in range(-int(rad), int(rad) + 1):
                if deg.get((round(x) + dx, round(z) + dz), 0) > 1: return True
        return False
    def near(x, z, lim):
        out = []
        for (ri, i) in grid.get((int(x // CELL), int(z // CELL)), ()):
            r = R[ri]; a, b = r['P'][i], r['P'][i + 1]
            ex, ez = b[0] - a[0], b[1] - a[1]; l2 = ex * ex + ez * ez or 1e-9
            t = max(0.0, min(1.0, ((x - a[0]) * ex + (z - a[1]) * ez) / l2))
            d = math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
            if d <= r['w'] / 2 + lim: out.append((ri, i, d, a[2] + (b[2] - a[2]) * t, (a[0] + ex * t, a[1] + ez * t)))
        return out
    # 1. alberi sulla carreggiata
    T = dec(J.get('trees', []), 2); trees = []
    for x, z in T:
        for ri, i, d, h, q in near(x, z, 1.0):
            if not R[ri]['t'] and d < R[ri]['w'] / 2 + 1.0: trees.append((round(x), round(z), R[ri]['n'])); break
    # 2. tratti sovrapposti
    over = set(); ovl = []
    for ri, r in enumerate(R):
        if r['t'] or r['b']: continue
        P = r['P']
        for i in range(len(P) - 1):
            x, z, h = (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, (P[i][2] + P[i + 1][2]) / 2
            if junction(x, z, 18): continue
            for rj, j, d, hh, q in near(x, z, 0):
                if rj == ri or R[rj]['t'] or R[rj]['b'] or abs(hh - h) > 1.5: continue
                if d < (R[rj]['w'] + r['w']) / 2 * 0.6:
                    k = (min(ri, rj), max(ri, rj), int(x // 100), int(z // 100))
                    if k not in over: over.add(k); ovl.append((round(x), round(z), r['n'], R[rj]['n']))
    # 3. capi spezzati
    broken = []
    for ri, r in enumerate(R):
        if r['t'] or len(r['P']) < 2: continue
        for e in (0, -1):
            p = r['P'][e]; pi = r['P'][1] if e == 0 else r['P'][-2]
            if junction(p[0], p[1], 3): continue
            dx, dz = p[0] - pi[0], p[1] - pi[1]; dl = math.hypot(dx, dz) or 1
            for rj, j, d, hh, q in near(p[0], p[1], 25):
                if rj == ri or R[rj]['t']: continue
                ql = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
                if (dx * (q[0] - p[0]) + dz * (q[1] - p[1])) / (dl * ql) < 0.42: continue
                if d - R[rj]['w'] / 2 > 1.0: broken.append((round(p[0]), round(p[1]), r['n'], R[rj]['n'], round(d - R[rj]['w'] / 2, 1))); break
    print('strade', len(R), 'alberi', len(T))
    for nome, L in (('alberi sulla carreggiata', trees), ('tratti sovrapposti', ovl), ('capi spezzati', broken)):
        print('%-26s %d' % (nome, len(L)))
        for x in L[:8]: print('   ', x)
    sys.exit(1 if (trees or ovl or broken) else 0)

if __name__ == '__main__':
    main()
