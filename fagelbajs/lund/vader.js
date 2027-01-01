'use strict';
// ---- A shower over Lund. The first comes a minute or two into a flight, and then one every few minutes: clouds come in, the light goes grey, the wind picks up, the first drops, real rain, and
// then the sun breaks through and a rainbow stands over the town while everything dries. What the weather is like follows from the time alone (weather() below), so a replay has it too.
// The light is that of js/gl.js (`sky`), mixed with a grey one; what the shaders do with it is in lund/vaderljus.js. On a dry day nothing here is drawn and nothing is changed.
const lundWeather=(()=>{
 const S=(t,a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);},V=Math.hypot;
 const FIRST=12,W={cloud:0,out:1,dim:0,rain:0,wet:0,bow:0,wind:0,flash:0,on:false}; // FIRST: how long after the first clouds the first drops fall (s)
 let showers=[],nextAt=1e9,asked=location.hash==='#regn'&&testSite,hue=null,shook=0,inside=0;
 // A shower: t0 when the first clouds show, len how long it rains, ends when the last of it is dry.
 function shower(t0){const r=hash(t0,flights,811),len=45+15*r,E=FIRST+len;showers.push({t0,len,E,ends:E+95,claps:[FIRST+17+5*r,FIRST+33+7*hash(t0,flights,812)],said:0,heard:0,greeted:false,chased:0});if(showers.length>2)showers.shift();nextAt=t0+E+180+120*hash(t0,flights,813);}
 function weather(t){
  W.cloud=W.dim=W.rain=W.wet=W.bow=W.wind=W.flash=0;W.out=1;W.on=false;
  for(const q of showers){const s=t-q.t0,E=q.E;if(s<=0||s>=q.ends)continue;W.on=true;
   W.cloud=S(s,0,15)*mix(1,.5,S(s,E-9,E+6))*(1-S(s,E+44,E+64));W.out=s>E-14?-1:1;W.dim=S(s,2,16)*(1-S(s,E-8,E+5));W.wind=S(s,3,12)*(1-S(s,E-10,E+12));
   W.rain=(.1*S(s,FIRST-2,FIRST+1)+.9*S(s,FIRST+5,FIRST+14))*(1-S(s,E-11,E+2));W.wet=Math.max(W.wet,S(s,FIRST,FIRST+18)*(1-S(s,E+16,E+92)));W.bow=S(s,E-4,E+6)*(1-S(s,E+40,E+52));
   if(!stillEyes.matches)for(const c of q.claps){const f=s-c;if(f>0&&f<2.5)W.flash=Math.max(W.flash,S(f,0,.14)*Math.exp(-2.6*Math.max(0,f-.14))*(1-S(f,2,2.5)));}}
  return W;}
 // ---- The light. The sky in use keeps its own numbers; while the weather lasts it is given mixed ones, and afterwards its own back, the very same.
 const keys=['sun','sky','ground','fog','fogSun','zenith','haze'],grey={sun:[.34,.34,.35],sky:[.66,.76,.93],ground:[.21,.215,.23],fog:[.37,.43,.52],fogSun:[.50,.55,.62],zenith:[.20,.25,.33],haze:[.0052,.0054,.0056]},tone1={middag:1.08,morgon:.98,kvällssol:.86,skymning:.66};
 const mixed=Object.fromEntries(keys.map(k=>[k,[0,0,0]]));let lit=null,own=null;
 function plain(){if(!lit)return;Object.assign(lit,own);lit=own=null;}
 function light(){
  if(lit&&(lit!==sky||!W.on))plain();if(!W.on)return;
  if(!lit){lit=sky;own={wet:sky.wet,glow:sky.glow,soft:sky.soft,disc:sky.disc,clouds:sky.clouds};for(const k of keys)own[k]=sky[k];for(const k of keys)sky[k]=mixed[k];sky.clouds=[own.clouds[0],0];}
  const d=W.dim,m=tone1[sky.name]||1,f=W.flash;
  for(const k of keys)for(let c=0;c<3;c++){let v=grey[k][c];if(k!=='haze')v*=m;v=mix(own[k][c],k==='haze'?Math.max(v,own[k][c]):v,d);if(f&&k!=='haze'&&k!=='sun')v*=1+f*(c===2?.8:.62);mixed[k][c]=v;}
  sky.wet=W.wet;sky.glow=own.glow+.7*d;sky.soft=mix(own.soft,.05,d);sky.disc=own.disc*(1-d);sky.clouds[1]=own.clouds[1]*(1-W.cloud);
 }
 {const old=lightUniforms;lightUniforms=p=>{old(p);if(!W.on)return idle(p);const q=p.u.uStorm;if(q){stormy.add(p);gl.uniform4f(q,W.cloud*W.out,W.wind,W.rain,elapsed*.055%64);}};}
 const stormy=new Set(),idle=p=>{if(stormy.size&&stormy.has(p)){stormy.delete(p);gl.uniform4f(p.u.uStorm,0,0,0,0);}}; // (a program keeps its numbers: they are put back once)
 // What the rain has washed off, and the colours of the rainbow in the droppings (goo.js).
 {const old=gooUniforms;gooUniforms=p=>{old(p);const u=p.u;if(u.uRinse){const a=showers.at(-1),b=showers.at(-2),f=q=>q?[q.t0+FIRST+4,q.t0+q.E]:[-1,-1],[a0,a1]=f(a),[b0,b1]=f(b);gl.uniform4f(u.uRinse,a0,a1,b0,b1);}if(u.uHue)gl.uniform1f(u.uHue,elapsed*.16%1);};}
 // ---- The rain itself: thin streaks in a box round the camera, as long as the time the eye leaves its shutter open makes them, so they lean into the speed of the bird; every fifth of them is a splash
 // on the ground instead. All of it in one go, worked out by the card.
 const RAIN_VS=`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iSeed; // along it 0..1 and which side; where in its box, and what it is like
uniform mat4 uVP;uniform vec4 uFall,uMove,uLook;out vec3 vP;out vec4 vC; // uFall: how far the rain has come, and the time; uMove: how it moves as the eye sees it, in the time of a picture, and a pixel at one metre; uLook: which way the eye looks, and how much of it all shows
${LIGHT}
void main(){
 if(gl_InstanceID%5==0){ // a splash: a ring that widens, or the crown that stands up in the middle of it
  float R=27.,life=uFall.w*(2.1+.8*iSeed.w)+iSeed.w*17.,t=fract(life),n=floor(life);bool up=iSeed.z<.4;
  vec2 c=uEye.xz+uLook.xz*(4.+uEye.y*.55),h=fract(iSeed.xy+vec2(h21(vec2(n,iSeed.x*91.)),h21(vec2(n+9.,iSeed.y*83.)))),p=c+(fract(h-c/R)-.5)*R;vec3 at=vec3(p.x,.05,p.y),e=uEye-at;float far=length(e),px=far*uMove.w;
  if(up){t=min(t*2.2,1.);float s=.045+.05*t,l=.2*sin(3.1416*min(t*.8+.15,1.));vec3 side=normalize(vec3(e.z,0.,-e.x));at+=side*aPos.y*max(s,px)+vec3(0.,aPos.x*max(l,px*2.),0.);vP=vec3(aPos.x,aPos.y,2.);}
  else{float r=.04+.2*sqrt(t);r=max(r,px*1.5);at.xz+=vec2(aPos.x*2.-1.,aPos.y)*r;vP=vec3(aPos.x*2.-1.,aPos.y,1.);}
  float a=(1.-t)*(up?.75:.6)*clamp(.16/px*.12+.1,0.,1.)*(1.-smoothstep(.36,.5,length(p-c)/R))*uLook.w;
  vC=vec4(tone(uSkyCol*.9+uFogCol*.25),a);gl_Position=a<.012?vec4(2.,2.,2.,1.):uVP*vec4(at,1.);return;}
 bool deep=iSeed.w>.55;float L=deep?46.:17.,k=fract(iSeed.w*7.3);
 vec3 c=uEye+uLook.xyz*L*.36,q=(fract(iSeed.xyz+uFall.xyz/L-c/L)-.5)*L,p=c+q,m=uMove.xyz*(deep?1.5:1.)*(.75+.5*k); // the same drop again and again in every box
 vec3 at=p+m*(aPos.x-.5),e=uEye-at;float far=length(e),near=length(uEye-p);vec3 side=cross(m,e);side/=max(length(side),1e-3);
 float w=deep?.03:.0105,px=far*uMove.w,wide=max(w,px*.7),rim=max(max(abs(q.x),abs(q.y)),abs(q.z))/(L*.5);
 float a=uLook.w*(deep?.42:.62)*min(w/(px*.7)*1.1+.15,1.)*(1.-smoothstep(.72,1.,rim))*smoothstep(.5,1.8,near)*(.6+.4*k);
 vC=vec4(tone(uSkyCol*1.05+uFogCol*.3+uSunCol*.1),a);vP=vec3(aPos,0.);gl_Position=a<.008||p.y<-.5?vec4(2.,2.,2.,1.):uVP*vec4(at+side*aPos.y*wide,1.);
}`,RAIN_FS=`#version 300 es
precision mediump float;
in vec3 vP;in vec4 vC;out vec4 o;
void main(){float a;
 if(vP.z<.5)a=(1.-vP.y*vP.y)*smoothstep(0.,.3,vP.x)*smoothstep(1.,.8,vP.x);
 else if(vP.z<1.5){float r=length(vP.xy);a=smoothstep(.5,.78,r)*smoothstep(1.,.86,r)+.25*smoothstep(1.,.2,r);}
 else{float x=abs(abs(vP.y)-.5*vP.x);a=smoothstep(.42,.05,x)*smoothstep(1.,.5,vP.x);}
 a*=vC.a;o=vec4(vC.rgb,1.)*a;}`;
 // ---- The rainbow: a ring round the point that lies straight away from the sun. It hangs in the wet air between the bird and the town, as it does when it is seen from above: it stands in the streets a
// bit ahead, whatever is nearer hides it, and from high up it closes to a whole circle. (How high it stands goes by how far up the eye looks, or the bird, who mostly looks down, would never see the top.)
 const BOW_VS=`#version 300 es
layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec4 uAxis;out float vA;out float vY; // how far round, and how far out: 0..1. uAxis: the middle of it, and how wide it is for its real 42 degrees
${LIGHT}
void main(){vA=mix(30.,57.,aPos.y);float a=(aPos.x-.5)*6.2832,r=radians(vA*uAxis.w);vec3 u=normalize(cross(vec3(0.,1.,0.),uAxis.xyz)),w=cross(uAxis.xyz,u),d=uAxis.xyz*cos(r)+(u*sin(a)+w*cos(a))*sin(r);vY=d.y;mat4 M=uVP;gl_Position=M*vec4(uEye+d*140.,1.);}`,BOW_FS=`#version 300 es
precision highp float;
in float vA;in float vY;out vec4 o;uniform vec2 uShow; // how much of it there is, and where the street is that it stands in
${LIGHT}
vec3 rays(float t){vec3 q=(vec3(t)-vec3(.86,.53,.25))/vec3(.22,.2,.17);return exp(-q*q)*vec3(1.,.8,1.)+vec3(.36,.0,.1)*exp(-pow((t-.04)/.13,2.));} // 0 violet, 1 red
void main(){
 float t=(vA-36.8)/6.4;vec3 c=rays(t);c=mix(c,vec3(dot(c,vec3(.36,.4,.24))),.2)*1.08;float k=smoothstep(-.15,.2,t)*smoothstep(1.3,.95,t)*.42,in1=smoothstep(30.,37.5,vA)*smoothstep(39.,37.,vA);c+=vec3(.9,.95,1.)*.06*in1; // and inside of it the air is lighter
#if LEVEL==0
 float s=(36.6-vA)/1.7;if(s>0.&&s<2.)c+=rays(.15+.7*fract(s)).zyx*vec3(.1,.13,.16)*(1.-s*.5); // the fine fringes under the violet
 float t2=(55.5-vA)/5.2;c+=rays(t2)*.26;k+=smoothstep(-.1,.2,t2)*smoothstep(1.2,.9,t2)*.07;                                       // the second bow, the other way round
#endif
 float show=uShow.x*smoothstep(uShow.y+.01,uShow.y+.13,vY);o=vec4(c*.52*show,k*show);}`;
 const made=[],most=[1125,562,250],warm=n=>made[n]||(made[n]=[program(RAIN_VS,RAIN_FS,n),program(BOW_VS,BOW_FS,n)]);let drop4=null,arc=null,last=null,vx=0,vy=0,vz=0;
 function make(){
  const all=new Float32Array(4*most[0]);for(let i=0;i<all.length;i++)all[i]=hash(i,7,83);
  drop4=gl.createVertexArray();gl.bindVertexArray(drop4);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,0,1,1,-1,1,1]),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);attribs([[4,4,0]],4,1);
  arc=gl.createVertexArray();gl.bindVertexArray(arc);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from({length:194},(_,i)=>[(i>>1)/96,i&1]).flat()),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);gl.bindVertexArray(null);
 }
 function seeDrops(amount,n){
  const p=warm(gfx)[0],l=V(sky.dir[0],sky.dir[2])||1,wx=-sky.dir[0]/l*3.4,wz=-sky.dir[2]/l*3.4,fall=-12.5,t=elapsed,far=V(vx,vz,vy),k=.046*Math.min(1,40/(far+12)),f=v=>(v*t)%782;lightUniforms(p);
  gl.uniform4f(p.u.uFall,f(wx),f(fall),f(wz),t%4096);gl.uniform4f(p.u.uMove,(wx-vx)*k,(fall-vy)*k,(wz-vz)*k,1/(scale*density));gl.uniform4f(p.u.uLook,camera.s*camera.cp,-camera.sp,camera.c*camera.cp,amount);
  gl.bindVertexArray(drop4);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);}
 let high=0,highAt=-9;
 function seeBow(show){const p=warm(gfx)[1],l=V(sky.dir[0],sky.dir[2])||1,to=ramp(camera.sp,.36,-.05);if(Math.abs(elapsed-highAt)>1)high=to;else high+=(to-high)*(1-Math.exp(-1.5*Math.max(0,elapsed-highAt)));highAt=elapsed;
  const wide=mix(.58,.8,high),e=mix(-.005,.27,high)-43*wide*Math.PI/180;lightUniforms(p);gl.uniform4f(p.u.uAxis,-sky.dir[0]/l*Math.cos(e),Math.sin(e),-sky.dir[2]/l*Math.cos(e),wide);gl.uniform2f(p.u.uShow,show,-Math.min(1,camera.y/140));gl.bindVertexArray(arc);gl.drawArrays(gl.TRIANGLE_STRIP,0,194);}
 const over=f=>{if(!drop4)make();gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);f();gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(progMesh.p);};
 {const old=airflow.draw;airflow.draw=()=>{
   if(W.on&&W.bow>.004)over(()=>seeBow(W.bow));old();if(!W.on){last=null;return;}
   const dt=last?elapsed-last[3]:0,dx=last?camera.x-last[0]:0,dy=last?camera.y-last[1]:0,dz=last?camera.z-last[2]:0;
   if(dt>0&&dt<.2&&V(dx,dy,dz)<9){const k=1-Math.exp(-dt*12);vx+=(dx/dt-vx)*k;vy+=(dy/dt-vy)*k;vz+=(dz/dt-vz)*k;}else if(V(dx,dy,dz)>3)vx=vy=vz=0;last=[camera.x,camera.y,camera.z,elapsed];
   const a=W.rain*(1-inside);if(a>.01)over(()=>seeDrops(.45+.55*Math.min(1,a*2),Math.ceil(most[gfx]*a)));};}
 warm(gfx);{const old=warmLevel;warmLevel=n=>{warm(n);return old(n);};}
 rehearsals.push([()=>warm(gfx)[0],()=>over(()=>seeDrops(.001,1))],[()=>warm(gfx)[1],()=>over(()=>seeBow(.0001))]);
 // ---- Umbrellas. Whoever has one with them puts it up when they have had enough, each in their own time, and the others walk faster. (What lands on an umbrella does not land on anybody: soilPerson in game.js.)
 const canopy=new Map();let who=null,then=0;
 // (not everybody is asked anew in every step whether they have an umbrella: whoever was given one here has it taken away here)
 const furl=q=>{if(!q.h)return;if(wanted<3)q.h.umb=false;q.h.brolly=0;q.h=null;},hurried=new Set(),furlAll=()=>{for(const q of canopy.values())furl(q);canopy.clear();for(const h of hurried)h.pace=h.dryPace;hurried.clear();}; // (and nobody goes on hurrying when it is dry)
 const carries=h=>h.hasBrolly??=!(h.bike||h.rides||h.jog||h.drum||h.brass||h.flag||h.card||h.horn||h.dance||h.crew||h.bride||h.play||h.seat||h.sits||h.lies||h.armsUp!==undefined)&&hash(h.phase,3,821)<.52&&!outfit(h).prop&&!(h.fixed&&houseAt(h.x,h.z)); // (nobody does in the cathedral)
 {const old=gather;gather=dt=>{old(dt);if(!W.on&&!canopy.size&&!hurried.size)return;
   const step=clamp(elapsed-then,0,.1),r=W.rain;then=elapsed;let open=0;
   for(const h of people){const own=hash(h.phase,5,822);
    if(h.pace&&!h.jog&&!h.bike&&r>0){if(!hurried.has(h)){hurried.add(h);h.dryPace=h.pace;}h.pace=h.dryPace*(1+.5*Math.min(1,r*1.4)*(.5+own)*(h.hasBrolly?.3:1));}
    if(!carries(h))continue;let q=canopy.get(h.id);const up=r>.1+.75*own||(q&&q.up&&r>.06+.2*own);if(!q){if(!up)continue;canopy.set(h.id,q={k:0,up:false,h:null});}
    if(up&&!q.up)opened(h);q.up=up;q.k=clamp(q.k+(up?step/.55:-step/.7),0,1);if(q.k>0)open++;
    const off=scored.has(h.id)||brokeUmb.has(h.id);h.brolly=off?0:q.k;if(q.k>.02&&!off){h.umb=true;q.h=h;}else furl(q);}
   if(r<.01&&!open)furlAll();};}
 {const old=strideOf;strideOf=(h,...r)=>{who=h;return old(h,...r);};}
 {const U=M.umbrella,old=U.add;U.add=function(x,y,z,yaw,a,b,c,...r){const k=who&&who.umb&&who.x===x&&who.z===z&&who.brolly>0?who.brolly:1,e=k<1?1-(1-k)**3+.16*Math.sin(k*Math.PI)*k:1,w=mix(.1,1,e);old.call(U,x,y,z,yaw,a*w,b*mix(1.04,1,e),c*w,...r);};}
 const says=['TYPISKT LUND!','DET SKULLE JU VARA SOL!','VAR ÄR MIN SADELPÅSE?','BRA FÖR BÖNDERNA!','SKÅNSKT VÅTVÄDER!','JAG TVÄTTADE HÅRET IDAG!'];
 function opened(h){const d=V(h.x-bird.x,bird.y,h.z-bird.z),q=showers.at(-1);if(d>38||state!=='play')return;burst({type:'bandpass',from:420,to:1300,q:1.2,gain:.11*(1-d/38),attack:.01,dur:.12});if(q&&q.said<2&&elapsed-(q.saidAt??-9)>7&&inView(h.x,2,h.z,1)){q.said++;q.saidAt=elapsed;bubble(h.x,h.y+2.9,h.z,says[Math.floor(hash(q.t0,q.said,9)*says.length)]);}}
 // ---- Wet feathers are a little heavier. When it is over the bird shakes itself: the water flies.
 const beads=[];
 {const old=flyBird;flyBird=(b,dt,input)=>{old(b,dt,input);if(!W.on||b!==bird||state!=='play')return;
   if(W.rain>.05)b.speed=Math.max(Math.min(b.speed,8),b.speed-W.rain*.75*dt);
   const s=elapsed-shook;if(shook&&s<1.1){const k=S(s,0,.12)*(1-S(s,.7,1.1));b.vb+=.42*k*Math.sin(s*54);b.vp+=.07*k*Math.sin(s*47+1);}};}
 const bead=(x,y,z,vx,vy,vz,r,life)=>{if(beads.length>60)beads.shift();beads.push([x,y,z,vx,vy,vz,elapsed,r,life]);};
 function dryOff(){
  shook=elapsed;const b=bird,fx=Math.sin(b.angle),fz=Math.cos(b.angle);burst({type:'bandpass',from:900,to:2400,q:1,gain:.16,attack:.06,dur:.35});for(let k=0;k<7;k++)burst({type:'highpass',from:2600,to:4200,gain:.07,dur:.05,delay:.08+k*.1});
  for(let k=0;k<(fastest?22:44);k++){const a=hash(k,1,831)*tau,s=1.6+3.4*hash(k,2,831),l=hash(k,3,831)-.5;bead(b.x+fx*l*.5,b.y+.1,b.z+fz*l*.5,fx*b.speed*.86+Math.cos(a)*fz*s,.6+Math.sin(a)*s*.8,fz*b.speed*.86-Math.cos(a)*fx*s,.014+.02*hash(k,4,831),.7+.4*hash(k,5,831));beads.at(-1)[6]+=.55*hash(k,6,831);}}
 const P=[0,1,2].map(()=>[0,0,0]),N0=[0,1,0],shine=[0,0,0];
 workshop.fill(()=>{
  weather(elapsed);light();sounds();if(!beads.length)return;const c=camera;for(let i=beads.length;i-->0;){const q=beads[i],t=elapsed-q[6];if(t>q[8]||t<-2){beads.splice(i,1);continue;}if(t<0)continue;
   const x=q[0]+q[3]*(t),y=q[1]+q[4]*t-8*t*t,z=q[2]+q[5]*t,r=q[7]*(1-.5*t/q[8]),v=.35+.65*(1-t/q[8]);if(y<0)continue;for(let e=0;e<3;e++)shine[e]=(sky.sky[e]*.55+sky.sun[e]*.06)*v;
   for(const s of [-1,1]){P[0][0]=x-c.c*r*s;P[0][1]=y-r*.2;P[0][2]=z+c.s*r*s;P[1][0]=x+c.c*r*s;P[1][1]=y+r*.2;P[1][2]=z-c.s*r*s;P[2][0]=x;P[2][1]=y+r*2.1*s;P[2][2]=z;glow.smooth(P,[N0,N0,N0],[shine,shine,shine]);}}});
 // ---- Under the rainbow what comes out has all of its colours.
 const bowed=t=>!!hue&&t>=hue[0]&&t<=hue[1];
 {const old=drop;drop=()=>{const n=drops.length,m=mist.length;old();if(drops.length<=n||!W.on)return;
   if(W.bow>.35&&!bowed(elapsed)){const q=showers.at(-1),first=lundBook.find('stunder','regn',true);hue=[elapsed,Math.max(elapsed+20,q.t0+q.E+46)];if(!q.greeted){q.greeted=true;banner('REGNBÅGSBAJS',first?'Ny lundastund: Efter regnet':'Under regnbågen blir allt vackert. Nästan allt.','fest',3);[523,659,784,988,1175,1319,1568].forEach((f,k)=>tone(f,f*1.005,.34,'triangle',.05,k*.07));rumble(.3,.5,220);}}
   if(bowed(elapsed)){const p=drops.at(-1);if(!p.hot){p.hot=BOWGOO;p.r*=1.15;for(let k=m;k<mist.length;k++)mist[k].hot=BOWGOO;}}};}
 {const old=layStain;layStain=s=>{if(!s.hot&&bowed(s.t))s.hot=BOWGOO;return old(s);};}
 {const old=coat;coat=(m,size,top,x,z,dir,n,t,hot,...r)=>{const c0=m.coat?m.coat.n:0,bow=hot===BOWGOO||!hot&&bowed(t);old(m,size,top,x,z,dir,n,t,bow?false:hot,...r);if(bow&&m.coat&&m.coat.n>c0)m.coat.inst[(m.coat.n-1)*19+18]+=16384;};}
 const dazzled=['SÅ VACKERT!','ENHÖRNING?!','ÄR DET GLITTER?!','MAGISKT ÄCKLIGT!','JAG SKIMRAR!','VILKEN FIN FLÄCK!'];
 {const old=soilPerson;soilPerson=(h,p)=>{const own=h.shout;if(p&&p.hot===BOWGOO&&!h.umb)h.shout=dazzled[Math.floor(hash(h.phase,elapsed,841)*dazzled.length)];old(h,p);h.shout=own;};}
 // ---- What it sounds like: a hiss and a patter as loud as the rain, and thunder a good way off.
 let ears2=null;
 function sounds(){
  const want=state==='play'&&!muted?W.rain*(1-.62*inside):0;if(!ears2){if(want<.01&&W.wind<=0||!master||!noiseBuf)return;const voice=(rate,type,f,q)=>{const s=sound.createBufferSource(),b=sound.createBiquadFilter(),g=sound.createGain();s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=rate;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(master);s.start();return {b,g};};ears2=[voice(1,'highpass',3200,.4),voice(.63,'bandpass',720,.5),voice(.21,'lowpass',260,.5)];}
  const gust=1+.18*Math.sin(elapsed*.7)+.12*Math.sin(elapsed*1.9+1),low=clamp(1-bird.y/60,.35,1);setParam(ears2[0].g.gain,.05*want*vol.stad*gust*(1-.7*inside),.25);setParam(ears2[1].g.gain,.12*want*vol.stad*low,.25);setParam(ears2[2].g.gain,.16*(state==='play'&&!muted?W.wind:0)*vol.vind*gust,.4);
 }
 function thunder(far){const g=.9*far;burst({type:'lowpass',from:210,to:60,q:.6,gain:g,attack:.5,dur:3.6});burst({type:'lowpass',from:120,to:38,q:.9,gain:1.3*g,attack:.9,dur:5,delay:.5});burst({type:'bandpass',from:160,to:70,q:.8,gain:.5*g,attack:.25,dur:1.6,delay:1.5});rumble(.15,.1,900);}
 // ---- Every step: when the next one comes, and what happens once in each.
 {const old=updateWarmth;updateWarmth=dt=>{old(dt);if(racing){return;}
   if(asked&&elapsed>.4){asked=false;shower(elapsed-9);}if(elapsed>nextAt&&!finnGiant.busy)shower(elapsed);weather(elapsed);if(!W.on)return;
   const b=bird,h=houseAt(b.x,b.z),under=h&&b.y<roofHigh(h,b.x,b.z)-.6?1:0;inside+=(under-inside)*ease(5,dt);
   const q=showers.at(-1),s=elapsed-q.t0;while(q.heard<2&&s>q.claps[q.heard]+2.6+1.2*q.heard)thunder(q.heard++?.6:1);
   if(W.rain>.3&&hash(Math.floor(elapsed*9),4,851)<.45&&Math.floor(elapsed*9)!==q.drip){q.drip=Math.floor(elapsed*9);const a=b.angle,k=hash(q.drip,2,851)-.5;bead(b.x+Math.cos(a)*k*.5,b.y-.12,b.z-Math.sin(a)*k*.5,Math.sin(a)*b.speed*.93,-.5,Math.cos(a)*b.speed*.93,.011,.9);}
   if(!q.shaken&&s>q.E+1.5&&b.y>3&&!(b.snare>0||b.stumble>0||b.daze>0)){q.shaken=true;dryOff();}
   if(W.bow>.3){const l=V(sky.dir[0],sky.dir[2])||1,to=-(Math.sin(b.angle)*sky.dir[0]+Math.cos(b.angle)*sky.dir[2])/l,side=Math.sin(b.angle)*sky.dir[2]-Math.cos(b.angle)*sky.dir[0];
    if(!q.seen&&!q.greeted){q.seen=true;banner('REGNBÅGE',to>.75?'Rakt fram':to<-.6?'Bakom dig':side>0?'Till höger':'Till vänster','fest',2.6);[784,988,1175].forEach((f,k)=>tone(f,f*1.004,.5,'sine',.05,k*.11));}
    if(W.bow<.8||q.chased<0)return;q.chased=to>.88?q.chased+dt*b.speed/17:Math.max(0,q.chased-dt);if(q.chased>9){q.chased=-1;feedLine('REGNBÅGEN FLYTTADE PÅ SIG');tone(700,420,.35,'sine',.05);}}};}
 {const old=reset;reset=(...a)=>{plain();showers=[];hue=null;shook=0;inside=0;beads.length=0;furlAll();weather(0);nextAt=70+80*hash(flights,2,861);old(...a);if(location.hash==='#regn'&&testSite)asked=true;};}
 if(testSite)addEventListener('keydown',e=>{if(e.code==='KeyV'&&state==='play'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!(W.on&&W.rain>.01))shower(elapsed);});
 return {now:W,start:shower,get list(){return showers;},bowed};
})();
