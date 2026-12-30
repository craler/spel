'use strict';
// What a blow does: the clock stops, the camera is thrown aside, feathers fly. The hawk (hawk.js) gives all of it; fruit, nets and walls about a third,
// so that the hawk stays the worst thing there is. How the loose feathers are drawn: feathers.js.
const calmer=matchMedia('(prefers-reduced-motion:reduce)'); // the player has asked for less movement: no stop, no tilted picture, less shaking

// ---- The clock. How much of a picture's time the game gets: none while a blow has stopped it, and a share of it in slow motion, from which it comes back softly.
let halt=0,slowRate=.35,realStep=1/60;
function gameTime(real){
 realStep=real;
 if(halt>0){halt=halt-real>.004?halt-real:0;return 0;}
 if(slowmo<=0)return real;
 const t=clamp(slowmo/.32,0,1),rate=slowRate===.35?.35:mix(1,slowRate,t*t*(3-2*t));
 slowmo=Math.max(0,slowmo-real);if(!slowmo)slowRate=.35;
 return real*rate;
}
function slowDown(rate,seconds){slowRate=rate;slowmo=Math.max(slowmo,seconds);}
function resetBlow(){halt=0;slowRate=.35;jolt.on=false;jolt.cam=null;jolt.close=0;}

// ---- The camera. A blow throws it the way the blow goes and tilts it; a spring takes it back within about 0.6 s, by the real clock.
const jolt={on:false,cam:null,x:0,y:0,z:0,r:0,vx:0,vy:0,vz:0,vr:0,ax:0,ay:0,az:0,cr:1,sr:0,close:0,free:1};
function joltCamera(n,power){
 const j=jolt,c=camera.c??1,s=camera.s??0,k=power*(calmer.matches?.3:1),side=n[0]*c-n[2]*s,ahead=n[0]*s+n[2]*c,lean=(Math.abs(side)>.06?Math.sign(side):Math.random()<.5?-1:1)*(calmer.matches?0:power);
 if(!j.on)j.x=j.y=j.z=j.r=j.vx=j.vy=j.vz=j.vr=0;
 j.on=true;j.x+=.3*k*side;j.y+=.3*k*n[1];j.z+=.22*k*ahead;j.r+=.07*lean;j.vx+=9*k*side+3*k*lean;j.vy+=9*k*n[1];j.vz+=7*k*ahead;j.vr+=3.6*lean;
}
// Called for every picture, after setCamera(). In a crash the camera is not made anew each time, so what was added for the last picture is first taken away.
function knockCamera(){
 const j=jolt;closeUp(j);if(!j.on&&!j.cam)return;
 if(j.cam===camera){camera.x-=j.ax;camera.y-=j.ay;camera.z-=j.az;camera.cr=j.cr;camera.sr=j.sr;}
 j.cam=null;if(!j.on)return;
 if(halt<=0)for(let n=0,h=Math.min(realStep,.1)/4,w=14.5,d=2*.44*w;n<4;n++)for(const [p,v] of joltAxes){j[v]+=(-w*w*j[p]-d*j[v])*h;j[p]+=j[v]*h;}
 if(Math.abs(j.x)+Math.abs(j.y)+Math.abs(j.z)+Math.abs(j.r)<.004&&Math.abs(j.vx)+Math.abs(j.vy)+Math.abs(j.vr)<.03){j.on=false;return;}
 const {s,c}=camera,t=halt>0?.035*Math.sin(halt*900):0,x=j.x+t; // while everything stands still, the picture trembles
 j.ax=c*x+s*j.z;j.ay=Math.max(j.y-t,.6-camera.y);j.az=c*j.z-s*x;j.cr=camera.cr??1;j.sr=camera.sr??0;j.cam=camera;
 const r=Math.atan2(j.sr,j.cr)+j.r;camera.x+=j.ax;camera.y+=j.ay;camera.z+=j.az;camera.cr=Math.cos(r);camera.sr=Math.sin(r);
}
// While the hawk holds on the camera is pulled in close and swings round to the side where the pigeon can be seen under it; the two
// come down to the middle of the picture, clear of the sign that says what has happened.
function closeUp(j){
 const b=bird,on=state==='play'&&b.grip>0;if(!on&&j.close<.004){j.close=0;return;}
 if(halt<=0)j.close+=(on-j.close)*(1-Math.exp(-Math.min(realStep,.1)*(on?7:4.5)));
 const c=camera,k=j.close,x=c.x-b.x,y=c.y-b.y,z=c.z-b.z,flat=Math.hypot(x,z);if(state!=='play'||flat<.5)return;
 const far=Math.hypot(flat,y)*(1-(calmer.matches?.12:.33)*k),up=Math.atan2(y,flat),down=calmer.matches?0:.24*k*Math.max(0,up),turn=calmer.matches?0:.55*b.rolled*j.free*k,ct=Math.cos(turn),st=Math.sin(turn),r=far*Math.cos(up-down)/flat;
 c.x=b.x+(x*ct+z*st)*r;c.z=b.z+(z*ct-x*st)*r;c.y=b.y+far*Math.sin(up-down);
 const yaw=Math.atan2(c.s,c.c)+turn,tilt=Math.atan2(c.sp??0,c.cp??1),pitch=tilt-down-(calmer.matches?.25:.95)*k*Math.max(0,tilt-up+.05);c.s=Math.sin(yaw);c.c=Math.cos(yaw);c.sp=Math.sin(pitch);c.cp=Math.cos(pitch);
}
const joltAxes=[['x','vx'],['y','vy'],['z','vz'],['r','vr']];

