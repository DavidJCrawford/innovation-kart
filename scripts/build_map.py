"""Build the game's map from the OpenStreetMap extract.

Reads  data/osm-ruakura.json   (OpenStreetMap contributors, ODbL)
Writes src/data/site.json      route, roads, kerbs, buildings, trees, parked cars, railway, pylons...
       src/assets/ground.png   R = signed distance to asphalt, G = signed distance to footpaths, B = signed distance to buildings
       src/assets/zones.png    R = dryness of the grass, G = tree shade, B = bare soil / gravel

Local metres: x east, z south, origin at -37.7770, 175.3100.
Run:  python scripts/build_map.py   (numpy, scipy, shapely, pillow), then  node scripts/roofs.mjs
"""
import json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely import affinity

ROOT = Path(__file__).resolve().parent.parent
rnd = random.Random(7)
X0, Z0, SIZE = -520.0, -480.0, 1000.0
KX, KZ = 111319.5 * math.cos(math.radians(37.777)), 111319.5
xy = lambda p: ((p[0] - 175.31) * KX, -(p[1] + 37.777) * KZ)
els = json.load(open(ROOT / 'data/osm-ruakura.json'))['elements']
for e in els: e['p'] = [xy(p) for p in e['geometry']]
ways = {e['id']: e for e in els if e['type'] == 'way'}
nodes = [e for e in els if e['type'] == 'node']
r1 = lambda v: round(float(v), 1)
r2 = lambda v: round(float(v), 2)
flat = lambda pts, f=r2: [f(c) for p in pts for c in p]

# ---------- the race route: OSM road centrelines in the order the race drives them ----------
W = lambda i, a=None, b=None: ways[i]['p'][a:b]
def section(i, start, end):
    """the part of way i from the node nearest start to the node nearest end"""
    p = ways[i]['p']
    n = lambda q: min(range(len(p)), key=lambda k: math.dist(p[k], q))
    a, b = n(start), n(end)
    return p[a:b + 1] if a <= b else p[b:a + 1][::-1]
RL, MEL, WAI1, WAI2, LOOP = 48891260, 48891261, 1074964488, 898229499, 48891248
route = [(108.5, 356)]
route += section(RL, (107, 352), (67, 57))                       # north up the avenue
route += section(MEL, (59, 61), (-205, 121))                     # Melody Lane
route += section(WAI1, (-203, 137), (-185, 282))                 # Waihanga Lane
route += section(WAI2, (-133, 284), (38, 285)) + [(98, 283)]
route += section(RL, (96, 267), (48, -131))                      # over the railway
route += [(46, -143), (39, -151), (30, -160.5), (17, -162)]      # roundabout, first exit
route += section(48891268, (0, -163), (-321, -218))              # past the rugby field
route += [(-329, -228), (-329, -241)]
route += section(48891267, (-324, -250), (-103, -356))           # round the oval
route += section(48891255, (-98, -326), (26, -344))              # past the tower block
route += section(48891259, (29, -355), (38, -378))
route += section(LOOP, (64, -379), (48, -131))                   # the back loop
route += section(RL, (51, -81), (107, 352)) + [(108.5, 356)]     # and home
clean = [route[0]]
for p in route[1:]:
    if math.dist(p, clean[-1]) > 1.5: clean.append(p)
def smooth_line(pts, step=1.0, sigma=5.0):
    l = LineString(pts); n = int(l.length / step)
    s = np.array([l.interpolate(k * step).coords[0] for k in range(n + 1)])
    return np.stack([gaussian_filter1d(s[:, k], sigma / step, mode='nearest') for k in (0, 1)], 1)
R = smooth_line(clean)
l = LineString(R); N = int(l.length)
R = np.array([l.interpolate(k).coords[0] for k in range(N + 1)])
print('route', N, 'm')

