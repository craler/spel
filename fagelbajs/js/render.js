'use strict';
// Camera, bird mesh, scene assembly for the WebGL renderer and the 2D overlay (sight, warnings, HUD).
// The cameras behind the bird. Players get the first. On the test site V, or the button, switches between them during a flight.
// back and rise: how far behind and above the bird; shoulder: how far to the side; zoom below 1 is a wider view;
// roll: how much the picture leans with the bird; lag: how quickly the camera swings round behind it (higher = stiffer).
// The flight camera (see flyCamera) keeps its distance, its side and its stiffness from the first. What is its own is how the
// picture tips. All the numbers for that are here: angles in degrees, below the horizon is +, shares of the picture from the top.
const camTries=[['Nuvarande',{back:6.8,rise:3.8,shoulder:1.05,zoom:1,roll:0,lag:11}],
 ['Flygkamera',{fly:true,back:6.8,rise:3.8,shoulder:1.05,zoom:1,roll:0,lag:11,
  // -- Level flight. look: how far down the picture is tipped. over: how high the camera sits above the bird, seen from the bird.
  look:15,over:21,                 // low between the houses: as today, with the horizon in the picture
  lookHigh:20,overHigh:29,lowTo:10,highFrom:24, // higher up: all of it from the second height (metres)
  ring:.75,clear:128,              // the picture tips down just enough to keep the landing spot this far up from the lower edge: a share of the
                                   // height, and at least so many pixels (on a phone the thumbs and the status are there)
  sky:.15,widest:.8,               // and it is just wide enough to get the skyline in, this far down from the upper edge, but never wider than this
  under:3,overMost:9,              // the bird is at most so far above and below the middle of the view
  // -- Dive and climb. The flight path decides how much of each view there is: all of it at dive and climb degrees.
  dive:60,diveLook:51,diveUnder:-4, // the street comes straight at you. look must be less than dive, or the landing spot leaves the picture. under: below 0 lifts the bird clear of the ring
  climb:44,climbLook:-4,climbLookHigh:8,climbUnder:13,climbMost:1.25, // sky and roof edges ahead; less of it high up, where nothing is in the way
  climbEase:8,                     // how quickly the climb view comes and goes: a short tap on the key should not rock the picture
  climbAim:.12,                    // the share of it that is left while pooping: then the landing spot must be in the picture
  calm:9,                          // a path less steep than this (degrees) hardly tips the picture: a bird that has lost feathers bobs all the time
  // -- Speed
  wideFast:.12,wideTuck:.07,       // a wider view at full speed and with folded wings
  diveWide:.3,near:.7,             // a dive needs no skyline and gives back so much of the width; near: how much of all the width the camera
                                   // makes up for by moving in, so that the bird keeps its size
  // -- How it moves: a spring without bounce. lead: it aims for where the path will be in so many seconds.
  spring:17,lead:.07,most:1500     // most: hardest turn of the picture, degrees/s2
 }]];
let camTry=0; // the one in use: today's camera, always so in the live game
if(testSite)camTry=save.num('chase',0,camTries.length-1);
const chaseLabel=()=>{$('chase-swap').textContent='Kamera: '+(camTry?'ny':'gamla');};
function swapCamera(){camTry=(camTry+1)%camTries.length;save.put('chase',camTry);chaseLabel();feedLine('KAMERA: '+(camTry?'NY':'GAMLA'));}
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
 if(fresh)rig={fly:true,yaw:b.angle,pitch:0,over:0,turnP:0,turnO:0,up:0};
 rig.yaw+=(wrap(b.angle-rig.yaw+Math.PI,tau)-Math.PI)*ease(T.lag,dt);
 const s=Math.sin(rig.yaw),c=Math.cos(rig.yaw),y=Math.max(1,b.y),high=ramp(y,T.lowTo,T.highFrom),H=Math.max(99,height),full=Math.max(1,Math.min(width*.88,H*.97));
 const over0=mix(T.over,T.overHigh,high),up0=T.back*Math.tan(over0*DEG),t=(Math.sqrt(36+2*gravity*y)-6)/gravity;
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
 const far=Math.min(Math.hypot(T.back,T.rise),T.back/Math.cos(rig.over))*(1-T.near*(1-scale/full)),back=far*Math.cos(rig.over),rise=far*Math.sin(rig.over);
 camera={x:b.x-s*back+c*T.shoulder,y:Math.max(.8,b.y+rise),z:b.z-c*back-s*T.shoulder,s,c,cp:Math.cos(rig.pitch),sp:Math.sin(rig.pitch),cr:1,sr:0};
 const rush=b.tuck*clamp((V-9)/40,.2,1),tremble=(.02+.1*rush*rush)*rush; // the faster the dive, the harder the picture trembles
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
 [-.56,.041,.046,.012],[-.5,.027,.066,.035],[-.43,.013,.088,.063],[-.33,.0145,.118,.0925],[-.21,.034,.150,.132],
 [-.07,.059,.178,.165],[.05,.079,.186,.176],[.14,.110,.168,.176],[.208,.176,.132,.16],
 [.25,.262,.114,.134],[.335,.292,.129,.12],[.412,.285,.084,.083],[.444,.278,.032,.043]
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
const pigeonHead={size:.78,up:-.007,on:.035};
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
  const R=n===0?bodyRings:bodyRings.filter((_,k)=>k%of(1,2,3,4)===0||k===bodyRings.length-1),N=of(24,14,9,6);
  const at=(j,i)=>{const [z,y,w,h]=R[clamp(j,0,R.length-1)],a=i*tau/N+Math.PI/2;return [w*Math.cos(a),y+h*Math.sin(a),z,a];};
  const o=sheet(R.length,N,(j,i)=>{const p=at(j,i),a=at(j,i+1),b=at(j,i-1),c=at(j+1,i),d=at(j-1,i),u=[0,1,2].map(k=>a[k]-b[k]),v=[0,1,2].map(k=>c[k]-d[k]);
   return [p.slice(0,3),[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],[0,0],[Math.sin(p[3]),Math.cos(p[3])]];},true);
  close(o,N,[[0,R[0][1],R[0][0]-.01],[0,.3,-1],[0,0],[1,0]],true);close(o+(R.length-1)*N,N,[[0,R.at(-1)[1],R.at(-1)[0]+.012],[0,0,1],[0,0],[.3,0]],true);
 }
 if(n<3)for(const s of [-1,1]){
  // An eye lies on the curve of the head; what it looks like is worked out pixel by pixel.
  const N=of(14,8,6),r=.027,on=(a,b,out)=>{const [,y,w,h]=ring(.348+a),u=(.308+b-y)/h;return [s*(w*Math.sqrt(1-u*u)+out),.308+b,.348+a];};
  const o=sheet(1,N,(_,i)=>{const a=i/N*tau,x=Math.cos(a),y=Math.sin(a);return [on(r*x,r*y,.0015),[s,.8*y,.8*x],[1,s],[x,y]];},true);close(o,N,[on(0,0,.008),[s,0,0],[1,s],[0,0]],true);
  // A foot, tucked in under the tail: a leg and three toes, each a thin three-sided rod.
  const rod=(P,r,t0,t1)=>{const o=sheet(P.length,3,(j,i)=>{const a=i/3*tau+.5,k=j/(P.length-1),q=r*(1-.45*k);return [[P[j][0]+q*Math.cos(a),P[j][1]+q*Math.sin(a),P[j][2]],[Math.cos(a),Math.sin(a),0],[3,s],[mix(t0,t1,k)]];},true);return o;};
  const hip=[s*.045,-.07,-.15],heel=[s*.04,-.082,-.31];
  if(n<2)rod([hip,heel],.011,0,.3);
  for(const [dx,dy,dz] of n<2?[[-.018,.004,-.085],[.004,.008,-.105],[.024,.004,-.085]]:[[.004,0,-.125]])rod(n?[heel,[heel[0]+dx,heel[1]+dy,heel[2]+dz]]:[heel,[heel[0]+dx*.6,heel[1]+dy-.004,heel[2]+dz*.55],[heel[0]+dx,heel[1]+dy+.012,heel[2]+dz]],n<2?.0075:.013,.3,1);
 }
 if(n<3){ // the beak: two slim halves, the upper one hooked, and the white swelling over its root
  const N=of(8,5,4),half=(P)=>{const o=sheet(P.length-1,N,(j,i)=>{const [z,y,w,h]=P[j],a=i/N*tau+Math.PI/2;return [[w*Math.cos(a),y+h*Math.sin(a),z],[Math.cos(a)/w,Math.sin(a)/h,15],[2,0],[j/P.length,0]];},true);const e=P.at(-1);close(o+(P.length-2)*N,N,[[0,e[1],e[0]],[0,-.3,1],[2,0],[1,0]],true);};
  const upper=[[.425,.279,.034,.026],[.462,.272,.021,.018],[.51,.267,.014,.013],[.545,.261,.010,.010],[.566,.246]],lower=[[.42,.262,.03,.02],[.47,.256,.017,.009],[.52,.253,.010,.006],[.548,.251]];
  half(n<1?upper:upper.filter((_,k)=>k!==1));if(n<2)half(n<1?lower:lower.filter((_,k)=>k!==1));
  const m=of(4,2,1),k=of(7,5,4);for(const s of n<2?[-1,1]:[0]){const c=[s*.011,.294,.452],r=n<2?[.0155,.013,.024]:[.026,.012,.022],P=(b,a)=>[Math.sin(b)*Math.cos(a),Math.sin(b)*Math.sin(a),-Math.cos(b)];
   const o=sheet(m,k,(j,i)=>{const q=P((j+1)/(m+1)*Math.PI,i/k*tau);return [q.map((v,x)=>c[x]+v*r[x]),q.map((v,x)=>v/r[x]),[2,s],[.5,1]];},true);
   for(const [row,z] of [[o,-1],[o+(m-1)*k,1]])close(row,k,[[c[0],c[1],c[2]+z*r[2]],[0,0,z],[2,s],[.5,1]],true);}
 }
 // One feather: length L from the bones, first shown at v0, half as wide as W; slim: how much narrower its outer half is; back: how far its end is swept towards the tail.
 // The edges are x from -1 to 1, and from above the one at 1 lies over its neighbour.
 const across=of([-1,0,1],[-1,1]),whole=of([0,.22,.45,.65,.8,.9,.965,1],[0,.5,.86,1],[0,.55,.88,1],[0,.8,1]),short=[0,.5,.8,.93,1];
 const shape=(t,slim)=>(.62+.38*Math.sin(Math.min(1,t/.6)*Math.PI/2))*Math.sqrt(1-clamp((t-.72)/.28,0,1)**2.4)*(1-slim*ease01((t-.35)/.4));
 const feather=(place,L,v0,W,tag,look,back=0,slim=0,along=whole)=>{const m=along.length,c=across.length;
  const o=sheet(m-1,c,(j,i)=>{const t=along[j],x=across[i],v=mix(v0,L,t);return [place(v,x*W*shape(t,slim)-back*t*t,.008*(1-x*x)+.005*x),[.3*x-.1,1,.06],tag,[v/L,x,v,look||0]];});
  close(o+(m-2)*c,c,[place(L,-back,.003),[-.1,1,.1],tag,[1,0,L,look||0]]);};
 { // the tail
  const N=of(12,7,7,3);for(let k=0;k<N;k++){const t=N>1?k/(N-1)*2-1:0,order=Math.abs(t);feather((v,w,h)=>[v,w,h+.006*(1-order)],.465-.03*t*t,.05,of(.041,.052,.052,.08),[4,t,hash(k,5,31)/.25],0);}
 }
 for(const s of [-1,1]){
  // How long a secondary is, q of the way out to the wrist: the rear edge of the wing runs straight however the bones bend. And how far back over it the small feathers reach.
  const second=q=>.365+.012*q-.2*q*(1-q),reach=q=>q<1?second(q)-.17:mix(.207,.15,q-1),thick=q=>q<1?mix(.05,.032,q):mix(.032,.01,q-1);
  // The smooth part of a wing: over the bones from the front edge and back over the roots of the flight feathers, a skin above and one below.
  const cols=of(20,10,6,4),front=.3; // this share of it lies ahead of the bones
  const rows=[of([0,.025,.09,.2,.38,.6,.8,1],[0,.08,.4,1],[0,.35,1],[0,1]),of([0,.05,.25,.6,1],[0,.35,1],[0,1])];
  const prof=(q,f,k)=>thick(q)*(k?-.4:1)*Math.sin(Math.PI*clamp(f,0,1)**.55)+(k?-.003:.004)*Math.min(1,f*30);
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
   for(let i=0;i<N;i++){const q=mix(q0,q1,(i+.5)/N);feather((v,w,h)=>[q,v,w,skin(q,Math.max(v,0))+h*.7+.002+(id>40?0:.003)],to(q),from(q),W,[9,s,9,id+i],q,0,0,short);}
  // The shoulder feathers: a sheet from the back, over the joint, out on the wing, so that the one grows out of the other. Its inner edge is a place on the body, its outer one a place on the wing.
  {const A=of([[-1,.155,1.1],[-.92,.178,.85],[-.68,.165,.5],[-.3,.12,.3],[-.05,.07,.2],[.01,.03,.18],[.03,-.01,.18],[.045,-.05,.2],[.055,-.085,.24]],[[-1,.155,1.1],[-.75,.17,.6],[-.2,.1,.22],[.03,-.01,.18],[.055,-.085,.24]],[[-1,.15,1.2],[-.2,.1,.22],[.055,-.085,.24]]),m=of(8,5,4),q=.42;
   sheet(A.length,m,(j,i)=>{const [v,z,a]=A[j],t=i/(m-1),[,y,w,h]=ring(z),e=.01,r0=ring(z-e),r1=ring(z+e),x=Math.sin(a),k=Math.cos(a),rise=((r1[1]+r1[3]*k)-(r0[1]+r0[3]*k))/(2*e);
    return [[(w+.002)*x,y+(h+.002)*k,z,t],[x/w*h,k,-rise*k],[10,s,j/(A.length-1),0],[q,v,(v<0?prof(q,(v+1)*front,0):skin(q,v))+.009*Math.min(1,(v+1)*4),a]];});}
  // The alula, a small tuft at the wrist that lifts when the wing works hard at low speed.
  for(let i=0;i<of(3,1,0);i++)feather((v,w,h)=>[v,w,h,i],.125-.02*i,0,.016,[11,s,9,90+i],i,0,0,short);
 }
 const m={n:I.length,vao:gl.createVertexArray()};gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
 attribs([[0,4,0],[1,3,4],[2,4,7],[3,4,11]],15,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return m;
}
// How far up or down the beak points: the flight (flight.js) keeps it along the path, leading a little into every bend.
function flightPitch(){return bird.vp??Math.atan2(bird.vy,Math.max(.01,forwardSpeed()));}
// The bird as drawFrame() meets it: in the picture, and (coarser) in the shadow map.
const pigeon={on:false,rows:new Float32Array(44*4),mesh:[],draw(){if(this.on)this.put(progBird,this.mesh[gfx]||=birdMesh(gfx),viewM,progMesh);},
 put(prog,m,M,back){if(back===progMesh)lightUniforms(prog);else{gl.useProgram(prog.p);gl.uniformMatrix4fv(prog.u.uVP,false,M);}
  gl.uniform4fv(prog.u['uB[0]'],this.rows);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);gl.useProgram(back.p);}};
