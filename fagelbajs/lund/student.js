'use strict';
// ---- The students' procession. Now and then those who have just finished school walk through Lund: two with the flag, a banner, a band, a tractor that pulls a wagon decked with birch leaves and full of
// students, more of them on foot between proud parents with placards, one more wagon, and last somebody who overslept. It is an event like those of js/events.js, with its sign, its goal and its bonus.
// It keeps to the right hand lane of the real streets (lundRoads in lund/traffic.js), over the crossings too. To the drivers it is one long slow vehicle: they queue behind it, let it through where
// it crosses, and meet it in the other lane. Everybody has a place D metres behind the front, and u to the right of the middle of the lane.
const LEAVES=1.12,PARADE=58,wagons=[[15.2,20.5],[41.6,46.9]]; // how high the bed of a wagon is; how long it all is; where the middle of each tractor and wagon is
eventKinds.student={title:'STUDENTTÅGET KOMMER',name:'Studenttåget',note:'Vita mössor. Vita kläder. Du vet vad du ska göra.',goal:12,bonus:400,time:95,road:true,speed:1.15,len:PARADE};
Object.assign(thingKinds,{flak:[1.35,'Studentflaket vann.'],traktor:[1.35,'Traktorn vann.']});
// ---- The way: pieces of road one after the other, and a point every half metre, evened out so that nobody turns with a jerk. e.at: where on the way each piece begins.
let wayX=0,wayZ=0,wayYaw=0;
function wayOut(w){ // on from the lane w: straight on for the most part, and never into a street too narrow for a wagon, or over the tracks
 const l=[];let all=0;for(const o of lundRoads.on(w)){if(o.street.w<5||o.street.kind>3||o.over.some(q=>q.rails))continue;const t=lundRoads.turn(w,o),b=Math.abs(t.bend);if(b>.95)continue;const v=Math.exp(-3*b)*(busWay(o.street)?2:1);all+=v;l.push([t,v]);}
 let r=Math.random()*all;for(const [t,v] of l)if((r-=v)<0)return t;return null;
}
function layWay(e,far){ // as long as it takes to have `far` metres of it, if there is that much
 let more=false;for(;;){const w=e.pieces.at(-1),end=e.at.at(-1)+w.len;if(end>=far)break;const n=w.turn?w.b:wayOut(w);if(!n)break;e.pieces.push(n);e.at.push(end);more=true;}
 e.reach=e.at.at(-1)+e.pieces.at(-1).len;if(!more&&e.X)return;
 const N=Math.floor(e.reach/.5)+1,x=[],z=[],off=w=>w.street.one?0:clamp(w.street.w/4,1.2,1.95),kerb=w=>w.street.w/2-off(w);e.X=new Float32Array(N);e.Z=new Float32Array(N);e.Y=new Float32Array(N);e.kerb=new Float32Array(N);
 for(let n=0,k=0;n<N;n++){while(k<e.pieces.length-1&&e.at[k+1]<=n*.5)k++;const w=e.pieces[k];pieceSpot(w,n*.5-e.at[k]);x.push(spotX);z.push(spotZ);e.kerb[n]=w.turn?Math.max(kerb(w.a),kerb(w.b)):kerb(w);}
 const soft=(a,n)=>{let s=0,m=0;for(let k=-5;k<6;k++){const w=6-Math.abs(k);s+=w*a[clamp(n+k,0,N-1)];m+=w;}return s/m;};for(let n=0;n<N;n++){e.X[n]=soft(x,n);e.Z[n]=soft(z,n);}
 let was=0;for(let n=0;n<N;n++){const a=Math.max(0,n-3),b=Math.min(N-1,n+3),y=Math.atan2(e.X[b]-e.X[a],e.Z[b]-e.Z[a]);was=n?was+wrap(y-was+Math.PI,tau)-Math.PI:y;e.Y[n]=was;}
}
// The place s metres along, u to the right: wayX, wayZ and wayYaw. (They keep a little to the right in the lane, for the sake of those they meet.)
function wayAt(e,s,u=0){
 const n=e.X.length,q=clamp(s*2,0,n-1.001),i=q|0,t=q-i,over=s-q/2;wayYaw=e.Y[i]+(e.Y[i+1]-e.Y[i])*t;u+=.24;const S=Math.sin(wayYaw),C=Math.cos(wayYaw);
 wayX=e.X[i]+(e.X[i+1]-e.X[i])*t+S*over+C*u;wayZ=e.Z[i]+(e.Z[i+1]-e.Z[i])*t+C*over-S*u;
}
const wayPoint=(e,s,u=0)=>{wayAt(e,s,u);return [wayX,wayZ];};
// Something with wheels, its middle D behind the front and its axles k before and behind that: [x, z, yaw].
function rolls(e,D,k){const s=e.s+PARADE-D;wayAt(e,s+k);const x=wayX,z=wayZ;wayAt(e,s-k);return [(x+wayX)/2,(z+wayZ)/2,Math.atan2(x-wayX,z-wayZ)];}
// ---- Who walks where. Made once for each procession; what they wear is the number that outfit() would have made (folk.js), the caps are in lund/mossa.js.
const gradSays=['INTE MÖSSAN!','DEN VAR REDAN VIT!','MAMMA HAR BETALAT KLÄNNINGEN!','DET HÄR KOM INTE PÅ PROVET!','JAG SKULLE HA MÖSSAN PÅ KVÄLLEN!','ÄR DET HÄR VUXENLIVET?','MITT SLUTBETYG!','JAG HADE JUST TAGIT STUDENTEN!'],
 parentSays=['TOLV ÅR AV MATSÄCK FÖR DET HÄR!','JAG GRÅTER AV STOLTHET!','PLAKATET!','JAG HADE LAGAT BUFFÉ!'],bandSays=['FEL TON!','DET VAR INTE JAG!','MITT MUNSTYCKE!','TAKTEN!'];
