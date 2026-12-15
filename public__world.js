import {fitBuilding,assetDims} from './asset-fit.js';
import {waterTriangles} from './water-data.js';
import {mapData,mapAtlas} from './map-data.js';
// Axis-aligned test geometry. Coordinates are metres; +Y is up.
const labBoxes=[];
function box(x,z,w,d,h,color,label='',y=0){labBoxes.push({x,z,w,d,h,y,color,label,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top:y+h});}
// Spawn faces +Z. Stations remain distinct and accessible from the ground.
for(let i=0;i<4;i++)box(-4,8+i*5,2.7,.8,.65+i*.17,'#409b9b','VAULT');
box(5,14,.8,16,4,'#d99962','WALL RUN');box(11,20,8,.8,3.2,'#d99962','WALL');
for(let i=0;i<5;i++)box(-15,9+i*4.6,5,4,1+i*.65,'#729bbd','PLATFORM');
box(-15,35,7,7,5,'#729bbd','LEDGE');box(-15,44,7,7,5.5,'#729bbd','GAP');
box(2,35,6,6,2,'#91a5b5','STEP');box(10,35,6,6,3.5,'#729bbd','CLIMB');box(18,35,6,6,5,'#729bbd','CLIMB');
// Underpass: overhead horizontal plate and supports; slide clearance 1.0m.
box(15,6,5,4,.4,'#409b9b','SLIDE',1.02);box(12.7,6,.45,4,1.02,'#6b9396');box(17.3,6,.45,4,1.02,'#6b9396');
box(-24,22,4,11,3,'#d99962','WALL RUN');box(-30,22,4,11,3,'#d99962','WALL RUN');
box(28,18,8,8,2.4,'#91a5b5','LEDGE');box(38,18,8,8,3.3,'#729bbd','GAP');box(48,18,8,8,4,'#729bbd','GAP');
// v0.2: tall varied practice district, deliberately separate from earlier stations.
// West: terraced complex, two connected towers; the geometry itself is collidable.
for(let i=0;i<7;i++)box(-42,9+i*4.2,6,4,1.8+i*2.1,'#829cad','TERRACE');
box(-42,42,9,9,16,'#839eaf','TOWER');box(-42,53,9,9,18,'#7295aa','ROOFTOP');
box(-36,53,3,8,15,'#a9b2b4','LOWER ROOF');box(-30,53,9,9,20.2,'#869da8','TOWER');
box(-19,53,11,11,22.4,'#8194ac','TOWER');box(-6,53,12,11,24.5,'#6b8ea5','HIGH TOWER');
box(-6,53,6,6,2.2,'#a9bbbf','PENTHOUSE',24.5);box(-6,53,1.1,1.1,3.5,'#6d828d','MAST',26.7);
// East: mixed silhouettes, staggered roofs, overhead bridge and open-frame structures.
for(let i=0;i<6;i++)box(29+i*4.8,32,4.5,7,1.8+i*2.0,'#a9b7b5','STEPS');
box(58,32,9,10,13,'#8eaaa9','BUILDING');box(58,32,5,5,2,'#b2c5c3','ROOF',13);
box(72,32,11,12,16,'#87a1a4','BUILDING');box(65.2,32,5,3,.5,'#b0bbbd','SKYBRIDGE',12.5);
box(72,32,7,8,3,'#a5b3b8','PENTHOUSE',16);box(84,32,10,12,21,'#8da6b5','TOWER');
for(let i=0;i<4;i++){for(let j=0;j<2;j++)box(12+i*7,56+j*10,.85,.85,7,'#bc946f','COLUMN');box(12+i*7,61,1,11,.55,'#bc946f','BEAM',6.7);}
box(22.5,61,22,2,.55,'#a2adad','BEAM',7.25);box(22.5,66,22,2,.55,'#a2adad','BEAM',7.25);
for(let i=0;i<4;i++)box(12+i*3.5,51,3.2,3.2,1.5+i*1.5,'#b5a48f','FRAME ACCESS');
// Additional stepped roofs and street blocks give the distant skyline depth.
for(let i=0;i<6;i++){let x=-30+i*13;box(x,78,9,8,8+(i*7)%17,['#aab7bd','#91aab4','#b4b6a8'][i%3],'DISTRICT');box(x,78,5,4,1.4,'#c1c7c5','ROOFTOP',8+(i*7)%17);}
// v0.7: reproducible streamed city. Collision and visual geometry are separate.
export const CHUNK_SIZE=128, WORLD_SEED=73129, STREAM_RADIUS=2;
export const boxes=[], decorations=[], chunks=new Map(), worldItems=[], worldLandmarks=[], worldStations=[];
let collectedForRender=new Set();
export function bindCollected(ids){collectedForRender=ids;}
export function visibleItems(){return worldItems.filter(i=>!collectedForRender.has(i.id));}
let geoEnabled=false;
export function setMapEnabled(on){geoEnabled=!!on;setWorldMode(mode);}
export function mapEnabled(){return geoEnabled&&mode==='city';}
function inMapChunk(cx,cz){const [a,b,c,d]=mapData.bounds;return (cx+.5)*128>=a&&(cx+.5)*128<c&&(cz+.5)*128>=b&&(cz+.5)*128<d;}
export function isMapChunk(cx,cz){return mapEnabled()&&inMapChunk(cx,cz);}
function rawTerrain(x,z){const [a,b,c,d]=mapData.bounds;if(x<a||x>c||z<b||z>d)return 0;const m=mapData.dem,xx=Math.max(0,Math.min(m.w-1,(x-m.x)/m.dx)),zz=Math.max(0,Math.min(m.h-1,(z-m.z)/m.dz)),i=Math.floor(xx),j=Math.floor(zz),u=xx-i,v=zz-j,i1=Math.min(i+1,m.w-1),j1=Math.min(j+1,m.h-1);const h=(m.v[j*m.w+i]*(1-u)+m.v[j*m.w+i1]*u)*(1-v)+(m.v[j1*m.w+i]*(1-u)+m.v[j1*m.w+i1]*u)*v;const edge=Math.min(1,Math.min(x-a,c-x,z-b,d-z)/100);return h*edge;}
const startHeight=rawTerrain(0,0);
function terrainSample(x,z){const t=Math.max(0,Math.min(1,(Math.hypot(x,z)-22)/30));return startHeight*(1-t)+rawTerrain(x,z)*t;}
export function terrainHeight(x,z){if(!mapEnabled())return 0;const a=Math.floor(x/8)*8,b=Math.floor(z/8)*8,u=(x-a)/8,v=(z-b)/8;const h00=terrainSample(a,b),h10=terrainSample(a+8,b),h01=terrainSample(a,b+8),h11=terrainSample(a+8,b+8);return u>=v?h00+(h10-h00)*u+(h11-h10)*v:h00+(h01-h00)*v+(h11-h01)*u;}
export function terrainVertices(cx,cz){const out=[];for(let i=0;i<16;i++)for(let j=0;j<16;j++){const x=cx*128+i*8,z=cz*128+j*8,a=[x,terrainHeight(x,z),z],b=[x+8,terrainHeight(x+8,z),z],c=[x+8,terrainHeight(x+8,z+8),z+8],d=[x,terrainHeight(x,z+8),z+8];out.push(...a,...c,...b,...a,...d,...c);}return out;}
// Clip each rounded road strip to the same terrain triangles used by the ground mesh.
function clipRoad(poly,a,b){const out=[],cross=(p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);for(let i=0;i<poly.length;i++){const u=poly[i],v=poly[(i+1)%poly.length],du=cross(u),dv=cross(v);if(du>=-1e-7)out.push(u);if((du>0&&dv<0)||(du<0&&dv>0)){const t=du/(du-dv);out.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]);}}return out;}
const landAreas=mapAtlas.areas.map(([k,pts])=>({k,pts,minX:Math.min(...pts.map(q=>q[0])),maxX:Math.max(...pts.map(q=>q[0])),minZ:Math.min(...pts.map(q=>q[1])),maxZ:Math.max(...pts.map(q=>q[1]))}));
export function landContains(a,x,z){let inside=false;for(let i=0,j=a.pts.length-1;i<a.pts.length;j=i++){const u=a.pts[i],v=a.pts[j];if((u[1]>z)!==(v[1]>z)&&x<(v[0]-u[0])*(z-u[1])/(v[1]-u[1])+u[0])inside=!inside;}return inside;}
export function waterAt(x,z){return landAreas.some(a=>a.k==='water'&&x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ&&landContains(a,x,z));}
export function riverVertices(cx,cz){const q=waterTriangles[chunkKey(cx,cz)]||[],out=[];for(let i=0;i<q.length;i+=2)out.push(q[i],terrainHeight(q[i],q[i+1])+.24,q[i+1]);return out;}
export function waterAreas(){return landAreas.filter(a=>a.k==='water');}
export function terrainSurfaces(cx,cz){const v=terrainVertices(cx,cz),out=[[],[],[],[]],areas=landAreas.filter(a=>a.maxX>=cx*128&&a.minX<=(cx+1)*128&&a.maxZ>=cz*128&&a.minZ<=(cz+1)*128);for(let i=0;i<v.length;i+=9){const x=(v[i]+v[i+3]+v[i+6])/3,z=(v[i+2]+v[i+5]+v[i+8])/3,y=(v[i+1]+v[i+4]+v[i+7])/3;let k=y>42?1:0;for(const a of areas){if(x<a.minX||x>a.maxX||z<a.minZ||z>a.maxZ||!landContains(a,x,z))continue;k=a.k==='water'?3:2;if(k===3)break;}out[k].push(...v.slice(i,i+9));}return out;}
export function roadVertices(r){const [x,z,w,d,f]=r,co=Math.cos(f),si=Math.sin(f),p=(u,v)=>[x+u*co+v*si,z-u*si+v*co];const radius=Math.min(w/2,d/3,.75),poly=[p(-w/2,-d/2+radius),p(-w/2+radius,-d/2-.12),p(w/2-radius,-d/2-.12),p(w/2,-d/2+radius),p(w/2,d/2-radius),p(w/2-radius,d/2+.12),p(-w/2+radius,d/2+.12),p(-w/2,d/2-radius)];const out=[],minX=Math.floor(Math.min(...poly.map(q=>q[0]))/8)*8,maxX=Math.max(...poly.map(q=>q[0])),minZ=Math.floor(Math.min(...poly.map(q=>q[1]))/8)*8,maxZ=Math.max(...poly.map(q=>q[1]));const vert=q=>[q[0],terrainHeight(q[0],q[1])+.065+(w>=7?.024:w>=4?.012:0),q[1]];for(let X=minX;X<maxX;X+=8)for(let Z=minZ;Z<maxZ;Z+=8)for(const t of [[[X,Z],[X+8,Z],[X+8,Z+8]],[[X,Z],[X+8,Z+8],[X,Z+8]]]){let c=poly;for(let i=0;i<3&&c.length;i++)c=clipRoad(c,t[i],t[(i+1)%3]);for(let i=1;i+1<c.length;i++)out.push(...vert(c[0]),...vert(c[i+1]),...vert(c[i]));}return out;}
export function nearbyRoads(x,z,range=100){const out=[];for(const c of chunks.values())if(c.roads)for(const r of c.roads)if(Math.abs(r[0]-x)<range&&Math.abs(r[1]-z)<range)out.push(r);return out;}
let mode='city', centerX=NaN,centerZ=NaN, worldVersion=0;
const chunkKey=(x,z)=>`${x},${z}`;
function hash(x,z,s){let n=Math.imul(x|0,0x9e3779b1)^Math.imul(z|0,0x85ebca77)^s;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;}
function rngFor(x,z,seed){let n=hash(x,z,seed);return ()=>{n=(n+0x6d2b79f5)|0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const palettes=[['#9bb1bd','#cad0cb','#b9a593','#8ea3a4','#c6bba8'],['#a4b7c4','#b8c2d1','#a8b0aa','#c9c4b7','#91aeb7'],['#c1a08c','#a6b4b7','#c5c6b4','#a2a69e','#b1bdc8']];
function geo(x,z,w,d,h,color,label='',y=0){return {x,z,w,d,h,y,color,label,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top:y+h};}
function generateProceduralChunk(cx,cz,seed=WORLD_SEED){const r=rngFor(cx,cz,seed),solid=[],decor=[],items=[],landmarks=[],stations=[],ox=cx*128,oz=cz*128;const choose=a=>a[Math.floor(r()*a.length)];const add=(x,z,w,d,h,c,label='',y=0)=>solid.push(geo(x,z,w,d,h,c,label,y));const detail=(x,z,w,d,h,c,y=0)=>decor.push(geo(x,z,w,d,h,c,'',y));const palette=palettes[hash(Math.floor(cx/3),Math.floor(cz/3),seed)%palettes.length];
// 64m street grid. Road strips meet at chunk borders; no gaps or collision walls.
for(let i=0;i<2;i++){let a=i*64;detail(ox+a+2.5,oz+64,5,128,.025,'#77868d',-.018);detail(ox+a+61.5,oz+64,5,128,.025,'#77868d',-.018);detail(ox+64,oz+a+2.5,128,5,.024,'#77868d',-.016);detail(ox+64,oz+a+61.5,128,5,.024,'#77868d',-.016);}
for(let bx=0;bx<2;bx++)for(let bz=0;bz<2;bz++){
 const X=ox+bx*64,Z=oz+bz*64;detail(X+32,Z+32,53,53,.025,'#bec5bf',-.009);
 const special=landmarkBlock(cx,cz,seed);if(special&&special.bx===bx&&special.bz===bz){buildLandmark(X,Z,special.type,`${seed}:${cx},${cz}:${bx},${bz}`,add,detail,items,landmarks);continue;}
 // Outdoor stunt parks replace all former indoor stations.
 if((cx===-1&&cz===0&&bx===1&&bz===0)||(bx===1&&bz===1&&hash(cx,cz,seed)%4===0)){
  const x=X+32,z=Z+32,id=`stunt:${seed}:${cx},${cz}:${bx},${bz}`;
  stations.push({id,kind:'stunt',x,z,entryX:x,entryZ:z-20});
  detail(x,z,53,53,.04,'#799aa6',.005);detail(x,z,43,43,.025,'#536e80',.043);
  for(const q of [-1,1]){for(let j=0;j<7;j++)detail(x+q*21,z-18+j*6,.6,3,.04,'#ffca58',.08);add(x+q*18,z+12,4,12,1.1,'#b0bbc0','STUNT PLATFORM');add(x+q*18,z+12,3.3,6,1.1,'#e8b65b','STUNT PLATFORM',1.1);}
  for(let j=0;j<5;j++)add(x-10+j*5,z+19,4.6,4,1.2+j*.85,'#819fb0','STUNT STEPS');
  for(const q of [-1,1]){add(x+q*6,z+4,1.1,1.1,5.5,'#74d1cb','STUNT ARCH');}add(x,z+4,13,1.1,.55,'#74d1cb','STUNT ARCH',5.5);
  add(x-22,z-22,1,1,8,'#f6bb4b','STUNT BEACON');add(x-22,z-22,2,2,1,'#ffe780','STUNT BEACON',8);
  continue;
 }
 // Four parcels per block. Two accessible low/mid buildings form a small linked roof network.
 const entries=[];const district=r(),accessBase=choose([4.8,6,7.2,8.4,9.6]);
 for(let lx=0;lx<2;lx++)for(let lz=0;lz<2;lz++){
  const x=X+19+lx*26,z=Z+19+lz*26,c=choose(palette),roof='#d1d6ce',w=16+r()*4,d=16+r()*4;
  const accessible=lz===0, h=accessible?(accessBase+lx*1.2):Math.round((district>.55?13:9)+r()*(district>.55?10:9));
  const terraced=!accessible&&r()<.24;
  const baseH=terraced?7.2:h;
  if(terraced){ // Six broad, offset tiers. Start from street and move up in <=1.2m increments.
   for(let t=0;t<6;t++)add(x,z,w-t*2.35,d-t*2.35,1.2,t%2===0?c:'#b4c5bd',t===0?'BUILDING':'ROOF TERRACE',1.2*t);
  }else add(x,z,w,d,h,c,'BUILDING');entries.push({x,z,w,d,h:baseH,c,terraced});
  if(accessible){ // Exterior staircase: each step has ≤1.2 m rise and sufficient landing depth.
   const count=Math.round(h/1.2),rise=h/count,stepW=2.1,stepD=Math.min(2.4,d/count);const wallX=x+(lx===0?-1:1)*(w/2+stepW/2);for(let k=0;k<count;k++){const zz=z-d/2+stepD/2+k*stepD;add(wallX,zz,stepW,stepD,rise*(k+1),'#aab7b9','ROOF ACCESS');}
   if(lx===1&&district>.42){const tiers=5+Math.floor(r()*3),run=Math.min(1.85,(d-4)/tiers);for(let t=0;t<tiers;t++){const remaining=d-4-t*run;add(x,z+d/2-remaining/2-1,w*.54,remaining,1.2,'#b6c6c5','ROOF TERRACE',h+t*1.2);}}else add(x,z+2,3,3,.55,'#8faaa9','ROOFTOP UNIT',h);
  }else if(!terraced){ // Varied massing: set-back tower, stepped terrace, offset rooftop, twin volumes.
   let kind=Math.floor(r()*4),base=h;
   if(kind===0){let dh=2+r()*4;add(x,z,w*.7,d*.76,dh,choose(palette),'SETBACK',base);base+=dh;add(x,z,w*.40,d*.4,3.5,roof,'CROWN',base);}
   if(kind===1){let dh=2+r()*3;add(x-w*.12,z,w*.70,d*.68,dh,c,'TERRACE',base);add(x-w*.12,z,w*.43,d*.44,3.8,roof,'PENTHOUSE',base+dh);}
   if(kind===2){add(x-w*.24,z,w*.44,d*.7,2+r()*4,c,'TWIN TOWER',base);add(x+w*.24,z,w*.44,d*.7,2+r()*3,choose(palette),'TWIN TOWER',base);}
   if(kind===3){add(x,z,w*.45,d*.42,2.5,roof,'ROOF CORE',base);add(x,z,.6,.6,3.0,'#758b96','MAST',base+2.5);}
  }
  // Simple facade strips are render-only, not physical obstacles.
  const n=terraced?0:Math.max(1,Math.floor(h/4));for(let k=0;k<n;k++){let yy=1.8+k*4;detail(x,z-d/2-.022,w*.72,.05,1.15,'#718b9b',yy);detail(x+w/2+.022,z,.05,d*.72,1.15,'#7f98a5',yy);detail(x,z+d/2+.022,w*.72,.05,1.15,'#849da8',yy);detail(x-w/2-.022,z,.05,d*.72,1.15,'#718b9b',yy);}
 }
 const a=entries[0],b=entries[2],gap=b.x-b.w/2-(a.x+a.w/2);add((a.x+a.w/2+b.x-b.w/2)/2,a.z,gap+.12,3.8,.38,'#97b3b4','SKYBRIDGE',a.h-.38);
 // A second axis of roof travel where compatible roof heights permit it.
 const rear=entries[1];if(rear.terraced&&Math.abs(rear.h-a.h)<=2.4){const from=a.z+a.d/2,to=rear.z-(rear.d-5*2.35)/2,len=to-from,n=Math.max(2,Math.ceil(len/3.2));for(let k=0;k<n;k++){const top=a.h+(rear.h-a.h)*(k+1)/(n+1);add(a.x,from+(k+.5)*len/n,2.8,len/n+.04,.4,'#96b7b3','SKYBRIDGE',top-.4);}}
 // Optional rooftop/ground detours. A distinct collectible on an accessible roof.
 const id=`${seed}:${cx},${cz}:${bx},${bz}`;
 items.push({id:id+':badge',type:'badge',name:'도시 배지',x:a.x-2,z:a.z-3,y:a.h+.72});
 if(hash(cx*2+bx,cz*2+bz,seed^0x5511)%12===0){
   // Leave the south side open; this small tucked-away rooftop is approachable from the existing stairs.
   const xx=a.x+3,zz=a.z-4,yy=a.h;
   add(xx,zz+1.8,4,.32,2.2,'#4e8790','HIDDEN SCREEN',yy);
   add(xx+2,zz,.32,3.5,2.2,'#4e8790','HIDDEN SCREEN',yy);
   landmarks.push({id:id+':hideout',type:'hideout',name:'도시의 틈새',x:xx,z:zz,y:yy,radius:2.1});
   items.push({id:id+':shard',type:'shard',name:'네온 파편',x:xx,z:zz,y:yy+.8});
 }
 // Small extra buildings on vacant parcels, preserving the main roof links and paths.
 for(const [xx,zz] of [[X+32,Z+49],[X+32,Z+42],[X+14,Z+32],[X+49,Z+32]]){const w=4.8,d=5.2,h=4.2+r()*3.6,q=geo(xx,zz,w,d,h,choose(palette),'BUILDING');if(!solid.some(b=>b.minX<q.maxX+1.1&&b.maxX>q.minX-1.1&&b.minZ<q.maxZ+1.1&&b.maxZ>q.minZ-1.1)){solid.push(q);if(r()<.7)detail(xx,zz,2.4,2.1,.5,'#adbdbe',h);}}
 // Street-level play elements, placed in the central alley and not on main roads.
 if(r()<.75)add(X+32,Z+33,1.2,3.3,.75,'#69a6a3','VAULT');if(r()<.6)add(X+32,Z+39,.8,4,2.5,'#bd9b79','WALL');
 // Sparse street lines, fixed to global grid. Decorative only.
 for(let k=0;k<4;k++){detail(X+8+k*16,Z+1.9,3,.18,.012,'#d7ded7',.010);detail(X+1.9,Z+8+k*16,.18,3,.012,'#d7ded7',.010);}
 }
 if(cx===0&&cz===0)items.push({id:`${seed}:starter-badge`,type:'badge',name:'첫 도시 배지',x:.4,z:8,y:.8});
 // Fill side alleys with compact, varied buildings while keeping the 64m road grid clear.
 for(let bx=0;bx<2;bx++)for(let bz=0;bz<2;bz++){const X=ox+bx*64,Z=oz+bz*64;if(stations.some(a=>Math.abs(a.x-X-32)<31&&Math.abs(a.z-Z-32)<31)||landmarks.some(a=>Math.abs(a.x-X-32)<35&&Math.abs(a.z-Z-32)<35))continue;let count=0;const slots=[];for(let i=0;i<9;i++)for(let j=0;j<9;j++)slots.push([X+8+i*6+(r()-.5)*2,Z+8+j*6+(r()-.5)*2,r()]);slots.sort((a,b)=>a[2]-b[2]);for(const [x,z] of slots){if(count>=19)break;if(Math.hypot(x,z)<15)continue;const q=geo(x,z,3.8+r()*2,3.8+r()*2,5+r()*9,choose(palette),'BUILDING');if(q.minX<X+6||q.maxX>X+58||q.minZ<Z+6||q.maxZ>Z+58||solid.some(b=>overlapsRect(q,b,.85)))continue;const f=fitBuilding(q);if(f){q.assetId=f.id;q.assetTurn=f.turn;Object.assign(q,{w:f.w,d:f.d,h:f.h,minX:x-f.w/2,maxX:x+f.w/2,minZ:z-f.d/2,maxZ:z+f.d/2,top:q.y+f.h});}solid.push(q);count++;}}
 return {key:chunkKey(cx,cz),cx,cz,solid,decor,items,landmarks,stations};}

// Gameplay height compression, not a claim about surveyed building heights.
export function gameBuildingHeight(h){return Math.min(30,h<=14?h:14+(h-14)*.32);}
function overlapsRect(q,b,pad=0){return q.minX<b.maxX+pad&&q.maxX>b.minX-pad&&q.minZ<b.maxZ+pad&&q.maxZ>b.minZ-pad;}
function roadIntersects(q,r,pad=1.6){const [x,z,w,d,f]=r,co=Math.cos(f),si=Math.sin(f),dx=q.x-x,dz=q.z-z,hw=q.w/2+pad,hd=q.d/2+pad;return Math.abs(dx*co-dz*si)<w/2+hw*Math.abs(co)+hd*Math.abs(si)&&Math.abs(dx*si+dz*co)<d/2+hw*Math.abs(si)+hd*Math.abs(co)&&Math.abs(dx)<hw+Math.abs(co)*w/2+Math.abs(si)*d/2&&Math.abs(dz)<hd+Math.abs(si)*w/2+Math.abs(co)*d/2;}
function mapInfill(cx,cz,solid,seed){const ox=cx*128,oz=cz*128,r=rngFor(cx,cz,seed^0x1122),near=[],roads=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const c=mapData.chunks[chunkKey(cx+dx,cz+dz)];if(!c)continue;for(const [x,z,w,d] of c.b)near.push(geo(x,z,w,d,1,''));roads.push(...c.r);}const areas=landAreas.filter(a=>a.maxX>ox&&a.minX<ox+128&&a.maxZ>oz&&a.minZ<oz+128);const rail=[];for(const pts of [...mapAtlas.rail,...mapAtlas.water.map(q=>q[1])])for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(x+d/2>ox-12&&x-d/2<ox+140&&z+d/2>oz-12&&z-d/2<oz+140)rail.push([x,z,5,d,Math.atan2(b[0]-a[0],b[1]-a[1])]);}
 let count=0;const candidates=[];for(let i=0;i<25;i++)for(let j=0;j<25;j++)candidates.push([ox+4+i*5+(r()-.5)*3.6,oz+4+j*5+(r()-.5)*3.6,r()]);candidates.sort((a,b)=>a[2]-b[2]);for(const [x,z] of candidates){if(count>=95)break;if(Math.hypot(x,z)<15)continue;const [a,b,c,d]=mapData.bounds;if(x<a+8||x>c-8||z<b+8||z>d-8)continue;const w=3.4+r()*3.5,dep=3.4+r()*3.5,h=4.6+r()*9.4,q=geo(x,z,w,dep,h,palettes[0][Math.floor(r()*5)],'INFILL BUILDING');if(near.some(b=>overlapsRect(q,b,.75))||solid.some(b=>overlapsRect(q,b,.75)))continue;if(roads.some(b=>roadIntersects(q,b,.7))||rail.some(b=>roadIntersects(q,b,2.2)))continue;if(!near.some(b=>Math.hypot(Math.max(0,b.minX-x,x-b.maxX),Math.max(0,b.minZ-z,z-b.maxZ))<25)&&!roads.some(b=>Math.hypot(x-b[0],z-b[1])<24))continue;const samples=[[x,z],[q.minX,q.minZ],[q.minX,q.maxZ],[q.maxX,q.minZ],[q.maxX,q.maxZ]];if(areas.some(a=>overlapsRect(q,a,1)&& (samples.some(([xx,zz])=>landContains(a,xx,zz))||a.pts.some(([xx,zz])=>xx>=q.minX&&xx<=q.maxX&&zz>=q.minZ&&zz<=q.maxZ))))continue;const hs=samples.map(([xx,zz])=>terrainHeight(xx,zz));if(Math.max(...hs)-Math.min(...hs)>2.8)continue;const base=hs[0],top=base+h;const obj=geo(x,z,w,dep,top-Math.min(...hs)+.18,q.color,q.label,Math.min(...hs)-.18);obj.parentKey='infill:'+cx+','+cz+':'+count;solid.push(obj);count++;}return count;}
