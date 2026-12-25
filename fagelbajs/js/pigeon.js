'use strict';
// How the pigeon moves: from what the flight says (flight.js: speed, bank, how hard the wings push and carry) to every joint of the picture. Only numbers here: no drawing, and nothing that
// the rules or the aim depend on, so all of it can be tried without a browser (test/run.js). renderBird() in render.js sends the result to the card, where BIRD_VS bends the mesh.
// What has to be remembered from one picture to the next lies as plain numbers on the bird itself (restMoves): the replay copies the bird number by number.
const restMoves=()=>({
 beating:0,flap:0,depth:.5,left:0,calm:0,air:0, // the beat: is it on, how much of it shows (0 the glide, 1 the whole stroke), how deep, how many strokes are left at least, how long it has glided, its own clock
 swept:0,pinned:0,rolling:0,panic:0,hard:0,heavy:0}); // how far speed has drawn the hands in, the net the wings, how it rolls just now, how wildly it beats, how hard it climbs or brakes, and that it has just carried a lot
// Once for every step of the flight: the beat goes on, and whatever follows after with a delay of its own.
function movePigeon(b,dt){
 const net=b.snare>0,hit=b.stumble>0,shut=Math.max(b.tuck,net?1:0),br=b.brake||0,load=clamp(((b.pull??1)-1.15)/1.2,0,1),to=(v,at,rate)=>v+(at-v)*(1-Math.exp(-rate*dt));
 b.air+=dt;b.pinned=to(b.pinned,+net,net?16:7);b.rolling=to(b.rolling,clamp((b.rollRate||0)/4.5,-1,1),14);b.panic=to(b.panic,hit?1:.6*(b.squirm||0),hit?30:6);b.hard=to(b.hard,clamp(Math.max(b.climb||0,br),0,1),14);
 b.swept=to(b.swept,ramp(b.speed,11,31)*(1-load)*(1-br),load>.4?13:5);
 // What the flight asks for: beats as long as it pushes or brakes. Chili gives it no rest. In a long level glide it puts in a few in between, as a pigeon does, and a few big ones when a hard pull lets go.
 const n=Math.floor(wingPhase/tau),mad=(b.squirm||0)>.3,work=hit||mad||br>.15||(b.beating?b.effort>.36:b.effort>.4);
 let go=work&&shut<.3,ask=Math.max(clamp((Math.max(b.effort,hit?1:0)-.08)/.92,0,1),mad?.5+.4*unlike(n,2):.45);
 b.heavy=load>.9?1:Math.max(0,b.heavy-dt*1.6);
 if(!go&&shut<.05)if(b.heavy>0&&load<.45&&b.path>-.3){go=true;ask=.85;b.left=2;b.heavy=0;}
  else if(!b.beating){b.calm+=dt;if(b.calm>.55+.9*hash(n,3,17)&&b.speed<16.5&&Math.abs(b.path||0)<.16&&load<.5){go=true;b.left=2+Math.floor(2.5*hash(n,5,17));}}
 beatOn(b,dt,go,ask,shut>.3);
}
// The same in the menu and in the wardrobe, where nobody steers and the bird only hangs in the air: long glides, and now and then a few beats.
function idlePigeon(dt){
 const b=previewLooks()?stageBird:bird;b.air+=dt;b.calm+=b.beating?0:dt;
 const n=Math.floor(wingPhase/tau),go=!b.beating&&b.calm>1.5+1.7*hash(n,3,19);if(go)b.left=3+Math.floor(3*hash(n,5,19));
 beatOn(b,dt,go,.42,false);
}
// The beat itself. From the glide it begins with a quick lift, and it ends only at the top of a stroke: from there the wings come down to where they glide, and settle.
function beatOn(b,dt,go,depth,drop){
 const was=wingPhase/tau,n=Math.floor(was),q=was-n,to=(v,at,rate)=>v+(at-v)*(1-Math.exp(-rate*dt));
 if(go&&!b.beating){b.beating=1;b.calm=0;if(b.flap<.05){b.depth=depth*1.12;if(q<.74)wingPhase=(n+.74)*tau;}}
 if(drop)b.beating=0;
 if(b.beating){b.depth=to(b.depth,depth,go||b.left>0?7:0);b.flap=to(b.flap,1,24);}else b.flap=to(b.flap,0,drop?13:8.5);
 const rate=beatRate(b)/tau*(b.beating?1:.8*clamp((.42-q)/.12,q>.5?1:0,1)),at=wingPhase/tau+rate*dt;
 if(b.beating&&Math.floor(at)>n){b.left--;if(!go&&b.left<=0)b.beating=0;} // the top of a stroke: is there another one to come?
 wingPhase=at*tau;
}

// ---- The beat
// How fast the wings beat, in radians a second. A pigeon hardly changes its pace, only how deep it beats: five or six a second on its way, eight when it climbs or brakes with all it has.
// (In nature it is up to nine. A fifth slower is easier to follow.) At least six pictures go to every beat, whatever the screen manages.
function beatRate(b){
 const n=Math.floor(wingPhase/tau),shown=typeof frameTime==='undefined'?1/60:Math.min(frameTime,1/24);
 return tau*Math.min(mix(5.3,7.6,clamp((b.depth-.45)/.5,0,1))*(1+.5*b.panic*(1-.5*b.depth))*(.95+.1*unlike(n,1)),1/(6*shown));
}
// Where in the beat they are, 0..1, from the top of one stroke to the top of the next. The way down takes a little longer than the way up.
const beatAt=()=>wingPhase/tau-Math.floor(wingPhase/tau);
// No two beats are alike: a number from 0 to 1 that wanders from one beat to the next.
function unlike(n,k){const q=beatAt();return mix(hash(n,k,23),hash(n+1,k,23),q*q*(3-2*q));}
// And no glide is quite still: the same, wandering with time.
function drift(t,k){const n=Math.floor(t);t-=n;return mix(hash(n,k,29),hash(n+1,k,29),t*t*(3-2*t))*2-1;}

