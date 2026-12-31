'use strict';
// The railway through Lund: the trains that come and go, the platforms with their roofs, the footbridge over the tracks, and who waits there.
// How far a train has come follows from the clock alone (trainAt), so nothing can jump, and what it is going to do is known before it does it.
// ---- The tracks: pieces of rail from the map, joined and with their corners rounded, as a point every other metre. Far outside the map they go straight on.
const railWay=(()=>{
 const off=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pts=n=>{const L=LUND.rails[n].line,q=[];for(let k=0;k<L.length;k+=2)q.push([L[k],L[k+1]]);return q;};
 return (...ids)=>{
  const P=[];ids.forEach((n,k)=>{const q=pts(n),e=[q[0],q.at(-1)],next=k+1<ids.length?pts(ids[k+1]):null,near=p=>Math.min(off(p,next[0]),off(p,next.at(-1)));
   if(P.length?off(P.at(-1),e[1])<off(P.at(-1),e[0]):next&&near(e[0])<near(e[1]))q.reverse();if(P.length&&off(P.at(-1),q[0])>2)throw Error('Lund: rail '+n+' does not meet the one before');
   for(const p of q)if(!P.length||off(P.at(-1),p)>.6)P.push(p);});
  const on=(a,b,d)=>{const l=off(a,b);return [b[0]+(b[0]-a[0])/l*d,b[1]+(b[1]-a[1])/l*d];};if(ids.length>1){P.unshift(on(P[1],P[0],170));P.push(on(P.at(-2),P.at(-1),170));}
  const R=[P[0]];for(let k=1;k<P.length-1;k++){const a=P[k-1],b=P[k],c=P[k+1],la=off(a,b),lc=off(b,c),t=Math.min(20,.45*la,.45*lc),p=[b[0]+(a[0]-b[0])/la*t,b[1]+(a[1]-b[1])/la*t],q=[b[0]+(c[0]-b[0])/lc*t,b[1]+(c[1]-b[1])/lc*t];
   for(let i=0;i<=6;i++){const u=i/6,v=1-u;R.push([v*v*p[0]+2*u*v*b[0]+u*u*q[0],v*v*p[1]+2*u*v*b[1]+u*u*q[1]]);}}
  R.push(P.at(-1));let len=0;for(let k=1;k<R.length;k++)len+=off(R[k-1],R[k]);
  const n=Math.floor(len/2)+1,xs=new Float32Array(n),zs=new Float32Array(n);for(let k=1,i=0,c=0;i<n;i++){while(k<R.length-1&&c+off(R[k-1],R[k])<i*2){c+=off(R[k-1],R[k]);k++;}const t=(i*2-c)/(off(R[k-1],R[k])||1);xs[i]=mix(R[k-1][0],R[k][0],t);zs[i]=mix(R[k-1][1],R[k][1],t);}
  const T={xs,zs,n,len:(n-1)*2,
   at(s,o){const q=clamp(s/2,0,n-1.001),i=Math.floor(q),t=q-i;o[0]=xs[i]+(xs[i+1]-xs[i])*t;o[1]=zs[i]+(zs[i+1]-zs[i])*t;return o;},
   where(z){let best=0,d=1e9;for(let i=0;i<n;i++)if(Math.abs(xs[i]+430)<80&&Math.abs(zs[i]-z)<d){d=Math.abs(zs[i]-z);best=i;}return best*2;}, // how far along it passes z, near the station
   x(z){const i=clamp(T.where(z)/2,1,n-2),j=(zs[i]>z)===(zs[i+1]>zs[i])?i-1:i+1;return mix(xs[i],xs[j],clamp((z-zs[i])/(zs[j]-zs[i]||1),0,1));}};
  return T;};
})();
// Four of them are in use. On the two in the east the trains go south, on the others north. side: on which side of the train the platform is (1 right). stop: where its nose comes to rest. who: how often
// it is a grey one. pass: how often it goes through without stopping.
const COUPLED=18.9,COACH=9.3,BOGIE=6.4,CARS=4,TRAIN=COUPLED*CARS,trainTop=4.02;
const lundTracks=[{ids:[22,10,17],side:-1,stop:88,who:.2,pass:.1},{ids:[21,9,15,17],side:1,stop:93,who:.3,pass:.1},{ids:[1,16,13,8,21],side:1,stop:172,who:.25,pass:.1},{ids:[1,16,14,5,28,31],side:-1,stop:166,who:.25,pass:.55}]
 .map((t,n)=>{const way=railWay(...t.ids);return {...t,n,way,rest:way.where(t.stop),run:null,next:0,gone:0};});
// ---- How a train moves. It brakes and gathers speed at an even rate that comes and goes softly over a few seconds: nobody falls over.
const BRAKE=.82,PULL=.72,EASE=3.2;
function slowing(V,a,t){ // [metres, m/s, m/s²] t seconds after it began to brake from V
 const J=EASE,T=V/a+J,r=T-t;if(t<=0)return [V*t,V,0];if(r<=0)return [V*T/2,0,0];if(t<J)return [V*t-a*t*t*t/6/J,V-a*t*t/2/J,-a*t/J];
 if(r>=J)return [V*t-a*(J*J/6+(t*t-J*J)/2-J/2*(t-J)),V-a*(t-J/2),-a];return [V*T/2-a*r*r*r/6/J,a*r*r/2/J,-a*r/J];
}
function trainAt(run,clock){ // where its nose is [metres along the track, speed, how hard it pulls]
 const t=clock-run.t0,V=run.V;if(!run.stay||t<run.brake)return [V*t,V,0];
 if(t<run.halt){const q=slowing(V,BRAKE,t-run.brake);q[0]+=V*run.brake;return q;}
 if(t<run.leave)return [run.rest,0,0];const T=V/PULL+EASE,u=t-run.leave;if(u>=T)return [run.rest+V*(u-T/2),V,0];const q=slowing(V,PULL,T-u);return [run.rest+V*T/2-q[0],q[1],-q[2]];
}
function newRun(T,t0,pass=false){ // a train that shows up at the far end of T at t0
 const V=pass?31:25+2*Math.random(),stay=pass?0:19+7*Math.random(),way=T.way.len+TRAIN,run={track:T,t0,V,stay,rest:T.rest,look:Math.random()<T.who?1:0,n:T.gone+1,brake:(T.rest-V*(V/BRAKE+EASE)/2)/V,cars:[]};
 run.halt=run.brake+V/BRAKE+EASE;run.leave=run.halt+stay;run.end=t0+(pass?way/V:run.leave+(V/PULL+EASE)/2+(way-T.rest)/V);
 for(let k=0;k<CARS;k++)run.cars.push({train:true,bus:true,id:'tag:'+T.n+':'+run.n+':'+k,k,run,y:trainTop-3,tilt:0,len:COUPLED,along:0,mess:[],cab:false,parked:false,brakes:false,x:0,z:0,yaw:0,speed:0,push:0,stopped:false});return run;
}
const doorsOf=(run,clock)=>{const t=clock-run.t0;return run.stay?clamp((t-run.halt-1)/1.6,0,1)*clamp((run.leave-2-t)/1.6,0,1):0;}; // how far open they are, 0 to 1
// Where one coach stands: on its two bogies, so each takes the bends by itself.
const bogieA=[0,0],bogieB=[0,0];
function putCoach(c,s){const mid=s-(c.k+.5)*COUPLED,w=c.run.track.way,a=w.at(mid+BOGIE,bogieA),b=w.at(mid-BOGIE,bogieB);c.x=(a[0]+b[0])/2;c.z=(a[1]+b[1])/2;c.yaw=Math.atan2(a[0]-b[0],a[1]-b[1]);}
// Whether two trains would meet or come too close, now or later: outside the station some of the tracks run into one.
function meet(a,b){
 const p=[0,0],q=[0,0],e=[0,0],on=(r,s)=>s>0&&s<r.track.way.len+TRAIN;for(let t=Math.max(a.t0,b.t0)-9;t<Math.min(a.end,b.end)+9;t+=1.5){const s=trainAt(a,t)[0];if(!on(a,s))continue;
  for(const d of [-9,0,9]){const r=trainAt(b,t+d)[0];if(!on(b,r))continue;
   for(let i=0;i<4;i++){if(s-i*25<5||s-i*25>a.track.way.len)continue;a.track.way.at(s-i*25,p);a.track.way.at(s-i*25-4,e);const dx=(p[0]-e[0])/4,dz=(p[1]-e[1])/4;for(let j=0;j<4;j++){if(r-j*25<0||r-j*25>b.track.way.len)continue;b.track.way.at(r-j*25,q);const u=q[0]-p[0],v=q[1]-p[1];if(Math.abs(u*dx+v*dz)<22&&Math.abs(u*dz-v*dx)<3.2)return true;}}}}
 return false;
}
const lundTrains={clock:0,was:0,coaches:[],
 list(){this.coaches=lundTracks.flatMap(T=>T.run?T.run.cars:[]);},
 move(dt){ // dt seconds on
  const clock=this.clock+=dt;let fresh=false;
  for(const T of lundTracks){
   if(T.run&&clock>T.run.end){T.run=null;T.next=clock+12+48*Math.random();fresh=true;}
   if(T.run||clock<T.next)continue;const run=newRun(T,clock,Math.random()<T.pass);if(lundTracks.some(o=>o.run&&meet(run,o.run)))T.next=clock+7;else{T.run=run;T.gone++;fresh=true;}}
  if(fresh)this.list();
  for(const T of lundTracks){const run=T.run;if(!run)continue;const [s,v,a]=trainAt(run,clock);run.s=s;run.v=v;run.doors=doorsOf(run,clock);for(const c of run.cars){putCoach(c,s);c.speed=v;c.push=a;c.stopped=v<.05;}}},
 begin(T,t){const run=newRun(T,0);run.look=0;run.t0=t-run.leave;run.end+=run.t0;T.run=run;T.gone++;}}; // one that leaves the station in t seconds
lundTrains.begin(lundTracks[1],34);lundTracks[2].next=3;lundTracks[0].next=20;lundTracks[3].next=45;lundTrains.list();lundTrains.move(0);
// ---- The platforms. A strip lies along the tracks: at each z where it begins and ends in x, and how high it is. So the decks are described, and the roofs, whose wings lift to the sides.
const railX=(()=>{const made={};return (n,z)=>(made[n]??=railWay(n)).x(z);})(),edgeOff=1.62,DECKUP=.55,stripAt={a:0,b:0,y:0};
const bandOf=(zs,a,b,y)=>({zs,a:zs.map(a),b:zs.map(b),y:zs.map(typeof y==='function'?y:()=>y),lo:zs[0],hi:zs.at(-1)});
function onStrip(S,z){const zs=S.zs,Z=clamp(z,S.lo,S.hi);let k=1;while(k<zs.length-1&&zs[k]<Z)k++;const t=(Z-zs[k-1])/(zs[k]-zs[k-1]);stripAt.a=S.a[k-1]+(S.a[k]-S.a[k-1])*t;stripAt.b=S.b[k-1]+(S.b[k]-S.b[k-1])*t;stripAt.y=S.y[k-1]+(S.y[k]-S.y[k-1])*t;return stripAt;}
const spaced=(from,to,step,...more)=>{const n=Math.ceil((to-from)/step),l=[...more];for(let k=0;k<=n;k++)l.push(from+(to-from)*k/n);return [...new Set(l.map(v=>+v.toFixed(2)))].sort((a,b)=>a-b);};
const between2=(P,z)=>{let k=1;while(k<P.length-1&&P[k][0]<z)k++;return mix(P[k-1][1],P[k][1],clamp((z-P[k-1][0])/(P[k][0]-P[k-1][0]),0,1));};
const deckY=(from,to,up=DECKUP)=>z=>up*clamp(Math.min((z-from)/6,(to-z)/6),0,1); // (with a ramp at the ends)
const lundDecks=[ // served: along which edge the trains stop, 1 west, 2 east, 3 both
 {...bandOf(spaced(74,435,8,80,128,130,223,235,429),z=>railX(10,z)+edgeOff,z=>between2([[74,-404.7],[128,-404.9],[130,-404.1],[223,-411.3],[230,-411.6],[235,-414.3],[268,-417],[290,-419.3],[304,-420.6],[312,-421.1],[340,-423.5],[372,-425.7],[380,-426.1],[400,-427.4],[435,-431.4]],z),deckY(74,435)),served:1},
 {...bandOf(spaced(50,436,8,56,430),z=>railX(8,z)+edgeOff,z=>railX(9,z)-edgeOff,deckY(50,436)),served:3},
 {...bandOf(spaced(50,441,8,56,435),z=>railX(6,z)+edgeOff,z=>railX(5,z)-edgeOff,deckY(50,441)),served:3},
 {...bandOf(spaced(56,441,8,62,435),z=>between2([[56,-456.6],[90,-460],[200,-468.6],[285,-475.4],[362,-476.2],[374,-478.2],[441,-477.4]],z),z=>railX(7,z)-edgeOff,deckY(56,441)),served:2},
 {...bandOf(spaced(-14,62,8,-8,30,39,49.4,56),z=>railX(10,z)+edgeOff,z=>between2([[-14,-396.3],[29.9,-399.3],[30.1,-400],[39,-400.5],[49.4,-401.2],[62,-402]],z),deckY(-14,62,.3)),served:1}]; // (a low one before the old station: nothing stops there any more)