# ---------- asphalt ----------
def road_w(e):
    i, t = e['id'], e['tags']; h = t['highway']
    special = {MEL: 7.6, WAI1: 7.6, WAI2: 7.6, 48891268: 8.6, 48891267: 7.4, 48891255: 7.2, 48891259: 7.6, LOOP: 6.8,
               683645639: 5.5, 683645640: 5.5, 48891269: 7.0, 48891244: 7, 48891253: 6.4, 48891264: 6.4, 48891249: 6.6}
    if i in special: return special[i]
    if h == 'secondary': return 12.5 if t.get('oneway') != 'yes' else 8
    if h in ('residential', 'unclassified'): return 7.0
    if h == 'service': return {'parking_aisle': 6.2, 'driveway': 3.6}.get(t.get('service'), 5.0)
    return 0
def tapered(pts, ws):
    out = []
    for (a, wa), (b, wb) in zip(zip(pts, ws), zip(pts[1:], ws[1:])):
        out.append(unary_union([Point(a).buffer(wa / 2, 12), Point(b).buffer(wb / 2, 12)]).convex_hull)
    return unary_union(out)
def ruakura_width(z):   # wide with turning lanes at the entrance, narrow avenue, wider on the campus
    return float(np.interp(z, [-131, -30, -10, 40, 262, 290, 318, 385], [10.4, 10.4, 8.6, 6.8, 6.8, 8.2, 13.0, 15.0]))
roads = []
for e in ways.values():
    t = e['tags']
    if e['id'] == RL:
        p = [q for q in smooth_line(e['p'], 2, 4)] ; roads.append(tapered([tuple(q) for q in p], [ruakura_width(q[1]) for q in p]))
    elif 'highway' in t and road_w(e) and len(e['p']) > 1:
        ln = LineString(e['p'])
        if t['highway'] != 'service': ln = LineString(smooth_line(e['p'], 1.5, 3)) if ln.length > 12 else ln
        roads.append(ln.buffer(road_w(e) / 2, 12))
# the driven line is always on tarmac, with flared corners
def route_half(k):
    x, z = R[k]
    near_rl = LineString(ways[RL]['p']).distance(Point(x, z)) < 2
    if near_rl: return ruakura_width(z) / 2
    if x > 60 and z < 60: return 3.5
    if x > -60 and z < -170: return 3.7
    return 3.9 if z > 40 else 4.2
half = gaussian_filter1d(np.array([route_half(k) for k in range(N + 1)]), 6, mode='nearest')
roads.append(tapered([tuple(p) for p in R[::2]], [h * 2 for h in half[::2]]))
parking = [Polygon(e['p']).buffer(0) for e in ways.values() if e['tags'].get('amenity') == 'parking' and len(e['p']) > 3 and e['tags'].get('name') != 'Overflow Car Park West']
buildings_poly = {e['id']: Polygon(e['p']).buffer(0) for e in ways.values() if 'building' in e['tags'] and len(e['p']) > 3}
bld_union = unary_union([b.buffer(0.6) for b in buildings_poly.values()])
aisles = [e for e in ways.values() if e['tags'].get('service') == 'parking_aisle']
aisle_pads = [LineString(e['p']).buffer(8.0, cap_style=2).difference(bld_union) for e in aisles if LineString(e['p']).length > 14]
# car parks seen from the road that OSM does not outline: Plant & Food, big central car park, FMG front
extra_lots = [Polygon(p) for p in [
    [(-29, -166), (34, -166), (30, -248), (-20, -248), (-19, -190)],
    [(268, -224), (322, -230), (320, -249), (268, -244)],
]]
gravel = [Polygon(ways[i]['p']) for i in ways if ways[i]['tags'].get('name') == 'Overflow Car Park West']
asphalt = unary_union(roads + parking + aisle_pads + extra_lots)
rb_c = Point(45, -159.5)
asphalt = asphalt.union(rb_c.buffer(14.5)).difference(rb_c.buffer(6.0))          # roundabout and its island
isl = Polygon([(-331, -243), (-326, -230), (-323, -238), (-324, -246)]).buffer(-0.5)
tri = Polygon([(-341, -231), (-331, -243.5), (-334, -230)]).buffer(-1.2)
asphalt = asphalt.difference(bld_union.buffer(-0.4)).buffer(1.6).buffer(-3.2).buffer(1.6)   # round the junction corners
asphalt = asphalt.intersection(box(X0, Z0, X0 + SIZE, Z0 + SIZE))
paths = []
for e in ways.values():
    if e['tags'].get('highway') in ('footway', 'cycleway', 'path', 'pedestrian') and e['tags'].get('footway') != 'crossing' and len(e['p']) > 1:
        paths.append(LineString(e['p']).buffer({'cycleway': 1.6}.get(e['tags']['highway'], 0.9)))
