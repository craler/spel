'use strict';
// How the pigeon moves: from what the flight says (flight.js: speed, bank, how hard the wings push and carry) to every joint of the picture. Only numbers here: no drawing, and nothing that
// the rules or the aim depend on, so all of it can be tried without a browser (test/run.js). renderBird() in render.js sends the result to the card, where BIRD_VS bends the mesh.
// What has to be remembered from one picture to the next lies as plain numbers on the bird itself (restMoves): the replay copies the bird number by number.
const restMoves=()=>({
 beating:0,flap:0,depth:.5,left:0,calm:0,air:0, // the beat: is it on, how much of it shows (0 the glide, 1 the whole stroke), how deep, how many strokes are left at least, how long it has glided, its own clock
 swept:0,pinned:0,rolling:0,drive:0,panic:0,hard:0,heavy:0, // how far speed has drawn the hands in, the net the wings, how the wings wring the body over just now (first into a turn, and the other way to stop it), how hard they drive it forwards, how wildly it beats, how hard it climbs or brakes, and that it has just carried a lot
 ...restBody()});
// Once for every step of the flight: the beat goes on, and whatever follows after with a delay of its own.
function movePigeon(b,dt){
 const net=b.snare>0,hit=b.stumble>0,shut=Math.max(b.tuck,net?1:0),br=b.brake||0,load=clamp(((b.pull??1)-1.15)/1.2,0,1),to=(v,at,rate)=>v+(at-v)*(1-Math.exp(-rate*dt));
 b.air+=dt;b.pinned=to(b.pinned,+net,net?16:7);b.rolling=to(b.rolling,clamp(1.2*(b.wring||0),-1,1),18);b.drive=to(b.drive,clamp((b.push||0)/30,0,1),12);b.panic=to(b.panic,hit?1:.6*(b.squirm||0),hit?30:6);b.hard=to(b.hard,clamp(Math.max(b.climb||0,br*(b.work??1)),0,1),14);
 b.swept=to(b.swept,ramp(b.speed,14,38)*(1-load)*(1-br),load>.4?13:5);
 // What the flight asks for: beats as long as it pushes or brakes. Chili gives it no rest. In a long level glide it puts in a few in between, as a pigeon does, and a few big ones when a hard pull lets go.
 const n=Math.floor(wingPhase/tau),mad=(b.squirm||0)>.3,work=hit||mad||br>.15||(b.beating?b.effort>.36:b.effort>.4);
 let go=work&&shut<.3,ask=Math.max(clamp((Math.max(b.effort,hit?1:0)-.08)/.92,0,1),mad?.5+.4*unlike(n,2):.45);
 b.heavy=load>.9?1:Math.max(0,b.heavy-dt*1.6);
 if(!go&&shut<.05)if(b.heavy>0&&load<.45&&b.path>-.3){go=true;ask=.85;b.left=2;b.heavy=0;}
  else if(!b.beating){b.calm+=dt;if(b.calm>.55+.9*hash(n,3,17)&&b.speed<20.5&&Math.abs(b.path||0)<.16&&load<.5){go=true;b.left=2+Math.floor(2.5*hash(n,5,17));}}
 beatOn(b,dt,go,ask,shut>.3);moveBody(b,dt,elapsed-lastDrop<.12);
}
// The same in the menu and in the wardrobe, where nobody steers and the bird only hangs in the air: long glides, now and then a few beats, and it looks around.
function idlePigeon(dt){
 const show=previewLooks(),b=show?stageBird:bird;b.idle=show?.5:1;b.air+=dt;b.calm+=b.beating?0:dt;
 const n=Math.floor(wingPhase/tau),go=!b.beating&&b.calm>1.5+1.7*hash(n,3,19);if(go)b.left=3+Math.floor(3*hash(n,5,19));
 beatOn(b,dt,go,.42,false);moveBody(b,dt,show&&W.slot==='poop',true);
}
// The beat itself. From the glide it begins with a quick lift, and it ends only at the top of a stroke: from there the wings come down to where they glide, and settle.
function beatOn(b,dt,go,depth,drop){
 const was=wingPhase/tau,n=Math.floor(was),q=was-n,to=(v,at,rate)=>v+(at-v)*(1-Math.exp(-rate*dt));
 if(go&&!b.beating){b.beating=1;b.calm=0;if(b.flap<.05){b.depth=depth*1.12;if(q<.74)wingPhase=(n+.74)*tau;}}
 if(drop)b.beating=0;
 if(b.beating){b.depth=to(b.depth,depth,go||b.left>0?(b.brake||0)>.05&&depth>b.depth?20:7:0);b.flap=to(b.flap,1,24);}else b.flap=to(b.flap,0,drop?13:8.5);
 const rate=beatRate(b)/tau*(b.beating?1:.8*clamp((.42-q)/.12,q>.5?1:0,1)),at=wingPhase/tau+rate*dt;
 if(b.beating&&Math.floor(at)>n){b.left--;if(!go&&b.left<=0)b.beating=0;} // the top of a stroke: is there another one to come?
 wingPhase=at*tau;
}