const pigeonShade={draw(){if(pigeon.on)pigeon.put(progBirdShade,pigeon.mesh[3]||=birdMesh(3),lightM,progDepth);}};
const ease01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// One wing, written into the thirteen rows from o on. flex: how folded the joints are, from stretched out to folded away; arm, hand, tip: how steeply the parts slope
// upwards; fore: swung forwards; twist, twistTip: front edge down, at the shoulder and at the tip; bend: the feathers' own, upwards; alula: how far that one is lifted.
function holdWing(P,o,flex,arm,hand,tip,fore,twist,twistTip,bend,alula){
 const far=1-(1-flex)**1.6,h=mix(-.49,-1.26,flex)+fore,r=mix(.62,1.2,flex)+fore,m=mix(-.14,-1.65,far)+fore,last=mix(-.37,-1.74,far)+fore;
 const ex=.21*Math.cos(h),ez=.21*Math.sin(h),wx=ex+.3*Math.cos(r),wz=ez+.3*Math.sin(r),mx=wx+.17*Math.cos(m),mz=wz+.17*Math.sin(m),wide=Math.max(wx,mx,mx+.62*Math.cos(last))+.05,step=wide/9;
 let k=o*4;P[k++]=ex;P[k++]=ez;P[k++]=wx;P[k++]=wz;P[k++]=mx;P[k++]=mz;P[k++]=bend;P[k++]=step;P[k++]=mix(-1.6,-1.54,flex)+fore*.2;P[k++]=mix(-1.4,-1.57,flex)+fore*.6;P[k++]=last;P[k++]=alula;
 let x=.07,y=.185,at=0;const slope=q=>arm+(hand-arm)*ease01((q-wx+.17)/.32)+(tip-hand)*ease01((q-wx-.05)/.55);
 for(let i=0;i<10;i++){
  P[k++]=x;P[k++]=y;P[k++]=slope(at);P[k++]=mix(twist,twistTip,at/wide);
  for(let n=0;n<3;n++){const a=slope(at+step/6);x+=step/3*Math.cos(a);y+=step/3*Math.sin(a);at+=step/3;}
 }
}
function renderBird(){
 const b=bird,P=pigeon.rows,br=crash?0:b.brake||0,net=b.snare>0&&!crash,fl=net?1:b.fold*(crash?Math.exp(-crash.age*2):1),bank=(b.vb??b.bank)*1.02+(crash?.roll??0),pitch=flightPitch()+(crash?.pitch??0);
 const sy=Math.sin(b.angle),cy=Math.cos(b.angle),sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const squirm=crash?0:b.squirm||0; // chili cramps: the rump bends down and shakes (rumpBend in game.js), and the whole bird trembles
 // The beat, from the top of one stroke to the top of the next. The way down takes a little longer than the way up, and the body rides up on it.
 const beat=wingPhase/tau-Math.floor(wingPhase/tau),power=clamp((b.effort-.08)/.92,0,1),hard=clamp(Math.max(b.climb||0,br),0,1),down=.57-.05*hard;
 const wave=q=>{q-=Math.floor(q);return q<down?Math.cos(Math.PI*q/down):-Math.cos(Math.PI*(q-down)/(1-down));},rise=q=>{q-=Math.floor(q);return q<down?0:Math.sin(Math.PI*(q-down)/(1-down));};
 const bob=(crash?0:-.03*Math.cos(tau*(beat-.1))*b.effort)+squirm*.012*Math.sin(elapsed*43);
 function world([x,y,z]){
  y+=bob;const bx=x*cb+y*sb,by=y*cb-x*sb,bz=z*cp-by*sp;
  return [b.x+bx*cy+bz*sy,b.y+by*cp+z*sp,b.z-bx*sy+bz*cy];
 }
 // The head turns on the neck: into a turn, down at the target while spraying, and in small glances of its own. It keeps more level than the body does, and does not ride up and down with it.
 const hy=crash?.9*Math.sin(crash.age*7)*Math.exp(-crash.age*.7):b.lookYaw,hp=crash?-.5:b.lookPitch,hr=crash?0:clamp((b.vb??b.bank)*.6,-.65,.65); // in a crash the head lolls
 const {size,on}=pigeonHead,up=pigeonHead.up-.8*bob;
 function into(x,y,z,out,k,still){ // a point of the body to where it is in the world, the same way as BIRD_VS does it. still: it does not follow the head (the scarf)
  const w=still?0:clamp((z-.2)/.07,0,1);
  if(w){
   const f=1-(1-size)*w;x*=f;y=.235+(y-.235)*f+up*w;z=.2+(z-.2)*f+on*w;
   const cr=Math.cos(hr*w),sr=Math.sin(hr*w),ca=Math.cos(hy*w),sa=Math.sin(hy*w),ce=Math.cos(hp*w),se=Math.sin(hp*w);
   const x0=x*cr-(y-.25)*sr,py=x*sr+(y-.25)*cr+.05,pz=z-.2,x1=x0*ca+pz*sa,z1=-x0*sa+pz*ca;x=x1;y=py*ce+z1*se+.2;z=z1*ce-py*se+.2;
  }
  if(squirm&&z<-.06){const q=rumpBend([x,y,z]);x=q[0];y=q[1];z=q[2];}
  y+=bob;const bx=x*cb+y*sb,by=y*cb-x*sb,bz=z*cp-by*sp;
  out[k]=b.x+bx*cy+bz*sy;out[k+1]=b.y+by*cp+z*sp;out[k+2]=b.z-bx*sy+bz*cy;
 }
 // In a dive the wings lie close along the sides, wrists forward and the long feathers back along the tail; in a net they are pressed all the way in.
 const hug=ease01((fl-.35)/.55)*(net?1:.4),row=(i,x,y,z,w)=>{i*=4;P[i]=x;P[i+1]=y;P[i+2]=z;P[i+3]=w;};
 {const x1=sb*cy-sp*cb*sy,y1=cb*cp,z1=-sb*sy-sp*cb*cy;
  row(0,cb*cy+sp*sb*sy,x1,cp*sy,b.x+bob*x1);row(1,-sb*cp,y1,sp,b.y+bob*y1);row(2,-cb*sy+sp*sb*cy,z1,cp*cy,b.z+bob*z1);}
 row(3,hy,hp,hr,crash&&crash.age>.25?1:0);
 // The wings show the work: raised in a V on a gentle way down, bent upwards when they have to pull (see pose in flight.js).
 const vee=crash?0:b.vee||0,strain=crash?0:clamp((b.pull??1)-1,-.6,4),live=crash?Math.exp(-crash.age*9):1,lean=crash?0:b.vb??b.bank;
 const wind=clamp(Math.hypot(forwardSpeed(),b.vy)/30,.3,1.7)*(1+2*fl),t=elapsed; // every flight feather flutters by itself in the airstream, harder the faster the bird goes
 // A glide is never quite still: the bird trims it with small slow movements of its wings and tail. (Counted in beats, which go on in the menus too, and which the replay remembers.)
 const calm=crash?0:(1-power)*(1-fl)*(1-br),trim=calm*(.6*Math.sin(wingPhase*.53)+.4*Math.sin(wingPhase*1.17+1)),trim2=calm*Math.sin(wingPhase*.71+2);
 const q=squirm?(.4+.09*Math.sin(t*33)+.05*Math.sin(t*51))*squirm:0;row(4,q,squirm*.016*Math.sin(t*47),squirm*.01*Math.sin(t*41+1),crash?1.5*(1-live):1.15*ease01(br*1.3));
 row(5,Math.min(1.05,.07+.12*(1-fl)+.04*trim2+.5*Math.abs(lean)*(1-fl)+.8*br+.12*(b.climb||0)*power+.12*clamp(strain/2,0,1)+.3*squirm),.42*br+.1*vee+.03*trim2,.35*lean+.09*trim,hug);
 row(6,t%600,wind,3-feathers,1);row(7,size,up,on,.095);
 // The stroke: deep, with the front edge down on the way down; on the way up the wrist leads, the hand folds and trails, and is flung open again at the top. The tip lags behind the arm all the way.
 const deep=(.05+1.13*power*(1.7-.7*power))*(1-fl),mid=.15+.36*vee,go=Math.min(1,power*2.2),press=Math.sqrt(Math.max(0,1-Math.abs(wave(beat-.02))))*(beat<down?1:0);
 const arm=(mid+deep*wave(beat))*(1-fl)+.05*strain,hand=(mid-.07+.05*vee+deep*1.04*wave(beat-.075))*(1-fl)+.12*strain,tip=(mid-.02+.1*vee+deep*1.06*wave(beat-.14))*(1-fl)+.2*strain;
 const fold=(.30+.22*hard)*go*rise(beat+.05)**1.2,fore=-(.08+.13*hard)*deep*wave(beat)+.28*br;
 for(let k=0;k<2;k++){const side=k?1:-1,j=crash?.wings[k],flex=1-(1-fl)*(1-fold)*(1-.05-.03*trim2-.16*Math.max(0,lean*side)*(1-br)),m=(a,b)=>j?mix(a,b,live):b,own=side*trim;
  holdWing(P,8+k*13,m(.1+.9*fl,net?1:Math.min(flex,.84)),m(j?.arm,arm+.045*own),m(j?.wrist,hand+.06*own),m(j?.tip,tip+.07*own),m(0,fore),m(0,(.12*press-.10*rise(beat))*deep),m(0,(.45*press-.5*rise(beat))*deep-.05*own),m(0,.16*press*deep-.1*rise(beat)*deep+.05*strain+.05*calm),m(0,Math.min(1,1.1*br+.35*(b.climb||0)*power)));}
 pigeon.on=true;
 if(looksLive)drawLook(into,p=>{const o=[0,0,0];into(p[0],p[1],p[2],o,0);return o;},world);
}
// Outlined text is among the most expensive things a 2D canvas draws, and the same strings (the stars over the targets,
// the score feed, warnings) are drawn frame after frame. So every string is drawn once into a small picture of its own
// and after that only stamped out. Returns the width of the text.
const textCache=new Map();
function textSprite(str,px,fill,weight){
 const key=str+'|'+px+'|'+fill+'|'+weight;let sp=textCache.get(key);if(sp)return sp;
 const font=weight+' '+px+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',line=Math.max(3,px*.22),pad=Math.ceil(line)+2;
 ctx.font=font;const w=ctx.measureText(str).width,cw=Math.ceil(w+2*pad),ch=Math.ceil(px*1.5+2*pad);
 const c=document.createElement('canvas');c.width=Math.ceil(cw*density);c.height=Math.ceil(ch*density);
 const g=c.getContext('2d');g.scale(density,density);g.font=font;g.lineJoin='round';g.lineWidth=line;g.strokeStyle='#0b0e14d9';
 const bx=pad,by=pad+px*1.1;g.strokeText(str,bx,by);g.fillStyle=fill;g.fillText(str,bx,by);
 sp={c,w,bx,by,cw,ch};
 if(textCache.size>240)textCache.delete(textCache.keys().next().value); // the oldest one goes
 textCache.set(key,sp);return sp;
}
function text(str,x,y,size,fill='#fff',align='center',weight=800){
 // A whole size is drawn exactly. A size that is animating (a number popping up, a star growing as it comes closer)
 // is scaled down from the next step of four, so that a pop does not need a new picture for every frame.
 const px=Number.isInteger(size)?size:Math.max(8,Math.ceil(size/4)*4),sp=textSprite(str,px,fill,weight),k=size/px;
 ctx.drawImage(sp.c,x-(sp.bx+(align==='center'?sp.w/2:align==='right'?sp.w:0))*k,y-sp.by*k,sp.cw*k,sp.ch*k);
 return sp.w*k;
}
function drawSight([x,y],target){
 ctx.save();ctx.translate(x,y);ctx.lineCap='round';ctx.beginPath();
 for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.moveTo(Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(Math.cos(a)*12,Math.sin(a)*12);}
 ctx.lineWidth=4.5;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle=target?'#6dff85':'#ffe45c';ctx.stroke();
 ctx.fillStyle='#fff';ctx.fillRect(-1,-1,2,2);ctx.restore();
}
// The ring lies on the ground and shows the real hit area, which grows with the height of the drop.
function drawRing(aim,R,target){
 ctx.beginPath();let started=false;
 for(let i=0;i<=32;i++){
  const a=i*tau/32,q=point([aim[0]+Math.cos(a)*R,aim[1]+.08,aim[2]+Math.sin(a)*R]);
  if(!q){started=false;continue;}
  if(started)ctx.lineTo(...q);else{ctx.moveTo(...q);started=true;}
 }
 const late=bird.late>0; // red: open the wings now, or it is too late
 ctx.lineJoin='round';ctx.fillStyle=late?'#ff3b2f40':target?'#6dff8526':'#ffe45c1c';ctx.fill();
 ctx.lineWidth=late?7:5;ctx.strokeStyle='#0b0e14b3';ctx.stroke();ctx.lineWidth=late?4.5:2.5;ctx.strokeStyle=late?'#ff3b2f':target?'#6dff85':'#ffe45c';ctx.stroke();
}
// A small chili drawn on the 2D layer: over the ones in the city, and beside the countdown.
function chiliSign(x,y,k,alpha){
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(k,k);ctx.rotate(-.55);ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(-5,-8);ctx.bezierCurveTo(7,-11,10,1,2,13);ctx.bezierCurveTo(3,3,0,-3,-7,-3);ctx.closePath();
 ctx.lineWidth=3.5;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.fillStyle='#f2331f';ctx.fill();
 ctx.beginPath();ctx.moveTo(-6,-6);ctx.quadraticCurveTo(-10,-10,-8,-14);ctx.lineWidth=5;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle='#4d9a34';ctx.stroke();
 ctx.restore();
}
function drawHitmarker([x,y]){
 const age=elapsed-marker;if(age<0||age>.2)return;
 const gap=6+age*30;ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-age/.2;ctx.lineCap='round';ctx.beginPath();
 for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){ctx.moveTo(sx*gap,sy*gap);ctx.lineTo(sx*(gap+9),sy*(gap+9));}
 ctx.lineWidth=5;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle=markerGold?'#ffd24a':'#fff';ctx.stroke();ctx.restore();
}
function hud(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
// ---- 3D scene -------------------------------------------------------------
const overlay=$('overlay2d'), ctx=overlay.getContext('2d');
// The bird code above describes its feathers as polygons; they go straight into the per-frame triangle batch.
// Each feather is shaded as if gently domed: the normals lean outwards towards its edges, so the light rolls
// over it instead of the whole patch turning one flat colour.
function poly(points,color){
 const col=rgb(color),n=points.length,a=points[0],b=points[1],c=points[n-1];
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 let f=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const fl=Math.hypot(...f)||1;f=f.map(q=>q/fl);
 const m=[0,1,2].map(k=>points.reduce((s,p)=>s+p[k],0)/n);
 const nrm=points.map(p=>{const d=[p[0]-m[0],p[1]-m[1],p[2]-m[2]],l=Math.hypot(...d)||1,q=[f[0]+.55*d[0]/l,f[1]+.55*d[1]/l,f[2]+.55*d[2]/l],ql=Math.hypot(...q)||1;return [q[0]/ql,q[1]/ql,q[2]/ql];});
 for(let i=2;i<n;i++)dyn.smooth([points[0],points[i-1],points[i]],[nrm[0],nrm[i-1],nrm[i]],[col,col,col]);
}
const M={
 cube:new Mesh().box(0,0,0,1,1,1,WHITE,1).build(),
 ball:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,10,6).build(),
 // Lighter balls for what is small on screen: falling drops (blob) and the mist, splashes and trails round them (dot).
 blob:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,7,4).build(),dot:new Mesh().ball(0,0,0,1,1,1,WHITE,1,0,0,5,3).build(),
 people:[['#dba27e','#33271f','#2b323d',0],['#8a5a3c','#1d1612','#3a4a66',1],['#f0c4a4','#b9853e','#4a4038',1],['#c68a5e','#2a2019','#5c5f66',0],['#e6b08c','#7a3b1e','#2f3d55',0]].map(([skin,hair,pants,long])=>personMesh(rgb(skin),rgb(hair),rgb(pants),long)),
 peopleFar:[['#dba27e','#33271f','#2b323d',0],['#8a5a3c','#1d1612','#3a4a66',1],['#f0c4a4','#b9853e','#4a4038',1],['#c68a5e','#2a2019','#5c5f66',0],['#e6b08c','#7a3b1e','#2f3d55',0]].map(([skin,hair,pants,long])=>personMesh(rgb(skin),rgb(hair),rgb(pants),long,true)),
 umbrella:new Mesh().tube(0,2.02,2.42,0,.85,.03,WHITE,1,0,0,10,false).tube(.2,1.15,2.4,.1,.014,.014,rgb('#22252a'),0,0,0,5).build(),
 car:carMesh('sedan'),carFar:carMesh('sedan',true),hatchFar:carMesh('hatch',true),hatch:carMesh('hatch'),cab:carMesh('cab'),
 bus:(()=>{const m=new Mesh(),glass=rgb('#17212d'),tyre=rgb('#141518'),hub=rgb('#aeb3b8');
  m.loft([[-5.2,.45,3,1.2,1.15],[5,.45,3,1.2,1.15],[5.2,.55,2.3,1.15,1.1]],WHITE,1);
  m.box(-1.22,1.55,-4.8,1.22,2.55,4.5,glass).box(-1.05,1.5,5.0,1.05,2.6,5.22,glass).box(-1.21,.45,-5.21,1.21,.75,5.21,rgb('#1c1d21'));
  for(const sx of [-1,1]){for(const z of [-3.4,3.3])m.wheel(sx*1.15,.5,z,.5,.3,sx,tyre,hub);m.box(sx*.8-.2,.8,5.2,sx*.8+.2,1,5.24,rgb('#fff2c4'));m.box(sx*.8-.2,.8,-5.24,sx*.8+.2,1.05,-5.2,rgb('#b3201c'));}
  return m.build();})(),
 box:new Mesh().box(0,0,0,1,1,1,WHITE,1).build(),
 gable:new Mesh().loft([[-.5,0,.02,.5,.5],[0,0,1,.5,.5],[.5,0,.02,.5,.5]],WHITE,1).build(),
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
 tree:new Mesh().tube(0,0,2.6,0,.24,.15,rgb('#463222'),0,0,0,5).ball(0,4.3,0,2.3,2.1,2.3,WHITE,1,0,0,8,5,.3).ball(1.25,3.3,.55,1.5,1.3,1.5,[.85,.9,.85],1,0,0,7,4,.3).ball(-1,3.5,-.8,1.65,1.45,1.6,[.92,1.08,.9],1,0,0,7,4,.3).build(),
 treeFar:new Mesh().tube(0,0,2.4,0,.24,.17,rgb('#463222'),0,0,0,4,false).ball(0,3.95,0,2.5,2.35,2.5,WHITE,1,0,0,7,4,.3).build(),
 lamp:new Mesh().tube(0,0,5.4,0,.08,.05,rgb('#24272b'),0,0,0,4,false).box(-.05,5.3,-.05,.05,5.4,.9,rgb('#24272b')).box(-.16,5.18,.62,.16,5.32,1.08,rgb('#fff1c0'),0,0,0,.7).build(), // a plain tapered lamp head
 table:new Mesh().tube(0,0,.98,0,.05,.05,rgb('#5a5d60'),0,0,0,6).tube(0,.98,1.04,0,.62,.62,rgb('#d8d0c0'),0,0,0,10).tube(0,1.04,2.55,0,.03,.03,rgb('#3a3d40'),0,0,0,5)
  .tube(0,2.2,2.8,0,1.55,.03,WHITE,1,0,0,10,false).build(),
 stall:(()=>{const m=new Mesh(),wood=rgb('#7d5d3f');m.box(-1.7,0,-.7,1.7,1.05,.7,wood);
  for(const sx of [-1.75,1.75])for(const sz of [-1,1])m.tube(sx,0,2.3,sz,.05,.05,wood,0,0,0,5);
  m.box(-2,2.25,-1.25,2,2.42,1.25,WHITE,1);
  for(const [n,c] of ['#c8362c','#e89a2a','#7aa83a','#d9c23a'].entries())m.box(-1.5+n*.8,1.05,-.4,-.9+n*.8,1.3,.4,rgb(c));return m.build();})(),
 bench:new Mesh().box(-.9,.4,-.24,.9,.48,.24,rgb('#70502f')).box(-.9,.48,-.26,.9,.95,-.19,rgb('#70502f')).box(-.82,0,-.2,-.72,.4,.2,rgb('#2a2d30')).box(.72,0,-.2,.82,.4,.2,rgb('#2a2d30')).build(),
 statue:(()=>{const m=new Mesh(),stone=rgb('#8e897e'),bronze=rgb('#3d6b5b');
  m.box(-.9,0,-.9,.9,2.3,.9,stone,0,0,0,.86).box(-1.15,0,-1.15,1.15,.35,1.15,stone);
  m.ball(0,3.55,0,.44,1.15,.38,bronze,0,0,0,8,6).ball(0,4.95,0,.27,.3,.27,bronze,0,0,0,8,5).tube(.5,3.9,5.5,.1,.1,.07,bronze,0,0,0,6).tube(-.2,2.3,3,0,.2,.16,bronze,0,0,0,6).tube(.2,2.3,3,0,.2,.16,bronze,0,0,0,6);return m.build();})(),
