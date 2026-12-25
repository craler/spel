'use strict';
// How the pigeon moves: from what the flight says (flight.js: speed, bank, how hard the wings push and carry) to every joint of the picture. Only numbers here: no drawing, and nothing that
// the rules or the aim depend on, so all of it can be tried without a browser (test/run.js). renderBird() in render.js sends the result to the card, where BIRD_VS bends the mesh.
// What has to be remembered from one picture to the next lies as plain numbers on the bird itself (restMoves): the replay copies the bird number by number.
const restMoves=()=>({...restBody()});
// Once for every step of the flight: the beat goes on, and whatever follows after with a delay of its own.
function movePigeon(b,dt){wingPhase+=dt*beatRate(b);moveBody(b,dt,elapsed-lastDrop<.12);}
// The same in the menu and in the wardrobe, where nobody steers: the bird hangs in the air, beats a few strokes, glides, and looks around.
function idlePigeon(dt){
 const show=previewLooks(),b=show?stageBird:bird;b.idle=show?.5:1;
 if((b.spell-=dt)<=0){b.beating=1-b.beating;b.spell=(b.beating?1:1.7)+(b.beating?1.1:3)*hash(Math.floor(b.age*60),b.beating,11);}
 b.effort+=((b.beating?.6:.08)-b.effort)*ease(b.beating?8:4,dt);wingPhase+=dt*beatRate(b);moveBody(b,dt,show&&W.slot==='poop',true);
}

// ---- The beat
// How fast the wings beat, in radians a second.
function beatRate(b){return 1.4+20*b.effort+8*b.climb*b.effort+9*(b.brake||0);}
// Where in the beat they are, 0..1, from the top of one stroke to the top of the next. The way down takes a little longer than the way up.
const beatAt=()=>wingPhase/tau-Math.floor(wingPhase/tau);

// ---- The whole pose, worked out anew for every picture. The table is used again each time: nothing is thrown away while flying.
// beat, power (0 gliding, 1 all it has), hard (0..1, climbing or braking), down (how much of a beat is the way down), fl (0 wings out, 1 folded away), br (brake), squirm (cramps)
// bob, surge: metres up and forwards; nod, roll: how much the body noses up and leans. All of it only in the picture, on top of what the flight says.
// head: turn, nod and tilt against the body; spin: the same as one turn round one axis, the axis as long as the turn is large; reach: how far the head is moved; lid: 1 is a closed eye.
// legs: how far they hang; toes: how open they are; stride: how much further forwards the right one is. squat: how far the rump is down; girth: how much the breast swells.
// tail: how wide, how low, how tilted, how far to the side, and how much wider on the right side than on the left.
// wings, left and right: flex, hug, arm, hand, tip, fore, twist, twistTip, bend, y (see holdWing)
const joints={beat:0,power:0,hard:0,down:.5,fl:0,br:0,squirm:0,bob:0,surge:0,nod:0,roll:0,head:[0,0,0],spin:[0,0,0],reach:[0,0,0],lid:0,legs:0,toes:0,stride:0,squat:0,girth:0,tail:[0,0,0,0,0],wings:[new Float32Array(10),new Float32Array(10)]};
function birdMoves(b){
 const br=joints.br=crash?0:b.brake||0,fl=joints.fl=Math.max(b.fold*(crash?Math.exp(-crash.age*2):1),b.snare>0&&!crash?.96:0);
 joints.squirm=crash?0:b.squirm||0; // chili cramps: the rump bends down and shakes (rumpBend in game.js), and the whole bird trembles
 joints.beat=beatAt();joints.power=clamp((b.effort-.08)/.92,0,1);joints.hard=clamp(Math.max(b.climb||0,br),0,1);joints.down=.57-.05*joints.hard;
 bodyMoves(b);wingMoves(b);
 return joints;
}
const ease01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// ---- Body, head, tail and legs
// What they remember. age: how long this bird has been in the air, in seconds.
// idle: 1 in the menu, half of that in the wardrobe, where it does not throw its head about so much that you cannot see what it has on; spell, beating: how long it goes on gliding or beating there.
const restBody=()=>({age:0,idle:0,spell:2,beating:0,heave:0,sag:0,sagV:0, // heave: how far the beat lifts the body; sag: how far it is pressed down in a pull-out, or sinks in a glide in the menu
 lookYaw:0,lookPitch:-.08,lookRoll:0,fromYaw:0,fromPitch:-.08,fromRoll:0,toYaw:0,toPitch:-.08,toRoll:0,jump:1,jumpTime:.1,seen:0,looks:0,hold:1,aside:0,cheers:0,wary:0, // see lookAround
 lid:1,nextBlink:1.5,flow:0,dry:9,squat:0,wag:0, // lid: how far through a blink; flow, dry: how long it has pooped, and how long ago it stopped
 tailWide:.1,tailWideV:0,tailLow:0,tailLowV:0,tailTilt:0,tailTiltV:0,legs:-.46,legsV:0});
