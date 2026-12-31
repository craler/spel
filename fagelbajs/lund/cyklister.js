'use strict';
// ---- Lund goes by bicycle. Those who ride on the pavements and the cycleways are walkers like the others (lund/walkers.js); here are those who ride in the streets, along the right hand edge of the lanes
// that the cars drive in (lund/traffic.js), and how somebody sits on a bicycle. h.on is the piece of road they are on, h.d how many metres into it, h.then the turn that comes after it.
const riderSays=['MIN CYKELKORG!','PLING PLING!','HÖGERREGELN!','MIN SADEL!','JAG ÄR SEN TILL TENTAN!','JAG HAR AKADEMISK KVART!','DEN ÄR JU NYSTULEN!','OCH SÅ MOTVIND!','MIN HJÄLMFRISYR!'];
const asRider=(h,r)=>Object.assign(h,{bike:true,base:35,label:'CYKLISTEN',shout:riderSays[Math.floor(r*riderSays.length)],star:false,calm:.5,jog:false});
const ridersAt=(()=>{let m=null;return key=>{if(!m){m=new Map();for(const q of lundRoads.spots){const k=Math.floor(q.x/tile)+','+Math.floor(q.z/tile),l=m.get(k);if(l)l.push(q);else m.set(k,[q]);}}return m.get(key)||[];};})();
{const old=walkersOf;walkersOf=b=>{
  if(b.walkers)return b.walkers;const l=old(b),{i,j}=b;let k=0;
  for(const q of ridersAt(i+','+j)){const R=n=>hash(q.n,n,701);if(k>=5||R(1)>[.3,.42,.5,.46,.5][q.w.street.kind])continue;
   l.push(asRider({id:i+','+j+',c'+k,k:40+k++,i,j,homeI:i,homeJ:j,home:q,rides:true,phase:R(2)*tau,pace:3.9+2.3*R(3),umbRoll:R(4),side:R(5),c:colors[Math.floor(R(6)*colors.length)],x:0,y:0,z:0,route:0,yaw:0,running:false,umb:false,chase:-1,run:null,mate:null,lead:null,zebra:{h:null}},R(7)));}
  return l;};}
// How far to the right of the middle of the lane they keep: half a metre or so from the kerb.
function edgeOf(w,d=0){
 if(w.turn){const u=clamp(d/w.len,0,1);return mix(edgeOf(w.a),edgeOf(w.b),u)*(w.bend>.3?1-.7*Math.sin(u*Math.PI):1);} // (not so tight round a corner to the right)
 return w.edge??=Math.max(.3,w.street.w/2-(w.street.one?0:clamp(w.street.w/4,1.2,1.95))-.6);
}
function roadAfter(w){ // straight on for the most part, and rather through the small streets than along the big ones
 const ways=lundRoads.on(w);if(!ways.length)return null;let all=0;const l=ways.map(o=>{const t=lundRoads.turn(w,o),b=Math.abs(t.bend),v=(b<.5?1:b<2.2?.5:.01)*[.6,.9,1.2,1.1,1][o.street.kind];all+=v;return [t,v];});
 let r=Math.random()*all;for(const [t,v] of l)if((r-=v)<0)return t;return l[0][0];
}
function rideAt(h){const e=edgeOf(h.on,h.d)+.11*Math.sin(h.d*.31+h.phase);pieceSpot(h.on,h.d);h.tx=spotX+Math.cos(spotYaw)*e;h.tz=spotZ-Math.sin(spotYaw)*e;}
{const old=setOut;setOut=h=>{if(!h.rides)return old(h);
  const q=h.home;Object.assign(h,{on:q.w,d:clamp(q.s+12*hash(h.k,q.n,9)-6,.1,q.w.len-.1),then:null,v:h.pace*.8,mode:'ride',held:0,go:null,seat:true,left:null,run:null,over:null,gaze:null,seen:elapsed});
  rideAt(h);h.x=h.tx;h.z=h.tz;h.yaw=spotYaw;h.i=Math.floor(h.x/tile);h.j=Math.floor(h.z/tile);};}