// The roof before the old station (drawn in lund/husen.js) stands on pillars: below it there is room to fly, and the block that filled it is laid flat.
const oldRoof={...bandOf(spaced(-4,48.9,9),z=>mix(-400.23,-403.8,(z+4.28)/53.1),z=>mix(-397,-400.55,(z+4.07)/53.1),3.95),lift:0,thick:.5,cause:'Perrongtaket vann.'},oldAt=(u,v)=>[-385.9-.06695*u-.99776*v,6.9+.99776*u-.06695*v]; // u: metres north along the house, v: from its front towards the tracks
for(const h of lundSolids)if(h.eave===4.3&&Math.abs(h.x0+403.8)<.3&&Math.abs(h.z1-49)<.4)h.eave=.01;
const wingsOver=(D,from,to)=>({...bandOf(spaced(from,to,8),z=>onStrip(D,z).a+.4,z=>onStrip(D,z).b-.4,4.28),lift:.42,thick:.2,wings:true,posts:0,cause:'Perrongtaket vann.'});
const eaves=(P,posts,y=4.2)=>({...bandOf(spaced(P[0][0],P.at(-1)[0],8,...P.map(p=>p[0])),z=>between2(P,z),z=>between2(P.map(p=>[p[0],p[2]]),z),y),lift:0,thick:.24,posts,cause:'Perrongtaket vann.'}); // a flat one along a house, with its posts to one side
const lundRoofs=[wingsOver(lundDecks[1],62,200),wingsOver(lundDecks[2],62,200),wingsOver(lundDecks[3],70,198),wingsOver(lundDecks[1],247,296),wingsOver(lundDecks[2],247,296),wingsOver(lundDecks[3],247,294),
 eaves([[129,-406.7,-403.9],[162,-409.4,-406.5]],-1),eaves([[177,-410.8,-407.5],[223,-414.4,-411.4],[235,-417.4,-414.3],[268,-420.2,-417]],-1),eaves([[130,-392.4,-388.6],[163,-394.9,-391.4]],1),eaves([[177.7,-395.8,-392.6],[224,-399.8,-396.4],[268.8,-402.7,-400.1]],1)];
// The footbridge, from the station houses to the park, and its stairs. It lies across, so there the strip goes along x.
const BRIDGE=5.6,bridgeZ=x=>mix(224.35,228.9,(x+467.4)/58.4);
const across=(zs,half,y,thick)=>({...bandOf(zs,x=>bridgeZ(x)-half,x=>bridgeZ(x)+half,y),lift:0,thick,across:true,cause:'Gångbron vann.'});
const lundBridge=across(spaced(-472,-409,8),1.75,BRIDGE-.42,.42);
const stair=(z0,z1,A,B,y0,y1)=>{const t=z=>(z-z0)/(z1-z0);return {...bandOf(spaced(z0,z1,6),z=>mix(A[0],B[0],t(z)),z=>mix(A[1],B[1],t(z)),z=>mix(y0,y1,t(z))-.3),lift:0,thick:.3,steps:true,cause:'Trappan vann.'};};
const lundStairs=[stair(202.3,225.4,[-432.2,-428.4],[-434,-430.2],DECKUP,BRIDGE),stair(201.7,224,[-451,-447.1],[-452.9,-449],DECKUP,BRIDGE),stair(200.1,222.6,[-469.2,-465.3],[-471,-467.1],DECKUP,BRIDGE),
 stair(228.6,244.4,[-435.1,-432.6],[-436.3,-433.7],BRIDGE,DECKUP),stair(227.4,243.1,[-451.6,-448.9],[-452.7,-450.1],BRIDGE,DECKUP),stair(226.1,241.8,[-469,-466.3],[-470,-467.6],BRIDGE,DECKUP),
 {...across(spaced(-486,-472,5),1.75,x=>BRIDGE*(x+486)/14-.3,.3),steps:true,cause:'Trappan vann.'},{...across(spaced(-409,-399,5),1.75,x=>BRIDGE*(-399-x)/10-.3,.3),steps:true,cause:'Trappan vann.'}];
// The bridge in the north: a hall of glass over the tracks, with a covered stair down to each platform and a lift beside it, and an open part that goes on over the street to a stair in the west.
// For the bird each of them is one solid piece from its floor to its roof. inside: how high over its underside they walk in there.
const hallZ=x=>mix(415.45,414.45,(x+480.2)/53),lundHall={...bandOf(spaced(-480.2,-427.2,7.6),x=>hallZ(x)-3.75,x=>hallZ(x)+3.75,BRIDGE-.42),lift:0,thick:4.62,inside:.42,across:true,cause:'Glasbron vann.'};
const lundOpen={...bandOf([-496,-491,-485.5,-480.2],()=>411.6,x=>mix(422.4,419.1,(x+496)/15.8),BRIDGE-.42),lift:0,thick:.42,across:true,cause:'Gångbron vann.'};
const lundCovered=[[[392.6,-428.95],[398.9,-429.1],[404.5,-431.35],[411,-431.6]],[[392.6,-445.4],[396.4,-445.4],[404,-447.8],[411,-447.7]],[[392.6,-461.8],[396.9,-461.75],[404.4,-463.5],[411,-463.3]],[[392.6,-476.8],[397.5,-476.6],[404.4,-474.4],[411,-474.3]]].map(C=>({...bandOf(spaced(393.2,411.5,4,394,396.5,398.9,404.4,407.7),z=>between2(C,z)-1.15,z=>between2(C,z)+1.15,z=>mix(DECKUP,BRIDGE,clamp((z-394)/13.7,0,1))-.3),lift:0,thick:3.05,inside:.3,cause:'Trappan vann.'}));
const lundLifts=[[404.4,407.8,-430.15,-428.4],[404,407.4,-446.6,-444.5],[404.4,407.8,-462.3,-460.3],[404.4,407.9,-477.7,-475.6]].map(([z0,z1,a,b])=>({...bandOf([z0,z1],()=>a,()=>b,0),lift:0,thick:9.3,cause:'Hissen vann.'}));
const lundWest={...bandOf([-508.9,-505.9,-502.9,-496],x=>between2([[-508.9,427],[-502.9,419.7],[-496,419]],x),x=>between2([[-508.9,430.6],[-502.9,422.5],[-496,421.6]],x),x=>between2([[-508.9,0],[-502.9,3.33],[-496,BRIDGE]],x)-.3),lift:0,thick:.3,steps:true,across:true,cause:'Trappan vann.'};
const lundSlabs=[...lundRoofs,oldRoof,lundBridge,...lundStairs,lundHall,lundOpen,lundWest,...lundCovered,...lundLifts],lundFloors=[...lundStairs,lundWest,...lundCovered,lundBridge,lundHall,lundOpen],inStation=(x,z,r=0)=>x>(z>405?-511:-492)-r&&x<-384+r&&z>-16-r&&z<446+r; // (outside this nothing of it has to be asked)
function deckHigh(x,z){if(!inStation(x,z))return 0;for(const D of lundDecks)if(z>D.lo&&z<D.hi){const q=onStrip(D,z);if(x>=q.a&&x<=q.b)return q.y;}return 0;}
// The underside and the top of a slab over x,z, or null where it is not (r metres outside it still counts).
const slabAt={under:0,top:0,a:0,b:0};
function onSlab(S,x,z,r=0){const l=S.across?x:z,w=S.across?z:x;if(l<S.lo-r||l>S.hi+r)return null;const q=onStrip(S,l);if(w<q.a-r||w>q.b+r)return null;const half=(q.b-q.a)/2;slabAt.a=q.a;slabAt.b=q.b;slabAt.under=q.y+S.lift*Math.min(1,Math.abs(w-q.a-half)/half);slabAt.top=slabAt.under+S.thick;return slabAt;}
function walkHigh(x,z){let y=deckHigh(x,z);if(inStation(x,z))for(const S of lundFloors){const q=onSlab(S,x,z,.4);if(q)y=Math.max(y,S.inside?q.under+S.inside:q.top);}return y;} // for those who take the bridge
// ---- What the bird and the drops meet here.
{const old=groundAt;groundAt=(x,z,y=1e9)=>{const g=old(x,z,y);if(g||!inStation(x,z))return g;const d=deckHigh(x,z);return y>d-.3?d:0;};}
{const old=solid;solid=(x,y,z,r=0)=>{if(y<10&&inStation(x,z,1.2)){if(y<.6+r){const d=deckHigh(x,z);if(d&&y<=d+r)return true;}for(const S of lundSlabs){const q=onSlab(S,x,z,r);if(q&&y<=q.top+r&&y>=q.under-r)return true;}}return old(x,y,z,r);};}
{const old=groundContact;groundContact=(b,radius)=>{if(b.y<1+radius&&inStation(b.x,b.z)){const d=deckHigh(b.x,b.z);if(d&&b.y-d<=radius)return {n:[0,1,0],depth:radius+d-b.y,ground:true};}return old(b,radius);};}
{const old=wallContact;wallContact=(b,radius)=>{if(b.y<10.5&&inStation(b.x,b.z,2))for(const S of lundSlabs){const q=onSlab(S,b.x,b.z,radius);if(!q||b.y>q.top+radius||b.y<q.under-radius)continue;
  const l=S.across?b.x:b.z,w=S.across?b.z:b.x,D=[q.top+radius-b.y,b.y-q.under+radius,w-q.a+radius,q.b+radius-w,l-S.lo+radius,S.hi+radius-l],depth=Math.min(...D),k=D.indexOf(depth),to=(u,v)=>S.across?[v,0,u]:[u,0,v];
  return {n:k===0?[0,1,0]:k===1?[0,-1,0]:k===2?to(-1,0):k===3?to(1,0):k===4?to(0,-1):to(0,1),depth,cause:S.cause,roof:k===1};}
  return old(b,radius);};}
{const old=supportAt;supportAt=(x,z)=>{let h=old(x,z);if(inStation(x,z))for(const S of lundSlabs){const q=onSlab(S,x,z);if(q&&q.top<bird.y+1)h=Math.max(h,q.top);}return h;};}
{const old=groundUnder;groundUnder=(b,ahead)=>{let top=old(b,ahead);if(!inStation(b.x,b.z,40))return top;const s=Math.sin(b.angle),c=Math.cos(b.angle);
  for(let k=0;k<4;k++){const x=b.x+s*ahead*k/3,z=b.z+c*ahead*k/3;if(inStation(x,z))for(const S of lundSlabs){const q=onSlab(S,x,z);if(q&&q.top<b.y-.3)top=Math.max(top,q.top);}}return top;};}