function gather50(e){
 const R=(n,k)=>hash(e.serial*7+3,n,k),crew=e.crew=[],pick=(r,p)=>{for(let i=0;i<p.length;i++)if((r-=p[i])<0)return i;return 0;};
 const put=(D,u,base,label,shout,more={})=>{const n=crew.length,q={id:'ev'+e.serial+':'+n,n,D,u,base,label,shout,phase:n*1.7,c:'#ffffff',...more};
  if(q.cap){const woman=q.woman??R(n,1)<.5,skin=pick(R(n,2),[.26,.26,.18,.1,.07,.06,.04,.03]),hair=skin>4?R(n,3)<.7?0:1:pick(R(n,3),[.1,.17,.18,.2,.22,.07,.01,.05]),tie=R(n,4)<.6?1:0;
   const code=skin|hair<<3|capCode|(woman?3:0)<<13|(woman&&R(n,5)<.7?1:0)<<15|tie<<18|(woman?1:0)<<22,c=rgb(woman?pickFrom(['#f7f4ec','#fbfaf5','#f3ede0'],n):pickFrom(['#1a1f33','#23262c','#1c1d20','#2b3550'],Math.floor(R(n,6)*4)));
   q.fit={code:8+code,c,prop:0};q.bare={code:8+(code&~(3<<10)),c,prop:0};q.wait=.35*R(n,7);}
  crew.push(q);return q;};
 const grad=(D,u,more)=>put(D,u,30,'STUDENTEN',pickFrom(gradSays,crew.length+e.serial),{cap:true,...more});
 for(const s of [-1,1])put(0,s*.85,50,'FANBÄRAREN','FANAN!',{flag:true,c:s<0?'#22252c':'#1c2a4a'});
 for(const s of [-1,1])grad(1.9,s*1.22,{pole:s,label:'BANDEROLLBÄRAREN',base:40,wave:0});
 put(4.6,0,80,'DIRIGENTEN','OCH EN, OCH TVÅ, OCH... FY!',{flag:true,staff:true,back:true,c:'#e0a526'});
 for(let n=0;n<12;n++){const row=Math.floor(n/3),k=n%3-1,at={flag:false,c:pickFrom(['#7c1f2b','#1f3f7a','#7c1f2b','#2f6b46'],n+row)};at[row===3?k?'tuba':'bass':row===2?'drum':'brass']=true;put(6.8+row*1.65,k*.98,30,'STUDENTORKESTERN',pickFrom(bandSays,n),at);}
 wagons.forEach(([D],w)=>{
  put(D+.7,0,60,'TRAKTORFÖRAREN',w?'JAG ÄR BARA MORBROR!':'JAG KÖR I ARTON!',{ride:w,c:w?'#3f6b9a':'#59603c',sits:true,fit:{code:8+(w?0:1)+(5<<3|3<<6|3<<10|1<<15|(w?1:4)<<18),c:rgb(w?'#3f6b9a':'#59603c'),prop:0}});
  for(let n=0;n<(fastest?7:9);n++){const a=(n%3-1)*.66+.18*(R(n+w*20,11)-.5),b=1.35-Math.floor(n/3)*1.55+.5*(R(n+w*20,12)-.5),dj=n===1&&!w;
   grad(D,a,{flak:w,b,group:w*2,turn:(R(n+w*20,13)-.5)*2.4,label:dj?'FLAK-DJ:N':'STUDENT PÅ FLAK',base:dj?80:35,horn:dj,dance:5.5+R(n,14),confetti:n%4===2,...(dj?{shout:'NI HÖR INTE EN SÅN HÄR LÅT IGEN!'}:{})});}
 });
 for(let row=0;row<8;row++)for(let k=-1;k<2;k++){if(fastest&&!k&&row%2)continue;const n=crew.length,u=k*.95+.3*(R(n,15)-.5),D=26.4+row*1.55+.6*(R(n,16)-.5);
  if((row*3+k+1)%5===2)put(D,u,40,'STOLT FÖRÄLDER',pickFrom(parentSays,n),{card:1+crew.filter(q=>q.card).length%10,c:colors[Math.floor(R(n,17)*colors.length)]});
  else grad(D,u,{group:1,wave:R(n,18)<.45?1:0});}
 for(const s of [-1,1])grad(52.6,s*1.18,{pole:s,label:'BANDEROLLBÄRAREN',base:40,wave:0});
 grad(56,.2,{late:true,label:'FÖRSOVEN STUDENT',base:100,shout:'VAD HAR JAG MISSAT?'});
}
// ---- Everybody, every frame.
const TOSS=13,tossOf=(q,t)=>{if(q.group===undefined)return -9;const k=Math.floor(t/TOSS);return k%3===q.group?t-k*TOSS-1-q.wait:-9;}; // seconds since this cap was thrown, group by group
{const old=peopleOf;peopleOf=e=>{
 if(e.kind!=='student')return old(e);const t=elapsed,fled=e.fled?t-e.fled:0,R=(n,k)=>hash(e.serial,n,k),near=e.scares.filter(q=>t-q.t<1.7),flak=wagons.map(w=>rolls(e,w[1],2)),pull=wagons.map(w=>rolls(e,w[0],.95));if(fled)e.stood??=e.s;
 for(const q of e.crew){
  const {n}=q,hit=scored.has(q.id),h={x:0,y:0,z:0,id:q.id,i:e.serial,j:0,route:0,walk:0,yaw:0,running:false,c:q.c,phase:q.phase,fixed:false,event:true,base:q.base,label:q.label,shout:q.shout,star:q.base>=80,umb:false,flag:q.flag,crew:q};if(q.fit)h.fit=q.fit;
  const on=q.flak!==undefined?flak[q.flak]:q.ride!==undefined?pull[q.ride]:null;
  if(on){const a=q.ride===undefined?q.u:0,b=q.ride===undefined?q.b:-.62,S=Math.sin(on[2]),C=Math.cos(on[2]);h.x=on[0]+a*C+b*S;h.z=on[1]-a*S+b*C;h.y=q.ride===undefined?LEAVES:.17;h.fixed=true;h.yaw=on[2]+(q.turn?q.turn+.5*Math.sin(t*.6+n):0);h.sits=q.sits&&!hit;
   if(q.dance&&!hit){h.dance=q.dance;h.armsUp=.3+.6*Math.max(0,Math.sin(t*q.dance+n));h.horn=q.horn;h.confetti=q.confetti;}
  }else if(hit){ // who has been hit stays where it happened. Up again they get out of the way of the wagons, over to the pavement.
   let l=e.lie.get(q.id);if(!l){const s=e.s+PARADE-q.D+(q.ds||0),u=q.at??q.u;wayAt(e,s,u);l=[wayX,0,wayZ,wayYaw,s,u,wayX,wayZ,0];l.side=new Map();l.from=t;[l[6],l[7]]=toKerb(e,s,R(n,21));e.lie.set(q.id,l);}
   const since=t-(fallen.get(q.id)??t)-6.2;if(since>0&&l[8]<1&&!fled){const go=Math.hypot(l[6]-l[9]||0,l[7]-l[10]||0);if(l[9]===undefined){l[9]=l[0];l[10]=l[2];}const d=Math.hypot(l[6]-l[9],l[7]-l[10])||1;l[8]=Math.min(1,since*1.35/d);l[0]=mix(l[9],l[6],l[8]);l[2]=mix(l[10],l[7],l[8]);h.leaves=l[8]<1;h.yaw=Math.atan2(l[6]-l[9],l[7]-l[10]);}else h.yaw=l[3];
   h.x=l[0];h.z=l[2];
  }else if(fled){ // it is over: they run for it, over to the pavement and then along it
   const s=e.stood+PARADE-q.D+(q.ds||0),u=q.at??q.u,far=settle((3.2+1.6*R(n,71))*(fled-.3*(1-Math.exp(-fled/.3))),12+9*R(n,72),2.5),to=q.to??=kerbSide(e,s,R(n,73)),over=settle(far,to-u,1),along=(far-over)*(R(n,74)<.5?1:-1);
   wayAt(e,s+along,u+over);h.x=wayX;h.z=wayZ;h.running=12+9*R(n,72)-far>.12;h.fixed=!h.running;h.yaw=wayYaw+(far>over+.2?along<0?Math.PI:0:1.4);
  }else{
   q.ds=q.late?lateBy(t):.12*Math.sin(t*.43+n*2.1);const s=e.s+PARADE-q.D+q.ds;let u=q.u+(q.pole?0:.09*Math.sin(t*.37+n));
   for(const l of e.lie.values()){const d=(s-l[4]+.3)/2.4;if(Math.abs(d)>1)continue;let on=l.side.get(n);if(!on)l.side.set(n,on=q.u-l[5]>.1?1:q.u-l[5]<-.1?-1:R(n,22)<.5?1:-1);
    const k=Math.cos(d*Math.PI/2)**2*easeIn((t-l.from)*1.1)*easeIn(1-l[8]*1.7);u+=on*Math.max(0,.8-on*(u-l[5]))*k;} // round those who lie there
   q.at=u;wayAt(e,s,u);h.x=wayX;h.z=wayZ;h.yaw=wayYaw+(q.back?Math.PI:q.pole||q.flag!==undefined?0:.16*Math.sin(t*.5+n*3));h.running=!!q.late;h.jog=!!q.late;
   for(const k of ['staff','drum','brass','bass','tuba','card'])if(q[k])h[k]=q[k];if(q.wave){const k=clamp(Math.sin(t*.45+n*2.3)*3-1,0,1);if(k)h.armsUp=k*(.72+.16*Math.sin(t*5.5+n));}if(q.tuba)h.brass=true;if(q.bass)h.drum=true;if(q.pole)h.armsUp=.3;
  }
  if(!hit&&!fled){
   const up=tossOf(q,t);if(up>-.4&&up<1.7){h.armsUp=clamp((up+.4)*5,0,1)*clamp((1.7-up)*4,0,1);if(up>0&&up<1.35){h.fit=q.bare;h.air=1.86+6*up-4.44*up*up;h.airAt=up;}}
   if(!h.sits)for(const w of near)if(Math.abs(w.x-h.x)<5&&Math.abs(w.z-h.z)<5){const since=t-w.t-.25*R(n,77);if(since<0||since>(1+Math.floor(2.6*R(n,76)))*.42)continue;h.armsUp=1;if(!on)h.y+=.2*Math.abs(Math.sin(since/.42*Math.PI));} // those next to somebody who is hit jump
  }
  people.push(h);
 }
 if(!fled&&state==='play'&&t>(e.says||0)&&Math.hypot(e.x-bird.x,e.z-bird.z)<70){
  const k=e.said=(e.said||0)+1,mine='ev'+e.serial+':',from=people.filter(h=>h.crew?.cap&&h.id.startsWith(mine)&&!scored.has(h.id)),h=from[Math.floor(R(k,90)*from.length)];e.says=t+4.2;if(h)bubble(h.x,h.y+2.3,h.z,pickFrom(['VI ÄR KLARA!','HURRA!','INGA MER LÄXOR!','TUTA DÅ!','VAD SKA VI GÖRA NU DÅ?','HURRA HURRA!'],k));}
 };}