// ---- The beat
// How fast the wings beat, in radians a second. A pigeon hardly changes its pace, only how deep it beats: five or six a second on its way, eight when it climbs or brakes with all it has.
// (In nature it is up to nine. A fifth slower is easier to follow.) At least six pictures go to every beat, whatever the screen manages.
function beatRate(b){
 const n=Math.floor(wingPhase/tau),shown=typeof frameTime==='undefined'?1/60:Math.min(frameTime,1/24);
 return tau*Math.min(mix(5.3,7.6,clamp((b.depth-.45)/.5,0,1))*(1+.5*b.panic*(1-.5*b.depth))*(1+.17*(b.brake||0)*(b.work||0)**3)*(.95+.1*unlike(n,1)),1/(6*shown));
}
// Where in the beat they are, 0..1, from the top of one stroke to the top of the next. The way down takes a little longer than the way up.
const beatAt=()=>wingPhase/tau-Math.floor(wingPhase/tau);
// No two beats are alike: a number from 0 to 1 that wanders from one beat to the next.
function unlike(n,k){const q=beatAt();return mix(hash(n,k,23),hash(n+1,k,23),q*q*(3-2*q));}
// And no glide is quite still: the same, wandering with time.
function drift(t,k){const n=Math.floor(t);t-=n;return mix(hash(n,k,29),hash(n+1,k,29),t*t*(3-2*t))*2-1;}

// ---- The whole pose, worked out anew for every picture. The table is used again each time: nothing is thrown away while flying.
// beat, power (0 gliding, 1 all it has), hard (0..1, climbing or braking, evened out), down (how much of a beat is the way down), fl (0 wings out, 1 folded away), br (brake), squirm (cramps)
// bob, surge: metres up and forwards; nod, roll: how much the body noses up and leans. All of it only in the picture, on top of what the flight says.
// head: turn, nod and tilt against the body; spin: the same as one turn round one axis, the axis as long as the turn is large; reach: how far the head is moved; lid: 1 is a closed eye; film: 1 the third eyelid drawn over it.
// legs: how far they hang; toes: how open they are; stride: how much further forwards the right one is. squat: how far the rump is down; girth: how much the breast swells.
// tail: how wide, how low, how tilted, how far to the side, and how much wider on the right side than on the left.
// wings, left and right: elbow, wrist, arm, hand, tip, fore, twist, twistTip, bend, alula, fan, blind, hug (see holdWing)
const joints={beat:0,power:0,hard:0,down:.5,fl:0,br:0,squirm:0,bob:0,surge:0,nod:0,roll:0,head:[0,0,0],spin:[0,0,0],reach:[0,0,0],lid:0,film:0,legs:0,toes:0,stride:0,squat:0,girth:0,tail:[0,0,0,0,0],wings:[new Float32Array(13),new Float32Array(13)]};
function birdMoves(b){
 const br=joints.br=crash?0:b.brake||0,fl=joints.fl=crash?0:Math.max(b.fold,.96*b.pinned);
 joints.squirm=crash?0:b.squirm||0; // chili cramps: the rump bends down and shakes (rumpBend in game.js), and the whole bird trembles
 joints.beat=beatAt();joints.power=b.flap*b.depth;joints.hard=b.hard;joints.down=.57-.05*joints.hard;
 bodyMoves(b);wingMoves(b);
 return joints;
}
// How the body is turned and where it is: the directions of its right, its back and its beak in the world, then the place that is 0,0,0 in its own metres.
// In the air this is what the flight says and on top of it what the beat of the wings does to the body (joints, just worked out by birdMoves); after a crash it is what is left of it.
const birdFrame=new Float64Array(12);
function bodyFrame(){
 const F=birdFrame,b=bird;if(crash){F.set(crash.doll.R);F.set(crash.doll.o,9);return F;}
 const J=joints,bank=(b.vb??b.bank)*1.02+J.roll,pitch=flightPitch()+J.nod,yaw=noseYaw(b),sy=Math.sin(yaw),cy=Math.cos(yaw),sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
 F[0]=cb*cy+sp*sb*sy;F[1]=-sb*cp;F[2]=-cb*sy+sp*sb*cy;F[3]=sb*cy-sp*cb*sy;F[4]=cb*cp;F[5]=-sb*sy-sp*cb*cy;F[6]=cp*sy;F[7]=sp;F[8]=cp*cy;
 F[9]=b.x+J.bob*F[3]+J.surge*F[6];F[10]=b.y+J.bob*F[4]+J.surge*F[7];F[11]=b.z+J.bob*F[5]+J.surge*F[8];return F;
}
const ease01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// ---- Body, head, tail and legs
// What they remember. age: how long this bird has been in the air, in seconds.
// idle: 1 in the menu, half of that in the wardrobe, where it does not throw its head about so much that you cannot see what it has on.
const restBody=()=>({age:0,idle:0,heave:0,sag:0,sagV:0, // heave: how far the beat lifts the body; sag: how far it is pressed down in a pull-out, or sinks in a glide in the menu
 lookYaw:0,lookPitch:-.08,lookRoll:0,fromYaw:0,fromPitch:-.08,fromRoll:0,toYaw:0,toPitch:-.08,toRoll:0,jump:1,jumpTime:.1,seen:0,looks:0,hold:1,aside:0,cheers:0,wary:0, // see lookAround
 lid:1,film:1,nextBlink:1.5,flow:0,dry:9,squat:0,wag:0, // lid, film: how far through a blink with the lids, or with the third eyelid, as most of them are; flow, dry: how long it has pooped, and how long ago it stopped
 tailWide:.1,tailWideV:0,tailLow:0,tailLowV:0,tailTilt:0,tailTiltV:0,legs:-.46,legsV:0});
