'use strict';
// Warm air. Over some of the chimneys and fans in the city it rises in a column, and lifts whoever flies through it: height for nothing, to dive from. The same places in every
// flight. What gives them away is the shimmer of rising air, and from further off the swifts that circle in it, as they do.
const warmAir={share:.3,wide:9,tall:38,top:72,lift:17,shows:.17}; // how many blocks of houses have one; how far out from its middle it reaches (m); how high over the roof and over the street it goes; how fast it rises in the middle (m/s); and how much of it is seen
// The column over a block, {x, z, y0, y1, seed, flue}, or null; flue: how wide the hole is that it comes out of (its radius, m). It is worked out once for each block and kept there.
function warmOver(b){
 if(b.warm!==undefined)return b.warm;b.warm=null;if(b.type||!b.blds.length||hash(b.i,b.j,611)>warmAir.share)return null;
 const at=[];dressBlock(b,(list,x,y,z,yaw,sx,sy,sz,col,mat,seed)=>{const wall=Math.floor(seed)%16;const c=Math.cos(yaw||0),s=Math.sin(yaw||0);
  if(list==='vent')at.push([x+(-.62*c+.18*s)*sx,y+.72*sy,z+(.62*s+.18*c)*sz,.2*sx]);else if(list==='roofs'&&(wall===WALL.chimney||wall===WALL.machine))at.push([x+sx/2,y+sy,z+sz/2,Math.min(.3,.3*Math.min(sx,sz))]);}); // (of a vent it is the mushroom, see ventMesh() in houses.js)
 const [x,y,z,flue]=at.length?at[Math.floor(hash(b.i,b.j,612)*at.length)]:[0,99,0];if(y>warmAir.top-22)return null;
 return b.warm={x,z,flue,y0:y,y1:Math.min(warmAir.top,y+warmAir.tall),seed:hash(b.i,b.j,613)};
}
// How fast the air rises at a point, m/s: most in the middle, nothing at the edge, and it dies away towards the top.
function risingAir(x,y,z){
 const i=Math.floor(x/tile),j=Math.floor(z/tile);let up=0;
 for(let a=i-1;a<=i+1;a++)for(let c=j-1;c<=j+1;c++){const w=warmOver(block(a,c));if(!w||y<w.y0-4||y>w.y1)continue;
  const d=((x-w.x)**2+(z-w.z)**2)/warmAir.wide**2;if(d<1)up=Math.max(up,warmAir.lift*(1-d*d)*ramp(y,w.y0-4,w.y0+3)*(1-ramp(y,w.y1-16,w.y1)));}
 return up;
}
let warmSaid=0; // when the last one was entered
function updateWarmth(dt){
 const up=bird.warm||0;if(up<.5)return;run.lift+=bird.rise*dt;
 if(up>4&&elapsed-warmSaid>4){feedLine('UPPVIND');updraft();}if(up>4)warmSaid=elapsed;
}
// ---- The picture of it: thin wisps that wind their way up, worked out by the card alone, and the swifts.
const warmVS=()=>`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iSeed; // along it 0..1 and which side; where it starts, which way round, how far out, and what it is like
uniform mat4 uVP;uniform vec4 uCol,uHow;uniform float uFlue;out vec3 vP;out vec4 vC; // uCol: x, z, where it begins and how tall it is; uHow: how wide, how much shows, a pixel at one metre, the time. uFlue: the radius of the chimney's mouth
${LIGHT}
vec3 way(float h,vec4 q){if(q.w>.62){float r=uFlue*.45+uHow.x*(.1*h+.75*h*h),a=h*7.+q.y*50.-uHow.w*.6;return vec3(uCol.x+sin(a)*r+7.*h*h,uCol.z+h*uCol.w,uCol.y+cos(a)*r);}float a=q.y*6.2832+h*(4.+5.*q.w)+uHow.w*.22,r=uHow.x*(.12+.8*q.z)*smoothstep(-.1,.45,h)+.35*smoothstep(0.,.2,h)*sin(h*17.+q.x*40.+uHow.w);return vec3(uCol.x+cos(a)*r,uCol.z+h*uCol.w,uCol.y+sin(a)*r);}
void main(){
 bool steam=iSeed.w>.62; // what comes out of the chimney: thick and white to begin with, thinner as it climbs, and gone half-way up. The rest is only air
 float at=fract(iSeed.x+uHow.w*(steam?.075+.05*iSeed.z:.13+.09*iSeed.w)),t=at;if(steam)at*=.62;float h=clamp(at+(aPos.x-.5)*(steam?.09+.26*at:.13+.12*iSeed.w),0.,1.);
 vec3 p=way(h,iSeed),d=way(h+.01,iSeed)-p,e=uEye-p;float far=length(e);vec3 side=cross(d,e);side/=max(length(side),1e-3);
 float w=steam?uFlue*.75+3.2*at+3.*at*at:.15+.45*iSeed.z*iSeed.w,px=far*uHow.z,wide=max(w,px);
 vC=vec4(tone(fogged((uSkyCol*.8+uSunCol*.62)*vec3(1.06,.98,.86),p)),uHow.y*(steam?1.35*smoothstep(0.,.03,t)*pow(1.-t,1.5):(.55+.75*iSeed.w)*smoothstep(0.,.05,at)*(1.-smoothstep(.7,.97,at)))*min(1.,w/px+.25)*smoothstep(1.5,7.,far));
 vP=vec3(aPos,iSeed.w);gl_Position=uVP*vec4(p+side*aPos.y*wide,1.);
}`;
const WARM_FS=`#version 300 es
precision mediump float;
in vec3 vP;in vec4 vC;out vec4 o;
void main(){float x=1.-vP.y*vP.y,t=vP.x;o=vec4(vC.rgb,1.)*(vC.a*x*x*smoothstep(0.,.35,t)*smoothstep(1.,.55,t));}`;
const warmth=(()=>{
 const progs=[],most=[56,42,28],steps=9,near=[];let vao=null;
 const warm=k=>progs[k]||(progs[k]=program(warmVS(),WARM_FS,k));
 function make(){
  const strip=[],all=new Float32Array(4*most[0]);for(let i=0;i<=steps;i++)strip.push(i/steps,-1,i/steps,1);for(let i=0;i<all.length;i++)all[i]=hash(i,5,59);
  vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(strip),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);attribs([[4,4,0]],4,1);gl.bindVertexArray(null);
 }
 return {warm,
  fill(){ // which ones are seen, and their swifts
   near.length=0;if(state!=='play'&&state!=='pause'&&!crash)return;const I=Math.floor(camera.x/tile),J=Math.floor(camera.z/tile),R=gfx<2?5:4;
   for(let i=I-R;i<=I+R;i++)for(let j=J-R;j<=J+R;j++){const w=warmOver(block(i,j));if(!w||!inView(w.x,(w.y0+w.y1)/2,w.z,26))continue;const far=Math.hypot(w.x-camera.x,w.z-camera.z);near.push([far,w]);
    if(far<(gfx<2?190:120))for(let k=0;k<4;k++){const h=hash(k,Math.floor(w.seed*997),71),r=4+4*h,go=(.95+.3*h)*(k%4===3?-1:1),a=elapsed*go+k*1.9+w.seed*9,y=w.y0+6+7*k+1.8*Math.sin(elapsed*.5+k*2),flap=Math.sin(elapsed*1.1+k*2.3)>.1?Math.sin(elapsed*(27+4*h)+k):.35;
     M.swift.add(w.x+Math.cos(a)*r,y,w.z+Math.sin(a)*r,go>0?-a:Math.PI-a,1.5,1.5*flap,1.5);}}
   near.sort((a,b)=>a[0]-b[0]);near.length=Math.min(near.length,[7,5,3][gfx]);
  },
  draw(trial){
   if(!near.length&&!trial)return;if(!vao)make();const p=warm(gfx);lightUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(vao);
   for(const [far,w] of trial?[[0,{x:trial[0],z:trial[2],flue:.2,y0:trial[1],y1:trial[1]+1}]]:near){gl.uniform4f(p.u.uCol,w.x,w.z,w.y0,w.y1-w.y0);gl.uniform1f(p.u.uFlue,w.flue);gl.uniform4f(p.u.uHow,warmAir.wide*.8,warmAir.shows*(1-ramp(far,130,190)),1/(scale*density),elapsed%4096);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,2*steps+2,Math.ceil(most[gfx]*(1-.5*ramp(far,40,160))));}
   gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(progMesh.p);
  }};
})();
// A swift: a dark sickle with a stub of a body. The height of the tips is what beats.
function swiftMesh(){
 const m=new Mesh(),c=rgb('#2b2a2c'),l=rgb('#3a3836');m.ball(0,0,.02,.035,.03,.13,c,0,0,0,6,4);m.tri([-.02,0,-.08],[.02,0,-.08],[.05,0,-.21],c);m.tri([-.02,0,-.08],[.02,0,-.08],[-.05,0,-.21],c);
 for(const s of [-1,1])for(const [a,b,u] of [[0,1,1],[1,2,1],[2,3,1]]){const P=[[.02,0,.07,-.05],[.13,.05,.075,-.03],[.28,.1,.0,-.09],[.42,.12,-.15,-.15]],p=P[a],q=P[b];m.quad([s*p[0],p[1],p[2]],[s*q[0],q[1],q[2]],[s*q[0],q[1],q[3]],[s*p[0],p[1],p[3]],a===1?l:c);}
 return m.build();
}
