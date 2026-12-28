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
const underDeck=(b,u)=>b.kind===0?Math.min(deckRise(b,u)-DECK,WATER+4.05*Math.sqrt(Math.max(0,1-((u/b.long)*2-1)**2))):deckRise(b,u)-DECK;
// Where a ball of radius r at x,y,z touches the frame of the bridge it is over.
function frameHit(x,y,z,r){
 if(y>39||deckAt(x,z)===null)return null;const b=overBridge,i=Math.floor(x/tile),j=Math.floor(z/tile);
 const line=v=>Math.round(v/tile)*tile,X=b.east?-(z-line(z)):x-line(x),U=b.east?x-i*tile-8:((j-b.row)&63)*tile+z-j*tile-8;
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
// ---- The models.
const placeMeshes={},smallPlaces=['play','dryer','pool','jump','grill','goal','duck','buoy','fountain'],waterCraft=[];
const containerPaint=['#8f3f2e','#2d526b','#3d6b4d','#b07a2c','#83888d','#5f3a50'].map(rgb),siloPaint=['#bcbdb9','#aca695','#93a0a1'].map(rgb),boatPaint=['#e4e1d8','#2f4f6b','#8c3b30','#4d6b58','#d0b06a'].map(rgb),playPaint=['#b8443a','#2f6f9f','#c79a2f','#3d8f6f'].map(rgb),gondolaPaint=['#c8443a','#e0b23a','#2f6f9f','#3d8f6f'].map(rgb);
const placePaint={container:containerPaint,silo:siloPaint,moored:boatPaint,play:playPaint};
// A round thing turned on a lathe: [radius, height] from the bottom up, each stretch with a colour of its own. sharp: every edge is an edge.
function spun(m,cx,cz,prof,col,n=16,t=0){
 for(let k=1;k<prof.length;k++){const [r0,y0]=prof[k-1],[r1,y1]=prof[k],l=Math.hypot(r1-r0,y1-y0)||1,ny=(r0-r1)/l,nr=(y1-y0)/l,c=typeof col==='function'?col(k-1):col;
  for(let i=0;i<n;i++){const P=(q,r,y)=>[[cx+Math.cos(q*tau/n)*r,y,cz+Math.sin(q*tau/n)*r],[Math.cos(q*tau/n)*nr,ny,Math.sin(q*tau/n)*nr]],a=P(i,r0,y0),b=P(i+1,r0,y0),d=P(i+1,r1,y1),e=P(i,r1,y1);
   for(const q of r1<.01?[a,b,d]:r0<.01?[a,d,e]:[a,b,d,a,d,e])m.v(q[0],q[1],c,t);}}
 return m;
}
function forgePlaces(){ // made once, with the other models
 const P=placeMeshes,steel=rgb('#8b9094'),dark=rgb('#26292c'),white=rgb('#dedcd4'),stone=rgb('#7d776c'),pale=rgb('#a59f92'),wood=rgb('#7d5a38'),copper=rgb('#5f8f7d'),red=rgb('#a8362a'),yellow=rgb('#d9a520'),conc=rgb('#a7a49b'),glass=rgb('#22303a'),green=rgb('#33523f');
 const T=spun;let m;
 // -- The harbour
 m=new Mesh();for(const s of [-1,1])for(let k=0;k<13;k++){const x0=-3.05+k*6.1/13,x1=x0+6.1/13,o=k%2?1.2:1.16,c=k%2?[1,1,1]:[.8,.8,.8];const q=[[x0,.12,s*o],[x1,.12,s*o],[x1,2.48,s*o],[x0,2.48,s*o]];if(s<0)q.reverse();m.quad(...q,c,1);}
 m.box(-3.05,0,-1.22,3.05,.14,1.22,[.62,.62,.62],1).box(-3.05,2.46,-1.22,3.05,2.6,1.22,[.9,.9,.9],1).box(-3.05,.14,-1.2,-3,2.46,1.2,[.85,.85,.85],1).box(3,.14,-1.2,3.05,2.46,1.2,[.85,.85,.85],1);
 for(const z of [-.9,-.35,.35,.9])m.box(3.05,.2,z-.03,3.1,2.4,z+.03,steel);m.box(3.05,.2,-.015,3.07,2.4,.015,dark);P.container=m.build();
 m=new Mesh();T(m,0,0,[[3.4,0],[3.4,.86],[3.46,.86],[3.46,.9],[1.1,1.03],[1.1,1.07],[0,1.07]],k=>k<2?[1,1,1]:[.85,.85,.85],18,1);m.beam([3.55,0,.25],[3.55,1.02,.25],.04,steel).beam([3.55,0,-.25],[3.55,1.02,-.25],.04,steel);P.silo=m.build(); // (one metre high: stretched)
 m=new Mesh(); // the big crane: legs, a beam with a cab under it, and the jib of a smaller crane on top
 for(const x of [-10.5,10.5])for(const z of [-7,7]){m.box(x-1,0,z-1,x+1,1.2,z+1,dark);m.beam([x,1.2,z],[x*.96,31,z*.55],.62,yellow);}
 for(const x of [-10.5,10.5]){m.beam([x,9,-6.6],[x,9,6.6],.35,yellow).beam([x,9,-6.4],[x*.98,20,5],.22,yellow).beam([x,9,6.4],[x*.98,20,-5],.22,yellow).beam([x,20,-5.2],[x,20,5.2],.3,yellow);}
 for(const z of [-3.4,3.4]){m.box(-17,31,z-.55,17,34.2,z+.55,yellow);for(let k=0;k<11;k++)m.box(-16+k*3,31.4,z+(z>0?.56:-.6),-15.6+k*3,33.8,z+(z>0?.6:-.56),[.45,.34,.07]);}
 for(const x of [-17,17])m.box(x-.3,31.2,-3.4,x+.3,34,3.4,yellow);m.box(-3,34.2,-3.9,3,36.4,3.9,white).box(4,28.4,-1.4,7,30.9,1.4,white).box(3.96,29,-1.2,7.04,30.5,1.42,glass,-1);
 for(const [x,z] of [[-6,-1],[-6,1]])m.beam([x,31,z],[x,14,z],.05,dark);m.box(-7,13,-1.3,-5,14,1.3,red).box(-16.6,32,-3.98,-8.6,33.6,-3.95,white).box(8.6,32,3.95,16.6,33.6,3.98,white);P.gantry=m.build();
 m=new Mesh();m.box(-1.25,1,-4.8,1.25,3.8,2.4,WHITE,1).box(-1.2,.7,-4.8,1.2,1,5,dark).box(-1.2,.7,2.9,1.2,3,5.1,red).box(-1.1,1.9,5.08,1.1,2.8,5.13,glass,-1).box(-1.23,2,3.6,1.23,2.75,4.8,glass,-1);for(const z of [-3.6,-2.4,3.9])for(const s of [-1,1])m.wheel(s*1.05,.5,z,.5,.32,s,dark,steel,8);P.truck=m.build();
 // -- Churches, towers
 m=new Mesh();T(m,0,0,[[.76,0],[.7,.03],[.06,1],[0,1]],k=>k<1?stone:copper,4);P.spire=m.build(); // a square spire, one metre wide and high: turned an eighth when it is placed
 m=new Mesh();T(m,0,0,[[.62,0],[.62,.03],[.56,.05],[.66,.17],[.68,.25],[.55,.37],[.33,.45],[.28,.5],[.28,.62],[.36,.66],[.37,.71],[.25,.79],[.09,.86],[.04,.9],[0,1]],k=>k===8?dark:copper,12);P.onion=m.build();
 m=new Mesh();T(m,0,0,[[5,0],[4.2,3],[2.6,14],[2.2,40],[2.6,40.6],[7.9,42.4],[8,43],[7.8,45.6],[7,47],[3,48],[1.2,48.4],[1,51],[.5,51.2],[.45,58],[.22,58.2],[.2,66],[0,66]],k=>k<3?conc:k===6?glass:k<10?white:k<12?red:k===12?white:k===13?red:k===14?white:red,20,0);
 for(let k=0;k<10;k++){const a=k*tau/10;m.beam([Math.cos(a)*7.95,43,Math.sin(a)*7.95],[Math.cos(a)*7.85,45.6,Math.sin(a)*7.85],.07,white);}for(let k=0;k<3;k++){const a=k*tau/3;m.beam([Math.cos(a)*8.2,0,Math.sin(a)*8.2],[Math.cos(a)*2.4,17,Math.sin(a)*2.4],.7,conc);}P.tvtower=m.build();
 m=new Mesh();T(m,0,0,[[3.2,0],[2.5,2],[2.2,17],[2.6,21],[5,24.6],[8.6,28.4],[9.2,29.4],[9.2,31.4],[8.8,32],[1.2,32.4],[1.2,33.4],[0,33.4]],k=>k===6?red:k<5?conc:k===5?pale:white,20);for(let k=0;k<12;k++){const a=k*tau/12;m.beam([Math.cos(a)*2.6,20.5,Math.sin(a)*2.6],[Math.cos(a)*8.6,28.2,Math.sin(a)*8.6],.17,conc);}P.mushroom=m.build();
 // -- Gardens, estates and parks
 m=new Mesh();m.box(-2.3,.02,-1.35,2.3,.1,1.35,pale).box(-2,.1,-1.05,2,.13,1.05,rgb('#3f9fb0'),-1).box(-2.3,.1,-1.35,2.3,.2,-1.05,white).box(-2.3,.1,1.05,2.3,.2,1.35,white).box(-2.3,.1,-1.05,-2,.2,1.05,white).box(2,.1,-1.05,2.3,.2,1.05,white).beam([1.5,.1,1.2],[1.5,.95,1.2],.03,steel).beam([1.1,.1,1.2],[1.1,.95,1.2],.03,steel);
 T(m,-.9,.2,[[.2,.16],[.42,.22],[.42,.28],[.2,.3]],yellow,8);P.pool=m.build();
 m=new Mesh();T(m,0,0,[[1.95,.78],[2,.86],[1.95,.92],[1.62,.93]],rgb('#2f6f9f'),14);T(m,0,0,[[1.62,.9],[0,.88]],dark,14);for(let k=0;k<6;k++){const a=k*tau/6;m.beam([Math.cos(a)*1.9,0,Math.sin(a)*1.9],[Math.cos(a)*1.9,k%2?.85:.85,Math.sin(a)*1.9],.035,steel);}P.jump=m.build();
 m=new Mesh();T(m,0,0,[[.05,.62],[.3,.7],[.36,.86],[.36,.88],[0,.88]],dark,8);for(let k=0;k<3;k++){const a=k*tau/3;m.beam([Math.cos(a)*.34,0,Math.sin(a)*.34],[Math.cos(a)*.16,.72,Math.sin(a)*.16],.02,steel);}m.box(-.2,.89,-.1,-.05,.93,.12,rgb('#8a4a2c')).box(.02,.89,-.14,.12,.93,.14,rgb('#a0522d')).box(.6,.6,-.3,1.5,.66,.3,wood).box(.7,0,-.2,.76,.6,.2,wood).box(1.34,0,-.2,1.4,.6,.2,wood);P.grill=m.build();
 m=new Mesh();m.beam([0,0,0],[0,8.2,0],.05,white);T(m,0,0,[[.09,8.2],[.09,8.36],[0,8.42]],yellow,6);{const blue=rgb('#1f5f9f'),gold=rgb('#e2b01c'),w=x=>.16*Math.sin(x*3.1)*x;for(let k=0;k<6;k++){const x0=.06+k*.4,x1=x0+.4;for(const [y0,y1,c] of [[6.5,7.05,blue],[7.05,7.35,gold],[7.35,7.9,blue]]){const col=k===2?gold:c;m.quad([x0,y0,w(x0)],[x1,y0,w(x1)],[x1,y1,w(x1)],[x0,y1,w(x0)],col);}}}P.flag=m.build();
 m=new Mesh();m.box(-2.6,0,-1,-.6,1.5,1,wood,0,0,0,1).box(-2.7,1.5,-1.1,-.5,1.62,1.1,wood);for(const [x,z] of [[-2.55,-.95],[-.65,-.95],[-2.55,.95],[-.65,.95]])m.beam([x,0,z],[x,2.7,z],.06,wood);m.quad([-2.8,2.5,-1.2],[-2.8,2.5,1.2],[-1.6,3.3,1.2],[-1.6,3.3,-1.2],WHITE,1);m.quad([-.4,2.5,1.2],[-.4,2.5,-1.2],[-1.6,3.3,-1.2],[-1.6,3.3,1.2],[.85,.85,.85],1);
 m.quad([-.5,1.55,-.35],[-.5,1.55,.35],[2.4,.2,.35],[2.4,.2,-.35],steel).box(-.5,1.55,-.4,.0,1.8,-.35,WHITE,1).box(-.5,1.55,.35,.0,1.8,.4,WHITE,1); // a slide
 for(const s of [-1,1])for(const w of [-1,1])m.beam([4.4+s*1.7,0,w*1],[4.4+s*1.7,2.45,0],.055,WHITE,1);m.beam([2.7,2.45,0],[6.1,2.45,0],.055,WHITE,1);for(const x of [3.7,5.1]){for(const s of [-.2,.2])m.beam([x+s,2.42,0],[x+s,.55,.12*(x>4?1:-1)],.012,dark);m.box(x-.24,.5,-.1+.12*(x>4?1:-1),x+.24,.56,.1+.12*(x>4?1:-1),dark);}P.play=m.build();
 m=new Mesh();m.beam([0,0,0],[0,2.15,0],.045,steel);for(let k=0;k<4;k++){const a=k*tau/4+.4;m.beam([0,2.05,0],[Math.cos(a)*1.8,1.95,Math.sin(a)*1.8],.02,steel);}
 for(let k=0;k<4;k++){const a=k*tau/4+.4,b=(k+1)*tau/4+.4,c=[white,rgb('#5f86a3'),rgb('#c98f86'),rgb('#d6c48a')][k];for(let q=0;q<3;q++){const t0=.12+q*.27,t1=t0+.2,h=q%2?.55:.8,p=t=>[mix(Math.cos(a),Math.cos(b),t)*1.7,mix(Math.sin(a),Math.sin(b),t)*1.7];const [x0,z0]=p(t0),[x1,z1]=p(t1);m.quad([x0,1.95-h,z0],[x1,1.95-h,z1],[x1,1.95,z1],[x0,1.95,z0],q===1?white:c);}}P.dryer=m.build();
 m=new Mesh();for(const s of [-1,1])m.beam([s*2.6,0,0],[s*2.6,2.1,0],.06,white).beam([s*2.6,2.1,0],[s*2.6,1.5,-.9],.03,steel).beam([s*2.6,1.5,-.9],[s*2.6,0,-1.3],.03,steel);m.beam([-2.6,2.1,0],[2.6,2.1,0],.06,white).beam([-2.6,.03,-1.3],[2.6,.03,-1.3],.03,steel);
 for(let k=0;k<=14;k++){const x=-2.6+k*5.2/14;m.beam([x,2.08,0],[x,1.5,-.9],.008,white).beam([x,1.5,-.9],[x,.03,-1.3],.008,white);}for(let k=1;k<6;k++)m.beam([-2.6,k*.28,-1.3+k*.075],[2.6,k*.28,-1.3+k*.075],.008,white);P.goal=m.build();
 m=new Mesh();for(const [x,z,s,c] of [[0,0,1,green],[1.1,.5,.8,wood],[-.6,1.3,.45,rgb('#c9b26a')],[-.2,1.7,.45,rgb('#c9b26a')],[-1,1.7,.45,rgb('#c9b26a')]]){m.ball(x,.1*s,z,.17*s,.13*s,.3*s,rgb('#8c857a'),0,0,0,6,4).ball(x,.32*s,z+.24*s,.08*s,.09*s,.1*s,c,0,0,0,6,4).box(x-.03*s,.29*s,z+.32*s,x+.03*s,.32*s,z+.42*s,yellow);}P.duck=m.build();
 m=new Mesh();T(m,0,0,[[1.6,0],[1.6,.45],[1.35,.45],[1.35,.3],[.3,.3],[.25,1],[.8,1.1],[.85,1.2],[0,1.15]],k=>k===3?rgb('#4d6f78'):pale,12);for(let k=0;k<8;k++){const a=k*tau/8;for(let q=0;q<4;q++){const r=.1+q*.27,y=2+.9*q*.27*2-1.6*(q*.27*2)**2,r1=r+.27,q1=q+1,y1=2+.9*q1*.54-1.6*(q1*.54)**2;m.beam([Math.cos(a)*r,Math.max(.3,y),Math.sin(a)*r],[Math.cos(a)*r1,Math.max(.3,y1),Math.sin(a)*r1],.03,[.55,.62,.66]);}}P.fountain=m.build();
 m=new Mesh();m.box(-.05,0,-.04,.05,1.5,.04,wood);{const n=10;for(let k=0;k<n;k++){const p=(q,r)=>[Math.cos(q*tau/n)*r,1.15+Math.sin(q*tau/n)*r,.09];m.quad(p(k,.2),p(k+1,.2),p(k+1,.34),p(k,.34),k%5<1?white:rgb('#c9501f'));}}m.box(-.3,1.5,-.05,.3,1.56,.12,wood);P.buoy=m.build();
 // -- The big wheel: the frame, the part that turns, and a gondola
 m=new Mesh();for(const s of [-1,1]){for(const w of [-1,1])m.beam([s*3.2,0,w*7.5],[s*1.5,bigWheel.y,w*.3],.26,white);m.beam([s*2.55,6.5,-4.9],[s*2.55,6.5,4.9],.12,white);}m.beam([-1.9,bigWheel.y,0],[1.9,bigWheel.y,0],.5,red).box(-3.5,0,-3,3.5,.5,3,wood).box(3.6,0,-1,5.2,2.4,1,red).box(3.5,2.4,-1.1,5.3,2.6,1.1,white);P.wheel=m.build();
 m=new Mesh();for(const s of [-.7,.7]){const n=36;for(let k=0;k<n;k++){const p=q=>[s,-Math.cos(q*tau/n)*bigWheel.r,Math.sin(q*tau/n)*bigWheel.r];m.beam(p(k),p(k+1),.13,white);}
  for(let k=0;k<bigWheel.n;k++){const a=k*tau/bigWheel.n;m.beam([s,-Math.cos(a)*.8,Math.sin(a)*.8],[s,-Math.cos(a)*bigWheel.r,Math.sin(a)*bigWheel.r],.07,k%2?red:white);}}
 for(let k=0;k<bigWheel.n*2;k++){const a=k*tau/bigWheel.n/2;m.beam([-.7,-Math.cos(a)*bigWheel.r,Math.sin(a)*bigWheel.r],[.7,-Math.cos(a)*bigWheel.r,Math.sin(a)*bigWheel.r],.06,white);m.ball(.86,-Math.cos(a)*bigWheel.r,Math.sin(a)*bigWheel.r,.12,.12,.12,[1,.8,.4],0,0,0,5,3);}P.rim=m.build();
 m=new Mesh();T(m,0,0,[[.3,-2.3],[1.05,-1.9],[1.15,-1.45],[1.1,-1.4],[.95,-1.75],[0,-1.8]],k=>[1,1,1],10,1);T(m,0,0,[[1.25,-.42],[.7,-.12],[0,0]],k=>k?[.8,.8,.8]:[1,1,1],10,1);for(let k=0;k<4;k++){const a=k*tau/4;m.beam([Math.cos(a)*1.05,-1.5,Math.sin(a)*1.05],[Math.cos(a)*1.05,-.38,Math.sin(a)*1.05],.03,white);}P.gondola=m.build();
 // -- Boats, their bows towards +z and the water at 0
 const hull=(m,l,w,h,col,t)=>{const s=[[-.5,.82,.0],[-.42,.94,0],[.1,1,0],[.3,.86,.05],[.42,.52,.12],[.5,.05,.2]].map(([z,k,u])=>[z*l,-.3,h*(1+u),w/2*k*.8,w/2*k]);m.loft(s,col,t);return m;};
 m=hull(new Mesh(),15,4.4,.75,rgb('#e4e1d8'));hull(m,15.1,4.46,.3,rgb('#1f3f5f'));m.box(-1.95,.75,-6.6,1.95,.82,5,wood);for(let k=0;k<5;k++)m.box(-1.6,.82,-5.5+k*2,1.6,1.15,-5.05+k*2,rgb('#a8362a'));
 for(const s of [-1,1]){m.box(s*2-.03,.8,-6.6,s*2+.03,1.25,4.4,rgb('#1f3f5f'));for(let k=0;k<4;k++)m.beam([s*1.95,.8,-6.2+k*3.4],[s*1.95,1.6,-6.2+k*3.4],.035,white);m.beam([s*1.95,1.6,-6.2],[s*1.95,1.6,4],.03,white);}m.box(-.9,.8,5.1,.9,1.35,5.3,white).beam([0,.8,-7],[0,2.3,-7],.03,steel).quad([0,1.7,-7],[0,1.7,-8],[0,2.25,-8],[0,2.25,-7],rgb('#1f5f9f')).quad([0,1.9,-7],[0,1.9,-8],[0,2.02,-8],[0,2.02,-7],yellow);P.tour=m.build();
 m=hull(new Mesh(),21,5.2,1.1,rgb('#2c3238'));hull(m,21.1,5.26,.35,rgb('#7a2c24'));m.box(-2,1.1,-9.6,2,2.4,-7.3,white).box(-2.03,1.6,-9,2.03,2.15,-7.27,glass,-1).box(-2.2,2.4,-9.8,2.2,2.5,-7.1,rgb('#7a2c24')).tube(1.3,2.4,3.2,-9.2,.16,.16,dark,0,0,0,7);
 for(let k=0;k<4;k++)for(const s of [-1,1]){const c=containerPaint[(k*2+(s>0?1:0))%6];if(k*2+s===3)continue;m.box(s*1.15-1.08,1.1,-6.6+k*3.5,s*1.15+1.08,2.9,-3.3+k*3.5,c);for(let q=0;q<6;q++)m.box(s*1.15+s*1.08-.03,1.2,-6.4+k*3.5+q*.55,s*1.15+s*1.08+.03,2.8,-6.2+k*3.5+q*.55,c.map(v=>v*.8));}P.barge=m.build();
 m=hull(new Mesh(),7,2.5,.85,rgb('#e8e6df'));hull(m,7.05,2.54,.35,WHITE,1);m.box(-.85,.7,-2.8,.85,.8,.9,wood).box(-.8,.8,-2.7,.8,1.15,-2.2,rgb('#e8e6df')).quad([-.9,.95,.9],[.9,.95,.9],[.75,1.5,.4],[-.75,1.5,.4],glass,-1).box(-.3,.4,-3.95,.3,1.25,-3.5,dark);P.motor=m.build();
 m=hull(new Mesh(),6,2.2,.6,WHITE,1);m.box(-.7,.55,-2.2,.7,.62,.6,wood).beam([0,.5,.7],[0,8.4,.7],.05,white).beam([0,1.25,.7],[0,1.15,-2.3],.04,wood);{const n=7;for(let k=0;k<n;k++){const y0=1.35+k*6.8/n,y1=1.35+(k+1)*6.8/n,z=y=>-2.25+(y-1.35)/6.8*2.85,b=y=>.42*Math.sin((y-1.35)/6.8*Math.PI*.9+.2);for(const [f0,f1] of [[0,.5],[.5,1]]){const q=(y,f)=>[b(y)*Math.sin(f*Math.PI)*1.1,y,mix(.66,z(y),f)];m.quad(q(y0,f0),q(y0,f1),q(y1,f1),q(y1,f0),k===4?red:rgb('#efece2'));}}
  for(let k=0;k<5;k++){const y0=.8+k*1.2,y1=y0+1.2,e=y=>mix(2.9,.75,(y-.8)/6),l=y=>mix(.9,.72,(y-.8)/6);m.quad([.1,y0,l(y0)],[.0,y0,e(y0)],[.0,y1,e(y1)],[.1,y1,l(y1)],rgb('#e6e2d6'));}}P.sail=m.build();
 P.moored=new Mesh().loft([[-1.7,.02,.5,.2,.4],[-.9,0,.52,.55,.78],[.9,0,.52,.55,.78],[1.8,.12,.58,.08,.16]],WHITE,1).box(-.6,.3,-.2,.6,.36,.1,[.6,.6,.6],1).box(-.62,.3,.8,.62,.36,1.05,[.6,.6,.6],1).build();
 // -- Bridges
 for(let kind=0;kind<4;kind++){
  const b={kind,n:kind>1?3:1,long:kind>1?110:26,crest:kind>1?6.4:1.75},L=b.long,n=kind>1?44:16,y=u=>deckRise(b,u),paint=[stone,green,white,rgb('#6f5a4a')][kind],rail=[pale,green,steel,dark][kind];m=new Mesh();
  for(let k=0;k<n;k++){const a=k/n*L,c=(k+1)/n*L,ya=y(a),yc=y(c),la=underDeck(b,a),lc=underDeck(b,c);
   for(const s of [-1,1]){const q=[[s*8,la,a],[s*8,lc,c],[s*8,yc+.02,c],[s*8,ya+.02,a]];if(s<0)q.reverse();
    if(kind===0){const h=Math.max(1,Math.ceil((ya-la)/.55));for(let r=0;r<h;r++){const t0=r/h,t1=(r+1)/h,w=.82+.3*hash(k,r,s+9);m.quad(...[[s*8,mix(la,ya,t0),a],[s*8,mix(lc,yc,t0),c],[s*8,mix(lc,yc,t1),c],[s*8,mix(la,ya,t1),a]][s<0?'reverse':'slice'](),paint.map(v=>v*w));}}else m.quad(...q,paint);
    if(kind===0){for(const [x0,x1] of [[7.62,8.05]]){const g=[[s*x0,ya,a],[s*x0,yc,c],[s*x0,yc+.95,c],[s*x0,ya+.95,a]],o=[[s*x1,ya-.1,a],[s*x1,yc-.1,c],[s*x1,yc+.95,c],[s*x1,ya+.95,a]];m.quad(...(s>0?g.reverse():g),pale);m.quad(...(s>0?o:o.reverse()),pale);m.quad(...[[s*x0,ya+.95,a],[s*x1,ya+.95,a],[s*x1,yc+.95,c],[s*x0,yc+.95,c]][s>0?'reverse':'slice'](),white);}}
    else{m.beam([s*7.85,ya+1.05,a],[s*7.85,yc+1.05,c],.05,rail).beam([s*7.85,ya+.55,a],[s*7.85,yc+.55,c],.025,rail).beam([s*7.85,ya,a],[s*7.85,ya+1.05,a],.04,rail);if(kind>1||kind===1)m.box(s*8-.12,ya-DECK*.8,a,s*8+.12,ya-.1,a+.25,rail);}}
   m.quad([-8,la,a],[8,la,a],[8,lc,c],[-8,lc,c],paint.map(v=>v*(kind===0?.7:.55)));}
  if(kind===0)for(const s of [-1,1])for(const u of [6.5,19.5]){const h=y(u)+.95;m.box(s*7.84-.28,h,u-.28,s*7.84+.28,h+.4,u+.28,pale).beam([s*7.84,h+.4,u],[s*7.84,h+2.5,u],.05,dark).ball(s*7.84,h+2.7,u,.22,.26,.22,[.8,.74,.58],0,0,0,7,5);} // lamps on the parapet
  if(kind>1)for(const p of kind===2?[]:[.5])for(const s of [-1,1])m.box(s*3-1,WATER-.2,p*L-1,s*3+1,y(p*L)-DECK,p*L+1,conc);
  for(const [x0,y0,u0,x1,y1,u1,r] of bridgeFrame(b))m.beam([x0,y0,u0],[x1,y1,u1],r,r<.1?dark:kind===3&&r>.5?stone:paint);
  if(kind===3)for(const p of [.22,.78])for(const s of [-1,1])m.box(s*6.6-1.3,21.6,p*L-1.3,s*6.6+1.3,23,p*L+1.3,pale,0,0,0,.6);
  if(kind===2)for(const p of [.27,.73])for(const s of [-1,1])m.box(s*7.6-1.4,WATER-.2,p*L-1.6,s*7.6+1.4,WATER+1,p*L+1.6,conc);
  P['bridge'+kind]=m.build();
 }
 waterCraft.push(P.tour,P.barge,M.boat,P.motor,P.sail);
 for(const k of ['container','silo','gantry','truck','spire','onion','tvtower','mushroom','flag','moored',...smallPlaces,'wheel','bridge0','bridge1','bridge2','bridge3'])statics.push(P[k]);
 moving.push(P.rim,P.gondola,P.tour,P.barge,P.motor,P.sail);
}
// Writes down the models of a block for fillStatics (render.js). Returns how high the highest reaches.
const placeTall={spire:0,onion:0,tvtower:66,mushroom:34,gantry:37,wheel:34,silo:0,container:0};
function packPlaces(b,put){
 let top=0;for(const [name,x,y,z,yaw,sx,sy,sz,c] of b.extra){const paint=placePaint[name];put('P'+name,x,y,z,name==='spire'?tau/8:yaw,sx,sy,sz,paint?paint[c%paint.length]:WHITE);top=Math.max(top,y+(placeTall[name]||3)+(name==='spire'||name==='onion'||name==='silo'?sy:0));}
 return top;
}
const tallPlaces=['container','silo','gantry','spire','onion','tvtower','mushroom','wheel'];
function fillPlaces(g){
 for(const n of tallPlaces)if(g['P'+n])appendInst(placeMeshes[n],g['P'+n]);
 if(g.d<sight.lamps)for(const n of ['truck','flag','goal','play','moored'])if(g['P'+n])appendInst(placeMeshes[n],g['P'+n]);
 if(g.d<sight.small)for(const n of smallPlaces)if(n!=='goal'&&n!=='play'&&g['P'+n])appendInst(placeMeshes[n],g['P'+n]);
}
// ---- The bridges that can be seen. Their road is ground like all other ground, only bent: drawDecks() is called while the ground is drawn (gl.js).
const nearBridges=[],deckBuffers=[];
function fillBridges(keep){
 nearBridges.length=0;const far=sight.blocks*tile;
 for(const b of bridges){const wrapTo=(v,o)=>v+CITY*Math.round((o/tile-v)/CITY),x=wrapTo(b.east?b.col:b.line,bird.x)*tile,z=wrapTo(b.east?b.line:b.row,bird.z)*tile;
  if(Math.abs(x-bird.x)>far+60||Math.abs(z-bird.z)>far+60)continue;const g={x:b.east?x+8+b.long/2:x,z:b.east?z:z+8+b.long/2,top:b.kind===2?74:b.kind===3?46:14,r:Math.hypot(b.long/2+2,b.kind>1?22:9)};if(!keep(g))continue;
  nearBridges.push([b,b.east?x+8:x,b.east?z:z+8]);placeMeshes['bridge'+b.kind].add(b.east?x+8:x,0,b.east?z:z+8,b.east?Math.PI/2:0);}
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
  placeMeshes.rim.add(x,bigWheel.y,z,0,1,1,1,WHITE,0,0,0,-wheelTurn(),0);for(let k=0;k<bigWheel.n;k++){const p=gondolaAt(b,k);placeMeshes.gondola.add(...p,0,1,1,1,gondolaPaint[k%4]);}}
 for(const b of boats){if(!inView(b.x,b.y+2,b.z,b.kind===1?12:9))continue;waterCraft[b.kind].add(b.x,b.y+.05*Math.sin(elapsed*1.3+b.n),b.z,b.yaw,1,1,1,boatPaint[(b.n%5+5)%5]);}
}
