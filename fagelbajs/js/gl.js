'use strict';
// A small WebGL2 renderer with no dependencies: instanced lit meshes and the shadows of the sun.
// What the surfaces, the ground and the sky look like is worked out by the shaders in shaders.js.
const glCanvas=$('world'), gl=glCanvas.getContext('webgl2',{antialias:smoothEdges,alpha:false,powerPreference:'high-performance'});
if(!gl)$('brief').textContent='Din webbläsare saknar WebGL 2, som spelet behöver.';
// Ultra draws into a picture with sixteen bits a colour and smoothed edges. Whether the card can do that is only asked when someone wants it.
let ultraFits=null;
function canUltra(){
 if(ultraFits===null){
  ultraFits=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))&&(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[0])[0]>=4&&
   (gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)||[0])[0]>=4;
 }
 return ultraFits;
}
if(ultra&&!canUltra()){ultra=false;if(quality==='ultra'){quality='high';save.put('quality',quality);}} // (saved, so that the next visit gets its edges smoothed)
const colorCache=new Map();
// '#rrggbb' or 'hsl(h s% l%)' to linear RGB.
function rgb(str){
 let c=colorCache.get(str);if(c)return c;
 if(str[0]==='#'){const n=parseInt(str.slice(1,7),16);c=[n>>16&255,n>>8&255,n&255].map(v=>(v/255)**2.2);}
 else{const [h,s,l]=str.match(/[\d.]+/g).map(Number),a=s/100*Math.min(l/100,1-l/100);
  c=[0,8,4].map(n=>{const k=(n+h/30)%12;return (l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))**2.2;});}
 colorCache.set(str,c);return c;
}
// A shader program for one graphics level. The card compiles it on its own time: nothing here waits for it. The first use asks for the result.
// Level 0 has two builds: in the one for Ultra, tone() lets the light through as it is, and what a solid surface leaves in alpha is `direct` (see the
// LIGHT block in shaders.js). p and u always belong to the build in use, so whoever makes a program need not know about it.
const twins=[]; // the second builds, so that post.warm() can have them made ahead of time
function program(vs,fs,level=gfx){
 const made=[],two=level===0&&(vs+fs).includes('tone(');
 const build=(high=ultra)=>made[+(high&&two)]||(made[+(high&&two)]=compile(vs,high&&two&&fs.includes('float direct')?fs.replace('void main(){','void main1(){')+'\nvoid main(){main1();if(o.a>.999)o.a=direct;}':fs,
  '#define LEVEL '+level+(high&&two?'\n#define ULTRA':'')+(heliEnabled?'\n#define SPOT':'')));
 if(two)twins.push(build);build();return {get p(){return build().p;},get u(){return build().u;}};
}
// The browser makes the first programs on the side if it can. Until they are ready there is no picture, but the menu is there and answers (see frame in main.js).
const onTheSide=gl.getExtension('KHR_parallel_shader_compile');let building=[];
function programsReady(){if(building&&(!onTheSide||performance.now()>8000||building.every(p=>gl.getProgramParameter(p,onTheSide.COMPLETION_STATUS_KHR))))building=null;return !building;}
function compile(vs,fs,defines){
 const p=gl.createProgram(),shaders=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([type,src])=>{
  const s=gl.createShader(type);gl.shaderSource(s,src.replace('#version 300 es','#version 300 es\n'+defines));gl.compileShader(s);gl.attachShader(p,s);return s;});
 gl.linkProgram(p);building?.push(p);let u=null;
 return {p,get u(){
  if(u)return u;
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){for(const s of shaders)if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));console.error(gl.getProgramInfoLog(p));}
  u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name);}
  return u;
 }};
}
// The programs of each level, made when the level is first used, or a little ahead of that (see warmLevel), and then kept.
const levelPrograms=[];let progMesh,progGround,progSky,progWater,progBird,progTree;
function warmLevel(n){warmGoo(n);airflow.warm(n);warmth.warm(n);ringArt.warm(n);return levelPrograms[n]||(levelPrograms[n]=[[VS,FS],[GROUND_VS,GROUND_FS],[SKY_VS,SKY_FS],[WATER_VS,WATER_FS],[BIRD_VS,BIRD_FS],[TREE_VS,TREE_FS]].map(([v,f])=>program(v,f,n)));}
function useLevel(){[progMesh,progGround,progSky,progWater,progBird,progTree]=warmLevel(gfx);}
const progDepth=program(VS,DEPTH_FS),progBirdShade=program(BIRD_VS,BIRD_SHADE_FS);useLevel();
// ---- Geometry. Vertex: position 3, normal 3, colour 3, tint flag, limb id, limb pivot height.
const STRIDE=12, ISTRIDE=15;
class Mesh{
 constructor(){this.made=this.round=0;this.d=[];this.inst=new Float32Array(ISTRIDE*64);this.n=0;}
 v(p,n,c,t=0,part=0,piv=0){this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],t,part||this.made,piv||this.round);}
 as(made=0,round=0){this.made=made;this.round=round;return this;} // for things of material MADE (places.js): what the corners from here on are made of
 tri(a,b,c,col,t,part,piv){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...n)||1;n[0]/=l;n[1]/=l;n[2]/=l;
  this.v(a,n,col,t,part,piv);this.v(b,n,col,t,part,piv);this.v(c,n,col,t,part,piv);return this;
 }
 quad(a,b,c,d,col,t,part,piv){this.tri(a,b,c,col,t,part,piv);this.tri(a,c,d,col,t,part,piv);return this;}
 // Box with optional taper of the top face towards its centre.
 box(x0,y0,z0,x1,y1,z1,col,t=0,part=0,piv=0,taper=1){
  const cx=(x0+x1)/2,cz=(z0+z1)/2,tx=x=>cx+(x-cx)*taper,tz=z=>cz+(z-cz)*taper;
  const b=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],u=[[tx(x0),y1,tz(z0)],[tx(x1),y1,tz(z0)],[tx(x1),y1,tz(z1)],[tx(x0),y1,tz(z1)]];
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(b[j],b[i],u[i],u[j],col,t,part,piv);} // outward normals
  this.quad(u[3],u[2],u[1],u[0],col,t,part,piv);this.quad(b[0],b[1],b[2],b[3],col,t,part,piv);
  return this;
 }
 // Smooth ellipsoid.
 ball(cx,cy,cz,rx,ry,rz,col,t=0,part=0,piv=0,seg=8,rings=5,grad=0){
  const pt=(i,j)=>{const a=i*tau/seg,b=j*Math.PI/rings,s=Math.sin(b);
   const n=[s*Math.cos(a),Math.cos(b),s*Math.sin(a)];return [[cx+n[0]*rx,cy+n[1]*ry,cz+n[2]*rz],n];};
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
   const q=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)];
   // grad bakes a little light into the colour: paler and warmer on top, darker underneath (tree crowns)
   for(const k of [0,1,2,0,2,3]){const ny=q[k][1][1],c=grad?[col[0]*(1+grad*ny*1.05),col[1]*(1+grad*ny*1.1),col[2]*(1+grad*ny*.75)]:col;this.v(q[k][0],q[k][1],c,t,part,piv);}
  }
  return this;
 }
 // Smooth vertical cylinder or cone (r1 at the top).
 tube(cx,y0,y1,cz,r0,r1,col,t=0,part=0,piv=0,seg=8,cap=true){
  for(let i=0;i<seg;i++){
   const a=i*tau/seg,b=(i+1)*tau/seg,na=[Math.cos(a),0,Math.sin(a)],nb=[Math.cos(b),0,Math.sin(b)];
   const q=[[[cx+na[0]*r0,y0,cz+na[2]*r0],na],[[cx+nb[0]*r0,y0,cz+nb[2]*r0],nb],[[cx+nb[0]*r1,y1,cz+nb[2]*r1],nb],[[cx+na[0]*r1,y1,cz+na[2]*r1],na]];
   for(const k of [0,1,2,0,2,3])this.v(q[k][0],q[k][1],col,t,part,piv);
   if(cap&&r1>0)this.tri([cx,y1,cz],q[3][0],q[2][0],col,t,part,piv);
  }
  return this;
 }
 // A body lofted through cross-sections [z, yBottom, yTop, halfWidthBottom, halfWidthTop]: sides, top and end caps.
 loft(sec,col,t=0){
  const c=([z,y0,y1,wb,wt])=>[[-wb,y0,z],[wb,y0,z],[wt,y1,z],[-wt,y1,z]];
  for(let i=1;i<sec.length;i++){const a=c(sec[i-1]),b=c(sec[i]);
   this.quad(a[0],b[0],b[3],a[3],col,t);this.quad(a[1],a[2],b[2],b[1],col,t);this.quad(a[3],b[3],b[2],a[2],col,t);}
  for(const e of [c(sec[0]),c(sec.at(-1))])this.quad(e[0],e[1],e[2],e[3],col,t);
  return this;
 }
 // A wheel on a sideways axle, with a lighter hub on the outer face.
 wheel(x,y,z,r,w,out,tyre,hub,n=10){
  const p=(i,rad,dx)=>{const a=i*tau/n;return [x+dx,y+rad*Math.sin(a),z+rad*Math.cos(a)];};
  for(let i=0;i<n;i++){
   this.quad(p(i,r,-w/2),p(i+1,r,-w/2),p(i+1,r,w/2),p(i,r,w/2),tyre);
   this.quad(p(i,r,out*w/2),p(i+1,r,out*w/2),p(i+1,r*.55,out*w/2),p(i,r*.55,out*w/2),tyre);
   this.tri([x+out*(w/2+.01),y,z],p(i,r*.55,out*(w/2+.01)),p(i+1,r*.55,out*(w/2+.01)),hub);
  }
  return this;
 }
 // A square beam between two points.
 beam(a,b,r,col,t=0){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],up=Math.abs(d[1])>Math.hypot(d[0],d[2])?[1,0,0]:[0,1,0];
  let u=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],l=Math.hypot(...u);u=u.map(v=>v/l*r);
  let v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];l=Math.hypot(...v);v=v.map(n=>n/l*r);
  const ring=o=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[o[0]+u[0]*i+v[0]*j,o[1]+u[1]*i+v[1]*j,o[2]+u[2]*i+v[2]*j]),p=ring(a),q=ring(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(p[i],p[j],q[j],q[i],col,t);}
  this.quad(q[0],q[1],q[2],q[3],col,t);this.quad(p[0],p[1],p[2],p[3],col,t);return this;
 }
 build(){
  this.count=this.d.length/STRIDE;this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  this.vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.STATIC_DRAW);this.d=null;
  attribs([[0,3,0],[1,3,3],[2,4,6],[3,2,10]],STRIDE,0);
  this.ibo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.ibo);
  attribs([[4,4,0],[5,3,4],[6,4,7],[7,4,11]],ISTRIDE,1);
  gl.bindVertexArray(null);return this;
 }
 clear(){this.n=0;}
 // One instance: position, yaw, scale, colour, material (0 lit, 1 facade, 2 glowing, -1 glossy), four animation values.
 add(x,y,z,yaw=0,sx=1,sy=1,sz=1,col=WHITE,mat=0,a0=0,a1=0,a2=0,a3=0){
  if((this.n+1)*ISTRIDE>this.inst.length){const g=new Float32Array(this.inst.length*2);g.set(this.inst);this.inst=g;}
  const d=this.inst,o=this.n++*ISTRIDE;d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=yaw;d[o+4]=sx;d[o+5]=sy;d[o+6]=sz;d[o+7]=col[0];d[o+8]=col[1];d[o+9]=col[2];d[o+10]=mat;d[o+11]=a0;d[o+12]=a1;d[o+13]=a2;d[o+14]=a3;
 }
 upload(){if(!this.n&&!this.sent)return;this.sent=this.n;gl.bindBuffer(gl.ARRAY_BUFFER,this.ibo);gl.bufferData(gl.ARRAY_BUFFER,this.inst.subarray(0,this.n*ISTRIDE),gl.DYNAMIC_DRAW);} // nothing to send for a mesh that is not in use
 draw(){if(!this.n)return;gl.bindVertexArray(this.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,this.count,this.n);}
}
const WHITE=[1,1,1];
function attribs(list,stride,divisor){
 for(const [loc,size,offset] of list){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(loc,divisor);}
}
// Triangles rebuilt every frame (the bird, the hawk, the spray ribbon). Instance attributes stay at their constants.
// mat is the material for the whole batch: 0 matt, -1 wet and glossy.
function triBatch(mat=0){
 const b={data:new Float32Array(STRIDE*3*2048),n:0,vao:gl.createVertexArray(),vbo:gl.createBuffer(),
  // A triangle with its own normal and colour at every corner, for smooth shading.
  smooth(p,nrm,col,alpha){
   if((this.n+3)*STRIDE>this.data.length){const g=new Float32Array(this.data.length*2);g.set(this.data);this.data=g;}
   const d=this.data; // written in place: no temporary arrays, so less work for the garbage collector
   for(let k=0;k<3;k++){const a=p[k],n=nrm[k],c=col[k],o=this.n++*STRIDE;d[o]=a[0];d[o+1]=a[1];d[o+2]=a[2];d[o+3]=n[0];d[o+4]=n[1];d[o+5]=n[2];d[o+6]=c[0];d[o+7]=c[1];d[o+8]=c[2];d[o+9]=0;d[o+10]=0;d[o+11]=alpha?alpha[k]:0;}
  },
  // Makes sure there is room for n more corners, for code that writes them into data itself.
  reserve(n){if((this.n+n)*STRIDE>this.data.length){const big=new Float32Array(Math.max((this.n+n)*STRIDE,this.data.length*2));big.set(this.data.subarray(0,this.n*STRIDE));this.data=big;}},
  // One corner written straight into the batch. For the parts that are rebuilt every frame from thousands of points
  // (the bird's skin and feathers, smoke): nothing is created along the way, so the garbage collector has nothing to do.
  vert(x,y,z,nx,ny,nz,r,g,b,alpha=0){
   if((this.n+1)*STRIDE>this.data.length){const big=new Float32Array(this.data.length*2);big.set(this.data);this.data=big;}
   const d=this.data,o=this.n++*STRIDE;d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=nx;d[o+4]=ny;d[o+5]=nz;d[o+6]=r;d[o+7]=g;d[o+8]=b;d[o+9]=0;d[o+10]=0;d[o+11]=alpha;
  },
  tri(a,b,c,col){
   if((this.n+3)*STRIDE>this.data.length){const g=new Float32Array(this.data.length*2);g.set(this.data);this.data=g;}
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   const d=this.data;for(const p of [a,b,c]){const o=this.n++*STRIDE;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=nx;d[o+4]=ny;d[o+5]=nz;d[o+6]=col[0];d[o+7]=col[1];d[o+8]=col[2];d[o+9]=0;d[o+10]=0;d[o+11]=0;}
  },
  fan(pts,col){for(let i=2;i<pts.length;i++)this.tri(pts[0],pts[i-1],pts[i],col);},
  upload(){if(!this.n&&!this.sent)return;this.sent=this.n;gl.bindBuffer(gl.ARRAY_BUFFER,this.vbo);gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n*STRIDE),gl.DYNAMIC_DRAW);}, // nothing to send for a batch that is not in use
  draw(){if(!this.n)return;gl.bindVertexArray(this.vao);gl.vertexAttrib4f(4,0,0,0,0);gl.vertexAttrib3f(5,1,1,1);gl.vertexAttrib4f(6,1,1,1,this.mat??mat);gl.vertexAttrib4f(7,0,0,0,0);gl.drawArrays(gl.TRIANGLES,0,this.n);}
 };
 gl.bindVertexArray(b.vao);gl.bindBuffer(gl.ARRAY_BUFFER,b.vbo);attribs([[0,3,0],[1,3,3],[2,4,6],[3,2,10]],STRIDE,0);gl.bindVertexArray(null);
 return b;
}
// dyn is drawn normally; omen only casts a shadow (the hawk's oversized silhouette).
const attire=triBatch(3.3), cloth=triBatch(3), gloss=triBatch(-1), metal=triBatch(-2), aglow=triBatch(2), extraBatches=[attire,cloth,gloss,metal,aglow]; // what the bird wears: things with a finish (`made` in looks.js), and plain fabric, shiny things, gold, and what shines by itself (a halo, a flame)
const dyn=triBatch(), omen=triBatch(), goo=triBatch(-1), glow=triBatch(2), veil=triBatch(); // veil: see-through, like spinning rotor discs // glow: light added on top, like the searchlight
// The soft dark patches of the fastest graphics (see blob() in render.js and PATCH_VS in shaders.js): each is one square of seven numbers.
// The program is made the first time it is needed, so the other levels pay nothing.
const patches={data:new Float32Array(7*128),n:0,prog:null,vao:null,buf:null,
 add(x,y,z,yaw,rx,rz,alpha){
  if((this.n+1)*7>this.data.length){const g=new Float32Array(this.data.length*2);g.set(this.data);this.data=g;}
  const d=this.data,o=this.n++*7;d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=yaw;d[o+4]=rx;d[o+5]=rz;d[o+6]=alpha;
 },
 upload(){
  if(!this.n)return;
  if(!this.prog){
   this.prog=program(PATCH_VS,PATCH_FS);this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
   this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);attribs([[4,4,0],[5,3,4]],7,1);gl.bindVertexArray(null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n*7),gl.DYNAMIC_DRAW);
 },
 draw(){lightUniforms(this.prog);gl.bindVertexArray(this.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.n);}
};
// Fullscreen / ground quad.
const quadVao=gl.createVertexArray();gl.bindVertexArray(quadVao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);gl.bindVertexArray(null);
// ---- What each graphics level shows: Snygg, Snabb and Snabbast.
// blocks: how many blocks are drawn each way. trees: within how many blocks trees are drawn at all, and treeLod: within how many metres with
// every cluster of leaves, and with most of them (see treeMesh in props.js). lamps: street lamps, small: benches, flowers, letter boxes, bikes and other small things.
// (Far off there are only houses: twelve triangles each, so a long view costs next to nothing.) haze: how thick the air is; it always closes just before
// the last block, so nobody sees the city end. shadow: pixels each way in the shadow map, how many metres it reaches from its middle, and how far ahead of the
// camera that middle lies. far: the same for a second, coarser map that reaches as far as the eye (Snabbast does with one). open: blocks a picture whose view of the sky may be worked out.
const sights=[
 {blocks:9,trees:7,treeLod:[56,128],lamps:5,small:5,haze:1,shadow:[2048,78,50],far:[2048,310,90],open:4},
 {blocks:7,trees:5,treeLod:[0,70],lamps:4,small:3,haze:1.1,shadow:[1024,86,56],far:[1024,250,70],open:2},
 {blocks:6,trees:4,treeLod:[0,40],lamps:3,small:2,haze:1.2,shadow:[1024,155,95],far:null,open:1}];