const lundOutside=lundDecks.slice(0,4).flatMap((D,n)=>[['lamp',318],['bench',330],['sign',342],['lamp',354],['bench',366],['lamp',384],['lamp',427]].map(([kind,z])=>{const q=onStrip(D,z+n*2),c=(q.a+q.b)/2;return {kind,z:z+n*2,x:kind==='sign'?c-.3:Math.max(c-1,q.a+.4)};})); // what stands on the platforms north of the roofs
// The posts, benches, signs and railings go among the small things of their squares.
Object.assign(thingKinds,{pillar:[1.2,'Perrongtaket vann.'],sign:[1.35,'Skylten vann.'],railing:[1.35,'Räcket vann.']});
const stationThings=new Map();
function stand(kind,x,z,yaw,w,d,y0,y1){
 const [soft,cause]=thingKinds[kind],far=Math.hypot(w,d),r=far+1.3,o={kind,x,z,s:Math.sin(yaw),c:Math.cos(yaw),w,d,y0,y1,sag:0,soft,cause,cloth:false,far};
 for(let i=Math.floor((x-r)/tile);i<=Math.floor((x+r)/tile);i++)for(let j=Math.floor((z-r)/tile);j<=Math.floor((z+r)/tile);j++){const key=i+','+j,l=stationThings.get(key);if(l)l.push(o);else stationThings.set(key,[o]);}
}
{const old=thingsIn;thingsIn=b=>{const q=old(b);if(!q.station){q.station=true;const l=stationThings.get(b.i+','+b.j);if(l){q.street.push(...l);q.street.top=Math.max(q.street.top,...l.map(o=>o.y1));}}return q;};}
// ---- How it is drawn: by a program of its own, for the trains and the station alike. What a corner is made of comes in the same place as for other models (MADE in places.js), and its colour is often
// not a colour but a place: how far it is to the edge of the platform, where in the picture with the signs it is, or where a coach has its doors.
const RAIL={PAINT:1,GLOSS:2,DECK:3,SIDE:4,LID:5,UNDER:6,PICT:7,CLOCK:8,GLASS:9,STEPS:10,PURPLE:20,GREY:21,NOSE:22,BLUNT:23,DARK:24,RUBBER:25,GLOW:26};
const lundSign={duva:[0,0,1,.148],sund:[0,.148,1,.296],lund:[0,.3,.5,.425],tavla:[.502,.3,1,.627],flax:[0,.43,.25,.68]}; // where in the picture each of them is
function signSheet(N){
 const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),face='system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';g.scale(N/512,N/512);g.fillStyle='#000';g.fillRect(0,0,512,512);g.textBaseline='middle';
 const say=(text,x,y,size,color,weight=800,most=1e9)=>{g.font=weight+' '+size+'px '+face;g.fillStyle=color;const w=g.measureText(text).width,k=Math.min(1,most/w);g.save();g.translate(x,y);g.scale(k,1);g.fillText(text,0,0);g.restore();return w*k;};
 g.textAlign='center';for(const [text,y] of [['DUVATÅGEN',39],['DUVSUNDSTÅG',115]]){g.font='900 66px '+face;const w=g.measureText(text).width;g.save();g.translate(256,y);g.scale(496/w,1);g.fillStyle='#fff';g.fillText(text,0,3);g.restore();}
 g.fillStyle='#0a4fa0';g.fillRect(0,153,256,65);g.strokeStyle='#fff';g.lineWidth=2.5;g.strokeRect(4,157,248,57);say('Lund C',128,187,46,'#fff',700);
 g.fillStyle='#0b0d10';g.fillRect(256,152,256,170);g.fillStyle='#0a4fa0';g.fillRect(256,152,256,30);g.textAlign='left';say('Avgångar',266,168,20,'#fff',700);g.textAlign='right';say('Spår',503,168,17,'#fff',600);
 [['Malmö','snart','2'],['Köpenhamn','strax','1'],['Höör','sen','3']].forEach(([to,when,n],k)=>{const y=201+k*29;g.textAlign='left';say(to,266,y,22,'#ffd23e',600,130);say(when,404,y,19,k===2?'#ff8d5a':'#ffd23e',500);g.textAlign='right';say(n,500,y,22,'#fff',700);});
 g.fillStyle='#ffd23e';g.fillRect(256,283,256,39);g.textAlign='center';say('Orsak: duvor på spåret',384,303,20,'#14161a',700,240);
 g.save();g.translate(64,284);g.scale(1.15,1.15);g.fillStyle='#fff';g.beginPath();g.moveTo(-50,8);g.quadraticCurveTo(-30,-4,-14,-2);g.quadraticCurveTo(-26,-34,-46,-46);g.quadraticCurveTo(-6,-44,12,-14);g.quadraticCurveTo(22,-30,37,-26);g.quadraticCurveTo(44,-24,45,-17);g.lineTo(56,-13);g.lineTo(45,-10);g.quadraticCurveTo(40,16,14,24);g.quadraticCurveTo(-14,30,-28,18);g.quadraticCurveTo(-38,20,-50,8);g.fill();g.fillStyle='#000';g.beginPath();g.arc(37,-18,3,0,7);g.fill();g.restore(); // a pigeon in flight
 return g.getImageData(0,0,N,N).data;
}
const lundRail=(()=>{
 const {PAINT,GLOSS,DECK,SIDE,LID,UNDER,PICT,CLOCK,GLASS,STEPS,PURPLE,GREY,NOSE,BLUNT,DARK,RUBBER,GLOW}=RAIL;
 const FS_=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`flat in vec4 vHow;uniform sampler2D uSkylt; // vHow: for a coach how far open its doors are, right and left, and its lamps: 1 white, 0 red. For the station the hands of the clock
float cut1(float x,float a,float b,float w){return cover(x,a,b,w);}
void main(){
 vec3 v=uEye-vW,g=normalize(vN),fw=fwidth(vL)+1e-4;float far=length(v);v/=far;
 int k=int(vS.x+.5);vec3 n=dot(g,v)<0.?-g:g,c=vC.rgb,em=vec3(0.);float open=skyShare(vW,n),rough=.8,glass=0.,metal=0.,dusk=smoothstep(.4,1.,uGlow),y=vL.y,z=vL.z,fy=fw.y,fz=fw.z,sx=vL.x>0.?1.:-1.;
 // The place in the picture with the signs has to be known before anything is decided.
 vec2 uv=vC.xy;bool coach=k==${PURPLE}||k==${GREY},nose=k==${NOSE};if(coach){uv=vec2(.5+(z-.5*(vC.x+vC.y))*sx/5.2,(1.72-y)/.77);uv=clamp(uv,0.,1.);uv.y=mix(.004,.144,uv.y)+(k==${PURPLE}?0.:.148);}
 else if(nose){uv=clamp(vec2(.5-vL.x/1.25,(1.79-y)/1.25+.12),0.,1.);uv=mix(vec2(.004,.434),vec2(.246,.676),uv);}
 vec3 pict=texture(uSkylt,uv).rgb;
 if(coach){
  bool lila=k==${PURPLE};float q=sx>0.?vHow.x:vHow.y,lid=smoothstep(3.36,3.5,y),low=1.-lid;
  float d=min(abs(z-vC.x),abs(z-vC.y)),gap=q*.66,leaf=cut1(d,gap,gap+.7,fz)*cut1(y,.66,3.02,fy),hole=cut1(d,-1.,gap,fz)*cut1(y,.66,3.,fy)*step(.01,q);
  c=lila?vec3(.066,.014,.17):vec3(.3,.32,.34);
  float text=smoothstep(.35,.65,pict.r)*step(1.,y)*step(y,1.71)*step(abs(z-.5*(vC.x+vC.y)),2.6);c=mix(c,lila?vec3(.8):vec3(.02,.035,.12),text);
  if(lila)c=mix(c,vec3(.55,.5,.56),cut1(y,.8,.88,fy));else c=mix(c,vec3(.02,.05,.16),cut1(y,.8,1.,fy)*(1.-text)*.9);
  float win=cut1(y,1.84,2.86,fy)*cut1(z,-8.9,vC.z,fz),pane=win*cut1(y,1.91,2.79,fy)*(1.-band((z+8.9)/1.63,.05,fz/1.63));
  c=mix(c,vec3(.007),win);
  c=mix(c,vec3(.012),cut1(y,-1.,.6,fy));                                                                                    // the skirt, and the dark under it
  // The doors: two leaves that slide out over the side.
  float inleaf=d-gap,lw=cut1(inleaf,.15,.56,fz)*cut1(y,1.62,2.84,fy);
  c=mix(c,vec3(.005),cut1(d,-1.,gap+.75,fz)*cut1(y,.62,3.07,fy)*(1.-leaf));c=mix(c,lila?vec3(.62,.57,.66):vec3(.66,.67,.66),leaf);c*=1.-.8*leaf*cut1(inleaf,-1.,.02+fz*.4,fz);c=mix(c,vec3(.008),leaf*lw);pane=mix(pane,lw,leaf)*(1.-hole);
  c=mix(c,vec3(.03,.026,.022),hole);em+=vec3(1.,.72,.42)*hole*(.03+.13*smoothstep(3.3,1.,y)*smoothstep(.6,.9,y))*(1.-.6*cut1(d,-1.,.02,fz))*(1.-.5*cut1(y,1.6,1.66,fy));
  float seat=(z+8.9)/.815,who=h21(vec2(floor(seat),float(k))),head=0.,room=(.012+.2*dusk)*(.35+.65*smoothstep(1.85,2.8,y));            // the light inside, and who sits by the window
#if LEVEL<2
  if(fz<.12){vec2 h=vec2((fract(seat)-.5)*.815+.12*(who-.5),y-2.06-.1*who);head=step(.45,who)*max(1.-smoothstep(.11,.11+2.*fz,length(h)),1.-smoothstep(1.,1.+8.*fz,length(vec2(h.x/.24,(h.y+.24)/.15))));}
#endif
  em+=vec3(1.,.7,.36)*pane*low*room*(1.-.85*head);
  glass=pane*low;rough=mix(.3,.05,glass);
  vec3 top=mix(lila?vec3(.052,.012,.132):vec3(.1,.106,.115),vec3(.13,.13,.135),cut1(abs(vL.x),-1.,.62,fw.x))*(1.-.35*band(z/1.86+.5,.03,fz/1.86));
#if LEVEL==0
  top*=.75+.5*vnoise(vL.xz*vec2(3.,.9));c*=1.-.25*low*(1.-glass)*(1.-leaf)*(1.-text)*band(z/3.1,.008,fz/3.1);
#endif
  c=mix(c,top,lid);rough=mix(rough,.68,lid);c=mix(c,vec3(.09,.075,.06),.3*(1.-smoothstep(.55,1.5,y))*(1.-hole));open*=.45+.55*smoothstep(.3,1.7,y);
 }else if(nose||k==${BLUNT}){ // the ends with the driver in them
  float on=vHow.z,x=nose?vC.x*1.62:vL.x,ax=abs(x),fx=fwidth(x)+1e-4,lamp,white=smoothstep(.7,.9,on),red=1.-smoothstep(.1,.3,on);
  if(nose){
   c=vec3(.066,.014,.17);c=mix(c,vec3(.55,.5,.56),cut1(y,.8,.88,fy));vec2 e=abs(vec2(x,y-2.55))-vec2(1.2,.8)+.45;float s=length(max(e,0.))+min(max(e.x,e.y),0.)-.45,fs=max(fx,fy);
   glass=clamp(.5-(s+.07)/fs,0.,1.);c=mix(c,vec3(.004),clamp(.5-s/fs,0.,1.));em+=vec3(1.,.42,.03)*cut1(ax,-1.,.62,fx)*cut1(y,3.,3.17,fy)*(.35+.6*dusk)*band(vL.x*8.,.66,fw.x*8.)*step(.3,h21(vec2(floor(vL.x*8.),3.)));
   float bird=smoothstep(.35,.65,pict.r)*step(abs(vL.x),.55)*step(y,1.73)*step(1.,y);c=mix(c,vec3(.8),bird*(1.-glass)*step(0.,s));
   lamp=cut1(ax,.86,1.16,fx)*cut1(y,1.2,1.36,fy);c=mix(c,vec3(.006),cut1(ax,.78,1.24,fx)*cut1(y,1.12,1.44,fy));c=mix(c,vec3(.012),cut1(y,-1.,.62,fy));
   float roof1=smoothstep(3.5,3.62,y);c=mix(c,mix(vec3(.052,.012,.132),vec3(.13,.13,.135),cut1(abs(vL.x),-1.,.62,fw.x)),roof1);
  }else{
   c=vec3(.3,.315,.33);glass=(cut1(ax,-1.,.36,fx)+cut1(ax,.44,1.1,fx))*cut1(y,2.,3.,fy);c=mix(c,vec3(.006),cut1(ax,-1.,1.16,fx)*cut1(y,1.93,3.07,fy));c*=1.-.6*cut1(ax,.4,.42,fx+.01)*(1.-glass);
   em+=vec3(1.,.42,.03)*cut1(ax,-1.,.3,fx)*cut1(y,2.82,2.96,fy)*(.35+.6*dusk)*band(vL.x*9.,.66,fw.x*9.);
   lamp=cut1(ax,.62,.98,fx)*cut1(y,1.3,1.44,fy);c=mix(c,vec3(.006),cut1(ax,.56,1.04,fx)*cut1(y,1.24,1.5,fy));c=mix(c,vec3(.02,.05,.16),cut1(y,.8,1.,fy));}
  c=mix(c,mix(vec3(.3),vec3(.12,.005,.004),red),lamp);em+=(vec3(1.,.95,.84)*white*(1.5+2.4*dusk)+vec3(1.,.022,.012)*red*(.8+1.2*dusk))*lamp;
  rough=mix(.28,.05,glass);open*=.5+.5*smoothstep(.3,1.5,y);
 }else if(k==${DECK}){ // how far it is to the edge in the west and in the east, and along which of them there are trains
  float d=1e3;if(vC.z<1.5||vC.z>2.5)d=vC.x;if(vC.z>1.5)d=min(d,vC.y);float w=max(fw.x,fz);vec2 p=vec2(vC.x/.7,z/.7),f=vec2(fwidth(vC.x),fz)/.7;p.x+=.5*mod(floor(p.y),2.);
  c=vec3(.33,.315,.29);float fine=1.-smoothstep(.3,1.,max(f.x,f.y));c*=1.+fine*.2*(h21(floor(p))-.5);c*=1.-.4*fine*max(band(p.x,.04,f.x),band(p.y,.04,f.y));c*=.82+.34*vnoise(vec2(vC.x,z)*.5);
  c=mix(c,vec3(.4,.39,.37),cut1(d,-1.,.3,w));c=mix(c,vec3(.78,.78,.75)*(.86+.2*vnoise(vL.xz*3.)),cut1(d,.6,.75,w));
  float tac=cut1(d,.86,1.26,w);c=mix(c,vec3(.46,.44,.4)*(1.-.45*band(z/.09,.5,fz/.09)),tac);open*=1.-.5*vS.y;
 }else if(k==${SIDE}){c=c*(1.-.35*band(z/2.4,.015,(fz+fw.x)/2.4))*(.75+.4*vnoise(vec2(z+vL.x,y*2.)*1.3));if(y<.7)open*=.4+.6*smoothstep(0.,.5,y);if(g.y<-.7)open*=.4;}
 else if(k==${LID}){ // dark sheet with seams, a gutter in the middle and a row of roof lights on either side of it
  float s=z/.62,f=fz/.62,u=abs(vC.x),fu=fwidth(vC.x),pane=vC.y>.5?cut1(u,1.05,2.15,fu)*cut1(abs(fract(z/11.4)-.5)*11.4,-1.,3.1,fz):0.;c=vec3(.085,.098,.104);if(vC.z>.5){c=vec3(.16,.215,.26);s=(vC.z>1.5?vL.x:z)/.62;f=(vC.z>1.5?fw.x:fz)/.62;}c*=1.-.45*band(s,.09,f);c=mix(c,c*1.35,band(s+.9,.06,f));c*=.72+.5*vnoise(vec2(vC.x,z*.35)*.9);
  c=mix(c,vec3(.075,.072,.05),.45*smoothstep(.55,.85,vnoise(vL.xz*.45+9.)));if(vC.y>.5)c=mix(c,vec3(.03),cut1(u,-1.,.22,fu));rough=.5;
  c=mix(c,vec3(.2,.21,.21),pane);pane*=1.-band((z+.5)/1.03,.07,fz/1.03);c=mix(c,vec3(.05,.075,.08),pane);em+=vec3(1.,.8,.5)*pane*dusk*.35;glass=pane;rough=mix(.86,.12,pane);}
 else if(k==${UNDER}){ // boards, and two rows of lamps
  float u=vC.x,f=fwidth(u);c=vec3(.42,.27,.15)*(.8+.4*h21(vec2(floor(u/.16),3.)));c*=1.-.5*band(u/.16,.09,f/.16);float lamp=cut1(abs(abs(u)-vC.y),-1.,.07,f)*band(z/5.7,.32,fz/5.7);c=mix(c,vec3(.6),lamp);em=vec3(1.,.93,.78)*lamp*(.85+1.6*dusk);open*=.5;
  em+=c*(.05+.25*dusk);}
 else if(k==${PICT}){c=pict*pict*.8;em=pict*pict*vC.z*(.25+.8*dusk);rough=.35;}
 else if(k==${CLOCK}){
  float r=length(vC.xy),w=fwidth(r);if(r>1.)discard;float a=atan(vC.x,vC.y)/6.2832,m=abs(fract(a*12.+.5)-.5)/12.*6.2832*r,mark=cut1(m,-1.,.035,w)*cut1(r,.68,.84,w);
  vec2 h=vec2(sin(vHow.x),cos(vHow.x)),t=vec2(sin(vHow.y),cos(vHow.y));float hour=cut1(abs(dot(vC.xy,vec2(h.y,-h.x))),-1.,.055,w)*cut1(dot(vC.xy,h),-.12,.48,w),minute=cut1(abs(dot(vC.xy,vec2(t.y,-t.x))),-1.,.038,w)*cut1(dot(vC.xy,t),-.14,.76,w);
  c=mix(vec3(.75),vec3(.012),max(max(mark,max(hour,minute)),cut1(r,.9,2.,w)));em=c*(.12+.7*dusk);rough=.3;}
 else if(k==${GLASS}){ // vC: where it stands, whether there is light behind it, and whether it is a dome in the roof
  float h=y-vC.x,dark=max(max(cut1(h,-1.,.05,fy),vC.y*step(vC.z,.5)*band(h/1.9+.5,.03,fy/1.9)),band((vL.x+z)/1.6,.035,(fw.x+fz)/1.6))*step(vC.z,.5);glass=1.;c=mix(mix(vec3(.13,.17,.18),vec3(.03,.056,.068)*(.8+.5*step(.5,fract(sin(floor((vL.x+z)/1.6+.5)*12.9)*43.7))),vC.y),vec3(.4,.45,.47),vC.z);c=mix(c,vec3(.05,.058,.062),dark);rough=mix(.12,.5,dark);float lit=vC.z>.5?.5:.1+.9*smoothstep(.4,3.7,h)*smoothstep(.4,3.7,h);em+=vec3(1.,.7,.36)*vC.y*(.01+.2*dusk)*lit*(.75+.5*h21(vec2(floor((vL.x+z)/1.6+.5),2.)))*(1.-dark);}
 else if(k==${GLOW}){c=vec3(.6);em=vec3(1.,.93,.78)*(.6+1.8*dusk);}
 else if(k==${STEPS}){float s=vC.x/.34,f=fwidth(vC.x)/.34;c=vec3(.31,.3,.28)*(.85+.3*vnoise(vL.xz));c*=1.-.62*band(s,.3,f);c=mix(c,vec3(.6),.5*band(s-.3,.1,f));}
 else if(k==${GLOSS})rough=.35;
 else if(k==${DARK}){rough=.6;open*=.35;}
 else if(k==${RUBBER})rough=.5;
#if LEVEL==0
 c=surf(c,n,vW,v,rough,metal,open)+em;
#else
 float e=1.-max(dot(n,v),0.),e2=e*e;c=(rough<.6?surf(c,n,vW,v,max(rough,.16),metal,open)+uSkyCol*glass*(.05+.45*e2*e)*smoothstep(-.1,.5,reflect(-v,n).y):litBy(c,n,vW,0.,60.,open))+em;
#endif
 o=vec4(tone(fogged(c,vW)),1.);
}`;
 // ---- The coaches: the outline of one as [half as wide, how high], pulled along it.
 const outline=[[[1.22,.4],[1.4,.56],[1.45,.85],[1.46,1.85],[1.45,2.5],[1.4,2.95],[1.3,3.36],[1.08,3.68],[.68,3.92],[0,trainTop]],[[1.3,.4],[1.43,.52],[1.46,.85],[1.46,2],[1.46,2.95],[1.42,3.3],[1.26,3.62],[.95,3.84],[.5,3.95],[0,3.98]]].map(P=>P.map(([x,y],k)=>{
  if(k===P.length-1)return [x,y,0,1];const a=P[Math.max(0,k-1)],b=P[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [x,y,(b[1]-a[1])/l,(a[0]-b[0])/l];}));
 const smooth=(m,q)=>{for(const k of [0,1,2,0,2,3])m.v(q[k][0],q[k][1],q[k][2]);};
 function coachOf(look,cab){
  const m=new Mesh(),P=outline[look],doors=cab?[2.9,-5.3]:[4.7,-4.7],end=cab?look?8.2:7.1:COACH,col=[...doors,cab?look?7.7:6.6:8.9],Z=[-COACH,-COACH/2,0,end/2,end],dark=[.02,.02,.021];
  m.as(look?GREY:PURPLE);for(let i=1;i<Z.length;i++)for(const s of [-1,1])for(let k=1;k<P.length;k++){const at=(p,z)=>[[s*p[0],p[1],z],[s*p[2],p[3],0],col];smooth(m,[at(P[k-1],Z[i-1]),at(P[k-1],Z[i]),at(P[k],Z[i]),at(P[k],Z[i-1])]);}
  const lid=(z,kind,n,shrink=1)=>{m.as(kind);const L=[...P.map(p=>[p[0]*shrink,p[1]]),...P.slice(0,-1).reverse().map(p=>[-p[0]*shrink,p[1]])];for(let k=1;k<L.length-1;k++)for(const q of [L[0],L[k],L[k+1]])m.v([q[0],q[1],z],[0,0,n],dark);};
  lid(-COACH,DARK,-1);if(!cab)lid(COACH,DARK,1);
  const joint=(z0,z1)=>{m.as(RUBBER);m.box(-1.12,.8,z0,1.12,3.55,z1,[.018,.018,.02]);};joint(-COACH-.2,-COACH);if(!cab)joint(COACH,COACH+.2);
  if(cab&&!look){ // a rounded nose, deepest down by the buffers, with its window leaning back
   const deep=y=>y<1?1.75+.35*(y-.4):mix(1.96,0,((y-1)/(trainTop-1))**1.7),N=12,at=(i,k)=>{const a=(i/N-.5)*Math.PI,p=P[k],s=Math.sin(a),c=Math.abs(Math.cos(a));return [p[0]*Math.sign(s)*Math.abs(s)**.6,p[1],end+deep(p[1])*c**.62];};
   const nor=(i,k)=>{if(i<1||i>=N)return [Math.sign(i-N/2)*P[k][2],P[k][3],0];const a=at(i-1,k),b=at(i+1,k),e=at(i,Math.max(0,k-1)),f=at(i,Math.min(P.length-1,k+1)),u=b.map((v,q)=>v-a[q]),w=f.map((v,q)=>v-e[q]),r=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...r)||1;return k===P.length-1?[0,1,.15]:r.map(v=>v/l);};
   m.as(NOSE);for(let i=0;i<N;i++)for(let k=1;k<P.length;k++){const q=(a,b)=>[at(a,b),nor(a,b),[a/N*2-1,0,0]];smooth(m,[q(i,k-1),q(i+1,k-1),q(i+1,k),q(i,k)]);}
   m.as(DARK).box(-.22,.55,end+1.4,.22,.85,COACH+.12,dark);
  }else if(cab){ // flat, with a thick frame of rubber round it
   const L=[...P,...P.slice(0,-1).reverse().map(p=>[-p[0],p[1],-p[2],p[3]])],mid=2.15,ring=[[end,1,1,0],[8.75,1.012,1,.2],[9.12,.985,.75,.7],[9.27,.92,.2,1],[9.24,.84,-.3,1],[9.02,.78,-1,.3]];
   const at=(r,k)=>{const p=L[k%L.length],[z,s,out,f]=ring[r],l=Math.hypot(out,f);return [[p[0]*s,mid+(p[1]-mid)*s,z],[p[2]*out/l,p[3]*out/l,f/l],[.017,.017,.019]];};
   m.as(RUBBER);for(let r=1;r<ring.length;r++)for(let k=0;k<L.length;k++)smooth(m,[at(r-1,k),at(r,k),at(r,k+1),at(r-1,k+1)]);
   m.as(BLUNT);const e=L.map(p=>[p[0]*.8,mid+(p[1]-mid)*.8]);for(let k=1;k<e.length-1;k++)for(const q of [e[0],e[k],e[k+1]])m.v([q[0],q[1],9.03],[0,0,1],[0,0,0]);
  }
  // Below: the bogies with their wheels, which stand on the rails at .16, and boxes in between. On the roof: what cools it.
  m.as(DARK);m.box(-1.2,.32,-3.9,1.2,.66,3.7,dark);
  for(const b of [-BOGIE,BOGIE]){m.box(-1.02,.4,b-1.7,1.02,.8,b+1.7,dark);for(const w of [-1.15,1.15])for(const s of [-1,1])for(let k=0;k<8;k++){const p=a=>[s*.86,.58+.42*Math.sin(a*tau/8),b+w+.42*Math.cos(a*tau/8)];m.tri([s*.86,.58,b+w],p(k),p(k+1),[.09,.085,.08]);}}
  m.as(PAINT);const top=look?3.93:3.95,pale=[.13,.133,.14];for(const [z,l] of cab?[[-5.6,1.5],[-.6,1.9]]:[[-4.7,1.7],[4.7,1.7]])m.box(-.72,top-.16,z-l,.72,top+.2,z+l,pale,0,0,0,.9);
  return m.build();
 }
 const arm=(()=>{const m=new Mesh(),a=[.03,.03,.032],b=[.12,.05,.035];m.as(PAINT);m.box(-.55,3.85,-1,.55,4.06,.95,a);for(const s of [-1,1])m.beam([s*.42,4.05,.8],[0,4.5,-.75],.03,a);m.beam([0,4.5,-.75],[0,4.88,.3],.03,b);for(const z of [.18,.42])m.beam([-.8,4.9,z],[.8,4.9,z],.028,a);m.beam([0,4.88,.18],[0,4.88,.42],.03,a);return m.build();})(); // what reaches up to the wire at 4.93, on the second coach
 const cars=[0,1].map(look=>[coachOf(look,true),coachOf(look,false)]),flat=[...cars.flat(),arm];
 // ---- The station, all in one piece.
 const still=(()=>{
  const m=new Mesh(),white=[.55,.55,.53],steel=[.035,.045,.05],wood=[.3,.16,.075],stone=[.3,.29,.27];
  const roofed=(D,z)=>lundRoofs.some(R=>R.wings&&z>=R.lo-1&&z<=R.hi+1&&Math.abs(onStrip(R,z).a-onStrip(D,z).a)<2)?1:0;
  // A board that hangs or stands at x,z and is read from the side that yaw points to.
  const board=(kind,x,z,yaw,w,y0,y1,r,glow)=>{const X=Math.cos(yaw),Z=-Math.sin(yaw),P=(u,v)=>[x-X*(u-.5)*w,y1+(y0-y1)*v,z-Z*(u-.5)*w],n=[Math.sin(yaw),0,Math.cos(yaw)];m.as(kind);
   smooth(m,[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[P(u,v),n,[mix(r[0],r[2],u),mix(r[1],r[3],v),glow]]));};
  for(const D of lundDecks){
   const n=D.zs.length;for(let k=1;k<n;k++){const [z0,z1,a0,a1,b0,b1,y0,y1]=[D.zs[k-1],D.zs[k],D.a[k-1],D.a[k],D.b[k-1],D.b[k],D.y[k-1],D.y[k]],up=[0,1,0],q=(x,y,z,w,e,r)=>{m.as(DECK,r+.001);m.v([x,y,z],up,[w,e,D.served]);},r0=roofed(D,z0),r1=roofed(D,z1);
    for(const [x,y,z,w,e,r] of [[a0,y0,z0,0,b0-a0,r0],[b0,y0,z0,b0-a0,0,r0],[b1,y1,z1,b1-a1,0,r1],[a0,y0,z0,0,b0-a0,r0],[b1,y1,z1,b1-a1,0,r1],[a1,y1,z1,0,b1-a1,r1]])q(x,y,z,w,e,r);
    m.as(SIDE);m.quad([a1,-.35,z1],[a0,-.35,z0],[a0,y0,z0],[a1,y1,z1],stone);m.quad([b0,-.35,z0],[b1,-.35,z1],[b1,y1,z1],[b0,y0,z0],stone);}
   for(const k of [0,n-1])if(D.y[k]>.1)m.as(SIDE).quad([D.a[k],-.35,D.zs[k]],[D.b[k],-.35,D.zs[k]],[D.b[k],D.y[k],D.zs[k]],[D.a[k],D.y[k],D.zs[k]],stone);
  }
  const slab=(S,over,under,edge)=>{ // s: how far along, for the steps
   const P=(l,w,y)=>S.across?[w[0],y,w[1]]:[w[1],y,w[0]];let run=0;
   const pt=(k,w,y)=>S.across?[S.zs[k],y,w]:[w,y,S.zs[k]];
   for(let k=1;k<S.zs.length;k++){
    const half=[k-1,k].map(i=>(S.b[i]-S.a[i])/2),mid=[k-1,k].map(i=>(S.a[i]+S.b[i])/2),far=run+Math.hypot(S.zs[k]-S.zs[k-1],S.y[k]-S.y[k-1]),sides=S.lift?[[-1,0],[0,1]]:[[-1,1]];
    for(const [u,v] of sides)for(const [kind,add] of [[over,S.thick],[under,0]]){m.as(kind);const c=(i,w)=>{const p=pt(k-1+i,mid[i]+w*half[i],S.y[k-1+i]+S.lift*Math.abs(w)+add);return [p,kind===STEPS?[i?far:run,0,0]:kind===UNDER?[w*half[i],half[i]*.55,0]:kind===LID?[w*half[i],S.wings?1:0,S.blue?S.across?2:1:0]:stone];},q=[c(0,u),c(0,v),c(1,v),c(1,u)];
     const [p0,p1,p2]=q.map(e=>e[0]),e=p1.map((x,n)=>x-p0[n]),f=p2.map((x,n)=>x-p0[n]),N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...N)*Math.sign(N[1])*(add?1:-1);smooth(m,q.map(e=>[e[0],N.map(x=>x/l),e[1]]));}
    m.as(PAINT);for(const s of [-1,1])m.quad(...[[0,0],[1,0],[1,1],[0,1]].map(([i,t])=>pt(k-1+i,mid[i]+s*half[i],S.y[k-1+i]+S.lift+t*S.thick)),edge);
    run=far;}
   for(const k of [0,S.zs.length-1])for(const [u,v] of S.lift?[[-1,0],[0,1]]:[[-1,1]]){const h=(S.b[k]-S.a[k])/2,c=(S.a[k]+S.b[k])/2,q=(w,t)=>pt(k,c+w*h,S.y[k]+S.lift*Math.abs(w)+t);m.as(PAINT).quad(q(u,0),q(v,0),q(v,S.thick),q(u,S.thick),edge);}
  };
  // A railing of glass from a to b, [x,y,z] at its foot.
  const rail=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.ceil(l/6)),yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),at=t=>a.map((v,k)=>v+(b[k]-v)*t);
   for(let k=0;k<n;k++){const p=at(k/n),q=at((k+1)/n),up=(o,h)=>[o[0],o[1]+h,o[2]];m.as(GLASS);const N=[Math.cos(yaw),0,-Math.sin(yaw)];smooth(m,[[p,0],[q,0],[q,1.02],[p,1.02]].map(([o,h])=>[up(o,h),N,[o[1],0,0]]));m.as(GLOSS).beam(up(p,1.06),up(q,1.06),.035,[.3,.31,.32]);
    stand('railing',(p[0]+q[0])/2,(p[2]+q[2])/2,yaw,.05,l/n/2,Math.min(p[1],q[1]),Math.max(p[1],q[1])+1.1);}};
  for(const S of lundRoofs){
   slab(S,LID,S.wings?UNDER:PAINT,white);const n=Math.max(2,Math.round((S.hi-S.lo-7)/11.5));
   for(let k=0;k<=n;k++){
    const z=S.lo+3.5+(S.hi-S.lo-7)*k/n,q={...onStrip(S,z)},c=(q.a+q.b)/2,x=S.wings?c:S.posts<0?q.a+.3:q.b-.3,foot=deckHigh(x,z),top=q.y+(S.wings?.02:.1),w=(q.b-q.a)/2;
    m.as(GLOSS).box(x-.11,foot-(foot?0:.3),z-.11,x+.11,top,z+.11,steel,0,0,0,.75);stand('pillar',x,z,0,.11,.11,0,top);
    if(S.wings)for(const s of [-1,1])m.beam([x,top-.85,z],[x+s*w*.62,q.y+S.lift*.62-.05,z],.055,steel);
    if(S.wings&&k<n&&k%2===0){const b=z+(S.hi-S.lo-7)/n/2,y=deckHigh(onStrip(S,b).a+3,b);const X=(stripAt.a+stripAt.b)/2;onStrip(S,b);const e=(stripAt.a+stripAt.b)/2;m.as(PAINT); // a bench to sit on from both sides
     m.box(e-.5,y+.4,b-1.1,e+.5,y+.46,b+1.1,wood);m.box(e-.035,y+.46,b-1.1,e+.035,y+.92,b+1.1,wood);m.as(DARK);for(const s of [-.85,.85])m.box(e-.4,y,b+s-.04,e+.4,y+.4,b+s+.04,steel);stand('bench',e,b,0,.5,1.1,y,y+.92);}
   }
   if(!S.wings)continue;
   const hang=(z,w,y0,y1,top)=>{const q=onStrip(S,z),c=(q.a+q.b)/2;m.as(GLOSS);for(const s of [-1,1])m.box(c+s*w*.4-.02,y1,z-.02,c+s*w*.4+.02,q.y+S.lift*.3+.06,z+.02,steel);m.box(c-w/2-.04,y0-.04,z-.05,c+w/2+.04,y1+.04,z+.05,[.02,.022,.026]);stand('sign',c,z,0,w/2+.04,.05,y0-.04,y1+.04);return c;};
   const long=S.hi-S.lo>90,step=(S.hi-S.lo-7)/n,gap=k=>S.lo+3.5+step*(k+.5);
   for(const k of long?[1,n-2]:[1]){const z=gap(k),c=hang(z,2.7,3.2,3.88);for(const s of [0,Math.PI])board(PICT,c,z+(s?-.056:.056),s,2.7,3.2,3.88,lundSign.lund,.5);}
   if(long){const z=gap(5),c=hang(z,2.1,2.75,4.13);for(const s of [0,Math.PI])board(PICT,c,z+(s?-.056:.056),s,2.1,2.75,4.13,lundSign.tavla,1);
    const t=gap(7),e=hang(t,.5,3.1,4);for(const s of [0,Math.PI])board(CLOCK,e,t+(s?-.075:.075),s,1.16,2.98,4.14,[-1,1,1,-1],0);}
  }
  // The bridge, on columns down to the platforms, and the stairs, with a railing wherever nobody walks on or off.
  slab(lundBridge,SIDE,SIDE,[.42,.43,.43]);for(const S of lundStairs)slab(S,STEPS,SIDE,[.42,.43,.43]);
  for(const x of [-470.5,-450.5,-432.6,-416.6]){const z=bridgeZ(x),foot=deckHigh(x,z);for(const s of [-1.25,1.25]){m.as(SIDE).box(x-.2,foot-.3,z+s-.2,x+.2,BRIDGE-.42,z+s+.2,stone);stand('pillar',x,z+s,0,.2,.2,0,BRIDGE-.4);}}
  for(const side of [0,1]){const doors=lundStairs.filter(S=>!S.across&&(side?S.lo>227-6&&S.y[0]>S.y.at(-1):S.y[0]<S.y.at(-1))).map(S=>side?[S.a[0],S.b[0]]:[S.a.at(-1),S.b.at(-1)]).sort((a,b)=>a[0]-b[0]);let x=-472;const to=e=>{if(e-x>.3){const f=v=>[v,BRIDGE,bridgeZ(v)+(side?1.7:-1.7)];rail(f(x),f(e));}};for(const [a,b] of doors){to(a);x=b;}to(-409);}
  for(const S of lundStairs)for(const s of [0,1]){const n=S.zs.length-1,at=k=>{const w=s?S.b[k]-.06:S.a[k]+.06,y=S.y[k]+S.thick;return S.across?[S.zs[k],y,w]:[w,y,S.zs[k]];};rail(at(0),at(n));}
  // The bridge in the north.
  {const roof=[.2,.25,.29],grey=[.42,.43,.43],pane=(a,b,h)=>{const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),N=[Math.cos(yaw),0,-Math.sin(yaw)];m.as(GLASS);smooth(m,[[a,0],[b,0],[b,h],[a,h]].map(([o,t])=>[[o[0],o[1]+t,o[2]],N,[o[1],1,0]]));},
    hole=(a,b,h,out)=>{const q=[[a,0],[b,0],[b,h],[a,h]].map(([o,t])=>[o[0]+out[0]*.04,o[1]+t,o[2]+out[1]*.04]);m.as(DARK).quad(...q,[.03,.026,.022]);}, // a way in
    shell=(S,up,thick,wide)=>({...S,inside:0,steps:false,blue:true,a:S.a.map(v=>v-wide),b:S.b.map(v=>v+wide),y:S.y.map(v=>v+up),thick});
   slab({...lundHall,thick:.42},SIDE,SIDE,grey);slab(shell(lundHall,4.22,.4,.3),LID,SIDE,roof);slab(lundOpen,SIDE,SIDE,grey);slab(lundWest,STEPS,SIDE,grey);
   const H=lundHall,n=H.zs.length-1;for(let k=1;k<=n;k++)for(const l of [H.a,H.b])pane([H.zs[k-1],BRIDGE,l[k-1]],[H.zs[k],BRIDGE,l[k]],3.8);
   for(const k of [0,n])pane([H.zs[k],BRIDGE,H.a[k]],[H.zs[k],BRIDGE,H.b[k]],3.8);hole([-480.2,BRIDGE,414.2],[-480.2,BRIDGE,417.4],2.6,[-1,0]);
   for(const x of [-475.5,-465,-450,-435]){const z=hallZ(x),P=(a,r,y)=>[x+r*Math.sin(a*tau/8),y,z+r*Math.cos(a*tau/8)];for(let k=0;k<8;k++){m.as(PAINT).quad(P(k,1.02,9.8),P(k+1,1.02,9.8),P(k+1,1.02,10),P(k,1.02,10),[.3,.32,.33]);
     for(const [r0,y0,r1,y1] of [[1,10,.72,10.5],[.72,10.5,0,10.72]])m.as(GLASS),smooth(m,[P(k,r0,y0),P(k+1,r0,y0),P(k+1,r1,y1),P(k,r1,y1)].map(p=>{const d=[p[0]-x,p[1]-9.7,p[2]-z],l=Math.hypot(...d);return [p,d.map(v=>v/l),[9,1,1]];}));}}
   for(const x of [-475,-461.2,-447,-432.6])for(const z of [412.6,417]){m.as(SIDE).box(x-.22,.2,z-.22,x+.22,BRIDGE-.42,z+.22,stone);stand('pillar',x,z,0,.22,.22,0,BRIDGE-.4);}
   for(const [x,z] of [[-494.6,412.6],[-494.6,420.6],[-481.8,412.6],[-481.8,418]]){m.as(SIDE).box(x-.22,-.3,z-.22,x+.22,BRIDGE-.42,z+.22,stone);stand('pillar',x,z,0,.22,.22,0,BRIDGE-.4);}
   for(const S of lundCovered){slab({...S,thick:.3},STEPS,SIDE,grey);slab(shell(S,2.85,.2,.16),LID,SIDE,roof);const n=S.zs.length-1,at=(k,l)=>[l[k],S.y[k]+.3,S.zs[k]];for(let k=1;k<=n;k++)for(const l of [S.a,S.b])pane(at(k-1,l),at(k,l),2.55);
    pane(at(0,S.a),at(0,S.b),2.55);const c=(S.a[0]+S.b[0])/2;hole([c-.65,DECKUP,S.lo],[c+.65,DECKUP,S.lo],2.2,[0,-1]);}
   for(const S of lundLifts){const [z0,z1]=S.zs,a=S.a[0],b=S.b[0],y=DECKUP;for(const [p,q] of [[[a,y,z0],[b,y,z0]],[[b,y,z0],[b,y,z1]],[[b,y,z1],[a,y,z1]],[[a,y,z1],[a,y,z0]]])pane(p,q,8.35);m.as(PAINT);for(const x of [a,b])for(const z of [z0,z1])m.box(x-.07,0,z-.07,x+.07,8.9,z+.07,grey);m.box(a-.1,8.9,z0-.1,b+.1,9.3,z1+.1,[.045,.05,.055]);hole([(a+b)/2-.55,y,z0],[(a+b)/2+.55,y,z0],2.15,[0,-1]);}
   const O=lundOpen,W=lundWest,e=O.zs.length-1,y=BRIDGE;for(const [l,s] of [[O.a,.06],[O.b,-.06]])for(let k=1;k<=e;k++)rail([O.zs[k-1],y,l[k-1]+s],[O.zs[k],y,l[k]+s]);rail([-495.94,y,411.7],[-495.94,y,419]);rail([-495.94,y,421.6],[-495.94,y,422.3]);
   for(const [l,s] of [[W.a,.06],[W.b,-.06]])for(let k=1;k<W.zs.length;k++)rail([W.zs[k-1],W.y[k-1]+.3,l[k-1]+s],[W.zs[k],W.y[k]+.3,l[k]+s]);}
  // North of the roofs, under the open sky: benches, lamps and a sign on each platform.
  for(const {x,z,kind} of lundOutside){const y=DECKUP;
   if(kind==='lamp'){m.as(GLOSS).box(x-.06,y-.05,z-.06,x+.06,y+4.5,z+.06,steel,0,0,0,.7);m.box(x-.75,y+4.5,z-.13,x+.75,y+4.6,z+.13,steel);m.as(GLOW).quad([x-.7,y+4.49,z-.1],[x+.7,y+4.49,z-.1],[x+.7,y+4.49,z+.1],[x-.7,y+4.49,z+.1],white);stand('pillar',x,z,0,.07,.07,0,y+4.5);}
   else if(kind==='bench'){m.as(PAINT);m.box(x-.25,y+.4,z-1.1,x+.25,y+.46,z+1.1,wood);m.box(x-.3,y+.4,z-1.1,x-.25,y+.95,z+1.1,wood);m.as(DARK);for(const e of [-.85,.85])m.box(x-.25,y,z+e-.04,x+.2,y+.4,z+e+.04,steel);stand('bench',x,z,0,.3,1.1,y,y+.95);}
   else{m.as(GLOSS);for(const s of [-1.05,1.05])m.box(x+s-.04,y-.05,z-.04,x+s+.04,y+2.95,z+.04,steel);m.box(x-1.15,y+2.3,z-.05,x+1.15,y+2.95,z+.05,[.02,.022,.026]);for(const s of [0,Math.PI])board(PICT,x,z+(s?-.056:.056),s,2.2,y+2.34,y+2.91,lundSign.lund,.5);stand('sign',x,z,0,1.15,.05,y+2.3,y+2.95);}}
  // The side of the old station that faces the tracks: double doors, and the name on signs under the edge of the roof and above it.
  {const face=-1.6378,X=Math.cos(face),Z=-Math.sin(face),nx=Math.sin(face),nz=Math.cos(face),pale=[.62,.57,.46],green=[.022,.06,.045];
   const bar=(kind,[x,z],u,w,out,y0,y1,col)=>{const P=(e,o,y)=>[x-X*(u+e*w/2)+nx*o,y,z-Z*(u+e*w/2)+nz*o];m.as(kind);m.quad(P(-1,out,y0),P(1,out,y0),P(1,out,y1),P(-1,out,y1),col);m.quad(P(-1,-.05,y1),P(-1,out,y1),P(1,out,y1),P(1,-.05,y1),col);for(const e of [-1,1])m.quad(P(e,-.05,y0),P(e,out,y0),P(e,out,y1),P(e,-.05,y1),col);}; // a flat thing on a wall, u metres to the right for whoever looks at it
   for(const u of [-13.8,-2.14,9.52,21.17]){const at=oldAt(u,11.8);bar(PAINT,at,0,2.1,.1,.28,3.42,pale);bar(PAINT,at,0,2.34,.17,3.42,3.6,pale);
    for(const e of [-.42,.42]){bar(GLOSS,at,e,.8,.13,.3,2.62,green);bar(GLASS,at,e,.54,.15,1.25,2.46,[1.27,0,0]);bar(PAINT,at,e,.54,.15,.5,1.08,[.03,.08,.06]);}bar(GLASS,at,0,1.6,.13,2.74,3.3,[2.74,0,0]);
    const step=oldAt(u,12.3);m.as(SIDE).box(step[0]-.45,.25,step[1]-1.05,step[0]+.45,.42,step[1]+1.05,stone);}
   {const at=oldAt(9.52,15.12);bar(PAINT,at,0,3.7,.05,4.26,5.14,[.02,.022,.026]);board(PICT,at[0]+nx*.07,at[1]+nz*.07,face,3.6,4.3,5.1,lundSign.lund,.5);}
   for(const u of [-1.8,24]){const [x,z]=oldAt(u,13.4);m.as(GLOSS);for(const e of [-.8,.8])m.box(x+e-.02,3.3,z-.02,x+e+.02,3.97,z+.02,steel);m.box(x-1.1,2.76,z-.05,x+1.1,3.34,z+.05,[.02,.022,.026]);for(const s of [0,Math.PI])board(PICT,x,z+(s?-.056:.056),s,2.12,2.79,3.31,lundSign.lund,.5);stand('sign',x,z,0,1.1,.05,2.76,3.34);}
   for(let u=-9.7;u<43;u+=5.25){const [x,z]=oldAt(u,14.4);stand('pillar',x,z,0,.09,.09,0,3.95);}
   for(const u of [3.7,15.3]){const [x,z]=oldAt(u,12.45),y=.3;m.as(PAINT);m.box(x-.25,y+.4,z-1.1,x+.25,y+.46,z+1.1,wood);m.box(x+.25,y+.4,z-1.1,x+.3,y+.95,z+1.1,wood);m.as(DARK);for(const e of [-.85,.85])m.box(x-.2,y,z+e-.04,x+.25,y+.4,z+e+.04,steel);stand('bench',x,z,0,.3,1.1,y,y+.95);}}
  // Cut where the ground bends, so that it stands on it everywhere (lund/backar.js), and there it is.
  const D=m.d,own=hills.fit(Array.from({length:D.length/STRIDE},(_,k)=>k),(k,to)=>{to[0]=D[k*STRIDE];to[1]=D[k*STRIDE+2];},(a,b,t)=>{for(let k=0;k<STRIDE;k++)D.push(k===10?D[a*STRIDE+k]:mix(D[a*STRIDE+k],D[b*STRIDE+k],t));return D.length/STRIDE-1;},()=>.03);
  return [false,true].map(north=>{const q=new Mesh();q.d=[];for(let t=0;t<own.length;t+=3)if(D[own[t]*STRIDE+2]>303===north)for(let e=0;e<3;e++)for(let k=0;k<STRIDE;k++)q.d.push(D[own[t+e]*STRIDE+k]);return q.build();}); // the part with the roofs, and all that is north of it
 })();
 let shown=-1;const hands=()=>{const t=new Date(),m=t.getHours()*60+t.getMinutes();if(m===shown)return;shown=m;for(const q of still){q.clear();q.add(0,0,0,0,1,1,1,[m/720*tau,m/60*tau,0],MADE);q.upload();}};
 const programs=[],warm=k=>programs[k]||(programs[k]=program(VS,FS_(),k)),bound=p=>{bindPicture(18,512,512,signSheet,gl.CLAMP_TO_EDGE);gl.uniform1i(p.u.uSkylt,18);};
 const near=[[-14,305,()=>inView(-410,3,30,60)||inView(-438,3,120,66)||inView(-440,3,240,85)],[303,441,()=>inView(-455,5,340,55)||inView(-460,5,415,62)]].map(([lo,hi,seen])=>()=>Math.hypot(camera.x+438,Math.max(lo-camera.z,camera.z-hi,0))<sight.blocks*tile+40&&seen());
 return {warm,cars,flat,still,
  draw(at){const any=flat.some(m=>m.n),station=at?[]:still.filter((q,k)=>near[k]());if(!at&&!any&&!station.length)return;hands();const p=warm(gfx);lightUniforms(p);bound(p);if(at){gl.bindVertexArray(still[0].vao);gl.drawArraysInstanced(gl.TRIANGLES,0,3,1);}else{for(const m of flat)m.draw();for(const q of station)q.draw();}gl.useProgram(progMesh.p);},
  shade(){for(const m of flat)m.draw();},shadeStill(M){[[146,175],[375,85]].forEach(([z,r],k)=>{if(!throwsInto(M,k?-458:-436,4,z,r))return;hands();gl.useProgram(progDepth.p);still[k].draw();});},
  fill(t){ // the trains as they are at t: in a replay that is a moment ago
   for(const m of flat)m.clear();const reach=sight.blocks*tile+15,c=lundRail.seen;
   for(const T of lundTracks){const r=T.run;if(!r)continue;const s=trainAt(r,t)[0],q=doorsOf(r,t);
    for(const own of r.cars){
     c.k=own.k;c.run=r;putCoach(c,s);if(Math.abs(c.x-camera.x)>reach||Math.abs(c.z-camera.z)>reach||!inView(c.x,2,c.z,10.5))continue;
     const last=c.k===CARS-1,m=cars[r.look][c.k===0||last?0:1],right=T.side>0!==last,sn=Math.sin(c.yaw),k=Math.cos(c.yaw);
     m.add(c.x,0,c.z,c.yaw+(last?Math.PI:0),1,1,1,[right?q:0,right?0:q,last?0:1],MADE);if(c.k===1)arm.add(c.x,0,c.z,c.yaw,1,1,1,WHITE,MADE); // (the last one is the first turned round)
     for(const h of own.mess){const f=last?-1:1;coat(m,2.1,trainTop,h.x*f,h.z*f,h.dir+(last?Math.PI:0),h.n,h.t,h.hot);}
     for(const v of [-4.7,4.7])if(fastest)blob(c.x+sn*v+shadeX*1.9,.17,c.z+k*v+shadeZ*1.9,2.2,5.6,c.yaw,.75);else blob(c.x+sn*v,.17,c.z+k*v,1.62,5.4,c.yaw,-.8);
    }}
  },seen:{k:0,run:null,x:0,z:0,yaw:0}};
})();
lundRail.warm(gfx);rehearsals.push([()=>lundRail.warm(gfx),at=>lundRail.draw(at)]);
{const old=warmLevel;warmLevel=n=>{lundRail.warm(n);return old(n);};}
{const old=drawShadowStatics;drawShadowStatics=M=>{old(M);lundRail.shadeStill(M);};}
moving.push(...lundRail.flat);shadowCasters.push({draw:lundRail.shade});solidScene.push({draw:()=>lundRail.draw()});
// ---- The trains among the other vehicles. Close to the bird every coach is one of `cars`, so aim, hits, stains and crashes work as with a bus; but it drives on, whatever happens to it.
let trainsBack=0,rewound=false,hiddenCars=null; // trainsBack: what to add to `elapsed` to get the clock of the trains
{const old=traffic;traffic=()=>{
  old();lundTrains.move(clamp(trafficClock-lundTrains.was,0,.3));lundTrains.was=trafficClock;trainsBack=lundTrains.clock-elapsed;
  for(const c of lundTrains.coaches)if(Math.abs(c.x-bird.x)<170&&Math.abs(c.z-bird.z)<170)cars.push(c);};}
