import numpy as np,json,struct,io,shutil
from PIL import Image
from pathlib import Path
root=Path('/mnt/data');out=Path(__file__).resolve().parents[1]/'assets/models';out.mkdir(exist_ok=True)
models={'BLD-001':'b2e1bdb6*.glb','BLD-002':'f261ed76*.glb','BLD-003':'46ec6363*.glb','BLD-004':'c95c68f5*.glb','BLD-005':'569da1bf*.glb','BLD-006':'modern office building*glb','BLD-007':'industrial warehouse*glb','BLD-012':'modern house*glb','VEH-001':'car.glb','VEH-002':'car2.glb','VEH-003':'car3.glb','VEH-010':'sci-fi hoverboard*glb','PKR-001':'industrial platform 3d model.glb','PKR-003':'skywalk bridge*glb','PKR-009':'industrial loading ramp*glb','PKR-011':'industrial staircase*glb','PKR-012':'industrial platform 3d model (1).glb','EQP-001':'sci-fi jetpack*glb','EQP-002':'mechanical wing jetpack*glb','PRP-006':'green tree*glb','PRP-008':'air conditioning*glb','PRP-009':'blue water tank*glb','COL-001':'urban explorer badge*glb','COL-002':'skyline token*glb','CHR-002':'07942a0b*.glb'}
report={}
for key,pat in models.items():
 fs=list(root.glob(pat));
 if not fs:continue
 f=fs[0]
 with open(f,'rb') as fd:
  fd.seek(12);n,_=struct.unpack('<II',fd.read(8));j=json.loads(fd.read(n));fd.read(8);base=fd.tell()
 p=j['meshes'][0]['primitives'][0]
 if key.startswith('CHR'):
  shutil.copy(f,out/(key+'.glb'));report[key]={'source':f.name,'triangles':j['accessors'][p['indices']]['count']//3,'bytes':f.stat().st_size};continue
 mm=np.memmap(f,mode='r',dtype=np.uint8,offset=base)
 def arr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.ndarray((a['count'],{'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]),dtype={5125:'<u4',5126:'<f4',5123:'<u2'}[a['componentType']],buffer=mm,offset=v.get('byteOffset',0)+a.get('byteOffset',0))
 pos=arr(p['attributes']['POSITION']);norm=arr(p['attributes']['NORMAL']);uv=arr(p['attributes']['TEXCOORD_0']);idx=arr(p['indices']).reshape(-1,3);lo=pos.min(0);hi=pos.max(0);res=32 if key.startswith(('BLD','PRP','COL')) else 44;step=max(hi-lo)/res;N=res+1
 q=np.floor((pos-lo)/step).astype(np.int32).clip(0,res);cell=q[:,0]+N*q[:,1]+N*N*q[:,2];del q
 count=np.bincount(cell,minlength=N**3);means=np.stack([np.bincount(cell,weights=pos[:,a],minlength=N**3)/np.maximum(1,count) for a in range(3)],axis=1).astype('f4');tri=cell[idx];valid=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,2]!=tri[:,0]);sel=idx[valid];t=tri[valid];del tri,valid
 s=np.sort(t,axis=1).astype(np.int64);codes=s[:,0]+N**3*s[:,1]+(N**3)**2*s[:,2];_,keep=np.unique(codes,return_index=True);sel=sel[keep];verts,inv=np.unique(sel,return_inverse=True);P=means[cell[verts]];U=np.array(uv[verts],dtype='f4');V=np.array(norm[verts],dtype='f4');I=inv.reshape(-1).astype('u4');del cell,sel,t,s,codes,keep
 chunks=[];views=[];access=[];offset=0
 def add(b,target=None):
  global offset
  b=bytes(b);v={'buffer':0,'byteOffset':offset,'byteLength':len(b)}
  if target:v['target']=target
  views.append(v);pad=(-len(b))%4;chunks.append(b+b'\0'*pad);offset+=len(b)+pad;return len(views)-1
 def att(a,typ,ct,target):
  v=add(a.tobytes(),target);access.append({'bufferView':v,'componentType':ct,'count':len(a),'type':typ});return len(access)-1
 ip=att(P,'VEC3',5126,34962);access[ip].update(min=P.min(0).tolist(),max=P.max(0).tolist());inn=att(V,'VEC3',5126,34962);iu=att(U,'VEC2',5126,34962);ii=att(I,'SCALAR',5125,34963)
 m=j['materials'][p['material']];ti=m.get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('index',0);im=j['images'][j['textures'][ti]['source']];v=j['bufferViews'][im['bufferView']];img=Image.open(io.BytesIO(mm[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');img.thumbnail((1024,1024));b=io.BytesIO();img.save(b,format='JPEG',quality=85);iv=add(b.getvalue());g={'asset':{'version':'2.0','generator':'SKYLINE spatial clustering'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':ip,'NORMAL':inn,'TEXCOORD_0':iu},'indices':ii,'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'roughnessFactor':.83,'metallicFactor':0},'doubleSided':True}],'textures':[{'source':0}],'images':[{'bufferView':iv,'mimeType':'image/jpeg'}],'buffers':[{'byteLength':offset}],'bufferViews':views,'accessors':access};js=json.dumps(g,separators=(',',':')).encode();js+=b' '*((-len(js))%4);dst=out/(key+'.glb');dst.write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(js)+8+offset)+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',offset,0x004e4942)+b''.join(chunks));report[key]={'source':f.name,'triangles':len(I)//3,'bytes':dst.stat().st_size,'originalTriangles':len(idx)};print(key,report[key],flush=True);(out/'manifest.json').write_text(json.dumps(report,indent=2));del mm,idx,pos,norm,uv
(out/'manifest.json').write_text(json.dumps(report,indent=2));print('DONE',len(report),flush=True)