function addMapParkour(cx,cz,solid,decor,items,seed){
 const orig=solid.slice(),groups=new Map(), key=b=>b.parentKey;for(const b of orig){if(!groups.has(key(b)))groups.set(key(b),[]);groups.get(key(b)).push(b);}const all=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const d=mapData.chunks[chunkKey(cx+dx,cz+dz)];if(d&&(dx||dz))for(const [x,z,w,hz,h,c,bx,bz] of d.b)all.push({minX:x-w/2,maxX:x+w/2,minZ:z-hz/2,maxZ:z+hz/2,top:terrainHeight(bx,bz)+gameBuildingHeight(h)});}const roads=[];for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)roads.push(...(mapData.chunks[chunkKey(cx+dx,cz+dz)]?.r||[]));
 const clear=(q,road=true)=>!all.some(b=>q.minX<b.maxX-.04&&q.maxX>b.minX+.04&&q.minZ<b.maxZ-.04&&q.maxZ>b.minZ+.04&&q.y<b.top-.04)&&!solid.some(b=>q.minX<b.maxX-.04&&q.maxX>b.minX+.04&&q.minZ<b.maxZ-.04&&q.maxZ>b.minZ+.04&&q.y<b.top-.04&&q.top>b.y+.04)&&(!road||!roads.some(([x,z,w,d,f])=>{if(w<3.5)return false;const dx=q.x-x,dz=q.z-z,co=Math.cos(f),si=Math.sin(f);return Math.abs(dx*co-dz*si)<w/2+Math.hypot(q.w,q.d)*.36&&Math.abs(dx*si+dz*co)<d/2+Math.hypot(q.w,q.d)*.36;}));
 let count=0;const roofs=[];for(const parts of groups.values()){const b=parts.slice().sort((a,b)=>b.w*b.d-a.w*a.d)[0];if(!b||b.w<4||b.d<4)continue;const top=b.top;roofs.push(b);if(count>=16)continue;const minX=Math.min(...parts.map(q=>q.minX)),maxX=Math.max(...parts.map(q=>q.maxX)),minZ=Math.min(...parts.map(q=>q.minZ)),maxZ=Math.max(...parts.map(q=>q.maxZ));if(minX<cx*128+3||maxX>(cx+1)*128-3||minZ<cz*128+3||maxZ>(cz+1)*128-3)continue;let made=false;
 for(const side of [0,1,2,3]){if(made)break;const alongZ=side<2,sideSign=side%2?1:-1,edge=alongZ?(sideSign>0?b.maxX:b.minX):(sideSign>0?b.maxZ:b.minZ),length=alongZ?b.d:b.w,baseAlong=alongZ?b.minZ:b.minX;const ox=alongZ?edge+sideSign*1.12:baseAlong+1.25,oz=alongZ?baseAlong+1.25:edge+sideSign*1.12,base=terrainHeight(ox,oz),rise=top-base,n=Math.ceil(rise/1.15);if(n<2||n>22||length<2.25*n)continue;const step=length/n,route=[];
 for(let j=0;j<n;j++){let along=baseAlong+(j+.5)*step,x=alongZ?edge+sideSign*1.12:along,z=alongZ?along:edge+sideSign*1.12,y=base+(j+1)*rise/n;let q=geo(x,z,alongZ?2.24:step,alongZ?step:2.24,.42,'#a5c6c2','ROOF ACCESS',y-.42);if(!clear(q)){route.length=0;break;}route.push(q);}if(route.length===n){solid.push(...route);const q=route[0];decor.push(geo(q.x,q.z,.65,.65,.08,'#39d8c6','ROUTE MARK',q.top+.015));items.push({id:`roof:${cx},${cz}:${b.parentKey}`,type:'badge',name:'옥상 배지',x:b.x,z:b.z,y:top+.75});count++;made=true;}}
 // Compact two-column switchback platforms for short facades; each revisit has 2.24m vertical clearance.
 if(!made&&count<16){for(const side of [0,1,2,3]){if(made)break;const az=side<2,sign=side%2?1:-1,edge=az?(sign>0?maxX:minX):(sign>0?maxZ:minZ),along=az?b.z:b.x;if((az?b.d:b.w)<5.5)continue;const base=terrainHeight(az?edge+sign*1.15:along,az?along:edge+sign*1.15),rise=top-base,n=Math.ceil(rise/1.2);if(n<3||n>14||rise/n<1.08)continue;let route=[];for(let j=0;j<n;j++){const v=along+(j%2?1.15:-1.15),x=az?edge+sign*1.13:v,z=az?v:edge+sign*1.13,yy=base+(j+1)*rise/n;const q=geo(x,z,az?2.26:2.1,az?2.1:2.26,.28,'#93bab6','ROOF ACCESS',yy-.28);if(!clear(q)||yy<terrainHeight(x,z)+.25){route=[];break;}route.push(q);}if(route.length===n){solid.push(...route);const q=route[0];decor.push(geo(q.x,q.z,.65,.65,.08,'#39d8c6','ROUTE MARK',q.top+.015));items.push({id:`roof:${cx},${cz}:${b.parentKey}`,type:'badge',name:'옥상 배지',x:b.x,z:b.z,y:top+.75});count++;made=true;}}}
 // Rooftop low obstacles: optional vault/step, never on the access path.
 if(b.w>=7&&b.d>=7&&count<7){const q=geo(b.x,b.z,Math.min(3,b.w*.32),Math.min(3,b.d*.32),.85,'#91aaa9','ROOF TERRACE',top);if(clear(q,false))solid.push(q);}}
 let links=0;for(let i=0;i<roofs.length&&links<6;i++)for(let j=i+1;j<roofs.length&&links<6;j++){const a=roofs[i],b=roofs[j];if(a.parentKey===b.parentKey||Math.abs(a.top-b.top)>1.0)continue;const z0=Math.max(a.minZ,b.minZ),z1=Math.min(a.maxZ,b.maxZ),x0=Math.max(a.minX,b.minX),x1=Math.min(a.maxX,b.maxX);let q=null;const h=Math.min(a.top,b.top);if(z1-z0>=2.8){const left=a.x<b.x?a:b,right=left===a?b:a,g=right.minX-left.maxX;if(g>=1&&g<=10)q=geo((left.maxX+right.minX)/2,(z0+z1)/2,g,2.6,.35,'#8ab1ad','SKYBRIDGE',h-.35);}else if(x1-x0>=2.8){const left=a.z<b.z?a:b,right=left===a?b:a,g=right.minZ-left.maxZ;if(g>=1&&g<=10)q=geo((x0+x1)/2,(left.maxZ+right.minZ)/2,2.6,g,.35,'#8ab1ad','SKYBRIDGE',h-.35);}if(q&&h>terrainHeight(q.x,q.z)+4.8&&clear(q,false)){solid.push(q);links++;}}
}

