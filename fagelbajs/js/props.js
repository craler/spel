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
const LOTS=[14,32,64]; // how many clusters there are in each lot
// kind 0: up close. 1: a few streets away. 2: far off. Gives the corners (v, twelve numbers each) and which three make a triangle (ix).
// A corner: place, normal, three numbers, how much light gets in there, a random number, and what it is: 0 bark, 1 a cluster (its place is the middle;
// the numbers say which corner and which lot), 2 the dark heart, 3 fallen leaves on the ground, 4 the bed of soil.
function treeMesh(kind){
 const v=[],ix=[],f=[3,2,1][kind],t=(1+Math.sqrt(5))/2,P=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
 const put=(p,n,k,a,r,what)=>v.push(p[0],p[1],p[2],n[0],n[1],n[2],k[0],k[1],k[2],a,r,what)/STRIDE-1,quad=(a,b,c,d)=>ix.push(a,b,c,a,c,d),corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const leafy=(d,sunk)=>{ // a place on the crown: how far out, normal, and how much of the light gets in there
  const l=Math.hypot(...d);d=[d[0]/l,d[1]/l,d[2]/l];const [r,lobe]=crownAt(d),p=[d[0]*r,d[1]*r,d[2]*r],q=lobe?[p[0]-lobe[0],p[1]-lobe[1],p[2]-lobe[2]]:d,ql=Math.hypot(...q);
  const deep=clamp((2.2-r)*1.15,0,1),low=clamp(.5-d[1]*.6,0,1);
  return {p:p.map(x=>x*sunk),n:[0,1,2].map(k=>q[k]/ql*.7+d[k]*.45),a:(1-.5*deep)*(1-.42*low*low)};
 };
 // The heart first: it hides the clusters on the far side.
 const seen=new Map(),heart=d=>{const l=Math.hypot(...d),key=d.reduce((s,x)=>s*400+Math.round(x/l*150)+200,0);let n=seen.get(key);if(n===undefined){const q=leafy(d,.76);seen.set(key,n=put(q.p,q.n,[0,0,0],q.a,.5,2));}return n;};
 for(const [a,b,c] of [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(q=>q.map(k=>P[k]))){
  const g=[];for(let i=0;i<=f;i++){g.push([]);for(let j=0;j<=f-i;j++)g[i].push(heart([0,1,2].map(k=>a[k]+(b[k]-a[k])*i/f+(c[k]-a[k])*j/f)));}
  for(let i=0;i<f;i++)for(let j=0;j<f-i;j++){ix.push(g[i][j],g[i][j+1],g[i+1][j]);if(i+j<f-1)ix.push(g[i+1][j],g[i][j+1],g[i+1][j+1]);}
 }
 // The clusters
 for(let lot=0;lot<3-kind;lot++)for(let n=0;n<LOTS[lot];n++){
  const y=1-2*(n+.5)/LOTS[lot],w=n*2.39996+lot*1.3,q=Math.sqrt(1-y*y),c=leafy([q*Math.cos(w),y,q*Math.sin(w)],1-.12*(lot===2?hash(n,8,5):0)),r=hash(n,lot,6);
  quad(...corners.map(([a,b])=>put(c.p,c.n,[a,b,lot],c.a,r,1)));
 }
 // Trunk and limbs, round tapering ones. It goes a little way into the ground, for trees whose crown sits high. The numbers: round it and along it, in metres.
 const limb=(a,b,r0,r1,n,h0=0)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],yaw=Math.atan2(d[0],d[2]),tilt=Math.atan2(Math.hypot(d[0],d[2]),d[1]),L=Math.hypot(...d);let was=null;
  for(let i=0;i<=n;i++){const w=i*tau/n,x=Math.cos(w),z=Math.sin(w),k=z*Math.cos(tilt),q=[x*Math.cos(yaw)+k*Math.sin(yaw),-z*Math.sin(tilt),-x*Math.sin(yaw)+k*Math.cos(yaw)];
   const at=(o,r,h)=>put([o[0]+q[0]*r,o[1]+q[1]*r,o[2]+q[2]*r],q,[i/n,h0+h,0],1,0,0),now=[at(a,r0,0),at(b,r1,L)];if(was)quad(was[0],was[1],now[1],now[0]);was=now;}};
 if(kind)limb([0,-.7,0],[0,2.9,0],.24,.15,[0,5,3][kind]);
 else{
  limb([0,-.7,0],[0,.45,0],.36,.22,7);limb([0,.45,0],[0,1.75,0],.22,.18,7,1.15);
  for(let n=0;n<5;n++){const a=n*tau/5+.4+.5*hash(n,1,9),y=1.6+.2*hash(n,2,9),R=.75+.5*hash(n,3,9);limb([.02,y,.01],[Math.cos(a)*R,y+1.5+.5*hash(n,4,9),Math.sin(a)*R],.12,.05,4,2);}
 }
 if(kind<2)for(const [type,y,r] of [[4,.03,.62],[3,.045,2.2]])quad(...corners.map(([a,b])=>put([a*r,y,-b*r],[0,1,0],[a,b,0],1,.5,type)));
 return {v,ix};
}
// Random numbers for the pictures below: always the same ones, and quick.
function dice(s){return ()=>{s=Math.imul(s,1664525)+1013904223|0;return (s>>>0)/4294967296;};}
// The leaves of the three kinds of tree and what has fallen off them: four clusters in one picture, N pixels each way. Red: how light, green: how far
// inside the edge of a leaf (half way is the edge), blue and alpha: which way the leaf leans.
function leafPicture(N){
 const W=2*N,H=N/2,px=new Uint8Array(W*W*4).fill(128),rnd=dice(7);
 for(let i=1;i<px.length;i+=4)px[i]=0;
 const half=[u=>Math.sqrt(u)*(1-u)**.75*.98,u=>Math.min(u/.32,(1-u)/.68)**.85*.36].map(f=>Float32Array.from({length:66},(_,i)=>f(Math.min(1,i/64)))); // half the width along a linden leaf and a birch leaf
 const star=Float32Array.from({length:67},(_,i)=>{const t=i/32-1,w=Math.atan2(1-Math.abs(t),-t);return .2+.36*Math.max(0,1-w*.24)*Math.abs(Math.cos(w*2.5*(w<2.6?1:.9)))**1.3*(w>2.7?.3:1);}); // how far out a maple leaf reaches in each direction (0 its tip, 64 its stalk)
 // One leaf: its stalk at x,y (in half widths of the picture from the middle), pointing towards a.
 const leaf=(tile,x,y,a,len,kind,shade,leanX,leanY)=>{
  const X=(tile&1)*N,Y=(tile>>1)*N,L=len*H,c=Math.cos(a)/L,q=Math.sin(a)/L,cx=X+H+x*H,cy=Y+H+y*H,r=[.42,.38,.5][kind]*L+3,mx=cx+c*L*L*.5,my=cy+q*L*L*.5,e=3.5/L,maple=kind===2,wide=maple?null:half[kind];
  const ex=Math.abs(c)*L*L*.5+Math.abs(q)*L*r+2,ey=Math.abs(q)*L*L*.5+Math.abs(c)*L*r+2,x0=Math.max(X+1,Math.floor(mx-ex)),x1=Math.min(X+N-2,mx+ex),y1=Math.min(Y+N-2,my+ey),lx=[128-40*q*L,128+40*q*L].map(v=>v+90*leanX),ly=[128+40*c*L,128-40*c*L].map(v=>v+90*leanY),light=255*shade;
  for(let j=Math.max(Y+1,Math.floor(my-ey));j<=y1;j++){let u=(x0-cx)*c+(j-cy)*q,v=(j-cy)*c-(x0-cx)*q,o=(x0+j*W)*4;
   for(let i=x0;i<=x1;i++,u+=c,v-=q,o+=4){
    const w=v<0?-v:v;let d;
    if(maple){const p=u-.36,g=p<0?-p:p;d=star[(1-p/(g+w+1e-6))*32+.5|0]-Math.sqrt(p*p+w*w);}
    else d=(u<0?u:u>1?1-u:wide[u*64+.5|0])-w;
    if(d<-e)continue;
    const g=Math.min(255,128+d*L*36);
    if(d<0){if(px[o+1]>=128){px[o]*=.86;continue;}if(g<px[o+1])continue;} // what lies behind it is in its shade
    const side=v>0?0:1;px[o]=Math.min(255,light*((side?.91:1.09)+(w*L<.8?.16:0)));if(g>px[o+1])px[o+1]=g;px[o+2]=lx[side];px[o+3]=ly[side];
   }}
 };
 const lean=()=>(rnd()-.5)*1.1,square=(r,a)=>r*Math.min(1.28,1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))); // (the clusters fill their squares, so that no pixels are looked up in vain)
 for(let n=0;n<112;n++){const k=n/112,a=n*2.39996+rnd()*.6,r=square(.86*Math.sqrt(1-k)*(.86+.2*rnd()),a),l=.23+.07*rnd();leaf(0,r*Math.cos(a)-.5*l*Math.cos(a),r*Math.sin(a)-.5*l*Math.sin(a),a+(rnd()-.5)*2.2,l,0,.5+.36*k+.14*rnd(),lean(),lean());}
 for(let n=0;n<17;n++){const x=(((n*7)%17)/16-.5)*1.72,top=-.9+.55*(x*x)+.24*rnd(),end=.98-.5*x*x-.3*rnd(),b=(rnd()-.5)*.35;for(let y=top,k=0;y<end;y+=.075,k++)leaf(1,x+b*(y-top)+.02*(rnd()-.5),y-.05,Math.PI/2+(k&1?1:-1)*(.35+.6*rnd()),.13+.045*rnd(),1,.52+.3*n/17+.18*rnd(),lean(),lean());}
 for(let n=0;n<62;n++){const k=n/62,a=n*2.39996+rnd()*.6,r=square(.8*Math.sqrt(1-k)*(.86+.2*rnd()),a),l=.37+.1*rnd();leaf(2,r*Math.cos(a)-.5*l*Math.cos(a),r*Math.sin(a)-.5*l*Math.sin(a),a+(rnd()-.5)*2,l,2,.5+.36*k+.14*rnd(),lean(),lean());}
 for(let n=0;n<120;n++){const r=.95*Math.sqrt(rnd())*(.4+.6*rnd()),a=n*2.39996;leaf(3,r*Math.cos(a),r*Math.sin(a),rnd()*tau,.03+.022*rnd(),n%3?0:2,.45+.55*rnd(),lean(),lean());}
 return px;
}
// The pictures of leaves and ground on the card: made the first time they are needed, and once more if the graphics are turned up. unit: where it is
// bound, big and small: its size at Snygg and at the faster levels, which also look things up in it in a cheaper way. Gives back the size it has.
const pictures=[];
function bindPicture(unit,big,small,make,wrap){
 const q=pictures[unit]||(pictures[unit]={t:gl.createTexture(),n:0,level:-1}),N=gfx?small:big;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,q.t);
 if(q.level!==gfx){
  if(q.n<N){const px=make(N),w=Math.sqrt(px.length/4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,w,0,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.generateMipmap(gl.TEXTURE_2D);q.n=N;}
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gfx?gl.LINEAR_MIPMAP_NEAREST:gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);q.level=gfx;
 }
 gl.activeTexture(gl.TEXTURE0);return q.n;
}
// What each tree is: a linden, a birch or a maple, how its crown is stretched and spread, and the colour of its leaves (in linear light). Some have begun to turn, and here
// and there stands a red maple.
const leafPaint=[[[.027,.062,.016],[.032,.07,.018],[.024,.054,.017],[.037,.07,.018]],[[.038,.076,.024],[.034,.07,.026],[.048,.074,.021]],[[.022,.053,.015],[.028,.06,.015],[.034,.062,.015],[.021,.011,.012]]];
function treeKind(size,seed){
 const k=seed*61%1,kind=size>.9?(k<.38?0:k<.68?1:2):(k<.55?0:k<.7?1:2),r=seed*977%1,p=leafPaint[kind];
 return {kind,tall:[1.06,1.17,.98][kind]+.1*(r-.5),wide:[.98,.86,1.08][kind]+.08*(seed*313%1-.5),col:p[Math.floor((seed*457%1)*p.length)]};
}
// The trees stand in meshes of their own, since they are drawn by a program of their own: one that can leave out the pixels between the leaves.
// Corners are shared between triangles here: working one out is the dear part of a tree.
const trees=[0,1,2].map(kind=>{
 const {v,ix}=treeMesh(kind),m=new Mesh();m.d=v;m.build();gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);
 m.count=ix.length;m.draw=()=>{if(!m.n)return;gl.bindVertexArray(m.vao);gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,m.n);};return m;
});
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
 const prog=M?progTreeDepth||(progTreeDepth=program(TREE_VS.replace('300 es','300 es\n#define DEPTH'),TREE_DEPTH_FS)):progTree,u=prog.u,leafSize=bindPicture(8,192,128,leafPicture,gl.CLAMP_TO_EDGE);
 if(M){gl.useProgram(prog.p);gl.uniformMatrix4fv(u.uVP,false,M);gl.uniform1i(u.uLeaf,8);gl.uniform4f(u.uFace,sky.dir[0],sky.dir[1],sky.dir[2],0);}
 else{lightUniforms(prog);gl.uniform1i(u.uLeaf,8);gl.uniform4f(u.uFace,camera.x,camera.y,camera.z,1);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);} // smooth edges on the leaves, where the picture has them
 for(let n=0;n<3;n++)if(trees[n].n){gl.uniform3f(u.uLod,sight.treeLod[0],sight.treeLod[1],M?n:leafSize/(2*scale*density));trees[n].draw();} // (the last one: in the picture, how many points of the leaf picture there are to a pixel at one metre)
 if(!M){gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.CULL_FACE);}
}
// ---- What the ground is made of, for the ground shader: one picture, N points each way, that can be laid edge to edge and is used at several sizes at once.
// Red: grains of stone. Green: how far it is to the nearest crack (0 in it, all of it from five points away). Blue: soft stains of every size. Alpha: tufts.
function groundPicture(N){
 const px=new Uint8Array(N*N*4),W=N-1,rnd=dice(11),S=N/4,low=new Float32Array(S*S);
 for(let n=4,a=.42;n<=S/2;n*=2,a*=.62){ // stains: hills on hills, worked out for every fourth point and drawn out in between
  const at=Float32Array.from({length:n*n},rnd),k=n/S,bend=Float32Array.from({length:S/n},(_,i)=>{const t=i*k;return t*t*(3-2*t);}),L=S/n;
  for(let y=0;y<S;y++){const j=y/L|0,q=bend[y%L],r0=j*n,r1=(j+1)%n*n;for(let x=0;x<S;x++){const i=x/L|0,g=bend[x%L],i1=(i+1)%n,u=at[r0+i]+(at[r0+i1]-at[r0+i])*g,v=at[r1+i]+(at[r1+i1]-at[r1+i])*g;low[y*S+x]+=a*(u+(v-u)*q);}}
 }
 let mean=0,most=0;for(const v of low)mean+=v/low.length;for(const v of low)most=Math.max(most,Math.abs(v-mean));
 for(let i=0;i<low.length;i++)low[i]=128+127*(low[i]-mean)/most;
 for(let y=0,o=0;y<N;y++){const r0=(y>>2)*S,r1=((y>>2)+1)%S*S,g=(y&3)/4;let l=low[r0]+(low[r1]-low[r0])*g;
  for(let i=0;i<S;i++){const i1=(i+1)%S,r=low[r0+i1]+(low[r1+i1]-low[r0+i1])*g,d=(r-l)/4;for(let k=0;k<4;k++,o+=4){px[o]=70+116*rnd();px[o+1]=255;px[o+2]=l+d*k;px[o+3]=70+40*rnd();}l=r;}}
 for(let n=N*N/11;n>0;n--){const x=rnd()*N|0,y=rnd()*N|0,c=40+200*rnd(),w=rnd()*2.4|0,o=(y*N+x)*4,u=(y*N+(x+1&W))*4,d=((y+1&W)*N+x)*4;px[o]=px[u]=c;if(w){px[d]=px[((y+1&W)*N+(x+1&W))*4]=c;if(w>1)px[(y*N+(x+2&W))*4]=px[((y+1&W)*N+(x+2&W))*4]=c;}} // stones among the grains
 for(let n=N*N/24;n>0;n--){ // blades and small leaves, each lying over those before it
  let x=rnd()*N+N,y=rnd()*N+N;const a=rnd()*tau,l=4+6*rnd(),c=60+190*rnd()*(.6+.4*rnd()),dx=Math.cos(a),dy=Math.sin(a);
  for(let k=0;k<l;k++){const v=c*(.55+.45*k/l);x+=dx;y+=dy;const i=x|0,j=(y&W)*N,o=(j+(i&W))*4+3;px[o]=v;px[(j+(i+1&W))*4+3]=v;px[((y+1&W)*N+(i&W))*4+3]=v*.8;}
 }
 const cracks=[];for(let n=0;n<11;n++)cracks.push([rnd()*N,rnd()*N,(rnd()<.6?0:tau/4)+(rnd()-.5)*.9,N*(.4+.6*rnd())]);
 while(cracks.length){let [x,y,a,l]=cracks.pop();const main=a;
  for(;l>0;l-=1.6){a+=(rnd()-.5)*1.1+(main-a)*.16;x+=1.6*Math.cos(a);y+=1.6*Math.sin(a);const i=Math.floor(x),j=Math.floor(y),fx=i+.5-x,fy=j+.5-y;if(l>60&&rnd()<.011)cracks.push([x,y,a+(rnd()<.5?-1:1)*(.8+.7*rnd()),l*.4]);
   for(let v=-4;v<=4;v++)for(let u=-4,r=(j+v&W)*N;u<=4;u++){const q=(u+fx)*(u+fx)+(v+fy)*(v+fy);if(q<25){const o=(r+(i+u&W))*4+1,d=Math.sqrt(q)*51;if(d<px[o])px[o]=d;}}}
 }
 return px;
}
function bindGround(){bindPicture(9,512,256,groundPicture,gl.REPEAT);gl.uniform1i(progGround.u.uGround,9);}
// ---- Street furniture. Everything here is seen from above first: slats, stripes, ribs and what lies on the tables. WHITE with a one after it takes the
// colour of the instance. Only the parasols, the stalls, the statue and the lamp posts reach higher than 1.2 m, since nothing else here can be flown into.
// plain: the model for Snabb and Snabbast, with no more triangles than what stood here before.
const iron=rgb('#23272a'),wood=rgb('#74512f'),paleWood=rgb('#92704a'),cream=rgb('#e6dfcd'),steel=rgb('#8e9498');
// A thin bar with three sides and open ends.
function bar(m,a,b,r,c){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],up=Math.abs(d[1])>Math.hypot(d[0],d[2])?[1,0,0]:[0,1,0],unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},x=unit([d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]]),y=unit([d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]]);
 const at=(o,i)=>{const u=Math.cos(i*tau/3)*r,v=Math.sin(i*tau/3)*r;return [o[0]+x[0]*u+y[0]*v,o[1]+x[1]*u+y[1]*v,o[2]+x[2]*u+y[2]*v];};for(let i=0;i<3;i++)m.quad(at(a,i),at(a,i+1),at(b,i+1),at(b,i),c);}