// Splatter shapes: an uneven blob with a few long rays (flat for the ground, upright for walls) and a drip.
 chili:chiliMesh(),
 splat:splatMesh(false),splatWall:splatMesh(true),splatFar:splatMesh(false,true),splatWallFar:splatMesh(true,true),
 dome:(()=>{const m=new Mesh();for(let j=0;j<3;j++)for(let i=0;i<9;i++){const q=(a,b)=>{const t=a*tau/9,u=b*Math.PI/6,n=[Math.sin(u)*Math.cos(t),Math.cos(u),Math.sin(u)*Math.sin(t)];return [n,n];};
  const c=[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)];for(const k of [0,1,2,0,2,3])m.v(c[k][0],c[k][1],WHITE,1);}return m.build();})(),
 drip:(()=>{const m=new Mesh(),pts=[[-.5,0,0],[-.5,-.8,0]];
  for(let i=1;i<6;i++){const a=Math.PI+i*Math.PI/6;pts.push([.5*Math.cos(a),-.8+.2*Math.sin(a),0]);}
  pts.push([.5,-.8,0],[.5,0,0]);for(let i=2;i<pts.length;i++)m.tri(pts[0],pts[i-1],pts[i],WHITE,1);return m.build();})(),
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
function personMesh(skin,hair,pants,long,far){
 // far: the same figure with fewer sides on every part (about a quarter of the triangles), same limbs and animation
 const m=new Mesh(),shoe=rgb('#1c1a19'),T=far?4:6,B=far?5:8,Bh=far?3:5,Bl=far?2:4;
 for(const [sx,part] of [[-.1,1],[.1,2]]){
  m.tube(sx,.07,.88,0,.07,.1,pants,0,part,.88,T,!far);m.box(sx-.07,0,-.08,sx+.07,.09,.17,shoe,0,part,.88);
 }
 m.ball(0,1.08,0,.19,.26,.14,WHITE,1,0,0,B,Bh).ball(0,1.32,0,.24,.17,.15,WHITE,1,0,0,B,Bl+(far?0:0)); // waist and shoulders
 for(const [sx,part] of [[-.29,3],[.29,4]]){
  m.tube(sx,.96,1.43,0,.045,.062,WHITE,1,part,1.43,T,!far);if(!far)m.ball(sx,.92,0,.05,.06,.05,skin,0,part,1.43,6,4);
 }
 if(!far)m.tube(0,1.44,1.58,0,.05,.05,skin,0,0,0,6,false);
 m.ball(0,1.69,0,.122,.14,.128,skin,0,0,0,B,Bh).ball(0,1.745,-.025,.13,.11,.134,hair,0,0,0,B,Bl);
 if(long)m.ball(0,1.6,-.07,.13,.2,.09,hair,0,0,0,B,Bl);
 return m.build();
}

