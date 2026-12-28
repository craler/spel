'use strict';
// The flight. The player steers the DIRECTION of flight (left/right and up/down); the speed is never set by a button, it
// follows an energy budget: height turns into speed and back, air resistance takes a little, turning and braking take more,
// and only beating wings put anything in. Three layers, each a function of its own:
//   instincts  what the bird sees: the ground below and walls ahead (thirty looks a second for the walls)
//   flyStep    where it goes: the pilot turns the keys into a wanted bank and angle, the air decides how fast it gets there
//   pose       what the picture shows: nose, wings and tail, all taken from what the flight is doing
// Everything that decides how it feels is a number in this table.
// Angles in degrees, speeds in m/s, accelerations in m/s2 (the game's gravity is 16), rates per second.
const FLIGHT={
 // -- Speed
 cruise:14,        // what it settles at in level flight
 climbSpeed:11,    // what it settles at in a long climb, on full wing power
 slowest:4.5,      // braking hard: almost standing still in the air
 flap:13.5,        // the most the wings can push. More: climbs steeper and gets back up to speed quicker
 flapFrom:14,flapTo:20, // full push up to the first speed, none at all from the second: flapping never makes a fast bird faster
 // -- Air resistance above cruising speed: base + d1*over + d2*over^2. Lower: speed from a dive lasts longer
 drag:.45,d1:.045,d2:.0022,
 tuckDrag:.2,      // share of it that is left with the wings folded
 // -- Speed mode (Shift): the wings swept back, short hard strokes, and off it goes. Up and down still steer it
 rushSpeed:28,     // what it settles at, twice the cruising speed
 rushFlap:37,rushFade:6.6, // the push that takes it there (m/s2), and how it falls with speed: felt at once, at full speed after a good second, and in a hard turn it is not enough
 rushAngle:5,      // hands off it slopes down this much (degrees), and never all the way
 rushClimb:32,     // the steepest climb with Shift held
 rushOut:.13,      // afterwards: extra air resistance for a couple of seconds, for each m/s above cruising speed, or it would never slow down
 // -- Up and down
 diveAngle:54,     // arrow or stick straight down
 tuckAngle:70,     // Shift and down: wings folded, this steep
 climbAngle:44,    // steepest climb on wing power alone
 zoomAngle:78,zoomFrom:13,zoomTo:27, // with speed in hand it can point steeper: from the first speed, fully at the second
 pushRate:120,tuckRate:165,push:52, // how fast the path may bend down (deg/s), and the hardest push at high speed (m/s2)
 pullRate:118,pullSoft:54,   // letting go of a dive: the path bends back to level at most this fast, this hard
 climbRate:150,pullHard:88,  // the same when the player pulls up
 pullMax:104,      // the hardest pull there is, when the player pulls up close to the ground. Letting go gives no more than pullSoft: too late is too late
 skimPull:44,      // hands off, it starts to level out where the curve needs this pull
 settle:5.2,       // how the path eases into the angle asked for. Higher: stops the bend later and shorter
 snap:13.5,        // how quickly a bend starts. Higher: more direct, less weight
 waveDown:1.6,waveUp:2.6,hold:.12, // hands off: how steeply it sinks in a glide and rises when it beats (degrees), and how firmly it goes back to its height
 floor:2.6,        // hands off, level flight goes no lower than this: over the cars but not over the buses. Held down it flies into the street, and that is the end
 ceiling:82,
 // -- Turning. The bank is the one that such a turn needs at that speed, so the picture and the turn always agree
 turnRate:92,      // deg/s at cruising speed, full stick
 turnFade:.74,     // how much of it is lost with speed: 0 = same at all speeds, 1 = the same pull at all speeds, as in real life
 turnMost:150,     // at walking pace
 roll:8.2,         // how quickly it rolls into and out of a turn at cruising speed: this is most of what its weight feels like
 rollSlow:10,      // the same at walking pace
 rollFast:5.8,     // and at 36 m/s
 twist:.95,        // the most the wings can wring it over (radians of bank asked for at a time): from one side to the other takes longer
 lift:14,          // how quickly the lift builds up. Lower: sags more on the way into a turn
 liftMost:112,stall:6.2,liftSlow:14, // the most the wings can carry (m/s2, 16 is the bird itself), the speed at which gliding wings just carry it, and what beating adds
 turnCost:4.6,     // speed lost in a turn, m/s2 for a sideways pull of 1 g at up to 22 m/s, and with the square of the pull
 noseIn:22,noseInMost:24, // how far the nose turns in ahead of the path, and at most (degrees)
 pullCost:.022,    // speed lost per radian bent upwards, as a share of the speed
 // -- Walls. It is the player who has to look out. The bird only shies a little at the last moment, enough to turn a graze into a miss,
 // and turns a little harder when the player steers away late. 0 turns it off.
 wary:.85,         // seconds of flight it looks ahead
 waryBank:14,waryMost:26, // how much it leans by itself, while the wall is some way off and right in front of it
 waryTight:.25,    // how much harder it turns when the wall is close and the player steers
 // -- Brake (Q)
 brakeBase:15,brakeGrip:1.1,brakeMost:42, // slows it by base + grip for every m/s it flies, at most so much
 // -- Net
 netAngle:66,netRate:80, // hands off it drops like a stone: this steep, and tipping over this fast (deg/s), which is close to a free fall
 netHold:4.2,      // with the nose held up it sinks no faster than this (m/s), and not into the ground
 netSpeed:9,       // it is braked down to this, but a fall is faster
 // -- Picture
 tuckIn:9,tuckOut:16,sweep:.4,sweepFrom:17,sweepTo:34, // wings half folded at speed (stays under .5, which is what counts as a dive for the score)
 noseLead:.075,    // the nose points this many seconds ahead along the bend: it shows a turn of the path before the path has turned
 noseMost:15,
 bankShow:.07,     // the roll is drawn this much (radians, at 45 degrees) deeper than it is
 rushFrom:15,rushTo:38, // from no feeling of speed to the full one, see rushNow
 late:.42          // on the way down the aim ring turns red this many seconds before it is too late to let go. Pulling up hard still saves it a moment after that
};
const DEG=Math.PI/180, ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}, ease=(rate,dt)=>1-Math.exp(-rate*dt);
// What the flight keeps on the bird besides x, y, z, angle, bank, speed (the true airspeed) and vy: see reset() in game.js.
// lift: what the wings carry right now, m/s2. wring: how hard they twist the body over, -1..1. crab: how far the nose points to the right of the way it moves.
// level: the height it keeps with hands off (0: none), wave: how it rises and sinks around that.
// path: how steeply it flies, in radians, up is +. pull: how hard the wings carry, in g. vee: wings raised in a V, on a gentle way down.
const restFlight=()=>({path:0,pathRate:0,rollRate:0,nose:0,tuck:0,sweep:0,beatOn:0,lazy:.4,push:0,vySet:0,land:0,boost:0,spent:0,pull:1,vee:0,lift:gravity,wring:0,crab:0,crabRate:0,level:0,wave:0,shy:0,tight:0,eye:0,late:0});
// How fast it feels, 0..1: widens the view, drives the wind and draws the wind lines. Half at 26 m/s, full at 38, which a dive from 45 m gives.
function rushNow(){return Math.min(1,ramp(bird.speed,FLIGHT.rushFrom,FLIGHT.rushTo)+.3*(bird.boost||0)*ramp(bird.speed,15,24));}
// Which way the body points. It moves along bird.angle, and in a turn the two are not the same.
const noseYaw=b=>b.angle+(b.crab||0);
function forwardSpeed(){return bird.speed*Math.cos(bird.path||0);}

