'use strict';
// What lives in the city: boats, ball games, cars that crash, tanks and the helicopter. (Traffic is in traffic.js, those who are on foot in walkers.js, the hawk in hawk.js.)
// The two rowers on a canal block.
function rowersOf(b){
 if(!b.rowers)b.rowers=[0,1].map(n=>({x:0,y:WATER+.3,z:0,id:'boat'+n+','+b.i+','+b.j,i:b.i,j:b.j,route:0,walk:0,yaw:0,running:false,
  c:n?'#3f7fa8':'#e8e4da',phase:b.i+b.j,fixed:true,base:45,label:'BÅTTUREN',shout:'MAN ÖVER BORD!',star:true,umb:false}));
 const at=boatsAt(b);for(const [n,h] of b.rowers.entries()){h.x=at[n].x;h.z=at[n].z;h.yaw=at[n].yaw;}
 return b.rowers;
}

// ---- On the river: boats in two lanes, one each way, as far apart as kinds of boats need. What there is and where it is follows from the clock alone.
// kind: 0 a sightseeing boat full of tourists, 1 a barge with containers, 2 a rowing boat, 3 a motor boat. On the lakes there are sails as well (4).
const boatKinds=[{long:15,wide:4.4,high:2.4,name:'Sightseeingbåten vann.'},{long:21,wide:5.2,high:3.2,name:'Pråmen vann.'},{long:3.4,wide:1.5,high:.7,name:'Ekan vann.'},{long:7,wide:2.5,high:1.5,name:'Motorbåten vann.'},{long:6,wide:2.2,high:1.1,name:'Segelbåten vann.'}];
const riverRows=riverWays.map(way=>{const r=new Int16Array(CITY+1);for(const [i,j] of way)r[(i+1)&63]=j;r[CITY]=r[0];return r;}); // in which row the river crosses each line
// The middle of river n (0 or 1; the copy that is k*64 rows further on) where it is x metres to the east. riverSlope: how much it turns there.
let riverSlope=0;
function riverMiddle(n,k,x){
 const i=Math.floor(x/tile),q=x-i*tile,a=riverRows[n][i&63],e=riverRows[n][(i&63)+1],t=clamp((q-5)/32,0,1);riverSlope=(e-a)*tile*6*t*(1-t)/32;
 return (k*CITY+a+.5+(e-a)*t*t*(3-2*t))*tile;
}
let boats=[];const boatPool=new Map();
const tourists=['PÅ ER HÖGRA SIDA: BAJS!','DET STOD INTE I BROSCHYREN!','MIN SELFIE!','PENGARNA TILLBAKA!','ÄR DET HÄR INGÅR?','JAG VILL I LAND!'];
function boatCrew(b){ // who is on board: people like all others, who go with the boat
 const P=(x,z,y,c,base,label,shout,star)=>({x:0,y:0,z:0,id:b.id+','+b.crew.length,i:0,j:0,route:0,walk:0,yaw:0,running:false,c,phase:b.crew.length*1.7,fixed:true,base,label,shout,star:!!star,umb:false,seat:[x,y,z]}),add=(...a)=>b.crew.push(P(...a));
 b.crew=[];const paint=k=>colors[(k%8+8)%8]; // (boats have numbers below nought as well)
 if(b.kind===0){for(let n=0;n<8;n++)add(n%2?1.05:-1.05,-5+Math.floor(n/2)*2,.5,paint(n*3+b.n),20,'SIGHTSEEING',tourists[((n+b.n)%6+6)%6]);add(0,5.6,.6,'#f4f1ea',45,'GUIDEN','HÅLL ER I BÅTEN!',true);}
 else if(b.kind===1)add(0,-8.6,1.5,'#27507a',45,'SKEPPAREN','VEM TÄNKER SPOLA DÄCK?');
 else if(b.kind===2)add(0,0,.3,b.n%2?'#3f7fa8':'#e8e4da',45,'BÅTTUREN','MAN ÖVER BORD!');
 else if(b.kind===3){add(0,-.6,.55,'#1d2026',35,'NYA BÅTEN','JAG HAR JUST TVÄTTAT!');add(.6,-2.2,.5,paint(b.n*5),20,'NYA BÅTEN','MIN SOLBRÄNNA!');}
 else add(.3,-1.6,.55,'#c8443a',45,'SEGLAREN','SJÖN SUGER!');
}
function placeBoat(b){
 const s=Math.sin(b.yaw),c=Math.cos(b.yaw);
 for(const h of b.crew){const [x,y,z]=h.seat;h.x=b.x+x*c+z*s;h.z=b.z-x*s+z*c;h.y=b.y+y;h.yaw=b.yaw;}
 boats.push(b);
}
function floatBoats(){
 boats.length=0;if(boatPool.size>400)boatPool.clear();
 const get=(id,kind,n)=>{let b=boatPool.get(id);if(!b){b={id,kind,n,x:0,y:0,z:0,yaw:0,speed:0};boatCrew(b);boatPool.set(id,b);}return b;};
 for(let n=0;n<2;n++){const k=Math.round((bird.z/tile-riverRows[n][0])/CITY);if(Math.abs(riverMiddle(n,k,bird.x)-bird.z)>260)continue;
  for(const dir of [1,-1]){const v=dir>0?2.6:2.1,gap=63,from=Math.floor((bird.x-125-dir*v*elapsed)/gap);
   for(let m=from;m<=from+5;m++){const h=hash(m,n*2+k*7,dir+811);if(h<.22)continue;const kind=h<.42?0:h<.55?1:h<.8?2:3;if(racing&&kind!==2)continue; // (on the ring course the river is kept clear)
    const x=(m+.5+.3*(hash(m,n,812)-.5))*gap+dir*v*elapsed,z=riverMiddle(n,k,x);
    const b=get('flod'+n+','+k+','+dir+','+m,kind,m),l=Math.hypot(1,riverSlope),o=dir*(kind===2?6.2:4.3);b.yaw=Math.atan2(dir,dir*riverSlope);b.x=x-o*riverSlope/l;b.z=z+o/l;b.y=WATER+.04;b.speed=v;placeBoat(b);}}
 }
 const ix=Math.floor(bird.x/tile),iz=Math.floor(bird.z/tile); // sails on the lakes
 for(let i=ix-3;i<=ix+3;i++)for(let j=iz-3;j<=iz+3;j++){if(!(riverLinks[cityAt(i,j)]&48)||hash(i,j,813)<.45)continue;
  const b=get('segel'+i+','+j,4,i*3+j),a=elapsed*.13*(hash(i,j,814)<.5?1:-1)+hash(i,j,815)*tau,turn=hash(i,j,814)<.5?1:-1;
  b.x=(i+.5)*tile+8*Math.sin(a);b.z=(j+.5)*tile+8*Math.cos(a);b.y=WATER+.04;b.yaw=a+turn*Math.PI/2;b.speed=1;placeBoat(b);}
}
// The boat that something at x,y,z is touching.
function boatHit(b,x,y,z,r=0){
 const k=boatKinds[b.kind],s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=x-b.x,dz=z-b.z,side=dx*c-dz*s,along=dx*s+dz*c,d=[k.wide/2+r-Math.abs(side),k.long/2+r-Math.abs(along),k.high+b.y+r-y],m=Math.min(...d);
 if(m<0)return null;const i=d.indexOf(m);return {n:i===2?[0,1,0]:i===0?[Math.sign(side)*c,0,-Math.sign(side)*s]:[Math.sign(along)*s,0,Math.sign(along)*c],depth:m,cause:k.name};
}

