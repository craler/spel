'use strict';
// How the pigeon moves: from what the flight says (flight.js: speed, bank, how hard the wings push and carry) to every joint of the picture. Only numbers here: no drawing, and nothing that
// the rules or the aim depend on, so all of it can be tried without a browser (test/run.js). renderBird() in render.js sends the result to the card, where BIRD_VS bends the mesh.
// What has to be remembered from one picture to the next lies as plain numbers on the bird itself (restMoves): the replay copies the bird number by number.
const restMoves=()=>({});
// Once for every step of the flight: the beat goes on, and whatever follows after with a delay of its own.
function movePigeon(b,dt){wingPhase+=dt*beatRate(b);}
// The same in the menu and in the wardrobe, where nobody steers and the bird only hangs in the air.
function idlePigeon(dt){wingPhase+=dt*3;}

// ---- The beat
// How fast the wings beat, in radians a second.
function beatRate(b){return 1.4+20*b.effort+8*b.climb*b.effort+9*(b.brake||0);}
// Where in the beat they are, 0..1, from the top of one stroke to the top of the next. The way down takes a little longer than the way up.
const beatAt=()=>wingPhase/tau-Math.floor(wingPhase/tau);

// ---- The whole pose, worked out anew for every picture. The table is used again each time: nothing is thrown away while flying.
// beat, power (0 gliding, 1 all it has), hard (0..1, climbing or braking), down (how much of a beat is the way down), fl (0 wings out, 1 folded away), br (brake), squirm (cramps)
// bob: metres up. head: turn, nod, tilt. legs: how far they hang. tail: how wide, how low, how tilted.
// wings, left and right: flex, hug, arm, hand, tip, fore, twist, twistTip, bend, y (see holdWing)
const joints={beat:0,power:0,hard:0,down:.5,fl:0,br:0,squirm:0,bob:0,head:[0,0,0],legs:0,tail:[0,0,0],wings:[new Float32Array(10),new Float32Array(10)]};
function birdMoves(b){
 const br=joints.br=crash?0:b.brake||0,fl=joints.fl=Math.max(b.fold*(crash?Math.exp(-crash.age*2):1),b.snare>0&&!crash?.96:0);
 joints.squirm=crash?0:b.squirm||0; // chili cramps: the rump bends down and shakes (rumpBend in game.js), and the whole bird trembles
 joints.beat=beatAt();joints.power=clamp((b.effort-.08)/.92,0,1);joints.hard=clamp(Math.max(b.climb||0,br),0,1);joints.down=.57-.05*joints.hard;
 bodyMoves(b);wingMoves(b);
 return joints;
}
const ease01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// ---- Body, head, tail and legs
function bodyMoves(b){
 const {beat,power,fl,br,squirm}=joints,strain=crash?0:clamp((b.pull??1)-1,-.6,4),live=crash?Math.exp(-crash.age*9):1,lean=crash?0:b.vb??b.bank,vee=crash?0:b.vee||0;
 joints.bob=(crash?0:-.03*Math.cos(tau*(beat-.1))*b.effort)+squirm*.012*Math.sin(elapsed*43); // the body rides up on the way down of the wings
 // The head turns on the neck: into a turn, down at the target while spraying, and in small glances of its own. It keeps more level than the body does.
 const H=joints.head;H[0]=crash?.9*Math.sin(crash.age*7)*Math.exp(-crash.age*.7):b.lookYaw;H[1]=crash?-.5:b.lookPitch;H[2]=crash?0:clamp((b.vb??b.bank)*.5,-.6,.6); // in a crash the head lolls
 joints.legs=crash?1.5*(1-live):1.1*br;
 const T=joints.tail;T[0]=Math.min(1.05,.10+.05*(1-power)*(1-fl)+.5*Math.abs(lean)*(1-fl)+.8*br+.12*(b.climb||0)*power+.12*clamp(strain/2,0,1)+.3*squirm);T[1]=.4*br+.1*vee;T[2]=.35*lean;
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
