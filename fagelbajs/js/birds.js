'use strict';
// Other birds, so that the air is not empty: gulls over the water, small pigeons on squares and lawns, crows in the trees, swans on the river and geese on their way south, high up.
// They are only to look at: nothing bumps into them and nothing is counted. Where they are follows from the clock and from which block it is, so there is nothing to store and nothing that can go wrong;
// the one thing that is remembered is when the pigeons or crows of a block were scared up (up). (The swifts over warm air are in thermals.js.)
const cygnet=[.42,.4,.38],birdSee=[1,.8,.55],scareFor=15; // how far off they are seen, for each level of the graphics; and how long those who have been scared stay in the air (s)
// ---- How they are built
// One that flies, nose towards +x: then the legs of the shader (part 1 and 2) are its wings, they turn round its back, and the lean of a mesh is how it banks. a: the measures and colours of its kind.
function flyingBird(a){
 const m=new Mesh(),col=rgb(a.body),head=rgb(a.head),bill=rgb(a.bill),wing=rgb(a.wing),edge=rgb(a.edge),tip=rgb(a.tip),L=a.len/2,F=a.fat,up=(p,q,r,s,c,part)=>{const y=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);if(y>0)m.quad(p,q,r,s,c,0,part);else m.quad(s,r,q,p,c,0,part);};
 m.ball(0,0,0,L,F,F*.9,col,0,0,0,8,6,-.12);if(a.neck)m.ball(L*.8+a.neck*.5,.01,0,a.neck*.62,F*.34,F*.32,head,0,0,0,6,5);const x=L*.86+a.neck,r=F*a.skull;m.ball(x,F*.28,0,r*1.15,r,r*.9,head,0,0,0,7,5);
 for(const s of [-1,1])m.tri([x+r*.8,F*.34,s*r*.34],[x+r*.8+a.beak,F*.16,0],[x+r*.8,F*.02,s*r*.34],bill);m.tri([x+r*.7,F*.5,0],[x+r*.8+a.beak,F*.16,0],[x+r*.8,F*.3,r*.34],bill);
 up([-L*.7,.0,F*.4],[-L*.7,0,-F*.4],[-L*.8-a.tail,.01,-a.fan],[-L*.8-a.tail,.01,a.fan],rgb(a.rump||a.body));
 // Each wing: from the back to the wrist, on to the hand and out to the tip; forwards to the wrist and then swept back. The back third of it has a colour of its own.
 const S=[[.0,.5,-.5,.0],[.2,.62,-.42,.07],[.46,.72,-.26,.13],[.74,.42,-.3,.11],[1,-.22,-.42,.05]],half=a.span/2,c=a.chord;
 for(const s of [-1,1])for(let k=0;k<4;k++){const P=S[k],Q=S[k+1],at=(q,f)=>[(q[1]+(q[2]-q[1])*f)*c,q[3]*half*a.lift+F*.25,s*(q[0]*half+F*.3)],part=s>0?1:2,out=k===3;
  up(at(P,0),at(P,.62),at(Q,.62),at(Q,0),out?tip:wing,part);up(at(P,.62),at(P,1),at(Q,1),at(Q,.62),out?tip:edge,part);}
 return m.build();
}
// One that sits, feet on the ground and nose towards +z: it bows with the lean of the mesh, and the legs of the shader (part 5 and 6) are legs.
function sittingBird(a,legs=.1){
 const m=new Mesh(),col=rgb(a.body),head=rgb(a.head),bill=rgb(a.bill),wing=rgb(a.wing),tip=rgb(a.tip),L=a.len/2,F=a.fat,y=legs+F*.9;
 m.ball(0,y,-L*.1,F*.92,F,L*.95,col,0,0,0,8,6,-.12).ball(0,y+F*.45,L*.62,F*.62,F*.85,F*.75,head,0,0,0,7,5);const h=y+F*1.35+a.neck*.5,z=L*.86,r=F*a.skull;m.ball(0,h,z,r*.9,r,r*1.12,head,0,0,0,7,5);
 for(const s of [-1,1]){m.tri([s*r*.34,h+r*.3,z+r*.8],[0,h-r*.2,z+r*.85+a.beak],[s*r*.34,h-r*.35,z+r*.8],bill);m.ball(s*F*.72,y+F*.16,-L*.28,F*.3,F*.72,L*.92,wing,0,0,0,6,5).ball(s*F*.34,y+F*.12,-L*1.05,F*.22,F*.2,L*.5,tip,0,0,0,5,4);
  if(legs)m.beam([s*F*.4,0,0],[s*F*.4,legs+F*.2,0],.008,rgb(a.leg),0);}
 m.tri([0,h+r*.45,z+r*.7],[0,h-r*.2,z+r*.85+a.beak],[r*.34,h+r*.1,z+r*.8],bill);m.quad([-F*.35,y,-L*.9],[F*.35,y,-L*.9],[a.fan,y-F*.3,-L-a.tail],[-a.fan,y-F*.3,-L-a.tail],rgb(a.rump||a.body));return m.build();
}
// A swan on the water: a boat of feathers with the wings a little raised, and that neck. White is what the colour of each one is put on, so the young ones are the same bird in grey.
function swanMesh(){
 const m=new Mesh(),W=[.93,.93,.9],orange=rgb('#e0701f'),black=rgb('#17181b'),neck=[[0,.2,.42],[0,.36,.6],[0,.56,.62],[0,.76,.53],[0,.93,.5],[0,1.03,.6]];
 m.ball(0,.13,-.02,.3,.25,.62,W,1,0,0,10,6,.06);for(const s of [-1,1])m.ball(s*.17,.3,-.17,.14,.18,.5,W,1,0,0,8,5,.08).ball(s*.1,.36,-.42,.08,.08,.27,W,1,0,0,6,4);m.ball(0,.24,-.6,.13,.06,.2,W,1,0,0,6,4);
 for(let k=1;k<neck.length;k++){const p=neck[k-1],q=neck[k],r=[.12,.085,.066,.058,.058,.058],n=7,side=(o,rad)=>{const d=[q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d);return i=>{const a=i*tau/n,u=Math.sin(a);return [[o[0]+Math.cos(a)*rad,o[1]-u*d[1]/l*rad,o[2]+u*d[0]/l*rad],[Math.cos(a),-u*d[1]/l,u*d[0]/l]];};},A=side(p,r[k-1]),B=side(q,r[k]);
  for(let i=0;i<n;i++){const c=[A(i),B(i),B(i+1),A(i+1)];for(const j of [0,1,2,0,2,3])m.v(c[j][0],c[j][1],W,1);}}
 m.ball(0,1.03,.64,.066,.07,.115,W,1,0,0,8,5).ball(0,1.055,.755,.036,.036,.03,black,0,0,0,6,4);for(const s of [-1,1])m.tri([s*.034,1.04,.73],[0,.965,.93],[s*.034,.975,.73],orange);m.tri([-.034,1.04,.73],[.034,1.04,.73],[0,.965,.93],orange);
 return m.build();
}
const birdKinds={
 pigeon:{len:.34,fat:.085,neck:0,skull:.62,beak:.035,tail:.13,fan:.075,span:.72,chord:.2,lift:.5,body:'#8d939c',head:'#4d5a63',bill:'#4a4644',wing:'#a7adb5',edge:'#6d737c',tip:'#4c5058',rump:'#5f656d',leg:'#b0483c'},
 crow:{len:.46,fat:.1,neck:0,skull:.68,beak:.075,tail:.2,fan:.1,span:1.02,chord:.27,lift:.35,body:'#8c8a86',head:'#17181b',bill:'#1c1c1f',wing:'#1b1c20',edge:'#232428',tip:'#141518',rump:'#1b1c20',leg:'#17181b'}, // the Swedish one: grey, with black head, wings and tail
 gull:{len:.44,fat:.095,neck:0,skull:.66,beak:.07,tail:.14,fan:.09,span:1.36,chord:.2,lift:.75,body:'#f2f1ec',head:'#f4f3ee',bill:'#e2b32c',wing:'#a9b1ba',edge:'#dfe2e4',tip:'#26282c',rump:'#f2f1ec',leg:'#d8b04a'},
 goose:{len:.72,fat:.15,neck:.38,skull:.5,beak:.07,tail:.12,fan:.12,span:1.75,chord:.34,lift:.35,body:'#8b7f70',head:'#5a5148',bill:'#c9823c',wing:'#6f665b',edge:'#4a443d',tip:'#332f2b',rump:'#d8d2c4',leg:'#c9823c'}};
