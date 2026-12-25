'use strict';
// The hawk (a goshawk, duvhök): from three stars it hunts the pigeon. In three parts: the hunt with its strike, how it moves, and how it is drawn.

// ---- 1. The hunt and the strike
// It circles in the sun, and only its shadow is seen: round the spot you are aiming at, and then in over it. Then the hawk stoops, and it comes from behind,
// in over your shoulder and past the camera, claws first. When it is sure to hit, time slows for the last moment: whoever swerves right then may still get away.
// A hard turn, a dive to street level or a building in between makes it miss.
// h.mode: circle, lock, stoop, grip (it has you), climb. For the drawing: h.tuck folded 0..1, h.flap the beat, h.bank, h.strike legs forward and wings flung
// open 0..1, h.grab claws closed 0..1. h.sx, sy, sz: where its shadow is cast from. That is not where it is while it stoops: the shadow slides in under you.
const gripTime=.5,hawkFeet=[0,-.62,.5]; // seconds it holds on (the game's); where its feet are with the legs out: to the right of, above and ahead of its middle
function updateHawk(dt){
 if(wanted<3){hawk=null;return;}
 const L=sky.dir,b=bird,fierce=wanted>=4;
 if(!hawk){
  hawk={x:b.x+L[0]*120,y:b.y+80,z:b.z+L[2]*120,vx:0,vy:0,vz:1,mode:'circle',t:fierce?5:7,orbit:0,flap:0,miss:99,tuck:0,dread:0,beat:0,size:2.3,bank:0,yaw:0,
   strike:0,grab:0,near:0,out:9,ox:0,oy:0,oz:0,time:1,s0:0,u0:0,jx:0,jy:0,sx:0,sy:0,sz:0};
  banner('HÖKEN','Sväng när skuggan når siktet','alert',3.6);screech();
 }
 const h=hawk,ox=h.x,oy=h.y,oz=h.z,ease=rate=>1-Math.exp(-dt*rate);
 const steer=(tx,ty,tz,rate)=>{ // turn the velocity towards a direction by at most `rate` radians per second
  const speed=Math.hypot(h.vx,h.vy,h.vz)||1,ux=h.vx/speed,uy=h.vy/speed,uz=h.vz/speed;
  const cos=clamp(ux*tx+uy*ty+uz*tz,-1,1),f=Math.min(1,rate*dt/Math.max(1e-4,Math.acos(cos)));
  const nx=mix(ux,tx,f),ny=mix(uy,ty,f),nz=mix(uz,tz,f),l=Math.hypot(nx,ny,nz)||1;
  h.vx=nx/l*speed;h.vy=ny/l*speed;h.vz=nz/l*speed;return cos;
 };
 const leave=()=>{h.mode='climb';h.t=2.4;h.near=0;h.out=0;};
 h.t-=dt;let cast=0; // how much of the way from the hawk to where its shadow comes from
 if(h.mode==='circle'||h.mode==='lock'){
  const lock=h.mode==='lock',p=payload(),aim=at(p,Math.max(0,flightTime(p,0)));
  const k=lock?clamp(h.t/1.6,0,1):1,r=(15+4*Math.sin(h.orbit*.37))*k*k;
  h.orbit+=dt*(lock?1.7:.75);
  // Stand between the sun and the ground point where the shadow should fall.
  const gx=aim[0]+Math.cos(h.orbit)*r,gz=aim[2]+Math.sin(h.orbit)*r,alt=clamp(b.y+26,40,104),s=alt/L[1],f=ease(lock?4.5:1.6);
  h.x+=(gx+L[0]*s-h.x)*f;h.y+=(alt-h.y)*f;h.z+=(gz+L[2]*s-h.z)*f;
  const g=ease(6);h.vx=mix(h.vx,(h.x-ox)/dt,g);h.vy=mix(h.vy,(h.y-oy)/dt,g);h.vz=mix(h.vz,(h.z-oz)/dt,g);
  h.tuck=mix(h.tuck,0,ease(4));h.strike=mix(h.strike,0,ease(4));h.grab=mix(h.grab,0,ease(3));h.size=mix(h.size,lock?3.4:2.3,ease(2.2));h.dread=mix(h.dread,lock?1-.55*k:.14,ease(5));h.flap+=dt*3.4;
  if(!lock&&h.t<=0&&b.y>15){h.mode='lock';h.t=1.6-.5*clamp((b.y-45)/30,0,1);screech(true);} // high up there is less warning
  else if(lock&&b.y<13){h.mode='circle';h.t=3;}
  else if(lock&&h.t<=0){
   // It lets itself fall. As far off as it was in the sun, but from behind: q is the way to it, seen from the bird: over the camera, a little to the right.
   const speed=(fierce?50:44)+8*clamp((b.y-45)/30,0,1),T=Math.hypot(b.x-h.x,b.y-h.y,b.z-h.z)/speed,v=forwardSpeed(),s=Math.sin(b.angle),c=Math.cos(b.angle);
   const qx=-.79*s+.22*c,qy=.57,qz=-.79*c-.22*s,Vx=s*v,Vy=b.vy*.5,Vz=c*v,along=qx*Vx+qy*Vy+qz*Vz;
   const W=Math.max(16,along+Math.sqrt(Math.max(0,along*along+speed*speed-Vx*Vx-Vy*Vy-Vz*Vz))); // how fast it closes in
   h.ox=h.x-b.x-qx*W*T;h.oy=h.y-b.y-qy*W*T;h.oz=h.z-b.z-qz*W*T;h.x-=h.ox;h.y-=h.oy;h.z-=h.oz;h.time=T;cast=1;
   h.vx=Vx-qx*W;h.vy=Vy-qy*W;h.vz=Vz-qz*W;h.mode='stoop';h.t=4.5;h.miss=99;h.near=h.jx=h.jy=0;whoosh();
  }
 }else if(h.mode==='stoop'){
  const v=forwardSpeed(),Vx=Math.sin(b.angle)*v,Vy=b.vy*.5,Vz=Math.cos(b.angle)*v,rx=b.x-h.x,ry=b.y-h.y,rz=b.z-h.z,d=Math.hypot(rx,ry,rz);
  // T: how long until it is closest, near: how close that will be if nothing changes.
  const wx=Vx-h.vx,wy=Vy-h.vy,wz=Vz-h.vz,T=Math.max(0,-(rx*wx+ry*wy+rz*wz)/(wx*wx+wy*wy+wz*wz)),near=Math.hypot(rx+wx*T,ry+wy*T,rz+wz*T);
  const tx=rx+Vx*T,ty=ry+Vy*T,tz=rz+Vz*T,l=Math.hypot(tx,ty,tz)||1;
  // In the last half second it is committed: a bird that is turning hard when it arrives slips past.
  const cos=steer(tx/l,ty/l,tz/l,T<(fierce?hawkCommit[1]:hawkCommit[0])?0:(fierce?.3:.22)+.14*clamp((b.y-45)/30,0,1));
  h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;h.dread=1;h.size=mix(h.size,2.6,ease(3));h.miss=Math.min(h.miss,d);cast=clamp(T/h.time,0,1);
  if(T<.26&&near<5){const k=clamp((.25-T)/.19,0,1);h.strike=Math.max(h.strike,k*k*(3-2*k));} // the wings are flung open and the legs shoot forward
  h.tuck=mix(h.tuck,h.strike>0?0:1,ease(h.strike>0?16:6));
  if(!h.near&&T>0&&T<.27&&near<2&&d<13&&shield<=0){h.near=1;h.s0=b.askTurn||0;h.u0=b.askUp||0;closeIn();}
  if(h.near)lastChance(h,b,dt,T);
  if(d<1.9&&shield<=0){const w=Math.hypot(wx,wy,wz)||1;return strike(h,b,[-wx/w,-wy/w,-wz/w]);}
  else if((cos<0&&d>3)||h.y<14||h.t<=0||solid(h.x,h.y,h.z)){
   if(h.miss<9&&state==='play'){run.dodges++;addPoints(30);feedLine('HÖKEN MISSADE',30);popups.push({x:b.x,y:b.y+1.2,z:b.z,text:'+30',t:elapsed,gold:true});
    if(h.miss<4.2){swish();shake=Math.max(shake,.55);joltCamera([-wx/50,-wy/50,-wz/50],.3);shed(2,0);}else whoosh();} // the wind of its wings
   leave();
  }
 }else if(h.mode==='grip'){
  b.grip=Math.max(0,h.t);h.strike=1;h.grab=1;h.tuck=0;h.dread=1;clutch(h,b,dt,17);
  if(h.t<=0||b.daze<=0)tearLoose(h,b);
 }else{ // away, low and heavy at first if it has something in its claws, so that it is seen, and then up to start circling again
  h.out+=dt;const flat=Math.hypot(h.vx,h.vz)||1,up=h.grab>.5?mix(.1,.69,ramp(h.out,.45,1.5)):.69,on=Math.sqrt(1-up*up);steer(h.vx/flat*on,up,h.vz/flat*on,2.6);
  const speed=Math.hypot(h.vx,h.vy,h.vz),slow=Math.max(24,speed*Math.exp(-dt*1.3))/speed;
  h.vx*=slow;h.vy*=slow;h.vz*=slow;h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;
  h.tuck=mix(h.tuck,0,ease(3));h.strike=mix(h.strike,0,ease(h.grab>.5?2.4:7));h.dread=mix(h.dread,0,ease(2));h.size=mix(h.size,2.3,ease(2));h.flap+=dt*(h.grab>.5?13:8);
  if(h.grab>.5&&h.out>.1&&Math.floor(h.flap/tau)>Math.floor((h.flap-dt*13)/tau))wingWhuff(.8/(1+h.out*1.5));
  if(h.t<=0){h.mode='circle';h.t=fierce?4:6;}
 }
 h.sx=h.x+h.ox*cast;h.sy=h.y+h.oy*cast;h.sz=h.z+h.oz*cast;
 const yaw=Math.atan2(h.vx,h.vz),turn=wrap(yaw-h.yaw+Math.PI,tau)-Math.PI;
 h.bank=mix(h.bank,h.mode==='grip'?0:clamp(turn/dt*.5,-1,1),ease(4));h.yaw=yaw;
 if(h.grab>.5)carryFeather(h);
 h.beat-=dt;if(h.dread>.3&&h.beat<=0){heartbeat(h.dread);h.beat=mix(1,.36,h.dread);}
}
const hawkCommit=[.55,.4]; // it can not bend its way any more in the last so many seconds: at three stars, and from four
// The last moment, in slow motion. A key or a thumb that goes another way than before throws the bird aside (or down, or up): begun early enough it is away.
function lastChance(h,b,dt,T){
 if(T>.045)slowDown(calmer.matches?.45:.3,.06);else if(T<=0)h.near=0;
 const turn=(b.askTurn||0)-h.s0,rise=(b.askUp||0)-h.u0,quick=1-Math.exp(-dt*34);
 if(Math.abs(turn)>.6&&!h.jx)h.jx=Math.sign(turn)*.01;
 if(Math.abs(rise)>.6&&!h.jy)h.jy=Math.sign(rise)*.01;
 if(h.jx){h.jx+=(Math.sign(h.jx)*15-h.jx)*quick;const x=b.x+Math.cos(b.angle)*h.jx*dt,z=b.z-Math.sin(b.angle)*h.jx*dt;if(!solid(x,b.y,z,.7)){b.x=x;b.z=z;}b.vb+=h.jx*.055;}
 if(h.jy){h.jy+=(Math.sign(h.jy)*12-h.jy)*quick;if(h.jy>0||b.y-groundUnder(b,3)>4.5)b.y+=h.jy*dt;b.vp+=h.jy*.03;}
}
// It hits. n: which way it was going, seen from the bird.
function strike(h,b,n){
 h.mode='grip';h.t=b.grip=gripTime;h.near=h.jx=h.jy=0;h.strike=1;h.grab=1;h.tuck=0;b.daze=gripTime+dazeTime;b.rolled=n[0]*Math.cos(b.angle)-n[2]*Math.sin(b.angle)<0?-1:1;
 hawkStrike();clutch(h,b,0,0);h.sx=h.x;h.sy=h.y;h.sz=h.z;
 hurt('HÖKEN SLOG TILL',{n,depth:0,hawk:true,cause:'Höken tog dig.'});
}
// It sits on the bird's back and goes where the bird goes, and its wings beat all the while.
function clutch(h,b,dt,rate){
 const v=crash?Math.hypot(crash.velocity[0],crash.velocity[2]):forwardSpeed(),before=h.flap;h.flap+=dt*rate;
 h.vx=Math.sin(b.angle)*v;h.vz=Math.cos(b.angle)*v;h.vy=(crash?crash.velocity[1]:b.vy)*.5;
 const s=Math.sin(b.angle),c=Math.cos(b.angle),lift=.07*Math.sin(h.flap),tug=.06*Math.sin(h.flap*.5+1),x=tug-hawkFeet[0],y=.13+lift-hawkFeet[1],z=-.02-hawkFeet[2];
 h.x=b.x+c*x+s*z;h.y=b.y+y;h.z=b.z-s*x+c*z;
 if(dt&&Math.floor(h.flap/tau)>Math.floor(before/tau))wingWhuff(1);
}
// The bird tears itself loose: feathers are left behind, and the hawk leaves ahead of the camera, with one of them in its claws.
function tearLoose(h,b){
 const a=b.angle-b.rolled*.16,v=Math.max(22,forwardSpeed()+9);b.grip=0;b.moult=3.6;b.nextDown=0;
 h.mode='climb';h.t=2.8;h.out=0;h.vx=Math.sin(a)*v;h.vy=2.2;h.vz=Math.cos(a)*v;
 for(let k=0;k<13;k++)fling(k%4===3?1:k===5?2:0,6,[0,.4,0],1,.7);
 loose(2,h.x,h.y,h.z,0,0,0).held=h;ripLoose();joltCamera([-b.rolled*.5,.7,0],.32);
}
function carryFeather(h){
 const f=plume.find(f=>f.held);if(!f)return;
 const s=Math.sin(h.yaw),c=Math.cos(h.yaw),k=1-.75*(1-h.strike),z=hawkFeet[2]*k-.1;f.x=h.x+s*z;f.y=h.y+hawkFeet[1]*mix(.7,1,h.strike)-.05;f.z=h.z+c*z;f.heading=h.yaw+1.2;f.tumble[0]=.5+.4*Math.sin(h.flap);f.tumble[1]=.6;f.len=.55;f.age=Math.min(f.age,1);
 if(h.mode==='circle')f.held=null;
}
// ---- What it is like in its claws, and just after. Pressed down and rolled, but never into anything: less and less the closer the ground or a roof is.
// Steering comes back while it holds on (see simulate in game.js), and afterwards the bird only looks shaken.
const dazeTime=1.7,heldBy=b=>b.grip>0?clamp(b.grip/gripTime*1.25-.12,0,1):0;
function mauled(b,dt){
 b.daze=Math.max(0,b.daze-dt);const w=clamp(b.daze/dazeTime,0,1)**1.4,g=clamp(b.grip/gripTime,0,1),t=elapsed;
 if(b.grip>0){
  const room=b.y-groundUnder(b,5)-3.3,press=Math.sin(Math.PI*Math.min(1,(1-g)*1.05))**.7;
  b.y-=Math.min(8,Math.max(0,room)*1.8)*press*dt;b.speed+=(Math.max(9.5,b.speed*.55)-b.speed)*(1-Math.exp(-dt*3.2));
 }
 const roll=g*Math.min(1,(1-g)*5+.45);b.vb+=b.rolled*(1.05*roll)+w*(.42*Math.sin(t*23)+.2*Math.sin(t*37));b.vp+=-.34*roll+w*.2*Math.sin(t*19+1);
 b.effort=Math.max(b.effort,Math.min(1,w*1.6));b.fold=Math.min(b.fold,1-w);b.stumble=w*stumbleTime; // (b.stumble is what the pigeon's own look goes by)
}
// ---- The last feather: it does not let go. It presses the bird down, gets the weight up with heavy strokes and is off over the roofs with it.
function haul(c,dt){
 const b=bird,h=hawk,q=c.haul,s=Math.sin(b.angle),z=Math.cos(b.angle),t=dt*.68,ease=r=>1-Math.exp(-t*r);q.t+=t;if(q.t>7)return;
 let roof=0;for(const ahead of [3,9,16]){const px=b.x+s*ahead,pz=b.z+z*ahead;for(const [x,y,w,d,top] of buildings(Math.floor(px/tile),Math.floor(pz/tile)))if(px>x-2&&px<x+w+2&&pz>y-2&&pz<y+d+2)roof=Math.max(roof,top);}
 const goal=Math.max(roof+4,q.y+7),up=q.t<.42?-3.2:clamp((goal-b.y)*1.1,1.6,roof+3>b.y?11:5),v=mix(q.v,roof+1.5>b.y?3.5:11,clamp(q.t/.5,0,1));
 c.velocity[1]+=(up-c.velocity[1])*ease(4.5);c.velocity[0]=s*v;c.velocity[2]=z*v;
 const beat=1+.35*Math.sin(h.flap+.6);
 b.x+=s*v*t;b.z+=z*v*t;b.y+=c.velocity[1]*beat*t;b.angle+=q.turn*t;
 clutch(h,b,t,q.t<.42?17:12.5);h.strike=1;h.grab=1;h.sx=h.x;h.sy=h.y;h.sz=h.z;h.dread=0;h.yaw=b.angle;
 // limp: it hangs from its back and swings after every stroke
 const bank=(b.vb??b.bank)*1.02,fp=flightPitch(),k=ease(5);c.roll+=(-bank+.28*Math.sin(h.flap*.5)+.16*Math.sin(q.t*2.3)-c.roll)*k;c.pitch+=(-fp-.2+.2*Math.sin(h.flap-1.1)-c.pitch)*k;
 if((q.next-=t)<=0){q.next=.05+.13*Math.random()*(1+q.t*.5);const f=fling(Math.random()<.6?0:Math.random()<.85?1:2,1.8,noWay,0,.12);f.life+=1;}
 if(!q.cried&&q.t>.75){q.cried=true;screech(true);}
}
// The crash camera lets them go: it stops following, turns after them and watches them get smaller.
function haulView(c,dt){
 const q=c.haul,b=bird,dx=b.x-camera.x,dy=b.y+.3-camera.y,dz=b.z-camera.z,k=1-Math.exp(-dt*mix(1,4.5,ramp(q.t,.1,.8))),yaw=Math.atan2(camera.s,camera.c),pitch=Math.atan2(camera.sp,camera.cp);
 const y=yaw+(wrap(Math.atan2(dx,dz)-yaw+Math.PI,tau)-Math.PI)*k,p=mix(pitch,Math.atan2(-dy,Math.hypot(dx,dz))+.07,k);
 camera.s=Math.sin(y);camera.c=Math.cos(y);camera.sp=Math.sin(p);camera.cp=Math.cos(p);
}

