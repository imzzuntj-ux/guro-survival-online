import json,math,xml.etree.ElementTree as ET, pathlib, collections
p=pathlib.Path('map-data.js'); text=p.read_text(); d=json.loads(text.split('=',1)[1].rstrip(';\n'));r=ET.parse('/mnt/data/map(1).osm').getroot();b={k:float(v) for k,v in r.find('bounds').attrib.items()};lat=(b['minlat']+b['maxlat'])/2;lon=(b['minlon']+b['maxlon'])/2;sy=111195;sx=sy*math.cos(math.radians(lat));ox=(b['minlon']-lon)*sx-d['bounds'][0];oz=(lat-b['maxlat'])*sy-d['bounds'][1]
xy=lambda n:[round((float(n.get('lon'))-lon)*sx-ox,1),round((lat-float(n.get('lat')))*sy-oz,1)]
nodes={n.get('id'):xy(n) for n in r.findall('node')}; labels=[];roads=[];areas=[];footprints=[];water=[];rail=[]; seen=set()
def add(name,kind,pt):
 if not name or not pt:return
 key=(name,kind); 
 if key in seen:return
 seen.add(key);labels.append([name,kind,*pt])
for e in r:
 t={a.get('k'):a.get('v') for a in e.findall('tag')};name=t.get('name:ko') or t.get('name');pts=[nodes[a.get('ref')] for a in e.findall('nd') if a.get('ref') in nodes] if e.tag=='way' else [nodes[e.get('id')]] if e.tag=='node' else []
 if not pts:continue
 pt=pts[len(pts)//2] if 'highway' in t or 'waterway' in t else [round(sum(x for x,z in pts)/len(pts),1),round(sum(z for x,z in pts)/len(pts),1)]
 if t.get('place') in ['quarter','suburb','neighbourhood']:add(name,'district',pt)
 if t.get('railway')=='station':add(name if not name or name.endswith('역') else name+'역','station',pt)
 if t.get('natural')=='peak':add(name,'peak',pt)
 if t.get('leisure') in ['stadium','park'] or t.get('amenity') in ['school','university'] or t.get('building')=='stadium':add(name,'landmark',pt)
 if len(pts)<2:continue
 if 'highway' in t and t['highway'] not in ['construction','steps']:
  k=t['highway'];major=k in ['trunk','primary','secondary','tertiary','motorway','primary_link','secondary_link'];width={'trunk':15,'primary':12,'secondary':10,'tertiary':8,'residential':5.5,'service':3.5,'footway':1.8,'path':1.8,'cycleway':2.5}.get(k,5);roads.append([width,pts]);
  if major:add(name,'road',pt)
 if 'building' in t and len(pts)>=4 and pts[0]==pts[-1]:footprints.append(pts)
 if len(pts)>=4 and pts[0]==pts[-1] and (t.get('natural') in ['wood','water'] or t.get('leisure') in ['park','pitch'] or t.get('landuse') in ['grass','village_green','recreation_ground']):areas.append(['water' if t.get('natural')=='water' else 'green',pts]);
 if t.get('waterway') in ['river','stream']:water.append([t['waterway'],pts]);add(name,'water',pt)
 if t.get('railway')=='rail':rail.append(pts)
# actual map origin
atlas={'origin':[lat-oz/sy,lon+ox/sx],'scale':[sx,sy],'labels':labels,'roads':roads,'areas':areas,'footprints':footprints,'water':water,'rail':rail}
p.write_text(text+'\nexport const mapAtlas='+json.dumps(atlas,separators=(',',':'),ensure_ascii=False)+';\n');print('atlas',len(labels),len(roads),len(areas),len(footprints),len(water),len(rail),atlas['origin']);print(collections.Counter(a[1] for a in labels));print([a for a in labels if a[1] in ['district','station','peak','water']])