// Cars are lofted through a handful of cross-sections so they get a bonnet, a raked windscreen and a boot,
// with round wheels, lights, bumpers and mirrors. Around 300 triangles each.
function carMesh(kind,far){ // far: no mirrors, people or small parts, and plainer wheels
 const m=new Mesh(),tyre=rgb('#141518'),hub=rgb('#aeb3b8'),glass=rgb('#17212d'),dark=rgb('#1c1d21'),skin=rgb('#dba27e');
 m.loft([[-2.05,.4,.68,.8,.78],[-1.9,.3,.86,.9,.88],[-1.1,.3,.95,.92,.9],[.8,.3,.94,.92,.9],[1.7,.3,.82,.9,.86],[2.05,.38,.62,.8,.76]],WHITE,1);
 if(kind==='cab'){
  m.box(-.74,.72,-1.25,.74,.97,.45,rgb('#5a3a28'));m.loft([[.5,.94,1.34,.8,.72],[.62,.94,.96,.82,.8]],glass);
  for(const sx of [-1,1]){m.ball(sx*.36,1.27,-.15,.14,.15,.14,skin,0,0,0,8,5);m.ball(sx*.36,1.02,-.2,.2,.24,.15,sx<0?rgb('#c8443a'):rgb('#e8e4da'),0,0,0,8,4);}
 }else{
  const back=kind==='hatch'?[[-1.95,.93,1,.86,.82],[-1.72,.93,1.4,.85,.68]]:[[-1.5,.93,.97,.86,.84],[-.98,.93,1.42,.84,.66]];
  m.loft([...back,[.3,.93,1.44,.84,.68],[1.02,.93,.97,.86,.84]],glass);
  m.box(-.66,1.43,back[1][0]+.03,.66,1.475,.28,WHITE,1);
  if(!far)for(const sx of [-1,1])for(const z of [back[1][0],.3])m.beam([sx*.845,.95,z],[sx*.675,1.44,z],.035,WHITE,1); // pillars
 }
 for(const sx of [-1,1]){
  for(const z of [-1.28,1.25])m.wheel(sx*.9,.34,z,.34,.22,sx,tyre,hub,far?5:10);
  if(far)continue;
  m.box(sx*.62-.19,.6,2.0,sx*.62+.19,.76,2.07,rgb('#fff2c4'));m.box(sx*.62-.19,.62,-2.07,sx*.62+.19,.8,-2.0,rgb('#b3201c'));
  m.box(sx*.93,.93,.72,sx*1.06,1.03,.86,WHITE,1); // mirror
 }
 if(!far)m.box(-.86,.36,2.02,.86,.5,2.1,dark).box(-.86,.38,-2.1,.86,.52,-2.02,dark).box(-.22,.52,-2.08,.22,.64,-2.06,rgb('#e8e6dc'));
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
M.cube.cull=true;
const statics=[M.cube,M.tree,M.treeFar,M.lamp,M.table,M.stall,M.bench,M.statue,M.gable];
const moving=[...M.people,...M.peopleFar,M.umbrella,M.car,M.carFar,M.hatchFar,M.hatch,M.cab,M.bus,M.tank,M.turret,M.heli,M.box,M.balloon,M.boat,M.chili,M.ball,M.blob,M.dot,M.dome];
const decals=[M.splat,M.splatWall,M.splatFar,M.splatWallFar,M.drip];
const leaf=['#3f6b2a','#4d7a2c','#5a7f33','#6b8a36','#3b6034'], roofKit=rgb('#8b8f92');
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
 const b=block(i,j),lists={};let top=7;
 const put=(name,x,y,z,yaw=0,sx=1,sy=1,sz=1,col=WHITE,mat=0,a0=0)=>(lists[name]||(lists[name]=[])).push(x,y,z,yaw,sx,sy,sz,col[0],col[1],col[2],mat,a0,0,0,0);
 for(const [a,c,w,d,h,paint,seed] of b.blds){
  if(paint<0)continue;top=Math.max(top,h+1);
  put('cube',a,0,c,0,w,h,d,rgb(wallPaint[paint]),1,seed);
  // Roof plant: purely for looks, kept low.
  put('cube',a+w*.25+seed*2,h,c+d*.3,0,1.8,.8,1.3,roofKit);if(w*d>150)put('cube',a+w*.62,h,c+d*.6,0,2.4,1,2.2,roofKit);
 }
 for(const [x,z,s,seed] of b.trees){put('tree',x,0,z,seed*tau,s,s*(.9+.25*seed),s,rgb(leaf[Math.floor(seed*leaf.length)]));top=Math.max(top,7.5*s);}
 for(const [n,[x,z]] of b.lamps.entries())put('lamp',x,0,z,[.8,-.8,2.4,-2.4][n]);
 for(const [x,z,p] of b.tables)put('table',x,0,z,0,1,1,1,rgb(parasolPaint[p]));
 for(const [x,z,p] of b.stalls)put('stall',x,0,z,0,1,1,1,rgb(parasolPaint[p]));
 for(const [x,z,yaw] of b.benches)put('bench',x,0,z,yaw);
 if(b.statue)put('statue',b.statue[0],0,b.statue[1],.6);
 if(b.type===3){ // canal: quay walls down to the water, bridge edges and railings, gabled roofs
  const {x,z}=b,stone=rgb('#5d5850'),iron=rgb('#1e2124');
  for(const wx of [16.2,25.5]){put('cube',x+wx,WATER-.2,z+8,0,.3,.2-WATER,26,stone);put('cube',x+wx-.05,0,z+8,0,.4,.28,26,stone);}
  for(const wz of [7.6,34]){put('cube',x+16.5,-.7,z+wz,0,9,.7,.4,stone);put('cube',x+16.4,.0,z+wz+.1,0,9.2,.16,.2,stone);
   put('cube',x+16.4,.95,z+wz+.14,0,9.2,.08,.1,iron);for(let n=0;n<=9;n++)put('cube',x+16.45+n,.16,z+wz+.15,0,.07,.8,.07,iron);}
  for(const [gx,gz,h,seed] of b.gables){put('gable',gx,h,gz,0,5.5,1.6+1.6*seed,5,rgb(seed<.5?'#5a2f26':'#3a3d42'));top=Math.max(top,h+4);}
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
// Trees further away than a few blocks use the simple far model, and lamp posts are only drawn nearby (sights in gl.js).
function fillStatics(keep){
 const ix=Math.round(bird.x/tile),iz=Math.round(bird.z/tile);
 const n=sight.blocks;
 visBlocks.length=0;
 for(let i=ix-n;i<ix+n;i++)for(let j=iz-n;j<iz+n;j++){
  const g=packBlock(i,j);if(!keep(g))continue;
  g.d=Math.max(Math.abs(i-ix+.5),Math.abs(j-iz+.5));g.dist=(g.x-camera.x)**2+(g.z-camera.z)**2;visBlocks.push(g);
 }
 visBlocks.sort((a,b)=>a.dist-b.dist);
 for(const m of statics)m.n=0;
 for(const g of visBlocks){
  appendInst(M.cube,g.cube);
  if(g.d<sight.trees)appendInst(g.d<sight.nearTrees?M.tree:M.treeFar,g.tree);
  appendInst(M.gable,g.gable);
  if(g.d<sight.lamps)appendInst(M.lamp,g.lamp);
  if(!onEventSquare(g.i,g.j)){appendInst(M.table,g.table);appendInst(M.stall,g.stall);}
  appendInst(M.bench,g.bench);appendInst(M.statue,g.statue);
 }
 for(const m of statics)m.upload();
}
const blockInView=g=>inView(g.x,g.top/2,g.z,g.r);
function buildStatics(){fillStatics(blockInView);}
// For the stored shadow map: everything static that the map covers, in view or not, drawn straight into it.
function drawShadowStatics(ax,az,reach){
 const R=reach+tile*.75;fillStatics(g=>Math.abs(g.x-ax)<R&&Math.abs(g.z-az)<R);
 for(const m of statics)m.draw();
}
let gooMat=-1; // -1 wet and glossy, -2 polished gold
const gooShade=['#efe9d2','#e2dbb4','#d3cf9a','#f4f0e2','#c9c08a'].map(rgb);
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
const splatCol=[...rgb('#f4f1e6')], smoke=rgb('#6c6a70'), bits=rgb('#4f4a26'), amber=rgb('#ffb020'), balloonPaint=['#d8362c','#f0b828','#2f7fc0','#3fa060','#e8742a'], rope=rgb('#c9a56a'), olive=rgb('#56633c'), charred=rgb('#2e302c');
function buildMoving(){
 spot.on=0;goo.mat=gooMat;for(const m of moving)m.clear();for(const m of decals)m.clear();dyn.n=0;omen.n=0;goo.n=0;glow.n=0;veil.n=0;patches.n=0;for(const t of extraBatches)t.n=0;
 {const l=Math.hypot(sky.dir[0],sky.dir[2])||1;shadeX=-sky.dir[0]/l;shadeZ=-sky.dir[2]/l;shadeYaw=Math.atan2(shadeX,shadeZ);}
 const winding=new Set(thrown.filter(o=>o.windup>0).map(o=>o.owner));
 const far2=(fastest?30:45)**2,range=fastest?80:130;
 for(const h of people){
  if(Math.abs(h.x-camera.x)>range||Math.abs(h.z-camera.z)>range||!inView(h.x,h.y+1,h.z,5))continue; // a person's shadow is short, so out of view means no trace in the picture
  const farAway=(h.x-camera.x)**2+(h.z-camera.z)**2>far2;
  const down=scored.has(h.id),size=.93+.14*hash(h.phase,3,7),since=down?elapsed-fallen.get(h.id):0;
  // A hit knocks them flat. After a few seconds they get up again, turn to the bird and shake a fist.
  const t=down?clamp(since/.43,0,1)*(1-clamp((since-4.5)/.9,0,1)):0,lean=t*t*Math.PI*.49,angry=down&&since>5.2;
  const stride=down?0:h.dance?.35:h.fixed?0:h.running?.95:.55,pace=h.dance?h.dance:h.running?11:6.2;
  const arms=winding.has(h.id)?1:angry?.55+.4*Math.sin(elapsed*9+h.phase):h.dance&&!down?h.armsUp??.5+.5*Math.sin(elapsed*h.dance*.5+h.phase):0;
  if(angry)h.yaw=Math.atan2(bird.x-h.x,bird.z-h.z);
  if(fastest)blob(h.x+shadeX*.85,h.y+.05,h.z+shadeZ*.85,.5,1.35,shadeYaw,.72); // a short shadow lying away from the sun
  (farAway?M.peopleFar:M.people)[Math.floor(hash(h.phase,9,2)*M.people.length)].add(h.x,h.y+(down?.13*t:0),h.z,h.yaw,size,size,size,rgb(h.c),0,elapsed*pace+h.phase,stride,lean,arms);
  if(down){ // a white cap of it on the head and shoulders
   const fx=Math.sin(h.yaw)*Math.sin(lean),fz=Math.cos(h.yaw)*Math.sin(lean),up=Math.cos(lean);
   M.ball.add(h.x+fx*1.72,h.y+.2+1.76*up,h.z+fz*1.72,0,.21,.14,.21,splatCol,gooMat);
   M.ball.add(h.x+fx*1.4,h.y+.24+1.42*up,h.z+fz*1.4,h.yaw,.3,.09,.17,splatCol,gooMat);
  }else if(h.umb)M.umbrella.add(h.x,h.y,h.z,h.phase,1,1,1,rgb(parasolPaint[Math.floor(h.phase*7)%parasolPaint.length]));
  if(h.bride&&!down)M.ball.add(h.x,h.y+.55,h.z,0,.42,.55,.42,splatCol,gooMat);
 }
 for(const c of cars){
  if(!inView(c.x,2,c.z,wrecks.has(c.id)?14:c.bus?9:6))continue;
  const carFar=(c.x-camera.x)**2+(c.z-camera.z)**2>(fastest?40:60)**2;
  if(fastest)blob(c.x+shadeX*(c.bus?1.7:.9),.05,c.z+shadeZ*(c.bus?1.7:.9),c.bus?2.1:1.6,c.bus?6.3:2.8,c.yaw,.75);
  (c.bus?M.bus:c.cab?(carFar?M.carFar:M.cab):c.hatch?(carFar?M.hatchFar:M.hatch):carFar?M.carFar:M.car).add(c.x,0,c.z,c.yaw,1,1,1,rgb(c.color),-1);
  if(c.bus&&wrecks.has(c.id))M.ball.add(c.x,3.02,c.z,c.yaw,.9,.07,1.6,splatCol,gooMat);
  const alarm=alarms.get(c.id);
  if(alarm!==undefined){ // hit while parked: a white cap on the roof and, for a while, flashing indicators
   M.ball.add(c.x,1.5,c.z,0,.6,.07,.5,splatCol,gooMat);
   if(elapsed-alarm<9&&(elapsed-alarm)%.9<.5)for(const sx of [-1,1])for(const sz of [-1,1]){
    const lx=sx*.8,lz=sz*1.95,sn=Math.sin(c.yaw),cs=Math.cos(c.yaw);M.ball.add(c.x+lx*cs+lz*sn,.72,c.z-lx*sn+lz*cs,0,.14,.1,.14,amber,2);}
  }
  if(wrecks.has(c.id)){
   M.ball.add(c.x,1.5,c.z,0,.6,.07,.5,splatCol,gooMat);M.ball.add(c.x+Math.sin(c.yaw)*.9,1.2,c.z+Math.cos(c.yaw)*.9,c.yaw,.4,.25,.1,splatCol,gooMat);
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
  if(scored.has(q.id))M.ball.add(q.x,q.y+13.2,q.z,0,3,.5,3,splatCol,gooMat);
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
  for(const [dx,dz] of t.splats)M.ball.add(t.x+clamp(dx,-1.4,1.4),Math.hypot(dx,dz)<1.2?2.32:1.6,t.z+clamp(dz,-3,3),0,.34,.07,.3,splatCol,gooMat);
  if(!alive)smokeColumn(t.x,2.3,t.z,t.dead,t.id,2.2);
 }
 for(const m of mist){const a=1-m.age/m.life,r=.02+.035*a;M.dot.add(m.x,m.y,m.z,0,r,r,r,splatCol,gooMat);}
 // The spray: wet, glossy blobs stretched along their fall, in mixed shades with darker bits,
 // joined by thick strands that thin out and snap as they fall apart. While it flows, a strand hangs from the vent.
 let prior=null;
 const vent=ventPoint(),flowing=state==='play'&&elapsed-lastDrop<.09;
 for(const d of drops){
  const p=at(d,d.age),vx=d.vx,vy=d.vy-gravity*d.age,vz=d.vz,sp=Math.hypot(vx,vy,vz)||1;
  const stretch=1+clamp(sp*.035,0,1.6)*(d.big?.6:1),wob=1+.22*Math.sin(d.age*26+d.seed),tilt=Math.atan2(-vy,Math.hypot(vx,vz)||1e-3);
  const shade=gooColour(d.hot,d.seed);
  (d.big?M.ball:M.blob).add(p[0],p[1],p[2],Math.atan2(vx,vz),d.r*wob,d.r/wob,d.r*stretch,shade,gooMat,0,0,tilt);
  if(d.dark)M.dot.add(p[0]+.4*d.r,p[1]+.2*d.r,p[2]+.3*d.r,d.seed,d.r*.5,d.r*.45,d.r*.6,bits,-1);
  if(prior&&prior.age-d.age<.1&&d.age<1.1)strand(at(prior,prior.age),p,prior.r*.75*(1-prior.age*.8),d.r*.75*(1-d.age*.8),shade);
  prior=d;
 }
 if(flowing&&drops.length){const d=drops.at(-1),shade=gooColour(d.hot,0);strand(vent,at(d,d.age),.07,d.r*.7,shade);M.ball.add(vent[0],vent[1],vent[2],0,.06,.06,.06,shade,gooMat);}
 for(const s of splash){const r=.05*(1-.5*s.age/s.life);M.dot.add(s.x,s.y,s.z,0,r,r*1.5,r,gooColour(s.hot,Math.floor(s.life*20)),gooMat);}
 // Stains: close to the camera they have a raised wet heap, dark streaks and flung droplets; further off only the flat
 // splat in a simpler outline. There can be hundreds of them, so the far ones have to be cheap.
 const stainNear=(fastest?16:fast?22:28)**2;
 for(const s of stains){
  const dx=s.x-camera.x,dz=s.z-camera.z;
  if(Math.abs(dx)>130||Math.abs(dz)>130||!inView(s.x,s.y,s.z,3))continue;
  const age=elapsed-s.t,r=s.r*Math.min(1,.4+age*6),turn=s.seed*tau,col=gooColour(s.hot,Math.floor(s.seed*97));
  const near=dx*dx+dz*dz+(s.y-camera.y)**2<stainNear;
  if(s.wall!==undefined){
   (near?M.splatWall:M.splatWallFar).add(s.x,s.y,s.z,s.wall,r,r,1,col,gooMat);
   const len=Math.min(s.drip,age*.45,s.y-.1),off=r*.5*(s.seed-.5);
   if(len>.05){const px=s.x+Math.cos(s.wall)*off,pz=s.z-Math.sin(s.wall)*off,w=.09+.09*s.seed;
    M.drip.add(px,s.y-r*.3,pz,s.wall,w,len,1,col,gooMat);
    if(near)M.dome.add(px+Math.sin(s.wall)*.02,s.y-r*.3-len*.8-.05,pz+Math.cos(s.wall)*.02,s.wall,w*.55,w*.7,w*.45,col,gooMat);} // a fat drop at the end of the run
  }else{
   (near?M.splat:M.splatFar).add(s.x,s.y+.04,s.z,turn,r,1,r*(.8+.4*s.seed),col,gooMat);
   if(!near)continue;
   // A raised, glistening heap in the middle, a dark streak through it, and a few droplets flung out around it.
   const heap=Math.min(1,age*9)*r;
   M.dome.add(s.x+.08*r*Math.cos(turn),s.y+.03,s.z+.08*r*Math.sin(turn),turn,heap*.34,heap*(.07+.06*s.seed),heap*.27,col,gooMat);
   M.dome.add(s.x+.15*r*Math.cos(turn+1),s.y+.05,s.z+.15*r*Math.sin(turn+1),turn,heap*.2,heap*.08,heap*.09,bits,-1);M.dome.add(s.x-.2*r*Math.cos(turn+2),s.y+.04,s.z-.2*r*Math.sin(turn+2),turn+1,heap*.12,heap*.05,heap*.06,bits,-1);
   if(r>.4&&!fast)for(let k=0;k<3;k++){const a=turn+k*2.1+s.seed*3,dd=r*(1.25+.5*hash(k,s.seed,3));
    M.dome.add(s.x+Math.cos(a)*dd,s.y+.03,s.z+Math.sin(a)*dd,0,r*.07,r*.05,r*.07,col,gooMat);}
  }
 }
 for(let i=Math.floor(bird.x/tile)-2;i<=Math.floor(bird.x/tile)+2;i++)for(let j=Math.floor(bird.z/tile)-2;j<=Math.floor(bird.z/tile)+2;j++){
  const b=block(i,j);if(b.statue&&scored.has('st'+b.key)){M.ball.add(b.statue[0],5.2,b.statue[1],0,.36,.2,.36,splatCol,gooMat);M.ball.add(b.statue[0],4.3,b.statue[1]+.3,0,.3,.5,.12,splatCol,gooMat);}
 }
 // The hawk is drawn at its real size; a much larger copy goes only into the shadow map.
 if(sky.night)nightLights();
 if(fastest)blobShadows();
 drawEvent();
 if(hawk){drawHawk(dyn,2.3);hawkShadow();}
 if(heli)drawHeli();
 for(const f of plume)drawFeather(f); // loose feathers from a crash
 pigeon.on=false;if(camView!==2||crash||povCheek)renderBird();
 for(const m of moving)m.upload();for(const m of decals)m.upload();dyn.upload();omen.upload();goo.upload();glow.upload();veil.upload();patches.upload();for(const t of extraBatches)t.upload();
}
// One loose feather: a quill with two curved vanes, the outer one narrower, darker towards the tip.
const featherShades=[['#eef1f6','#c7cfdd'],['#9aa7c2','#5d6a8c'],['#7f8cab','#454f6e'],['#d9dfe9','#8f9bb6']].map(p=>p.map(rgb));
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
function drawFeather(f){
 const calm=1-Math.exp(-f.age*1.6),grounded=f.y<=.04;
 const roll=grounded?0:mix(f.tumble[0],.75*Math.sin(f.sway),calm),pitch=grounded?0:mix(f.tumble[1],.25*Math.cos(f.sway),calm);
 const yaw=f.heading,sr=Math.sin(roll),cr=Math.cos(roll),sp=Math.sin(pitch),cp=Math.cos(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw),L=f.len;
 const w=([x,y,z])=>{x*=L;y*=L;z*=L;const x1=x*cr-y*sr,y1=x*sr+y*cr,y2=y1*cp-z*sp,z2=y1*sp+z*cp;return [f.x+x1*cy+z2*sy,f.y+y2,f.z-x1*sy+z2*cy];};
 const [base,tip]=featherShades[f.shade],n=6;
 for(const side of [-1,1]){
  const reach=f.wide*(side<0?1:.62);
  for(let i=0;i<n;i++){
   const t0=i/n,t1=(i+1)/n,curve=t=>-.12*t*t+f.curl*t*t*.3,width=t=>reach*Math.sin(Math.PI*Math.pow(t,.75))*(1-.25*t);
   const a=[0,curve(t0),t0-.5],b=[0,curve(t1),t1-.5],c=[side*width(t1),curve(t1)-.04,t1-.5-.06],d=[side*width(t0),curve(t0)-.04,t0-.5-.06];
   const col=t1>.7?tip:base;dyn.tri(w(a),w(b),w(c),col);dyn.tri(w(a),w(c),w(d),col);
  }
 }
 const q=featherShades[0][0];ribbon(w([0,.01,-.62]),w([0,-.11,.5]),.006*(L/.2),q); // the quill
}
function drawHawk(batch,k){
 const h=hawk,yaw=Math.atan2(h.vx,h.vz),pitch=Math.atan2(h.vy,Math.max(.01,Math.hypot(h.vx,h.vz))),roll=h.bank*.7;
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
 const w=([x,y,z])=>{ // roll, then nose up or down, then heading
  const bx=x*cr+y*sr,by=y*cr-x*sr,py=by*cp+z*sp,pz=z*cp-by*sp;
  return [h.x+(bx*cy+pz*sy)*k,h.y+py*k,h.z+(-bx*sy+pz*cy)*k];
 };
 const top=rgb('#3a2a1c'),mid=rgb('#5e4630'),pale=rgb('#d8c4a0'),bar=rgb('#7a5a3c'),dark=rgb('#1c140d'),yellow=rgb('#e8b830'),white=rgb('#efe8da');
 const tri=(a,b,c,col)=>batch.tri(w(a),w(b),w(c),col),t=h.tuck,flap=Math.sin(h.flap)*(1-t),tip=Math.sin(h.flap-.6)*(1-t);
 // Body in three rings so it reads as chest, belly and rump, dark above and barred pale below.
 const rings=[[.62,.1,.09],[.3,.2,.17],[0,.23,.19],[-.35,.17,.14],[-.6,.07,.06]].map(([z,rx,ry])=>[[0,ry,z],[rx,.02,z],[0,-ry*.85,z],[-rx,.02,z]]);
 for(let n=1;n<rings.length;n++)for(let i=0;i<4;i++){const a=rings[n-1],b=rings[n],j=(i+1)%4,col=i===1||i===2?(n%2?pale:bar):top;tri(a[i],a[j],b[j],col);tri(a[i],b[j],b[i],col);}
 // Head: pale brow, hooked yellow beak, dark eyes.
 const nose=[0,.03,.86];for(let i=0;i<4;i++)tri(nose,rings[0][i],rings[0][(i+1)%4],i<1||i>2?white:top);
 tri([0,.05,.84],[.05,-.01,.74],[0,-.09,.96],yellow);tri([0,.05,.84],[-.05,-.01,.74],[0,-.09,.96],yellow);
 for(const sd of [-1,1])tri([sd*.085,.07,.7],[sd*.1,.03,.66],[sd*.09,.07,.62],dark);
 // Tail: a fan of feathers with a dark band and a white tip.
 for(let i=-3;i<3;i++){const s=.11*(1.5-t*.8),a=i*s,b=(i+1)*s;
  tri([0,0,-.5],[a,0,-1.05],[b,0,-1.05],i%2?mid:top);tri([a,0,-1.05],[a*1.08,0,-1.2],[b*1.08,0,-1.2],dark);tri([a,0,-1.05],[b*1.08,0,-1.2],[b,0,-1.05],dark);
  tri([a*1.08,0,-1.2],[a*1.1,0,-1.27],[b*1.1,0,-1.27],white);tri([a*1.08,0,-1.2],[b*1.1,0,-1.27],[b*1.08,0,-1.2],white);}
 // Legs: tucked in flight, thrown forward with open talons in the stoop.
 for(const sd of [-1,1]){const foot=[sd*.1,-.22-.1*t,mix(-.3,.45,t)];tri([sd*.08,-.12,-.1],[sd*.13,-.12,-.05],foot,yellow);
  for(const c of [-.07,0,.07])tri(foot,[foot[0]+c,foot[1]-.09*t-.02,foot[2]+.1],[foot[0]+c*.5,foot[1],foot[2]+.03],dark);}
 // Wings: arm, hand and six separate finger feathers; barred underneath. They sweep back when it stoops.
 for(const sd of [-1,1]){
  const root1=[sd*.18,.07,.36],root2=[sd*.18,.07,-.34],lift=.07+flap*.42;
  const el1=[sd*mix(1,.5,t),lift,mix(.34,.08,t)],el2=[sd*mix(1,.46,t),lift,mix(-.34,-.52,t)];
  const hx=sd*mix(1.7,.62,t),hy=lift+tip*.5,hz=mix(-.08,-1,t);
  batch.fan([w(root1),w(el1),w(el2),w(root2)],top);
  for(let n=0;n<4;n++){const a=n/4,b=(n+1)/4,p=q=>[mix(root2[0],el2[0],q),mix(root2[1],el2[1],q)-.004,mix(root2[2],el2[2],q)];
   tri(p(a),p(b),[mix(root1[0],el1[0],b),lift*b+.066*(1-b),mix(.36,el1[2],b)-.3],n%2?bar:mid);}
  tri(el1,[hx,hy,hz+.24],el2,mid);tri(el2,[hx,hy,hz+.24],[hx*.84,hy,hz-.22],mid);
  for(let f=0;f<6;f++){const s=f/5,fx=hx+sd*(.3-.2*s)*(1-t),fz=hz+.3-s*.62;
   tri([hx*.9,hy,hz+.24-s*.4],[fx,hy+tip*.14*(1-s),fz],[hx*.9,hy,hz+.13-s*.4],f%2?dark:top);}
 }
}
// The shadow caster: a flat, oversized bird-of-prey outline at the hawk's position. Because it lies level,
// the sun projects it onto the streets undistorted, so the shadow always reads as a hawk.
const hawkOutline=[[0,.42],[.06,.3],[.12,.22],[.55,.3],[.8,.26],[1,.2],[.88,.14],[.98,.08],[.86,.04],[.93,-.02],[.82,-.05],[.85,-.1],[.6,-.12],[.3,-.1],[.14,-.14],[.16,-.5],[0,-.56]];
function hawkShadow(){
 const h=hawk,yaw=Math.atan2(h.vx,h.vz),s=Math.sin(yaw),c=Math.cos(yaw),half=2.1*h.size;
 for(const side of [-1,1]){
  const pts=hawkOutline.map(([x,z])=>[h.x+(side*x*c+z*s)*half,h.y,h.z+(-side*x*s+z*c)*half]);
  for(let i=1;i<pts.length;i++)omen.tri([h.x,h.y,h.z],pts[i-1],pts[i],WHITE);
 }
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
function drawThreats(){
 let danger=false;
 for(const o of thrown){
  if(o.windup>0){const m=point([o.x,o.y+1.3,o.z]);if(!m)continue;
   ctx.fillStyle='#fff4ab';ctx.strokeStyle='#792c51';ctx.lineWidth=3;ctx.beginPath();ctx.arc(...m,8,0,tau);ctx.fill();ctx.stroke();
   ctx.fillStyle='#722347';ctx.textAlign='center';ctx.font='bold 13px system-ui';ctx.fillText('!',m[0],m[1]+4.5);}
  else{ // a red ring follows everything that is in the air
   const far=Math.hypot(o.x-bird.x,o.y-bird.y,o.z-bird.z),m=far<70&&point([o.x,o.y,o.z]);if(far<10)danger=true;
   if(m){ctx.beginPath();ctx.arc(m[0],m[1],o.kind==='shell'||o.kind==='bignet'?16:10,0,tau);ctx.lineWidth=4;ctx.strokeStyle='#0b0e14aa';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#ff5d4f';ctx.stroke();}
  }
 }
 if(heli&&heli.lock>.02){ // the searchlight is on the bird: a filling bar, then the net comes
  const m=point([bird.x,bird.y+1.4,bird.z]);if(m){ctx.fillStyle='#0b0e14cc';ctx.fillRect(m[0]-32,m[1]-4,64,8);ctx.fillStyle='#fff2a0';ctx.fillRect(m[0]-31,m[1]-3,62*heli.lock,6);}
  if(heli.lit&&elapsed>bannerUntil&&Math.sin(elapsed*16)>-.2)warning('STRÅLKASTAREN HAR DIG – GÖM DIG!',20,'#fff0a8');
 }
 for(const t of tanks){ // tanks show how much more they can take, and flash while they aim
  if(t.hp<=0)continue;const m=point([t.x,5,t.z]);if(!m||Math.hypot(t.x-bird.x,t.z-bird.z)>170)continue;
  ctx.fillStyle='#0b0e14cc';ctx.fillRect(m[0]-22,m[1]-4,44,7);ctx.fillStyle='#ff5d4f';ctx.fillRect(m[0]-21,m[1]-3,42*t.hp/14,5);
  if(t.aim>0&&Math.sin(elapsed*22)>0)text('SIKTAR',m[0],m[1]-10,13,'#ff8a7a','center',900);
 }
 const h=hawk;
 if(h&&(h.mode==='lock'||h.mode==='stoop')){
  if(elapsed>bannerUntil&&Math.sin(elapsed*18)>-.3)warning(h.mode==='lock'?'HÖKEN SIKTAR PÅ DIG':'HÖKEN STÖRTDYKER – SVÄNG!',21,'#ff8a7a');
  // An arrow near the screen edge shows where it is coming from.
  const v=cameraPoint([h.x,h.y,h.z]),l=Math.hypot(v[0],v[1])||1,dx=v[0]/l,dy=-v[1]/l,reach=Math.min(width,height);
  ctx.save();ctx.translate(width/2+dx*reach*.38,Math.max(arrowTop(),height*.46+dy*reach*.34));ctx.rotate(Math.atan2(dy,dx));
  ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-10,-12);ctx.lineTo(-4,0);ctx.lineTo(-10,12);ctx.closePath();
  ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.fillStyle='#ff5d4f';ctx.fill();ctx.restore();
 }else if(danger&&elapsed>bannerUntil)warning('SE UPP!',19,'#fff0a8');
}
// Numbers that rise from where the hit landed, and what the victims have to say about it.
function drawWorldText(){
 for(const q of popups){
  const age=elapsed-q.t,m=point([q.x,q.y+age*1.6,q.z]);if(!m)continue;
  ctx.globalAlpha=clamp(2.4-age*2.4,0,1);
  text(q.text,m[0],m[1],(q.gold?25:21)*(1+.5*Math.max(0,1-age*7)),q.gold?'#ffd24a':'#fff','center',900);
 }
 ctx.globalAlpha=1;
 for(const q of bubbles){
  const age=elapsed-q.t,m=point([q.x,q.y,q.z]);if(!m||cameraPoint([q.x,q.y,q.z])[2]>95)continue;
  const grow=Math.min(1,.4+age*8);
  ctx.save();ctx.globalAlpha=clamp((1.5-age)/.3,0,1);ctx.translate(m[0],m[1]);ctx.scale(grow,grow);
  ctx.font='800 12px system-ui,-apple-system,"Segoe UI",sans-serif';const wide=q.wide??=ctx.measureText(q.text).width+16; // measured once per bubble
  ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,-wide/2,-35,wide,22,8);ctx.moveTo(-5,-13.5);ctx.lineTo(0,-4);ctx.lineTo(5,-13.5);
  ctx.lineJoin='round';ctx.lineWidth=2.5;ctx.strokeStyle='#0b0e14';ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
  ctx.fillStyle='#0b0e14';ctx.textAlign='center';ctx.fillText(q.text,0,-19.5);ctx.restore();
 }
}
// The score feed beside the sight: newest line on top, with the combo and its timer above.
function drawFeed(){
 if(state==='end')return;if(touchMode){touchFeed();return;}
 const x=width/2+Math.min(150,width*.17),y0=height*.4;
 if(combo>1){
  text('KOMBO ×'+combo,x,y0-30,17,'#ffd24a','left',900);
  ctx.fillStyle='#0b0e14aa';ctx.fillRect(x,y0-24,92,4);ctx.fillStyle='#ffd24a';ctx.fillRect(x,y0-24,92*clamp(comboTime/2.6,0,1),4);
 }
 let row=0;
 for(const f of feed){
  const age=elapsed-f.t;if(age>1.9)continue;
  ctx.globalAlpha=clamp((1.9-age)/.4,0,1);
  let cx=x+12*Math.max(0,1-age*8);const y=y0+row++*22;
  if(f.amount)cx+=text('+'+f.amount,cx,y,18,'#ffd24a','left',900)+8;
  const labelWide=text(f.label,cx,y,13,'#fff','left',800);
  if(f.tags)text(f.tags,cx+labelWide+8,y,11,'#ffe9a3','left',800);
 }
 ctx.globalAlpha=1;
}
// On a phone: the right-hand corner, under the buttons, smaller and shorter, so that the middle is left to the bird and the ring.
// The bonuses are left out, the chip under the points says the same. most: the room there is beside the bird.
function touchFeed(){
 const wide=width>height,x=width-safeEdge.r,y0=safeEdge.t+(wide?94:176),most=wide?width/2-safeEdge.r-152:width*.48;
 if(combo>1){
  text('KOMBO ×'+combo,x,y0-26,17,'#ffd24a','right',900);
  ctx.fillStyle='#0b0e14aa';ctx.fillRect(x-92,y0-20,92,4);ctx.fillStyle='#ffd24a';ctx.fillRect(x-92,y0-20,92*clamp(comboTime/2.6,0,1),4);
 }
 let row=0;
 for(const f of feed){
  const age=elapsed-f.t;if(age>1.9||row>=(wide||height<740?2:3))continue;
  ctx.globalAlpha=clamp((1.9-age)/.4,0,1);
  const sum=f.amount?'+'+f.amount:'',a=sum?textSprite(sum,16,'#ffd24a',900).w+6:0,b=textSprite(f.label,12,'#fff',800).w,k=Math.min(1,most/(a+b)),y=y0+row++*19,cx=x-12*Math.max(0,1-age*8);
  text(f.label,cx,y,12*k,'#fff','right',800);if(sum)text(sum,cx-(a+b)*k,y,16*k,'#ffd24a','left',900);
 }
 ctx.globalAlpha=1;
}
// A warning about the hawk and the like: over the bird, but on a phone under the ring, where the big words go too (just above the tip).
let warnedAt=-9;
function warning(str,size,fill){
 warnedAt=elapsed;
 if(touchMode)text(str,width/2,height-safeEdge.b-(width>height?2:218),17,fill,'center',900);
 else text(str,width/2,height*.3,size,fill,'center',900);
}
const arrowTop=()=>touchMode?safeEdge.t+(width>height?72:218):0; // the arrows round the middle keep below the numbers
const shadowCasters=[...M.people,M.umbrella,M.car,M.hatch,M.cab,M.bus,M.tank,M.turret,M.heli,M.box,M.balloon,M.boat,M.chili,pigeonShade,dyn,omen,goo,...extraBatches];
const solidScene=[...statics,...moving,pigeon,dyn,goo,...extraBatches];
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
  const {look,x:cx,y:cy,z:cz}=replayShot(clip,f,clip.angle),dx=look[0]-cx,dy=look[1]-cy,dz=look[2]-cz,side=wide?killSide*Math.atan(.16*width/(Math.min(width*.88,height*.97)*.9)):0;
  const yaw=Math.atan2(dx,dz)-side,pitch=Math.atan2(-dy,Math.hypot(dx,dz));
  camera={x:cx,y:cy,z:cz,s:Math.sin(yaw),c:Math.cos(yaw),cp:Math.cos(pitch),sp:Math.sin(pitch),cr:1,sr:0};
  scale=Math.min(width*.88,height*.97)*.9;
  draw3D();ctx.clearRect(0,0,width,height);drawWorldText();
  const x=wide?width-24:width/2,al=wide?'right':'center',small=width<760?3:0;
  if(alone||wide){text('● REPRIS',x,40-small*4,15-small,'#ff5d4f',al,900);text('BÄSTA TRÄFFEN: '+clip.label+' +'+clip.amount,x,64-small*5,17-small,'#ffd24a',al,900);} // (upright, the panel covers their place)
  if(alone)text(touchMode?'Tryck för att hoppa över':'Space hoppar över',width/2,height-26,13,'#fff','center',700);
 });}finally{camView=view;}
 if(alone&&performance.now()-endAt>=replayTime)endPanel();
}
// While the wardrobe is open the picture is the bird on its own, up in the sky (see drawWardrobe in looks.js).
function previewLooks(){return looksLive&&state!=='play'&&state!=='crash'&&wardrobeOpen();}
function render(dt=1/60){
 const p=payload(),tt=landingTime(p),aim=at(p,tt),playing=state==='play';
 if(!crash||!rig)setCamera(dt);
 if(previewLooks())drawWardrobe(dt);else draw3D();
 ctx.clearRect(0,0,width,height);
 if(!crash&&state!=='menu'&&!previewLooks()){
  drawThreats();
  // Gold stars mark the targets that are worth going out of your way for.
  const star=(x,y,z)=>{const far=Math.hypot(x-bird.x,z-bird.z);if(far>150)return;const m=point([x,y,z]);if(m)text('★',m[0],m[1],14+7*clamp(1-far/90,0,1),'#ffd24a');};
  for(const h of people)if((h.star||h.base>=60)&&!scored.has(h.id))star(h.x,h.y+2.9,h.z);
  for(const c of cars)if(c.show&&!alarms.has(c.id))star(c.x,2.9,c.z);
  for(const c of cars)if((c.cab||c.bus)&&!wrecks.has(c.id))star(c.x,c.bus?4.2:2.7,c.z);
  for(const q of balloons())if(!scored.has(q.id))star(q.x,q.y+15,q.z);
  for(let i=Math.floor(bird.x/tile)-3;i<=Math.floor(bird.x/tile)+3;i++)for(let j=Math.floor(bird.z/tile)-3;j<=Math.floor(bird.z/tile)+3;j++){
   const b=block(i,j);if(b.statue&&!scored.has('st'+b.key))star(b.statue[0],6.7,b.statue[1]);
  }
  const R=hitRadius(bird.y-aim[1])*(bird.spread||1);
  const target=people.find(h=>{
   if(scored.has(h.id))return false;
   const t=flightTime(p,h.y+1.8);if(t<0||t>tt)return false;
   const [hx,,hz]=at(p,t);
   if(wanted||h.fixed||h.event)return Math.hypot(h.x-hx,h.z-hz)<R;
   const [px,pz]=pavement(h.i,h.j,h.route+h.walk*t);
   return Math.hypot(px-hx,pz-hz)<R;
  })||(()=>{
   const t=flightTime(p,1.48);if(t<0||t>tt)return null;
   const [x,,z]=at(p,t);return cars.find(c=>!wrecks.has(c.id)&&!alarms.has(c.id)&&carContact(c,x-Math.sin(c.yaw)*c.speed*t,1.47,z-Math.cos(c.yaw)*c.speed*t,R-1.65));
  })();
  // Dashes run down the predicted arc at a fixed pixel size.
  for(let i=0;i<12;i++){
   const t=tt*(i+(elapsed*4%1))/12,pos=point(at(p,t));
   if(pos){ctx.fillStyle='#0b0e14';ctx.beginPath();ctx.arc(...pos,2.8,0,tau);ctx.fill();ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(...pos,1.6,0,tau);ctx.fill();}
  }
  drawRing(aim,R,target);
  const centre=point(aim);if(centre){drawSight(centre,target);drawHitmarker(centre);}
  drawWorldText();drawFeed();drawEventHud();
  for(const g of visBlocks){ // a chili in sight gets a small sign, so that it can be found from far away
   const c=chiliAt(g);if(!c)continue;const far=Math.hypot(c[0]-bird.x,c[2]-bird.z);if(far>260||far<14)continue;
   const m=point([c[0],c[1]+3.2,c[2]]);if(m)chiliSign(m[0],m[1],.75+.5*clamp(1-far/160,0,1),clamp((260-far)/60,0,1));
  }
  const hotLeft=chiliUntil-elapsed;
  if(hotLeft>0){ // the seconds of chili left, burning down
   const at=point([bird.x,bird.y-.9,bird.z]),m=at&&camView!==2?at:[width/2,!touchMode?70:width>height?safeEdge.t+58:height*.3],wide=96,x=m[0]-wide/2,y=Math.min(height-46,m[1]+14),f=hotLeft/chiliTime;
   ctx.fillStyle='#0b0e14cc';ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,x-2,y-2,wide+4,12,6);ctx.fill();
   ctx.fillStyle=Math.sin(elapsed*20)>0?'#ff7a1a':'#ffb020';ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,x,y,Math.max(4,wide*f),8,4);ctx.fill();
   chiliSign(x-13,y+4,.7,1);text('CHILI '+Math.ceil(hotLeft),m[0],y+27,13,'#ffb347','center',900);
  }else if(tank<.995||emptyTank){ // how much is left, right under the bird where the eyes already are
   const m=point([bird.x,bird.y-.9,bird.z]);
   if(m){const wide=64,x=m[0]-wide/2,y=Math.min(height-30,m[1]+14);
    ctx.fillStyle='#0b0e14cc';ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,x-2,y-2,wide+4,10,5);ctx.fill();
    ctx.fillStyle=tank<.3||emptyTank?'#ffd24a':'#f4f1e6';ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,x,y,Math.max(3,wide*tank),6,3);ctx.fill();}
  }
  // Streaks at the edges of the picture sell the speed of a dive.
  // Fast level flight (speed carried out of a dive) keeps a few thinner lines going.
  const airspeed=Math.hypot(forwardSpeed(),bird.vy),rush=oldFlight?Math.max(bird.fold*clamp((airspeed-12)/36,0,1),.5*clamp((airspeed-22)/20,0,1)):rushNow()*(.6+.4*bird.tuck);
  if(rush>.12){
   ctx.save();ctx.translate(...windFrom());ctx.strokeStyle='#fff';ctx.lineCap='round';const reach=Math.hypot(width,height)/2;
   for(let i=0;i<36;i++){
    const a=i*tau/36+hash(i,4,1),f=(elapsed*(2.6+2*rush)+hash(i,2,5))%1,r0=reach*(.42+.5*f),r1=r0+reach*.2*rush;
    ctx.globalAlpha=.5*rush*(1-f);ctx.lineWidth=1.5+2*hash(i,6,3);ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke();
   }
   ctx.restore();
  }
 }
 // HUD
 const lo=thresholds[wanted-1]||0,hi=thresholds[wanted],fill=wanted===maxWanted?100:Math.round(100*(points-lo)/(hi-lo));
 const meter=$('meter');if(meter.getAttribute('aria-valuenow')!==String(fill)){
  meter.setAttribute('aria-valuenow',String(fill));$('meter-fill').style.width=fill+'%';
 }
 hud('meter-label',wanted===maxWanted?'MAXKAOS':'KAOS '+number(points)+' / '+number(hi));
 hud('stars','★'.repeat(wanted)+'☆'.repeat(maxWanted-wanted));hud('points',number(points));
 const level=Math.round(tank*100)+'%',bar=$('tank-fill');if(bar.style.width!==level)bar.style.width=level;
 const onChili=playing&&chiliOn();
 $('reserve').classList.toggle('low',!onChili&&(tank<.3||emptyTank));$('reserve').classList.toggle('hot',onChili);hud('tank-label',onChili?'CHILI!':emptyTank?'SLUT PÅ BAJS':'BAJS');
 for(const [i,el] of [...$('feathers').children].entries())el.classList.toggle('lost',i>=feathers);
 goalHud(playing);
 const diving=bird.fold>.5||bird.vy<-14,low=bird.y<14;
 hud('chip',diving&&low?'×4 LÅGT STÖRTDYK':diving?'×2 STÖRTDYK':low?'×2 LÅGFLYG':'');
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
