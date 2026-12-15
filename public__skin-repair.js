// Targeted contact-area repair for the specific supplied rig; original asset is unchanged.
// The rest pose is arms-down, +X forward, +Y up, L at negative Z.
const armRe=/^[LR]_(?:Upperarm|Forearm|Elbow|Hand|Thumb|Index|Mid|Ring|Pinky)/;
const legRe=/^[LR]_(?:Thigh|Calf|Knee|Foot|Toe)/;
const bodyRe=/^(?:BoneRoot|Hip|Pelvis|Waist|Spine01|Spine02)$/;
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
const distSeg=(p,a,b)=>{const v=b.map((x,j)=>x-a[j]),d=p.map((x,j)=>x-a[j]);const t=limit(d.reduce((s,x,j)=>s+x*v[j],0)/(v.reduce((s,x)=>s+x*x,0)||1),0,1);return Math.hypot(...d.map((x,j)=>x-v[j]*t));};
export function repairContactSkin({positions,indices,joints,weights,boneNames,bonePositions}){
 const names=Object.fromEntries(boneNames.map((n,i)=>[n,i]));const count=positions.length/3;
 const outJ=new Uint16Array(joints),outW=new Float32Array(weights),labels=new Int8Array(count),sideAt=new Int8Array(count),scores=new Float32Array(count);const byName=n=>bonePositions[names[n]];let changed=0,removed=0;
 if(!['L','R'].every(s=>['Hand','Forearm','Thigh','Calf','Index1','Index3','Mid3','Pinky3','Thumb3'].every(n=>byName(s+'_'+n)))||!byName('Hip'))return {joints:outJ,weights:outW,indices:Array.from(indices),changed,removed};
 // Contact band relative to the measured skeleton, not absolute world/camera coordinates.
 const arms={},legs={},band={};for(const s of ['L','R']){const q=n=>byName(s+'_'+n);arms[s]=[[q('Forearm'),q('Hand')],...['Index','Mid','Pinky','Thumb'].map(n=>[q('Hand'),q(n+'3')])];legs[s]=[[q('Thigh'),q('Calf')]];band[s]={low:Math.min(q('Index3')[1],q('Mid3')[1],q('Pinky3')[1])-.070,high:Math.min(q('Forearm')[1]+.018,byName('Hip')[1]+.105),inner:Math.abs(q('Thigh')[2])-.014};}
 for(let i=0;i<count;i++){const p=Array.from(positions.slice(i*3,i*3+3)),s=p[2]<0?'L':'R',b=band[s];if(p[1]<b.low||p[1]>b.high||Math.abs(p[2])<b.inner)continue;
  const da=Math.min(...arms[s].map(([a,b])=>distSeg(p,a,b))),dl=Math.min(...legs[s].map(([a,b])=>distSeg(p,a,b)));let aw=0,bw=0;for(let k=0;k<4;k++){let n=boneNames[joints[i*4+k]]||'',w=weights[i*4+k];if(n.startsWith(s+'_')&&armRe.test(n))aw+=w;else if(legRe.test(n)||bodyRe.test(n))bw+=w;}
  // Geometry and original skin weights jointly decide which side owns the surface.
  const geom=limit((dl-da-.012)/.045,-1,1),prior=(aw-bw)/(aw+bw+1e-6);let score=.60*geom+.40*prior;
  if(da>.075&&dl<da)score=-1;if(dl>.075&&da<dl)score=1;
  labels[i]=score>=0?1:-1;sideAt[i]=s==='L'?-1:1;scores[i]=score;
 }
 // At UV seams equal spatial vertices should have the same classification.
 const coincident=new Map();for(let i=0;i<count;i++)if(labels[i]){const key=Array.from(positions.slice(i*3,i*3+3)).map(v=>Math.round(v*100000)).join(',');let group=coincident.get(key);if(!group)coincident.set(key,group=[]);group.push(i);}for(const group of coincident.values())if(group.length>1){const sum=group.reduce((n,i)=>n+scores[i],0);for(const i of group)labels[i]=sum>=0?1:-1;}
 for(let i=0;i<count;i++)if(labels[i]){const s=sideAt[i]<0?'L':'R',isArm=labels[i]>0,accept=n=>isArm?(n.startsWith(s+'_')&&armRe.test(n)):(bodyRe.test(n)||legRe.test(n));const a=[];let sum=0,rejected=0;for(let k=0;k<4;k++){const j=joints[i*4+k],w=weights[i*4+k];if(w<=0)continue;if(accept(boneNames[j]||'')){a.push([j,w]);sum+=w;}else rejected+=w;}
  if(rejected<1e-5)continue;
  if(sum<.01){const p=Array.from(positions.slice(i*3,i*3+3));const candidates=isArm?['Hand','Forearm','Index1','Mid1','Pinky1'].map(n=>s+'_'+n):['Hip','Pelvis',s+'_Thigh',s+'_ThighTwist01'];const chosen=candidates.filter(n=>byName(n)).sort((a,b)=>Math.hypot(...p.map((v,j)=>v-byName(a)[j]))-Math.hypot(...p.map((v,j)=>v-byName(b)[j])))[0];if(!chosen)continue;a.length=0;a.push([names[chosen],1]);sum=1;}
  for(let k=0;k<4;k++){outJ[i*4+k]=a[k]?.[0]??0;outW[i*4+k]=(a[k]?.[1]??0)/sum;}changed++;
 }
 // A mesh bridge in this band would stretch even after correcting the weights.
 // Remove only triangles spanning opposing hand/trouser labels on the same side,
 // wholly inside this narrowly defined contact band. Never cut the shoulder/sleeve junction.
 const outI=[],candidates=[];for(let k=0;k<indices.length;k+=3){const a=indices[k],b=indices[k+1],c=indices[k+2],v=[a,b,c];const all=v.every(i=>labels[i]&&sideAt[i]===sideAt[a]);const mixed=all&&v.some(i=>labels[i]!==labels[a]);if(mixed){removed++;candidates.push(k);continue;}outI.push(a,b,c);}
 return {joints:outJ,weights:outW,indices:outI,changed,removed,candidates};
}

