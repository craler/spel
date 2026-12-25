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
 if(wanted<3&&!(hawk&&hawk.mode==='grip')){if(hawk){hawk=null;bird.grip=0;for(const f of plume)f.held=null;}return;} // (what it has in its claws it lets go of first)
 const L=sky.dir,b=bird,fierce=wanted>=4;
 if(!hawk){
  hawk={x:b.x+L[0]*120,y:b.y+80,z:b.z+L[2]*120,vx:0,vy:0,vz:1,mode:'circle',t:fierce?5:7,orbit:0,flap:0,miss:99,tuck:0,dread:0,beat:0,size:2.3,bank:0,yaw:0,
   strike:0,grab:0,near:0,out:9,ox:0,oy:0,oz:0,time:1,s0:0,u0:0,jx:0,jy:0,sx:0,sy:0,sz:0,stroke:0,fling:0,clutch:0,power:0,lean:0,skill:1};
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
  h.tuck=mix(h.tuck,0,ease(4));h.strike=mix(h.strike,0,ease(4));h.grab=mix(h.grab,0,ease(3));h.size=mix(h.size,lock?3.4:2.3,ease(2.2));h.dread=mix(h.dread,lock?1-.55*k:.14,ease(5));
  if(!lock&&h.t<=0&&b.y>15){h.mode='lock';h.t=1.6-.5*clamp((b.y-45)/30,0,1);screech(true);} // high up there is less warning
  else if(lock&&b.y<13){h.mode='circle';h.t=3;}
  else if(lock&&h.t<=0){
   // It lets itself fall. As far off as it was in the sun, but from behind: q is the way to it, seen from the bird: over the camera, a little to one side.
   const speed=(fierce?50:44)+8*clamp((b.y-45)/30,0,1),T=Math.hypot(b.x-h.x,b.y-h.y,b.z-h.z)/speed,v=forwardSpeed(),s=Math.sin(b.angle),c=Math.cos(b.angle);
   const side=Math.random()<.5?-.22:.22,qx=-.79*s+side*c,qy=.57,qz=-.79*c-side*s,Vx=s*v,Vy=b.vy*.5,Vz=c*v,along=qx*Vx+qy*Vy+qz*Vz;
   const W=Math.max(16,along+Math.sqrt(Math.max(0,along*along+speed*speed-Vx*Vx-Vy*Vy-Vz*Vz))); // how fast it closes in
   h.ox=h.x-b.x-qx*W*T;h.oy=h.y-b.y-qy*W*T;h.oz=h.z-b.z-qz*W*T;h.x-=h.ox;h.y-=h.oy;h.z-=h.oz;h.time=T;cast=1;
   h.vx=Vx-qx*W;h.vy=Vy-qy*W;h.vz=Vz-qz*W;h.mode='stoop';h.t=4.5;h.skill=1+.08*(2*Math.random()-1);h.miss=99;h.near=h.jx=h.jy=0;whoosh();
  }
 }else if(h.mode==='stoop'){
  const v=forwardSpeed(),Vx=Math.sin(b.angle)*v,[commit,bend,lead]=hawkAim[+fierce],Vy=b.vy*(b.vy>0?lead*h.skill:.5),Vz=Math.cos(b.angle)*v,rx=b.x-h.x,ry=b.y-h.y,rz=b.z-h.z,d=Math.hypot(rx,ry,rz);
  // T: how long until it is closest, near: how close that will be if nothing changes.
  const wx=Vx-h.vx,wy=Vy-h.vy,wz=Vz-h.vz,T=Math.max(0,-(rx*wx+ry*wy+rz*wz)/(wx*wx+wy*wy+wz*wz)),near=Math.hypot(rx+wx*T,ry+wy*T,rz+wz*T);
  const tx=rx+Vx*T,ty=ry+Vy*T,tz=rz+Vz*T,l=Math.hypot(tx,ty,tz)||1;
  // In the last half second it is committed: a bird that is turning hard when it arrives slips past. Behind a bird that dives it has to pull out earlier.
  const cos=steer(tx/l,ty/l,tz/l,T<commit?0:bend*h.skill+.14*clamp((b.y-45)/30,0,1));
  h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;h.dread=1;h.size=mix(h.size,2.6,ease(3));h.miss=Math.min(h.miss,d);cast=clamp(T/h.time,0,1);
  if(T<.26&&near<5){const k=clamp((.25-T)/.19,0,1);h.strike=Math.max(h.strike,k*k*(3-2*k));} // the wings are flung open and the legs shoot forward
  h.tuck=mix(h.tuck,h.strike>0?0:1,ease(h.strike>0?16:6));
  if(!h.near&&T>0&&T<.27&&near<2&&d<13&&shield<=0){h.near=1;h.s0=b.askTurn||0;h.u0=b.askUp||0;closeIn();}
  if(h.near)lastChance(h,b,dt,T);
  if(d<1.9&&shield<=0){const w=Math.hypot(wx,wy,wz)||1;return strike(h,b,[-wx/w,-wy/w,-wz/w]);}
  else if((cos<0&&d>3)||h.y<(b.tuck>.5?17:14)||h.t<=0||solid(h.x,h.y,h.z)){
   if(h.miss<9&&state==='play'){run.dodges++;addPoints(30);feedLine('HÖKEN MISSADE',30);popups.push({x:b.x,y:b.y+1.2,z:b.z,text:'+30',t:elapsed,gold:true});
    if(h.miss<4.2){swish();shake=Math.max(shake,.55);joltCamera([-wx/50,-wy/50,-wz/50],.3);shed(2,0);}else whoosh();} // the wind of its wings
   leave();
  }
 }else if(h.mode==='grip'){
  b.grip=Math.max(0,h.t);h.strike=1;h.grab=1;h.tuck=0;h.dread=1;h.lean+=(b.rolled*.95-h.lean)*ease(9);clutch(h,b);
  if(h.t<=0||b.daze<=0)tearLoose(h,b);
 }else{ // away: with something in its claws first forwards and down through the picture, so that it is seen, and then up to start circling again
  h.out+=dt;const flat=Math.hypot(h.vx,h.vz)||1,up=h.grab>.5?mix(-.42*clamp((h.y-7)/7,0,1),.69,ramp(h.out,.55,1.5)):.69,on=Math.sqrt(1-up*up);steer(h.vx/flat*on,up,h.vz/flat*on,2.6);
  const speed=Math.hypot(h.vx,h.vy,h.vz),slow=Math.max(24,speed*Math.exp(-dt*1.3))/speed;
  h.vx*=slow;h.vy*=slow;h.vz*=slow;h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;
  h.tuck=mix(h.tuck,0,ease(3));h.strike=mix(h.strike,0,ease(h.grab>.5?2.4:7));h.dread=mix(h.dread,0,ease(2));h.size=mix(h.size,2.3,ease(2));
  if(h.t<=0){h.mode='circle';h.t=fierce?4:6;}
 }
 h.sx=h.x+h.ox*cast;h.sy=h.y+h.oy*cast;h.sz=h.z+h.oz*cast;
 const yaw=Math.atan2(h.vx,h.vz),turn=wrap(yaw-h.yaw+Math.PI,tau)-Math.PI;
 if(h.mode!=='grip')h.bank=mix(h.bank,clamp(turn/dt*.5,-1,1),ease(4));h.yaw=yaw;
 if(h.grab>.5)carryFeather(h);
 moveHawk(h,dt);wingSound(h);
 h.beat-=dt;if(h.dread>.3&&h.beat<=0){heartbeat(h.dread);h.beat=mix(1,.36,h.dread);}
}
// How good it is, at three stars and from four: it can not bend its way any more in the last so many seconds, it turns so hard before that (radians a second), and
// it sees so much of a climb coming. One attack is up to a twelfth better or worse than another. Measured so that it hits as often as before it came from behind.
const hawkAim=[[.42,.31,.27],[.42,.303,.31]];
// The last moment, in slow motion. A key or a thumb that goes another way than before throws the bird aside (or down, or up): begun early enough it is away.
function lastChance(h,b,dt,T){
 if(T>.04)slowDown(calmer.matches?.5:.27,.33);else{slowmo=Math.min(slowmo,.03);if(T<=0)h.near=0;} // (it lets go just before the blow, which lands at full speed)
 const turn=(b.askTurn||0)-h.s0,rise=(b.askUp||0)-h.u0,quick=1-Math.exp(-dt*34);
 if(Math.abs(turn)>.6&&!h.jx)h.jx=Math.sign(turn)*.01;
 if(Math.abs(rise)>.6&&!h.jy)h.jy=Math.sign(rise)*.01;
 if(h.jx){h.jx+=(Math.sign(h.jx)*15-h.jx)*quick;const x=b.x+Math.cos(b.angle)*h.jx*dt,z=b.z-Math.sin(b.angle)*h.jx*dt;if(!solid(x,b.y,z,.7)){b.x=x;b.z=z;}if(!oldFlight)b.vb+=h.jx*.055;}
 if(h.jy){h.jy+=(Math.sign(h.jy)*12-h.jy)*quick;if(h.jy>0||b.y-groundUnder(b,3)>4.5)b.y+=h.jy*dt;if(!oldFlight)b.vp+=h.jy*.03;}
}
// It hits. n: which way it was going, seen from the bird.
function strike(h,b,n){
 h.mode='grip';h.t=b.grip=gripTime;h.near=h.jx=h.jy=0;h.strike=h.grab=h.fling=h.clutch=1;h.tuck=0;b.daze=gripTime+dazeTime;b.rolled=n[0]*Math.cos(b.angle)-n[2]*Math.sin(b.angle)<0?-1:1;
 // The camera is to swing round to the side the pigeon hangs on (closeUp in blow.js): so it is rolled that way where there is no house for the camera to end up in.
 const free=q=>{const s=Math.sin(b.angle),c=Math.cos(b.angle);return !solid(b.x-c*q*3.4-s*5,b.y+2,b.z+s*q*3.4-c*5,.8);};
 if(!free(b.rolled)&&free(-b.rolled))b.rolled*=-1;jolt.free=+free(b.rolled);h.lean=b.rolled*.3;
 hawkStrike();clutch(h,b);h.sx=h.x;h.sy=h.y;h.sz=h.z;
 hurt('HÖKEN SLOG TILL',{n,depth:0,hawk:true,cause:'Höken tog dig.'});
}
// It sits on the bird's back and goes where the bird goes, and its wings beat all the while. h.lean: the bird is rolled, and its back with the hawk on it
// points to one side, so that the two are seen side by side from the camera.
function clutch(h,b){
 const v=crash?Math.hypot(crash.velocity[0],crash.velocity[2]):forwardSpeed();
 h.vx=Math.sin(b.angle)*v;h.vz=Math.cos(b.angle)*v;h.vy=(crash?crash.velocity[1]:b.vy)*.5;
 const s=Math.sin(b.angle),c=Math.cos(b.angle),lift=.07*Math.sin(h.flap),tug=.06*Math.sin(h.flap*.5+1),a=h.lean,up=.13+lift-hawkFeet[1],x=tug-hawkFeet[0]+Math.sin(a)*up,y=Math.cos(a)*up,z=-.02-hawkFeet[2];
 h.x=b.x+c*x+s*z;h.y=b.y+y;h.z=b.z-s*x+c*z;h.bank=a*.75;
}
// Every heavy stroke is heard while it has something in its claws.
function wingSound(h){
 const n=Math.floor(h.flap/tau+.75);if(n===h.stroke)return;h.stroke=n;
 if(h.grab>.5)wingWhuff(h.mode==='grip'?1/(1+.3*(crash?crash.haul?.t||0:0)):.8/(1+h.out*1.5));
}
// The bird tears itself loose: feathers are left behind, and the hawk leaves ahead of the camera, with one of them in its claws.
function tearLoose(h,b){
 const a=b.angle+b.rolled*.2,v=Math.max(21,forwardSpeed()+6);b.grip=0;b.moult=3.6;b.nextDown=0;
 h.mode='climb';h.t=2.8;h.out=0;h.vx=Math.sin(a)*v;h.vy=-9*clamp((b.y-7)/7,0,1);h.vz=Math.cos(a)*v;
 for(let k=0;k<13;k++)fling(k%4===3?1:k===5?2:0,6,[0,.4,0],1,.7);
 loose(2,h.x,h.y,h.z,0,0,0).held=h;ripLoose();joltCamera([-b.rolled*.5,.7,0],.32);
}
function carryFeather(h){
 const f=plume.find(f=>f.held);if(!f)return;
 hawkClaw(h,f);f.heading=h.yaw+1.2;f.tumble[0]=.5+.4*Math.sin(h.flap);f.tumble[1]=.6;f.len=.6;f.age=Math.min(f.age,1);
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
 const roll=g*Math.min(1,(1-g)*5+.45);if(!oldFlight){b.vb+=b.rolled*(1.05*roll)+w*(.42*Math.sin(t*23)+.2*Math.sin(t*37));b.vp+=-.34*roll+w*.2*Math.sin(t*19+1);} // (the old flight adds these up)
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
 h.lean+=(b.rolled*.85-h.lean)*ease(3);clutch(h,b);h.strike=h.grab=1;moveHawk(h,t*(q.t<.42?1:.72)); // (leaning, and turning the way that shows the bird in its claws)
 wingSound(h);h.sx=h.x;h.sy=h.y;h.sz=h.z;h.dread=0;h.yaw=b.angle;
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

// ---- 2. How it moves: from what the hunt says (h.mode, h.tuck, h.strike, h.grab, h.bank) to how every joint is held. Only numbers here.
// What has to be remembered from one picture to the next lies as plain numbers on the hawk, because the replay copies it number by number. Once for every step of the hunt:
// power: how hard the wings work; fling: 1 with the wings flung open and the legs thrown forward; clutch: the claws closed; hy, hp: where the head looks.
const hawkEase=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function moveHawk(h,dt){
 const b=bird,ease=rate=>1-Math.exp(-dt*rate),dx=b.x-h.x,dy=b.y-h.y,dz=b.z-h.z,d=Math.hypot(dx,dy,dz),v=Math.hypot(h.vx,h.vy,h.vz),grip=h.mode==='grip',climb=h.mode==='climb';
 // Three strokes and then a glide while it circles; dead still in the stoop; and with all it has when it holds on or leaves.
 const stroke=Math.floor(h.flap/tau),busy=h.mode==='stoop'?0:grip||climb?1:stroke%7<3?.62:0;
 h.power=mix(h.power||0,busy,ease(busy?9:5));h.flap+=dt*(grip?19:13);
 h.fling=mix(h.fling||0,Math.max(h.strike||0,grip||h.mode==='stoop'&&d<v*.22?1:0),ease(climb?4:22));
 h.clutch=mix(h.clutch||0,Math.max(h.grab||0,grip?1:0),ease(climb?2.5:30));
 // The head is locked on the pigeon, as far as the neck can turn, whatever the body does. When it holds it, it looks down at it past its shoulder with one eye, and jabs.
 const F=hawkFrame(h),x=dx*F[0]+dy*F[1]+dz*F[2],y=dx*F[3]+dy*F[4]+dz*F[5]-.12,z=dx*F[6]+dy*F[7]+dz*F[8]-.5,see=climb?ease(5)*.4:ease(16);
 h.hy=mix(h.hy||0,climb?0:grip?(h.bank<0?-1.05:1.05):clamp(Math.atan2(x,Math.max(z,.4)),-1.3,1.3),see);h.hp=mix(h.hp||0,climb?-.1:grip?-.5-.35*Math.sin(h.flap):clamp(Math.atan2(y,Math.hypot(x,z)),-1.25,.7),see);
}
// How it is turned: its right, its up and its nose, as directions in the world. The nose lies along the way it flies, but when it strikes the body rears up behind the feet.
const hawkAxes=new Float64Array(9);
function hawkFrame(h){
 const still=h.mode==='circle'||h.mode==='lock',flat=Math.hypot(h.vx,h.vz),pitch=clamp(Math.atan2(h.vy,Math.max(.01,flat)),-1.45,1.45)*(still?.3:h.mode==='climb'?.75:1)+(h.fling||0)*mix(1.12,.34,h.clutch||0),roll=h.bank*(still?1.1:.75);
 const l=flat||1,sy=h.vx/l,cy=flat?h.vz/l:1,sp=Math.sin(pitch),cp=Math.cos(pitch),sb=Math.sin(roll),cb=Math.cos(roll),F=hawkAxes;
 F[0]=cb*cy+sp*sb*sy;F[1]=-sb*cp;F[2]=-cb*sy+sp*sb*cy;F[3]=sb*cy-sp*cb*sy;F[4]=cb*cp;F[5]=-sb*sy-sp*cb*cy;F[6]=cp*sy;F[7]=sp;F[8]=cp*cy;return F;
}
// One wing, written into the thirteen rows from o on, the way holdWing() in pigeon.js does it, with a goshawk's short arm and long, open hand.
// flex: how folded the joints are; hug: how close it lies to the body; arm, hand, tip: how steeply the parts slope upwards; fore: swung forwards; fan: how far the fingers are spread;
// twist, twistTip: front edge down, at the shoulder and at the tip; bend: the feathers' own, upwards.
function bendWing(P,o,flex,hug,arm,hand,tip,fore,fan,twist,twistTip,bend){
 const far=1-(1-flex)**1.6,h=mix(-.56,-1.15,flex)+fore,r=mix(.6,1.15,flex)+fore,m=mix(-.2,-1.45,far)+fore,last=mix(-.24,-1.5,far)+fore+fan;
 const ex=.33*Math.cos(h),ez=.33*Math.sin(h),wx=ex+.41*Math.cos(r),wz=ez+.41*Math.sin(r),mx=wx+.24*Math.cos(m),mz=wz+.24*Math.sin(m),wide=Math.max(wx,mx,mx+.96*Math.cos(last))+.09,step=wide/9;
 let k=o*4;P[k++]=ex;P[k++]=ez;P[k++]=wx;P[k++]=wz;P[k++]=mx;P[k++]=mz;P[k++]=bend;P[k++]=step;P[k++]=mix(-1.62,-1.56,flex)+fore*.2;P[k++]=mix(-1.38,-1.55,flex)+fore*.6;P[k++]=last;P[k++]=0;
 let x=.12,y=.1,at=0;const slope=q=>mix(arm+(hand-arm)*hawkEase((q-wx+.25)/.5)+(tip-hand)*hawkEase((q-wx-.1)/.85),-.3-1.15*hawkEase(q/.26),hug);
 for(let i=0;i<10;i++){
  P[k++]=x;P[k++]=y;P[k++]=slope(at);P[k++]=mix(twist,twistTip,at/wide);
  for(let n=0;n<3;n++){const a=slope(at+step/6);x+=step/3*Math.cos(a);y+=step/3*Math.sin(a);at+=step/3;}
 }
}
// One leg, three rows: the knee (hidden in the feathers), the ankle and the foot. In flight the feet lie clenched under the tail; in the strike they are thrown out ahead along the
// way it flies, and what they reach for is the pigeon's back: so they hold it wherever the hunt puts the two.
function hawkLeg(P,o,h,F,side,along){
 const b=bird,out=hawkEase(h.fling||0),c=h.clutch||0,L1=.34,L2=.4,kx=side*.13,ky=-.13,kz=.05;
 let fx=side*.07,fy=-.155,fz=-.56;
 if(out>.001){
  let tx=kx+along[0]*.8+side*.05,ty=ky+along[1]*.8,tz=kz+along[2]*.8;
  const s=Math.sin(b.angle),k=Math.cos(b.angle),dx=b.x+side*.13*k-h.x,dy=b.y+.17-h.y,dz=b.z-side*.13*s-h.z,near=Math.max(c,1-hawkEase((Math.hypot(dx,dy,dz)-1)/1.2)); // the last metre and a half: straight for the back
  tx=mix(tx,dx*F[0]+dy*F[1]+dz*F[2],near);ty=mix(ty,dx*F[3]+dy*F[4]+dz*F[5],near);tz=mix(tz,dx*F[6]+dy*F[7]+dz*F[8],near);
  fx=mix(fx,tx,out);fy=mix(fy,ty,out)-.25*out*(1-out);fz=mix(fz,tz,out);
 }
 let dx=fx-kx,dy=fy-ky,dz=fz-kz,d=Math.hypot(dx,dy,dz)||1;const most=(L1+L2)*.985;if(d>most){const q=most/d;dx*=q;dy*=q;dz*=q;d=most;}
 dx/=d;dy/=d;dz/=d;const a=(d*d+L1*L1-L2*L2)/(2*d),high=Math.sqrt(Math.max(0,L1*L1-a*a));let vy=mix(1,-.2,out),vz=mix(0,-1,out),q=vy*dy+vz*dz;let ux=-q*dx,uy=vy-q*dy,uz=vz-q*dz;q=high/(Math.hypot(ux,uy,uz)||1);
 let i=o*4;P[i++]=kx;P[i++]=ky;P[i++]=kz;P[i++]=mix(.75,1,out);P[i++]=kx+dx*a+ux*q;P[i++]=ky+dy*a+uy*q;P[i++]=kz+dz*a+uz*q;P[i++]=mix(mix(.5,-.22,out),1.45,c);P[i++]=kx+dx*d;P[i++]=ky+dy*d;P[i++]=kz+dz*d;P[i++]=mix(.3,1,out);
}
const hawkWay=[0,0,0],hawkHold=new Float32Array(24);
// The place inside its right claw, in the world: for a feather that it takes with it.
function hawkClaw(h,out){
 const F=hawkFrame(h),P=hawkHold,v=Math.hypot(h.vx,h.vy,h.vz)||1;for(let r=0;r<3;r++)hawkWay[r]=(h.vx*F[r*3]+h.vy*F[r*3+1]+h.vz*F[r*3+2])/v;
 hawkLeg(P,0,h,F,1,hawkWay);const x=P[8]*1.12-P[4]*.12,y=P[9]*1.12-P[5]*.12,z=P[10]*1.12-P[6]*.12;
 out.x=h.x+x*F[0]+y*F[3]+z*F[6];out.y=h.y+x*F[1]+y*F[4]+z*F[7];out.z=h.z+x*F[2]+y*F[5]+z*F[8];return out;
}
// The rows for the card, worked out anew for every picture (see HAWK_VS).
function drawHawk(){
 const h=hawk,P=hawkBird.rows,F=hawkFrame(h),t=h.tuck||0,fl=h.fling||0,c=h.clutch||0,power=h.power||0,v=Math.hypot(h.vx,h.vy,h.vz)||1,beat=h.flap/tau-Math.floor(h.flap/tau),size=1;
 // The stroke: deep, the way down a little slower than the way up; the hand comes after the arm, and the fingers after the hand. On the way up the wings are half folded.
 const down=.56,wave=q=>{q-=Math.floor(q);return q<down?Math.cos(Math.PI*q/down):-Math.cos(Math.PI*(q-down)/(1-down));},rise=q=>{q-=Math.floor(q);return q<down?0:Math.sin(Math.PI*(q-down)/(1-down));};
 const open=1-t,deep=power*(1-.35*fl)*Math.max(open,fl),press=Math.sqrt(Math.max(0,1-Math.abs(wave(beat-.02))))*(beat<down?1:0),lift=rise(beat+.05);
 const bob=-.07*Math.cos(tau*(beat-.1))*power;
 for(let r=0;r<3;r++){P[r*4]=F[r];P[r*4+1]=F[3+r];P[r*4+2]=F[6+r];P[r*4+3]=(r===0?h.x:r===1?h.y:h.z)+bob*F[3+r];}
 const row=(i,x,y,z,w)=>{i*=4;P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=w;},still=h.mode==='circle'||h.mode==='lock';
 row(3,h.hy||0,h.hp||0,clamp(h.bank*(still?1.1:.75),-.7,.7),Math.max(fl*(1-.4*c),h.mode==='lock'?clamp(h.t*1.5-1.2,0,1):0));
 row(4,Math.max(mix(.2+.2*Math.abs(h.bank)+.05*lift*power,.05,t*(1-fl)),mix(.74,.5,c)*fl),.05+.55*fl*(1-.5*c)-.08*deep*wave(beat-.2),.45*h.bank,hawkEase(t*1.2-.2)*(1-fl)*.55);
 row(5,elapsed%600,clamp(v/22,.4,2.2)*(1+fl),Math.max(h.y,h.sy??h.y)+.35,size);
 for(let r=0;r<3;r++)hawkWay[r]=(h.vx*F[r*3]+h.vy*F[r*3+1]+h.vz*F[r*3+2])/v;
 hawkLeg(P,6,h,F,-1,hawkWay);hawkLeg(P,9,h,F,1,hawkWay);
 const w0=wave(beat),w1=wave(beat-.075),w2=wave(beat-.15),tuck=t*(1-fl),up=.4*fl*(1-.4*c);
 for(let k=0;k<2;k++){const side=k?1:-1,turn=Math.max(0,h.bank*side);
  bendWing(P,12+k*13,1-(1-.62*tuck)*(1-(.34*deep+.1*fl)*lift)*(1-.05-.12*turn),hawkEase(tuck*1.3-.3)*.1,
   .1*open+up*1.55+(.82*deep)*w0,.05*open+up*.8+(.9*deep)*w1,.13*open+up*.3+(.98*deep)*w2,.3*fl*(1-.7*c)-.16*deep*w0+.05*tuck,.3*fl+.06*power,
   (.10*press-.1*lift)*deep-.12*fl,(.42*press-.5*lift)*deep-.2*fl,.13+.06*fl+(.2*press-.16*lift)*deep-.1*tuck);}
 hawkBird.on=true;
}

// ---- 3. How it is drawn. A mesh that lies ready on the card in the hawk's own metres (x right, y up, z forwards, the origin in its chest), bent there by HAWK_VS.
// Its own program and mesh are made in the menu, one step a picture, and shown once in no size at all: so nothing has to be waited for when it comes.
const hawkBird={on:false,rows:new Float32Array(38*4),level:-1,steps:0,prog:[],mesh:[],work:[],
 warm(){
  if(this.level!==gfx){this.level=gfx;this.steps=0;}
  if(this.steps>40||++this.steps<10)return;
  if(this.steps===10)this.prog[gfx]||=program(HAWK_VS,hawkPlumage(),gfx);
  if(this.steps>=20&&!this.mesh[gfx?1:0]){const n=gfx?1:0,work=this.work[n]||=hawkParts(n),part=work.next();if(part.done)this.mesh[n]=part.value;else this.steps=20;}
 },
 draw(){
  const wake=this.steps===40&&!this.on;if(!this.on&&!wake)return;
  const p=this.prog[gfx]||=program(HAWK_VS,hawkPlumage(),gfx),m=this.mesh[gfx?1:0]||=hawkMesh(gfx?1:0);if(wake){const P=this.rows;P.fill(0);P[28]=P[40]=-1;P[32]=P[44]=-2;P[34]=P[46]=1;P[32+1]=P[44+1]=-2;P[13*4+3]=P[26*4+3]=1;}
  lightUniforms(p);gl.uniform4fv(p.u['uB[0]'],this.rows);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);gl.useProgram(progMesh.p);
 }};
