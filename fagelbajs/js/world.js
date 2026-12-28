'use strict';
// Everything that lives in the city: pedestrians, traffic, the hawk, the helicopter and the tanks.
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
// The same place on the way round the block, for somebody on foot: they cut the corners a little.
function roundPoint(i,j,distance){
 pavePoint(i,j,distance);const u=wrap(distance+.7,sidewalkLength);if(u>1.4)return;
 const x=paveX,z=paveZ;pavePoint(i,j,distance-.7);const a=paveX,b=paveZ;pavePoint(i,j,distance+.7);paveX=(x*2+a+paveX)/4;paveZ=(z*2+b+paveZ)/4;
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
// The people of a block are made once and kept: who they are (colour, pace, where on the pavement they started) never
// changes, so every frame only moves them. Making a couple of hundred new objects sixty times a second was pure waste.
const sideYaw=[Math.PI/2,0,-Math.PI/2,Math.PI];
// On a river block people walk where there is a quay or a bridge. openWalk gives the stretches of the way round the block that are there, [from, to] along pavePoint(), or null for all of it.
function openWalk(b){
 if(b.type!==4)return null;if(b.ways)return b.ways;
 const [n,s,w,e]=b.quays,ok=[n||bridgeNorth[cityAt(b.i,b.j)]>=0,e||bridgeWest[cityAt(b.i+1,b.j)]>=0,s||bridgeNorth[cityAt(b.i,b.j+1)]>=0,w||bridgeWest[cityAt(b.i,b.j)]>=0],L=sidewalkLength;b.ways=[];
 if(ok.every(Boolean))return b.ways=null,null;
 const first=ok.indexOf(false);for(let k=1;k<5;k++){const a=first+k;if(!ok[a%4]||ok[(a-1)%4]&&k>1)continue;let m=a;while(ok[(m+1)%4]&&m<first+3)m++;b.ways.push([a*L+.2,(m+1)*L-.2]);}
 return b.ways;
}
function walkersOf(b){
 if(b.walkers)return b.walkers;
 const {i,j}=b,perimeter=4*sidewalkLength,ways=openWalk(b),few=[0,0,0,.25,.4,.5,.1][b.zone];b.walkers=[];if(ways&&!ways.length)return b.walkers;
 for(let k=0;k<8;k++){
  const jog=jogger(i,j,k);
  if(!jog&&hash(i,j,k+77)<.2+few)continue; // a fifth of the pedestrians stay at home, which saves drawing them, and more of them where few people live
  const phase=hash(i,j,k)*tau;
  const h={id:i+','+j+','+k,k,i,j,phase,home:k*perimeter/8+phase,walk:(k%2?1.15:-.95)*(jog?3.6:1),jog,umbRoll:hash(i,j,k+20),
   c:jog?'#d9f03a':colors[Math.floor(hash(i,j,k+8)*colors.length)],x:0,y:0,z:0,route:0,yaw:0,running:false,umb:false,chase:-1,run:null,way:ways?ways[k%ways.length]:null};
  // Joggers are worth more but get no star: they are everywhere, and the stars are for the rarer targets.
  if(jog){h.base=30;h.label='JOGGAREN';h.shout='MITT VARVREKORD!';h.star=false;}
  b.walkers.push(h);
 }
 return b.walkers;
}
let chaseSerial=0; // goes up with every new flight, which sends everyone back to their own walk
function moveWalker(h,dt){
 const perimeter=4*sidewalkLength,when=fallen.get(h.id)??elapsed;
 let route=h.home+h.walk*when,back=h.walk<0;
 if(h.way){const [a,e]=h.way,l=e-a,u=wrap(route,2*l);back=back!==u>l;route=a+(u>l?2*l-u:u);} // to the end of the quay and back again
 roundPoint(h.i,h.j,route);
 let x=paveX,z=paveZ,yaw=sideYaw[Math.floor(wrap(route,perimeter)/sidewalkLength)]+(back?Math.PI:0),running=false;
 if(wanted){
  // Once the hunt is on, everyone runs after the bird along the pavement: each to a place of their own by the point nearest to it. They take a moment to get going, slow down before they are there,
  // and do not set off again for a step or two. Then they stand and look up at it.
  let r=h.run;if(!r||h.chase!==chaseSerial){r=h.run={route,x,z,yaw,v:back?-Math.abs(h.walk):Math.abs(h.walk),go:true};h.chase=chaseSerial;}
  if(!scored.has(h.id)){
   const top=(2.75+.55*wanted)*(.9+.2*h.umbRoll),near=closestPavement(h.i,h.j,bird.x,bird.z),place=(h.k-3.5)*1.25;let d;
   if(h.way){const [a,e]=h.way,to=a+wrap(near-a,perimeter);d=clamp((to<=e?to:to-e<a+perimeter-to?e:a)+place,a,e)-r.route;}
   else{d=wrap(near+place-r.route+perimeter/2,perimeter)-perimeter/2;if(d*r.v<0&&Math.abs(d)>perimeter/2-9)d-=Math.sign(d)*perimeter;} // (right across the block both ways are as long: on it goes the way it was going)
   if(Math.abs(d)>2.6)r.go=true;else if(Math.abs(d)<.3)r.go=false;
   r.v+=clamp((r.go?clamp(d*1.7,-top,top):0)-r.v,-9*dt,9*dt);r.route+=r.v*dt;roundPoint(h.i,h.j,r.route);r.x=paveX;r.z=paveZ;
   if(Math.abs(r.v)>.4)r.yaw=sideYaw[Math.floor(wrap(r.route,perimeter)/sidewalkLength)]+(r.v<0?Math.PI:0);else r.yaw=Math.atan2(bird.x-r.x,bird.z-r.z);
  }
  x=r.x;z=r.z;route=r.route;yaw=r.yaw;running=Math.abs(r.v)>.4;
 }
 h.x=x;h.z=z;h.y=deckAt(x,z)||0;h.route=route;h.yaw=yaw;h.hunts=wanted>0;h.running=h.jog?!scored.has(h.id):running;
 h.umb=wanted>=3&&h.umbRoll<.3&&!brokeUmb.has(h.id);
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
// The two rowers on a canal block.
function rowersOf(b){
 if(!b.rowers)b.rowers=[0,1].map(n=>({x:0,y:WATER+.3,z:0,id:'boat'+n+','+b.i+','+b.j,i:b.i,j:b.j,route:0,walk:0,yaw:0,running:false,
  c:n?'#3f7fa8':'#e8e4da',phase:b.i+b.j,fixed:true,base:45,label:'BÅTTUREN',shout:'MAN ÖVER BORD!',star:true,umb:false}));
 const at=boatsAt(b);for(const [n,h] of b.rowers.entries()){h.x=at[n].x;h.z=at[n].z;h.yaw=at[n].yaw;}
 return b.rowers;
}

// ---- On the river: boats in two lanes, one each way, as far apart as kinds of boats need. What there is and where it is follows from the clock alone.
// kind: 0 a sightseeing boat full of tourists, 1 a barge with containers, 2 a rowing boat, 3 a motor boat. On the lakes there are sails as well (4).
const boatKinds=[{long:15,wide:4.4,high:2.4,name:'Sightseeingbåten vann.'},{long:21,wide:5.2,high:3.2,name:'Pråmen vann.'},{long:3.4,wide:1.5,high:.7,name:'Ekan vann.'},{long:7,wide:2.5,high:1.5,name:'Motorbåten vann.'},{long:6,wide:2.2,high:1.1,name:'Segelbåten vann.'}];
const riverRows=riverWays.map(way=>{const r=new Int16Array(CITY+1);for(const [i,j] of way)r[(i+1)&63]=j;r[CITY]=r[0];return r;}); // in which row the river crosses each line
// The middle of river n (0 or 1; the copy that is k*64 rows further on) where it is x metres to the east. riverSlope: how much it turns there.
let riverSlope=0;
function riverMiddle(n,k,x){
 const i=Math.floor(x/tile),q=x-i*tile,a=riverRows[n][i&63],e=riverRows[n][(i&63)+1],t=clamp((q-5)/32,0,1);riverSlope=(e-a)*tile*6*t*(1-t)/32;
 return (k*CITY+a+.5+(e-a)*t*t*(3-2*t))*tile;
}
let boats=[];const boatPool=new Map();
const tourists=['PÅ ER HÖGRA SIDA: BAJS!','DET STOD INTE I BROSCHYREN!','MIN SELFIE!','PENGARNA TILLBAKA!','ÄR DET HÄR INGÅR?','JAG VILL I LAND!'];
function boatCrew(b){ // who is on board: people like all others, who go with the boat
 const P=(x,z,y,c,base,label,shout,star)=>({x:0,y:0,z:0,id:b.id+','+b.crew.length,i:0,j:0,route:0,walk:0,yaw:0,running:false,c,phase:b.crew.length*1.7,fixed:true,base,label,shout,star:!!star,umb:false,seat:[x,y,z]}),add=(...a)=>b.crew.push(P(...a));
 b.crew=[];const paint=k=>colors[(k%8+8)%8]; // (boats have numbers below nought as well)
 if(b.kind===0){for(let n=0;n<8;n++)add(n%2?1.05:-1.05,-5+Math.floor(n/2)*2,.5,paint(n*3+b.n),20,'SIGHTSEEING',tourists[((n+b.n)%6+6)%6]);add(0,5.6,.6,'#f4f1ea',45,'GUIDEN','HÅLL ER I BÅTEN!',true);}
 else if(b.kind===1)add(0,-8.6,1.5,'#27507a',45,'SKEPPAREN','VEM TÄNKER SPOLA DÄCK?');
 else if(b.kind===2)add(0,0,.3,b.n%2?'#3f7fa8':'#e8e4da',45,'BÅTTUREN','MAN ÖVER BORD!');
 else if(b.kind===3){add(0,-.6,.55,'#1d2026',35,'NYA BÅTEN','JAG HAR JUST TVÄTTAT!');add(.6,-2.2,.5,paint(b.n*5),20,'NYA BÅTEN','MIN SOLBRÄNNA!');}
 else add(.3,-1.6,.55,'#c8443a',45,'SEGLAREN','SJÖN SUGER!');
}
function placeBoat(b){
 const s=Math.sin(b.yaw),c=Math.cos(b.yaw);
 for(const h of b.crew){const [x,y,z]=h.seat;h.x=b.x+x*c+z*s;h.z=b.z-x*s+z*c;h.y=b.y+y;h.yaw=b.yaw;}
 boats.push(b);
}
function floatBoats(){
 boats.length=0;if(boatPool.size>400)boatPool.clear();
 const get=(id,kind,n)=>{let b=boatPool.get(id);if(!b){b={id,kind,n,x:0,y:0,z:0,yaw:0,speed:0};boatCrew(b);boatPool.set(id,b);}return b;};
 for(let n=0;n<2;n++){const k=Math.round((bird.z/tile-riverRows[n][0])/CITY);if(Math.abs(riverMiddle(n,k,bird.x)-bird.z)>260)continue;
  for(const dir of [1,-1]){const v=dir>0?2.6:2.1,gap=63,from=Math.floor((bird.x-125-dir*v*elapsed)/gap);
   for(let m=from;m<=from+5;m++){const h=hash(m,n*2+k*7,dir+811);if(h<.22)continue;const kind=h<.42?0:h<.55?1:h<.8?2:3;if(racing&&kind!==2)continue; // (on the ring course the river is kept clear)
    const x=(m+.5+.3*(hash(m,n,812)-.5))*gap+dir*v*elapsed,z=riverMiddle(n,k,x);
    const b=get('flod'+n+','+k+','+dir+','+m,kind,m),l=Math.hypot(1,riverSlope),o=dir*(kind===2?6.2:4.3);b.yaw=Math.atan2(dir,dir*riverSlope);b.x=x-o*riverSlope/l;b.z=z+o/l;b.y=WATER+.04;b.speed=v;placeBoat(b);}}
 }
 const ix=Math.floor(bird.x/tile),iz=Math.floor(bird.z/tile); // sails on the lakes
 for(let i=ix-3;i<=ix+3;i++)for(let j=iz-3;j<=iz+3;j++){if(!(riverLinks[cityAt(i,j)]&48)||hash(i,j,813)<.45)continue;
  const b=get('segel'+i+','+j,4,i*3+j),a=elapsed*.13*(hash(i,j,814)<.5?1:-1)+hash(i,j,815)*tau,turn=hash(i,j,814)<.5?1:-1;
  b.x=(i+.5)*tile+8*Math.sin(a);b.z=(j+.5)*tile+8*Math.cos(a);b.y=WATER+.04;b.yaw=a+turn*Math.PI/2;b.speed=1;placeBoat(b);}
}
// The boat that something at x,y,z is touching.
function boatHit(b,x,y,z,r=0){
 const k=boatKinds[b.kind],s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=x-b.x,dz=z-b.z,side=dx*c-dz*s,along=dx*s+dz*c,d=[k.wide/2+r-Math.abs(side),k.long/2+r-Math.abs(along),k.high+b.y+r-y],m=Math.min(...d);
 if(m<0)return null;const i=d.indexOf(m);return {n:i===2?[0,1,0]:i===0?[Math.sign(side)*c,0,-Math.sign(side)*s]:[Math.sign(along)*s,0,Math.sign(along)*c],depth:m,cause:k.name};
}

const brokeUmb=new Set(), alarms=new Map();
let hawk=null;
// ---- High-value targets (gold stars): they move, which is what makes them worth more.
function jogger(i,j,k){return k===7&&hash(i,j,91)<.4;}
// Boats drift down the canal, under the bridges and on into the next block.
// Two lanes, one each way, with their own speed and spacing per canal. The same formula in every block, so a boat
// that slips under a bridge comes out on the other side.
function boatsAt(b){
 const a=hash(b.i,1,3),c=hash(b.i,2,3);
 return [{x:b.x+19+.6*Math.sin(elapsed*.4+b.j),z:b.z+wrap(elapsed*(1.6+a)+a*tile,tile),yaw:0},
         {x:b.x+23+.6*Math.sin(elapsed*.3+b.j),z:b.z+tile-wrap(elapsed*(1.3+c)+c*tile,tile),yaw:Math.PI}];
}
function balloons(){
 const out=[],S=168,ci=Math.round(bird.x/S),cj=Math.round(bird.z/S);
 for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
  const h=hash(i,j,55);if(h<.45)continue;const s=h*40;
  out.push({id:'bal'+i+','+j,hue:h,x:i*S+84+30*Math.sin(elapsed*.06+s),y:44+7*Math.sin(elapsed*.1+s),z:j*S+84+30*Math.cos(elapsed*.05+s)});
 }
 return out;
}
function gather(dt=0){
 people.length=0;const ix=Math.floor(bird.x/tile),iz=Math.floor(bird.z/tile);
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
  const b=block(i,j);
  for(const h of walkersOf(b)){moveWalker(h,dt);people.push(h);}
  if(b.type===3)for(const h of rowersOf(b))people.push(h);
  if(!onEventSquare(i,j))for(const h of folkOf(b)){if(h.play)playBall(h,b);else h.yaw=h.yaw0;people.push(h);}
 }
 floatBoats();for(const b of boats)for(const h of b.crew)people.push(h);
 eventPeople();
}
// Eight players and a ball that nobody ever sees go in the goal: they run about after it, each in a part of the pitch of their own. The referee stands and points.
function playBall(h,b){
 if(scored.has(h.id))return;const n=h.play,t=elapsed*.55,s=hash(b.i,b.j,n+260)*9,bx=5.5*Math.sin(t*.9+b.i)+2*Math.sin(t*2.3),bz=8*Math.sin(t*.7+b.j*2)+2*Math.sin(t*1.9);
 const hx=n===9?6*Math.sin(t*.5):(n%3-1)*4.6,hz=n===1?-9.6:n===2?9.6:n===9?0:(Math.floor((n-3)/2)-1)*5.6,go=n<3?.18:.55,x=b.x+21+mix(hx,bx,go)+.8*Math.sin(t*1.7+s),z=b.z+21+(n<3?hz:mix(hz,bz,go)+.8*Math.cos(t*1.4+s)),dx=x-h.x,dz=z-h.z;
 h.running=true;h.yaw=Math.atan2(b.x+21+bx-x,b.z+21+bz-z);h.x=x;h.z=z;h.route+=Math.hypot(dx,dz); // (whoever stands still looks at the ball)
}
// How far each car has fallen behind its place in the stream because it had to stop.
const lag=new Map();let lastClock=0;
// A car's id, kind and colour never change, so they are worked out once and the same object is handed out every frame.
const carPool=new Map();
function carFor(across,lane,n){
 const key=((lane+50000)*200000+n+100000)*2+(across?1:0);let c=carPool.get(key);if(c)return c;
 const kind=hash(lane,n,11),direction=lane%2===0?1:-1;
 c={id:'car:'+across+','+lane+','+n,across,lane,direction,road:across*1e6+lane,ew:across,jitter:6*hash(lane,n,5+across)-3,x:0,y:0,z:0,tilt:0,along:0,speed:0,stopped:false,
  yaw:(across?Math.PI/2:0)+(direction<0?Math.PI:0),bus:kind<.09,cab:kind>=.09&&hash(lane,n,7+across)<.16,hatch:hash(lane,n,3)<.45,color:carPaint[Math.floor(hash(lane,n,+across)*carPaint.length)]};
 if(carPool.size>4000)carPool.clear(); // a very long flight: start over rather than grow for ever
 carPool.set(key,c);return c;
}
function parkedOf(b){
 return b.parkedCars||(b.parkedCars=b.parked.map((p,n)=>({id:'park:'+b.i+','+b.j+','+n,parked:true,x:p.x,y:0,z:p.z,tilt:0,yaw:p.yaw,speed:0,cab:false,hatch:n%2===0,color:p.c,spot:p})));
}
// Cars on a bridge: how high up they are and how much they lean with it.
function onDeck(c){
 c.y=c.tilt=0;if(blockType(Math.floor(c.x/tile),Math.floor(c.z/tile))!==4)return;const y=deckAt(c.x,c.z);if(y===null)return;
 const s=1.6*Math.sin(c.yaw),k=1.6*Math.cos(c.yaw),f=deckAt(c.x+s,c.z+k)||0,r=deckAt(c.x-s,c.z-k)||0;c.y=(f+r)/2;c.tilt=Math.atan2(f-r,3.2);
}
// The cars on a street that ends at a quay go round and round: up this street, along the quay, down the next one. They keep the same time as all others, so that the
// streams still pass through each other's gaps at the crossings, and along the quay they use the half of the street that its own traffic does not.
const tripsDone=new Set();
function roundTrips(across,lane,alongPos){
 const way=laneRoute(across,lane,alongPos),up=way.up*tile+1.45,down=way.down*tile-1.45,mid=(way.up+way.down)*tile/2;
 for(const [A,B] of way.free){
  if(alongPos<A-125||alongPos>B+125)continue;const key=(across?'e':'n')+way.up+','+A;if(tripsDone.has(key))continue;tripsDone.add(key);
  const L=B-A,all=2*L+2*tile,count=Math.round(all/tile),row=Math.round(A/tile),side=v=>v-(Math.round(v/tile)%2===0?1.45:-1.45),a=side(A),b=side(B),r=5; // a and b: where it goes along the quays
  const spot=s=>s<L?[up,mix(a,b,s/L)]:s<L+tile?[mix(up,down,(s-L)/tile),b]:s<2*L+tile?[down,mix(b,a,(s-L-tile)/L)]:[mix(down,up,(s-2*L-tile)/tile),a];
  for(let k=0;k<count;k++){
   const c=carFor(across,way.up,row*128+k);if(wrecks.has(c.id))continue;
   const s=wrap(k*tile+(across?0:21)+5.2*trafficClock+c.jitter-(lag.get(c.id)||0),all);let p=spot(s);
   if(Math.abs(p[1]-alongPos)>110||Math.abs(p[0]-(across?bird.z:bird.x))>110)continue;
   let q=spot(wrap(s+.6,all));const near=[0,L,L+tile,2*L+tile,all].find(e=>Math.abs(s-e)<r); // round the corner in a bend
   if(near!==undefined){const bend=u=>{const t=(u-near+r)/(2*r),e=spot(wrap(near-r,all)),m=spot(near%all),f=spot(wrap(near+r,all));return [0,1].map(i=>(1-t)*(1-t)*e[i]+2*t*(1-t)*m[i]+t*t*f[i]);};p=bend(s);q=bend(s+.3);}
   const dl=q[0]-p[0],da=q[1]-p[1];c.x=across?p[1]:p[0];c.z=across?p[0]:p[1];c.yaw=across?Math.atan2(da,dl):Math.atan2(dl,da);c.ew=Math.abs(Math.sin(c.yaw))>.7;c.road=key;
   c.along=s;c.speed=5.2*trafficFactor;onDeck(c);cars.push(c);
  }
 }
}
function traffic(){
 tripsDone.clear();
 const moved=Math.max(0,trafficClock-lastClock)*5.2;lastClock=trafficClock;
 cars.length=0;
 // Each car owns a persistent lane and identity as the visible blocks scroll.
 for(const across of [false,true]){
  const sidePos=across?bird.z:bird.x,alongPos=across?bird.x:bird.z;
  for(let lane=Math.round(sidePos/tile)-2;lane<=Math.round(sidePos/tile)+2;lane++){
   if(streetGaps[+across].has(lane&63)){roundTrips(across,lane,alongPos);continue;} // this street ends at the river
   // All lanes run at one speed with one car per block, and the two directions of travel are half a block out of step,
   // so streams of cars cross each junction in turn (as if on green lights) and never drive through each other.
   const direction=lane%2===0?1:-1,speed=direction*5.2;
   const offset=(across?0:21)+speed*trafficClock,spacing=tile;
   const first=Math.floor((alongPos-100-offset)/spacing);
   for(let n=first;n<=first+5;n++){
    const c=carFor(across,lane,n);if(wrecks.has(c.id))continue;
    const along=n*spacing+offset+c.jitter-direction*(lag.get(c.id)||0),side=lane*tile+direction*1.45;
    c.along=along;c.x=across?along:side;c.z=across?side:along;c.yaw=(across?Math.PI/2:0)+(direction<0?Math.PI:0);c.speed=Math.abs(speed)*trafficFactor;
    if(events.length&&givesWay(c))continue; // a parade has the lane (events.js)
    onDeck(c);cars.push(c);
   }
  }
 }
 // Parked cars: they do not move, but they can be hit (the alarm goes off) and flown into.
 const px=Math.floor(bird.x/tile),pz=Math.floor(bird.z/tile);
 for(let i=px-2;i<=px+2;i++)for(let j=pz-2;j<=pz+2;j++)for(const c of parkedOf(block(i,j))){
  if(wrecks.has(c.id))continue;
  c.x=c.spot.x;c.z=c.spot.z;c.yaw=c.spot.yaw;cars.push(c); // back in its bay, in case it has been knocked about and towed
 }
 eventCars();
 // Drivers brake: a car stops behind a wreck or a stopped car, and gives way to cross traffic already in the junction.
 // Once the way is clear it drives a little faster until it is back in its place. Only a car that had no room to stop crashes.
 const moving=cars.filter(c=>!c.parked),blockers=[...moving,...wrecks.values(),...eventBlocks()];
 // Only vehicles in the neighbouring 14 m squares can be in the way, so each car checks those instead of all of them.
 // (Any one vehicle in the way is enough to stop, so the order they are looked at in makes no difference.)
 const grid=new Map(),cellKey=(gx,gz)=>(gx+50000)*100000+gz+50000;
 for(const o of blockers){const key=cellKey(Math.floor(o.x/14),Math.floor(o.z/14));let l=grid.get(key);if(!l)grid.set(key,l=[]);l.push(o);}
 for(const c of moving){
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),held=lag.get(c.id)||0,gx=Math.floor(c.x/14),gz=Math.floor(c.z/14);let stop=false;
  for(let i=gx-1;i<=gx+1&&!stop;i++)for(let j=gz-1;j<=gz+1&&!stop;j++){
   const l=grid.get(cellKey(i,j));if(!l)continue;
   for(const o of l){
    if(o===c)continue;
    const dx=o.x-c.x,dz=o.z-c.z,ahead=dx*fx+dz*fz;
    if(ahead<=0||ahead>(o.bus||c.bus?13:8.5)||Math.abs(dx*fz-dz*fx)>2.1||o.runs&&ahead<(c.bus?6.8:4))continue;
    if(wrecks.has(o.id)||o.stopped||o.road===c.road||(c.ew&&!o.ew)){stop=true;break;}
   }
  }
  c.stopped=stop;
  if(stop)lag.set(c.id,held+moved);else if(held>0){const left=held-moved*.6;if(left>0)lag.set(c.id,left);else lag.delete(c.id);}
 }
 if(lag.size>300)for(const id of lag.keys())if(!moving.some(c=>c.id===id))lag.delete(id);
 // Wrecks are towed after a while.
 for(const w of [...wrecks.values()]){
  if(elapsed-w.pileTime>24){wrecks.delete(w.id);continue;}
  if(w.parked)continue;
  for(const c of cars){ // anything that drives into a wreck, from any direction, crashes into it
   if(c.parked||wrecks.has(c.id)||Math.abs(c.x-w.x)>9||Math.abs(c.z-w.z)>9)continue;
   if(carContact(w,c.x,1,c.z,c.bus?1.6:1.15))crashCar(c,w);
  }
 }
 cars=cars.filter(c=>!wrecks.has(c.id));
 for(const c of wrecks.values()){
  const t=clamp((elapsed-c.hitTime)/.65,0,1),travel=c.speed*.33*(1-(1-t)**2);
  c.yaw=c.startYaw+c.spin*t*(2-t)*(c.chain>1?.35:1);
  c.x=c.startX+travel*Math.sin(c.startYaw)+.85*t*c.spin*Math.cos(c.startYaw);
  c.z=c.startZ+travel*Math.cos(c.startYaw)-.85*t*c.spin*Math.sin(c.startYaw);
  onDeck(c);if(Math.abs(c.x-bird.x)<110&&Math.abs(c.z-bird.z)<110)cars.push(c);
 }
}
function crashCar(c,parent,mine=true){ // mine: the player's doing. What a tank runs over, and what then drives into that, pays nothing.
 if(wrecks.has(c.id))return;
 Object.assign(c,{startX:c.x,startZ:c.z,startYaw:c.yaw,hitTime:elapsed,spin:hash(c.x,c.z,2)>.5?1:-1,
  pileTime:parent?parent.pileTime:elapsed,mine:parent?parent.mine:mine,chain:parent?parent.chain+1:1});
 wrecks.set(c.id,c);crunch();if(Math.hypot(c.x-bird.x,c.z-bird.z)<30)shake=Math.max(shake,.4);
 if(parent&&c.mine){carsHit++;run.chain=Math.max(run.chain,c.chain);award(15*c.chain,'KEDJEKROCK ×'+c.chain,null,0,[c.x,c.y+2.5,c.z]);}
}
// The tank refills by itself as soon as the bird stops spraying.
function recharge(dt,pressed){
 if(!pressed||emptyTank){
  refillWait-=dt;
  if(refillWait<=0){tank=Math.min(1,tank+dt*.26);if(tank>=.25)emptyTank=false;}
 }
}
// Fresh droppings on the ground are slippery: cars spin out on a big patch, people on a small one. With pizza cheese in them they are glue instead: they last longer, and a single one is enough.
const stuckSays=['MIN SKO!','JAG SITTER FAST!','ÄR DET OST?!','SLÄPP!','INTE NYA SKORNA!'];
function slips(){
 // The fresh puddles on the ground go into 2 m squares, so that each car and person only looks at the few beside it.
 const cells=new Map(),cellKey=(gx,gz)=>(gx+50000)*100000+gz+50000;let fresh=0;
 for(const s of stains){
  if(s.used||s.wall!==undefined||s.y>=.3||elapsed-s.t>=(s.sticky?45:25))continue;
  const key=cellKey(Math.floor(s.x/2),Math.floor(s.z/2));let l=cells.get(key);if(!l)cells.set(key,l=[]);l.push(s);fresh+=s.sticky?2:1;
 }
 if(fresh<2)return;
 const near=(x,z,r)=>{
  const patch=[],r2=r*r;
  for(let i=Math.floor((x-r)/2);i<=Math.floor((x+r)/2);i++)for(let j=Math.floor((z-r)/2);j<=Math.floor((z+r)/2);j++){
   const l=cells.get(cellKey(i,j));if(l)for(const s of l)if(!s.used&&(s.x-x)**2+(s.z-z)**2<r2)patch.push(s);
  }
  return patch;
 };
 for(const c of cars){
  if(c.parked||wrecks.has(c.id))continue;
  const patch=near(c.x,c.z,1.8),glue=patch.filter(s=>s.sticky).length>1;if(patch.length<6&&!glue)continue;
  for(const s of patch)s.used=true;
  crashCar(c);carsHit++;run.carSlips++;run.stuck+=+glue;award(glue?25:20,glue?'FASTKLISTRAD BIL':'BAJSHALKA',null,0,[c.x,2.5,c.z]);bubble(c.x,2.3,c.z,glue?'DEN SITTER FAST!':'JAG HALKAR!');if(glue)unstick();
 }
 for(const h of people){
  if(h.fixed||h.event||h.y>.1||scored.has(h.id))continue; // (not on a bridge)
  const patch=near(h.x,h.z,.9),glue=patch.some(s=>s.sticky);if(patch.length<2&&!glue)continue;
  if(glue){for(const s of patch)s.used=true;scored.add(h.id);fallen.set(h.id,elapsed);run.people++;run.stuck++;award(10,'FASTNADE',null,0,[h.x,2.4,h.z]);bubble(h.x,2.1,h.z,stuckSays[run.stuck%stuckSays.length]);unstick();continue;}
  for(const s of patch)s.used=true;
  scored.add(h.id);fallen.set(h.id,elapsed);hits++;run.people++;feedLine('HALKADE',5);addPoints(5);
  popups.push({x:h.x,y:2.2,z:h.z,text:'+5',t:elapsed});bubble(h.x,2.1,h.z,'HOPPSAN!');yelp();
 }
}
// One hit from fruit or the hawk costs a feather; only the last one brings the bird down.
function hurt(text,surface,wall){
 if(shield>0||state!=='play')return;
 if(racing){shield=1;blow(surface.n,.3);tone(260,120,.18,'sawtooth',.04);return;} // on the ring course a knock only costs time
 if(run.cleanPts===undefined)run.cleanPts=points; // how far the flight got with every feather left (see countFlight)
 if(--feathers>0){
  const hawked=surface.hawk;shield=hawked?gripTime+1.5:1.5;combo=0;comboTime=0;blow(surface.n,hawked?1:.4);
  if(hawked)slowDown(.28,.62);else if(!wall){bird.vy-=7;bird.speed=Math.max(10,bird.speed*.7);} // (what the hawk does to the flight: mauled in hawk.js)
  banner(text,feathers===1?'Sista fjädern':feathers+' fjädrar kvar','hurt',1.9);tone(260,90,.25,'sawtooth',.06);return;
 }
 startCrash(surface);
}
// ---- Five stars: tanks roll in along the streets and fire shells that burst into wide nets.
// They do not trust bridges, and a street that ends at the river is no way either: goodWay says whether the next bit of street is one.
let tanks=[],tankWait=0;
const goodWay=(ax,dir,x,z)=>{const line=Math.round((ax?x:z)/tile),at=Math.round((ax?z:x)/tile);return firmStreet(!ax,line,dir>0?at:at-1);};
function tankContact(t,x,y,z,r=0){
 if(y>2.7+r)return false;
 const dx=x-t.x,dz=z-t.z,s=Math.sin(t.yaw),c=Math.cos(t.yaw);
 return Math.abs(dx*c-dz*s)<1.9+r&&Math.abs(dx*s+dz*c)<3.5+r;
}
function updateTanks(dt){
 if(wanted<5){tanks=[];return;}
 tankWait-=dt;
 if(tankWait<=0&&tanks.filter(t=>t.hp>0).length<2){
  // Arrive at a crossing a couple of blocks ahead of the bird, so flying straight on does not shake them off.
  let tx=Math.round((bird.x+Math.sin(bird.angle)*105)/tile)*tile,tz=Math.round((bird.z+Math.cos(bird.angle)*105)/tile)*tile;for(let k=0;k<4&&overWater(tx,tz);k++)tz+=tile;
  const sx=Math.sign(tx-bird.x)||1,[ax,dir]=[[0,-sx],[1,Math.sign(bird.z-tz)||1],[0,sx],[1,-(Math.sign(bird.z-tz)||1)]].find(([a,d])=>goodWay(a,d,tx,tz))||[0,-sx];
  tanks.push({x:tx,z:tz,ax,dir,yaw:ax?(dir>0?0:Math.PI):dir*Math.PI/2,turret:0,hp:14,cool:3,aim:0,dead:0,splats:[],id:Math.random(),speed:0,mode:'drive',plan:null,pitch:0,roll:0,recoil:0,fired:-9,muzzle:null,exhaust:0,left:0,right:0,vl:0,vr:0,lift:0});
  if(tankWait>-90)banner('STRIDSVAGNAR','Sväng när de siktar','alert',3.2);
  tankWait=9;
 }
 for(const t of tanks){
  t.recoil*=Math.exp(-dt*3.5);
  if(t.hp<=0){t.dead+=dt;t.speed=Math.max(0,t.speed-6*dt);t.vl=t.vr=0;t.pitch=mix(t.pitch,0,1-Math.exp(-dt*3));t.lift=mix(t.lift||0,-.115,1-Math.exp(-dt*2.6));continue;} // (the barrel sinks)
  // Forty tonnes do not turn on a coin: the tank brakes before a crossing where it means to turn,
  // stops, pivots on its tracks to the new street and then pulls away again. Straight on it keeps its speed.
  const top=9,accel=3.2,brake=5.5,before=t.speed,faced=t.yaw;
  if(t.mode==='pivot'){
   const d=wrap(t.goalYaw-t.yaw+Math.PI,tau)-Math.PI,turn=clamp(d,-1.05*dt,1.05*dt)*clamp(Math.abs(d)/.25,.35,1);
   t.yaw+=turn;t.roll=mix(t.roll,-turn/dt*.03,1-Math.exp(-dt*6));
   if(Math.abs(d)<.015){t.yaw=t.goalYaw;t.mode='drive';t.roll=0;}
  }else{
   const along=t.ax?'z':'x',cross=t.ax?'x':'z',pos=t[along];
   const node=t.dir>0?(Math.floor((pos+.01)/tile)+1)*tile:(Math.ceil((pos-.01)/tile)-1)*tile,dist=(node-pos)*t.dir;
   if(!t.plan||t.plan.node!==node){ // decide what to do at the next crossing: turn towards the bird if that is the shorter way
    const ahead=bird[along]-node,side=bird[cross]-t[cross];
    t.plan=Math.abs(side)>Math.abs(ahead)+6||ahead*t.dir<-8?{node,turn:true,ax:1-t.ax,dir:Math.sign(side)||1}:{node,turn:false};
    const at=t.ax?[t.x,node]:[node,t.z],good=(ax,dir)=>goodWay(ax,dir,...at),q=t.plan,s=Math.sign(side)||1;
    if(!good(q.turn?q.ax:t.ax,q.turn?q.dir:t.dir)){const w=[[1-t.ax,s],[t.ax,t.dir],[1-t.ax,-s],[t.ax,-t.dir]].find(w=>good(...w));if(w)t.plan=w[0]===t.ax&&w[1]===t.dir?{node,turn:false}:{node,turn:true,ax:w[0],dir:w[1]};}
   }
   const target=t.plan.turn?Math.min(top,Math.max(.9,Math.sqrt(2*brake*Math.max(0,dist-.4)))):top;
   t.speed=t.speed<target?Math.min(target,t.speed+accel*dt):Math.max(target,t.speed-brake*dt);
   const step=t.speed*dt;
   if(t.plan.turn&&dist<=step+.02){
    t[along]=node;t.speed=0;t.ax=t.plan.ax;t.dir=t.plan.dir;t.plan=null;t.mode='pivot';
    t.goalYaw=t.ax?(t.dir>0?0:Math.PI):t.dir*Math.PI/2;
   }else t[along]+=t.dir*step;
   t.yaw+=clamp(wrap((t.ax?(t.dir>0?0:Math.PI):t.dir*Math.PI/2)-t.yaw+Math.PI,tau)-Math.PI,-dt*.8,dt*.8);
   t.roll=mix(t.roll,0,1-Math.exp(-dt*4));
  }
  { // how far each track has gone round: the outer one further in a bend, and one of them backwards when it turns on the spot
   const turned=(wrap(t.yaw-faced+Math.PI,tau)-Math.PI)*1.53,gone=t.mode==='pivot'?0:t.speed*dt;t.left=(t.left||0)+gone+turned;t.right=(t.right||0)+gone-turned;t.vl=(gone+turned)/Math.max(dt,1e-4);t.vr=(gone-turned)/Math.max(dt,1e-4);}
  // The hull squats back when it pulls away and dips forward when it brakes; firing rocks it back.
  const a=(t.speed-before)/Math.max(dt,1e-4);t.pitch=mix(t.pitch,clamp(-a*.009,-.05,.05),1-Math.exp(-dt*5));
  t.exhaust=a>.5||t.mode==='pivot'?Math.min(1,t.exhaust+dt*3):Math.max(0,t.exhaust-dt*1.2);
  for(const c of cars)if(!c.parked&&!wrecks.has(c.id)&&tankContact(t,c.x,1,c.z,1))crashCar(c,null,false); // nothing stops a tank
  const dx=bird.x-t.x,dz=bird.z-t.z,far=Math.hypot(dx,dz);
  t.turret+=clamp(wrap(Math.atan2(dx,dz)-t.turret+Math.PI,tau)-Math.PI,-dt*2.2,dt*2.2);
  t.lift=mix(t.lift||0,clamp(Math.atan2(bird.y-2.1,far-1),-.08,.75),1-Math.exp(-dt*5)); // the gun follows the bird up
  t.cool-=dt;
  if(t.aim>0){
   t.aim-=dt;
   if(t.aim<=0){ // fire at where the bird will be; the shell cannot turn
    // Lead the bird along the curve it is actually flying, including its turn and its climb or sink.
    const speed=78,v=forwardSpeed();let T=Math.hypot(far,bird.y-2.8)/speed,px=0,pz=0;
    for(let k=0;k<3;k++){const a=bird.angle+(bird.turn||0)*T*.85;px=bird.x+(Math.abs(bird.turn||0)>.05?(Math.cos(bird.angle)-Math.cos(a))/(bird.turn)*v*.85+Math.sin(bird.angle)*v*T*.15:Math.sin(bird.angle)*v*T);
     pz=bird.z+(Math.abs(bird.turn||0)>.05?(Math.sin(a)-Math.sin(bird.angle))/(bird.turn)*v*.85+Math.cos(bird.angle)*v*T*.15:Math.cos(bird.angle)*v*T);T=Math.hypot(px-t.x,bird.y-2.8,pz-t.z)/speed;}
    const tx=px-t.x,ty=bird.y+bird.vy*T*.8-2.8,tz=pz-t.z,l=Math.hypot(tx,ty,tz)||1;
    thrown.push({kind:'shell',x:t.x+tx/l*3.5,y:2.8+ty/l*3.5,z:t.z+tz/l*3.5,vx:tx/l*speed,vy:ty/l*speed,vz:tz/l*speed,age:0,windup:0,fuse:Math.max(.15,T-.13),spin:0});
    cannon(far);t.recoil=1;t.fired=elapsed;{const s=Math.sin(t.turret),c=Math.cos(t.turret),u=Math.cos(t.lift),r=1.15+4.09*u;t.muzzle=[t.x+s*r,2.1+4.09*Math.sin(t.lift),t.z+c*r];t.aimed=[s*u,Math.sin(t.lift),c*u];} // (where the barrel ends, see tank.js)
    if(far<60)shake=Math.max(shake,.35);
   }
  }else if(t.cool<=0&&far<150&&bird.y>4){t.aim=.85;t.cool=4.2;}
 }
 tanks=tanks.filter(t=>(t.hp>0||t.dead<25)&&Math.hypot(t.x-bird.x,t.z-bird.z)<210);
}

