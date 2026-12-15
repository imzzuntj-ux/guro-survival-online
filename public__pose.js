// Shared procedural motion parameters in character-local axes (forward, up, side).
function targetPose(p){const s=p.state,v=p.speed,ph=p.phase,a=Math.sin(ph),b=Math.cos(ph);let L={thigh:a*.76,calf:Math.max(0,-b)*1.2,arm:-a*.67,elbow:.7},R={thigh:-a*.76,calf:Math.max(0,b)*1.2,arm:a*.67,elbow:.7},lean=.12,drop=0,bob=Math.abs(b)*.045,spread=.12,twist=0,hipTwist=0,reach=0;
 if(s==='IDLE'){L={thigh:0,calf:.04,arm:0,elbow:.12};R={...L};lean=.02;bob=Math.sin(ph)*.012;}
 if(s==='JUMP'||s==='FALL'){const t=p.airTime||0, rise=Math.max(0,Math.min(1,p.vy/(p.wallJumpArc?9.5:p.jumpPower))), fall=Math.max(0,Math.min(1,-p.vy/9)), tuck=Math.sin(Math.min(1,t/(p.wallJumpArc?.56:.36))*Math.PI), sway=Math.sin(t*8)*.12;L={thigh:.2+.95*tuck+.2*rise,calf:.25+.9*tuck+.35*fall,arm:.15+1.25*rise-.35*fall+sway,elbow:.3+.55*tuck};R={thigh:-.18+.55*tuck+.45*fall,calf:.65+.65*tuck,arm:-.22+1.12*rise+.25*fall-sway,elbow:.45+.35*tuck};lean=.14+.2*rise-.22*fall;spread=.16+.5*fall;bob=0;}
 if(s==='SLIDE'){L={thigh:1.29,calf:.12,arm:.38,elbow:.75};R={thigh:1.90,calf:1.23,arm:.32,elbow:.85};lean=-.92;drop=.58;bob=0;spread=.20;}
 if(s==='VAULT'){L={thigh:1.2,calf:1.25,arm:.95,elbow:.25};R={thigh:.8,calf:1.4,arm:.95,elbow:.25};lean=.45;drop=.22;bob=0;}
 if(s==='WALL RUN'){L={thigh:a*.9,calf:.85,arm:-a*.8,elbow:.8};R={thigh:-a*.9,calf:.85,arm:a*.8,elbow:.8};lean=.22;spread=.3;}
 if(s==='HANG'||s==='CLIMB'){L={thigh:.35,calf:.7,arm:2.65,elbow:.2};R={...L};lean=.1;bob=0;}
 if(s==='LAND'){L={thigh:.6,calf:1.05,arm:.5,elbow:.5};R={...L};lean=.32;drop=.25;bob=0;}
 if(s==='SPRINT'){lean=.28;L.arm*=1.3;R.arm*=1.3;L.thigh*=1.13;R.thigh*=1.13;}
 if(s==='JETPACK'){L={thigh:.23,calf:.42,arm:.35,elbow:.6};R={...L};lean=.14;drop=0;bob=0;spread=.22;}
 if(s==='GLIDE'){L={thigh:.12,calf:.16,arm:2.5,elbow:.32};R={...L};lean=.12;drop=0;bob=0;spread=.45;}
 if(p.riding){L={thigh:.30,calf:.45,arm:.32,elbow:.35};R={thigh:-.12,calf:.48,arm:.1,elbow:.45};lean=.18;drop=.12;bob=0;spread=.55;}
 if(p.riding&&p.vehicleType!=='board'&&p.vehicleType){L={thigh:1.32,calf:1.38,arm:1.18,elbow:.55};R={...L};lean=.06;drop=.48;bob=0;spread=.25;}
 // Stylized prop-interaction animation, keyframed from neutral through anticipation, contact, overshoot and recovery.
 if(p.hitAnim>0&&!p.riding&&!p.flight){const t=Math.max(0,Math.min(1,1-p.hitAnim/.64)),keys=[
 // t, arm, elbow, other arm/elbow, lean, crouch, torso turn, hip turn, side sweep
 [0,0,.18,0,.18,.02,0,0,0,0], [.24,.52,1.45,.72,1.2,-.12,.11,-.42,-.16,.22], [.40,1.05,.9,.66,1.15,.04,.11,-.24,-.08,.18], [.53,1.49,.15,.55,.95,.30,.07,.49,.23,-.26], [.66,1.68,.43,.35,.75,.37,.06,.62,.25,-.38], [.82,.74,1.04,.38,.70,.12,.08,.21,.09,-.06], [1,0,.18,0,.18,.02,0,0,0,0]];let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const A=keys[i],B=keys[i+1],u=(t-A[0])/(B[0]-A[0]),e=u*u*(3-2*u),f=j=>A[j]+(B[j]-A[j])*e;R={arm:f(1),elbow:f(2),thigh:.18+f(6)*1.8,calf:.21+f(6)*2.1};L={arm:f(3),elbow:f(4),thigh:.04+f(6)*1.4,calf:.11+f(6)*1.8};lean=f(5);drop=f(6);twist=f(7);hipTwist=f(8);reach=f(9);spread=.17;bob=0;}

 return {L,R,lean,drop,bob,spread,twist,hipTwist,reach};}
// Frame-rate-independent pose transitions; all renderers share the same animation.
export function pose(p,dt=1/60){const goal=targetPose(p),old=p.poseBlend;if(!old){p.poseBlend=goal;return goal;}const w=1-Math.exp(-Math.max(0,dt)*(p.hitAnim>0?40:p.state==='LAND'?20:15));for(const k of ['lean','drop','bob','spread','twist','hipTwist','reach'])old[k]+=(goal[k]-old[k])*w;for(const side of ['L','R'])for(const k of Object.keys(goal[side]))old[side][k]+=(goal[side][k]-old[side][k])*w;return old;}