paths_u = unary_union(paths).difference(asphalt)
tracks = unary_union([LineString(e['p']).buffer(1.6) for e in ways.values() if e['tags'].get('highway') == 'track'])

# ---------- rasters ----------
def raster(geom, px):
    im = Image.new('L', (px, px), 0); d = ImageDraw.Draw(im); s = px / SIZE
    for g in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        if g.is_empty or g.geom_type != 'Polygon': continue
        d.polygon([((x - X0) * s, (z - Z0) * s) for x, z in g.exterior.coords], fill=255)
        for h in g.interiors: d.polygon([((x - X0) * s, (z - Z0) * s) for x, z in h.coords], fill=0)
    return np.asarray(im) > 127
def sdf(geom, px, ss, rng):
    """signed distance in metres (+ inside), from a supersampled raster, as 8 bits over +-rng"""
    m = raster(geom, px * ss); mpp = SIZE / (px * ss)
    d = (distance_transform_edt(m) - distance_transform_edt(~m)) * mpp
    d = d.reshape(px, ss, px, ss).mean((1, 3))
    return np.clip(np.round((d / rng * 0.5 + 0.5) * 255), 0, 255).astype(np.uint8)
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(3) as ex:
    a, p, b = ex.map(lambda q: sdf(*q), [(asphalt, 4096, 2, 4.0), (paths_u, 4096, 2, 4.0), (unary_union(list(buildings_poly.values())), 4096, 1, 4.0)])
(ROOT / 'src/assets').mkdir(exist_ok=True); (ROOT / 'src/data').mkdir(exist_ok=True)
Image.fromarray(np.stack([a, p, b], 2)).save(ROOT / 'src/assets/ground.png', optimize=True)