function generateBaseChunk(cx,cz,seed=WORLD_SEED){if(!isMapChunk(cx,cz)){const c=generateProceduralChunk(cx,cz,seed);if(mapEnabled()){for(const b of [...c.solid,...c.decor]){const dh=terrainHeight(b.x,b.z);b.y+=dh;b.top+=dh;}for(const i of [...c.items,...c.landmarks])i.y+=terrainHeight(i.x,i.z);}return c;}const data=mapData.chunks[chunkKey(cx,cz)]||{b:[],r:[]},solid=[],decor=[],items=[],landmarks=[],stations=[];for(const [x,z,w,d,h,color,bx,bz] of data.b){const base=terrainHeight(bx,bz),top=base+gameBuildingHeight(h);const bottom=Math.min(base,terrainHeight(x,z),terrainHeight(x-w/2,z-d/2),terrainHeight(x+w/2,z+d/2))-.15;const q=geo(x,z,w,d,top-bottom,color,'OSM BUILDING',bottom);q.parentKey=bx+','+bz;solid.push(q);}mapInfill(cx,cz,solid,seed);for(const b of solid){const f=fitBuilding(b);if(f){b.assetId=f.id;b.assetTurn=f.turn;Object.assign(b,{w:f.w,d:f.d,h:f.h,minX:b.x-f.w/2,maxX:b.x+f.w/2,minZ:b.z-f.d/2,maxZ:b.z+f.d/2,top:b.y+f.h});}}addMapParkour(cx,cz,solid,decor,items,seed);const special=landmarkBlock(cx,cz,seed);const r=rngFor(cx,cz,seed);if(special&&!(cx===0&&cz===0)){const X=cx*128+special.bx*64,Z=cz*128+special.bz*64;/* Keep actual footprints intact: only place landmark on a vacant parcel. */if(!solid.some(b=>b.maxX>X+4&&b.minX<X+60&&b.maxZ>Z+4&&b.minZ<Z+60)){const base=terrainHeight(X+32,Z+32);buildLandmark(X,Z,special.type,`${seed}:${cx},${cz}:map`,(x,z,w,d,h,c,l,y=0)=>solid.push(geo(x,z,w,d,h,c,l,base+y)),(x,z,w,d,h,c,y=0)=>decor.push(geo(x,z,w,d,h,c,'',base+y)),items,landmarks);for(const i of [...items,...landmarks])i.y+=base;}}if(cx===0&&cz===0){items.push({id:`${seed}:map-starter`,type:'badge',name:'첫 도시 배지',x:.4,z:8,y:terrainHeight(.4,8)+.8});}if((cx===0&&cz===0)||hash(cx,cz,seed)%5===0){const candidates=cx===0&&cz===0?[[0,18],[14,12]]:data.r.filter(q=>q[2]>=5).map(q=>[q[0],q[1]]);const q=candidates.find(([x,z])=>!solid.some(b=>b.maxX>x-9&&b.minX<x+9&&b.maxZ>z-9&&b.minZ<z+9));if(q){const [x,z]=q,base=terrainHeight(x,z);stations.push({id:`stunt:map:${cx},${cz}`,kind:'stunt',x,z,entryX:x,entryZ:z-6});decor.push(geo(x,z,16,16,.06,'#799aa6','PARK',base+.025));for(let i=0;i<3;i++)solid.push(geo(x-5+i*5,z+5,3,3,.9+i*.8,'#819fb0','STUNT STEPS',base));}}return {key:chunkKey(cx,cz),cx,cz,solid,decor,items,landmarks,stations,roads:data.r,map:true};}
// Seeded decoration, with conservative solid collision proxies.
export function generateChunk(cx,cz,seed=WORLD_SEED){const c=generateBaseChunk(cx,cz,seed);if(!c.map)return c;const r=rngFor(cx,cz,seed^0x8239),solid=c.solid,roads=c.roads||[],ox=cx*128,oz=cz*128;
const clear=q=>!solid.some(b=>overlapsRect(q,b,.4)&&q.y<b.top+.02&&q.top>b.y+.02);
const groundClear=q=>clear(q)&&!waterAt(q.x,q.z)&&!roads.some(b=>roadIntersects(q,b,.7));
const roofs=solid.filter(b=>['OSM BUILDING','INFILL BUILDING'].includes(b.label)&&b.w>=6&&b.d>=6).sort((a,b)=>a.x-b.x||a.z-b.z);
for(const b of roofs){if(r()>.48)continue;const w=1.2+r()*1.3,d=1.15+r(),x=b.x+(r()-.5)*(b.w-w-1),z=b.z+(r()-.5)*(b.d-d-1);const q=geo(x,z,w,d,.8+r()*.65,'#9ca6a4',r()<.75?'HVAC':'WATER TANK',b.top+.03);if(clear(q))solid.push(q);}
for(let i=0,n=0;i<90&&n<9;i++){let x=ox+5+r()*118,z=oz+5+r()*118,y=terrainHeight(x,z);if(Math.hypot(x,z)<15)continue;let q=geo(x,z,1.5,1.5,3.8+r()*2.2,'#608c57','TREE',y);if(groundClear(q)){solid.push(q);n++;}}
// Additional suspended stepping platforms connect close rooftops at staggered heights.
let sideRoutes=0;for(const b of roofs){if(sideRoutes>=8||b.top-terrainHeight(b.x,b.z)<5||r()>.7)continue;const sides=[0,1,2,3].map(v=>[v,r()]).sort((a,b)=>a[1]-b[1]).map(q=>q[0]);for(const side of sides){const az=side<2,sign=side%2?1:-1,edge=az?(sign>0?b.maxX:b.minX):(sign>0?b.maxZ:b.minZ),len=az?b.d:b.w;if(len<5.5)continue;const start=az?b.z:b.x,path=[];for(let k=0;k<3;k++){const along=start+(k-1)*1.8,x=az?edge+sign*1.15:along,z=az?along:edge+sign*1.15,y=b.top-(k+1)*.9;const q=geo(x,z,az?2.15:1.65,az?1.65:2.15,.32,'#8a9294','AIR PLATFORM',y-.32);if(y<terrainHeight(x,z)+1.3||q.minX<ox||q.maxX>ox+128||q.minZ<oz||q.maxZ>oz+128||solid.some(o=>overlapsRect(q,o,.025)&&q.y<o.top-.03&&q.top>o.y+.03)){path.length=0;break;}path.push(q);}if(path.length===3){solid.push(...path);sideRoutes++;break;}}}
let made=0;for(let i=0;i<roofs.length&&made<5;i++){const a=roofs[i];for(let j=i+1;j<roofs.length&&made<5;j++){const b=roofs[j],dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(a.top-b.top)>3||Math.hypot(dx,dz)>24||Math.min(a.top,b.top)<terrainHeight((a.x+b.x)/2,(a.z+b.z)/2)+3)continue;const along=Math.abs(dx)>Math.abs(dz),gap=along?Math.abs(dx)-(a.w+b.w)/2:Math.abs(dz)-(a.d+b.d)/2;if(gap<2.4||gap>8)continue;const n=Math.ceil(gap/2.5),path=[];for(let k=0;k<n;k++){const t=(k+.5)/n,x=along?(dx>0?a.maxX+t*gap:a.minX-t*gap):a.x+dx*t,z=along?a.z+dz*t:(dz>0?a.maxZ+t*gap:a.minZ-t*gap),y=a.top+(b.top-a.top)*t;const q=geo(x,z,along?Math.min(1.8,gap/n-.15):2.1,along?2.1:Math.min(1.8,gap/n-.15),.34,'#a2a8a7','AIR PLATFORM',y-.34);if(!clear(q)){path.length=0;break;}path.push(q);}if(path.length){solid.push(...path);made++;break;}}}return c;}
export const landmarkTypes={hub:'공중 연결 허브',factory:'폐공장 메가블록',garden:'하늘 정원',tower:'미완성 마천루',hideout:'도시의 틈새'};
export function landmarkBlock(cx,cz,seed=WORLD_SEED){
 if(cx===0&&cz===0)return {type:'hub',bx:0,bz:0};
 // One per deterministic 5×6 supercell, with a protected starter area.
 if(Math.abs(cx)<=1&&Math.abs(cz)<=1)return null;
 const sx=Math.floor(cx/5),sz=Math.floor(cz/6),h=hash(sx,sz,seed^0x3377);
 if(cx!==sx*5+h%5||cz!==sz*6+Math.floor(h/5)%6)return null;
 return {type:['hub','factory','garden','tower'][(h>>>12)%4],bx:(h>>>16)%2,bz:(h>>>18)%2};
}
function buildLandmark(X,Z,type,id,add0,detail0,items,landmarks){
 const name=landmarkTypes[type],pal={hub:['#639fa8','#a6d6d4','#e7ad4b'],factory:['#a77256','#d1a47f','#e7ad4b'],garden:['#79a88b','#b9d3a1','#86b9af'],tower:['#9ca9b7','#c8ced2','#e7ad4b']}[type];
 const add=(x,z,w,d,h,c,label,y=0)=>add0(X+x,Z+z,w,d,h,c,label,y),detail=(x,z,w,d,h,c,y=0)=>detail0(X+x,Z+z,w,d,h,c,y);
 const token=(key,kind,n,x,z,y)=>items.push({id:id+':'+key,type:kind,name:n,x:X+x,z:Z+z,y});
 // Spacious entrance plaza and a real stair/roof path. The path is shared geometrically, but the surroundings and optional detours differ by archetype.
 detail(32,32,52,52,.04,pal[1],.002);
 // Eight ascending platforms, clear landing depths, and a wide top deck.
 for(let i=0;i<8;i++){add(9+i*3.2,16,3.2,5,1.2*(i+1),pal[i%2],'ROOF ACCESS');}
 add(41,16,13,10,9.6,pal[0],'LANDMARK DECK');add(33.75,16,1.54,5,.45,pal[1],'SKYBRIDGE',9.15);
 // Alternative lower route leading to a separate terrace, then bridge to the main deck.
 for(let i=0;i<5;i++)add(15,24+i*3.2,5,3.2,1.2*(i+1),pal[1],'ROOF ACCESS');
 add(15,43,12,8,6,pal[0],'LANDMARK TERRACE');
 add(25,43,8,4,.4,pal[1],'SKYBRIDGE',5.6);
 for(let i=0;i<4;i++)add(31,43-i*3,4,3,1.2,pal[1],'ROOF TERRACE',6+1.2*i);
 add(31,30,4,8,.4,pal[1],'SKYBRIDGE',10.4);add(35,25,6,6,.5,pal[1],'SKYBRIDGE',10.3);
 // Upper stepped route from the first deck. It reaches a second high deck and a cross-building walkway.
 for(let i=0;i<8;i++)add(45,22+i*3.2,5,3.2,1.2*(i+1),pal[i%2],'ROOF TERRACE',9.6);
 add(45,52,13,9,19.2,pal[0],'LANDMARK UPPER DECK');add(45,46.75,5,1.54,.45,pal[1],'SKYBRIDGE',18.75);
 add(33,52,11,5,.55,pal[1],'SKYBRIDGE',18.65);
 add(20,52,15,13,19.2,pal[0],'LANDMARK ROOF');
 // Distinct silhouettes and optional spaces that do not block either primary route.
 if(type==='hub'){
  for(const [x,z,w,d,h] of [[9,33,6,8,24],[25,26,6,6,28],[52,35,6,9,31]]){add(x,z,w,d,h,pal[0],'HUB TOWER');add(x,z,w*.65,d*.65,2,pal[1],'CROWN',h);}
  add(29,32,16,3,.65,pal[1],'UPPER SKYBRIDGE',22);add(52,44,4,3,.6,pal[1],'UPPER SKYBRIDGE',22);
 }else if(type==='factory'){
  add(8,32,6,12,10,pal[0],'FACTORY HALL');add(25,26,6,7,13,pal[0],'FACTORY HALL');
  for(const z of [28,32,36])add(8,z,1.7,1.7,12,pal[2],'CHIMNEY',10);
  add(53,30,4,12,11,pal[0],'FACTORY SILO');add(25,34,13,1.3,1.3,pal[2],'PIPE',12);
 }else if(type==='garden'){
  for(const [x,z] of [[9,32],[25,26],[53,34]]){add(x,z,7,8,11,pal[0],'GARDEN BUILDING');detail(x,z,6,6,.12,'#78aa70',11);for(let t=0;t<3;t++){add(x-2+t*2,z,.5,.5,1.8,'#8b7659','TREE',11);detail(x-2+t*2,z,1.8,1.8,1.5,'#49976b',12.3);}}
  detail(20,52,13,11,.05,'#6da67c',19.2);add(19,54,4,2,.6,'#6da67c','PLANTER',19.2);
 }else{
  for(const x of [9,27,53])for(const z of [28,36]){add(x,z,1.1,1.1,29,pal[2],'FRAME COLUMN');add(x,z,5,1,.55,pal[0],'FRAME BEAM',26);}
  add(10,32,7,10,11,pal[0],'UNFINISHED CORE');add(27,32,6,7,18,pal[0],'UNFINISHED CORE');add(53,32,4,9,31,pal[0],'CRANE MAST');add(43,32,23,1.2,1.2,pal[2],'CRANE ARM',30);
 }
 // First encounter at the plaza, then progressively rarer pickups. Hidden alcove opens on one side.
 landmarks.push({id,type,name,x:X+10,z:Z+10,y:0,radius:6});
 add(20,54.5,5,.4,2.2,pal[0],'HIDDEN SCREEN',19.2);add(22.5,52.9,.4,3,2.2,pal[0],'HIDDEN SCREEN',19.2);
 landmarks.push({id:id+':secret',type:'hideout',name:'랜드마크 비밀 공간',x:X+20,z:Z+52.5,y:19.2,radius:2.2});
 token('entry','badge','도시 배지',10,10,.8);token('middle','badge','중간 전망대 배지',40,16,10.35);token('core','relic',{hub:'공중 도시의 엠블럼',factory:'잊혀진 기계 코어',garden:'에메랄드 잎',tower:'마천루 설계도'}[type],45,52,19.95);token('secret','shard','네온 파편',20,52.5,19.95);
}

