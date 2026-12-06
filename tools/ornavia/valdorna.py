# Valdorna, la capitale: pianta "vera" di città italiana al posto della griglia.
# Centro storico a vicoli storti con la piazza del Duomo, viali di circonvallazione sulle vecchie mura (con controviale),
# corsi radiali verso le porte, circonvallazione esterna, quartieri con griglie orientate ciascuna sul suo corso:
# direzionale coi grattacieli, residenziale ricco a vie curve, popolare, industriale, malfamato; lungofiume, parchi,
# giardinetti e parcheggi a raso. Richiede shapely (solo per generare, non nel gioco).
import math
import numpy as np
from shapely.geometry import LineString, Polygon, Point, MultiLineString, MultiPoint, GeometryCollection
from shapely.ops import unary_union, polygonize, substring
from shapely.strtree import STRtree
from scipy.spatial import Delaunay

DEG = math.pi / 180
VIALI = ['Viale Allegri', 'Viale dei Bastioni', 'Viale Monte Grappa', 'Viale Timavo', 'Viale Isonzo', 'Viale Piave', 'Viale delle Mura', 'Viale Regina Margherita']
CORSI_V = ['Corso Garibaldi', 'Viale Europa', 'Corso della Repubblica', 'Corso Cairoli', 'Via Emilia Est', 'Corso Mazzini', 'Via Emilia Ovest', 'Viale Risorgimento']
VIE_CENTRO = ['Via dei Fabbri', 'Via dei Mercanti', 'Via degli Orefici', 'Via dei Tessitori', 'Via delle Erbe', 'Via del Pozzo', 'Vicolo del Sole', 'Via della Luna', 'Vicolo Stretto',
              'Via San Carlo', 'Via del Broletto', 'Vicolo dei Servi', 'Via del Torrazzo', 'Via Farini', 'Via Crispi', 'Vicolo del Forno', 'Via dei Cappuccini', 'Via del Seminario', 'Vicolo Folletto',
              'Via San Domenico', 'Via dei Calzolai', 'Via dei Sellai', 'Vicolo delle Monache', 'Via Ponte Vecchio', 'Via Sessi', 'Via dell\'Abbadessa', 'Vicolo del Teatro', 'Via Toschi',
              'Via San Pietro Martire', 'Vicolo dei Canonici', 'Via del Cristo', 'Via Roggi', 'Via Guidelli', 'Via Fornaciari', 'Vicolo Trivelli', 'Via Ariosto', 'Via Secchi', 'Via Vittorio Veneto']
VIE_RICCHE = ['Via dei Glicini', 'Via delle Magnolie', 'Viale dei Colli', 'Via dei Cedri', 'Via delle Camelie', 'Via Belvedere', 'Via dei Ciliegi', 'Via del Parco', 'Via delle Ortensie', 'Via dei Lecci',
              'Via delle Azalee', 'Via Villa Bianca', 'Via dei Tulipani', 'Via del Roseto', 'Via Montebello', 'Via dei Mandorli', 'Via San Martino', 'Via delle Mimose']
VIE_AFFARI = ['Via della Borsa', 'Piazzale Europa', 'Via dell\'Innovazione', 'Via della Finanza', 'Via del Commercio', 'Via dei Congressi', 'Via Olivetti', 'Via Marconi', 'Via Galvani', 'Via Volta', 'Via Meucci', 'Via Fermi']
VIE_POP = ['Via Gramsci', 'Via Di Vittorio', 'Via Matteotti', 'Via Togliatti', 'Via Rosa Luxemburg', 'Via Primo Maggio', 'Via della Resistenza', 'Via dei Partigiani', 'Via Bainsizza', 'Via Turri', 'Via Paradisi',
           'Via Martiri di Cervarolo', 'Via Lombroso', 'Via Agosti', 'Via Fratelli Rosselli', 'Via Gobetti', 'Via Don Minzoni', 'Via Ferrari Bonini', 'Via Gorizia', 'Via Trento']
VIE_IND = ['Via dell\'Industria', 'Via dell\'Artigianato', 'Via del Lavoro', 'Via delle Officine', 'Via dei Fonditori', 'Via Meccanica', 'Via dei Trasporti', 'Via Fornace', 'Via del Gas', 'Via della Ferrovia']
VIE_RES = ['Via Puccini', 'Via Verdi', 'Via Rossini', 'Via Bellini', 'Via Donizetti', 'Via Mascagni', 'Via Vivaldi', 'Via Paganini', 'Via Boito', 'Via Cimarosa', 'Via Monteverdi', 'Via Pergolesi',
           'Via Leopardi', 'Via Carducci', 'Via Pascoli', 'Via Foscolo', 'Via Manzoni', 'Via Tasso', 'Via Petrarca', 'Via Boccaccio', 'Via Giotto', 'Via Raffaello', 'Via Tiziano', 'Via Canova']


def chaikin(P, it=2, closed=False):
    P = np.array(P, float)
    for _ in range(it):
        Q = [] if closed else [P[0]]
        rng = range(len(P)) if closed else range(len(P) - 1)
        for i in rng:
            a, b = P[i], P[(i + 1) % len(P)]
            Q += [0.75 * a + 0.25 * b, 0.25 * a + 0.75 * b]
        if not closed: Q.append(P[-1])
        P = np.array(Q)
    return P


def bez(p0, p1, p2, p3, step=12):
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3)); L = np.hypot(*(p3 - p0)) + 1; n = max(4, int(L / step))
    t = np.linspace(0, 1, n + 1)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3


def offset_poly(P, off):
    P = np.array(P, float); out = []
    for i in range(len(P)):
        a = P[max(0, i - 1)]; b = P[min(len(P) - 1, i + 1)]; d = b - a; d /= (np.hypot(*d) or 1)
        out.append(P[i] + off * np.array([-d[1], d[0]]))
    return np.array(out)


