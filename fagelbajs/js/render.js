'use strict';
// Camera, bird mesh, scene assembly for the WebGL renderer and the 2D overlay (sight, warnings, HUD).
// The cameras behind the bird. Players get the first. On the test site V, or the button, switches between them during a flight.
// back and rise: how far behind and above the bird; shoulder: how far to the side; zoom below 1 is a wider view;
// roll: how much the picture leans with the bird; lag: how quickly the camera swings round behind it (higher = stiffer).
// fly: the flight camera (see flyCamera), close behind the bird with the city ahead in the picture. 'Förra' looks down towards the landing spot instead.
// All the numbers for how its picture tips are here: angles in degrees, below the horizon is +, shares of the picture from the top.
const flyBase={fly:true,back:3.7,rise:2,shoulder:.75,zoom:1,roll:0,lag:11,
  // -- Level flight. look: how far down the picture is tipped. over: how high the camera sits above the bird, seen from the bird.
  look:10,over:14,                 // low between the houses, with the horizon in the picture
  lookHigh:17,overHigh:24,lowTo:10,highFrom:24, // higher up: all of it from the second height (metres)
  ring:.74,clear:128,              // the picture tips down just enough to keep the landing spot this far up from the lower edge: a share of the
                                   // height, and at least so many pixels (on a phone the thumbs and the status are there)
  sky:.17,widest:.64,              // and it is just wide enough to get the skyline in, this far down from the upper edge, but never wider than this
  under:3,overMost:9,              // the bird is at most so far above and below the middle of the view
  // -- Dive and climb. The flight path decides how much of each view there is: all of it at dive and climb degrees.
  dive:60,diveLook:51,diveUnder:-4, // the street comes straight at you. look must be less than dive, or the landing spot leaves the picture. under: below 0 lifts the bird clear of the ring
  climb:44,climbLook:-4,climbLookHigh:8,climbUnder:13,climbMost:1.25, // sky and roof edges ahead; less of it high up, where nothing is in the way
  climbEase:8,                     // how quickly the climb view comes and goes: a short tap on the key should not rock the picture
  climbAim:.12,                    // the share of it that is left while pooping: then the landing spot must be in the picture
  calm:9,                          // a path less steep than this (degrees) hardly tips the picture: a bird that has lost feathers bobs all the time
  // -- Speed
  wideFast:.19,wideTuck:.07,       // a wider view at full speed and with folded wings
  kick:1.5,                        // speed mode: the bird shoots ahead so many metres, and the camera catches up again
  diveWide:.3,near:.7,             // a dive needs no skyline and gives back so much of the width; near: how much of all the width the camera
                                   // makes up for by moving in, so that the bird keeps its size
  // -- How it moves: a spring without bounce. lead: it aims for where the path will be in so many seconds.
  spring:17,lead:.07,most:1500     // most: hardest turn of the picture, degrees/s2
 };
const camTries=[['Nya',flyBase],
 ['Förra',{back:6.8,rise:3.8,shoulder:1.05,zoom:1,roll:0,lag:11}],
 ['Låg',{...flyBase,back:4.3,rise:2.1,shoulder:.95,over:8,look:7,overHigh:18,lookHigh:14,under:5,overMost:7,sky:.2,widest:.74}],
 ['Över axeln',{...flyBase,back:4.2,shoulder:1.7,over:11,look:9,overHigh:20,lookHigh:15,sky:.18,widest:.76}]];
let camTry=0; // the one in use: always the first in the live game
if(testSite)camTry=save.num('kamera',0,camTries.length-1);
const chaseLabel=()=>{$('chase-swap').textContent='Kamera: '+camTries[camTry][0].toLowerCase();};
function swapCamera(){camTry=(camTry+1)%camTries.length;save.put('kamera',camTry);chaseLabel();feedLine('KAMERA: '+camTries[camTry][0].toUpperCase());}
// Through the bird's eyes: true is the view from beside the cheek, with the eye and the side of the head in the picture;
// false is the original, from in front of the face with no bird in sight. On the test site B switches between them.
let povCheek=true;
function setCamera(dt){
 // Through the bird's eyes: the view follows the flight path and leans into the turns.
 // In a crash the camera steps back out so the tumble can be seen.
 const mode=crash&&camView===2?0:camView,above=mode===1;
 if(mode===2){
  const a=bird.angle,s=Math.sin(a),c=Math.cos(a),k=1-Math.exp(-dt*6);
  const look=clamp(.2-flightPitch()*.85+(keys.has('Space')?.18:0),-.45,1.35);
  if(!rig||rig.pov===undefined)rig={pov:true,yaw:a,pitch:look,roll:0,rise:0,ahead:0};
  rig.yaw=a;rig.pitch=mix(rig.pitch,look,k);rig.roll=mix(rig.roll,-(bird.vb??bird.bank)*.55,k);
  camera={x:bird.x+s*.38,y:bird.y+.34,z:bird.z+c*.38,s,c,cp:Math.cos(rig.pitch),sp:Math.sin(rig.pitch),cr:Math.cos(rig.roll),sr:Math.sin(rig.roll)};
  const rush=(bird.tuck||0)*clamp((Math.hypot(forwardSpeed(),bird.vy)-9)/40,.2,1),wide=rushNow(),tremble=(.01+.05*rush*rush)*rush;
  camera.x+=c*tremble*Math.sin(elapsed*33);camera.z-=s*tremble*Math.sin(elapsed*33);camera.y+=tremble*.8*Math.sin(elapsed*47);
  scale=Math.min(width*.6,height*.72)*(1-.14*bird.tuck-.12*wide);
  if(povCheek){const q=birdPoint([-.27,.24,.3]),y=a+.3;camera.x+=q[0]-(bird.x+s*.38);camera.y+=q[1]-(bird.y+.34);camera.z+=q[2]-(bird.z+c*.38);camera.s=Math.sin(y);camera.c=Math.cos(y);camera.near=.05;scale=Math.min(width,height)*.38*(1-.14*bird.tuck-.12*wide);}
  if(shake>.01){const q=shake*.12;camera.x+=q*Math.sin(elapsed*71);camera.y+=q*.6*Math.sin(elapsed*97+1);shake*=Math.exp(-dt*7);}
  return;
 }
 if(!above&&!crash&&camTries[camTry][1].fly)return flyCamera(dt,camTries[camTry][1]);
 if(rig&&(rig.pov||rig.fly))rig=null;
 const p=payload(),aim=at(p,Math.max(0,flightTime(p,0)));
 const blend=1-Math.exp(-dt*7);
 const T=camTries[camTry][1];
 const a=rig?rig.yaw+(wrap(bird.angle-rig.yaw+Math.PI,tau)-Math.PI)*(1-Math.exp(-dt*T.lag)):bird.angle;
 const s=Math.sin(a),c=Math.cos(a);
 const forward=(aim[0]-bird.x)*s+(aim[2]-bird.z)*c;
 const fall=bird.y-aim[1];
 // Fit the pigeon and the projected impact together, also from high altitude.
 const back=above?0:T.back;
 // Near the streets the camera drops in behind the bird and looks further ahead, so the skyline comes into view.
 const low=above?0:clamp((24-bird.y)/14,0,1)*(1-bird.tuck);
 const rise=above?Math.max(14,1.3*forward-fall*.5):mix(T.rise,T.rise*.68,low);
 const toBird=Math.atan2(rise,back);
 const toAim=Math.atan2(rise+fall,Math.max(.35,back+forward));
 const chase=mix(toBird,toAim,.52);
 const desiredPitch=above?Math.PI/2:mix(chase,Math.min(chase,Math.max(.26,toAim-.38)),low);
 const shoulder=above?0:T.shoulder;
 const focusAhead=above?forward*rise/(2*rise+fall):0;
 if(!rig)rig={yaw:a,pitch:desiredPitch,rise,ahead:focusAhead,roll:0};
 rig.roll=mix(rig.roll||0,above?0:-(bird.vb??bird.bank)*T.roll,blend);
 rig.yaw=a;rig.pitch=mix(rig.pitch,desiredPitch,blend);
 if(!above)rig.pitch=Math.min(rig.pitch,Math.atan2(rig.rise,back)+.24); // never tilt so far down that the bird leaves the top of the picture
 rig.rise=mix(rig.rise,rise,blend);rig.ahead=mix(rig.ahead,focusAhead,blend);
 camera={x:bird.x+s*(rig.ahead-back)+c*shoulder,y:bird.y+rig.rise,z:bird.z+c*(rig.ahead-back)-s*shoulder,s,c,cp:Math.cos(rig.pitch),sp:Math.sin(rig.pitch),cr:Math.cos(rig.roll),sr:Math.sin(rig.roll)};
 const rush=bird.tuck*clamp((Math.hypot(forwardSpeed(),bird.vy)-9)/40,.2,1);
 // The faster the dive, the harder the picture trembles and the wider the view.
 const tremble=(.02+.1*rush*rush)*rush;
 camera.x+=c*tremble*Math.sin(elapsed*33)+tremble*.5*Math.sin(elapsed*61);camera.z-=s*tremble*Math.sin(elapsed*33);camera.y+=tremble*.8*Math.sin(elapsed*47);
 scale=Math.min(width*.88,height*(above?.85:.97))*(1-.085*bird.tuck-.1*rushNow())*(above?1:T.zoom);
 if(shake>.01){const k=shake*.3;camera.x+=k*Math.sin(elapsed*71);camera.y+=k*.6*Math.sin(elapsed*97+1);camera.z+=k*Math.cos(elapsed*83);shake*=Math.exp(-dt*7);}
}
// The flight camera: it stands where today's camera stands and turns just as stiffly, but the picture tips with the flight path
// instead of towards the landing spot. Level flight has the horizon in it, a dive looks down the dive, a climb looks up.
function flyCamera(dt,T){
 const b=bird,v=forwardSpeed(),V=Math.max(4,Math.hypot(v,b.vy)),fresh=!rig||!rig.fly;
 if(fresh)rig={fly:true,yaw:b.angle,pitch:0,over:0,turnP:0,turnO:0,up:0,slow:b.boost||0};rig.slow+=((b.boost||0)-rig.slow)*ease(1.7,dt);
 rig.yaw+=(wrap(b.angle-rig.yaw+Math.PI,tau)-Math.PI)*ease(T.lag,dt);
 const s=Math.sin(rig.yaw),c=Math.cos(rig.yaw),y=Math.max(1,b.y),high=ramp(y,T.lowTo,T.highFrom),H=Math.max(99,height),full=Math.max(1,Math.min(width*.88,H*.97));
 const over0=mix(T.over,T.overHigh,high),up0=T.back*Math.tan(over0*DEG),t=(Math.sqrt(dropPush*dropPush+2*gravity*y)-dropPush)/gravity;
 // How far down the landing spot is in level flight at a speed, and how wide the view must be to hold both it and the skyline at cruising speed.
 const down=v=>Math.atan2(up0+y,T.back+v*t),A=Math.max(.1,Math.min(T.ring,1-T.clear/H)-.43),B=.43-T.sky,W=Math.tan(down(FLIGHT.cruise)-Math.atan((up0+y)/230));
 const fit=Math.max(T.widest*full,H*(A+B+Math.sqrt((A+B)**2+4*W*W*A*B))/(2*W)),room=(full+fit-Math.hypot(full-fit,.06*H))/2; // the smaller of the two, with a soft corner
 const bent=(Math.atan2(b.vy,Math.max(v,2))+(oldFlight?0:b.pathRate*T.lead))/DEG,path=bent*ramp(Math.abs(bent),0,T.calm),dive=clamp(-path/T.dive,0,1.25); // where it is flying, a moment ahead
 scale=mix(room,full,T.diveWide*Math.min(1,dive))*(1-T.wideFast*rushNow()-T.wideTuck*b.tuck);
 const need=(down(V)-Math.atan(A*H/scale))/DEG,least=mix(T.look,T.lookHigh,high),look=(least+need+Math.hypot(least-need,2))/2; // the larger
 const over=clamp(over0,look-T.under,look+T.overMost);
 rig.up=mix(rig.up,clamp(path/T.climb,0,T.climbMost)*(keys.has('Space')||chiliOn()?T.climbAim:1),fresh?1:ease(T.climbEase,dt));
 const up=rig.up*(1-Math.min(1,dive)),rise0=mix(T.climbLook,T.climbLookHigh,ramp(y,20,60));
 const lookTo=(look+(T.diveLook-look)*dive+(rise0-look)*up)*DEG,overTo=(over+(T.diveLook+T.diveUnder-over)*dive+(rise0+T.climbUnder-over)*up)*DEG;
 if(fresh){rig.pitch=lookTo;rig.over=overTo;}
 for(let n=Math.max(1,Math.ceil(dt*239)),h=dt/n,w=T.spring,most=T.most*DEG;n--;){
  rig.turnP+=clamp((lookTo-rig.pitch)*w*w-2*w*rig.turnP,-most,most)*h;rig.pitch+=rig.turnP*h;
  rig.turnO+=clamp((overTo-rig.over)*w*w-2*w*rig.turnO,-most,most)*h;rig.over+=rig.turnO*h;
 }
 const far=Math.min(Math.hypot(T.back,T.rise),T.back/Math.cos(rig.over))*(1-T.near*(1-scale/full))+T.kick*((b.boost||0)-rig.slow),back=far*Math.cos(rig.over),rise=far*Math.sin(rig.over);
 camera={x:b.x-s*back+c*T.shoulder,y:Math.max(.8,b.y+rise),z:b.z-c*back-s*T.shoulder,s,c,cp:Math.cos(rig.pitch),sp:Math.sin(rig.pitch),cr:1,sr:0};
 const rush=Math.max(b.tuck,.55*(b.boost||0))*clamp((V-9)/40,.2,1),tremble=(.02+.1*rush*rush)*rush*.7; // the faster it goes, the harder the picture trembles
 camera.x+=c*tremble*Math.sin(elapsed*33)+tremble*.5*Math.sin(elapsed*61);camera.z-=s*tremble*Math.sin(elapsed*33);camera.y+=tremble*.8*Math.sin(elapsed*47);
 if(shake>.01){const k=shake*.3;camera.x+=k*Math.sin(elapsed*71);camera.y+=k*.6*Math.sin(elapsed*97+1);camera.z+=k*Math.cos(elapsed*83);shake*=Math.exp(-dt*7);}
}
// The point in the picture that the wind lines spread from: the middle of the view with today's camera, and with the flight camera
// the point the bird is flying towards, which is where everything in the picture spreads from too.
function windFrom(){
 if(!rig||!rig.fly)return [width/2,height*.43];
 const v=forwardSpeed(),p=screen(cameraPoint([camera.x+Math.sin(bird.angle)*v*99,camera.y+bird.vy*99,camera.z+Math.cos(bird.angle)*v*99]));
 return [clamp(p[0],width*.25,width*.75),clamp(p[1],height*.18,height*.7)];
}
function cameraPoint([x,y,z]){
 const c=camera,dx=x-c.x,dy=y-c.y,dz=z-c.z,f=dx*c.s+dz*c.c,X=dx*c.c-dz*c.s,Y=dy*c.cp+f*c.sp;
 return [X*c.cr+Y*c.sr,Y*c.cr-X*c.sr,f*c.cp-dy*c.sp];
}
function screen(p){return [width/2+p[0]*scale/p[2],height*.43-p[1]*scale/p[2]];}
function point(p){const v=cameraPoint(p);return v[2]>.6?screen(v):null;}
// ---- The pigeon ---------------------------------------------------------------
// Connected cross-sections from the root of the tail to the forehead: how far forwards, how high the middle is, half the width, half the height. Units are local bird metres.
const pigeonSections=[
 [-.56,.038,.052,.010],[-.5,.034,.086,.024],[-.43,.028,.110,.048],[-.33,.027,.128,.082],[-.21,.041,.143,.111],
 [-.07,.066,.151,.133],[.05,.085,.150,.136],[.14,.122,.137,.121],[.208,.190,.106,.119],
 [.262,.250,.093,.118],[.335,.289,.103,.119],[.405,.291,.080,.095],[.444,.281,.034,.047]
];
// The body is a smooth skin: the cross-sections are interpolated along the bird (Catmull-Rom).
const bodyRings=(()=>{
 const S=pigeonSections,out=[],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
 for(let i=0;i<S.length-1;i++)for(let k=0,m=i>=6&&i<=10?4:i<2?2:3;k<m;k++){
  const t=k/m,q=n=>S[clamp(n,0,S.length-1)];
  out.push([0,1,2,3].map(c=>cr(q(i-1)[c],q(i)[c],q(i+1)[c],q(i+2)[c],t)));
 }
 out.push(S.at(-1));return out;
})();
// A pigeon's head is small. What is worn is measured on the rings above, so the head is built by them and then made smaller, wardrobe and all,
// by into() and BIRD_VS: this much of its size, and so much lower and further forwards.
const pigeonHead={size:.68,up:-.010,on:.045};
// The bird is a mesh that lies ready on the graphics card. Each corner says where on the bird it belongs: on the body in the bird's own metres, on a wing how far
// out along the bones and how far back along the feathers. Once a picture renderBird() works out how the joints are held, some thirty rows of numbers, and
// BIRD_VS in shaders.js bends the mesh by them. Nothing else is sent, so the bird can be a fine one. n: 0 Snygg, 1 Snabb, 2 Snabbast, 3 only what throws the shadow.
// The parts: 0 body, 1 eye, 2 beak, 3 foot, 4 tail feather, 5 and 6 the wing's skin above and below, 7 secondary, 8 primary, 9 covert, 10 shoulder feathers, 11 alula.
function birdMesh(n){
 const V=[],I=[],of=(...a)=>a[Math.min(n,a.length-1)];let count=0;
 const put=(at,nor,tag,look)=>{const l=Math.hypot(...nor)||1;V.push(at[0],at[1],at[2],at[3]||0,nor[0]/l,nor[1]/l,nor[2]/l,tag[0],tag[1],tag[2]??9,tag[3]||0,look[0]||0,look[1]||0,look[2]||0,look[3]||0);return count++;};
 // Rows of corners joined into a sheet (round: the last column meets the first), and a point that closes a row.
 const sheet=(rows,cols,at,round)=>{const o=count;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)put(...at(j,i));
  for(let j=1;j<rows;j++)for(let i=round?0:1;i<cols;i++){const k=round?(i+1)%cols:i-1,a=o+(j-1)*cols,b=o+j*cols;I.push(a+i,a+k,b+k,a+i,b+k,b+i);}return o;};
 const close=(row,cols,at,round)=>{const p=put(...at);for(let i=round?0:1;i<cols;i++)I.push(row+i,row+(round?(i+1)%cols:i-1),p);};
 const ring=ringAt;for(let i=0;i<10;i++)pigeon.rows.set(ring(-.6+.1*i).slice(1),(34+i)*4); // (the same cross-sections go along to the shader, so that folded wings lie close to the body)
 { // the body and head
  const R=n===0?bodyRings:bodyRings.filter((_,k)=>k%of(1,2,3,5)===0||k===bodyRings.length-1),N=of(32,12,9,6);
  const at=(j,i)=>{const [z,y,w,h]=R[clamp(j,0,R.length-1)],a=i*tau/N+Math.PI/2;return [w*Math.cos(a),y+h*Math.sin(a),z,a];};
  const o=sheet(R.length,N,(j,i)=>{const p=at(j,i),a=at(j,i+1),b=at(j,i-1),c=at(j+1,i),d=at(j-1,i),u=[0,1,2].map(k=>a[k]-b[k]),v=[0,1,2].map(k=>c[k]-d[k]);
   return [p.slice(0,3),[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],[0,0],[Math.sin(p[3]),Math.cos(p[3])]];},true);
  close(o,N,[[0,R[0][1],R[0][0]-.01],[0,.3,-1],[0,0],[1,0]],true);close(o+(R.length-1)*N,N,[[0,R.at(-1)[1],R.at(-1)[0]+.012],[0,0,1],[0,0],[.3,0]],true);
 }
 if(n<3)for(const s of [-1,1]){
  // An eye lies on the curve of the head; what it looks like is worked out pixel by pixel.
  const N=of(16,8,6),r=.042,on=(a,b,out)=>{const [,y,w,h]=ring(.338+a),u=(.306+b-y)/h;return [s*(w*Math.sqrt(1-u*u)+out),.306+b,.338+a];};
  const o=sheet(1,N,(_,i)=>{const a=i/N*tau,x=Math.cos(a),y=Math.sin(a);return [on(r*x,r*y,.002),[s,.8*y,.8*x],[1,s],[x,y]];},true);close(o,N,[on(0,0,.014),[s,0,0],[1,s],[0,0]],true);
  // A foot, tucked in under the tail: a leg and three toes, each a thin three-sided rod.
  const rod=(P,r,t0,t1)=>{sheet(P.length,3,(j,i)=>{const a=i/3*tau+.5,k=j/(P.length-1),q=r*(1-.45*k);return [[P[j][0]+q*Math.cos(a),P[j][1]+q*Math.sin(a),P[j][2]],[Math.cos(a),Math.sin(a),0],[3,s],[mix(t0,t1,k),t0>0?1:0]];},true);};
  const hip=[s*.042,-.05,-.15],heel=[s*.034,-.05,-.31];
  if(n<2)rod([hip,heel],.011,0,.3);
  for(const [dx,dy,dz] of n<2?[[-.018,.004,-.085],[.004,.008,-.105],[.024,.004,-.085]]:[[.004,0,-.125]])rod(n?[heel,[heel[0]+dx,heel[1]+dy,heel[2]+dz]]:[heel,[heel[0]+dx*.6,heel[1]+dy-.004,heel[2]+dz*.55],[heel[0]+dx,heel[1]+dy+.012,heel[2]+dz]],n<2?.0075:.013,.3,1);
 }
 if(n<3){ // the beak: two slim halves, the upper one hooked, and the white swelling over its root
  const N=of(12,4,4),half=(P)=>{const o=sheet(P.length-1,N,(j,i)=>{const [z,y,w,h]=P[j],a=i/N*tau+Math.PI/2;return [[w*Math.cos(a),y+h*Math.sin(a),z],[Math.cos(a)/w,Math.sin(a)/h,15],[2,0],[j/P.length,0]];},true);const e=P.at(-1);close(o+(P.length-2)*N,N,[[0,e[1],e[0]],[0,-.3,1],[2,0],[1,0]],true);};
  const upper=[[.415,.286,.042,.036],[.455,.281,.027,.027],[.50,.272,.0165,.0165],[.54,.262,.0125,.013],[.560,.250,.0085,.009],[.568,.238]],lower=[[.415,.262,.034,.022],[.47,.257,.020,.010],[.52,.252,.012,.007],[.55,.249]];
  half(n<1?upper:upper.filter((_,k)=>k!==1&&k!==4));if(n<2)half(n<1?lower:lower.filter((_,k)=>k!==1));
  const m=of(6,2,1),k=of(10,5,4);for(const s of n<1?[-1,1]:[0]){const c=[s*.0072,.297,.465],r=n<1?[.0140,.0130,.035]:[.026,.0135,.031],P=(b,a)=>[Math.sin(b)*Math.cos(a),Math.sin(b)*Math.sin(a),-Math.cos(b)];
   const o=sheet(m,k,(j,i)=>{const q=P((j+1)/(m+1)*Math.PI,i/k*tau);return [q.map((v,x)=>c[x]+v*r[x]-(x===1?.45*q[2]*r[2]:0)),q.map((v,x)=>v/r[x]),[2,s],[.5,1]];},true);
   for(const [row,z] of [[o,-1],[o+(m-1)*k,1]])close(row,k,[[c[0],c[1]-.45*z*r[2],c[2]+z*r[2]],[0,0,z],[2,s],[.5,1]],true);}
 }
 // One feather: length L from the bones, first shown at v0, half as wide as W; slim: how much narrower its outer half is; back: how far its end is swept towards the tail.
 // The edges are x from -1 to 1, and from above the one at 1 lies over its neighbour.
 const across=of([-1,0,1],[-1,1]),whole=of([0,.22,.45,.65,.8,.9,.965,1],[0,.5,.86,1],[0,.55,.88,1],[0,.8,1]),short=[0,.5,.8,.93,1];
 const shape=(t,slim)=>(.62+.38*Math.sin(Math.min(1,t/.6)*Math.PI/2))*Math.sqrt(1-clamp((t-.72)/.28,0,1)**2.4)*(1-slim*ease01((t-.35)/.4));
 const feather=(place,L,v0,W,tag,look,back=0,slim=0,along=whole)=>{const m=along.length,c=across.length;
  const o=sheet(m-1,c,(j,i)=>{const t=along[j],x=across[i],v=mix(v0,L,t);return [place(v,x*W*shape(t,slim)-back*t*t,.008*(1-x*x)+.005*x),[.3*x-.1,1,.06],tag,[v/L,x,v,look||0]];});
  close(o+(m-2)*c,c,[place(L,-back,.003),[-.1,1,.1],tag,[1,0,L,look||0]]);};
 { // the tail
  const N=of(12,7,7,3);for(let k=0;k<N;k++){const t=N>1?k/(N-1)*2-1:0,order=Math.abs(t);feather((v,w,h)=>[v,w,h+.006*(1-order)],.465-.03*t*t,.05,of(.054,.064,.064,.09),[4,t,hash(k,5,31)/.25],0);}
 }
 for(const s of [-1,1]){
  // How long a secondary is, q of the way out to the wrist: the rear edge of the wing runs straight however the bones bend. And how far back over it the small feathers reach.
  const second=q=>.365+.012*q-.2*q*(1-q),reach=q=>q<1?second(q)-.17:mix(.207,.15,q-1),thick=q=>q<1?mix(.05,.032,q):mix(.032,.01,q-1);
  // The smooth part of a wing: over the bones from the front edge and back over the roots of the flight feathers, a skin above and one below.
  const cols=of(20,8,6,4),front=.3; // this share of it lies ahead of the bones
  const rows=[of([0,.025,.09,.2,.38,.6,.8,1],[0,.08,.4,1],[0,.35,1],[0,1]),of([0,.05,.25,.6,1],[0,1])];
  const prof=(q,f,k)=>thick(q)*(k?-.4:1)*Math.sin(Math.PI*clamp(f,0,1)**.55)+(k?-.009:.004)*Math.min(1,f*20);
  const skin=(q,v)=>prof(q,front+(1-front)*clamp(v/reach(q),0,1),0); // how high the upper skin is, so far behind the bones
  for(const k of n<3?[0,1]:[0])sheet(cols+1,rows[k].length,(j,i)=>{const q=j/cols*2,f=rows[k][i],v=f<front?f/front-1:(f-front)/(1-front)*reach(q),e=.02,sl=clamp((prof(q,Math.min(1,f+e),k)-prof(q,Math.max(0,f-e),k))/((f<e?e+f:2*e)*.36),-2.5,2.5);
   return [[q,v,0,prof(q,f,k)],[0,k?-1:1,k?sl:-sl],[5+k,s],[f,q<1?q*.44:.44+(q-1)*.17,(f-front)/(1-front)*reach(q),second(Math.min(q,1))-Math.max(v,0)]];});
  // Secondaries: from the elbow to the wrist, they carry the second bar and make the straight rear edge of the wing.
  const M=of(12,7,6,3);for(let i=0;i<M;i++){const q=(i+.45)/M,L=second(q);feather((v,w,h)=>[q,v,w,h-.006],L,.06,of(.033,.044,.05,.09),[7,s,hash(i,s+2,31)/.3,i],q);}
  // Primaries: ten of them fan out from the hand and make the tip.
  const P=of(10,8,6,4),long=[.375,.39,.41,.435,.47,.515,.565,.61,.635,.615];
  for(let i=0;i<P;i++){const q=i/(P-1),x=q*9,k=Math.min(8,Math.floor(x)),L=mix(long[k],long[k+1],x-k);feather((v,w,h)=>[1+q,v,w,h-.004],L,.05,of(.036,.044,.056,.08)*(1-.08*q),[8,s,hash(i,s+5,37)/.3,12+i],q,.03*q,.34*ease01((q-.3)/.5));}
  if(n>2)continue;
  // The feathers that lie over the roots of the others, two rows of them. The end of the last one on the arm is the first bar.
  if(n<1)for(const [N,q0,q1,from,to,W,id] of [[10,0,1,q=>-.02,q=>reach(q)*.52,.029,30],[13,.02,1,q=>reach(q)*.3,q=>reach(q)+.006,.024,50],[9,1.03,1.95,q=>.01,q=>reach(q)+.03,.019,70]])
   for(let i=0;i<N;i++){const q=mix(q0,q1,(i+.5)/N);feather((v,w,h)=>[q,v,w,skin(q,Math.max(v,0))+h*.7+(id>40?.006:.010)],to(q),from(q),W,[9,s,9,id+i],q,0,0,short);}
  // The shoulder feathers: a sheet from the back, over the joint, out on the wing, so that the one grows out of the other. Its inner edge is a place on the body, its outer one a place on the wing.
  {const A=n?[[-.96,.14,1.15],[-.75,.155,.75],[-.2,.1,.22],[.03,-.01,.18],[.055,-.085,.24]]:[[-.96,.14,1.15],[-.86,.156,.97],[-.68,.15,.62],[-.3,.11,.34],[-.05,.07,.2],[.01,.03,.18],[.03,-.01,.18],[.045,-.05,.2],[.055,-.085,.24]],m=of(8,5,4),q=.42;
   sheet(A.length,m,(j,i)=>{const [v,z,a]=A[j],t=i/(m-1),[,y,w,h]=ring(z),e=.01,r0=ring(z-e),r1=ring(z+e),x=Math.sin(a),k=Math.cos(a),rise=((r1[1]+r1[3]*k)-(r0[1]+r0[3]*k))/(2*e);
    return [[(w+.002)*x,y+(h+.002)*k,z,t],[x/w*h,k,-rise*k],[10,s,j/(A.length-1),0],[q,v,(v<0?prof(q,(v+1)*front,0):skin(q,v))+.004+.009*Math.min(1,(v+1)*4),a]];});}
  // The alula, a small tuft at the wrist that lifts when the wing works hard at low speed.
  for(let i=0;i<of(3,1,0);i++)feather((v,w,h)=>[v,w,h,i],.125-.02*i,0,.016,[11,s,9,90+i],i,0,0,short);
 }
 const m={n:I.length,vao:gl.createVertexArray()};gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
 attribs([[0,4,0],[1,3,4],[2,4,7],[3,4,11]],15,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return m;
}
// How far up or down the beak points: the flight (flight.js) keeps it along the path, leading a little into every bend.
function flightPitch(){return bird.vp??Math.atan2(bird.vy,Math.max(.01,forwardSpeed()));}
// The bird as drawFrame() meets it: in the picture, and (coarser) in the shadow map.
const pigeon={on:false,rows:new Float32Array(46*4),mesh:[],draw(){if(this.on)this.put(progBird,this.mesh[gfx]||=birdMesh(gfx),viewM,progMesh);},
 put(prog,m,M,back){if(back===progMesh)lightUniforms(prog);else{gl.useProgram(prog.p);gl.uniformMatrix4fv(prog.u.uVP,false,M);}
  gl.uniform4fv(prog.u['uB[0]'],this.rows);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);gl.useProgram(back.p);}};