const withoutTrains=run=>(...a)=>{const all=cars;if(!all.some(c=>c.train))return run(...a);cars=all.filter(c=>!c.train);try{return run(...a);}finally{cars=all;}};
slips=withoutTrains(slips);buildMoving=withoutTrains(buildMoving);
{const old=withSnapshot;withSnapshot=(f,draw)=>{rewound=true;try{old(f,draw);}finally{rewound=false;}};}
{const old=drawSignals;drawSignals=()=>{old();const t=elapsed+trainsBack;lundRail.fill(rewound||Math.abs(t-lundTrains.clock)<.06?t:lundTrains.clock);};}
{const old=carContact;carContact=(c,x,y,z,r=0)=>{
  if(!c.train)return old(c,x,y,z,r);const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,side=dx*k-dz*s,on=dx*s+dz*k,u=Math.min(1,Math.abs(side)/1.46),top=trainTop-.6*u**4;
  const D=[1.46+r-Math.abs(side),COUPLED/2+r-Math.abs(on),top+r-y];if(Math.min(...D)<0||y<.1-r)return null;const end=on>0?c.k===0:c.k===CARS-1; // (only the ends of the whole train are ends)
  if(end&&D[1]<D[0]&&D[1]<D[2])return {n:[Math.sign(on)*s,0,Math.sign(on)*k],depth:D[1],car:true,cause:'Tåget vann.',head:on>0?c.speed:0};
  return D[2]<D[0]?{n:[0,1,0],depth:D[2],car:true,cause:'Tåget vann.'}:{n:[Math.sign(side)*k,0,-Math.sign(side)*s],depth:D[0],car:true,cause:'Tåget vann.'};};}
{const old=onRoof;onRoof=(c,x,z)=>{if(!c.train)return old(c,x,z);const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,side=clamp(dx*k-dz*s,-1.1,1.1),on=clamp(dx*s+dz*k,-8.9,8.9);return [c.x+side*k+on*s,c.z-side*s+on*k];};}
{const old=carIn;carIn=(c,t)=>{if(!c.train)return old(c,t);const w=c.run.track.way,a=w.at(c.run.s-(c.k+.5)*COUPLED,bogieA),b=w.at(trainAt(c.run,lundTrains.clock+t)[0]-(c.k+.5)*COUPLED,bogieB);goneX=b[0]-a[0];goneZ=b[1]-a[1];};}
{const old=crashCar;crashCar=(c,...a)=>{if(!c.train)return old(c,...a);if(elapsed-(c.bumped??-9)<1&&elapsed>=c.bumped)return;c.bumped=elapsed;crunch();shake=Math.max(shake,.4);scares.push({x:bird.x,z:bird.z,t:elapsed});if(scares.length>8)scares.shift();};} // nothing stops a train
{const old=touch;touch=(q,soft)=>{if(q.head>6){startCrash(q);return true;}return old(q,soft);};} // not even a pigeon in front of it
const trainSays=['ERSÄTTNINGSBUSS!','SIGNALFEL!','DETTA ÄR EN TYST KUPÉ!','VI BEKLAGAR FÖRSENINGEN!','DUVA PÅ SPÅRET!','BILJETTKONTROLL!'];
{const old=soilCar;soilCar=(c,x,z,p)=>{
  if(!c.train)return old(c,x,z,p);if(c.mess.length>5)c.mess.shift();soil(c,c.mess,x,z,p,1,8.4);
  if(c.soiled!==run){c.soiled=run;crunch();shake=Math.max(shake,.25);scares.push({x:c.x,z:c.z,t:elapsed});if(scares.length>8)scares.shift();carsHit++;run.buses++;award(40,'TÅGTRÄFF',p,0,[c.x,5.2,c.z]);bubble(c.x,5,c.z,trainSays[(c.run.n*3+c.k+c.run.track.n)%trainSays.length]);} // (a coach counts once in a flight)
  const [rx,rz]=onRoof(c,x,z);splashAt(rx,trainTop,rz,p.big?9:4,p);splat(x,trainTop,z);};}
{const old=carUnder;carUnder=(...a)=>{const all=cars;if(!all.some(c=>c.train&&c.soiled===run))return old(...a);cars=all.filter(c=>!c.train||c.soiled!==run);try{return old(...a);}finally{cars=all;}};}
// One sign for each train, on the coach that is nearest of those that still pay.
{const old=drawThreats;drawThreats=()=>{old();if(!cars.some(c=>c.train))return;const near=new Map(),far=c=>Math.hypot(c.x-bird.x,c.z-bird.z);for(const c of cars)if(c.train&&c.soiled!==run&&(!near.has(c.run)||far(c)<far(near.get(c.run))))near.set(c.run,c);hiddenCars=cars;cars=cars.filter(c=>!c.train||near.get(c.run)===c);};}
{const old=willHit;willHit=(...a)=>{if(hiddenCars){cars=hiddenCars;hiddenCars=null;}return old(...a);};}
{const old=lookRound;lookRound=(D,far)=>{old(D,far);const [x,y,z]=D.o;if(y<13)for(const c of cars)if(c.train&&!dollNear.cars.includes(c)&&Math.hypot(c.x-x,c.z-z)<13+far)dollNear.cars.push(c);};}
// A train is heard from the place on it that is nearest.
{const old=carEngines;carEngines=playing=>{const all=cars;if(all.some(c=>c.train)){cars=all.filter(c=>!c.train);
  for(const T of lundTracks){const r=T.run;if(!r)continue;let best=null,d=70;for(let u=4;u<TRAIN;u+=8){const p=T.way.at(r.s-u,bogieA),q=Math.hypot(p[0]-bird.x,p[1]-bird.z);if(q<d){d=q;best=[p[0],p[1]];}}
   if(best)cars.push({id:'tag'+T.n,bus:true,x:best[0],z:best[1],yaw:r.cars[1].yaw,speed:r.v,stopped:r.v<.05,push:r.cars[0].push});}}
  old(playing);cars=all;};}
{const old=nightLights;nightLights=()=>{withoutTrains(old)();
  for(const T of lundTracks)if(T.run){const c=T.run.cars[0];if(Math.abs(c.x-camera.x)<150&&Math.abs(c.z-camera.z)<150)headBeams(c,9.4,1,1.3);}
  if(inStation(camera.x,camera.z,110))for(const S of lundRoofs)if(S.wings)for(let z=S.lo+9;z<S.hi-4;z+=11.4){if(Math.abs(z-camera.z)>120)continue;const q=onStrip(S,z);pool((q.a+q.b)/2,DECKUP+.05,z,0,6,8,[.075,.06,.036]);}
  if(inStation(camera.x,camera.z,110))for(const o of lundOutside)if(o.kind==='lamp'&&Math.abs(o.z-camera.z)<120)pool(o.x,DECKUP+.05,o.z,0,5,6,[.08,.066,.042]);};}
