import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
test('two clients, shared room, goal, synchronized removals, capacity, save restart, isolation',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'guro-server-test-'));let child,base;
 async function boot(){child=spawn(process.execPath,['server.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',SAVE_DIR:dir},stdio:['ignore','pipe','pipe']});let buf='';await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('startup timeout')),5000);child.stdout.on('data',d=>{buf+=d;const port=buf.match(/localhost:(\d+)/)?.[1];if(port){clearTimeout(timeout);base='http://127.0.0.1:'+port;resolve();}});child.once('exit',c=>{clearTimeout(timeout);reject(Error('server exited '+c));});});}
 async function stop(){if(child&&child.exitCode===null){child.kill('SIGTERM');await once(child,'exit');}}
 async function post(path,b,status=200){const r=await fetch(base+'/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j;}
 const state=(x=0,z=0)=>({x,y:0,z,face:0,speed:1,hp:120,day:1,alive:true});
 const auth=j=>({code:j.code,token:j.token});
 const tick=async(j,s,extra={})=>{await pause(45);return post('tick',{...auth(j),state:s,...extra});};
 try{await boot();let a,b,c;
 await t.test('serve client and protect server files',async()=>{const r=await fetch(base);assert.equal(r.status,200);assert.match(await r.text(),/협동 생존/);assert.equal((await fetch(base+'/server.mjs')).status,404);assert.equal((await fetch(base+'/data/rooms.json')).status,404);assert.equal((await fetch(base+'/assets/player.glb',{method:'HEAD'})).status,200);});
 await t.test('create room, join and credentials',async()=>{a=await post('join',{create:true});b=await post('join',{code:a.code});assert.equal(b.count,2);assert.notEqual(a.token,b.token);await post('join',{code:a.code,token:'wrong'},401);});
 await t.test('two clients see each other positions and shared goal',async()=>{await tick(a,state(),{candidate:{x:100,y:0,z:0}});const s=await tick(b,state(2,3));assert.equal(s.players[0].x,0);assert.equal(s.goal.x,100);const q=await tick(a,state(1,1));assert.equal(q.players[0].z,3);});
 await t.test('shared removal and once-only waypoint reward',async()=>{await tick(a,state(100),{reach:0,candidate:{x:180,y:0,z:0},disabled:['z:test:1']});const q=await tick(b,state(2,3));assert.equal(q.goals,1);assert.equal(q.reward,25);assert.deepEqual(q.disabled,['z:test:1']);const r=await tick(a,state(100),{reach:0,candidate:{x:200,y:0,z:0}});assert.equal(r.reward,25);assert.equal(r.goals,1);});
 await t.test('invalid position and unauthorized tick rejected',async()=>{await post('tick',{...auth(a),state:{...state(),x:1e10}},400);await post('tick',{code:a.code,token:'bad',state:state()},401);});
 await t.test('room isolation and capacity',async()=>{c=await post('join',{create:true});assert.notEqual(c.code,a.code);const q=await tick(c,state());assert.equal(q.players.length,0);assert.equal(q.disabled.length,0);for(let i=0;i<6;i++)await post('join',{code:a.code});await post('join',{code:a.code},409);});
 await t.test('save and restart resume',async()=>{const save={v:1,elapsed:650,distance:700,health:80,coins:135,level:4,kits:2,onlineReward:25,pos:state(100)};await tick(a,state(100),{save});await stop();await boot();const q=await post('join',auth(a));assert.deepEqual(q.save,save);assert.equal(q.goals,1);assert.equal(q.reward,25);assert.deepEqual(q.disabled,['z:test:1']);assert.equal(q.goal.x,180);});
 }finally{await stop();rmSync(dir,{recursive:true,force:true});}
});
