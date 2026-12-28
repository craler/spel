'use strict';
// The flight. The player steers the DIRECTION of flight (left/right and up/down); the speed is never set by a button, it
// follows an energy budget: height turns into speed and back, air resistance takes a little, turning and braking take more,
// and only beating wings put anything in. Nothing helps the player away from the ground or from houses. Two layers, each a function of its own:
//   flyStep    where it goes: the pilot turns the keys into a wanted bank and angle, the air decides how fast it gets there
//   pose       what the picture shows: nose, wings and tail, all taken from what the flight is doing
// Everything that decides how it feels is a number in this table.
// Angles in degrees, speeds in m/s, accelerations in m/s2 (the game's gravity is 16), rates per second.
const FLIGHT={
 // -- Speed
 cruise:17.5,      // what it settles at in level flight
 climbSpeed:13.8,  // what it settles at in a long climb, on full wing power
 slowest:4.5,      // braking hard: almost standing still in the air
 flap:15.5,        // the most the wings can push. More: climbs steeper and gets back up to speed quicker
 flapFrom:17.5,flapTo:25, // full push up to the first speed, none at all from the second: flapping never makes a fast bird faster
 // -- Air resistance above cruising speed: base + d1*over + d2*over^2. Lower: speed from a dive lasts longer
 drag:.45,d1:.045,d2:.0022,
 tuckDrag:.2,      // share of it that is left with the wings folded
 // -- Shift folds the wings, and the first moment of it is a small jolt that is seen and heard: after kickTime it is over, and it takes kickRest before there is a whole one in it again (s)
 kickTime:.17,kickRest:2.8,
 foldPush:44,foldFrom:28,foldTo:42, // that jolt is a last hard stroke on the way in: it pushes this hard (m/s2), all of it up to the first speed and nothing from the second
 // -- And letting go of Shift is a sling: the wings snap open and throw it on out of the dive, the longer and faster it fell the more
 slingFull:.75,slingFrom:24,slingTo:42, // so long shut (s), going from the first speed to the second, loads it fully
 slingTime:.85,slingPush:14,slingDrag:.7, // it lasts about so long (s), pushes this hard at first (m/s2) and takes away so much of what the air and the pull out of the dive cost. Along the ground only: it does not throw the bird up into the sky
 // -- On chili: what comes out behind pushes it on, in thrusts (gush, see squeeze in game.js)
 gushFrom:17.5,gushTop:13.5,gushPush:32,gushUp:.4, // the speed it goes towards, how much more of it at full pressure, the hardest push (m/s2), and how much of that extra speed is left on a steep way up
 gushDrag:9,       // between two thrusts it is all cramp, and loses speed (m/s2)
 rushOut:.16,      // afterwards: extra air resistance for a couple of seconds, for each m/s above cruising speed, or it would never slow down
 // -- Speed comes from height. Shut wings carry nothing, so the bird is a thrown stone: gravity bends its way down, the air holds it back a little, and that is all there is.
 heavier:.95,    // but it falls so much faster than everything else does in here, or a dive between houses is over before it feels like one
 steerDown:.23,    // and gains so much more on the way down with the stick held down, wings open or shut
 shutTop:92,       // the speed at which the air holds a shut bird up: so fast can it fall at the very most (m/s)
 shutPress:9,      // stick down: how hard the tail and what shows of the wings can press it down as well (m/s2). Stick up does nothing: as long as Shift is held it dives
 shutTip:42,       // pressed on the way up or in level flight at speed, the tail throws it over: so much harder it bends down (m/s2), until it points down
 openDive:.55,openFrom:30.5, // nose down with the wings open: from this speed the air takes so much more (m/s2 for each m/s), so shut wings are what makes speed
 // -- Up and down
 diveAngle:54,     // arrow or stick straight down
 climbAngle:44,    // steepest climb on wing power alone
 zoomAngle:68,zoomFrom:16.5,zoomTo:31, // with speed in hand it can point steeper: from the first speed, fully at the second
 upBend:.42,       // out of a dive it is pulled level at once, but from there and up into a climb the path bends only so much as quickly at speed: it leans back into it
 upHeavy:1.1,upFrom:19,upTo:34, // and what a dive gave, a climb takes back: so many times more its own weight on the way up, from the first speed, all of it at the second. A climb at cruising speed is as it was
 pushRate:120,tuckRate:165,push:52, // how fast the path may bend down (deg/s), and the hardest push at high speed (m/s2)
 // Out of a dive the wings are thrown open. Fast air carries more, so the faster it goes the harder they pull: from the first of each pair up to 18 m/s to the second at 65.
 pullRate:190,pullSoft:[62,240], // letting go: the path bends back to level at most this fast (deg/s), this hard (m/s2)
 climbRate:210,pullHard:[88,275], // the same when the player pulls up
 snapOpen:20,      // how quickly that bend starts
 settle:5.2,       // how the path eases into the angle asked for. Higher: stops the bend later and shorter
 snap:13.5,        // how quickly a bend starts. Higher: more direct, less weight
 waveDown:1.6,waveUp:2.6,hold:.12, // hands off: how steeply it sinks in a glide and rises when it beats (degrees), and how firmly it goes back to its height
 ceiling:82,
 // -- Turning. The bank is the one that such a turn needs at that speed, so the picture and the turn always agree
 turnRate:98,      // deg/s at cruising speed, full stick
 turnFade:.74,      // how much of it is lost with speed: 0 = same at all speeds, 1 = the same pull at all speeds, as in real life
 turnMost:150,     // at walking pace
 turnGrip:[20,32], // from the first speed, fully at the second, the wings pull as hard from the start as the whole turn takes: it turns as much as it leans, instead of leaning over first and turning afterwards.
                   // There is one pull of the wings for all of it: when it is busy bending the path up it needs less of a lean for the same turn, so the two add up to one arc and do not fight
 turnShare:.3,     // how much of that lean it saves (1: all of it)
 turnWhip:1.04,    // and never does it come round more than so many times quicker than steering alone
 diveTurn:.25,openTurn:.75,shutTurn:1.25,shutLean:.1, // on the way down it can turn so much more; and there the wings carry little, shut ones next to nothing, but when it steers they open a crack: so much lift more (g) to pull it round. Shut wings ask for so much less of a turn
 roll:8.2,         // how quickly it rolls into and out of a turn at cruising speed: this is most of what its weight feels like
 rollSlow:10,      // the same at walking pace
 rollFast:5.8,     // and at 36 m/s
 twist:.95,        // the most the wings can wring it over (radians of bank asked for at a time): from one side to the other takes longer
 lift:14,          // how quickly the lift builds up. Lower: sags more on the way into a turn
 liftMost:290,stall:6.2,liftSlow:14, // the most the wings can carry (m/s2, 16 is the bird itself), the speed at which gliding wings just carry it, and what beating adds
 turnCost:3.7,turnEase:1, // speed lost in a turn, m/s2 for a sideways pull of 1 g at up to 22 m/s, and with the square of the pull. Above that it is divided by the speed to the power of turnEase: a long arc at speed is paid for, and gets tighter as it slows down
 noseIn:22,noseInMost:24, // how far the nose turns in ahead of the path, and at most (degrees)
 pullCost:[.022,.125], // speed lost per radian bent upwards, as a share of the speed: at 18 m/s and at 65, where the open wings and tail brake as well
 // -- Brake (Q)
 brakeBase:15,brakeGrip:1.1,brakeMost:42, // slows it by base + grip for every m/s it flies, at most so much
 brakeCalm:.4,     // how hard the wings work once there is next to no speed left to take off: just enough to hang there. With speed in hand they work up to all they can
 // -- Net
 netAngle:72,netRate:125, // hands off it drops like a stone: this steep, and tipping over this fast (deg/s)
 netHeavy:1.4,    // the lead in the corners pulls: so many times its own weight
 netHold:6.4,      // with the nose held up it sinks no faster than this (m/s); nothing stops it at the ground
 netBig:8.6,       // the same in the big net of a tank
 netLimp:2.6,      // when the net has fallen off the wings are lame and only get their strength back after so many seconds:
 netWeak:.8,       // so much of the climb is gone at first
 netSpeed:9,       // it is braked down to this, but a fall is faster
 // -- Picture
 tuckIn:9,tuckOut:24,sweep:.4,sweepFrom:21,sweepTo:40, // wings half folded at speed (stays under .5, which is what counts as a dive for the score)
 noseLead:.075,    // the nose points this many seconds ahead along the bend: it shows a turn of the path before the path has turned
 noseMost:15,
 bankShow:.07,     // the roll is drawn this much (radians, at 45 degrees) deeper than it is
 quick:28,         // so fast is fast: hits count double
 rushFrom:20,rushTo:45, // from no feeling of speed to the full one, see rushNow
 late:.42          // on the way down the aim ring turns red this many seconds before it is too late to let go. Pulling up hard still saves it a moment after that
};
const DEG=Math.PI/180, ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}, ease=(rate,dt)=>1-Math.exp(-rate*dt);
// What the flight keeps on the bird besides x, y, z, angle, bank, speed (the true airspeed) and vy: see reset() in game.js.
// lift: what the wings carry right now, m/s2. wring: how hard they twist the body over, -1..1. crab: how far the nose points to the right of the way it moves.
// level: the height it keeps with hands off (0: none), wave: how it rises and sinks around that.
// fresh: how much of a jolt it has in it, kick: how much of one it is giving. load: how much of a sling a dive on shut wings has loaded, sling: how much of one is throwing it on now. work: how hard the wings beat on the brake, 0..1.
// path: how steeply it flies, in radians, up is +. pull: how hard the wings carry, in g. vee: wings raised in a V, on a gentle way down.
const restFlight=()=>({path:0,pathRate:0,rollRate:0,nose:0,tuck:0,sweep:0,beatOn:0,lazy:.4,push:0,vySet:0,land:0,spent:0,fresh:1,kick:0,load:0,sling:0,work:0,pull:1,vee:0,lift:gravity,warm:0,rise:0,wring:0,crab:0,crabRate:0,level:0,wave:0,late:0,limp:0});
// How fast it feels, 0..1: widens the view, drives the wind and lights up the air (wind.js). Half at 32 m/s, full at 45, which a dive from 45 m gives. The kick is felt more than its speed is worth.
function rushNow(){return Math.min(1,ramp(bird.speed,FLIGHT.rushFrom,FLIGHT.rushTo)+.28*(bird.kick||0)+.3*(bird.sling||0));}
// How hard the wings can bend the path up at v m/s, m/s2: carries is pullSoft or pullHard.
const airGrip=v=>clamp((v-18)/47,0,1), bends=(carries,v)=>mix(carries[0],carries[1],airGrip(v));
// Which way the body points. It moves along bird.angle, and in a turn the two are not the same.
const noseYaw=b=>b.angle+(b.crab||0);
function forwardSpeed(){return bird.speed*Math.cos(bird.path||0);}