# ---------- trees: OSM trees plus ones placed by eye from overhead and street views ----------
# kinds: p plane tree (avenue), b broadleaf, y light green, r bronze/purple, c conifer, w birch/willow, n dark native, s small street tree
# [centre x, centre z of the view, then (px, py, radius px, kind)]
views = [
 (-44, 211.5, [(320,105,40,'b'),(395,335,36,'b'),(487,90,18,'b'),(530,180,12,'s'),(590,125,30,'b'),(592,182,24,'b'),(665,172,27,'b'),(712,140,14,'y'),(183,430,18,'b'),(100,378,20,'b'),
   (253,300,9,'s'),(258,360,9,'s'),(262,420,9,'s'),(264,480,9,'s'),(266,540,9,'s'),(310,622,8,'s'),(370,622,8,'s'),(430,622,8,'s'),(530,622,8,'s'),(650,622,8,'s'),
   (300,228,10,'s'),(345,221,10,'s'),(388,212,10,'s'),(985,395,24,'b'),(1030,385,20,'b'),(1070,385,22,'b'),(1130,372,26,'b'),(1155,365,20,'b'),(1100,540,26,'b'),(705,690,12,'s'),(705,735,12,'s'),
   (720,490,8,'y'),(755,470,8,'y'),(760,600,9,'y'),(800,520,8,'y'),(840,560,9,'y'),(745,190,9,'y'),(768,180,9,'y'),(790,205,9,'y'),(690,235,9,'y')]),
 (-44, -111.3, [(885,770,34,'b'),(945,795,28,'b'),(1095,780,44,'b'),(1000,805,14,'s'),(1040,865,12,'s'),(295,590,24,'c'),(302,640,24,'c'),(305,690,24,'c'),(287,548,20,'c'),(275,440,14,'b'),(488,860,24,'b'),
   (802,560,14,'b'),(803,590,15,'b'),(800,618,15,'b'),(800,646,14,'b'),(826,440,12,'b'),(826,470,13,'b'),(826,500,13,'b'),(828,560,13,'b'),(828,595,14,'b'),(830,632,15,'b'),(905,625,22,'n'),(940,615,22,'n'),
   (846,352,16,'n'),(862,372,18,'n'),(890,388,20,'n'),(920,390,20,'n'),(950,382,20,'n'),(885,335,20,'n'),(922,345,22,'n'),(960,335,22,'c'),(985,368,18,'n'),(1000,310,24,'c'),(1012,270,24,'n'),(1032,230,24,'c'),(1042,190,24,'n'),(930,365,16,'n'),(1060,150,24,'n'),(1080,110,24,'c'),(970,300,20,'n'),(1120,115,22,'n'),(1150,130,20,'n'),
   (400,335,20,'b'),(436,322,25,'b'),(480,328,13,'y'),(615,310,22,'c'),(665,330,16,'y'),(700,330,16,'b'),(745,315,24,'c'),(790,350,9,'s'),
   (660,120,18,'b'),(665,190,20,'b'),(668,235,20,'b'),(665,280,20,'b'),(725,225,20,'b'),(778,185,14,'b'),(778,225,16,'b'),(778,270,14,'b'),(330,130,48,'n'),(320,210,34,'n'),(320,250,28,'b'),(400,270,14,'b'),
   (475,165,19,'b'),(515,195,18,'c'),(590,80,14,'r'),(600,110,14,'r'),(545,170,16,'b'),(600,375,13,'y'),(650,378,13,'y'),(385,412,32,'b'),(630,430,22,'b'),(572,545,18,'b'),(576,590,17,'b'),(552,655,16,'b'),(690,575,13,'b'),(735,640,16,'b'),(775,640,20,'b'),
   (165,385,10,'n'),(190,395,10,'w'),(215,412,10,'w'),(110,565,28,'b'),(255,520,14,'b')]),
 (-211.2, -278.3, [(345,545,18,'b'),(515,405,20,'b'),(570,380,18,'b'),(445,390,30,'b'),(400,430,20,'b'),(345,460,42,'b'),(300,500,34,'r'),(330,492,28,'r'),(540,340,24,'b'),(580,320,24,'b'),(490,355,14,'w'),(655,320,28,'b'),(690,370,33,'b'),(720,320,14,'y'),
   (190,400,24,'w'),(160,485,12,'s'),(240,460,12,'b'),(125,520,14,'r'),(190,560,22,'b'),(215,520,14,'r'),(240,535,15,'b'),(262,520,13,'r'),(140,570,18,'b'),(190,650,38,'b'),(240,630,42,'b'),(290,672,42,'b'),(230,690,33,'b'),(318,700,28,'b'),
   (360,690,13,'w'),(400,692,12,'w'),(405,712,13,'w'),(405,735,13,'w'),(415,752,12,'w'),(455,772,13,'w'),(455,795,14,'w'),(450,830,14,'w'),(445,870,14,'w'),(365,800,38,'b'),(140,800,28,'b'),
   (690,420,24,'b'),(710,460,28,'n'),(720,520,46,'n'),(716,590,33,'b'),(710,640,33,'n'),(725,690,28,'b'),(680,480,18,'b'),(596,708,15,'b'),(640,712,14,'b'),
   (760,250,42,'n'),(850,190,38,'n'),(880,222,38,'c'),(822,215,33,'n'),(908,185,36,'n'),(785,315,28,'n'),(826,328,24,'b'),(742,400,16,'b'),(875,400,18,'r'),(905,415,13,'r'),(920,357,12,'r'),(965,372,16,'y'),(1030,340,17,'b'),(1025,420,20,'r'),
   (990,480,15,'c'),(955,570,15,'b'),(915,597,18,'c'),(985,597,13,'b'),(868,578,13,'b'),(958,165,24,'n'),(485,312,17,'b'),(262,240,10,'r'),(270,275,10,'b'),(285,310,10,'r'),(245,320,10,'b'),(255,370,12,'r'),(240,360,10,'b'),(190,215,15,'b'),(550,150,26,'n'),(600,215,18,'b')]),
 (193.6, -278.3, [(130,190,12,'b'),(190,190,33,'b'),(235,235,34,'n'),(238,285,27,'b'),(332,215,36,'b'),(340,262,28,'y'),(310,195,24,'b'),(476,262,33,'b'),(185,340,15,'y'),(215,355,14,'n'),(215,385,13,'n'),(215,412,13,'n'),
   (480,330,17,'b'),(487,390,23,'b'),(480,430,20,'b'),(500,470,24,'n'),(495,520,28,'n'),(570,500,28,'n'),(600,530,33,'n'),(560,542,28,'n'),(610,490,24,'n'),(672,402,14,'b'),(690,430,14,'b'),(525,380,18,'b'),(620,368,17,'b'),(690,320,24,'b'),(715,345,20,'n'),(745,360,18,'n'),
   (470,590,28,'n'),(450,622,26,'n'),(430,652,26,'n'),(410,682,26,'c'),(390,712,26,'n'),(340,742,26,'n'),(300,772,24,'n'),(360,772,24,'n'),(270,742,23,'c'),(400,752,24,'n'),(870,660,17,'b'),(845,695,9,'b'),(785,632,9,'b'),(810,628,9,'b'),(838,622,9,'b'),(862,618,9,'b'),(760,725,19,'b'),(800,733,15,'b'),
   (895,322,10,'b'),(868,312,10,'s'),(805,335,17,'n'),(780,345,17,'n'),(960,345,14,'b'),(1000,362,14,'b'),(1100,210,30,'b'),(1140,180,22,'b')]),
]
M = 0.42
trees = []
hard = unary_union(list(buildings_poly.values()))
def add_tree(x, z, r, k, gap=0.55):
    if not (X0 + 6 < x < X0 + SIZE - 6 and Z0 + 6 < z < Z0 + SIZE - 6): return
    if hard.distance(Point(x, z)) < 0.8: return
    d = np.hypot(R[:, 0] - x, R[:, 1] - z); i = int(d.argmin())
    if d[i] < half[i] + 1.2:                                  # push roadside trees back off the race line
        if d[i] < 0.1: return
        s = (half[i] + 1.3) / d[i]; x, z = R[i, 0] + (x - R[i, 0]) * s, R[i, 1] + (z - R[i, 1]) * s
        if np.hypot(R[:, 0] - x, R[:, 1] - z).min() < 3.6: return
    for t in trees:
        if math.dist((x, z), t[:2]) < max(2.2, gap * min(r, t[2])): return
    trees.append((x, z, r, k))
