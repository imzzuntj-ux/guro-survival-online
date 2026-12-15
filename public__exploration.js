import {worldItems,worldLandmarks,visibleItems,bindCollected,worldInfo,landmarkTypes,nearbyBoxes,rayBox} from './world.js';
export const trickPoints={'VAULT':150,'SLIDE':100,'WALL RUN':250,'WALL JUMP':300,'CLIMB':180};
export const itemColors={badge:'#ffc74d',shard:'#43e6d4',relic:'#d58bff'};
const storageKey='skyline-explorer-v08-seed-73129';
export class Explorer{
 constructor(storage=null){this.storage=storage;this.items=new Map();this.discovered=new Map();this.collected=new Set();this.total=0;this.best=0;this.distance=0;this.combo=0;this.flow=0;this.tricks=[];this.lastTrick=new Map();this.time=0;this.notice='';this.noticeTime=0;this.lastSave=0;this.saveAvailable=!!storage;this.load();bindCollected(this.collected);}
 load(){try{const a=JSON.parse(this.storage?.getItem(storageKey)||'null');if(!a||a.version!==1)return;for(const [id,v] of Object.entries(a.items||{})){if(typeof id==='string'&&v&&Object.hasOwn(itemColors,v.type)){this.collected.add(id);this.items.set(id,{type:v.type,name:String(v.name)});}}for(const [id,v] of Object.entries(a.discovered||{})){if(v&&Object.hasOwn(landmarkTypes,v.type))this.discovered.set(id,{type:v.type,name:String(v.name),x:Number(v.x)||0,z:Number(v.z)||0});}this.total=Math.max(0,Number(a.total)||0);this.best=Math.max(0,Number(a.best)||0);this.distance=Math.max(0,Number(a.distance)||0);}catch{this.saveAvailable=false;}}
 save(){if(!this.storage){this.saveAvailable=false;return;}try{this.storage.setItem(storageKey,JSON.stringify({version:1,items:Object.fromEntries(this.items),discovered:Object.fromEntries(this.discovered),total:this.total,best:this.best,distance:this.distance}));this.saveAvailable=true;}catch{this.saveAvailable=false;}}
 notify(t){this.notice=t;this.noticeTime=3.2;}
 discover(l){if(this.discovered.has(l.id))return false;this.discovered.set(l.id,{type:l.type,name:l.name,x:l.x,z:l.z});this.notify('랜드마크 발견 · '+l.name);this.save();return true;}
 pickup(i){if(this.collected.has(i.id))return false;this.collected.add(i.id);this.items.set(i.id,{type:i.type,name:i.name});this.notify('획득 · '+i.name);this.save();return true;}
 trick(t,p){if(!Object.hasOwn(trickPoints,t))return;const old=this.lastTrick.get(t);if(old&&this.time-old.time<8&&Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)<7)return;if(this.tricks.includes(t))return;this.lastTrick.set(t,{time:this.time,x:p.x,y:p.y,z:p.z});this.tricks.push(t);this.combo+=Math.round(trickPoints[t]*(1+(this.tricks.length-1)*.3));this.flow=4.5;this.best=Math.max(this.best,this.combo);this.notify(`${t} · FLOW ×${this.tricks.length}`);}
 bank(){if(this.combo){this.total+=this.combo;this.best=Math.max(this.best,this.combo);this.combo=0;this.tricks=[];this.flow=0;this.save();}}
 tick(p,dt,distance=0){this.time+=dt;this.noticeTime=Math.max(0,this.noticeTime-dt);this.distance+=Math.min(Math.max(0,distance),p.speed*dt+.2);if(this.flow>0){this.flow-=dt;if(this.flow<=0)this.bank();}for(const t of p.events.splice(0))this.trick(t,p);
 if(worldInfo().mode==='city'){for(const l of worldLandmarks){if(Math.hypot(p.x-l.x,p.z-l.z)<l.radius&&Math.abs(p.y-l.y)<1.8)this.discover(l);}
 for(const i of worldItems){if(this.collected.has(i.id)||Math.hypot(p.x-i.x,p.y+.8-i.y,p.z-i.z)>1.05)continue; // no pickup through a solid wall
 const o={x:p.x,y:p.y+.8,z:p.z},d={x:i.x-o.x,y:i.y-o.y,z:i.z-o.z};if(nearbyBoxes(p.x,p.z,2).some(b=>{const h=rayBox(o,d,b);return h!==null&&h>.015&&h<.98;}))continue;this.pickup(i);}}
 if(this.time-this.lastSave>6){this.lastSave=this.time;this.save();}}
 snapshot(){const counts={badge:0,shard:0,relic:0};for(const i of this.items.values())counts[i.type]++;return {counts,types:[...new Set([...this.discovered.values()].map(l=>l.type))],discovered:this.discovered.size,distance:this.distance,total:this.total,best:this.best,combo:this.combo,multiplier:this.tricks.length,flow:this.flow,notice:this.notice,noticeTime:this.noticeTime,saveAvailable:this.saveAvailable};}
}
export function itemGeometry(p,radius=85){return visibleItems().filter(i=>Math.hypot(p.x-i.x,p.z-i.z)<radius).map(i=>({x:i.x,y:i.y,z:i.z,size:i.type==='relic'?.72:.52,color:itemColors[i.type],type:i.type}));}
