import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {createReadStream,statSync,existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('./public/',import.meta.url));
// Restore the original static file paths from flat GitHub upload files.
const sourceDir=fileURLToPath(new URL('./',import.meta.url));
const gameFiles=JSON.parse(readFileSync(resolve(sourceDir,'game-files.json'),'utf8'));
for(const [source,target] of Object.entries(gameFiles)){
 const dest=resolve(sourceDir,target);
 if(!dest.startsWith(resolve(root)+sep)||!/^public__[A-Za-z0-9_.-]+$/.test(source))throw Error('Invalid asset mapping');
 mkdirSync(resolve(dest,'..'),{recursive:true});
 writeFileSync(dest,readFileSync(resolve(sourceDir,source)));
}

const data=resolve(process.env.SAVE_DIR||fileURLToPath(new URL('./data/',import.meta.url)));
mkdirSync(data,{recursive:true});const savePath=resolve(data,'rooms.json');
const rooms=new Map();
try {for(const r of JSON.parse(readFileSync(savePath,'utf8'))) {r.members=new Map(r.members.map(m=>[m.token,{...m,last:0}]));r.disabled=new Set(r.disabled);rooms.set(r.code,r);}}catch(e){if(e.code!=='ENOENT')console.warn('Save load failed:',e.message);}
const now=()=>Date.now(),active=m=>now()-m.last<15000;
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const pos=v=>v&&finite(v.x,-1000000,1000000)&&finite(v.z,-1000000,1000000)&&finite(v.y,-1000,10000);
const point=v=>({x:v.x,y:v.y,z:v.z});
const safeId=v=>typeof v==='string'&&v.length<=128&&/^[a-zA-Z0-9_:.,+\-]+$/.test(v);
function save(){try{const dump=[...rooms.values()].map(r=>({...r,disabled:[...r.disabled],members:[...r.members.values()].map(({last,...m})=>m)}));writeFileSync(savePath+'.tmp',JSON.stringify(dump),{mode:0o600});renameSync(savePath+'.tmp',savePath);}catch(e){console.warn('Save failed:',e.message);}}
const timer=setInterval(save,5000);timer.unref();
function reply(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
async function body(req){let n=0,parts=[];for await(const chunk of req){n+=chunk.length;if(n>256000)throw Object.assign(Error('요청이 너무 큽니다.'),{status:413});parts.push(chunk);}try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw Object.assign(Error('JSON 오류'),{status:400});}}
function fail(status,msg){throw Object.assign(Error(msg),{status});}
function identity(b){const r=rooms.get(String(b.code||'').toUpperCase()),m=r?.members.get(b.token);if(!r||!m)fail(401,'방 또는 이어하기 키를 확인하세요.');return [r,m];}
function joinView(r,m){return {code:r.code,token:m.token,id:m.id,name:m.name,save:m.save||null,reward:m.reward||0,...snapshot(r,m)};}
function snapshot(r,m){return {players:[...r.members.values()].filter(q=>q!==m&&active(q)&&q.state).map(q=>({id:q.id,name:q.name,...q.state})),count:[...r.members.values()].filter(active).length,goal:r.goal,goals:r.goals,reward:m.reward||0,disabled:[...r.disabled]};}
function candidate(v,s){return pos(v)&&Math.hypot(v.x-s.x,v.z-s.z)>=45&&Math.hypot(v.x-s.x,v.z-s.z)<=190&&Math.abs(v.y-s.y)<=40;}
function validSave(s){return s&&s.v===1&&finite(s.elapsed,0,1e9)&&finite(s.health,0,120)&&finite(s.level,1,10)&&finite(s.coins,0,1e9)&&finite(s.kits,0,1e7)&&JSON.stringify(s).length<180000;}
async function api(req,res,path){if(req.method!=='POST')fail(405,'POST 요청만 지원합니다.');const b=await body(req);if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'잘못된 요청');
if(path==='/api/join'){
 let r;if(b.create){if(rooms.size>=200)fail(503,'방 생성 한도에 도달했습니다.');let code;do{code=randomBytes(4).toString('hex').slice(0,6).toUpperCase();}while(rooms.has(code));r={code,created:now(),members:new Map(),goal:null,goals:0,disabled:new Set()};rooms.set(code,r);}else{r=rooms.get(String(b.code||'').trim().toUpperCase());if(!r)fail(404,'방을 찾을 수 없습니다.');}
 if(b.token){const m=r.members.get(b.token);if(!m)fail(401,'이어하기 키가 유효하지 않습니다.');m.last=now();return reply(res,200,joinView(r,m));}
 if(r.members.size>=8)fail(409,'방 정원 8명입니다.');const i=r.members.size+1,m={token:randomBytes(24).toString('hex'),id:randomUUID(),name:'Player '+i,last:now(),state:null,save:null,reward:0};r.members.set(m.token,m);save();return reply(res,200,joinView(r,m));
}
const [r,m]=identity(b);if(path==='/api/leave'){m.last=0;save();return reply(res,200,{ok:true});}if(path!=='/api/tick')fail(404,'API 없음');
if(!pos(b.state)||!finite(b.state.face,-1e8,1e8))fail(400,'좌표 오류');
if(m.last&&now()-m.last<40)fail(429,'전송 간격이 너무 짧습니다.');m.last=now();const s=b.state;m.state={...point(s),face:s.face%(Math.PI*2),speed:finite(s.speed,0,1000)?s.speed:0,ride:['car','buggy','board'].includes(s.ride)?s.ride:null,flight:['jet','glide'].includes(s.flight)?s.flight:null,alive:s.alive!==false,hp:finite(s.hp,0,120)?s.hp:0,day:finite(s.day,1,1e7)?Math.floor(s.day):1};
if(Array.isArray(b.disabled))for(const id of b.disabled.slice(0,512))if(safeId(id)&&r.disabled.size<12000)r.disabled.add(id);
if(!r.goal&&candidate(b.candidate,s))r.goal=point(b.candidate);
if(r.goal&&b.reach===r.goals&&m.state.alive&&Math.hypot(r.goal.x-s.x,r.goal.z-s.z)<=3.5&&Math.abs(r.goal.y-s.y)<=2.5&&candidate(b.candidate,s)){r.goal=point(b.candidate);r.goals++;for(const q of r.members.values())if(active(q))q.reward+=25;}
if(validSave(b.save))m.save=b.save;
return reply(res,200,snapshot(r,m));}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.css':'text/css; charset=utf-8','.png':'image/png'};
export const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`&&req.headers.origin!==`https://${req.headers.host}`)fail(403,'동일 출처에서 접속하세요.');return await api(req,res,u.pathname);}
if(!['GET','HEAD'].includes(req.method))fail(405,'지원되지 않는 요청');const p=resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root.endsWith(sep)?root:root+sep)||!Object.hasOwn(mime,extname(p))||!existsSync(p)||!statSync(p).isFile())fail(404,'파일 없음');res.writeHead(200,{'Content-Type':mime[extname(p)],'Content-Length':statSync(p).size,'Cache-Control':extname(p)==='.glb'?'public,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();createReadStream(p).pipe(res);}catch(e){if(!res.headersSent)reply(res,e.status||500,{error:e.status?e.message:'서버 오류'});else res.destroy();}});
const port=Number(process.env.PORT||8080);server.listen(port,process.env.HOST||'0.0.0.0',()=>console.log(`구로구 생존일지 서버: http://localhost:${server.address().port}`));
function shutdown(){save();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref();}process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