// Under a roof the camera goes in under it too.
{const old=roofOver;roofOver=(x,z,b,here)=>{let roof=old(x,z,b,here);if(b.y>7||!inStation(b.x,b.z,12))return roof;
  for(let k=0;k<=(here?0:6);k++){const f=k/4.5,px=x+(b.x-x)*f,pz=z+(b.z-z)*f;for(const S of lundSlabs){const q=onSlab(S,px,pz,.3);if(q&&b.y<q.under)roof=Math.min(roof,q.under-.45);}}return roof;};}
// A stain on a roof lies as the roof does.
{const old=layAt;layAt=(x,y,z)=>{if(y>1&&y<10.5&&inStation(x,z))for(const S of lundSlabs){const q=onSlab(S,x,z);if(!q||Math.abs(q.top-y)>.3)continue;const top=q.top,h=(X,Z,w)=>{const e=onSlab(S,X,Z);return e?(e.top-top)*w:null;},g=(a,b)=>a===null?b??0:a;return [g(h(x+.4,z,2.5),h(x-.4,z,-2.5)),g(h(x,z+.4,2.5),h(x,z-.4,-2.5))];}return old(x,y,z);};}
// ---- When a train comes: whether one is over the place s metres along the track T now or within so many seconds.
const comes=(T,s,lead)=>{const r=T.run;return !!r&&r.s-TRAIN<s+3&&trainAt(r,lundTrains.clock+lead)[0]>s-3;};
// Where streets and paths cross the tracks, those who drive, ride and walk wait for it. o.rails: which tracks, and where on them.
{
 const cuts=(L,from=0)=>{const l=[];let c=from; // where a line crosses the tracks: [how far along it, track, how far along that]
  for(let k=2;k<L.length;k+=2){const ax=L[k-2],az=L[k-1],ux=L[k]-ax,uz=L[k+1]-az,len=Math.hypot(ux,uz)||1;
   if(Math.min(ax,L[k])<-380&&Math.max(ax,L[k])>-700)for(const T of lundTracks){const {xs,zs,n}=T.way;for(let i=1;i<n;i++){const wx=xs[i]-xs[i-1],wz=zs[i]-zs[i-1],d=ux*wz-uz*wx;if(Math.abs(d)<1e-6)continue;const px=xs[i-1]-ax,pz=zs[i-1]-az,t=(px*wz-pz*wx)/d,u=(px*uz-pz*ux)/d;if(t>=0&&t<1&&u>=0&&u<1)l.push([c+t*len,T,(i-1+u)*2]);}}
   c+=len;}
  return l.sort((a,b)=>a[0]-b[0]);};
 const groups=(l,gap)=>{const g=[];for(const q of l){if(g.length&&q[0]-g.at(-1).at(-1)[0]<gap)g.at(-1).push(q);else g.push([q]);}return g;};
 // The footbridge and its stairs lie over them. What is left of the paths to the lifts, and two that would begin up in the air, are taken away.
 const up=new Set([303,305,307,326,369,370,371,372,373,310,311,312,337,342,330,331,332,333,334,335,336,338,340,327,328,329,2728,315,322,325, 213,214,215,216,217,218,219,223,226,228,229,231,232,233,234,237]),gone=new Set([302,306,308,309,313,314,318,339,341, 212,220,221,225,227,230,238]);
 // And along each platform there is a way to the bridge in the north: from one place where the ways of the map meet to another.
 [[280,192,232],[258,193,247],[253,194,246],[341,195,295]].forEach(([a,b,from],n)=>{const end=k=>{const [p,d]=lundWalks.at.get(k)[0],L=p.line;return d>0?[L[0],L[1]]:[L.at(-2),L.at(-1)];},l=[...end(a)],D=lundDecks[n];for(let z=from+8;z<386;z+=12){const q=onStrip(D,z);l.push((q.a+q.b)/2+Math.min(.8,(q.b-q.a)/2-1.9),z);}l.push(...end(b));
  const cum=new Float32Array(l.length/2);for(let k=1;k<cum.length;k++)cum[k]=cum[k-1]+Math.hypot(l[k*2]-l[k*2-2],l[k*2+1]-l[k*2-1]);const p={id:9000+n,a,b,kind:0,w:2.4,busy:2,line:Float32Array.from(l),over:[],cum,len:cum.at(-1),room:null};LUND.paths.push(p);lundWalks.at.get(a).push([p,1]);lundWalks.at.get(b).push([p,-1]);
  for(let s=1.5;s<p.len;s+=5){walkSpot(p,s);const key=Math.floor(spotX/tile)+','+Math.floor(spotZ/tile),q={p,s,many:.2},c=lundWalks.cells.get(key);if(c)c.push(q);else lundWalks.cells.set(key,[q]);}});
 for(const p of LUND.paths){
  if(gone.has(p.id)){for(const n of [p.a,p.b]){const l=lundWalks.at.get(n);if(l){const k=l.findIndex(q=>q[0]===p);if(k>=0)l.splice(k,1);}}continue;}
  if(up.has(p.id)){p.upper=true;p.room=[.45,.45];continue;}
  for(const g of groups(cuts(p.line),9)){const at=(g[0][0]+g.at(-1)[0])/2;walkSpot(p,at);p.over.push({at,half:(g.at(-1)[0]-g[0][0])/2+2.7,street:'rail',s:p.id,x:spotX,z:spotZ,rails:g.map(q=>[q[1],q[2]])});p.over.sort((a,b)=>a.at-b.at);}
  if(p.cum&&p.kind!==4){walkSpot(p,p.len/2);p.deck=deckHigh(spotX,spotZ)>.3;}if(p.kind!==0||!p.cum)continue; // on a platform nobody walks too near the edge
  let room=null;for(let s=0;s<=p.len;s+=2.5){walkSpot(p,s);const x=spotX,z=spotZ,D=lundDecks.find(D=>{if(z<D.lo||z>D.hi)return false;const q=onStrip(D,z);return x>q.a-.5&&x<q.b+.5;});if(!D||Math.abs(Math.cos(spotYaw))<.7)continue;
   const q=onStrip(D,z),e=q.b-1.1-x,w=x-q.a-1.1,[l,r]=Math.cos(spotYaw)>0?[w,e]:[e,w];room??=roomOf(p).slice();room[0]=clamp(l,0,room[0]);room[1]=clamp(r,0,room[1]);}
  if(room)p.room=room;}
 for(const [key,l] of lundWalks.cells)lundWalks.cells.set(key,l.filter(q=>!gone.has(q.p.id)));
 for(const w of lundRoads.lanes){const g=groups(cuts(w.P),30)[0];if(g){w.over.push({s:Math.max(.5,g[0][0]-2.2),at:-99,zebra:false,till:g.at(-1)[0]+3,rails:g.map(q=>[q[1],q[2]])});w.over.sort((a,b)=>a.s-b.s);w.slow.push([Math.max(1,g[0][0]-7),8]);}}
 let asks=null;{const old=drive;drive=(c,...a)=>{asks=c;old(c,...a);asks=null;};}
 {const old=crossingBusy;crossingBusy=(w,o,kind)=>{if(!o.rails)return old(w,o,kind);const late=asks&&asks.way===w&&asks.speed**2/7>o.s-asks.s-asks.len/2-.6; // (whoever would have to brake too hard gets over first)
   for(const [T,s] of o.rails)if(comes(T,s,late?5.5:9.5))return true;
   for(const c of carPool.values())if(c.way===w&&c.speed<1.6&&c.s>o.s+1&&c.s-c.len/2<o.till+c.len+1.5)return true;return false;};} // (and nobody drives out on the tracks behind a queue)
 {const old=clearToCross;clearToCross=o=>o.rails?!o.rails.some(([T,s])=>comes(T,s,4+o.half*1.7)):old(o);}
}
// ---- Those on foot at the station: up the ramps, onto the platforms, up the stairs. And when all run after the bird, nobody runs in front of a train.
{const old=moveWalker;moveWalker=(h,dt)=>{
  if(h.rides&&h.on&&h.held>6&&h.on.over.some(o=>o.rails))h.held=6;const was=h.y;old(h,dt);
  if(h.run&&h.mode==='hunt'&&h.x<-385&&h.x>-520)for(const T of lundTracks){
   if(!T.run)continue;const w=T.way;let i=0,d=1e9;for(let k=0;k<w.n;k+=4){const q=(w.xs[k]-h.x)**2+(w.zs[k]-h.z)**2;if(q<d){d=q;i=k;}}if(d>400)continue;i=clamp(i,1,w.n-2);
   const ux=(w.xs[i+1]-w.xs[i-1])/4,uz=(w.zs[i+1]-w.zs[i-1])/4,l=Math.hypot(ux,uz)||1,off=((h.x-w.xs[i])*uz-(h.z-w.zs[i])*ux)/l,side=Math.sign(off)||1,far=Math.abs(off);if(far>6||h.y>3||!comes(T,i*2,5))continue;
   const nx=side*uz/l,nz=-side*ux/l,out=h.run.vx*nx+h.run.vz*nz,least=far<2.3?2.4:-(far-2.3)*1.3;if(out<least){const a=Math.min(least-out,14*dt);h.run.vx+=nx*a;h.run.vz+=nz*a;h.x+=nx*a*dt;h.z+=nz*a*dt;}}
  if(!inStation(h.x,h.z)){h.y=0;return;}
  const to=h.way&&h.way.upper&&h.mode!=='hunt'||was>1.4?walkHigh(h.x,h.z):deckHigh(h.x,h.z);h.y=was+clamp(to-was,-2.2*dt,2.2*dt);if(Math.abs(to-was)>6)h.y=to;};}
