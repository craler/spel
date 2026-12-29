'use strict';
// Chili: one red chili at a time turns up somewhere ahead, now here and now there, and waits there for a while. Eating it sets the stomach on fire:
// for ten seconds or more the bird sprays without pause and without running dry, and flies like a rocket on it. It comes in squeezes that nobody
// can hold back (gush, 0..1): the harder one is, the deeper the rump is pressed down, the thicker the jet, the wider the ring and the faster it goes.
const chiliTime=10,chiliStay=38,chiliReach=3.4; // seconds it burns, seconds it waits for the bird, and how near is near enough (m)
let chili=null,chiliNext=0,chiliUntil=-1,chiliFor=chiliTime,chiliWas='',splashHot=false,growlAt=0;
const chiliOn=()=>elapsed<chiliUntil,between=(a,b)=>a+(b-a)*Math.random();
// Where it can be. often: how likely, time: how long it burns (the harder it is to get, the longer), say: what the player is told.
// find: a place of that kind near x,z as [x,y,z,the car it rides on], or nothing.
const chiliSpots={
 tak:{often:3,time:10,say:'CHILI PÅ ETT TAK',find(x,z){ // over any roof in the block, the lower ones too
  const l=block(Math.floor(x/tile),Math.floor(z/tile)).blds.filter(o=>o[5]!==-1&&o[4]>5&&o[4]<48),o=l[Math.floor(Math.random()*l.length)];if(!o)return null;
  const cx=o[0]+o[2]*between(.25,.75),cz=o[1]+o[3]*between(.25,.75);return [cx,roofTop(o,cx,cz)+between(2.6,4.6),cz];}},
 gata:{often:2.6,time:12,say:'CHILI NERE PÅ GATAN',find(x,z){ // low between the houses
  if(Math.random()<.5)x=Math.round(x/tile)*tile+between(-1.5,1.5);else z=Math.round(z/tile)*tile+between(-1.5,1.5);
  return overWater(x,z)||deckAt(x,z)!==null?null:[x,between(2.4,5.5),z];}},
 bil:{often:2,time:14,say:'CHILI PÅ RYMMEN',find(){ // over the roof of a car that drives on with it
  const l=cars.filter(c=>c.speed>1&&!c.spot&&Math.hypot(c.x-bird.x,c.z-bird.z)>60),c=l[Math.floor(Math.random()*l.length)];return c?[c.x,overCar(c),c.z,c.id]:null;}},
 bro:{often:2.6,time:14,say:'CHILI UNDER BRON',find(x,z){ // over the water, under a bridge
  const near=(v,to)=>v+CITY*tile*Math.round((to-v)/(CITY*tile));let best=null,least=130;
  for(const b of bridges){const u=b.long*(b.kind===3?.38:.5),e=b.east,px=near(e?b.col*tile+8+u:b.line*tile,x),pz=near(e?b.line*tile:b.row*tile+8+u,z),far=Math.hypot(px-x,pz-z);if(far<least){least=far;best=[px,mix(WATER,underDeck(b,u),.52),pz];}}
  return best;}},
 himmel:{often:1.2,time:12,say:'CHILI UPPE I SKYN',find:(x,z)=>[x,between(42,62),z]}};