// In the real renderer, cut a candidate only when the corrected skin demonstrably
// stretches an edge under a raised-arm diagnostic pose. Keep all other triangles.
export function confirmContactCuts(indices,candidates,rest,posed){const reject=new Set();for(const offset of candidates){const v=[indices[offset],indices[offset+1],indices[offset+2]];for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3],p=rest(a),q=rest(b),r=posed(a),s=posed(b),d=Math.hypot(...p.map((x,i)=>x-q[i])),e=Math.hypot(...r.map((x,i)=>x-s[i]));if(e>d*3&&e-d>.035){reject.add(offset);break;}}}const out=[];for(let k=0;k<indices.length;k+=3)if(!reject.has(k))out.push(indices[k],indices[k+1],indices[k+2]);return {indices:out,removed:reject.size};}

// v0.6: broadened contact search. Each edge is tested in the model's rest coordinates
// against multiple diagnostic poses. This catches bridges whose vertices had the same
// original label or were outside the previous narrow classification band.
export function diagnoseContactBridges({positions,indices,boneNames,bonePositions,posedFrames}){
 const names=Object.fromEntries(boneNames.map((n,i)=>[n,i])),at=n=>bonePositions[names[n]],hip=at('Hip');
 if(!hip||!['L','R'].every(s=>['Hand','Forearm','Thigh','Calf','Index3','Mid3','Pinky3','Thumb3'].every(n=>at(s+'_'+n))))return {indices:Array.from(indices),removed:0,edges:0};
 const count=positions.length/3,regions=new Int8Array(count),nearHand=new Uint8Array(count),rest=i=>[positions[3*i],positions[3*i+1],positions[3*i+2]];
 for(let i=0;i<count;i++){const p=rest(i),s=p[2]<hip[2]?'L':'R',q=n=>at(s+'_'+n),finger=['Index3','Mid3','Pinky3','Thumb3'].map(q),y0=Math.min(...finger.map(v=>v[1]))-.10,y1=Math.min(q('Forearm')[1]+.018,hip[1]+.11);
  if(p[1]<y0||p[1]>y1||Math.abs(p[2]-hip[2])<.025)continue;
  const d=Math.min(distSeg(p,q('Forearm'),q('Hand')),...finger.map(v=>distSeg(p,q('Hand'),v)));
  if(d>.12)continue;regions[i]=s==='L'?-1:1;nearHand[i]=d<.070?1:0;
 }
 const bad=new Set(),seen=new Set(),key=(a,b)=>a<b?`${a},${b}`:`${b},${a}`;
 for(let k=0;k<indices.length;k+=3){const v=[indices[k],indices[k+1],indices[k+2]];for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3],id=key(a,b);if(seen.has(id))continue;seen.add(id);
  if(!regions[a]||regions[a]!==regions[b]||(!nearHand[a]&&!nearHand[b]))continue;
  const r=rest(a),s=rest(b),d=Math.hypot(...r.map((x,t)=>x-s[t]));if(d<.00001)continue;
  let severe=0,extreme=false;for(const f of posedFrames){const e=Math.hypot(f[3*a]-f[3*b],f[3*a+1]-f[3*b+1],f[3*a+2]-f[3*b+2]);if(e>2.7*d&&e-d>.023)severe++;if(e>4.0*d&&e-d>.045)extreme=true;}
  if(severe>=2||extreme)bad.add(id);
 }}
 const out=[];let removed=0;for(let k=0;k<indices.length;k+=3){const a=indices[k],b=indices[k+1],c=indices[k+2];if(bad.has(key(a,b))||bad.has(key(b,c))||bad.has(key(c,a)))removed++;else out.push(a,b,c);}
 return {indices:out,removed,edges:bad.size};
}