const brokeUmb=new Set(), alarms=new Map();
let hawk=null;
// Boats drift down the canal, under the bridges and on into the next block.
// Two lanes, one each way, with their own speed and spacing per canal. The same formula in every block, so a boat
// that slips under a bridge comes out on the other side.
function boatsAt(b){
 const a=hash(b.i,1,3),c=hash(b.i,2,3);
 return [{x:b.x+19+.6*Math.sin(elapsed*.4+b.j),z:b.z+wrap(elapsed*(1.6+a)+a*tile,tile),yaw:0},
         {x:b.x+23+.6*Math.sin(elapsed*.3+b.j),z:b.z+tile-wrap(elapsed*(1.3+c)+c*tile,tile),yaw:Math.PI}];
}
function balloons(){
 const out=[],S=168,ci=Math.round(bird.x/S),cj=Math.round(bird.z/S);
 for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
  const h=hash(i,j,55);if(h<.45)continue;const s=h*40;
  out.push({id:'bal'+i+','+j,hue:h,x:i*S+84+30*Math.sin(elapsed*.06+s),y:44+7*Math.sin(elapsed*.1+s),z:j*S+84+30*Math.cos(elapsed*.05+s)});
 }
 return out;
}
// Eight players and a ball that nobody ever sees go in the goal: they run about after it, each in a part of the pitch of their own. The referee stands and points.
function playBall(h,b){
 if(scored.has(h.id))return;const n=h.play,t=elapsed*.55,s=hash(b.i,b.j,n+260)*9,bx=5.5*Math.sin(t*.9+b.i)+2*Math.sin(t*2.3),bz=8*Math.sin(t*.7+b.j*2)+2*Math.sin(t*1.9);
 const hx=n===9?6*Math.sin(t*.5):(n%3-1)*4.6,hz=n===1?-9.6:n===2?9.6:n===9?0:(Math.floor((n-3)/2)-1)*5.6,go=n<3?.18:.55,x=b.x+21+mix(hx,bx,go)+.8*Math.sin(t*1.7+s),z=b.z+21+(n<3?hz:mix(hz,bz,go)+.8*Math.cos(t*1.4+s)),dx=x-h.x,dz=z-h.z;
 h.running=true;h.yaw=Math.atan2(b.x+21+bx-x,b.z+21+bz-z);h.x=x;h.z=z;h.route+=Math.hypot(dx,dz); // (whoever stands still looks at the ball)
}
function parkedOf(b){
 return b.parkedCars||(b.parkedCars=b.parked.map((p,n)=>({id:'park:'+b.i+','+b.j+','+n,parked:true,x:p.x,y:0,z:p.z,tilt:0,yaw:p.yaw,speed:0,cab:false,hatch:n%2===0,color:p.c,spot:p})));
}
// Cars on a bridge: how high up they are and how much they lean with it.
function onDeck(c){
 c.y=c.tilt=0;if(blockType(Math.floor(c.x/tile),Math.floor(c.z/tile))!==4)return;const y=deckAt(c.x,c.z);if(y===null)return;
 const s=1.6*Math.sin(c.yaw),k=1.6*Math.cos(c.yaw),f=deckAt(c.x+s,c.z+k)||0,r=deckAt(c.x-s,c.z-k)||0;c.y=(f+r)/2;c.tilt=Math.atan2(f-r,3.2);
}
function crashCar(c,parent,mine=true){ // mine: the player's doing. What a tank runs over, and what then drives into that, pays nothing.
 if(wrecks.has(c.id))return;if(carPool.delete(c.id))leaveNode(c);scares.push({x:c.x,z:c.z,t:elapsed});if(scares.length>8)scares.shift();
 Object.assign(c,{startX:c.x,startZ:c.z,startYaw:c.yaw,hitTime:elapsed,spin:hash(c.x,c.z,2)>.5?1:-1,
  pileTime:parent?parent.pileTime:elapsed,mine:parent?parent.mine:mine,chain:parent?parent.chain+1:1});
 wrecks.set(c.id,c);crunch();if(Math.hypot(c.x-bird.x,c.z-bird.z)<30)shake=Math.max(shake,.4);
 if(parent&&c.mine){carsHit++;run.chain=Math.max(run.chain,c.chain);award(15*c.chain,'KEDJEKROCK ×'+c.chain,null,0,[c.x,c.y+2.5,c.z]);}
}
// The tank refills by itself as soon as the bird stops spraying.
function recharge(dt,pressed){
 if(!pressed||emptyTank){
  refillWait-=dt;
  if(refillWait<=0){tank=Math.min(1,tank+dt*.26);if(tank>=.25)emptyTank=false;}
 }
}
// Fresh droppings on the ground are slippery: cars spin out on a big patch, people on a small one. With pizza cheese in them they are glue instead: they last longer, and a single one is enough.
const stuckSays=['MIN SKO!','JAG SITTER FAST!','ÄR DET OST?!','SLÄPP!','INTE NYA SKORNA!'];
function slips(){
 // The fresh puddles on the ground go into 2 m squares, so that each car and person only looks at the few beside it.
 const cells=new Map(),cellKey=(gx,gz)=>(gx+50000)*100000+gz+50000;let fresh=0;
 for(const s of stains){
  if(s.used||s.wall!==undefined||s.y>=.3||elapsed-s.t>=(s.sticky?45:25))continue;
  const key=cellKey(Math.floor(s.x/2),Math.floor(s.z/2));let l=cells.get(key);if(!l)cells.set(key,l=[]);l.push(s);fresh+=s.sticky?2:1;
 }
 if(fresh<2)return;
 const near=(x,z,r)=>{
  const patch=[],r2=r*r;
  for(let i=Math.floor((x-r)/2);i<=Math.floor((x+r)/2);i++)for(let j=Math.floor((z-r)/2);j<=Math.floor((z+r)/2);j++){
   const l=cells.get(cellKey(i,j));if(l)for(const s of l)if(!s.used&&(s.x-x)**2+(s.z-z)**2<r2)patch.push(s);
  }
  return patch;
 };
 for(const c of cars){
  if(c.parked||wrecks.has(c.id))continue;
  const patch=near(c.x,c.z,1.8),glue=patch.filter(s=>s.sticky).length>1;if(patch.length<6&&!glue)continue;
  for(const s of patch)s.used=true;
  crashCar(c);carsHit++;run.carSlips++;run.stuck+=+glue;award(glue?25:20,glue?'FASTKLISTRAD BIL':'BAJSHALKA',null,0,[c.x,2.5,c.z]);bubble(c.x,2.3,c.z,glue?'DEN SITTER FAST!':'JAG HALKAR!');if(glue)unstick();
 }
 for(const h of people){
  if(h.fixed||h.event||h.y>.1||scored.has(h.id))continue; // (not on a bridge)
  const patch=near(h.x,h.z,.9),glue=patch.some(s=>s.sticky);if(patch.length<2&&!glue)continue;
  if(glue){for(const s of patch)s.used=true;scored.add(h.id);fallen.set(h.id,elapsed);run.people++;run.stuck++;award(10,'FASTNADE',null,0,[h.x,2.4,h.z]);bubble(h.x,2.1,h.z,stuckSays[run.stuck%stuckSays.length]);unstick();continue;}
  for(const s of patch)s.used=true;
  scored.add(h.id);fallen.set(h.id,elapsed);hits++;run.people++;feedLine('HALKADE',5);addPoints(5);
  popups.push({x:h.x,y:2.2,z:h.z,text:'+5',t:elapsed});bubble(h.x,2.1,h.z,'HOPPSAN!');yelp();
 }
}
// One hit from fruit or the hawk costs a feather; only the last one brings the bird down.
function hurt(text,surface,wall){
 if(shield>0||state!=='play')return;
 if(racing){shield=1;blow(surface.n,.3);tone(260,120,.18,'sawtooth',.04);return;} // on the ring course a knock only costs time
 if(run.cleanPts===undefined)run.cleanPts=points; // how far the flight got with every feather left (see countFlight)
 if(--feathers>0){
  const hawked=surface.hawk;shield=hawked?gripTime+1.5:1.5;combo=0;comboTime=0;blow(surface.n,hawked?1:.4);
  if(hawked)slowDown(.28,.62);else if(!wall){bird.vy-=7;bird.speed=Math.max(10,bird.speed*.7);} // (what the hawk does to the flight: mauled in hawk.js)
  banner(text,feathers===1?'Sista fjädern':feathers+' fjädrar kvar','hurt',1.9);tone(260,90,.25,'sawtooth',.06);return;
 }
 startCrash(surface);
}
// ---- Five stars: tanks roll in along the streets and fire shells that burst into wide nets.
// They do not trust bridges, and a street that ends at the river is no way either: goodWay says whether the next bit of street is one.
let tanks=[],tankWait=0;
const goodWay=(ax,dir,x,z)=>{const line=Math.round((ax?x:z)/tile),at=Math.round((ax?z:x)/tile);return firmStreet(!ax,line,dir>0?at:at-1);};
function tankContact(t,x,y,z,r=0){
 if(y>2.7+r)return false;
 const dx=x-t.x,dz=z-t.z,s=Math.sin(t.yaw),c=Math.cos(t.yaw);
 return Math.abs(dx*c-dz*s)<1.9+r&&Math.abs(dx*s+dz*c)<3.5+r;
}
function updateTanks(dt){
 if(wanted<5){tanks=[];return;}
 tankWait-=dt;
 if(tankWait<=0&&tanks.filter(t=>t.hp>0).length<2){
  // Arrive at a crossing a couple of blocks ahead of the bird, so flying straight on does not shake them off.
  let tx=Math.round((bird.x+Math.sin(bird.angle)*105)/tile)*tile,tz=Math.round((bird.z+Math.cos(bird.angle)*105)/tile)*tile;for(let k=0;k<4&&overWater(tx,tz);k++)tz+=tile;
  const sx=Math.sign(tx-bird.x)||1,[ax,dir]=[[0,-sx],[1,Math.sign(bird.z-tz)||1],[0,sx],[1,-(Math.sign(bird.z-tz)||1)]].find(([a,d])=>goodWay(a,d,tx,tz))||[0,-sx];
  tanks.push({x:tx,z:tz,ax,dir,yaw:ax?(dir>0?0:Math.PI):dir*Math.PI/2,turret:0,hp:14,cool:3,aim:0,dead:0,splats:[],id:Math.random(),speed:0,mode:'drive',plan:null,pitch:0,roll:0,recoil:0,fired:-9,muzzle:null,exhaust:0,left:0,right:0,vl:0,vr:0,lift:0});
  if(tankWait>-90)banner('STRIDSVAGNAR','Sväng när de siktar','alert',3.2);
  tankWait=9;
 }
 for(const t of tanks){
  t.recoil*=Math.exp(-dt*3.5);
  if(t.hp<=0){t.dead+=dt;t.speed=Math.max(0,t.speed-6*dt);t.vl=t.vr=0;t.pitch=mix(t.pitch,0,1-Math.exp(-dt*3));t.lift=mix(t.lift||0,-.115,1-Math.exp(-dt*2.6));continue;} // (the barrel sinks)
  // Forty tonnes do not turn on a coin: the tank brakes before a crossing where it means to turn,
  // stops, pivots on its tracks to the new street and then pulls away again. Straight on it keeps its speed.
  const top=9,accel=3.2,brake=5.5,before=t.speed,faced=t.yaw;
  if(t.mode==='pivot'){
   const d=wrap(t.goalYaw-t.yaw+Math.PI,tau)-Math.PI,turn=clamp(d,-1.05*dt,1.05*dt)*clamp(Math.abs(d)/.25,.35,1);
   t.yaw+=turn;t.roll=mix(t.roll,-turn/dt*.03,1-Math.exp(-dt*6));
   if(Math.abs(d)<.015){t.yaw=t.goalYaw;t.mode='drive';t.roll=0;}
  }else{
   const along=t.ax?'z':'x',cross=t.ax?'x':'z',pos=t[along];
   const node=t.dir>0?(Math.floor((pos+.01)/tile)+1)*tile:(Math.ceil((pos-.01)/tile)-1)*tile,dist=(node-pos)*t.dir;
   if(!t.plan||t.plan.node!==node){ // decide what to do at the next crossing: turn towards the bird if that is the shorter way
    const ahead=bird[along]-node,side=bird[cross]-t[cross];
    t.plan=Math.abs(side)>Math.abs(ahead)+6||ahead*t.dir<-8?{node,turn:true,ax:1-t.ax,dir:Math.sign(side)||1}:{node,turn:false};
    const at=t.ax?[t.x,node]:[node,t.z],good=(ax,dir)=>goodWay(ax,dir,...at),q=t.plan,s=Math.sign(side)||1;
    if(!good(q.turn?q.ax:t.ax,q.turn?q.dir:t.dir)){const w=[[1-t.ax,s],[t.ax,t.dir],[1-t.ax,-s],[t.ax,-t.dir]].find(w=>good(...w));if(w)t.plan=w[0]===t.ax&&w[1]===t.dir?{node,turn:false}:{node,turn:true,ax:w[0],dir:w[1]};}
   }
   const target=t.plan.turn?Math.min(top,Math.max(.9,Math.sqrt(2*brake*Math.max(0,dist-.4)))):top;
   t.speed=t.speed<target?Math.min(target,t.speed+accel*dt):Math.max(target,t.speed-brake*dt);
   const step=t.speed*dt;
   if(t.plan.turn&&dist<=step+.02){
    t[along]=node;t.speed=0;t.ax=t.plan.ax;t.dir=t.plan.dir;t.plan=null;t.mode='pivot';
    t.goalYaw=t.ax?(t.dir>0?0:Math.PI):t.dir*Math.PI/2;
   }else t[along]+=t.dir*step;
   t.yaw+=clamp(wrap((t.ax?(t.dir>0?0:Math.PI):t.dir*Math.PI/2)-t.yaw+Math.PI,tau)-Math.PI,-dt*.8,dt*.8);
   t.roll=mix(t.roll,0,1-Math.exp(-dt*4));
  }
  { // how far each track has gone round: the outer one further in a bend, and one of them backwards when it turns on the spot
   const turned=(wrap(t.yaw-faced+Math.PI,tau)-Math.PI)*1.53,gone=t.mode==='pivot'?0:t.speed*dt;t.left=(t.left||0)+gone+turned;t.right=(t.right||0)+gone-turned;t.vl=(gone+turned)/Math.max(dt,1e-4);t.vr=(gone-turned)/Math.max(dt,1e-4);}
  // The hull squats back when it pulls away and dips forward when it brakes; firing rocks it back.
  const a=(t.speed-before)/Math.max(dt,1e-4);t.pitch=mix(t.pitch,clamp(-a*.009,-.05,.05),1-Math.exp(-dt*5));
  t.exhaust=a>.5||t.mode==='pivot'?Math.min(1,t.exhaust+dt*3):Math.max(0,t.exhaust-dt*1.2);
  for(const c of cars)if(!c.parked&&!wrecks.has(c.id)&&tankContact(t,c.x,1,c.z,1))crashCar(c,null,false); // nothing stops a tank
  const dx=bird.x-t.x,dz=bird.z-t.z,far=Math.hypot(dx,dz);
  t.turret+=clamp(wrap(Math.atan2(dx,dz)-t.turret+Math.PI,tau)-Math.PI,-dt*2.2,dt*2.2);
  t.lift=mix(t.lift||0,clamp(Math.atan2(bird.y-2.1,far-1),-.08,.75),1-Math.exp(-dt*5)); // the gun follows the bird up
  t.cool-=dt;
  if(t.aim>0){
   t.aim-=dt;
   if(t.aim<=0){ // fire at where the bird will be; the shell cannot turn
    // Lead the bird along the curve it is actually flying, including its turn and its climb or sink.
    const speed=78,v=forwardSpeed();let T=Math.hypot(far,bird.y-2.8)/speed,px=0,pz=0;
    for(let k=0;k<3;k++){const a=bird.angle+(bird.turn||0)*T*.85;px=bird.x+(Math.abs(bird.turn||0)>.05?(Math.cos(bird.angle)-Math.cos(a))/(bird.turn)*v*.85+Math.sin(bird.angle)*v*T*.15:Math.sin(bird.angle)*v*T);
     pz=bird.z+(Math.abs(bird.turn||0)>.05?(Math.sin(a)-Math.sin(bird.angle))/(bird.turn)*v*.85+Math.cos(bird.angle)*v*T*.15:Math.cos(bird.angle)*v*T);T=Math.hypot(px-t.x,bird.y-2.8,pz-t.z)/speed;}
    const tx=px-t.x,ty=bird.y+bird.vy*T*.8-2.8,tz=pz-t.z,l=Math.hypot(tx,ty,tz)||1;
    thrown.push({kind:'shell',x:t.x+tx/l*3.5,y:2.8+ty/l*3.5,z:t.z+tz/l*3.5,vx:tx/l*speed,vy:ty/l*speed,vz:tz/l*speed,age:0,windup:0,fuse:Math.max(.15,T-.13),spin:0});
    cannon(far);t.recoil=1;t.fired=elapsed;{const s=Math.sin(t.turret),c=Math.cos(t.turret),u=Math.cos(t.lift),r=1.15+4.09*u;t.muzzle=[t.x+s*r,2.1+4.09*Math.sin(t.lift),t.z+c*r];t.aimed=[s*u,Math.sin(t.lift),c*u];} // (where the barrel ends, see tank.js)
    if(far<60)shake=Math.max(shake,.35);
   }
  }else if(t.cool<=0&&far<150&&bird.y>4){t.aim=.85;t.cool=4.2;}
 }
 tanks=tanks.filter(t=>(t.hp>0||t.dead<25)&&Math.hypot(t.x-bird.x,t.z-bird.z)<210);
}