// ---- The blow. n: which way it drives the bird. power: 1 is the hawk.
function blow(n,power){
 const worst=power>.9,fl=$('flash');
 if(!calmer.matches)halt=Math.max(halt,worst?.085:.03);
 joltCamera(n,power);shake=Math.max(shake,worst?(calmer.matches?.35:.9):.6);
 if(worst)blast(n);else shed(13,1,n);
 fl.classList.remove('on','worst');void fl.offsetWidth;fl.classList.add(worst&&!calmer.matches?'worst':'on');
 rumble(worst?1:.5,worst?1:.6,worst?420:160);
 try{navigator.vibrate?.(worst?[110,30,60,40,220]:40);}catch{}
}

// ---- Loose feathers. kind: 0 down, 1 a body feather, 2 a big wing feather. At most plumeMost in the air at once: the oldest down gives way.
let plume=[];
const plumeMost=90,plumeDrag=[7,5.2,2.8];
function loose(kind,x,y,z,vx,vy,vz){
 if(plume.length>=plumeMost){const k=plume.findIndex(f=>!f.kind);plume.splice(Math.max(0,k),1);}
 const R=Math.random,dark=R(),f={x,y,z,vx,vy,vz,age:0,kind,len:kind===2?.6+.2*R():kind?.26+.24*R():.21+.36*R()*R(),life:kind===2?6:kind?3.6+2*R():2.2+2*R(),
  shade:kind===2?.45+.4*dark:kind?dark*dark*.85:.1*dark,curl:.5*R()-.2,heading:R()*tau,turnRate:(R()-.5)*(kind===2?6:1.4),
  sway:R()*tau,swayRate:2.4+1.9*R(),fall:kind===2?1.1+.4*R():kind?.7+.45*R():.12+.25*R(),tumble:[R()*tau,R()*tau],tumbleRate:[(R()-.5)*26,(R()-.5)*32],seed:R(),held:null};
 plume.push(f);return f;
}
// Thrown out from the bird in every direction, more of it the way the blow goes (n, along). share: how much of the bird's own speed goes with it.
// towards: how much more of it comes at the camera, so that it is seen in front of what is happening and not behind it.
function fling(kind,most,n,along,share,towards=0){
 const b=bird,v=forwardSpeed()*share,R=Math.random,a=R()*tau,u=R()*2-1,q=Math.sqrt(1-u*u),s=most*(.25+.75*R()),cx=(camera.x??b.x)-b.x,cy=(camera.y??b.y)-b.y,cz=(camera.z??b.z)-b.z,l=towards/(Math.hypot(cx,cy,cz)||1);
 const dx=Math.cos(a)*q+n[0]*along+cx*l,dy=u+n[1]*along+.3+cy*l,dz=Math.sin(a)*q+n[2]*along+cz*l,out=.2+.06*s; // (it is already on its way in the picture that stands still)
 return loose(kind,b.x+dx*out,b.y+.08+dy*out,b.z+dz*out,Math.sin(b.angle)*v+dx*s,b.vy*share*.5+dy*s,Math.cos(b.angle)*v+dz*s);
}
const noWay=[0,0,0];
function shed(count,bigOnes,n=noWay){for(let k=0;k<count;k++){const kind=k<bigOnes?2:k%2;fling(kind,kind?9:7,n,.4,.35+.4*Math.random());}}
// The hawk's: a white cloud of down that comes along for a while, body feathers, wing feathers that spin, and some that the camera flies straight into.
function blast(n){
 const R=Math.random,b=bird,v=forwardSpeed();
 for(let k=0;k<44;k++)fling(0,k<20?8:21,n,.1,.5+.5*R(),k%3?.6:.1);
 for(let k=0;k<25;k++)fling(1,30,n,.1,.4+.5*R(),k%2?.6:0);
 for(let k=0;k<4;k++)fling(2,18,n,.1,.65+.3*R(),.5);
 if(camera.x===undefined)return;
 for(let k=0;k<7;k++){ // where the camera will be in a moment, and the throw that takes a feather there
  const t=.12+.115*k+.08*R(),c=camera,ahead=.75+.8*R()+v*.86*t,side=(R()-.5)*1.7,kind=k%3===1?0:k===3?2:1,drag=plumeDrag[kind],go=drag/(1-Math.exp(-drag*t)),up=3/(1-Math.exp(-3*t));
  const f=loose(kind,b.x,b.y+.1,b.z,(c.x+c.s*ahead+c.c*side-b.x)*go,(c.y-.35-.9*R()*(c.sp||0)+.5*(R()-.5)-b.y)*up,(c.z+c.c*ahead-c.s*side-b.z)*go);f.fall=.25;
 }
}
// Thrown out fast and tumbling, the air stops them within a moment, and then they come down like leaves, swinging from side to side and tipping into each
// swing, slowly turning as they go. Down hardly falls at all.
function updatePlume(dt){
 let n=0;
 for(const f of plume){
  f.age+=dt;if(f.age>f.life)continue;
  plume[n++]=f;
  const low=f.held?0:groundAt(f.x,f.z,f.y+.3)+.03;if(f.held||f.y<=low+.01){f.lies=!f.held;if(f.lies)f.y=low;continue;} // in the hawk's claws, or resting on the ground
  const calm=1-Math.exp(-f.age*1.6),drag=Math.exp(-dt*plumeDrag[f.kind]);
  f.vx*=drag;f.vz*=drag;f.vy=mix(f.vy,-f.fall*(.55+.45*Math.abs(Math.sin(f.sway))),1-Math.exp(-dt*3));
  f.sway+=dt*f.swayRate*calm;f.heading+=dt*f.turnRate;
  for(let k=0;k<2;k++){f.tumble[k]+=f.tumbleRate[k]*dt;f.tumbleRate[k]*=Math.exp(-dt*(f.kind===2?.9:1.8));}
  const swing=(f.kind?.9:.35)*Math.cos(f.sway)*calm,side=f.heading+Math.PI/2;
  f.x+=(f.vx+swing*Math.cos(side)+.25*Math.sin(f.age*.7+f.seed*6))*dt;f.z+=(f.vz+swing*Math.sin(side))*dt;f.y=Math.max(low,f.y+f.vy*dt);
 }
 plume.length=n;
}
// After the hawk the bird goes on losing feathers for a few seconds.
function moult(b,dt){
 b.moult=Math.max(0,b.moult-dt);if((b.nextDown-=dt)>0)return;
 b.nextDown=.07+.2*Math.random()*(1.6-Math.min(1,b.moult/3));fling(Math.random()<.62?0:Math.random()<.9?1:2,2.2,noWay,0,.55);
}