// The highest thing to land on under the bird and up to `ahead` metres in front of it, that it is not already below: a roof, a treetop, a bridge, the street or the water.
function groundUnder(b,ahead){
 let top=-9;const s=Math.sin(b.angle),c=Math.cos(b.angle);
 for(let k=0;k<4;k++){const d=ahead*k/3,x=b.x+s*d,z=b.z+c*d,q=block(Math.floor(x/tile),Math.floor(z/tile));
  const low=groundAt(x,z,b.y);if(low>top)top=low;
  for(const o of q.blds){const [a,e,w,l]=o;if(x>a-.5&&x<a+w+.5&&z>e-.5&&z<e+l+.5){const h=roofTop(o,x,z);if(h<b.y-.3&&h>top)top=h;}}
  for(const [a,e,w,l,,h] of q.air)if(h<b.y-.3&&h>top&&x>a-.5&&x<a+w+.5&&z>e-.5&&z<e+l+.5)top=h;
  for(const [tx,tz,size,seed] of treesOf(q)){const r=2.05*size+.9,d2=(x-tx)**2+(z-tz)**2;if(d2>=r*r)continue;
   const h=4.3*size*(.9+.25*seed)+Math.sqrt(r*r-d2)-.9;if(h<b.y-.3&&h>top)top=h;}
 }
 return top;
}