let sight=sights[gfx];
// ---- Shadow maps. Buildings, trees and street furniture stand still, so their shadows are drawn into a map of their own
// (staticMap) only when the bird has moved a little way or something has changed. Every frame that map is copied and only the things
// that move are drawn on top of the copy (shadowMap, the one the shaders read). Snabbast stops at the first map: there the houses and trees
// throw real shadows, and what moves has a soft patch under it (see blob() in render.js).
let SHADOW=0,shadowDirty=true,shadowAt=[1e9,1e9,null],farAt=[1e9,1e9,null],blitOk=true,blitChecked=false;
const [shadowMap,staticMap,farMap]=[0,0,0].map(()=>{
 const m={tex:gl.createTexture(),fbo:gl.createFramebuffer(),size:0};gl.bindTexture(gl.TEXTURE_2D,m.tex);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 return m;
});
function shadowSizes(){ // for the level in use; a map it does without is one pixel
 SHADOW=sight.shadow[0];shadowDirty=true;
 for(const [m,n] of [[shadowMap,fastest?1:SHADOW],[staticMap,SHADOW],[farMap,sight.far?sight.far[0]:1]]){
  if(m.size===n)continue;const first=!m.size;m.size=n;gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  if(first){gl.bindFramebuffer(gl.FRAMEBUFFER,m.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,m.tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 }
}
shadowSizes();
// The plan of the city for the ground shader: what kind of block, where the river goes on from it (riverLinks), which district and which sort of park or square.
const cityTex=gl.createTexture();gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.bindTexture(gl.TEXTURE_2D,cityTex);
{const t=new Uint8Array(CITY*CITY*4);for(let n=0;n<CITY*CITY;n++)t.set([cityType[n],riverLinks[n],cityZone[n],cityLook[n]],n*4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,CITY,CITY,0,gl.RGBA,gl.UNSIGNED_BYTE,t);}
for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);
// Soft random hills, one for each of 64 x 64 steps and four points to a step, for the shaders' vnoise(). It wraps around.
const noiseTex=gl.createTexture();{
 const N=64,at=new Float32Array(N*N).map(()=>Math.random()),px=new Uint8Array(N*N*16),bend=t=>t*t*(3-2*t);
 for(let y=0,k=0;y<N*4;y++)for(let x=0;x<N*4;x++){
  const i=x>>2,j=y>>2,u=bend((x&3)/4),v=bend((y&3)/4),a=j*N,b=(j+1)%N*N,c=(i+1)%N;
  px[k++]=255*mix(mix(at[a+i],at[a+c],u),mix(at[b+i],at[b+c],u),v);
 }
 gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,N*4,N*4,0,gl.RED,gl.UNSIGNED_BYTE,px);gl.generateMipmap(gl.TEXTURE_2D);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);
}
// How much of the sky each place sees (openSky() in city.js): a texture of sixteen by sixteen blocks that wraps around, so a block that comes
// closer takes the place of one that was left behind. The nearest come first, a few for each picture. bounceTex is a table of the same kind for Snygg: what the
// sunlit walls and streets throw back into the shade (sunBounce() in city.js). It depends on where the sun is, so a new flight fills it in again.
const [openTex,bounceTex]=[215,0].map(v=>{
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,OPEN*16,OPEN*16,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(OPEN*OPEN*1024).fill(v));
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 return t;
});
const openHas=new Array(256).fill(''),bounceHas=new Array(256).fill('');let openLeft=[],openFrom='';
function updateOpen(){
 const ix=Math.round(bird.x/tile),iz=Math.round(bird.z/tile),from=ix+','+iz+','+gfx+sky.name,glows=gfx<1,at=(i,j)=>(i&15)+(j&15)*16;
 if(from!==openFrom){
  openFrom=from;openLeft=[];const n=Math.min(8,sight.blocks);
  for(let i=ix-n;i<ix+n;i++)for(let j=iz-n;j<iz+n;j++)if(openHas[at(i,j)]!==i+','+j||glows&&bounceHas[at(i,j)]!==i+','+j+sky.name)openLeft.push([i,j,(i+.5-ix)**2+(j+.5-iz)**2]);
  openLeft.sort((a,b)=>b[2]-a[2]);
 }
 for(let k=0;openLeft.length&&(k<sight.open||openLeft.at(-1)[2]<5);k++){ // what is right here is never left for later
  const [i,j]=openLeft.pop(),q=at(i,j),key=i+','+j,put=(t,px)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,(i&15)*OPEN,(j&15)*OPEN,OPEN,OPEN,gl.RGBA,gl.UNSIGNED_BYTE,px);};
  if(openHas[q]!==key){openHas[q]=key;put(openTex,openSky(i,j));}
  if(glows&&bounceHas[q]!==key+sky.name){bounceHas[q]=key+sky.name;put(bounceTex,sunBounce(i,j,sky.dir));}
 }
}
// ---- Times of day. Each flight gets the next one, and each has a mood of its own.
// dir: towards the sun. sun, sky, ground: the light from each. fog: the colour of the air away from the sun and fogSun towards it, zenith: the sky straight up.
// haze: how thick the air is, for each colour (at 1/haze metres half of what is there is gone). glow: how brightly the windows are lit. soft: how wide the sun is, in
// metres of soft shadow edge for every metre up to what throws the shadow. clouds: how much of the sky they fill and how dark the shadows are that they send over
// the city. wet (0 when left out, up to 1): how wet the streets are after rain.
const skies=[
 {name:'kvällssol',dir:[-.56,.45,.66],sun:[5.4,3.3,1.5],sky:[.30,.43,.78],ground:[.25,.19,.14],fog:[.30,.42,.68],fogSun:[1.45,.63,.20],zenith:[.03,.13,.48],haze:[.0028,.0033,.0041],glow:1,soft:.012,disc:7,clouds:[.42,.4]},
 {name:'middag',dir:[.42,.86,.46],sun:[4.7,4.35,3.7],sky:[.30,.46,.88],ground:[.27,.25,.21],fog:[.36,.60,1.0],fogSun:[.66,.84,1.04],zenith:[.018,.09,.46],haze:[.0017,.0022,.0030],glow:.15,soft:.010,disc:9,clouds:[.5,.5]},
 {name:'morgon',dir:[.68,.45,-.55],sun:[2.8,2.35,1.75],sky:[.41,.53,.75],ground:[.25,.26,.28],fog:[.50,.62,.76],fogSun:[1.15,1.0,.80],zenith:[.24,.40,.70],haze:[.0053,.0058,.0066],low:.05,glow:.7,soft:.025,disc:.9,clouds:[0,0]},
 {name:'skymning',dir:[-.7,.38,-.5],sun:[3.0,1.15,.46],sky:[.23,.31,.68],ground:[.14,.13,.18],fog:[.20,.24,.50],fogSun:[1.4,.50,.19],zenith:[.022,.05,.24],haze:[.0029,.0032,.0038],glow:2.6,soft:.02,disc:6,clouds:[.35,.2]},
];
for(const s of skies){const l=Math.hypot(...s.dir);s.dir=s.dir.map(v=>v/l);}
let sky=skies[0],fogBoost=1; // fogBoost thickens the haze, for the wardrobe, where the city is only a backdrop
const spot={on:0,pos:[0,0,0],dir:[0,-1,0]}; // the helicopter's searchlight, set each frame
function setSky(n){sky=skies[n%skies.length];}
const lightM=new Float32Array(16), farM=new Float32Array(16), viewM=new Float32Array(16), lightFit=new Float32Array(4), farFit=new Float32Array(4);
const SHADOW_STEP=32, FAR_STEP=64; // the middle of the near map is moved in steps of 32 m, that of the far one in steps of 64
// The city as the sun sees it, R metres to each side of a point. The ground lies at a slant to the sun, so along the shadows less is enough: S, with room for
// the highest roofs. That is where the sharpness comes from. fit: how much of the map one metre is, across, along and in depth (uFit in shaders.js).
function lightMatrix(M,cx,cy,cz,R,D,size,fit){
 const L=sky.dir,rl=Math.hypot(L[2],L[0]),r=[L[2]/rl,0,-L[0]/rl],S=Math.min(R,R*L[1]+27*rl);
 const u=[L[1]*r[2]-L[2]*r[1],L[2]*r[0]-L[0]*r[2],L[0]*r[1]-L[1]*r[0]];
 const snap=(v,R)=>{const texel=2*R/size;return Math.round((cx*v[0]+cy*v[1]+cz*v[2])/texel)*texel;};
 const sr=snap(r,R),su=snap(u,S),sl=cx*L[0]+cy*L[1]+cz*L[2];
 M.set([r[0]/R,u[0]/S,-L[0]/D,0, r[1]/R,u[1]/S,-L[1]/D,0, r[2]/R,u[2]/S,-L[2]/D,0, -sr/R,-su/S,sl/D,1]);
 fit[0]=.5/R;fit[1]=.5/S;fit[2]=.5/D;
}
// Whether a ball of radius r round a point can throw a shadow into the map that M draws: a shadow keeps its place in the map all the way down.
function throwsInto(M,x,y,z,r){
 return Math.abs(M[0]*x+M[4]*y+M[8]*z+M[12])<1+r*Math.hypot(M[0],M[4],M[8])&&Math.abs(M[1]*x+M[5]*y+M[9]*z+M[13])<1+r*Math.hypot(M[1],M[5],M[9]);
}
// View-projection that matches the 2D helpers cameraPoint() and screen() exactly.
function viewMatrix(){
 const {x,y,z,s,c,cp,sp}=camera,kx=2*scale/width,ky=2*scale/height,near=camera.near||.4,far=2600,A=(far+near)/(far-near),B=-2*far*near/(far-near);
 const cr=camera.cr??1,sr=camera.sr??0,R=[c*cr+sp*s*sr,cp*sr,-s*cr+sp*c*sr],U=[sp*s*cr-c*sr,cp*cr,sp*c*cr+s*sr]; // right and up, turned by the roll
 const f=[cp*s,-sp,cp*c],rows=[[kx*R[0],kx*R[1],kx*R[2],0],[ky*U[0]+.14*f[0],ky*U[1]+.14*f[1],ky*U[2]+.14*f[2],0],[A*f[0],A*f[1],A*f[2],B],[f[0],f[1],f[2],0]];
 for(let r=0;r<4;r++){const [a,b,d,k]=rows[r];viewM[r]=a;viewM[4+r]=b;viewM[8+r]=d;viewM[12+r]=k-(a*x+b*y+d*z);}
}
function lightUniforms(prog){
 const u=prog.u,end=(sight.blocks*tile-tile/2-8)/fogBoost;gl.useProgram(prog.p);
 const set3=(at,v)=>{if(at)gl.uniform3fv(at,v);},set1=(at,v)=>{if(at)gl.uniform1f(at,v);},tex=(at,n)=>{if(at)gl.uniform1i(at,n);};
 set3(u.uSun,sky.dir);set3(u.uSunCol,sky.sun);set3(u.uSkyCol,sky.sky);set3(u.uGroundCol,sky.ground);set3(u.uFogSun,sky.fogSun);set3(u.uZenith,sky.zenith);
 set3(u.uFogCol,fastest?sky.fog.map((v,k)=>mix(v,sky.fogSun[k],.35)):sky.fog); // (Snabbast has one colour of air all round)
 if(u.uEye)gl.uniform3f(u.uEye,camera.x,camera.y,camera.z);if(u.uHaze)gl.uniform2f(u.uHaze,1/end/end,sky.low||0);if(u.uAir){const k=(sight.haze*fogBoost)**2,h=sky.haze;gl.uniform3f(u.uAir,h[0]*h[0]*k,h[1]*h[1]*k,h[2]*h[2]*k);}
 if(u.uSpot){set1(u.uSpot,spot.on);set3(u.uSpotPos,spot.pos);set3(u.uSpotDir,spot.dir);}
 set1(u.uGlow,sky.glow);set1(u.uWet,sky.wet||0);set1(u.uTexel,1/SHADOW);set1(u.uTime,performance.now()/1000);
 if(u.uFit){lightFit[3]=sky.soft;farFit[3]=1/farMap.size;gl.uniform4fv(u.uFit,lightFit);gl.uniform4fv(u.uFitFar,farFit);}
 if(u.uClouds)gl.uniform2f(u.uClouds,sky.disc,sky.clouds[1]);
 if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,viewM);if(u.uLight)gl.uniformMatrix4fv(u.uLight,false,lightM);if(u.uLightFar)gl.uniformMatrix4fv(u.uLightFar,false,farM);
 tex(u.uShadow,0);tex(u.uCity,1);tex(u.uOpen,2);tex(u.uShadowFar,3);tex(u.uNoise,4);tex(u.uDepth,5);tex(u.uBounce,6);tex(u.uDome,7);
}
// The clouds of each sky as a picture of its whole dome (CLOUD_FS in shaders.js), made when the sky is first used and then kept.
let cloudMap=null;const domes=new Map();
function dome(){
 let t=domes.get(sky);if(t)return t;
 const picture=(n,wrap,prog,set)=>{
  const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,n,n);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.useProgram(prog.p);set(prog.u);gl.bindVertexArray(quadVao);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteProgram(prog.p);return t;
 };
 gl.activeTexture(gl.TEXTURE0);
 cloudMap||=picture(1024,gl.REPEAT,program(SKY_VS,CLOUDMAP_FS,0),u=>{gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.uniform1i(u.uNoise,0);});
 const [x,y,z]=sky.dir,low=sky.under||y,l=Math.hypot(x,low,z);
 t=picture(gfx?512:768,gl.CLAMP_TO_EDGE,program(SKY_VS,CLOUD_FS.replace(/STEPS/g,gfx?'24':'40'),0),u=>{gl.bindTexture(gl.TEXTURE_2D,cloudMap);gl.uniform1i(u.uMap,0);gl.uniform3f(u.uTo,x/l,low/l,z/l);gl.uniform1f(u.uCover,.78-.42*sky.clouds[0]);});
 domes.set(sky,t);return t;
}
// The same map read as plain depths, on a place of its own: how far up it is to what is in the way (see shadow() in shaders.js).
const plainDepth=gl.createSampler();for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.NONE]])gl.samplerParameteri(plainDepth,k,v);
gl.bindSampler(5,plainDepth);
// The shadows of everything that stands still. drawStatics(M) must upload and draw the static meshes that can throw a shadow into the map of M.
// The maps lie ahead of the camera, where the eye is. Their middle moves in whole steps, and only when it has come well out of place (a couple of seconds
// apart in flight), or when the sun has changed or shadowDirty is set.
function staticShadow(drawStatics){
 const at=(old,step,ahead)=>{const x=camera.x+camera.s*camera.cp*ahead,z=camera.z+camera.c*camera.cp*ahead;
  return !shadowDirty&&sky===old[2]&&Math.max(Math.abs(x-old[0]),Math.abs(z-old[1]))<step*.62?null:[Math.round(x/step)*step,Math.round(z/step)*step,sky];};
 const into=(m,M)=>{
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindFramebuffer(gl.FRAMEBUFFER,m.fbo);gl.viewport(0,0,m.size,m.size);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(progDepth.p);gl.uniformMatrix4fv(progDepth.u.uVP,false,M);drawStatics(M);
 };
 const near=at(shadowAt,SHADOW_STEP,sight.shadow[2]),far=sight.far?at(farAt,FAR_STEP,sight.far[2]):null;
 if(near||!blitOk){shadowAt=near||shadowAt;lightMatrix(lightM,shadowAt[0],14,shadowAt[1],sight.shadow[1],fastest?360:260,SHADOW,lightFit);into(blitOk||fastest?staticMap:shadowMap,lightM);}
 if(far&&(!near||shadowDirty)){farAt=far;lightMatrix(farM,far[0],14,far[1],sight.far[1],620,farMap.size,farFit);into(farMap,farM);} // never both in the same picture, unless everything is new
 shadowDirty=false;
}
// Draws one frame. casters are the moving things that throw shadows, scene everything solid, decals the flat stains.
// ---- The rehearsal. A card does not finish a program until something is first drawn with it, blending and all, and on a phone or a school computer that can take
// half a second: the flight used to freeze at its first hit. So whatever would turn up for the first time in the middle of a flight is drawn once while the menu is
// up, one thing a picture, fifty metres under the street. What is left when the flight begins, or after a change of level in the air, is done at once.
// Each is the program it needs, how it is drawn, and what it has to wait for. Something new with a program or a blending of its own belongs here too.
const rehearsed={},rehearsals=[
 [()=>warmGoo(gfx)[1],at=>gooTrial(1,at)],[()=>warmGoo(gfx)[2],at=>gooTrial(2,at)], // a drop, and goo on somebody
 [()=>progMesh,at=>seeThrough(veil,gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,at)],[()=>progMesh,at=>seeThrough(glow,gl.ONE,gl.ONE,at)], // smoke and mist, flames
 [()=>quills.prog,at=>quills.trial(at)],[()=>netting.prog,at=>netting.trial(at)],[()=>warmth.warm(gfx),at=>warmth.draw(at)],...[0,1,2].map(k=>[()=>airflow.warm(gfx)[k],()=>airflow.trial(k)]),[()=>ringArt.warm(gfx),at=>ringArt.draw(at)], // feathers, and the air at speed
 [()=>warmGoo(gfx)[0],at=>gooTrial(0,at),()=>splatDone>15],[()=>posterProgram(gfx),at=>posterTrial(at),()=>signsPainted]]; // a stain and a sign, once their pictures are there