function ride(h,dt){
 let w=h.on,left=w.len-h.d;const hill=(hills.rise(h.x+Math.sin(h.yaw)*5,h.z+Math.cos(h.yaw)*5)-hills.rise(h.x-Math.sin(h.yaw)*5,h.z-Math.cos(h.yaw)*5))/10;let want=h.pace*clamp(1-5*hill,.55,1.35); // (heavy going uphill)
const room=h.v*h.v/5;
 if(!w.turn&&!h.then&&left<30){h.then=roadAfter(w);if(!h.then){strollers.delete(h.id);return;}}
 const T=w.turn?w:h.then;if(T&&Math.abs(T.bend)>.5&&(w.turn||left<9))want=Math.min(want,3.1);
 if(!w.turn&&T&&h.go!==T&&left<room+1.6&&lundRoads.nodes.get(w.to).ways>2){ // whoever is let into the crossing before them goes first; but nobody waits for ever
  if(h.held>7||!ticketsAt(T.node).some(t=>t.car.speed>.3&&clashing(T,t.turn)))h.go=T;else{want=0;h.held+=dt;}}
 if(h.held<9)for(const o of w.over){const D=o.s-h.d-1.7;if(D>-.4&&D<room+1&&crossingBusy(w,o,false)){want=0;h.held+=dt;}}
 for(const o of strollers.values())if(o.on===w&&o!==h&&o.d>h.d&&o.d<h.d+5&&o.seat)want=Math.min(want,Math.max(0,o.v+(o.d-h.d-2.3)*.9));
 if(edgeOf(w,h.d)<1.2)for(const c of carPool.values())if(c.way===w){const D=c.s-c.len/2-h.d-1.1;if(D>-.9&&D<6)want=Math.min(want,Math.max(0,c.speed+D*.8));} // no room beside the cars here
 h.v+=clamp(want-h.v,-3.4*dt,1.5*dt);if(want>1&&h.v>1)h.held=Math.max(0,h.held-dt);
 h.d+=h.v*dt*clamp(2.2-Math.hypot(h.tx-h.x,h.tz-h.z)*.7,0,1); // (back from a chase they get to the road first)
 while(h.d>=h.on.len){h.d-=h.on.len;const next=h.on.turn?h.on.b:h.then;if(!next){h.d=h.on.len;break;}if(!h.on.turn)h.then=null;h.on=next;}
 rideAt(h);const dx=h.tx-h.x,dz=h.tz-h.z,k=Math.min(1-Math.exp(-dt*3.6),Math.max(1.7,h.v*1.6)*dt/(Math.hypot(dx,dz)||1));h.x+=dx*k;h.z+=dz*k;
}
function backToRoad(h){
 let best=null,least=1e9;for(const q of lundRoads.near(h.x,h.z,60)){const d=Math.hypot(q.x-h.x,q.z-h.z);if(d<least){least=d;best=q;}}
 if(best){h.on=best.w;h.d=best.s;}h.then=h.go=h.run=null;h.held=0;h.mode='ride';rideAt(h);
}
{const old=moveWalker;moveWalker=(h,dt)=>{
  if(!h.rides){old(h,dt);if(h.bike)h.y=0;return;}
  const hit=scored.has(h.id),x=h.x,z=h.z;h.running=h.umb=false;h.y=0;h.hunts=wanted>0&&!hit;
  if(hit){ // off the bicycle, which stays where it fell; up again they walk over to the pavement
   if(h.seat){h.seat=false;h.left=[h.x,h.z,h.yaw];h.mode='ride';}
   if(h.mode==='over'||elapsed-(fallen.get(h.id)??-9)<6.4)return;
   if(!h.leaves){h.leaves=true;pieceSpot(h.on,h.d);const e=edgeOf(h.on,h.d)+2;h.tx=spotX+Math.cos(spotYaw)*e;h.tz=spotZ-Math.sin(spotYaw)*e;h.held=0;}
   const dx=h.tx-h.x,dz=h.tz-h.z,d=Math.hypot(dx,dz);h.held+=dt;if(d<.3||h.held>4||houseAt(h.x+dx/d*.5,h.z+dz/d*.5)){h.leaves=false;h.mode='over';return;}h.x+=dx/d*1.3*dt;h.z+=dz/d*1.3*dt;h.yaw=Math.atan2(dx,dz);return;}
  h.seat=true;if(wanted)hunt(h,dt);else{if(h.run)backToRoad(h);ride(h,dt);}
  const vx=dt>0?(h.x-x)/dt:0,vz=dt>0?(h.z-z)/dt:0,v=Math.hypot(vx,vz);if(v>.45)h.yaw=Math.atan2(vx,vz);
  h.i=Math.floor(h.x/tile);h.j=Math.floor(h.z/tile);};}
{const old=footIn;footIn=(h,t)=>{if(!h.rides)return old(h,t);paveX=h.x;paveZ=h.z;if(h.mode!=='ride'||!h.seat)return;
  let w=h.on,d=h.d+h.v*t;for(let k=0;k<3&&d>w.len;k++){const n=w.turn?w.b:h.then;if(!n)break;d-=w.len;w=n;}const e=edgeOf(w,d);pieceSpot(w,d);paveX+=spotX+Math.cos(spotYaw)*e-h.tx;paveZ+=spotZ-Math.sin(spotYaw)*e-h.tz;};}