// ---- The flight
// Move the bird dt seconds on. input: steer -1..1, pitch -1..1 (+ is climb), dive true/false, net true/false,
// lost 0..2 feathers, time in seconds. The caller keeps b.brake, 0..1 and eased.
function flyBird(b,dt,input){
 // Something outside changed the fall (a tomato, the hawk): take over the new direction. The nose follows a moment later.
 if(b.vy!==b.vySet){const was=b.path;b.path=Math.asin(clamp(b.vy/Math.max(b.speed,1),-.94,.94));b.pathRate=0;b.nose+=was-b.path;}
 const n=Math.max(1,Math.ceil(dt*119));for(let i=0;i<n;i++)flyStep(b,dt/n,input,FLIGHT);
 b.vy=b.vySet=b.speed*Math.sin(b.path);
}
function flyStep(b,dt,{steer,pitch,dive,net,lost,time},F){
 if(dive)pitch=Math.min(pitch,0); // Shift is a dive, whatever else is held
 const g=gravity,v=b.speed,brake=b.brake||0,over=Math.max(0,v-F.cruise);
 // Shift shuts the wings, and nothing pushes it then. Letting go opens them again.
 if(b.squirm>.3)b.spent=1;else b.spent*=Math.exp(-dt*.3);
 const run=dive&&!net&&brake<.1;b.kick+=((run?b.fresh:0)-b.kick)*ease(30,dt);b.fresh=run?b.fresh*Math.exp(-dt/F.kickTime):Math.min(1,b.fresh+dt/F.kickRest);
 const plunge=+!!dive;b.tuck+=(plunge-b.tuck)*ease(plunge>b.tuck?F.tuckIn:F.tuckOut,dt);
 const open=1-b.tuck;
 if(run)b.load=Math.min(1,b.load+dt/F.slingFull*b.tuck*ramp(v,F.slingFrom,F.slingTo));else if(b.load){if(!net&&brake<.1&&b.load>.2)b.sling=Math.max(b.sling,b.load);b.load=0;}
 b.sling=net||brake>.1||dive?0:b.sling*Math.exp(-dt/F.slingTime);if(b.sling<.02)b.sling=0;
 // -- Left and right. The bird cannot turn: it can only lean, and then the lift of its wings, which points out of its back, pulls it round.
 // The stick asks for a turn, the turn needs a bank, and the wings have to twist the body over to it, against its own weight.
 const most=Math.min(F.turnMost,F.turnRate*Math.pow(F.cruise/Math.max(v,3),F.turnFade))*DEG*(1-.12*lost)*(1+F.diveTurn*Math.max(0,-pitch))*(1-F.shutLean*b.tuck),slack=Math.max(F.shutTurn*b.tuck,F.openTurn*Math.max(0,-pitch));
 const wings=open*ramp(v,...F.turnGrip),carried=g+wings*F.turnShare*Math.max(0,v*b.pathRate+g*Math.cos(b.path)-g);
 const bankTo=clamp(Math.atan(steer*most*v/carried),-1.32,1.32)+lost*(.16*Math.sin(time*4.7)+.1*Math.sin(time*11.3)),twist=clamp(bankTo-b.bank,-F.twist,F.twist);
 {const w=v<F.cruise?mix(F.rollSlow,F.roll,ramp(v,6,F.cruise)):mix(F.roll,F.rollFast,clamp(over/22,0,1)),x=-twist,e=Math.exp(-w*dt),k=(b.rollRate+w*x)*dt; // a critically damped spring, solved exactly
  b.bank+=twist+(x+k)*e;b.rollRate=(b.rollRate-w*k)*e;b.wring+=(clamp(twist*1.5-.12*b.rollRate,-1,1)-b.wring)*ease(22,dt);}
 // -- Up and down: the stick asks for an angle, the path bends there. How sharply it can bend depends on the speed.
 let to=(pitch<0?pitch*F.diveAngle:pitch*mix(F.climbAngle-5*lost,F.zoomAngle,ramp(v,F.zoomFrom,F.zoomTo)))*DEG;
 // Hands off it keeps its height the way a bird does: it sinks a little in every glide, and a few strokes take it up again.
 if(pitch===0&&!dive&&!net&&brake<.1&&!(b.stumble>0)&&!(b.daze>0)&&(b.level?Math.abs(b.y-b.level)<4:Math.abs(b.path)<.05)){
  b.level||=b.y;b.wave+=((b.beatOn?F.waveUp:-F.waveDown)*DEG*(1-ramp(over,3,10))*ramp(b.y-b.land,6,14)-b.wave)*ease(3.5,dt);to+=b.wave*(1-Math.abs(steer))*(1-.5*lost)+clamp((b.level-b.y)*F.hold,-.09+.035*lost,.09-.035*lost);
 }else b.level=b.wave=0;
 // Low along a street that goes up over a bridge it follows the road, as long as nobody steers it down. Across the river it is lifted over only if it is too high to get under, and never from below.
 if(pitch===0&&!net&&b.y>.2&&b.y<8.5){const far=4+v*.42,h=deckAt(b.x+Math.sin(b.angle)*far,b.z+Math.cos(b.angle)*far);if(h!==null&&b.y-h<1.4){
  const q=overBridge,here=deckAt(b.x,b.z);if(here!==null?b.y>here-DECK*.6:Math.abs(Math.sin(b.angle-(q.east?0:Math.PI/2)))>.7||b.y>h-.35)to=Math.max(to,Math.atan2(h+1.5-b.y,far*.75));}}
 const up=pitch>0||net&&net<1,pull=bends(up?F.pullHard:F.pullSoft,v),rate=(up?F.climbRate:F.pullRate)*DEG;
 const upMost=Math.min(rate,pull/v)*(net?1:mix(1,F.upBend,ramp(b.path,-.12,.2)*ramp(v,F.upFrom,F.upTo))),pushed=pitch<-.15||dive; // pushed: down because the player wants it down
 b.late=0;
 if(net){ // the wings are pinned and it falls, all the way to the ground if nobody does anything. Holding the nose up catches the fall.
  const room=b.y-(b.land=groundUnder(b,4)),falls=Math.max(0,-v*Math.sin(b.path)),t=b.snare;
  const sink=b.bigNet?F.netBig:F.netHold;b.limp=1;to=net<1?-Math.asin(clamp(sink/Math.max(v,6),0,.9)):-F.netAngle*DEG;
  b.late=clamp(((net<1?mix(falls,sink,.7)*t/shakeOff:falls*t+.4*g*t*t)+2-room)/3,0,1); // the ring is red when it will not get out of the net in time
 }else{
  // The ground below, felt a little softly so that a roof edge does not make the warning jump. It only warns: the bird goes where it is steered.
  const down=Math.sin(Math.max(0,-b.path)),land=groundUnder(b,Math.max(v*.18,Math.min(34,v*v/Math.min(44,v*2.2)*down+1)));
  b.land+=(land-b.land)*ease(land>b.land?14:5,dt);
  // b.late warns, 0..1: the ring says pull up. Letting go is enough while it is new, after that only pulling up hard is.
  if(b.path<-.08&&pitch<=0){
   const curve=v*v*(1-Math.cos(b.path))/bends(F.pullSoft,v*.96),room=b.y-b.land-.6;
   b.late=pushed?clamp(1-(room-.4-curve-v*down*.17)/(v*down*F.late),0,1):clamp(1-(room-curve)/(v*down*.2),0,1);
  }
  if(b.limp>0){b.limp=Math.max(0,b.limp-dt/F.netLimp);if(to>0)to*=1-F.netWeak*ramp(b.limp,0,.8);} // it can level out after a net, but not shoot straight up again
  if(to>0)to=Math.min(to,Math.acos(clamp(1-Math.max(0,F.ceiling-b.y)*46/(v*v),0,1)));
  to+=lost*.036*Math.sin(time*6.1);
 }
 const downMost=Math.min((net?F.netRate:dive?F.tuckRate:F.pushRate)*DEG,F.push/v+.4),asked=clamp((to-b.path)*F.settle,-downMost,upMost);
 b.pathRate+=((asked>0?asked*open:asked)-b.pathRate)*ease(asked>0?mix(F.snap,F.snapOpen,airGrip(v)):F.snap,dt); // folded wings cannot pull
 if(dive)b.pathRate=mix(0,-(g*(1+F.heavier)*Math.cos(b.path)-pitch*F.shutPress*ramp(v,6,24)+F.shutTip*ramp(b.path,-.55,.1)*ramp(v,18,34))/Math.max(v,4),b.tuck); // free fall: the more they are shut, the less they carry
 // -- The lift. It has to carry the bird, bend the path up or down and, leaning, still do both: the steeper the bank, the more of it is needed.
 // It takes a moment to build up, so rolling into a hard turn the bird sags before it bites. Slow wings give little, and strength sets the upper limit.
 const cosP=Math.max(.2,Math.cos(b.path)),cosB=Math.max(.24,Math.cos(b.bank)),upward=v*b.pathRate+g*cosP;
 const can=Math.min(F.liftMost,F.liftSlow+g*(v/F.stall)**2),need=clamp(Math.max(upward,(.35+slack*Math.abs(steer))*g*cosP)/cosB,0,can);
 const grip=Math.max(wings,open*ramp(b.path,.2,.6))*ramp(b.path,-.5,-.05)*clamp(b.bank*Math.sign(steer)*4,0,1); // (not while it still leans the other way)
 b.lift+=(Math.max(need,Math.min(can,grip*cosP*Math.hypot(carried,Math.min(3.9*g,Math.abs(steer)*most*v))))-b.lift)*ease(F.lift,dt);
 const sag=upward>.35*g&&need>b.lift?(Math.max(b.lift/need,.5)-1)*Math.min(1,2.4*(1-cosB))*upward/v:0; // (what is missing goes off the bend of the path)
 {const l=Math.min(3.4,F.turnWhip*most);b.turn=clamp(b.lift*Math.sin(b.bank)/(Math.max(v,3)*cosP),-l,l);}
 const side=b.turn*v*cosP/g; // the sideways pull, in g
 const was=b.path;b.path=clamp(b.path+(b.pathRate+sag)*dt,-1.45,1.45);
 // -- The nose turns to where the bird wants to go before its weight lets it go there, and points straight again while it still slides on.
 {const x=clamp((clamp(steer*most,-3,3)-b.turn)*F.noseIn/100+.05*side,-F.noseInMost*DEG,F.noseInMost*DEG)*open*(1-brake)*(net?0:1),w=9;b.crabRate+=((x-b.crab)*w*w-1.7*w*b.crabRate)*dt;b.crab+=b.crabRate*dt;}
 // -- The energy budget. Height and speed turn into each other for nothing. Everything else costs.
 const downhill=net?b.path<0?F.netHeavy:1:b.path<0?1+(dive?F.heavier*b.tuck:0)+F.steerDown*Math.max(0,-pitch)*(1-brake):1+F.upHeavy*ramp(v,F.upFrom,F.upTo),fall=-g*downhill*Math.sin((was+b.path)/2),diving=pushed&&!net&&brake<.1;
 let air=(F.drag+F.d1*over+F.d2*over*over)*mix(1,F.tuckDrag,b.tuck);
 if(dive)air=mix(air,g*(v/F.shutTop)**2,b.tuck);else if(diving)air+=F.openDive*Math.max(0,v-F.openFrom);
 if(diving&&!dive&&b.path<=0)air=Math.min(air,Math.max(0,fall)); // tipping over never costs speed
 if(!dive&&!pushed)air+=F.rushOut*over*b.spent; // after a chili
 const carving=F.turnCost*Math.min(side*side,9)*ramp(v,8,14)*(22/Math.max(v,22))**F.turnEase; // the price of the lift that a hard turn takes: with the square of the lift, and less in fast air
 const flatOut=1-ramp(b.path,.04,.35),sling=b.sling*flatOut*(1-.8*Math.min(1,Math.abs(steer))); // (straight on, level or downwards: a turn takes its share)
 const drag=(air+bends(F.pullCost,v)*Math.max(0,b.pathRate)*v)*(1-F.slingDrag*sling)+carving
  +Math.min(F.brakeMost,brake*(F.brakeBase*ramp(v,F.slowest,F.slowest+2.5)+F.brakeGrip*Math.max(0,v-F.slowest)))+(net?1.6*Math.max(0,v-F.netSpeed):0);
 // The wings give what it takes to hold the speed aimed for, as far as they can, and the faster it goes the less they can. In level flight they do it in bursts:
 // glide until a little speed is lost, beat until it is back. A turn keeps them busy.
 const goal=mix(F.cruise,F.climbSpeed,clamp(pitch,0,1)),beat=F.flap*(1-.08*lost)*(1-ramp(v,F.flapFrom,F.flapTo))*open;
 let push=diving||net?0:clamp((goal-v)*3+drag-fall,0,beat)*(1-brake);
 if(!diving&&!net&&pitch<=.05&&Math.abs(b.path)<.16){
  if(v<F.cruise-b.lazy||carving>1.5&&v<F.cruise+1)b.beatOn=1;else if(v>F.cruise+.12&&b.beatOn){b.beatOn=0;b.lazy=.45+.65*Math.random();}
  push=b.beatOn?clamp((F.cruise+.5-v)*1.6+drag-fall,0,beat)*(1-brake):0;
 }else if(!diving)b.beatOn=1;
 const gush=b.gush||0,rocket=gush>.02&&!net?clamp((F.gushFrom+F.gushTop*gush*mix(1,F.gushUp,ramp(b.path,.1,.7))-v)*6+drag-fall-push,0,F.gushPush*gush)*(1-.7*brake):0,cramp=F.gushDrag*(b.squirm||0)*(1-gush)*ramp(v,20,28);
 const throwOn=run?F.foldPush*b.kick*(1-ramp(v,F.foldFrom,F.foldTo)):F.slingPush*sling;
 b.push=push;b.speed=clamp(v+(fall-drag+push+rocket-cramp+throwOn)*dt,F.slowest*.8,90);
 // -- Move, along the middle of the step.
 b.angle+=b.turn*dt;
 const mid=(was+b.path)/2,sp=(v+b.speed)/2,flat=sp*Math.cos(mid)*dt,a=b.angle-b.turn*dt/2;
 b.x+=Math.sin(a)*flat;b.z+=Math.cos(a)*flat;b.y+=sp*Math.sin(mid)*dt;
 // Rising air (thermals.js) carries the bird up as it is, whatever it does itself. Shut wings give it little to push at, and so does a net.
 {const up=b.warm||0;b.warm=up+(risingAir(b.x,b.y,b.z)-up)*ease(6,dt);b.rise=b.warm*(1-.8*b.tuck)*(net?.35:1);if(b.rise>.01){b.y+=b.rise*dt;if(b.level)b.level+=b.rise*dt;}}
 pose(b,dt,{pitch,dive,net,diving,asked:dive?b.pathRate:asked,to},F);
}

