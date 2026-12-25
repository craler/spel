'use strict';
// People and vehicles: their shapes, and what each of them wears or is painted. A shape comes in three versions: 0 close by (Snygg only), 1 in the middle, 2 far
// off, and all three follow the same outlines, so that nothing jumps when one takes over from another. What throws the shadows is simpler still (carShades, shadeFigure).
// What a corner is made of goes along in it, and folk() / bodywork() in shaders.js do the rest: seams, lamps, windows, faces and folds are worked out per pixel.
// A mesh whose corners are written straight into one long list that they all share, as only one is made at a time: that takes a fifth of the time, and these are many.
const corners=new Float32Array(36*3000);
class Shape extends Mesh{
 constructor(){super();this.d=corners;this.k=0;}
 v(p,n,c,t=0,part=0,fin=0){const d=corners,k=this.k;d[k]=p[0];d[k+1]=p[1];d[k+2]=p[2];d[k+3]=n[0];d[k+4]=n[1];d[k+5]=n[2];d[k+6]=c[0];d[k+7]=c[1];d[k+8]=c[2];d[k+9]=t;d[k+10]=part;d[k+11]=fin;this.k=k+12;}
 build(){this.d=corners.subarray(0,this.k);return super.build();}
}
// A curve through points [z, value, z, value ...] that bends softly and never swings past them. The same z twice in a row makes a corner.
function curve(q){
 const n=q.length/2,flat=k=>q[2*k+2]===q[2*k],d=k=>(q[2*k+3]-q[2*k+1])/(q[2*k+2]-q[2*k]),s=[];
 for(let k=0;k<n;k++){const a=k&&!flat(k-1)?d(k-1):NaN,b=k<n-1&&!flat(k)?d(k):NaN;s.push(a!==a?b||0:b!==b?a:a*b<=0?0:2*a*b/(a+b));}
 return z=>{let k=0;while(k<n-2&&(z>q[2*k+2]||flat(k)))k++;const h=q[2*k+2]-q[2*k]||1,t=clamp((z-q[2*k])/h,0,1),u=1-t;return u*u*(1+2*t)*q[2*k+1]+t*t*(1+2*u)*q[2*k+3]+h*t*u*(u*s[k]-t*s[k+1]);};
}
// A skin over a grid of points, rows j and columns i. look(j,i) tells what a cell is made of: [colour, tint, part, finish], or nothing where there is a hole;
// the colour may be a function of the point. The shading runs smoothly over all of it, except where fold(j,i) says that the metal has an edge:
// 1 between the rows, 2 between the columns, 3 both. ring: the last column meets the first.
function hide(m,P,look,fold=()=>0,ring=false){
 const J=P.length,I=P[0].length,N=[];
 const normal=(j,i,dj,di)=>{ // as seen from the cell after the point (1) or before it (0)
  const f=fold(j,i),key=((j*I+i)*2+(f&1?dj:0))*2+(f&2?di:0);if(N[key])return N[key];
  let a=ring?(i+I-1)%I:Math.max(0,i-1),b=ring?(i+1)%I:Math.min(I-1,i+1),c=Math.max(0,j-1),d=Math.min(J-1,j+1);
  if(f&2){if(di)a=i;else b=i;}if(f&1){if(dj)c=j;else d=j;}
  let p=P[j][a],q=P[j][b];const r=P[c][i],s=P[d][i];
  if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])<.004){const o=P[j?j-1:1];p=o[a];q=o[b];} // where a row shrinks to a point
  const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=s[0]-r[0],vy=s[1]-r[1],vz=s[2]-r[2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1;
  return N[key]=[x/l,y/l,z/l];
 };
 for(let j=0;j<J-1;j++)for(let i=0;i<(ring?I:I-1);i++){
  const w=look(j,i);if(!w)continue;const k=(i+1)%I,[col,t,part,fin]=w,f=typeof col==='function',a=P[j][i],b=P[j][k],c=P[j+1][k],d=P[j+1][i];
  const na=normal(j,i,1,1),nb=normal(j,k,1,0),nc=normal(j+1,k,0,0),nd=normal(j+1,i,0,1),ca=f?col(a):col,cb=f?col(b):col,cc=f?col(c):col,cd=f?col(d):col;
  if(a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2]){m.v(a,na,ca,t,part,fin);m.v(b,nb,cb,t,part,fin);m.v(c,nc,cc,t,part,fin);}
  if(c[0]!==d[0]||c[1]!==d[1]||c[2]!==d[2]){m.v(a,na,ca,t,part,fin);m.v(c,nc,cc,t,part,fin);m.v(d,nd,cd,t,part,fin);}
 }
 return m;
}
// A round bar between two points, for limbs, rails and frames.
function rod(m,a,b,ra,rb,n,col,t=0,part=0,fin=0,cap=false){
 const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,w=d.map(v=>v/l),o=Math.abs(w[1])>.8?[1,0,0]:[0,1,0];
 let u=[w[1]*o[2]-w[2]*o[1],w[2]*o[0]-w[0]*o[2],w[0]*o[1]-w[1]*o[0]];const q=Math.hypot(...u);u=u.map(v=>v/q);const v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
 const nor=i=>[0,1,2].map(k=>u[k]*Math.cos(i/n*tau)+v[k]*Math.sin(i/n*tau)),at=(p,r,N)=>[p[0]+N[0]*r,p[1]+N[1]*r,p[2]+N[2]*r];
 for(let i=0;i<n;i++){const N=nor(i),O=nor(i+1),A=at(a,ra,N),B=at(a,ra,O),C=at(b,rb,O),D=at(b,rb,N);
  m.v(A,N,col,t,part,fin);m.v(B,O,col,t,part,fin);m.v(C,O,col,t,part,fin);m.v(A,N,col,t,part,fin);m.v(C,O,col,t,part,fin);m.v(D,N,col,t,part,fin);
  if(cap)for(const p of [b,D,C])m.v(p,w,col,t,part,fin);}
 return m;
}
// ---- Vehicles. The nose points towards +z and the right-hand side is +x. All cars are 4.1 m long, 1.84 m wide and about 1.5 m
// high: that is what the bird crashes into (carContact() in game.js).
// The finish of a corner: 1 paint with doors and lamps in it, 2 front and rear window, 3 rubber and black plastic, 4 wheel, 5 polished metal, 6 the inside,
// 7 taxi sign, 8 roof, 9 side windows, 10 the side of a bus, 11 plain paint. Painted corners (tint 1) carry two measures and a shade where others have
// their colour: for 1 how many doors along (0 in front of the first, 1 between them, 2 behind the last) and the height, moved so that all cars have their lamps
// at the same one; for 2 and 9 the place in the window.
const WHEEL=.325,ARCH=.367,AXLE=[1.28,-1.27];
// Where the windscreen starts [z,y], where it meets the roof, the highest point, where the roof ends, where the rear window ends, how high the doors
// reach, where they start and end, half the width of the roof, and how much higher than a hatchback it stands.
const carKinds={
 hatch:{c:[1.02,.945],h:[.27,1.4],top:1.468,e:[-1.58,1.39],t:[-1.93,.965],belt:.925,door:[.68,-.34,-1.12],r:.63,win:-1.52,lift:0},
 sedan:{c:[1,.93],h:[.25,1.375],top:1.435,e:[-.96,1.355],t:[-1.5,.965],belt:.91,door:[.68,-.3,-1.06],r:.62,win:-1.12,lift:0},
 estate:{c:[1.02,.935],h:[.26,1.39],top:1.45,e:[-1.76,1.375],t:[-1.985,.95],belt:.915,door:[.68,-.34,-1.12],r:.635,win:-1.74,lift:0},
 suv:{c:[1,1.04],h:[.36,1.475],top:1.54,e:[-1.68,1.455],t:[-1.96,1.04],belt:1.01,door:[.68,-.34,-1.1],r:.655,win:-1.62,lift:.06},
 van:{c:[1.42,1],h:[.84,1.49],top:1.565,e:[-1.92,1.525],t:[-2,1],belt:.965,door:[1,.02,-1.02],r:.73,win:-.05,lift:.03},
};
// The body of a car as a function of z: a row of points from the right-hand sill over the roof to the left-hand sill. cols picks the ones a version needs.
function carBody(k,open){
 const {c,h,e,t,top,belt,r,lift}=k,drop=curve([0,0,.35,.055,.62,.12,.8,.19,.92,.285,.98,.38,1,.47]),nose=z=>c[1]-drop((z-c[0])/(2.05-c[0]));
 const tail=[-2.05,.5+lift,-2.035,.66+lift,-2.012,t[1]-.13],roof=[(e[0]+h[0])*.5,top,h[0]-.2,top-.012];
 if(t[0]>-1.8)tail.push(-1.985,t[1]-.05,-1.88,t[1]-.008);
 const crown=open?curve([...tail,-1.5,.955,-.6,.93,c[0],c[1]]):curve([...tail,...t,...t,...e,...e,...roof,...h,...h,...c]);
 const T=z=>z>c[0]?nose(z):crown(z);
 const W=curve([-2.05,.5,-2.03,.66,-1.97,.785,-1.86,.848,-1.6,.888,-1.2,.91,0,.92,1.15,.912,1.5,.893,1.72,.858,1.87,.8,1.96,.712,2.02,.585,2.05,.42]);
 const B=curve([-2.05,.38,-2,.29,-1.85,.245,-1,.21,1,.21,1.85,.215,2,.235,2.05,.3]),low=z=>{ // the lower edge, cut out round the wheels
  let y=B(z)+lift;for(const a of AXLE){const d=Math.abs(z-a);if(d<=ARCH+1e-4)y=Math.max(y,WHEEL+lift*.5+Math.sqrt(Math.max(0,ARCH*ARCH-d*d)));}return y;};
 const S=z=>Math.min(belt-.012*z,T(z)-.045),zA=c[0]-.09,back=e[0]-t[0],zC=t[0]+Math.min(.07,back*.2),zE=e[0]+Math.min(.09,back*.25);
 const E=curve([zC,S(zC)+.02,zC,S(zC)+.02,zE,e[1]-.06,zE,e[1]-.06,(e[0]+h[0])*.5,top-.09,h[0]-.06,h[1]-.055,h[0]-.06,h[1]-.055,zA,S(zA)+.02]);
 const R=curve([zC,W(zC)-.1,zC,W(zC)-.1,zE,r-.035,zE,r-.035,(e[0]+h[0])*.5,r,h[0]-.06,r-.02,h[0]-.06,r-.02,zA,W(zA)-.1]);
 const side=(z,y)=>{const d=y<.55+lift?(.55+lift-y)/.33:0,u=y>.55+lift?(y-.55-lift)/.4:0;return W(z)-.03*d*d-.045*u*u;}; // the doors bulge a little
 return (z,cols,sill)=>{
  const y0=sill??low(z),ys=Math.max(S(z),y0+.02),Tz=T(z),house=!open&&z<zA&&z>zC,ws=side(z,ys),x4=ws-.05,y4=ys+.018,x5=house?R(z):x4-.1*Math.min(1,ws/.8),y5=house?E(z):mix(y4,Tz,.55);
  const p=[[side(z,y0),y0],[0,0],[0,0],[ws,ys],[x4,y4],[x5,y5],[x5-.05,Math.min(Tz-.004,y5+.024+(house?0:.004))],[x5*.55,Tz-(Tz-y5)*.2],[0,Tz],[x5-.02,mix(y5,Tz,.7)]];
  p[1][1]=mix(y0,ys,.38);p[2][1]=mix(y0,ys,.74);p[1][0]=side(z,p[1][1]);p[2][0]=side(z,p[2][1])+.006; // and have a crease along them
  const half=cols.map(i=>[p[i][0],p[i][1],z]);return [...half,...half.slice(0,cols.at(-1)===8?-1:undefined).reverse().map(([x,y])=>[-x,y,z])];
 };
}
function carMesh(kind,far){
 const m=new Shape(),open=kind==='cab',k=open?{...carKinds.sedan,c:[.62,.945]}:carKinds[kind],{c,h,e,t,door,belt,lift,win}=k,body=carBody(k,open);
 const cols=[[0,1,2,3,4,5,6,7,8],[0,3,5,6,8],[0,3,9]][far],full=2*cols.length-(cols.at(-1)===8?1:0),corner=z=>z===c[0]||!open&&(z===t[0]||z===h[0]||z===e[0]);
 // Where the rows lie: close together round the wheels and in the nose.
 let zs=[2.05,-2.05,c[0],...(open?[.42,-.98]:[t[0],h[0],e[0]]),...[[2.035,1.98,1.88,1.74,.68,-.02,-.34,-.6,-1.9,-1.985,-2.03],[1.99,1.82,-.34,-1.985],[1.87,-1.99]][far]];
 for(const a of AXLE)for(const q of [[0,.523,1.047,1.571,2.094,2.618,3.142],[0,1.047,2.094,3.142],[0,1.571,3.142]][far])zs.push(a+ARCH*Math.cos(q));
 zs=zs.sort((a,b)=>a-b).filter((z,n,q)=>corner(z)||(!n||z-q[n-1]>.02)&&!(corner(q[n+1])&&q[n+1]-z<.03));
 const P=[],at=[],put=(z,sill)=>{P.push(body(z,cols,sill));at.push(z);},rim=(z,s)=>far<1&&AXLE.some(a=>Math.abs(z-a+s*ARCH)<.001);
 for(const z of zs){if(rim(z,1))put(z,.21+lift);put(z);if(rim(z,-1))put(z,.21+lift);} // where an arch begins the lower edge goes straight up
 const dl=z=>z>door[1]?(door[0]-z)/(door[0]-door[1]):1+(door[1]-z)/(door[1]-door[2]),dy=z=>z>.3?c[1]-.945:t[1]-.965,zF=c[0]-.09;
 const paint=[p=>[dl(p[2]),p[1]-dy(p[2]),.55+.45*clamp((p[1]-lift-.2)/.4,0,1)],1,0,1],roof=[p=>[p[0]/k.r,(p[2]-e[0])/(h[0]-e[0]),1],1,0,8];
 const pane=(a,b)=>[p=>[p[0]/mix(.8,k.r-.03,clamp((p[1]-a[1])/(b[1]-a[1]),0,1)),(p[1]-a[1])/(b[1]-a[1]),1],1,0,2],front=pane(c,h),rear=pane(t,e);
 const side=[p=>[p[2]>door[1]?(zF-p[2])/(zF-door[1]):1+(door[1]-p[2]-.4*(p[1]-belt))/(door[1]-win),(p[1]-belt-.02)/(k.top-.1-belt),1],1,0,9];
 const step=[4,1,1][far],rail=[5,2,2][far],flat=[6,3,2][far];
 hide(m,P,(j,i)=>{
  const z=(at[j]+at[j+1])/2,s=Math.min(i,full-2-i);if(at[j]===at[j+1])return s?null:paint;
  if(open)return s>=rail&&z<.42&&z>-.98?null:paint;
  if(s<step||z>zF+.05||z<t[0]+.05)return s>=flat&&z>t[0]&&z<c[0]?(z>0?front:rear):paint;
  return s<rail?side:s<flat?paint:z>h[0]?front:z<e[0]?rear:roof;
 },(j,i)=>{const s=Math.min(i,full-1-i);return (s>=rail&&corner(at[j])?1:0)|(s===step||s===rail?2:0);});
 // Nose and tail are closed with a flat piece each, and a dark box keeps the light from shining through under the arches.
 for(const [row,s] of [[P[0],-1],[P.at(-1),1]]){const mid=[0,(row[0][1]+row[row.length>>1][1])/2,row[0][2]];row.forEach((a,i)=>{for(const p of [mid,a,row[(i+1)%row.length]])m.v(p,[0,0,s],paint[0](p),1,0,1);});}
 const dark=[.006,.006,.007];if(far<2)m.box(-.68,.17+lift,-1.85,.68,.69+lift,1.85,dark,0,0,3);
 for(const z of AXLE)for(const s of [-1,1])wheel(m,s,z,WHEEL+lift*.5,[16,8,5][far],far);
 if(far<2){
  for(const s of [-1,1]){const z=c[0]-.27,y=belt+.05,a=s>0?.86:-1.03,b=s>0?1.03:-.86;m.box(a,y,z-.05,b,y+.13,z+.06,[0,.3,1],1,0,11,.8);} // mirrors
  if(kind==='estate'||kind==='suv')for(const s of [-1,1]){const x=s*(k.r-.06),mid=[x,k.top-.035,(e[0]+h[0])/2];rod(m,[x,e[1]-.02,e[0]+.14],mid,.021,.021,far?3:5,[.05,.051,.053],0,0,3);rod(m,mid,[x,h[1]-.005,h[0]-.16],.021,.021,far?3:5,[.05,.051,.053],0,0,3);}
  if(kind==='estate')m.box(-.2,k.top-.02,-.12,.2,k.top+.13,.06,[.75,.5,.03],0,0,7,.82); // a taxi has a sign, on all others it shrinks away
 }
 if(open)cockpit(m,body,far);
 return m.build();
}
// A tyre with rounded shoulders and a rim that lies a little way in. Its corners carry where on the disc they are: the shader draws rim and spokes, and turns them.
function wheel(m,s,z,r,n,far,x=.88,wide=.2){
 const prof=far>1?[[x+.02,r]]:far?[[x-wide,r],[x,r*.97]]:[[x-wide,r*.95],[x-wide+.02,r],[x-.025,r],[x,r*.9],[x-.004,r*.66],[x-.03,r*.62]];
 const put=(p,i)=>{const [a,q]=prof[p],b=prof[Math.min(p+1,prof.length-1)],o=prof[Math.max(p-1,0)],dx=b[0]-o[0],dr=b[1]-o[1],l=Math.sqrt(dx*dx+dr*dr)||1,S=Math.sin(i/n*tau),C=Math.cos(i/n*tau),u=prof.length<2?0:dx/l,w=prof.length<2?1:-dr/l;
  m.v([s*a,r+q*S,z+q*C],[s*w,u*S,u*C],[q*S/r,q*C/r,0],0,0,4);};
 for(let i=0;i<n;i++){
  for(let p=0;p<prof.length-1;p++){put(p,i);put(p,i+1);put(p+1,i+1);put(p,i);put(p+1,i+1);put(p+1,i);}
  const q=prof.at(-1);m.v([s*q[0],r,z],[s,0,0],[0,0,0],0,0,4);for(const k of [i,i+1]){const S=Math.sin(k/n*tau),C=Math.cos(k/n*tau);m.v([s*q[0],r+q[1]*S,z+q[1]*C],[s,0,0],[q[1]*S/r,q[1]*C/r,0],0,0,4);}
 }
}
// The open car: a leather tub, two seats and two people in it, and a windscreen in a frame.
function cockpit(m,body,far){
 const tan=[.2,.085,.04],dark=[.02,.02,.022];
 m.box(-.7,.5,-.98,.7,.52,.42,dark,0,0,6);m.box(-.76,.5,-1,.76,.9,-.92,tan,0,0,6);m.box(-.74,.5,.34,.74,.9,.42,dark,0,0,3);
 for(const s of [-1,1]){m.box(s*.76-.03,.5,-1,s*.76+.03,.93,.42,tan,0,0,6);
  m.box(s*.36-.25,.55,-.86,s*.36+.25,1.12,-.68,tan,0,0,6,.86);m.box(s*.36-.25,.52,-.7,s*.36+.25,.68,-.2,tan,0,0,6);
  const top=s<0?[.38,.06,.05]:[.62,.6,.55],hair=s<0?[.03,.018,.01]:[.3,.17,.06],skin=[.52,.29,.19],B=far?6:9;
  if(far>1){rod(m,[s*.36,.7,-.5],[s*.36,1.14,-.5],.2,.1,4,top,0,0,6);rod(m,[s*.36,1.12,-.48],[s*.36,1.4,-.49],.1,.1,4,hair,0,0,6,true);continue;}
  rod(m,[s*.75,.93,.5],[s*.62,1.32,.2],.022,.02,4,[.25,.25,.26],0,0,5);
  m.ball(s*.36,.93,-.5,.2,.27,.13,top,0,0,6,B,4).ball(s*.36,1.27,-.47,.1,.13,.11,skin,0,0,6,B,5).ball(s*.36,1.31,-.5,.112,.115,.118,hair,0,0,6,B,4);
  if(!far)for(const q of [-1,1])rod(m,[s*.36+q*.2,1.05,-.48],[s*.36+q*.12,.9,-.05],.05,.035,6,top,0,0,6);
 }
 if(far<2)rod(m,[-.62,1.32,.2],[.62,1.32,.2],.02,.02,4,[.25,.25,.26],0,0,5);
 const a=[-.74,.94,.5],b=[.74,.94,.5],c=[.61,1.31,.2],d=[-.61,1.31,.2],n=[0,.63,.78];for(const p of [a,b,c,a,c,d])m.v(p,n,[p[0]/.75,(p[1]-.94)/.37,1],1,0,2);
}
// A box with rounded edges along its length, for lorries and what sits on roofs.
function crate(m,x,y0,y1,z0,z1,r,n,col,t,fin){
 const row=(z,q)=>{const p=[];for(const [sx,sy,a0] of [[1,-1,-1.571],[1,1,0],[-1,1,1.571],[-1,-1,3.142]])for(let i=0;i<=n;i++){const a=a0+i/n*1.571;p.push([sx*(x-r)+Math.cos(a)*(r-q),(sy>0?y1-r:y0+r)+Math.sin(a)*(r-q),z]);}return p;};
 const P=[row(z0,r*.7),row(z0+r*.3,0),row(z1-r*.3,0),row(z1,r*.7)],K=P[0].length;hide(m,P,()=>[col,t,0,fin],()=>0,true);
 for(const [q,s] of [[P[0],-1],[P[3],1]])for(let i=1;i<K-1;i++)for(const p of [q[0],q[i],q[i+1]])m.v(p,[0,0,s],typeof col==='function'?col(p):col,t,0,fin);
 return m;
}
// A small delivery lorry: a rounded cab and a box behind it, as long and as wide as the cars.
function lorryMesh(far){
 const m=new Shape(),k={c:[1.7,1.01],h:[1.16,1.5],top:1.55,e:[.62,1.51],t:[.5,.98],belt:.96,door:[1.52,.74,.1],r:.74,win:.7,lift:.03},body=carBody(k),zF=1.61;
 const cols=[[0,1,2,3,4,5,6,7,8],[0,3,5,6,8],[0,3,9]][far],full=2*cols.length-(far<2?1:0),step=[4,1,1][far],rail=[5,2,2][far],flat=[6,3,2][far];
 const at=[[.62,.895,.947,1.09,1.16,1.28,1.47,1.61,1.665,1.7,1.8,1.9,1.97,2.03,2.05],[.62,.895,1.09,1.16,1.47,1.665,1.7,1.9,2.05],[.62,1.16,1.28,1.665,1.7,2.05]][far],P=at.map(z=>body(z,cols));
 const paint=[p=>[p[2]>.74?(1.52-p[2])/.78:1+(.74-p[2])*4,p[1]-.065,.55+.45*clamp((p[1]-.23)/.4,0,1)],1,0,1],pane=[p=>[p[0]/.8,(p[1]-1.01)/.49,1],1,0,2],roof=[p=>[p[0]/.74,.5,1],1,0,11],side=[p=>[(zF-p[2])/(zF-.62)*.96,(p[1]-.98)/.47,1],1,0,9];
 hide(m,P,(j,i)=>{const z=(at[j]+at[j+1])/2,s=Math.min(i,full-2-i);if(s<step||z>zF+.03)return s>=flat&&z<1.7?pane:paint;return s<rail?side:s<flat?paint:z>1.16?pane:roof;},
  (j,i)=>{const s=Math.min(i,full-1-i);return (s>=rail&&(at[j]===1.7||at[j]===1.16)?1:0)|(s===step||s===rail?2:0);});
 {const row=P.at(-1),mid=[0,.7,2.05];row.forEach((a,i)=>{for(const p of [mid,a,row[(i+1)%row.length]])m.v(p,[0,0,1],paint[0](p),1,0,1);});}
 crate(m,.915,.5,1.62,-2.03,.6,.05,far?1:2,p=>[p[2],p[1],.7+.3*clamp((p[1]-.5)/.5,0,1)],1,12);
 const dark=[.012,.012,.013];m.box(-.6,.24,-1.98,.6,.5,1.9,dark,0,0,3).box(-.86,.34,-2.05,.86,.5,-1.96,dark,0,0,13);
 for(const z of AXLE)for(const s of [-1,1])wheel(m,s,z,.335,[16,8,5][far],far);
 if(far<2)for(const s of [-1,1])m.box(s>0?.8:-.98,1,1.42,s>0?.98:-.8,1.27,1.5,[0,.3,.2],1,0,11,.9);
 return m.build();
}
// The city bus: a long rounded box with a big windscreen, a dark band of windows, three doors to the right, and batteries and a cooler on a white roof.
function busMesh(far){
 const m=new Shape(),R=.48,ax=[3.05,-2.75],W=curve([-5.2,1.02,-5.14,1.16,-5,1.225,-4.7,1.25,4.4,1.25,4.8,1.225,5.05,1.12,5.16,.96,5.2,.8]),T=curve([-5.2,2.5,-5.15,2.68,-5,2.8,-4.7,2.84,4.5,2.84,4.85,2.79,5.05,2.68,5.15,2.5,5.2,2.3]);
 const low=z=>{let y=.33;for(const a of ax){const d=Math.abs(z-a);if(d<=.5801)y=Math.max(y,.45+Math.sqrt(Math.max(0,.58*.58-d*d)));}return y;};
 const pick=[[0,1,2,3,4,5,6],[0,2,4,6],[0,2,4]][far],P=[],at=[];
 let zs=[-5.2,-5,5.2,...[[-5.14,-4.7,-1,1.2,4.4,4.8,5.05,5.15],[-4.7,4.5,5.05],[4.8]][far]];for(const a of ax)for(const q of [[0,.6,1.05,1.571,2.09,2.54,3.142],[0,1.05,2.09,3.142],[0,1.571,3.142]][far])zs.push(a+.58*Math.cos(q));
 for(const z of zs.sort((a,b)=>a-b)){const w=W(z),t=T(z),y0=low(z),rim=far<1&&ax.some(a=>Math.abs(Math.abs(z-a)-.58)<.001),row=y=>{
   const p=[[w-.02,y],[w,Math.max(1.12,y)],[w,t-.3],[w-.05,t-.12],[w-.2,t-.025],[w*.5,t],[0,t+.005]],h=pick.map(i=>p[i]);return [...h,...h.slice(0,pick.at(-1)===6?-1:undefined).reverse().map(([x,q])=>[-x,q])].map(([x,q])=>[x,q,z]);};
  if(rim&&ax.some(a=>z-a>0&&z-a<.6)){P.push(row(y0));at.push(z);P.push(row(.33));at.push(z);}else if(rim){P.push(row(.33));at.push(z);P.push(row(y0));at.push(z);}else{P.push(row(y0));at.push(z);}}
 const full=P[0].length,wall=pick.indexOf(4),side=[p=>[p[2],p[1],.7+.3*clamp((p[1]-.33)/.8,0,1)],1,0,10],roof=[p=>[p[2],p[1],1],1,0,14],end=[p=>[p[2],p[1],1],1,0,15];
 hide(m,P,(j,i)=>{const s=Math.min(i,full-2-i),z=(at[j]+at[j+1])/2;if(at[j]===at[j+1]&&s)return null;return z>4.8||z<-5?end:s<wall?side:roof;});
 for(const [row,s] of [[P[0],-1],[P.at(-1),1]]){const mid=[0,1.4,row[0][2]];row.forEach((a,i)=>{for(const p of [mid,a,row[(i+1)%row.length]])m.v(p,[0,0,s],end[0](p),1,0,15);});}
 const pale=[.42,.43,.44];
 crate(m,.86,2.8,3,-4.6,-2.75,.05,1,pale,0,16);crate(m,.86,2.8,2.99,-.75,1.35,.05,1,[.5,.5,.5],0,16);if(far<2){crate(m,.7,2.8,2.95,2.85,4,.05,1,pale,0,16);m.box(-.4,2.82,1.75,.4,2.9,2.45,[.3,.31,.33],0,0,16,.92);}
 m.box(-.95,.3,-4.9,.95,1,4.7,[.006,.006,.007],0,0,3);
 for(const z of ax)for(const s of [-1,1])wheel(m,s,z,R,[16,8,6][far],far,1.215,.3);
 if(far<2)for(const s of [-1,1])m.box(s>0?1.2:-1.42,2,4.95,s>0?1.42:-1.2,2.38,5.05,[.02,.02,.02],0,0,3,.85);
 return m.build();
}
// What throws the shadow of a vehicle: a handful of flat pieces, a little smaller than what is seen, or the paint would get spots of its own shadow.
const carShades=()=>{
 const low=[[-1.93,.25,.78,.76,.74],[1.5,.25,.8,.84,.78],[1.95,.25,.58,.7,.64]],of=(...parts)=>{const m=new Shape();for(const p of parts)m.loft(p,WHITE);return m.build();};
 return {hatch:of(low,[[-1.84,.74,.86,.72,.7],[-1.52,.74,1.34,.74,.55],[.2,.74,1.34,.74,.55],[.9,.74,.84,.74,.7]]),sedan:of(low,[[-1.44,.74,.86,.72,.7],[-.95,.74,1.3,.74,.54],[.2,.74,1.3,.74,.54],[.9,.74,.84,.74,.7]]),
  van:of([[-1.95,.3,1.47,.83,.7],[.72,.3,1.42,.84,.68],[1.4,.3,.9,.82,.76],[1.95,.3,.58,.7,.64]]),bus:of([[-5,.4,2.74,1.17,1.1],[4.9,.4,2.72,1.17,1.1]])};
};
// ---- People. One figure serves everybody: it has every cap, skirt and bag on it from the start, and folk() in shaders.js shrinks away what somebody doesn't
// wear, picks the colours and bends the limbs. Instead of a colour a corner carries how deep in the shade it lies, how much of the elbow's or knee's bend it
// takes part in, and whether it is a hand or a foot. Tint is which garment it belongs to: 1 skin, 2 top, 3 forearm, 4 thigh, 5 shin, 6 shoe, 7 the dome on the head
// (hair, cap or hood), 8 skirt, 9 bag and brim, 10 hair that hangs, 12 the seat of the trousers. Part is the limb: 0 trunk, 1 and 2 legs, 3 and 4 arms, 5 head, 6 skirt.
// Finish is what it is part of: 0 always there, 1 long hair, 2 ponytail, 3 brim of a cap, 4 of a sun hat, 5 collar of a hood, 6 skirt, 7 rucksack, 8 shoulder bag, 9 shopping bag.
function figure(far){
 const m=new Shape(),pick=(...v)=>v[far],lo=far>1;
 // Rows of rings from the top down: [y, half width, half depth, x, z, shade, bend, hand or foot].
 const body=(rows,n,look,ring=true,a0=0,a1=tau)=>{
  const P=rows.map(([y,rx,rz,x=0,z=0])=>Array.from({length:ring?n:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [x+Math.sin(a)*rx,y,z+Math.cos(a)*rz];}));
  hide(m,P,(j,i)=>{const [t,part,fin=0]=look(j,i);return [p=>{const r=rows.find(q=>q[0]===p[1]);return [r[5]??1,r[6]??0,r[7]??0];},t,part,fin];},()=>0,ring);
 };
 const some=(rows,...keep)=>far<1?rows:rows.filter((_,k)=>keep[far-1].includes(k));
 // The trunk, from the neck to the seat. It is drawn as part of the top; the shader puts the waistband and the trousers on it.
 body(some([[1.565,.05,.052,0,-.012,.8],[1.485,.062,.06,0,-.016,.85],[1.465,.112,.07,0,-.014],[1.438,.166,.086,0,-.01],[1.385,.19,.104,0,-.004],[1.28,.176,.116,0,.004],[1.16,.15,.104,0,.004,.95],[1.06,.148,.1,0,0,.92],[.96,.17,.112,0,-.008,.95],[.87,.172,.114,0,-.012,.85],[.8,.1,.07,0,-.006,.6]],[0,2,4,6,8,10],[0,4,7,10]),pick(11,8,4),j=>[!lo&&j<1?1:j>=[8,4,2][far]?12:2,0]);
 for(const s of [-1,1]){
  const leg=s<0?1:2,arm=s<0?3:4,n=pick(8,5,3);
  body(some([[.93,.08,.09,s*.088,-.004,.8],[.8,.09,.096,s*.09,-.004,.75],[.66,.074,.08,s*.092,.002,.9],[.53,.057,.062,s*.094,.006,1,.15],[.47,.054,.06,s*.094,.006,1,.55],[.4,.052,.06,s*.094,-.004,1,1],[.31,.053,.062,s*.094,-.012,1,1],[.17,.038,.042,s*.094,-.008,.95,1],[.075,.038,.044,s*.094,-.006,.8,1]],[0,3,5,8],[0,4,8]),n,j=>[far<1?(j<4?4:5):j<1?4:5,leg]);
  // Shoes: a sole, an upper and a rounded toe.
  const X=s*.098,foot=[[.105,.036,.05,X,-.012,.8,1,1],[.06,.043,.115,X,.045,.9,1,1],[.02,.05,.14,X,.052,.75,1,1],[0,.046,.136,X,.052,.4,1,1]];
  body(some(foot,[0,1,3],[0,3]),pick(9,5,3),()=>[6,leg]);
  const from=m.k;
  body(some([[1.447,.003,.004,s*.166,-.01],[1.418,.042,.048,s*.19,-.01],[1.36,.048,.055,s*.206,-.008],[1.26,.043,.048,s*.222,-.006,.93],[1.17,.04,.044,s*.236,-.006,.95,.25],[1.12,.04,.043,s*.24,-.006,1,.75],[1.05,.038,.041,s*.244,-.004,1,1],[.93,.028,.031,s*.25,0,.95,1],[.885,.022,.03,s*.252,.002,.9,1]],[0,2,5,8],[1,5,8]),pick(7,5,3),j=>[far<1?(j<4?2:3):far===1?(j<2?2:3):j<1?2:3,arm]);
  for(let i=from,d=m.d;i<m.k;i+=12){const q=clamp((d[i+1]-1.29)/.14,0,1),o=d[i+3]*s,x=o<0?o*(1-q):o,y=d[i+4]+q*.3,l=Math.hypot(x,y,d[i+5]);d[i+3]=x*s/l;d[i+4]=y/l;d[i+5]/=l;} // no dark seam between the sleeve and the shoulder
  if(!lo)body(some([[.89,.02,.03,s*.252,.002,.9,1,1],[.85,.021,.042,s*.252,.008,1,1,1],[.79,.018,.036,s*.248,.014,.95,1,1],[.735,.008,.014,s*.244,.018,.85,1,1]],[0,3],[]),pick(6,4,3),()=>[1,arm]);
 }
 // The head: chin, cheeks, brow and crown, and hair or hat as a dome of its own that the shader fits to the kind.
 body(some([[1.782,.02,.024,0,-.012],[1.768,.052,.062,0,-.012],[1.735,.071,.087,0,-.01],[1.69,.0765,.096,0,-.006],[1.65,.075,.095,0,0],[1.61,.069,.088,0,.008],[1.575,.054,.066,0,.022,.95],[1.55,.03,.036,0,.03,.8],[1.545,.004,.004,0,.026,.7]],[0,2,4,6,8],[0,3,8]),pick(12,8,4),()=>[1,5]);
 if(far<1){for(const s of [-1,1])for(const q of [-1,1])m.v([s*.076,1.655+q*.028,-.006],[s,0,.4],[.9,0,0],1,5),m.v([s*.07,1.655,.012],[s,0,.4],[.9,0,0],1,5),m.v([s*.094,1.66,-.02],[s,0,.4],[.9,0,0],1,5); // ears and a nose
  const a=[0,1.685,.088],b=[-.014,1.632,.09],c=[.014,1.632,.09],d=[0,1.636,.114];for(const [p,q,r,n] of [[a,b,d,[-.75,.3,.6]],[a,d,c,[.75,.3,.6]],[b,c,d,[0,-.8,.5]]])for(const v of [p,q,r])m.v(v,n,[1,0,0],1,5,0);}
 // The dome runs down to the nape at the back and stops at the hairline in front.
 {const n=pick(12,8,4),rows=some([[0,1.8],[.5,1.785],[.85,1.745],[1,1.7],[1,1.66],[.96,1.61]],[0,2,5],[0,2,5]),P=rows.map(([r,y],j)=>Array.from({length:n},(_,i)=>{const a=i/n*tau,f=Math.cos(a),front=clamp((f-.1)/.7,0,1),Y=mix(y,Math.max(y,1.725),front),R=y<1.725&&front>0?mix(r,.93,front):r;return [Math.sin(a)*.086*R,Y,-.012+f*.106*R];}));
  hide(m,P,()=>[p=>[p[1]<1.64?.8:1,0,0],7,5,0],()=>0,true);}
 body(some([[1.74,.088,.105,0,-.014],[1.62,.094,.1,0,-.022],[1.5,.1,.082,0,-.032,.9],[1.4,.092,.06,0,-.05,.7]],[0,3],[0,3]),pick(8,4,2),()=>[10,5,1],false,tau*.27,tau*.73);
 if(!lo)body([[1.735,.02,.02,0,-.115],[1.715,.04,.036,0,-.135],[1.66,.036,.034,0,-.15,.95],[1.55,.028,.026,0,-.145,.9],[1.47,.006,.006,0,-.13,.8]].filter((_,k)=>far<1||k!==2&&k!==3),pick(7,3,3),()=>[10,5,2]);
 {const n=pick(6,3,2),rim=q=>Array.from({length:n+1},(_,i)=>{const a=(i/n-.5)*2.5;return [Math.sin(a)*.09*(q?1.02:1),q?1.705+.012*Math.cos(a*1.3):1.728,-.012+Math.cos(a)*(q?.19:.108)];}); // the peak of a cap
  hide(m,[rim(0),rim(1)],()=>[[1,0,0],9,5,3]);}
 body([[1.735,.088,.108,0,-.012],[1.705,.215,.235,0,-.012]],pick(16,8,5),()=>[9,5,4]);
 if(!lo)body(some([[1.56,.082,.09,0,-.03],[1.5,.115,.115,0,-.04,.95],[1.45,.13,.1,0,-.03,.85]],[0,2],[]),pick(9,5,4),()=>[2,0,5]);
 body(some([[1.07,.152,.106,0,0],[.95,.186,.135,0,-.006,1,.1],[.75,.215,.17,0,0,1,.55],[.52,.245,.205,0,0,.92,1]],[0,1,3],[0,3]),pick(13,8,5),()=>[8,6,6]);
 // Bags.
 if(lo)rod(m,[0,1.42,-.16],[0,1.04,-.17],.12,.13,3,[1,0,0],9,0,7);
 else{body(some([[1.45,.07,.03,0,-.16,.95],[1.42,.125,.07,0,-.18],[1.25,.14,.09,0,-.19],[1.06,.135,.095,0,-.185,.95],[1.02,.1,.06,0,-.17,.7]],[0,2,4],[]),pick(9,5,4),()=>[9,0,7]);
  for(const s of [-1,1])m.quad([s*.1,1.12,.112],[s*.14,1.12,.105],[s*.135,1.46,.02],[s*.095,1.47,.02],[.8,0,0],9,0,7);}
 if(lo)rod(m,[.2,1.04,0],[.2,.82,0],.09,.1,3,[1,0,0],9,0,8);else crateAt(m,.165,.225,.82,1.04,-.12,.12,9,0,8);
 if(!lo)for(const z of [-1,1]){const at=[[.176,1.03,.05],[.1,1.17,.108],[0,1.31,.128],[-.075,1.4,.108],[-.112,1.462,.0]],P=at.map(([x,y,q])=>[[x-.016,y-.012,z*q-.004],[x+.016,y+.012,z*q-.004]]);hide(m,far?[P[0],P[2],P[4]]:P,()=>[[.8,0,0],9,0,8]);} // the strap runs across the chest
 if(lo)rod(m,[-.255,.72,.01],[-.255,.4,.01],.1,.13,3,[1,1,1],9,3,9);else crateAt(m,-.315,-.195,.4,.7,-.13,.15,9,3,9,1);if(far<1)rod(m,[-.255,.7,.01],[-.252,.78,.01],.06,.012,4,[.8,1,1],9,3,9);
 return m.build();
}
// A plain box in the manner of the figure: with a shade instead of a colour.
function crateAt(m,x0,x1,y0,y1,z0,z1,t,part,fin,bend=0){m.box(x0,y0,z0,x1,y1,z1,[1,bend,bend],t,part,fin,.94);}
// The same person as nothing but a shadow: far fewer corners, and one list for everybody near and far.
function shadeFigure(){
 const m=new Shape(),b=(a,q,ra,rb,n,part,bend=0)=>rod(m,a,q,ra,rb,n,[1,bend,0],2,part,0);
 b([0,1.44,-.01],[0,.84,-.01],.11,.115,5,0);b([0,1.77,-.01],[0,1.5,0],.075,.06,4,5);
 for(const s of [-1,1]){b([s*.09,.9,0],[s*.094,.47,0],.09,.055,3,s<0?1:2,0);b([s*.094,.47,0],[s*.094,0,.03],.055,.06,3,s<0?1:2,1);b([s*.2,1.44,0],[s*.24,1.14,0],.055,.045,3,s<0?3:4,0);b([s*.24,1.14,0],[s*.252,.78,0],.045,.03,3,s<0?3:4,1);}
 return m.build();
}
// ---- What people wear, as a number: folk() in shaders.js reads it back. Bits 0-2 skin, 3-5 hair, 6-9 trousers or skirt, 10-12 what is on the head (0 short hair, 1 long,
// 2 ponytail, 3 cap, 4 woolly hat, 5 hood, 6 bald, 7 sun hat), 13-14 below the waist (0 trousers, 1 shorts, 2 skirt, 3 dress), 15 short sleeves, 16-17 bag (0 none, 1 rucksack, 2 on
// the shoulder, 3 shopping), 18-20 the colour of bag and hat, 21 right hand raised, 22 slim.
// Clothes as you see them in a real street: a good half in strong colours, for those are what the player looks for, the rest pale, grey or dark.
const wardrobe=['#b3262a','#c8492f','#d9772a','#e0a526','#e3bf3a','#2f6b46','#5c8f4a','#1f7378','#3f9fb0','#2450a0','#4f83c4','#8fb8dc','#6a3f8a','#a98bc4','#b52f63','#e08aa0','#7c2233','#a9552c','#f0ede4','#ddd2bb','#f4f2ee','#9da3aa','#5b6068','#22252c','#1c2a4a','#47566a','#59603c','#b59a70'].map(rgb);
const fits=new Map(); // of those who are made anew for every picture, like the crowd at a concert
function outfit(h){
 if(h.fit)return h.fit;
 if(h.event){const f=fits.get(h.id);if(f)return h.fit=f;if(fits.size>400)fits.clear();}
 const a=hash(h.i??0,h.j??0,41),R=k=>hash(h.phase,k,a*97),pick=(k,p)=>{let r=R(k);for(let i=0;i<p.length;i++)if((r-=p[i])<0)return i;return 0;}; // p: how common each is
 const plain=colors.includes(h.c),uniform=h.flag!==undefined,wed=h.label==='BRÖLLOPSKAOS',woman=h.bride||!wed&&R(1)<.5;
 let skin=pick(2,[.24,.26,.2,.1,.07,.06,.04,.03]),hair=pick(3,skin>4?[.6,.3,0,0,0,0,0,.1]:[.12,.2,.2,.16,.14,.06,.08,.04]),low=pick(4,woman?[.52,.14,.14,.2]:[.74,.26]),head=pick(5,woman?[.12,.42,.24,.04,.03,.03,0,.12]:[.52,.02,.03,.17,.05,.07,.12,.02]);
 let legs=pick(6,[.13,.12,.09,.13,.12,.07,.06,.05,.05,.04,.03,.04,.03,.02,.01,.01]),sleeves=R(7)<.45||low===3&&R(7)<.7?1:0,bag=pick(8,[.5,.2,.18,.12]),extra=pick(9,[.2,.16,.14,.13,.1,.1,.09,.08]),raised=0,c=plain&&!uniform?wardrobe[Math.floor(R(10)*wardrobe.length)]:rgb(h.c);
 if(h.event&&bag===3)bag=0; // hands free to clap
 if(h.jog){low=1;sleeves=1;bag=0;head=woman?2:R(5)<.5?3:0;legs=3;}
 if(uniform){low=0;sleeves=0;bag=0;legs=10;head=4;extra=1;raised=h.flag?1:0;} // the parade: white trousers, tall caps, and flags and a staff to hold (the shaders know a bandsman by the trousers and the cap)
 else if(legs===10&&head===4)head=0; // so nobody else has both
 if(wed){low=h.bride?3:0;legs=3;sleeves=h.bride?1:0;bag=0;head=h.bride?2:0;}
 if(h.fixed&&!h.event&&!wed){bag=bag===2?2:0;raised=R(11)<.6?1:0;}
 if(h.id[0]==='b'){bag=0;head=R(5)<.5?7:3;}
 const code=skin|hair<<3|legs<<6|head<<10|low<<13|sleeves<<15|bag<<16|extra<<18|raised<<21|(woman?1:0)<<22,f=h.fit={code:8+code,c,prop:0};
 // A few walk the dog or push a pram.
 if(!h.fixed&&!h.jog&&!h.event&&h.i!==undefined){const r=R(12);f.prop=r<.07?1:r<.12?2:0;}
 if(h.event)fits.set(h.id,f);
 return f;
}
// ---- What they carry and walk with. All of it stands in its owner's own frame: put it where the person is, turned the same way.
const umbrellaMesh=()=>{ // eight panels, curved, every other one paler, over the head and with the handle in the right hand
 const m=new Shape(),N=8,at=(i,q)=>{const a=(i+.5)*tau/N,r=.86*q*(i%1?.955:1);return [.04+Math.sin(a)*r,2.44-.4*q*q-(i%1?-.02*q:0),.04+Math.cos(a)*r];};
 for(let i=0;i<N;i++)for(const [a,b] of [[i,i+.5],[i+.5,i+1]]){const P=[0,.4,.75,1].map(q=>[at(a,q),at(b,q)]);hide(m,P,()=>[i%2?[.8,.8,.8]:[1,1,1],1,0,0]);}
 rod(m,[.22,1.18,.24],[.04,2.44,.04],.013,.011,4,[.03,.03,.034]);return m.build();
};
// A dog on a lead: four legs that walk, a trunk, a neck and a head, on the right and a little ahead.
const dogMesh=()=>{
 const m=new Shape(),X=.52,Z=.55,c=[1,1,1],b=[.75,.72,.7];
 for(const [x,z,p] of [[-.07,.2,5],[.07,.2,6],[-.07,-.2,6],[.07,-.2,5]])rod(m,[X+x,.32,Z+z],[X+x,.02,Z+z],.045,.026,5,b,1,p,.32,true);
 hide(m,[[-.34,.02,.4],[-.3,.1,.38],[-.12,.12,.375],[.12,.13,.38],[.24,.12,.42],[.3,.07,.46],[.33,.02,.48]].reverse().map(([z,r,y])=>Array.from({length:8},(_,i)=>[X+Math.sin(i*tau/8)*r*.85,y+Math.cos(i*tau/8)*r,Z+z])),()=>[c,1,0,0],()=>0,true);
 rod(m,[X,.45,Z+.22],[X,.6,Z+.36],.075,.055,6,c,1).ball(X,.63,Z+.4,.068,.07,.085,c,1,0,0,7,5).ball(X,.6,Z+.49,.034,.034,.06,b,1,0,0,6,4).ball(X,.61,Z+.545,.014,.012,.012,[.02,.02,.02],0,0,0,4,3);
 for(const s of [-1,1])m.tri([X+s*.03,.68,Z+.38],[X+s*.075,.66,Z+.37],[X+s*.07,.58,Z+.39],b,1);
 rod(m,[X,.46,Z-.32],[X,.6,Z-.46],.02,.01,4,c,1);rod(m,[.25,.86,.12],[X,.53,Z+.27],.006,.006,3,[.25,.03,.03]);return m.build();
};
// A pram: a hood and a seat of cloth on a thin frame with three wheels, and the handle at the height of the hands.
const pramMesh=()=>{
 const m=new Shape(),dark=[.02,.02,.022],grey=[.3,.31,.32],n=7;
 hide(m,[-1,-.6,0,.6,1].map(x=>Array.from({length:n+1},(_,i)=>{const a=-.35+i/n*2.2,r=x*x>.9?.8:1;return [x*.2,.78+Math.sin(a)*.24*r,.83-Math.cos(a)*.26*r];})),()=>[[1,1,1],1,0,0]);
 crate(m,.19,.52,.74,.6,1.2,.07,2,[.7,.7,.7],1,0);m.ball(0,.8,.8,.07,.075,.07,[.52,.31,.22],0,0,0,7,5).box(-.16,.7,.84,.16,.77,1.16,[.75,.72,.66]);
 for(const s of [-1,1]){rod(m,[s*.2,1.02,.36],[s*.2,.3,1.08],.013,.013,4,grey);rod(m,[s*.2,.72,.64],[s*.22,.12,.62],.013,.013,4,grey);}rod(m,[-.2,1.02,.36],[.2,1.02,.36],.017,.017,5,dark);
 for(const [x,z,r] of [[-.25,.62,.13],[.25,.62,.13],[0,1.12,.1]])for(const s of [-1,1])for(let i=0;i<9;i++){const p=(i,q)=>[x+s*.02,r+Math.sin(i/9*tau)*q,z+Math.cos(i/9*tau)*q];m.quad(p(i,r),p(i+1,r),p(i+1,r*.7),p(i,r*.7),dark);m.tri([x+s*.02,r,z],p(i,r*.7),p(i+1,r*.7),grey);}
 return m.build();
};
// ---- The three versions of a shape. The closest one is for Snygg only and isn't made at the start: buildMoving() makes one for each picture until none is left
// in upcoming, and until then the middle one stands in for it.
const upcoming=[],vehicleMesh=(kind,far)=>kind==='bus'?busMesh(far):kind==='lorry'?lorryMesh(far):carMesh(kind,far);
const versions=make=>{const m=new Mesh();upcoming.push(()=>Object.assign(m,make(0)));return [m,make(1),make(2)];};
// ---- What a vehicle looks like: its kind, its paint and what is fitted to it, once and for all from its id (a replay must find the same one again).
// Paint as in a street in Sweden: mostly white, grey, silver and black, some dark blue, a few red, and now and then one that sticks out. [colour, metal, how common]
const paints=[['#d2d2cd',0,15],['#b9bcbf',.8,6],['#8d9297',.85,8],['#5d6268',.8,9],['#33373d',.7,8],['#191b1e',.45,12],['#1b2c4c',.7,8],['#2b568f',.7,6],['#a01f1b',.1,7],['#5e161b',.5,3],['#24402f',.6,3],['#96866c',.7,2],['#c55a1a',.3,2.5],['#d6a71d',0,2.5],['#7fa6bf',.6,3],['#1f7f86',.4,2.5]].map(([c,f,n])=>({c:rgb(c),f,n}));
const busPaint=['#2a6f9f','#2a6f9f','#2a6f9f','#a8322a','#3b7d5a'].map(rgb),workPaint=['#b5342a','#1f5c9c','#2f7a4e','#d9a020','#d4622a','#2d3742'].map(rgb);
const looks=new Map(); // of those that are made anew for every picture, the cars of a show
function bodyOf(c){
 if(c.look)return c.look;
 if(c.show){const l=looks.get(c.id);if(l)return c.look=l;if(looks.size>99)looks.clear();}
 let s=7;for(const q of c.id)s=(s*31+q.charCodeAt(0))%999983;
 const R=k=>hash(s,k,77),r=R(1),kind=c.bus?'bus':c.cab?'cab':c.show?(r<.3?'cab':r<.6?'sedan':'hatch'):r<.3?'hatch':r<.45?'estate':r<.52?'taxi':r<.73?'suv':r<.85?'sedan':r<.94?'van':'lorry';
 let p=R(2)*paints.reduce((a,q)=>a+q.n,0),q=paints[0];for(q of paints)if((p-=q.n)<0)break;
 let col=q.c,flake=q.f,opts=0;const shape=kind==='taxi'?'estate':kind;
 if(kind==='bus'){col=busPaint[Math.floor(R(3)*busPaint.length)];flake=0;opts=100+Math.floor(R(4)*900)<<8;}
 else if(kind==='lorry'){col=workPaint[Math.floor(R(3)*workPaint.length)];flake=0;}
 else if(kind==='van'&&R(5)<.5){col=paints[0].c;flake=0;}
 else if(kind==='taxi'){const q=paints[[0,1,5,5,13][Math.floor(R(3)*5)]];col=q.c;flake=q.f;}
 else if(c.show){col=rgb(c.color);flake=.3;}
 else if(kind!=='cab'&&kind!=='van')opts=R(6)<.24?8:R(6)>.92?16:0;
 const look={shape,col,mat:6+Math.min(.49,flake*.5),opts,sign:kind==='taxi'?1:0,shade:M.carShades[{estate:'hatch',suv:'hatch',cab:'sedan',lorry:'van'}[shape]||shape],tall:shape==='suv'?1.05:shape==='cab'?.66:shape==='lorry'?1.04:1,far:shape==='suv'||shape==='estate'?'hatch':shape,top:kind==='bus'?3.02:kind==='cab'?1.4:kind==='lorry'?1.64:carKinds[shape].top+.02,turn:R(7)*9};if(c.show)looks.set(c.id,look);return c.look=look;
}