// A soft spring: b[x] goes towards `to`, and a little past it if z is below 1. w: how quickly, in radians a second; b[v]: how fast it is going.
function follow(b,x,v,to,w,z,dt){for(let n=Math.ceil(dt*119),h=dt/n;n-->0;){b[v]+=((to-b[x])*w*w-2*z*w*b[v])*h;b[x]+=b[v]*h;}}
// Something that wanders between -1 and 1 and never repeats itself, about once in every whole t.
const wander=(t,seed)=>{const i=Math.floor(t);return 2*mix(hash(i,seed,77),hash(i+1,seed,77),ease01(t-i))-1;};
function moveBody(b,dt,flow,idle){
 const br=b.brake||0,fl=b.fold,v=b.speed,net=b.snare>0,power=clamp((b.effort-.08)/.92,0,1),hard=clamp(Math.max(b.climb||0,br),0,1),quick=ramp(v,12,20),lean=b.vb??b.bank,strain=clamp((b.pull??1)-1,-.6,4);
 b.age+=dt;
 b.heave+=(power*(.026+.024*hard)*(1-.5*quick)*(1-fl)-b.heave)*ease(9,dt);idle?follow(b,'sag','sagV',b.beating?-.07:.06,2.4,.7,dt):follow(b,'sag','sagV',.016*strain,13,.5,dt);
 // The poop is an effort: the rump goes down, more the longer it lasts, and afterwards the tail is shaken.
 if(flow){b.flow+=dt;b.dry=0;}else{if(!b.dry)b.wag=Math.min(1,.3+b.flow);b.dry+=dt;if(b.dry>.3)b.flow=0;}
 b.squat+=((flow?Math.min(1,.4+1.1*b.flow):0)-b.squat)*ease(flow?16:7,dt);b.wag=Math.max(0,b.wag-dt*2.4);
 // The tail: closed in fast flight, open in slow, wide on the brake and when the wings have to carry a lot. It twists with the roll and evens out.
 const slow=1-ramp(v,6,13);
 follow(b,'tailWide','tailWideV',Math.min(1.05,.06+.1*(1-quick)*(1-fl)+(.35*slow+.3*(b.climb||0)*power+.3*Math.abs(lean)*(1-.5*quick)+.3*clamp(strain/2.5,0,1))*(1-fl)+.85*br+.3*(b.squirm||0)),13,.6,dt);
 follow(b,'tailLow','tailLowV',.42*br+.16*slow*(1-br)+.1*(b.climb||0)*power+.1*(b.vee||0)-.05*clamp(b.pathRate||0,-2,2)*(1-br),12,.55,dt);
 follow(b,'tailTilt','tailTiltV',clamp(.085*(b.rollRate||0),-.5,.5)*(1-.6*fl)+.16*lean,17,.6,dt);
 // The legs: up in the belly feathers in fast flight, just showing in slow flight, forwards and down on the brake. They are heavy and dangle.
 const hit=b.stumble>stumbleTime*.65;
 follow(b,'legs','legsV',(net?.9+.25*Math.sin(b.age*9):hit?1.2:-.46+(.65*(1-ramp(v,8,13))+.3*(b.climb||0)*power)*(1-fl)+1.25*ease01(br*1.4))+.05*clamp(strain,0,4)*br,hit?26:9.5,.38,dt);
 lookAround(b,dt,flow,idle);
}
// Where the pigeon looks. The head holds its gaze still in the world while the body turns under it, and then jumps, in about a tenth of a second, to the next thing: in a turn ahead of
// the body, again and again, and in level flight now and then to a side or down at the street. lookYaw is counted from the way the body is heading, lookPitch and lookRoll from the horizon.
function jumpTo(b,yaw,pitch,roll,hold,aside=0){
 const far=Math.hypot(yaw-b.lookYaw,pitch-b.lookPitch,.6*(roll-b.lookRoll));b.hold=hold;b.aside=aside;if(far<.04)return;
 b.fromYaw=b.lookYaw;b.fromPitch=b.lookPitch;b.fromRoll=b.lookRoll;b.toYaw=yaw;b.toPitch=pitch;b.toRoll=roll;b.jump=0;b.jumpTime=.055+.065*far;b.looks++;
 if(far>.6&&dice(b,3)<.6&&b.lid>=1)b.lid=0; // birds like to blink while the picture moves anyway
}
// Turned towards something in the world. An eye sits on the side of the head, so what is not straight ahead is looked at with one of them.
function lookAt(b,x,y,z,hold,aside,roll=0){
 const dx=x-b.x,dy=y-b.y-.3,dz=z-b.z,to=wrap(Math.atan2(dx,dz)-b.angle+Math.PI,tau)-Math.PI,up=Math.atan2(dy,Math.hypot(dx,dz)),side=Math.sign(to)||1;
 jumpTo(b,Math.abs(to)<.7?to:side*clamp(Math.abs(to)-.95,.5,2.2),clamp(up*.6,-1,.6),roll*side,hold,aside);
}
const dice=(b,n)=>hash(b.looks,n,Math.floor(b.age*60)); // never Math.random in what is drawn
function lookAround(b,dt,flow,idle){
 const spun=wrap(b.angle-b.seen+Math.PI,tau)-Math.PI;b.seen=b.angle;b.lookYaw-=spun;b.fromYaw-=spun;b.toYaw-=spun;
 if((b.nextBlink-=dt)<0){b.nextBlink=1.6+4.5*dice(b,7);if(b.lid>=1)b.lid=0;}
 b.lid=Math.min(1,b.lid+dt/.17);b.hold-=dt;
 if(b.jump<1){b.jump=Math.min(1,b.jump+dt/b.jumpTime);const k=ease01(b.jump);b.lookYaw=mix(b.fromYaw,b.toYaw,k);b.lookPitch=mix(b.fromPitch,b.toPitch,k);b.lookRoll=mix(b.fromRoll,b.toRoll,k);return;}
 const beat=beatAt(),ripe=b.effort<.3||beat>.38&&beat<.68; // a flying pigeon jumps with its head as the wings turn from down to up
 const path=b.path||0,turn=b.turn||0,ahead=clamp(turn*.3,-.75,.75),level=path>0?.3*path-.07:path*mix(.4,.95,ramp(-path,.3,1))-.07;
 if(idle){ // it has all the time in the world: looks ahead, at you, at something to the side, at the street
  if(b.hold>0)return;const q=dice(b,1),s=dice(b,2)<.5?-1:1,k=b.idle;
  if(b.aside===1||q<.2)jumpTo(b,.12*s*dice(b,3),-.08+.1*dice(b,4),0,.5+1.6*dice(b,5),2);
  else if(q<.5)lookAt(b,camera.x,camera.y,camera.z,.8+1.8*dice(b,5),1,dice(b,3)<.4?.4:0);
  else if(q<.85)jumpTo(b,k*s*(.35+.7*dice(b,3)),-.2+.3*dice(b,4),dice(b,6)<.3?.3*s:0,.4+1.2*dice(b,5),1);
  else jumpTo(b,k*s*(.2+.5*dice(b,3)),-.2-k*(.35+.3*dice(b,4)),.25*s,.4+.8*dice(b,5),1);
  return;
 }
 const chased=hawk&&hawk.mode!=='circle'&&Math.hypot(hawk.x-b.x,hawk.y-b.y,hawk.z-b.z)<26,proud=run.stars>b.cheers;b.cheers=run.stars;
 if(b.snare>0){if(b.hold<=0)jumpTo(b,1.4*(dice(b,1)-.5),-.5+.8*dice(b,2),.8*(dice(b,3)-.5),.12+.25*dice(b,4),1);return;}
 if(proud&&popups.length){const p=popups[popups.length-1];lookAt(b,p.x,p.y-2,p.z,.55+.3*dice(b,1),1,.35);return;} // and one satisfied look at what it has done
 if(flow||b.dry<.05){ // at what it aims for, then back at what comes out, and so on
  if(b.hold>0&&b.aside)return;const aim=-Math.atan2(b.y,Math.max(4,b.speed*Math.cos(path)*(Math.sqrt(36+2*gravity*b.y)-6)/gravity)),s=dice(b,2)<.5?-1:1;
  if(b.aside===2||path<-.6)jumpTo(b,.25*s*dice(b,3),clamp(aim,-1.05,path*.95-.1),0,.7+.9*dice(b,4),path<-.6?0:3);else if(b.aside===3)jumpTo(b,s*(1.3+.5*dice(b,3)),-.65,.2*s,.3+.25*dice(b,4),2);else jumpTo(b,.25*s*dice(b,3),clamp(aim,-1.05,-.45),0,.45+.5*dice(b,4),3);
  return;
 }
 if(!chased)b.wary=0;else if(ripe&&(!b.wary||b.hold<=0&&!b.aside)){b.wary=1;lookAt(b,hawk.x,hawk.y,hawk.z,.22+.2*dice(b,1),1);return;} // over the shoulder: at once when the hawk comes close, then again and again
 const off=ahead-b.lookYaw,up=level-b.lookPitch;
 if(b.aside){if(b.hold<=0&&ripe||Math.abs(off)>1.9)jumpTo(b,ahead*(1+.2*dice(b,1)),level,0,chased?.7+.8*dice(b,2):.5+2.2*dice(b,2)**1.5);return;}
 if((Math.abs(off)>(.34+.14*dice(b,9))||Math.abs(up)>.2)&&(ripe||Math.abs(off)>.62||Math.abs(up)>.35)){jumpTo(b,ahead*(1.05+.25*dice(b,1)),level,0,Math.max(b.hold,.3));return;}
 if(b.hold>0||!ripe||Math.abs(turn)>.5||b.brake>.3)return;
 const q=dice(b,3),s=dice(b,4)<.5?-1:1; // a glance: to a side, down at the street with the head on one side, or only a little to check
 if(q<.45)jumpTo(b,s*(.45+.7*dice(b,5)),level-.25*dice(b,6),0,.22+.5*dice(b,7),1);
 else if(q<.8)jumpTo(b,s*(.25+.6*dice(b,5)),level-.4-.4*dice(b,6),s*(.15+.35*dice(b,8)),.28+.6*dice(b,7),1);
 else jumpTo(b,s*(.1+.15*dice(b,5)),level-.1*dice(b,6),0,.4+dice(b,7));
}
// ---- And how all that is held right now
function bodyMoves(b){
 const J=joints,{beat,power,fl,br,squirm}=J,t=b.age||0,on=crash?0:1,live=crash?Math.exp(-crash.age*9):1,fast=on*ramp(b.speed,27,40),calm=on*(1-power)*(1-fl)*(1-br),lean=on*(b.vb??b.bank),strain=on*clamp((b.pull??1)-1,-.6,4);
 const drop=on*Math.max(b.tuck||0,.6*fast)*ramp(b.speed,15,28),pump=b.squat*(1+.3*Math.sin(b.flow*21)*ramp(b.flow,.3,.6)),squat=J.squat=on*pump*(1-squirm);
 // The body is lifted, and pushed forwards, while the wings go down, a little after them; it sinks as they go up; and it noses up at the top of the stroke and down at the bottom.
 const h=on*b.heave;
 J.bob=-h*Math.cos(tau*(beat-.17))-on*b.sag+.004*fast*Math.sin(t*113)+squirm*.012*Math.sin(elapsed*43);
 J.surge=-.4*h*Math.cos(tau*(beat-.08));J.nod=1.1*h*Math.cos(tau*(beat-.04))+.005*fast*Math.sin(t*97+1);J.roll=.012*fast*Math.sin(t*83);
 if(b.idle&&on){J.roll+=.08*wander(t*.45,5);J.nod+=.05*wander(t*.4,6);} // rocking on the air
 J.girth=.6*h*Math.sin(tau*(beat-.05))-.06*drop;
 // The head is the calm point: level with the horizon whatever the body does, up to where the neck can turn no further.
 const bank=(b.vb??b.bank)*1.02+J.roll,pitch=(b.vp??flightPitch())+J.nod,own=camView===2&&b===bird&&!b.idle,over=own?.5*bank:Math.sign(bank)*Math.max(0,Math.abs(bank)-1.13);
 let m00,m01,m02,m10,m11,m12,m20,m21,m22;
 {const a=mix(crash?.9*Math.sin(crash.age*7)*Math.exp(-crash.age*.7):0,own?clamp(b.lookYaw,-.5,1.3):b.lookYaw,live), // own: in its own eyes' view the camera rolls with the body, right by the left cheek: the head goes along half the way, and the beak must not come through it
  q=mix(-.5,b.lookPitch,live),r=live*(b.lookRoll+over); // live: in a crash it lets go of all that, and the head lolls
  const ca=Math.cos(a),sa=Math.sin(a),cq=Math.cos(q),sq=Math.sin(q),cr=Math.cos(r),sr=Math.sin(r),p=live*pitch,l=live*bank,cp=Math.cos(p),sp=Math.sin(p),cl=Math.cos(l),sl=Math.sin(l);
  const a10=-cq*sr,a11=cq*cr,a12=sq,a20=ca*sq*sr-sa*cr,a21=-sa*sr-ca*sq*cr,a22=ca*cq,b10=cp*a10-sp*a20,b11=cp*a11-sp*a21,b12=cp*a12-sp*a22,b00=ca*cr+sa*sq*sr,b01=ca*sr-sa*sq*cr,b02=sa*cq;
  m00=cl*b00-sl*b10;m01=cl*b01-sl*b11;m02=cl*b02-sl*b12;m10=sl*b00+cl*b10;m11=sl*b01+cl*b11;m12=sl*b02+cl*b12;m20=sp*a10+cp*a20;m21=sp*a11+cp*a21;m22=sp*a12+cp*a22;}
 const H=J.head;H[0]=Math.asin(clamp(m02,-1,1));H[1]=Math.atan2(m12,m22);H[2]=-Math.atan2(m01,m00);
 const S=J.spin,sx=m21-m12,sy=m02-m20,sz=m10-m01,n=Math.hypot(sx,sy,sz),all=Math.min(2.3,Math.atan2(n,m00+m11+m22-1)),k=n>1e-5?all/n:.5;S[0]=sx*k;S[1]=sy*k;S[2]=sz*k;
 // It stays where it is while the body rides up and down and nods; in a dive it is stretched forwards, and pressed down into the shoulders when the wings carry a lot.
 // To look to the side or back the neck is held higher: it turns more under the skull than at the shoulders.
 const R=J.reach,cb=Math.cos(bank),sb=Math.sin(bank),z=.3*J.nod,far=on*(1-m22);
 R[0]=.93*z*sb-.03*on*m02;R[1]=-.93*(z*cb+J.bob+on*b.sag)-.045*drop-.012*strain+.035*far;R[2]=.93*(.27*cb*J.nod-J.surge)+.05*drop-.01*strain+.06*far;
 const lid=clamp(b.lid??1,0,1);J.lid=crash?0:Math.max(lid<.3?lid/.3:lid<.45?1:(1-lid)/.55,.3*b.squat*ramp(b.flow,.4,.8));
 J.legs=crash?mix(1.5+.4*Math.sin(crash.age*5),b.legs,live):b.legs;J.toes=clamp(J.legs/1.1,0,1);J.stride=J.toes*(.12+.1*Math.sin(t*4.3));
 // The tail makes small corrections all the time in a glide, trembles in fast air, and is lifted out of the way of the poop.
 const T=J.tail,trim=calm*wander(t*1.9,1),trim2=calm*wander(t*1.3,2),wag=on*.17*b.wag*Math.sin(t*66);
 T[0]=clamp(mix(.35,b.tailWide,live)+.035*trim2+.12*squat,.03,1.1);T[1]=live*b.tailLow+.03*trim2-.42*squat+.012*fast*Math.sin(t*109);T[2]=live*b.tailTilt+.09*trim+.02*fast*Math.sin(t*127+2)+.4*wag;
 T[3]=.05*trim-.12*on*b.tailTilt+wag+.012*fast*Math.sin(t*91);T[4]=clamp(.35*lean+.8*on*b.tailTilt+.12*trim2,-.45,.45);
}