def dense(coords, step=6.0):
    L = LineString(coords); n = max(2, int(L.length / step) + 1)
    return [L.interpolate(s).coords[0] for s in np.linspace(0, L.length, n)]


def lines_of(g):
    if g.is_empty: return []
    if isinstance(g, LineString): return [g]
    if hasattr(g, 'geoms'):
        out = []
        for x in g.geoms: out += lines_of(x)
        return out
    return []


def build(C, G):
    """C: città (u, v, r). G: funzioni e dati del generatore. Ritorna dict con strade, aree, alberi, extra, zone."""
    rng = np.random.default_rng(20261206)
    O = np.array([C['u'], C['v']], float); R = C['r']
    river = LineString(G['RIV'])
    city_ok = G['city_ok']
    ph = rng.uniform(0, 6.28, 4)

    def blob_r(a): return R * (0.93 + 0.05 * math.sin(3 * a + ph[0]) + 0.03 * math.sin(5 * a + ph[1]))
    blob = Polygon([(O[0] + math.cos(a) * blob_r(a), O[1] + math.sin(a) * blob_r(a)) for a in np.linspace(0, 2 * math.pi, 180, endpoint=False)])
    # lato del fiume: +1 a nord (z minore), -1 a sud
    def bank(x, z):
        s = river.project(Point(x, z)); a = np.array(river.interpolate(max(0, s - 5)).coords[0]); b = np.array(river.interpolate(s + 5).coords[0])
        d = b - a; v = np.array([x, z]) - a; cr = d[0] * v[1] - d[1] * v[0]
        n = np.array([-d[1], d[0]])  # destra della corrente
        return 1 if (n[1] * np.sign(cr)) < 0 else -1
    # centro storico sulla riva nord, un po' discosto dal fiume
    s0 = river.project(Point(*O)); pr = np.array(river.interpolate(s0).coords[0]); d = np.array(river.interpolate(s0 + 20).coords[0]) - np.array(river.interpolate(s0 - 20).coords[0]); d /= np.hypot(*d)
    nN = np.array([-d[1], d[0]]);
    if nN[1] > 0: nN = -nN
    CC = pr + nN * 300
    # ---------------------------------------------------------------- viali di circonvallazione (le vecchie mura, un esagono smussato)
    phr = rng.uniform(0, 1)
    hexa = [CC + np.array([math.cos(k * math.pi / 3 + phr), math.sin(k * math.pi / 3 + phr)]) * 500 * rng.uniform(0.92, 1.08) for k in range(6)]
    ringP = chaikin(hexa, 1, closed=True); ringP = np.array(dense(np.vstack([ringP, ringP[:1]]), 10)[:-1])
    ringL = LineString(np.vstack([ringP, ringP[:1]])); ringPoly = Polygon(ringP)
    roads = []

    def R_(coords, c, w, n, o=0, ref='', tag='', drop=0.0, bridge=False, keep=False, trees=0):
        roads.append({'P': [tuple(map(float, p)) for p in coords], 'c': c, 'w': w, 'n': n, 'o': o, 'ref': ref, 'tag': tag, 'drop': drop, 'bridge': bridge, 'keep': keep, 'trees': trees})
        return roads[-1]
    # ---------------------------------------------------------------- corsi radiali verso le strade statali e i raccordi
    RAD = [174, -135, -105, -60, -15, 75, 115]
    radials = []; gates = []
    for k, a in enumerate(RAD):
        u = np.array([math.cos(a * DEG), math.sin(a * DEG)])
        T = O + u * blob_r(a * DEG) * 1.0
        ray = LineString([CC, CC + (T - CC) * 3])
        g = ringL.intersection(ray)
        gp = np.array(g.coords[0] if isinstance(g, Point) else list(g.geoms)[0].coords[0])
        E = O + u * (blob_r(a * DEG) + 25)
        dd = E - gp; L = np.hypot(*dd); dn = dd / L; pp = np.array([-dn[1], dn[0]])
        o1, o2 = rng.uniform(-55, 55, 2)
        P = bez(gp, gp + dn * L * 0.33 + pp * o1, gp + dn * L * 0.66 + pp * o2, E, 10)
        radials.append(P); gates.append(gp)
    # anello sui viali: un tratto fra una porta e l'altra
    gs = [ringL.project(Point(*g)) for g in gates]; order = np.argsort(gs); RL = ringL.length
    for q in range(len(order)):
        a0 = gs[order[q]]; a1 = gs[order[(q + 1) % len(order)]]
        if a1 <= a0: a1 += RL
        pts = [ringL.interpolate(s % RL).coords[0] for s in np.arange(a0, a1, 10)] + [ringL.interpolate(a1 % RL).coords[0]]
        R_(pts, 4, 12.5, VIALI[q % len(VIALI)], bridge=True, keep=True, trees=2)
        # controviale esterno con i parcheggi a pettine (senso unico, alla destra di chi percorre il viale)
        Ls = a1 - a0
        if Ls > 200:
            cp = [ringL.interpolate((a0 + s) % RL).coords[0] for s in np.arange(70, Ls - 70, 10)]
            if len(cp) > 4:
                Pc = offset_poly(cp, -19.5)  # verso l'esterno (l'anello gira in senso orario sullo schermo)
                if ringPoly.contains(Point(*Pc[len(Pc) // 2])): Pc = offset_poly(cp, 19.5)
                # la destra dell'anello: se il controviale sta a destra va nello stesso verso, altrimenti al contrario
                dd = np.array(cp[2]) - np.array(cp[0]); rgt = np.array([-dd[1], dd[0]]); same = (Pc[1] - np.array(cp[1])) @ rgt > 0
                Pc = Pc if same else Pc[::-1]
                # raccordi alle estremità verso il viale
                a = np.array(Pc[0]); b = np.array(Pc[-1])
                ra = np.array(ringL.interpolate((a0 + (30 if same else Ls - 30)) % RL).coords[0]); rb = np.array(ringL.interpolate((a0 + (Ls - 30 if same else 30)) % RL).coords[0])
                P2 = np.vstack([bez(ra, ra + (a - ra) * 0.5, a - (Pc[1] - Pc[0]) * 1.5, a, 6)[:-1], Pc, bez(b, b + (Pc[-1] - Pc[-2]) * 1.5, rb + (b - rb) * 0.5, rb, 6)[1:]])
                R_(P2, 7, 9.5, 'Controviale ' + VIALI[q % len(VIALI)].replace('Viale ', ''), o=1, ref='CV', bridge=False, trees=0)
    # ---------------------------------------------------------------- piazza del Duomo e corsi del centro
    pa = rng.uniform(0, 3.14); ex = np.array([math.cos(pa), math.sin(pa)]); ez = np.array([-ex[1], ex[0]])
    PZ = [CC + ex * a + ez * b for a, b in ((-66, -46), (66, -46), (66, 46), (-66, 46))]
    pzPoly = Polygon(PZ)
    # strade attorno alla piazza
    R_(list(PZ) + [PZ[0]], 6, 6.5, 'Piazza Grande', keep=True)
    for k in (1, 3, 5, 6):  # alcuni corsi entrano nel centro fino alla piazza
        g = gates[k]; tgt = np.array(pzPoly.exterior.interpolate(pzPoly.exterior.project(Point(*g))).coords[0])
        dd = tgt - g; L = np.hypot(*dd); dn = dd / L; pp = np.array([-dn[1], dn[0]]); o1 = rng.uniform(-25, 25)
        P = bez(g, g + dn * L * 0.35 + pp * o1, g + dn * L * 0.7 - pp * o1 * 0.5, tgt, 8)
        R_(P, 6, 7.0, CORSI_V[k], bridge=True, keep=True)
    # radiali fuori dalle mura: corsi e viali (tre con i controviali alberati e i parcheggi a pettine)
    BOUL = {1: 'Corso della Repubblica', 2: 'Viale Europa', 5: 'Viale Risorgimento'}
    for k, P in enumerate(radials):
        nm = BOUL.get(k, CORSI_V[k])
        if k in BOUL:
            R_(P, 4, 13.0, nm, bridge=True, keep=True, trees=0)
            L = LineString(P); s = np.arange(90, L.length - 120, 10)
            if len(s) > 6:
                cp = [L.interpolate(x).coords[0] for x in s]
                for sd in (1, -1):
                    Pc = offset_poly(cp, 20.5 * sd)
                    dd = np.array(cp[2]) - np.array(cp[0]); rgt = np.array([-dd[1], dd[0]]); same = (Pc[1] - np.array(cp[1])) @ rgt > 0
                    Pc = Pc if same else Pc[::-1]
                    a = np.array(Pc[0]); b = np.array(Pc[-1])
                    s_a = 55 if same else L.length - 85; s_b = L.length - 85 if same else 55
                    ra = np.array(L.interpolate(s_a).coords[0]); rb = np.array(L.interpolate(s_b).coords[0])
                    P2 = np.vstack([bez(ra, ra + (a - ra) * 0.5, a - (Pc[1] - Pc[0]) * 1.5, a, 6)[:-1], Pc, bez(b, b + (Pc[-1] - Pc[-2]) * 1.5, rb + (b - rb) * 0.5, rb, 6)[1:]])
                    R_(P2, 7, 9.5, 'Controviale ' + nm.split(' ', 1)[1], o=1, ref='CV', trees=0)
                # filari di alberi fra viale e controviali
                for x in np.arange(95, L.length - 125, 9.5):
                    p = np.array(L.interpolate(x).coords[0]); q2 = np.array(L.interpolate(x + 2).coords[0]); t = (q2 - p) / (np.hypot(*(q2 - p)) or 1); nr = np.array([-t[1], t[0]])
                    for sd in (1, -1): G['trees'].append(tuple(p + nr * sd * 10.2))
        else:
            R_(P, 4, 11.5, nm, bridge=True, keep=True, trees=2)
    # ---------------------------------------------------------------- circonvallazione esterna
    rr2 = lambda a: R * (0.7 + 0.05 * math.sin(2 * a + ph[2]) + 0.035 * math.sin(3 * a + ph[3]) + 0.02 * math.sin(7 * a + ph[0]))
    ext = [O + np.array([math.cos(a), math.sin(a)]) * rr2(a) for a in np.linspace(0, 2 * math.pi, 240, endpoint=False)]
    R_(list(ext) + [ext[0]], 4, 12.0, 'Circonvallazione Esterna', bridge=True, keep=True, trees=0)
    # ---------------------------------------------------------------- lungofiume
    rvC = river.intersection(blob.buffer(-40))
    for seg in lines_of(rvC):
        for sd, nm in ((1, 'Lungorna Garibaldi'), (-1, 'Lungorna Matteotti')):
            P = offset_poly(dense(seg.coords, 10), 46 * sd)
            R_(P, 6, 8.5, nm, keep=True, trees=0)
            # alberi sulla sponda
            P2 = offset_poly(dense(seg.coords, 11), 33 * sd)
            for p in P2: G['trees'].append(tuple(p))
    # ---------------------------------------------------------------- zone (quartieri)
    def ang(x, z): return math.degrees(math.atan2(z - O[1], x - O[0]))
    def zone_at(x, z):
        if ringPoly.contains(Point(x, z)): return 'centro'
        a = ang(x, z); dd = math.hypot(x - O[0], z - O[1]) / R; b = bank(x, z)
        if b > 0:
            if -152 <= a < -103: return 'ricco'
            if -103 <= a < -58: return 'affari'
            if -58 <= a < -12: return 'popolare'
            if -12 <= a < 70: return 'industria' if dd > 0.56 else 'residenziale'
            return 'ricco'
        if 45 <= a < 100: return 'malfamata'
        if 100 <= a < 150: return 'popolare'
        if 150 <= a or a < -150: return 'ricco' if dd > 0.5 else 'residenziale'
        return 'residenziale'
    # parco dell'Orna lungo il fiume, a ovest
    wedge = Polygon([tuple(O)] + [tuple(O + np.array([math.cos(a * DEG), math.sin(a * DEG)]) * R * 1.3) for a in np.linspace(-178, -140, 12)])
    parkO = river.buffer(165).intersection(wedge).difference(Point(*O).buffer(R * 0.42)).intersection(blob.buffer(-30)).difference(river.buffer(24))
    # ---------------------------------------------------------------- griglie dei quartieri, settore per settore fra due radiali
    rd = sorted(range(len(RAD)), key=lambda k: RAD[k])
    PAR = {'ricco': (78, 92, 6.2, 0.16, 14), 'affari': (125, 105, 9.5, 0.04, 0), 'popolare': (105, 88, 7.5, 0.08, 0), 'industria': (165, 120, 9.0, 0.1, 0),
           'residenziale': (86, 82, 7.0, 0.1, 4), 'malfamata': (95, 80, 7.0, 0.16, 3)}
    nmq = {k: 0 for k in PAR}
    NMS = {'ricco': VIE_RICCHE, 'affari': VIE_AFFARI, 'popolare': VIE_POP, 'industria': VIE_IND, 'residenziale': VIE_RES, 'malfamata': VIE_POP[::-1]}
    inner = ringPoly.buffer(28)
    for q in range(len(rd)):
        k0, k1 = rd[q], rd[(q + 1) % len(rd)]
        A, B = radials[k0], radials[k1]
        poly = Polygon(np.vstack([gates[k0], A, [O + np.array([math.cos(a), math.sin(a)]) * (blob_r(a) + 30) for a in np.linspace(RAD[k0] * DEG, (RAD[k1] + (360 if RAD[k1] < RAD[k0] else 0)) * DEG, 30)], B[::-1], gates[k1]]))
        if not poly.is_valid: poly = poly.buffer(0)
        region = poly.difference(inner).intersection(blob.buffer(25)).difference(parkO.buffer(6))
        # parti di settore con quartieri diversi: una griglia per ciascuna "fetta" di 25 gradi
        a0 = RAD[k0]; a1 = RAD[k1] + (360 if RAD[k1] < RAD[k0] else 0)
        nsl = max(1, int(round((a1 - a0) / 26)))
        for sl in range(nsl):
            b0 = a0 + (a1 - a0) * sl / nsl; b1 = a0 + (a1 - a0) * (sl + 1) / nsl
            wd = Polygon([tuple(O)] + [tuple(O + np.array([math.cos(a * DEG), math.sin(a * DEG)]) * R * 1.4) for a in np.linspace(b0, b1, 8)])
            sub = region.intersection(wd)
            for ring_band in ((0, 0.69), (0.71, 2)):  # dentro e fuori la circonvallazione esterna: griglie diverse
                band = sub.intersection(Point(*O).buffer(R * ring_band[1])).difference(Point(*O).buffer(R * ring_band[0]))
                if band.is_empty or band.area < 8000: continue
                cpt = band.representative_point(); zn = zone_at(cpt.x, cpt.y)
                sx, sz, ws, drop, warp = PAR[zn]
                # orientamento: allineata a uno dei corsi che delimitano il settore, o alla bisettrice
                cho = rng.integers(0, 3); bm = (b0 + b1) / 2 * DEG
                th = [RAD[k0] * DEG, RAD[k1] * DEG, bm][cho] + rng.uniform(-0.12, 0.12)
                du = np.array([math.cos(th), math.sin(th)]); dv = np.array([-du[1], du[0]])
                c0 = np.array([cpt.x, cpt.y]); ext_ = 1300
                fam = []
                for t in np.arange(-ext_, ext_, sx) + rng.uniform(0, sx): fam.append((c0 + dv * t - du * ext_, c0 + dv * t + du * ext_, 0))
                for t in np.arange(-ext_, ext_, sz) + rng.uniform(0, sz): fam.append((c0 + du * t - dv * ext_, c0 + du * t + dv * ext_, 1))
                ph2 = rng.uniform(0, 6.28, 2)
                for a_, b_, f in fam:
                    n = int(np.hypot(*(b_ - a_)) / 12); P = np.array([a_ + (b_ - a_) * i / n for i in range(n + 1)])
                    if warp:
                        P = P + warp * np.stack([np.sin(P[:, 1] / 170 + ph2[0]), np.cos(P[:, 0] / 190 + ph2[1])], 1)
                    g = LineString(P).intersection(band.buffer(2.5))
                    for L in lines_of(g):
                        if L.length < 30: continue
                        cl = 7 if zn not in ('affari', 'industria') else 6
                        if zn in ('residenziale', 'popolare') and f == 0 and rng.random() < 0.18: cl = 6
                        nm = NMS[zn][nmq[zn] % len(NMS[zn])]; nmq[zn] += 1
                        R_(L.coords, cl, ws + (1.2 if cl == 6 else 0), nm, drop=drop, tag=zn)
                # una diagonale che taglia il quartiere
                if band.area > 150000 and rng.random() < 0.6:
                    th2 = th + math.pi / 4 * (1 if rng.random() < 0.5 else -1); dg = np.array([math.cos(th2), math.sin(th2)])
                    g = LineString([c0 - dg * 1400, c0 + dg * 1400]).intersection(band.buffer(2.5))
                    for L in lines_of(g):
                        if L.length > 120: R_(dense(L.coords, 12), 6, ws + 1.5, 'Viale ' + NMS[zn][(nmq[zn] + 5) % len(NMS[zn])].split(' ', 1)[1], tag=zn)
    # ---------------------------------------------------------------- centro storico: vicoli storti fra punti sparsi (triangolazione sfoltita)
    core = ringPoly.buffer(-24).difference(pzPoly.buffer(14)).difference(river.buffer(34))
    pts = []
    tries = 0
    while len(pts) < 260 and tries < 20000:
        tries += 1
        p = CC + rng.uniform(-480, 480, 2)
        if not core.contains(Point(*p)): continue
        if any(np.hypot(*(p - q)) < 60 for q in pts): continue
        pts.append(p)
    pts = np.array(pts)
    if len(pts) > 10:
        tri = Delaunay(pts); E = set()
        for s in tri.simplices:
            for i in range(3):
                a, b = sorted((s[i], s[(i + 1) % 3])); E.add((a, b))
        E = [e for e in E if np.hypot(*(pts[e[0]] - pts[e[1]])) < 110 and core.buffer(6).contains(LineString([pts[e[0]], pts[e[1]]]))]
        # sfoltisce: tiene un albero ricoprente e circa metà degli altri lati, evitando angoli troppo stretti
        import networkx as nx
        Gr = nx.Graph(); [Gr.add_edge(a, b, w=rng.random()) for a, b in E]
        T = nx.minimum_spanning_tree(Gr, weight='w'); keepE = set(tuple(sorted(e)) for e in T.edges())
        def ok_angle(a, b):
            for c in (a, b):
                o = b if c == a else a; v1 = pts[o] - pts[c]
                for e in keepE:
                    if c in e:
                        w = pts[e[1] if e[0] == c else e[0]] - pts[c]
                        cs = (v1 @ w) / (np.hypot(*v1) * np.hypot(*w))
                        if cs > math.cos(48 * DEG): return False
            return True
        rest = [tuple(sorted(e)) for e in E if tuple(sorted(e)) not in keepE]; rng.shuffle(rest)
        for e in rest:
            if rng.random() < 0.38 and ok_angle(*e): keepE.add(e)
        vi = 0
        for a, b in keepE:
            p, q2 = pts[a], pts[b]; m = (p + q2) / 2; dd = q2 - p; nr = np.array([-dd[1], dd[0]]) / np.hypot(*dd)
            m2 = m + nr * rng.uniform(-11, 11)
            P = bez(p, p + (m2 - p) * 0.7, q2 + (m2 - q2) * 0.7, q2, 8)
            R_(P, 7, rng.choice([4.6, 5.0, 5.4]), VIE_CENTRO[vi % len(VIE_CENTRO)], tag='centro', drop=0); vi += 1
        # collega i punti del bordo ai viali e alla piazza: il punto più vicino al viale e alla piazza ha una via in più
        for p in pts:
            dR = ringL.distance(Point(*p)); dP = pzPoly.exterior.distance(Point(*p))
            if dR < 70 and rng.random() < 0.45:
                q2 = np.array(ringL.interpolate(ringL.project(Point(*p))).coords[0]); P = bez(p, p + (q2 - p) * 0.4, q2 - (q2 - p) * 0.3, q2 + (q2 - p) / max(1, np.hypot(*(q2 - p))) * 3, 8)
                R_(P, 7, 5.0, VIE_CENTRO[vi % len(VIE_CENTRO)], tag='centro'); vi += 1
            elif dP < 70:
                q2 = np.array(pzPoly.exterior.interpolate(pzPoly.exterior.project(Point(*p))).coords[0]); dd = q2 - p; L = np.hypot(*dd)
                R_([p, q2 + dd / max(L, 1) * 3], 7, 5.0, VIE_CENTRO[vi % len(VIE_CENTRO)], tag='centro'); vi += 1
    # ---------------------------------------------------------------- pulizia: fuori città, nel fiume (salvo i ponti), nel parco, vicino all'autostrada
    out = []
    riverX = river.buffer(30)
    for Rd in roads:
        L = LineString(Rd['P'])
        if not Rd['bridge']: L = L.difference(riverX)
        if Rd['tag'] and Rd['tag'] not in ('centro',): L = L.difference(parkO)
        for piece in lines_of(L):
            P = dense(piece.coords, 6)
            okm = [city_ok(x, z, C, False) or (Rd['bridge'] and riverX.contains(Point(x, z))) for x, z in P]
            run = []
            for p, okk in zip(P, okm):
                if okk: run.append(p)
                else:
                    if len(run) > 3: out.append(dict(Rd, P=run))
                    run = []
            if len(run) > 3: out.append(dict(Rd, P=run))
    roads = [Rd for Rd in out if LineString(Rd['P']).length > 25]
    # ---------------------------------------------------------------- incroci: nodi comuni a tutte le strade che si toccano
    def node_all(roads):
        Ls = [LineString(Rd['P']) for Rd in roads]; tree = STRtree(Ls); ins = [[] for _ in roads]
        for i, L in enumerate(Ls):
            for j in tree.query(L):
                j = int(j)
                if j <= i: continue
                x = L.intersection(Ls[j])
                pts_ = []
                for g in (x.geoms if hasattr(x, 'geoms') else [x]):
                    if isinstance(g, Point): pts_.append(g)
                    elif isinstance(g, LineString) and not g.is_empty: pts_.append(g.interpolate(0.5, normalized=True))
                for p in pts_:
                    pt = (round(p.x, 3), round(p.y, 3)); ins[i].append(pt); ins[j].append(pt)
        new = []
        for Rd, L, extra in zip(roads, Ls, ins):
            ex_ = sorted(set(extra), key=lambda p: L.project(Point(p)))
            base = [(L.project(Point(p)), tuple(p), False) for p in Rd['P']] + [(L.project(Point(p)), p, True) for p in ex_]
            base.sort(key=lambda t: t[0]); P = []; J = set()
            for s, p, isj in base:
                if P and math.dist(P[-1], p) < (0.05 if isj else 0.5):
                    if isj: P[-1] = p; J.add(p)
                    continue
                if isj:  # toglie i vertici troppo vicini all'incrocio
                    while P and math.dist(P[-1], p) < 2.0 and P[-1] not in J: P.pop()
                    J.add(p)
                elif P and P[-1] in J and math.dist(P[-1], p) < 2.0: continue
                P.append(p)
            new.append(dict(Rd, P=P, J=J))
        return new
    roads = node_all(roads)
    # quartieri: alcuni tratti fra due incroci tolti (isolati più grandi, vie senza uscita)
    def split_at_junctions(Rd):
        P = Rd['P']; idx = [0] + [i for i in range(1, len(P) - 1) if P[i] in Rd['J']] + [len(P) - 1]
        return [(idx[i], idx[i + 1]) for i in range(len(idx) - 1)]
    res = []
    for Rd in roads:
        if Rd['drop'] <= 0: res.append(Rd); continue
        spans = split_at_junctions(Rd); cur = None; P = Rd['P']
        for a, b in spans:
            if rng.random() < Rd['drop'] and len(spans) > 2:
                if cur and len(cur) > 1: res.append(dict(Rd, P=cur))
                cur = None; continue
            seg = P[a:b + 1]
            cur = seg if cur is None else cur + seg[1:]
        if cur and len(cur) > 1: res.append(dict(Rd, P=cur))
    roads = res
    # mozziconi oltre l'ultimo incrocio e pezzi isolati
    for it in range(3):
        cnt = {}
        for Rd in roads:
            for p in Rd['P']: cnt[p] = cnt.get(p, 0) + 1
        res = []
        for Rd in roads:
            P = list(Rd['P'])
            for end in (0, 1):
                Q = P if end == 0 else P[::-1]
                k = next((i for i, p in enumerate(Q) if cnt.get(p, 0) > 1), None)
                if k is not None and k > 0 and LineString(Q[:k + 1]).length < 12: Q = Q[k:]
                P = Q if end == 0 else Q[::-1]
            if len(P) < 2: continue
            L = LineString(P).length
            linked = sum(1 for p in (P[0], P[-1]) if cnt.get(p, 0) > 1) + sum(1 for p in P[1:-1] if cnt.get(p, 0) > 1)
            if L < 22 and not Rd['keep']: continue
            if linked == 0 and not Rd['keep']: continue
            res.append(dict(Rd, P=P))
        roads = res
    # ---------------------------------------------------------------- pulizia degli incroci: niente incroci a pochi metri l'uno dall'altro,
    # niente vie che si innestano ad angolo troppo stretto, niente pezzetti corti fra due incroci (in gioco diventano grovigli di strisce)
    roads = clean_junctions(roads, rng)
    # ---------------------------------------------------------------- rotatorie: alle porte dove il corso non entra e dove i radiali incrociano la circonvallazione esterna
    def vertex_roads(p):
        return [(i, j) for i, Rd in enumerate(roads) for j, q in enumerate(Rd['P']) if q == p]
    islands = []
    def make_rb(p, rr, name):
        inc = vertex_roads(p)
        if len(inc) < 2: return False
        ends = []; newroads = []; dead = set()
        for i, j in inc:
            Rd = roads[i]; P = Rd['P']; A = P[:j]; B = P[j + 1:]
            A = [a for a in A if math.dist(a, p) > rr + 1]; B = [b for b in B if math.dist(b, p) > rr + 1]
            dead.add(i)
            if A:
                ea = tuple(np.round(np.array(p) + (np.array(A[-1]) - p) / math.dist(A[-1], p) * rr, 3)); newroads.append(dict(Rd, P=A + [ea])); ends.append(ea)
            if B:
                eb = tuple(np.round(np.array(p) + (np.array(B[0]) - p) / math.dist(B[0], p) * rr, 3)); newroads.append(dict(Rd, P=[eb] + B)); ends.append(eb)
        if len(ends) < 3: return False
        for i in sorted(dead, reverse=True): roads.pop(i)
        roads.extend(newroads)
        angf = lambda e: math.atan2(-(e[1] - p[1]), e[0] - p[0])
        ends.sort(key=angf); ring = []
        for k in range(len(ends)):
            a0 = angf(ends[k]); a1 = angf(ends[(k + 1) % len(ends)])
            if a1 <= a0: a1 += 2 * math.pi
            ring.append(ends[k])
            for t in np.arange(a0 + 0.2, a1 - 0.1, 0.2): ring.append((p[0] + math.cos(t) * rr, p[1] - math.sin(t) * rr))
        ring.append(ends[0])
        roads.append({'P': ring, 'c': 6, 'w': 8.0, 'n': name, 'o': 1, 'ref': '', 'tag': 'rb', 'drop': 0, 'bridge': False, 'keep': True, 'trees': 0, 'J': set()})
        islands.append((p, rr - 4.6)); return True
    RBN = ['Rotatoria Porta Santa Croce', 'Rotatoria Porta Castello', 'Rotatoria Porta San Pietro', 'Rotatoria Porta Brennone', 'Largo Europa', 'Rotatoria della Pace', 'Rotatoria dei Mille', 'Rotatoria del Mercato']
    nrb = 0
    for k, g in enumerate(gates):
        if k in (1, 3, 5, 6): continue  # lì il corso entra in centro: incrocio con semaforo
        best = None
        for Rd in roads:
            for q in Rd['P']:
                if math.dist(q, g) < 6 and (best is None or math.dist(q, g) < math.dist(best, g)): best = q
        if best and len(vertex_roads(best)) >= 2 and make_rb(best, 19.0, RBN[nrb % len(RBN)]): nrb += 1
    extL = LineString(list(ext) + [ext[0]])
    for k, P in enumerate(radials):
        x = LineString(P).intersection(extL)
        if isinstance(x, Point):
            best = None
            for Rd in roads:
                for q in Rd['P']:
                    if math.dist(q, (x.x, x.y)) < 3 and (best is None or math.dist(q, (x.x, x.y)) < math.dist(best, (x.x, x.y))): best = q
            if best and len(vertex_roads(best)) >= 2 and k % 2 == 0 and make_rb(best, 20.0, RBN[nrb % len(RBN)]): nrb += 1
    # ---------------------------------------------------------------- sensi unici nel centro: orientamento che lascia tutto raggiungibile
    import networkx as nx
    cen = [i for i, Rd in enumerate(roads) if Rd['tag'] == 'centro' and Rd['c'] == 7]
    Gm = nx.MultiGraph()
    for i, Rd in enumerate(roads):
        Gm.add_edge(Rd['P'][0], Rd['P'][-1], key=i)
    # i ponti del grafo (strade senza alternativa) restano a doppio senso
    bridges = set()
    try:
        Gs = nx.Graph()
        for u_, v_, k_ in Gm.edges(keys=True):
            if Gs.has_edge(u_, v_): Gs[u_][v_]['m'] += 1
            else: Gs.add_edge(u_, v_, m=1, k=k_)
        for u_, v_ in nx.bridges(Gs):
            if Gs[u_][v_]['m'] == 1: bridges.add(Gs[u_][v_]['k'])
    except Exception: pass
    # orientamento con una visita in profondità: lati dell'albero dal padre al figlio, lati all'indietro verso l'antenato
    seen = {}; order = [0]; dirn = {}
    def dfs(s):
        stack = [(s, None, iter(Gm.edges(s, keys=True)))]; seen[s] = order[0]; order[0] += 1
        while stack:
            v, pe, itr = stack[-1]
            nxt = next(itr, None)
            if nxt is None: stack.pop(); continue
            a, b, k = nxt
            if k == pe or k in dirn: continue
            w = b if a == v else a
            dirn[k] = (v, w)
            if w not in seen:
                seen[w] = order[0]; order[0] += 1; stack.append((w, k, iter(Gm.edges(w, keys=True))))
    for nd in list(Gm.nodes()):
        if nd not in seen: dfs(nd)
    n1 = 0
    for i in cen:
        if i in bridges or i not in dirn: continue
        if rng.random() < 0.6:
            a, b = dirn[i]; Rd = roads[i]
            if Rd['P'][0] != a: Rd['P'] = Rd['P'][::-1]
            Rd['o'] = 1; n1 += 1
    # ---------------------------------------------------------------- isolati: parchi, giardinetti, parcheggi a raso
    allL = unary_union([LineString(Rd['P']) for Rd in roads])
    faces = [f for f in polygonize(allL) if f.area > 1500 and blob.buffer(50).contains(f.representative_point())]
    areas = []; lots = []
    areas.append([1, [tuple(p) for p in pzPoly.buffer(-4, join_style=2).exterior.coords[:-1]]])
    for g in (parkO.geoms if hasattr(parkO, 'geoms') else [parkO]):
        if g.area < 3000: continue
        gg = g.simplify(4)
        areas.append([0, [tuple(p) for p in gg.exterior.coords[:-1]]])
        mn = np.array(gg.bounds[:2]); mx = np.array(gg.bounds[2:])
        for q in range(int(g.area / 160)):
            p = mn + rng.random(2) * (mx - mn)
            if gg.buffer(-5).contains(Point(*p)): G['trees'].append(tuple(p))
    for f in faces:
        c = f.representative_point(); zn = zone_at(c.x, c.y); a = f.area; r_ = rng.random()
        inset = f.buffer(-11, join_style=2)
        if inset.is_empty or not isinstance(inset, Polygon): continue
        if zn in ('residenziale', 'popolare', 'ricco', 'malfamata') and 2500 < a < 16000 and r_ < (0.16 if zn != 'malfamata' else 0.08):
            gg = inset.simplify(2); areas.append([0, [tuple(p) for p in gg.exterior.coords[:-1]]]); lots.append(gg)
            mn = np.array(gg.bounds[:2]); mx = np.array(gg.bounds[2:])
            for q in range(int(gg.area / 190)):
                p = mn + rng.random(2) * (mx - mn)
                if gg.buffer(-3).contains(Point(*p)): G['trees'].append(tuple(p))
        elif zn in ('affari', 'popolare', 'industria', 'malfamata', 'residenziale') and 4000 < a < 11000 and r_ < 0.1:
            gg = inset.simplify(2); areas.append([3, [tuple(p) for p in gg.exterior.coords[:-1]]]); lots.append(gg)
    # ---------------------------------------------------------------- uscita
    junctions = {}
    for Rd in roads:
        for p in (Rd['P'][0], Rd['P'][-1]): junctions[p] = junctions.get(p, 0) + 1
    nodes = {}; ni = 0
    for Rd in roads:
        for p in Rd['P']:
            if p in Rd.get('J', ()) or p in junctions:
                if p not in nodes.values(): nodes[(100000 + ni, 0)] = p; ni += 1
    # zone per il gioco: cerchi che ricoprono i quartieri malfamati e quelli eleganti
    zcirc = []
    for zn, tag in (('malfamata', 'malf'), ('ricco', 'lusso'), ('affari', 'affari'), ('popolare', 'pop')):
        for x in np.arange(O[0] - R, O[0] + R, 180):
            for z in np.arange(O[1] - R, O[1] + R, 180):
                if blob.contains(Point(x, z)) and zone_at(x, z) == zn: zcirc.append([tag, round(float(x), 1), round(float(z), 1), 130.0])
    ind = [(x, z) for x in np.arange(O[0] - R, O[0] + R, 150) for z in np.arange(O[1] - R, O[1] + R, 150) if blob.contains(Point(x, z)) and zone_at(x, z) == 'industria']
    smog = np.mean(np.array(ind), 0) if ind else O
    duomo = None
    m = CC - ez * 12  # il Duomo occupa la parte alta della piazza, il sagrato davanti
    L2, W2, TW, TL = 26, 9.5, 17, 6
    loc = [(-L2, -W2), (6, -W2), (6, -TW), (6 + 2 * TL, -TW), (6 + 2 * TL, -W2), (L2, -W2), (L2, W2), (6 + 2 * TL, W2), (6 + 2 * TL, TW), (6, TW), (6, W2), (-L2, W2)]
    duomo = [tuple(m + ex * a + ez * b) for a, b in loc]
    print('Valdorna: strade', len(roads), 'sensi unici', n1, 'rotatorie', nrb, 'aree', len(areas), 'isolati', len(faces))
    return {'roads': roads, 'nodes': nodes, 'areas': areas, 'islands': islands, 'zone_at': zone_at, 'zones': zcirc, 'smog': (float(smog[0]), float(smog[1]), R * 0.4),
            'duomo': duomo, 'piazza': pzPoly, 'ring': ringPoly, 'CC': CC, 'lots': lots, 'blob': blob}


def clean_junctions(roads, rng):
    def cntmap(rs):
        cnt = {}
        for Rd in rs:
            P = Rd['P']
            for i, p in enumerate(P): cnt[p] = cnt.get(p, 0) + (1 if i in (0, len(P) - 1) else 2)
        return cnt
    cnt = cntmap(roads); E = []
    for Rd in roads:
        P = Rd['P']; last = 0
        for i in range(1, len(P)):
            if i == len(P) - 1 or cnt.get(P[i], 0) > 2:
                E.append(dict(Rd, P=P[last:i + 1])); last = i
    major = lambda e: e['keep'] or e['c'] <= 6
    def L(e): return LineString(e['P']).length
    def dirv(e, nd):
        P = e['P'] if e['P'][0] == nd else e['P'][::-1]; Ls = LineString(P); q = Ls.interpolate(min(10.0, Ls.length * 0.5)).coords[0]
        v = np.array(q) - np.array(nd); return v / (np.hypot(*v) or 1)
    for it in range(8):
        inc = {}
        for k, e in enumerate(E):
            for nd in (e['P'][0], e['P'][-1]): inc.setdefault(nd, []).append(k)
        deg = {nd: len(v) for nd, v in inc.items()}
        kill = set()
        for k, e in enumerate(E):
            a, b = e['P'][0], e['P'][-1]; l = L(e)
            if l < 18 and not major(e) and deg[a] >= 3 and deg[b] >= 3: kill.add(k)
            if l < 16 and major(e) and deg[a] >= 3 and deg[b] >= 3:
                for nd in (a, b):  # due incroci troppo vicini sul corso: via le vie minori che li creano
                    for k2 in inc[nd]:
                        if k2 != k and not major(E[k2]): kill.add(k2)
            if not major(e) and l < 40 and (deg[a] == 1 or deg[b] == 1): kill.add(k)
        for nd, ks in inc.items():
            if len(ks) < 3: continue
            D = [(k, dirv(E[k], nd)) for k in ks]
            for i in range(len(D)):
                for j in range(i + 1, len(D)):
                    if D[i][1] @ D[j][1] > math.cos(35 * DEG):
                        ki, kj = D[i][0], D[j][0]
                        mi, mj = major(E[ki]), major(E[kj])
                        if mi and mj: continue
                        kill.add(kj if (mi or (not mj and L(E[kj]) < L(E[ki]))) else ki)
        if not kill: break
        E = [e for k, e in enumerate(E) if k not in kill]
    # tiene solo la rete connessa più grande
    import networkx as nx
    G = nx.Graph()
    for k, e in enumerate(E): G.add_edge(e['P'][0], e['P'][-1], k=k)
    comps = sorted(nx.connected_components(G), key=len, reverse=True)
    keepN = comps[0] if comps else set()
    E = [e for e in E if e['P'][0] in keepN]
    # riunisce i tratti consecutivi della stessa via
    def sig(e): return (e['n'], e['c'], e['w'], e['o'], e['ref'], e['tag'])
    changed = True
    while changed:
        changed = False; inc = {}
        for k, e in enumerate(E):
            for nd in (e['P'][0], e['P'][-1]): inc.setdefault(nd, []).append(k)
        for nd, ks0 in inc.items():
            grp = {}
            for k in ks0: grp.setdefault(sig(E[k]), []).append(k)
            ks = next((v for v in grp.values() if len(v) == 2 and v[0] != v[1]), None)
            if not ks: continue
            a, b = E[ks[0]], E[ks[1]]
            Pa = a['P'] if a['P'][-1] == nd else a['P'][::-1]; Pb = b['P'] if b['P'][0] == nd else b['P'][::-1]
            if Pa[0] == Pb[-1]: continue  # anello chiuso
            m = dict(a, P=Pa + Pb[1:], J=set(a.get('J', ())) | set(b.get('J', ())) | {nd})
            E = [e for k, e in enumerate(E) if k not in ks] + [m]; changed = True; break
    for e in E: e['J'] = set(p for p in e['P'][1:-1] if p in e.get('J', ()))
    return E
