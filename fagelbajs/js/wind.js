'use strict';
// The air at speed. Nothing here is painted on the picture: it hangs out there in the world, behind houses and in front of them, and the bird flies past it.
//   motes   specks in the air, drawn out to streaks by the speed as on a photograph. They stand still, the camera moves: worked out by the card alone, from a handful of numbers
//   trails  vapour off the wingtips, along the way they really went: straight in level flight, wavy when the wings beat, and curved in a turn
//   rings   the air that is knocked aside, once by the kick and once more, larger, when the sprint is all out
//   gale    the wind itself, torn and see-through, streaming out past the edges of the view from the point it is flying towards
//   dust    what the bird stirs up when it is low over a street, thrown out to both sides like the wake of a boat
// How fast it feels comes from rushNow() in flight.js. In the menu, in a crash and in the replay there is none of it.
const MOTE_VS=`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iSeed; // along it 0..1 and which side; where in its box, and what it is like
uniform mat4 uVP;uniform vec4 uRun;uniform vec4 uMote;out vec3 vP;out vec4 vC; // uRun: which way and how fast it flies (m/s); uMote: the size of the box, for how long the shutter is open, a pixel at one metre, how much shows
${LIGHT}
void main(){
 float L=uMote.x;vec3 d=uRun.xyz,c=uEye+d*L*.3,q=(fract(iSeed.xyz-c/L)-.5)*L,p=c+q,r=p-uEye; // the same speck again and again in every box, so there is one wherever the camera comes
 float ahead=dot(r,d),aside=length(r-d*ahead),z=max(max(abs(q.x),abs(q.y)),abs(q.z))/(L*.5),k=fract(iSeed.w*7.3),wisp=step(.86,fract(iSeed.w*31.7)); // one in seven is no speck but a wisp of air, broad and faint
 float show=(1.-smoothstep(.6,1.,z))*smoothstep(mix(.9,1.6,wisp),mix(2.6,4.2,wisp),aside)*mix(.4+.6*k,.34,wisp); // none straight ahead, where they would only be in the way
 float len=uRun.w*uMote.y*mix(.5+.9*iSeed.w,2.1,wisp);vec3 at=p+d*(aPos.x-.5)*len,e=uEye-at;float far=length(e);vec3 side=cross(d,e);side/=max(length(side),1e-3);
 float w=mix(mix(.009,.028,k*k),.1+.16*k,wisp),px=far*uMote.z,wide=max(w,px*.8);
 vC=vec4(tone(uSkyCol*.95+uSunCol*.6),show*uMote.w*min(w/(px*.8)*1.2+.3,1.)*smoothstep(.5,1.6,far));vP=vec3(aPos,wisp);
 gl_Position=show<.01?vec4(2.,2.,2.,1.):uVP*vec4(at+side*aPos.y*wide,1.);
}`;
const MOTE_FS=`#version 300 es
precision mediump float;
in vec3 vP;in vec4 vC;out vec4 o;
void main(){float x=1.-vP.y*vP.y,t=vP.x,a=vC.a*mix(x,x*x,vP.z)*smoothstep(0.,mix(.75,.5,vP.z),t)*smoothstep(1.,mix(.9,.45,vP.z),t);o=vec4(vC.rgb,1.)*a;}`; // thin at the back and brightest at the front, like everything that rushes past
const AIR_VS=`#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec4 aHow; // where, and from one edge to the other -1..1; how far along, how much of it, how torn, and what: 0 vapour, 1 dust
uniform mat4 uVP;out vec4 vH;out vec3 vC;out float vS;
${LIGHT}
void main(){
 vec3 dust=vec3(.88,.82,.73);
 vC=mix(uSkyCol*.72+uSunCol*.45,dust*(uSkyCol*.8+uSunCol*.8),aHow.w);vC=tone(fogged(vC,aAt.xyz));vH=aHow;vS=aAt.w;gl_Position=uVP*vec4(aAt.xyz,1.);
}`;
const AIR_FS=`#version 300 es
precision highp float;
in vec4 vH;in vec3 vC;in float vS;out vec4 o;
${LIGHT}
void main(){
 float x=max(1.-vS*vS,0.),soft=x*x,n=noiseAt(vec2(vH.x*1.7,vS*.55+vH.x*.23)),m=noiseAt(vec2(vH.x*4.1+3.,vS*1.6));
 float a=vH.y*mix(soft*.6+.4*pow(x,6.),soft*smoothstep(.18,.85,n*.72+m*.4),vH.z);o=vec4(vC,1.)*min(a,.96);
}`;
// A ring round the point it flies towards, from a good bit out to beyond the corners. One turn is 256 steps of the noise, which is where it repeats, so there is no seam.
const GALE_VS=`#version 300 es
layout(location=0) in vec2 aPos; // which way, 0..1 of a turn, and 0 the inner rim or 1 the outer
uniform vec4 uAt;uniform vec2 uSize;out vec2 vA;out float vE;out vec3 vC; // uAt: the middle, and the two radii; all in pixels, y up
${LIGHT}
void main(){float a=aPos.x*6.2831853,r=mix(uAt.z,uAt.w,aPos.y);vec2 p=uAt.xy+vec2(cos(a),sin(a))*r;vA=vec2(aPos.x*256.,r/uAt.z);vE=aPos.y;vC=tone(uSkyCol*.95+uSunCol*.55);gl_Position=vec4(p/uSize*2.-1.,0.,1.);}`;
const GALE_FS=`#version 300 es
precision highp float;
in vec2 vA;in float vE;in vec3 vC;uniform vec4 uGale;out vec4 o; // time, how much, how torn
${LIGHT}
void main(){
 float l=log(vA.y),n=noiseAt(vec2(vA.x*.5,l*2.2-uGale.x*5.5)),m=noiseAt(vec2(vA.x*.125+40.,l*1.3-uGale.x*3.125));
 float a=smoothstep(.56,1.04,n*.66+m*.52)*smoothstep(0.,.55,l)*uGale.y;o=vec4(vC,1.)*min(a,.9);
}`;
const airflow=(()=>{
 const most=[260,150,80],progs=[],tips=[[],[]],rings=[],wake=[];let at=-1,strip=null,motes=null,gale=null,data=new Float32Array(8*512),n=0,lastKick=0,lastOut=0;
 const warm=k=>progs[k]||(progs[k]=[program(MOTE_VS,MOTE_FS,k),program(AIR_VS,AIR_FS,k),k<2&&program(GALE_VS,GALE_FS,k)]);
 const clear=()=>{tips[0].length=tips[1].length=rings.length=wake.length=0;held[0]=held[1]=null;lastKick=lastOut=0;};
 function make(){
  const all=new Float32Array(4*most[0]);for(let i=0;i<all.length;i++)all[i]=hash(i,3,57);
  motes=gl.createVertexArray();gl.bindVertexArray(motes);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,0,1,1,-1,1,1]),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);attribs([[4,4,0]],4,1);
  strip={vao:gl.createVertexArray(),buf:gl.createBuffer(),cap:0};gl.bindVertexArray(strip.vao);gl.bindBuffer(gl.ARRAY_BUFFER,strip.buf);attribs([[0,4,0],[1,4,4]],8,0);
  gale=gl.createVertexArray();gl.bindVertexArray(gale);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from({length:130},(_,i)=>[(i>>1)/64,i&1]).flat()),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);gl.bindVertexArray(null);
 }
 function v(x,y,z,s,u,a,torn,kind){const o=n*8;if(o+8>data.length){const g=new Float32Array(data.length*2);g.set(data);data=g;}data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=s;data[o+4]=u;data[o+5]=a;data[o+6]=torn;data[o+7]=kind;n++;}
 // Two corners across a band. All bands lie in one long strip: a new one begins with its first corner twice, and the one before it ends the same way.
 let open=false;
 function pair(a,b,u,alpha,torn,kind){
  if(!open&&n){const o=(n-1)*8;v(data[o],data[o+1],data[o+2],0,0,0,0,0);v(a[0],a[1],a[2],0,0,0,0,0);}open=true;
  v(a[0],a[1],a[2],-1,u,alpha,torn,kind);v(b[0],b[1],b[2],1,u,alpha,torn,kind);
 }
 // The tip of a wing as it is held in this picture, from the rows that renderBird() has just written (see holdWing in pigeon.js and hold() in shaders.js).
 function wingTip(k){
  const P=pigeon.rows,o=(8+k*13)*4,last=P[o+10],flat=P[o+4]+.6*Math.cos(last),back=P[o+5]+.6*Math.sin(last),g=clamp(flat/P[o+7],0,8.999),i=Math.floor(g),e=o+12+i*4,t=g-i,hug=P[(36+k)*4+3],side=k?1:-1;
  return bodyPoint([side*mix(mix(P[e],P[e+4],t),.09,hug),mix(mix(P[e+1],P[e+5],t),.12,hug),back+.095]);
 }
 const across=(p,q,r,w)=>{ // half a band's width, square to the way it runs and to the eye
  const dx=r[0]-q[0],dy=r[1]-q[1],dz=r[2]-q[2],ex=camera.x-p[0],ey=camera.y-p[1],ez=camera.z-p[2],x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex,l=Math.hypot(x,y,z);return l<1e-6?[0,w,0]:[x/l*w,y/l*w,z/l*w];};
 // The air does not follow every beat of the wing: held is where the tip has been lately, seen from the bird, and the trail runs in a smooth curve through what is remembered.
 const held=[null,null],life=.7;
 function trails(dt,rush){
  const b=bird,g=clamp(((b.pull||1)-1.7)/2.2,0,1)*ramp(b.speed,17,25),s=Math.max(.95*ramp(rush,.5,.95),.8*g)*(1-(b.brake||0)); // at speed, and when the wings carry a lot
  for(let k=0;k<2;k++){
   const T=tips[k],tip=wingTip(k),o=[tip[0]-b.x,tip[1]-b.y,tip[2]-b.z],h=held[k]&&dt?held[k]:o;if(dt||!held[k])held[k]=h.map((v,i)=>v+(o[i]-v)*ease(9,dt));
   const now=[b.x+held[k][0],b.y+held[k][1],b.z+held[k][2]],l=T[0],step=l?Math.hypot(now[0]-l[0],now[1]-l[1],now[2]-l[2]):0;for(const q of T)q.age+=dt;while(T.length&&T.at(-1).age>life)T.pop();
   if(step>8)T.length=0; // it has been moved: a new flight
   if(s<.02&&!T.length)continue;now.age=0;now.s=s;now.u=(l?l.u:0)+step;if(!T.length||step>.6){T.unshift(now);if(T.length>40)T.pop();}
   const line=T[0]===now?T:[now,...T],N=line.length;if(N<3)continue;open=false;const m=gfx<2?3:2,at=i=>line[clamp(i,0,N-1)],P=[];
   for(let i=0;i<N-1;i++)for(let j=0;j<m;j++){const t=j/m,p=[0,1,2].map(c=>catmull(at(i-1)[c],at(i)[c],at(i+1)[c],at(i+2)[c],t));p.age=mix(at(i).age,at(i+1).age,t);p.s=mix(at(i).s,at(i+1).s,t);p.u=mix(at(i).u,at(i+1).u,t);P.push(p);}
   for(let i=0;i<P.length;i++){const p=P[i],old=p.age/life,w=across(p,P[Math.max(0,i-1)],P[Math.min(P.length-1,i+1)],.009+.075*old**.7),near=Math.hypot(p[0]-camera.x,p[1]-camera.y,p[2]-camera.z);
    pair([p[0]+w[0],p[1]+w[1],p[2]+w[2]],[p[0]-w[0],p[1]-w[1],p[2]-w[2]],p.u*.4,p.s*(1-old)**1.5*Math.min(1,.25+old*45)*ramp(near,.45,1.5)*(i===P.length-1?0:1.5),.6*old,0);}
  }
 }
 // A ring of air: it goes along with the bird to begin with, then stays behind and grows, and the camera flies through it.
 function knock(dt){
  const b=bird,f=[Math.sin(b.angle)*Math.cos(b.path),Math.sin(b.path),Math.cos(b.angle)*Math.cos(b.path)];
  const ring=(size,life,back)=>rings.push({x:b.x-f[0]*back,y:b.y+.05-f[1]*back,z:b.z-f[2]*back,f,v:b.speed,size,life,age:0,seed:elapsed%7});
  if(b.kick>.5&&!lastKick)ring(1.5,.42,.2);lastKick=b.kick>.12?1:0;
  if(b.out&&!lastOut){ring(3.4,.62,-.2);ring(2.2,.5,.5);}lastOut=b.out;
  for(let i=rings.length;i-->0;){const q=rings[i];q.age+=dt;if(q.age>q.life){rings.splice(i,1);continue;}
   const t=q.age/q.life,go=q.v*.9*Math.exp(-3.2*q.age)*dt;q.x+=q.f[0]*go;q.y+=q.f[1]*go;q.z+=q.f[2]*go;
   const [fx,fy,fz]=q.f,h=Math.hypot(fx,fz)||1,rx=fz/h,rz=-fx/h,ux=-fy*rz,uy=fz*rx-fx*rz,uz=fy*rx,R=q.size*(1-(1-t)**2.4)+.16,w=q.size*(.07+.16*t),a=1.05*(1-t)**1.4*Math.min(1,t*12),N=gfx<2?40:26;open=false;
   for(let j=0;j<=N;j++){const c=Math.cos(j/N*tau),s=Math.sin(j/N*tau),x=rx*c+ux*s,y=uy*s,z=rz*c+uz*s,at=(r,z0)=>[q.x+x*r-fx*z0,q.y+y*r-fy*z0,q.z+z*r-fz*z0];pair(at(R-w,w*.9),at(R+w,0),q.seed+6*Math.abs(j/N-.5)*q.size,a,.9,0);}
  }
 }
 function street(dt){
  const b=bird,low=(1-ramp(b.y-(b.land||0),2.4,6.5))*ramp(b.speed,17,30)*(b.land<.3?1:0)*(overWater(b.x,b.z)?0:1),l=wake[0];
  for(const q of wake)q.age+=dt;while(wake.length&&wake.at(-1).age>.9)wake.pop();if(l&&Math.hypot(b.x-l.x,b.z-l.z)>9)wake.length=0;
  if((low>.02||wake.length)&&(!l||Math.hypot(b.x-l.x,b.z-l.z)>.8)){wake.unshift({x:b.x,z:b.z,rx:Math.cos(b.angle),rz:-Math.sin(b.angle),s:low,age:0,u:(l?l.u:0)+.8});if(wake.length>30)wake.pop();}
  if(wake.length<2)return;
  for(const side of [-1,1]){open=false;for(let i=0;i<wake.length;i++){const q=wake[i],t=q.age/.9,o=side*(.25+3.2*Math.sqrt(t)*(.75+.5*noise1(q.u*.6+side*9))),x=q.x+q.rx*o,z=q.z+q.rz*o,top=.2+1.9*Math.sqrt(t)*(.6+.8*noise1(q.u*.9+side*4)),a=q.s*Math.min(1,t*14)*(1-t)**1.3*(i===wake.length-1?0:1);
   pair([x-q.rx*side*.25,-.1,z-q.rz*side*.25],[x+q.rx*side*.35,top,z+q.rz*side*.35],q.u*.3+side*5,a*1.3,.9,1);}}
 }
 const noise1=t=>{const i=Math.floor(t);return mix(hash(i,1,91),hash(i+1,1,91),ease01(t-i));};
 // For the rehearsal (gl.js): one speck, one scrap of a band and the ring, all of them quite clear.
 function trial(k){
  if(!motes)make();const p=warm(gfx)[k];if(!p)return;lightUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(k===0){gl.uniform4f(p.u.uRun,0,0,1,20);gl.uniform4f(p.u.uMote,17,.03,1/(scale*density),0);gl.bindVertexArray(motes);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,1);}
  if(k===1){gl.bindVertexArray(strip.vao);gl.bindBuffer(gl.ARRAY_BUFFER,strip.buf);strip.cap=data.length;gl.bufferData(gl.ARRAY_BUFFER,strip.cap*4,gl.DYNAMIC_DRAW);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(32));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  if(k===2){gl.uniform2f(p.u.uSize,width,height);gl.uniform4f(p.u.uAt,width/2,height/2,1,2);gl.uniform4f(p.u.uGale,0,0,0,0);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(gale);gl.drawArrays(gl.TRIANGLE_STRIP,0,130);gl.enable(gl.DEPTH_TEST);}
  gl.disable(gl.BLEND);
 }
 return {warm,clear,trial,draw(){
  if(state!=='play'){if(at>=0){clear();at=-1;}return;}
  const dt=at<0||elapsed<at?0:Math.min(elapsed-at,.1),rush=rushNow();if(at<0||elapsed<at)clear();at=elapsed;
  n=0;if(camView!==2&&pigeon.on)trails(dt,rush);knock(dt);if(gfx<2)street(dt);
  const show=ramp(rush,.12,1)*(.75+.25*Math.max(bird.tuck,bird.boost||0));if(show<.02&&n<4)return;
  if(!motes)make();const [mote,air,blow]=warm(gfx);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(show>=.02&&!stillEyes.matches){
   const c=Math.cos(bird.path);lightUniforms(mote);gl.uniform4f(mote.u.uRun,Math.sin(bird.angle)*c,Math.sin(bird.path),Math.cos(bird.angle)*c,bird.speed);
   gl.uniform4f(mote.u.uMote,camView===1?40:17,.03+.045*rush,1/(scale*density),1.1*show);gl.bindVertexArray(motes);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(most[gfx]*(.35+.65*rush)));
  }
  if(n>3){lightUniforms(air);gl.bindVertexArray(strip.vao);gl.bindBuffer(gl.ARRAY_BUFFER,strip.buf);if(data.length>strip.cap){strip.cap=data.length;gl.bufferData(gl.ARRAY_BUFFER,strip.cap*4,gl.DYNAMIC_DRAW);}
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*8);gl.drawArrays(gl.TRIANGLE_STRIP,0,n);}
  const hard=ramp(rush,.6,1);if(blow&&hard>.02&&camView!==1&&!stillEyes.matches){ // (nothing lies in front of it)
   const w=windFrom(),R=Math.hypot(width,height);lightUniforms(blow);gl.uniform2f(blow.u.uSize,width,height);gl.uniform4f(blow.u.uAt,w[0],height-w[1],R*mix(.3,.22,hard),R*.85);gl.uniform4f(blow.u.uGale,elapsed%512,(ultra?.26:.36)*hard,0,0);
   gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(gale);gl.drawArrays(gl.TRIANGLE_STRIP,0,130);gl.enable(gl.DEPTH_TEST);}
  gl.disable(gl.BLEND);
 }};
})();
