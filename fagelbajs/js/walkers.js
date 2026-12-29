'use strict';
// ---- Those who are on foot. Everybody has a pace of their own, alone or with somebody. They keep to the right, stop to look at a window or a phone, turn back now and then, wait at the kerb until
// it is clear and cross the street, and stop and stare when something happens. Once the bird is wanted, they are all after it.
// Where a walk of `distance` round block i,j's pavement ends up. pavePoint() leaves the answer in paveX and paveZ:
// it is called for every pedestrian every frame, so it must not create anything.
let paveX=0,paveZ=0;
function pavePoint(i,j,distance){
 const L=sidewalkLength,t=wrap(distance,4*L),corner=Math.floor(t/L),u=t%L;
 const x=i*tile+sidewalkEdge,z=j*tile+sidewalkEdge;
 if(corner===0){paveX=x+u;paveZ=z;}
 else if(corner===1){paveX=x+L;paveZ=z+u;}
 else if(corner===2){paveX=x+L-u;paveZ=z+L;}
 else{paveX=x;paveZ=z+L-u;}
}
function pavement(i,j,distance){pavePoint(i,j,distance);return [paveX,paveZ];}
// How far round the pavement the point nearest to x,z lies: the nearest point on each of the four sides, the first one winning a tie.
function closestPavement(i,j,x,z){
 const L=sidewalkLength,a=x-i*tile-sidewalkEdge,b=z-j*tile-sidewalkEdge,cx=clamp(a,0,L),cz=clamp(b,0,L);
 const d0=(cx-a)**2+b*b,d1=(L-a)**2+(cz-b)**2,d2=(cx-a)**2+(L-b)**2,d3=a*a+(cz-b)**2,least=Math.min(d0,d1,d2,d3);
 return least===d0?cx:least===d1?L+cz:least===d2?3*L-cx:4*L-cz;
}
// The same place for somebody who walks off metres further from the street. They cut the corners a little, except the one (sharp) where they cross the street.
function besideWay(i,j,distance,off){
 pavePoint(i,j,distance);const k=1-2*off/sidewalkLength,x=i*tile+tile/2,z=j*tile+tile/2;paveX=x+(paveX-x)*k;paveZ=z+(paveZ-z)*k;
}
function footPoint(i,j,distance,off,sharp){
 besideWay(i,j,distance,off);const u=wrap(distance+.7,sidewalkLength);if(u>1.4||Math.round(distance/sidewalkLength)===sharp)return;
 const x=paveX,z=paveZ;besideWay(i,j,distance-.7,off);const a=paveX,b=paveZ;besideWay(i,j,distance+.7,off);paveX=(x*2+a+paveX)/4;paveZ=(z*2+b+paveZ)/4;
}
// How somebody moves their legs just now. It follows from how fast they really get along, so that no foot slides, and everything comes and goes softly: the step, the pace, and which way they face.
// v: their speed, evened out; walk: where in the step they are; stride: 0 still, up to .6 walking, from .85 running (folk() in shaders.js); yaw, arms: as they are drawn.
const strides=new Map();
function strideOf(h,down,arms){
 let g=strides.get(h.id);const dt=g?elapsed-g.at:0;
 if(!g||dt<0||dt>.4||Math.hypot(h.x-g.x,h.z-g.z)>14*dt+.5){
  if(strides.size>600)for(const [id,q] of strides)if(!(elapsed-q.at<2&&q.at<=elapsed))strides.delete(id);
  strides.set(h.id,g={at:elapsed,x:h.x,z:h.z,vx:0,vz:0,v:-1,walk:elapsed*(h.dance||6.2)+h.phase,stride:down?0:h.dance?.35:h.fixed&&!h.running?0:h.running?.95:.55,yaw:h.yaw,arms,ahead:!!h.running});return g;
 }
 if(!(dt>0))return g;
 const vx=(h.x-g.x)/dt,vz=(h.z-g.z)/dt,k=g.v<0?1:1-Math.exp(-dt*9);g.at=elapsed;g.x=h.x;g.z=h.z;g.vx+=(vx-g.vx)*k;g.vz+=(vz-g.vz)*k;
 const v=g.v=Math.hypot(g.vx,g.vz),still=down||h.seat||h.fixed&&!h.running,to=still?h.dance&&!down?.35:0:v<1.9?Math.min(.6,.55*Math.sqrt(v/1.05))*clamp((v-.1)/.2,0,1):v<2.6?mix(.6,.85,(v-1.9)/.7):Math.min(1.2,.85+(v-2.6)*.12);
 g.stride+=(to-g.stride)*(1-Math.exp(-dt*(down?16:10)));
 g.walk+=dt*(still?h.dance||6.2:v<1.9?Math.max(6.2*clamp(1-v/.4,0,1),Math.min(8.2,3.25*v/Math.max(.2,to))):8.2+.7*Math.max(0,v-2.6));
 g.ahead=!!h.running&&v>(g.ahead?.4:.8); // whoever runs looks where they are going
 const turn=wrap((g.ahead?Math.atan2(g.vx,g.vz):h.yaw)-g.yaw+Math.PI,tau)-Math.PI;if(!down||h.angry)g.yaw+=clamp(turn*(1-Math.exp(-dt*9)),-7*dt,7*dt);
 g.arms+=(arms-g.arms)*(1-Math.exp(-dt*16));return g;
}
// The people of a block are made once and kept: who they are (colour, pace, where they started) never changes.
const sideYaw=[Math.PI/2,0,-Math.PI/2,Math.PI];
// On a river block people walk where there is a quay or a bridge. openWalk gives the stretches of the way round the block that are there, [from, to] along pavePoint(), or null for all of it.
function openWalk(b){
 if(b.type!==4)return null;if(b.ways)return b.ways;
 const [n,s,w,e]=b.quays,ok=[n||bridgeNorth[cityAt(b.i,b.j)]>=0,e||bridgeWest[cityAt(b.i+1,b.j)]>=0,s||bridgeNorth[cityAt(b.i,b.j+1)]>=0,w||bridgeWest[cityAt(b.i,b.j)]>=0],L=sidewalkLength;b.ways=[];
 if(ok.every(Boolean))return b.ways=null,null;
 const first=ok.indexOf(false);for(let k=1;k<5;k++){const a=first+k;if(!ok[a%4]||ok[(a-1)%4]&&k>1)continue;let m=a;while(ok[(m+1)%4]&&m<first+3)m++;b.ways.push([a*L+.2,(m+1)*L-.2]);}
 return b.ways;
}
const jogger=(i,j,k)=>k===7&&hash(i,j,91)<.4;
function walkersOf(b){
 if(b.walkers)return b.walkers;
 const {i,j}=b,ways=openWalk(b),few=[0,0,0,.25,.4,.5,.1][b.zone];b.walkers=[];if(ways&&!ways.length)return b.walkers;let last=null;
 for(let k=0;k<8;k++){
  const jog=jogger(i,j,k),R=n=>hash(i*8+k,j,n+500);
  if(!jog&&hash(i,j,k+77)<.2+few)continue; // a fifth of the pedestrians stay at home, which saves drawing them, and more of them where few people live
  const phase=hash(i,j,k)*tau,old=!jog&&R(1)<.14,hasty=!jog&&!old&&R(1)>.86;
  const h={id:i+','+j+','+k,k,i,j,homeI:i,homeJ:j,phase,pace:jog?3+1.1*R(2):old?.62+.2*R(2):hasty?1.65+.3*R(2):1+.45*R(2),jog,umbRoll:hash(i,j,k+20),calm:old?.5:hasty?3:1,
   c:jog?'#d9f03a':colors[Math.floor(hash(i,j,k+8)*colors.length)],x:0,y:0,z:0,route:0,yaw:0,running:false,umb:false,chase:-1,run:null,way:ways?ways[k%ways.length]:null,mate:null,lead:null,zebra:{h:null}};
  // Joggers are worth more but get no star: they are everywhere, and the stars are for the rarer targets.
  if(jog){h.base=30;h.label='JOGGAREN';h.shout='MITT VARVREKORD!';h.star=false;}
  else if(last&&!last.jog&&!last.mate&&R(3)<.34)h.mate=last; // the two of them are out together
  b.walkers.push(h);last=h;
 }
 return b.walkers;
}
let chaseSerial=0; // goes up with every new flight, which sends everyone back to their own walk
const strollers=new Map(),nearBlocks=new Set(); // those who are out in the streets round the bird, and the blocks that they were fetched from
function resetWalkers(){strollers.clear();nearBlocks.clear();chaseSerial++;}
// Which side they keep to: as one meets others, on the right. Two who are out together walk beside each other.
const sideFor=h=>h.lead?h.lead.pairOff+.6:h.paired?h.pairOff:(h.dir>0?-.1:.36)+.06*Math.sin(h.phase*5);
function setOut(h){ // where they are when the bird comes to the neighbourhood
 const L=sidewalkLength,R=n=>hash(h.homeI*8+h.k,h.homeJ,n+600);
 Object.assign(h,{i:h.homeI,j:h.homeJ,dir:R(1)<.5?1:-1,v:h.pace,mode:'walk',until:0,next:elapsed+R(2)*24/h.calm,corner:NaN,cross:false,sharp:NaN,f:0,gaze:null,seen:elapsed,leaves:false,run:null,paired:false,pairOff:-.1,lead:h.mate&&!scored.has(h.mate.id)?h.mate:null,over:null});
 h.route=h.way?mix(h.way[0]+.5,h.way[1]-.5,R(3)):wrap(h.k*L/2+h.phase,4*L);if(h.lead){h.lead.paired=true;copyLead(h);}h.off=sideFor(h);
}
// On their own from now on.
function alone(h){if(!h.lead)return;h.lead=null;if(h.mode==='cross'||h.mode==='wait'){h.over=crossingAt(h,h.sharp);h.waits=h.look=0;}}
const copyLead=h=>{const q=h.lead;for(const k of ['i','j','route','dir','v','mode','f','sharp','cross','corner','until','next','way'])h[k]=q[k];};
const headings=[[1,0],[0,1],[-1,0],[0,-1]]; // the ways along the four sides of a block, in the order of pavePoint()
// The zebra crossing at a corner of the block: which block is on the other side, which way across, and which crossing it belongs to (I,J, and d: in which street from there, as in traffic.js).
function crossingAt(h,corner){
 const side=((h.dir>0?corner-1:corner)%4+4)%4,[a,b]=headings[side],hx=a*h.dir,hz=b*h.dir;
 besideWay(h.i,h.j,h.dir>0?(side+1)*sidewalkLength-1e-6:side*sidewalkLength,h.off);const x=paveX+hx*(6.45+h.off),z=paveZ+hz*(6.45+h.off),I=Math.round(x/tile),J=Math.round(z/tile);
 return {side,hx,hz,x0:paveX,z0:paveZ,I,J,d:hx?(z>J*tile?0:2):(x>I*tile?1:3)};
}
// Is it clear? No car that is in the way or cannot stop, and where there are lights only while the other street has just got its green.
function clearToCross(q){
 const node=nodeAt(q.I,q.J);if(node.lights&&(lightAt(node,1-q.d%2)!==2||greenLeft<3.6))return false;if(shutStreet(q.I,q.J,q.d))return false;
 const f=compass[q.d],x=q.I*tile+f[0]*6.7,z=q.J*tile+f[1]*6.7;for(const t of tanks)if(Math.hypot(t.x-x,t.z-z)<24)return false;
 for(const c of carPool.values()){if(Math.abs(c.x-x)>44||Math.abs(c.z-z)>44)continue;const v=c.speed,half=c.len/2;
  if(c.q<0&&c.I===q.I&&c.J===q.J&&c.d===q.d){if(c.s-half<8.7)return false;continue;}
  if(nextI(c)!==q.I||nextJ(c)!==q.J)continue;
  if((c.pass||c.q>=0)&&exitOf(c)===q.d)return false;
  if(c.q<0&&((c.d+2)&3)===q.d){const line=tile-HOLD-c.s-half;if(c.pass||line<-1||v>.4&&line<v*.9+v*v/6+1)return false;}
 }
 return true;
}
// Is something on its way down to where they are? Then they do not change their mind just now: whoever aims well shall hit.
const doomed=h=>drops.some(p=>{if(p.down===undefined)p.down=at(p,p.end);return Math.abs(p.down[0]-h.x)<7&&Math.abs(p.down[2]-h.z)<7;});
// Somebody on their own walk, dt seconds on.
function stroll(h,dt){
 const L=sidewalkLength,way=h.way;let want=h.pace;
 if(h.lead){
  if(scored.has(h.lead.id)||!strollers.has(h.lead.id)||h.lead.run){if(scored.has(h.lead.id)&&h.mode!=='cross'){h.mode='stand';h.until=elapsed+3+3*hash(h.phase,1,9);h.gaze=[h.lead.x,h.lead.z];}alone(h);} // left behind
  else{copyLead(h);h.gaze=h.mode==='stand'?h.lead.gaze||[h.lead.x,h.lead.z]:null;return;}
 }
 if(h.mode==='walk'||h.mode==='stand')for(const s of scares){ // what was that?
  if(s.t<=h.seen||elapsed-s.t<.15+.7*hash(h.phase,2,9)||doomed(h))continue;h.seen=s.t;
  if(Math.abs(s.x-h.x)<17&&Math.abs(s.z-h.z)<17&&elapsed-s.t<3){h.mode='stand';h.until=elapsed+2.5+4.5*Math.random();h.gaze=[s.x,s.z];}}
 if(h.mode==='stand'){want=0;if(elapsed>h.until&&!doomed(h)){h.mode='walk';h.gaze=null;h.next=elapsed+(9+28*Math.random())/h.calm;if(Math.random()<.12){h.dir=-h.dir;h.corner=NaN;}}}
 else if(h.mode==='wait'){
  want=0;h.v=0;h.waits+=dt;if((h.look-=dt)<=0){h.look=.25;if(clearToCross(h.over)&&!doomed(h)){h.mode='cross';h.f=0;}else if(h.waits>17){h.mode='walk';h.cross=false;}}
 }else if(h.mode==='cross'){
  h.v+=clamp((h.jog?h.pace:Math.max(1.25,h.pace*1.15))-h.v,-3*dt,2.4*dt);h.f+=h.v*dt/(2*(6.45+h.off));
  if(h.f>=1){const q=h.over;h.i+=q.hx;h.j+=q.hz;h.route=(q.side+(h.dir>0?0:1))*L;h.sharp=Math.round(h.route/L);h.corner=h.sharp;h.mode='walk';h.cross=false;}
  return;
 }else if(!h.jog&&elapsed>h.next&&!doomed(h)){const u=wrap(h.route,L);if(u>3&&u<L-3){h.mode='stand';h.until=elapsed+1.8+6*Math.random()*Math.random()/Math.min(1,h.calm);const r=Math.random();h.gaze=r<.45?'in':r<.6?'out':null;}}
 h.v+=clamp(want-h.v,-2.6*dt,(h.jog?3:1.7)*dt);let to=h.route+h.dir*h.v*dt;
 if(way){if(to<way[0]||to>way[1]){to=clamp(to,way[0],way[1]);h.dir=-h.dir;h.v=0;if(!h.jog){h.mode='stand';h.gaze='on';h.turned=-h.dir;h.until=elapsed+2+4*Math.random();}}} // the end of the quay: a look at the water, and back again
 else{
  const k=h.dir>0?Math.floor(h.route/L+1e-7)+1:Math.ceil(h.route/L-1e-7)-1;
  if(k!==h.corner&&Math.abs(k*L-h.route)<3){h.corner=k;h.cross=false;if(Math.random()<.36){const q=crossingAt(h,k),b=block(h.i+q.hx,h.j+q.hz);if(!openWalk(b)&&(b.type!==4||b.quays.length)&&streetAt(q.I,q.J,q.d).open){h.cross=true;h.over=q;h.sharp=k;}}}
  if(h.cross&&(to-k*L)*h.dir>=0){to=k*L;h.over=crossingAt(h,k);h.mode='wait';h.waits=0;h.look=0;h.sharp=k;}
 }
 h.route=to;h.off+=clamp(sideFor(h)-h.off,-.4*dt*Math.min(1,h.v),.4*dt*Math.min(1,h.v));
}
// Once the hunt is on, everyone runs after the bird along the pavement: each to a place of their own by the point nearest to it. They take a moment to get going, slow down before they are there,
// and do not set off again for a step or two. Then they stand and look up at it.
function hunt(h,dt){
 const perimeter=4*sidewalkLength;let r=h.run;if(!r||h.chase!==chaseSerial){r=h.run={route:h.route,v:h.dir*(h.mode==='walk'?h.v:0),go:true};h.chase=chaseSerial;h.mode='hunt';h.gaze=null;}
 const top=(2.75+.55*wanted)*(h.calm<1?.74:.86+.3*h.umbRoll),near=closestPavement(h.i,h.j,bird.x,bird.z),place=(h.k-3.5)*1.25;let d;
 if(h.way){const [a,e]=h.way,to=a+wrap(near-a,perimeter);d=clamp((to<=e?to:to-e<a+perimeter-to?e:a)+place,a,e)-r.route;}
 else{d=wrap(near+place-r.route+perimeter/2,perimeter)-perimeter/2;if(d*r.v<0&&Math.abs(d)>perimeter/2-9)d-=Math.sign(d)*perimeter;} // (right across the block both ways are as long: on it goes the way it was going)
 if(Math.abs(d)>2.6)r.go=true;else if(Math.abs(d)<.3)r.go=false;
 r.v+=clamp((r.go?clamp(d*1.7,-top,top):0)-r.v,-9*dt,9*dt);r.route+=r.v*dt;h.route=r.route;if(Math.abs(wrap(r.route+sidewalkLength/2,sidewalkLength)-sidewalkLength/2)>1)h.sharp=NaN;
}
function moveWalker(h,dt){
 const hit=scored.has(h.id),L=sidewalkLength;let yaw,running=false;
 if(hit){alone(h); // they stay where it happened, except out in the street: up again, they walk on to the pavement first
  if(h.mode==='cross'&&elapsed-(fallen.get(h.id)??-9)>6.4){h.leaves=true;h.f+=Math.max(1.1,Math.min(1.5,h.pace))*dt/(2*(6.45+h.off));if(h.f>=1){h.f=1;h.mode='over';h.leaves=false;}}
 }else if(wanted&&h.mode!=='cross')hunt(h,dt);else{if(wanted&&h.mode==='cross'){alone(h);h.f+=2.2*dt/(2*(6.45+h.off));}stroll(h,dt);}
 if(h.mode==='cross'||h.mode==='over'){
  const q=h.over||h.lead.over,w=2*(6.45+h.off)*h.f;if(h.lead){besideWay(h.i,h.j,h.dir>0?(q.side+1)*L-1e-6:q.side*L,h.off);h.x=paveX+q.hx*w;h.z=paveZ+q.hz*w;h.over=null;}else{h.x=q.x0+q.hx*w;h.z=q.z0+q.hz*w;}
  if(!hit||h.leaves)h.yaw=Math.atan2(q.hx,q.hz);const u=q.hx?h.x-q.I*tile:h.z-q.J*tile;
  if(Math.abs(u)<5.6){const z=h.zebra;z.u=u;z.way=q.hx||q.hz;z.down=hit&&!h.leaves;onZebra(q,z);}
  running=h.jog||wanted>0&&!hit;h.y=0;h.running=running;h.hunts=false;h.umb=false;return;
 }
 if(!hit){
  footPoint(h.i,h.j,h.route,h.off,h.sharp);h.x=paveX;h.z=paveZ;const side=Math.floor(wrap(h.route-(h.dir<0?1e-6:0),4*L)/L)%4,along=sideYaw[side];
  if(h.mode==='hunt'){const r=h.run;yaw=Math.abs(r.v)>.4?along+(r.v<0?Math.PI:0):Math.atan2(bird.x-h.x,bird.z-h.z);running=Math.abs(r.v)>.4;}
  else{
   yaw=along+(h.dir<0?Math.PI:0);if(h.mode==='wait'){const q=h.over||h.lead&&h.lead.over;if(q){yaw=Math.atan2(q.hx,q.hz);if(!h.lead){const z=h.zebra;z.u=undefined;z.waits=h.waits;onZebra(q,z);}}}
   else if(h.gaze&&h.v<.5)yaw=h.gaze==='in'?along-Math.PI/2:h.gaze==='out'?along+Math.PI/2:h.gaze==='on'?along+(h.turned<0?Math.PI:0):Math.atan2(h.gaze[0]-h.x,h.gaze[1]-h.z);
   running=h.jog&&h.v>1;
  }
  h.yaw=yaw;
 }
 h.y=deckAt(h.x,h.z)||0;h.hunts=wanted>0;h.running=running;h.umb=wanted>=3&&h.umbRoll<.3&&!brokeUmb.has(h.id);
}
const onZebra=(q,z)=>{const key=streetKey(q.I,q.J,q.d),l=zebras.get(key);if(l)l.push(z);else zebras.set(key,[z]);};
// Where somebody will be in t seconds, as far as anybody can tell (paveX, paveZ): what the aim goes by.
function footIn(h,t){
 if(h.mode==='walk')footPoint(h.i,h.j,h.route+h.dir*h.v*t,h.off,h.sharp);
 else if(h.mode==='cross'){paveX=h.x+Math.sin(h.yaw)*h.v*t;paveZ=h.z+Math.cos(h.yaw)*h.v*t;}else{paveX=h.x;paveZ=h.z;}
}
// Those who stay put: café guests, picnickers, the wedding party. Also made once per block.
function folkOf(b){
 if(b.folkPeople)return b.folkPeople;
 const {i,j}=b;
 // They face each other: the guests of a café their table, a party its middle.
 const about=f=>{const t=b.tables.find(([x,z])=>Math.hypot(x-f.x,z-f.z)<1.6),near=t?[f]:b.folk.filter(q=>Math.hypot(q.x-f.x,q.z-f.z)<9);
  return t?Math.atan2(t[0]-f.x,t[1]-f.z):Math.atan2(near.reduce((s,q)=>s+q.x-f.x,0),near.reduce((s,q)=>s+q.z-f.z,0));};
 return b.folkPeople=b.folk.map((f,n)=>({x:f.x,y:f.y||0,z:f.z,play:f.play,id:'f'+i+','+j+','+n,i,j,route:0,walk:0,yaw:0,yaw0:about(f)+.7*(hash(i,j,n+300)-.5),
  running:false,c:f.c,phase:n,fixed:true,base:f.base,label:f.label,shout:f.shout,bride:f.bride,umb:false}));
}
// Nobody who sits or stands about looks the same way all the time.
function glance(h){
 const P=4+5*hash(h.phase,h.i,31),t=(elapsed+h.phase*7)/P,k=Math.floor(t),to=n=>hash(n,h.phase,h.j+33)<.5?0:(hash(n,h.phase,h.i+34)-.5)*1.9,q=clamp((t-k)*P/.7,0,1);
 return mix(to(k-1),to(k),q*q*(3-2*q));
}
function gather(dt=0){
 people.length=0;const ix=Math.floor(bird.x/tile),iz=Math.floor(bird.z/tile);
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
  const b=block(i,j);
  if(b.type===3)for(const h of rowersOf(b))people.push(h);
  if(!onEventSquare(i,j))for(const h of folkOf(b)){if(h.play)playBall(h,b);else h.yaw=h.yaw0+glance(h);people.push(h);}
 }
 // Whoever lives in a block that comes into reach is out for a walk there. Then they go where they like, until they are out of reach themselves.
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){const key=i+','+j;if(nearBlocks.has(key))continue;nearBlocks.add(key);for(const h of walkersOf(block(i,j)))if(!strollers.has(h.id)){if(!scored.has(h.id))setOut(h);strollers.set(h.id,h);}}
 if(nearBlocks.size>25)for(const key of nearBlocks){const [i,j]=key.split(',');if(Math.abs(i-ix)>2||Math.abs(j-iz)>2)nearBlocks.delete(key);}
 zebras.clear();for(const h of strollers.values()){if(Math.abs(h.i-ix)>2||Math.abs(h.j-iz)>2){strollers.delete(h.id);continue;}moveWalker(h,dt);people.push(h);}
 floatBoats();for(const b of boats)for(const h of b.crew)people.push(h);
 eventPeople();
}
