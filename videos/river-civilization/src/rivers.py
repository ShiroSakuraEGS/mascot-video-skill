# 由 Natural Earth 1:10m 河流中心線（公有領域）產生 rivers.js；每條線都從上游排到出海口
# 用法：python3 rivers.py ne_10m_rivers_lake_centerlines.geojson ../rivers.js
import json, sys
from math import hypot
F = json.load(open(sys.argv[1]))['features']
S = []
for f in F:
    p, g = f['properties'], f['geometry']
    if not g: continue
    for l in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        S.append((p.get('name'), p.get('name_en'), [tuple(c[:2]) for c in l]))
def chain(names, start, end, gap=0.35):
    """在這些名稱的線段裡，從 start 走到 end（允許 0.35 度（或 gap）以內的小缺口）"""
    segs = [l for n, e, l in S if n in names or e in names]
    path, cur = [start], start
    while hypot(cur[0] - end[0], cur[1] - end[1]) > 0.2 and segs:
        d, i, r = min((min((hypot(l[k][0] - cur[0], l[k][1] - cur[1]), i, k) for k in (0, -1))) for i, l in enumerate(segs))
        if d > gap: print('缺口', names, cur, d); break
        l = segs.pop(i); l = l if r == 0 else l[::-1]
        # 跳過會往回走的短碎片
        if len(l) < 12 and hypot(l[-1][0] - cur[0], l[-1][1] - cur[1]) < 0.12: continue
        path += l; cur = l[-1]
    return path
def simp(p, e):
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; L = hypot(x1 - x0, y1 - y0) or 1e-9
    d, i = max((abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / L if L > 1e-6 else hypot(x - x0, y - y0), i) for i, (x, y) in enumerate(p[1:-1], 1))
    return simp(p[:i + 1], e)[:-1] + simp(p[i:], e) if d > e else [p[0], p[-1]]
R = {
 'nile': [chain({'Albert Nile', 'Bahr el Jebel', 'El Bahr el Abyad', 'Nile'}, (31.4, 2.2), (31.2, 30.1)), chain({'Rosetta Branch'}, (31.2, 30.1), (30.4, 31.4)), chain({'Damietta Branch'}, (31.2, 30.1), (31.8, 31.5))],
 'blue': [chain({'Abay', 'El Bahr el Azraq'}, (37.4, 11.6), (32.5, 15.6), .7)],
 'tigris': [chain({'Dicle', 'Tigris'}, (39.2, 38.4), (47.4, 31.0))],
 'euphrates': [chain({'Firat', 'Al Furat', 'Euphrates'}, (41.5, 40.2), (47.5, 31.0))],
 'shatt': [chain({'Shatt al Arab'}, (47.45, 31.0), (48.5, 30.0))],
 'indus': [chain({'Indus'}, (79.7, 32.4), (67.6, 24.1))],
 'huang': [chain({'Huang'}, (96.2, 35.1), (119.0, 37.8))],
}
if __name__ == '__main__':
    for k, v in R.items(): print(k, len(v[0]), [round(c, 1) for c in v[0][0]], '->', [round(c, 1) for c in v[0][-1]])
    if len(sys.argv) > 2: open(sys.argv[2], 'w').write('// 由 src/rivers.py 產生（Natural Earth 1:10m，公有領域），上游 → 出海口\nexport const RIVERS=' + json.dumps({k: [[[round(a, 2), round(b, 2)] for a, b in simp(l, 0.03)] for l in v] for k, v in R.items()}, separators=(',', ':')) + ';\n')