# the plane-tree avenue: both sides of Ruakura Lane from the Waihanga corner to the railway
rl = LineString(ways[RL]['p'])
samples = [rl.interpolate(d) for d in np.arange(0, rl.length, 0.5)]
for side in (-1, 1):
    zc = 272 if side < 0 else 276
    while zc > 24:
        c = min(samples, key=lambda q: abs(q.y - zc))
        off = 5.6 + rnd.uniform(0, 0.7)
        x, z = c.x + side * off, c.y + rnd.uniform(-1, 1)
        gap_melody = side < 0 and 50 < z < 70
        gap_track = side > 0 and 180 < z < 193
        gap_drive = side < 0 and 28 < z < 34
        if not (gap_melody or gap_track or gap_drive): add_tree(x, z, rnd.uniform(6.4, 7.6), 'p')
        zc -= rnd.uniform(9.0, 11.0)
for cx, cz, pts in views:
    for px, py, rp, k in pts: add_tree(cx + (px - 581) * M, cz + (py - 473) * M, rp * M * 0.95, k)
for e in nodes:
    if e['tags'].get('natural') == 'tree':
        x, z = e['p'][0]; add_tree(x, z, rnd.uniform(3.2, 4.6), rnd.choice('bbyn'), 1.0)
# background trees beyond the detailed area, along field boundaries
for line in [[(140, 160), (380, 134)], [(225, 190), (235, 260)], [(300, 400), (460, 440)], [(-500, -300), (-360, -400)], [(400, -430), (470, -200)], [(420, -60), (470, 120)]]:
    ln = LineString(line); d = 0
    while d < ln.length:
        q = ln.interpolate(d); add_tree(q.x + rnd.uniform(-3, 3), q.y + rnd.uniform(-3, 3), rnd.uniform(4, 7), rnd.choice('bbn')); d += rnd.uniform(11, 26)
