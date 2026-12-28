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
 cruise:14,        // what it settles at in level flight
 climbSpeed:11,    // what it settles at in a long climb, on full wing power
 slowest:4.5,      // braking hard: almost standing still in the air
 flap:13.5,        // the most the wings can push. More: climbs steeper and gets back up to speed quicker
 flapFrom:14,flapTo:20, // full push up to the first speed, none at all from the second: flapping never makes a fast bird faster
 // -- Air resistance above cruising speed: base + d1*over + d2*over^2. Lower: speed from a dive lasts longer
 drag:.45,d1:.045,d2:.0022,
 tuckDrag:.2,      // share of it that is left with the wings folded
 // -- Speed mode (Shift): up and down still steer it. It comes in two waves. First the kick, a few strokes with all it has. Then a breath, while the wings are drawn in,
 // and from there the sprint, that builds for as long as it is held and flown straight: slowly to begin with, then more and more, until it is all out.
 kick:56,kickTime:.17,kickRest:1.5, // the hardest push of the kick (m/s2), how long it lasts, and how long the bird must rest between two whole ones (s)
 rushSpeed:24.3,rushTop:37, // what the kick takes it to, and the sprint
 rushBuild:2.6,rushBreath:.1, // seconds from the press to all out, and the share of them before the sprint is felt
 rushSpill:1.5,rushLast:.55,   // a hard turn takes it out of the sprint, so much of it a second; and how long it has left of it after letting go (s)
 rushFlap:20,rushFade:7,rushMore:13, // the push that holds the speed (m/s2) and how it falls with speed, and what the sprint adds
 rushAngle:5,      // hands off it slopes down this much (degrees), and level when it is down among the cars
 rushClimb:32,     // the steepest climb with Shift held
 // -- On chili: what comes out behind pushes it on, in thrusts (gush, see squeeze in game.js)
 gushFrom:14,gushTop:21,gushPush:46, // the speed it goes towards, how much more of it at full pressure, and the hardest push (m/s2): more than Shift gives, and it cannot be let go of
 gushDrag:9,       // between two thrusts it is all cramp, and loses speed (m/s2)
 rushOut:.16,      // afterwards: extra air resistance for a couple of seconds, for each m/s above cruising speed, or it would never slow down
 // -- Speed from the wings alone (speedBy 1 and 2): shut wings carry nothing, so the bird is a thrown stone. Gravity bends its way down, the air holds it back a little, and that is all there is.
 shutTop:66,       // the speed at which the air holds a shut bird up: so fast can it fall at the very most (m/s)
 shutPress:9,      // stick down: how hard the tail and what shows of the wings can press it down as well (m/s2). Stick up: the wings open and it climbs
 openDive:.55,openFrom:20, // nose down with the wings open: from this speed the air takes so much more (m/s2 for each m/s), so shut wings are what makes speed
 // -- Up and down
 diveAngle:54,     // arrow or stick straight down
 tuckAngle:70,     // Shift and down: wings folded, this steep
 climbAngle:44,    // steepest climb on wing power alone
 zoomAngle:78,zoomFrom:13,zoomTo:27, // with speed in hand it can point steeper: from the first speed, fully at the second
 pushRate:120,tuckRate:165,push:52, // how fast the path may bend down (deg/s), and the hardest push at high speed (m/s2)
 // Out of a dive the wings are thrown open. Fast air carries more, so the faster it goes the harder they pull: from the first of each pair up to 18 m/s to the second at 46.
 pullRate:165,pullSoft:[62,116], // letting go: the path bends back to level at most this fast (deg/s), this hard (m/s2)
 climbRate:185,pullHard:[88,140], // the same when the player pulls up
 snapOpen:20,      // how quickly that bend starts
 settle:5.2,       // how the path eases into the angle asked for. Higher: stops the bend later and shorter
 snap:13.5,        // how quickly a bend starts. Higher: more direct, less weight
 waveDown:1.6,waveUp:2.6,hold:.12, // hands off: how steeply it sinks in a glide and rises when it beats (degrees), and how firmly it goes back to its height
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
 liftMost:156,stall:6.2,liftSlow:14, // the most the wings can carry (m/s2, 16 is the bird itself), the speed at which gliding wings just carry it, and what beating adds
 turnCost:4.6,     // speed lost in a turn, m/s2 for a sideways pull of 1 g at up to 22 m/s, and with the square of the pull
 noseIn:22,noseInMost:24, // how far the nose turns in ahead of the path, and at most (degrees)
 pullCost:[.022,.11], // speed lost per radian bent upwards, as a share of the speed: at 18 m/s and at 46, where the open wings and tail brake as well
 // -- Brake (Q)
 brakeBase:15,brakeGrip:1.1,brakeMost:42, // slows it by base + grip for every m/s it flies, at most so much
 // -- Net
 netAngle:66,netRate:80, // hands off it drops like a stone: this steep, and tipping over this fast (deg/s), which is close to a free fall
 netHold:5.2,      // with the nose held up it sinks no faster than this (m/s); nothing stops it at the ground
 netBig:6.8,       // the same in the big net of a tank
 netLimp:2.6,      // when the net has fallen off the wings are lame and only get their strength back after so many seconds:
 netWeak:.8,       // so much of the climb is gone at first
 netSpeed:9,       // it is braked down to this, but a fall is faster
 // -- Picture
 tuckIn:9,tuckOut:24,sweep:.4,sweepFrom:17,sweepTo:34, // wings half folded at speed (stays under .5, which is what counts as a dive for the score)
 noseLead:.075,    // the nose points this many seconds ahead along the bend: it shows a turn of the path before the path has turned
 noseMost:15,
 bankShow:.07,     // the roll is drawn this much (radians, at 45 degrees) deeper than it is
 rushFrom:16,rushTo:39, // from no feeling of speed to the full one, see rushNow
 late:.42          // on the way down the aim ring turns red this many seconds before it is too late to let go. Pulling up hard still saves it a moment after that
};
// Where speed comes from. 0: FART, wings that push (speed mode). 1: a button that shuts the wings. 2: no button, they shut when the stick is held all the way down.
let speedBy=0;
const DEG=Math.PI/180, ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}, ease=(rate,dt)=>1-Math.exp(-rate*dt);
// What the flight keeps on the bird besides x, y, z, angle, bank, speed (the true airspeed) and vy: see reset() in game.js.
// lift: what the wings carry right now, m/s2. wring: how hard they twist the body over, -1..1. crab: how far the nose points to the right of the way it moves.
// level: the height it keeps with hands off (0: none), wave: how it rises and sinks around that.
// boost: 1 in speed mode, eased. fresh: how much of a kick it has in it, kick: how much of one it is giving. sprint: how far it has come in the sprint, 0..1 in time; allOut() is what that gives. out: 1 once it has got there, until half of it is spilled.
// path: how steeply it flies, in radians, up is +. pull: how hard the wings carry, in g. vee: wings raised in a V, on a gentle way down.
const restFlight=()=>({path:0,pathRate:0,rollRate:0,nose:0,tuck:0,sweep:0,beatOn:0,lazy:.4,push:0,vySet:0,land:0,boost:0,spent:0,fresh:1,kick:0,sprint:0,out:0,pull:1,vee:0,lift:gravity,wring:0,crab:0,crabRate:0,level:0,wave:0,late:0,limp:0});
// How much of the sprint it gets out, 0..1: nothing during the breath, then more and more.
const allOut=b=>{const t=clamp(((b.sprint||0)-FLIGHT.rushBreath)/(1-FLIGHT.rushBreath),0,1);return t*t*t*(4-3*t);};
// How fast it feels, 0..1: widens the view, drives the wind and lights up the air (wind.js). Half at 27 m/s, full at 39, which a dive from 45 m gives. The kick is felt more than its speed is worth.
function rushNow(){return Math.min(1,ramp(bird.speed,FLIGHT.rushFrom,FLIGHT.rushTo)+.1*(bird.boost||0)*ramp(bird.speed,15,24)+.28*(bird.kick||0));}
// How hard the wings can bend the path up at v m/s, m/s2: carries is pullSoft or pullHard.
const airGrip=v=>clamp((v-18)/28,0,1), bends=(carries,v)=>mix(carries[0],carries[1],airGrip(v));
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
// lost 0..2 feathers, time in seconds; wings: dive only shuts the wings (speedBy). The caller keeps b.brake, 0..1 and eased.
function flyBird(b,dt,input){
 // Something outside changed the fall (a tomato, the hawk): take over the new direction. The nose follows a moment later.
 if(b.vy!==b.vySet){const was=b.path;b.path=Math.asin(clamp(b.vy/Math.max(b.speed,1),-.94,.94));b.pathRate=0;b.nose+=was-b.path;}
 const n=Math.max(1,Math.ceil(dt*119));for(let i=0;i<n;i++)flyStep(b,dt/n,input,FLIGHT);
 b.vy=b.vySet=b.speed*Math.sin(b.path);
}
function flyStep(b,dt,{steer,pitch,dive,net,lost,time,wings},F){
 const g=gravity,v=b.speed,brake=b.brake||0,over=Math.max(0,v-F.cruise);
 // Shift: speed. The wings only fold all the way for as long as it is steered down as well: they have to be open to pull out again.
 const shut=dive&&!!wings; // speed from shut wings: no push at all
 b.boost+=((dive&&!shut?1:0)-b.boost)*ease(dive?14:7,dt);if(dive&&!shut||b.squirm>.3)b.spent=1;else b.spent*=Math.exp(-dt*.3);
 const run=dive&&!net&&brake<.1;b.kick+=((run?b.fresh:0)-b.kick)*ease(30,dt);b.fresh=run?b.fresh*Math.exp(-dt/F.kickTime):Math.min(1,b.fresh+dt/F.kickRest);
 const plunge=shut?1-ramp(pitch,.05,.6):dive?ramp(-pitch,.2,.7):0;b.tuck+=(plunge-b.tuck)*ease(plunge>b.tuck?F.tuckIn:F.tuckOut,dt);
 const open=1-b.tuck;
 // -- Left and right. The bird cannot turn: it can only lean, and then the lift of its wings, which points out of its back, pulls it round.
 // The stick asks for a turn, the turn needs a bank, and the wings have to twist the body over to it, against its own weight.
 const most=Math.min(F.turnMost,F.turnRate*Math.pow(F.cruise/Math.max(v,3),F.turnFade))*DEG*(1-.12*lost)*(1-.4*b.tuck);
 const bankTo=clamp(Math.atan(steer*most*v/g),-1.32,1.32)+lost*(.16*Math.sin(time*4.7)+.1*Math.sin(time*11.3)),twist=clamp(bankTo-b.bank,-F.twist,F.twist);
 {const w=v<F.cruise?mix(F.rollSlow,F.roll,ramp(v,6,F.cruise)):mix(F.roll,F.rollFast,clamp(over/22,0,1)),x=-twist,e=Math.exp(-w*dt),k=(b.rollRate+w*x)*dt; // a critically damped spring, solved exactly
  b.bank+=twist+(x+k)*e;b.rollRate=(b.rollRate-w*k)*e;b.wring+=(clamp(twist*1.5-.12*b.rollRate,-1,1)-b.wring)*ease(22,dt);}
 // -- Up and down: the stick asks for an angle, the path bends there. How sharply it can bend depends on the speed.
 const slope=-F.rushAngle*ramp(b.y-b.land,1.5,14);let to=(dive&&!shut?(pitch<0?mix(slope,-F.tuckAngle,-pitch):mix(slope,F.rushClimb,pitch)):pitch<0?pitch*F.diveAngle:pitch*mix(F.climbAngle-5*lost,F.zoomAngle,ramp(v,F.zoomFrom,F.zoomTo)))*DEG;
 // Hands off it keeps its height the way a bird does: it sinks a little in every glide, and a few strokes take it up again.
 if(pitch===0&&!dive&&!net&&brake<.1&&!(b.stumble>0)&&!(b.daze>0)&&(b.level?Math.abs(b.y-b.level)<4:Math.abs(b.path)<.05)){
  b.level||=b.y;b.wave+=((b.beatOn?F.waveUp:-F.waveDown)*DEG*(1-ramp(over,3,10))*ramp(b.y-b.land,6,14)-b.wave)*ease(3.5,dt);to+=b.wave*(1-Math.abs(steer))*(1-.5*lost)+clamp((b.level-b.y)*F.hold,-.09+.035*lost,.09-.035*lost);
 }else b.level=b.wave=0;
 // Low along a street that goes up over a bridge it follows the road, as long as nobody steers it down.
 if(pitch===0&&!net&&b.y>.2&&b.y<8.5){const far=4+v*.42,h=deckAt(b.x+Math.sin(b.angle)*far,b.z+Math.cos(b.angle)*far);if(h!==null&&b.y-h<1.4)to=Math.max(to,Math.atan2(h+1.5-b.y,far*.75));}
 const up=pitch>0||net&&net<1,pull=bends(up?F.pullHard:F.pullSoft,v),rate=(up?F.climbRate:F.pullRate)*DEG;
 const upMost=Math.min(rate,pull/v),pushed=pitch<-.15||shut&&pitch<.15; // pushed: down because the player wants it down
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
 if(shut)b.pathRate=mix(pitch>0?b.pathRate:0,-(g*Math.cos(b.path)+(speedBy===1&&pitch<0?-pitch*F.shutPress*ramp(v,6,24):0))/Math.max(v,4),b.tuck); // free fall: the more they are shut, the less they carry
 // -- The lift. It has to carry the bird, bend the path up or down and, leaning, still do both: the steeper the bank, the more of it is needed.
 // It takes a moment to build up, so rolling into a hard turn the bird sags before it bites. Slow wings give little, and strength sets the upper limit.
 const cosP=Math.max(.2,Math.cos(b.path)),cosB=Math.max(.24,Math.cos(b.bank)),upward=v*b.pathRate+g*cosP;
 const can=Math.min(F.liftMost,F.liftSlow+g*(v/F.stall)**2),need=clamp(Math.max(upward,.35*g*cosP)/cosB,0,can);
 b.lift+=(need-b.lift)*ease(F.lift,dt);
 const sag=upward>.35*g&&need>b.lift?(Math.max(b.lift/need,.5)-1)*Math.min(1,2.4*(1-cosB))*upward/v:0; // (what is missing goes off the bend of the path)
 b.turn=clamp(b.lift*Math.sin(b.bank)/(Math.max(v,3)*cosP),-3.4,3.4);
 const side=b.turn*v*cosP/g; // the sideways pull, in g
 const was=b.path;b.path=clamp(b.path+(b.pathRate+sag)*dt,-1.45,1.45);
 // -- The nose turns to where the bird wants to go before its weight lets it go there, and points straight again while it still slides on.
 {const x=clamp((clamp(steer*most,-3,3)-b.turn)*F.noseIn/100+.05*side,-F.noseInMost*DEG,F.noseInMost*DEG)*open*(1-brake)*(net?0:1),w=9;b.crabRate+=((x-b.crab)*w*w-1.7*w*b.crabRate)*dt;b.crab+=b.crabRate*dt;}
 // -- The energy budget. Height and speed turn into each other for nothing. Everything else costs.
 const fall=-g*Math.sin((was+b.path)/2),fast=run&&!shut,diving=pushed&&!net&&brake<.1;
 let air=(F.drag+F.d1*over+F.d2*over*over)*mix(1,F.tuckDrag,b.tuck);
 if(shut)air=mix(air,g*(v/F.shutTop)**2,b.tuck);else if(wings&&diving)air+=F.openDive*Math.max(0,v-F.openFrom);
 if(diving&&!shut&&b.path<=0&&(v<30||wings))air=Math.min(air,Math.max(0,fall)); // tipping over never costs speed
 if(!dive&&!pushed)air+=F.rushOut*over*b.spent; // out of speed mode
 const carving=F.turnCost*Math.min(side*side,9)*ramp(v,8,14)*(22/Math.max(v,22))**2; // the price of the lift that a hard turn takes: with the square of the lift, and less in fast air
 const drag=air+carving+bends(F.pullCost,v)*Math.max(0,b.pathRate)*v
  +Math.min(F.brakeMost,brake*(F.brakeBase*ramp(v,F.slowest,F.slowest+2.5)+F.brakeGrip*Math.max(0,v-F.slowest)))+(net?1.6*Math.max(0,v-F.netSpeed):0);
 // The wings give what it takes to hold the speed aimed for, as far as they can, and the faster it goes the less they can. In level flight they do it in bursts:
 // glide until a little speed is lost, beat until it is back. A turn keeps them busy.
 const goal=mix(F.cruise,F.climbSpeed,clamp(pitch,0,1)),beat=F.flap*(1-.08*lost)*(1-ramp(v,F.flapFrom,F.flapTo))*open;
 let push=diving||net?0:clamp((goal-v)*3+drag-fall,0,beat)*(1-brake);
 if(!diving&&!net&&pitch<=.05&&Math.abs(b.path)<.16){
  if(v<F.cruise-b.lazy||carving>1.5&&v<F.cruise+1)b.beatOn=1;else if(v>F.cruise+.12&&b.beatOn){b.beatOn=0;b.lazy=.45+.65*Math.random();}
  push=b.beatOn?clamp((F.cruise+.5-v)*1.6+drag-fall,0,beat)*(1-brake):0;
 }else if(!diving)b.beatOn=1;
 // The sprint: it builds in straight flight, sooner downhill and hardly at all uphill, and a hard turn spills it.
 b.sprint=clamp(b.sprint+dt*(fast?(1-ramp(Math.abs(side),.35,1))*(1+.7*ramp(-b.path,.12,.7))*(1-.92*ramp(b.path,.08,.3))/F.rushBuild-F.rushSpill*ramp(Math.abs(side),.75,1.7):-1/F.rushLast),0,1);
 if(fast){const all=allOut(b);push=clamp((mix(F.rushSpeed,F.rushTop,all)-v)*5+drag-fall,0,F.rushFlap*Math.exp(-over/F.rushFade)+F.rushMore*all+F.kick*b.fresh*(1-ramp(v,22,33)))*(1-.08*lost)*open;}
 const gush=b.gush||0,rocket=gush>.02&&!net?clamp((F.gushFrom+F.gushTop*gush+4*b.boost-v)*6+drag-fall-push,0,F.gushPush*gush)*(1-.7*brake):0,cramp=F.gushDrag*(b.squirm||0)*(1-gush)*ramp(v,16,24);
 b.push=push;b.speed=clamp(v+(fall-drag+push+rocket-cramp)*dt,F.slowest*.8,70);
 if(fast&&allOut(b)>.85&&v>F.rushTop-4)b.out=1;else if(b.sprint<.5)b.out=0;
 // -- Move, along the middle of the step.
 b.angle+=b.turn*dt;
 const mid=(was+b.path)/2,sp=(v+b.speed)/2,flat=sp*Math.cos(mid)*dt,a=b.angle-b.turn*dt/2;
 b.x+=Math.sin(a)*flat;b.z+=Math.cos(a)*flat;b.y+=sp*Math.sin(mid)*dt;
 pose(b,dt,{pitch,dive,net,diving,asked:shut?b.pathRate:asked,to},F);
}