// Cross-sections from the rump to the forehead [z, y, half as wide, half as high]: a deep chest, a thick neck and a flat, broad head.
const hawkRings=(()=>{
 const S=[[-.84,.008,.05,.016],[-.72,.004,.085,.04],[-.58,-.008,.118,.088],[-.38,-.025,.168,.146],[-.14,-.05,.215,.205],[.08,-.055,.245,.24],[.27,-.015,.232,.222],[.42,.055,.176,.17],[.52,.1,.144,.142],[.62,.127,.139,.131],[.71,.132,.124,.118],[.79,.124,.08,.09],[.85,.112,.045,.056]];
 const out=[],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),q=n=>S[clamp(n,0,S.length-1)];
 for(let i=0;i<S.length-1;i++)for(let k=0;k<3;k++)out.push([0,1,2,3].map(c=>cr(q(i-1)[c],q(i)[c],q(i+1)[c],q(i+2)[c],k/3)));
 out.push(S.at(-1));return out;
})();
// The skin at one place: how far forward, and how high up on the ring (-1 the keel, 1 the back). The crown is flat, the brows stand out, and the eyes lie deep under them.
function hawkSkin(R,s,c){
 const [z,y,w,h]=R,head=hawkEase((z-.5)/.12)*(1-hawkEase((z-.8)/.06)),bump=(at,wide)=>Math.exp(-(((s-at)/wide)**2));
 return [w*c*(1+head*(.11*bump(.42,.2)-.09*bump(.08,.2))),y+h*s*(1-.17*head*Math.max(0,s)**3),z];
}
function hawkMesh(n){const work=hawkParts(n);for(;;){const part=work.next();if(part.done)return part.value;}}
function* hawkParts(n){ // it stops for breath after each part, so that it can be made over several pictures
 const V=[],I=[],of=(a,b)=>n?b:a;let count=0;
 const put=(at,nor,tag,look)=>{const l=Math.sqrt(nor[0]*nor[0]+nor[1]*nor[1]+nor[2]*nor[2])||1;V.push(at[0],at[1],at[2],at[3]||0,nor[0]/l,nor[1]/l,nor[2]/l,tag[0],tag[1],tag[2]||0,tag[3]||0,look[0]||0,look[1]||0,look[2]||0,look[3]||0);return count++;};
 const sheet=(rows,cols,at,round)=>{const o=count;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)put(...at(j,i));
  for(let j=1;j<rows;j++)for(let i=round?0:1;i<cols;i++){const k=round?(i+1)%cols:i-1,a=o+(j-1)*cols,b=o+j*cols;I.push(a+i,a+k,b+k,a+i,b+k,b+i);}return o;};
 const close=(row,cols,at,round)=>{const p=put(...at);for(let i=round?0:1;i<cols;i++)I.push(row+i,row+(round?(i+1)%cols:i-1),p);};
 const R=n?hawkRings.filter((_,k)=>k%2===0||k===hawkRings.length-1):hawkRings,N=of(26,18);
 { // body and head
  const G=R.map(q=>Array.from({length:N},(_,i)=>{const a=i*tau/N+Math.PI/2,g=hawkSkin(q,Math.sin(a),Math.cos(a));g.push(a);return g;})),at=(j,i)=>G[clamp(j,0,R.length-1)][(i+N)%N];
  const o=sheet(R.length,N,(j,i)=>{const p=at(j,i),a=at(j,i+1),b=at(j,i-1),c=at(j+1,i),d=at(j-1,i),u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
   return [[p[0],p[1],p[2]],[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],[0,0],[Math.sin(p[3]),Math.cos(p[3])]];},true);
  close(o,N,[[0,R[0][1],R[0][0]-.02],[0,0,-1],[0,0],[.3,0]],true);close(o+(R.length-1)*N,N,[[0,R.at(-1)[1],R.at(-1)[0]+.012],[0,0,1],[0,0],[.3,0]],true);
  // The white fluff under the root of the tail.
  const M=of(9,6),K=of(6,4),fluff=(j,i)=>{const b=(j+.6)/(K+.2)*Math.PI,a=i/M*tau,r=1+.13*Math.sin(a*4+j*2.2),up=Math.sin(a);return [.118*Math.sin(b)*Math.cos(a)*r,-.055+(up>0?.035:.1)*Math.sin(b)*up*r,-.71-.3*Math.cos(b)*(1+.06*Math.sin(a*5))];};
  const f=sheet(K,M,(j,i)=>{const p=fluff(j,i);return [p,[p[0]/.0139,(p[1]+.055)/.006,(p[2]+.71)/.09],[0,0],[-1,i/M*tau,2]];},true);for(const [r,z] of [[f,-1.03],[f+(K-1)*M,-.42]])close(r,M,[[0,-.06,z],[0,0,z<-.7?-1:1],[0,0],[-1,2,2]],true);
 }
 yield;
 const ring=z=>{let k=1;while(k<hawkRings.length-1&&hawkRings[k][0]<z)k++;const a=hawkRings[k-1],b=hawkRings[k],t=(z-a[0])/(b[0]-a[0]);return [0,1,2,3].map(c=>mix(a[c],b[c],t));};
 for(const s of [-1,1]){
  // An eye: big, in the curve of the head. What it looks like is worked out pixel by pixel.
  const M=of(16,12),r=.032,on=(a,b,out)=>{const g=ring(.738+a),q=(.133+b-g[1])/g[3];return [s*(hawkSkin(g,q,Math.sqrt(1-q*q))[0]+out),.133+b,.738+a];};
  let o=sheet(1,M,(_,i)=>{const a=i/M*tau,x=Math.cos(a),y=Math.sin(a);return [on(r*x,r*y,.003),[s,.6*y,.45+.6*x],[1,s],[x,y]];},true);close(o,M,[on(0,0,.012),[s,0,.45],[1,s],[0,0]],true);
  // The brow over it: a ledge that slopes down towards the beak. That is what makes a hawk look angry.
  const B=of(7,5),brow=(j,i)=>{const t=i/(B-1),z=mix(.845,.59,t),q=mix(.07,.5,t**1.1)+[.2,.02,-.09][j],g=ring(z),p=hawkSkin(g,q,Math.sqrt(1-q*q));return [s*(p[0]+[.001,.034*Math.sin(Math.PI*Math.min(1,t**.8+.01))**.8+.002,.0][j]),p[1]+[0,.004,0][j],z];};
  o=sheet(3,B,(j,i)=>[brow(j,i),[s*[.6,1,.5][j],[.9,.25,-.9][j],.1],[0,s],[.5,.8,1,j]]);
  // Beak: tag 2, the lower half also 1 in the last place, so that it can open.
  // Legs: along the bone from the knee to the ankle (0), from there to the foot (1), and the toes (2).
  const T=of(9,7),K=of(6,5);o=sheet(K,T,(j,i)=>{const a=i/T*tau,t=j/(K-1),r=(.05+.1*(1-t)**.8*(1-.35*t))*(1+.07*Math.sin(a*3+j*2.4));return [[Math.cos(a),Math.sin(a),t*1.04-.02,r],[Math.cos(a),Math.sin(a),-.35],[3,s,0],[t,a/tau]];},true);
  sheet(of(4,3),of(7,5),(j,i)=>{const M=of(7,5),a=i/M*tau,t=j/of(3,2);return [[Math.cos(a),Math.sin(a),t,[.038,.031,.031,.04][of(j,j?j+1:0)]],[Math.cos(a),Math.sin(a),0],[3,s,1],[t,a/tau]];},true);
  for(const [turn,long,claw] of [[-.62,.2,.13],[.02,.275,.13],[.62,.2,.14],[Math.PI,.17,.17]]){ // three toes ahead and one behind, each with its claw (s from 1 to 2)
   const M=of(6,4),S=of([0,.35,.7,1,1.001,1.3,1.65,2],[0,.5,1,1.001,1.35,1.7,2]),thick=q=>q<=1?.031-.008*q+.004*Math.cos(q*15):.0215*(2-q)**.75+.0012;
   sheet(S.length,M,(j,i)=>{const a=i/M*tau,q=S[j];return [[turn*(.75+.25)*1,q,Math.cos(a)*thick(q),Math.sin(a)*thick(q)],[Math.cos(a),Math.sin(a),0],[3,s,2,long],[q,a/tau,claw]];},true);
  }
  yield;
 }
 { // the beak: the yellow cere, the hook, and the lower half that opens
  const M=of(9,6),half=(P,low)=>{const o=sheet(P.length-1,M,(j,i)=>{const [z,y,w,h,lean]=P[j],a=i/M*tau+Math.PI/2,s=Math.sin(a),c=Math.cos(a);return [[w*c,y+h*s*Math.cos(lean),z+h*s*Math.sin(lean)],[c/w,s/h*Math.cos(lean),s/h*Math.sin(lean)+8],[2,0,0,low],[j/(P.length-1),s,low?1:z<.9?0:1]];},true),e=P.at(-1);close(o+(P.length-2)*M,M,[[0,e[1],e[0]],[0,-.8,.6],[2,0,0,low],[1,0,1]],true);};
  const up=[[.83,.118,.052,.05,0],[.862,.121,.045,.047,.05],[.896,.119,.04,.044,.1],[.903,.117,.037,.041,.15],[.94,.106,.029,.037,.45],[.966,.083,.02,.029,.85],[.975,.052,.011,.018,1.3],[.965,.01]],lo=[[.83,.08,.038,.02,0],[.885,.077,.028,.016,0],[.925,.076,.016,.011,0],[.945,.079]];
  half(n?up.filter((_,k)=>k!==1&&k!==3&&k!==5):up,0);half(lo,1);
 }
 // One feather: length L from the bones, first shown at v0, half as wide as W; back: how far its end is swept towards the tail; notch: where a finger gets narrow. The edges are x from -1 to 1.
 const across=of([-1,0,1],[-1,1]),shape=(t,notch)=>(notch?mix(1,.54,hawkEase((t-notch+.09)/.18)):.72+.28*Math.sin(Math.min(1,t/.6)*Math.PI/2))*Math.sqrt(1-clamp((t-.74)/.26,0,1)**2.4);
 const feather=(place,L,v0,W,tag,look,back=0,notch=0)=>{const along=of(notch?[0,.25,.42,.52,.62,.78,.9,.965,1]:[0,.3,.6,.8,.9,.965,1],notch?[0,.4,.6,.88,1]:[0,.55,.9,1]),m=along.length,c=across.length;
  const o=sheet(m-1,c,(j,i)=>{const t=along[j],x=across[i],v=mix(v0,L,t);return [place(v,x*W*shape(t,notch)-back*t*t,.006*(1-x*x)*2+.01*x),[-.45*x,1,.08],tag,[v/L,x,v,look||0]];});
  close(o+(m-2)*c,c,[place(L,-back,.004),[0,1,.1],tag,[1,0,L,look||0]]);};
 {const K=of(12,10);for(let k=0;k<K;k++){const t=k/(K-1)*2-1;feather((v,w,h)=>[v,w,h+.006*(1-Math.abs(t))],.98-.07*t*t,0,of(.072,.08),[4,t],hash(k,5,31));}}
 for(const s of [-1,1]){
  yield;
  // The smooth part of a wing: over the bones from the front edge and back over the roots of the flight feathers, a skin above and one below.
  const cols=of(16,10),reach=q=>q<1?.31-.02*q:mix(.29,.25,q-1),thick=q=>q<1?mix(.12,.052,q**.7):mix(.052,.014,q-1),S=Array.from({length:cols+1},(_,i)=>i/cols*2),rows=[of([0,.03,.1,.22,.42,.7,1],[0,.12,.45,1]),of([0,.08,.4,1],[0,.35,1])],front=.27; // front: this share of the chord lies ahead of the bones
  const prof=(q,f,k)=>thick(q)*(k?-.26:1)*Math.sin(Math.PI*Math.min(1,(f*.985)**.62))**.8+(k?-.006:.006)*Math.min(1,f*9);
  for(const k of [0,1])sheet(S.length,rows[k].length,(j,i)=>{const q=S[j],f=rows[k][i],v=f<front?f/front-1:(f-front)/(1-front)*reach(q),e=.02,sl=(prof(q,Math.min(1,f+e),k)-prof(q,Math.max(0,f-e),k))/(2*e*.62);
   return [[q,v,0,prof(q,f,k)],k?[0,-1,-sl]:[0,1,sl].map((v,x)=>x===2&&f<.05?v+2.5:v),[5+k,s],[f,0,f*.42,0]];});
  // Secondaries: they make the broad, bulging rear edge. Primaries: ten, and the outer six stand apart like fingers.
  const M=of(13,10);for(let i=0;i<M;i++){const q=(i+.4)/M;feather((v,w,h)=>[q,v,w,h-.006],.53+.075*Math.sin(Math.PI*Math.min(1,q*1.05)),.08,of(.06,.07),[7,s,0,i],hash(i,s+2,31));}
  const long=[.62,.67,.74,.82,.89,.94,.965,.94,.85,.69];
  for(let i=0;i<10;i++){const q=i/9,f=clamp((i-3)/6,0,1);feather((v,w,h)=>[1+q,v,w,h-.004],long[i],.08,of(i<4?.066:.071,i<4?.075:.074),[8,s,f,12+i],hash(i,s+5,37),.05*q,i<4?0:mix(.6,.44,f));}
 }
 const m={n:I.length,vao:gl.createVertexArray()};gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
 attribs([[0,4,0],[1,3,4],[2,4,7],[3,4,11]],15,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return m;
}
// uB, row by row: 0-2 where the hawk is and how it is turned · 3 the head: turn, nod, tilt, and how far the beak is open · 4 the tail: how wide, how low, how tilted; and how far the wings are drawn in over the
// rump · 5 time, wind, how high its great shadow lies (nothing below that is lit by the sun as the shadow map has it), size · 6-8 the left leg: knee, ankle and foot, and with them how full the trousers are,
// how far the toes are closed and how wide they spread · 9-11 the right one · 12-24 the left wing, 25-37 the right one (see bendWing): elbow and wrist; knuckle, the feathers' own bend, the step between the points;
// which way the feathers point at the shoulder, the wrist and the knuckle; and ten points along the wing: how far out, how high, how it slopes and how it is twisted there.
const HAWK_VS=`#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aTag;layout(location=3) in vec4 aLook;
uniform mat4 uVP;uniform vec4 uB[38];out vec3 vW,vN;out vec4 vL,vF;flat out vec4 vT;
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(p.x*c+p.y*s,p.y*c-p.x*s);}
void main(){
 vec3 p=aAt.xyz,n=aNor;float part=aTag.x,side=aTag.y;
 if(part<2.5){ // body, eyes and beak
  float back=smoothstep(-.4,-.66,p.z);if(back>0.){vec2 a=uB[4].yz*back;p-=vec3(0.,.0,-.46);p.yz=turn(p.yz,a.x);n.yz=turn(n.yz,a.x);p.xy=turn(p.xy,-a.y);n.xy=turn(n.xy,-a.y);p+=vec3(0.,.0,-.46);} // the rump goes with the tail
  if(aTag.w>.5){float a=-.55*uB[3].w;p.yz=turn(p.yz-vec2(.085,.8),a)+vec2(.085,.8);n.yz=turn(n.yz,a);}
  float w=smoothstep(.36,.56,p.z);
  if(w>0.){vec3 a=uB[3].xyz*w,o=vec3(0.,.1,.44);p-=o;p.xy=turn(p.xy,-a.z);n.xy=turn(n.xy,-a.z);p.xz=turn(p.xz,a.x);n.xz=turn(n.xz,a.x);p.yz=turn(p.yz,a.y);n.yz=turn(n.yz,a.y);p+=o;}
 }else if(part<3.5){ // legs
  int o=side<0.?6:9;vec4 K=uB[o],A=uB[o+1],B=uB[o+2];
  if(aTag.z<1.5){ // round the bone
   vec3 a=aTag.z<.5?K.xyz:A.xyz,b=aTag.z<.5?A.xyz:B.xyz,d=normalize(b-a),u=normalize(cross(vec3(0.,d.z,-d.y)+vec3(0.,1e-4,0.),d)),w=cross(d,u);float r=aAt.w*(aTag.z<.5?K.w:1.);
   p=mix(a,b,aAt.z)+(u*aAt.x+w*aAt.y)*r;n=u*n.x+w*n.y+d*n.z;
  }else{ // a toe is an arc that starts at right angles to the leg and curls towards what the foot is thrown at, and its claw another one, more bent
   vec3 d=normalize(B.xyz-A.xyz),x=normalize(cross(vec3(0.,d.z,-d.y)+vec3(0.,1e-4,0.),d)),f=cross(d,x);x*=sign(x.x);f*=sign(dot(f,vec3(0.,-d.z,d.y))+1e-5);
   float yaw=aAt.x*(abs(aAt.x)>3.?1.:mix(.55,1.,B.w)),k=(abs(aAt.x)>3.?A.w*.8+.25:A.w)+.02,s=min(aAt.y,1.),L=aTag.w;vec3 b=normalize((f*cos(yaw)+x*sin(yaw))*B.w+d*(1.-B.w));d=normalize(d-b*dot(b,d));vec3 q=b*sin(k*s)/k+d*(1.-cos(k*s))/k;q*=L;
   float h=k*s;if(aAt.y>1.){float c=aAt.y-1.,m=1.5,l=aLook.z;h+=m*c;vec3 b1=b*cos(k)+d*sin(k),d1=d*cos(k)-b*sin(k);q+=l*(b1*sin(m*c)/m+d1*(1.-cos(m*c))/m);}
   vec3 t=b*cos(h)+d*sin(h),u=b*sin(h)-d*cos(h),w=cross(t,u);p=B.xyz+q+w*aAt.z+u*aAt.w;n=w*n.x+u*n.y;
  }
 }else if(part<4.5){ // the tail, a fan: how far back, across and up on the feather, and side is which feather, from -1 to 1
  float a=side*uB[4].x,s=sin(a),c=cos(a),r=p.x;vec2 q=r*vec2(s,-c)+p.y*vec2(c,s);
  p=vec3(q.x,p.z-side*side*r*(.03+.22*r*uB[4].x)+uB[5].y*.012*r*r*sin(uB[5].x*(17.+3.*side)+side*5.),q.y);n=vec3(n.x*c+n.z*s,n.y,n.x*s-n.z*c);
  p.yz=turn(p.yz,uB[4].y);n.yz=turn(n.yz,uB[4].y);p.xy=turn(p.xy,-uB[4].z);n.xy=turn(n.xy,-uB[4].z);p+=vec3(0.,.02,-.5);
 }else{ // a wing: how far out along the bones (0 the shoulder, 1 the wrist, 2 the knuckle), how far back along the feathers, out across them, and up
  int o=side<0.?12:25;vec4 J=uB[o],K=uB[o+1],A=uB[o+2];vec2 b,l;float s=aAt.x,v=aAt.y,up=aAt.w,a;
  if(s<1.){float q=1.-s;b=2.*q*s*J.xy+s*s*J.zw;a=mix(A.x,A.y,s);l=s*J.zw+vec2(.02*s,.1+.05*s*q);}
  else{float q=s-1.;b=mix(J.zw,K.xy,q);a=mix(A.y,A.z,q*(.72+.28*q));l=mix(J.zw+vec2(.02,.1),K.xy+.03*vec2(-sin(a),cos(a)),q);}
  vec2 d=vec2(cos(a),sin(a)),x=vec2(-d.y,d.x);
  if(part>6.5)up+=v*v*(K.z*(part>7.5?.45+1.25*aTag.z:.3)+uB[5].y*.012*sin(uB[5].x*(15.+aTag.w*1.7)+aTag.w*2.1));
  vec2 at=b+(v<0.?(b-l)*v:d*v)+x*aAt.z;n=vec3(x*n.x+d*n.z,n.y).xzy; // flat on the table: out, up, forwards
  // Now bent along the ten points: from each to the next runs a soft curve.
  float h=K.w,g=clamp(at.x/h,0.,8.9999);int i=int(g);float t=g-float(i),t2=t*t,t3=t2*t;vec4 e=uB[o+3+i],f=uB[o+4+i];
  vec2 P=(2.*t3-3.*t2+1.)*e.xy+(3.*t2-2.*t3)*f.xy+h*((t3-2.*t2+t)*vec2(cos(e.z),sin(e.z))+(t3-t2)*vec2(cos(f.z),sin(f.z)));
  float z=mix(e.z,f.z,t),w=mix(e.w,f.w,t);vec3 T=vec3(cos(z),sin(z),0.),U=vec3(-T.y,T.x,0.),F=vec3(0.,0.,cos(w))-sin(w)*U;U=cos(w)*U+vec3(0.,0.,sin(w));
  p=vec3(P,0.)+T*(at.x-g*h)+F*at.y+U*up;n=T*n.x+U*n.y+F*n.z;
  p.xy-=uB[4].w*max(-p.z,0.)*vec2(.2,.16);p.z+=.24;p.x*=side;n.x*=side; // drawn in, they close towards the rump
 }
 vec4 q=vec4(p*uB[5].w,1.);vW=vec3(dot(uB[0],q),dot(uB[1],q),dot(uB[2],q));vN=vec3(dot(uB[0].xyz,n),dot(uB[1].xyz,n),dot(uB[2].xyz,n));
 vL=aAt;vF=aLook;vT=aTag;gl_Position=uVP*vec4(vW,1.);
}`;
// The plumage of a grown goshawk. (A function, because the light that all shaders share is defined in a file that is read later.)
const hawkPlumage=()=>`#version 300 es
precision highp float;
in vec3 vW,vN;in vec4 vL,vF;flat in vec4 vT;out vec4 o;uniform vec4 uB[38];
${LIGHT}
#if LEVEL==0
// The fine slanting lines of a feather's vane, seen only from very close.
#define VANES(l) {float q=(l)*95.-abs(e)*4.,w=1.-smoothstep(.2,.7,fwidth(q));if(w>0.)c*=1.-.3*w*(.5+.5*sin(q*6.283))*(.4+.6*abs(sin(q*.61+e*3.)));}
// Small feathers laid like roof tiles, their round ends towards the tail (falling y). Returns how dark the seams are and how light the ends.
float tiles(vec2 p){
 float j=floor(p.y),d=length(vec2(fract(p.x+.5*j)-.5,p.y-j-1.)*vec2(1.5,1.));
 if(d<1.)return .10*smoothstep(.4,1.,d);
 float e=length(vec2(fract(p.x+.5*j-.5)-.5,p.y-j)*vec2(1.5,1.));return .10*smoothstep(.4,1.,e)-.3*(1.-smoothstep(0.,.45,d-1.));
}
#else
#define VANES(l)
#endif
void main(){
 vec3 v=normalize(uEye-vW),n=normalize(vN);float part=vT.x,face=dot(n,v);bool below=part>5.5&&part<6.5||part>3.5&&face<0.;if(face<0.){n=-n;face=-face;}
 vec4 fl=fwidth(vL)+1e-5,ff=fwidth(vF)+1e-5;vec3 c,em=vec3(0.),pass=vec3(0.);float spec=.05,shine=12.,thin=0.,ao=1.,rim=.35,t=vF.x,e=vF.y;
 const vec3 slate=vec3(.029,.036,.049),crown=vec3(.013,.0135,.016),white=vec3(.70,.69,.65),dark=vec3(.05,.048,.05),horn=vec3(.016,.017,.021),yellow=vec3(.70,.43,.03);
 if(part<.5){ // the skin
  float z=vL.z,a=atan(t,abs(e)),wob=.006*sin(a*19.)*step(-.9,-abs(t))+.02*(noiseAt(vL.xz*26.+vL.y*19.)-.5);
  if(vF.z>1.5){float k=noiseAt(vec2(vF.y*9.,z*7.))-.5+.5*(noiseAt(vec2(vF.y*31.,z*16.))-.5);c=white*(.86+.5*k);n=normalize(n+vec3(uB[0].x,uB[1].x,uB[2].x)*k*1.1);thin=.3;pass=c*.7;rim=.6;}
  else if(vF.z>.5)c=mix(white,crown,smoothstep(.15,.75,vF.w)); // the brow: white above, black along its edge
  else{
   // White below, with fine dark bars all the way across, a little ragged like the feathers they lie on; they thin out at the throat and under the tail.
   float bar=band((z+wob)/.031,.36,fl.z/.031),some=smoothstep(.6,.46,z)*smoothstep(-.7,-.42,z);
   vec3 breast=mix(white,dark*1.5,bar*.88*some);breast=mix(breast,white*.62,.35*band(a*7.,.2,ff.x*7.)*smoothstep(.42,.6,z));
   float edge=.12+wob*4.-.1*smoothstep(.1,.45,z),line=min(.07+(.845-z)*1.68,.62); // where the back begins; and the line of the brow
   c=mix(breast,slate,smoothstep(edge-.07,edge+.07,t));
   float head=smoothstep(.40,.50,z);
   if(head>0.){
    vec3 h=mix(white*.92,crown*1.5,smoothstep(-.34,-.16,t+wob*3.)*smoothstep(.845,.80,z));                      // dark cheeks over the white throat
    h=mix(h,white,cover(t+wob*2.,line+.04,line+.12+.26*smoothstep(.8,.66,z),ff.x+.03)*smoothstep(.835,.80,z)); // the white eyebrow, broader behind the eye
    h=mix(h,crown,smoothstep(line+.13+.26*smoothstep(.8,.66,z),line+.2+.26*smoothstep(.8,.66,z),t+wob*2.));    // the crown
    c=mix(c,h,head);
   }
   c=mix(c,crown*1.8,.7*smoothstep(.3,.42,z)*(1.-head)*smoothstep(.35,.6,t));
   ao=1.-.4*smoothstep(.45,.1,abs(t-.3))*smoothstep(-.5,-.2,z)*smoothstep(.4,.2,z);
#if LEVEL==0
   float row=.052,fine=1.-smoothstep(.2,.55,fl.z/row);if(fine>0.&&t>edge-.1)c*=1.+fine*.85*(1.-head*.6)*tiles(vec2(atan(t,e)*4.4,z/row));
#endif
  }
 }else if(part<1.5){ // an eye: burning orange-red round a black pupil, black rim, and a glint
  float r=length(vF.xy),w=max(ff.x,ff.y);rim=0.;
  c=mix(vec3(.80,.10,.012),vec3(.95,.36,.03),smoothstep(.8,.46,r));em=c*.28;float k=smoothstep(.40-w,.40+w,r)*(1.-smoothstep(.86-w,.86+w,r));c=mix(vec3(.004),c,k);em*=k;
  em+=vec3(1.)*(1.-smoothstep(.12-w,.12+w,length(vF.xy-vec2(.25,.22))));spec=.7;shine=70.;
 }else if(part<2.5){c=vF.z<.5?yellow:mix(vec3(.09,.105,.125),horn,smoothstep(.2,.55,t));if(vT.w>.5&&e>.2)c=vec3(.20,.03,.03);spec=.3;shine=34.;rim=.2; // yellow cere, black hook, red inside
 }else if(part<3.5){ // trousers, yellow legs and toes, black claws
  if(vT.z<.5){float bar=band(vL.z*9.+.25*sin(vF.y*31.),.32,fl.z*9.);c=mix(white,dark,bar*.7);}
  else{c=yellow*(1.-.22*band(vT.z<1.5?vL.z*11.:vL.y*7.,.24,(vT.z<1.5?fl.z*11.:fl.y*7.)));spec=.16;shine=22.;if(vT.z>1.5&&t>1.0005){c=horn;spec=.75;shine=60.;}}
 }else if(part<4.5){ // the tail: five broad dark bands and a thin white tip
  float bar=band(t*5.2+.2+.1*vF.w+.05*abs(e),.44,ff.x*5.2)*(1.-smoothstep(.95,.96,t)),fine=1.-smoothstep(.25,.8,ff.y);
  c=mix(below?vec3(.50,.49,.46):vec3(.115,.121,.133)*(.85+.3*vF.w),below?vec3(.085,.08,.08):vec3(.017,.0165,.018),bar);c=mix(c,white*.8,cover(t,.972,2.,ff.x));thin=.55;ao=mix(.55,1.,smoothstep(.12,.42,vL.x));pass=mix(vec3(.40,.34,.26),vec3(.035,.03,.027),bar)*(1.-.45*fine*(1.-smoothstep(-1.,-.3,e)));rim=.15;
  c*=1.-.4*fine*(1.-smoothstep(-1.,-.5,e));c=mix(c,c*1.9+.012,fine*.5*cover(e,.84,2.,ff.y));c=mix(c,vec3(.10,.09,.08),fine*.7*cover(e,-.045,.045,ff.y)); // shade from the next feather, a pale edge, the quill
  VANES(vL.x)
 }else if(part<6.5){ // the wing's smooth part: skin and small feathers over the bones
  float s=vL.x,b=vL.y;rim=.2;ao=mix(.5,1.,smoothstep(0.,.4,s));
  if(below){thin=.2;pass=vec3(.40,.35,.28);float k=(s<1.?s*.73:.73+(s-1.)*.26)/.055,sc=fract(k)-.5;c=mix(white,dark,.72*band((b+.06*sc*sc+.075*h21(vec2(floor(k),7.)))/.075,.27,(fl.y+.1*fl.x)/.075)*(1.-smoothstep(.36,.5,abs(sc))));c=mix(c,slate*3.,.7*smoothstep(-.6,-.95,b));}
  else{
   c=mix(slate,slate*.62,smoothstep(.95,1.7,s));c=mix(c,slate*1.35,.4*smoothstep(.1,-.8,b));
#if LEVEL==0
   float row=.055,fine=1.-smoothstep(.2,.55,fl.y/row);if(fine>0.)c*=1.+fine*.9*tiles(vec2(s*(s<1.?.73:.26)/.05+(s<1.?0.:9.4),-b/row));
#endif
  }
 }else{ // a flight feather: t from root to tip, e across it, from the edge that hides under its neighbour to the one in the open
  float hand=step(7.5,part),bar=band(t*(hand>.5?6.3:4.6)+.1*vF.w+.03*e,.36,ff.x*6.),tip=smoothstep(hand>.5?.8:.9,1.,t);thin=.55;ao=mix(.55,1.,smoothstep(0.,.4,vL.x));rim=.1;pass=mix(vec3(.42,.36,.28),vec3(.06,.052,.045),max(bar*.85,tip*hand*.9));
  if(below)c=mix(mix(vec3(.56,.55,.52),vec3(.075),bar*.88),vec3(.07,.072,.08),tip*(hand>.5?.9:.6));
  else{c=mix(slate*.95,slate*.5,hand*smoothstep(.2,.9,t));c*=1.-.42*bar;c=mix(c,slate*1.7,.6*cover(t,.975,2.,ff.x));}
  float fine=1.-smoothstep(.25,.8,ff.y);
  c*=1.-.45*mix(.3,1.-smoothstep(-1.,-.35,e),fine);c*=1.-.4*fine*cover(e,-.05,.05,ff.y);if(!below)c=mix(c,slate*2.,.4*fine*cover(e,.86,2.,ff.y)); // shade, quill and a pale edge
  VANES(vL.y)
 }
 // The light is that of litBy(), and besides, the sun shines through what is thin. Its own great shadow (hawkShadow) lies level through it, so the shadow map is read from just above that.
 vec3 at=vW+uSun*max(0.,(uB[5].z-vW.y)/uSun.y);float nl=dot(n,uSun),sh=shadow(at,n);
#if LEVEL==0
 sh*=mix(1.,.62,smoothstep(.56,.78,vnoise(vW.xz*.011+uTime*.012)));
#endif
 vec3 h=normalize(v+uSun);sh*=mix(.6,1.,ao);
 c=c*(skyLight(n,skyShare(vW,n))*ao+uSunCol*sh*max(nl,0.))+pass*uSunCol*(sh*thin*max(-nl,0.))+uSunCol*sh*spec*pow(max(dot(n,h),1e-4),shine)+em;
 float edge=1.-face;edge*=edge*edge;c+=rim*edge*(uSkyCol*(.5+.5*n.y)+.35*uSunCol*sh*max(-dot(v,uSun),0.));
 o=vec4(tone(fogged(c,vW)),1.);
}`;
// The shadow caster: a flat, oversized outline of a goshawk at the hawk's position, with its short round wings and long tail; half folded when it stoops. Because it lies level,
// the sun projects it onto the streets undistorted, so the shadow always reads as a hawk. The lightest graphics have no shadows of what moves: there it is laid on the street as a dark patch.
const hawkOutline=[[0,.47],[.035,.44],[.065,.38],[.075,.31],[.13,.24],[.38,.31],[.56,.29],[.9,.22],[.93,.17],[.82,.14],[.99,.09],[.99,.045],[.82,.06],[.97,-.03],[.95,-.07],[.79,-.02],[.88,-.13],[.84,-.16],[.7,-.08],[.6,-.12],[.36,-.15],[.14,-.13],[.1,-.2],[.14,-.68],[.1,-.72],[0,-.74]],
 hawkFolded=[[0,.47],[.035,.44],[.065,.38],[.09,.31],[.17,.26],[.32,.3],[.42,.24],[.52,.02],[.53,-.05],[.47,-.02],[.53,-.16],[.52,-.2],[.44,-.1],[.5,-.3],[.48,-.34],[.4,-.2],[.42,-.38],[.39,-.4],[.33,-.24],[.28,-.24],[.2,-.22],[.12,-.2],[.08,-.24],[.075,-.7],[.05,-.73],[0,-.74]];