const pigeonShade={draw(){if(pigeon.on)pigeon.put(progBirdShade,pigeon.mesh[3]||=birdMesh(3),lightM,progDepth);}};
// How far up the neck a point of the body lies: nothing at the shoulders, 1 from the skull on.
const neckShare=(y,z)=>{const t=clamp((z+.35*y-.17)/.19,0,1);return t*t*(3-2*t);};
// Where a point of the body is in the picture: as birdPoint(), and on top of that what the beat of the wings does to the body (bodyMoves in pigeon.js) and how it tumbles in a crash.
function bodyPoint([x,y,z]){
 const b=bird,bank=(b.vb??b.bank)*1.02+(crash?.roll??0)+joints.roll,pitch=flightPitch()+(crash?.pitch??0)+joints.nod,sy=Math.sin(b.angle),cy=Math.cos(b.angle),sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
 y+=joints.bob;z+=joints.surge;const bx=x*cb+y*sb,by=y*cb-x*sb,bz=z*cp-by*sp;
 return [b.x+bx*cy+bz*sy,b.y+by*cp+z*sp,b.z-bx*sy+bz*cy];
}
function renderBird(){
 const b=bird,P=pigeon.rows,{bob,surge,squirm,squat,girth,spin,reach}=birdMoves(b),bank=(b.vb??b.bank)*1.02+(crash?.roll??0)+joints.roll,pitch=flightPitch()+(crash?.pitch??0)+joints.nod;
 const sy=Math.sin(b.angle),cy=Math.cos(b.angle),sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const row=(i,x,y,z,w)=>{i*=4;P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=w;},t=elapsed;
 const rump=(squirm?(.4+.09*Math.sin(t*33)+.05*Math.sin(t*51))*squirm:0)+.17*squat,side=squirm*.016*Math.sin(t*47),lift=squirm*.01*Math.sin(t*41+1); // in a cramp (rumpBend in game.js), or squatting to poop
 const angle=Math.hypot(spin[0],spin[1],spin[2]),ux=spin[0]/(angle||1),uy=spin[1]/(angle||1),uz=spin[2]/(angle||1);
 // A point of the bird to where it is in the world, the same way as BIRD_VS does it. share: how much of the head's movement it takes part in, if that is not given by where it lies.
 function into(x,y,z,out,k,share){
  const w=share??neckShare(y,z);
  if(share===undefined&&girth&&z>-.3&&z<.24){const g=girth*ease01((z+.3)/.28)*(1-ease01((z-.1)/.14));x*=1+g;y+=g*(y-.1);}
  if(w>0){ // the head is made smaller (pigeonHead), and turns on the neck
   const H=pigeonHead,f=1-(1-H.size)*w;x*=f;y=.235+(y-.235)*f+H.up*w;z=.2+(z-.2)*f+H.on*w;
   const a=angle*w,s=Math.sin(a),c=Math.cos(a),py=.2+.05*w,pz=.19+.07*w,y0=y-py,z0=z-pz,q=(ux*x+uy*y0+uz*z0)*(1-c),x1=x*c+(uy*z0-uz*y0)*s+ux*q+reach[0]*w,y1=y0*c+(uz*x-ux*z0)*s+uy*q+reach[1]*w;
   z=pz+z0*c+(ux*y0-uy*x)*s+uz*q+reach[2]*w;x=x1;y=py+y1;
  }
  if(rump&&z<-.06){const w=clamp((-.06-z)/.34,0,1),a=rump*w*w,s=Math.sin(a),c=Math.cos(a),dy=y-.06,dz=z+.06;x+=w*side;y=.06+dy*c+dz*s+w*lift;z=-.06+dz*c-dy*s;}
  y+=bob;z+=surge;const bx=x*cb+y*sb,by=y*cb-x*sb,bz=z*cp-by*sp;
  out[k]=b.x+bx*cy+bz*sy;out[k+1]=b.y+by*cp+z*sp;out[k+2]=b.z-bx*sy+bz*cy;
 }
 {const x1=sb*cy-sp*cb*sy,y1=cb*cp,z1=-sb*sy-sp*cb*cy;
  row(0,cb*cy+sp*sb*sy,x1,cp*sy,b.x+bob*x1+surge*cp*sy);row(1,-sb*cp,y1,sp,b.y+bob*y1+surge*sp);row(2,-cb*sy+sp*sb*cy,z1,cp*cy,b.z+bob*z1+surge*cp*cy);}
 row(3,spin[0],spin[1],spin[2],crash&&crash.age>.25?1:.5*joints.lid);
 const wind=clamp(Math.hypot(forwardSpeed(),b.vy)/30,.3,1.7)*(1+2*joints.fl); // every flight feather flutters by itself in the airstream, harder the faster the bird goes
 const [wide,low,tilt,aside,more]=joints.tail;row(4,rump,side,lift,joints.legs);
 row(5,wide,low,tilt,joints.film);row(6,(b.age||t)%600,wind,3-feathers,0);row(7,pigeonHead.size,pigeonHead.up,pigeonHead.on,.095);
 for(let k=0;k<2;k++){const W=joints.wings[k];holdWing(P,8+k*13,W);P[(34+k)*4+3]=W[11];P[(36+k)*4+3]=W[12];}
 row(44,reach[0],reach[1],reach[2],joints.toes);row(45,aside,more,joints.stride,girth);
 pigeon.on=true;
 if(looksLive)drawLook(into,p=>{const o=[0,0,0];into(p[0],p[1],p[2],o,0);return o;},bodyPoint);
}
// ---- What is written and put up in the picture itself. Everything that comes back frame after frame (letters, the small signs over the targets) is
// drawn once into a small picture of its own and after that only stamped out: outlined text is among the most expensive things a 2D canvas draws.
const signCol={bla:'#15458c',vit:'#f7f7f2',gul:'#ffce1f',rod:'#c9202b',svart:'#14171b',natt:'rgba(10,19,38,.62)'};
const signFont=(px,weight=740)=>weight+' '+px+'px Skylt,"Arial Narrow",system-ui,sans-serif';
const textCache=new Map();
function sprite(key,cw,ch,draw,more){
 const c=document.createElement('canvas');c.width=Math.ceil(cw*ink);c.height=Math.ceil(ch*ink);
 const g=c.getContext('2d');g.scale(ink,ink);g.lineJoin=g.lineCap='round';draw(g);
 if(textCache.size>240)textCache.delete(textCache.keys().next().value); // the oldest one goes
 const sp={c,cw,ch,...more};textCache.set(key,sp);return sp;
}
// White road paint: letters written straight on the picture, with a dark edge so that they can be read on anything. sp.w is the width of the text.
function textSprite(str,px,fill,weight){
 const key=str+'|'+px+'|'+fill+'|'+weight,sp=textCache.get(key);if(sp)return sp;
 const line=Math.max(2.4,px*.17),pad=Math.ceil(line+px*.2)+2;ctx.font=signFont(px,weight);const w=ctx.measureText(str).width;
 return sprite(key,Math.ceil(w+2*pad),Math.ceil(px*1.4+2*pad),g=>{
  g.font=signFont(px,weight);g.lineWidth=line;g.strokeStyle='rgba(10,19,38,.72)';g.shadowColor='rgba(10,19,38,.7)';g.shadowBlur=px*.22*ink;g.strokeText(str,pad,pad+px*1.05);
  g.shadowBlur=0;g.fillStyle=fill;g.fillText(str,pad,pad+px*1.05);
 },{w,bx:pad,by:pad+px*1.05});
}
function text(str,x,y,size,fill='#fff',align='center',weight=760){
 // A whole size is drawn exactly. A size that is animating (a number popping up) is scaled down from the next step of four, so that a pop
 // does not need a new picture for every frame.
 const px=Number.isInteger(size)?size:Math.max(8,Math.ceil(size/4)*4),sp=textSprite(str,px,fill,weight),k=size/px;
 ctx.drawImage(sp.c,x-(sp.bx+(align==='center'?sp.w/2:align==='right'?sp.w:0))*k,y-sp.by*k,sp.cw*k,sp.ch*k);
 return sp.w*k;
}
// What is printed on the signs (#i-... in index.html), for the canvas.
const printed=new Map();
function printIcon(g,id,x,y,size,ink2){
 if(!printed.has(id))printed.set(id,[...document.querySelectorAll('#i-'+id+' path')].map(p=>({d:new Path2D(p.getAttribute('d')),fill:p.getAttribute('fill'),stroke:p.getAttribute('stroke'),w:+p.getAttribute('stroke-width')})));
 g.save();g.translate(x,y);g.scale(size/100,size/100);const col=c=>c==='currentColor'?ink2:c;
 for(const p of printed.get(id)){if(p.stroke){g.lineWidth=p.w;g.strokeStyle=col(p.stroke);g.stroke(p.d);}if(p.fill&&p.fill!=='none'){g.fillStyle=col(p.fill);g.fill(p.d,'evenodd');}}
 g.restore();
}
function boxPath(g,x,y,w,h,r){g.beginPath();(g.roundRect||g.rect).call(g,x,y,w,h,r);}
// A plate with a line of text, blue, white or yellow (kind); icon: a picture before the words. Its size is sp.w and sp.h, with room for a shadow (sp.m) round it.
function plate(str,px,kind='bla',icon=''){
 const key='plate|'+str+'|'+px+'|'+kind+'|'+icon,sp=textCache.get(key);if(sp)return sp;
 ctx.font=signFont(px,kind==='bla'?660:740);const pic=icon?px*1.35:0,pad=px*.66,h=Math.round(px*1.9),w=Math.round(ctx.measureText(str).width+2*pad+pic),m=4,col=kind==='bla'?signCol.vit:signCol.svart;
 return sprite(key,w+2*m,h+2*m,g=>{
  g.shadowColor='rgba(10,19,38,.5)';g.shadowBlur=3*ink;g.shadowOffsetY=ink;g.fillStyle=signCol[kind];boxPath(g,m,m,w,h,px*.34);g.fill();g.shadowColor='transparent';
  g.lineWidth=Math.max(1.2,px*.085);g.strokeStyle=kind==='gul'?signCol.rod:col;boxPath(g,m+px*.15,m+px*.15,w-px*.3,h-px*.3,px*.22);g.stroke();
  if(icon)printIcon(g,icon,m+pad*.8,m+(h-px*1.1)/2,px*1.1,col);
  g.font=signFont(px,kind==='bla'?660:740);g.textBaseline='alphabetic';g.fillStyle=col;g.fillText(str,m+pad+pic,m+h/2+px*.355);
 },{w,h,m});
}
const stamp=(sp,x,y,k=1)=>ctx.drawImage(sp.c,x-sp.cw*k/2,y-sp.ch*k/2,sp.cw*k,sp.ch*k); // with its middle in x,y
// Over what is worth more: a small round sign on a post with what it pays. It is drawn 34 wide and stamped out smaller.
function postSign(what){
 const key='post|'+what,sp=textCache.get(key);if(sp)return sp;
 return sprite(key,42,60,g=>{
  g.beginPath();g.moveTo(21,36);g.lineTo(21,57);g.lineWidth=5.6;g.strokeStyle=signCol.natt;g.stroke();g.lineWidth=2.8;g.strokeStyle='#fff';g.stroke();
  g.shadowColor='rgba(10,19,38,.55)';g.shadowBlur=3*ink;g.beginPath();g.arc(21,20,17,0,tau);g.fillStyle=signCol.bla;g.fill();g.shadowColor='transparent';
  g.beginPath();g.arc(21,20,14.6,0,tau);g.lineWidth=2.5;g.strokeStyle=signCol.vit;g.stroke();
  if(typeof what==='string')printIcon(g,what,10.5,9.5,21,signCol.vit);else{g.font=signFont(what>99?14:17.5,760);g.textAlign='center';g.fillStyle=signCol.vit;g.fillText(String(what),20.8,20+(what>99?5:6.2));}
 });
}
let posts=0;const postAt=new Float32Array(100); // where they stand in this picture: a couple shares one sign
const putPost=(sp,x,y,k)=>ctx.drawImage(sp.c,x-21*k,y-57*k,42*k,60*k); // its foot in x,y
// The warning triangle, 40 wide
function triangle(id){
 const key='tri|'+id,sp=textCache.get(key);if(sp)return sp;
 return sprite(key,48,45,g=>{g.shadowColor='rgba(10,19,38,.6)';g.shadowBlur=3*ink;g.beginPath();g.moveTo(24,7);g.lineTo(41,37);g.lineTo(7,37);g.closePath();g.lineWidth=5;g.strokeStyle=signCol.rod;g.stroke();g.shadowColor='transparent';g.fillStyle=signCol.gul;g.fill();printIcon(g,id,14.5,17.5,19,signCol.svart);});
}
// ---- The aim: drops on their way down to where they would land, and a ring there the size of what they hit (it grows with the height). White: nothing under it yet.
// When something will be hit, the ring jumps to that very person or car and turns green: let go now. (It is the target that is marked and not the place, for a car has
// some way to go until the drop is down; a small dot shows where they meet.) Yellow with a red edge: look out, pull up. Broken: nothing left to drop.
const upArrow=new Path2D('M-9 42V-2L-28 17V-7L0-40 28-7V17L9-2V42Z'),ringX=new Float32Array(33),ringY=new Float32Array(33),goCol='#12934a';
let aimId=null,aimSince=0;const ringBox=[0,0]; // what the ring sits on, since when, and its half width and height in the picture
// Puts the ring round x,y,z: w to the sides and l along the way yaw points. Gives its middle in the picture.
function layRing(x,y,z,yaw,w,l){
 const c=point([x,y,z]),s=Math.sin(yaw),k=Math.cos(yaw);ringBox[0]=ringBox[1]=0;
 for(let i=0;i<=32;i++){
  const a=i*tau/32,u=Math.cos(a)*w,v=Math.sin(a)*l,q=point([x+u*k+v*s,y+.08,z-u*s+v*k]);
  if(!q){ringX[i]=NaN;continue;}
  ringX[i]=q[0];ringY[i]=q[1];if(c){ringBox[0]=Math.max(ringBox[0],Math.abs(q[0]-c[0]));ringBox[1]=Math.max(ringBox[1],Math.abs(q[1]-c[1]));}
 }
 return c;
}
function strokeRing(out,col,w){ // out: so many pixels outside its edge
 const c=ringMid;ctx.beginPath();let on=false;
 for(let i=0;i<=32;i++){
  if(ringX[i]!==ringX[i]){on=false;continue;}
  let x=ringX[i],y=ringY[i];if(out&&c){const dx=x-c[0],dy=y-c[1],l=Math.hypot(dx,dy)||1;x+=dx/l*out;y+=dy/l*out;}
  if(on)ctx.lineTo(x,y);else ctx.moveTo(x,y);on=true;
 }
 if(w){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();}else{ctx.fillStyle=col;ctx.fill();}
}
let ringMid=null;
function aimDot(c,r){ctx.beginPath();ctx.arc(c[0],c[1],r+1.6,0,tau);ctx.fillStyle=signCol.natt;ctx.fill();ctx.beginPath();ctx.arc(c[0],c[1],r,0,tau);ctx.fillStyle='#fff';ctx.fill();}
function drawAim(p,tt,aim,R,target){
 const c=point(aim),look=bird.late>0?'upp':emptyTank?'tom':target?'mal':'vila',lock=look==='mal';
 ringMid=layRing(aim[0],aim[1],aim[2],0,R,R);const k=clamp(ringBox[0]/57,.72,1.5),n=10,phase=elapsed*2.6%1,rx=lock?0:ringBox[0],ry=lock?0:ringBox[1];
 // The drops run down the arc, larger the nearer they come, and stop at the ring.
 let last=point(at(p,0));
 for(let i=1;i<=n;i++){
  const t=tt*Math.min(1,(i+phase)/n),next=point(at(p,t));
  if(last&&next&&i>1&&t<tt&&!(c&&((next[0]-c[0])/(rx+8*k))**2+((next[1]-c[1])/(ry+8*k))**2<1)){
   const r=(1.5+.23*(i+phase))*k,a=Math.atan2(next[1]-last[1],next[0]-last[0]);
   ctx.beginPath();ctx.ellipse(next[0],next[1],r*1.75+1.5,r+1.5,a,0,tau);ctx.fillStyle=signCol.natt;ctx.fill();ctx.beginPath();ctx.ellipse(next[0],next[1],r*1.75,r,a,0,tau);ctx.fillStyle=look==='upp'?signCol.gul:'#fff';ctx.fill();
  }
  last=next;
 }
 ctx.lineJoin='round';
 if(look==='upp'){
  aimId=null;strokeRing(0,'rgba(255,206,31,.5)',0);strokeRing(5.5*k,signCol.gul,2.4*k);strokeRing(0,signCol.rod,9*k);
  if(c){ctx.save();ctx.translate(c[0],c[1]-3*k);ctx.scale(.62*k,.62*k);ctx.lineWidth=8;ctx.strokeStyle=signCol.gul;ctx.stroke(upArrow);ctx.fillStyle=signCol.svart;ctx.fill(upArrow);ctx.restore();}
 }else if(lock){
  if(target.id!==aimId){aimId=target.id;aimSince=elapsed;}
  if(c)aimDot(c,4*k);
  const car=!!cars.find(q=>q===target),snap=1+.45*(1-clamp((elapsed-aimSince)/.13,0,1))**2,y=car?.05:target.y;
  const w=(car?target.bus?2.2:1.55:1)*snap,l=(car?target.bus?6.1:2.8:1)*snap;
  ringMid=layRing(target.x,y,target.z,car?target.yaw:0,w,l);if(!ringMid)return c;
  const least=17*ui.u/Math.max(1,ringBox[0]);if(least>1)ringMid=layRing(target.x,y,target.z,0,w*least,l*least); // far down a person is a few pixels: the ring is not
  const j=clamp(ringBox[0]/46,.62,1.25);strokeRing(0,'rgba(18,147,74,.24)',0);strokeRing(0,signCol.natt,11*j);strokeRing(0,'#fff',8.4*j);strokeRing(0,goCol,5*j);
  if(flights<6&&hits<8){const top=point([target.x,y+(car?target.bus?4.2:2.6:2.7),target.z]);if(top)goPlate(top[0],top[1]);}
 }else{
  aimId=null;strokeRing(0,'rgba(255,255,255,.14)',0);if(look==='tom')ctx.setLineDash([9*k,7*k]);
  strokeRing(0,signCol.natt,5.6*k);strokeRing(0,'#fff',3.2*k);ctx.setLineDash([]);if(c)aimDot(c,3.4*k);
 }
 return lock?ringMid:c;
}
// For whoever is new: a green sign that says it in words.
function goPlate(x,y){
 const u=ui.u,w=50*u,h=24*u;y-=h+4*u;boxPath(ctx,x-w/2,y,w,h,5*u);ctx.fillStyle='#fff';ctx.fill();boxPath(ctx,x-w/2+2*u,y+2*u,w-4*u,h-4*u,3.5*u);ctx.fillStyle=goCol;ctx.fill();
 ctx.fillStyle='#fff';ctx.font=signFont(15*u);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('NU!',x,y+h/2+1*u);
}
// How much is left to drop, right under the bird where the eyes already are. It goes away when the bird is full. On chili: how long it burns.
let barSeen=-9;
function tankBar(){
 const hot=chiliOn(),left=clamp(hot?(chiliUntil-elapsed)/chiliTime:tank,0,1);if(hot||emptyTank||tank<.995)barSeen=elapsed;if(barSeen>elapsed)barSeen=-9;
 const a=1-clamp((elapsed-barSeen-.4)/.35,0,1);if(a<=0)return;
 const m=camView===2?null:point([bird.x,bird.y,bird.z]),u=ui.u*(ui.form==='pc'?1.25:1),w=92*u,h=13*u,far=Math.hypot(camera.x-bird.x,camera.y-bird.y,camera.z-bird.z)||1;
 const x=(m?m[0]:width/2)-w/2,y=m?Math.min(height*.8,m[1]+.5*scale/far+7*u):height*.74,low=!hot&&(emptyTank||left<.3),blink=low&&elapsed%.36<.18;
 ctx.globalAlpha=a;boxPath(ctx,x-1.5*u,y-1.5*u,w+3*u,h+3*u,(h+3*u)/2);ctx.fillStyle=signCol.natt;ctx.fill();
 boxPath(ctx,x,y,w,h,h/2);ctx.fillStyle='#fff';ctx.fill();boxPath(ctx,x+1.8*u,y+1.8*u,w-3.6*u,h-3.6*u,(h-3.6*u)/2);ctx.fillStyle=hot?'#7a1f12':emptyTank?signCol.rod:signCol.bla;ctx.fill();
 const full=w-8*u,q=h-8*u;boxPath(ctx,x+4*u,y+4*u,Math.max(q,full*left),q,q/2);ctx.fillStyle=hot?(Math.sin(elapsed*20)>0?'#ff7a1a':'#ffb020'):blink?'#fff':low?signCol.gul:'#fff';ctx.fill();ctx.globalAlpha=1;
}
function drawHitmarker([x,y]){
 const age=elapsed-marker;if(age<0||age>.2)return;
 const gap=6+age*30,l=markerGold?14:9;ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-age/.2;ctx.lineCap='round';ctx.beginPath();
 for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ctx.moveTo(sx*gap,sy*gap);ctx.lineTo(sx*(gap+l),sy*(gap+l));}
 ctx.lineWidth=markerGold?7:5.5;ctx.strokeStyle=signCol.natt;ctx.stroke();ctx.lineWidth=markerGold?4:3;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
}
// The wanted sign: blue until the first star. The next star fills up from the left as the chaos grows, and for every star the sign has got dirtier.
const signSplats=[[95,14,12,1],[4,84,13,0],[80,96,11,0],[17,5,11,1],[60,2,10,0]]; // where on the sign (percent), how large, and whether it runs
// A fresh one, r large: a white blot that burst when it hit, the dark string in it, drops that flew further, and for one that runs three drips on their way down.
const blots=['M0-23C3-23 8-25 11-24C13-23 10-17 13-17C17-17 26-23 30-24C33-24 35-23 34-21C33-19 24-13 24-10C23-7 28-6 30-3C32-1 35 1 35 3C34 5 27 6 26 8C25 10 26 12 28 15C30 18 38 25 39 28C40 31 39 33 36 32C33 31 24 23 19 22C15 20 12 21 9 23C6 24 3 30 0 30C-3 31-5 26-8 24C-10 22-11 19-14 19C-17 18-23 21-25 20C-27 19-22 13-25 12C-28 10-37 11-43 11C-48 10-55 10-57 9C-60 8-60 6-57 4C-53 2-42 1-37-1C-32-2-29-4-27-6C-25-9-28-13-27-15C-25-17-19-14-18-16C-17-18-22-26-21-28C-21-31-20-32-18-31C-15-30-10-23-7-21C-4-20-3-23 0-23Z',
 'M0-20C2-20 6-27 9-27C11-26 11-21 13-19C16-17 20-15 25-14C30-13 40-14 44-13C48-12 49-11 47-10C44-8 31-5 29-2C27 1 34 5 32 7C31 10 23 10 22 13C21 16 25 21 24 24C24 26 23 28 21 27C18 27 14 21 10 21C7 21 3 28 0 28C-3 27-4 19-9 20C-14 21-25 32-29 34C-33 36-35 36-34 33C-33 30-23 21-22 17C-22 13-31 12-32 9C-33 7-27 3-28 0C-29-3-35-8-36-11C-37-13-36-14-34-14C-32-15-25-12-22-13C-19-14-19-18-17-20C-15-23-12-28-10-29C-7-31-6-30-5-28C-3-27-2-21 0-20Z'],
 blotString='M-14-6C-9-14-1-10-2-3-3 3 6 6 10 0 14-6 21-3 18 4 14 11 3 10-3 6-7 4-10 6-13 3-16 0-16-3-14-6Z';
