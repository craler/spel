// independent street bot. node bot.js <model> <pilot|all> <minutes> [--threat=N] [--tune]
const {make}=require('./h.js');
const HZ=30,DT=1/HZ;
const BRAIN=`
var B=null;
const wr=a=>wrap(a+Math.PI,tau)-Math.PI;
function bInit(o,seed){B={o,s:seed,dir:0,line:0,plan:null,decided:-1e9,mode:'climb',buf:[],kx:0,ky:0,sx:0,sy:0,nx:0,ny:0,off:0,re:0,fire:0,hold:0,target:null,lead:0,lt:0};}
function rnd(){return (B.s=(B.s*48271)%2147483647)/2147483647;}
const D=[[0,1],[1,0],[0,-1],[-1,0]];
function see(){
 const b=bird,p=payload();const L=B.o.lag/30+B.lead,lf=forwardSpeed()*L;const tt=landingTime(p),a=at(p,tt),R=hitRadius(b.y-a[1])*(b.spread||1);let hit=0;
 for(const c of cars){if(wrecks.has(c.id)||alarms.has(c.id))continue;const t=flightTime(p,1.48);if(t<0||t>tt+.02)continue;const q=at(p,t),v=c.parked||c.stopped?0:c.speed;if(carContact(c,q[0]+Math.sin(b.angle)*lf-Math.sin(c.yaw)*v*(t+L),1.47,q[2]+Math.cos(b.angle)*lf-Math.cos(c.yaw)*v*(t+L),R-1.65)){hit=2;break;}}
 if(!hit)for(const h of people){if(scored.has(h.id)||h.umb)continue;const t=flightTime(p,h.y+1.8);if(t<0||t>tt+.02)continue;const q=at(p,t);if(Math.hypot(h.x-q[0]-Math.sin(b.angle)*lf,h.z-q[2]-Math.cos(b.angle)*lf)<R*.9){hit=1;break;}}
 const f=forwardSpeed();return {x:b.x,y:b.y,z:b.z,a:b.angle,turn:b.turn||0,vy:b.vy,f,v:Math.hypot(f,b.vy),tt,ax:Math.hypot(a[0]-b.x,a[2]-b.z),hit};
}
function bAct(){
 const o=B.o,now=see();B.buf.push(now);const q=B.buf[Math.max(0,B.buf.length-1-o.lag)];if(B.buf.length>30)B.buf.shift();
 let [dx,dz]=D[B.dir];const along=q.x*dx+q.z*dz,pos=along+q.f*o.lag/30;
 const node=(Math.floor(pos/42)+1)*42;
 if(!B.plan&&B.decided<node-1&&node-pos<41){B.decided=node;if(rnd()<o.turns&&!(o.swoop&&B.mode==='tuck'))B.plan={node,side:rnd()<.5?1:-1};}
 // the corner: start turning when radius of the turn at this speed fits. turn rate per model is measured (o.radius: function table)
 if(B.plan){const r=o.rad(q.v)*o.corner;if(B.plan.node-pos<r){const n=(B.dir+B.plan.side+4)%4;B.line=B.plan.node*(dx+dz);B.dir=n;B.plan=null;B.decided=-1e9;[dx,dz]=D[n];B.off=0;B.re=6;const al=q.x*dx+q.z*dz;B.decided=(Math.floor((al+3)/42)+1)*42;}}
 const rx=dz,rz=-dx,lineLat=(B.dir%2?rz:rx)*B.line,lat=q.x*rx+q.z*rz-lineLat;
 if(--B.re<=0){B.re=6;let best=0;B.off=0;const lim=q.y>7?5.5:3.2;
  const cand=(x,z,vx,vz,w)=>{const fw=(x-q.x)*dx+(z-q.z)*dz,cl=q.f-(vx*dx+vz*dz),tm=(fw-q.ax-(vx*dx+vz*dz)*q.tt)/Math.max(4,cl);if(tm<.15||tm>2.6)return;const l=x*rx+z*rz-lineLat+(vx*rx+vz*rz)*(tm+q.tt);if(Math.abs(l)>lim+1.5)return;const s=w/(1+tm*.5+Math.abs(l-lat)*.3);if(s>best){best=s;B.off=clamp(l,-lim,lim);B.target=[fw,tm];}};
  for(const c of cars)if(!wrecks.has(c.id)&&!alarms.has(c.id))cand(c.x,c.z,c.parked||c.stopped?0:Math.sin(c.yaw)*c.speed,c.parked||c.stopped?0:Math.cos(c.yaw)*c.speed,c.parked?.3:3);
  for(const h of people)if(!scored.has(h.id)&&!h.umb)cand(h.x,h.z,0,0,1);
  if(!best)B.target=null;}
 const reach=7+q.f*.5,want=Math.atan2(dx*reach+rx*(B.off-lat),dz*reach+rz*(B.off-lat)),err=wr(want-q.a);
 let sx=clamp(err*o.gain-q.turn*.18,-1,1),sy,dive=false;const keysOut=[];
 if(o.swoop){
  if(B.mode==='climb'&&q.y>o.top)B.mode='wait';
  const toNode=node-pos;
  if(B.mode==='wait'&&Math.abs(err)<.12&&Math.abs(lat)<3.5&&!B.plan)B.mode='tuck';
  if(B.mode==='tuck'&&q.y+q.vy*(o.lag/30+.03)<o.pull(-q.vy)+o.low)B.mode='run';
  if(B.mode==='run'&&q.vy>-1.5&&q.v<o.slow)B.mode='climb';
  if(B.mode==='tuck'){o.arrow?sy=-1:dive=true;}
  const h=B.mode==='climb'?o.top+8:B.mode==='wait'?o.top:o.low;
  if(sy===undefined)sy=dive?0:B.mode==='run'&&q.vy<-6?0:clamp((h-q.y)*.15-q.vy*.1,-1,1);
 }else sy=clamp((o.h-q.y)*.15-q.vy*.1,-1,1);
 // thumb noise and speed
 B.nx+=((rnd()+rnd()-1)*o.shake-B.nx)*.15;B.ny+=((rnd()+rnd()-1)*o.shake-B.ny)*.15;sx=clamp(sx+B.nx*3,-1,1);if(!dive&&sy!==-1)sy=clamp(sy+B.ny*2,-1,1);
 let stick=null;
 if(o.keys){B.kx=Math.abs(sx)>.4?Math.sign(sx):Math.abs(sx)<.15?0:B.kx===Math.sign(sx)?B.kx:0;B.ky=Math.abs(sy)>.4?Math.sign(sy):Math.abs(sy)<.15?0:B.ky===Math.sign(sy)?B.ky:0;
  if(B.kx)keysOut.push(B.kx>0?'ArrowRight':'ArrowLeft');if(B.ky)keysOut.push(B.ky>0?'ArrowDown':'ArrowUp');}
 else{const lim=o.thumb/30;B.sx+=clamp(sx-B.sx,-lim,lim);B.sy+=clamp(sy-B.sy,-lim,lim);stick=[B.sx/.85,B.sy];}
 if(dive)keysOut.push('ShiftLeft');
 if(q.hit)B.fire=5;else B.fire--;if(B.fire>0)keysOut.push('Space');
 return [keysOut,stick];
}
function bRun(secs,threat,stat){ // one flight
 let t=0;const st={hits:0,cars:0,points:0,crash:null,time:0,v:0,top:0,fast:0,n:0,fruit:0,hawk:0,net:0,dodge:0};stat=st;
 globalThis.TC=st;
 while(t<secs){
  if(threat){const need=thresholds[threat-1];if(points<need){B.base=need;points=need;wanted=threat;}if(points>(thresholds[threat]||1e9)-200){points=need;wanted=threat;}feathers=3;}
  const [k,s]=bAct();JS(k,s,${DT});t+=${DT};st.n++;const f=forwardSpeed(),v=Math.hypot(f,bird.vy);st.v+=v;st.top=Math.max(st.top,v);if(v>22)st.fast++;
  if(state!=='play'){if(crash)st.crash=JC();break;}
 }
 st.time=t;st.hits=hits;st.cars=carsHit;st.points=points;st.dodge=run.dodges;return st;
}`;
const PIL={
 cruiser:{err:.12,h:10.5,lag:4,shake:.12,thumb:7,turns:.3,gain:3},
 keys:{err:.12,h:11,lag:5,shake:.1,thumb:7,turns:.3,gain:3,keys:1},
 kid:{err:.25,h:12,lag:9,shake:.5,thumb:4,turns:.2,gain:2.6},
 kidkeys:{err:.25,h:12,lag:9,shake:.45,thumb:4,turns:.2,gain:2.6,keys:1},
 swoop:{err:.12,swoop:1,top:42,low:6,slow:20,lag:4,shake:.12,thumb:7,turns:.3,gain:3},
 arrow:{err:.12,swoop:1,arrow:1,top:30,low:7,slow:19,lag:4,shake:.12,thumb:7,turns:.3,gain:3,keys:1},
 kidswoop:{err:.25,swoop:1,top:36,low:8,slow:20,lag:9,shake:.4,thumb:4,turns:.15,gain:2.6},
};
// learned by trying: distance ahead used by a 90 degree turn at each speed, height used by a pull-out for each sink speed
function learn(m,arrow){
 const rad=[],pull=[];
 for(const v of [14,18,22,27,32,38,46]){const G=make(m,{open:true});G.eval('bird.y=40;');G.js([],null,DT);G.eval('bird.speed='+v);const a=G.q();let n=0;while(Math.abs(G.q().a-a.a)<Math.PI/2&&n++<200)G.js(['ArrowRight'],null,DT);rad.push([v,G.q().z-a.z]);}
 for(const T of [.4,.7,1,1.4,1.8,2.3]){const G=make(m,{open:true});G.eval('bird.y=300');for(let i=0;i<T*30;i++)G.js([arrow?'ArrowUp':'ShiftLeft'],null,DT);const q=G.q();let low=q.y;for(let i=0;i<90;i++){G.js([],null,DT);low=Math.min(low,G.q().y);}pull.push([-q.vy,q.y-low]);}
 const ip=t=>v=>{if(v<=t[0][0])return t[0][1]*Math.max(0,v)/t[0][0];for(let i=1;i<t.length;i++)if(v<=t[i][0])return t[i-1][1]+(t[i][1]-t[i-1][1])*(v-t[i-1][0])/(t[i][0]-t[i-1][0]);return t.at(-1)[1]*v/t.at(-1)[0];};
 return {rad:ip(rad),pull:ip(pull),table:rad.map(r=>r[0]+':'+r[1].toFixed(0)).join(' ')+' | '+pull.map(r=>r[0].toFixed(0)+':'+r[1].toFixed(0)).join(' ')};
}
const cache={};
function flights(m,pilot,minutes,{corner=1,extra=1,seed0=1000,threat=0,setup='',len=60}={}){
 const o={...PIL[pilot]};const k=cache[m+!!o.arrow]||(cache[m+!!o.arrow]=learn(m,o.arrow));o.rad=k.rad;o.pull=v=>k.pull(v)*extra+2;o.corner=corner;
 const G=make(m,{seed:1,setup:'balloons=()=>[];updateEvent=()=>{};'+(threat?'':'updateHawk=()=>{};updateTanks=()=>{};updateThreats=()=>{};')+setup});G.eval(BRAIN);
 if(threat)G.eval('hurt=(o=>(t,s)=>{if(!(shield>0||state!=="play")){if(t==="AJ!")TC.fruit++;else TC.hawk++;}return o(t,s);})(hurt);snare=(o=>t=>{if(!(shield>0||state!=="play"))TC.net++;return o(t);})(snare);');
 const F=[];let T=0,i=0;while(T<minutes*60){G.seedRandom(seed0+i*7919);G.start();G.sb.bInit(o,seed0*31+i*101+7);G.eval('bird.x=0;bird.z='+(-8-(i%5)*84)+';bird.y=14;'+(o.swoop?'':''));const r=G.sb.bRun(Math.min(len,Math.max(5,minutes*60-T)),threat);F.push({...r});T+=r.time;i++;}
 const s=k2=>F.reduce((a,f)=>a+f[k2],0),mi=T/60,cause={};for(const f of F)if(f.crash)cause[f.crash]=(cause[f.crash]||0)+1;
 return {m,pilot,min:+mi.toFixed(1),hits:+(s('hits')/mi).toFixed(1),cars:+(s('cars')/mi).toFixed(1),pts:threat?undefined:Math.round(s('points')/mi),crash:+(F.filter(f=>f.crash).length/mi).toFixed(2),v:+(s('v')/s('n')).toFixed(1),top:+Math.max(...F.map(f=>f.top)).toFixed(0),fast:Math.round(100*s('fast')/s('n')),fruit:+(s('fruit')/mi).toFixed(2),hawk:+(s('hawk')/mi).toFixed(2),net:+(s('net')/mi).toFixed(2),dodge:+(s('dodge')/mi).toFixed(2),cause,F};
}
module.exports={flights,learn,PIL};
if(require.main===module){
 const [,,m,pil,min='4',thr='0']=process.argv;
 for(const p of pil==='all'?Object.keys(PIL):pil.split(',')){
  // the pilot adapts to the model: pick corner/pull margins on training seeds
  let best=null;const E=PIL[p].swoop?[1,1.35]:[1];
  for(const c of [.92,1.08])for(const e of E){const r=flights(m,p,2,{corner:c,extra:e,seed0:77});const s=r.crash*4-r.hits*.06;if(!best||s<best.s)best={s,c,e};}
  const r=flights(m,p,+min,{corner:best.c,extra:best.e,threat:+thr});delete r.F;console.log(JSON.stringify({...r,corner:best.c,extra:best.e}));
 }
}