// ---- How they sit. The stride is 2 and more for somebody on a bicycle: 2 riding, 3 standing still with one foot on the ground, and the step is how far round the pedals are.
{const old=strideOf;strideOf=(h,down,arms)=>{
  const rides=h.bike&&h.seat&&!down,was=strides.get(h.id);if(was&&was.stride>1.5)was.stride=0;const at=was?was.at:elapsed,g=old(h,down,rides?0:arms);if(!rides)return g;
  const dt=clamp(elapsed-at,0,.1),v=Math.max(0,g.v);g.pedal=wrap((g.pedal??h.phase)+dt*Math.min(8.5,v*1.35)*clamp(v-.5,0,1),tau);g.foot=mix(g.foot??0,v<.6?1:0,1-Math.exp(-dt*7));g.walk=g.pedal;g.stride=2+g.foot;return g;};}
const inPlace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Once, please: '+a.slice(0,80));return s.replace(a,()=>b);};
// Hips on the saddle, hands on the handlebars, feet on the pedals: where these are is known (the bicycle is built in lund/saker.js), and how far the joints bend follows from it.
for(const [a,b] of [
 ['run=smoothstep(.6,.85,iAnim.y),fast=clamp((iAnim.y-.85)/.35,0.,1.),A=mix(iAnim.y*.58,','rides=step(1.5,iAnim.y),foot1=rides*clamp(iAnim.y-2.,0.,1.),gait=iAnim.y*(1.-rides),run=smoothstep(.6,.85,gait),fast=clamp((gait-.85)/.35,0.,1.),A=mix(gait*.58,'],
 [' h+=fall*vec2(.05,-.2);k+=fall*vec2(.1,.5);\n',` h+=fall*vec2(.05,-.2);k+=fall*vec2(.1,.5);vec2 hip1=mix(vec2(.99,-.22),vec2(.91,.02),foot1);
 if(rides>0.){vec2 t=iAnim.x+vec2(0.,3.1416),lo=hip1.x-.39-.165*cos(t),on=.165*sin(t)-.13-hip1.y;lo.x=mix(lo.x,.81,foot1);on.x=mix(on.x,.03,foot1);
  vec2 D=min(sqrt(lo*lo+on*on),vec2(.815));k=acos(clamp((D*D-.3364)/.336,-1.,1.));h=-atan(on,lo)-atan(.4*sin(k),.42+.4*cos(k));}
`],
 ['float sink=mix(max(reach.x,reach.y)-.9,glide,run);','float sink=rides>0.?hip1.x-.9:mix(max(reach.x,reach.y)-.9,glide,run);'],
 ['   p.y-=1.14;p=rotX(p,e*bend);',`   if(rides>0.){vec2 g=vec2(hip1.x-.56,.167-hip1.y);float D=min(length(g),.615);e=-acos(clamp((D*D-.194)/.1904,-1.,1.));a=-atan(g.y,g.x)-atan(.34*sin(e),.28+.34*cos(e))-.2;}
   p.y-=1.14;p=rotX(p,e*bend);`],
 ['float high=clamp((p.y-.9)*2.6,0.,1.),t=(.025+.09*A+.13*run-.1*up*step(.3,up))*high','float high=max(clamp((p.y-.9)*2.6,0.,1.),part==3||part==4?rides:0.),t=mix(.025+.09*A+.13*run-.1*up*step(.3,up),.2,rides)*high'],
 [' p.y+=sink;p.x-=',' p.y+=sink;p.z+=rides*hip1.y;p.x-='],
])VS=inPlace(VS,a,b);
// ---- The buses: green all over, roof and all, with the name of the company in the dark band of the windows and a large white number for those who look at them from above.
{const font={D:[6,5,5,5,6],U:[5,5,5,5,7],V:[5,5,5,5,2],T:[7,2,2,2,2],R:[6,5,6,5,5],A:[2,5,7,5,5],F:[7,4,6,4,4],I:[7,2,2,2,7],K:[5,5,6,5,5],E:[7,4,6,4,7],N:[6,5,5,5,5]},name='DUVTRAFIKEN',bits=[...name].map(c=>font[c].reduce((s,r)=>s*8+r,0)),n=name.length;
 for(const [a,b] of [
  ['c=mix(c,vec3(.62,.63,.62),pale);',''],
  ['flake=0.;glass1=glass;\n  float low',`flake=0.;glass1=glass;
  if(slot<11.&&y>2.1&&fz<.1){vec2 e=vec2((vL.x>0.?z:-z)/.25+${(n/2).toFixed(1)},(2.43-y)/.056);int k=int(floor(e.x)),i=int(floor(fract(e.x)*4.)),j=int(floor(e.y));if(k>=0&&k<${n}&&i<3&&j>=0&&j<5&&(int[${n}](${bits})[k]>>(14-j*3-i)&1)==1){c=mix(vec3(.7),c,smoothstep(.03,.1,fz));glass1=0.;}}
  float low`],
  ['c=vec3(.6,.61,.6);rough=.4;flake=0.;\n','rough=.4;flake=0.;\n'],
  ['c=mix(c,vec3(.02),ink);}\n#endif\n }else{rough=.5;','c=mix(c,vec3(.72),ink);}\n#endif\n }else{rough=.5;'],
 ])FS=inPlace(FS,a,b);}