function splatter(x,y,r,seed,run){
 const k=r/40,at=(d,o)=>{const a=hash(seed,d,2)*tau;return '<circle cx="'+(Math.cos(a)*o*1.2).toFixed(1)+'" cy="'+(Math.sin(a)*o*.85).toFixed(1)+'" r="'+(1.6+3*hash(seed,d,4)).toFixed(1)+'"/>';};
 const drip=(X,l,w)=>'<path class="ri" d="M'+(X-w)+' 4H'+(X+w)+'L'+(X+w*.75)+' '+l+'A'+w*1.15+' '+w*1.3+' 0 1 1 '+(X-w*.75)+' '+l+'Z"/>',long=64+26*hash(seed,7,1);
 return '<g transform="translate('+x+' '+y+') scale('+k.toFixed(3)+')"><g fill="#fdfcf6">'+(run?drip(-3,long,4.6)+drip(13,long*.62,3.4)+drip(-17,long*.42,3):'')+
  '<g class="fl"><g transform="rotate('+Math.round((hash(seed,1,1)-.5)*(run?50:300))+') scale('+(hash(seed,3,1)<.5?-1:1)+' 1)"><path d="'+blots[seed%2]+'"/>'+at(1,47)+at(2,58)+at(3,44)+at(4,66)+at(5,52)+'<path fill="#6f6d49" d="'+blotString+'"/></g></g></g></g>';
}
let wantedSays='';
function wantedSign(fill){
 const key=wanted+'|'+Math.round(fill/4)+'|'+(points>0);if(key===wantedSays)return;wantedSays=key;
 const el=$('meter');el.classList.toggle('gul',wanted>0);el.hidden=!points;el.setAttribute('aria-valuenow',String(fill));el.setAttribute('aria-valuetext',wanted+' av '+maxWanted+' stjärnor');
 $('stars').innerHTML=(wanted?'<svg class="kladd" viewBox="0 0 190 56" preserveAspectRatio="none">'+signSplats.slice(0,wanted).map(([x,y,r,run],k)=>splatter(x*1.9,y*.56,r,k+3,run)).join('')+'</svg>':'')+
  Array.from({length:maxWanted},(_,i)=>starSign(i<wanted?1:i===wanted?fill/100:0,wanted?'#14171b':'#f7f7f2')).join('');
}
// The big words. icon: what is printed before the word; the signs of danger find theirs by the word. --n is how many letters' heights wide all of it is:
// a long word is written smaller (see #feedback in style.css). Whoever is wanted has already been at the sign.
const bigIcon={HÖKEN:'hok','HÖKEN SLOG TILL':'hok',STRIDSVAGNAR:'vagn',POLISHELIKOPTERN:'heli',INSNÄRJD:'nat','AJ!':'utrop'};
function bigSign(title,sub,yellow,icon){
 asideIdle=true; // (see stepAside)
 const el=$('feedback'),look='<p class="skylt luft'+(yellow?' gul':'')+' ',danger=bigIcon[title];
 const pic=icon==='stars'?'<svg class="kladd" viewBox="0 0 120 112">'+splatter(86,27,29,wanted+2,1)+'</svg><span class="stj">'+starSign(1).repeat(wanted)+'</span>':
  icon==='slut'?'<span class="rund">'+roundSign('duva',{size:62,over:true})+'</span>':icon?'<span class="rund">'+roundSign(icon)+'</span>':danger?'<span class="tri">'+triSign(danger,50)+'</span>':'';
 el.innerHTML='<div>'+look+'ord'+(pic?'':' utan')+(/[ÅÄÖ]/.test(title)?' prick':'')+'">'+pic+'<span>'+title+'</span></p>'+(sub?look+'under">'+sub+'</p>':'')+'</div>';
 ctx.font=(yellow?820:700)+' 100px Skylt';el.style.setProperty('--n',(ctx.measureText(title).width/100-.01*title.length+(yellow?1.03:pic?.71:.82)+(icon==='stars'?.185+.715*wanted:pic?1.25:0)+.05).toFixed(3));
 el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
}
// How much is left to drop: the white edge of the round sign, on a phone that of the button. After a chili the edge is the time that is left of it.
let gaugeFace='',gaugeLeft=-1;
function poopGauge(playing){
 const hot=playing&&chiliOn(),face=(touchMode?'knapp':'skylt')+(hot?' chili':emptyTank?' slut':''),left=Math.round((hot?(chiliUntil-elapsed)/chiliTime:tank)*80)/80,el=$(touchMode?'t-fire':'tank');
 if(face!==gaugeFace){
  gaugeFace=face;gaugeLeft=-1;const word=touchMode&&!emptyTank?'BAJSA':'',o={rim:.999,w:touchMode?7.5:8,text:word,size:word?47:58,y:word?-12.5:0};
  el.innerHTML=roundSign(hot?'chili':'duva',emptyTank&&!hot?{...o,size:62,over:true}:o);
 }
 if(left!==gaugeLeft){gaugeLeft=left;const c=tau*(47-(touchMode?7.5:8)/2);el.querySelector('.rim').setAttribute('stroke-dasharray',(c*left).toFixed(1)+' '+c.toFixed(1));}
}
// On a phone on its side the big words stand between the points and the buttons: how wide the points are goes to style.css as --pw, when a digit is added.
let pointsWas='';
function scoreWide(){const key=$('points').textContent.length+ui.form+ui.u;if(key!==pointsWas){pointsWas=key;document.body.style.setProperty('--pw',$('score').offsetWidth+'px');}}
function hud(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
// ---- 3D scene -------------------------------------------------------------
const overlay=$('overlay2d'), ctx=overlay.getContext('2d');
const M={
 cube:boxMesh(),house:houseMesh(),gable:gableMesh(),vent:ventMesh(),mast:mastMesh(),cafe:cafeMesh(),balcony:balconyMesh(), // (houses.js)
 ball:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,10,6).build(),
 // Lighter balls for what is small on screen: falling drops (blob) and the mist, splashes and trails round them (dot).
 blob:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,7,4).build(),dot:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,5,3).build(),
 people:versions(figure),peopleShade:shadeFigure(),umbrella:umbrellaMesh(),dog:dogMesh(),pram:pramMesh(),
 cars:Object.fromEntries([...Object.keys(carKinds),'cab','lorry','bus'].map(k=>[k,versions(n=>vehicleMesh(k,n))])),carShades:carShades(),
 box:new Mesh().box(0,0,0,1,1,1,WHITE,1).build(),
 // A hot-air balloon: a teardrop envelope in alternating coloured and cream gores, with a skirt at the mouth.
 balloon:(()=>{const m=new Mesh(),cream=rgb('#efe6d2'),prof=[[.16,-1],[.2,-.9],[.34,-.74],[.66,-.36],[.9,0],[1,.36],[.93,.66],[.66,.9],[.3,.985],[0,1]],n=16;
  const at=(k,i)=>{const a=i*tau/n;return [prof[k][0]*Math.cos(a),prof[k][1],prof[k][0]*Math.sin(a)];};
  for(let i=0;i<n;i++)for(let k=1;k<prof.length;k++){const tint=(i%2===0)!==(k>6);m.quad(at(k-1,i),at(k-1,i+1),at(k,i+1),at(k,i),tint?WHITE:cream,tint?1:0);}
  for(let i=0;i<n;i++)m.quad(at(0,i),at(0,i+1),[at(0,i+1)[0]*.9,-1.07,at(0,i+1)[2]*.9],[at(0,i)[0]*.9,-1.07,at(0,i)[2]*.9],WHITE,1);
  return m.build();})(),
 // Police helicopter, nose towards +z: white with a blue band, dark glass, tail boom, fin and skids.
 // Police helicopter, nose towards +z: white with a blue and yellow checkered band, a framed canopy, doors with windows,
 // an engine housing with exhausts, a tapered tail boom with stabilisers and fin, skids, and a searchlight turret.
 heli:(()=>{const m=new Mesh(),blue=rgb('#1f3f9a'),yellow=rgb('#f2c230'),glass=rgb('#2c3f55'),dark=rgb('#25282c'),white=rgb('#eef0f4'),grey=rgb('#9aa0a8');
  m.ball(0,0,0,1.25,1.15,2.3,white,0,0,0,16,10);                                    // cabin
  m.ball(0,.22,1.3,1.04,.92,1.16,glass,-1,0,0,14,8).beam([0,1.05,1.05],[0,.15,2.3],.05,white); // canopy and its centre frame
  m.ball(0,-.42,0,1.27,.36,2.15,blue,0,0,0,16,4);                                  // dark belly
  const side=z=>1.25*Math.sqrt(Math.max(0,1-(z/2.3)**2));
  for(let k=0;k<9;k++)for(const row of [0,1]){const z0=-1.5+k*.34,y0=-.18+row*.17,col=(k+row)%2?yellow:blue; // checkered band
   for(const sx of [-1,1]){const x=sx*(side(z0+.17)*.985);m.box(x-.02,y0,z0,x+.02,y0+.17,z0+.34,col);}}
  for(const sx of [-1,1]){const x=sx*side(-.1)*.99; // a door with a window, and its outline
   m.box(x-.025,.2,-.75,x+.025,.75,.35,glass,-1).box(x-.03,-.32,-.8,x+.03,-.28,.4,dark).box(x-.03,-.32,.38,x+.03,.8,.42,dark);}
  m.ball(0,1.02,-.55,.72,.42,1.35,white,0,0,0,12,6);                                 // engine housing
  for(const sx of [-.3,.3])m.tube(sx,.95,1.15,-1.75,.13,.11,dark,0,0,0,8).ball(sx,1.05,-1.82,.12,.08,.06,rgb('#111'),0,0,0,6,3); // exhausts
  m.tube(0,1.3,1.75,-.2,.13,.1,dark,0,0,0,8).ball(0,1.78,-.2,.22,.12,.22,grey,-1,0,0,10,4);    // mast and hub
  m.beam([0,.35,-1.9],[0,.5,-4.2],.32,white).beam([0,.5,-4.2],[0,.62,-6.6],.18,white).beam([0,.22,-2.2],[0,.36,-4.4],.06,blue); // tapered boom with a stripe
  m.box(-1.05,.48,-5.55,1.05,.56,-5.15,white).box(-1.1,.38,-5.6,-1.0,.72,-5.1,blue).box(1.0,.38,-5.6,1.1,.72,-5.1,blue); // stabiliser with end plates
  m.loft([[-7.1,.55,2.25,.06,.04],[-6.3,.55,1.6,.09,.05]],blue);                       // fin
  for(const sx of [-1,1]){m.beam([sx*.75,-1.0,-1.1],[sx*.88,-1.62,-1.1],.06,dark).beam([sx*.75,-1.0,.95],[sx*.88,-1.62,1.05],.06,dark).beam([sx*.88,-1.66,-1.8],[sx*.88,-1.66,1.9],.07,dark).beam([sx*.88,-1.66,1.9],[sx*.88,-1.45,2.25],.07,dark);}
  m.ball(0,-.98,1.6,.26,.26,.26,dark,-1,0,0,10,6).beam([0,-1.05,-.6],[0,-1.4,-.9],.025,dark); // searchlight turret, antenna
  return m.build();})(),
 boat:new Mesh().loft([[-1.7,.02,.5,.2,.4],[-.9,0,.52,.55,.78],[.9,0,.52,.55,.78],[1.8,.12,.58,.08,.16]],WHITE,1).box(-.6,.3,-.2,.6,.36,.1,[.6,.6,.6],1).build(),
 tank:(()=>{const m=new Mesh(),track=[.22,.22,.2],steel=[.5,.5,.48];
  m.loft([[-3.3,.6,1.15,1.45,1.3],[-3,.5,1.55,1.55,1.4],[2.3,.5,1.55,1.55,1.4],[3.3,.65,1.1,1.45,1.3]],WHITE,1);
  for(const sd of [-1,1]){m.box(sd*1.55-.38,0,-3.35,sd*1.55+.38,.95,3.35,track,0,0,0,.9);for(let i=0;i<5;i++)m.wheel(sd*1.95,.48,-2.5+i*1.25,.44,.12,sd,track,steel);}
  m.box(-1.2,1.55,-3.1,1.2,1.7,-2.2,[.8,.8,.8],1);return m.build();})(),
 turret:(()=>{const m=new Mesh();
  m.loft([[-1.3,1.55,2.2,1.05,.8],[-.9,1.55,2.3,1.1,.85],[.9,1.55,2.3,1.1,.85],[1.4,1.6,2.1,.9,.7]],[.92,.92,.92],1);
  m.beam([0,2,1.2],[0,3.25,3.9],.13,[.6,.6,.6],1).beam([0,3.2,3.8],[0,3.4,4.2],.2,[.45,.45,.45],1);
  m.ball(.45,2.32,-.3,.32,.14,.32,[.75,.75,.75],1,0,0,8,4);return m.build();})(),
 // Trees, lamps, people and cars come in a near and a far version: past a few blocks the haze hides the detail,
 // so they are drawn with far fewer triangles. Most of the time a frame takes goes into drawing triangles.
 // Street furniture (props.js), and a plain version of each for the faster levels.
 lamp:lampMesh(),table:tableMesh(),stall:stallMesh(),bench:benchMesh(),statue:statueMesh(),bed:bedMesh(),kerb:kerbMesh(),bikes:bikesMesh(),
 plain:{lamp:lampMesh(1),table:tableMesh(1),stall:stallMesh(1),bench:benchMesh(1),statue:statueMesh(1),bed:bedMesh(1),kerb:kerbMesh(1)},
 chili:chiliMesh(),
 dome:(()=>{const m=new Mesh();for(let j=0;j<3;j++)for(let i=0;i<9;i++){const q=(a,b)=>{const t=a*tau/9,u=b*Math.PI/6,n=[Math.sin(u)*Math.cos(t),Math.cos(u),Math.sin(u)*Math.sin(t)];return [n,n];};
  const c=[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)];for(const k of [0,1,2,0,2,3])m.v(c[k][0],c[k][1],WHITE,1);}return m.build();})(),
};
// A smooth skin over a grid of points (one closed ring per row), for meshes that are built once. col(j) colours row j.
function skinMesh(m,P,col){
 const J=P.length,I=P[0].length,at=(j,i)=>P[clamp(j,0,J-1)][(i+I)%I];
 const N=P.map((row,j)=>row.map((_,i)=>{const a=at(j,i+1),b=at(j,i-1),c=at(j+1,i),d=at(j-1,i);
  const u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  return [n[0]/l,n[1]/l,n[2]/l];}));
 for(let j=0;j<J-1;j++)for(let i=0;i<I;i++){const k=(i+1)%I,c0=col(j),c1=col(j+1);
  m.v(P[j][i],N[j][i],c0);m.v(P[j+1][i],N[j+1][i],c1);m.v(P[j+1][k],N[j+1][k],c1);
  m.v(P[j][i],N[j][i],c0);m.v(P[j+1][k],N[j+1][k],c1);m.v(P[j][k],N[j][k],c0);}
 return m;
}
// The chili that floats over some roofs: a plump pod that curves to a point, with a green cap and a bent stalk.
function chiliMesh(){
 const m=new Mesh(),n=14,ring=(cx,y,r)=>Array.from({length:n},(_,i)=>{const a=i*tau/n;return [cx+Math.cos(a)*r,y,Math.sin(a)*r];});
 const top=rgb('#f2331f'),tip=rgb('#a8120d'),lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
 const pod=[[0,.2],[.05,.37],[.14,.44],[.3,.42],[.5,.34],[.68,.25],[.82,.16],[.93,.08],[1,.015]];
 skinMesh(m,pod.map(([t,r])=>ring(.5*t*t,1-2.25*t,r)),j=>lerp(top,tip,pod[j][0]**1.5));
 const green=rgb('#4d9a34'),dark=rgb('#2f6b22'),cap=[[.99,.3],[1.04,.33],[1.1,.24],[1.17,.11],[1.22,.075]],stalk=[0,.25,.5,.75,1];
 skinMesh(m,cap.map(([y,r])=>ring(0,y,r)),j=>j<2?green:dark);
 skinMesh(m,stalk.map(t=>ring(-.26*t*t,1.22+.42*t,.075-.02*t)),()=>dark);
 skinMesh(m,[ring(-.26,1.64,.055),ring(-.27,1.645,.012)],()=>dark);
 return m.build();
}
// A splatter: a dark wet core, a paler body with four rounded fingers, and a cream rim. The vertex colours
// multiply the instance colour, so one mesh serves every stain.
function splatMesh(upright,simple){
 // simple: the same outline with a third of the points and two rings instead of three, for stains seen from a distance
 const m=new Mesh(),P=(x,y)=>upright?[x,y,0]:[x,0,y],N=upright?[0,0,1]:[0,1,0];
 const core=[.6,.56,.34],body=[.86,.83,.64],rim=[1,1,1],rays=[.4,1.9,3.3,4.9];
 const angles=simple?[...Array.from({length:10},(_,i)=>i*tau/10+.1),...rays].sort((a,b)=>a-b):Array.from({length:36},(_,i)=>i*tau/36);
 const ring=angles.map(a=>{
  let r=.66+.16*Math.sin(a*3+1)+.09*Math.sin(a*7+2.4);
  for(const ray of rays){const d=Math.atan2(Math.sin(a-ray),Math.cos(a-ray))/.17;r+=.5*Math.exp(-d*d);}
  return [a,r];
 }),n=ring.length;
 const pt=(a,r)=>P(Math.cos(a)*r,Math.sin(a)*r);
 for(let i=0;i<n;i++){
  const [a0,r0]=ring[i],[a1,r1]=ring[(i+1)%n],k0=.34+.08*Math.sin(a0*5),k1=.34+.08*Math.sin(a1*5);
  m.v(P(.04,-.03),N,core,1);m.v(pt(a0,r0*k0),N,core,1);m.v(pt(a1,r1*k1),N,core,1);
  const quads=simple?[[pt(a0,r0*k0),core],[pt(a0,r0),rim],[pt(a1,r1),rim],[pt(a0,r0*k0),core],[pt(a1,r1),rim],[pt(a1,r1*k1),core]]:
   [[pt(a0,r0*k0),core],[pt(a0,r0*.8),body],[pt(a1,r1*.8),body],[pt(a0,r0*k0),core],[pt(a1,r1*.8),body],[pt(a1,r1*k1),core],
    [pt(a0,r0*.8),body],[pt(a0,r0),rim],[pt(a1,r1),rim],[pt(a0,r0*.8),body],[pt(a1,r1),rim],[pt(a1,r1*.8),body]];
  for(const [p,c] of quads)m.v(p,N,c,1);
 }
 return m.build();
}
M.cube.cull=M.house.cull=true;
const statics=[M.house,M.cube,M.lamp,M.table,M.stall,M.bench,M.statue,M.gable,M.vent,M.mast,M.cafe,M.balcony,M.bikes,M.bed,M.kerb,...Object.values(M.plain)];
const moving=[...M.people,M.umbrella,M.dog,M.pram,...Object.values(M.cars).flat(),M.tank,M.turret,M.heli,M.box,M.balloon,M.boat,M.chili,M.ball,M.blob,M.dot,M.dome], shades=[M.peopleShade,...Object.values(M.carShades)]; // (shades are only drawn into the shadow map)
const decals=[gooStains,gooCoats,gooJets]; // (goo.js)
// ---- What the camera can see. A ball of radius r round a point is in view unless it lies wholly outside one side of the picture.
const fr={kx:1,nx:1,ku:1,nu:1,kd:1,nd:1};
function frustumSetup(){
 fr.kx=width/(2*scale);fr.ku=height*.43/scale;fr.kd=height*.57/scale;
 fr.nx=Math.hypot(1,fr.kx);fr.nu=Math.hypot(1,fr.ku);fr.nd=Math.hypot(1,fr.kd);
}
function inView(x,y,z,r){
 const c=camera,dx=x-c.x,dy=y-c.y,dz=z-c.z,f=dx*c.s+dz*c.c,Z=f*c.cp-dy*c.sp;
 if(Z<-r)return false;
 const X0=dx*c.c-dz*c.s,Y0=dy*c.cp+f*c.sp,cr=c.cr??1,sr=c.sr??0,X=X0*cr+Y0*sr,Y=Y0*cr-X0*sr;
 return Math.abs(X)-fr.kx*Z<=r*fr.nx&&Y-fr.ku*Z<=r*fr.nu&&-Y-fr.kd*Z<=r*fr.nd;
}
// ---- Statics: buildings, trees and street furniture. Each block's instances are packed once and kept (packBlock).
// Every frame the blocks that are in view are copied, nearest first, into the meshes' instance buffers; what is behind
// the camera or outside the picture is never sent to the graphics card. Nearest first also means near buildings hide
// far ones before their pixels are shaded.
const blockGeo=new Map(),visBlocks=[];
function packBlock(i,j){
 const key=i+','+j;let g=blockGeo.get(key);if(g)return g;
 const b=block(i,j),lists={};
 const put=(name,x,y,z,yaw=0,sx=1,sy=1,sz=1,col=WHITE,mat=0,a0=0,a1=0,a2=0,a3=0)=>(lists[name]||(lists[name]=[])).push(x,y,z,yaw,sx,sy,sz,col[0],col[1],col[2],mat,a0,a1,a2,a3);
 let top=dressBlock(b,put);
 for(const [x,z,s,seed] of b.trees){const q=treeKind(s,seed),t=(lists.tree||(lists.tree=[]));t.push(x,treeRise(s,seed),z,seed*tau,s,s,s,...q.col,4,seed,q.kind,q.tall,q.wide);top=Math.max(top,7.5*s);}
 for(const [n,[x,z]] of b.lamps.entries())put('lamp',x,0,z,lampYaw[n]);
 for(const [x,z,p] of b.tables)put('table',x,0,z,0,1,1,1,rgb(parasolPaint[p]));
 for(const [x,z,p] of b.stalls)put('stall',x,0,z,0,1,1,1,rgb(parasolPaint[p]));
 for(const [x,z,yaw] of b.benches)put('bench',x,0,z,yaw);
 if(b.statue)put('statue',b.statue[0],0,b.statue[1],statueTurn);
 dressStreet(b,put);
 if(b.type===3){ // canal: quay walls down to the water, bridge edges and railings, gabled roofs
  const {x,z}=b,stone=rgb('#5d5850'),iron=rgb('#1e2124');
  for(const wx of [16.2,25.5]){put('cube',x+wx,WATER-.2,z+8,0,.3,.2-WATER,26,stone);put('cube',x+wx-.05,0,z+8,0,.4,.28,26,stone);}
  for(const wz of [7.6,34]){put('cube',x+16.5,-.7,z+wz,0,9,.7,.4,stone);put('cube',x+16.4,.0,z+wz+.1,0,9.2,.16,.2,stone);
   put('cube',x+16.4,.95,z+wz+.14,0,9.2,.08,.1,iron);for(let n=0;n<=9;n++)put('cube',x+16.45+n,.16,z+wz+.15,0,.07,.8,.07,iron);}
 }
 g={i,j,key,chili:b.chili,x:b.x+tile/2,z:b.z+tile/2,top,r:Math.hypot(tile*.71,top/2),dist:0,d:0};
 for(const name in lists)g[name]=new Float32Array(lists[name]);
 blockGeo.set(key,g);
 if(blockGeo.size>1200){const bi=Math.round(bird.x/tile),bj=Math.round(bird.z/tile);for(const [k,q] of blockGeo)if(Math.abs(q.i-bi)>16||Math.abs(q.j-bj)>16)blockGeo.delete(k);}
 return g;
}
function appendInst(m,arr){
 if(!arr)return;const at=m.n*ISTRIDE,need=at+arr.length;
 if(need>m.inst.length){const big=new Float32Array(Math.max(need,m.inst.length*2));big.set(m.inst.subarray(0,at));m.inst=big;}
 m.inst.set(arr,at);m.n+=arr.length/ISTRIDE;
}
// Fills the static meshes with the blocks that pass keep(block), nearest first, and uploads them.
// Trees further off use simpler models (appendTrees in props.js), and lamp posts are only drawn nearby (sights in gl.js).
function fillStatics(keep){
 const ix=Math.round(bird.x/tile),iz=Math.round(bird.z/tile);
 const n=sight.blocks;
 const F=gfx?M.plain:M;
 visBlocks.length=0;
 for(let i=ix-n;i<ix+n;i++)for(let j=iz-n;j<iz+n;j++){
  const g=packBlock(i,j);if(!keep(g))continue;
  g.d=Math.max(Math.abs(i-ix+.5),Math.abs(j-iz+.5));g.dist=(g.x-camera.x)**2+(g.z-camera.z)**2;visBlocks.push(g);
 }
 visBlocks.sort((a,b)=>a.dist-b.dist);
 for(const m of statics)m.n=0;for(const m of trees)m.n=0;
 for(const g of visBlocks){
  dressed(g,keep!==blockInView);
  if(g.d<sight.trees)appendTrees(g.tree);
  if(g.d<sight.lamps)appendInst(F.lamp,g.lamp);
  const near=g.d<sight.small;
  if(!onEventSquare(g.i,g.j)){appendInst(F.table,g.table);appendInst(F.stall,g.stall);if(near)appendInst(F.bed,g.bed);}
  appendInst(F.statue,g.statue);
  if(near){appendInst(F.bench,g.bench);appendInst(F.kerb,g.kerb);appendInst(M.cube,g.low);if(!gfx&&g.d<sight.small-1)appendInst(M.bikes,g.bikes);}
 }
 for(const m of statics)m.upload();for(const m of trees)m.upload();
}
const blockInView=g=>inView(g.x,g.top/2,g.z,g.r);
function buildStatics(){fillStatics(blockInView);}
// For the stored shadow maps: everything static that throws a shadow into the map of M, in view or not, drawn straight into it.
function drawShadowStatics(M){
 treeShade=true;fillStatics(g=>throwsInto(M,g.x,g.top/2,g.z,g.r));treeShade=false;
 for(const m of statics)m.draw();
 drawTrees(M);
}
let gooMat=-1; // -1 wet and glossy, -2 polished gold
const gooShade=['#f3f0e6','#ece6d2','#e0dabd','#f7f5ef','#d8d1b0'].map(rgb);
const hotShade=['#e8742a','#d9541e','#f0a03a','#c8401c','#e89a2a'].map(rgb); // what comes out after a chili
// The colour of a drop or a stain: number k of the palette in use (the two palettes need not be equally long).
const gooColour=(hot,k)=>{const list=hot?hotShade:gooShade;return list[((k%list.length)+list.length)%list.length];};
// A thick, tapering strand of goo between two points, turned to face the camera and shaded as wet.
function strand(p,q,w0,w1,col){
 const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],ex=camera.x-p[0],ey=camera.y-p[1],ez=camera.z-p[2];
 const sx=ay*ez-az*ey,sy=az*ex-ax*ez,sz=ax*ey-ay*ex,l=Math.hypot(sx,sy,sz)||1;if(w0<=.004&&w1<=.004)return;
 const u=[sx/l,sy/l,sz/l],a=Math.max(0,w0),b=Math.max(0,w1),m=[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],c=Math.min(a,b)*.6; // pinched in the middle
 goo.fan([[p[0]-u[0]*a,p[1]-u[1]*a,p[2]-u[2]*a],[p[0]+u[0]*a,p[1]+u[1]*a,p[2]+u[2]*a],[m[0]+u[0]*c,m[1]+u[1]*c,m[2]+u[2]*c],[m[0]-u[0]*c,m[1]-u[1]*c,m[2]-u[2]*c]],col);
 goo.fan([[m[0]-u[0]*c,m[1]-u[1]*c,m[2]-u[2]*c],[m[0]+u[0]*c,m[1]+u[1]*c,m[2]+u[2]*c],[q[0]+u[0]*b,q[1]+u[1]*b,q[2]+u[2]*b],[q[0]-u[0]*b,q[1]-u[1]*b,q[2]-u[2]*b]],col);
}
const dogCoat=['#8a5a30','#1f1b19','#c9a878','#e4ddd0','#4a3324'].map(rgb), splatCol=[...rgb('#f4f1e6')], smoke=rgb('#6c6a70'), bits=rgb('#4f4a26'), amber=rgb('#ffb020'), balloonPaint=['#d8362c','#f0b828','#2f7fc0','#3fa060','#e8742a'], rope=rgb('#c9a56a'), olive=rgb('#56633c'), charred=rgb('#2e302c');
function buildMoving(){
 spot.on=0;goo.mat=gooMat;for(const m of moving)m.clear();for(const m of shades)m.clear();for(const m of decals)m.clear();dyn.n=0;omen.n=0;goo.n=0;glow.n=0;veil.n=0;patches.n=0;for(const t of extraBatches)t.n=0;
 {const l=Math.hypot(sky.dir[0],sky.dir[2])||1;shadeX=-sky.dir[0]/l;shadeZ=-sky.dir[2]/l;shadeYaw=Math.atan2(shadeX,shadeZ);}
 const winding=new Set(thrown.filter(o=>o.windup>0).map(o=>o.owner));
 // Everybody is drawn in one of three versions, by how far away they are (the closest one is for Snygg only).
 if(!fast&&upcoming.length)upcoming.shift()();
 const range=fastest?80:fast?122:130,near2=fast||!M.people[0].count?0:26**2,far2=(fastest?30:fast?45:64)**2,carNear2=fast?0:32**2,carFar2=(fastest?40:fast?60:80)**2;
 for(const h of people){
  if(Math.abs(h.x-camera.x)>range||Math.abs(h.z-camera.z)>range||!inView(h.x,h.y+1,h.z,5))continue; // a person's shadow is short, so out of view means no trace in the picture
  const away=(h.x-camera.x)**2+(h.z-camera.z)**2+(h.y-camera.y)**2,fit=outfit(h);
  const down=scored.has(h.id),size=.93+.14*hash(h.phase,3,7),since=down?elapsed-fallen.get(h.id):0;
  // A hit knocks them flat. After a few seconds they get up again, turn to the bird and shake a fist.
  const t=down?clamp(since/.43,0,1)*(1-clamp((since-4.5)/.9,0,1)):0,lean=t*t*Math.PI*.49,angry=down&&since>5.2;
  const stride=down?0:h.dance?.35:h.fixed?0:h.running?.95:.55,pace=h.dance?h.dance:h.running?11:6.2,walks=!down&&!h.running&&fit.prop&&away<far2;
  const arms=winding.has(h.id)?1:angry?-.8-.2*Math.sin(elapsed*9+h.phase):h.dance&&!down?h.armsUp??.5+.5*Math.sin(elapsed*h.dance*.5+h.phase):down?0:h.drum?.17+.05*Math.sin(elapsed*12.4+h.phase):walks&&fit.prop===2?.16:0;
  if(angry)h.yaw=Math.atan2(bird.x-h.x,bird.z-h.z);
  if(fastest)blob(h.x+shadeX*.85,h.y+.05,h.z+shadeZ*.85,.5,1.35,shadeYaw,.72); // a short shadow lying away from the sun
  else if(away<1600&&!down&&h.y<.1){const k=Math.min(1,(1600-away)/500);blob(h.x,h.y+.03,h.z,.4*k,.48*k,h.yaw,-.6);} // or the dark where the feet are (it shrinks away instead of vanishing)
  const code=h.umb&&!down?fit.code|1<<21:fit.code,walk=elapsed*pace+h.phase,body=M.people[away<near2?0:away<far2?1:2];
  body.add(h.x,h.y+.13*t,h.z,h.yaw,size,size,size,fit.c,code,walk,stride,lean,arms);
  if(!fastest&&away<(fast?far2:12100))M.peopleShade.add(h.x,h.y+.13*t,h.z,h.yaw,size,size,size,fit.c,code,walk,stride,lean,arms);
  if(down)coat(body,.64,1.84,0,.02,h.phase*7,Math.floor(h.phase*997),fallen.get(h.id),false); // over the head and shoulders
  else if(h.umb)M.umbrella.add(h.x,h.y,h.z,h.yaw,1,1,1,rgb(parasolPaint[Math.floor(h.phase*7)%parasolPaint.length]),3);
  else if(walks){ // a dog or a pram, which also shrinks away in the distance
   const dog=fit.prop===1,k=Math.min(1,(far2-away)/(far2*.3)),sn=Math.sin(h.yaw),cs=Math.cos(h.yaw),x=dog?.52*k:0,z=(dog?.5:.85)*k;
   if(!fastest)blob(h.x+x*cs+z*sn,h.y+.03,h.z-x*sn+z*cs,(dog?.24:.42)*k,.55*k,h.yaw,-.6);
   (dog?M.dog:M.pram).add(h.x,h.y,h.z,h.yaw,k,k,k,dog?dogCoat[Math.floor(h.phase*5)%dogCoat.length]:wardrobe[Math.floor(h.phase*4)%wardrobe.length],3,elapsed*pace*1.6+h.phase,.5);}
 }
 for(const c of cars){
  if(!inView(c.x,2,c.z,wrecks.has(c.id)?14:c.bus?9:6))continue;
  const away=(c.x-camera.x)**2+(c.z-camera.z)**2+camera.y**2,look=bodyOf(c),rolling=!c.parked&&!c.stopped&&!wrecks.has(c.id),alarmed=alarms.has(c.id)&&elapsed-alarms.get(c.id)<9&&(elapsed-alarms.get(c.id))%.9<.5;
  if(fastest)blob(c.x+shadeX*(c.bus?1.7:.9),.05,c.z+shadeZ*(c.bus?1.7:.9),c.bus?2.1:1.6,c.bus?6.3:2.8,c.yaw,.75);
  else if(away<carFar2){const k=mix(.78,1,Math.min(1,(carFar2-away)/(carFar2*.3)));blob(c.x,.04,c.z,(c.bus?1.52:1.17)*k,(c.bus?5.6:2.36)*k,c.yaw,-.82);} // the dark under a car, a little wider than itself (far off it creeps in under it)
  if(!fastest&&away<(fast?carFar2:12100))look.shade.add(c.x,0,c.z,c.yaw,1,look.tall,1);
  const body=away<carFar2?M.cars[look.shape][away<carNear2*(c.bus?2:1)&&M.cars[look.shape][0].count?0:1]:M.cars[look.far][fastest||carKinds[look.far]?2:1];
  const struck=elapsed-(wrecks.has(c.id)?c.hitTime:alarms.get(c.id)??-9),dip=struck<.8&&struck>=0?1-(c.bus?.05:.11)*Math.exp(-struck*5.5)*Math.cos(struck*26):1; // it sags on its springs when it is hit
  body.add(c.x,0,c.z,c.yaw,1,(look.shape==='suv'&&away>=carFar2?1.05:1)*dip,1,look.col,look.mat,look.opts+(c.parked||wrecks.has(c.id)?0:1)+(!c.parked&&c.stopped?2:0)+(alarmed?4:0)+(rolling?32:0),c.parked?look.turn:(c.along||0)*(c.direction||1)/(c.bus?.48:.325)%tau,0,look.sign);
  const alarm=alarms.get(c.id);
  if(c.mess&&(alarm!==undefined||wrecks.has(c.id)))for(const h of c.mess)coat(body,c.bus?2.1:1.25,look.top,h.x,h.z,h.dir,h.n,h.t,h.hot);
  if(alarm!==undefined){ // hit while parked: flashing indicators for a while
   if(elapsed-alarm<9&&(elapsed-alarm)%.9<.5)for(const sx of [-1,1])for(const sz of [-1,1]){
    const lx=sx*(sz>0?.76:.8),lz=sz*1.93,sn=Math.sin(c.yaw),cs=Math.cos(c.yaw);M.ball.add(c.x+lx*cs+lz*sn,sz>0?.68:.8,c.z-lx*sn+lz*cs,0,.13,.09,.13,amber,2);}
  }
  if(wrecks.has(c.id)){
   smokeColumn(c.x+Math.sin(c.yaw)*(c.bus?4.6:1.6),c.bus?2.4:1.05,c.z+Math.cos(c.yaw)*(c.bus?4.6:1.6),elapsed-c.hitTime,hash(c.x,c.z,4),c.bus?1.4:1);
  }
 }
 for(const o of thrown){
  const held=o.windup>0,x=o.x,y=o.y+(held?.5:0),z=o.z,k=held?.75:1.25,turn=o.spin+o.age*9;
  if(o.kind==='net'||o.kind==='bignet'){if(held)M.ball.add(x,y,z,0,.2,.16,.2,rope);else drawNet(x,y,z,o.r||.3,false,[o.vx,o.vy,o.vz]);continue;}
  if(o.kind==='shell'){M.ball.add(x,y,z,0,.3,.3,.3,rgb('#2a2c2e'),-1);for(let i=1;i<5;i++)M.ball.add(x-o.vx*i*.012,y-o.vy*i*.012,z-o.vz*i*.012,0,.2+.08*i,.2+.08*i,.2+.08*i,smoke);continue;}
  // Recognisable groceries, a size bigger than life, each leaving a short trail so it can be seen coming.
  if(o.kind==='tomato'){M.ball.add(x,y,z,0,.26*k,.23*k,.26*k,rgb('#d8261c'),-1);M.ball.add(x,y+.2*k,z,turn,.12*k,.05*k,.12*k,rgb('#3f8a2c'));}
  else if(o.kind==='banana'){for(const s of [-1,0,1])M.ball.add(x+Math.sin(turn+s*.5)*s*.2*k,y-Math.abs(s)*.07*k,z+Math.cos(turn+s*.5)*s*.2*k,turn+s*.5,.085*k,.085*k,.2*k,rgb('#f2d024'));}
  else if(o.kind==='egg')M.ball.add(x,y,z,turn,.19*k,.25*k,.19*k,rgb('#f6efe2'),-1);
  else if(o.kind==='cabbage'){M.ball.add(x,y,z,turn,.32*k,.29*k,.32*k,rgb('#7fb04a'));M.ball.add(x+.08,y+.1,z,turn,.24*k,.2*k,.26*k,rgb('#a9d06a'));}
  else{M.ball.add(x,y,z,turn,.13*k,.1*k,.3*k,rgb('#6a3f24'));M.ball.add(x,y-.08*k,z,turn,.14*k,.04*k,.32*k,rgb('#1c1a19'));M.ball.add(x-Math.sin(turn)*.2*k,y+.1*k,z-Math.cos(turn)*.2*k,turn,.12*k,.13*k,.12*k,rgb('#6a3f24'));}
  if(!held)for(let i=1;i<4;i++){const q=.09*(1-i/4);M.dot.add(x-o.vx*i*.03,y-o.vy*i*.03,z-o.vz*i*.03,0,q,q,q,splatCol,gooMat);}
 }
 if(bird.snare>0)drawNet(bird.x,bird.y+.25,bird.z,1,true);
 // Chilis over the roofs: big, glossy, turning slowly and bobbing, with three sparks circling them.
 for(const g of visBlocks){
  const c=chiliAt(g);if(!c)continue;
  const t=elapsed+g.i*3+g.j,y=c[1]+.45*Math.sin(t*2.1);
  const k=1.25*chiliGrown(g)**.5; // it swells into place when it comes back
  M.chili.add(c[0],y-.2,c[2],t*1.3,k,k,k,WHITE,-1,0,0,.5);
  for(let k=0;k<3;k++){const a=t*2.6+k*tau/3;M.dot.add(c[0]+Math.cos(a)*1.9,y+.7*Math.sin(a*1.7+k),c[2]+Math.sin(a)*1.9,0,.09,.09,.09,amber,2);}
 }
 // Star targets with their props: rowing boats on the canal, hot-air balloons.
 for(let i=Math.floor(bird.x/tile)-3;i<=Math.floor(bird.x/tile)+3;i++)for(let j=Math.floor(bird.z/tile)-3;j<=Math.floor(bird.z/tile)+3;j++){
  const b=block(i,j);
  if(b.type===3)for(const [n,q] of boatsAt(b).entries())M.boat.add(q.x,WATER+.04,q.z,q.yaw,1,1,1,rgb(n?'#2f5d7a':'#8a5a34'));
 }
 for(const q of balloons()){
  const paint=rgb(balloonPaint[Math.floor(q.hue*40)%balloonPaint.length]),sway=.2*Math.sin(elapsed*.5+q.hue*9);
  M.balloon.add(q.x,q.y+7,q.z,q.hue*9+elapsed*.05,5.5,6.6,5.5,paint);
  // Wicker basket with a rim, two passengers and a burner that flares now and then.
  M.box.add(q.x-.8+sway,q.y-2.3,q.z-.8,0,1.6,1.15,1.6,rgb('#8a6436'));M.box.add(q.x-.88+sway,q.y-1.2,q.z-.88,0,1.76,.12,1.76,rgb('#4a3520'));
  for(const sx of [-.35,.35])M.ball.add(q.x+sx+sway,q.y-.85,q.z+.1*sx,0,.17,.19,.17,rgb(sx<0?'#dba27e':'#8a5a3c'));
  if((elapsed*.35+q.hue*5)%1<.35)M.ball.add(q.x+sway*.5,q.y+.1,q.z,0,.22,.5+.2*Math.sin(elapsed*30),.22,amber,2);
  for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]])ribbon([q.x+sx*.8+sway,q.y-1.1,q.z+sz*.8],[q.x+sx*.62,q.y+.45,q.z+sz*.62],.03);
  if(scored.has(q.id))coat(M.balloon,4.6,6.6,.3,0,q.hue*9,Math.floor(q.hue*997),elapsed-3,false);
 }
 for(const t of tanks){
  const alive=t.hp>0,paint=alive?olive:charred;
  const kick=t.recoil*t.recoil,bob=alive?.025*Math.sin(elapsed*13+t.id*9)*Math.min(1,t.speed/4):0,rel=t.turret-t.yaw;
  const pitch=t.pitch-.06*kick*Math.cos(rel),tx=t.x-Math.sin(t.turret)*.3*kick,tz=t.z-Math.cos(t.turret)*.3*kick;
  M.tank.add(t.x,bob,t.z,t.yaw,1,1,1,paint,0,0,0,pitch);M.turret.add(tx,bob,tz,alive?t.turret:t.turret+.5,1,1,1,paint,0,0,0,pitch*Math.cos(rel));
  const since=elapsed-t.fired;
  if(t.muzzle&&since<1.6){const [mx,my,mz]=t.muzzle; // flash, then a cloud of smoke that rolls away from the muzzle
   if(since<.09)M.ball.add(mx,my,mz,t.turret,.9,.6,1.3,amber,2);
   for(let i=0;i<5;i++){const f=since/1.6,q=(.4+1.6*f)*(1-.12*i);M.ball.add(mx+Math.sin(t.turret)*i*.5*(1+f),my+f*1.8+i*.1,mz+Math.cos(t.turret)*i*.5*(1+f),0,q,q,q,smoke);}
  }
  if(alive&&t.exhaust>.05)for(let i=0;i<3;i++){const f=(elapsed*1.4+i/3)%1,q=(.25+.5*f)*t.exhaust; // diesel smoke from the back deck
   M.ball.add(t.x-Math.sin(t.yaw)*3.1+.4*Math.sin(i*2),1.6+f*2.4,t.z-Math.cos(t.yaw)*3.1,0,q,q,q,charred);}
  for(let i=Math.max(0,t.splats.length-4);i<t.splats.length;i++){const h=t.splats[i];coat(h.up?M.turret:M.tank,1.1,h.up?2.3:1.7,h.x,h.z,h.dir,h.n,h.t,h.hot);}
  if(!alive)smokeColumn(t.x,2.3,t.z,t.dead,t.id,2.2);
 }
 for(let i=Math.floor(bird.x/tile)-2;i<=Math.floor(bird.x/tile)+2;i++)for(let j=Math.floor(bird.z/tile)-2;j<=Math.floor(bird.z/tile)+2;j++){
  const b=block(i,j);if(b.statue&&scored.has('st'+b.key)){statueAt[0]=b.statue[0];statueAt[2]=b.statue[1];coat(M.statue,1.1,5.3,0,0,b.i,Math.abs(b.i*7+b.j),elapsed-3,false,statueAt,0);}
 }
 // The hawk is drawn at its real size; a much larger copy goes only into the shadow map.
 if(sky.night)nightLights();
 if(fastest)blobShadows();
 drawEvent();
 hawkBird.on=false;hawkBird.warm();if(hawk){drawHawk();hawkShadow();}
 if(heli)drawHeli();
 quills.fill(); // loose feathers
 pigeon.on=false;if(camView!==2||crash||povCheek)renderBird();
 for(const m of moving)m.upload();for(const m of shades)m.upload();for(const m of decals)m.upload();dyn.upload();omen.upload();goo.upload();glow.upload();veil.upload();patches.upload();for(const t of extraBatches)t.upload();
}
// Night: every street lamp glows and throws a warm pool on the pavement, and vehicles have headlights that light
// the road ahead and red tail lights. The pools are added light that fades to nothing at their edge.
const lampGlow=rgb('#ffd38a'),headGlow=rgb('#fff4d6'),tailGlow=rgb('#ff2a1c');
// A pool of light on the ground: bright in the middle and falling off smoothly (roughly inverse-square, eased to
// nothing at the edge), built from several rings so the gradient has no hard rim.
function pool(x,y,z,yaw,rx,rz,col,ox=0,oz=0){
 const s=Math.sin(yaw),c=Math.cos(yaw),P=(u,v)=>[x+(u+ox)*c+(v+oz)*s,y,z-(u+ox)*s+(v+oz)*c],n=[0,1,0];
 const rings=[0,.12,.28,.46,.66,.84,1],fall=r=>{const q=1/(1+r*r*14);return col.map(v=>v*Math.max(0,q-.067*r)/(1-0));},N=20;
 for(let k=1;k<rings.length;k++){const r0=rings[k-1],r1=rings[k],c0=fall(r0),c1=fall(r1);
  for(let i=0;i<N;i++){const a0=i/N*tau,a1=(i+1)/N*tau,p00=P(Math.cos(a0)*rx*r0,Math.sin(a0)*rz*r0),p01=P(Math.cos(a1)*rx*r0,Math.sin(a1)*rz*r0),p10=P(Math.cos(a0)*rx*r1,Math.sin(a0)*rz*r1),p11=P(Math.cos(a1)*rx*r1,Math.sin(a1)*rz*r1);
   glow.smooth([p00,p10,p11],[n,n,n],[c0,c1,c1]);if(k>1)glow.smooth([p00,p11,p01],[n,n,n],[c0,c1,c0]);}}
}
// Headlights: two beams that leave the lamps narrow and spread into a long fan on the road, brightest just ahead
// of the car and fading with distance and towards the edges of the beam, plus a faint glow in the air.
function headBeams(c,L,W,y){
 const s=Math.sin(c.yaw),k=Math.cos(c.yaw),n=[0,1,0],len=c.bus?20:17,spread=.42,R=[0,.06,.16,.32,.55,.8,1],A=7;
 const at=(u,v,h)=>[c.x+u*k+v*s,h,c.z-u*s+v*k],I=(r,q)=>{const d=1-r,edge=Math.cos(q/spread*Math.PI/2)**2;return Math.max(0,d*d*(.4+.6*Math.exp(-r*3)))*edge;};
 for(const side of [-1,1]){
  const ox=side*W*.8,col=r=>r; // each lamp's beam starts at the lamp and aims slightly outwards
  for(let a=0;a<A;a++){const q0=-spread+2*spread*a/A,q1=-spread+2*spread*(a+1)/A;
   for(let j=1;j<R.length;j++){const r0=R[j-1],r1=R[j],pt=(r,q)=>at(ox+Math.sin(q+side*.06)*r*len*.9,L+.2+Math.cos(q)*r*len,.05),
    v=(r,q)=>{const i=I(r,q)*.034;return [i,i*.96,i*.8];};
    glow.smooth([pt(r0,q0),pt(r1,q0),pt(r1,q1)],[n,n,n],[v(r0,q0),v(r1,q0),v(r1,q1)]);glow.smooth([pt(r0,q0),pt(r1,q1),pt(r0,q1)],[n,n,n],[v(r0,q0),v(r1,q1),v(r0,q1)]);}}
  // the beam in the air: a thin wedge from the lamp down to the road, very faint
  const lamp=at(ox,L,y),far1=at(ox-1.6,L+8,.1),far2=at(ox+1.6,L+8,.1),g=[.006,.0058,.005],z0=[0,0,0];glow.smooth([lamp,far1,far2],[n,n,n],[g,z0,z0]);
 }
}
function nightLights(){
 const near=(x,z,r)=>Math.abs(x-camera.x)<r&&Math.abs(z-camera.z)<r,ix=Math.floor(camera.x/tile),iz=Math.floor(camera.z/tile),warm=[.07,.048,.022];
 for(let i=ix-3;i<=ix+3;i++)for(let j=iz-3;j<=iz+3;j++)for(const [n,[x,z]] of block(i,j).lamps.entries()){
  const yaw=[.8,-.8,2.4,-2.4][n],hx=x+Math.sin(yaw)*.85,hz=z+Math.cos(yaw)*.85;if(!near(hx,hz,140))continue;
  M.ball.add(hx,5.22,hz,0,.17,.08,.2,lampGlow,2);pool(hx,.05,hz,0,8,8,warm);
 }
 for(const c of cars){
  if(c.parked||!near(c.x,c.z,120))continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),L=c.bus?5.2:2.05,W=c.bus?.8:.62,y=c.bus?.9:.68;
  for(const sx of [-1,1]){M.ball.add(c.x+sx*W*k+L*s,y,c.z-sx*W*s+L*k,0,.12,.08,.06,headGlow,2);M.ball.add(c.x+sx*W*k-L*s,y+.05,c.z-sx*W*s-L*k,0,.11,.07,.05,tailGlow,2);}
  if(!wrecks.has(c.id))headBeams(c,L,W,y);
 }
}
// Smoke as soft, see-through puffs that always face the camera: thick and dark where it leaves the wreck, then
// rising, swelling, drifting off with the wind, turning paler and thinning out. A small engine fire flickers at
// its foot for the first seconds.
// On Snabbast only houses and trees throw real shadows, and without one, people and cars seem to float. A soft dark patch under each of
// them costs next to nothing and puts them back on the ground. The one under the bird also shows how high it is flying.
let shadeX=0,shadeZ=1,shadeYaw=0; // which way shadows fall this flight: away from the sun, along the ground
function blob(x,y,z,rx,rz,yaw,alpha){patches.add(x,y,z,yaw,rx*.967,rz*.967,alpha);} // (a circle this size covers as much as the ten-sided patch the sizes were tuned with)
function blobShadows(){
 const below=supportAt(bird.x,bird.z),high=bird.y-below;
 if(high>0&&(camView!==2||crash))blob(bird.x,below+.07,bird.z,.6+high*.012,.6+high*.012,0,.8*clamp(1-high/70,.4,1));
}
function puff(x,y,z,r,alpha,col){
 const c=camera,rx=c.c,rz=-c.s,ux=c.sp*c.s,uy=c.cp,uz=c.sp*c.c,nx=-c.cp*c.s,ny=c.sp,nz=-c.cp*c.c,N=8,inner=.6,a9=alpha*.9;
 const v=(ca,sa,k,al)=>veil.vert(x+(rx*ca+ux*sa)*r*k,y+uy*sa*r*k,z+(rz*ca+uz*sa)*r*k,nx,ny,nz,col[0],col[1],col[2],al);
 let c0=1,s0=0;
 for(let i=1;i<=N;i++){const a=i/N*tau,c1=Math.cos(a),s1=Math.sin(a); // a dense core and a soft rim
  veil.vert(x,y,z,nx,ny,nz,col[0],col[1],col[2],alpha);v(c0,s0,inner,a9);v(c1,s1,inner,a9);
  v(c0,s0,inner,a9);v(c0,s0,1,.001);v(c1,s1,1,.001);
  v(c0,s0,inner,a9);v(c1,s1,1,.001);v(c1,s1,inner,a9);
  c0=c1;s0=s1;}
}
const smokeDark=rgb('#4a4a50'),smokePale=rgb('#d2d2d8'),fire=rgb('#ff8a1e');
function smokeColumn(x,y,z,age,seed,size=1){
 if(Math.abs(x-camera.x)>140||Math.abs(z-camera.z)>140)return;
 if(fastest){if(age<7)M.ball.add(x,y+.3,z,0,.35*size,.5*size,.35*size,fire,2);return;}
 const strength=clamp(age/.4,0,1)*clamp(1.4-age/22,0,1);if(strength<=0)return;
 for(let i=0;i<16;i++){
  const t=((age*.26+i/16+hash(seed,i,1)*.06)%1),wind=t*t*4.5*size,rise=t*7*size;
  const r=(.45+t*2.2)*size*(.8+.4*hash(seed,i,2)),a=Math.min(.95,1.1*Math.pow(1-t,1.2)*Math.min(1,t*6))*strength;
  const col=t<.15?smokeDark:mixColor(smokeDark,smokePale,Math.min(1,(t-.15)/.5));
  puff(x+wind+.4*Math.sin(t*6+i),y+rise,z+wind*.4+.3*Math.cos(t*5+i),r,a,col);
 }
 if(age<7){const f=1-age/7,fl=.7+.3*Math.sin(elapsed*31+seed*9)*Math.sin(elapsed*17);M.ball.add(x,y-.15,z,0,.3*f*fl*size,.45*f*fl*size,.3*f*fl*size,fire,2);}
}
function mixColor(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
function drawHeli(){
 const h=heli;M.heli.add(h.x,h.y,h.z,h.yaw,1,1,1,WHITE,0,0,0,h.tilt);
 // The rotors spin far too fast for the eye: each is a see-through disc with two dark smeared blade streaks
 // turning in it, the way they look on film. Solid blades at 60 frames a second would strobe and seem to crawl.
 const sy=Math.sin(h.yaw),cy=Math.cos(h.yaw),sp=Math.sin(h.tilt),cp=Math.cos(h.tilt);
 const at=(x,y,z)=>{const y1=y*cp-z*sp,z1=y*sp+z*cp;return [h.x+x*cy+z1*sy,h.y+y1,h.z-x*sy+z1*cy];}; // a point on the helicopter
 const blur=rgb('#2a2d33'),skyward=[0,1,0];
 const disc=(centre,u,v,R,turn,base,dense,nrm)=>{
  const N=36,pt=(a,r)=>[centre[0]+(u[0]*Math.cos(a)+v[0]*Math.sin(a))*r,centre[1]+(u[1]*Math.cos(a)+v[1]*Math.sin(a))*r,centre[2]+(u[2]*Math.cos(a)+v[2]*Math.sin(a))*r];
  for(let i=0;i<N;i++){const a0=i/N*tau,a1=(i+1)/N*tau;
   // How much blade has just passed this sector: strong right behind each blade, fading round the circle.
   const smear=a=>{let s=0;for(const k of [0,1]){const d=wrap(turn+k*Math.PI-a,tau);s+=Math.exp(-d*2.6);}return s;};
   const al0=base+dense*smear(a0),al1=base+dense*smear(a1),tip=.06;
   veil.smooth([centre,pt(a0,R*.97),pt(a1,R*.97)],[nrm,nrm,nrm],[blur,blur,blur],[base*.6,al0,al1]);
   veil.smooth([pt(a0,R*.97),pt(a0,R),pt(a1,R)],[nrm,nrm,nrm],[blur,blur,blur],[al0+tip,al0+tip,al1+tip]);
   veil.smooth([pt(a0,R*.97),pt(a1,R),pt(a1,R*.97)],[nrm,nrm,nrm],[blur,blur,blur],[al0+tip,al1+tip,al1]);
  }
 };
 disc(at(0,1.84,-.2),at(1,0,0).map((q,i)=>q-[h.x,h.y,h.z][i]),at(0,0,1).map((q,i)=>q-[h.x,h.y,h.z][i]),5.8,h.rotor,.07,.6,skyward);
 const sideV=[cy,0,-sy];disc(at(.2,.68,-6.75),at(0,1,0).map((q,i)=>q-[h.x,h.y,h.z][i]),at(0,0,1).map((q,i)=>q-[h.x,h.y,h.z][i]),.95,h.rotor*1.6,.08,.4,sideV);
 const blink=Math.floor(elapsed*4)%2;M.ball.add(h.x+cy*.5,h.y+1.2,h.z-sy*.5,0,.16,.12,.16,rgb(blink?'#3c6dff':'#202a44'),2);M.ball.add(h.x-cy*.5,h.y+1.2,h.z+sy*.5,0,.16,.12,.16,rgb(blink?'#3a1414':'#ff3434'),2);
 // The searchlight lights the scene for real (spot in gl.js). What is drawn here is only the beam in the air:
 // brightest at the lamp, fading along its length and towards its edges, much stronger at night.
 const o=[h.x+sy*2,h.y-1.2,h.z+cy*2],d=h.beam,len=d[1]<-.05?Math.min(150,(o[1]-.05)/-d[1]):110;
 spot.on=sky.night?3.2:1.4;spot.pos=o;spot.dir=d;
 const up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],a=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],al=Math.hypot(...a);a.forEach((q,i)=>a[i]=q/al);
 const b=[d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]],steps=[0,.08,.25,.5,1],N=14,k=(sky.night?.06:.012)*(h.lit?1.4:1);
 const ringAt=f=>{const c=[o[0]+d[0]*len*f,o[1]+d[1]*len*f,o[2]+d[2]*len*f],R=.25+len*f*.13;return Array.from({length:N+1},(_,i)=>{const t=i/N*tau;return [c[0]+(a[0]*Math.cos(t)+b[0]*Math.sin(t))*R,c[1]+(a[1]*Math.cos(t)+b[1]*Math.sin(t))*R,c[2]+(a[2]*Math.cos(t)+b[2]*Math.sin(t))*R];});};
 const shade=f=>{const v=k*Math.pow(1-f,1.6)/(1+f*6);return [v,v*.97,v*.85];},nn=[0,1,0];
 for(let s=1;s<steps.length;s++){const r0=ringAt(steps[s-1]),r1=ringAt(steps[s]),c0=shade(steps[s-1]),c1=shade(steps[s]);
  for(let i=0;i<N;i++){glow.smooth([r0[i],r1[i],r1[i+1]],[nn,nn,nn],[c0,c1,c1]);glow.smooth([r0[i],r1[i+1],r0[i+1]],[nn,nn,nn],[c0,c1,c0]);}}
 M.ball.add(o[0],o[1],o[2],0,.3,.3,.3,rgb('#fff6d0'),2);
}
// A thin strip between two points that always faces the camera.
function ribbon(p,q,w,col){
 const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],ex=camera.x-p[0],ey=camera.y-p[1],ez=camera.z-p[2];
 let sx=ay*ez-az*ey,sy=az*ex-ax*ez,sz=ax*ey-ay*ex;const l=w/(Math.hypot(sx,sy,sz)||1);sx*=l;sy*=l;sz*=l;
 dyn.fan([[p[0]-sx,p[1]-sy,p[2]-sz],[p[0]+sx,p[1]+sy,p[2]+sz],[q[0]+sx,q[1]+sy,q[2]+sz],[q[0]-sx,q[1]-sy,q[2]-sz]],col||rope);
}
// A net in flight: a diamond mesh with knots, a thicker edge rope and lead weights at the corners,
// opened like a parachute with the weights leading. It ripples as it flies.
const knot=rgb('#5e4c30'),snareRope=rgb('#a88a58'),lead=rgb('#2c2f33');
function drawNet(x,y,z,r,wrap,dir){
 if(wrap)return drawSnare();
 let u=[1,0,0],v=[0,0,1],f=[0,-1,0];
 if(dir){
  const l=Math.hypot(...dir)||1;f=dir.map(q=>q/l);
  u=[f[2],0,-f[0]];const ul=Math.hypot(u[0],u[2])||1;u=[u[0]/ul,0,u[2]/ul];
  v=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];
 }
 const n=r>2?9:6,bag=dir?-.6:.45,rip=elapsed*9+x;
 const at=(i,j)=>{const a=i/n*2-1,b=j/n*2-1,c=(a+b)/2,e=(a-b)/2; // turned 45 degrees: diamonds, corners at the four weights
  const d=(a*a+b*b)/2-.5,w=.06*r*Math.sin(rip+a*3)*Math.cos(rip*.8+b*3);
  return [x+(u[0]*c+v[0]*e)*r*1.2-f[0]*(bag*r*d+w),y+(u[1]*c+v[1]*e)*r*1.2-(dir?f[1]:1)*(bag*r*d+w),z+(u[2]*c+v[2]*e)*r*1.2-f[2]*(bag*r*d+w)];};
 const thin=.008+.005*r;
 for(let i=0;i<=n;i++)for(let j=0;j<n;j++){
  const edge=i===0||i===n;
  ribbon(at(i,j),at(i,j+1),edge?thin*2.6:thin,rope);ribbon(at(j,i),at(j+1,i),edge?thin*2.6:thin,rope);
 }
 if(r<2.5)for(let i=1;i<n;i++)for(let j=1;j<n;j++){const k=at(i,j),q=thin*1.6;M.ball.add(k[0],k[1],k[2],0,q,q,q,knot);}
 for(const [i,j] of [[0,0],[0,n],[n,0],[n,n]]){const c=at(i,j),q=.08+.04*r;M.ball.add(c[0],c[1],c[2],0,q,q*1.3,q,lead,-1);}
}
// Snared: the mesh is pulled tight around the bird's body (the wings are pinned inside it, see renderBird),
// bunched up under the belly, with the weighted corners hanging below on short lines that trail behind.
function drawSnare(){
 const b=bird,t=elapsed,M_=11,L_=7,v=forwardSpeed();
 const P=(i,k)=>{
  const lon=i/M_*tau,lat=-1.25+2.5*k/(L_-1),bulge=1+.07*Math.sin(lon*4+k*2+t*7)+.05*Math.sin(t*13+i);
  return birdPoint([Math.cos(lat)*Math.cos(lon)*.34*bulge,.11+Math.sin(lat)*.27*bulge+(lat<0?-.06*Math.cos(lon)**2:0),-.2+Math.cos(lat)*Math.sin(lon)*.86*bulge]);
 };
 for(let i=0;i<M_;i++)for(let k=0;k<L_;k++){
  const p=P(i,k);
  if(k<L_-1)ribbon(p,P(i,k+1),.0065,snareRope);
  ribbon(p,P((i+1)%M_,k),.0065,snareRope);
  if(camView!==2||crash)M.ball.add(p[0],p[1],p[2],0,.011,.011,.011,knot);
 }
 // Four lines from the bottom of the bag down to the weights, swinging and dragged back by the airflow.
 const back=[-Math.sin(b.angle),0,-Math.cos(b.angle)];
 for(let n=0;n<4;n++){
  const top=P(n*3%M_,0),len=.32+.1*(n%2),swing=.12*Math.sin(t*5+n*1.7),drag=clamp(v/30,.2,1)*.5;
  const end=[top[0]+back[0]*len*drag+Math.cos(b.angle)*swing,top[1]-len*(1-.4*drag),top[2]+back[2]*len*drag-Math.sin(b.angle)*swing];
  ribbon(top,end,.008,snareRope);M.ball.add(end[0],end[1],end[2],0,.03,.04,.03,lead,-1);
 }
}
// What comes flying is put on a warning sign by name: the authorities are thorough.
const flying={tomato:'Flygande tomat',banana:'Flygande banan',egg:'Flygande ägg',cabbage:'Flygande kålhuvud',shoe:'Flygande sko',net:'Flygande nät',bignet:'Mycket stort nät',shell:'Flygande granat'};
const fromEdge=()=>touchMode?safeEdge.t+(width>height?62:112)*ui.u:92*ui.u; // the arrows round the middle keep below the signs
function drawThreats(){
 let near=10,danger='';const U=Math.max(.85,ui.u);
 for(const o of thrown){
  if(o.windup>0){const m=point([o.x,o.y+1.5,o.z]);if(m)stamp(triangle('utrop'),m[0],m[1],.62*U*(1+1.2*Math.max(0,o.windup-.35)/.1));} // somebody takes aim
  else{ // a red ring follows everything that is in the air
   const far=Math.hypot(o.x-bird.x,o.y-bird.y,o.z-bird.z),m=far<70&&point([o.x,o.y,o.z]);if(far<near){near=far;danger=flying[o.kind]||'Se upp';}
   if(m){ctx.beginPath();ctx.arc(m[0],m[1],(o.kind==='shell'||o.kind==='bignet'?17:11)*U,0,tau);ctx.fillStyle='rgba(255,206,31,.28)';ctx.fill();ctx.lineWidth=5.5;ctx.strokeStyle=signCol.natt;ctx.stroke();ctx.lineWidth=3.4;ctx.strokeStyle=signCol.rod;ctx.stroke();}
  }
 }
 if(heli&&heli.lock>.02){ // the searchlight is on the bird: the red edge of the sign over it fills up, then the net comes
  const m=point([bird.x,bird.y+1.7,bird.z]);
  if(m){const r=15*U;ctx.beginPath();ctx.arc(m[0],m[1],r+3,0,tau);ctx.fillStyle=signCol.natt;ctx.fill();ctx.beginPath();ctx.arc(m[0],m[1],r,0,tau);ctx.fillStyle=signCol.gul;ctx.fill();
   ctx.beginPath();ctx.arc(m[0],m[1],r,-tau/4,-tau/4+tau*clamp(heli.lock,0,1));ctx.lineWidth=5*U;ctx.strokeStyle=signCol.rod;ctx.stroke();printIcon(ctx,'heli',m[0]-9*U,m[1]-9*U,18*U,signCol.svart);}
  if(heli.lit&&elapsed>bannerUntil)warning('Du är upplyst. Göm dig','heli');
 }
 for(const t of tanks){ // tanks show how much more they can take, and say so when they aim
  if(t.hp<=0)continue;const m=point([t.x,5,t.z]);if(!m||Math.hypot(t.x-bird.x,t.z-bird.z)>170)continue;
  const w=46*U,h=7*U;boxPath(ctx,m[0]-w/2-2,m[1]-h/2-2,w+4,h+4,3);ctx.fillStyle=signCol.vit;ctx.fill();boxPath(ctx,m[0]-w/2,m[1]-h/2,w,h,2);ctx.fillStyle=signCol.svart;ctx.fill();boxPath(ctx,m[0]-w/2,m[1]-h/2,w*t.hp/14,h,2);ctx.fillStyle=signCol.rod;ctx.fill();
  if(t.aim>0)stamp(plate('Siktar',Math.round(15*U),'gul'),m[0],m[1]-22*U,1+.06*Math.sin(elapsed*22));
 }
 const h=hawk;
 if(h&&(h.mode==='lock'||h.mode==='stoop')){
  if(elapsed>bannerUntil)warning(h.mode==='lock'?'Höken siktar på dig':'Höken dyker. Sväng','hok');
  // A warning sign near the edge of the picture shows where it is coming from.
  const v=cameraPoint([h.x,h.y,h.z]),l=Math.hypot(v[0],v[1])||1,dx=v[0]/l,dy=-v[1]/l,reach=Math.min(width,height),x=width/2+dx*reach*.38,y=Math.max(fromEdge()+30*U,height*.46+dy*reach*.34),big=(h.mode==='stoop'?1.35:1.05)*U*(1+.07*Math.sin(elapsed*(h.mode==='stoop'?26:14)));
  ctx.save();ctx.translate(x+dx*31*big,y+dy*31*big);ctx.rotate(Math.atan2(dy,dx));ctx.scale(big,big);ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-7,-12);ctx.lineTo(-2,0);ctx.lineTo(-7,12);ctx.closePath();
  ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle=signCol.natt;ctx.stroke();ctx.lineWidth=4;ctx.strokeStyle=signCol.rod;ctx.stroke();ctx.fillStyle=signCol.gul;ctx.fill();ctx.restore();
  stamp(triangle('hok'),x,y,big);
 }else if(danger&&elapsed>bannerUntil)warning(danger,'utrop');
}
// Numbers that rise from where the hit landed, and what the victims have to say about it.
function drawWorldText(){
 const U=Math.max(.9,ui.u);
 for(const q of popups){
  const age=elapsed-q.t,m=point([q.x,q.y+age*1.6,q.z]);if(!m)continue;
  ctx.globalAlpha=clamp(2.4-age*2.4,0,1);
  text(q.text,m[0],m[1],(q.gold?30:21)*U*(1+.5*Math.max(0,1-age*7)),'#fff','center',q.gold?860:760);
 }
 ctx.globalAlpha=1;
 for(const q of bubbles){
  const age=elapsed-q.t,m=point([q.x,q.y,q.z]);if(!m||cameraPoint([q.x,q.y,q.z])[2]>95)continue;
  const sp=saying(q.text),k=Math.min(1,.4+age*8)*U;
  ctx.globalAlpha=clamp((1.5-age)/.3,0,1);ctx.drawImage(sp.c,m[0]-sp.cw*k/2,m[1]-(sp.ch-1)*k,sp.cw*k,sp.ch*k);
 }
 ctx.globalAlpha=1;
}
function saying(str){ // a white plate with a tail
 const key='säger|'+str,sp=textCache.get(key);if(sp)return sp;
 ctx.font=signFont(13,800);const w=Math.ceil(ctx.measureText(str).width)+20,h=25;
 return sprite(key,w+6,h+16,g=>{
  g.shadowColor='rgba(10,19,38,.5)';g.shadowBlur=3*ink;boxPath(g,3,3,w,h,5);g.moveTo(w/2-3,h+2);g.lineTo(w/2+3,h+12);g.lineTo(w/2+9,h+2);g.closePath();g.fillStyle=signCol.vit;g.fill();g.shadowColor='transparent';
  g.font=signFont(13,800);g.textAlign='center';g.fillStyle=signCol.svart;g.fillText(str,w/2+3,h/2+7.7);
 });
}
// What was hit and what it paid: the newest line on top, painted on the picture under the small signs in the left-hand corner.
let extraRows=0; // how many rows the small signs take up (see extra)
let feedLow=0; // how far down the list of hits reaches: no signs over targets behind it
function drawFeed(){
 if(state==='end')return;
 const f0=ui.form,u=ui.u,pc=f0==='pc',m=pc?24*u:f0==='wide'?20*u:14*u,x=Math.max(touchMode?safeEdge.l:0,m)+4*u,top=Math.max(touchMode?safeEdge.t:0,pc?24*u:f0==='wide'?12*u:14*u),step=(pc?29:24)*u,px=Math.round((pc?20:17)*u);
 let y=top+(pc?82:f0==='wide'?68:118)*u+extraRows*(pc?40:34)*u-(extraRows?0:14*u),row=0;
 for(const f of feed){
  const age=elapsed-f.t;if(age>1.9||row>=(f0==='wide'?3:5))continue;
  ctx.globalAlpha=clamp((1.9-age)/.4,0,1);
  const cx=x-14*u*Math.max(0,1-age*8),yy=y+step*(row+++.5);
  if(f.amount)text('+'+f.amount,cx,yy,px,'#fff','left',820);
  text(f.label,cx+(f.amount?Math.max(px*2.4,textSprite('+'+f.amount,px,'#fff',820).w+px*.45):0),yy,px,'#fff','left',740);
 }
 ctx.globalAlpha=1;feedLow=y+step*row+12*u;
}
// ---- The small signs under the points. A sign is only touched when what it says is new; one that has nothing to say comes down.
const extraSays={};
function extra(id,html){
 const was=extraSays[id];if(was===html)return;const el=$(id);extraSays[id]=html;el.innerHTML=html;el.hidden=!html;
 if(was&&html&&was.length===html.length)return; // only the clock or a digit is new: as wide as before
 const box=$('extras');extraRows=box.offsetHeight?Math.round((box.offsetHeight+6*ui.u)/((ui.form==='pc'?40:34)*ui.u)):0;
}
// ---- Warnings about the hawk and the like. They are asked for picture by picture, stand where the wanted sign stood, and stay long enough to be read.
let warnedAt=-9,warnNow='',warnShown='',warnSince=0;
function warning(str,icon='utrop'){warnedAt=elapsed;warnNow=icon+'|'+str;}
// High up, the bird is near the top of the picture, where the big words and the warnings stand: then they keep to the right of it, in the place of the mission.
let aside=false,asideIdle=true;
function stepAside(){
 if(!bannerOn&&!warnShown){asideIdle=true;return;}
 const m=ui.form!=='tall'&&point([bird.x,bird.y+.9,bird.z]),high=!!m&&m[1]<(ui.form==='pc'?140:74)*ui.u||aside&&!asideIdle;asideIdle=false; // it moves over at any time, but never back in the middle of a word
 if(high!==aside){aside=high;$('feedback').classList.toggle('vid',high);$('warn').classList.toggle('vid',high);}
}
function showWarning(){
 const el=$('warn');
 if(warnNow&&warnNow!==warnShown&&(!warnShown||elapsed-warnSince>.5||!warnNow.startsWith('utrop'))){
  const [icon,str]=warnNow.split('|');warnShown=warnNow;warnSince=elapsed;asideIdle=true;el.innerHTML='<p class="skylt gul luft">'+triSign(icon,icon==='utrop'?44:50)+str+'</p>';el.classList.add('on');
 }else if(!warnNow&&warnShown&&(state!=='play'||elapsed<=bannerUntil||elapsed-warnedAt>.25&&elapsed-warnSince>.8||elapsed<warnSince)){warnShown='';el.classList.remove('on');}
 warnNow='';
}
const shadowCasters=[M.umbrella,...shades,M.tank,M.turret,M.heli,M.box,M.balloon,M.boat,M.chili,pigeonShade,dyn,omen,goo,...extraBatches];
const solidScene=[...statics,...moving,pigeon,hawkBird,dyn,goo,...extraBatches];
function draw3D(){
 frustumSetup();
 updateOpen();staticShadow(drawShadowStatics); // these only do anything when what is stored is out of date
 buildStatics();buildMoving();
 drawFrame(shadowCasters,solidScene,decals);
}
// ---- Killcam: the best hit of the flight, replayed slowly behind the end screen from a camera beside the victim.
// For the first few seconds it has the whole screen (see finish in game.js): then it starts just before the hit, by the clock, so that a
// slow computer gets to see the hit too. After that it goes round and round beside the panel.
let killPlay=0,killSide=0;
// Where the replay looks and from where: beside the bird at first, then down with the drop, and at the victim when it lands (k goes from 0 to 1).
function replayShot(clip,f,angle){
 const P=clip.pos,B=f.bird,k=clamp((f.elapsed-clip.at+.75)/.75,0,1)**2,look=[mix(B.x,P[0],k),mix(B.y,P[1]+1,k),mix(B.z,P[2],k)],r=mix(4.5,8.5,k);
 return {look,x:look[0]+Math.sin(angle)*r,y:look[1]+mix(1.3,2.9,k),z:look[2]+Math.cos(angle)*r};
}
// The side to film from: straight across if nothing is in the way, otherwise from where the least is.
function replayAngle(clip){
 const a=Math.atan2(clip.dir[0],clip.dir[1]),F=[.8,.5,.3,.15,0].map(t=>clip.frames.find(q=>q.elapsed>=clip.at-t)||clip.frames.at(-1));let best=null;
 const smoky=clip.frames.at(-1).cars.some(c=>c.wrecked&&Math.hypot(c.x-clip.pos[0],c.z-clip.pos[2])<14); // the smoke drifts one way (see smokeColumn), and from there nothing else would show
 const inWay=(x,y,z)=>solid(x,y,z,.4)||block(Math.floor(x/tile),Math.floor(z/tile)).trees.some(([tx,tz,s,seed])=>Math.hypot(x-tx,y-4.3*s*(.9+.25*seed),z-tz)<2.2*s);
 for(const turn of [1.57,-1.57,1.1,-1.1,2.1,-2.1,.6,-.6,2.6,-2.6]){
  let n=smoky&&Math.sin(a+turn)*.93+Math.cos(a+turn)*.37>.6?4:0;for(const f of F){const c=replayShot(clip,f,a+turn);for(let i=0;i<10;i++)if(inWay(mix(c.x,c.look[0],i/10),mix(c.y,c.look[1],i/10),mix(c.z,c.look[2],i/10)))n++;}
  if(!best||n<best.n)best={n,angle:a+turn};if(!n)break;
 }
 return best.angle;
}
// The best hit was caught by the city's own speed camera, and here is the evidence.
function evidence(clip,wide){
 const u=Math.max(.9,ui.u),px=Math.round((ui.form==='pc'?24:18)*u),a=plate('Trafikkamera '+(100+Math.floor(hash(clip.amount,clip.at,3)*90)),px,'bla','kam'),b=plate('Bevis: '+plain(clip.label)+', '+number(clip.amount)+' poäng',Math.round(px*.78),'vit');
 const left=Math.max(touchMode?safeEdge.l:0,(ui.form==='pc'?56:20)*u),top=Math.max(touchMode?safeEdge.t:0,(ui.form==='pc'?48:14)*u);
 const place=(sp,y)=>ctx.drawImage(sp.c,(wide?left:(width-sp.w)/2)-sp.m,y-sp.m,sp.cw,sp.ch);place(a,top);place(b,top+a.h+5*u);
}
function renderReplay(dt){
 const clip=killClip,F=clip.frames,t0=F[0].elapsed,len=F.at(-1).elapsed-t0,alone=!!endPanel,wide=width>600&&width>height;
 if(killPlay===0)render(dt); // one ordinary picture first: it lets go of the wind, the spray and the dark edges of the flight
 if(alone)killPlay=Math.max(.001,clip.at-t0-.9)+(performance.now()-endAt)/1000*.5;
 else if((killPlay+=dt*.4)>len+1.2)killPlay=.001; // slow motion, a short hold at the end, then round again
 killSide=alone?0:mix(killSide,1,1-Math.exp(-dt*7));
 let f=F[0];for(const q of F){if(q.elapsed-t0<=killPlay)f=q;else break;}
 const view=camView;camView=0; // the bird belongs in the picture, also for those who fly through its eyes
 clip.angle??=replayAngle(clip);
 try{withSnapshot(f,()=>{
  const {look,x:cx,y:cy,z:cz}=replayShot(clip,f,clip.angle),dx=look[0]-cx,dy=look[1]-cy,dz=look[2]-cz,side=wide?-killSide*Math.atan(.16*width/(Math.min(width*.88,height*.97)*.9)):0;
  const yaw=Math.atan2(dx,dz)-side,pitch=Math.atan2(-dy,Math.hypot(dx,dz));
  camera={x:cx,y:cy,z:cz,s:Math.sin(yaw),c:Math.cos(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch),cr:1,sr:0};
  scale=Math.min(width*.88,height*.97)*.9;
  draw3D();ctx.clearRect(0,0,width,height);drawWorldText();
  if(alone||wide)evidence(clip,wide); // (upright, the panel covers its place)
  if(alone)text(touchMode?'Tryck för att hoppa över':'Mellanslag hoppar över',width/2,height-(touchMode?safeEdge.b+4:24*ui.u),Math.round(17*Math.max(1,ui.u)),'#fff','center',700);
 });}finally{camView=view;}
 if(alone&&performance.now()-endAt>=replayTime)endPanel();
}
// While the wardrobe is open the picture is the bird on its own, up in the sky (see drawWardrobe in looks.js).
function previewLooks(){return looksLive&&state!=='play'&&state!=='crash'&&wardrobeOpen();}
function render(dt=1/60){
 const p=payload(),tt=landingTime(p),aim=at(p,tt),playing=state==='play';
 if(!crash||!rig)setCamera(dt);
 knockCamera();
 if(previewLooks())drawWardrobe(dt);else if(state==='menu')drawMenu();else draw3D();
 ctx.clearRect(0,0,width,height);
 if(!crash&&state!=='menu'&&!previewLooks()){
  drawThreats();
  // What is worth going out of the way for carries a small round sign with what it pays.
  posts=0;const phone=ui.form!=='pc',post=(what,x,y,z)=>{const far=Math.hypot(x-bird.x,z-bird.z);if(far>150)return;const m=point([x,y,z]);if(!m||feed.length&&m[1]<feedLow&&m[0]<200*ui.u&&elapsed-feed[0].t<1.9)return;for(let i=0;i<posts;i+=3)if(postAt[i+2]===what&&Math.abs(postAt[i]-m[0])<30*ui.u&&Math.abs(postAt[i+1]-m[1])<24*ui.u)return;if(posts<98){postAt[posts++]=m[0];postAt[posts++]=m[1];postAt[posts++]=what;}putPost(postSign(what),m[0],m[1],(phone?15+9*clamp(1-far/90,0,1):18+14*clamp(1-far/90,0,1))/34*ui.u);};
  for(const h of people)if((h.star||h.base>=60)&&!scored.has(h.id))post(h.base,h.x,h.y+2.3,h.z);
  for(const c of cars)if(c.show&&!alarms.has(c.id))post(60,c.x,2.1,c.z);
  for(const c of cars)if((c.cab||c.bus)&&!wrecks.has(c.id))post(c.bus?40:50,c.x,c.bus?3.4:1.9,c.z);
  for(const q of balloons())if(!scored.has(q.id))post(80,q.x,q.y+14,q.z);
  for(let i=Math.floor(bird.x/tile)-3;i<=Math.floor(bird.x/tile)+3;i++)for(let j=Math.floor(bird.z/tile)-3;j<=Math.floor(bird.z/tile)+3;j++){
   const b=block(i,j);if(b.statue&&!scored.has('st'+b.key))post(40,b.statue[0],6,b.statue[1]);
  }
  const R=hitRadius(bird.y-aim[1])*(bird.spread||1);
  const target=willHit(p,tt,R);
  const centre=drawAim(p,tt,aim,R,target);tankBar();if(centre)drawHitmarker(centre);
  drawWorldText();drawFeed();drawEventHud();
  for(const g of visBlocks){ // a chili in sight gets a sign too, so that it can be found from far away: round and blue, eat it
   const c=chiliAt(g);if(!c)continue;const far=Math.hypot(c[0]-bird.x,c[2]-bird.z);if(far>260||far<14)continue;
   const m=point([c[0],c[1]+1.6,c[2]]);if(m){ctx.globalAlpha=clamp((260-far)/60,0,1);putPost(postSign('chili'),m[0],m[1],(.75+.45*clamp(1-far/160,0,1))*Math.max(.85,ui.u));ctx.globalAlpha=1;}
  }
  // Streaks at the edges of the picture sell the speed of a dive.
  // Fast level flight (speed carried out of a dive) keeps a few thinner lines going.
  const airspeed=Math.hypot(forwardSpeed(),bird.vy),rush=oldFlight?Math.max(bird.fold*clamp((airspeed-12)/36,0,1),.5*clamp((airspeed-22)/20,0,1)):rushNow()*(.6+.4*Math.max(bird.tuck,bird.boost||0));
  if(rush>.12){
   ctx.save();ctx.translate(...windFrom());ctx.strokeStyle='#fff';ctx.lineCap='round';const reach=Math.hypot(width,height)/2;
   for(let i=0;i<36;i++){
    const a=i*tau/36+hash(i,4,1),f=(elapsed*(2.6+2*rush)+hash(i,2,5))%1,r0=reach*(.42+.5*f),r1=r0+reach*.2*rush;
    ctx.globalAlpha=.5*rush*(1-f);ctx.lineWidth=1.5+2*hash(i,6,3);ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke();
   }
   ctx.restore();
  }
 }
 // The signs round the edges. Nothing here is touched unless what it says is new.
 const lo=thresholds[wanted-1]||0,hi=thresholds[wanted],fill=wanted===maxWanted?100:Math.round(100*(points-lo)/(hi-lo));
 wantedSign(fill);hud('points',number(points));scoreWide();poopGauge(playing);showWarning();stepAside();
 for(const [i,el] of [...$('feathers').children].entries())el.classList.toggle('lost',i>=feathers);
 for(const n of [1,2])$('score').classList.toggle('kvar'+n,feathers===n);
 goalHud(playing);
 const down=bird.fold>.5||bird.vy<-14,diving=down||bird.speed>23,low=bird.y<14;
 extra('combo',playing&&combo>1?clockSign(Math.ceil(clamp(comboTime/2.6,0,1)*13)/13)+'×'+combo:'');
 extra('chip',!playing?'':diving&&low?(down?'×4 Lågt störtdyk':'×4 Låg fartdåre'):diving?(down?'×2 Störtdyk':'×2 Fartdåre'):low?'×2 Lågflyg':bird.y>38.5?'×½ Hög höjd':'');
 if(!playing)for(const n of [0,1])extra('fest'+n,'');
 // Sound and mood that follow the frame.
 windLevel();
 if(sound){whistle(playing?bird.tuck*clamp((Math.hypot(forwardSpeed(),bird.vy)-14)/38,0,1):0);sprayVoice(playing&&elapsed-lastDrop<.09);dread(playing&&hawk?hawk.dread:0);rotorSound(playing&&heli?clamp(1-Math.hypot(bird.x-heli.x,bird.y-heli.y,bird.z-heli.z)/150,0,1):0);ambience(playing,dt);carEngines(playing);
  // The nearest ringing car alarm: horn on, horn off, quieter and duller with distance.
  let horn=0;
  if(playing)for(const c of cars){const since=elapsed-(alarms.get(c.id)??-99);
   if(since<9&&since%.9<.5){const near=clamp(1-Math.hypot(c.x-bird.x,bird.y,c.z-bird.z)/95,0,1);horn=Math.max(horn,.055*near*near*near);}}
  alarmHorn(horn);}
 const fear=playing&&hawk?hawk.dread*(.8+.2*Math.sin(elapsed*9)):0,veil=$('dread');
 if(Math.abs(fear-(+veil.style.opacity||0))>.01)veil.style.opacity=fear.toFixed(2);
}