// A soft spring: b[x] goes towards `to`, and a little past it if z is below 1. w: how quickly, in radians a second; b[v]: how fast it is going.
function spring(b,x,v,to,w,z,dt){for(let n=Math.ceil(dt*119),h=dt/n;n-->0;){b[v]+=((to-b[x])*w*w-2*z*w*b[v])*h;b[x]+=b[v]*h;}}
// Something that wanders between -1 and 1 and never repeats itself, about once in every whole t.
const wander=(t,seed)=>{const i=Math.floor(t);return 2*mix(hash(i,seed,77),hash(i+1,seed,77),ease01(t-i))-1;};
function moveBody(b,dt,flow,idle){
 const br=b.brake||0,fl=b.fold,v=b.speed,net=b.snare>0,power=b.flap*b.depth,hard=clamp(Math.max(b.climb||0,br*(b.work??1)),0,1),quick=ramp(v,15,25),lean=b.vb??b.bank,strain=clamp((b.pull??1)-1,-.6,4);
 b.age+=dt;
 b.heave+=(power*(.026+.02*hard+.013*b.drive)*(1-.4*quick)*(1-fl)-b.heave)*ease(9,dt);idle?spring(b,'sag','sagV',b.beating?-.07:.06,2.4,.7,dt):spring(b,'sag','sagV',.016*strain,13,.5,dt);
 // The poop is an effort: the rump goes down, more the longer it lasts, and afterwards the tail is shaken.
 if(flow){b.flow+=dt;b.dry=0;}else{if(!b.dry)b.wag=Math.min(1,.3+b.flow);b.dry+=dt;if(b.dry>.3)b.flow=0;}
 b.squat+=((flow?Math.min(1,.4+1.1*b.flow):0)-b.squat)*ease(flow?16:7,dt);b.wag=Math.max(0,b.wag-dt*2.4);
 // The tail: closed in fast flight, open in slow, wide on the brake and when the wings have to carry a lot. It twists with the roll and evens out.
 const slow=1-ramp(v,6,13);
 spring(b,'tailWide','tailWideV',Math.min(1.05,.06+.1*(1-quick)*(1-fl)+(.35*slow+.3*(b.climb||0)*power+.3*Math.abs(lean)*(1-.5*quick)+.3*clamp(strain/2.5,0,1))*(1-fl)+.85*br*(.5+.5*(b.work??1))+.3*(b.squirm||0)),13,.6,dt);
 spring(b,'tailLow','tailLowV',.42*br+.16*slow*(1-br)+.1*(b.climb||0)*power+.1*(b.vee||0)-.05*clamp(b.pathRate||0,-2,2)*(1-br),12,.55,dt);
 spring(b,'tailTilt','tailTiltV',clamp(.085*(b.rollRate||0),-.5,.5)*(1-.6*fl)+.16*lean,17,.6,dt);
 // The legs: up in the belly feathers in fast flight, just showing in slow flight, forwards and down on the brake. They are heavy and dangle.
 const hit=b.stumble>stumbleTime*.65;
 spring(b,'legs','legsV',(net?.9+.25*Math.sin(b.age*9):hit?1.2:-.46+(.65*(1-ramp(v,8,13))+.3*(b.climb||0)*power)*(1-fl)+1.25*ease01(br*1.4))+.05*clamp(strain,0,4)*br+(b.squirm||0)*(1.05+.35*Math.sin(b.age*11)),hit?26:9.5,.38,dt);
 lookAround(b,dt,flow,idle);
}
// Where the pigeon looks. The head holds its gaze still in the world while the body turns under it, and then jumps, in about a tenth of a second, to the next thing: in a turn ahead of
// the body, again and again, and in level flight now and then to a side or down at the street. lookYaw is counted from the way the body is heading, lookPitch and lookRoll from the horizon.
function jumpTo(b,yaw,pitch,roll,hold,aside=0){
 const far=Math.hypot(yaw-b.lookYaw,pitch-b.lookPitch,.6*(roll-b.lookRoll));b.hold=hold;b.aside=aside;if(far<.04)return;
 b.fromYaw=b.lookYaw;b.fromPitch=b.lookPitch;b.fromRoll=b.lookRoll;b.toYaw=yaw;b.toPitch=pitch;b.toRoll=roll;b.jump=0;b.jumpTime=.055+.065*far;b.looks++;
 if(far>.25&&b.nextBlink<1.4&&b.film>=1){b.film=0;b.nextBlink=1.8+3.2*chance(b,3);} // birds like to blink while the picture moves anyway
}
// Turned towards something in the world. An eye sits on the side of the head, so what is not straight ahead is looked at with one of them.
function lookAt(b,x,y,z,hold,aside,roll=0){
 const dx=x-b.x,dy=y-b.y-.3,dz=z-b.z,to=wrap(Math.atan2(dx,dz)-b.angle+Math.PI,tau)-Math.PI,up=Math.atan2(dy,Math.hypot(dx,dz)),side=Math.sign(to)||1;
 jumpTo(b,Math.abs(to)<.7?to:side*clamp(Math.abs(to)-.95,.5,2.2),clamp(up*.6,-1,.6),roll*side,hold,aside);
}
const chance=(b,n)=>hash(b.looks,n,Math.floor(b.age*60)); // never Math.random in what is drawn
function lookAround(b,dt,flow,idle){
 const spun=wrap(b.angle-b.seen+Math.PI,tau)-Math.PI;b.seen=b.angle;b.lookYaw-=spun;b.fromYaw-=spun;b.toYaw-=spun;
 if((b.nextBlink-=dt)<0){b.nextBlink=1.4+3.6*chance(b,7);if(chance(b,8)<.8)b.film=0;else if(b.lid>=1)b.lid=0;}
 b.lid=Math.min(1,b.lid+dt/.2);b.film=Math.min(1,b.film+dt/.13);b.hold-=dt;
 if(b.jump<1){b.jump=Math.min(1,b.jump+dt/b.jumpTime);const k=ease01(b.jump);b.lookYaw=mix(b.fromYaw,b.toYaw,k);b.lookPitch=mix(b.fromPitch,b.toPitch,k);b.lookRoll=mix(b.fromRoll,b.toRoll,k);return;}
 const beat=beatAt(),ripe=b.flap<.3||beat>.38&&beat<.68; // a flying pigeon jumps with its head as the wings turn from down to up
 const path=b.path||0,turn=b.turn||0,ahead=clamp(turn*.3,-.75,.75),level=path>0?.3*path-.07:path*mix(.4,.95,ramp(-path,.3,1))-.07;
 if(idle){ // it has all the time in the world: looks ahead, at you, at something to the side, at the street
  if(b.hold>0)return;const q=chance(b,1),s=chance(b,2)<.5?-1:1,k=b.idle;
  if(b.aside===1&&q<.45){jumpTo(b,b.lookYaw+s*(.12+.2*chance(b,3)),b.lookPitch+.24*(chance(b,4)-.5),b.lookRoll*(q<.2?-.6:1),.3+1.1*chance(b,5),4);return;} // often a second, smaller turn right after the first: to see it better
  if(b.aside===1||q<.2)jumpTo(b,.12*s*chance(b,3),-.08+.1*chance(b,4),0,.5+1.6*chance(b,5),2);
  else if(q<.5)lookAt(b,camera.x,camera.y,camera.z,.8+1.8*chance(b,5),1,chance(b,3)<.65?k*(.3+.35*chance(b,6)):0);
  else if(q<.85)jumpTo(b,k*s*(.35+.7*chance(b,3)),-.2+.3*chance(b,4),chance(b,6)<.45?.35*k*s:0,.4+1.2*chance(b,5),1);
  else jumpTo(b,k*s*(.2+.5*chance(b,3)),-.2-k*(.35+.3*chance(b,4)),k*s*(.3+.25*chance(b,6)),.4+.8*chance(b,5),1);
  return;
 }
 const chased=hawk&&hawk.mode!=='circle'&&Math.hypot(hawk.x-b.x,hawk.y-b.y,hawk.z-b.z)<26,proud=run.stars>b.cheers;b.cheers=run.stars;
 if(b.snare>0){if(b.hold<=0)jumpTo(b,1.4*(chance(b,1)-.5),-.5+.8*chance(b,2),.8*(chance(b,3)-.5),.12+.25*chance(b,4),1);return;}
 if(proud&&popups.length){const p=popups[popups.length-1];lookAt(b,p.x,p.y-2,p.z,.55+.3*chance(b,1),1,.35);return;} // and one satisfied look at what it has done
 if(flow||b.dry<.05){ // at what it aims for, then back at what comes out, and so on
  if(b.hold>0&&b.aside)return;const aim=-Math.atan2(b.y,Math.max(4,b.speed*Math.cos(path)*(Math.sqrt(dropPush*dropPush+2*gravity*b.y)-dropPush)/gravity)),s=chance(b,2)<.5?-1:1;
  if(b.aside===2||path<-.6)jumpTo(b,.25*s*chance(b,3),clamp(aim,-1.05,path*.95-.1),0,.7+.9*chance(b,4),path<-.6?0:3);else if(b.aside===3)jumpTo(b,s*(1.3+.5*chance(b,3)),-.65,.2*s,.3+.25*chance(b,4),2);else jumpTo(b,.25*s*chance(b,3),clamp(aim,-1.05,-.45),0,.45+.5*chance(b,4),3);
  return;
 }
 if(!chased)b.wary=0;else if(ripe&&(!b.wary||b.hold<=0&&!b.aside)){b.wary=1;lookAt(b,hawk.x,hawk.y,hawk.z,.22+.2*chance(b,1),1);return;} // over the shoulder: at once when the hawk comes close, then again and again
 const off=ahead-b.lookYaw,up=level-b.lookPitch;
 if(b.aside){if(b.hold<=0&&ripe||Math.abs(off)>1.9||(up>.75||up<-.35)&&!chased)jumpTo(b,ahead*(1+.2*chance(b,1)),level,0,chased?.7+.8*chance(b,2):.7+2.4*chance(b,2)**1.4);return;}
 if((Math.abs(off)>(.34+.14*chance(b,9))||Math.abs(up)>.2)&&(ripe||Math.abs(off)>.62||Math.abs(up)>.35)){jumpTo(b,ahead*(1.05+.25*chance(b,1)),level,0,Math.max(b.hold,.3));return;}
 if(b.hold>0||!ripe||Math.abs(turn)>.5||b.brake>.3||b.tuck>.4||Math.abs(path)>.45)return; // (with the wings shut, at full speed, or on a steep way up or down it looks only where it is going)
 const q=chance(b,3),s=chance(b,4)<.5?-1:1; // a glance: to a side, down at the street with the head on one side, or only a little to check
 // Its eyes sit on the sides of its head, so it need not turn far: 10 to 30 degrees, and only now and then a long look to the side.
 if(q<.45)jumpTo(b,s*(.2+.34*chance(b,5)),level-.12*chance(b,6),0,.3+.6*chance(b,7),1);
 else if(q<.72)jumpTo(b,s*(.14+.3*chance(b,5)),level-.28-.3*chance(b,6),s*(.12+.26*chance(b,8)),.35+.6*chance(b,7),1);
 else if(q<.82)jumpTo(b,s*(.75+.35*chance(b,5)),level-.2*chance(b,6),0,.35+.4*chance(b,7),1);
 else jumpTo(b,s*(.1+.15*chance(b,5)),level-.1*chance(b,6),0,.5+chance(b,7));
}
// ---- And how all that is held right now
function bodyMoves(b){
 const J=joints,{beat,power,fl,br,squirm}=J,t=b.age||0,on=crash?0:1,live=crash?Math.exp(-crash.age*9):1,fast=on*ramp(b.speed,33,48),calm=on*(1-power)*(1-fl)*(1-br),lean=on*(b.vb??b.bank),strain=on*clamp((b.pull??1)-1,-.6,4);
 const drop=on*Math.max(b.tuck||0,.6*fast)*ramp(b.speed,19,33),pump=b.squat*(1+.3*Math.sin(b.flow*21)*ramp(b.flow,.3,.6)),squat=J.squat=on*pump*(1-squirm);
 // The body is lifted, and pushed forwards, while the wings go down, a little after them; it sinks as they go up; and it noses up at the top of the stroke and down at the bottom.
 const h=on*b.heave;
 J.bob=-h*Math.cos(tau*(beat-.17))-on*b.sag+.004*fast*Math.sin(t*113)+squirm*.012*Math.sin(elapsed*43);
 J.surge=-(.45+.85*(b.drive||0))*h*Math.cos(tau*(beat-.08));J.nod=1.1*h*Math.cos(tau*(beat-.04))+.005*fast*Math.sin(t*97+1);J.roll=.012*fast*Math.sin(t*83);
 if(b.idle&&on){J.roll+=.08*wander(t*.45,5);J.nod+=.05*wander(t*.4,6);} // rocking on the air
 J.girth=.6*h*Math.sin(tau*(beat-.05))-.06*drop;
 // The head is the calm point: level with the horizon whatever the body does, up to where the neck can turn no further.
 const bank=(b.vb??b.bank)*1.02+J.roll,pitch=(b.vp??flightPitch())+J.nod,own=camView===2&&b===bird&&!b.idle,over=own?.5*bank:Math.sign(bank)*Math.max(0,Math.abs(bank)-1.13);
 let m00,m01,m02,m10,m11,m12,m20,m21,m22;
 {const a=mix(0,own?clamp(b.lookYaw-(b.crab||0),-.5,1.3):b.lookYaw-(b.crab||0),live), // own: in its own eyes' view the camera rolls with the body, right by the left cheek: the head goes along half the way, and the beak must not come through it
  q=live*b.lookPitch,r=live*(b.lookRoll+over); // live: in a crash it lets go of all that
  const ca=Math.cos(a),sa=Math.sin(a),cq=Math.cos(q),sq=Math.sin(q),cr=Math.cos(r),sr=Math.sin(r),p=live*pitch,l=live*bank,cp=Math.cos(p),sp=Math.sin(p),cl=Math.cos(l),sl=Math.sin(l);
  const a10=-cq*sr,a11=cq*cr,a12=sq,a20=ca*sq*sr-sa*cr,a21=-sa*sr-ca*sq*cr,a22=ca*cq,b10=cp*a10-sp*a20,b11=cp*a11-sp*a21,b12=cp*a12-sp*a22,b00=ca*cr+sa*sq*sr,b01=ca*sr-sa*sq*cr,b02=sa*cq;
  m00=cl*b00-sl*b10;m01=cl*b01-sl*b11;m02=cl*b02-sl*b12;m10=sl*b00+cl*b10;m11=sl*b01+cl*b11;m12=sl*b02+cl*b12;m20=sp*a10+cp*a20;m21=sp*a11+cp*a21;m22=sp*a12+cp*a22;}
 const H=J.head;H[0]=Math.asin(clamp(m02,-1,1));H[1]=Math.atan2(m12,m22);H[2]=-Math.atan2(m01,m00);
 const S=J.spin,sx=m21-m12,sy=m02-m20,sz=m10-m01,n=Math.hypot(sx,sy,sz),all=Math.min(2.3,Math.atan2(n,m00+m11+m22-1)),k=n>1e-5?all/n:.5;S[0]=sx*k;S[1]=sy*k;S[2]=sz*k;
 // It stays where it is while the body rides up and down and nods. In a dive and at full speed it is drawn in between the shoulders, so that head, neck and back make one line; on the brake the neck
 // is stretched up and forwards towards where it is going to land; and it is pressed down when the wings carry a lot.
 // To look to the side or back the neck is held higher: it turns more under the skull than at the shoulders.
 const R=J.reach,cb=Math.cos(bank),sb=Math.sin(bank),z=.26*J.nod,far=on*(1-m22);
 R[0]=.93*z*sb-.03*on*m02;R[1]=-.93*(z*cb+J.bob+on*b.sag)-.042*drop-.012*strain+.03*far+.015*br;R[2]=.93*(.25*cb*J.nod-J.surge)-.03*drop-.01*strain+.035*far+.055*br;
 const lid=clamp(b.lid??1,0,1),film=clamp(b.film??1,0,1);J.film=crash?0:Math.min(1,film/.35,(1-film)/.5);J.lid=crash?0:Math.max(lid<.3?lid/.3:lid<.45?1:(1-lid)/.55,.3*b.squat*ramp(b.flow,.4,.8));
 J.legs=b.legs;J.toes=clamp(J.legs/1.1,0,1);J.stride=J.toes*(.12+.1*Math.sin(t*4.3)+.55*squirm*Math.sin(t*23));
 // The tail makes small corrections all the time in a glide, trembles in fast air, and is lifted out of the way of the poop.
 const T=J.tail,trim=calm*wander(t*1.9,1),trim2=calm*wander(t*1.3,2),wag=on*.17*b.wag*Math.sin(t*66);
 T[0]=clamp(mix(.35,b.tailWide,live)+.035*trim2+.12*squat,.03,1.1);T[1]=live*b.tailLow+.03*trim2-.42*squat-squirm*(.35+.3*(b.gush||0))+.012*fast*Math.sin(t*109);T[2]=live*b.tailTilt+.09*trim+.02*fast*Math.sin(t*127+2)+.4*wag;
 T[3]=.05*trim-.12*on*b.tailTilt+wag+.012*fast*Math.sin(t*91);T[4]=clamp(.35*lean+.8*on*b.tailTilt+.12*trim2,-.45,.45);
 if(crash)dollPose(crash.doll,J,live); // and from then on head, tail and legs hang and swing as ragdoll.js says
}

