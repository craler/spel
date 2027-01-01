'use strict';
// ---- The bicycles of Lund, parked in their hundreds, and what happens when a pigeon touches one of them: it tips over and takes the next one with it, and so on to the end of the row, round the corner, and with
// some luck over the gap to the next row. How many went over is told when the last one lies still, and the most ever is remembered. They stay where they fell for the rest of the flight.
// A line is one long row that may bend: whatever stands in it can be knocked over from any place in it. Everything about the fall follows from the moment each bicycle began to tip (fell),
// so that the replay shows it again as it was.
const lundCykler=(()=>{
 const STEP=.5,REST=1.16,FLAT=1.3; // metres between two of them, how far over they come to lie on the next one (radians), and the last one on the ground
 // ---- Where they stand. A line is told as a walk: 'at' where it begins, then [x,z] straight on to there, [cx,cz,turn] round a point (radians, + is to the left seen from above), and a number is a gap in metres.
 const plan=[
  {id:'stationen',at:[-374.7,-7.5],way:[[-374.7,14],1.15,[-374.7,36.2],[-373.3,36.2,-Math.PI],[-371.9,14],1.15,[-371.9,-7.5]]},
  {id:'bangatan',at:[-372,63.5],way:[[-372,92],1.2,[-372,122]]},
  {id:'perrongen',at:[-398,77],way:[[-398,121],[-396.6,121,-Math.PI],[-395.2,99],1.15,[-395.2,78],[-393.8,78,Math.PI],[-392.4,121.5]]},
  {id:'godset',at:[-385.6,116.5],way:[[-385.6,79],[-384.2,79,Math.PI],[-382.8,116.5]]},
  {id:'clemens',at:[-304,219.6],way:[[-292.5,219.6]],curl:[-292.5,228.6,9,1.1,3]}, // ends in a spiral that somebody spent a night on
  {id:'borgen',at:[114,30],way:[[114,62],[115.4,62,-Math.PI],[116.8,47],1.2,[116.8,30]]},
  {id:'biblioteket',at:[241.6,415.2],way:[[241.6,413.2],[245.4,413.2,Math.PI/2],[254.6,409.4],[262.5,403.2],[270.5,402.6],[276.8,408],[279.8,418],[282.4,429]]},
  {id:'domkyrkan',at:[-44.5,-130.4],way:[[-24,-130.4],[-24,-131.8,-Math.PI],[-34,-133.2],1.2,[-44.5,-133.2]]}];
 const X=[],Z=[],YAW=[],WAY=[],GAP=[],LINE=[],lines=[];
 for(const p of plan){
  const L={id:p.id,from:X.length,to:0};let [x,z]=p.at,left=0,gap=false;
  const put=(a,b,yaw)=>{X.push(a);Z.push(b);WAY.push(yaw);GAP.push(gap);LINE.push(lines.length);gap=false;},run=(len,spot)=>{let s=left;for(;s<len;s+=STEP)put(...spot(s));left=s-len;};
  for(const w of p.way){
   if(typeof w==='number'){left+=w-STEP*.5;gap=true;continue;}
   if(w.length===2){const [a,b]=w,dx=a-x,dz=b-z,l=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),X0=x,Z0=z;run(l,s=>[X0+dx/l*s,Z0+dz/l*s,yaw]);x=a;z=b;}
   else{const [cx,cz,turn]=w,r=Math.hypot(x-cx,z-cz),a0=Math.atan2(z-cz,x-cx),way=Math.sign(turn);run(Math.abs(turn)*r,s=>{const a=a0+way*s/r;return [cx+r*Math.cos(a),cz+r*Math.sin(a),Math.atan2(-Math.sin(a)*way,Math.cos(a)*way)];});x=cx+r*Math.cos(a0+turn);z=cz+r*Math.sin(a0+turn);}
  }
  if(p.curl){const [cx,cz,r0,r1,pitch]=p.curl;let a=-Math.PI/2,r=r0;a+=left/r;for(let n=0;r>r1&&n<400;n++){put(cx+r*Math.cos(a),cz+r*Math.sin(a),Math.atan2(-Math.sin(a),Math.cos(a)));const da=STEP/r;a+=da;r-=pitch*da/tau;}L.star=X.length-1;}
  L.to=X.length;lines.push(L);
 }
 const N=X.length,R=(i,n)=>hash(i,n,97),FLIP=new Int8Array(N),LEAN=new Float32Array(N),COL=new Array(N),KIND=new Uint8Array(N),FAT=new Float32Array(N),END=new Float32Array(N),fell=new Float64Array(N).fill(1e9),sign=new Int8Array(N),rest=new Float32Array(N),sway=new Float64Array(N).fill(1e9);
 // Black for the most part, as in all of Lund, and among them those of people who want to find theirs again.
 const paint=['#15181b','#15181b','#1c3a2c','#1b2d4a','#6d1a1c','#0f4a52','#b8ab8c','#c88a12','#a3231d','#2f7fa8','#c25a86','#5b2c6e','#d8d3c4','#3c7a3a','#d45a1c'].map(rgb),rusty=['#7a3f1c','#8a4a22'].map(rgb),gold=rgb('#ffb81e'),pink=rgb('#e86aa8');
 const base=X.map((x,i)=>[x,Z[i]]);
 for(let i=0;i<N;i++){FLIP[i]=R(i,1)<.2?-1:1;LEAN[i]=.05+.05*R(i,2);const k=R(i,3);KIND[i]=k<.24?1:k<.31?2:k<.36?3:0;COL[i]=KIND[i]===3?rusty[i%2]:paint[Math.floor(R(i,4)*paint.length)];FAT[i]=.95+.1*R(i,5);YAW[i]=WAY[i]+.1*(R(i,6)-.5)+(FLIP[i]<0?Math.PI:0);const o=.26*(R(i,7)-.5)+(i%2?.1:-.1);X[i]+=o*Math.cos(WAY[i]);Z[i]-=o*Math.sin(WAY[i]);}
 for(const L of lines){const i=L.star??L.from+Math.floor((L.to-L.from)*(.2+.6*R(L.from,8)));KIND[i]=4;COL[i]=L.star!==undefined?gold:pink;L.star=i;} // one in each line has a unicorn for a helmet
 // Which of them are near a place.
 const cell=6,grid=new Map();for(let i=0;i<N;i++){const k=Math.floor(X[i]/cell)*4096+Math.floor(Z[i]/cell),l=grid.get(k);if(l)l.push(i);else grid.set(k,[i]);}
 // The one that stands nearest to x,z, within r metres of any part of it.
 function nearest(x,z,r,down){let best=-1,least=r;const a=Math.floor(x/cell),b=Math.floor(z/cell);
  for(let q=a-1;q<=a+1;q++)for(let w=b-1;w<=b+1;w++)for(const i of grid.get(q*4096+w)||[]){if(!down&&fell[i]<1e8)continue;const c=Math.cos(WAY[i]),s=Math.sin(WAY[i]),dx=x-X[i],dz=z-Z[i],u=Math.max(0,Math.abs(dx*c-dz*s)-.8),v=dx*s+dz*c,d=Math.hypot(u,v);if(d<least){least=d;best=i;}}
  return best;}
 // They come in bunches of sixteen, to be drawn or left out together.
 const bunches=[];for(const L of lines)for(let i=L.from;i<L.to;i+=16){const j=Math.min(L.to,i+16);let x=0,z=0,r=0;for(let k=i;k<j;k++){x+=X[k]/(j-i);z+=Z[k]/(j-i);}for(let k=i;k<j;k++)r=Math.max(r,Math.hypot(X[k]-x,Z[k]-z)+1.1);bunches.push({i,j,x,z,r});}
 workshop.clear((x,z)=>nearest(x,z,1.7)>=0,['things','parked','benches']);workshop.clear((x,z)=>nearest(x,z,.4)>=0,['trees']); // the racks of the map make room
 {const beds=[];for(const c of lundCells.all())for(const t of c.things)if(t.kind===2&&lines.some(L=>L.id==='perrongen'||L.id==='godset')&&t.x>-401&&t.x<-377&&t.z>74&&t.z<125)beds.push(t);for(const c of lundCells.all())c.things=c.things.filter(t=>!beds.includes(t));}
 // ---- The fall: how far over the bicycle i is at the time t. It is pushed, gravity takes over, it lands on its neighbour and bounces off it once and a half.
 function tilt(i,t){
  const q=t-fell[i],s=FLIP[i];
  if(q<=0){let a=LEAN[i];const w=t-sway[i];if(w>0&&w<1.5)a+=sign[i]*s*.3*Math.sin(w*7.5)*Math.exp(-w*2.6)*Math.min(1,w*9);return a;}
  const to=rest[i],land=(Math.sqrt(1.4*1.4+4*7.4*to)-1.4)/14.8;let a;
  if(q<land)a=1.4*q+7.4*q*q;else{const u=q-land;a=to-(u<.17?.13*Math.sin(u/.17*Math.PI):u<.27?.035*Math.sin((u-.17)/.1*Math.PI):0);}
  return LEAN[i]*Math.max(0,1-q*6)+sign[i]*s*a;}
 // ---- One of them goes over, and with it all the rest, both ways. dir: which way along the line it is pushed.
 let chain=null,best=save.num('cyklar'),flight=0;const owners=[];
 function knock(i,dir,why){
  if(i<0||fell[i]<1e8)return false;
  if(!chain||elapsed>chain.over){chain={n:0,at:elapsed,over:0,ev:[],p:0,said:false,lines:new Set(),crowd:0,first:i};}
  const C=chain,L=lines[LINE[i]],tip=(k,t,d,flat)=>{fell[k]=t;sign[k]=d;rest[k]=flat?FLAT:REST+.12*(R(k,9)-.5);C.ev.push([t,k]);C.over=Math.max(C.over,t+.6);};C.lines.add(L.id);
  tip(i,elapsed,dir);
  for(const d of [dir,-dir]){
   let t=elapsed+(d===dir?0:.16),pause=.15,k=i;
   for(;;){const n=k+d;if(n<L.from||n>=L.to||fell[n]<1e8)break;const gap=d>0?GAP[n]:GAP[k];
    if(gap){rest[k]=FLAT-.06;t+=.34;sway[n]=t;sign[n]=d;C.over=Math.max(C.over,t+1.4);if(hash(n,flight,elapsed*7|0)>.8)break;t+=.62;pause=.13;} // it only just reaches: the first one of the next row sways, and sways …
    else t+=pause;
    pause=Math.max(.024,pause*.9);k=n;tip(k,t,d);}
   if(k!==i||d===dir)rest[k]=Math.max(rest[k],FLAT-.04*R(k,10));}
  C.ev=C.ev.slice(0,C.p).concat(C.ev.slice(C.p).sort((a,b)=>a[0]-b[0]));return true;}
 // ---- What it sounds like: thin steel on thin steel, faster and faster, and every now and then somebody's bell.
 let heard=-9;const loud=(x,z)=>{const d=Math.hypot(x-bird.x,z-bird.z,bird.y);return 1/(1+(d/34)**2);};
 function clatter(i,first){
  const g=loud(X[i],Z[i]);if(g<.03||!first&&elapsed-heard<.042)return;heard=elapsed;const r=Math.random(),n=Math.floor(Math.random()*3);
  if(first)burst({from:900,to:120,gain:.5*g,dur:.16});
  if(n<2)burst({type:'bandpass',from:2300+2600*r,to:1500+900*r,q:2.6,gain:.42*g,attack:.002,dur:.055+.05*r});
  if(n>0)for(const [m,k] of [[1,1],[1.72,.6]])tone((780+1500*r)*m,(760+1450*r)*m,.05+.07*r,'square',.026*g*k);
  if(r<.13)pling(g,1960+520*Math.random());}
 const pling=(g,f)=>{for(const [m,k,d] of [[1,1,.55],[2.02,.45,.3],[2.76,.22,.16]])tone(f*m,f*m*.998,d,'sine',.07*g*k);};
 // The one with the horn says what it thinks of it. The golden one in the middle of the spiral is what whoever built it was hoping for.
 let party=null;function unicorn(i,L){const g=loud(X[i],Z[i]);for(let k=0;k<6;k++)tone(1250-95*k+60*Math.sin(k*9),1050-95*k,.09,'sawtooth',.035*g*(1-k*.1),.05+k*.085);if(L.id==='clemens'&&fell[L.from]<1e8){party=[X[i],Z[i],elapsed];fanfare(true);}}
 // ---- Those who own them. They come running out of a door nearby and can't believe their eyes.
 const cries=['MIN CYKEL!','NEEEJ!','DEN VAR LÅST!','MIN CYKEL!','JAG HAR TENTA!','INTE IGEN!','DEN VAR NÄSTAN NY!','VEM GJORDE DET?!','MIN ENHÖRNING!'];
 function call(C){
  const most=fastest?3:fast?5:7,k=C.crowd,ev=C.ev[Math.floor(hash(k,flight,C.first)*C.p)];if(!ev||owners.length>=most||C.crowd>12)return;C.crowd++;
  for(let turn=0;turn<8;turn++){
   const i=clamp(ev[1]+Math.floor((hash(turn,k,flight)-.5)*30),lines[LINE[ev[1]]].from,lines[LINE[ev[1]]].to-1);if(fell[i]>elapsed)continue;
   const side=turn%2?1:-1,c=Math.cos(WAY[i]),s=Math.sin(WAY[i]),x=X[i]+c*side*1.55,z=Z[i]-s*side*1.55;if(nearest(x,z,.6,true)>=0||houseAt(x,z))continue;
   let from=null,least=34;for(const h of housesAt(X[i]+c*side*14,Z[i]-s*side*14).concat(housesAt(x,z))){const E=houseEdge(h,x,z),d=Math.hypot(E.x-x,E.z-z);if(d<least&&d>3&&((E.x-x)*c-(E.z-z)*s)*side>-1){least=d;from=[E.x-E.nx*.5,E.z-E.nz*.5];}}
   if(!from){const a=WAY[i]+side*Math.PI/2+(hash(k,turn,3)-.5);from=[x+Math.sin(a)*19,z+Math.cos(a)*19];if(houseAt(...from)||visible(...from))continue;}
   const dx=x-from[0],dz=z-from[1],l=Math.hypot(dx,dz);let free=true;for(let q=2;q<l-.5&&free;q+=.8){const a=from[0]+dx*q/l,b=from[1]+dz*q/l;if(houseAt(a,b)||nearest(a,b,.75,true)>=0||thingAt(a,.7,b,.3))free=false;}if(!free||owners.some(o=>Math.hypot(o.to[0]-x,o.to[1]-z)<1.6))continue;
   const n=owners.length+k*7;owners.push({id:'cykel'+flight+':'+C.first+':'+k,x:from[0],z:from[1],to:[x,z],i,v:0,pace:3.7+1.2*hash(n,5,flight),at:null,yaw:Math.atan2(dx,dz),phase:tau*hash(n,flight,6),c:colors[(n*5+flight)%colors.length],cry:KIND[i]===4?cries[8]:cries[(k*3+flight)%8],said:false});return;}}
 const visible=(x,z)=>inView(x,1,z,1.5)&&Math.hypot(x-camera.x,z-camera.z)<110;
 function own(dt){
  for(const o of owners){
   const down=scored.has(o.id),dx=o.to[0]-o.x,dz=o.to[1]-o.z,d=Math.hypot(dx,dz);
   if(!down){o.v+=clamp((o.at===null?Math.min(o.pace,.4+d*1.7):0)-o.v,-9*dt,5*dt);if(o.at===null){const s=Math.min(d,o.v*dt);if(d>.05){o.x+=dx/d*s;o.z+=dz/d*s;}else{o.at=elapsed;o.v=0;}}}
   const t=o.at===null?-1:elapsed-o.at,h={x:o.x,y:0,z:o.z,id:o.id,i:0,j:0,route:0,walk:0,yaw:o.yaw,running:!down&&o.at===null&&o.v>1.6,c:o.c,phase:o.phase,fixed:o.at!==null,base:20,label:'CYKELÄGAREN',shout:'OCH NU DET HÄR!',star:false,umb:false,jog:o.at===null};
   if(t>=0&&!down){ // first the bicycle, arms in the air, then held out towards it; then a look up at whoever did it, and a fist
    const up=((t+o.phase)%11)>6.5&&Math.hypot(bird.x-o.x,bird.z-o.z)<70,to=up?Math.atan2(bird.x-o.x,bird.z-o.z):Math.atan2(X[o.i]-o.x,Z[o.i]-o.z);o.yaw+=clamp(wrap(to-o.yaw+Math.PI,tau)-Math.PI,-3.2*dt,3.2*dt);h.yaw=o.yaw;
    o.arm=mix(o.arm||0,up?-.8:(t*.31+o.phase)%1>.62&&t>2.5?.27:.74,1-Math.exp(-dt*7));h.armsUp=o.arm+(up?-.18*Math.sin(elapsed*9+o.phase):.03*Math.sin(elapsed*5+o.phase));
    if(!o.said&&t>.25&&Math.hypot(bird.x-o.x,bird.z-o.z)<90){o.said=true;bubble(o.x,2.3,o.z,o.cry);yelp();}}
   people.push(h);}
  for(let k=owners.length;k-->0;){const o=owners[k];if(Math.hypot(o.x-bird.x,o.z-bird.z)>150&&!visible(o.x,o.z))owners.splice(k,1);}}
 // ---- Every step: who has been touched, what is heard, and the counting.
 let was=null,rub=-9;
 function step(dt){
  const b=bird,v=Math.hypot(forwardSpeed(),b.vy);
  if(b.y<1.8&&was&&(state==='play'||state==='crash')&&v>4){const dx=b.x-was[0],dz=b.z-was[2],l=Math.hypot(dx,dz);if(l<6)for(let s=0;s<=l+.01;s+=.35){const k=l?s/l:0,i=nearest(was[0]+dx*k,was[2]+dz*k,b.y<1.15?.45:.3);if(i<0)continue;
    if(knock(i,dx*Math.sin(WAY[i])+dz*Math.cos(WAY[i])<0?-1:1)&&elapsed-rub>.5){rub=elapsed;const deep=b.y<1;clang();shed(deep?7:3,deep?1:0);shake=Math.max(shake,deep?.4:.18);if(state==='play'){b.speed*=deep?.82:.95;rumble(.5,.7,160);feedLine(deep?'Rakt in i cykelstället':'Snuddade ett styre');}}break;}}
  was=[b.x,b.y,b.z];
  const C=chain;if(C){
   while(C.p<C.ev.length&&C.ev[C.p][0]<=elapsed){const i=C.ev[C.p++][1];C.n++;clatter(i,C.n===1);if(KIND[i]===4)unicorn(i,lines[LINE[i]]);if(C.n%25===0){popups.push({x:X[i],y:1.9,z:Z[i],text:String(C.n),t:elapsed,gold:C.n%100===0});if(state==='play')rumble(.12,.3,60);}
    if(C.n===12||C.n>12&&C.n%22===0)call(C);}
   if(!C.bell&&elapsed>C.over+.35){C.bell=true;const [,i]=C.ev.at(-1);pling(loud(X[i],Z[i])*1.5+.12,2093);} // when all is quiet, one last bell
   if(!C.said&&elapsed>C.over+.7&&(!bannerOn||elapsed>bannerUntil-.3||elapsed>C.over+3)){C.said=true;tell(C);if(chain===C)chain=null;}}
  if(owners.length)own(dt);
  drift(dt);}
 function tell(C){
  const n=C.n;if(state!=='play')return;run.bikes=(run.bikes||0)+n;if(!racing)addPoints(n);
  if(n<10){feedLine(n===1?'En cykel':n+' cyklar',n);return;}
  if(n>=50)lundBook.find('stunder','domino');
  const record=n>best,old=best;if(record){best=n;save.put('cyklar',best);}
  banner(n+' cyklar',party&&party[2]>=C.at?'Hela spiralen. Enhörningen sist':record?old?'Nytt rekord! Förut: '+old:'Dominoeffekten':'Rekordet är '+best,record?'fest':'way',2.8);feedLine('Domino',n);
  (record?[659,784,988,1319]:[659,880]).forEach((f,k)=>tone(f,f*1.01,k>2?.35:.12,'triangle',.07,k*.09));if(record)rumble(.3,.8,220);}
 // ---- What starts it: a drop on one of them or right beside it, or the bird itself (step, above).
 {const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(!p||y>1.4||state!=='play')return;const i=nearest(x,z,p.big?1.25:.8);if(i<0)return;
   const s=p.vx*Math.sin(WAY[i])+p.vz*Math.cos(WAY[i]);if(knock(i,s<0?-1:1)){const id='cykelrad'+LINE[i];if(!scored.has(id)){scored.add(id);award(15,'CYKELSTÄLLET',p,0,[X[i],2.2,Z[i]]);}else{marker=elapsed;hitTick(false);}}};}
 {const old=willHit;willHit=(p,tt,R)=>{const q=old(p,tt,R);if(q||p.y>90)return q;const [x,,z]=at(p,tt),i=nearest(x,z,1.25);return i<0?q:{id:'cykelrad',x:X[i],z:Z[i]};};}
 {const old=gather;gather=(dt=0)=>{old(dt);if(state==='play'||state==='crash')step(dt);};}
 {const old=reset;reset=()=>{old();flight++;chain=null;was=null;owners.length=0;fell.fill(1e9);sway.fill(1e9);heard=rub=-9;party=here=null;bits.length=0;for(const f of poles)f.hit=-9;};}
 // ---- The models. A bicycle stands along x with its front wheel at +x, and falls over about the line where its wheels touch the ground (the shader turns it about x).
 const tyre=rgb('#141517'),chrome=rgb('#8f969a'),leather=rgb('#3a2416'),grip=rgb('#1b1c1e'),wicker=rgb('#a97b43'),dark=rgb('#242628'),W=[1,1,1];
 const rod=(m,a,b,r,col,t=0,n=3)=>{const d=b.map((v,k)=>v-a[k]),l=Math.hypot(...d),u=Math.abs(d[2])>l*.8?[0,1,0]:[0,0,1],p=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],P=Math.hypot(...p),q=[(d[1]*p[2]-d[2]*p[1])/l/P,(d[2]*p[0]-d[0]*p[2])/l/P,(d[0]*p[1]-d[1]*p[0])/l/P],at=(o,k)=>{const g=k*tau/n+.5;return o.map((v,j)=>v+r*(Math.cos(g)*p[j]/P+Math.sin(g)*q[j]));};for(let k=0;k<n;k++)m.quad(at(a,k),at(b,k),at(b,k+1),at(a,k+1),col,t);};
 const wheels=(m,n,inner,col)=>{for(const x of [-.55,.55])for(let k=0;k<n;k++){const P=(k,r)=>[x+r*Math.cos(k*tau/n+.3),.34+r*Math.sin(k*tau/n+.3),0];if(inner)m.quad(P(k,.34),P(k+1,.34),P(k+1,inner),P(k,inner),col);else if(k>1)m.tri(P(0,.34),P(k-1,.34),P(k,.34),col);}};
 const guards=(m,n,w)=>{for(const x of [-.55,.55])for(let k=0;k<n;k++){const A=x<0?.25:.55,P=(k,z)=>{const a=A+k*(x<0?2.75:2.2)/n;return [x+.375*Math.cos(a),.34+.375*Math.sin(a),z];};m.quad(P(k,-w),P(k,w),P(k+1,w),P(k+1,-w),W,1);}};
 const near=new Mesh(),mid=new Mesh(),far=new Mesh(),speck=new Mesh(),dim=new Mesh();for(const m of [near,mid,far,speck,dim])m.as(PAINT);
 {const hub=[-.55,.34,0],bb=[-.06,.31,0],top=[-.22,.84,0],head=[.4,.84,0],low=[.43,.7,0],fork=[.55,.34,0];let m=near;
  wheels(m,12,.285,tyre);guards(m,5,.035);
  for(const x of [-.55,.55])for(const a of [.4,1.45,2.5]){const c=Math.cos(a)*.29,s=Math.sin(a)*.29,o=.008;m.quad([x-c-s*o*3,.34-s+c*o*3,0],[x+c-s*o*3,.34+s+c*o*3,0],[x+c+s*o*3,.34+s-c*o*3,0],[x-c+s*o*3,.34-s-c*o*3,0],chrome);}
  for(const [a,b,r] of [[hub,bb,.016],[bb,top,.02],[bb,head,.024],[[-.13,.56,0],low,.018],[hub,[-.2,.74,0],.013],[[.36,.96,0],fork,.02]])rod(m,a,b,r,W,1);
  rod(m,[.36,.95,0],[.33,1.06,0],.014,chrome);for(const s of [-1,1]){rod(m,[.34,1.05,0],[.2,1.07,s*.27],.014,chrome);rod(m,[.24,1.065,s*.19],[.12,1.055,s*.29],.02,grip);}
  rod(m,[-.22,.84,0],[-.235,.92,0],.013,chrome);m.quad([-.37,.95,-.085],[-.37,.95,.085],[-.08,.93,.025],[-.08,.93,-.025],leather);for(const s of [-1,1])m.quad([-.37,.95,s*.085],[-.08,.93,s*.025],[-.1,.88,s*.02],[-.35,.88,s*.05],leather);m.quad([-.37,.95,-.085],[-.37,.95,.085],[-.35,.88,.05],[-.35,.88,-.05],leather);
  m.quad([-.86,.735,-.065],[-.86,.735,.065],[-.3,.735,.05],[-.3,.735,-.05],dark);for(const s of [-1,1])m.quad([-.62,.735,s*.06],[-.6,.735,s*.06],[-.54,.34,s*.03],[-.56,.34,s*.03],dark);
  m.quad([-.5,.39,.045],[-.02,.4,.045],[0,.25,.045],[-.52,.29,.045],[.45,.45,.45],1);for(const [x,y,s] of [[.08,.22,1],[-.19,.4,-1]])m.quad([x-.05,y,s*.07],[x+.05,y,s*.07],[x+.05,y,s*.17],[x-.05,y,s*.17],grip);
  m.quad([-.9,.7,-.03],[-.9,.7,.03],[-.88,.76,.03],[-.88,.76,-.03],rgb('#c01c14'));m.quad([.45,.86,-.035],[.45,.86,.035],[.44,.93,.035],[.44,.93,-.035],rgb('#e6e2cf'));m.quad([-.3,.3,.03],[-.27,.3,.03],[-.24,0,.15],[-.27,0,.15],chrome);
  // The middle one: rings of six, and flat tubes that lie on edge and flat at the same time.
  const strip=(m,a,b,r,col,t)=>{m.quad([a[0],a[1],-r],[b[0],b[1],-r],[b[0],b[1],r],[a[0],a[1],r],col,t);const d=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[1]-a[1])/d*r,v=(b[0]-a[0])/d*r;m.quad([a[0]-u,a[1]+v,0],[b[0]-u,b[1]+v,0],[b[0]+u,b[1]-v,0],[a[0]+u,a[1]-v,0],col,t);};
  m=mid;wheels(m,8,.285,rgb('#232528'));for(const [a,b,r] of [[bb,top,.03],[bb,head,.032],[[.36,.96,0],fork,.026]])strip(m,a,b,r,W,1);m.quad([-.86,.44,0],[-.55,.735,0],[-.5,.7,0],[-.8,.4,0],W,1);
  for(const s of [-1,1])m.quad([.36,1.06,0],[.33,1.04,0],[.13,1.05,s*.28],[.2,1.07,s*.28],grip);m.quad([-.37,.95,-.085],[-.37,.95,.085],[-.08,.93,.03],[-.08,.93,-.03],leather);m.quad([-.86,.735,-.06],[-.86,.735,.06],[-.3,.735,.05],[-.3,.735,-.05],dark);
  // The far one: two rings of five, one tube seen from the side and one flat strip in the same colour seen from above, and the handlebar. (Whole discs hid each other in a row and made one black wall.)
  m=far;wheels(m,5,.255,rgb('#34373a'));m.quad([-.56,.36,0],[-.5,.3,0],[.44,.84,0],[.38,.92,0],W,1);m.quad([-.86,.76,-.045],[-.86,.76,.045],[.34,.9,.045],[.34,.9,-.045],W,1);m.quad([.33,1.05,0],[.24,1.05,.28],[.18,1.06,0],[.24,1.05,-.28],grip);
  m=speck;for(const x of [-.55,.55])for(const s of [-1,1])m.quad([x-.25*s-.05,.09,0],[x-.25*s+.05,.09,0],[x+.25*s+.05,.6,0],[x+.25*s-.05,.6,0],rgb('#34373a'));m.quad([-.86,.76,-.055],[-.86,.76,.055],[.4,.9,.055],[.4,.9,-.055],W,1);m.quad([-.5,.32,0],[-.4,.3,0],[.44,.84,0],[.34,.9,0],W,1);m.quad([.33,1.05,0],[.24,1.05,.28],[.18,1.06,0],[.24,1.05,-.28],grip); // and the one that is hardly more than a sign for a bicycle
  m=dim;for(const x of [-.55,.55])for(const [w,h] of [[.05,.05]]){m.quad([x-.34,.34,0],[x,.0,0],[x+.34,.34,0],[x,.68,0],dark);}m.quad([-.55,.36,0],[-.06,.28,0],[.42,.86,0],[-.22,.9,0],dark);m.quad([.38,1.04,0],[.26,1.04,.28],[.14,1.05,0],[.26,1.04,-.28],dark);m.quad([-.88,.8,-.07],[-.88,.8,.07],[-.08,.93,.07],[-.08,.93,-.07],dark);}
 // What is on them: a basket, a seat for a child, and a helmet with a horn.
 const korg=new Mesh().as(PAINT),stol=new Mesh().as(PAINT),horn=new Mesh().as(PAINT);
 {const P=(x,y,z)=>[x,y,z],a=[[.5,-.12],[.5,.12],[.76,.12],[.76,-.12]],b=[[.46,-.18],[.46,.18],[.84,.18],[.84,-.18]];for(let k=0;k<4;k++){const j=(k+1)%4;korg.quad(P(a[k][0],.72,a[k][1]),P(a[j][0],.72,a[j][1]),P(b[j][0],.98,b[j][1]),P(b[k][0],.98,b[k][1]),k%2?wicker:wicker.map(v=>v*.8));}korg.quad(P(.5,.74,-.12),P(.5,.74,.12),P(.76,.74,.12),P(.76,.74,-.12),wicker.map(v=>v*.5));
  const red=rgb('#c23a1e');stol.box(-.72,.78,-.16,-.42,.86,.16,red).box(-.78,.8,-.17,-.7,1.32,.17,red,0,0,0,.8).box(-.7,.86,-.17,-.44,1.02,-.13,red).box(-.7,.86,.13,-.44,1.02,.17,red).quad([-.69,.88,-.12],[-.69,.88,.12],[-.715,1.26,.1],[-.715,1.26,-.1],rgb('#e4d9c2'));
  horn.ball(.3,1.17,0,.21,.17,.18,rgb('#f1e9ee'),0,0,0,8,5).tube(.42,1.26,1.68,0,.055,.004,rgb('#ffb400'),0,0,0,5,false);for(const s of [-1,1])horn.tri([.3,1.28,s*.06],[.26,1.28,s*.15],[.28,1.46,s*.13],rgb('#e883b4'));for(const [k,c] of [[0,'#e0507f'],[1,'#f2b01e'],[2,'#39a7d6'],[3,'#8a4fc0']])horn.ball(.22-.07*k,1.32-.055*k*k*.6,0,.07,.075,.045,rgb(c),0,0,0,5,3);for(const s of [-1,1])horn.ball(.43,1.18,s*.115,.03,.035,.03,rgb('#17131a'),0,0,0,5,3);}
 for(const m of [near,mid,far,speck,korg,stol,horn])workshop.moving(m,{shadow:false});dim.build();moving.push(dim);shadowCasters.push(dim);
 // How near they have to be for the full model and for the middle one: less where there are very many of them, so that the picture never costs more than so much.
 const most=[[60,220],[14,80],[5,36]],few=[[46,80,999],[26,38,70],[0,27,48]],reach=[[15,52,122],[11,40,112],[8,26,96]],lod=[reach[gfx][0],reach[gfx][1]];let level=gfx;
 workshop.fill(()=>{
  if(level!==gfx){level=gfx;lod[0]=reach[gfx][0];lod[1]=reach[gfx][1];}
  const q=reach[gfx],[s2,h2,t2]=few[gfx].map(v=>v*v),n2=lod[0]**2,m2=lod[1]**2,shade=(fast?33:60)**2,t=elapsed,cy=camera.y*camera.y;let a=0,b=0;
  for(const B of bunches){
   const away=Math.hypot(B.x-camera.x,B.z-camera.z)-B.r;if(away>q[2]||!inView(B.x,.6,B.z,B.r+.4)&&away>6)continue;
   for(let i=B.i;i<B.j;i++){
    const x=X[i]-camera.x,z=Z[i]-camera.z,d=x*x+z*z+cy,thin=d>t2?3:d>h2?2:1;if(i%thin)continue;
    const on=fell[i]<t,p=tilt(i,t),k=on?Math.min(1,(t-fell[i])*2.6):0,s=k*sign[i]*.07,px=X[i]+s*Math.sin(WAY[i]),pz=Z[i]+s*Math.cos(WAY[i]),yaw=YAW[i]+k*.22*(R(i,11)-.5),f=FAT[i],m=d<n2?near:d<m2?mid:d<s2?far:speck;
    if(m===near)a++;else if(m===mid)b++;
    m.add(px,0,pz,yaw,f,f,thin>1?thin*.8:f,COL[i],MADE,0,0,p,0);
    if(gfx<2){if(d<shade)dim.add(px,0,pz,yaw,f,f,f,W,MADE,0,0,p,0);}else if(d<2000&&i%3===0)blob(px+shadeX*.25,.04,pz+shadeZ*.25,.95,.8,yaw,.42);
    if(d<m2&&KIND[i]){const e=KIND[i];if(e===1)korg.add(px,0,pz,yaw,f,f,f,W,MADE,0,0,p,0);else if(e===2)stol.add(px,0,pz,yaw,f,f,f,W,MADE,0,0,p,0);}
    if(KIND[i]===4&&d<6400)horn.add(px,0,pz,yaw,f,f,f,W,MADE,0,0,p,0);}}
  for(const [k,n] of [[0,a],[1,b]])lod[k]=n>most[gfx][k]?lod[k]*.95:n<most[gfx][k]*.8?Math.min(q[k],lod[k]*1.03):lod[k];
  if(party&&t>=party[2]&&t<party[2]+5)confetti(party[0],.9,party[1],t-party[2],fastest?60:fast?150:220,417,8,3.4);
  flags(t);litter();});
 // The low rail that the front wheels stand against, along everything that is straight.
 workshop.still(m=>{m.as(PAINT);const steel=rgb('#6f777b');for(const L of lines)for(let i=L.from;i<L.to;){let j=i;while(j+1<L.to&&!GAP[j+1]&&Math.abs(wrap(WAY[j+1]-WAY[i]+Math.PI,tau)-Math.PI)<.02)j++;
   if(j-i>7){const at=(k,o,y)=>{const u=(k-i)/(j-i),f=[i,j].map(e=>[base[e][0]+o*Math.cos(WAY[i]),base[e][1]-o*Math.sin(WAY[i])]);return [mix(f[0][0],f[1][0],u),y,mix(f[0][1],f[1][1],u)];};for(let k=i;k<j;k+=8){const e=Math.min(j,k+8);for(const [o,y] of [[.8,.3],[.52,.05]])m.beam(at(k,o,y),at(e,o,y),.022,steel);m.beam(at(k,.8,0),at(k,.8,.3),.02,steel);}}
   i=j+1;}},{far:[70,50,34],shadow:false});
 // ---- Flags on the squares: the yellow cross of Skåne on red between two Swedish ones. The wind takes hold of them the more the further out from the pole, and a bird that brushes past makes them slap.
 const wind=[Math.sin(1.9),Math.cos(1.9)],blue=rgb('#1c5a9c'),yellow=rgb('#f3bd17'),red=rgb('#b51a22'),POLE=7.6,poles=[[-372.6,46],[-372.6,50],[-372.6,54],[-300,209.6],[-296,209.6],[-292,209.6],[112,68],[116.5,68],[121,68],[250,396],[254,395],[258,394],[-44,-124],[-40,-124],[-36,-124]].map(([x,z],n)=>({x,z,n,skane:n%3===1,hit:-9})).filter(f=>workshop.free(f.x,f.z,.25));
 workshop.still(m=>{const white=rgb('#cfcdc6');for(const f of poles){m.as(PAINT).tube(f.x,0,POLE,f.z,.065,.035,white,0,0,0,6,false).tube(f.x,0,.35,f.z,.13,.12,rgb('#6a6d70'),0,0,0,6);m.ball(f.x,POLE+.05,f.z,.085,.085,.085,rgb('#d9a520'),0,0,0,6,4);workshop.block('flag',f.x,f.z,0,.06,0,0,POLE);}},{far:[170,130,90]});
 const across=[[0,.16,.3125,.4375,.62,.81,1],[0,.16,.3125,.4375,.7,1],[0,.3125,.4375,.72,1]],rows=[0,.4,.6,1],P=[];for(let k=0;k<28;k++)P.push(new Float64Array(6));
 function flags(t){
  const U=across[gfx],n=U.length;
  for(const f of poles){
   if(Math.abs(f.x-camera.x)>150||Math.abs(f.z-camera.z)>150||!inView(f.x,POLE-1,f.z,2.6))continue;
   const gust=.62+.3*Math.sin(t*.61+f.x*.11)+.12*Math.sin(t*1.7+f.z),slap=Math.max(0,1-(t-f.hit)*.55),turn=.22*Math.sin(t*.37+f.x*.05),ws=wind[0]*Math.cos(turn)+wind[1]*Math.sin(turn),wc=wind[1]*Math.cos(turn)-wind[0]*Math.sin(turn),L=2.3,H=1.42,amp=(.2+.17*gust)*(1+1.6*(t>f.hit?slap:0)),w=5.2+3.4*gust*.2+(t>f.hit?slap*4:0);
   for(let i=0;i<n;i++)for(let j=0;j<4;j++){const u=U[i],v=rows[j],a=u*7.2-t*w-f.n*2.1+v*.5,side=amp*u*Math.sin(a)+amp*.35*u*Math.sin(a*2.3+1),slope=amp*(Math.sin(a)+7.2*u*Math.cos(a))/L,out=L*u*(.93-.1*(1-gust)),q=P[i*4+j],l=Math.hypot(1,slope);
     q[0]=f.x+ws*out+wc*side;q[1]=POLE-.12-H*v-.42*u*u*(1.02-gust);q[2]=f.z+wc*out-ws*side;q[3]=(wc-ws*slope)/l;q[4]=0;q[5]=(-ws-wc*slope)/l;}
   for(let i=1;i<n;i++)for(let j=1;j<4;j++){const c=j===2||U[i]===.4375?yellow:f.skane?red:blue;for(const [a,b] of [[i-1,j-1],[i,j-1],[i,j],[i-1,j-1],[i,j],[i-1,j]]){const q=P[a*4+b];dyn.vert(q[0],q[1],q[2],q[3],q[4],q[5],c[0],c[1],c[2]);}}
  }}
 // ---- What the wind has got hold of: pages of yesterday's paper and leaves that roll over the square, lie still, and are off again. A bird that comes low has a wake that lifts them.
 const squares=[[-292,212,17],[-374,20,13],[-376,96,12],[120,68,15],[246,412,10],[-34,-127,12]],paper=rgb('#cfcabb'),ink=rgb('#55544f'),leaf=['#b5651d','#c9962a','#8a4a22'].map(rgb),bits=[];let here=null;
 function drift(dt){
  let sq=null;for(const q of squares)if(Math.hypot(q[0]-bird.x,q[1]-bird.z)<95&&(!sq||Math.hypot(q[0]-bird.x,q[1]-bird.z)<Math.hypot(sq[0]-bird.x,sq[1]-bird.z)))sq=q;
  if(sq!==here){here=sq;bits.length=0;if(sq)for(let k=0;k<[18,14,9][gfx];k++){const a=hash(k,3,flight)*tau,r=sq[2]*Math.sqrt(hash(k,4,flight));bits.push({x:sq[0]+r*Math.cos(a),y:.03,z:sq[1]+r*Math.sin(a),vx:0,vy:0,vz:0,spin:0,a:hash(k,5,flight)*tau,b:0,page:k%3===0,k});}}
  if(!sq||dt<=0)return;const b=bird,v=forwardSpeed();
  for(const q of bits){
   const g=Math.max(0,Math.sin(elapsed*.8+q.x*.13+q.k*.4)+.35*Math.sin(elapsed*2.3+q.z*.3)),push=g*(q.page?3.6:3),near=b.y<6?Math.max(0,1-Math.hypot(b.x-q.x,b.y-q.y,b.z-q.z)/4.5):0;
   if(near>0&&v>8){q.vx+=(Math.sin(b.angle)*v*.5+(q.x-b.x)*3)*near*dt*7;q.vz+=(Math.cos(b.angle)*v*.5+(q.z-b.z)*3)*near*dt*7;q.vy+=near*dt*30;}
   const air=q.y>.06;q.vx+=(wind[0]*push-q.vx)*dt*(air?1.6:g>.35?1.1:5);q.vz+=(wind[1]*push-q.vz)*dt*(air?1.6:g>.35?1.1:5);if(!air&&g>.8)q.vy+=dt*(q.page?5.5:4);
   q.vy+=(-(q.page?1.1:1.5)-q.vy)*dt*2.4;q.x+=q.vx*dt;q.y=Math.max(.03,q.y+q.vy*dt);q.z+=q.vz*dt;if(q.y<=.03&&q.vy<0)q.vy=0;
   const s=Math.hypot(q.vx,q.vz);q.spin+=((air?1:.25)*s*1.7-q.spin)*dt*4;q.b+=q.spin*dt;if(!air)q.b+=(Math.round(q.b/Math.PI)*Math.PI-q.b)*Math.min(1,dt*7);q.a+=.25*s*dt*Math.sin(elapsed+q.k);
   const dx=q.x-sq[0],dz=q.z-sq[1];if(dx*dx+dz*dz>sq[2]*sq[2]){const a=(hash(q.k,elapsed*10|0,7)-.5)*2;q.x=sq[0]-sq[2]*.97*(wind[0]*Math.cos(a)-wind[1]*Math.sin(a));q.z=sq[1]-sq[2]*.97*(wind[1]*Math.cos(a)+wind[0]*Math.sin(a));q.y=.03;q.vx=q.vy=q.vz=0;}}
  for(const f of poles)if(elapsed-f.hit>.5&&Math.abs(b.x-f.x)<3.4&&Math.abs(b.z-f.z)<3.4&&Math.abs(b.y-POLE+.9)<2.4){f.hit=elapsed;burst({type:'bandpass',from:700,to:1500,q:.9,gain:.3,attack:.02,dur:.22});}}
 const sheet=[0,1,2,3].map(()=>[0,0,0]),mid2=[[0,0,0],[0,0,0]];
 function litter(){
  if(!here)return;const far=fast?60:85;
  for(const q of bits){
   if(Math.abs(q.x-camera.x)>far||Math.abs(q.z-camera.z)>far||!inView(q.x,q.y,q.z,.6))continue;
   const size=clamp((here[2]-Math.hypot(q.x-here[0],q.z-here[1]))*.9,0,1),w=(q.page?.3:.075)*size,h=(q.page?.42:.1)*size,s=Math.sin(q.a),c=Math.cos(q.a),cb=Math.cos(q.b),sb=Math.sin(q.b),up=q.y+h*Math.abs(sb),fold=(q.page?.09:.03)*(q.y>.06?1:.35)*size;if(size<=.02)continue;
   const put=(o,u,v,f)=>{const y=v*sb+f*cb,z=v*cb-f*sb;o[0]=q.x+u*c+z*s;o[1]=up+y;o[2]=q.z-u*s+z*c;return o;};
   put(sheet[0],-w,-h,fold);put(sheet[1],-w,h,fold);put(sheet[2],w,h,fold);put(sheet[3],w,-h,fold);put(mid2[0],0,-h,0);put(mid2[1],0,h,0);const col=q.page?paper:leaf[q.k%3];
   dyn.tri(sheet[0],mid2[0],mid2[1],col);dyn.tri(sheet[0],mid2[1],sheet[1],col);dyn.tri(mid2[0],sheet[3],sheet[2],col);dyn.tri(mid2[0],sheet[2],mid2[1],col);
   if(q.page&&!fastest)for(const [a,b,d,e] of [[-.8,-.15,.5,.8],[.15,.85,-.1,.75],[-.8,-.15,-.8,.3]]){const f=u=>fold*Math.abs(u)+.012*(cb>=0?1:-1);dyn.tri(put(sheet[0],a*w,d*h,f(a)),put(sheet[1],b*w,d*h,f(b)),put(sheet[2],b*w,e*h,f(b)),ink);dyn.tri(sheet[0],sheet[2],put(sheet[3],a*w,e*h,f(a)),ink);}}}
 return {poles,bits,bunches,knock,nearest,lines,X,Z,WAY,fell,owners,count:N,get best(){return best;},get chain(){return chain;}};
})();