// The triangles: a fan from the middle past the roots of the fingers, and then the fingers. None lies over another, or the patch would be darker there.
const hawkFan=[0,1,2,3,4,5,6,7,8,9,12,15,18,19,20,21,22,23,24,25],hawkTips=[9,10,11,9,11,12,12,13,14,12,14,15,15,16,17,15,17,18];
function hawkShadow(){
 const h=hawk,yaw=Math.atan2(h.vx,h.vz),s=Math.sin(yaw),c=Math.cos(yaw),half=2.1*h.size,t=(h.tuck||0)*(1-(h.fling||0)),L=sky.dir,to=fastest?veil:omen,dark=fastest?.55:0;
 const X=h.sx??h.x,Y=h.sy??h.y,Z=h.sz??h.z,drop=fastest?(Y-.3)/L[1]:0,ax=X-L[0]*drop,ay=Y-L[1]*drop,az=Z-L[2]*drop;
 const at=(side,k)=>{const x=mix(hawkOutline[k][0],hawkFolded[k][0],t)*side*half,z=mix(hawkOutline[k][1],hawkFolded[k][1],t)*half;to.vert(ax+x*c+z*s,ay,az-x*s+z*c,0,1,0,.01,.012,.02,dark);};
 for(const side of [-1,1]){for(let n=1;n<hawkFan.length;n++){to.vert(ax,ay,az,0,1,0,.01,.012,.02,dark);at(side,hawkFan[n-1]);at(side,hawkFan[n]);}for(const k of hawkTips)at(side,k);}
}