// A soft bump on n corners: a plant, or a heap of fruit. t: it takes the colour of the instance.
function berry(m,x,y,z,r,h,n,c,t=0,turn=0){
 const at=i=>[x+r*Math.cos(turn+i*tau/n),y,z+r*Math.sin(turn+i*tau/n)],out=i=>[.8*Math.cos(turn+i*tau/n),.6,.8*Math.sin(turn+i*tau/n)],dark=c.map(v=>v*.62);
 for(let i=0;i<n;i++){m.v(at(i+1),out(i+1),dark,t);m.v(at(i),out(i),dark,t);m.v([x,y+h,z],[0,1,0],c,t);}
}
function lampMesh(plain){ // (its head hangs where nightLights in render.js puts the glow: .85 m out, 5.22 m up)
 const m=new Mesh();if(!plain)m.tube(0,0,.5,0,.12,.09,iron,0,0,0,5,false);m.tube(0,plain?0:.5,4.98,0,plain?.08:.06,.045,iron,0,0,0,plain?3:4,false);bar(m,[0,4.94,0],[0,5.36,.2],.045,iron);bar(m,[0,5.34,.17],[0,5.4,.66],.04,iron);
 if(plain)m.box(-.15,5.24,.55,.15,5.42,1.12,rgb('#3b4145'),0,0,0,.7);else m.loft([[.52,5.3,5.42,.08,.05],[.76,5.24,5.45,.17,.1],[1.14,5.25,5.36,.12,.07]],rgb('#3b4145'));
 m.quad([-.13,5.235,.62],[.13,5.235,.62],[.1,5.235,1.08],[-.1,5.235,1.08],rgb('#fff1c0'));return m.build();
}
function benchMesh(plain){ // slats on cast legs, with a litter bin at its side
 const m=new Mesh();if(plain)m.box(-.9,.42,-.2,.9,.46,.22,paleWood).box(-.9,.58,-.31,.9,.9,-.26,wood);
 else{for(let n=0;n<3;n++)m.box(-.9,.42,-.2+n*.15,.9,.46,-.075+n*.15,n%2?paleWood:wood);for(let n=0;n<2;n++)m.box(-.9,.58+n*.18,-.29-n*.04,.9,.72+n*.18,-.25-n*.04,n?wood:paleWood);}
 for(const x of [-.78,.7]){if(!plain)m.box(x,0,-.24,x+.08,.42,.24,iron,0,0,0,.75);bar(m,[x+.04,plain?0:.4,-.2],[x+.04,.88,-.33],.03,iron);}
 m.tube(1.38,0,.8,0,.2,.22,rgb('#2d4036'),0,0,0,plain?4:7,plain);if(!plain)m.tube(1.38,.78,.85,0,.24,.21,iron,0,0,0,7);return m.build();
}
function tableMesh(plain){ // a bar table with two stools and something on it, under a parasol with eight panels that sag between their ribs
 const m=new Mesh(),at=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
 if(!plain)m.tube(0,0,.05,0,.27,.24,steel,0,0,0,6);m.tube(0,.04,.98,0,.045,.045,steel,0,0,0,3,false).tube(0,.98,1.03,0,.58,.58,rgb('#cbbfa8'),0,0,0,plain?6:10).tube(0,1.03,2.7,0,.03,.03,paleWood,0,0,0,3,false);
 for(let n=0;n<8;n++){const a=n*tau/8,b=a+tau/8,c=(a+b)/2,q=n%2?[1,1,1]:[.78,.78,.78],hem=q.map(v=>v*.88),o0=at(1.55,a,2.2),o1=at(1.55,b,2.2),low0=at(1.54,a,2.02),low1=at(1.54,b,2.02);
  if(plain)m.tri(o1,o0,[0,2.74,0],q,1);
  else{const mid=at(1.4,c,2.21),i0=at(.75,a,2.5),i1=at(.75,b,2.5);m.tri(o0,i0,mid,q,1);m.tri(mid,i0,i1,q,1);m.tri(mid,i1,o1,q,1);m.quad(i1,i0,at(.06,a,2.74),at(.06,b,2.74),q,1);}
  m.quad(o0,o1,low1,low0,hem,1);}
 if(plain)return m.build();
 m.tube(0,2.7,2.84,0,.3,.02,[.92,.92,.92],1,0,0,8,false);for(const [x,z] of [[.2,.16],[-.24,-.1],[.1,-.28]])m.tube(x,1.03,1.12,z,.045,.055,cream,0,0,0,4);
 for(const [x,z] of [[.36,-.95],[-.36,.95]]){m.tube(x,.68,.73,z,.18,.18,wood,0,0,0,6);for(let n=0;n<3;n++){const a=n*tau/3;bar(m,[x,.68,z],[x+.2*Math.cos(a),0,z+.2*Math.sin(a)],.018,iron);}}
 return m.build();
}
function stallMesh(plain){ // a market stall: a striped roof with a scalloped hem, crates of fruit on the counter and more of them beside it
 const m=new Mesh(),N=plain?6:10,W=4/N;m.box(-1.7,0,-.62,1.7,.86,.62,[.8,.8,.8],1).box(-1.8,.86,-.72,1.8,.92,.72,paleWood);
 for(const x of [-1.85,1.85])for(const z of [-1.05,1.05])bar(m,[x,0,z],[x,2.3,z],.05,wood);
 for(let n=0;n<N;n++){const x=-2+n*W,X=x+W,t=n%2,c=t?WHITE:cream,h=c.map(v=>v*.88);for(const s of [-1,1]){m.quad([x,2.66,0],[X,2.66,0],[X,2.22,s*1.35],[x,2.22,s*1.35],c,t);if(plain)continue;m.quad([x,2.22,s*1.35],[X,2.22,s*1.35],[X-.04,2.02,s*1.37],[x+.04,2.02,s*1.37],h,t);m.tri([x+.04,2.02,s*1.37],[X-.04,2.02,s*1.37],[x+.2,1.94,s*1.37],h,t);}}
 for(const x of [-2,2])m.tri([x,2.66,0],[x,2.22,1.35],[x,2.22,-1.35],cream,0);
 const fruit=['#b3281f','#d98a1c','#6f8f2c','#c9b02c','#8a2b46','#c7541e'].map(rgb),crate=(x,y,z,c,k)=>{m.box(x-.27,y,z-.2,x+.27,y+.18,z+.2,k%2?wood:paleWood);if(plain){berry(m,x,y+.18,z,.24,.1,4,c,0,tau/8);return;}
  for(let n=0;n<6;n++)berry(m,x-.17+.17*(n%3),y+.15,z-.09+.18*(n>1&&n<5?0:1),.105,.13+.03*hash(n,k,3),4,c.map(w=>w*(.8+.4*hash(k,n,4))),0,n);};
 if(plain)for(let n=0;n<3;n++)crate(-1.1+n*1.1,.92,0,fruit[n],n);
 else{for(let n=0;n<5;n++)crate(-1.36+n*.68,.92,.26,fruit[n],n);for(let n=0;n<3;n++)crate(-1+n,.92,-.36,fruit[(n+3)%6],n+6);crate(2.35,0,.3,fruit[2],12);crate(-2.4,0,-.1,fruit[1],14);}
 return m.build();
}
function statueMesh(plain){ // on a stepped plinth of granite stands somebody important, pointing at the future, with what pigeons think of it on hat and shoulders
 const m=new Mesh(),stone=rgb('#8f8a80'),pale=rgb('#a29d92'),bronze=rgb('#3f6d5e'),dark=rgb('#2f4f45'),lime=rgb('#e9e6d8'),grey=rgb('#7f8796'),n=plain?5:7;
 m.box(-1.4,0,-1.4,1.4,.17,1.4,pale).box(-1.12,.17,-1.12,1.12,.36,1.12,stone).box(-.88,.36,-.88,.88,2.16,.88,stone,0,0,0,.93).box(-.94,2.16,-.94,.94,2.32,.94,pale);
 m.tube(0,2.32,3.72,0,.4,.29,bronze,0,0,0,n,false).ball(0,3.9,0,.38,.5,.27,bronze,0,0,0,n,4).ball(0,4.62,.02,.19,.25,.21,bronze,0,0,0,n,4).tube(0,4.76,4.8,.02,.33,.33,dark,0,0,0,n).tube(0,4.8,5.06,.02,.2,.18,dark,0,0,0,n);
 m.beam([.33,4.2,.02],[.72,4.42,.42],.085,bronze).beam([.7,4.4,.4],[1.02,4.72,.8],.065,bronze).beam([-.34,4.2,0],[-.5,3.66,.1],.085,bronze);
 m.ball(.02,5.07,.04,.15,.035,.13,lime,0,0,0,5,3).ball(.03,5.19,0,.075,.08,.15,grey,0,0,0,5,3);
 if(!plain){m.box(-.42,1.05,.8,.42,1.55,.87,dark).beam([-.5,3.7,.08],[-.3,3.42,.36],.065,bronze).box(-.4,3.34,.3,-.12,3.4,.56,dark).ball(.3,4.27,.02,.13,.05,.12,lime,0,0,0,5,3).ball(.03,5.3,.11,.05,.055,.055,rgb('#4c5a63'),0,0,0,5,3);
  bar(m,[.1,5,.2],[.13,4.8,.22],.03,lime);bar(m,[.32,4.2,.14],[.34,3.9,.2],.025,lime);bar(m,[-.5,2.31,.95],[-.5,1.8,.93],.035,lime);}
 // The square's bollards, so that nobody drives in: they stand round every statue at the same distance. (The statue is turned a little, statueTurn, and they are turned back.)
 const s=Math.sin(statueTurn),c=Math.cos(statueTurn);for(let k=0;k<7;k++)for(const [u,v] of [[-10+k*3.4,-15.58],[-10+k*3.4,15.58],[-15.58,-10+k*3.4],[15.58,-10+k*3.4]]){const x=u*c-v*s,z=u*s+v*c;m.tube(x,0,.86,z,.085,.07,iron,0,0,0,plain?3:5);}
 return m.build();
}
const statueTurn=.6;
function bikesMesh(){ // four bikes in a rack, no two alike
 const m=new Mesh(),tyre=rgb('#17181a'),paint=['#1f262b','#7d2b25','#2c5a63','#b9b29f'].map(rgb),hoop=(x,z,lean)=>{for(let i=0;i<9;i++){const at=(k,r)=>{const a=k*tau/9,y=.34+r*Math.sin(a);return [x+lean*y,y,z+r*Math.cos(a)];};m.quad(at(i,.34),at(i+1,.34),at(i+1,.28),at(i,.28),tyre);}};
 for(let n=0;n<4;n++){const x=(n-1.5)*.64,l=.16*(hash(n,1,7)-.35),d=.12*(hash(n,2,7)-.5),c=paint[n],P=(y,z)=>[x+l*y,y,z+d];hoop(x,.53+d,l);hoop(x,-.53+d,l);
  for(const [a,b] of [[P(.34,-.53),P(.32,-.06)],[P(.32,-.06),P(.8,.36)],[P(.82,-.2),P(.32,-.06)],[P(.8,.36),P(.8,-.19)],[P(.92,.32),P(.34,.53)]])bar(m,a,b,.026,c);
  bar(m,[x+l*.95-.25,.94,.29+d],[x+l*.95+.25,.94,.29+d],.025,iron);m.box(x+l*.86-.07,.84,-.34+d,x+l*.86+.07,.9,-.08+d,rgb('#33241a'));if(n%3===0)m.box(x+l*.8-.17,.66,.46+d,x+l*.8+.17,.88,.74+d,paleWood);}
 bar(m,[-1.35,.06,.55],[1.35,.06,.55],.035,steel);bar(m,[-1.35,.36,.55],[1.35,.36,.55],.03,steel);return m.build();
}
function bedMesh(plain){ // a stone trough full of flowers. In a park it is sunk into the lawn, so that only the flowers and the edge show
 const m=new Mesh(),green=[[.055,.11,.028],[.075,.13,.034],[.04,.085,.028],[.09,.125,.045]];m.box(-1.5,0,-.44,1.5,.44,.44,rgb('#8f897d'));m.quad([-1.42,.445,-.36],[-1.42,.445,.36],[1.42,.445,.36],[1.42,.445,-.36],rgb('#2c2118'));
 for(let n=0;n<(plain?7:15);n++)berry(m,plain?-1.2+n*.4:-1.3+2.6*(n*.61803%1),.42,plain?.1*(n%2?1:-1):-.24+.48*hash(n,1,8),plain?.36:.22+.08*hash(n,2,8),.17+.11*hash(n,3,8),plain?4:5,green[n%4],0,n);
 for(let n=0;n<(plain?18:42);n++){const x=-1.36+2.72*(n*.75488%1),z=-.33+.66*(n*.56984%1),y=.55+.1*hash(n,4,8),r=(plain?.085:.06)+.03*hash(n,5,8),a=n,u=[r*Math.cos(a),r*.5*Math.cos(n*3),r*Math.sin(a)],v=[-r*Math.sin(a),r*.5*Math.sin(n*5),r*Math.cos(a)],k=n%7,c=k<5?[1,1,1].map(q=>q*(.75+.4*hash(n,6,8))):k<6?[.72,.68,.58]:[.68,.42,.03]; // the flowers on them
  m.quad([x+u[0]+v[0],y+u[1]+v[1],z+u[2]+v[2]],[x+u[0]-v[0],y+u[1]-v[1],z+u[2]-v[2]],[x-u[0]-v[0],y-u[1]-v[1],z-u[2]-v[2]],[x-u[0]+v[0],y-u[1]+v[1],z-u[2]+v[2]],c,k<5?1:0);}
 return m.build();
}
function kerbMesh(plain){ // what stands along a kerb: the cabinet of the electric company with stickers on it, a yellow letter box and a parking meter
 const m=new Mesh();m.box(-1.47,0,-.18,-.38,1.08,.18,rgb('#68736b')).box(-1.53,1.08,-.23,-.32,1.13,.23,rgb('#7d877f'));
 bar(m,[.35,0,0],[.35,.55,0],.045,iron);m.box(.13,.5,-.17,.57,1.08,.17,rgb('#dcaa14'));bar(m,[1.2,0,0],[1.2,.9,0],.035,steel);m.box(1.09,.86,-.07,1.31,1.16,.07,rgb('#3b4650'));if(plain)return m.build();
 m.box(-.94,.14,.18,-.92,1.04,.19,iron).box(-1.5,0,-.2,-.35,.1,.2,rgb('#55585a')).box(.1,1.08,-.2,.6,1.13,.2,rgb('#b98d10'));
 for(const [x,y,w,h,c,z] of [[-1.3,.7,.16,.12,'#c43a2c',.186],[-1.08,.55,.1,.14,'#e6dfcd',.186],[-.7,.8,.2,.1,'#2b6a8a',.186],[-.62,.42,.12,.12,'#d9b32a',.186],[.2,.92,.3,.03,'#23272a',.175],[.24,.64,.22,.16,'#2a3f74',.175],[1.13,1,.14,.1,'#a9b8a2',.075]])m.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],rgb(c));
 return m.build();
}
// Where the small things of a block stand (for packBlock in render.js). People walk 6.45 m into a block: what stands by the kerb keeps to one side of them, and
// what stands by the houses to the other. 'low' are boxes (hedges) that are only drawn nearby.
const bedPaint=['#b8323a','#d06a8c','#6a3f8f','#d8d3c4','#c9541f'].map(rgb),hedge=[.03,.056,.018];
// Round the gardens in the villa districts: clipped hedges towards the street, with a gap for the drive.
function hedges(b,put,R){
 for(const [u,v,yaw] of [[8.2,8.05,0],[8.2,33.3,0],[8.05,33.8,Math.PI/2],[33.3,33.8,Math.PI/2]])for(const k of [0,1]){if(R(340+u*3+v+k)<.22)continue;const l=10.2,o=k?15.4:0;put('low',b.x+u+(yaw?0:o),0,b.z+v-(yaw?o:0),yaw,l,.75+.5*R(350+v+k*3),.65,R(360+u+v+k)<.7?hedge:[.05,.066,.02],4,R(331+v+k));}
}
function dressStreet(b,put){
 const R=n=>hash(b.i,b.j,n),{x,z,type}=b,pick=n=>bedPaint[Math.floor(R(n)*bedPaint.length)];
 if(type===4)return;const homes=b.zone,garden=homes===ZONE.villas&&type===0,works=homes===ZONE.port&&type===0,open=type===0&&(b.mark!==undefined||homes===ZONE.slabs);
 if(garden){hedges(b,put,R);if(R(305)<.4)put('kerb',x+20.6,0,z+5.62,0);return;}
 if(works)return;
 if(!open&&R(300)<.5)put('bikes',x+(type===2?27.5:13+R(301)*3),0,z+(type===2?8.5:8.02),R(302)<.5?0:Math.PI);
 if(!open&&R(303)<.35&&type!==1)put('bikes',x+(type===2?8.5:8.02),0,z+26+R(304)*4,Math.PI/2);
 if(R(305)<.6)put('kerb',x+(R(306)<.5?20.6:27.4),0,z+5.62,0);
 if(R(307)<.5)put('kerb',x+5.62,0,z+(R(308)<.5?20.6:27.4),Math.PI/2);
 if(type===0&&R(309)<.5)put('bench',x+22+R(310)*6,0,z+7.62,Math.PI);
 if(type===1){ // a bed on the inside of the ring of gravel, on each side of the middle, and hedges towards the street
  if(!b.look||b.look===4)for(let n=0;n<4;n++){const a=n*tau/4;put('bed',x+21+Math.cos(a)*5.72,-.3,z+21+Math.sin(a)*5.72,Math.PI/2-a,1.1,1,1.15,pick(311));}
  for(const [u,v,yaw] of [[21,9.75,0],[21,32.25,0],[9.75,21,Math.PI/2],[32.25,21,Math.PI/2]])for(const k of [-1,1])if(R(320+u+v*3+k)<.8)put('low',x+u+(yaw?-.35:k*5-4),0,z+v+(yaw?k*5+4:-.35),yaw,8*.95,.72+.1*R(330+u+k),.7,hedge,4,R(331+v));
 }
 if(type===2&&b.look!==1){
  for(let n=0;n<4;n++){const a=n*tau/4+tau/8;put('bed',x+21+Math.cos(a)*8.3,0,z+21+Math.sin(a)*8.3,Math.PI/2-a,1,1,1,pick(312));}
 }
}
// ---- What the bird can fly into besides houses, trees and vehicles: the same lists that draw the small things (dressBlock in houses.js, dressStreet above, packBlock
// in render.js) are gone through once for each block, and what stands in the way is written down as boxes and posts. Only what the level draws counts: what is seen is what is hit.
// One thing: x,z its middle, s,c which way it is turned, w,d half its width and depth (d 0: it is round, w its radius), y0 to y1 how low and high it reaches,
// sag: how much lower its top is at the edge than in the middle, soft: how hard it may be struck before it is over (see touch in game.js), cloth: it throws the bird off again.
const thingKinds={ // [soft, what the ticket says]
 lamp:[1.35,'Lyktstolpen vann.'],pole:[1.35,'Parasollet vann.'],parasol:[3,'Parasollet vann.',true],table:[1.35,'Fikabordet vann.'],stall:[1.35,'Torgståndet vann.'],canopy:[3,'Torgståndet vann.',true],
 bench:[1.35,'Bänken vann.'],bin:[1.35,'Papperskorgen vann.'],bollard:[1.35,'Pollaren vann.'],bikes:[1.7,'Cyklarna vann.'],cabinet:[1.2,'Elskåpet vann.'],letters:[1.35,'Brevlådan vann.'],meter:[1.35,'P-automaten vann.'],
 bed:[2,'Blomlådan vann.'],hedge:[2.4,'Häcken vann.'],chimney:[1.1,'Skorstenen vann.'],machine:[1.2,'Fläkten vann.'],vent:[1.4,'Fläkten vann.'],aerial:[1.8,'Antennen vann.'],rail:[1.35,'Takterrassen vann.'],
 balcony:[1.25,'Balkongen vann.'],bay:[1.1,'Burspråket vann.'],awning:[3,'Markisen vann.',true],stage:[1.1,'Scenen vann.'],truss:[1.35,'Scenen vann.'],
 goal:[1.35,'Målställningen vann.'],net:[3,'Målnätet vann.',true],play:[1.35,'Klätterställningen vann.'],jump:[9,'Studsmattan vann.',true],grill:[1.35,'Grillen vann.'],flag:[1.5,'Flaggstången vann.'],dryer:[1.35,'Torkvindan vann.'],cloth:[3,'Tvätten vann.',true],truck:[1.1,'Lastbilen vann.'],fountain:[1.35,'Fontänen vann.']};