export function setWorldMode(next){mode=next;centerX=centerZ=NaN;chunks.clear();boxes.splice(0);decorations.splice(0);worldItems.splice(0);worldLandmarks.splice(0);worldStations.splice(0);if(mode==='lab')boxes.push(...labBoxes);worldVersion++;}
export function updateWorld(x,z){if(mode==='lab')return false;const cx=Math.floor(x/CHUNK_SIZE),cz=Math.floor(z/CHUNK_SIZE);if(cx===centerX&&cz===centerZ)return false;centerX=cx;centerZ=cz;const wanted=new Set();for(let dx=-STREAM_RADIUS;dx<=STREAM_RADIUS;dx++)for(let dz=-STREAM_RADIUS;dz<=STREAM_RADIUS;dz++){const X=cx+dx,Z=cz+dz,k=chunkKey(X,Z);wanted.add(k);if(!chunks.has(k))chunks.set(k,generateChunk(X,Z));}for(const k of chunks.keys())if(!wanted.has(k))chunks.delete(k);boxes.splice(0);decorations.splice(0);worldItems.splice(0);worldLandmarks.splice(0);worldStations.splice(0);for(const c of chunks.values()){boxes.push(...c.solid);decorations.push(...c.decor);worldItems.push(...c.items);worldLandmarks.push(...c.landmarks);worldStations.push(...c.stations);}worldVersion++;return true;}
export function worldInfo(){return {mode,cx:centerX,cz:centerZ,loaded:chunks.size,version:worldVersion,seed:WORLD_SEED,objects:boxes.length};}
export function nearbyBoxes(x,z,r=2){if(mode==='lab')return labBoxes;let found=[];for(let cx=Math.floor((x-r)/128);cx<=Math.floor((x+r)/128);cx++)for(let cz=Math.floor((z-r)/128);cz<=Math.floor((z+r)/128);cz++){let c=chunks.get(chunkKey(cx,cz));if(c)for(const b of c.solid)if(b.minX<=x+r&&b.maxX>=x-r&&b.minZ<=z+r&&b.maxZ>=z-r)found.push(b);}return found;}
export function visibleBoxes(x,z,r=200,details=false){const arr=details?decorations:boxes;return arr.filter(b=>Math.abs(b.x-x)<r&&Math.abs(b.z-z)<r);}
export function overlap(b,x,z,r=.33){return x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ;}
export function groundAt(x,z,y=Infinity){let g=terrainHeight(x,z);for(const b of nearbyBoxes(x,z,1))if(b.top<=y&&overlap(b,x,z,.24))g=Math.max(g,b.top);return g;}
export function wallNear(x,y,z,range=.75){let best=null;for(const b of nearbyBoxes(x,z,range+1)){if(y+.8>b.top||y+1.5<b.y)continue;const cx=Math.max(b.minX,Math.min(x,b.maxX)),cz=Math.max(b.minZ,Math.min(z,b.maxZ));let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d>.001&&d<range&&(!best||d<best.d))best={b,x:dx/d,z:dz/d,d};}return best;}
export function rayBox(origin,dir,b){let lo=0,hi=1;for(const [o,d,min,max] of [[origin.x,dir.x,b.minX-.15,b.maxX+.15],[origin.y,dir.y,b.y-.15,b.top+.15],[origin.z,dir.z,b.minZ-.15,b.maxZ+.15]]){if(Math.abs(d)<1e-8){if(o<min||o>max)return null;}else{let a=(min-o)/d,c=(max-o)/d;if(a>c)[a,c]=[c,a];lo=Math.max(lo,a);hi=Math.min(hi,c);if(lo>hi)return null;}}return lo;}
