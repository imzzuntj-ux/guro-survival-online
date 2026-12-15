import json, math, subprocess
from pathlib import Path
from shapely.geometry import Polygon
from shapely.ops import triangulate
from shapely.prepared import prep
root=Path(__file__).resolve().parents[1]
areas=json.loads(subprocess.check_output(['node','--experimental-default-type=module','-e',"import {mapAtlas} from './map-data.js'; console.log(JSON.stringify(mapAtlas.areas.filter(q=>q[0]==='water')))"],cwd=root,text=True));out={}
for _,pts in areas:
 p=Polygon(pts).buffer(0)
 if p.is_empty:continue
 pp=prep(p);a,b,c,d=p.bounds
 for x in range(math.floor(a/8)*8,math.ceil(c/8)*8,8):
  for z in range(math.floor(b/8)*8,math.ceil(d/8)*8,8):
   for t in [Polygon([(x,z),(x+8,z),(x+8,z+8)]),Polygon([(x,z),(x+8,z+8),(x,z+8)])]:
    if not pp.intersects(t):continue
    q=p.intersection(t)
    if q.area<.001:continue
    arr=out.setdefault(f'{x//128},{z//128}',[])
    for tri in triangulate(q):
     if not q.covers(tri.representative_point()):continue
     for u,v in list(tri.exterior.coords)[:3]:arr.extend([round(u,3),round(v,3)])
(root/'water-data.js').write_text('export const waterTriangles='+json.dumps(out,separators=(',',':'))+';\n')
print('water chunks',len(out),'triangles',sum(len(v)//6 for v in out.values()))