// ---- 2. How it moves, and how it is drawn
function drawHawk(batch,k){
 const h=hawk,yaw=Math.atan2(h.vx,h.vz),pitch=Math.atan2(h.vy,Math.max(.01,Math.hypot(h.vx,h.vz))),roll=h.bank*.7;
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
 const w=([x,y,z])=>{ // roll, then nose up or down, then heading
  const bx=x*cr+y*sr,by=y*cr-x*sr,py=by*cp+z*sp,pz=z*cp-by*sp;
  return [h.x+(bx*cy+pz*sy)*k,h.y+py*k,h.z+(-bx*sy+pz*cy)*k];
 };
 const top=rgb('#3a2a1c'),mid=rgb('#5e4630'),pale=rgb('#d8c4a0'),bar=rgb('#7a5a3c'),dark=rgb('#1c140d'),yellow=rgb('#e8b830'),white=rgb('#efe8da');
 const tri=(a,b,c,col)=>batch.tri(w(a),w(b),w(c),col),t=h.tuck,flap=Math.sin(h.flap)*(1-t),tip=Math.sin(h.flap-.6)*(1-t);
 // Body in three rings so it reads as chest, belly and rump, dark above and barred pale below.
 const rings=[[.62,.1,.09],[.3,.2,.17],[0,.23,.19],[-.35,.17,.14],[-.6,.07,.06]].map(([z,rx,ry])=>[[0,ry,z],[rx,.02,z],[0,-ry*.85,z],[-rx,.02,z]]);
 for(let n=1;n<rings.length;n++)for(let i=0;i<4;i++){const a=rings[n-1],b=rings[n],j=(i+1)%4,col=i===1||i===2?(n%2?pale:bar):top;tri(a[i],a[j],b[j],col);tri(a[i],b[j],b[i],col);}
 // Head: pale brow, hooked yellow beak, dark eyes.
 const nose=[0,.03,.86];for(let i=0;i<4;i++)tri(nose,rings[0][i],rings[0][(i+1)%4],i<1||i>2?white:top);
 tri([0,.05,.84],[.05,-.01,.74],[0,-.09,.96],yellow);tri([0,.05,.84],[-.05,-.01,.74],[0,-.09,.96],yellow);
 for(const sd of [-1,1])tri([sd*.085,.07,.7],[sd*.1,.03,.66],[sd*.09,.07,.62],dark);
 // Tail: a fan of feathers with a dark band and a white tip.
 for(let i=-3;i<3;i++){const s=.11*(1.5-t*.8),a=i*s,b=(i+1)*s;
  tri([0,0,-.5],[a,0,-1.05],[b,0,-1.05],i%2?mid:top);tri([a,0,-1.05],[a*1.08,0,-1.2],[b*1.08,0,-1.2],dark);tri([a,0,-1.05],[b*1.08,0,-1.2],[b,0,-1.05],dark);
  tri([a*1.08,0,-1.2],[a*1.1,0,-1.27],[b*1.1,0,-1.27],white);tri([a*1.08,0,-1.2],[b*1.1,0,-1.27],[b*1.08,0,-1.2],white);}
 // Legs: tucked in flight, thrown forward with open talons in the stoop.
 for(const sd of [-1,1]){const foot=[sd*.1,-.22-.1*t,mix(-.3,.45,t)];tri([sd*.08,-.12,-.1],[sd*.13,-.12,-.05],foot,yellow);
  for(const c of [-.07,0,.07])tri(foot,[foot[0]+c,foot[1]-.09*t-.02,foot[2]+.1],[foot[0]+c*.5,foot[1],foot[2]+.03],dark);}
 // Wings: arm, hand and six separate finger feathers; barred underneath. They sweep back when it stoops.
 for(const sd of [-1,1]){
  const root1=[sd*.18,.07,.36],root2=[sd*.18,.07,-.34],lift=.07+flap*.42;
  const el1=[sd*mix(1,.5,t),lift,mix(.34,.08,t)],el2=[sd*mix(1,.46,t),lift,mix(-.34,-.52,t)];
  const hx=sd*mix(1.7,.62,t),hy=lift+tip*.5,hz=mix(-.08,-1,t);
  batch.fan([w(root1),w(el1),w(el2),w(root2)],top);
  for(let n=0;n<4;n++){const a=n/4,b=(n+1)/4,p=q=>[mix(root2[0],el2[0],q),mix(root2[1],el2[1],q)-.004,mix(root2[2],el2[2],q)];
   tri(p(a),p(b),[mix(root1[0],el1[0],b),lift*b+.066*(1-b),mix(.36,el1[2],b)-.3],n%2?bar:mid);}
  tri(el1,[hx,hy,hz+.24],el2,mid);tri(el2,[hx,hy,hz+.24],[hx*.84,hy,hz-.22],mid);
  for(let f=0;f<6;f++){const s=f/5,fx=hx+sd*(.3-.2*s)*(1-t),fz=hz+.3-s*.62;
   tri([hx*.9,hy,hz+.24-s*.4],[fx,hy+tip*.14*(1-s),fz],[hx*.9,hy,hz+.13-s*.4],f%2?dark:top);}
 }
}
// The shadow caster: a flat, oversized bird-of-prey outline at the hawk's position. Because it lies level,
// the sun projects it onto the streets undistorted, so the shadow always reads as a hawk.
const hawkOutline=[[0,.42],[.06,.3],[.12,.22],[.55,.3],[.8,.26],[1,.2],[.88,.14],[.98,.08],[.86,.04],[.93,-.02],[.82,-.05],[.85,-.1],[.6,-.12],[.3,-.1],[.14,-.14],[.16,-.5],[0,-.56]];
function hawkShadow(){
 const h=hawk,yaw=Math.atan2(h.vx,h.vz),s=Math.sin(yaw),c=Math.cos(yaw),half=2.1*h.size;
 for(const side of [-1,1]){
  const pts=hawkOutline.map(([x,z])=>[h.sx+(side*x*c+z*s)*half,h.sy,h.sz+(-side*x*s+z*c)*half]);
  for(let i=1;i<pts.length;i++)omen.tri([h.sx,h.sy,h.sz],pts[i-1],pts[i],WHITE);
 }
}
