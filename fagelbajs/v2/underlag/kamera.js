// Proposed chase camera ("Flygkameran"), loaded on top of the real game: replaces setCamera() for the view behind the bird only.
// Same side, same distance, same stiff yaw and no roll as the camera the owner chose. What changes is what the PITCH obeys:
// today it is tied to the landing spot; here it is tied to where the bird is going, and the landing spot is only a limit.
var camV1=setCamera;
var FC={low:.30,high:.13,s0:.90,sHigh:.14,sFast:.17,dive:.60,diveEl:.55,climb:.25,climbEl:.20,ringMax:.82,ringAim:.74,rate:10};
setCamera=function(dt){
 if(camView!==0||crash)return camV1(dt);
 if(rig&&rig.g===undefined)rig=null;
 const b=bird,v=forwardSpeed(),V=Math.hypot(v,b.vy),ease=r=>1-Math.exp(-dt*r),T=camTries[0][1];
 const a=rig?rig.yaw+(wrap(b.angle-rig.yaw+Math.PI,tau)-Math.PI)*ease(T.lag):b.angle,s=Math.sin(a),c=Math.cos(a);
 // Where the bird is going, positive downwards: half its path, half its nose, so the picture answers as soon as the nose does.
 const path=Math.atan2(-b.vy,Math.max(v,5)),want=clamp(.5*path-.5*flightPitch(),-.7,1.35);
 if(!rig)rig={yaw:a,g:want,pitch:null,el:null,wide:0,aim:0,roll:0,rise:0,ahead:0};
 // While spraying the picture leans down a little so the landing spot comes up from the edge; it goes back slowly.
 rig.aim=mix(rig.aim,+(elapsed-lastDrop<.35),ease(elapsed-lastDrop<.35?2.5:1.2));
 rig.yaw=a;rig.g=mix(rig.g,want,ease(FC.rate));
 const g=rig.g,down=Math.max(0,g),up=Math.max(0,-g);
 // Wider with speed and with height; the camera moves in by as much as it can so the bird keeps its size.
 const fast=clamp((V-16)/34,0,1),hi=clamp((b.y-12)/32,0,1);
 rig.wide=mix(rig.wide,FC.sHigh*hi+FC.sFast*fast,rig.pitch===null?1:ease(3));
 scale=Math.min(width*.88,height*(FC.s0-rig.wide));
 const low=clamp((24-b.y)/14,0,1),D=7.79*(1-.9*rig.wide);
 const el=clamp(mix(.51,.37,low)+FC.diveEl*down-FC.climbEl*up,.1,1.3);
 rig.el=rig.el===null?el:mix(rig.el,el,ease(14));
 const back=D*Math.cos(rig.el),rise=D*Math.sin(rig.el);
 // Level: the horizon sits a fixed part of the way down the picture. Diving and climbing the view follows the path.
 const level=Math.atan((.43-FC.high)*height/scale);
 let pitch=level+FC.dive*down-FC.climb*up;
 // The landing spot may not sink below ringMax of the picture, except in a climb, when nobody aims.
 const p=payload(),aim=at(p,Math.max(0,flightTime(p,0))),fwd=(aim[0]-b.x)*s+(aim[2]-b.z)*c;
 const toAim=Math.atan2(rise+b.y-aim[1],Math.max(.35,back+fwd)),need=toAim-Math.atan((mix(FC.ringMax,FC.ringAim,rig.aim)-.43)*height/scale);
 pitch=Math.max(pitch,mix(need,-9,clamp((up-.12)/.3,0,1)));
 pitch=Math.min(pitch,rig.el+.2); // the bird never leaves the top of the picture
 rig.pitch=rig.pitch===null?pitch:mix(rig.pitch,pitch,ease(14));
 camera={x:b.x-s*back+c*T.shoulder,y:Math.max(.8,b.y+rise),z:b.z-c*back-s*T.shoulder,s,c,cp:Math.cos(rig.pitch),sp:Math.sin(rig.pitch),cr:1,sr:0};
 const rush=Math.max(b.fold,.4)*fast,tremble=(.02+.1*rush*rush)*rush;
 camera.x+=c*tremble*Math.sin(elapsed*33)+tremble*.5*Math.sin(elapsed*61);camera.z-=s*tremble*Math.sin(elapsed*33);camera.y+=tremble*.8*Math.sin(elapsed*47);
 if(shake>.01){const k=shake*.3;camera.x+=k*Math.sin(elapsed*71);camera.y+=k*.6*Math.sin(elapsed*97+1);camera.z+=k*Math.cos(elapsed*83);shake*=Math.exp(-dt*7);}
};