// ---- Four stars: a police helicopter. It follows the bird above the rooftops and sweeps a searchlight after it.
// The beam turns slowly, so hard turns shake it off, and a building between the bird and the helicopter hides it.
// Held in the light long enough, the bird gets a net fired at it from the open side door.
let heli=null,heliEnabled=false; // switched off for now: set heliEnabled to true to bring it back at four stars
function heliSees(h){
 const dx=bird.x-h.x,dy=bird.y-h.y,dz=bird.z-h.z;
 for(let k=1;k<12;k++){const f=k/12;if(solid(h.x+dx*f,h.y+dy*f,h.z+dz*f))return false;}
 return true;
}
function updateHeli(dt){
 if(wanted<4||!heliEnabled){heli=null;return;}
 const b=bird;
 if(!heli){
  heli={x:b.x-Math.sin(b.angle)*160,y:62,z:b.z-Math.cos(b.angle)*160,vx:0,vy:0,vz:0,yaw:b.angle,tilt:0,roll:0,rotor:0,
   beam:[0,-1,0],lock:0,cool:3,lit:false,seen:false};
  banner('POLISHELIKOPTERN','Göm dig från strålkastaren','alert',3.2);
 }
 const h=heli,v=forwardSpeed();
 // Hang behind and above the bird, never below the rooftops.
 const tx=b.x-Math.sin(b.angle)*20,tz=b.z-Math.cos(b.angle)*20,ty=Math.max(b.y+17,50);
 const ax=clamp((tx-h.x)*.9-h.vx*1.5,-13,13),ay=clamp((ty-h.y)*1.2-h.vy*2,-8,8),az=clamp((tz-h.z)*.9-h.vz*1.5,-13,13);
 h.vx+=ax*dt;h.vy+=ay*dt;h.vz+=az*dt;const sp=Math.hypot(h.vx,h.vz),max=30;if(sp>max){h.vx*=max/sp;h.vz*=max/sp;}
 h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;h.rotor+=dt*38;
 // The nose points where it is going when it is fast, and at the bird when it hovers. It leans into its acceleration.
 const want=sp>6?Math.atan2(h.vx,h.vz):Math.atan2(b.x-h.x,b.z-h.z),turn=wrap(want-h.yaw+Math.PI,tau)-Math.PI;
 h.yaw+=clamp(turn,-dt*1.2,dt*1.2);
 const fwd=ax*Math.sin(h.yaw)+az*Math.cos(h.yaw),side=ax*Math.cos(h.yaw)-az*Math.sin(h.yaw);
 h.tilt=mix(h.tilt,clamp(fwd*.025,-.3,.3),1-Math.exp(-dt*3));h.roll=mix(h.roll,clamp(side*.025,-.3,.3),1-Math.exp(-dt*3));
 // The searchlight swings towards the bird at a limited rate.
 const dx=b.x-h.x,dy=b.y-h.y,dz=b.z-h.z,d=Math.hypot(dx,dy,dz)||1,goal=[dx/d,dy/d,dz/d];
 const cos=clamp(h.beam[0]*goal[0]+h.beam[1]*goal[1]+h.beam[2]*goal[2],-1,1),ang=Math.acos(cos),f=Math.min(1,.9*dt/Math.max(1e-4,ang));
 h.beam=h.beam.map((q,i)=>mix(q,goal[i],f));const bl=Math.hypot(...h.beam)||1;h.beam=h.beam.map(q=>q/bl);
 h.seen=heliSees(h);h.lit=h.seen&&ang<.16&&d<140;
 h.lock=clamp(h.lock+(h.lit?dt/1.8:-dt/1.2),0,1);h.cool-=dt;
 if(h.lock>=1&&h.cool<=0&&state==='play'){ // fire a net at where the bird will be
  const speed=48,T=d/speed,px=b.x+Math.sin(b.angle)*v*T-h.x,py=b.y+b.vy*T*.5-h.y,pz=b.z+Math.cos(b.angle)*v*T-h.z,l=Math.hypot(px,py,pz)||1;
  thrown.push({kind:'shell',x:h.x,y:h.y-1.2,z:h.z,vx:px/l*speed,vy:py/l*speed,vz:pz/l*speed,age:0,windup:0,fuse:Math.max(.15,T-.15),spin:0});
  burst({type:'bandpass',from:1800,to:300,q:1.4,gain:.35,dur:.25});h.lock=.35;h.cool=4;
 }
 if(state==='play'&&Math.hypot(b.x-h.x,b.y-h.y+.6,b.z-h.z)<3.4)startCrash({n:[0,1,0],depth:0,cause:'Helikoptern vann.'});
}
