import xml.etree.ElementTree as ET, math, json, re, tarfile, io, collections, hashlib
import numpy as np
from shapely.geometry import Polygon, Point, box, LineString
from shapely.strtree import STRtree
from rasterio.io import MemoryFile
from scipy.ndimage import gaussian_filter
from pathlib import Path
import sys
osm_path=sys.argv[1] if len(sys.argv)>1 else 'map(1).osm'
dem_path=sys.argv[2] if len(sys.argv)>2 else 'rasters_COP30.tar(1).gz'
output=Path(sys.argv[3]) if len(sys.argv)>3 else Path('map-data.js')
r=ET.parse(osm_path).getroot(); tag=lambda w:{i.get('k'):i.get('v') for i in w.findall('tag')};bounds={k:float(v) for k,v in r.find('bounds').attrib.items()};lat0=(bounds['minlat']+bounds['maxlat'])/2;lon0=(bounds['minlon']+bounds['maxlon'])/2;sy=111195;sx=sy*math.cos(math.radians(lat0));nodes={n.get('id'):((float(n.get('lon'))-lon0)*sx,(lat0-float(n.get('lat')))*sy) for n in r.findall('node')};build=[];roads=[]
for w in r.findall('way'):
 t=tag(w);pts=[nodes[n.get('ref')] for n in w.findall('nd') if n.get('ref') in nodes];id=w.get('id');
 if 'building' in t and len(pts)>=4 and pts[0]==pts[-1]:
  p=Polygon(pts).buffer(0)
  if p.is_empty or p.area<4:continue
  if p.geom_type=='MultiPolygon':p=max(p.geoms,key=lambda v:v.area)
  def num(s):
   m=re.match(r'\s*(\d+(?:\.\d+)?)',s or '');return float(m[1]) if m else None
  h=num(t.get('height'));lv=num(t.get('building:levels'));src='height' if h else 'levels' if lv else 'estimated';h=h or (lv*3.1 if lv else {'apartments':21,'house':6.5,'school':12,'commercial':12,'industrial':8}.get(t['building'],9));build.append((id,p,min(140,max(2.5,h)),src))
 if 'highway' in t and len(pts)>=2 and t['highway'] not in ['construction','steps']:
  kind=t['highway'];width={'trunk':15,'primary':12,'secondary':10,'tertiary':8,'residential':5.5,'service':3.5,'footway':1.8,'path':1.8,'cycleway':2.5}.get(kind,5);roads.append((id,pts,width,kind))
idx=STRtree([b[1] for b in build]);best=None
for _,pts,w,k in roads:
 if k not in ['primary','secondary','tertiary','residential']:continue
 for a,b in zip(pts,pts[1:]):
  l=math.dist(a,b)
  if l<5:continue
  for t in [.25,.5,.75]:
   x=a[0]+(b[0]-a[0])*t;z=a[1]+(b[1]-a[1])*t
   if abs(x)>800 or abs(z)>650:continue
   p=Point(x,z);nearest=idx.nearest(p);clear=build[nearest][1].distance(p);score=min(clear,30)*3-math.hypot(x,z)*.035
   if best is None or score>best[0]:best=(score,x,z,clear)
_,ox,oz,clear=best; print('spawn',ox,oz,clear)
# Local XY in metres. Whole source grid used, terrain interpolated in game; smooth DSM lightly.
with tarfile.open(dem_path) as tf:
 with MemoryFile(tf.extractfile('output_hh.tif').read()) as mf:
  with mf.open() as ds:
   a=ds.read(1);rb=ds.bounds;res=ds.res
   a=gaussian_filter(a.astype(float),.65);a=np.maximum(0,a-2)
   dem={'w':ds.width,'h':ds.height,'x':(rb.left+res[0]/2-lon0)*sx-ox,'z':(lat0-(rb.top-res[1]/2))*sy-oz,'dx':res[0]*sx,'dz':res[1]*sy,'v':np.round(a,2).ravel().tolist()}
B=[(bounds['minlon']-lon0)*sx-ox,(lat0-bounds['maxlat'])*sy-oz,(bounds['maxlon']-lon0)*sx-ox,(lat0-bounds['minlat'])*sy-oz]; C=128;out={}; counts=collections.Counter()
def chunk(x,z):return out.setdefault(f'{x},{z}',{'b':[],'r':[]})
from shapely.affinity import translate
# footprints approximate using grid rectangles, merging contiguous strips; small buildings use a single shrunk bbox.
for id,p,h,src in build:
 p=translate(p,-ox,-oz); x0,z0,x1,z1=p.bounds
 if p.intersects(box(-7,-7,7,17)):counts['spawn_excluded']+=1;continue
 color=['#9bb1bd','#cad0cb','#b9a593','#8ea3a4','#c6bba8'][int(id)%5]; counts[src]+=1
 for cx in range(math.floor(x0/C),math.floor(x1/C)+1):
  for cz in range(math.floor(z0/C),math.floor(z1/C)+1):
   q=p.intersection(box(cx*C,cz*C,(cx+1)*C,(cz+1)*C));
   if q.area<2:continue
   bx,bz,ex,ez=q.bounds; cells=[]
   if q.area/((ex-bx)*(ez-bz))>.82 or min(ex-bx,ez-bz)<4:cells=[(bx,bz,ex,ez)]
   else:
    n=max(1,math.ceil((ez-bz)/5));m=max(1,math.ceil((ex-bx)/5));dx=(ex-bx)/m;dz=(ez-bz)/n
    for iz in range(n):
     start=None
     for ix in range(m+1):
      yes=ix<m and q.intersection(box(bx+ix*dx,bz+iz*dz,bx+(ix+1)*dx,bz+(iz+1)*dz)).area>=dx*dz*.42
      if yes and start is None:start=ix
      if not yes and start is not None:cells.append((bx+start*dx,bz+iz*dz,bx+ix*dx,bz+(iz+1)*dz));start=None
   # same building foundation reference, independent of chunk/strip
   for a,b,c,d in cells:
    if min(c-a,d-b)<.5:continue
    chunk(cx,cz)['b'].append([round((a+c)/2,2),round((b+d)/2,2),round(c-a,2),round(d-b,2),round(h,2),color,round((x0+x1)/2,2),round((z0+z1)/2,2)])
for id,pts,w,kind in roads:
 for a,b in zip(pts,pts[1:]):
  x,z=a[0]-ox,a[1]-oz; xx,zz=b[0]-ox,b[1]-oz;l=math.hypot(xx-x,zz-z);n=max(1,math.ceil(l/9));
  for i in range(n):
   t=(i+.5)/n;mx=x+(xx-x)*t;mz=z+(zz-z)*t
   if l<.2 or not (B[0]-1<=mx<=B[2]+1 and B[1]-1<=mz<=B[3]+1):continue
   chunk(math.floor(mx/C),math.floor(mz/C))['r'].append([round(mx,2),round(mz,2),w,round(l/n+.08,2),round(math.atan2(xx-x,zz-z),5)])
obj={'bounds':[round(v,2) for v in B],'dem':dem,'chunks':out,'stats':dict(counts,buildingWays=len(build),roadWays=len(roads),roadSegments=sum(len(c['r']) for c in out.values()),buildingParts=sum(len(c['b']) for c in out.values()))};print(obj['stats'],B,len(out));output.write_text('export const mapData='+json.dumps(obj,separators=(',',':'),ensure_ascii=False)+';\n')