// ---- Instincts
// The highest thing to land on under the bird and up to `ahead` metres in front of it, that it is not already below: a roof or a treetop.
function groundUnder(b,ahead){
 let top=0;const s=Math.sin(b.angle),c=Math.cos(b.angle);
 for(let k=0;k<4;k++){const d=ahead*k/3,x=b.x+s*d,z=b.z+c*d,q=block(Math.floor(x/tile),Math.floor(z/tile));
  for(const [a,e,w,l,h] of q.blds)if(h<b.y-.3&&h>top&&x>a-.5&&x<a+w+.5&&z>e-.5&&z<e+l+.5)top=h;
  for(const [tx,tz,size,seed] of q.trees){const r=2.05*size+.9,d2=(x-tx)**2+(z-tz)**2;if(d2>=r*r)continue;
   const h=4.3*size*(.9+.25*seed)+Math.sqrt(r*r-d2)-.9;if(h<b.y-.3&&h>top)top=h;}
 }
 return top;
}
// b.shy: which way and how much it leans away from a wall, -1..1. b.tight: how close the wall is, 0..1, lets it turn harder.
function wallAhead(b,{steer,pitch,dive,net}){
 const was=b.shy,steering=Math.abs(steer);b.shy=b.tight=0;
 if(!FLIGHT.wary||net||dive)return;
 const flat=Math.max(.1,b.speed*Math.cos(b.path)),far=flat*FLIGHT.wary+2,free=a=>{ // how far it can fly in that direction
  const s=Math.sin(a),c=Math.cos(a);
  for(let q=1.5;q<far;q+=1.5){
   const x=b.x+s*q,z=b.z+c*q,y=b.y+b.vy*q/flat;if(y<1)break;
   if(solid(x,y,z,.7))return q;
   for(const [tx,tz,size,seed] of block(Math.floor(x/tile),Math.floor(z/tile)).trees)if(Math.hypot(x-tx,y-4.3*size*(.9+.25*seed),z-tz)<2.05*size+.6)return q;
  }
  return far;
 };
 const ahead=free(b.angle)/far;
 if(ahead>=1)return;
 if(steering>.4)b.tight=clamp((.8-ahead)/.45,0,1)*clamp((steering-.4)/.4,0,1);
 if(steering>=.5||pitch>=.5||b.brake>.2)return;
 const haste=mix(1.35,.3,clamp((ahead-.35)/.65,0,1)); // a wall far off gets a hint of bank, a close one all of it
 // The smallest bend that gets it clear, on the side it already leans to unless the other is much better: no dithering.
 const now=was?Math.sign(was):Math.abs(b.bank)>.1?Math.sign(b.bank):0;let best=0,cost=9;
 for(const side of [now||1,-(now||1)])for(const off of [.22,.45,.8,1.2,1.6]){
  const d=free(b.angle+side*off),price=off+(now&&side!==now?.7:0)+(d<far?2-1.5*d/far:0);
  if(price<cost){cost=price;best=side*Math.min(1,(d<far?1.3:.4+off)*haste);}
  if(d>=far)break;
 }
 b.shy=best;b.tight=clamp((.6-ahead)/.4,0,1);
}

