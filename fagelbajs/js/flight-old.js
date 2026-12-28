'use strict';
// Ways to fly that can be compared in the air on the test site (F, or the button). Players get the first.
// 'Förra' is the flight before it was built on forces: a turn cost nothing and began almost at once.
// When the choice is made: delete this file, its script tag, the button, and `flightTry` in flyBird().
const flightTries=[
 ['Ny',FLIGHT,flyStep],
 ['Tyngre',{...FLIGHT,roll:5.8,rollFast:3.6,turnRate:84,turnFade:.95,turnCost:7,lift:9,noseIn:30,rushFlap:30,rushOut:.05},flyStep],
 ['Förra',{...FLIGHT,roll:13.5,rollFast:12.5,turnFade:.48,turnCost:.19,snap:15,rushFlap:30,rushOut:.2},flyStepBefore]];
let flightTry=0;
function swapFlight(){flightTry=(flightTry+1)%flightTries.length;bird.crab=bird.crabRate=bird.level=0;$('flight-swap').textContent='Flygning: '+flightTries[flightTry][0].toLowerCase();feedLine('FLYGNING: '+flightTries[flightTry][0].toUpperCase());}
function flyStepBefore(b,dt,{steer,pitch,dive,net,lost,time},F){
 const g=gravity,v=b.speed,brake=b.brake||0,over=Math.max(0,v-F.cruise);
 // Shift: speed. The wings only fold all the way when it goes steeply down as well.
 b.boost+=((dive?1:0)-b.boost)*ease(dive?14:7,dt);if(dive)b.spent=1;else b.spent*=Math.exp(-dt*.3);
 const plunge=dive?Math.max(ramp(-pitch,.2,.7),ramp(-b.path,.42,.75)):0;b.tuck+=(plunge-b.tuck)*ease(plunge>b.tuck?F.tuckIn:F.tuckOut,dt);
 const open=1-b.tuck;
 // -- Left and right: the stick asks for a turn, the turn needs a bank, the bird rolls there, and the bank turns it.
 const most=Math.min(F.turnMost,F.turnRate*Math.pow(F.cruise/Math.max(v,3),F.turnFade))*DEG*(1-.12*lost)*(1-.4*b.tuck)*(1+F.waryTight*b.tight);
 const shyBank=mix(F.waryBank,F.waryMost,b.tight)*DEG,shy=clamp(Math.atan(b.shy*Math.max(0,1-2*Math.abs(steer))*most*v/g),-shyBank,shyBank);
 const bankTo=clamp(Math.atan(steer*most*v/g)+shy,-1.32,1.32)+lost*(.16*Math.sin(time*4.7)+.1*Math.sin(time*11.3));
 {const w=mix(F.roll,F.rollFast,clamp(over/26,0,1)),x=b.bank*1.02-bankTo,e=Math.exp(-w*dt),k=(b.rollRate+w*x)*dt; // a critically damped spring, solved exactly
  b.bank=(bankTo+(x+k)*e)/1.02;b.rollRate=(b.rollRate-w*k)*e;}
 b.turn=clamp(g*Math.tan(clamp(b.bank*1.02,-1.4,1.4))/Math.max(v,3),-3.2,3.2);
 // -- Up and down: the stick asks for an angle, the path bends there. How sharply it can bend depends on the speed.
 let to=(dive?(pitch<0?mix(-F.rushAngle,-F.tuckAngle,-pitch):mix(-F.rushAngle,F.rushClimb,pitch)):pitch<0?pitch*F.diveAngle:pitch*mix(F.climbAngle-5*lost,F.zoomAngle,ramp(v,F.zoomFrom,F.zoomTo)))*DEG;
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
   b.late=pushed?clamp(1-(room-.4-curve/F.pullSoft-v*down*.14)/(v*down*F.late),0,1):clamp(1-(room-curve/F.pullSoft)/(v*down*.18),0,1);
  }
  if(to>0)to=Math.min(to,Math.acos(clamp(1-Math.max(0,F.ceiling-b.y)*46/(v*v),0,1)));
  to+=lost*.05*Math.sin(time*6.1);
 }
 const downMost=Math.min((net?F.netRate:dive?F.tuckRate:F.pushRate)*DEG,F.push/v+.4),asked=Math.max(least,clamp((to-b.path)*F.settle,-downMost,upMost));
 b.pathRate+=((asked>0?asked*open:asked)-b.pathRate)*ease(snap,dt); // folded wings cannot pull
 const was=b.path;b.path=clamp(b.path+b.pathRate*dt,-1.45,1.45);
 // -- The energy budget.
 const fall=-g*Math.sin((was+b.path)/2),fast=dive&&!net&&brake<.1,diving=pushed&&!net&&brake<.1;
 let air=(F.drag+F.d1*over+F.d2*over*over)*mix(1,F.tuckDrag,b.tuck);
 if(diving&&b.path<=0&&v<30)air=Math.min(air,Math.max(0,fall)); // tipping over never costs speed
 if(!dive&&!pushed)air+=F.rushOut*over*b.spent; // out of speed mode
 const drag=air+F.turnCost*Math.abs(b.turn)*Math.max(0,v-9)+F.pullCost*Math.max(0,b.pathRate)*v
  +Math.min(F.brakeMost,brake*(F.brakeBase*ramp(v,F.slowest,F.slowest+2.5)+F.brakeGrip*Math.max(0,v-F.slowest)))+(net?1.6*Math.max(0,v-F.netSpeed):0);
 // The wings give what it takes to hold the speed aimed for, as far as they can. In level flight they do it in bursts:
 // glide until a little speed is lost, beat until it is back.
 const goal=mix(F.cruise,F.climbSpeed,clamp(pitch,0,1)),can=F.flap*(1-.08*lost)*(1-ramp(v,F.flapFrom,F.flapTo))*open;
 let push=diving||net?0:clamp((goal-v)*3+drag-fall,0,can)*(1-brake);
 if(!diving&&!net&&pitch<=.05&&Math.abs(b.path)<.16){
  if(v<F.cruise-b.lazy)b.beatOn=1;else if(v>F.cruise+.12&&b.beatOn){b.beatOn=0;b.lazy=.35+.5*Math.random();}
  push=b.beatOn?clamp((F.cruise+.5-v)*1.6+drag,0,can)*(1-brake):0;
 }else if(!diving)b.beatOn=1;
 if(fast)push=clamp((F.rushSpeed-v)*5+drag-fall,0,F.rushFlap)*(1-.08*lost)*open;
 b.push=push;b.speed=clamp(v+(fall-drag+push)*dt,F.slowest*.8,70);
 // -- Move, along the middle of the step.
 b.angle+=b.turn*dt;
 const mid=(was+b.path)/2,sp=(v+b.speed)/2,flat=sp*Math.cos(mid)*dt,a=b.angle-b.turn*dt/2;
 b.x+=Math.sin(a)*flat;b.z+=Math.cos(a)*flat;b.y+=sp*Math.sin(mid)*dt;
 pose(b,dt,{pitch,dive,net,diving,asked,to},F);
}
