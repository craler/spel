'use strict';
// ---- Events: now and then something happens in town nearby. On a square there may be a concert or a car show; along a street a demonstration, a parade
// or a race. Each lasts a little while; for its first seconds an arrow points the way, and hitting enough of it before the time runs out pays a big bonus.
// What is on a square makes room for itself: the usual tables, stalls, trees and guests are gone meanwhile. What goes along a street has the lane to itself, and the
// cars queue up behind it. How it all looks (the stage, the banners, the balloon) is in fest.js.
const eventKinds={
 demo:{title:'DEMONSTRATION MOT DUVOR',name:'Demonstration',note:'Du är inte inbjuden. Du är anledningen.',goal:10,bonus:300,time:62,road:true,speed:1.15,len:21},
 konsert:{title:'KONSERT PÅ TORGET',name:'Konsert',note:'Ta med eget bajs.',goal:10,bonus:300,time:54},
 parad:{title:'DUVANS DAG',name:'Paraden',note:'De firar dig. Fira tillbaka.',goal:10,bonus:300,time:62,road:true,speed:1.25,len:34},
 bilsalong:{title:'BILSALONG PÅ TORGET',name:'Bilsalong',note:'Nyputsat.',goal:8,bonus:300,time:46},
 lopp:{title:'STADSLOPPET',name:'Stadsloppet',note:'Varning för halt väglag.',goal:9,bonus:300,time:54,road:true,speed:2.9,len:18,track:140},
};
// Events come up at random as the bird gets about the city: once it has flown far enough from where the last one
// appeared, a new one starts ahead, of a random kind, and never close to one that is already on.
// Up to two can be running at once. Each shows an arrow for its first seconds; after that you have to remember where it was.
let events=[],eventSerial=0,lastEventAt=null,eventGap=0,lastKind='';
function resetEvents(){if(events.length)shadowDirty=true;events=[];lastEventAt=null;eventGap=150;}
// Every place where something of this kind could start now, the best first.
function eventPlaces(kind){
 const K=eventKinds[kind],bi=Math.floor(bird.x/tile),bj=Math.floor(bird.z/tile),fx=Math.sin(bird.angle),fz=Math.cos(bird.angle),out=[];
 const offer=(p,spots)=>{ // spots: where it can be seen
  if(events.some(e=>Math.hypot(e.x-p.x,e.z-p.z)<220))return; // keep well away from the others
  const dx=p.x-bird.x,dz=p.z-bird.z,d=Math.hypot(dx,dz),ahead=(dx*fx+dz*fz)/d;if(d<70||ahead<-.2)return;
  if(spots.some(q=>inSight(...q)))return; // it sets up where you cannot see it happen
  out.push([p,ahead-d/tile*.1+Math.random()*.8]);
 };
 if(!K.road)for(let i=bi-7;i<=bi+7;i++)for(let j=bj-7;j<=bj+7;j++){if(Math.max(Math.abs(i-bi),Math.abs(j-bj))<2||blockType(i,j)!==2)continue;const x=i*tile+21,z=j*tile+21;offer({i,j,x,z},[[x,z]]);}
 else{ // a street that is dry land all the way, without a bridge
  const go=K.track||K.speed*K.time+K.len,n=Math.ceil((go+9)/tile);
  for(const across of [false,true])for(let lane=(across?bj:bi)-4;lane<=(across?bj:bi)+5;lane++){
   if(streetGaps[+across].has(lane&63))continue;const dir=lane%2===0?1:-1,mid=across?bi:bj; // the way its cars go
   for(let a=mid-6;a<=mid+6;a++){
    let dry=true;for(let k=0;k<n&&dry;k++)dry=firmStreet(across,lane,dir>0?a+k:a-1-k);if(!dry)continue;
    const p={across,lane,dir,from:a*tile+dir*6,run:go-K.len,s:0,gone:new Set()},at=s=>onRoad(p,s,0),m=at(K.len/2);p.x=m[0];p.z=m[1];offer(p,[at(0),at(K.len),at(go)]);
   }}
 }
 return out.sort((a,b)=>b[1]-a[1]).map(q=>q[0]);
}
function startEvent(want){
 const kinds=want?[want]:Object.keys(eventKinds).filter(k=>k!==lastKind&&!events.some(e=>e.kind===k)).map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]); // random, but never the same kind twice in a row
 for(const kind of kinds){
  const p=eventPlaces(kind)[0];if(!p)continue;lastKind=kind;
  const e={kind,...p,left:eventKinds[kind].time,age:0,hits:0,serial:++eventSerial,done:false,scares:[],lie:new Map(),...eventKinds[kind]};
  events.push(e);shadowDirty=true; // its tables and stalls go, and so do their shadows
  banner(e.title,'<i>'+e.note+' </i>'+e.goal+' träffar ger '+e.bonus+' poäng','fest',3.4);tone(520,780,.18,'triangle',.07);tone(780,1040,.2,'triangle',.07,.16);
  return true;
 }
 return false;
}
// Where something is on the street of e: s metres along it from the start, u to the right of the middle (the cars drive at 1.45).
function onRoad(e,s,u){const a=e.from+e.dir*s,c=e.lane*tile+e.dir*u;return e.across?[a,c]:[c,a];}
const roadYaw=e=>(e.across?Math.PI/2:0)+(e.dir<0?Math.PI:0);
// Is any part of this place on screen and near enough to make out? Far away the haze hides it.
function inSight(x,z){
 if(Math.hypot(x-camera.x,z-camera.z)>260)return false;
 for(const [dx,dz] of [[-15,-15],[15,-15],[-15,15],[15,15],[0,0]])for(const y of [0,8]){
  const v=cameraPoint([x+dx,y,z+dz]);if(v[2]<.6)continue;const m=screen(v);
  if(m[0]>-40&&m[0]<width+40&&m[1]>-40&&m[1]<height+40)return true;
 }
 return false;
}
const eventSeen=e=>e.road?[0,e.len/2,e.len].some(d=>inSight(...onRoad(e,e.s+d,0)))||!!e.track&&inSight(...onRoad(e,e.track,0)):inSight(e.x,e.z);
function updateEvent(dt){
 if(state!=='play')return;
 if(!lastEventAt)lastEventAt=[bird.x,bird.z];
 if(events.filter(e=>!e.over).length<2&&Math.hypot(bird.x-lastEventAt[0],bird.z-lastEventAt[1])>=eventGap){
  if(startEvent()){lastEventAt=[bird.x,bird.z];eventGap=230+170*Math.random();}else eventGap+=40;
 }
 // When the time is up it counts as over at once, but the square only goes back to normal once it is out of sight.
 for(const e of events){e.left-=dt;e.age+=dt;if(e.left<=0&&!e.over){e.over=true;if(!e.done)feedLine(e.name+' över');}if(e.road)march(e,dt);}
 const gone=events.filter(e=>e.over&&!eventSeen(e));if(gone.length){shadowDirty=true;events=events.filter(e=>!gone.includes(e));}
}
// On they walk, unless something stands in the way: a wreck, or cars that wait for something themselves.
function march(e,dt){
 const head=onRoad(e,e.s+e.len+3,1.2),free=e.track||![...cars,...wrecks.values()].some(c=>(c.stopped||wrecks.has(c.id))&&Math.hypot(c.x-head[0],c.z-head[1])<3.4);
 if(free&&!e.done)e.s=Math.min(e.run,e.s+e.speed*dt);
 [e.x,e.z]=onRoad(e,e.s+e.len/2,0);
}
// The lane is theirs. Drivers see a row of things that stand still (see traffic in world.js); a car that was in the middle of it when it started is gone until it is over.
function eventBlocks(){
 const out=[];
 for(const e of events)if(e.road&&Math.abs(e.x-bird.x)<240&&Math.abs(e.z-bird.z)<240){
  const put=(x,z,runs)=>out.push({id:'ev'+e.serial,x,z,yaw:roadYaw(e),stopped:true,road:-1,ew:e.across,runs});
  for(let s=0,to=e.len+(e.track?14:0);s<=to;s+=3)put(...onRoad(e,e.s+s,1.45),!!e.track); // (runners do not wait for anybody: they are seen coming, and who is out in the crossing already drives on)
  for(const [x,,z] of e.lie.values())put(x,z); // nor does anybody drive over those who lie in the road
 }
 return out;
}
function givesWay(c){
 for(const e of events){if(!e.road||e.across!==c.across||e.lane!==c.lane)continue;if(e.gone.has(c.id))return true;
  const s=((e.across?c.x:c.z)-e.from)*e.dir-e.s;if(s>-3.5&&s<e.len+3.5){e.gone.add(c.id);return true;}}
 return false;
}
// Called for every hit on a person, a vehicle or a balloon (x,z: where); counts it for the event it belongs to.
function eventHit(id,x,z,label){
 const e=events.find(e=>String(id).startsWith('ev'+e.serial+':'));if(!e)return;
 if(x!==undefined){e.scares.push({x,z,t:elapsed});if(e.scares.length>6)e.scares.shift();}
 if(label==='SÅNGAREN'){e.hush=elapsed+5;tone(900,3100,.9,'sine',.05);tone(620,3080,1.1,'square',.012);bubble(e.x+2,5,e.z-8,'BUUU!');} // the music stops, and the loudspeakers howl
 if(e.done||e.over)return;
 e.hits++;
 if(e.hits>=e.goal){
  e.done=true;e.fled=elapsed;e.left=Math.min(e.left,7);run.events++;stats.events++;saveStats();addPoints(e.bonus);feedLine(e.name+' klarad',e.bonus);
  banner('+'+e.bonus,{demo:'Demonstrationen upplöst av motparten',konsert:'Konserten ställs in på grund av duva',parad:'Duvans dag avslutas i förtid',bilsalong:'Alla bilar säljs i befintligt skick',lopp:'Loppet avgörs i duschen'}[e.kind],'fest',2.6);tone(660,990,.12,'triangle',.08);tone(990,1320,.25,'triangle',.08,.12);
  popups.push({x:e.x,y:8,z:e.z,text:'+'+e.bonus,t:elapsed,gold:true});
 }
}
function onEventSquare(i,j){return events.some(e=>e.i===i&&e.j===j);}
const noTrees=[],treesOf=b=>events.length&&onEventSquare(b.i,b.j)?noTrees:b.trees; // (they would stand in the middle of the stage)
// The balloon of the parade: a pigeon as big as a bus, on strings. Drops land on it (drops in game.js), and the bird bounces off it.
const giantAt=e=>{const [x,z]=onRoad(e,e.s+13,.6);return [x+.35*Math.sin(elapsed*.6),11.2+.5*Math.sin(elapsed*.9),z+.35*Math.cos(elapsed*.5)];};
function giants(){const out=[];for(const e of events)if(e.kind==='parad'){const [x,y,z]=giantAt(e);out.push({id:'ev'+e.serial+':duva',x,y,z,yaw:roadYaw(e),e});}return out;}
// ---- The people of the event, added to the crowd every frame.
function eventPeople(){for(const e of events)if(Math.abs(e.x-bird.x)<210&&Math.abs(e.z-bird.z)<210)peopleOf(e);}
const slogans=15; // how many different signs there are (fest.js)
const pickFrom=(list,n)=>list[(n%list.length+list.length)%list.length];
function peopleOf(e){
 const t=elapsed,R=(n,k)=>hash(e.serial,n,k),fled=e.fled?t-e.fled:0,scares=e.scares.filter(q=>t-q.t<1.7); // R is fixed per event, so that the crowd keeps its places from frame to frame
 const add=(n,x,y,z,yaw,c,base,label,shout,extra={})=>{
  const id='ev'+e.serial+':'+n,h={x,y,z,id,i:e.i??e.serial,j:e.j??0,route:0,walk:0,yaw,running:false,c,phase:n*1.7,fixed:true,event:true,base,label,shout,star:base>=80,umb:false,...extra};
  if(scored.has(id)){ // who has been hit stays where it happened, and the others go on without them
   let q=e.lie.get(id);if(!q)e.lie.set(id,q=[x,h.high?0:y,z,yaw]);[h.x,h.y,h.z,h.yaw]=q;h.lies=false;people.push(h);return;
  }
  if(fled&&!h.stays){ // it is over: they run for it, on a square straight out, in a street to the pavement and then along it
   const most=14+8*R(n,72),far=settle((3.2+1.6*R(n,71))*(fled-.3*(1-Math.exp(-fled/.3))),most,2.5);h.y=h.high?0:y>1?y:0;h.lies=false;h.running=most-far>.12;h.dance=0;h.fixed=!h.running;h.armsUp=undefined;
   if(e.road){const c=e.lane*tile,u=(e.across?z:x)-c,to=(u>=0?1:-1)*(5.7+1.3*R(n,73)),go=to-u,over=settle(far,Math.abs(go),1),side=u+Math.sign(go)*over,on=(far-over)*(R(n,74)<.5?1:-1);if(e.across){h.z=c+side;h.x+=on;h.yaw=Math.atan2(on*.6,go);}else{h.x=c+side;h.z+=on;h.yaw=Math.atan2(go,on*.6);}}
   else if(y<1||h.high){const a=Math.atan2(x-e.x,z-e.z)+(R(n,75)-.5)*.9;h.x+=Math.sin(a)*far;h.z+=Math.cos(a)*far;h.yaw=a;}
   people.push(h);return;
  }
  if(!h.running)for(const q of scares)if(Math.abs(q.x-h.x)<5&&Math.abs(q.z-h.z)<5){ // those next to somebody who is hit jump, once or a few times
   const since=t-q.t-.25*R(n,77);if(since<0||since>(1+Math.floor(2.6*R(n,76)))*.42)continue;h.armsUp=1;h.dance=h.dance||8;if(!h.lies&&y<1)h.y+=.2*Math.abs(Math.sin(since/.42*Math.PI));}
  people.push(h);
 };
 const colour=(n,k=6)=>colors[Math.floor(R(n,k)*colors.length)];
 if(e.kind==='konsert')concert(e,t,R,add,colour);
 else if(e.kind==='demo'){
  // Two officers first, then the big banner, somebody with a megaphone, and eight rows of cross people with signs.
  const yaw=roadYaw(e),walk={fixed:false},put=(n,s,u,...rest)=>add(n,...at(s,u),...rest),at=(s,u)=>{const [x,z]=onRoad(e,e.s+s,u);return [x,0,z];},beat=t*3.3;
  for(const k of [0,1])put(k,e.len+.6,k*5-1.6,yaw,'#d9e021',60,'POLISEN',k?'DU ÄR ANMÄLD!':'FÖRSTÄRKNING!',walk);
  for(const k of [0,1])put(2+k,e.len-1,k?3.05:-1.15,yaw,k?'#2d3742':'#7c2233',30,'DEMONSTRANT',k?'DUKEN!':'PRECIS DÄRFÖR!',{...walk,armsUp:.42});
  put(4,e.len-3,1.1+.5*Math.sin(t*.4),yaw+.5*Math.sin(t*.5),'#b3262a',100,'TALESPERSONEN','INGA FRÅGOR!',{...walk,horn:true});
  for(let n=0;n<32;n++){
   const row=Math.floor(n/4),s=e.len-5-row*2.05+(R(n,1)-.5)*.8,u=.95+(n%4-1.5)*.98+(R(n,2)-.5)*.35,sign=n<30&&(n*7)%16<7;
   put(5+n,s,u,yaw+(R(n,3)-.5)*.3,colour(n),25,'DEMONSTRANT',pickFrom(['DET ÄR DET VI MENAR!','VAD VAR DET JAG SA!','PRECIS DÄRFÖR!','SKANDAL!','MIN NYA JACKA!'],n),{...walk,card:sign?(n+e.serial*3)%slogans+1:0,armsUp:sign?0:.25+.6*Math.max(0,Math.sin(beat+(R(n,4)-.5)*.7))});
  }
 }else if(e.kind==='parad'){
  // The drum major, two with flags, a band four abreast, then those who hold the strings of the balloon, and a gang that throws confetti.
  const yaw=roadYaw(e),walk={fixed:false},put=(n,s,u,...rest)=>{const [x,z]=onRoad(e,e.s+s,u);add(n,x,0,z,yaw,...rest);};
  put(0,e.len,.95,'#f2c230',80,'TAMBURMAJOREN','MIN STAV!',{...walk,flag:true,staff:true});
  for(const k of [0,1])put(1+k,e.len-1.7,k*2.4-.25,'#1f3f9a',50,'FANBÄRAREN','FANAN!',{...walk,flag:true});
  for(let n=0;n<16;n++){const row=Math.floor(n/4),drum=row<2;put(3+n,e.len-3.8-row*1.7,.95+(n%4-1.5)*1.02,row===2?'#f2c230':drum?'#f4f1ea':'#c8443a',30,'MUSIKKÅREN',drum?'TAKTEN!':'FEL TON!',{...walk,flag:false,drum,brass:!drum});}
  for(let n=0;n<6;n++)put(19+n,13+(n%3-1)*3.4,n<3?-1.5:2.75,'#f08a24',40,'BALLONGFÖRAREN',pickFrom(['HÅLL I!','SLÄPP INTE!','DEN LYFTER!'],n),{...walk,armsUp:.8,string:n+1});
  for(let n=0;n<8;n++)put(25+n,6.4-Math.floor(n/3)*2.2+(R(n,1)-.5),.95+(n%3-1)*1.5,pickFrom(['#d0366f','#2f8fa0','#e0b030','#6a3f8a'],n),35,'KONFETTIGÄNGET',pickFrom(['DET DÄR ÄR INTE KONFETTI!','MINA PAJETTER!','GRATTIS SJÄLV!'],n),{...walk,dance:7,armsUp:.5+.5*Math.sin(t*5+n),confetti:n%2===0});
 }else if(e.kind==='lopp')race(e,t,R,add,colour);
 else{
  // Car fans strolling between the cars, stopping to look, and a few crouching by the wheels. Somebody in a suit by the best one.
  add(9,e.x+1.9,0,e.z+11.6,.3,'#1c2a4a',50,'BILFÖRSÄLJAREN','PRISET ÄR FAST!');
  for(let n=0;n<20;n++){
   const a=R(n,1)*tau+t*(R(n,2)-.5)*.12,r=5.2+R(n,3)*8.6,x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r,moving=R(n,4)<.45;
   add(n+10,x,0,z,moving?a+Math.PI/2*(R(n,2)>.5?1:-1):Math.atan2(e.x-x,e.z-z),colour(n,5),20,'BILNÖRDEN',pickFrom(['MIN BILTIDNING!','MIN KEPS!','INTE PÅ LACKEN!','JAG HADE JUST PRUTAT!'],n),moving?{fixed:false}:{});
  }
 }
 // Now and then somebody says what they are all thinking.
 if(!fled&&state==='play'&&t>(e.says||0)&&Math.hypot(e.x-bird.x,e.z-bird.z)<65){
  const k=e.said=(e.said||0)+1,lines={demo:['VAD VILL VI?','RENA TAK!','NÄR VILL VI DET?','NU!'],parad:['LEVE DUVAN!','HURRA!'],lopp:['HEJA HEJA!','SNART FRAMME!','BRA JOBBAT!'],konsert:['EN GÅNG TILL!','JAG ÄLSKAR ER!'],bilsalong:['VAD DRAR DEN?','FÅR MAN PROVKÖRA?']}[e.kind];
  const first=e.kind==='demo'&&k%2===1||e.kind==='konsert'&&k%2===0,own='ev'+e.serial+':',from=people.filter(h=>h.id.startsWith(own)&&!scored.has(h.id)),h=first?from.find(h=>h.base>=100):from[Math.floor(R(k,90)*from.length)];
  e.says=t+(e.kind==='demo'?1.5:4.5);if(h)bubble(h.x,h.y+(h.card?3.1:2.2),h.z,lines[(k-1)%lines.length]);
 }
}
// The band on its stage at the north side. In front of it a loose, uneven crowd that dances: some jump to the beat, some sway with their arms in the air, some
// shuffle about on the spot. Denser near the stage, and over their heads somebody is carried along.
const stageUp=1.35;
function concert(e,t,R,add,colour){
 const stageZ=e.z-12.6,hush=t<(e.hush||0),on=hush?0:1;
 add(0,e.x+2.4*Math.sin(t*.55)*on,stageUp,stageZ+.5,.5*Math.sin(t*.8),'#e8323a',100,'SÅNGAREN','MIN LÅT!',{dance:5*on,armsUp:on*(.6+.4*Math.sin(t*3)),stays:true});
 for(const [n,dx,dz] of [[1,-3.6,-.6],[2,3.6,-.6],[3,-1.5,-3]])add(n,e.x+dx,stageUp+(n===3?.35:0),stageZ+dz,0,['#30343c','#8a5ca8','#2f6f9f'][n-1],50,n===3?'TRUMMISEN':'BANDET',['MITT SOLO!','BASEN!','STICKORNA!'][n-1],{dance:(n===3?9:4)*on,armsUp:n===3?.3+.2*Math.sin(t*13)*on:.35,guitar:n<3,stays:true});
 add(4,e.x-5.1,0,e.z+9.2,Math.PI,'#22252c',50,'LJUDTEKNIKERN','DÄR GICK MIXERN!',{});
 if(!hush){const s=t*.35+e.serial,x=e.x+4.6*Math.sin(s),z=stageZ+8.2+3*Math.sin(s*1.7);add(5,x,1.95+.12*Math.sin(t*4),z,s*1.3,'#f2c230',100,'CROWDSURFAREN','SLÄPP INTE!',{lies:true,high:true,dance:3,armsUp:.9});}
 for(let n=0;n<34;n++){
  const depth=Math.pow(R(n,1),1.6),x0=e.x+(R(n,2)-.5)*(9.5+depth*9),z0=stageZ+5+depth*10.5;
  if(Math.hypot(x0-e.x,z0-e.z)<2.2||Math.abs(x0-e.x+5.1)<2.2&&Math.abs(z0-e.z-8.4)<2)continue; // not on the statue, nor on the mixing desk
  const style=hush?3:Math.floor(R(n,3)*3),beat=t*6.6+(R(n,4)-.5)*.9,hop=style===0?Math.max(0,Math.sin(beat))*.42:style===1?.08*Math.abs(Math.sin(beat*.5)):0,wave=Math.sin(t*1.65+(x0-e.x)*.22);
  const x=x0+(style===2?.35*Math.sin(t*1.3+n):style===3?0:.1*Math.sin(beat*.5)),z=z0+(style===2?.3*Math.cos(t*1.1+n*2):0),yaw=Math.PI+.5*(R(n,5)-.5)+(style===2?.6*Math.sin(t*.9+n):style===3?0:.2*Math.sin(beat*.25));
  add(6+n,x,hop,z,yaw,colour(n),25,'KONSERTPUBLIK',pickFrom(['MIN NYA TRÖJA!','MITT I ALLSÅNGEN!','FY!','MITT HÅR!'],n),{dance:style===3?0:style===2?5:6.6,armsUp:style===3?.1:style===1?.8+.2*wave:style===0?.3+.6*Math.max(0,Math.sin(beat)):undefined});
 }
}
// Two dozen runners, each at a pace of their own, from the start to the big arch, and those who cheer them on along the last bit.
const raceShirts=['#e0452e','#2f8fa0','#f0c22e','#7a4fa8','#3c9a4c','#f07fa0','#ffffff','#f08a24'];
// As far as s, but it slows down over the last d metres before `end`, and never gets past it.
const settle=(s,end,d)=>{d=Math.min(d,end);return s<end-d?s:end-(d>0?d*Math.exp((end-d-s)/d):0);};
function race(e,t,R,add,colour){
 const yaw=roadYaw(e),run=e.age;let first=0,last=1e9;
 for(let n=0;n<24;n++){
  const s0=e.len-R(n,1)*(e.len-2)-(n?1:0),pace=n?2.55+.75*R(n,2):3.25,goal=e.track+2.5+8*R(n,3),s=settle(s0+pace*run,goal,2.6),home=goal-s<.1,near=clamp((s-goal+11)/11,0,1),u=mix(.9+(R(n,4)-.5)*3+.25*Math.sin(t*.7+n),(R(n,4)-.5)*5,near*near*(3-2*near)),[x,z]=onRoad(e,s,u);
  if(!scored.has('ev'+e.serial+':'+n)){first=Math.max(first,s);last=Math.min(last,s);}
  add(n,x,0,z,home?yaw+Math.PI*(R(n,5)<.6?1:0):yaw,n?raceShirts[n%8]:'#f7c51e',n?30:100,n?'LÖPAREN':'LEDAREN',n?pickFrom(['MIN TID!','HALKA!','VÄTSKEKONTROLL?','JAG LEDDE NÄSTAN!'],n):'MITT PERSBÄSTA!',{jog:true,running:!home,fixed:home,bib:n%8+1,armsUp:home&&R(n,5)<.7?.9:undefined,dance:home?5:0});
 }
 if(last<1e9&&!e.fled){e.s=clamp(last-1,0,e.track);e.len=clamp(first-last+2,4,60);} // (what the drivers see)
 for(let n=0;n<14;n++){const side=n%2?1:-1,[x,z]=onRoad(e,e.track+2-Math.floor(n/2)*2.4-R(n,6),side*(6.1+.5*R(n,7)));add(30+n,x,0,z,yaw-side*Math.PI/2+.5*(R(n,8)-.5)+Math.PI*0,colour(n,9),20,'HEJARKLACKEN',pickFrom(['HEJA... NEJ!','MIN KAMERA!','PAPPA, DUVAN!'],n),{dance:6,armsUp:.35+.6*Math.max(0,Math.sin(t*6+n*1.3))});}
}
// The show cars stand in a ring round the statue, each on a slowly turning plate and polished to a shine. The gold one is what everybody has come for.
const showPaint=['#e8b923','#c8102e','#1f3f9a','#111316','#e8e4da','#2e8b57'],showSpot=(e,n)=>{const a=n/6*tau+tau/4;return [e.x+Math.cos(a)*9.2,e.z+Math.sin(a)*9.2,a];};
function eventCars(){
 for(const e of events)if(e.kind==='bilsalong')for(let n=0;n<6;n++){const [x,z,a]=showSpot(e,n),id='ev'+e.serial+':'+n;
  if(!wrecks.has(id))cars.push({id,parked:true,show:true,gem:n===0,x,z,y:n?.2:.42,tilt:0,yaw:Math.PI/2-a+e.age*(n%2?.22:-.22),speed:0,cab:false,hatch:n%2===1,color:showPaint[n]});}
}
const rightHand=h=>{const s=Math.sin(h.yaw),c=Math.cos(h.yaw);return [h.x+.2*c+.27*s,h.z-.2*s+.27*c];}; // where the right hand holds a pole
// ---- What the bird can fly into there, as boxes (see thingAt in props.js): x,z its middle, u and v half its width and depth, y0 to y1.
function eventThings(e){
 const make=(kind,x,z,w,d,y0,y1,yaw=0)=>{const [soft,cause,cloth]=thingKinds[kind];return {kind,x,z,s:Math.sin(yaw),c:Math.cos(yaw),w,d,y0,y1,sag:0,soft,cause,cloth:!!cloth,far:Math.hypot(w,d)};};
 if(e.kind==='parad'){const [x,y,z]=giantAt(e);return [make('puff',x,z,1.9,3.2,y-1.9,y+1.9,roadYaw(e))];}
 if(e.things)return e.things;const out=e.things=[],box=(...a)=>out.push(make(...a));
 if(e.kind==='konsert'){const z=e.z-13.6;
  box('stage',e.x,z,6.4,3.1,0,stageUp);box('stage',e.x,z,6.8,3.3,7.3,7.9);box('stage',e.x,z-2.9,4.6,.1,2.2,6.4);
  for(const s of [-1,1]){for(const v of [-2.9,2.9])box('truss',e.x+s*6.3,z+v,.2,.2,0,7.3);box('stage',e.x+s*7.6,z+2.2,.65,.6,0,5.6);}
  box('desk',e.x-5.1,e.z+8.2,1.3,.45,0,1.15);for(const s of [-1,1])for(const v of [-1.3,1.3])box('desk',e.x-5.1+s*1.8,e.z+8.4+v,.05,.05,0,2.7);box('desk',e.x-5.1,e.z+8.4,1.9,1.4,2.65,2.95);
 }else if(e.kind==='lopp'||e.kind==='bilsalong'){const [x,z,yaw,k]=portal(e),s=Math.sin(yaw),c=Math.cos(yaw);
  for(const u of [-5.5*k,5.5*k])box('portal',x+u*c,z-u*s,.55*k,.55*k,0,6.2*k,yaw);box('portal',x,z,5.9*k,.55*k,5*k,6.4*k,yaw);}
 return out;
}
// The blown-up arch: at the end of the race, or at the way in to the car show. k: how big.
const portal=e=>e.kind==='lopp'?[...onRoad(e,e.track,0),roadYaw(e),1]:[e.x,e.z+14.6,0,.78];
// ---- How it sounds. A small band of its own plays what is nearest: heard from a block or two away, duller the farther off it is.
const tunes={
 konsert:{bpm:126,loud:1,play(n,t,e){
  if(elapsed<(e.hush||0))return;const i=n%16,bar=(n>>4)%4,root=[45,41,48,43][bar],third=bar?4:3;
  if(i%4===0)thud(t,.9);if(i%8===4)hiss(t,1700,.14,.5,1.1);if(i%4===2)hiss(t,8000,.04,.16,1);if(i%2===0)pluck(t,root-12,.2,'sawtooth',.26);
  if([0,3,6,10,13].includes(i))for(const k of [0,third,7])pluck(t,root+12+k,.13,'square',.055);
  const m=[12,0,15,0,19,0,17,15,0,12,0,15,0,10,0,12][(i+(n>>6)%2*4)%16];if(m&&(n>>5)%2)pluck(t,57+m+(bar===1&&m===19?-2:0),.2,'sawtooth',.08);}},
 parad:{bpm:112,loud:1.2,play(n,t){
  const i=n%16,b=n>>2,tune=[65,69,72,72,74,72,69,0,67,70,74,74,72,70,67,0,65,69,72,77,76,74,72,0,70,69,67,64,65,0,65,0],root=[41,41,43,43,41,48,48,41][(n>>3)%8];
  if(i%8===0){thud(t,.9);pluck(t,root,.24,'triangle',.4);}if(i%8===4){pluck(t,root+7,.2,'triangle',.3);hiss(t,2300,.09,.4,.8);}if(i%2===0||i>12)hiss(t,3000,.045,.13,.8);
  if(n%2===0){const m=tune[(n>>1)%32];if(m){pluck(t,m+12,.24,'sawtooth',.085);pluck(t,m,.24,'square',.05);}}if(b%16===0&&i===0)hiss(t,6500,.7,.3,.6);}},
 demo:{bpm:104,loud:4.5,play(n,t){
  const i=(n>>1)%16;if(n%2===0&&[1,0,1,0,1,1,1,0,1,1,1,1,0,1,1,0][i]&&(n>>5)%3!==2)for(let k=0;k<3;k++)hiss(t+.016*Math.random(),1100+900*Math.random(),.06,.22,1.4);
  if(n%2===0&&(n>>5)%3===2&&[0,1,2,8,9,10].includes(i))for(let k=0;k<4;k++)pluck(t+.03*Math.random(),43+Math.floor(Math.random()*9)+(i%8===2?-3:0),.19,'sawtooth',.06);
  if(n%4===0)hiss(t,420+260*Math.random(),.45,.1,1.6);if(n%64===40)for(let k=0;k<5;k++)pluck(t+k*.05,101+k%2,.05,'square',.03);}},
 lopp:{bpm:150,loud:4.5,play(n,t){
  if(Math.random()<.55)hiss(t+.03*Math.random(),1200+1200*Math.random(),.05,.15,1.3);if(n%4===0)hiss(t,900+500*Math.random(),.5,.09,1.2);
  if(n%16<6&&(n>>4)%3===0){pluck(t,82,.09,'square',.035);pluck(t,89,.07,'square',.02);}}},
 bilsalong:{bpm:98,loud:2.2,play(n,t){
  const i=n%16,c=[[53,57,60,64],[50,53,57,60],[55,58,62,65],[48,52,55,58]][(n>>4)%4];if(i===0||i===6)for(const k of c)pluck(t,k,.5,'triangle',.07);if(i%8===0)pluck(t,c[0]-12,.4,'triangle',.22);if(i%4===2)hiss(t,7000,.03,.07,1);if(i===4||i===12)hiss(t,2400,.06,.1,1);}},
};
let party=null;
function pluck(t,note,len,type,gain){const o=sound.createOscillator(),g=sound.createGain();o.type=type;o.frequency.value=440*2**((note-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(party.into);o.start(t);o.stop(t+len+.02);}
function thud(t,gain){const o=sound.createOscillator(),g=sound.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.11);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(party.into);o.start(t);o.stop(t+.26);}
function hiss(t,freq,len,gain,q){const s=sound.createBufferSource(),f=sound.createBiquadFilter(),g=sound.createGain();s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);g.connect(party.into);s.start(t,Math.random()*1.5,len+.05);}
function eventSound(playing){ // every frame
 if(!master)return;let e=null,d=1e9;
 if(playing&&!muted)for(const q of events){const far=Math.hypot(q.x-bird.x,q.z-bird.z,bird.y*.8);if(!q.over&&!q.fled&&far<d){d=far;e=q;}}
 const loud=e?clamp(1-d/150,0,1)**1.5:0;
 if(!party){if(!loud)return;const into=sound.createBiquadFilter(),g=sound.createGain();into.type='lowpass';into.frequency.value=900;g.gain.value=0;into.connect(g);g.connect(master);party={into,g,of:0,at:0,n:0};}
 setParam(party.g.gain,loud&&.42*vol.stad*loud*tunes[e.kind].loud,.12);if(!loud){party.of=0;return;}setParam(party.into.frequency,500+8500*loud*loud,.15);
 const now=sound.currentTime,tune=tunes[e.kind],step=15/tune.bpm;if(party.of!==e.serial){party.of=e.serial;party.n=0;party.at=now+.05;}if(party.at<now-.2)party.at=now+.02;
 for(let k=0;k<6&&party.at<now+.15;k++){tune.play(party.n++,party.at,e);party.at+=step;}
}
// While something is on it has a small sign under the points (a clock that runs out, and how far along it is), and for its first seconds a signpost shows the way there.
function drawEventHud(){const live=events.filter(e=>!e.over);for(const n of [0,1])if(live[n])hudOf(live[n],n);else extra('fest'+n,'');}
function hudOf(e,row){
 e.whole??=e.left+e.age;extra('fest'+row,e.done?e.name+' klarad':clockSign(Math.ceil(clamp(e.left/e.whole,0,1)*24)/24)+e.name+' '+e.hits+' / '+e.goal);
 if(e.age>=12)return; // after that you have to remember where it was
 const v=cameraPoint([e.x,4,e.z]),far=Math.round(Math.hypot(e.x-bird.x,e.z-bird.z)/10)*10,m=v[2]>.6&&screen(v),seen=m&&m[0]>40&&m[0]<width-40&&m[1]>fromEdge()&&m[1]<height-60,u=Math.max(.9,ui.u);
 if(seen){ // on a post over the square itself
  if(far<30)return;const sp=plate(e.name+' '+far+' m',Math.round(16*u),'orange'),y=Math.max(m[1]-20*u,extraRows&&m[0]-sp.w/2<240*u&&ui.form!=='pc'?fromEdge()+(34*extraRows+(ui.form==='tall'?24:14))*u:0);ctx.beginPath();ctx.moveTo(m[0],y+sp.h/2);ctx.lineTo(m[0],m[1]+16*u);ctx.lineWidth=6*u;ctx.strokeStyle=signCol.natt;ctx.stroke();ctx.lineWidth=3*u;ctx.strokeStyle='#fff';ctx.stroke();stamp(sp,m[0],y);return;
 }
 // Otherwise a signpost at the edge it is behind, clear of the bird, the thumbs and the list of hits, and turned towards it.
 const l=Math.hypot(v[0],v[1])||1,dx=(v[2]<0?-1:1)*v[0]/l,dy=-(v[2]<0?-1:1)*v[1]/l,left=dx<0,f=ui.form,sp=signpost(e.name+' '+far+' m',Math.round((f==='pc'?21:16)*u),left);
 const y=height*(f==='tall'?.27:f==='wide'?(left?.48:.36):clamp(.46+dy*.3,left?.42:.24,.66))+row*sp.h*1.4;
 ctx.save();ctx.translate(left?Math.max(touchMode?safeEdge.l:0,24*u)+sp.w/2:width-Math.max(touchMode?safeEdge.r:0,24*u)-sp.w/2,y);ctx.rotate(clamp(Math.atan2(dy,Math.abs(dx)),-.38,.38)*(left?-1:1)+.025*Math.sin(elapsed*5));stamp(sp,0,0);ctx.restore();
}
// The arrow shaped sign on the 2D layer: it points to the left or the right, and is turned from there to where the thing is.
function signpost(str,px,left){
 const key='pil|'+str+'|'+px+'|'+left,sp=textCache.get(key);if(sp)return sp;
 ctx.font=signFont(px,740);const w=ctx.measureText(str).width+px*2.5,h=px*1.9,m=4;
 return sprite(key,w+2*m,h+2*m,g=>{
  const arrow=o=>{const X=x=>m+(left?w-x:x);g.beginPath();g.moveTo(X(o),m+o);g.lineTo(X(w-h*.42-o*.4),m+o);g.lineTo(X(w-o*1.3),m+h/2);g.lineTo(X(w-h*.42-o*.4),m+h-o);g.lineTo(X(o),m+h-o);g.closePath();};
  g.shadowColor='rgba(10,19,38,.5)';g.shadowBlur=3*ink;arrow(2);g.fillStyle=g.strokeStyle=signCol.orange;g.lineWidth=4;g.fill();g.stroke();g.shadowColor='transparent';
  arrow(px*.17);g.lineWidth=px*.085;g.strokeStyle=signCol.svart;g.stroke();g.font=signFont(px,740);g.fillStyle=signCol.svart;g.fillText(str,m+px*(left?1.35:.75),m+h/2+px*.355);
 },{w,h,m});
}