const birdMeshes=()=>({...Object.fromEntries(Object.entries(birdKinds).map(([k,a])=>[k,flyingBird(a)])),pigeonSits:sittingBird(birdKinds.pigeon,.06),crowSits:sittingBird(birdKinds.crow,.09),gullSwims:sittingBird(birdKinds.gull,0),swan:swanMesh()});
// ---- Where they are
// Those who sit in a block until somebody comes, {kind, at: [x, y, z] for each, x, z, up}, or null. Pigeons round the statue of a square or on the lawn of a park, and crows in the top of a tree here and there.
function sittersOf(b){
 if(b.sitters!==undefined)return b.sitters;b.sitters=null;const R=n=>hash(b.i*5+n,b.j*3-n,641),at=[],mid=[b.x+21,b.z+21];
 if(b.type===2||b.type===1&&(b.look===0||b.look>4)){
  if(R(1)<.8)for(let k=0,n=7+Math.floor(R(2)*8);k<n;k++){const a=R(3)*tau+(k*2.4),r=2.6+4.2*Math.sqrt(R(10+k)),x=mid[0]+Math.cos(a)*r,z=mid[1]+Math.sin(a)*r;if(!solid(x,1,z,.5))at.push([x,.02,z]);}
  if(at.length)return b.sitters={kind:'pigeon',at,x:mid[0],z:mid[1],up:-99,seed:R(4)};}
 if(b.trees.length&&R(5)<(b.type===1?.75:.3)){const n=Math.min(b.trees.length,1+Math.floor(R(6)*2.6)),from=Math.floor(R(7)*b.trees.length);
  for(let k=0;k<n;k++){const [x,z,size,seed]=b.trees[(from+k)%b.trees.length];at.push([x+(R(20+k)-.5)*.5*size,CROWN[0]*size+treeRise(size,seed)+CROWN[1]*size*.93,z+(R(30+k)-.5)*.5*size]);}
  return b.sitters={kind:'crow',at,x:at[0][0],z:at[0][2],up:-99,seed:R(4)};}
 return null;
}
const shy=[0,0,0]; // how a bird in the air keeps out of the way of the one that is played: aside and up, more the nearer it is
function giveWay(x,y,z){const dx=x-bird.x,dy=y-bird.y,dz=z-bird.z,d=Math.hypot(dx,dy,dz)||1,k=d<7?(1-d/7)**2*4/d:0;shy[0]=x+dx*k;shy[1]=y+Math.abs(dy)*k*.6+(k?.5*k:0);shy[2]=z+dz*k;return shy;}
// Puts one in the air that follows path(t), which gives [x, y, z]: which way it points and how it leans come from where it will be in a moment.
function airborne(mesh,path,t,size,beat,phase){
 const p=path(t),q=path(t+.12),r=path(t+.4),a=Math.atan2(q[0]-p[0],q[2]-p[2]),turn=wrap(Math.atan2(r[0]-q[0],r[2]-q[2])-a+Math.PI,tau)-Math.PI,v=Math.hypot(r[0]-p[0],r[2]-p[2])/.4,[x,y,z]=giveWay(p[0],p[1],p[2]);
 mesh.add(x,y,z,a-Math.PI/2,size,size,size,WHITE,0,phase,beat,-Math.atan(clamp(turn/.26*v/9.8,-1.6,1.6)));
}
let geese=null,geeseNext=9,gullCry=0;
const otherBirds={
 // Called while the things of the picture are put down (render.js).
 fill(){
  if(state!=='play'&&state!=='pause'&&!crash)return;const see=birdSee[gfx],B=M.birds,I=Math.floor(camera.x/tile),J=Math.floor(camera.z/tile),fresh=state==='play';this.geese(see,B);if(racing)return; // (the ring course is kept clear)
  const R=gfx<2?3:2;let gulls=0;
  for(let i=I-R;i<=I+R;i++)for(let j=J-R;j<=J+R;j++){const b=block(i,j),far=Math.hypot(b.x+21-camera.x,b.z+21-camera.z);if(!inView(b.x+21,9,b.z+21,34))continue;
   const s=sittersOf(b);if(s&&far<120*see)this.sitters(s,fresh,B,s.kind==='pigeon'?far<95*see:true);
   if((b.type===3||b.type===4||b.zone===ZONE.port)&&far<150*see&&gulls<14)gulls+=this.gulls(b,B);
   if(b.type===1&&b.look===2&&hash(i,j,652)<.6&&far<110*see)this.pair(b.x+21,b.z+21,3.6,.03,hash(i,j,653),B);
   if(b.type===4&&far<130*see)this.swans(b,B);}
  if(fresh&&gulls>1&&elapsed>gullCry){gullCry=elapsed+7+9*Math.random();gullCall(.5+.5*Math.random());}
 },
 sitters(s,fresh,B,all){
  let t=elapsed-s.up;const crow=s.kind==='crow';
  if(fresh&&(t<0||t>scareFor)){const d=Math.hypot(bird.x-s.x,bird.z-s.z),h=bird.y-s.at[0][1];if(d<(crow?11:13)&&h<9&&h>-6){s.up=elapsed;t=0;if(crow)crowCall();else flurry(s.at.length);}}
  if(!all)return;const flying=t>=0&&t<scareFor,mesh=B[s.kind],low=B[s.kind+'Sits'],size=crow?1.2:1.3,skip=gfx>1?2:1;
  for(let k=0;k<s.at.length;k+=skip){const [x,y,z]=s.at[k],h=hash(k,Math.floor(s.seed*997),643),g=hash(k,Math.floor(s.seed*997),644),late=(crow?.5:.35)*h,u=t-late;
   if(flying&&u>0&&u<scareFor-1){ // up and round, all the same way, and down to the same place again
    const T=scareFor-1,dir=s.seed<.5?1:-1,R0=(crow?9:8)+4*g,path=q=>{const e=ramp(q,0,2.4)*(1-ramp(q,T-3.6,T)),a=dir*(q*(crow?.75:1.05)+.5*Math.sin(q*.9+h*6))+h*1.3+s.seed*9,r=R0+1.6*Math.sin(q*1.3+g*6);return [mix(x,s.x+Math.cos(a)*r,e),y+e*((crow?4:8)+5*g+1.4*Math.sin(q*1.1+h*5)),mix(z,s.z-Math.sin(a)*r,e)];};
    const hard=1-ramp(u,1.6,3)+ramp(u,T-2.2,T-.8),glide=ramp(Math.sin(u*1.7+h*6),.55,.8)*(1-Math.min(1,hard));airborne(mesh,path,u,size,(crow?.62:.85)*(1-.85*glide)+.15*hard,u*(crow?27:46)+k*1.7);continue;}
   if(crow){const look=Math.floor(elapsed*.35+h*7),turn=g*tau+1.6*(hash(look,k,645)-.5);low.add(x,y,z,turn,size,size,size,WHITE,0,0,0,.12*ramp(Math.sin(elapsed*.8+h*9),.9,1));continue;}
   // On the ground: a few steps, a stop, a peck or two
   const c=elapsed*.42+h*20,n=Math.floor(c),f=c-n,go=n+ramp(f,0,.45),a=g*tau+(h<.5?1:-1)*go*.8,r=.7+.5*g,peck=f>.5?ramp(Math.sin((f-.5)*tau*(2+(n+k)%2)),.2,.8):0,face=h<.5?-a:Math.PI-a;
   low.add(x+Math.cos(a)*r,y,z+Math.sin(a)*r,face,size,size,size,WHITE,0,0,0,.75*peck);}
 },
 gulls(b,B){
  const n=gfx<1?3:gfx<2?2:1,cx=b.x+21,cz=b.z+21;
  for(let k=0;k<n;k++){const h=hash(b.i*3+k,b.j,646),g=hash(b.i,b.j*3+k,647),w=(h<.5?1:-1)*(.42+.2*g),R=8+7*h,q=h*40;
   const path=t=>[cx+Math.cos(t*w+q)*R+5*Math.sin(t*.13+q),9+9*g+2.6*Math.sin(t*.31+q),cz-Math.sin(t*w+q)*R*.75+5*Math.cos(t*.11+q)],beat=ramp(Math.sin(elapsed*.55+q),.1,.45);
   airborne(B.gull,path,elapsed,1.35,.05+.5*beat,elapsed*13+q);}
  if(b.type===4&&gfx<2&&hash(b.i,b.j,648)<.5)for(let k=0;k<3;k++){const h=hash(b.i+k,b.j-k,649),p=offMiddle(b,b.x+10+22*h,(h<.5?1:-1)*(8.2+k*.5)+.4*Math.sin(elapsed*.3+k));if(p)B.gullSwims.add(p[0],WATER-.03+.03*Math.sin(elapsed*1.6+k*2),p[2],h*tau+.6*Math.sin(elapsed*.17+k),1.3,1.3,1.3,WHITE,0);}
  return n;
 },
 // Two old ones, one behind the other, and now and then their young in a line
 swanRow(path,t,young,y,B){
  for(let k=0;k<2+young;k++){const grown=k<2,s=t-(grown?k*3.6:6.6+(k-2)*1.5),p=path(s),q=path(s+.2),size=grown?1.25-.08*k:.62,yaw=Math.atan2(q[0]-p[0],q[2]-p[2]);
   B.swan.add(p[0],y-.02+.025*Math.sin(elapsed*1.3+k),p[2],yaw,size,size,size,grown?WHITE:cygnet,0,0,0,.02*Math.sin(elapsed*1.1+k));}
 },
 pair(x,z,r,y,h,B){const w=(h<.5?.55:-.55)/r;this.swanRow(t=>{const a=t*w+h*tau;return [x+Math.cos(a)*r,0,z-Math.sin(a)*r];},elapsed+100,h>.6?0:2,y,B);},
 swans(b,B){
  const h=hash(b.i,b.j,650);if(b.links&48){if(h<.75)this.pair(b.x+21,b.z+21,3.2,WATER,h,B);return;}
  if(h>.6)return;const side=h<.3?1:-1;if(!offMiddle(b,b.x+21,0))return;
  const L=20,r=1.1,all=2*L+tau*r; // up along the quay, round, and back a little further out
  this.swanRow(t=>{let u=wrap(t*.55+h*900,all),x,o;if(u<L)[x,o]=[u,r];else if((u-=L)<Math.PI*r)[x,o]=[L+r*Math.sin(u/r),r*Math.cos(u/r)];else if((u-=Math.PI*r)<L)[x,o]=[L-u,-r];else{u-=L;[x,o]=[-r*Math.sin(u/r),-r*Math.cos(u/r)];}return offMiddle(b,b.x+11+x,side*(9.1+o));},elapsed+100,h*50%1<.5?3:0,WATER,B);
 },
 // High up a line of geese now and then, in the shape they are known for, past where the bird was when they came.
 geese(see,B){
  if(geese&&(elapsed<geese.born||elapsed-geese.born>geese.time))geese=null;
  if(!geese){if(state!=='play'||elapsed<geeseNext&&geeseNext-elapsed<90)return;const a=Math.random()*tau,off=(Math.random()-.5)*130;geeseNext=elapsed+55+50*Math.random();
   geese={born:elapsed,time:46,x:bird.x-Math.sin(a)*270+Math.cos(a)*off,z:bird.z-Math.cos(a)*270-Math.sin(a)*off,y:64+14*Math.random(),a,n:9+Math.floor(Math.random()*8),seed:Math.random(),call:0};}
  const g=geese,t=elapsed-g.born,s=Math.sin(g.a),c=Math.cos(g.a),n=gfx>1?Math.min(9,g.n):g.n,X=g.x+s*12.5*t,Z=g.z+c*12.5*t;if(!inView(X,g.y,Z,24)&&t>g.call+1)return;
  for(let k=0;k<n;k++){const h=hash(k,Math.floor(g.seed*997),651),row=Math.ceil(k/2),side=k%2?1:-1,back=row*2.5+.5*Math.sin(elapsed*.4+h*8),out=side*row*1.75+.35*Math.sin(elapsed*.33+h*9),x=X-s*back+c*out,z=Z-c*back-s*out;
   if(Math.hypot(x-camera.x,z-camera.z)>290*see)continue;const [px,py,pz]=giveWay(x,g.y+.5*Math.sin(elapsed*.5+h*7)-row*.12,z);B.goose.add(px,py,pz,g.a-Math.PI/2,1.5,1.5,1.5,WHITE,0,elapsed*15.5-row*.8+h*.8,.5,0);}
  const near=Math.hypot(X-bird.x,Z-bird.z);if(state==='play'&&near<150&&t>g.call){g.call=t+1.4+2.6*Math.random();gooseCall(1-near/170);}
 }
};
// The place on the river that is o metres to the side of its middle, where that is x metres to the east; null if no river goes straight through this block (in the bends the quays are too near).
function offMiddle(b,x,o){for(let n=0;n<2;n++){const row=riverRows[n],a=b.i&63;if(row[a]!==row[a+1]||((b.j-row[a])%CITY))continue;const k=(b.j-row[a])/CITY, z=riverMiddle(n,k,x),l=Math.hypot(1,riverSlope);return [x-o*riverSlope/l,0,z+o/l];}return null;}
// ---- What they sound like: far off and quiet
function gullCall(loud){for(let k=0,n=3+Math.floor(Math.random()*3);k<n;k++){const f=1500-60*k+80*Math.random();tone(f*.8,f,.07,'triangle',.012*loud,k*.24);tone(f,f*.62,.17,'triangle',.016*loud,k*.24+.06);}}
function crowCall(){for(let k=0;k<3;k++){burst({type:'bandpass',from:1250,to:820,q:3.2,gain:.16,attack:.02,dur:.2,delay:k*.29});tone(460,330,.19,'sawtooth',.014,k*.29);}}
function gooseCall(loud){for(let k=0;k<2;k++){const f=430+90*Math.random();tone(f,f*1.32,.09,'sawtooth',.009*loud,k*.19);tone(f*1.32,f*.95,.13,'sawtooth',.008*loud,k*.19+.08);}}
function flurry(n){for(let k=0;k<Math.min(9,n);k++)burst({type:'bandpass',from:900+500*Math.random(),to:420,q:1.1,gain:.13,attack:.008,dur:.06,delay:k*.045+.03*Math.random()});}