const easeIn=v=>{v=clamp(v,0,1);return v*v*(3-2*v);},lateBy=t=>2.2*Math.sin(t*.42); // the last one runs to catch up, gets a stitch, and runs again
// How far to the right the pavement is at s, without going into a wall.
function kerbSide(e,s,r){const i=clamp(Math.round(s*2),0,e.kerb.length-1);let u=e.kerb[i]+.7+1.1*r;for(let k=0;k<6;k++,u-=.3){wayAt(e,s,u);const x=wayX,z=wayZ;if(!housesAt(x,z).some(h=>houseEdge(h,x,z).d<.45))break;}return u;}
const toKerb=(e,s,r)=>wayPoint(e,s,kerbSide(e,s,r));
{const old=outfit;outfit=h=>{const f=old(h);const w=f.code-8&8128;if(!h.crew&&(w===capCode||w===10<<6))f.code-=64;return f;};} // nobody else has that cap, or that suit
{const old=strideOf;strideOf=(h,down,arms)=>{if(!h.sits)return old(h,down,arms);const was=strides.get(h.id);if(was)was.stride=0;const g=old(h,down,0);g.stride=2;g.walk=1.5;return g;};} // as on a bicycle, without the bicycle
// ---- On they go.
function student(e,dt){
 const head=e.s+PARADE;layWay(e,head+34);let want=1.15;
 for(const t of e.tickets){const k=t.list.indexOf(t);if(k>=0)t.list.splice(k,1);}e.tickets=[];
 for(let k=0;k<e.pieces.length;k++){const w=e.pieces[k];if(!w.turn||e.at[k]>head+11||e.at[k]+w.len<e.s-1)continue;const l=ticketsAt(w.node),gap=e.at[k]-head;
  if(gap>-.2&&gap<2.4&&(e.held=(e.held||0)+dt)<14&&l.some(t=>t.car.way===t.turn&&clashing(w,t.turn)))want=0;else if(gap<-.2&&gap>-1)e.held=0; // it waits for those who are on the crossing already, and nobody new is let in
  const t={list:l,turn:w,car:{way:w,s:Math.max(0,e.s-e.at[k]),len:0,speed:e.v,mine:true}};l.push(t);e.tickets.push(t);}
 if(e.reach-head<3)want=0;
 wayAt(e,head+2.6);const x=wayX,z=wayZ,close=(a,b,r)=>(a-x)**2+(b-z)**2<r*r;
 for(const c of carPool.values())if(close(c.x,c.z,c.bus?7:4)){const k=e.pieces.indexOf(c.way);if(k>=0&&e.at[k]+c.s>head-1)want=0;}
 for(const c of wrecks.values())if(close(c.x,c.z,3.2))want=0;for(const h of strollers.values())if(h.mode==='cross'&&close(h.x,h.z,2.6))want=0;
 if(!e.fled)for(const l of e.lie.values())if(l[8]<.55)for(const [D] of wagons){const gap=l[4]-(head-D+1.7);if(gap>-.6&&gap<2.3)want=0;} // nobody drives over a student
 e.v+=clamp(want-e.v,-1.5*dt,.6*dt);e.s+=e.v*dt;[e.x,e.z]=wayPoint(e,e.s+PARADE/2);
}
const dropTickets=e=>{for(const t of e.tickets||[]){const k=t.list.indexOf(t);if(k>=0)t.list.splice(k,1);}};
// Where one could start now: a street broad enough, near the bird but where it cannot see it, rather ahead of it and rather in the old town.
// A few of the streets at a time (undefined: there are more to look at), since it takes a while to lay out the way from each of them.
let maybe=null;
function paradePlace(){
 if(!maybe)maybe=paradeStreets();
 for(let n=0;n<2;n++){const q=maybe.shift();if(!q){maybe=null;return null;}const e={pieces:[q.w],at:[-q.s]};layWay(e,PARADE+85);if(e.reach<PARADE+70)continue;let seen=false;for(let s=0;s<=PARADE+12&&!seen;s+=10){wayAt(e,s);seen=inSight(wayX,wayZ)||Math.hypot(wayX-bird.x,wayZ-bird.z)<60;}if(!seen){maybe=null;return e;}}
}
function paradeStreets(){
 const fx=Math.sin(bird.angle),fz=Math.cos(bird.angle),l=[];
 for(const q of lundRoads.near(bird.x,bird.z,320)){const s=q.w.street;if(s.w<5.4||s.kind<1||s.kind>3||q.w.over.some(o=>o.rails))continue;const dx=q.x-bird.x,dz=q.z-bird.z,d=Math.hypot(dx,dz);if(d<75||d>270)continue;
  l.push([q,(dx*fx+dz*fz)/d-d/tile*.16+Math.random()*.9+(busWays.has(s.name)?.7:0)+(Math.abs(q.x)<330&&Math.abs(q.z+60)<420?.6:0)]);}
 l.sort((a,b)=>b[1]-a[1]);return l.slice(0,24).map(([q])=>q);
}
function startParade(p){ // (without a place: as soon as one has been found, see updateEvent)
 if(finnUp()||pigeonPost.now)return false;if(!p){flownSince=Math.max(flownSince,eventGap);return false;}maybe=null;const K=eventKinds.student,e={kind:'student',...K,...p,s:0,v:1,left:K.time,age:0,hits:0,serial:++eventSerial,done:false,scares:[],lie:new Map(),tickets:[]};
 gather50(e);[e.x,e.z]=wayPoint(e,PARADE/2);
 for(const m of [carPool,strollers])for(const [id,c] of m){const w=m===carPool?c.way:c.rides?c.on:null,k=w?e.pieces.indexOf(w):-1;if(k<0)continue;const s=e.at[k]+(m===carPool?c.s:c.d);if(s<-9||s>PARADE+14)continue;if(m===carPool)leaveNode(c);m.delete(id);} // whoever is in that lane just now is not (nobody sees it)
 events.push(e);lastKind='student';banner(e.title,e.note,'fest',3.4);tone(520,780,.18,'triangle',.07);tone(780,1040,.2,'triangle',.07,.16);return true;
}
let flownSince=0;
updateEvent=dt=>{ // (as in js/events.js, with one at a time, and by how far the bird has flown: Lund is not endless)
 if(state!=='play')return;if(lastEventAt)flownSince+=Math.min(9,Math.hypot(bird.x-lastEventAt[0],bird.z-lastEventAt[1]));lastEventAt=[bird.x,bird.z];
 if(events.length)flownSince=0;else if(flownSince>=eventGap&&!lundSigns.giant()){const p=paradePlace();if(p&&startParade(p))eventGap=550+450*Math.random();else if(p===null)flownSince-=35;}
 for(const e of events){e.left-=dt;e.age+=dt;if(e.left<=0&&!e.over){e.over=true;if(!e.done)feedLine(e.name+' är över');}student(e,dt);}
 const gone=events.filter(e=>e.over&&!eventSeen(e));if(gone.length){gone.forEach(dropTickets);events=events.filter(e=>!gone.includes(e));}
};
{const old=resetEvents;resetEvents=()=>{events.forEach(dropTickets);old();eventGap=110;flownSince=0;maybe=null;};}
{const old=eventHit;eventHit=(id,...a)=>{const e=events.find(e=>String(id).startsWith('ev'+e.serial+':')),was=e?.done;old(id,...a);if(e&&e.done&&!was)banner('Alla mössor','De var vita från början','fest',2.6);};}
for(const [get,set] of [[()=>extra,f=>{extra=f;}],[()=>feedLine,f=>{feedLine=f;}]]){const old=get(),fix=s=>typeof s==='string'?s.replace('tåget klarad','tåget klarat'):s;set((a,b)=>old(fix(a),fix(b)));}
onRoad=(e,s,u)=>wayPoint(e,s,u); // (eventSeen() asks where it is by this)
// ---- What it is to everybody else in the streets.
function fills(e,lanes){for(let k=0;k<e.pieces.length;k++){const w=e.pieces[k],a=Math.max(0,e.s-1-e.at[k]),b=Math.min(w.len,e.s+PARADE+1-e.at[k]);if(b<=a)continue;const key=streetKey(w.n,0,0),l=lanes.get(key),c={s:(a+b)/2,len:b-a,speed:e.v,ahead:[],way:w,waited:0,off:0};if(l)l.push(c);else lanes.set(key,[c]);}}
{const old=drive;let told=null;drive=(c,dt,lanes,...a)=>{if(lanes!==told){told=lanes;for(const e of events)fills(e,lanes);}old(c,dt,lanes,...a);};}
{const old=oncoming;oncoming=(c,far)=>old(c,far)||events.some(e=>{const S=Math.sin(c.yaw),C=Math.cos(c.yaw);for(let k=0;k<=PARADE;k+=5){wayAt(e,e.s+k);const x=wayX-c.x,z=wayZ-c.z,on=x*S+z*C;if(on>-6&&on<far+4&&Math.abs(x*C-z*S)<4.6&&Math.cos(wayYaw-c.yaw)<-.6)return true;}return false;});} // nobody swings out round a cyclist when they meet it
const inParade=(w,s,room)=>events.some(e=>e.pieces.some((p,k)=>p===w&&e.at[k]+s>e.s-room&&e.at[k]+s<e.s+PARADE+room));
{const old=newCar;newCar=(w,s)=>inParade(w,s,13)?null:old(w,s);}
{const old=clearToCross;clearToCross=o=>{for(const e of events){const n=Math.floor(PARADE+9);for(let k=-1;k<n;k+=2){const i=Math.round((e.s+k)*2);if(i>=0&&i<e.X.length&&(e.X[i]-o.x)**2+(e.Z[i]-o.z)**2<12)return false;}}return old(o);};} // they let it pass before they cross
{const old=ride;ride=(h,dt)=>{ // cyclists stay behind it, and do not turn out into the middle of it
  for(const e of events)for(let k=0;k<e.pieces.length;k++){const w=e.pieces[k],tail=e.s-e.at[k];let D=99;if(w===h.on)D=tail-h.d;else if(h.then&&(w===h.then||w===h.then.b)&&tail<w.len&&tail+PARADE>0)D=Math.max(0,tail)+h.on.len-h.d;else if(h.on.turn&&w===h.on.b&&tail+PARADE>0)D=Math.max(0,tail)+h.on.len-h.d;if(D>-.5&&D<14)h.v=Math.min(h.v,Math.max(0,(D-2)*.7));}
  old(h,dt);};}
{const old=eventThings;eventThings=e=>{if(e.kind!=='student')return old(e);const out=[];wagons.forEach(([a,b])=>{for(const [kind,D,k,w,d,y] of [['traktor',a,.95,.8,1.5,1.45],['flak',b,2,1.15,2.85,1.5]]){const [x,z,yaw]=rolls(e,D,k),[soft,cause]=thingKinds[kind];out.push({kind,x,z,s:Math.sin(yaw),c:Math.cos(yaw),w,d,y0:0,y1:y,sag:0,soft,cause,cloth:false,far:Math.hypot(w,d)});}});return out;};}
// What lands on a wagon stays on it and goes along. (giants() is asked just before the drops move.)
{const old=giants;giants=()=>{
  for(const e of events){if(e.kind!=='student'||Math.hypot(e.x-bird.x,e.z-bird.z)>130)continue;let put=null;
   for(const p of drops){if(p.lump||p.age<.05)continue;const [x,y,z]=at(p,p.age);if(y>1.5||y<-.5)continue;put??=wagons.flatMap(([a,b])=>[[...rolls(e,a,.95),.8,1.5,1.25],[...rolls(e,b,2),1.15,2.85,LEAVES]]);
    put.forEach(([X,Z,yaw,w,d,top],k)=>{if(p.gone)return;const S=Math.sin(yaw),C=Math.cos(yaw),u=(x-X)*C-(z-Z)*S,v=(x-X)*S+(z-Z)*C;if(Math.abs(u)>w||Math.abs(v)>d)return;p.gone=true;
     (e.mess??=[]).push({k,u,v,y:top,r:p.big?.7:.42,n:p.seed});if(e.mess.length>14)e.mess.shift();const id='ev'+e.serial+':flak'+k;splashAt(x,top,z,p.big?6:3,p);splat(x,top,z,true);if(!scored.has(id)){scored.add(id);award(k%2?50:40,k%2?'STUDENTFLAKET':'TRAKTORN',p,top,[X,3.6,Z]);eventHit(id,X,Z);}});}
   if(drops.some(p=>p.gone))drops=drops.filter(p=>!p.gone);}
  return old();};}