// ---- Wings
// Struggling in a net: short jerks, one harder than the other, with small rests between them.
const tug=(t,k)=>{const n=Math.floor(t);t-=n;return hash(n,k,41)*Math.max(0,Math.sin(Math.PI*Math.min(1,t*1.5)))**2;};
// A stroke, p from 0 at the top over 1 at the bottom to 2 at the top again. The hand and the tip follow the arm, a little on the way down and a good deal on the way up.
const swing=(p,late)=>Math.cos(Math.PI*(p-late*(.65-.35*Math.sin(Math.PI*p))));
const hump=(p,from,to,late)=>{p=(p-from)/(to-from);if(p<0)p+=2/(to-from);return p<=0||p>=1?0:Math.sin(Math.PI*p**late)**2;};
function wingMoves(b){
 const {beat,hard,down}=joints,t=b.air,flap=b.flap,calm=1-flap,pin=b.pinned,wild=b.panic,swept=b.swept,roll=b.rolling,br=b.brake||0,vee=b.vee||0,strain=clamp((b.pull??1)-1,-.6,4),lean=clamp(b.bank,-1.2,1.2)*(1-br);
 const n=Math.floor(wingPhase/tau),p=beat<down?beat/down:1+(beat-down)/(1-down),slow=clamp(Math.max(hard,(b.depth-.55)/.45),0,1),quick=clamp((b.speed-27)/16,0,1);
 // A clap over the back now and then, when it works its hardest.
 const clap=hash(p<1?n:n+1,7,31)<.4?slow*flap*Math.max(0,Math.cos(Math.PI*p))**6:0;
 for(let k=0;k<2;k++){const side=k?1:-1,W=joints.wings[k];
  // Rolling, the outer wing pushes harder and is more open, and the inner one is drawn in. In a struggle they do not even keep time with each other.
  const inner=Math.max(0,roll*side),outer=Math.max(0,-roll*side),own=.03*(unlike(n,3+k)*2-1)+wild*.35*(unlike(n,9+k)*2-1),pp=p+wild*.16*side*(unlike(n,13)-.5);
  // Folded away: steering in a dive opens one of them a little, and now and then one twitches by itself; in a net both jerk against it.
  const jerk=pin*tug(t*3.7+.45*k,k),twitch=clamp(.5*inner+1.3*Math.max(0,drift(t*2.2,5+k)-.5),0,1)*(1-pin),shut=Math.max(b.tuck*(1-.17*twitch),pin*(.97-.42*jerk)),open=1-shut;
  const A=mix(.62,1.24,clamp((b.depth-.45)/.5,0,1))*(1+own+.32*outer-.26*inner)*open,C=swing(pp,0),S=Math.sin(Math.PI*pp),dn=Math.max(0,S),up=Math.max(0,-S);
  // Gliding: a little above level, a V on a gentle way down, trimmed all the time; the load bends the wing up from the wrist and out.
  const trim=calm*open*(.040*drift(t*2.3,3+k)+.020*drift(t*5.1,7+k)),glide=.12+.36*vee+trim+calm*.014*drift(t*1.7,1),load=strain*open*(1-.5*wild);
  const mid=.10+.05*slow,arm=mix(glide,mid+A*C,flap),hand=mix(glide-.05+.05*vee+trim*.6,mid-.03+A*1.04*swing(pp,.13),flap),tip=mix(glide-.03+.10*vee+trim*1.5,mid+A*1.06*swing(pp,.27),flap);
  // The joints: on the way up the elbow bends first, then the wrist, and the hand is flicked out again just before the top. In a glide speed draws them in, and into a dive the hand closes before the arm.
  const e0=flap*mix(.26,.56,slow)*hump(pp,.86,1.92,.92),w0=flap*mix(.36,.84,slow)*hump(pp,.94,2.02,1.16),arms=ease01((shut-.22)/.78),hands=ease01(shut/.62),turnIn=.10*Math.max(0,lean*side);
  const elbow=1-(1-arms)*(1-.44*swept)*(1-e0)*(1-turnIn-.16*inner)*.95,wrist=1-(1-hands)*(1-.64*swept*(1-.5*flap))*(1-w0)*(1-turnIn-.30*inner)*(.96-.05*calm*(1+drift(t*1.3,11+k)));
  const a=arm*open+.05*load+.16*clap+.5*jerk,h=clamp(hand*open+.11*load+.20*clap+.3*jerk,a-1.1,a+.75);
  W[0]=elbow+quick*shut*.02*Math.sin(t*71+k*2);W[1]=wrist;W[2]=a;W[3]=h;W[4]=clamp(tip*open+.19*load+.22*clap+.2*jerk,h-1.1,h+.75);
  W[5]=(flap*(-mix(.12,.34,slow)*C+.05*slow)+.30*br+.05*clamp(strain/3,0,1))*open;
  W[6]=(flap*A*(.16*dn-.06*up)+.10*inner-.12*outer-.10*br)*open;W[7]=(flap*A*(.62*dn*(1-.5*br)-mix(.35,.85,slow)*up)+.16*inner-.2*outer-trim*2)*open;
  W[8]=(flap*A*(.34*dn-.16*up)+.09*strain+.05*calm)*open;W[9]=Math.min(1,1.1*br+.5*slow*flap*dn+.35*clamp(strain/2,0,1))*open;W[10]=(flap*A*.10*dn+.05*strain+.12*br)*open;
  W[11]=flap*mix(.5,1.05,slow)*up*open;W[12]=ease01((shut-.35)/.55)*(1-.6*jerk-.35*twitch)*mix(.45+.3*quick,1,pin); // in a dive the wings lie along the sides, closer the faster it goes; in a net they are pressed all the way in
  // In a crash all of it lets go within a tenth of a second or two, and the wings swing from their joints as ragdoll.js says.
  if(crash)dollWing(crash.doll,k,W,Math.exp(-crash.age*18));
 }
}
// One wing, written into the thirteen rows from o on. elbow, wrist: how folded they are, from stretched out to folded away; arm, hand, tip: how steeply the parts slope upwards; fore: swung
// forwards; twist, twistTip: front edge down, at the shoulder and at the tip; bend: the feathers' own, upwards; alula: how far that one is lifted; fan: the primaries spread;
// blind: every primary turned on its own shaft; hug: how close it lies to the body (those two are sent by renderBird).
function holdWing(P,o,W){
 const elbow=W[0],wrist=W[1],arm=W[2],hand=W[3],tip=W[4],fore=W[5],twist=W[6],twistTip=W[7],fan=W[10];
 const h=mix(-.49,-1.26,elbow)+fore,r=mix(.62,1.2,elbow)+fore,m=mix(-.14,-1.65,wrist)+fore,last=mix(-.37,-1.66,wrist)+fore+fan;
 const ex=.21*Math.cos(h),ez=.21*Math.sin(h),wx=ex+.3*Math.cos(r),wz=ez+.3*Math.sin(r),mx=wx+.17*Math.cos(m),mz=wz+.17*Math.sin(m),wide=Math.max(wx,mx,mx+.62*Math.cos(last))+.05,step=wide/9;
 let k=o*4;P[k++]=ex;P[k++]=ez;P[k++]=wx;P[k++]=wz;P[k++]=mx;P[k++]=mz;P[k++]=W[8];P[k++]=step;P[k++]=mix(-1.6,-1.54,elbow)+fore*.2;P[k++]=mix(-1.4,-1.57,wrist)+fore*.6+fan*.3;P[k++]=last;P[k++]=W[9];
 let x=.07,y=.165,at=0;const slope=q=>arm+(hand-arm)*ease01((q-wx+.17)/.32)+(tip-hand)*ease01((q-wx-.05)/.55);
 for(let i=0;i<10;i++){
  P[k++]=x;P[k++]=y;P[k++]=slope(at);P[k++]=mix(twist,twistTip,at/wide);
  for(let n=0;n<3;n++){const a=slope(at+step/6);x+=step/3*Math.cos(a);y+=step/3*Math.sin(a);at+=step/3;}
 }
}