const overCar=c=>(c.y||0)+(c.bus?3:1.5)+2.1;
// The next one: first which kind, never the same twice running, then a few guesses ahead of the bird for where. One that is behind a house from here is best, so that nobody
// sees it turn up; else the one furthest off.
function placeChili(){
 const kinds=Object.keys(chiliSpots).filter(k=>k!==chiliWas),all=kinds.reduce((n,k)=>n+chiliSpots[k].often,0);let best=null,kind;
 for(let n=0;n<24;n++){
  if(n%8===0){if(best)break;let r=Math.random()*all;kind=kinds.find(k=>(r-=chiliSpots[k].often)<0)||kinds[0];}
  const a=bird.angle+(Math.random()+Math.random()-1)*1.8,far=between(90,190);
  const at=chiliSpots[kind].find(bird.x+Math.sin(a)*far,bird.z+Math.cos(a)*far);if(!at)continue;
  const [x,y,z,car]=at,off=Math.hypot(x-bird.x,z-bird.z);if(off<(car?60:80)||off>230||kind!=='bro'&&solid(x,y,z,1.4)||!car&&thingAt(x,y,z,1.2))continue;
  if([-1,0,1].some(i=>[-1,0,1].some(j=>treesOf(block(Math.floor(x/tile)+i,Math.floor(z/tile)+j)).some(([tx,tz,s])=>Math.hypot(x-tx,y-4.3*s,z-tz)<2.1*s+1.5))))continue;
  let hidden=false;for(let k=1;k<24&&!hidden;k++){const f=k/24;hidden=solid(mix(bird.x,x,f),mix(bird.y,y,f),mix(bird.z,z,f));}
  if(!best||hidden||off>best.off)best={x,y,z,car,kind,off,time:chiliSpots[kind].time,born:elapsed,left:chiliStay};if(hidden)break;
 }
 if(!best)return false;
 chili=best;chiliWas=best.kind;feedLine(chiliSpots[best.kind].say);tone(660,990,.09,'triangle',.05);tone(990,1480,.12,'triangle',.045,.09);return true;
}
// Once a step. The clock of the one that waits stands still while the bird is close to it, so that it is never taken away in front of its beak.
function updateChili(dt){
 const c=chili;
 if(!c){if(!chiliOn()&&elapsed>=chiliNext&&!placeChili())chiliNext=elapsed+.6;return;}
 if(c.car){const q=cars.find(q=>q.id===c.car);if(q){c.x=q.x;c.z=q.z;c.y=overCar(q);}else c.car=null;} // (the car is gone: it stays hanging where it was)
 const far=Math.hypot(c.x-bird.x,c.z-bird.z);if(far>50||c.left<1.2)c.left-=dt;
 if(c.left<=0||far>330){chili=null;chiliNext=elapsed+between(8,20);}
 else if(Math.hypot(far,c.y-bird.y)<chiliReach)eatChili(c);
}
const chiliSize=c=>clamp((elapsed-c.born)/.8,0,1)*clamp(c.left/1.2,0,1); // it swells into place, and shrinks away
// Every hit brings the next one a little nearer: whoever hits a lot gets to fly on chili more often.
const hurryChili=()=>{if(!chiliOn())chiliNext-=.8;};
function resetChili(){chili=null;chiliUntil=-1;chiliFor=chiliTime;chiliWas='';growlAt=0;chiliNext=between(9,20);}
function eatChili(c){
 chili=null;chiliFor=c.time||chiliTime;chiliUntil=elapsed+chiliFor;chiliNext=chiliUntil+between(24,52);run.chilis++;stats.chilis=(stats.chilis||0)+1;saveStats();tank=1;emptyTank=false;refillWait=0;
 banner(chiliFor>12?'STARK CHILI':'CHILI',chiliFor+' sekunders raketdrift. Håll i dig','fest',2.8,'chili');feedLine('CHILI');
 chiliBite();shake=Math.max(shake,.5);checkFeats();
 bird.blast=0;bird.gushTo=.1;bird.gushNext=elapsed+.45; // (a moment to understand what is about to happen)
}
// One squeeze after another, of different strength and length, with a short breath in between. The last one takes all that is left.
function squeeze(b,dt,hot){
 const left=chiliUntil-elapsed;
 if(hot&&(elapsed>b.gushNext||left<.9&&b.gushTo<1)){
  b.blast=left<.9||!b.blast?1:0;
  if(b.blast){b.gushTo=left<.9?1:.68+.3*Math.random();b.gushNext=elapsed+.55+.8*Math.random();b.spurt=1;gushBlast(b.gushTo);shake=Math.max(shake,.2+.25*b.gushTo);}
  else{b.gushTo=.12+.2*Math.random();b.gushNext=elapsed+.22+.35*Math.random();}
 }
 b.squirm=mix(b.squirm,+hot,1-Math.exp(-dt*(hot?8:3)));b.gush=mix(b.gush,hot?b.gushTo:0,1-Math.exp(-dt*(hot&&b.gushTo>b.gush?15:6)));
}
// The rump as the chili bends and shakes it. squirm is 0 normally and 1 in full cramp. Gives how far down it is swung (radians),
// how far to the side it is and how far up: it wags about while it presses, and trembles all the time.
const rumpDown=b=>(b.squirm||0)*(.5+.55*(b.gush||0)),rumpAt=[0,0,0];
function rumpNow(b){
 const q=b.squirm||0,g=b.gush||0,t=elapsed;
 rumpAt[0]=rumpDown(b)+q*(.06+.05*g)*(Math.sin(t*33)+.6*Math.sin(t*51));rumpAt[1]=q*((.012+.01*g)*Math.sin(t*47)+.03*g*Math.sin(t*13));rumpAt[2]=q*.01*Math.sin(t*41+1);return rumpAt;
}
// A point of the bird's own shape (see birdPoint) behind the wings, swung down round a hinge at the hips, more the further back it lies.
function rumpBend(p){
 const w=clamp((-.06-p[2])/.34,0,1);if(!bird.squirm||!w)return p;
 const [down,side,lift]=rumpNow(bird),a=down*w*w,dy=p[1]-.06,dz=p[2]+.06,ca=Math.cos(a),sa=Math.sin(a);
 return [p[0]+w*side,.06+dy*ca+dz*sa+w*lift,-.06+dz*ca-dy*sa];
}