// ---- Four stars: a police helicopter. It follows the bird above the rooftops and sweeps a searchlight after it.
// The beam turns slowly, so hard turns shake it off, and a building between the bird and the helicopter hides it.
// Held in the light long enough, the bird gets a net fired at it from the open side door.
let heli=null,heliEnabled=false; // switched off for now: set heliEnabled to true to bring it back at four stars
function heliSees(h){
 const dx=bird.x-h.x,dy=bird.y-h.y,dz=bird.z-h.z;
 for(let k=1;k<12;k++){const f=k/12;if(solid(h.x+dx*f,h.y+dy*f,h.z+dz*f))return false;}
 return true;
}
function updateHeli(dt){
 if(wanted<4||!heliEnabled){heli=null;return;}
 const b=bird;
 if(!heli){
  heli={x:b.x-Math.sin(b.angle)*160,y:62,z:b.z-Math.cos(b.angle)*160,vx:0,vy:0,vz:0,yaw:b.angle,tilt:0,roll:0,rotor:0,
   beam:[0,-1,0],lock:0,cool:3,lit:false,seen:false};
  banner('POLISHELIKOPTERN','Göm dig från strålkastaren','alert',3.2);
 }
 const h=heli,v=forwardSpeed();
 // Hang behind and above the bird, never below the rooftops.
 const tx=b.x-Math.sin(b.angle)*20,tz=b.z-Math.cos(b.angle)*20,ty=Math.max(b.y+17,50);
 const ax=clamp((tx-h.x)*.9-h.vx*1.5,-13,13),ay=clamp((ty-h.y)*1.2-h.vy*2,-8,8),az=clamp((tz-h.z)*.9-h.vz*1.5,-13,13);
 h.vx+=ax*dt;h.vy+=ay*dt;h.vz+=az*dt;const sp=Math.hypot(h.vx,h.vz),max=30;if(sp>max){h.vx*=max/sp;h.vz*=max/sp;}
 h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;h.rotor+=dt*38;
 // The nose points where it is going when it is fast, and at the bird when it hovers. It leans into its acceleration.
 const want=sp>6?Math.atan2(h.vx,h.vz):Math.atan2(b.x-h.x,b.z-h.z),turn=wrap(want-h.yaw+Math.PI,tau)-Math.PI;
 h.yaw+=clamp(turn,-dt*1.2,dt*1.2);
 const fwd=ax*Math.sin(h.yaw)+az*Math.cos(h.yaw),side=ax*Math.cos(h.yaw)-az*Math.sin(h.yaw);
 h.tilt=mix(h.tilt,clamp(fwd*.025,-.3,.3),1-Math.exp(-dt*3));h.roll=mix(h.roll,clamp(side*.025,-.3,.3),1-Math.exp(-dt*3));
 // The searchlight swings towards the bird at a limited rate.
 const dx=b.x-h.x,dy=b.y-h.y,dz=b.z-h.z,d=Math.hypot(dx,dy,dz)||1,goal=[dx/d,dy/d,dz/d];
 const cos=clamp(h.beam[0]*goal[0]+h.beam[1]*goal[1]+h.beam[2]*goal[2],-1,1),ang=Math.acos(cos),f=Math.min(1,.9*dt/Math.max(1e-4,ang));
 h.beam=h.beam.map((q,i)=>mix(q,goal[i],f));const bl=Math.hypot(...h.beam)||1;h.beam=h.beam.map(q=>q/bl);
 h.seen=heliSees(h);h.lit=h.seen&&ang<.16&&d<140;
 h.lock=clamp(h.lock+(h.lit?dt/1.8:-dt/1.2),0,1);h.cool-=dt;
 if(h.lock>=1&&h.cool<=0&&state==='play'){ // fire a net at where the bird will be
  const speed=48,T=d/speed,px=b.x+Math.sin(b.angle)*v*T-h.x,py=b.y+b.vy*T*.5-h.y,pz=b.z+Math.cos(b.angle)*v*T-h.z,l=Math.hypot(px,py,pz)||1;
  thrown.push({kind:'shell',x:h.x,y:h.y-1.2,z:h.z,vx:px/l*speed,vy:py/l*speed,vz:pz/l*speed,age:0,windup:0,fuse:Math.max(.15,T-.15),spin:0});
  burst({type:'bandpass',from:1800,to:300,q:1.4,gain:.35,dur:.25});h.lock=.35;h.cool=4;
 }
 if(state==='play'&&Math.hypot(b.x-h.x,b.y-h.y+.6,b.z-h.z)<3.4)startCrash({n:[0,1,0],depth:0,cause:'Helikoptern vann.'});
}