const offBike=h=>{if(h.bike&&!h.rides&&h.way&&(h.way.deck||h.way.upper))Object.assign(h,{bike:false,seat:false,base:undefined,label:undefined,shout:undefined,pace:1+.45*h.side,v:1,calm:1});}; // (those who live there walk)
{const old=setOut;setOut=h=>{old(h);offBike(h);if(!h.rides&&inStation(h.x,h.z))h.y=h.way.upper?walkHigh(h.x,h.z):deckHigh(h.x,h.z);};}
{const old=wayOn;wayOn=h=>{let q=old(h);if(h.bike)for(let k=0;k<6&&(q[0].deck||q[0].upper);k++)q=k<5?old(h):[h.way,-h.dir];return q;};} // nobody cycles on a platform
// ---- Those who wait for the train. They stand on their spots along the platform and shift a little. When one stops some get on and others get off, who then stand there instead.
const waiting=(()=>{
 const all=[],says=['JAG SKULLE TILL MALMÖ!','MIN VÄSKA!','NU MISSAR JAG TÅGET!','DETTA MELDADES INTE!','MITT PENDLARKORT!','MIN KAFFE LATTE!','PERRONGTAK, SA DE!','JAG TAR CYKELN!'],dist=1.62;let made=0;
 for(const T of lundTracks){T.folk=[];T.doors=[];for(let k=0;k<CARS;k++)for(const d of k===0?[2.9,-5.3]:k===CARS-1?[5.3,-2.9]:[4.7,-4.7])T.doors.push(T.rest-(k+.5)*COUPLED+d);
  const n=[8,7,7,6][T.n],a=T.doors.at(-1)-7,b=T.doors[0]+5;T.spots=Array.from({length:n},(_,k)=>[a+(b-a)*(k+.2+.6*hash(k,T.n,911))/n,dist+1.75+1.5*hash(k,T.n,912)]);}
 const put=(p,s,d)=>{const o=p.T.way.at(s,bogieA),X=o[0],Z=o[1],q=p.T.way.at(s+1,bogieB),ux=q[0]-X,uz=q[1]-Z,l=Math.hypot(ux,uz)||1,k=p.T.side*d/l;p.h.x=X+uz*k;p.h.z=Z-ux*k;p.on=Math.atan2(ux,uz);};
 function someone(T,spot,s,d,mode){
  const n=++made,R=k=>hash(n,T.n,k+920),h={id:'per'+n,i:T.n,j:n%7,k:n,phase:R(1)*tau,x:0,y:DECKUP,z:0,route:0,walk:0,yaw:0,running:false,fixed:true,umb:false,c:colors[Math.floor(R(2)*colors.length)],base:15,label:'RESENÄREN',shout:says[Math.floor(R(3)*says.length)]};
  const p={T,h,spot,s,d,vs:0,vd:0,mode,at:0,door:0,ts:s,td:d,next:0,pace:1.05+.4*R(4),gaze:0};put(p,s,d);h.yaw=p.on-T.side*1.57;outfit(h);T.folk.push(p);return p;
 }
 for(const T of lundTracks)for(const q of T.spots)someone(T,q,q[0],q[1],'wait');
 function step(p,dt,clock){
  const {T,h}=p,run=T.run,open=run&&run.stay?doorsOf(run,clock):0;if(scored.has(h.id)){p.vs=p.vd=0;h.fixed=true;if(p.mode!=='wait')p.mode='wait';return true;}
  let most=p.pace;
  if(p.mode==='wait'){if(clock>p.next){p.next=clock+5+11*Math.random();p.ts=p.spot[0]+.7*(Math.random()-.5);p.td=p.spot[1]+.5*(Math.random()-.5);p.gaze=Math.random()<.45?0:(Math.random()-.5)*2.4;}most=Math.min(most,.7);}
  else if(p.mode==='go'){if(clock>p.at){p.ts=T.doors[p.door]+.25*Math.sin(h.phase);p.td=Math.abs(p.s-T.doors[p.door])<.5?.4:dist+.75;if(p.d<.75)return false;if(open<.7&&p.d>dist-.1){p.mode='wait';p.next=0;}}}
  else if(clock>p.at){p.ts=p.d<dist+.7?T.doors[p.door]:p.spot[0];p.td=p.d<dist+.7?dist+1:p.spot[1];if(Math.abs(p.s-p.spot[0])<.4&&p.d>dist+.9){p.mode='wait';p.next=clock+4;}} // out of the train
  const es=p.ts-p.s,ed=p.td-p.d,e=Math.hypot(es,ed),v=e<.06?0:Math.min(most,Math.sqrt(1.8*e),e*2.2);let ws=e?es/e*v:0,wd=e?ed/e*v:0;
  for(const o of T.folk)if(o!==p&&v>.2){const a=p.s-o.s,b=p.d-o.d,r=Math.hypot(a,b);if(r<.75&&r>.01){const f=(.75-r)*2.2/r;ws+=a*f-b*f*.5;wd+=b*f+a*f*.5;}} // round each other
  const as=ws-p.vs,ad=wd-p.vd,l=Math.hypot(as,ad),k=l>2.4*dt?2.4*dt/l:1;p.vs+=as*k;p.vd+=ad*k;p.s+=p.vs*dt;p.d+=p.vd*dt;if(!open&&p.d<dist+.3&&p.mode==='wait')p.d=Math.min(dist+.3,p.d+dt);
  const x=h.x,z=h.z,go=Math.hypot(p.vs,p.vd);put(p,p.s,p.d);h.fixed=go<.12;
  const to=go>.3?Math.atan2(h.x-x,h.z-z):p.on-T.side*1.57+p.gaze,turn=wrap(to-h.yaw+Math.PI,tau)-Math.PI;h.yaw+=clamp(turn*(1-Math.exp(-dt*6)),-3.5*dt,3.5*dt);return true;
 }
 return {step(dt){
  const clock=lundTrains.clock;
  for(const T of lundTracks){
   const run=T.run,near=Math.abs(bird.z-128)<190&&Math.abs(bird.x+430)<130;
   if(!near){if(T.away)continue;T.away=true;T.folk=T.folk.filter(p=>p.mode==='wait'||p.mode==='go');for(const p of T.folk){p.mode='wait';p.next=0;p.vs=p.vd=0;[p.s,p.d]=p.spot;put(p,p.s,p.d);}for(const q of T.spots)if(!T.folk.some(p=>p.spot===q))someone(T,q,q[0],q[1],'wait');continue;} // (nobody sees them)
   T.away=false;
   if(run&&run.stay&&!run.met&&clock>run.t0+run.halt+1.4&&clock<run.t0+run.leave-9){run.met=true;let n=0;
    for(const p of T.folk.slice()){if(p.mode!=='wait'||scored.has(p.h.id)||Math.random()<.4)continue;let door=0;T.doors.forEach((s,k)=>{if(Math.abs(s-p.s)<Math.abs(T.doors[door]-p.s))door=k;});p.mode='go';p.door=door;p.at=clock+2.6+1.6*Math.random()+n%3*.5;
     const o=someone(T,p.spot,T.doors[(door+(n%2?3:5))%T.doors.length],.3,'off');o.door=(door+(n%2?3:5))%T.doors.length;o.at=clock+.4+1.7*Math.random();o.h.yaw=o.on+T.side*1.57;n++;}}
   T.folk=T.folk.filter(p=>step(p,dt,clock));
   for(const p of T.folk)if(!(p.mode==='off'&&clock<p.at)&&Math.abs(p.h.x-bird.x)<95&&Math.abs(p.h.z-bird.z)<95)people.push(p.h);}}};
})();
{const old=gather;gather=(dt=0)=>{old(dt);waiting.step(dt);};}