// ---- What the picture shows
function pose(b,dt,{pitch,dive,net,diving,asked,to},F){
 const g=gravity,v=b.speed,brake=b.brake||0;
 // Wings: beating when they push, half folded at speed, opened wide and bent upwards when they have to carry more than the bird.
 b.pull+=(Math.hypot(v*b.pathRate+g*Math.cos(b.path),v*b.turn*Math.cos(b.path))/g-b.pull)*ease(20,dt);
 const load=clamp((b.pull-1.1)/1.1,0,1),fast=ramp(v,F.sweepFrom,F.sweepTo);
 const sweep=Math.max(F.sweep*fast,mix(.32,.47,allOut(b))*b.boost)*(1-load)+(pitch<0&&!dive?.3*-pitch*(1-fast)*(1-load):0);
 b.sweep+=(sweep*(1-brake)-b.sweep)*ease(load>.5?14:7,dt);b.fold=Math.max(b.tuck,b.sweep);
 b.vee+=(ramp(-b.path,.05,.16)*(1-ramp(-to,.45,.75))*(1-ramp(v,20,27))*(1-b.tuck)*(1-brake)-b.vee)*ease(5.5,dt);
 const effort=Math.max(brake*.95,b.boost>.3&&!net?1-b.tuck:net||diving?0:b.push>.05?.5+.5*Math.min(1,b.push/F.flap*1.15):.08);
 b.effort+=(effort-b.effort)*ease(effort>b.effort?11:5,dt);
 b.climb=clamp(b.path/.8,0,1)*(pitch>0?1:.4);b.steep=dive?0:clamp(-b.path/.94,0,1);b.flare=load;
 // Nose: along the path, leading into every bend from the moment it is asked for, higher the slower it flies, reared up on the brake.
 const lead=mix(b.pathRate,asked,.4)*F.noseLead,most=F.noseMost*DEG;
 const nose=clamp(lead,-most,most)*(1+.35*brake)+(1.5+11*(1-ramp(v,6,14))*(1-.8*brake))*DEG*(1-b.tuck)*(diving?0:1);
 b.nose+=(nose-b.nose)*ease(22,dt);
 b.vp=b.path+b.nose+.2*(b.squirm||0)*(.3+.7*(b.gush||0));if(brake>0)b.vp=Math.min(b.vp+brake*.95,Math.max(b.vp,1.3));
 b.vb=b.bank+F.bankShow*Math.sin(2*b.bank);
}