// ---- The flight
// Move the bird dt seconds on. input: steer -1..1, pitch -1..1 (+ is climb), dive true/false, net true/false,
// lost 0..2 feathers, time in seconds. The caller keeps b.brake, 0..1 and eased.
function flyBird(b,dt,input){
 // Something outside changed the fall (a tomato, the hawk): take over the new direction. The nose follows a moment later.
 if(b.vy!==b.vySet){const was=b.path;b.path=Math.asin(clamp(b.vy/Math.max(b.speed,1),-.94,.94));b.pathRate=0;b.nose+=was-b.path;}
 if((b.eye-=dt)<=0){b.eye=.03;wallAhead(b,input);}
 const n=Math.max(1,Math.ceil(dt*119));const [,F,step]=flightTries[flightTry];for(let i=0;i<n;i++)step(b,dt/n,input,F);
 b.vy=b.vySet=b.speed*Math.sin(b.path);
}
function flyStep(b,dt,{steer,pitch,dive,net,lost,time},F){
 const g=gravity,v=b.speed,brake=b.brake||0,over=Math.max(0,v-F.cruise);
 // Shift: speed. The wings only fold all the way when it goes steeply down as well.
 b.boost+=((dive?1:0)-b.boost)*ease(dive?14:7,dt);if(dive)b.spent=1;else b.spent*=Math.exp(-dt*.3);
 const plunge=dive?Math.max(ramp(-pitch,.2,.7),ramp(-b.path,.42,.75)):0;b.tuck+=(plunge-b.tuck)*ease(plunge>b.tuck?F.tuckIn:F.tuckOut,dt);
 const open=1-b.tuck;
 // -- Left and right. The bird cannot turn: it can only lean, and then the lift of its wings, which points out of its back, pulls it round.
 // The stick asks for a turn, the turn needs a bank, and the wings have to twist the body over to it, against its own weight.
 const most=Math.min(F.turnMost,F.turnRate*Math.pow(F.cruise/Math.max(v,3),F.turnFade))*DEG*(1-.12*lost)*(1-.4*b.tuck)*(1+F.waryTight*b.tight);
 const shyBank=mix(F.waryBank,F.waryMost,b.tight)*DEG,shy=clamp(Math.atan(b.shy*Math.max(0,1-2*Math.abs(steer))*most*v/g),-shyBank,shyBank);
 const bankTo=clamp(Math.atan(steer*most*v/g)+shy,-1.32,1.32)+lost*(.16*Math.sin(time*4.7)+.1*Math.sin(time*11.3)),twist=clamp(bankTo-b.bank,-F.twist,F.twist);
 {const w=v<F.cruise?mix(F.rollSlow,F.roll,ramp(v,6,F.cruise)):mix(F.roll,F.rollFast,clamp(over/22,0,1)),x=-twist,e=Math.exp(-w*dt),k=(b.rollRate+w*x)*dt; // a critically damped spring, solved exactly
  b.bank+=twist+(x+k)*e;b.rollRate=(b.rollRate-w*k)*e;b.wring+=(clamp(twist*1.5-.12*b.rollRate,-1,1)-b.wring)*ease(22,dt);}
 // -- Up and down: the stick asks for an angle, the path bends there. How sharply it can bend depends on the speed.
 let to=(dive?(pitch<0?mix(-F.rushAngle,-F.tuckAngle,-pitch):mix(-F.rushAngle,F.rushClimb,pitch)):pitch<0?pitch*F.diveAngle:pitch*mix(F.climbAngle-5*lost,F.zoomAngle,ramp(v,F.zoomFrom,F.zoomTo)))*DEG;
 // Hands off it keeps its height the way a bird does: it sinks a little in every glide, and a few strokes take it up again.
 if(pitch===0&&!dive&&!net&&brake<.1&&!(b.stumble>0)&&!(b.daze>0)&&(b.level?Math.abs(b.y-b.level)<4:Math.abs(b.path)<.05)){
  b.level||=b.y;b.wave+=((b.beatOn?F.waveUp:-F.waveDown)*DEG*(1-ramp(over,3,10))*ramp(b.y-b.land,6,14)-b.wave)*ease(3.5,dt);to+=b.wave*(1-Math.abs(steer))*(1-.5*lost)+clamp((b.level-b.y)*F.hold,-.09+.035*lost,.09-.035*lost);
 }else b.level=b.wave=0;
 const up=pitch>0||net&&net<1,pull=up?F.pullHard:F.pullSoft,rate=(up?F.climbRate:F.pullRate)*DEG;
 let upMost=Math.min(rate,pull/v),least=-9,snap=F.snap;const pushed=pitch<-.15; // pushed: down because the player wants it down
 b.late=0;
 if(net){ // the wings are pinned and it falls, all the way to the ground if nobody does anything. Holding the nose up catches the fall.
  const room=b.y-(b.land=groundUnder(b,4)),falls=Math.max(0,-v*Math.sin(b.path)),t=b.snare;
  if(net<1)to=-Math.asin(clamp(Math.min(F.netHold,1.4*Math.max(0,room-F.floor))/Math.max(v,6),0,.9));
  else{to=-F.netAngle*DEG;b.late=clamp((falls*t+.4*g*t*t+2-room)/3,0,1);} // the ring is red when it will not get out of the net in time
 }else{
  // The ground below, felt a little softly so that a roof edge does not jerk the bird.
  const reach=v*v/Math.min(F.skimPull,v*2.2),down=Math.sin(Math.max(0,-b.path));
  const land=b.y>F.floor?groundUnder(b,Math.max(v*.18,Math.min(34,reach*down+1))):0;
  b.land+=(land-b.land)*ease(land>b.land?14:5,dt);
  const left=b.y-F.floor-b.land;
  if(!pushed&&b.y<F.ceiling*.95){ // Hands off, or pulling up: the bird wants to stay clear of the ground. left is the height left above the lowest it goes.
   if(left<=0)to=Math.max(to,Math.min(-left*.12,2.6/v*Math.min(1,-left))); // a little too low: it is lifted back up, gently
   else to=Math.max(to,-Math.acos(clamp(1-left/reach,-1,1)));
   if(b.path<0&&pitch>0){ // pulling up: the pull it takes to level out in the height that is left
    const need=v*v*(1-Math.cos(b.path))/Math.max(left,.25);
    if(need>pull*.85){least=Math.min(F.pullMax,need*1.12)/v*ramp(-b.path,.01,.12);upMost=Math.max(upMost,least);snap*=1.4;}
   }
  }
  // b.late warns, 0..1: the ring says pull up. Letting go is enough while it is new, after that only pulling up hard is.
  if(b.path<-.08&&pitch<=0){
   const curve=v*v*(1-Math.cos(b.path)),room=b.y-b.land-.6;
   b.late=pushed?clamp(1-(room-.4-curve/F.pullSoft-v*down*.19)/(v*down*F.late),0,1):clamp(1-(room-curve/F.pullSoft)/(v*down*.23),0,1);
  }
  if(to>0)to=Math.min(to,Math.acos(clamp(1-Math.max(0,F.ceiling-b.y)*46/(v*v),0,1)));
  to+=lost*.036*Math.sin(time*6.1);
 }
 const downMost=Math.min((net?F.netRate:dive?F.tuckRate:F.pushRate)*DEG,F.push/v+.4),asked=Math.max(least,clamp((to-b.path)*F.settle,-downMost,upMost));
 b.pathRate+=((asked>0?asked*open:asked)-b.pathRate)*ease(snap,dt); // folded wings cannot pull
 // -- The lift. It has to carry the bird, bend the path up or down and, leaning, still do both: the steeper the bank, the more of it is needed.
 // It takes a moment to build up, so rolling into a hard turn the bird sags before it bites. Slow wings give little, and strength sets the upper limit.
 const cosP=Math.max(.2,Math.cos(b.path)),cosB=Math.max(.24,Math.cos(b.bank)),upward=v*b.pathRate+g*cosP;
 const can=Math.min(F.liftMost,F.liftSlow+g*(v/F.stall)**2),need=clamp(Math.max(upward,.35*g*cosP)/cosB,0,can);
 b.lift+=(need-b.lift)*ease(F.lift,dt);
 const sag=upward>.35*g&&need>b.lift?(Math.max(b.lift/need,.5)-1)*Math.min(1,2.4*(1-cosB))*upward/v:0; // (what is missing goes off the bend of the path)
 b.turn=clamp(b.lift*Math.sin(b.bank)/(Math.max(v,3)*cosP),-3.4,3.4);
 const side=b.turn*v*cosP/g; // the sideways pull, in g
 const was=b.path;b.path=clamp(b.path+(b.pathRate+(least>-9?0:sag))*dt,-1.45,1.45);
 // -- The nose turns to where the bird wants to go before its weight lets it go there, and points straight again while it still slides on.
 {const x=clamp((clamp(steer*most,-3,3)-b.turn)*F.noseIn/100+.05*side,-F.noseInMost*DEG,F.noseInMost*DEG)*open*(1-brake)*(net?0:1),w=9;b.crabRate+=((x-b.crab)*w*w-1.7*w*b.crabRate)*dt;b.crab+=b.crabRate*dt;}
 // -- The energy budget. Height and speed turn into each other for nothing. Everything else costs.
 const fall=-g*Math.sin((was+b.path)/2),fast=dive&&!net&&brake<.1,diving=pushed&&!net&&brake<.1;
 let air=(F.drag+F.d1*over+F.d2*over*over)*mix(1,F.tuckDrag,b.tuck);
 if(diving&&b.path<=0&&v<30)air=Math.min(air,Math.max(0,fall)); // tipping over never costs speed
 if(!dive&&!pushed)air+=F.rushOut*over*b.spent; // out of speed mode
 const carving=F.turnCost*Math.min(side*side,9)*ramp(v,8,14)*(22/Math.max(v,22))**2; // the price of the lift that a hard turn takes: with the square of the lift, and less in fast air
 const drag=air+carving+F.pullCost*Math.max(0,b.pathRate)*v
  +Math.min(F.brakeMost,brake*(F.brakeBase*ramp(v,F.slowest,F.slowest+2.5)+F.brakeGrip*Math.max(0,v-F.slowest)))+(net?1.6*Math.max(0,v-F.netSpeed):0);
 // The wings give what it takes to hold the speed aimed for, as far as they can, and the faster it goes the less they can. In level flight they do it in bursts:
 // glide until a little speed is lost, beat until it is back. A turn keeps them busy.
 const goal=mix(F.cruise,F.climbSpeed,clamp(pitch,0,1)),beat=F.flap*(1-.08*lost)*(1-ramp(v,F.flapFrom,F.flapTo))*open;
 let push=diving||net?0:clamp((goal-v)*3+drag-fall,0,beat)*(1-brake);
 if(!diving&&!net&&pitch<=.05&&Math.abs(b.path)<.16){
  if(v<F.cruise-b.lazy||carving>1.5&&v<F.cruise+1)b.beatOn=1;else if(v>F.cruise+.12&&b.beatOn){b.beatOn=0;b.lazy=.45+.65*Math.random();}
  push=b.beatOn?clamp((F.cruise+.5-v)*1.6+drag-fall,0,beat)*(1-brake):0;
 }else if(!diving)b.beatOn=1;
 if(fast)push=clamp((F.rushSpeed-v)*5+drag-fall,0,F.rushFlap*Math.exp(-over/F.rushFade))*(1-.08*lost)*open;
 b.push=push;b.speed=clamp(v+(fall-drag+push)*dt,F.slowest*.8,70);
 // -- Move, along the middle of the step.
 b.angle+=b.turn*dt;
 const mid=(was+b.path)/2,sp=(v+b.speed)/2,flat=sp*Math.cos(mid)*dt,a=b.angle-b.turn*dt/2;
 b.x+=Math.sin(a)*flat;b.z+=Math.cos(a)*flat;b.y+=sp*Math.sin(mid)*dt;
 pose(b,dt,{pitch,dive,net,diving,asked,to},F);
}