// ---- What they say on banners and placards. One picture, painted in the menu: it takes the place of the one for the events of the made-up town (fest.js).
signCells.length=1;
[['GRATTIS OLLE','DU FÅR FLYTTA NU'],['ELSA ÄR KLAR','KAN ÄNTLIGEN SOVA'],['HEJ CSN','HÄLSAR KEVIN'],['SAGA','BÄST I SKOLMATEN'],['HUGO','GODKÄND (NÄSTAN)'],['ALVA','MAMMAS FILUR'],['NILS','HITTADE SALEN EN GÅNG'],['TUVA','NU BETALAR DU SJÄLV'],['MAX','GRÄT PÅ UPPROPET'],['LINNEA','MORMOR ÄR STOLT']].forEach((lines,n)=>signCells.push({at:[n%5*204,Math.floor(n/5)*256,204,256],size:[.84,1.05],kind:'baby',lines,n})); // 1–10
[['VI ÄR KLARA!','(med skolan, inte med livet)'],['SLUT PÅ TÅGET','(mössan gick bra)']].forEach((lines,n)=>signCells.push({at:[n*512,514,512,150],size:[2.5,.73],kind:'front',lines,n})); // 11, 12
[['TOLV ÅR I SKOLAN. NU: SOMMARJOBB.'],['TUTA OM DU OCKSÅ BLEV GODKÄND']].forEach((lines,n)=>signCells.push({at:[0,668+n*132,1024,128],size:[4.9,.6],kind:'side',lines,n}));                       // 13, 14
signPicture=N=>{
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});
 const line=(s,x,y,px,c,room)=>{g.font=signFont(100,820);g.font=signFont(Math.min(px,room/g.measureText(s).width*100),820);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);},oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,tau);g.fill();};
 for(const c of signCells){if(!c.at)continue;const [x,y,cw,ch]=c.at,h=100,w=h*c.size[0]/c.size[1],n=c.n;g.save();g.scale(N/1024,N/1024);g.beginPath();g.rect(x,y,cw,ch);g.clip();g.translate(x,y);g.scale(cw/w,ch/h);
  if(c.kind==='baby'){ // the photo from when they were small, as every parent will have it
   g.fillStyle='#f7f4ea';g.fillRect(0,0,w,h);g.fillStyle='#1f5fae';g.fillRect(0,0,w,3.5);g.fillRect(0,h-3.5,w,3.5);g.fillStyle='#f4c81e';g.fillRect(0,3.5,w,2);g.fillRect(0,h-5.5,w,2);
   g.fillStyle=['#a9d3e8','#f3c6cf','#cfe3b4','#f5e19a','#d6c8ea'][n%5];g.fillRect(9,21,w-18,54);g.save();g.beginPath();g.rect(9,21,w-18,54);g.clip();
   const X=w/2,skin=['#f3c9a8','#e8b48e','#c98f64','#f6d2b6','#8d5a3a'][(n*3+1)%5],hair=['#6a4326','#e0bd6a','#20160f','#b5642a','#2a1b12'][(n*3+1)%5];oval(X,83,23,17,['#e0452e','#f4f1e6','#2f8fa0','#3c9a4c','#e98aa6'][n%5]);for(const s of [-1,1])oval(X+s*19,50,4,5,skin);oval(X,49,19,20,skin);
   if(n%3===0){g.strokeStyle=hair;g.lineWidth=2.4;g.beginPath();g.arc(X+2,31,5,2.6,6.6);g.stroke();}else if(n%3===1){oval(X,34,14,6,hair);for(const s of [-1,1])oval(X+s*18,36,5,5,hair);}else oval(X,33,15,7,hair);
   for(const s of [-1,1]){oval(X+s*7.5,48,2.7,3.2,'#1b1511');oval(X+s*7.5-.8,46.8,.9,1,'#fff');oval(X+s*11.5,55,3.4,2.2,'rgba(230,90,80,.4)');}
   if(n%4===1){oval(X,58,6.5,5,'#f4f1e6');oval(X,58,3,2.6,'#2f8fa0');}else{oval(X,n===8?61:58,n===8?6:5.5,n===8?5:3.6,'#8a2f2a');if(n!==8){g.fillStyle=skin;g.fillRect(X-7,53,14,4);oval(X,58,1.6,1.4,'#fff');}} // one has a dummy, one screams, the rest have a single tooth
   g.restore();line(c.lines[0],w/2,13.6,14,'#17408f',w-9);line(c.lines[1],w/2,85.5,10.5,'#1b1d22',w-9);
  }else if(c.kind==='front'){g.fillStyle=n?'#f4c81e':'#f4f1e6';g.fillRect(0,0,w,h);g.fillStyle='#1f5fae';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);line(c.lines[0],w/2,42,54,n?'#17408f':'#17408f',w*.9);line(c.lines[1],w/2,76,22,'#1b1d22',w*.86);}
  else{g.fillStyle=n?'#1f5fae':'#f4f1e6';g.fillRect(0,0,w,h);line(c.lines[0],w/2,53,66,n?'#f7d23c':'#a5131f',w*.94);}
  g.restore();}
 return new Uint8Array(g.getImageData(0,0,N,N).data.buffer);
};
// ---- The models: tractor, wagon, wheels, leaves, a cap in the air and a tuba.
{const F=festMeshes,dark=rgb('#1c1e20'),black=rgb('#101113'),steel=rgb('#8f9599'),wood=rgb('#9a7a52'),blue=rgb('#1f5fae'),gold=rgb('#f4c81e'),brass=rgb('#d9a520'),mesh=()=>new Mesh().as(PAINT);let m;
 // The tractor, an old one: its middle is halfway between the axles, 1.9 m apart, and its nose points along z.
 m=mesh();m.box(-.3,.62,-.1,.3,.86,1.42,dark).loft([[.12,.84,1.3,.34,.27],[1.2,.84,1.24,.33,.26],[1.5,.86,1.18,.3,.24]],WHITE,1).box(-.25,.88,1.5,.25,1.14,1.54,black).box(-.42,.5,-1.25,.42,.95,.12,dark);
 for(let k=0;k<5;k++)m.box(-.24,.9+k*.05,1.54,.24,.92+k*.05,1.555,steel);for(const s of [-1,1]){m.ball(s*.4,1.06,1.42,.1,.1,.09,steel,0,0,0,10,6).ball(s*.4,1.06,1.47,.08,.08,.05,rgb('#f4eccb'),0,0,0,8,4);m.beam([s*.28,1,1.35],[s*.4,1.06,1.4],.02,dark).beam([0,.5,1.0],[s*.68,.36,.95],.06,dark);
  const P=(a,x)=>[s*x,.66+.74*Math.sin(a),-.95-.74*Math.cos(a)];for(let k=0;k<7;k++){const a=.25+k*.36,b=a+.36;for(const q of s>0?[[P(a,.48),P(b,.48),P(b,.86),P(a,.86)]]:[[P(a,.86),P(b,.86),P(b,.48),P(a,.48)]]){m.quad(...q,WHITE,1);m.quad(q[3],q[2],q[1],q[0],[.7,.7,.7],1);}m.tri(P(a,.48),P(b,.48),[s*.48,.9,-.95],[.85,.85,.85],1).tri(P(b,.48),P(a,.48),[s*.48,.9,-.95],[.85,.85,.85],1);}} // mudguards
 m.box(-.24,1.0,-1.08,.24,1.1,-.6,black).box(-.24,1.1,-1.12,.24,1.38,-1.04,black).beam([.17,1.2,.75],[.17,1.95,.72],.035,dark).box(.13,1.93,.68,.21,1.99,.8,dark).beam([0,.98,.1],[0,1.24,-.18],.02,steel);
 for(let k=0;k<12;k++){const p=k=>[.17*Math.cos(k*tau/12),1.25+.1*Math.sin(k*tau/12),-.19-.13*Math.sin(k*tau/12)];m.beam(p(k),p(k+1),.016,black);}for(const [x,c] of [[-.18,blue],[0,gold],[.18,blue]])m.box(x-.05,1.0,1.5,x+.05,1.3,1.575,c);m.box(-.06,.5,-1.75,.06,.58,-1.2,dark);F.traktor=m.build();
 m=mesh();for(const s of [-1,1])m.wheel(0,0,0,1,1,s,black,WHITE,18);for(const s of [-1,1])for(let k=0;k<5;k++){const a=k*tau/5;m.box(s*.52-.02,.36*Math.sin(a)-.07,.36*Math.cos(a)-.07,s*.52+.02,.36*Math.sin(a)+.07,.36*Math.cos(a)+.07,dark);}for(let k=0;k<18;k++){const a=k*tau/18;m.beam([-.42,.99*Math.sin(a),.99*Math.cos(a)],[.42,.99*Math.sin(a+.17),.99*Math.cos(a+.17)],.035,black);}
 for(const q of [m])for(let k=0;k<q.d.length;k+=12)if(q.d[k+6]===1&&q.d[k+7]===1&&q.d[k+8]===1)q.d[k+9]=1;F.hjul=m.build(); // (the dish in the colour of the instance)
 // The wagon: planks on a frame, a low board round it, loudspeakers in front.
 m=new Mesh().as(PLANKS);m.box(-1.1,1.0,-2.8,1.1,LEAVES,2.8,wood);m.as(PAINT);for(const s of [-1,1])m.box(s*.45-.06,.78,-2.7,s*.45+.06,1.0,2.7,dark).box(s*1.12-.03,.86,-2.83,s*1.12+.03,1.36,2.83,[.95,.95,.95],1).box(-1.1,.86,s*2.82-.03,1.1,1.36,s*2.82+.03,[.88,.88,.88],1);
 for(const z of [-1.9,1.9])m.box(-.95,.36,z-.06,.95,.46,z+.06,dark).box(-.3,.44,z-.12,.3,.8,z+.12,dark);m.beam([0,.68,2.7],[0,.56,4.05],.05,dark).beam([-.4,.68,2.7],[0,.58,3.7],.04,dark).beam([.4,.68,2.7],[0,.58,3.7],.04,dark);
 for(const s of [-1,1]){m.box(s*.72-.3,LEAVES,2.2,s*.72+.3,LEAVES+.95,2.72,black);for(const [y,r] of [[.27,.2],[.7,.13]])for(const z of [2.19,2.73])m.ball(s*.72,LEAVES+y,z,r,r,.02,rgb('#3a3e42'),0,0,0,10,4);}
 for(const s of [-1,1])for(let k=0;k<14;k++){const z=-2.75+k*.4;m.tri([s*1.165,.88,z],[s*1.165,.88,z+.36],[s*1.18,.64,z+.18],k%2?gold:blue).tri([s*1.165,.88,z+.36],[s*1.165,.88,z],[s*1.18,.64,z+.18],k%2?gold:blue);}F.flak=m.build();
 // Birch, cut the same morning: twigs with their leaves all round the board, taller ones at the corners.
 const green=['#7fa63f','#93b955','#658c36','#a9c766','#4f7a2e'].map(rgb),birch=rgb('#d8d4c8');
 const leaves=few=>{const m=mesh();let seed=few?900:1;const r=()=>hash(seed++,3,5),twig=(x,z,h,n)=>{const out=[Math.abs(x)>1?Math.sign(x)*.24:.2*(r()-.5),Math.abs(z)>2.7?Math.sign(z)*.24:.3*(r()-.5)],P=t=>[x+out[0]*t*t,1.3+h*t,z+out[1]*t*t];m.beam(P(0),P(.55),.018,birch);if(!few)m.beam(P(.55),P(1),.011,birch);
   for(let k=0;k<n;k++){const [a,b,c]=P(.2+.84*r()),w=.2+.13*h,q=[a+w*(r()-.5)*2,b+.25*(r()-.5),c+w*(r()-.5)*2],l=(few?.2:.105)*(.8+.5*r()),y=r()*tau,u=[Math.cos(y)*l*.55,(r()-.5)*l*.7,Math.sin(y)*l*.55],v=[(r()-.5)*l,-l*(.4+.5*r()),(r()-.5)*l],g=green[Math.floor(r()*5)],s=.75+.4*r(),K=(p,o)=>[q[0]+u[0]*p+v[0]*o,q[1]+u[1]*p+v[1]*o,q[2]+u[2]*p+v[2]*o];const A=[K(0,1),K(1,0),K(0,-1),K(-1,0)],col=g.map(v=>v*s);m.quad(...A,col).quad(A[3],A[2],A[1],A[0],col);}};
  for(const s of [-1,1]){for(let k=0;k<10;k++)twig(s*1.12,-2.5+k*.555,.42+.16*r(),few?9:34);for(let k=0;k<3;k++)twig(-.7+k*.7,s*2.84,.42+.16*r(),few?9:34);for(const q of [-1,1])twig(s*1.1,q*2.8,1.35,few?16:84);}return m.build();};
 F.lov=leaves(false);F.lovFar=leaves(true);
 m=mesh();m.ball(0,.02,0,.108,.012,.108,rgb('#26282c'),0,0,0,12,4).tube(0,-.03,.03,0,.1,.112,black,0,0,0,12,false).tube(0,.03,.05,0,.112,.145,rgb('#f2f0e8'),0,0,0,12,false).tube(0,.05,.085,0,.145,.13,rgb('#f7f5ee'),0,0,0,12).box(-.075,-.035,.08,.075,-.022,.175,black);F.mossa=m.build();
 m=mesh();for(let k=0;k<12;k++){const p=k=>[.02+.3*Math.cos(k*tau/12),1.3+.3*Math.sin(k*tau/12),.24-.12*Math.cos(k*tau/12)];m.beam(p(k),p(k+1),.045,brass);}{const n=12,P=(q,r,y,z)=>[.3+Math.cos(q*tau/n)*r,y+Math.sin(q*tau/n)*r*.75,z+Math.sin(q*tau/n)*r*-.6],R=[[.05,1.55,.12],[.08,1.85,.1],[.16,2.05,.16],[.34,2.16,.27]];for(let k=1;k<4;k++)for(let i=0;i<n;i++){const [a,b]=[R[k-1],R[k]],q=[P(i,...a),P(i+1,...a),P(i+1,...b),P(i,...b)];m.quad(...q,brass).quad(q[3],q[2],q[1],q[0],brass.map(v=>v*.7));}}F.tuba=m.build();
 for(const k of ['traktor','hjul','flak','lov','lovFar','mossa','tuba']){moving.push(F[k]);solidScene.push(F[k]);if(k!=='mossa')shadowCasters.push(F[k]);}
}
// ---- What they carry and ride on, every frame.
const tractorPaint=['#8d979b','#a8261f'].map(rgb),boardPaint=['#2f6b46','#2450a0'].map(rgb),dish=['#c9b23a','#d9d4c4'].map(rgb),toys=['#1f5fae','#f4c81e'].map(rgb);
{const old=propsOf;propsOf=e=>{
 if(e.kind!=='student')return old(e);const F=festMeshes,t=elapsed,crew=own(e),say=e.pieces?t:0;
 wagons.forEach(([a,b],w)=>{
  const [x,z,yaw]=rolls(e,a,.95),[X,Z,Y]=rolls(e,b,2);if(!near2(X,Z,fastest?110:190))return;const S=Math.sin(yaw),C=Math.cos(yaw),s=Math.sin(Y),c=Math.cos(Y),on=(u,v)=>[x+u*C+v*S,z-u*S+v*C],bed=(u,v,y)=>[X+u*c+v*s,y,Z-u*s+v*c],near=near2(X,Z,fast?22:45)&&!fastest;
  if(fastest){blob(x+shadeX*.8,.05,z+shadeZ*.8,1.2,2,yaw,.75);blob(X+shadeX,.05,Z+shadeZ,1.6,3.4,Y,.75);}else{blob(x,.04,z,1.15,1.9,yaw,-.8);blob(X,.04,Z,1.4,3.2,Y,-.8);}
  const shake=.008*Math.sin(t*31);F.traktor.add(x,shake,z,yaw,1,1,1,tractorPaint[w],MADE);for(const q of [-1,1]){for(const [v,r,W] of [[-.95,.62,.34],[.95,.36,.17]]){const [i,j]=on(q*(v<0?.67:.7),v);F.hjul.add(i,r,j,yaw,W,r,r,dish[w],MADE,0,0,(e.s/r)%tau);}for(const v of [-1.9,1.9]){const p=bed(q*.92,v,.36);F.hjul.add(p[0],.36,p[2],Y,.2,.36,.36,dish[w],MADE,0,0,(e.s/.36)%tau);}}
  F.flak.add(X,0,Z,Y,1,1,1,boardPaint[w],MADE);(near?F.lov:F.lovFar).add(X,0,Z,Y,1,1,1,WHITE,MADE);
  for(const q of [-1,1]){const p=bed(q*1.21,0,1.1);posters.up(13+w,p[0],p[1],p[2],Y+q*Math.PI/2,4.9,.5);}
  for(let k=0;k<(fastest?2:6);k++){const q=k%2?1:-1,v=[2.6,-2.6,0][k>>1],p=bed(q*1.05,v,1.35),W=.16*Math.sin(t*1.3+k*2),o=[p[0]+W-.12*e.v*s,3.1+.3*hash(k,w,5)+.05*Math.sin(t*2+k),p[2]+.16*Math.cos(t*1.1+k)-.12*e.v*c];ribbon(p,o,.008,WHITE);M.ball.add(o[0],o[1]+.22,o[2],0,.2,.25,.2,toys[(k+(k>>1))%2],-1);}
  if(!fastest&&e.v>.2)for(let k=0;k<4;k++){const f=(t*.9+k/4)%1,p=on(.17,.72-f*.5);cloud(p[0],2+f*.9,p[1],.07+f*.2,.3*(1-f)*Math.min(1,f*8),[.2,.2,.21]);}
  for(const q of e.mess||[])if(q.k>>1===w){const p=q.k%2?bed(q.u,q.v,q.y+.02):[...on(q.u,q.v)];const [i,j,k]=q.k%2?p:[p[0],q.y+.02,p[1]];M.ball.add(i,j,k,q.k%2?Y+q.n:yaw+q.n,q.r,.05,q.r*.8,splatCol,gooMat);}
 });
 let front=[],back=[];
 for(const h of crew){
  if(!h.crew||!near2(h.x,h.z,fastest?90:170))continue;const down=scored.has(h.id),gone=down||e.fled,s=Math.sin(h.yaw),c=Math.cos(h.yaw);
  if(h.air)F.mossa.add(h.x,h.y+h.air,h.z,h.yaw+h.airAt*2,1.05,1.05,1.05,WHITE,MADE,0,0,h.airAt*7*(h.crew.n%2?1:-1));
  if(h.crew.pole&&!gone)(h.crew.D<10?front:back).push(h);
  if(h.crew.card){const k=h.crew.card;
   if(gone){const a=h.phase*3,p=(u,v)=>[h.x+.9+u*Math.cos(a)+v*Math.sin(a),.05,h.z+.4-u*Math.sin(a)+v*Math.cos(a)];posters.sheet(k,[p(-.42,-.52),p(.42,-.52),p(.42,.52),p(-.42,.52)]);}
   else{const [x,z]=rightHand(h);placard(k,x,2.42+.05*Math.sin(t*2.1+h.phase),z,h.yaw,.84,1.05,.06*Math.sin(h.phase*5)+.04*Math.sin(t*1.7+h.phase));}}
  if(down)continue;
  if(h.horn)F.horn.add(h.x,h.y,h.z,h.yaw,1.25,1,1.2,rgb('#e9e6dc'));
  if(e.fled)continue;
  if(h.tuba)F.tuba.add(h.x,h.y,h.z,h.yaw,1,1,1,WHITE,MADE);else if(h.brass)F.horn.add(h.x,h.y,h.z,h.yaw,1,1,1,rgb('#d9a520'),-1);
  else if(h.bass)F.drum.add(h.x+s*.5,1.02,h.z+c*.5,h.yaw,1.7,1.5,1.45,rgb('#1f5fae'));else if(h.drum)F.drum.add(h.x+s*.33,1,h.z+c*.33,h.yaw,1,1,1,rgb('#c8202c'));
  else if(h.staff){const up=1.2+.4*Math.abs(Math.sin(t*3.1)),[x,z]=rightHand(h);ribbon([x,1.3,z],[x+.2*s,1.3+up*.6,z+.2*c],.014,rgb('#f4f1e6'));}
  else if(h.flag){const [x,z]=rightHand(h);ribbon([x,.9,z],[x,3.9,z],.03,rgb('#d8cfb8'));M.ball.add(x,3.94,z,0,.06,.06,.06,rgb('#f2c230'),-1);
   const N=fast?4:6,L=1.7,rear=h.yaw+Math.PI+.35,S=Math.sin(rear),C=Math.cos(rear),at=(q,v)=>{const w=.16*q*Math.sin(t*5-q*5+h.phase);return [x+S*q*L+C*w,3.85-v-.1*q,z+C*q*L-S*w];};
   for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,mid=i===(fast?1:2);for(const [v0,v1,col] of [[0,.42,mid?toys[1]:toys[0]],[.42,.62,toys[1]],[.62,1.05,mid?toys[1]:toys[0]]])dyn.fan([at(a,v0),at(b,v0),at(b,v1),at(a,v1)],col);}}
  if(h.confetti)confetti(h.x,h.y+1.9,h.z,(t*.7+h.phase)%5,10,Math.floor((t*.7+h.phase)/5)*31+h.phase,5,2);
 }
 for(const [l,cell,y,turn] of [[front,11,1.55,0],[back,12,1.55,Math.PI]])if(l.length===2){const [p,q]=l,yaw=p.yaw+turn;streamer(cell,[p.x,p.z],[q.x,q.z],y,.73,yaw,.6);for(const v of l)ribbon([v.x,.9,v.z],[v.x,2.05,v.z],.022,rgb('#c9a56a'));}
 };}