// ---- The whole pose, worked out anew for every picture. The table is used again each time: nothing is thrown away while flying.
// beat, power (0 gliding, 1 all it has), hard (0..1, climbing or braking, evened out), down (how much of a beat is the way down), fl (0 wings out, 1 folded away), br (brake), squirm (cramps)
// bob: metres up. head: turn, nod, tilt. legs: how far they hang. tail: how wide, how low, how tilted.
// wings, left and right: elbow, wrist, arm, hand, tip, fore, twist, twistTip, bend, alula, fan, blind, hug (see holdWing)
const joints={beat:0,power:0,hard:0,down:.5,fl:0,br:0,squirm:0,bob:0,head:[0,0,0],legs:0,tail:[0,0,0],wings:[new Float32Array(13),new Float32Array(13)]};
function birdMoves(b){
 const br=joints.br=crash?0:b.brake||0,fl=joints.fl=Math.max(b.fold*(crash?Math.exp(-crash.age*2):1),crash?0:.96*b.pinned);
 joints.squirm=crash?0:b.squirm||0; // chili cramps: the rump bends down and shakes (rumpBend in game.js), and the whole bird trembles
 joints.beat=beatAt();joints.power=b.flap*b.depth;joints.hard=b.hard;joints.down=.57-.05*joints.hard;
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
// Struggling in a net: short jerks, one harder than the other, with small rests between them.
const tug=(t,k)=>{const n=Math.floor(t);t-=n;return hash(n,k,41)*Math.max(0,Math.sin(Math.PI*Math.min(1,t*1.5)))**2;};
// A stroke, p from 0 at the top over 1 at the bottom to 2 at the top again. The hand and the tip follow the arm, a little on the way down and a good deal on the way up.
const swing=(p,late)=>Math.cos(Math.PI*(p-late*(.65-.35*Math.sin(Math.PI*p))));
const hump=(p,from,to,late)=>{p=(p-from)/(to-from);if(p<0)p+=2/(to-from);return p<=0||p>=1?0:Math.sin(Math.PI*p**late)**2;};
function wingMoves(b){
 const {beat,hard,down}=joints,t=b.air,flap=b.flap,calm=1-flap,pin=b.pinned,wild=b.panic,swept=b.swept,roll=b.rolling,br=b.brake||0,vee=b.vee||0,strain=clamp((b.pull??1)-1,-.6,4),lean=clamp(b.bank,-1.2,1.2)*(1-br);
 const n=Math.floor(wingPhase/tau),p=beat<down?beat/down:1+(beat-down)/(1-down),slow=clamp(Math.max(hard,(b.depth-.55)/.45),0,1),quick=clamp((b.speed-22)/14,0,1);
 // A clap over the back now and then, when it works its hardest.
 const clap=hash(p<1?n:n+1,7,31)<.4?slow*flap*Math.max(0,Math.cos(Math.PI*p))**6:0;
 for(let k=0;k<2;k++){const side=k?1:-1,W=joints.wings[k];
  // Rolling, the outer wing pushes harder and is more open, and the inner one is drawn in. In a struggle they do not even keep time with each other.
  const inner=Math.max(0,roll*side),outer=Math.max(0,-roll*side),own=.03*(unlike(n,3+k)*2-1)+wild*.35*(unlike(n,9+k)*2-1),pp=p+wild*.16*side*(unlike(n,13)-.5);
  // Folded away: steering in a dive opens one of them a little, and now and then one twitches by itself; in a net both jerk against it.
  const jerk=pin*tug(t*3.7+.45*k,k),twitch=clamp(.5*inner+1.3*Math.max(0,drift(t*2.2,5+k)-.5),0,1)*(1-pin),shut=Math.max(b.tuck*(1-.17*twitch),pin*(.97-.42*jerk)),open=1-shut;
  const A=mix(.62,1.24,clamp((b.depth-.45)/.5,0,1))*(1+own+.2*outer-.15*inner)*open,C=swing(pp,0),S=Math.sin(Math.PI*pp),dn=Math.max(0,S),up=Math.max(0,-S);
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
  // In a crash all of it lets go within a tenth of a second or two, and the wings hang from their joints as advanceCrash() says.
  if(crash){const j=crash.wings[k],live=Math.exp(-crash.age*9),limp=.1+.9*b.fold*Math.exp(-crash.age*2);for(let i=0;i<13;i++)W[i]=mix(i<2?limp:i<3?j.arm:i<4?j.wrist:i<5?j.tip:0,W[i],live);}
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
 let x=.07,y=.185,at=0;const slope=q=>arm+(hand-arm)*ease01((q-wx+.17)/.32)+(tip-hand)*ease01((q-wx-.05)/.55);
 for(let i=0;i<10;i++){
  P[k++]=x;P[k++]=y;P[k++]=slope(at);P[k++]=mix(twist,twistTip,at/wide);
  for(let n=0;n<3;n++){const a=slope(at+step/6);x+=step/3*Math.cos(a);y+=step/3*Math.sin(a);at+=step/3;}
 }
}