// ---- What the picture shows
function pose(b,dt,{pitch,dive,net,diving,asked,to},F){
 const g=gravity,v=b.speed,brake=b.brake||0;
 // Wings: beating when they push, half folded at speed, opened wide and bent upwards when they have to carry more than the bird.
 b.pull+=(Math.hypot(v*b.pathRate+g*Math.cos(b.path),v*b.turn*Math.cos(b.path))/g-b.pull)*ease(20,dt);
 const load=clamp((b.pull-1.1)/1.1,0,1),fast=ramp(v,F.sweepFrom,F.sweepTo);
 const sweep=Math.max(F.sweep*fast,.42*b.boost)*(1-load)+(pitch<0&&!dive?.3*-pitch*(1-fast)*(1-load):0);
 b.sweep+=(sweep*(1-brake)-b.sweep)*ease(load>.5?14:7,dt);b.fold=Math.max(b.tuck,b.sweep);
 b.vee+=(ramp(-b.path,.05,.16)*(1-ramp(-to,.45,.75))*(1-ramp(v,20,27))*(1-b.tuck)*(1-brake)-b.vee)*ease(5.5,dt);
 const effort=Math.max(brake*.95,b.boost>.3&&!net?1-b.tuck:net||diving?0:b.push>.05?.5+.5*Math.min(1,b.push/F.flap*1.15):.08);
 b.effort+=(effort-b.effort)*ease(effort>b.effort?11:5,dt);
 b.climb=clamp(b.path/.8,0,1)*(pitch>0?1:.4);b.steep=dive?0:clamp(-b.path/.94,0,1);b.flare=load;
 // Nose: along the path, leading into every bend from the moment it is asked for, higher the slower it flies, reared up on the brake.
 const lead=mix(b.pathRate,asked,.4)*F.noseLead,most=F.noseMost*DEG;
 const nose=clamp(lead,-most,most)*(1+.35*brake)+(1.5+11*(1-ramp(v,6,14))*(1-.8*brake))*DEG*(1-b.tuck)*(diving?0:1);
 b.nose+=(nose-b.nose)*ease(22,dt);
 b.vp=b.path+b.nose;if(brake>0)b.vp=Math.min(b.vp+brake*.95,Math.max(b.vp,1.3));
 b.vb=b.bank+F.bankShow*Math.sin(2*b.bank);
}