// ---- Wings
// They show the work: raised in a V on a gentle way down, bent upwards when they have to pull (see pose in flight.js).
function wingMoves(b){
 const {beat,power,hard,down,fl,br}=joints,vee=crash?0:b.vee||0,strain=crash?0:clamp((b.pull??1)-1,-.6,4),live=crash?Math.exp(-crash.age*9):1,lean=crash?0:b.vb??b.bank,hug=ease01((fl-.4)/.55);
 const wave=q=>{q-=Math.floor(q);return q<down?Math.cos(Math.PI*q/down):-Math.cos(Math.PI*(q-down)/(1-down));},rise=q=>{q-=Math.floor(q);return q<down?0:Math.sin(Math.PI*(q-down)/(1-down));};
 // The stroke: deep, with the front edge down on the way down; on the way up the wrist leads, the hand folds and trails, and is flung open again at the top. The tip lags behind the arm all the way.
 const deep=(.05+1.13*power*(1.7-.7*power))*(1-fl),mid=.12+.4*vee,go=Math.min(1,power*2.2),press=Math.sqrt(Math.max(0,1-Math.abs(wave(beat-.02))))*(beat<down?1:0);
 const arm=(mid+deep*wave(beat))*(1-fl)+.05*strain,hand=(mid-.05+.05*vee+deep*1.04*wave(beat-.075))*(1-fl)+.12*strain,tip=(mid-.02+.1*vee+deep*1.06*wave(beat-.14))*(1-fl)+.2*strain;
 const fold=(.30+.22*hard)*go*rise(beat+.05)**1.2,fore=-(.08+.13*hard)*deep*wave(beat)+.28*br;
 for(let k=0;k<2;k++){const side=k?1:-1,j=crash?.wings[k],flex=1-(1-fl)*(1-fold)*(1-.05-.16*Math.max(0,lean*side)*(1-br)),m=(a,b)=>j?mix(a,b,live):b,W=joints.wings[k];
  W[0]=m(.1+.9*fl,flex);W[1]=hug;W[2]=m(j?.arm,arm);W[3]=m(j?.wrist,hand);W[4]=m(j?.tip,tip);W[5]=m(0,fore);W[6]=m(0,(.12*press-.10*rise(beat))*deep);W[7]=m(0,(.45*press-.5*rise(beat))*deep);W[8]=m(0,.16*press*deep-.1*rise(beat)*deep+.05*strain);W[9]=mix(m(.101,.15),.2,hug);}
}
// One wing, written into the thirteen rows from o on. flex: how folded the joints are, from stretched out to folded away; hug: how close it lies to the body; arm, hand, tip: how steeply
// the parts slope upwards; fore: swung forwards; twist, twistTip: front edge down, at the shoulder and at the tip; bend: the feathers' own, upwards; y: how high up the shoulder sits.
function holdWing(P,o,[flex,hug,arm,hand,tip,fore,twist,twistTip,bend,y]){
 const far=1-(1-flex)**1.6,h=mix(-.49,-1.26,flex)+fore,r=mix(.62,1.2,flex)+fore,m=mix(-.14,-1.65,far)+fore,last=mix(-.37,-1.66,far)+fore;
 const ex=.21*Math.cos(h),ez=.21*Math.sin(h),wx=ex+.3*Math.cos(r),wz=ez+.3*Math.sin(r),mx=wx+.17*Math.cos(m),mz=wz+.17*Math.sin(m),wide=Math.max(wx,mx,mx+.62*Math.cos(last))+.05,step=wide/9;
 let k=o*4;P[k++]=ex;P[k++]=ez;P[k++]=wx;P[k++]=wz;P[k++]=mx;P[k++]=mz;P[k++]=bend;P[k++]=step;P[k++]=mix(-1.6,-1.54,flex)+fore*.2;P[k++]=mix(-1.4,-1.57,flex)+fore*.6;P[k++]=last;P[k++]=0;
 let x=.089,at=0;const slope=q=>mix(arm+(hand-arm)*ease01((q-wx+.17)/.32)+(tip-hand)*ease01((q-wx-.05)/.55),-.3-1.2*ease01(q/.17),hug);
 for(let i=0;i<10;i++){
  P[k++]=x;P[k++]=y;P[k++]=slope(at);P[k++]=mix(twist,twistTip,at/wide);
  for(let n=0;n<3;n++){const a=slope(at+step/6);x+=step/3*Math.cos(a);y+=step/3*Math.sin(a);at+=step/3;}
 }
}