// ---- What the picture shows
function pose(b,dt,{pitch,dive,net,diving,asked,to},F){
 const g=gravity,v=b.speed,brake=b.brake||0;
 // Wings: beating when they push, half folded at speed, opened wide and bent upwards when they have to carry more than the bird.
 b.pull+=(Math.hypot(v*b.pathRate+g*Math.cos(b.path),v*b.turn*Math.cos(b.path))/g-b.pull)*ease(20,dt);
 const load=clamp((b.pull-1.1)/1.1,0,1),fast=ramp(v,F.sweepFrom,F.sweepTo);
 const sweep=F.sweep*fast*(1-load)+(pitch<0&&!dive?.3*-pitch*(1-fast)*(1-load):0);
 b.sweep+=(sweep*(1-brake)-b.sweep)*ease(load>.5?14:7,dt);b.fold=Math.max(b.tuck*(1-.16*Math.sin(b.bank)**2),b.sweep);
 b.vee+=(Math.max(ramp(-b.path,.05,.16)*(1-ramp(-to,.45,.75))*(1-ramp(v,25,33)),.8*ramp(b.warm||0,2,7))*(1-b.tuck)*(1-brake)-b.vee)*ease(5.5,dt);const soar=ramp(b.warm||0,2,7)*(pitch>.3?.4:1)*(1-brake); // on warm air it spreads its wings and holds them still
 // On the brake the wings beat as hard as it takes: with all they have while there is speed to get rid of or it is falling, and then less and less, until they only hold it up.
 {const need=mix(F.brakeCalm,1,Math.max(ramp(v,F.slowest+.8,F.cruise-.5),ramp(-b.vy,3,11),.5*Math.max(0,pitch)))*(brake>.05?1:0);b.work+=(need-b.work)*ease(need>b.work?22:2.6,dt);}
 const effort=Math.max(Math.min(1,brake*3)*b.work,net||diving?0:b.push>.05?mix(.5+.5*Math.min(1,b.push/F.flap*1.15),.08,soar):.08);
 b.effort+=(effort-b.effort)*ease(brake>.05?26:effort>b.effort?11:5,dt);
 b.climb=clamp(b.path/.8,0,1)*(pitch>0?1:.4);b.steep=dive?0:clamp(-b.path/.94,0,1);b.flare=load;
 // Nose: along the path, leading into every bend from the moment it is asked for, higher the slower it flies, reared up on the brake.
 const lead=mix(b.pathRate,asked,.4)*F.noseLead,most=F.noseMost*DEG;
 const nose=clamp(lead,-most,most)*(1+.35*brake)+(1.5+11*(1-ramp(v,6,14))*(1-.8*brake))*DEG*(1-b.tuck)*(diving?0:1);
 b.nose+=(nose-b.nose)*ease(22,dt);
 b.vp=b.path+b.nose+.2*(b.squirm||0)*(.3+.7*(b.gush||0));if(brake>0)b.vp=Math.min(b.vp+brake*(.42+.53*b.work),Math.max(b.vp,1.3));
 b.vb=b.bank+F.bankShow*Math.sin(2*b.bank);
}
