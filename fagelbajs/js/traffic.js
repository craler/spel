'use strict';
// ---- Traffic. Every driver decides for themselves: how fast they like to go, how close they keep, when they brake and where they turn. They drive on the right, stop at the lights, wait their
// turn where there are none, let people over the street, queue, indicate, pull in to the kerb on an errand, and brake too late now and then.
// A street is what lies between two crossings (nodes, 42 m apart). d says which way: 0 to larger z, 1 to larger x, 2 and 3 back again; so d+1 is to the right and d+3 to the left.
const LANE=1.45, HOLD=8.9, ATKERB=1.8; // (whoever stands ATKERB further to the right than others drive can be passed)
// how far from the middle of the street they keep, and how far before the middle of a crossing they wait (the zebra crossing lies at 5.5 to 8)
const compass=[[0,1],[1,0],[0,-1],[-1,0]];
// The ways over a crossing: straight on, to the right, (nothing,) to the left. len: how long it is from 6 m before the middle to 6 m after it; r: the radius of the bend.
const crossWays=[{len:12,r:0},{len:4.55*Math.PI/2,r:4.55},null,{len:7.45*Math.PI/2,r:7.45}];
const nodeKey=(I,J)=>(I+32768)*65536+J+32768,streetKey=(I,J,d)=>nodeKey(I,J)*4+d;
// How fast people drive there (m/s) and how many cars there are to each lane of a street, for each district: inner town, old town, city, tower blocks, villas, harbour, park.
const streetLimit=[8.6,5.2,9.4,9,7,9,8.6],streetCars=[.44,.17,.48,.33,.2,.3,.28];
const carPool=new Map(); // the cars that drive about just now
let lastClock=0; // how far trafficClock had come when they last moved
let roads=null; // all that changes: nodes (who has been let into which crossing), full (the streets that are in reach), born (how many cars there have been), and when things may happen again
const zebras=new Map(); // who is on a zebra crossing, or waits to be: streetKey of the street that it crosses, seen from its crossing (walkers.js fills it in)
const scares=[]; // where something has just happened that people stop and stare at: {x,z,t}
function resetTraffic(){lastClock=0;carPool.clear();zebras.clear();scares.length=0;roads={nodes:new Map(),full:new Set(),born:0,cell:'',wait:0,honk:0,shut:''};}
// Whether the street from node I,J in direction d can be driven on, and what is known about it. It follows from the plan of the city.
const streetFacts=new Map(),nodeFacts=new Map();
function streetOpen(I,J,d){
 const i=d===3?I-1:I,j=d===2?J-1:J;return d%2?firmStreet(true,J,i)||bridgeNorth[cityAt(i,J)]>=0:firmStreet(false,I,j)||bridgeWest[cityAt(I,j)]>=0;
}
function streetAt(I,J,d){
 const key=streetKey(I,J,d);let q=streetFacts.get(key);if(q)return q;if(streetFacts.size>6000)streetFacts.clear();
 const z=zoneOf(d===3?I-1:I,d===2?J-1:J);q={open:streetOpen(I,J,d),limit:streetLimit[z],cars:streetCars[z],zone:z};streetFacts.set(key,q);return q;
}
// ways: how many streets meet there. lights: whether it has traffic lights, as every other crossing in the middle of town. late: how far behind the others its lights are.
function nodeAt(I,J){
 const key=nodeKey(I,J);let q=nodeFacts.get(key);if(q)return q;if(nodeFacts.size>3000)nodeFacts.clear();
 const ways=[0,1,2,3].filter(d=>streetOpen(I,J,d)).length,z=zoneOf(I,J),dry=[[0,0],[-1,0],[0,-1],[-1,-1]].every(([a,b])=>blockType(I+a,J+b)!==4);
 q={ways,lights:ways===4&&dry&&I%2===0&&J%2===0&&(z===ZONE.inner||z===ZONE.high),late:hash(I,J,401)*17};nodeFacts.set(key,q);return q;
}
// The lights, for those who come along z (axis 0) or along x (1): 0 red, 1 red and yellow, 2 green, 3 yellow. left: how long the green lasts yet.
const greenFor=6.7,lightRound=17;let greenLeft=0;
function lightAt(node,axis){
 const t=wrap(elapsed+node.late+(axis?lightRound/2:0),lightRound);greenLeft=greenFor-t;
 return t<greenFor?2:t<greenFor+1.3?3:t>lightRound-.8?1:0;
}
// Which ways over a crossing get in each other's way, for two cars (0), a car and a bus (1, 2) and two buses (3): worked out the first time from how near they come. (Two that come from the same street follow each other instead.)
let inTheWay=null;
function crossingRules(){
 const at=[0,1].map(bus=>{const c={bus,I:0,J:0,s:36,off:0,sway:0,steer:0,was:0},all=[];
  for(let d=0;d<4;d++)for(const t of [0,1,3]){const list=all[d*4+t]=[];c.d=d;c.turn=t;for(c.q=0;c.q<=crossWays[t].len;c.q+=1){placeCar(c);for(const k of bus?[-1,-.5,0,.5,1]:[-1,0,1])list.push([c.x-compass[d][0]*tile+Math.sin(c.yaw)*(bus?4.3:1.2)*k,c.z-compass[d][1]*tile+Math.cos(c.yaw)*(bus?4.3:1.2)*k]);}}
  return all;});
 inTheWay=[0,1,2,3].map(n=>{const P=at[n>>1],Q=at[n&1],near=[2.1,2.35,2.35,2.6][n]**2,all=new Uint8Array(256);
  for(let a=0;a<16;a++)for(let b=0;b<16;b++)if(P[a]&&Q[b]&&a>>2!==b>>2&&P[a].some(p=>Q[b].some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<near)))all[a*16+b]=1;
  return all;});
}
const clash=(way,bus,other)=>inTheWay[bus*2+other.bus][way*16+other.way];
var spotX,spotZ,spotYaw; // where the last place that was asked for is, and which way a car is turned there
function lanePoint(I,J,d,s,off){ // s metres along the street, off metres further to the right than they usually drive
 const f=compass[d],r=compass[(d+1)&3],o=LANE+off;spotX=I*tile+f[0]*s+r[0]*o;spotZ=J*tile+f[1]*s+r[1]*o;spotYaw=d*Math.PI/2;
}
function boxPoint(I,J,d,t,q){ // q metres into the way over the crossing I,J for those who come in direction d and turn t
 const f=compass[d],r=compass[(d+1)&3],R=crossWays[t].r;let u,v,a=0; // u: on along f, v: to the right
 if(!t){u=q-6;v=LANE;}else{a=q/R;const s=Math.sin(a)*R,c=Math.cos(a)*R;u=s-6;v=t===1?6-c:c-6;if(t===3)a=-a;}
 spotX=I*tile+f[0]*u+r[0]*v;spotZ=J*tile+f[1]*u+r[1]*v;spotYaw=d*Math.PI/2+a;
}
const nextI=c=>c.I+compass[c.d][0],nextJ=c=>c.J+compass[c.d][1];
// The front wheels and the back wheels each follow the way they are on, and the car lies between them: so a bus cuts its corners, and nobody turns on the spot.
function placeCar(c){
 const w=c.bus?2.9:1.25,o=c.off+c.sway;let s=(c.q<0?c.s:36+c.q)-w;
 spotAhead(c,w,0);const x=spotX,z=spotZ;
 if(s<6)boxPoint(c.I,c.J,(c.d-c.was)&3,c.was,crossWays[c.was].len+s-6);else if(s<36)lanePoint(c.I,c.J,c.d,s,0);else boxPoint(nextI(c),nextJ(c),c.d,c.turn,s-36);
 const yaw=Math.atan2(x-spotX,z-spotZ);c.yaw=yaw+c.steer;c.x=(x+spotX)/2+Math.cos(yaw)*o;c.z=(z+spotZ)/2-Math.sin(yaw)*o;
}
// The place D metres further on along the way that c is going to take.
function spotAhead(c,D,off=c.off){
 let s=c.q<0?c.s+D:36+c.q+D;if(s<36)return lanePoint(c.I,c.J,c.d,s,off);
 s-=36;const len=crossWays[c.turn].len,I=nextI(c),J=nextJ(c);if(s<=len)boxPoint(I,J,c.d,c.turn,s);else lanePoint(I,J,(c.d+c.turn)&3,6+s-len,0);
}
// A street that a march or a race goes along is shut to traffic, both ways. margin: and so are the crossings on it, as long as the crowd is within that many metres.
function shutStreet(I,J,d){
 for(const e of events)if(e.road&&+e.across===d%2&&e.lane===(d%2?J:I)){const a=((d%2?I:J)+(d>1?-1:0))*tile,end=e.from+e.dir*(e.run+eventKinds[e.kind].len+(e.track?12:2));if(a+tile>Math.min(e.from,end)+1&&a<Math.max(e.from,end)-1)return true;}
 return false;
}
function crowdIn(I,J){
 for(const e of events)if(e.road&&e.lane===(e.across?J:I)){const s=((e.across?I:J)*tile-e.from)*e.dir-e.s;if(s>-7&&s<e.len+7+e.speed*3.2)return true;}
 return false;
}
// Where a driver goes at the next crossing. A bus keeps to the big streets as long as it can. unless: a way that has turned out to be blocked.
function pickTurn(c,unless=-1){
 const I=nextI(c),J=nextJ(c);let sum=0,pick=-1;const ways=[];
 for(const t of [0,1,3]){const d=(c.d+t)&3;if(t===unless||!streetAt(I,J,d).open||shutStreet(I,J,d))continue;const w=t?c.bus?.03:.24:1;ways.push([t,w]);sum+=w;}
 let r=Math.random()*sum;for(const [t,w] of ways){pick=t;if((r-=w)<0)break;}
 if(pick<0&&unless>=0)return false;
 if(pick<0)for(const t of [0,1,3])if(streetAt(I,J,(c.d+t)&3).open){pick=t;break;} // (every way is shut: the march will have to end some time)
 if(pick<0)return false;c.turn=pick;return true;
}
// Now and then somebody has something to do in the street they come into: where the kerb is free of parked cars, and one at a time.
function giveErrand(c){
 if(c.d!==1&&c.d!==2||Math.random()>(c.bus?.24:.065))return;for(const o of carPool.values())if(o.errand&&o.I===c.I&&o.J===c.J&&o.d===c.d)return;
 c.errand={at:(c.bus?22:18)+Math.random()*(c.bus?4:7),stay:c.bus?4+4*Math.random():6+14*Math.random(),done:false,in:false};
}
function addCar(I,J,d,s){
 const R=Math.random,n=++roads.born,z=streetAt(I,J,d).zone,bus=R()<(z===ZONE.old||z===ZONE.villas?.03:.1),slow=!bus&&R()<.05;
 const c={id:'car:'+n,lane:n,bus,cab:!bus&&R()<.15,x:0,y:0,z:0,yaw:0,tilt:0,along:R()*20,direction:1,speed:0,stopped:false,brakes:false,blink:0,hatch:R()<.45,color:carPaint[Math.floor(R()*carPaint.length)],
  I,J,d,s,q:-1,turn:0,was:0,off:0,sway:0,steer:0,nod:0,len:bus?10.6:4.2,held:null,pass:null,waited:0,still:0,errand:null,
  pace:slow?.55:bus?.86:.8+.42*R(),power:bus?1.4:slow?1.3:1.8+1.7*R(),gap:.75+.9*R(),react:.25+.9*R()*R(),kind:R()<.7,own:R()*tau}; // power: how hard they step on it. gap: how many seconds they keep to the one in front. react: how long until they see that it has crashed. kind: stops for people who want to cross
 if(!pickTurn(c))return null;
 c.speed=streetAt(I,J,d).limit*c.pace*(.75+.25*R());c.speed=Math.min(c.speed,Math.sqrt(5*Math.max(0,tile-HOLD-c.len/2-s))); // (it can still stop at the crossing)
 placeCar(c);if(s<11)giveErrand(c);carPool.set(c.id,c);return c;
}
// Keeps the streets round the bird filled. A street that comes into reach has its cars on it already; those that then drive out of reach are made up for by others that come in.
function fillStreets(dt){
 const cell=Math.round(bird.x/21)+','+Math.round(bird.z/21),R=roads,near=113,far=128,shut=events.reduce((s,e)=>e.road?s+e.serial+' ':s,'');
 for(const c of carPool.values())if(Math.abs(c.x-bird.x)>far||Math.abs(c.z-bird.z)>far){leaveNode(c);carPool.delete(c.id);}
 if(shut!==R.shut){R.shut=shut;for(const c of [...carPool.values()])if(shutStreet(c.I,c.J,c.d)&&c.q<0||c.q>=0&&shutStreet(nextI(c),nextJ(c),(c.d+c.turn)&3)){leaveNode(c);carPool.delete(c.id);}else if(c.q<0&&!c.pass)pickTurn(c);} // (it starts where nobody can see it)
 if(cell!==R.cell){
  R.cell=cell;const now=new Set();let sum=0;const i0=Math.floor((bird.x-near)/tile)-1,j0=Math.floor((bird.z-near)/tile)-1,n=Math.ceil(2*near/tile)+3;
  for(let I=i0;I<i0+n;I++)for(let J=j0;J<j0+n;J++)for(let d=0;d<4;d++){
   if(Math.abs(I*tile+compass[d][0]*21-bird.x)>near||Math.abs(J*tile+compass[d][1]*21-bird.z)>near)continue;
   const q=streetAt(I,J,d);if(!q.open)continue;const key=streetKey(I,J,d);now.add(key);const p=q.cars*(racing?.6:1);sum+=p;
   if(!R.full.has(key)&&!shutStreet(I,J,d)){let s=9+Math.random()*4;for(let k=0;k<2;k++)if(Math.random()<p*(k?.4:.86)&&laneFree(I,J,d,s)){addCar(I,J,d,s);s+=13+Math.random()*2;}}
  }
  R.full=now;R.wish=sum;
 }
 R.wait-=dt;if(R.wait>0||carPool.size>=R.wish)return;R.wait=.35;
 const keys=[...R.full],key=keys[Math.floor(Math.random()*keys.length)];if(key===undefined)return;
 const d=key%4,node=(key-d)/4,J=node%65536-32768,I=Math.floor(node/65536)-32768,x=I*tile+compass[d][0]*21,z=J*tile+compass[d][1]*21;
 if(Math.max(Math.abs(x-bird.x),Math.abs(z-bird.z))<84||(x-bird.x)*compass[d][0]+(z-bird.z)*compass[d][1]>20||shutStreet(I,J,d)||!laneFree(I,J,d,12))return; // from the edge, and inwards
 addCar(I,J,d,12);
}
const laneFree=(I,J,d,s)=>{lanePoint(I,J,d,s,0);const x=spotX,z=spotZ;for(const m of [carPool,wrecks])for(const c of m.values())if(Math.abs(c.x-x)<(c.bus?13:10)&&Math.abs(c.z-z)<(c.bus?13:10))return false;return true;};
// ---- The crossings. Whoever has been let in has a ticket {car, way, out: which street they leave by, len} and keeps the others out until they are through. pass: the ticket for the crossing in front, held: for the one they are just leaving.
const heldAt=(I,J)=>{const k=nodeKey(I,J);let l=roads.nodes.get(k);if(!l){if(roads.nodes.size>400)for(const [q,v] of roads.nodes)if(!v.length)roads.nodes.delete(q);roads.nodes.set(k,l=[]);}return l;};
const exitOf=c=>(c.d+c.turn)&3,ticketFor=c=>{const list=heldAt(nextI(c),nextJ(c)),t={list,way:c.d*4+c.turn,out:exitOf(c),len:c.len,bus:+c.bus};list.push(t);return t;};
function giveBack(c,which){const t=c[which];if(!t)return;const n=t.list.indexOf(t);if(n>=0)t.list.splice(n,1);c[which]=null;}
function leaveNode(c){giveBack(c,'pass');giveBack(c,'held');}
// Is somebody on this zebra crossing in the way of a lane? side: at which side of the street the lane is, counted the way people are (u in walkers.js).
function zebraBusy(I,J,d,into){
 const l=zebras.get(streetKey(I,J,d));if(!l)return false;
 const r=compass[(d+1)&3],lane=(into?-LANE:LANE)*(r[0]||r[1]); // the lane that leads away from the crossing lies to the right of d, the one that leads into it to the left
 for(const h of l)if(h.u!==undefined&&(h.down?Math.abs(h.u-lane)<2.1:(h.u-lane)*h.way<1.7&&Math.abs(h.u-lane)<6.6))return true;
 return false;
}
const zebraWish=(I,J,d)=>{const l=zebras.get(streetKey(I,J,d));return !!l&&l.some(h=>h.u===undefined&&h.waits>.5);};
// May c drive into the crossing in front of it? line: how far it has to where it should wait.
function letIn(c,line,lanes){
 const I=nextI(c),J=nextJ(c),node=nodeAt(I,J),l=heldAt(I,J),out=exitOf(c);
 if(node.lights){const s=lightAt(node,c.d%2);if(s!==2&&!(s===3&&line<c.speed*c.speed/9))return false;}
 if(crowdIn(I,J)||zebraBusy(I,J,out,false)||zebraBusy(I,J,(c.d+2)&3,true))return false;
 if(!node.lights&&c.kind&&line>c.speed*c.speed/5&&zebraWish(I,J,(c.d+2)&3)&&c.waited<5)return false;
 const me=c.d*4+c.turn;let room=0;
 for(const o of l){if(clash(me,+c.bus,o))return false;if(o.out===out)room+=o.len+2;}
 const tail=lanes.get(streetKey(I,J,out));if(tail)for(const o of tail)if(o.off<ATKERB&&o.s-o.len/2-room<8+c.len+(o.speed>3?-3:1)&&o.s<34)return false; // nobody stops in the middle of a crossing because it is full on the other side
 if(c.turn===3&&c.waited<7){ // to the left: whoever comes the other way goes first
  const f=compass[c.d],on=lanes.get(streetKey(I+f[0],J+f[1],(c.d+2)&3));if(on)for(const o of on)if(o.turn!==3&&o.q<0&&o.speed>1.5&&36-o.s<6+o.speed*2.6)return false;
 }
 if(!node.lights&&c.waited<4){ // and where there are no lights, whoever comes from the right
  const f=compass[(c.d+1)&3],on=lanes.get(streetKey(I+f[0],J+f[1],(c.d+3)&3));if(on)for(const o of on)if(o.q<0&&o.waited<3&&o.speed>1&&36-o.s<10&&36-o.s<36-c.s+5&&clash(me,+c.bus,{bus:+o.bus,way:o.d*4+o.turn}))return false;
 }
 for(const w of wrecks.values())if(!w.parked&&Math.abs(w.x-I*tile)<13&&Math.abs(w.z-J*tile)<13)for(let q=0;q<=crossWays[c.turn].len+6;q+=1.5){spotAhead(c,36-c.s+q);if(Math.hypot(w.x-spotX,w.z-spotZ)<(w.bus?4.4:2.9)){
  if(c.waited>1.5+c.react*3&&pickTurn(c,c.turn))c.waited=0;return false;}} // a wreck in the way: after a while they try another way
 return true;
}
// ---- One driver, dt seconds on. lanes and boxes: who is on which street and in which crossing. blocks: what stands in the way that is not a car.
function drive(c,dt,lanes,boxes,blocks){
 const v=c.speed,half=c.len/2,I=nextI(c),J=nextJ(c),node=nodeAt(I,J),len=crossWays[c.turn].len,out=exitOf(c),rush=trafficFactor;let top=streetAt(c.I,c.J,c.d).limit*c.pace*rush,a=9,stop=false,lead=null;
 const power=c.power*Math.sqrt(rush),keep=(gap,u=0)=>{ // the brake that keeping a distance to something calls for: gap metres on, at the speed u
  const want=1.5+v*c.gap/Math.sqrt(rush)+v*(v-u)/(2*Math.sqrt(power*3.2)),k=Math.max(0,want)/Math.max(gap,.25);a=Math.min(a,power*(1-k*k));};
 const slow=(u,D)=>{const most=Math.sqrt(u*u+4.6*Math.max(0,D));top=Math.min(top,Math.max(1.2,most));if(v>most)a=Math.min(a,(most-v)*3);}; // no faster than u, D metres on
 const wait=D=>{if(D>-2.2){keep(D+1.3);stop=true;}};
 if(c.q<0){ // on the street
  const line=tile-HOLD-c.s-half;
  if(node.ways>2){
   if(c.pass&&node.lights&&line>v*v/9+.2&&lightAt(node,c.d%2)!==2)giveBack(c,'pass'); // it has turned red meanwhile
   if(!c.pass&&(!c.errand||c.errand.done)&&(line<v*v/4.4+5||c.s>34)&&(line<-2.2||letIn(c,line,lanes)))c.pass=ticketFor(c); // (somebody who is already half in goes on)
   if(!c.pass)wait(line);else if(zebraBusy(I,J,(c.d+2)&3,true))wait(line);
   if(c.turn)slow(c.turn===1?4.1:5.2,36-c.s);else if(!node.lights)slow(top*.82,36-c.s);
  }
  if(c.errand)errand(c,dt,slow,wait,lanes);
  const l=lanes.get(streetKey(c.I,c.J,c.d));let best=99;for(const o of l)if(o!==c&&o.s>c.s&&o.s-c.s<best&&(o.off>ATKERB?c.off>1||c.errand&&!c.errand.done:c.off<=ATKERB||c.errand&&c.errand.done)){best=o.s-c.s;lead=o;}
  if(lead)keep(best-half-lead.len/2,lead.speed);
 }else{if(c.turn)top=Math.min(top,(c.turn===1?4.4:5.6)*Math.sqrt(rush));}
 if(!lead&&(c.q>=0||c.s>14)){ // beyond the street: those who are in the crossing on the same way, and the last one on the street after it
  const to=(c.q<0?36-c.s:-c.q),b=boxes.get(nodeKey(I,J));let best=99,u=0;
  if(b)for(const o of b){if(o===c)continue;const D=o.d===c.d&&(o.turn===c.turn||o.q<4)?to+o.q:exitOf(o)===out&&c.q>=0?to+len-(crossWays[o.turn].len-o.q):-1;if(D>0&&D-o.len/2<best){best=D-o.len/2;u=o.speed;}}
  const l=lanes.get(streetKey(I,J,out));if(l&&(c.pass||c.q>=0||node.ways<3))for(const o of l)if(o.q<0&&o.off<ATKERB){const D=to+len+o.s-6-o.len/2;if(D>0&&D<best){best=D;u=o.speed;}}
  if(best<99)keep(best-half,u);
 }
 if(node.ways>2&&(c.q>=0||c.pass)&&zebraBusy(I,J,out,false)){const D=(c.q<0?36-c.s+len:len-c.q)-half-.6;if(D>-1)wait(D);}
 for(const o of blocks){ // wrecks, tanks, a crowd: whatever stands on the way
  const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>26*26||o.since<c.react)continue;
  for(let D=half;D<Math.min(24,v*v/6+half+9);D+=1.1){spotAhead(c,D);if(Math.hypot(o.x-spotX,o.z-spotZ)<o.r){wait(D-half-.6);c.stuck=true;break;}}
 }
 const go=power*(1-Math.pow(v/top,4));a=clamp(Math.min(a,go),-8.5,power);
 const was=v;c.speed=Math.max(0,v+a*dt);if(c.speed<.05&&a<=.02)c.speed=0;a=(c.speed-was)/dt;
 c.push=mix(c.push||0,a,1-Math.exp(-dt*7));c.nod=mix(c.nod,clamp(a*.0042,-.02,.012),1-Math.exp(-dt*8)); // the nose dips when they brake
 c.stopped=c.speed<.1;c.brakes=c.errand&&c.stopped?false:c.stopped||c.push<-.7;
 c.waited=c.stopped||c.speed<1&&stop?c.waited+dt:c.speed>3?0:c.waited;c.still=c.stopped?c.still+dt:0;
 const ds=c.speed*dt;c.along+=ds;
 if(c.q<0){
  c.s+=ds;if(c.held&&c.s-half>7.3)giveBack(c,'held');
  if(c.s>=36){c.q=c.s-36;if(!c.pass)c.pass=ticketFor(c);}
 }else{
  c.q+=ds;
  if(c.q>=len){c.s=6+c.q-len;c.I=I;c.J=J;c.d=out;c.q=-1;giveBack(c,'held');c.held=c.pass;c.pass=null;c.was=c.turn;c.turn=0;if(!pickTurn(c)){leaveNode(c);carPool.delete(c.id);return;}
   if(!c.errand)giveErrand(c);}
 }
 // Nobody holds the wheel quite still. The nose turns first and the car comes after it.
 let side=c.errand&&c.errand.in&&!c.errand.done?c.bus?2.2:2.45:0;
 if(c.q<0&&!c.errand)for(const o of lanes.get(streetKey(c.I,c.J,c.d))||[])if(o.off>ATKERB-.1&&o.s-c.s<half+o.len/2+7&&c.s-o.s<half+o.len/2+1)side=Math.min(side,o.off-(o.bus?1.25:.95)-(c.bus?1.25:.9)-.4); // past somebody who stands by the kerb
 if(c.errand&&c.errand.done&&c.off>1.1&&c.stopped)side=c.off;
 const lock=Math.min(c.bus?.2:.45,2.4/Math.max(c.speed,.1)),hand=Math.min(ds*.36,dt*1.3);c.steer+=clamp(clamp((side-c.off)*(c.bus?.25:.5),-lock,lock)-c.steer,-hand,hand);c.off+=Math.sin(c.steer)*ds;
 c.sway=(c.bus?.5:1)*(.16*Math.sin(c.along*.11+c.own)+.06*Math.sin(c.along*.29+c.own*3));
 const before=c.yaw;placeCar(c);const turn=wrap(c.yaw-before+Math.PI,tau)-Math.PI;c.lean=mix(c.lean||0,clamp(turn/dt*c.speed*.004,-.03,.03),1-Math.exp(-dt*5));
 const e=c.errand;c.blink=e?e.in&&!e.done&&c.stopped?192:e.done?128:c.s>e.at-16?64:0:node.ways>2&&(c.q>=0||c.s>13)?c.turn===1?64:c.turn===3?128:0:0;
}
// Somebody gets out, or in, or has a parcel to deliver: in to the kerb with the indicator on, a while there with all four flashing, and out again when nobody comes.
function errand(c,dt,slow,wait,lanes){
 const e=c.errand;
 if(!e.done){
  if(c.s<e.at){slow(2.4,e.at-2.5-c.s);wait(e.at-c.s+.4);if(c.s>e.at-(c.bus?15:10))e.in=true;}else wait(0);
  if(c.stopped&&(e.stay-=dt)<=0)e.done=true;
 }else if(c.off<.25)c.errand=null;
 else if(c.off>1.4)for(const o of lanes.get(streetKey(c.I,c.J,c.d)))if(o!==c&&o.off<ATKERB&&o.s<c.s+5&&c.s-o.s<6+o.speed*2.2&&(o.speed>.4||c.s-o.s<5)){wait(-1);break;} // not until there is room
}
// What stands in the way of cars: wrecks, tanks, and the crowd of a march where it crosses the street. since: how long it has done so. r: how near is too near.
function roadBlocks(){
 const out=[];
 for(const w of wrecks.values()){if(w.parked)continue;const s=Math.sin(w.yaw)*(w.bus?3.6:1.3),k=Math.cos(w.yaw)*(w.bus?3.6:1.3),since=elapsed-w.hitTime;for(const q of w.bus?[-1,0,1]:[-1,1])out.push({x:w.x+s*q,z:w.z+k*q,r:w.bus?2.1:1.85,since});}
 for(const t of tanks)for(const q of [-2,2])out.push({x:t.x+Math.sin(t.yaw)*q,z:t.z+Math.cos(t.yaw)*q,r:2.8,since:9});
 for(const e of events)if(e.road)for(const [x,,z] of e.lie.values())out.push({x,z,r:1.5,since:9});
 return out;
}
function traffic(){
 if(!roads)resetTraffic();if(!inTheWay)crossingRules();
 const all=clamp(trafficClock-lastClock,0,.3),n=Math.max(1,Math.ceil(all/.045)),dt=all/n;lastClock=trafficClock;
 fillStreets(all);
 if(dt>0){const blocks=roadBlocks();for(let k=0;k<n;k++){
  const lanes=new Map(),boxes=new Map(),put=(m,key,c)=>{const l=m.get(key);if(l)l.push(c);else m.set(key,[c]);};
  for(const c of carPool.values())if(c.q<0)put(lanes,streetKey(c.I,c.J,c.d),c);else put(boxes,nodeKey(nextI(c),nextJ(c)),c);
  for(const c of [...carPool.values()]){c.stuck=false;drive(c,dt,lanes,boxes,blocks);if(c.still>40&&!c.errand&&!inSight(c.x,c.z)){leaveNode(c);carPool.delete(c.id);}}
 }}
 cars.length=0;for(const c of carPool.values()){onDeck(c);c.tilt+=c.nod;cars.push(c);honk(c,all);}
 // Parked cars: they do not move, but they can be hit (the alarm goes off) and flown into.
 const px=Math.floor(bird.x/tile),pz=Math.floor(bird.z/tile);
 for(let i=px-2;i<=px+2;i++)for(let j=pz-2;j<=pz+2;j++)for(const c of parkedOf(block(i,j))){
  if(wrecks.has(c.id))continue;
  c.x=c.spot.x;c.z=c.spot.z;c.yaw=c.spot.yaw;cars.push(c); // back in its bay, in case it has been knocked about and towed
 }
 eventCars();
 for(const w of [...wrecks.values()]){ // wrecks are towed after a while
  if(elapsed-w.pileTime>24){wrecks.delete(w.id);continue;}
  if(w.parked)continue;
  for(const c of cars){ // anything that drives into a wreck, from any direction, crashes into it
   if(c.parked||wrecks.has(c.id)||c.speed<.6&&elapsed-w.hitTime>.7||Math.abs(c.x-w.x)>9||Math.abs(c.z-w.z)>9)continue;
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
// How far a car gets in t seconds, as far as anybody can tell (goneX, goneZ): along its lane and round the corner, and it goes on speeding up or slowing down for a moment.
let goneX=0,goneZ=0;
function carIn(c,t){
 goneX=goneZ=0;if(c.parked||c.stopped||!c.speed)return;
 if(c.I===undefined||c.off>.3){goneX=Math.sin(c.yaw)*c.speed*t;goneZ=Math.cos(c.yaw)*c.speed*t;return;}
 const v=c.speed,m=Math.min(t,.8),u=clamp(v+(c.push||0)*m,0,Math.max(v,9)),D=(v+u)/2*m+u*(t-m);spotAhead(c,0);const x=spotX,z=spotZ;spotAhead(c,D);goneX=spotX-x;goneZ=spotZ-z;
}
// Whoever has to wait behind a wreck or a tank soon loses patience.
function honk(c,dt){
 if(!c.stuck||!c.stopped||c.still<1.6+c.react*4||elapsed<roads.honk||state!=='play')return;
 const d=Math.hypot(c.x-bird.x,bird.y,c.z-bird.z);if(d>60)return;c.still=-1.5-3*Math.random();roads.honk=elapsed+.7+1.6*Math.random();
 const f=(c.bus?260:350)+c.own*22,l=.16+.4*Math.random()*Math.random(),k=.05*(1-d/60)**1.5*vol.trafik;tone(f,f*1.001,l,'sawtooth',k);tone(f*1.26,f*1.261,l,'sawtooth',k);
}
