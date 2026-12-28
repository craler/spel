'use strict';
// What makes the districts look like themselves: bridges, landmarks, the harbour, playgrounds and pools, and the boats. Where it all stands is decided in plan.js and city.js.
// The first half is what the bird can fly into (the tests use it as well), the second half how it looks.
// ---- What a bridge is built of over its road: beams [x0,y0,u0, x1,y1,u1, half as thick], where u counts metres along the bridge and x across it. The same list is drawn and is flown into.
const bridgeFrames=[];
function bridgeFrame(b){
 if(bridgeFrames[b.kind])return bridgeFrames[b.kind];
 const out=[],L=b.long,rise=u=>deckRise(b,u),add=(x0,y0,u0,x1,y1,u1,r)=>out.push([x0,y0,u0,x1,y1,u1,r]);
 if(b.kind===1){ // a bow on either side of the road, that carries it by hangers
  const n=10,top=u=>.35+6.2*Math.max(0,Math.sin(Math.PI*u/L))**.8+rise(u)*.4;
  for(const x of [-5.3,5.3]){for(let k=0;k<n;k++){const a=k/n*L,c=(k+1)/n*L;add(x,top(a),a,x,top(c),c,.27);if(k)add(x,rise(a),a,x,top(a),a,.055);}}
  for(const k of [3,4,5,6,7]){const u=k/n*L;add(-5.3,top(u),u,5.3,top(u),u,.13);}
 }else if(b.kind===2){ // two towers like an A, with stays straight down to the road
  for(const p of [.27,.73]){const u=p*L;
   for(const s of [-1,1]){add(s*7.6,WATER,u,s*6.9,rise(u)+1,u,.75);add(s*6.9,rise(u)+1,u,s*1.1,33,u,.6);
    for(let k=1;k<=5;k++)for(const w of [-1,1]){const at=u+w*k*5.4;add(s*(1.1+.25*k),32.5-k*1.5,u,s*6.2,rise(at),at,.06);}}
   add(-1.6,29.5,u,1.6,29.5,u,.5);add(0,33,u,0,37,u,.12);}
 }else if(b.kind===3){ // two gates of stone and a chain that hangs between them
  const T=[.22,.78].map(p=>p*L),H=21,sag=u=>u<T[0]?mix(1,H,(u/T[0])**1.25):u>T[1]?mix(1,H,((L-u)/(L-T[1]))**1.25):H-13*(1-((u-L/2)/(T[1]-L/2))**2);
  for(const u of T){for(const s of [-1,1])add(s*6.6,WATER,u,s*6.6,H+1.4,u,1);add(-6.6,H-.6,u,6.6,H-.6,u,.9);add(-6.6,rise(u)+8.5,u,6.6,rise(u)+8.5,u,.7);}
  const n=30;for(const s of [-1,1])for(let k=0;k<n;k++){const a=k/n*L,c=(k+1)/n*L;add(s*6.2,sag(a),a,s*6.2,sag(c),c,.17);if(k&&sag(a)>rise(a)+.6)add(s*6.2,rise(a),a,s*6.2,sag(a),a,.045);}
 }
 return bridgeFrames[b.kind]=out;
}
// How low the bridge reaches at u: a stone bridge is a vault, the others only as thick as their road.
const underDeck=(b,u)=>b.kind===0?Math.min(deckRise(b,u)-DECK,WATER+4.55*Math.sqrt(Math.max(0,1-((u/b.long)*2-1)**2))):deckRise(b,u)-DECK;
// Where a ball of radius r at x,y,z touches the frame of the bridge it is over.
function frameHit(x,y,z,r){
 if(y>39||deckAt(x,z)===null)return null;const b=overBridge,i=Math.floor(x/tile),j=Math.floor(z/tile);
 const line=v=>Math.round(v/tile)*tile,X=b.east?-(z-line(z)):x-line(x),U=b.east?x-i*tile-8:((j-b.row)&63)*tile+z-j*tile-8;
 if(b.kind===3){const p=Math.abs(X)-3,q=U-b.long/2,a=1+r-Math.abs(p),c=1+r-Math.abs(q);if(a>0&&c>0&&y<deckRise(b,U)-DECK){const n=a<c?[Math.sign(p)*Math.sign(X),0,0]:[0,0,Math.sign(q)];return {n:b.east?[n[2],0,-n[0]]:n,depth:Math.min(a,c),cause:'Bron vann.'};}} // the two pillars in the middle of the water
 for(const [x0,y0,u0,x1,y1,u1,w] of bridgeFrame(b)){
  const e=w+r;if(U<Math.min(u0,u1)-e||U>Math.max(u0,u1)+e||y<Math.min(y0,y1)-e||y>Math.max(y0,y1)+e||X<Math.min(x0,x1)-e||X>Math.max(x0,x1)+e)continue;
  const dx=x1-x0,dy=y1-y0,du=u1-u0,t=clamp(((X-x0)*dx+(y-y0)*dy+(U-u0)*du)/(dx*dx+dy*dy+du*du),0,1),a=X-x0-dx*t,c=y-y0-dy*t,q=U-u0-du*t,l=Math.hypot(a,c,q);if(l>=e)continue;
  const k=1/(l||1),n=[a*k,c*k,q*k];return {n:b.east?[n[2],n[1],-n[0]]:[n[0],n[1],n[2]],depth:e-l,cause:'Bron vann.',soft:w<.1?2:1};
 }
 return null;
}
// ---- The big wheel: it turns once in forty seconds, across the north-south line, with twelve gondolas.
const bigWheel={r:15,y:17.5,n:12},wheelTurn=()=>elapsed*tau/40;
function gondolaAt(b,k){const a=wheelTurn()+k*tau/bigWheel.n;return [b.x+21,bigWheel.y-bigWheel.r*Math.cos(a),b.z+21+bigWheel.r*Math.sin(a)];}
function wheelHit(x,y,z,r){
 const b=block(Math.floor(x/tile),Math.floor(z/tile));if(b.mark!==ZONE.green)return null;
 const dx=x-b.x-21,dy=y-bigWheel.y,dz=z-b.z-21,far=Math.hypot(dy,dz),cause='Pariserhjulet vann.',hit=(n,depth)=>({n,depth,cause});
 if(Math.abs(dx)<1.1+r&&Math.abs(far-bigWheel.r)<.35+r)return hit([0,dy/far*Math.sign(far-bigWheel.r),dz/far*Math.sign(far-bigWheel.r)],.2);
 if(Math.abs(dx)<1.6+r&&far<1.1+r)return hit([Math.sign(dx)||1,0,0],.2); // the hub
 if(Math.abs(dx)<.7+r&&far<bigWheel.r){const a=wrap(Math.atan2(dz,-dy)-wheelTurn(),tau/bigWheel.n),off=Math.min(a,tau/bigWheel.n-a)*far;if(off<.12+r)return hit([Math.sign(dx)||1,0,0],.3);} // a spoke
 for(let k=0;k<bigWheel.n;k++){const [gx,gy,gz]=gondolaAt(b,k),ex=x-gx,ey=y-gy+1.3,ez=z-gz,l=Math.hypot(ex,ey,ez);if(l<1.25+r)return hit([ex/l,ey/l,ez/l],1.25+r-l);}
 if(y<bigWheel.y)for(const s of [-1,1])for(const w of [-1,1]){const t=y/bigWheel.y,px=s*mix(3.2,1.5,t),pz=w*mix(7.5,.3,t);if(Math.hypot(dx-px,dz-pz)<.32+r)return hit([Math.sign(dx-px)||1,0,0],.2);} // the legs
 return null;
}
// ---- The ships at the quays of the harbour, their bows towards +z: how long and wide, how high the deck lies, from where to where the containers stand and how many
// high at most, the house at the stern and how high it reaches. city.js moors them, the models are made after the same numbers.
const freighters=[{name:'ship',L:39,W:9.6,deck:3.4,load:[-11.2,14.6],across:3,tiers:3,house:[-17.8,-11.8],top:15.6},{name:'coaster',L:30,W:5.2,deck:2,load:[-7.6,11.6],across:2,tiers:2,house:[-13.4,-8.2],top:9.4}];
// ---- The small things of the districts, as boxes and posts for thingsIn() in props.js. at: puts one beside x,z the way that is turned.
const dryerMost=1.75;
function placeThings(b,box,at){
 for(const [name,x,y,z,yaw,sx,sy,sz] of b.extra){
  if(name==='goal'){for(const s of [-1,1])at('goal',x,z,yaw,s*2.6,0,.07,0,0,2.1);at('goal',x,z,yaw,0,0,2.6,.07,2.02,2.16);at('net',x,z,yaw,0,-1,2.6,.12,0,1.4);}
  else if(name==='play'){at('play',x,z,yaw,-1.6,0,1,1,0,3.2);at('play',x,z,yaw,.9,0,1.6,.4,.3,1.5);for(const s of [-1,1])at('play',x,z,yaw,4.4+s*1.7,0,.08,1,0,2.5);at('play',x,z,yaw,4.4,0,1.8,.08,2.38,2.52);}
  else if(name==='jump')box('jump',x,z,0,1.95,0,.7,.95);
  else if(name==='grill')at('grill',x,z,yaw,0,0,.5,.32,0,1.1);
  else if(name==='flag')box('flag',x,z,0,.06,0,0,8.4);
  else if(name==='dryer'){box('dryer',x,z,0,.06,0,0,2.2);box('cloth',x,z,0,dryerMost,0,1.1,2,0);}
  else if(name==='truck'){at('truck',x,z,yaw,0,-1.2,1.25,3.6,.6,3.8);at('truck',x,z,yaw,0,4,1.2,1.1,.3,3);}
  else if(name==='fountain')box('fountain',x,z,0,1.5,0,0,1.3);
 }
}
// ---- The models. Everything here has material MADE: built() in shaders.js gives it a surface, and mesh.as(k) says what the corners from there on are made of.
const MADE=2.2,PAINT=0,CONCRETE=2,STONE=3,PLANKS=4,FOLDED=5,SHEET=6,HULL=7,CLOTH=8,LAMP=9,RINGS=10,SHINY=11,PLASTER=12;
const placeMeshes={},smallPlaces=['play','dryer','pool','jump','grill','goal','duck','buoy','fountain'],waterCraft=[];
const containerPaint=['#8f3f2e','#2d526b','#3d6b4d','#b07a2c','#83888d','#5f3a50'].map(rgb),siloPaint=['#bcbdb9','#aca695','#93a0a1'].map(rgb),boatPaint=['#e4e1d8','#2f4f6b','#8c3b30','#4d6b58','#d0b06a'].map(rgb),playPaint=['#b8443a','#2f6f9f','#c79a2f','#3d8f6f'].map(rgb),gondolaPaint=['#c8443a','#e0b23a','#2f6f9f','#3d8f6f'].map(rgb);
const shipPaint=['#1f3a52','#6f2a22','#27463a','#2b2f33'].map(rgb);
const placePaint={container:containerPaint,silo:siloPaint,moored:boatPaint,play:playPaint,ship:shipPaint,coaster:shipPaint};
// A round thing turned on a lathe: [radius, height] from the bottom up, each stretch with a colour of its own. sharp: every edge is an edge.
function spun(m,cx,cz,prof,col,n=16,t=0){
 const made=m.made;if(!cx&&!cz)m.round=Math.max(...prof.map(q=>q[0]))*.8;
 for(let k=1;k<prof.length;k++){const [r0,y0]=prof[k-1],[r1,y1]=prof[k],l=Math.hypot(r1-r0,y1-y0)||1,ny=(r0-r1)/l,nr=(y1-y0)/l,c=typeof col==='function'?col(k-1):col;
  for(let i=0;i<n;i++){const P=(q,r,y)=>[[cx+Math.cos(q*tau/n)*r,y,cz+Math.sin(q*tau/n)*r],[Math.cos(q*tau/n)*nr,ny,Math.sin(q*tau/n)*nr]],a=P(i,r0,y0),b=P(i+1,r0,y0),d=P(i+1,r1,y1),e=P(i,r1,y1);
   for(const q of r1<.01?[a,b,d]:r0<.01?[a,d,e]:[a,b,d,a,d,e])m.v(q[0],q[1],c,t);}}
 return m.as(made);
}
// The crane on the quay, the water towards +z: a gate for the trucks to drive through, and high over it a jib that carries a trolley out over the ship.
function quayCrane(m){
 m.as(PAINT);
 const paint=rgb('#2f6078'),deep=rgb('#24495c'),white=rgb('#dcdad2'),dark=rgb('#24272a'),steel=rgb('#8b9094'),yellow=rgb('#d3a01f'),glass=rgb('#22303a'),red=rgb('#b5382b'),X=8.5,Z=7.3;
 for(const x of [-X,X])for(const z of [-Z,Z]){
  m.box(x-1.9,.35,z-.5,x+1.9,1.15,z+.5,dark);for(let k=0;k<4;k++){m.wheel(x-1.45+k*.97,.36,z,.36,.5,1,dark,steel,8);m.box(x-1.9+k*.95,.72,z-.53,x-1.5+k*.95,1.17,z+.53,yellow);} // bogies on rails
  m.box(x-.65,1.15,z-.6,x+.65,24,z+.6,paint);for(const y of [6,18.5])m.box(x-.7,y,z-.65,x+.7,y+.25,z+.65,deep);}
 for(const z of [-Z,Z]){m.box(-X,1.7,z-.4,X,2.7,z+.4,paint).box(-X,12.7,z-.6,X,14.3,z+.6,paint).box(-X-.65,24,z-.7,X+.65,25.4,z+.7,paint);for(let k=0;k<6;k++)m.box(-X+1.2+k*2.7,13,z-.63,-X+2.7+k*2.7,14,z+.63,deep);
  m.beam([-X,14.3,z],[-2,24,z],.24,paint).beam([X,14.3,z],[2,24,z],.24,paint);}
 for(const x of [-X,X]){m.box(x-.5,12.9,-Z,x+.5,14.1,Z,paint).beam([x,14,-Z],[x,24,0],.24,paint).beam([x,14,Z],[x,24,0],.24,paint).box(x-.5,23.9,-Z,x+.5,25,Z,paint);}
 for(const s of [-1,1]){m.box(s*1.1-.35,25.4,-15,s*1.1+.35,27.1,33,paint).box(s*1.1-.33,25.45,33,s*1.1+.33,27,41,white);for(let k=0;k<18;k++)m.box(s*1.46-.02,25.7,-14.4+k*2.65,s*1.46+.02,26.8,-12.5+k*2.65,deep); // the jib: two girders with panels
  for(let k=0;k<3;k++)m.box(s*1.1-.36,25.4,34.4+k*2.4,s*1.1+.36,27.05,35.5+k*2.4,red);
  m.beam([s*1.75,28,-5],[s*1.75,28,40.6],.035,steel).beam([s*1.75,27.55,-5],[s*1.75,27.55,40.6],.025,steel);for(let k=0;k<16;k++)m.beam([s*1.75,27,-4.6+k*3],[s*1.75,28,-4.6+k*3],.03,steel);
  m.beam([s*3.2,25.4,Z],[s*.7,39.5,Z-1.4],.36,paint).beam([s*2.6,25.4,-Z],[s*.7,39.5,Z-1.6],.24,paint).beam([s*.7,39.4,Z-1.4],[s*1.1,27.1,22],.13,deep).beam([s*.7,39.4,Z-1.4],[s*1.1,27.1,37],.13,deep).beam([s*.7,39.4,Z-1.4],[s*1.1,27.1,-13.6],.13,deep);}
 for(let k=0;k<11;k++)m.box(-1,25.6,-14+k*5.2,1,26,-13.6+k*5.2,deep);m.box(-1.2,38.8,Z-1.9,1.2,39.8,Z-.9,paint).ball(0,40.1,Z-1.4,.22,.3,.22,[1,.12,.08],0,0,0,6,4).ball(0,27.4,40.6,.2,.26,.2,[1,.12,.08],0,0,0,6,4);
 m.box(-2.5,27.1,-14.4,2.5,30.3,-6.4,white).box(-2.6,30.3,-14.5,2.6,30.5,-6.3,deep).box(-2.53,28.9,-14.43,2.53,29.7,-6.37,paint);for(let k=0;k<4;k++)for(const s of [-1,1])m.box(s*2.51-.03,27.5,-13.6+k*1.9,s*2.51+.03,28.5,-12.4+k*1.9,dark); // the machine house
 m.box(-1.7,24.7,25.6,1.7,25.4,29,dark).box(1.9,22.5,21.6,3.9,24.9,24.2,white).box(1.86,23.1,22.2,3.94,24.4,24.24,glass,-1).box(1.8,24.9,21.5,4,25.05,24.4,deep).box(1.4,25,22.4,2.6,25.3,23.4,dark); // trolley and cab
 for(const [x,z] of [[-1.3,26.3],[1.3,26.3],[-1.3,28.3],[1.3,28.3]])m.beam([x,24.8,z],[x*1.5,17.3,z],.035,dark);m.box(-3,17,26.2,3,17.35,28.4,yellow);containerAt(m,-3.05,14.4,26.08,containerPaint[0]);m.as(PAINT);
 for(let k=0;k<5;k++){const y=2.7+k*2,s=k%2?1:-1;m.beam([X+1,y,-Z+s*1.5],[X+1,y+2,-Z-s*1.5],.09,steel);m.box(X+.7,y+1.95,-Z-s*1.5-.35,X+1.3,y+2.03,-Z-s*1.5+.35,steel);} // stairs up a leg
 return m;
}
// A smooth skin over f(u,v), u and v from 0 to 1: sails and flags.
function skin(m,f,nu,nv,col){
 const nor=(u,v)=>{const a=f(Math.min(1,u+.03),v),b=f(Math.max(0,u-.03),v),c=f(u,Math.min(1,v+.03)),d=f(u,Math.max(0,v-.03)),p=a.map((q,i)=>q-b[i]),r=c.map((q,i)=>q-d[i]),n=[p[1]*r[2]-p[2]*r[1],p[2]*r[0]-p[0]*r[2],p[0]*r[1]-p[1]*r[0]],l=Math.hypot(...n)||1;return n.map(q=>q/l);};
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const c=typeof col==='function'?col(i,j):col;for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const u=(i+a)/nu,v=(j+b)/nv;m.v(f(u,v),nor(u,v),c);}}
 return m;
}
// A hull with real lines, its bow towards +z and the water at 0: broadest a little behind the middle, the stem leaning forwards, the sides rounder below and
// the edge rising towards the bow. o: length L, width W, height H, sheer (how much higher the bow is), stern (how broad it is there), how full it stays
// towards the bow, paint of the side and the bottom, tint, floor (how deep down the floor lies: an open boat) and deck (from which part of the length on it is covered).
function boatHull(m,o){
 const {L,W,H,sheer=.35,stern=.8,side,bottom,tint=0,floor=null,deck=null,rim,inside,n=14,stripe,full=2.3}=o;
 const half=t=>W/2*(t<.42?mix(stern,1,Math.sin(t/.42*Math.PI/2)):Math.max(.012,(1-Math.min(1,(t-.42)/.58)**full)**.85)),top=t=>H*(1+sheer*t**2.6+.06*(1-t)**3),ring=[[0,-.35],[.62,-.3],[.86,.0],[.95,.42],[1,1]]; // how far out, and how far up
 const P=(t,k,s)=>{const [w,y]=ring[k],h=y<0?y:y*top(t);return [s*half(t)*w*(k<3?1-.35*t**3:1),h,(t-.5)*L+.05*L*(h/H-.6)*t**3];};
 const nor=(t,k,s)=>{const a=P(Math.min(1,t+.02),k,s),b=P(Math.max(0,t-.02),k,s),c=P(t,Math.min(4,k+1),s),d=P(t,Math.max(0,k-1),s),u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...q)*(q[0]*s<0?-1:1)||1;return q.map(e=>e/l);};
 const T=i=>1-(1-i/n)**1.35; // (closer together towards the bow)
 for(let i=0;i<n;i++)for(const s of [-1,1]){const t0=T(i),t1=T(i+1);
  for(let k=1;k<4;k++){const c=k===1?bottom:k===3&&stripe?stripe:side,t=k===1||k===3&&stripe?0:tint;for(const [t2,k2] of [[t0,k],[t1,k],[t1,k+1],[t0,k],[t1,k+1],[t0,k+1]])m.v(P(t2,k2,s),nor(t2,k2,s),c,t);}
  const e=(t,w,y=0)=>{const p=P(t,4,s);return [s*Math.max(0,Math.abs(p[0])-w),p[1]+y,p[2]];};
  m.quad(e(t0,-.04,.02),e(t1,-.04,.02),e(t1,.07,.02),e(t0,.07,.02),rim||side,rim?0:tint).quad(e(t0,-.04,.02),e(t1,-.04,.02),e(t1,-.04,-.07),e(t0,-.04,-.07),rim||side,rim?0:tint);
  const cover1=deck!==null&&(t0+t1)/2>deck;
  if(cover1)m.quad(e(t0,.07),e(t1,.07),[0,top(t1)+.03,P(t1,4,s)[2]],[0,top(t0)+.03,P(t0,4,s)[2]],rim||side,rim?0:tint);
  else if(floor!==null){const f=t=>{const p=P(t,4,s);return [s*Math.max(0,Math.abs(p[0])*.86-.05),floor,(t-.5)*L+.05*L*(floor/H-.6)*t**3-(t>.8?.08:0)];};m.quad(e(t0,.07),e(t1,.07),f(t1),f(t0),inside).quad(f(t0),f(t1),[0,floor,f(t1)[2]],[0,floor,f(t0)[2]],inside);}
  else m.quad(e(t0,.07),e(t1,.07),[0,top(t1),P(t1,4,s)[2]],[0,top(t0),P(t0,4,s)[2]],inside||rim||side,inside||rim?0:tint);}
 for(let k=0;k<4;k++)m.quad(P(0,k,-1),P(0,k,1),P(0,k+1,1),P(0,k+1,-1),k<2?bottom:side,k<2?0:tint); // the transom
 for(let k=0;k<4;k++)m.quad(P(1,k,1),P(1,k,-1),P(1,k+1,-1),P(1,k+1,1),k<2?bottom:k===3&&stripe?stripe:side,k<2||k===3&&stripe?0:tint); // the stem, where the two sides meet
 {const [x,y,z]=P(1,4,1),r=x+.04;m.quad([r,y-.07,z],[-r,y-.07,z],[-r,y+.02,z],[r,y+.02,z],rim||side,rim?0:tint);}
 if(floor!==null)m.quad([-half(0)*.9,floor,-L/2+.06],[half(0)*.9,floor,-L/2+.06],[half(0)*.95,top(0),-L/2+.06],[-half(0)*.95,top(0),-L/2+.06],inside);
 return m;
}
// A container for the big models, six metres along x or (turned) along z. The folds in its sides are painted by the shader.
function containerAt(m,x,y,z,col,turned){const [w,d]=turned?[2.42,6.08]:[6.08,2.42];return m.as(FOLDED).box(x,y+.04,z,x+w,y+2.56,z+d,col).as(PAINT);}
function freighter(m,f){
 const {L,W,deck,load,across,tiers,house,top}=f,big=across>2,h=L/2,w=W/2,white=rgb('#e2dfd6'),dark=rgb('#24272a'),steel=rgb('#8b9094'),glass=rgb('#1f2a32'),grey=rgb('#75786f'),red=rgb('#8c3227'),orange=rgb('#d2622a');
 const shape=(y0,y1,grow,col,t=0)=>{const cut=[[-h,.8,.86],[-h*.86,.95,1],[-h*.4,1,1],[h*.45,1,1],[h*.66,.82,.95],[h*.82,.5,.78],[h*.93,.2,.5],[h,.02,.16]].map(([z,b,t])=>[z,b,t]); // fuller at the deck than at the water, and the stem leans forwards
  for(let k=1;k<cut.length;k++){const A=cut[k-1],B=cut[k],P=(c,s,y)=>{const u=clamp((y+.4)/(deck+.4),0,1);return [s*w*mix(c[1],c[2],u)*grow,y,c[0]-(c[0]>h*.8?(1-u)*L*.045*(c[0]-h*.8)/(h*.2):0)];};
   for(const s of [-1,1]){const q=[P(A,s,y0),P(B,s,y0),P(B,s,y1),P(A,s,y1)];if(s<0)q.reverse();m.quad(...q,col,t);}
   if(y1>=deck-.01)m.quad(P(A,-1,y1),P(A,1,y1),P(B,1,y1),P(B,-1,y1),grey);}
  const a=cut[0],u=y=>clamp((y+.4)/(deck+.4),0,1),e=(s,y)=>[s*w*mix(a[1],a[2],u(y))*grow,y,-h];m.quad(e(-1,y0),e(1,y0),e(1,y1),e(-1,y1),col,t);};
 m.as(HULL);shape(-.4,.55,1.004,red);shape(.55,.75,1.006,white);shape(.75,deck,1,WHITE,1);m.as(PAINT);
 for(const s of [-1,1]){m.beam([s*w*.98,deck+.42,-h*.98],[s*w*.98,deck+.42,h*.45],.05,white);for(let k=0;k<9;k++)m.beam([s*w*.98,deck,-h*.95+k*L*.082],[s*w*.98,deck+.42,-h*.95+k*L*.082],.04,white);} // the rail
 m.loft([[h*.62,deck,deck+.75,w*.9,w*.94],[h*.82,deck,deck+.95,w*.7,w*.78],[h*.94,deck,deck+1.1,w*.36,w*.46],[h*.995,deck,deck+1.2,.05,.14]],WHITE,1);m.box(-.5,deck+.9,h*.7,.5,deck+1.5,h*.78,steel).beam([0,deck+.9,h*.86],[0,deck+(big?5:3.2),h*.86],.07,white); // the forecastle
 for(const s of [-1,1])m.box(s*w*.62-.12,deck-.9,h*.86,s*w*.62+.12,deck-.2,h*.9,dark); // anchors
 m.box(-w*.86,deck,load[0],w*.86,deck+.3,load[1],dark);
 const bays=Math.floor((load[1]-load[0])/6.3);for(let b=0;b<bays;b++)for(let a=0;a<across;a++){const n=1+Math.floor(hash(b,a,L)*(tiers+.6));for(let k=0;k<Math.min(tiers,n);k++){ // boxes that lie along the ship
  containerAt(m,(a-across/2)*2.46,deck+.3+k*2.6,load[0]+.2+b*6.3,containerPaint[Math.floor(hash(b*5+a,k,L+1)*containerPaint.length)],true);}}
 const [z0,z1]=house,H=top-(big?3.4:2.2),floors=Math.round((H-deck)/2.4),fh=(H-deck)/floors; // the house: one deck on the other, each a little shorter, and the bridge from side to side
 for(let k=0;k<floors;k++){const y=deck+k*fh,i=k*.35;m.box(-w*.84,y,z0+i,w*.84,y+fh,z1-i*.4,white).box(-w*.9,y+fh-.1,z0+i-.3,w*.9,y+fh,z1-i*.4+.3,grey);
  if(k<floors-1)for(let q=0;q<(big?5:3);q++){const x=(q-(big?2:1))*1.35;m.box(x-.28,y+fh*.42,z1-i*.4-.01,x+.28,y+fh*.74,z1-i*.4+.03,glass,-1);}
  for(const s of [-1,1])for(let q=0;q<3;q++)if(k<floors-1)m.box(s*w*.84-.02,y+fh*.42,z0+i+.8+q*1.6,s*w*.84+.02,y+fh*.74,z0+i+1.4+q*1.6,glass,-1);}
 {const y=deck+(floors-1)*fh,i=(floors-1)*.35;m.box(-w*.98,y,z1-i*.4-2.4,w*.98,y+fh*.94,z1-i*.4+.35,white).box(-w*.99,y+fh*.4,z1-i*.4-2.1,w*.99,y+fh*.8,z1-i*.4+.39,glass,-1).box(-w*1.02,y+fh*.94,z1-i*.4-2.5,w*1.02,y+fh*1.02,z1-i*.4+.5,white);}
 const fz=z0+1.3;m.box(-.9,H,fz-1,.9,H+(big?2.6:1.6),fz+1,WHITE,1,0,0,0,.86).box(-.93,H+(big?1:.6),fz-1.03,.93,H+(big?1.7:1),fz+1.03,white,0,0,0,.95).box(-.6,H+(big?2.6:1.6),fz-.6,.6,H+(big?3:1.9),fz+.6,dark); // the funnel
 m.beam([0,H,z1-1.6],[0,top,z1-1.6],.09,white).beam([-1.1,top-.7,z1-1.6],[1.1,top-.7,z1-1.6],.05,white).box(-.8,top-1.3,z1-1.75,.8,top-1.1,z1-1.45,white);
 for(const s of [-1,1])m.loft([[z0+.6,H-fh-.2,H-fh+.75,.2,.35],[z0+1.2,H-fh-.35,H-fh+.8,.35,.55],[z0+3,H-fh-.35,H-fh+.8,.35,.55],[z0+3.6,H-fh-.2,H-fh+.75,.12,.25]].map(q=>q),orange);
 return m;
}
function forgePlaces(){ // made once, with the other models
 const P=placeMeshes,steel=rgb('#8b9094'),dark=rgb('#26292c'),white=rgb('#dedcd4'),stone=rgb('#7d776c'),pale=rgb('#a59f92'),wood=rgb('#7d5a38'),copper=rgb('#5f8f7d'),red=rgb('#a8362a'),yellow=rgb('#d9a520'),conc=rgb('#a7a49b'),glass=rgb('#22303a'),green=rgb('#33523f');
 const T=spun;let m;
 // -- The harbour
 m=new Mesh().as(FOLDED).box(-2.98,.12,-1.17,2.98,2.5,1.17,WHITE,1).as(PAINT); // the folds are the shader's; round them the frame, with a casting in every corner
 for(const z of [-1.16,1.16]){for(const x of [-3,3])m.box(x-.07,0,z-.07,x+.07,2.6,z+.07,[.78,.78,.78],1);m.box(-3,0,z-.06,3,.15,z+.06,[.7,.7,.7],1).box(-3,2.46,z-.05,3,2.59,z+.05,[.86,.86,.86],1);}
 m.box(2.95,.1,-1.15,3.03,2.5,1.15,[.9,.9,.9],1);for(const z of [-.85,-.35,.35,.85])m.box(3.03,.15,z-.025,3.08,2.45,z+.025,steel);m.box(3.03,.12,-.02,3.05,2.48,.02,dark);
 for(const z of [-.62,.58])m.box(3.05,1.05,z-.13,3.1,1.13,z+.17,steel);P.container=m.build();P.crate=new Mesh().as(FOLDED).box(-3.05,0,-1.21,3.05,2.6,1.21,WHITE,1).build(); // (the same from afar)
 m=new Mesh().as(RINGS);T(m,0,0,[[3.4,0],[3.4,.86]],WHITE,20,1);m.as(SHEET);T(m,0,0,[[3.46,.855],[3.46,.87],[1.1,1.02],[1.1,1.06],[0,1.07]],[.85,.85,.85],20,1); // (one metre high: stretched)
 m.as(PAINT);for(const z of [-.25,.25])m.beam([3.62,0,z],[3.62,1.02,z],.035,steel);for(let k=0;k<22;k++)m.box(3.6,.02+k*.045,-.25,3.64,.0225+k*.045,.25,steel);P.silo=m.build();
 quayCrane(m=new Mesh());P.gantry=m.build();
 for(const f of freighters)P[f.name]=freighter(new Mesh(),f).build();
 m=new Mesh().as(PAINT);m.box(-.5,.75,-4.7,.5,1.02,5,dark).box(-1.2,.55,2.75,1.2,1.05,5.05,dark); // the frame, the trailer, and a cab with glass all round
 m.as(SHINY).box(-1.22,1.05,-4.8,1.22,3.75,2.3,rgb('#cfccc2')).box(-1.235,1.9,-4.2,1.235,2.5,1.7,rgb('#2f5f7f')).box(-1.24,2.5,-4.2,1.24,2.62,1.7,yellow).as(PAINT).box(-1.26,3.7,-4.84,1.26,3.82,2.34,white).box(-1.26,1,-4.84,1.26,1.14,2.34,dark);for(const s of [-1,1])for(const z of [-4.8,2.3])m.box(s*1.2-.06,1.05,z-.05,s*1.2+.06,3.75,z+.05,white);
 m.as(SHINY).loft([[2.75,1.05,3.05,1.2,1.12],[4.35,1.05,3.08,1.22,1.12],[5.1,1.05,1.95,1.2,1.18],[5.18,1.05,1.9,1.16,1.14]],red).box(-1.02,3.05,2.8,1.02,3.55,3.9,red,0,0,0,.8);
 m.quad([1.02,2.02,5.1],[-1.02,2.02,5.1],[-1,3,4.42],[1,3,4.42],glass,-1);for(const s of [-1,1]){const q=[[s*1.215,2,3.35],[s*1.21,2,4.75],[s*1.15,2.92,4.35],[s*1.15,2.92,3.35]];if(s>0)q.reverse();m.quad(...q,glass,-1);
  m.as(LAMP).box(s*.85-.22,1.2,5.17,s*.85+.22,1.4,5.21,[.9,.86,.72]).as(PAINT).box(s*1.42-.1,2.1,4.75,s*1.42+.1,2.75,4.85,dark).beam([s*1.15,2.8,4.6],[s*1.42,2.75,4.8],.025,dark).as(LAMP).box(s*.95-.2,.8,-4.88,s*.95+.2,.95,-4.84,[.5,.04,.03]).as(PAINT);}
 for(let k=0;k<4;k++)m.box(-.7,1.25+k*.17,5.17,.7,1.34+k*.17,5.2,dark);for(const z of [-3.9,-2.7,1.2,4])for(const s of [-1,1]){m.wheel(s*1.02,.52,z,.52,.36,s,dark,steel,12);if(z<0)m.box(s*1.02-.22,1.0,z-.6,s*1.02+.22,1.05,z+.6,dark);}P.truck=m.build();
 // -- Churches, towers
 // A spire one metre wide and high (stretched): a cornice of stone, four sides that turn into eight, dormers with bells behind, and a small spire in every corner.
 m=new Mesh().as(PLASTER).box(-.54,-.02,-.54,.54,.03,.54,pale).as(SHEET);
 {const sq=[[.52,.52],[.52,-.52],[-.52,-.52],[-.52,.52]],oct=(r,y)=>Array.from({length:8},(_,k)=>{const a=(k+.5)*tau/8;return [Math.sin(a)*r,y,Math.cos(a)*r];}),R0=oct(.44,.17),R1=oct(.035,.97),low=k=>{const [x,,z]=R0[k],S=Math.sign;return [S(x)*.52,.03,S(z)*.52];};
  for(let k=0;k<8;k++){const q=(k+1)%8;m.quad(R0[k],R0[q],R1[q],R1[k],copper);const a=low(k),b=low(q);if(a[0]===b[0]&&a[2]===b[2])m.tri(a,R0[q],R0[k],copper);else m.quad(a,b,R0[q],R0[k],copper);}
  for(const [x,z] of sq){const X=x*.86,Z=z*.86;m.box(X-.055,.03,Z-.055,X+.055,.13,Z+.055,pale).tube(X,.13,.3,Z,.075,.004,copper,0,0,0,4);}
  for(let k=0;k<4;k++){const a=k*tau/4,S=Math.sin(a),C=Math.cos(a),P3=(u,y,w)=>[C*u+S*w,y,-S*u+C*w];m.quad(P3(-.09,.2,.44),P3(.09,.2,.44),P3(.09,.31,.44),P3(-.09,.31,.44),dark).tri(P3(-.09,.31,.44),P3(.09,.31,.44),P3(0,.37,.44),copper).quad(P3(.11,.3,.46),P3(.11,.3,.3),P3(0,.39,.28),P3(0,.39,.46),copper).quad(P3(-.11,.3,.3),P3(-.11,.3,.46),P3(0,.39,.46),P3(0,.39,.28),copper);}}
 P.spire=m.build();
 m=new Mesh().as(PLASTER).box(-.55,-.02,-.55,.55,.03,.55,pale).as(SHEET);T(m,0,0,[[.6,.03],[.56,.05],[.63,.13],[.67,.2],[.66,.27],[.55,.37],[.4,.43],[.32,.47],[.3,.49]],copper,16);m.as(PAINT);T(m,0,0,[[.2,.49],[.2,.63]],dark,8);for(let k=0;k<8;k++){const a=k*tau/8;m.beam([Math.cos(a)*.27,.48,Math.sin(a)*.27],[Math.cos(a)*.27,.63,Math.sin(a)*.27],.025,pale);}
 m.as(SHEET);T(m,0,0,[[.33,.62],[.34,.64],[.38,.69],[.37,.74],[.25,.8],[.11,.85],[.05,.9],[.03,1],[0,1]],copper,14);P.onion=m.build();
 m=new Mesh().as(SHINY);{const gold=rgb('#c9992f');m.ball(0,.25,0,.27,.27,.27,gold,0,0,0,10,7).beam([0,.4,0],[0,2.1,0],.05,gold).beam([-.5,1.55,0],[.5,1.55,0],.05,gold);for(const [x,y] of [[0,2.1],[-.5,1.55],[.5,1.55]])m.ball(x,y,0,.09,.09,.09,gold,0,0,0,6,4);}P.cross=m.build(); // on the very top
 // The television tower: a shaft of concrete with a lift up its side, a gondola with three floors and a terrace, dishes above it, and a mast in red and white.
 m=new Mesh().as(CONCRETE);T(m,0,0,[[5,0],[4.1,3.4],[3.2,8.5],[2.6,15],[2.25,26],[2.15,39.5],[3,40.4]],conc,20);for(let k=0;k<3;k++){const a=k*tau/3;for(let q=0;q<4;q++){const r=[8.2,5.9,4.2,3.1,2.5][q],r1=[8.2,5.9,4.2,3.1,2.5][q+1],y=q*5,y1=y+5;m.beam([Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a)*r1,y1,Math.sin(a)*r1],.62,conc);}}
 m.as(PAINT);T(m,0,0,[[3,40.4],[5.6,41.2],[7.7,42.1],[7.9,42.4]],white,24);m.as(SHINY);T(m,0,0,[[7.9,42.4],[8,43]],white,24);T(m,0,0,[[7.85,43],[7.6,44.5]],glass,24,-1);T(m,0,0,[[7.75,44.5],[7.75,45]],red,24);T(m,0,0,[[7.35,45],[7,46.3]],glass,24,-1);T(m,0,0,[[7.2,46.3],[7.1,46.7],[4,47.6],[2.4,47.8]],white,24);
 m.as(PAINT);for(let k=0;k<24;k++){const a=k*tau/24,b=(k+1)*tau/24,q=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];m.beam(q(a,7.93,43),q(a,7.68,44.5),.05,white).beam(q(a,7.42,45),q(a,7.07,46.3),.045,white).beam(q(a,8.5,42.95),q(a,8.5,43.75),.03,steel).beam(q(a,8.5,43.75),q(b,8.5,43.75),.035,steel);m.quad(q(b,7.9,42.86),q(a,7.9,42.86),q(a,8.6,42.86),q(b,8.6,42.86),steel);}
 T(m,0,0,[[1.9,47.6],[1.7,51],[2.5,51.1],[2.5,51.3],[.75,51.4]],k=>k<1?white:steel,14);for(let k=0;k<5;k++){const a=k*tau/5+.3;m.ball(Math.cos(a)*2,49.2+(k%2)*1.1,Math.sin(a)*2,.62,.62,.62,white,0,0,0,8,6);}
 for(let k=0;k<7;k++){const y=51.4+k*1.05;T(m,0,0,[[.62-k*.03,y],[.59-k*.03,y+1.05]],k%2?white:red,8);}T(m,0,0,[[.3,58.7],[.26,62],[.12,62.1],[.1,66],[0,66]],k=>k<2?white:red,7);m.as(LAMP).ball(0,66,0,.2,.26,.2,[1,.12,.08],0,0,0,6,4).ball(.75,58.8,0,.16,.2,.16,[1,.12,.08],0,0,0,6,4).as(PAINT);P.tvtower=m.build();
 // The water tower: a bowl of concrete on ribs, a gallery with a railing, a row of windows, and a door for whoever has the key.
 m=new Mesh().as(CONCRETE);T(m,0,0,[[3.2,0],[2.6,1.6],[2.2,5],[2.1,17],[2.5,20.6]],conc,20);T(m,0,0,[[2.5,20.6],[4.6,23.9],[6.9,26.7],[8.9,28.7]],conc,28);for(let k=0;k<14;k++){const a=k*tau/14,q=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];m.beam(q(2.45,20),q(4.75,23.8),.17,conc).beam(q(4.75,23.8),q(8.95,28.6),.17,conc);}
 m.as(PLASTER);T(m,0,0,[[9.1,28.7],[9.25,29]],pale,28);T(m,0,0,[[9.25,29],[9.25,30.9]],red,28);T(m,0,0,[[9.4,30.9],[9.4,31.3],[8.9,31.35]],white,28);m.as(SHEET);T(m,0,0,[[8.9,31.35],[1.6,32.5]],pale,28);m.as(PAINT);T(m,0,0,[[1.5,32.4],[1.5,33.3],[0,33.7]],white,12);
 for(let k=0;k<28;k++){const a=k*tau/28,b=(k+1)*tau/28,q=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];if(k%2)m.quad(q(a+.03,9.29,29.5),q(a+.03,9.29,30.4),q(b-.03,9.29,30.4),q(b-.03,9.29,29.5),glass,-1);m.beam(q(a,9.2,31.3),q(a,9.2,32.2),.028,steel).beam(q(a,9.2,32.2),q(b,9.2,32.2),.03,steel);}
 m.box(-.55,0,2.4,.55,2.2,3.3,red).box(-.75,2.2,2.3,.75,2.35,3.6,white).beam([0,33.3,0],[0,34,0],.05,steel);P.mushroom=m.build();
 // -- Gardens, estates and parks
 m=new Mesh().as(CONCRETE);m.box(-2.3,.02,-1.35,2.3,.1,1.35,pale).box(-2,.1,-1.05,2,.13,1.05,rgb('#3f9fb0'),-1).box(-2.3,.1,-1.35,2.3,.2,-1.05,white).box(-2.3,.1,1.05,2.3,.2,1.35,white).box(-2.3,.1,-1.05,-2,.2,1.05,white).box(2,.1,-1.05,2.3,.2,1.05,white).beam([1.5,.1,1.2],[1.5,.95,1.2],.03,steel).beam([1.1,.1,1.2],[1.1,.95,1.2],.03,steel);
 m.as(SHINY);T(m,-.9,.2,[[.2,.16],[.36,.14],[.45,.2],[.45,.26],[.36,.31],[.2,.29]],k=>yellow,12);m.box(.35,.14,-.75,1.75,.22,-.15,red).box(.35,.2,-.75,.7,.29,-.15,white); // a ring and a mattress
 m.as(PLANKS).box(2.45,0,-1.3,4.3,.1,1.3,wood);for(const z of [-.65,.55]){m.box(2.7,.28,z-.28,3.7,.33,z+.28,wood).quad([3.7,.33,z-.28],[3.7,.33,z+.28],[4.2,.75,z+.28],[4.2,.75,z-.28],wood).as(CLOTH).quad([2.75,.35,z-.22],[2.75,.35,z+.22],[3.7,.35,z+.22],[3.7,.35,z-.22],white).as(PLANKS);for(const x of [2.8,3.6])for(const w of [-.22,.22])m.box(x-.03,.1,z+w-.03,x+.03,.28,z+w+.03,wood);}P.pool=m.build();
 m=new Mesh().as(SHINY);T(m,0,0,[[1.95,.78],[2,.86],[1.95,.92],[1.62,.93]],rgb('#2f6f9f'),18);m.as(CLOTH);T(m,0,0,[[1.62,.9],[0,.86]],dark,18);m.as(PAINT);for(let k=0;k<6;k++){const a=k*tau/6,b=a+tau/12;m.beam([Math.cos(a)*1.9,0,Math.sin(a)*1.9],[Math.cos(a)*1.9,.85,Math.sin(a)*1.9],.035,steel);
  m.beam([Math.cos(a)*2.05,.8,Math.sin(a)*2.05],[Math.cos(a)*2.05,2.35,Math.sin(a)*2.05],.03,steel);for(const y of [1.35,1.85,2.3])for(const [u,w] of [[a,b],[b,a+tau/6]])m.beam([Math.cos(u)*2.05,y,Math.sin(u)*2.05],[Math.cos(w)*2.05,y,Math.sin(w)*2.05],.01,dark);}P.jump=m.build(); // with its net
 m=new Mesh().as(SHINY);T(m,0,0,[[.05,.6],[.24,.66],[.34,.76],[.37,.88],[.33,.88],[0,.86]],dark,12);for(let k=0;k<3;k++){const a=k*tau/3;m.beam([Math.cos(a)*.34,0,Math.sin(a)*.34],[Math.cos(a)*.16,.72,Math.sin(a)*.16],.02,steel);}m.box(-.2,.89,-.1,-.05,.93,.12,rgb('#8a4a2c')).box(.02,.89,-.14,.12,.93,.14,rgb('#a0522d')).as(PLANKS).box(.6,.6,-.3,1.5,.66,.3,wood).box(.7,0,-.2,.76,.6,.2,wood).box(1.34,0,-.2,1.4,.6,.2,wood).as(SHINY).tube(.85,.66,.88,.1,.04,.04,red,0,0,0,6).tube(1,.66,.9,.12,.04,.03,yellow,0,0,0,6);T(m,1.25,-.02,[[.12,.67],[.15,.68],[.02,.69]],white,10);P.grill=m.build();
 m=new Mesh().as(PAINT);m.tube(0,0,8.2,0,.075,.04,white,0,0,0,8).as(CONCRETE).box(-.3,0,-.3,.3,.18,.3,pale).as(PAINT);T(m,0,0,[[.09,8.2],[.09,8.36],[0,8.42]],yellow,6);m.as(CLOTH);{const blue=rgb('#1f5f9f'),gold=rgb('#e2b01c'),rows=[0,.39,.61,1];for(let q=0;q<3;q++)skin(m,(u,v)=>{const x=.06+u*2.4;return [x,6.5+1.4*mix(rows[q],rows[q+1],v)-.035*x*x,.15*Math.sin(x*3.4)*Math.min(x,1.6)];},12,1,i=>q===1||i>3&&i<6?gold:blue);}P.flag=m.build();
 // A play house on posts with a climbing wall, a ladder and a slide, and beside it swings.
 m=new Mesh().as(PLANKS);for(const [x,z] of [[-2.55,-.95],[-.65,-.95],[-2.55,.95],[-.65,.95]])m.box(x-.07,0,z-.07,x+.07,2.75,z+.07,wood);m.box(-2.7,1.42,-1.08,-.5,1.54,1.08,wood).box(-2.62,1.54,-1.02,-2.56,2.15,1.02,wood).box(-2.6,1.54,-1.02,-.6,2.15,-.96,wood);
 for(const [a,b] of [[-2.6,-1.9],[-1.3,-.6]])m.box(a,1.54,.96,b,2.15,1.02,wood);m.quad([-1.95,0,1.75],[-1.25,0,1.75],[-1.25,1.5,1.05],[-1.95,1.5,1.05],wood);
 m.as(SHINY);for(const [x,t] of [[-1.8,.2],[-1.4,.35],[-1.75,.55],[-1.45,.75],[-1.7,.9]])m.ball(x,t*1.5+.02,1.77-t*.7,.07,.07,.06,[red,yellow,rgb('#2f6f9f')][Math.floor(t*9)%3],0,0,0,6,4);
 for(const s of [-1,1])for(let k=0;k<3;k++){const y=t=>2.6+Math.sin(t*Math.PI/6)*.95,x=t=>-1.6+s*1.25*Math.cos(t*Math.PI/6);m.quad([x(k),y(k),-1.22],[x(k),y(k),1.22],[x(k+1),y(k+1),1.22],[x(k+1),y(k+1),-1.22],s>0?WHITE:[.86,.86,.86],1);} // the roof, a barrel
 {const n=9,p=k=>{const t=k/n;return [-.5+t*3,1.48*(1-t)**1.25+.28*t*t+.02];};for(let k=0;k<n;k++){const [x0,y0]=p(k),[x1,y1]=p(k+1);m.quad([x0,y0,-.32],[x0,y0,.32],[x1,y1,.32],[x1,y1,-.32],[.95,.95,.95],1);for(const s of [-1,1])m.quad([x0,y0-.03,s*.34],[x1,y1-.03,s*.34],[x1,y1+.2,s*.4],[x0,y0+.2,s*.4],WHITE,1);}m.as(PAINT).beam([1.1,0,.25],[1.1,.55,.25],.03,steel).beam([1.1,0,-.25],[1.1,.55,-.25],.03,steel).beam([2.4,0,0],[2.4,.28,0],.04,steel);}
 for(const s of [-1,1])for(const w of [-1,1])m.beam([4.4+s*1.8,0,w*1],[4.4+s*1.65,2.45,0],.055,WHITE,1);m.beam([2.65,2.45,0],[6.15,2.45,0],.06,WHITE,1);for(const x of [3.7,5.1]){const z=.35*(x>4?1:-1),up=Math.abs(z)*.12;for(const s of [-.2,.2])m.beam([x+s,2.42,0],[x+s,.52+up,z],.012,dark);m.as(SHINY).box(x-.25,.48+up,z-.1,x+.25,.54+up,z+.1,dark).as(PAINT);}P.play=m.build();
 m=new Mesh().as(PAINT);m.beam([0,0,0],[0,2.15,0],.045,steel);for(let k=0;k<4;k++){const a=k*tau/4+.4;m.beam([0,2.05,0],[Math.cos(a)*1.8,1.95,Math.sin(a)*1.8],.02,steel);}
 m.as(CLOTH);for(let k=0;k<4;k++){const a=k*tau/4+.4,b=(k+1)*tau/4+.4,c=[white,rgb('#5f86a3'),rgb('#c98f86'),rgb('#d6c48a')][k];for(let q=0;q<3;q++){const t0=.12+q*.27,t1=t0+.2,h=q%2?.55:.8,p=t=>[mix(Math.cos(a),Math.cos(b),t)*1.7,mix(Math.sin(a),Math.sin(b),t)*1.7];const [x0,z0]=p(t0),[x1,z1]=p(t1);m.quad([x0*.97,1.95-h,z0*.97],[x1*1.04,1.95-h,z1*1.04],[x1,1.95,z1],[x0,1.95,z0],q===1?white:c);}}P.dryer=m.build();
 m=new Mesh();for(const s of [-1,1])m.beam([s*2.6,0,0],[s*2.6,2.1,0],.06,white).beam([s*2.6,2.1,0],[s*2.6,1.5,-.9],.03,steel).beam([s*2.6,1.5,-.9],[s*2.6,0,-1.3],.03,steel);m.beam([-2.6,2.1,0],[2.6,2.1,0],.06,white).beam([-2.6,.03,-1.3],[2.6,.03,-1.3],.03,steel);
 for(let k=0;k<=14;k++){const x=-2.6+k*5.2/14;m.beam([x,2.08,0],[x,1.5,-.9],.008,white).beam([x,1.5,-.9],[x,.03,-1.3],.008,white);}for(let k=1;k<6;k++)m.beam([-2.6,k*.28,-1.3+k*.075],[2.6,k*.28,-1.3+k*.075],.008,white);P.goal=m.build();
 m=new Mesh();for(const [x,z,s,c] of [[0,0,1,green],[1.1,.5,.8,wood],[-.6,1.3,.45,rgb('#c9b26a')],[-.2,1.7,.45,rgb('#c9b26a')],[-1,1.7,.45,rgb('#c9b26a')]]){m.ball(x,.1*s,z,.17*s,.13*s,.3*s,rgb('#8c857a'),0,0,0,6,4).ball(x,.32*s,z+.24*s,.08*s,.09*s,.1*s,c,0,0,0,6,4).box(x-.03*s,.29*s,z+.32*s,x+.03*s,.32*s,z+.42*s,yellow);}P.duck=m.build();
 m=new Mesh().as(STONE);T(m,0,0,[[1.6,0],[1.6,.38]],pale,20);m.as(PLASTER);T(m,0,0,[[1.72,.38],[1.72,.5],[1.36,.5],[1.36,.32]],white,20);m.as(PLASTER);T(m,0,0,[[.34,.3],[.22,.5],[.18,.95],[.5,1.06],[.86,1.2],[.9,1.27],[.8,1.25]],pale,16);T(m,0,0,[[.12,1.2],[.1,1.7],[.32,1.8],[.36,1.86],[.3,1.85]],pale,12);
 m.as(1);T(m,0,0,[[1.37,.36],[0,.36]],rgb('#3b6673'),20);T(m,0,0,[[.82,1.22],[0,1.24]],rgb('#3b6673'),14);m.as(SHINY);for(let k=0;k<12;k++){const a=k*tau/12,q=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];m.beam(q(.88,1.26),q(1.02,1.12),.02,[.62,.7,.74]).beam(q(1.02,1.12),q(1.08,.38),.016,[.62,.7,.74]);if(k%2)m.beam(q(.04,1.85),q(.13,2.3),.016,[.7,.78,.8]).beam(q(.13,2.3),q(.3,2.18),.014,[.7,.78,.8]).beam(q(.3,2.18),q(.42,1.3),.012,[.7,.78,.8]);}P.fountain=m.build();
 m=new Mesh().as(PLANKS);m.box(-.05,0,-.04,.05,1.55,.04,wood).box(-.3,1.55,-.05,.3,1.61,.12,wood).as(SHINY);{const n=16,R=.27,w=.08;for(let k=0;k<n;k++)for(let q=0;q<5;q++){const P3=(i,j)=>{const a=i*tau/n,b=j*tau/5,r=R+Math.cos(b)*w;return [Math.cos(a)*r,1.15+Math.sin(a)*r,.13+Math.sin(b)*w*.8];};m.quad(P3(k,q),P3(k+1,q),P3(k+1,q+1),P3(k,q+1),k%4<1?white:rgb('#c9501f'));}}P.buoy=m.build();
 // -- The big wheel: the frame, the part that turns, and a gondola
 m=new Mesh().as(PAINT);for(const s of [-1,1]){for(const w of [-1,1]){m.beam([s*3.2,.4,w*7.5],[s*1.5,bigWheel.y,w*.3],.28,white).as(CONCRETE).box(s*3.2-.8,0,w*7.5-.8,s*3.2+.8,.45,w*7.5+.8,conc).as(PAINT);for(const [y,z] of [[4.4,5.67],[8.8,3.88],[13.2,2.08]])m.beam([s*mix(3.2,1.5,y/17.5),y,w*z],[s*mix(3.2,1.5,(y+4)/17.5),y+4,-w*(z-1.6)],.07,white);}m.beam([s*2.76,4.4,-5.67],[s*2.76,4.4,5.67],.12,white).beam([s*2.35,8.8,-3.88],[s*2.35,8.8,3.88],.1,white);}
 m.beam([-2.1,bigWheel.y,0],[2.1,bigWheel.y,0],.42,red).as(LAMP);for(const s of [-1,1])m.ball(s*2.15,bigWheel.y,0,.12,.55,.55,[1,.72,.3],0,0,0,12,4);
 m.as(PLANKS).box(-2.4,0,-4,2.4,.42,4,wood).as(PAINT);for(const s of [-1,1])for(let k=0;k<=5;k++){const z=-4+k*1.6;m.beam([s*2.35,.4,z],[s*2.35,1.4,z],.035,white);if(k<5)m.beam([s*2.35,1.4,z],[s*2.35,1.4,z+1.6],.04,red).beam([s*2.35,.9,z],[s*2.35,.9,z+1.6],.02,white);} // where one gets on
 m.as(PLANKS).box(3.9,0,-1,5.6,1.1,1,red).as(PAINT);for(const x of [3.95,5.55])for(const z of [-.95,.95])m.box(x-.05,1.1,z-.05,x+.05,2.4,z+.05,white);m.box(4,1.1,-.9,5.5,2.4,.9,glass,-1).as(CLOTH);
 for(let k=0;k<8;k++)for(const s of [-1,1]){const x0=3.55+k*.3,x1=x0+.3,c=k%2?white:red;m.quad([x0,2.4,s*1.35],[x1,2.4,s*1.35],[x1,3.1,0],[x0,3.1,0],c).quad([x0,2.4,s*1.35],[x1,2.4,s*1.35],[x1,2.18,s*1.38],[x0,2.18,s*1.38],c);}P.wheel=m.build(); // the ticket office
 m=new Mesh().as(PAINT);{const R=bigWheel.r,at=(a,r,x)=>[x,-Math.cos(a)*r,Math.sin(a)*r];for(const s of [-.75,.75]){const n=48;for(let k=0;k<n;k++){const a=k*tau/n,b=(k+1)*tau/n;m.beam(at(a,R,s),at(b,R,s),.1,white);if(k%2===0)m.beam(at(a,R-1.3,s),at(a+tau/24,R-1.3,s),.055,white).beam(at(a,R-1.3,s),at(b,R,s),.035,white).beam(at(b,R,s),at(a+tau/24,R-1.3,s),.035,white);}
   for(let k=0;k<bigWheel.n;k++){const a=k*tau/bigWheel.n;m.beam(at(a,.6,s*1.6),at(a,R-1.3,s),.05,k%2?red:white);}}
  for(let k=0;k<bigWheel.n;k++){const a=k*tau/bigWheel.n;m.beam(at(a,R,-.75),at(a,R,.75),.07,red);m.beam(at(a,R-1.3,-.75),at(a,R-1.3,.75),.04,white);}m.as(LAMP);for(let k=0;k<36;k++)m.box(...[-.9,.9].flatMap((s,i)=>{const q=at((k+.5)*tau/36,R,s);return i?[s,q[1]+.07,q[2]+.07]:[s,q[1]-.07,q[2]-.07];}),k%3?[1,.86,.6]:[1,.42,.3]);}P.rim=m.build();
 m=new Mesh().as(SHINY);T(m,0,0,[[.35,-2.35],[.95,-2.1],[1.15,-1.75],[1.18,-1.4]],WHITE,14,1);m.as(PAINT);T(m,0,0,[[1.2,-1.42],[1.2,-1.34],[1.08,-1.34],[1,-1.8],[0,-1.8]],k=>k<2?white:wood,14);m.as(CLOTH);{const n=14;for(let k=0;k<n;k++){const q=(i,r,y)=>[Math.cos(i*tau/n)*r,y,Math.sin(i*tau/n)*r],c=k%2?WHITE:white,t=k%2;m.quad(q(k,1.3,-.5),q(k+1,1.3,-.5),q(k+1,.12,-.02),q(k,.12,-.02),c,t).quad(q(k,1.3,-.5),q(k+1,1.3,-.5),q(k+1,1.32,-.66),q(k,1.32,-.66),c,t);}}
 m.as(PAINT);for(let k=0;k<6;k++){const a=k*tau/6;m.beam([Math.cos(a)*1.14,-1.4,Math.sin(a)*1.14],[Math.cos(a)*1.14,-.48,Math.sin(a)*1.14],.03,white);}m.ball(0,0,0,.16,.16,.16,steel,0,0,0,6,4);P.gondola=m.build();
 // -- Boats, their bows towards +z and the water at 0
 const cream=rgb('#e4e1d8'),navy=rgb('#1f3f5f'),plank=rgb('#8a6844'),rust=rgb('#7a2c24'),ring=(m,x,y,z)=>{for(let k=0;k<8;k++){const q=(i,r)=>[x,y+Math.sin(i*tau/8)*r,z+Math.cos(i*tau/8)*r];m.quad(q(k,.17),q(k+1,.17),q(k+1,.32),q(k,.32),k%4<1?white:rgb('#d2622a'));}};
 // the tour boat: low and open, with rows of benches, a rail, a pane in front of the skipper and a flag at the stern
 m=boatHull(new Mesh().as(SHINY),{L:15,W:4.4,H:.95,sheer:.3,stern:.86,side:cream,bottom:rust,stripe:navy,rim:navy,inside:plank,floor:.5,deck:.86});
 m.as(PLANKS);for(let k=0;k<5;k++){const z=-5.55+k*2;m.box(-1.75,.82,z,1.75,.9,z+.5,red).box(-1.75,.9,z-.12,1.75,1.35,z-.04,red);for(const x of [-1.5,0,1.5])m.box(x-.05,.5,z+.05,x+.05,.82,z+.4,wood);}
 m.as(PAINT);for(const s of [-1,1]){for(let k=0;k<6;k++)m.beam([s*2.02,.95,-6.6+k*2.1],[s*2.02,1.62,-6.6+k*2.1],.03,white);m.beam([s*2.02,1.62,-6.6],[s*2.02,1.62,3.9],.035,white);for(const z of [-3.4,.8])ring(m,s*2.08,1.25,z);}
 m.as(SHINY).box(-.95,.5,4.9,.95,1.35,5.25,cream).quad([-.95,1.35,5.2],[.95,1.35,5.2],[.8,1.95,4.85],[-.8,1.95,4.85],glass,-1).as(PAINT).beam([0,.95,-7.3],[0,2.7,-7.5],.03,steel).as(CLOTH);
 for(const [y0,y1,c] of [[1.95,2.18,'#1f5f9f'],[2.18,2.32,'#e2b01c'],[2.32,2.55,'#1f5f9f']])skin(m,(u,v)=>[.09*Math.sin(u*5.4),mix(y0,y1,v),-7.42-u*1.1],6,1,i=>rgb(i===2?'#e2b01c':c));P.tour=m.build();
 // the barge: a long black box with a round bow, a wheelhouse aft with a lit chimney, and containers
 m=boatHull(new Mesh().as(HULL),{L:21,W:5.4,H:1.35,sheer:.35,stern:.93,side:rgb('#2c3238'),bottom:rust,rim:cream,inside:rgb('#5a5e60'),n:12,full:6});m.as(PAINT);
 m.box(-1.9,1.3,-9.6,1.9,2.5,-7.4,cream).quad([-1.9,2.5,-7.4],[1.9,2.5,-7.4],[1.7,3.3,-7.6],[-1.7,3.3,-7.6],glass,-1).quad([-1.7,2.5,-9.4],[1.7,2.5,-9.4],[1.6,3.3,-9.3],[-1.6,3.3,-9.3],glass,-1);for(const s of [-1,1])m.quad([s*1.88,2.5,-9.4],[s*1.88,2.5,-7.42],[s*1.68,3.3,-7.62],[s*1.68,3.3,-9.3],glass,-1).box(s*1.91-.02,1.65,-9.1,s*1.91+.02,2.15,-8.3,glass,-1).beam([s*1.88,2.5,-7.42],[s*1.68,3.3,-7.62],.05,cream).beam([s*1.88,2.5,-9.4],[s*1.66,3.3,-9.3],.05,cream);
 m.box(-1.95,3.28,-9.6,1.95,3.4,-7.2,rust).tube(1.35,2.5,3.95,-9.1,.15,.15,dark,0,0,0,8).beam([0,3.4,-8.2],[0,3.85,-8.2],.03,white).beam([-.4,3.7,-8.2],[.4,3.7,-8.2],.025,white).box(-.35,1.5,8.6,.35,2,9.2,steel);for(const s of [-1,1])for(const z of [-6.9,8])m.tube(s*1.9,1.4,1.75,z,.14,.14,dark,0,0,0,6).tube(s*1.65,1.4,1.75,z,.14,.14,dark,0,0,0,6);
 for(const s of [-1,1])for(let k=0;k<6;k++)m.wheel(s*2.62,.95,-7+k*2.8,.36,.16,s,dark,rgb('#2c3238'),9); // old tyres along the side
 for(let k=0;k<2;k++)for(const s of [0,1])containerAt(m,s?.03:-2.45,.68,-6.8+k*6.4,containerPaint[(k*3+s*4+1)%6],true);P.barge=m.build(); // (one box on the other would not get under the bridges)
 // the motor boat: white and quick, with a tinted pane, soft seats, a steel rail round the bow and a large engine
 m=boatHull(new Mesh().as(SHINY),{L:7,W:2.5,H:.92,sheer:.32,stern:.84,side:rgb('#e8e6df'),bottom:navy,stripe:WHITE,rim:cream,inside:plank,floor:.42,deck:.58,n:16});
 {const f=[[-1.02,1,.95],[-.72,1.02,1.75],[.72,1.02,1.75],[1.02,1,.95]],g=[[-.86,1.52,.42],[-.62,1.58,1.05],[.62,1.58,1.05],[.86,1.52,.42]];for(let k=0;k<3;k++)m.quad(f[k],f[k+1],g[k+1],g[k],glass,-1);m.as(PAINT);for(let k=0;k<4;k++)m.beam(f[k],g[k],.022,steel);for(let k=0;k<3;k++)m.beam(g[k],g[k+1],.022,steel);}
 m.as(CLOTH);for(const x of [-.5,.5])m.box(x-.3,.42,-.95,x+.3,.8,-.4,cream).box(x-.3,.8,-1.08,x+.3,1.3,-.92,cream);m.box(-.95,.42,-2.95,.95,.8,-2.35,cream).box(-.95,.8,-3.1,.95,1.2,-2.92,red);
 m.as(PAINT);for(const s of [-1,1]){const r=[[s*1.05,1.32,1.9],[s*.66,1.42,2.75],[s*.12,1.5,3.5]];m.beam(r[0],r[1],.022,steel).beam(r[1],r[2],.022,steel).beam([s*1.05,1,1.9],r[0],.02,steel).beam([s*.66,1.08,2.75],r[1],.02,steel);}m.beam([.12,1.5,3.5],[-.12,1.5,3.5],.022,steel);
 m.as(SHINY).box(-.26,.75,-4.02,.26,1.45,-3.45,dark,0,0,0,.78).as(PAINT).box(-.1,-.3,-3.8,.1,.8,-3.56,dark);P.motor=m.build();
 // the sailing boat: a small keel boat with a cabin, a main sail with its battens and a red stripe, and a jib that fills on the same side
 m=boatHull(new Mesh().as(SHINY),{L:6.4,W:2.1,H:.7,sheer:.3,stern:.62,side:WHITE,bottom:rust,tint:1,stripe:cream,rim:plank,inside:plank,floor:.3,deck:.5,n:14});
 m.as(SHINY).loft([[-.35,.68,1.02,.62,.5],[1.1,.72,1.0,.46,.34],[1.55,.76,.8,.3,.22]],cream);for(const s of [-1,1])m.quad([s*.62,.78,-.15],[s*.53,.8,.8],[s*.45,.94,.75],[s*.54,.95,-.15],glass,-1);
 m.as(PAINT).tube(0,.7,8.5,.62,.055,.035,white,0,0,0,7).beam([0,1.32,.6],[.34,1.22,-2.45],.045,plank).beam([0,8.4,.62],[0,.85,3.35],.012,steel).beam([0,8.45,.6],[0,.75,-3.1],.012,steel);for(const s of [-1,1])m.beam([s*.42,5.6,.6],[0,5.6,.62],.02,white).beam([0,8.3,.6],[s*.42,5.6,.6],.01,steel).beam([s*.42,5.6,.6],[s*.98,.75,.35],.01,steel);m.beam([.05,.72,-2.9],[.18,.92,-1.9],.03,wood);
 m.as(CLOTH);{const foot=1.42,head=8.25,main=(f,u)=>[.52*Math.sin(f*Math.PI*.82+.12)*(1-u*.55)+.33*f*(1-u),mix(foot,head,u),mix(.55,-2.4+u**1.12*2.85,f)],jib=(f,u)=>[.42*Math.sin(f*Math.PI*.8+.1)*(1-u*.8)+.16*f*(1-u),mix(.95,7.4,u),mix(mix(3.25,.95,u),mix(.35,.88,u),f)];
  skin(m,main,4,10,(i,j)=>j===7?red:rgb('#efece2'));skin(m,jib,3,7,rgb('#e6e2d6'));for(const j of [2,4,6,8])for(let k=0;k<4;k++)m.beam(main(k/4,j/10),main((k+1)/4,j/10),.014,rgb('#b9b5a8'));}P.sail=m.build();
 // the small boats at the quays: rowing boats with their thwarts and oars
 const rowing=()=>{const m=boatHull(new Mesh().as(SHINY),{L:3.7,W:1.5,H:.46,sheer:.4,stern:.66,side:WHITE,bottom:rgb('#4a3a2c'),tint:1,rim:plank,inside:plank,floor:.12,n:12});m.as(PLANKS);for(const z of [-1.25,-.2,.8])m.box(-.62+Math.max(0,z)*.12,.32,z-.13,.62-Math.max(0,z)*.12,.37,z+.13,rgb('#a07c52'));for(const s of [-1,1])m.beam([s*.3,.42,-1.3],[s*.22,.42,1],.022,rgb('#b08a5a')).box(s*.3-.07,.4,-1.75,s*.3+.07,.43,-1.2,rgb('#b08a5a'));return m.build();};P.moored=rowing();P.rowing=rowing(); // (one that lies still, and one that somebody rows)
 // -- Bridges
 for(let kind=0;kind<4;kind++){
  const b={kind,n:kind>1?3:1,long:kind>1?110:26,crest:kind>1?6.4:lowCrest},L=b.long,n=kind>1?44:16,y=u=>deckRise(b,u),paint=[stone,green,white,rgb('#6f5a4a')][kind],rail=[pale,green,steel,dark][kind],body=[STONE,PAINT,CONCRETE,CONCRETE][kind];m=new Mesh().as(body);
  for(let k=0;k<n;k++){const a=k/n*L,c=(k+1)/n*L,ya=y(a),yc=y(c),la=underDeck(b,a),lc=underDeck(b,c);
   for(const s of [-1,1]){const q=[[s*8,la,a],[s*8,lc,c],[s*8,yc+.02,c],[s*8,ya+.02,a]];if(s<0)q.reverse();
    m.quad(...q,paint);
    if(kind===0){for(const [x0,x1] of [[7.62,8.05]]){const g=[[s*x0,ya,a],[s*x0,yc,c],[s*x0,yc+.95,c],[s*x0,ya+.95,a]],o=[[s*x1,ya-.1,a],[s*x1,yc-.1,c],[s*x1,yc+.95,c],[s*x1,ya+.95,a]];m.quad(...(s>0?g.reverse():g),pale);m.quad(...(s>0?o:o.reverse()),pale);m.quad(...[[s*x0,ya+.95,a],[s*x1,ya+.95,a],[s*x1,yc+.95,c],[s*x0,yc+.95,c]][s>0?'reverse':'slice'](),white);}}
    else{m.as(PAINT).beam([s*7.85,ya+1.05,a],[s*7.85,yc+1.05,c],.05,rail).beam([s*7.85,ya+.55,a],[s*7.85,yc+.55,c],.025,rail).beam([s*7.85,ya,a],[s*7.85,ya+1.05,a],.04,rail);if(kind>1||kind===1)m.box(s*8-.12,ya-DECK*.8,a,s*8+.12,ya-.1,a+.25,rail);m.as(body);}}
   m.quad([-8,la,a],[8,la,a],[8,lc,c],[-8,lc,c],paint.map(v=>v*(kind===0?.7:.55)));}
  m.as(kind===0?PLASTER:CONCRETE);if(kind===0)for(const s of [-1,1])for(const u of [6.5,19.5]){const h=y(u)+.95;m.box(s*7.84-.28,h,u-.28,s*7.84+.28,h+.4,u+.28,pale).beam([s*7.84,h+.4,u],[s*7.84,h+2.5,u],.05,dark).ball(s*7.84,h+2.7,u,.22,.26,.22,[.8,.74,.58],0,0,0,7,5);} // lamps on the parapet
  if(kind>1)for(const p of kind===2?[]:[.5])for(const s of [-1,1])m.box(s*3-1,WATER-.2,p*L-1,s*3+1,y(p*L)-DECK,p*L+1,conc);
  for(const [x0,y0,u0,x1,y1,u1,r] of bridgeFrame(b))m.as(kind===3&&r>.5?STONE:kind===2&&r>.5?CONCRETE:PAINT).beam([x0,y0,u0],[x1,y1,u1],r,r<.1?dark:kind===3&&r>.5?stone:paint);
  m.as(CONCRETE);
  if(kind===3)for(const p of [.22,.78])for(const s of [-1,1])m.box(s*6.6-1.3,21.6,p*L-1.3,s*6.6+1.3,23,p*L+1.3,pale,0,0,0,.6);
  if(kind===2)for(const p of [.27,.73])for(const s of [-1,1])m.box(s*7.6-1.4,WATER-.2,p*L-1.6,s*7.6+1.4,WATER+1,p*L+1.6,conc);
  P['bridge'+kind]=m.build();
 }
 waterCraft.push(P.tour,P.barge,P.rowing,P.motor,P.sail);
 for(const k of ['container','crate','silo','gantry','ship','coaster','truck','spire','onion','cross','tvtower','mushroom','flag','moored',...smallPlaces,'wheel','bridge0','bridge1','bridge2','bridge3'])statics.push(P[k]);
 moving.push(P.rim,P.gondola,P.tour,P.barge,P.motor,P.sail,P.rowing);
}
// Writes down the models of a block for fillStatics (render.js). Returns how high the highest reaches.
const placeTall={spire:0,onion:0,tvtower:66,mushroom:34,gantry:41,ship:16,coaster:10,wheel:34,silo:0,container:0};
function packPlaces(b,put){
 let top=0;for(const [name,x,y,z,yaw,sx,sy,sz,c] of b.extra){const paint=placePaint[name];put('P'+name,x,y,z,yaw,sx,sy,sz,paint?paint[c%paint.length]:WHITE,MADE);top=Math.max(top,y+(placeTall[name]||3)+(name==='spire'||name==='onion'||name==='silo'?sy:0));}
 return top;
}
const tallPlaces=['container','silo','gantry','ship','coaster','spire','onion','cross','tvtower','mushroom','wheel'];
function fillPlaces(g){
 for(const n of tallPlaces)if(g['P'+n])appendInst(placeMeshes[n==='container'&&g.d>(gfx?1.6:2.6)?'crate':n],g['P'+n]);
 if(g.d<sight.lamps)for(const n of ['truck','flag','goal','play','moored'])if(g['P'+n])appendInst(placeMeshes[n],g['P'+n]);
 if(g.d<sight.small)for(const n of smallPlaces)if(n!=='goal'&&n!=='play'&&g['P'+n])appendInst(placeMeshes[n],g['P'+n]);
}
// ---- The bridges that can be seen. Their road is ground like all other ground, only bent: drawDecks() is called while the ground is drawn (gl.js).
const nearBridges=[],deckBuffers=[];
function fillBridges(keep){
 nearBridges.length=0;const far=sight.blocks*tile;
 for(const b of bridges){const wrapTo=(v,o)=>v+CITY*Math.round((o/tile-v)/CITY),x=wrapTo(b.east?b.col:b.line,bird.x)*tile,z=wrapTo(b.east?b.line:b.row,bird.z)*tile;
  if(Math.abs(x-bird.x)>far+60||Math.abs(z-bird.z)>far+60)continue;const g={x:b.east?x+8+b.long/2:x,z:b.east?z:z+8+b.long/2,top:b.kind===2?74:b.kind===3?46:14,r:Math.hypot(b.long/2+2,b.kind>1?22:9)};if(!keep(g))continue;
  nearBridges.push([b,b.east?x+8:x,b.east?z:z+8]);placeMeshes['bridge'+b.kind].add(b.east?x+8:x,0,b.east?z:z+8,b.east?Math.PI/2:0,1,1,1,WHITE,MADE);}
}
function drawDecks(at){
 for(const [b,x,z] of nearBridges){const k=b.n>1?1:0;let d=deckBuffers[k];
  if(!d){const v=[],n=k?48:14,p=(s,u)=>v.push(s*8,deckRise(b,u),u);for(let i=0;i<n;i++){const a=i/n*b.long,c=(i+1)/n*b.long;p(-1,a);p(1,a);p(1,c);p(-1,a);p(1,c);p(-1,c);}
   d=deckBuffers[k]={vao:gl.createVertexArray(),n:v.length/3};gl.bindVertexArray(d.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);attribs([[0,3,0]],3,0);}
  gl.bindVertexArray(d.vao);gl.uniform4f(at,x,0,z,b.east?2:1);gl.drawArrays(gl.TRIANGLES,0,d.n);}
}
// The things that move by themselves: the wheel, and the boats on the river.
function drawPlaces(){
 for(let i=Math.floor(bird.x/tile)-7;i<=Math.floor(bird.x/tile)+7;i++)for(let j=Math.floor(bird.z/tile)-7;j<=Math.floor(bird.z/tile)+7;j++){
  if(landmarkOf.get(cityAt(i,j))!==ZONE.green)continue;const b=block(i,j),x=b.x+21,z=b.z+21;if(!inView(x,bigWheel.y,z,20))continue;
  placeMeshes.rim.add(x,bigWheel.y,z,0,1,1,1,WHITE,MADE,0,0,-wheelTurn(),0);for(let k=0;k<bigWheel.n;k++){const p=gondolaAt(b,k);placeMeshes.gondola.add(...p,0,1,1,1,gondolaPaint[k%4],MADE);}}
 for(const b of boats){if(!inView(b.x,b.y+2,b.z,b.kind===1?12:9))continue;waterCraft[b.kind].add(b.x,b.y+.05*Math.sin(elapsed*1.3+b.n),b.z,b.yaw,1,1,1,boatPaint[(b.n%5+5)%5],MADE);}
}