function seeThrough(batch,from,to,[x,y,z]){
 if(batch.n)return;batch.tri([x,y,z],[x+1,y,z],[x,y+1,z],WHITE);batch.upload();lightUniforms(progMesh);
 gl.enable(gl.BLEND);gl.blendFunc(from,to);batch.draw();gl.disable(gl.BLEND);batch.n=0;
}
let menuPictures=0;
function rehearse(){
 const level=gfx+(ultra?'+':''),menu=state==='menu',at=[camera.x+camera.s*9,-50,camera.z+camera.c*9];let k=rehearsed[level]||0;
 if(k>=rehearsals.length||menu&&++menuPictures<4)return; // (the menu itself comes first)
 for(;k<rehearsals.length;k++){
  const [prog,draw,ready]=rehearsals[k],p=prog();if(menu&&ready&&!ready())break;
  if(p){if(menu&&onTheSide&&!gl.getProgramParameter(p.p,onTheSide.COMPLETION_STATUS_KHR))break;draw(at);} // (not ready yet: the menu does not wait for it)
  if(menu){k++;break;}
 }
 rehearsed[level]=k;gl.useProgram(progMesh.p);
}
function drawFrame(casters,scene,decals){
 const clouds=dome();
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
 viewMatrix();
 if(!fastest){
  if(blitOk){ // start from the stored shadows of everything that stands still
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,staticMap.fbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,shadowMap.fbo);
   gl.blitFramebuffer(0,0,SHADOW,SHADOW,0,0,SHADOW,SHADOW,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
   // If this device cannot copy a depth map, the statics are simply drawn every frame instead (see staticShadow).
   if(!blitChecked){blitChecked=true;if(gl.getError()!==gl.NO_ERROR){blitOk=false;shadowDirty=true;}}
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowMap.fbo);gl.viewport(0,0,SHADOW,SHADOW);
  gl.useProgram(progDepth.p);gl.uniformMatrix4fv(progDepth.u.uVP,false,lightM);
  for(const m of casters)m.draw();
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,ultra?post.open():null);gl.viewport(0,0,glCanvas.width,glCanvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); // (Ultra draws into a picture of its own first)
 for(const [n,t] of [(fastest?staticMap:shadowMap).tex,cityTex,openTex,farMap.tex,noiseTex,shadowMap.tex,bounceTex,clouds].entries()){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);}
 gl.activeTexture(gl.TEXTURE0);
 // Solid things first, nearest first where it matters, so that the ground and the sky behind them are never
 // shaded only to be painted over: their shaders are the most expensive ones, and this way they only run where they show.
 lightUniforms(progMesh);
 for(const m of scene){
  // Buildings hide their inside faces, so a camera that ends up inside one sees straight through it.
  if(m.cull){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);m.draw();gl.disable(gl.CULL_FACE);}else m.draw();
 }
 drawTrees();drawPosters(); // (fest.js)
 // Ground, and the water that is seen only through the hole of the canal.
 gl.bindVertexArray(quadVao);
 lightUniforms(progGround);bindGround();gl.uniform4f(progGround.u.uCentre,camera.x,0,camera.z,0);
 gl.drawArrays(gl.TRIANGLES,0,6);drawDecks(progGround.u.uCentre);gl.bindVertexArray(quadVao); // (the roads of the bridges: places.js)
 lightUniforms(progWater);gl.uniform3f(progWater.u.uCentre,camera.x,0,camera.z);gl.drawArrays(gl.TRIANGLES,0,6);
 // Sky last, at the far end of the depth range: only where nothing else has been drawn.
 gl.depthFunc(gl.LEQUAL);gl.depthMask(false);lightUniforms(progSky);
 const {s,c,cp,sp}=camera,u=progSky.u;
 const cr=camera.cr??1,sr=camera.sr??0;gl.uniform3f(u.uR,c*cr+sp*s*sr,cp*sr,-s*cr+sp*c*sr);gl.uniform3f(u.uU,sp*s*cr-c*sr,cp*cr,sp*c*cr+s*sr);gl.uniform3f(u.uF,cp*s,-sp,cp*c);
 gl.uniform2f(u.uK,width/(2*scale),height/(2*scale));
 gl.drawArrays(gl.TRIANGLES,0,6);gl.depthFunc(gl.LESS);
 // Flat decals: pulled towards the camera, and not written to the depth buffer so they can overlap in order.
 lightUniforms(progMesh);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);
 for(const m of decals)m.draw();
 // See-through things (smoke, and the soft shadow patches of the fastest graphics) share the decals' pull towards the camera:
 // the ground is one huge quad, and what lies a few centimetres above it would otherwise flicker or vanish.
 if(patches.n){gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);patches.draw();gl.disable(gl.BLEND);gl.useProgram(progMesh.p);}
 if(veil.n){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);veil.draw();gl.disable(gl.BLEND);}
 gl.disable(gl.POLYGON_OFFSET_FILL);
 warmth.draw(); // rising air, see thermals.js
 ringArt.draw(); // the ring course, see rings.js
 netting.draw(); // the nets, see net.js
 quills.draw(); // loose feathers, see feathers.js
 if(glow.n){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);glow.draw();gl.disable(gl.BLEND);}
 airflow.draw(); // the air at speed, see wind.js
 rehearse();
 gl.depthMask(true);gl.bindVertexArray(null);
 if(ultra)post.develop();
}
