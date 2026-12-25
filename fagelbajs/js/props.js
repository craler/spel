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
 for(let n=0;n<74;n++){const r=.93*Math.sqrt(rnd())*(.4+.6*rnd()),a=n*2.39996;leaf(3,r*Math.cos(a),r*Math.sin(a),rnd()*tau,.05+.035*rnd(),n%3?0:2,.45+.55*rnd(),lean(),lean());}
 return px;
}
let leafTex=null,leafSize=0;
function bindLeaves(){
 gl.activeTexture(gl.TEXTURE8);const N=gfx?128:192;
 if(leafSize<N){ // made the first time it is needed, and once more if the graphics are turned up
  if(!leafTex)leafTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,leafTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N*2,N*2,0,gl.RGBA,gl.UNSIGNED_BYTE,leafPicture(N));gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);leafSize=N;
 }
 gl.bindTexture(gl.TEXTURE_2D,leafTex);gl.activeTexture(gl.TEXTURE0);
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
 const prog=M?progTreeDepth||(progTreeDepth=program(TREE_VS.replace('300 es','300 es\n#define DEPTH'),TREE_DEPTH_FS)):progTree,u=prog.u;bindLeaves();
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
let groundTex=null;
function bindGround(){
 gl.activeTexture(gl.TEXTURE9);
 if(!groundTex){const N=gfx?256:512;groundTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,groundTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,groundPicture(N));gl.generateMipmap(gl.TEXTURE_2D);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);}
 gl.bindTexture(gl.TEXTURE_2D,groundTex);gl.uniform1i(progGround.u.uGround,9);gl.activeTexture(gl.TEXTURE0);
}