const thingCache=new WeakMap();
function thingsIn(b){
 let q=thingCache.get(b);if(q&&q.gfx===gfx)return q;
 const all=[],street=[],roof=[],reach=houseReach[gfx];
 const box=(list,kind,x,z,yaw,w,d,y0,y1,sag=0)=>{const [soft,cause,cloth]=thingKinds[kind];list.push({kind,x,z,s:Math.sin(yaw),c:Math.cos(yaw),w,d,y0,y1,sag,soft,cause,cloth:!!cloth,far:Math.hypot(w,d)});};
 // The same, u to the side of and v in front of x,z, for something that is turned.
 const at=(list,kind,x,z,yaw,u,v,...size)=>{const s=Math.sin(yaw),c=Math.cos(yaw);box(list,kind,x+u*c+v*s,z-u*s+v*c,yaw,...size);};
 for(const [x,z,n] of b.lamps){const yaw=lampYaw[n];box(street,'lamp',x,z,0,.09,0,0,5.35);at(street,'lamp',x,z,yaw,0,.62,.1,.52,5.24,5.44);}
 for(const [x,z] of b.tables){box(all,'pole',x,z,0,.05,0,1.1,2.1);box(all,'parasol',x,z,0,1.55,0,2.02,2.78,.5);box(all,'table',x,z,0,.58,0,.9,1.12);}
 for(const [x,z] of b.stalls){box(all,'canopy',x,z,0,2,1.36,2.02,2.68,.44);box(all,'stall',x,z,0,1.8,.72,0,1.12);for(const u of [-1.85,1.85])for(const v of [-1.05,1.05])box(all,'stall',x+u,z+v,0,.05,0,1.1,2.1);}
 for(const [x,z,yaw] of b.benches)bench(x,z,yaw);
 placeThings(b,(...a)=>box(street,...a),(...a)=>at(street,...a));
 function bench(x,z,yaw){at(street,'bench',x,z,yaw,0,-.04,.9,.28,.38,.9);at(street,'bin',x,z,yaw,1.38,0,.24,0,0,.85);}
 if(b.statue){const [x,z]=b.statue;for(let k=0;k<7;k++)for(const [u,v] of [[-10+k*3.4,-15.58],[-10+k*3.4,15.58],[-15.58,-10+k*3.4],[15.58,-10+k*3.4]])box(street,'bollard',x+u,z+v,0,.085,0,0,.86);}
 dressStreet(b,(list,x,y,z,yaw=0,sx=1,sy=1,sz=1)=>{
  if(list==='bench')bench(x,z,yaw);
  else if(list==='bikes'){if(!gfx)box(street,'bikes',x,z,yaw,1.35,.85,0,.92);}
  else if(list==='kerb'){at(street,'cabinet',x,z,yaw,-.92,0,.6,.22,0,1.13);at(street,'letters',x,z,yaw,.35,0,.23,.19,.5,1.13);at(street,'meter',x,z,yaw,1.2,0,.1,0,0,1.16);}
  else if(list==='bed')box(all,'bed',x,z,yaw,1.5*sx,.44*sz,0,y+.62*sy);
  else if(list==='low')at(street,'hedge',x,z,yaw,sx/2,sz/2,sx/2,sz/2,0,y+sy);
 });
 dressBlock(b,(list,x,y,z,yaw,sx,sy,sz,col,mat,seed,a1,tilt)=>{
  const wall=Math.floor(seed)%16;
  if(list==='roofs'||list==='more'){
   const high=y+sy+(tilt?sz*Math.abs(Math.sin(tilt)):0);if(sy+(high-y-sy)<.3||!(list==='roofs'?reach.roofs:reach.more))return;
   at(roof,wall===WALL.chimney?'chimney':'machine',x,z,yaw,sx/2,sz/2,sx/2,sz/2,y,high);
  }else if(list==='near'){
   if(!reach.near||sx<.2)return; // (a drainpipe lies close to its wall)
   if(wall===WALL.cloth)at(roof,'awning',x,z,yaw,sx/2,sz/2,sx/2,sz/2,y-.42,y+.06);else at(roof,'bay',x,z,yaw,sx/2,sz/2,sx/2,sz/2,y,y+sy);
  }else if(list==='balcony'){if(reach.near)at(roof,'balcony',x,z,yaw,0,.4*sz,sx/2,.42*sz,y,y+1.1*sy);}
  else if(!reach.more)return;
  else if(list==='vent')box(roof,'vent',x,z,yaw,1*sx,.5*sz,y,y+.72*sy);
  else if(list==='mast'){box(roof,'aerial',x,z,yaw,.05,0,y,y+3.3*sy);box(roof,'aerial',x,z,yaw,.6,.4,y+2.9*sy,y+3*sy);}
  else if(list==='cafe'){at(roof,'rail',x,z,yaw,0,-1.9*sz,2.6*sx,.04,y,y+1);for(const k of [-1,1])at(roof,'rail',x,z,yaw,k*2.6*sx,0,.04,1.9*sz,y,y+1);at(roof,'rail',x,z,yaw,0,0,.75*sx,.42*sz,y+.4,y+.76);at(roof,'rail',x,z,yaw,1.55*sx,.9*sz,.1,0,y,y+2.15);}
 });
 for(const list of [all,street,roof])list.top=Math.max(-9,...list.map(o=>o.y1));
 q={gfx,all,street,roof};thingCache.set(b,q);return q;
}
const lampYaw=[.8,-.8,2.4,-2.4];
// The concert's stage (propsOf in events.js): the floor, the roof, the four legs, the loudspeakers and the cloth at the back.
function stageThings(e){
 if(e.kind!=='konsert')return [];
 if(!e.things){const z=e.z-13.5,out=[],box=(kind,x,z,w,d,y0,y1)=>{const [soft,cause]=thingKinds[kind];out.push({kind,x,z,s:0,c:1,w,d,y0,y1,sag:0,soft,cause,cloth:false,far:Math.hypot(w,d)});};
  box('stage',e.x,z,5.5,2.75,0,1.2);box('stage',e.x,z,5.5,2.75,6,6.3);box('stage',e.x,z-2.7,4.5,.06,4.2,6);
  for(const s of [-5.3,5.3]){for(const v of [-2.5,2.5])box('truss',e.x+s,z+v,.13,.13,0,6);box('stage',e.x+s*1.12,z+1.8,.6,.5,0,2.6);}e.things=out;}
 return e.things;
}
// Where a ball of radius r at x,y,z touches o: which way it is pushed off and how deep it is in. null: not at all.
function thingContact(o,x,y,z,r){
 const dx=x-o.x,dz=z-o.z,far=o.far+r;if(y>o.y1+r||y<o.y0-r||dx>far||dx<-far||dz>far||dz<-far)return null;
 let u,v,U,V,edge;
 if(o.d){u=dx*o.c-dz*o.s;v=dx*o.s+dz*o.c;U=clamp(u,-o.w,o.w);V=clamp(v,-o.d,o.d);edge=o.sag?Math.min(1,Math.abs(V)/o.d):0;}
 else{u=dx;v=dz;const l=Math.hypot(u,v),k=l>o.w?o.w/l:1;U=u*k;V=v*k;edge=o.sag?Math.min(1,l/o.w):0;}
 const top=o.y1-o.sag*edge,Y=clamp(y,o.y0,top),e=u-U,f=y-Y,g=v-V,l=Math.hypot(e,f,g);
 if(l>=r)return null;
 let n;
 if(l>1e-4)n=[e/l,f/l,g/l];
 else{ // its middle is inside: out the shortest way
  const up=top-y,down=y-o.y0,su=o.d?o.w-Math.abs(u):o.w-Math.hypot(u,v),sv=o.d?o.d-Math.abs(v):99,m=Math.min(up,down,su,sv),h=Math.hypot(u,v)||1;
  n=m===up?[0,1,0]:m===down?[0,-1,0]:m===sv?[0,0,Math.sign(v)||1]:o.d?[Math.sign(u)||1,0,0]:[u/h,0,v/h];
  return {n:o.d?[n[0]*o.c+n[2]*o.s,n[1],n[2]*o.c-n[0]*o.s]:n,depth:m+r,cause:o.cause,thing:o};
 }
 return {n:o.d?[n[0]*o.c+n[2]*o.s,n[1],n[2]*o.c-n[0]*o.s]:n,depth:r-l,cause:o.cause,thing:o};
}
// The small thing that the bird is in, on its way from its last place to x,y,z: a post is thinner than the bird flies in one step.
function thingAt(x,y,z,r,x0=x,y0=y,z0=z){
 const b=block(Math.floor(x/tile),Math.floor(z/tile)),q=thingsIn(b),busy=onEventSquare(b.i,b.j),steps=Math.max(1,Math.ceil(Math.hypot(x-x0,y-y0,z-z0)/.25));
 const lists=[q.street,q.roof];if(!busy)lists.push(q.all);else for(const e of events)lists.push(stageThings(e));
 const low=Math.min(y,y0)-r;
 for(let k=1;k<=steps;k++){const t=k/steps,X=x0+(x-x0)*t,Y=y0+(y-y0)*t,Z=z0+(z-z0)*t;
  for(const list of lists)if(!(list.top<low))for(const o of list){const hit=thingContact(o,X,Y,Z,r);if(hit)return hit;}}
 return null;
}