print('trees', len(trees))

# ---------- kerbs: the outline of the asphalt ----------
kerbs = []
def rings(g):
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        yield q.exterior; yield from q.interiors
edge = box(X0 + 1, Z0 + 1, X0 + SIZE - 1, Z0 + SIZE - 1)
rail_line = LineString([p for i in (1450208805, 376634251) if i in ways for p in ways[i]['p']])
for ring in rings(asphalt.simplify(0.12)):
    if Polygon(ring).area < 4: continue
    seg = LineString(ring.coords).intersection(edge).difference(rail_line.buffer(4.5)).difference(unary_union(gravel).buffer(1) if gravel else Point(9e9, 0))
    for s in (seg.geoms if hasattr(seg, 'geoms') else [seg]):
        if s.geom_type == 'LineString' and s.length > 2: kerbs.append(flat(s.coords))

# ---------- parked cars ----------
cars = []
drive = LineString(R).buffer(5.2)
through = unary_union([LineString(e['p']).buffer(2.6) for e in ways.values() if 'highway' in e['tags'] and road_w(e) and len(e['p']) > 1])
def try_car(x, z, rot, need=True):
    c = affinity.rotate(box(-2.15, -0.92, 2.15, 0.92), rot, origin=(0, 0), use_radians=True); c = affinity.translate(c, x, z)
    if NOGO.intersects(c): return False
    if need and not ASPH.contains(c): return False
    if any(math.dist((x, z), o[:2]) < 2.35 for o in cars): return False
    if any(math.dist((x, z), t[:2]) < 2.4 for t in trees): return False
    cars.append((x, z, rot)); return True
