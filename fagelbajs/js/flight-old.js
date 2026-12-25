'use strict';
// The flight as it was before v2, kept only so that the two can be compared in the air on the test site (F, or the button).
// When the new flight goes live: delete this file, its script tag, and every line that mentions oldFlight.
let oldFlight=false;
function swapFlight(){
 const b=bird,f=forwardSpeed();oldFlight=!oldFlight;
 if(oldFlight){b.fold=b.tuck;b.vpv=b.vbv=0;b.flare=0;b.pull=1;b.vee=0;b.late=0;}
 else{b.speed=Math.max(5,Math.hypot(f,b.vy));b.path=Math.asin(clamp(b.vy/b.speed,-.94,.94));b.pathRate=b.rollRate=b.nose=b.sweep=0;b.tuck=b.fold;b.vySet=b.vy;}
 $('flight-swap').textContent='Flygning: '+(oldFlight?'gamla':'nya');feedLine(oldFlight?'GAMLA FLYGNINGEN':'NYA FLYGNINGEN');
}
function oldRush(){return bird.fold*clamp((Math.hypot(oldForwardSpeed(),bird.vy)-9)/40,.2,1);}
function oldForwardSpeed(){
 // As the dive develops, the speed gained from falling goes mostly downwards.
 const tuckDive=bird.fold*clamp(-bird.vy/25,0,1);
 const horizontalFraction=1-Math.max(.925*bird.steep,.94*tuckDive);
 return bird.speed*horizontalFraction*Math.cos(bird.climb*1.31);
}
function oldRawPitch(){
 const pathAngle=Math.atan2(bird.vy,oldForwardSpeed());
 if(pathAngle<0)return pathAngle;
 return Math.max(pathAngle*.82,bird.climb>.01?1.33*bird.climb:-Math.PI/2);
}
function oldPitchTarget(){const raw=oldRawPitch(),b=bird.brake||0;return b>0?Math.min(raw+b*.95,Math.max(raw,1.3)):raw;}
function flyOld(b,dt,{steer,pitch,dive,net,lost:ragged}){
 if(net){b.vy-=13*dt;b.speed=Math.max(9,b.speed-9*dt);}
 b.fold=mix(b.fold,+dive,1-Math.exp(-dt*(dive?4.5:3)));b.tuck=b.fold;
 const wobble=ragged*(.16*Math.sin(elapsed*4.7)+.1*Math.sin(elapsed*11.3));
 b.bank=mix(b.bank,steer+wobble,1-Math.exp(-dt*5));b.turn=b.bank*(1.52-.44*b.fold)*(1-.12*ragged);b.angle+=b.turn*dt;
 b.steep+=clamp(clamp(-pitch,0,1)-b.steep,-dt*(pitch>0?2.4:1.45),dt*1.1);
 const diveCurve=b.steep*(.62+.38*b.steep),upLimit=clamp((82-b.y)/9,0,1),targetClimb=dive?0:clamp(pitch,0,1);
 b.climb=mix(b.climb,targetClimb,1-Math.exp(-dt*(targetClimb?.92:2.7)));
 const stallSoftness=clamp((b.climb-.87)/.13,0,1);
 const wantedVy=ragged*1.4*Math.sin(elapsed*6.1)+(19-2.6*ragged)*Math.sin(1.31*b.climb)*upLimit*(1-.60*stallSoftness)-40*diveCurve+b.brake*clamp(b.speed-8,0,30)*.3;
 const sink=wantedVy-40*diveCurve*(-.04-.6*b.brake),pull=(sink-b.vy)*mix(2.7,3.4,clamp(-b.vy/30,0,1));
 b.vy=clamp(b.vy+(dive?-27*b.fold-.53*b.vy:Math.max(pull,-21*(1-.5*b.brake)))*dt,-51,27);
 b.y+=b.vy*dt;
 b.nextFlap=(b.nextFlap??2)-dt;b.burst=Math.max(0,(b.burst||0)-dt);
 if(b.nextFlap<=0){b.burst=.4+.55*Math.random();b.nextFlap=1.8+4*Math.random();}
 const effort=Math.max(b.brake*.95,dive?0:pitch>.05?Math.max(.4,pitch):pitch<-.05?0:b.burst>0?.8:.1);
 b.effort=mix(b.effort,effort,1-Math.exp(-(effort>b.effort?9:4)*dt));
 b.speed=clamp(b.speed+(Math.max(0,-b.vy)*1.65*(1-b.brake)+(14-b.speed)*(dive?.18:b.speed>14?.13:.55)*(1-b.brake)-Math.max(0,b.vy)*.45-b.brake*24)*dt,10-6.5*b.brake,58);
 const k=26,d=2*Math.sqrt(k),t=oldPitchTarget();b.vpv=(b.vpv||0)+((t-(b.vp??t))*k-(b.vpv||0)*d)*dt;b.vp=(b.vp??t)+b.vpv*dt;
 const kb=40,db=2*Math.sqrt(kb);b.vbv=(b.vbv||0)+((b.bank-(b.vb??b.bank))*kb-(b.vbv||0)*db)*dt;b.vb=(b.vb??b.bank)+b.vbv*dt;
 b.x+=Math.sin(b.angle)*oldForwardSpeed()*dt;b.z+=Math.cos(b.angle)*oldForwardSpeed()*dt;
}
