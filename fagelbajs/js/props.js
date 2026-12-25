'use strict';
// What stands on the streets and squares: the trees first, then the street furniture. render.js decides where it goes (packBlock).
// ---- Trees. A tree is a trunk that forks, a dark heart of leaves that hides what is behind it, and round that clusters of leaves: flat pictures
// (leafPicture) that turn towards the eye. They lie on the bumps (lobes) of the very ball that the hit test in game.js uses. The clusters come in three
// lots, each spread evenly over the crown: all of them up close, two lots a few streets away, one far off. With distance one lot shrinks away while the
// others grow (TREE_VS in shaders.js), so nobody sees a tree change to a simpler model.
const CROWN=[4.3,2.05]; // height of the middle and radius, for a tree of size 1
function treeRise(size,seed){return CROWN[0]*size*(.25*seed-.1);} // some trees are taller: they are raised and not stretched, so that the crown stays where the hit test has it
const crownLobes=(()=>{ // [direction and distance from the middle: x, y, z, radius]
 const out=[],spot=(n,of,k)=>{const y=1-2*(n+.5)/of,a=n*2.39996+k,r=Math.sqrt(1-y*y);return [r*Math.cos(a),y,r*Math.sin(a)];};
 for(let n=0;n<13;n++){const d=spot(n,13,.7),r=.7+.36*hash(n,1,5),far=2.3-r-(d[1]<-.55?.3:0)-.34*hash(n,2,5);out.push([d[0]*far,d[1]*far,d[2]*far,r]);}
 return out;
})();
// How far out the crown reaches in a direction, and which lobe that is.
function crownAt(d){
 let best=1.35,which=null;
 for(const l of crownLobes){const b=d[0]*l[0]+d[1]*l[1]+d[2]*l[2],c=b*b-l[0]*l[0]-l[1]*l[1]-l[2]*l[2]+l[3]*l[3];if(c>0){const t=b+Math.sqrt(c);if(t>best){best=t;which=l;}}}
 return [best,which];
}
const LOTS=[16,40,84]; // how many clusters there are in each lot
// kind 0: up close. 1: a few streets away. 2: far off. A corner: place, normal, three numbers, how much light gets in there, a random number, and what it is:
// 0 bark, 1 a cluster (its place is the middle; the numbers say which corner and which lot), 2 the dark heart, 3 fallen leaves on the ground, 4 the bed of soil.
function treeMesh(kind){
 const m=new Mesh(),f=[3,2,1][kind],t=(1+Math.sqrt(5))/2,P=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
 const leafy=(d,sunk)=>{ // a place on the crown: how far out, normal, and how much of the light gets in there
  const l=Math.hypot(...d);d=[d[0]/l,d[1]/l,d[2]/l];const [r,lobe]=crownAt(d),p=[d[0]*r,d[1]*r,d[2]*r],q=lobe?[p[0]-lobe[0],p[1]-lobe[1],p[2]-lobe[2]]:d,ql=Math.hypot(...q);
  const deep=clamp((2.2-r)*1.15,0,1),low=clamp(.5-d[1]*.6,0,1);
  return {p:p.map(v=>v*sunk),n:[0,1,2].map(k=>q[k]/ql*.7+d[k]*.45),a:(1-.5*deep)*(1-.42*low*low)};
 };
 // The clusters
 for(let lot=0;lot<3-kind;lot++)for(let n=0;n<LOTS[lot];n++){
  const y=1-2*(n+.5)/LOTS[lot],w=n*2.39996+lot*1.3,q=Math.sqrt(1-y*y),v=leafy([q*Math.cos(w),y,q*Math.sin(w)],1-.12*(lot===2?hash(n,8,5):0)),r=hash(n,lot,6);
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])m.v(v.p,v.n,[a,b,lot],v.a,r,1);
 }
 // The heart
 for(const [a,b,c] of [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(q=>q.map(k=>P[k]))){
  const g=[];for(let i=0;i<=f;i++){g.push([]);for(let j=0;j<=f-i;j++)g[i].push(leafy([0,1,2].map(k=>a[k]+(b[k]-a[k])*i/f+(c[k]-a[k])*j/f),.76));}
  const face=(...q)=>{for(const v of q)m.v(v.p,v.n,[0,0,0],v.a,.5,2);};
  for(let i=0;i<f;i++)for(let j=0;j<f-i;j++){face(g[i][j],g[i+1][j],g[i][j+1]);if(i+j<f-1)face(g[i+1][j],g[i+1][j+1],g[i][j+1]);}
 }
 // Trunk and limbs, round tapering ones. It goes a little way into the ground, for trees whose crown sits high. The numbers: round it and along it, in metres.
 const limb=(a,b,r0,r1,n,h0=0)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],yaw=Math.atan2(d[0],d[2]),tilt=Math.atan2(Math.hypot(d[0],d[2]),d[1]),L=Math.hypot(...d);
  const at=(o,r,i,h)=>{const w=i*tau/n,x=Math.cos(w),z=Math.sin(w),y=-z*Math.sin(tilt),k=z*Math.cos(tilt),q=[x*Math.cos(yaw)+k*Math.sin(yaw),y,-x*Math.sin(yaw)+k*Math.cos(yaw)];m.v([o[0]+q[0]*r,o[1]+q[1]*r,o[2]+q[2]*r],q,[i/n,h0+h,0],1,0,0);};
  for(let i=0;i<n;i++){at(a,r0,i,0);at(a,r0,i+1,0);at(b,r1,i+1,L);at(a,r0,i,0);at(b,r1,i+1,L);at(b,r1,i,L);}};
 if(kind===2)limb([0,-.7,0],[0,2.9,0],.23,.16,3);
 else{
  if(kind)limb([0,-.7,0],[0,2.9,0],.24,.15,5);
  else{
   limb([0,-.7,0],[0,.45,0],.36,.22,7);limb([0,.45,0],[0,1.75,0],.22,.18,7,1.15);
   for(let n=0;n<5;n++){const a=n*tau/5+.4+.5*hash(n,1,9),y=1.6+.2*hash(n,2,9),R=.75+.5*hash(n,3,9);limb([.02,y,.01],[Math.cos(a)*R,y+1.5+.5*hash(n,4,9),Math.sin(a)*R],.12,.05,4,2);}
  }
  for(const [type,y,r] of [[4,.03,.62],[3,.045,2.5]])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])m.v([a*r,y,b*r],[0,1,0],[a,b,0],1,.5,type);
 }
 return m.build();
}
// The leaves of the three kinds of tree and what has fallen off them: four clusters in one picture, N pixels each way. Red: how light, green: how far
// inside the edge of a leaf (half way is the edge), blue and alpha: which way the leaf leans.
function leafPicture(N){
 const W=2*N,H=N/2,px=new Uint8Array(W*W*4);let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<px.length;i+=4){px[i]=150;px[i+2]=px[i+3]=128;}
 const half=[Math.sqrt,u=>Math.min(u*3,1)].map((f,k)=>Float32Array.from({length:65},(_,i)=>{const u=i/64;return k?Math.min(u/.32,(1-u)/.68)**.85*.36:Math.sqrt(u)*(1-u)**.75*.98;})); // half the width along a linden leaf and a birch leaf
 const star=Float32Array.from({length:65},(_,i)=>{const w=i/64*Math.PI;return .2+.36*Math.max(0,1-w*.24)*Math.abs(Math.cos(w*2.5*(w<2.6?1:.9)))**1.3*(w>2.7?.3:1);}); // how far out a maple leaf reaches in each direction
 // One leaf: its stalk at x,y (in half widths of the picture from the middle), pointing towards a.
 const leaf=(tile,x,y,a,len,kind,shade,leanX,leanY)=>{
  const X=(tile&1)*N,Y=(tile>>1)*N,L=len*H,c=Math.cos(a),q=Math.sin(a),cx=X+H+x*H,cy=Y+H+y*H,mx=cx+c*L*.5,my=cy+q*L*.5,r=L*.66+4;
  for(let j=Math.max(Y+1,Math.floor(my-r));j<=Math.min(Y+N-2,my+r);j++)for(let i=Math.max(X+1,Math.floor(mx-r));i<=Math.min(X+N-2,mx+r);i++){
   const u=((i-cx)*c+(j-cy)*q)/L,v=((j-cy)*c-(i-cx)*q)/L,w=Math.abs(v);let d;
   if(kind===2){const p=u-.36;d=star[Math.round(Math.abs(Math.atan2(v,p))*20.37)]-Math.hypot(p,v);}
   else d=u<0?-Math.hypot(u,v):u>1?-Math.hypot(u-1,v):half[kind][Math.round(u*64)]-w;
   d*=L;if(d<-4)continue;
   const o=(i+j*W)*4,g=Math.min(255,Math.max(0,128+d*45)),fold=v>0?1:-1;
   if(d<0){if(px[o+1]>=128){px[o]*=.8+.05*-d;continue;}if(g<px[o+1])continue;} // what lies behind it is in its shade
   px[o]=255*shade*(1+.09*fold+(w*L<.8?.16:0)-(kind<2?.1*Math.abs(Math.sin(u*19-w*9)):0));px[o+1]=Math.max(px[o+1],g);
   px[o+2]=128+90*clamp(leanX-.45*fold*q,-1,1);px[o+3]=128+90*clamp(leanY+.45*fold*c,-1,1);
  }
 };
 const lean=()=>(rnd()-.5)*1.5;
 for(let n=0;n<92;n++){const k=n/92,r=.86*Math.sqrt(1-k)*(.86+.2*rnd()),a=n*2.39996+rnd()*.6,l=.22+.07*rnd();leaf(0,r*Math.cos(a)-.5*l*Math.cos(a),r*Math.sin(a)-.5*l*Math.sin(a),a+(rnd()-.5)*2.2,l,0,.5+.36*k+.14*rnd(),lean(),lean());}
 for(let n=0;n<17;n++){const x=(((n*7)%17)/16-.5)*1.62,top=-.86+.95*(x*x)+.24*rnd(),end=.95-.75*x*x-.3*rnd(),b=(rnd()-.5)*.35;for(let y=top,k=0;y<end;y+=.075,k++)leaf(1,x+b*(y-top)+.02*(rnd()-.5),y-.05,Math.PI/2+(k&1?1:-1)*(.35+.6*rnd()),.13+.045*rnd(),1,.52+.3*n/17+.18*rnd(),lean(),lean());}
 for(let n=0;n<50;n++){const k=n/50,r=.8*Math.sqrt(1-k)*(.86+.2*rnd()),a=n*2.39996+rnd()*.6,l=.36+.1*rnd();leaf(2,r*Math.cos(a)-.5*l*Math.cos(a),r*Math.sin(a)-.5*l*Math.sin(a),a+(rnd()-.5)*2,l,2,.5+.36*k+.14*rnd(),lean(),lean());}
 for(let n=0;n<74;n++){const r=.93*Math.sqrt(rnd())*(.4+.6*rnd()),a=n*2.39996;leaf(3,r*Math.cos(a),r*Math.sin(a),rnd()*tau,.05+.035*rnd(),n%3?0:2,.45+.55*rnd(),lean(),lean());}
 return px;
}
let leafTex=null,leafSize=0;
function bindLeaves(){
 gl.activeTexture(gl.TEXTURE8);const N=gfx?128:256;
 if(leafSize<N){ // made the first time it is needed, and once more if the graphics are turned up
  if(!leafTex)leafTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,leafTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N*2,N*2,0,gl.RGBA,gl.UNSIGNED_BYTE,leafPicture(N));gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);leafSize=N;
 }
 gl.bindTexture(gl.TEXTURE_2D,leafTex);gl.activeTexture(gl.TEXTURE0);
}
// What each tree is: a linden, a birch or a maple, how its crown is stretched and spread, and the colour of its leaves (in linear light). Some have begun to turn, and here
// and there stands a red maple.
const leafPaint=[[[.027,.062,.016],[.032,.07,.018],[.024,.054,.017],[.037,.07,.018]],[[.044,.08,.024],[.039,.074,.026],[.062,.082,.022]],[[.022,.053,.015],[.028,.06,.015],[.034,.062,.015],[.021,.011,.012]]];
function treeKind(size,seed){
 const k=seed*61%1,kind=size>.9?(k<.38?0:k<.68?1:2):(k<.55?0:k<.7?1:2),r=seed*977%1,p=leafPaint[kind];
 return {kind,tall:[1.06,1.17,.98][kind]+.1*(r-.5),wide:[.98,.86,1.08][kind]+.08*(seed*313%1-.5),col:p[Math.floor((seed*457%1)*p.length)]};
}
// The trees stand in meshes of their own, since they are drawn by a program of their own: one that can leave out the pixels between the leaves.
const trees=[treeMesh(0),treeMesh(1),treeMesh(2)];
function appendTrees(arr){ // the trees of a block, each to the model that its distance asks for
 if(!arr)return;const [near,mid]=sight.treeLod;
 for(let o=0;o<arr.length;o+=ISTRIDE){
  const s=arr[o+4],y=arr[o+1]+CROWN[0]*s,far=Math.hypot(arr[o]-camera.x,y-camera.y,arr[o+2]-camera.z);
  if(!treeShade&&!inView(arr[o],y-s,arr[o+2],4.4*s))continue;
  const m=treeShade?trees[far<mid?1:2]:trees[far<near?0:far<mid?1:2],at=m.n++*ISTRIDE;
  if(at+ISTRIDE>m.inst.length){const big=new Float32Array(m.inst.length*2);big.set(m.inst);m.inst=big;}
  for(let k=0;k<ISTRIDE;k++)m.inst[at+k]=arr[o+k];
 }
}
let treeShade=false,progTreeDepth=null; // (true while the shadows of what stands still are drawn)
function drawTrees(M){ // M: the light's view, when it is their shadows that are drawn
 if(!trees[0].n&&!trees[1].n&&!trees[2].n)return;
 const prog=M?progTreeDepth||(progTreeDepth=program(TREE_VS.replace('300 es','300 es\n#define DEPTH'),TREE_DEPTH_FS)):progTree,u=prog.u;bindLeaves();
 if(M){gl.useProgram(prog.p);gl.uniformMatrix4fv(u.uVP,false,M);gl.uniform1i(u.uLeaf,8);gl.uniform4f(u.uFace,...sky.dir,0);}
 else{lightUniforms(prog);gl.uniform1i(u.uLeaf,8);gl.uniform4f(u.uFace,camera.x,camera.y,camera.z,1);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);} // smooth edges on the leaves, where the picture has them
 for(const [n,m] of trees.entries()){if(!m.n)continue;gl.uniform3f(u.uLod,sight.treeLod[0],sight.treeLod[1],n);m.draw();}
 if(!M)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
}