gravel_u = unary_union(gravel) if gravel else Point(9e9, 9e9).buffer(0.1)
from shapely.prepared import prep
ASPH = prep(asphalt.union(gravel_u).buffer(0.8)); NOGO = prep(unary_union([drive, bld_union, through]))
def row(a, b, off, occ=0.75, step=2.65):
    ln = LineString([a, b]); n = int(ln.length // step); th = math.atan2(b[1] - a[1], b[0] - a[0])
    for k in range(n):
        if rnd.random() > occ: continue
        q = ln.interpolate((k + 0.5) * step); s = math.copysign(1, off)
        rot = th + math.pi / 2 + (math.pi if rnd.random() < 0.35 else 0) + rnd.uniform(-0.03, 0.03)
        try_car(q.x - math.sin(th) * off, q.y + math.cos(th) * off, rot)
for e in aisles:
    for a_, b_ in zip(e['p'], e['p'][1:]):
        if math.dist(a_, b_) > 6:
            for off in (-5.4, 5.4): row(a_, b_, off)
# car parks without mapped aisles
for a_, b_ in [((-13, -176), (-14, -244)), ((-1, -178), (-3, -244)), ((9, -190), (8, -232)), ((22, -178), (24, -240)), ((274, -227), (320, -232)), ((272, -240), (318, -246)),
               ((-60, 130), (-58, 156)), ((-78, 128), (-75, 158)), ((-96, 126), (-92, 158)), ((-118, 124), (-114, 140)), ((-140, 122), (-137, 154)), ((24, 300), (86, 298)), ((60, 312), (90, 312)), ((62, 326), (92, 326)), ((60, 345), (92, 350)), ((8, 298), (18, 320)), ((-84, 306), (-28, 304))]:
    row(a_, b_, 0.0, 0.8)
# parallel parking on the campus part of Ruakura Lane, and outside the glasshouse labs
def parallel(line, off, d0, d1, occ):
    ln = LineString(line); d = d0
    while d < d1:
        if rnd.random() < occ:
            q, q2 = ln.interpolate(d), ln.interpolate(d + 1); th = math.atan2(q2.y - q.y, q2.x - q.x)
            x, z = q.x - math.sin(th) * off, q.y + math.cos(th) * off
            if all(math.dist((x, z), o[:2]) > 5.2 for o in cars) and all(math.dist((x, z), t[:2]) > 2 for t in trees) and hard.distance(Point(x, z)) > 1.2:
                cars.append((x, z, th + (math.pi if rnd.random() < .3 else 0)))
        d += 6.2
parallel([(56, -30), (51, -81), (48, -122)], -6.4 * -1, 4, 84, 0.0)
camp = [(57.5, -34), (52.6, -81), (50, -118)]
parallel(camp, 4.2, 3, 82, 0.7)
print('cars', len(cars))

# ---------- zones ----------
Z = 1024
s = Z / SIZE
rng = np.random.default_rng(3)
noise = lambda sig: (lambda n: (n - n.min()) / (n.max() - n.min()))(gaussian_filter(rng.random((Z, Z)), sig, mode='wrap'))
dry = 0.18 + 0.35 * noise(10) + 0.12 * noise(3)
def zone(poly, value, blur=2.0):
    m = gaussian_filter(raster(Polygon(poly) if not hasattr(poly, 'area') else poly, Z).astype(float), blur); return m, value
for poly, v in [(Polygon([(92, 40), (92, 190), (120, 300), (480, 330), (480, -40)]), 0.62), (Polygon([(-190, 135), (-75, 165), (-30, 195), (0, 275), (-180, 275)]), 0.42),
                (Polygon([(-312, -246), (-250, -300), (-247, -190), (-300, -212)]), 0.95), (Polygon([(-52, -272), (-44, -300), (10, -335), (30, -300), (0, -272), (-20, -262)]), 0.72),
                (Polygon([(-420, 140), (-215, 140), (-205, 270), (-420, 270)]), 0.7), (Polygon([(335, -400), (480, -400), (480, -60), (300, -80), (332, -200)]), 0.35)]:
    m, val = zone(poly, v); dry = dry * (1 - m) + (val * (0.75 + 0.5 * noise(7))) * m
for i in ways:                                                    # sports turf is mown and green
    if ways[i]['tags'].get('sport') == 'rugby_union': m, val = zone(Polygon(ways[i]['p']), 0.05, 1); dry = dry * (1 - m) + val * m
shade = np.zeros((Z, Z))
im = Image.new('L', (Z, Z), 0); d = ImageDraw.Draw(im)
for x, z, r, k in trees: d.ellipse([((x - r * .8) - X0) * s, ((z - r * .8) - Z0) * s, ((x + r * .8) - X0) * s, ((z + r * .8) - Z0) * s], fill=210)
shade = gaussian_filter(np.asarray(im) / 255.0, 1.6)
soil = gaussian_filter(raster(gravel_u, Z).astype(float), 0.7) * 0.9
im = Image.new('L', (Z, Z), 0); d = ImageDraw.Draw(im)
for x, z, r, k in trees:
    q = 1.5 if k in 'pn' else 1.0; d.ellipse([(x - q - X0) * s, (z - q - Z0) * s, (x + q - X0) * s, (z + q - Z0) * s], fill=170)
rail_m = gaussian_filter(raster(rail_line.buffer(3.0), Z).astype(float), 0.6)
soil = np.maximum(np.maximum(soil, gaussian_filter(np.asarray(im) / 255.0, 0.8)), np.maximum(rail_m, gaussian_filter(raster(tracks, Z).astype(float), 0.8) * 0.8))
Image.fromarray((np.clip(np.stack([dry, shade, soil], 2), 0, 1) * 255).astype(np.uint8)).save(ROOT / 'src/assets/zones.png', optimize=True)

# ---------- everything else ----------
blds = []
for i, p in buildings_poly.items():
    if p.area < 30 or p.geom_type != 'Polygon': continue
    c = p.centroid
    q = p.simplify(0.25)
    ring = list(q.exterior.coords)[:-1]
    if Polygon(ring).exterior.is_ccw: ring = ring[::-1]
    d = np.hypot(R[:, 0] - c.x, R[:, 1] - c.y).min()
    blds.append({'id': i, 'p': flat(ring), 'a': r1(p.area), 'n': ways[i]['tags'].get('name', ''), 'lv': int(ways[i]['tags'].get('building:levels', 0) or 0), 'd': r1(d)})
towers = [flat(e['p'], r1) for e in nodes if e['tags'].get('power') == 'tower' and -520 < e['p'][0][0] < 560 and -470 < e['p'][0][1] < 470]
tower_set = [tuple(t) for t in towers]
lines = []
for e in ways.values():
    if e['tags'].get('power') == 'line':
        run = [min(tower_set, key=lambda t: math.dist(t, q)) for q in e['p'] if min(math.dist(t, q) for t in tower_set) < 2]
        if len(run) > 1: lines.append(flat(run, r1))
water = [flat(e['p'], r1) for e in ways.values() if e['tags'].get('natural') == 'water']
bumps = []
for e in nodes:
    if e['tags'].get('traffic_calming') == 'bump':
        x, z = e['p'][0]; d = np.hypot(R[:, 0] - x, R[:, 1] - z); i = int(d.argmin())
        if d[i] < 3: bumps.append([r2(R[i, 0]), r2(R[i, 1]), r2(math.atan2(R[min(i + 1, N), 1] - R[i - 1, 1], R[min(i + 1, N), 0] - R[i - 1, 0])), r2(half[i])])
zebra = [[r1(e['p'][0][0]), r1(e['p'][0][1])] for e in nodes if e['tags'].get('highway') == 'crossing' and e['p'][0][1] < 300 and np.hypot(R[:, 0] - e['p'][0][0], R[:, 1] - e['p'][0][1]).min() < 3]
centre = []   # painted centre lines on the wider roads
for i in (MEL, WAI1, WAI2, 48891268):
    centre.append(flat(smooth_line(ways[i]['p'], 2, 3), r1))
site = {
    'attribution': 'Map data (c) OpenStreetMap contributors, ODbL 1.0', 'extent': [X0, Z0, SIZE],
    'route': [c for k in range(N + 1) for c in (r2(R[k, 0]), r2(R[k, 1]), r2(half[k]))],
    'kerbs': kerbs, 'buildings': blds, 'trees': [[r1(x), r1(z), r1(r), k] for x, z, r, k in trees], 'cars': [[r1(x), r1(z), r2(a)] for x, z, a in cars],
    'rail': flat([p for p in LineString([(-520, 71)] + list(ways[1450208805]['p']) + list(ways[376634251]['p'])[1:]).segmentize(20).coords if -560 < p[0] < 700], r1),
    'towers': towers, 'powerLines': lines, 'water': water, 'bumps': bumps, 'zebra': zebra, 'centre': centre,
}
json.dump(site, open(ROOT / 'src/data/site.json', 'w'), separators=(',', ':'))
for f in ('src/data/site.json', 'src/assets/ground.png', 'src/assets/zones.png'): print(f, (ROOT / f).stat().st_size // 1024, 'KB')
print('buildings', len(blds), 'kerbs', len(kerbs), 'bumps', len(bumps), 'zebra', len(zebra), 'towers', len(towers))
# preview for checking by eye
if __import__('sys').argv[1:]:
    P = 1600; s = P / SIZE; g = np.asarray(Image.open(ROOT / 'src/assets/ground.png').resize((P, P)))
    im = np.full((P, P, 3), (120, 170, 90), np.uint8); im[g[..., 1] > 127] = (200, 195, 185); im[g[..., 0] > 127] = (90, 92, 98); im[g[..., 2] > 127] = (230, 225, 215)
    im = Image.fromarray(im); d = ImageDraw.Draw(im); T = lambda x, z: ((x - X0) * s, (z - Z0) * s)
    for x, z, r, k in trees: a_, b_ = T(x, z); d.ellipse([a_ - r * s, b_ - r * s, a_ + r * s, b_ + r * s], outline={'p': (0, 90, 0), 'r': (130, 40, 40), 'c': (0, 60, 60), 'y': (150, 180, 0)}.get(k, (20, 110, 30)), width=2)
    for x, z, a_ in cars: u, v = T(x, z); d.ellipse([u - 2, v - 2, u + 2, v + 2], fill=(40, 60, 200))
    d.line([T(*p) for p in R], fill=(255, 40, 40), width=2)
    im.save(__import__('sys').argv[1])
