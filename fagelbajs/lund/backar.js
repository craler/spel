'use strict';
// ---- The hills of Lund. The game goes on working things out as if the town were flat: the ground is at height 0 wherever you are, and a roof is so many metres above it. Only when
// something is drawn is it lifted by as much as the ground really rises there, on the graphics card and in one place for everything (hilly() below). So nothing that hits,
// drives or walks has to know about it. What the bird notices is in lund/backvy.js.
// The height of the ground comes from the elevation model of Lantmäteriet, one point every 20 m, smoothed. Between the points it is made of flat triangles, always cut the same way,
// and the ground is drawn with those very triangles: then feet, wheels and stains stand on it everywhere.
const hills=(()=>{
 const RAISE=1.6,{x0,z0,step,w,h}=LUND.land;let at=LUND.land.at.map(v=>v*RAISE); // (the slopes of Lund are long and gentle: from the air they need some help to be seen)
 const clear=[];
 for(const o of LUND.ponds){const [a,b,c,d]=o.box;if(Math.min(c-a,d-b)<14)continue; // the water in a pond lies level
  const near=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+i*step,z=z0+j*step;if(x>a-step&&x<c+step&&z>b-step&&z<d+step)near.push(j*w+i);}const m=Math.min(...near.map(k=>at[k]));clear.push([near,m]);}
 for(let turn=0;turn<2;turn++)for(const [q,n,e] of [[1,w,h],[w,h,w]]){const to=new Float32Array(at.length),r=q===1?w:1;for(let b=0;b<e;b++)for(let a=0;a<n;a++){const k=b*r+a*q;to[k]=at[k]/2+(at[a?k-q:k]+at[a<n-1?k+q:k])/4;}at=to;}
 for(const [near,m] of clear)for(const k of near)at[k]=m;
 function rise(x,z){
  let a=(x-x0)/step,b=(z-z0)/step;a=a<0?0:a>w-1.001?w-1.001:a;b=b<0?0:b>h-1.001?h-1.001:b;const i=a|0,j=b|0,k=j*w+i,p=at[k],q=at[k+w+1];a-=i;b-=j;
  if(a>b){const r=at[k+1];return p+(r-p)*a+(q-r)*b;}const r=at[k+w];return p+(r-p)*b+(q-r)*a;}
 // How far the straight line between two points comes away from the ground under it, and where along it that is. Longer things have to be cut there.
 const worst={off:0,at:.5};
 function strays(ax,az,bx,bz){
  worst.off=0;const p=(ax-x0)/step,q=(az-z0)/step,r=(bx-x0)/step,s=(bz-z0)/step,A=rise(ax,az),B=rise(bx,bz);
  for(const [f,t] of [[p,r],[q,s],[p-q,r-s]]){if(Math.floor(f)===Math.floor(t))continue;const low=Math.min(f,t),top=Math.max(f,t);
   for(let k=Math.ceil(low+1e-4);k<top-1e-4;k++){const u=(k-f)/(t-f),d=Math.abs(rise(ax+(bx-ax)*u,az+(bz-az)*u)-A-(B-A)*u);if(d>worst.off){worst.off=d;worst.at=u;}}}
  return worst;}
 // Cuts the triangles of a model that lies still until none of their edges strays by more than most(corner) metres. index: three corners each. place(c): where a corner is, as [x,z] in `spot`.
 // between(a,b,t): makes the corner that lies the share t of the way from a to b. Two triangles that share an edge are cut in the same spot, so no gap opens.
 function fit(index,place,between,most){
  const out=[],made=new Map(),A=[0,0],B=[0,0];
  const split=(a,b)=>{if(a>b)[a,b]=[b,a];const key=a*4194304+b;let c=made.get(key);if(c!==undefined)return c;place(a,A);place(b,B);c=null;
   if(Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1])>2){const q=strays(A[0],A[1],B[0],B[1]);if(q.off>most(a))c={off:q.off,at:q.at,n:-1};}made.set(key,c);return c;};
  const cut=(a,b,c,deep)=>{const e=[split(a,b),split(b,c),split(c,a)];let k=-1,off=0;for(let q=0;q<3;q++)if(e[q]&&e[q].off>off){off=e[q].off;k=q;}
   if(k<0||deep>24){out.push(a,b,c);return;}if(k===1)[a,b,c]=[b,c,a];else if(k===2)[a,b,c]=[c,a,b];const s=e[k];if(s.n<0)s.n=between(Math.min(a,b),Math.max(a,b),s.at);cut(a,s.n,c,deep+1);cut(s.n,b,c,deep+1);};
  for(let k=0;k<index.length;k+=3)cut(index[k],index[k+1],index[k+2],0);return out;}
 // ---- On the card. Every vertex shader that places something in the world ends with uVP*vec4(…,1.): that is where it is lifted, by its height over the ground under the camera, which
 // stays where it is. While shadows are drawn (any other matrix than viewM) all is flat, and so are the places where the shaders look them up.
 const P=WebGL2RenderingContext.prototype,source=P.shaderSource,find=P.getUniformLocation,send=P.uniformMatrix4fv,lifted=new Map(),UNIT=19,f=v=>v.toFixed(3);let map=null,cx=NaN,cz=NaN,ch=0;
 const HILLY=`uniform highp sampler2D uHill;uniform highp vec4 uHillAt;
vec4 hilly(vec3 p,float w){if(uHillAt.w>.5){vec2 q=clamp((p.xz-uHillAt.xy)*${(1/step).toFixed(5)},vec2(0.),vec2(${f(w-1.001)},${f(h-1.001)}));ivec2 i=ivec2(q);q-=vec2(i);
 float a=texelFetch(uHill,i,0).r,b=texelFetch(uHill,i+1,0).r,c=texelFetch(uHill,i+(q.x>q.y?ivec2(1,0):ivec2(0,1)),0).r;p.y+=a+(c-a)*max(q.x,q.y)+(b-c)*min(q.x,q.y)-uHillAt.z;}return vec4(p,w);}
`;
 P.shaderSource=function(s,src){
  if(/uVP\s*\*/.test(src)){src=src.replace(/uVP\s*\*\s*vec4\(/g,'uVP*hilly(').replace(/uVP\s*\*\s*w;/g,'uVP*hilly(w.xyz,w.w);').replace('void main(',()=>HILLY+'void main(')
   // The one huge square of ground is drawn as a net of triangles instead (lund/backvy.js), and there is no canal with water under it.
   .replace('vec3(aPos.x*1700.+uCentre.x,0.,aPos.y*1700.+uCentre.z)','(uCentre.y>.5?aPos:vec3(0.))').replace('vec3(aPos.x*1700.+uCentre.x,-3.2,aPos.y*1700.+uCentre.z)','vec3(0.)');}
  source.call(this,s,src);};
 P.getUniformLocation=function(p,name){const u=find.call(this,p,name);if(u&&name==='uVP')lifted.set(u,{at:find.call(this,p,'uHillAt'),map:find.call(this,p,'uHill'),told:false});return u;};
 P.uniformMatrix4fv=function(u,flip,m){
  send.call(this,u,flip,m);const q=lifted.get(u);if(!q||!q.at)return;
  if(!map){map=this.createTexture();this.activeTexture(this.TEXTURE0+UNIT);this.bindTexture(this.TEXTURE_2D,map);this.pixelStorei(this.UNPACK_FLIP_Y_WEBGL,false);this.texImage2D(this.TEXTURE_2D,0,this.R32F,w,h,0,this.RED,this.FLOAT,at);
   for(const [k,v] of [[this.TEXTURE_MIN_FILTER,this.NEAREST],[this.TEXTURE_MAG_FILTER,this.NEAREST],[this.TEXTURE_WRAP_S,this.CLAMP_TO_EDGE],[this.TEXTURE_WRAP_T,this.CLAMP_TO_EDGE]])this.texParameteri(this.TEXTURE_2D,k,v);this.activeTexture(this.TEXTURE0);}
  if(!q.told){q.told=true;this.uniform1i(q.map,UNIT);}
  if(m===viewM)this.uniform4f(q.at,x0,z0,here(),1);else this.uniform4f(q.at,0,0,0,0);};
 function here(){if(camera.x!==cx||camera.z!==cz)ch=rise(cx=camera.x,cz=camera.z);return ch;} // the height of the ground under the camera
 return {rise,here,fit,strays,x0,z0,step,w,h};
})();