// ---- A march of their own: brass over drums, and now and then the horn of a tractor.
tunes.student={bpm:122,loud:1.25,play(n,t){
 const i=n%16,b=(n>>4)%8,tune=[[67,0,67,69,71,0,74,0],[72,0,71,69,67,0,0,0],[69,0,69,71,72,0,76,0],[74,0,0,0,74,0,0,0],[79,0,78,76,74,0,71,0],[72,0,74,76,74,0,71,0],[69,0,72,71,69,0,66,0],[67,0,71,0,67,0,0,0]][b],root=[43,43,48,50,43,48,50,43][b],third=b===6||b===3?6:4;
 if(i%8===0){thud(t,.9);pluck(t,root-(i?5:0),.22,'triangle',.4);}if(i%8===4){hiss(t,2300,.09,.4,.8);for(const k of [0,third,7])pluck(t,root+12+k,.11,'square',.03);}if(i%2===0||i>12)hiss(t,3100,.045,.12,.8);
 if(n%2===0){const m=tune[i>>1];if(m){pluck(t,m+5,.22,'sawtooth',.08);pluck(t,m-7,.22,'square',.045);if((n>>7)%2)pluck(t,m+12,.2,'triangle',.1);}}
 if(b===3&&i>7&&i%4===0)hiss(t,1500,.06,.5,1.3);if(n%256===176)for(const k of [0,.34])for(const f of [58,62])pluck(t+k,f,k?.7:.22,'sawtooth',.13);if(b===0&&i===0)hiss(t,6500,.7,.3,.6);}};
