'use strict';
// ---- The tramway of Lund. Where it lies is told in lund/spar.js: two tracks side by side, s metres from the end at Clemenstorget. Here are the rails and what lies between them, the wires, the
// stops and the trams, which go by the clock alone like the trains (lund/tag.js), and whoever waits for them: those who want to come along, and all who have to let them pass.
// First what other files have put on the tracks since: lamps, parked cars, and the tables of a café, which move further out on the square.
{
 const o=[0,0],gap=q=>Math.abs(q.d)-tramRoad.half(q.s),deck=(q,more)=>tramStops.some(p=>q.s>p.from-more&&q.s<p.to+more),later=[];
 for(const c of lundCells.all()){
  c.parked=c.parked.filter(p=>{const q=tramRoad.find(p.x,p.z);if(!q)return true;const a=p.yaw-tramRoad.yaw(q.s),out=Math.abs(Math.sin(a))*2.3+Math.abs(Math.cos(a))*1;return gap(q)>tramWide+.5+out&&!(deck(q,3)&&gap(q)<tramDeep+.6+out);});
  c.lamps=c.lamps.filter(l=>{const q=tramRoad.find(l[0],l[1]);if(!q)return true;const g=gap(q);if(deck(q,4)&&g<tramDeep+1.2)return false;if(g>tramWide+.8)return true;
   if(q.s>60&&q.s<356&&!(q.s>66&&q.s<82)){tramRoad.at(q.s,Math.sign(q.d)*(tramRoad.half(q.s)+tramWide+1),o);if(!houseAt(o[0],o[1]))later.push([o[0],o[1],l[2]]);}return false;});}
 for(const l of later)lundCells.cell(l[0],l[1]).lamps.push(l);
 const out=(x,z)=>{const q=tramRoad.find(x,z,8);if(!q||q.s>75)return null;tramRoad.at(q.s,q.d-9.5,o);return houseAt(o[0],o[1])?[]:[o[0],o[1]];},into=(name,e,x,z)=>{const key=Math.floor(x/tile)+','+Math.floor(z/tile);let c=lundLife.get(key);if(!c)lundLife.set(key,c={tables:[],stalls:[],folk:[]});c[name].push(e);},go=[];
 for(const c of lundLife.values())for(const name of ['tables','stalls','folk'])c[name]=c[name].filter(e=>{const flat=Array.isArray(e),q=flat?out(e[0],e[1]):out(e.x,e.z);if(!q)return true;if(q.length){if(flat){e[0]=q[0];e[1]=q[1];}else{e.x=q[0];e.z=q[1];}go.push([name,e,q[0],q[1]]);}return false;});
 for(const g of go)into(...g);
 blockCache.clear();
}
// ---- How they go. There are four ways: in to the platform on the left (0) or, over the switch, to the one on the right (1), and out again from either. u: how many metres along its way a tram has its nose.
const TRAM=33,tramTop=3.6,tramWire=5.36,tramParts=[[4.2,8.4],[11.35,5.9],[16.5,4.4],[21.65,5.9],[28.8,8.4]]; // the five parts of one: how far behind the nose the middle of each is, and how long it is
const tramAt={u:0,v:0,a:0,way:null,doors:0,ahead:false}; // where the one that was asked about has its nose, and so on. ahead: it is (or will be) on its way out
const tramWays=(()=>{
 const R=tramRoad,far=R.len-2,cross=s=>{const t=clamp((s-40.5)/26,0,1);return .5-.5*Math.cos(t*Math.PI);},HOLD=11.5,PULLS=1.05,STOPS=1,TICK=.1; // cross: how far over the switch one is
 return [0,1,2,3].map(n=>{
  const home=n%2,leaves=n>1,sideAt=s=>leaves?mix(home?1:-1,1,cross(s)):mix(home?1:-1,-1,cross(s)),p=[0,0],X=[],Z=[],S=[];
  {let c=0,next=0,x=0,z=0,was=0;for(let k=0;k<=(far-3.5)*4;k++){const s=3.5+k/4;R.at(s,sideAt(s)*R.half(s),p);if(k){const l=Math.hypot(p[0]-x,p[1]-z);while(next<=c+l){const t=(next-c)/l;X.push(mix(x,p[0],t));Z.push(mix(z,p[1],t));S.push(mix(was,s,t));next++;}c+=l;}x=p[0];z=p[1];was=s;}if(!leaves)for(const q of [X,Z,S])q.reverse();} // (they end exactly where they begin when it goes out again)
  const N=X.length,end=N-1,d=leaves?1:-1,limit=s=>s<67?4.4:s<82?5.6:s<344?8.3:s<382?6.6:s<900?12.5:16;
  const top=new Float32Array(N);for(let k=0;k<N;k++){const a=Math.max(0,k-4),b=Math.min(end,k+4),h=Math.atan2(X[k]-X[a],Z[k]-Z[a]),g=Math.atan2(X[b]-X[k],Z[b]-Z[k]),bend=k>3&&k<N-4?Math.abs(wrap(g-h+Math.PI,tau)-Math.PI)/4:0;top[k]=Math.min(limit(S[k]),Math.sqrt(1/Math.max(bend,1e-4)));}
  const v=top.map((q,k)=>{let m=q;for(let i=Math.max(0,k-TRAM);i<k;i++)m=Math.min(m,top[i]);return m;}),halts=[]; // (not faster than its tail can take)
  tramStops.forEach((q,i)=>{if(!i)return;const s=leaves?q.to-1.5:q.from+1.5;let k=0;while(k<end&&(S[k]-s)*d<0)k++;v[k]=0;halts.push([k,i]);});halts.sort((a,b)=>a[0]-b[0]);
  const from=leaves?TRAM:0;if(leaves)v[TRAM]=0;else v[end]=0;
  for(let k=from+1;k<N;k++)v[k]=Math.min(v[k],Math.sqrt(v[k-1]**2+2*PULLS));for(let k=end-1;k>=from;k--)v[k]=Math.min(v[k],Math.sqrt(v[k+1]**2+2*STOPS));
  const T=new Float64Array(N),stops=[];{let t=leaves?1.5:0;for(let k=from;k<N;k++){if(k>from)t+=2/(v[k]+v[k-1]);T[k]=t;const h=halts.find(q=>q[0]===k);if(h){stops.push({i:h[1],halt:t+1.4,leave:t+HOLD-1.4});t+=HOLD;}}}
  const dur=T[end]+1.6,M=Math.ceil(dur/TICK)+1;let U=new Float64Array(M);{let k=from;for(let i=0;i<M;i++){const t=i*TICK;while(k<end&&T[k+1]<=t)k++;const h=stops.find(q=>t>=q.halt-1.4&&t<q.leave+1.4);if(h){U[i]=halts[stops.indexOf(h)][0];continue;}
    if(k>=end||t<T[from]){U[i]=k>=end&&leaves?end+(t-T[end])*v[end]:k;continue;}const t0=halts.some(q=>q[0]===k)?T[k]+HOLD:T[k],w=T[k+1]-t0,f=clamp((t-t0)/w,0,1),a=v[k],b=v[k+1];U[i]=k+a*f*w+(b-a)*w*f*f/2;}}
  for(let r=0;r<2;r++){const q=new Float64Array(M),B=6;for(let i=0;i<M;i++){let sum=0;for(let j=-B;j<=B;j++){const m=i+j;sum+=m<0?leaves?U[0]:2*U[0]-U[-m]:m>=M?leaves?2*U[M-1]-U[2*M-2-m]:U[M-1]:U[m];}q[i]=sum/(2*B+1);}U=q;} // nobody falls over: it comes and goes softly
  const W={n,home,leaves,X,Z,S,end,stops,dur,
   at(u,o){const i=clamp(Math.floor(u),0,end-1),t=u-i;o[0]=X[i]+(X[i+1]-X[i])*t;o[1]=Z[i]+(Z[i+1]-Z[i])*t;return o;},
   s(u){const i=clamp(Math.floor(u),0,end-1),t=u-i;return S[i]+(S[i+1]-S[i])*t;},
   when(t){const q=clamp(t/TICK,0,M-1.001),i=Math.floor(q),f=q-i,g=j=>{const m=Math.min(M-1,j+1),n=Math.max(0,j-1);return (U[m]-U[n])/(m-n)/TICK;},a=g(i),b=g(i+1);tramAt.u=U[i]+(U[i+1]-U[i])*f;tramAt.v=t<=0&&leaves||t>=dur&&!leaves?0:mix(a,b,f);tramAt.a=(b-a)/TICK;return tramAt;}};
  return W;});
})();
// ---- The timetable: every EACH seconds one comes to the end of the line, on the two platforms in turn, and stays there STAY seconds. While the next one comes in the first is still there.
const EACH=80,STAY=95,tramNames=['Gråduvan','Fru Fjäder','Brödsmulan','Kuttrasju','Kringlan','Lill-Bajsan'];
function tramWhere(r,t){
 const q=t-r.t0,IN=tramWays[r.home],OUT=tramWays[2+r.home];let W=IN,at=q+IN.dur;
 if(q<0)IN.when(at);else if(q<STAY){tramAt.u=IN.end;tramAt.v=tramAt.a=0;at=-1;if(q>STAY-40){W=OUT;tramAt.u=TRAM;}}else{W=OUT;at=q-STAY;OUT.when(at);}
 tramAt.way=W;tramAt.ahead=W.leaves;tramAt.doors=q>=0&&q<STAY?clamp((q-.6)/1.3,0,1)*clamp((STAY-2.4-q)/1.3,0,1):0;
 if(at>=0)for(const h of W.stops)if(at>h.halt&&at<h.leave)tramAt.doors=clamp((at-h.halt-.3)/1.3,0,1)*clamp((h.leave-1-at)/1.3,0,1);
 return tramAt;
}
// Where its five parts are: those with wheels under them follow the rails, and the two in between hang from them. Counted from the nose; out: five of {x,z,yaw}.
const tramFront=[0,0],tramBack=[0,0];
function tramBend(W,u,out){
 for(const k of [0,2,4]){const c=u-tramParts[k][0],a=W.at(c+.9,tramFront),b=W.at(c-.9,tramBack),q=out[k];q.x=(a[0]+b[0])/2;q.z=(a[1]+b[1])/2;q.yaw=Math.atan2(a[0]-b[0],a[1]-b[1]);}
 for(const k of [1,3]){const f=out[k-1],r=out[k+1],l=tramParts[k-1][1]/2,m=tramParts[k+1][1]/2,ax=f.x-Math.sin(f.yaw)*l,az=f.z-Math.cos(f.yaw)*l,bx=r.x+Math.sin(r.yaw)*m,bz=r.z+Math.cos(r.yaw)*m,q=out[k];q.x=(ax+bx)/2;q.z=(az+bz)/2;q.yaw=Math.atan2(ax-bx,az-bz);}
 return out;
}
const fiveOf=()=>[0,1,2,3,4].map(()=>({x:0,z:0,yaw:0}));
const lundTrams={runs:[],
 move(){
  const t=lundTrains.clock,far=Math.max(tramWays[0].dur,tramWays[1].dur),first=Math.ceil((t-STAY-Math.max(tramWays[2].dur,tramWays[3].dur))/EACH),last=Math.floor((t+far)/EACH);
  this.runs=this.runs.filter(r=>r.n>=first&&r.n<=last&&t<r.t0+STAY+tramWays[2+r.home].dur);
  for(let n=first;n<=last;n++){const home=((n%2)+2)%2,t0=n*EACH;if(t<t0-tramWays[home].dur||t>=t0+STAY+tramWays[2+home].dur||this.runs.some(r=>r.n===n))continue;
   const r={n,home,t0,look:((n%6)+6)%6,at:fiveOf(),cars:[],bell:t};for(let p=0;p<5;p++)r.cars.push({tram:true,bus:true,id:'spar:'+n+':'+p,p,k:p,run:r,y:tramTop-3,tilt:0,len:tramParts[p][1],along:0,mess:[],cab:false,parked:false,brakes:false,x:0,z:0,yaw:0,speed:0,push:0,stopped:false});this.runs.push(r);}
  for(const r of this.runs){const q=tramWhere(r,t);r.way=q.way;r.u=q.u;r.v=q.v;r.doors=q.doors;r.ahead=q.ahead;r.s=q.way.s(q.u);tramBend(q.way,q.u,r.at);
   for(const c of r.cars){c.k=r.ahead?4-c.p:c.p;const e=r.at[c.k];c.x=e.x;c.z=e.z;c.yaw=e.yaw;c.speed=q.v;c.push=q.a;c.stopped=q.v<.05;c.brakes=c.stopped||q.a<-.4;}}}};
// Whether one is at the place s metres along the line now, or gets there within so many seconds. side: on which track, -1 the one that leads in and 1 the one that leads out; by the switch either counts.
function tramComes(side,s,lead){
 for(const r of lundTrams.runs){if(s>68&&(r.ahead?1:-1)!==side&&!(!r.ahead&&r.u>=r.way.end))continue;
  const q=tramWhere(r,lundTrains.clock+lead),S=q.way.s(q.u);let lo,hi;if(r.ahead){lo=r.s-TRAM;hi=S;}else{lo=q.ahead?r.s:S;hi=q.ahead?Math.max(S,r.s+TRAM):r.s+TRAM;if(s>68&&side>0){lo=TRAM;hi=q.ahead?S:TRAM;}}
  if(lo<s+3&&hi>s-3)return true;}
 return false;
}
// ---- The platforms: how high the ground is where they are.
const tramDeckAt=(q,s)=>tramLow*clamp(Math.min((s-q.from)/2.5,(q.to-s)/2.5),0,1);
function tramHigh(x,z){const q=tramRoad.find(x,z,8);if(!q||q.s>tramStops[2].to)return 0;const a=Math.abs(q.d)-tramRoad.half(q.s);if(a<tramEdge||a>tramDeep+.55)return 0;for(const p of tramStops)if(q.s>p.from&&q.s<p.to)return tramDeckAt(p,q.s)*clamp((tramDeep+.55-a)/.55,0,1);return 0;}
{const old=groundAt;groundAt=(x,z,y=1e9)=>{const g=old(x,z,y);if(g)return g;const d=tramHigh(x,z);return y>d-.3?d:0;};}
{const old=groundContact;groundContact=(b,radius)=>{if(b.y<.4+radius){const d=tramHigh(b.x,b.z);if(d&&b.y-d<=radius)return {n:[0,1,0],depth:radius+d-b.y,ground:true};}return old(b,radius);};}
// The roofs over the platforms: a long one on pillars at Clemenstorget and small ones over the shelters. They are flat and lie free in the air, so there is room under them, and the bird can sit on them.
const TRUNDER=2.72,TRTOP=2.88,tramRoofs=tramStops.flatMap((q,i)=>[-1,1].map(side=>{const long=!i&&side<0,mid=(q.from+q.to)/2+(i?0:side*2);return {i,side,long,mid,s0:mid-(long?12:3),s1:mid+(long?12:3),a0:long?2.05:2.3,a1:long?5.05:4.05};})),onRoofAt={R:null,s:0,a:0};
function tramRoof(x,z,r=0){const q=tramRoad.find(x,z,9);if(!q||q.s>tramStops[2].to)return null;const s=q.s,side=q.d<0?-1:1,a=Math.abs(q.d)-tramRoad.half(s);for(const R of tramRoofs)if(R.side===side&&s>R.s0-r&&s<R.s1+r&&a>R.a0-r&&a<R.a1+r){onRoofAt.R=R;onRoofAt.s=s;onRoofAt.a=a;return onRoofAt;}return null;}
{const old=solid;solid=(x,y,z,r=0)=>y<TRTOP+r&&y>TRUNDER-r&&tramRoof(x,z,r)?true:old(x,y,z,r);}
{const old=wallContact;wallContact=(b,radius)=>{if(b.y<TRTOP+radius&&b.y>TRUNDER-radius){const q=tramRoof(b.x,b.z,radius);if(q){
  const {R,s,a}=q,k=clamp(Math.round(s),0,tramRoad.n-1),ux=tramRoad.ux[k],uz=tramRoad.uz[k],D=[TRTOP+radius-b.y,b.y-TRUNDER+radius,a-R.a0+radius,R.a1+radius-a,s-R.s0+radius,R.s1+radius-s],depth=Math.min(...D),i=D.indexOf(depth),out=(i===2?-1:1)*R.side,on=i===4?-1:1;
  return {n:i===0?[0,1,0]:i===1?[0,-1,0]:i<4?[uz*out,0,-ux*out]:[ux*on,0,uz*on],depth,cause:'Hållplatstaket vann.',roof:i===0};}}
  return old(b,radius);};}
{const old=landingTime;landingTime=p=>{const e=old(p);if(p.y<=TRTOP||!tramRoad.find(p.x,p.z,40))return e;const t=flightTime(p,TRTOP);if(!(t>0&&t<e))return e;const q=at(p,t);return tramRoof(q[0],q[2])?t:e;};} // (they are so thin that a drop could step past them)
{const old=groundUnder;groundUnder=(b,ahead)=>{let top=old(b,ahead);if(b.y>TRTOP+.3&&tramRoad.find(b.x,b.z,14)){const s=Math.sin(b.angle),c=Math.cos(b.angle);for(let k=0;k<4;k++)if(tramRoof(b.x+s*ahead*k/3,b.z+c*ahead*k/3))top=Math.max(top,TRTOP);}return top;};}
{const old=roofOver;roofOver=(x,z,b,here)=>{let roof=old(x,z,b,here);if(b.y<TRUNDER&&tramRoad.find(b.x,b.z,14))for(let k=0;k<=(here?0:6);k++){const f=k/4.5;if(tramRoof(x+(b.x-x)*f,z+(b.z-z)*f,.3)){roof=Math.min(roof,TRUNDER-.4);break;}}return roof;};} // (the camera comes along in under it)
{const old=supportAt;supportAt=(x,z)=>Math.max(old(x,z),tramHigh(x,z),bird.y>TRTOP-1&&tramRoof(x,z)?TRTOP:0);}
// ---- Who has to wait: cars, those who cycle in the street, and those who cross on foot or on the paths. How long it takes them to get over is what decides how far off a tram has to be.
{
 const inside=q=>q&&Math.abs(q.d)<tramRoad.half(q.s)+tramWide+1,meets=(P,far=1e9)=>{ // where a line lies in the way of the trams: [from, to, where on the tramway]
  const l=[];let c=0,run=null;for(let k=2;k<P.length&&c<far;k+=2){const dx=P[k]-P[k-2],dz=P[k+1]-P[k-1],w=Math.hypot(dx,dz)||1,n=Math.max(1,Math.ceil(w/.25));for(let i=0;i<=n;i++){const q=tramRoad.find(P[k-2]+dx*i/n,P[k-1]+dz*i/n,8),s=c+w*i/n;if(inside(q)&&q.s<930){if(!run)l.push(run=[s,s,q.s]);run[1]=s;run[2]=q.s;}else run=null;}c+=w;}return l;};
 const both=s=>[[-1,s],[1,s]];
 // The streets. Where a street ends right behind the tracks nobody drives over them until the way is clear all through the crossing; where it begins with them they wait before the crossing.
 for(const w of lundRoads.lanes){
  if(w.shut)continue;const own=meets(w.P),last=own.at(-1),node=last&&last[1]>w.len-3&&lundRoads.nodes.get(w.to).ways>2;let turns=null;
  for(const g of own)if(g[0]>4){w.over.push({s:Math.max(.5,g[0]-1.4),at:-99,zebra:false,till:g[1]+2.5,rails:[],tram:both(g[2]),node:node&&g===last,lead:8.5});w.slow.push([Math.max(1,g[0]-6),7]);}
  const A=[w.P.at(-2),w.P.at(-1)];if(!tramRoad.find(A[0],A[1],14)&&!own.length&&!lundRoads.on(w).some(b=>tramRoad.find(b.P[0],b.P[1],14)))continue;
  if(!node)for(const b of lundRoads.on(w)){const T=lundRoads.turn(w,b),t=meets(T.P),n=meets(b.P,20)[0],g=n&&n[0]<4?n:t[0];if(g)(turns??=new Map()).set(T,{s:g[2],till:n&&n[0]<4?n[1]+2.5:0});}
  if(turns)w.over.push({s:w.len-.1,at:-99,zebra:false,till:w.len+99,rails:[],tram:[],turns,lead:10.5});
  w.over.sort((a,b)=>a.s-b.s);}
 let asks=null,others=null,rides=null;{const old=drive;drive=(c,dt,lanes,...a)=>{asks=c;others=lanes;old(c,dt,lanes,...a);asks=null;};}{const old=ride;ride=(h,dt)=>{rides=h;old(h,dt);rides=null;};}
 const comesBy=(l,lead)=>l.some(([side,s])=>tramComes(side,s,lead));
 {const old=crossingBusy;crossingBusy=(w,o,kind)=>{
   if(!o.tram)return old(w,o,kind);
   let D=0,T=null;const c=asks||rides;if(asks){let base=-c.s,q=c.way,k=0;while(q!==w&&k<c.ahead.length){base+=q.len;q=c.ahead[k++];}D=base+o.s-c.len/2-.6;T=c.ahead[k]||null;}else if(rides){D=o.s-c.d-1.2;T=c.then;}
   const late=c&&(asks?c.speed**2/12:c.v**2/7)>D+.2,lead=late?5:o.lead; // (whoever would have to brake too hard gets over first)
   if(o.turns){const g=T&&o.turns.get(T);if(!g)return false;if(asks&&letInto(c,T)&&D<-1)return false;if(comesBy(both(g.s),lead))return true;
    if(g.till)for(const e of carPool.values())if(e.way===T.b&&e.speed<1.6&&e.s-e.len/2<g.till+(asks?c.len:2)+1)return true;return false;}
   if(comesBy(o.tram,lead))return true;if(asks&&D<-1)return false;
   for(const e of carPool.values())if(e!==c&&e.way===w&&e.speed<1.6&&e.s>o.s+1&&e.s-e.len/2<o.till+(asks?c.len:2)+1)return true; // nobody stops on the rails behind a queue
   for(const q of w.over)if(q!==o&&!q.tram&&q.s>o.s-1&&q.s<o.till&&old(w,q,true))return true;
   if(o.node&&T&&T.turn){if(asks){if(!letInto(c,T)&&!(c.way===w&&D<c.speed**2/4+8&&enter(c,0,others)))return true;} // nor before the crossing behind them is free
    else if(rides&&c.go!==T){if(ticketsAt(T.node).some(t=>t.car.speed>.3&&clashing(T,t.turn)))return true;c.go=T;}}
   return false;};}
 {const old=newCar;newCar=(w,s)=>{for(let k=-6.5;k<20;k+=1.6){pieceSpot(w,clamp(s+k,0,w.len));if(inside(tramRoad.find(spotX,spotZ,8)))return null;}return old(w,s);};} // (none begins its life on the rails, or right in front of them)
 // The paths. Where one crosses a street just there, both have to be clear.
 for(const p of LUND.paths){
  if(!p.cum)continue;const q0=tramRoad.find(p.line[0],p.line[1]),q1=tramRoad.find(p.line.at(-2),p.line.at(-1));if(!q0&&!q1&&!meets(p.line).length)continue;
  for(const g of meets(p.line)){if(g[1]-g[0]<1.5)continue;const a=Math.max(Math.min(.3,p.len/3),g[0]+.1),b=Math.min(p.len,g[1]-.1),at=(a+b)/2,o={at,half:(b-a)/2,street:'tram',s:p.id+':'+at.toFixed(0),rails:[],tram:both(g[2]),long:b-a};walkSpot(p,at);o.x=spotX;o.z=spotZ;
   for(const e of p.over)if(!e.tram&&e.at-e.half<b+1&&e.at+e.half>a-1){e.with=o;o.with=e;o.long=Math.max(b,e.at+e.half)-Math.min(a,e.at-e.half);}p.over.push(o);}
  p.over.sort((a,b)=>a.at-a.half-b.at+b.half);
  // Along the tracks nobody walks closer to them than this.
  let room=null;for(let s=0;s<=p.len;s+=1.5){walkSpot(p,s);const q=tramRoad.find(spotX,spotZ,9);if(!q||q.s>930||p.over.some(o=>o.tram&&Math.abs(s-o.at)<o.half+.6))continue;const along=Math.cos(spotYaw-tramRoad.yaw(q.s));if(Math.abs(along)<.6)continue;
   const free=Math.max(0,Math.abs(q.d)-tramRoad.half(q.s)-tramWide-.75),towards=q.d>0===along>0?0:1;room??=roomOf(p).slice();room[towards]=Math.min(room[towards],free);}
  if(room)p.room=room;}
 {const old=clearToCross,one=o=>o.tram?!comesBy(o.tram,3.5+o.long*.82):old(o);clearToCross=o=>one(o)&&(!o.with||one(o.with));}
 // Whoever is fast has to see a crossing in time to stop before it, also when it is the next path that it lies on.
 {const old=crossingAhead;crossingAhead=(h,far)=>{const f=Math.max(far,.5+h.v*h.v/5.6),o=old(h,f);if(o||!h.next)return o;const D=h.dir>0?h.way.len-h.s:h.s;if(D>f)return null;const [p,d]=h.next;let best=null,least=f;for(const e of p.over)if(e.tram){const E=D+(d>0?e.at:p.len-e.at)-e.half;if(E>-.4&&E<least){least=E;best=e;}}return best;};}
 // Those on foot step up on the platforms, and when all run after the bird nobody runs in front of a tram.
 {const old=moveWalker;moveWalker=(h,dt)=>{
   const was=h.y;old(h,dt);if(!tramRoad.find(h.x,h.z,9))return;const {s,d}=tramRoad.find(h.x,h.z,9),R=tramRoad;
   if(h.run&&h.mode==='hunt'&&s>36&&s<70){const k=Math.round(s),far=Math.abs(d),out=R.half(s)+tramWide+1.1;if(far<out+1&&(tramComes(-1,s,6)||tramComes(1,s,6))){ // where they change tracks: out to the nearest side
     const e=h.side<.5&&far<.6||d<-.6?-1:1,nx=e*R.uz[k],nz=-e*R.ux[k],v=h.run.vx*nx+h.run.vz*nz,least=far<out?2.6:0;if(v<least){const a=Math.min(least-v,16*dt);h.run.vx+=nx*a;h.run.vz+=nz*a;h.x+=nx*a*dt*8;h.z+=nz*a*dt*8;}}}
   else if(h.run&&h.mode==='hunt'&&s<930){const k=clamp(Math.round(s),0,R.n-1),half=R.half(s);for(const side of [-1,1]){const off=d-side*half,far=Math.abs(off);if(far>5||!tramComes(side,s,5))continue;
     const e=Math.sign(off)||1,nx=e*R.uz[k],nz=-e*R.ux[k],v=h.run.vx*nx+h.run.vz*nz,least=far<2.3?2.4:-(far-2.3)*1.3;if(v<least){const a=Math.min(least-v,14*dt);h.run.vx+=nx*a;h.run.vz+=nz*a;h.x+=nx*a*dt;h.z+=nz*a*dt;}}}
   if(h.run&&h.mode==='hunt')for(const r of lundTrams.runs)for(const c of r.cars){const dx=h.x-c.x,dz=h.z-c.z;if(Math.abs(dx)>6||Math.abs(dz)>6)continue;const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),side=dx*cs-dz*sn,on=dx*sn+dz*cs,in1=tramWide+.4-Math.abs(side); // round the side of one that stands there
    if(in1>0&&Math.abs(on)<c.len/2+.3){const e=Math.sign(side)||1,m=Math.min(in1,5*dt),v=(h.run.vx*cs-h.run.vz*sn)*e;h.x+=e*cs*m;h.z-=e*sn*m;if(v<0){h.run.vx-=e*cs*v;h.run.vz+=e*sn*v;}}}
   if(h.rides||h.y>1)return;const to=tramHigh(h.x,h.z);if(to||was>0&&was<1)h.y=was+clamp(to-was,-1.6*dt,1.6*dt);};}
 {const old=setOut;setOut=h=>{old(h);const o=!h.rides&&h.way?.cum&&h.way.over.find(o=>o.tram&&Math.abs(h.s-o.at)<o.half);if(o){h.s=clamp(o.at+(o.half+.6)*(h.s<o.at?-1:1),0,h.way.len);h.ox=NaN;aimAt(h,0);h.x=h.tx;h.z=h.tz;}if(!h.rides&&h.y<1)h.y=Math.max(h.y,tramHigh(h.x,h.z));};}
}
// ---- How it all looks: by one program for the trams and the stops, made as the one for the trains (lund/tag.js). What a corner is made of comes where other models have it, and its colour is often a
// place: where the doors and windows of a part are, how far it is to the edge of a platform, or where in the picture with the signs it is.
const TRAMS={PAINT:1,GLOSS:2,DECK:3,SIDE:4,WALL:5,NOSE:6,BELLOWS:7,DARK:8,PICT:9,ROOF:10,GLOW:11,PANE:12,BOX:13};
const tramSign={stop:n=>[0,(200+n*48)/512,1,(248+n*48)/512],info:[0,344/512,.5,1],mark:[.5,344/512,.75,472/512]};
function tramSheet(N){
 const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),face='system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';g.scale(N/512,N/512);g.fillStyle='#000';g.fillRect(0,0,512,512);g.textBaseline='middle';
 const say=(text,x,y,size,color,weight,most,how='center')=>{g.textAlign=how;g.font=weight+' '+size+'px '+face;g.fillStyle=color;const k=Math.min(1,most/g.measureText(text).width);g.save();g.translate(x,y);g.scale(k,1);g.fillText(text,0,0);g.restore();};
 g.font='900 70px '+face;{const w=g.measureText('DUVSPÅRET').width;g.save();g.translate(256,40);g.scale(500/w,1);g.textAlign='center';g.fillStyle='#fff';g.fillText('DUVSPÅRET',0,3);g.restore();}
 tramNames.forEach((t,i)=>say(t,85+i%3*170.7,90+(i/3|0)*34,29,'#fff',700,158));
 say('Lund C',128,172,50,'#ffb52e',700,236);say('Brunnshög',384,172,50,'#ffb52e',700,240);
 tramStops.forEach((q,i)=>{g.fillStyle='#0d5a35';g.fillRect(0,200+i*48,512,48);say(q.name,256,226+i*48,35,'#fff',700,480);});
 g.fillStyle='#0b0d10';g.fillRect(0,344,256,168);g.fillStyle='#0d5a35';g.fillRect(0,344,256,38);say('Spårvagn',10,364,25,'#fff',700,150,'left');say('Spår',246,364,18,'#fff',600,70,'right');
 [['Brunnshög','strax'],['Lund C','snart']].forEach(([a,b],k)=>{say('1',12,404+k*36,28,'#ffd23e',800,30,'left');say(a,40,404+k*36,26,'#ffd23e',600,130,'left');say(b,246,404+k*36,22,'#ffd23e',500,66,'right');});g.fillStyle='#ffd23e';g.fillRect(0,466,256,46);say('Mata inte passagerarna',128,490,21,'#14161a',700,240);
 g.fillStyle='#0d5a35';g.fillRect(256,344,128,128);g.fillStyle='#fff';g.beginPath();g.roundRect(292,366,56,76,12);g.fill();g.fillStyle='#0d5a35';g.fillRect(300,378,40,30);g.beginPath();g.arc(305,425,5,0,7);g.arc(335,425,5,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.moveTo(320,366);g.lineTo(308,354);g.moveTo(320,366);g.lineTo(332,354);g.moveTo(284,456);g.lineTo(356,456);g.stroke(); // a tram from in front
 g.save();g.translate(448,412);g.scale(1.05,1.05);g.fillStyle='#fff';g.beginPath();g.moveTo(-50,8);g.quadraticCurveTo(-30,-4,-14,-2);g.quadraticCurveTo(-26,-34,-46,-46);g.quadraticCurveTo(-6,-44,12,-14);g.quadraticCurveTo(22,-30,37,-26);g.quadraticCurveTo(44,-24,45,-17);g.lineTo(56,-13);g.lineTo(45,-10);g.quadraticCurveTo(40,16,14,24);g.quadraticCurveTo(-14,30,-28,18);g.quadraticCurveTo(-38,20,-50,8);g.fill();g.fillStyle='#000';g.beginPath();g.arc(37,-18,3,0,7);g.fill();g.restore();
 return g.getImageData(0,0,N,N).data;
}
const lundTramway=(()=>{
 const {PAINT,GLOSS,DECK,SIDE,WALL,NOSE,BELLOWS,DARK,PICT,ROOF,GLOW,PANE,BOX}=TRAMS;
 const FS_=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`flat in vec4 vHow;uniform sampler2D uSkylt; // vHow: how far open the doors are, right and left, and in one number the lamps (1 white, 0 red), which name it has (2 each) and where it goes (16)
void main(){
 vec3 v=uEye-vW,g=normalize(vN),fw=fwidth(vL)+1e-4;float far=length(v);v/=far;
 int k=int(vS.x+.5);vec3 n=dot(g,v)<0.?-g:g,c=vC.rgb,em=vec3(0.);float open=skyShare(vW,n),rough=.8,glass=0.,metal=0.,dusk=smoothstep(.4,1.,uGlow),x=vL.x,y=vL.y,z=vL.z,fy=fw.y,fz=fw.z,sx=x>0.?1.:-1.,alpha=1.;
 bool wall=k==${WALL},nose=k==${NOSE};float code=floor(vHow.z+.5),on=mod(code,2.),name=mod(floor(code/2.),8.),goal=floor(code/16.),part=wall?vC.y:0.;
 // The place in the picture with the signs has to be known before anything is decided. part: 0 one of the hanging ones, 1 the middle, 2 an end.
 vec2 uv=vC.xy;float sign1=0.;vec2 big=vec2(-1.);
 if(wall){float m=(z-vC.z)*sx;if(part>1.5){vec2 q=vec2(.5+m/1.9,(.92-y)/.38);sign1=step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5);uv=vec2((mod(name,3.)+clamp(q.x,.02,.98))/3.,(73.+34.*(floor(name/3.)+clamp(q.y,.04,.96)))/512.);}
  else if(part>.5){vec2 q=vec2(.5+m/3.5,(.98-y)/.5);sign1=step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5);uv=vec2(clamp(q.x,.002,.998),clamp(q.y,.02,.98)*72./512.);}}
 else if(nose){vec2 q=y>2.2?vec2(.5-x/1.5,(2.79-y)/.3):vec2(.5-x/.62,(1.-y)/.6);sign1=step(abs(q.x-.5),.5)*step(abs(q.y-.5),.5);q=clamp(q,.02,.98);uv=y>2.2?vec2((goal+q.x)*.5,(142.+q.y*58.)/512.):vec2(.75+q.x*.25,(344.+q.y*128.)/512.);}
 vec3 pict=texture(uSkylt,uv).rgb;
 const vec3 GREEN=vec3(.011,.2,.075),LIME=vec3(.36,.6,.05);
 if(wall||nose){
  float lid=smoothstep(2.93,3.03,y),low=1.-lid,seat=(z+20.)/.86,who=h21(vec2(floor(seat),part*7.+name+3.)),head=0.;
  c=GREEN;
  if(nose){float lift=.34*smoothstep(.75,.1,abs(vC.x));c=mix(c,LIME,cut0(y,.98-lift*.35,1.06-lift*.35,fy));}
  else{c=mix(c,LIME,cut0(y,.98,1.05,fy));if(part>1.5){float q=z*.8-y*.75;c=mix(c,LIME,max(cut0(q,.05,.3,fz),cut0(q,.5,.62,fz))*step(y,1.));}}   // a bright line under the windows, and two that lean near the ends
  float glow=(.014+.24*dusk)*(.3+.7*smoothstep(1.1,2.7,y));
  if(wall){
   float d=abs(abs(z)-1.5),q=part<.5?(sx>0.?vHow.x:vHow.y):0.,gap=q*.62,door=part<.5?1.:0.,leaf=door*cut0(d,gap,gap+.67,fz)*cut0(y,.34,2.78,fy),hole=door*cut0(d,-1.,gap,fz)*cut0(y,.34,2.76,fy)*step(.01,q);
   float win=cut0(y,1.09,2.86,fy),pane=win*cut0(y,1.15,2.52,fy)*(1.-band(z/1.5+(part<.5?.5:0.),.055,fz/1.5));c=mix(c,vec3(.006),win);
#if LEVEL<2
   if(fz<.13){vec2 h=vec2((fract(seat)-.5)*.86+.14*(who-.5),y-1.62-.12*who);head=step(.42,who)*max(1.-smoothstep(.105,.105+2.*fz,length(h)),1.-smoothstep(1.,1.+8.*fz,length(vec2(h.x/.23,(h.y+.33)/.22))));} // who sits by the window
#endif
   em+=vec3(1.,.76,.44)*pane*glow*(1.-.85*head)*low+vec3(.02,.014,.01)*head*pane;
   c=mix(c,GREEN*.4,door*cut0(d,-1.,gap+.7,fz)*cut0(y,.3,2.82,fy)*(1.-leaf));float in1=d-gap,lw=cut0(in1,.07,.6,fz)*cut0(y,.5,2.68,fy); // two leaves that slide out over the side, nearly all glass
   c=mix(c,mix(LIME,GREEN,.25),leaf);c*=1.-.8*leaf*cut0(in1,-1.,.018+fz*.4,fz);c=mix(c,vec3(.006),leaf*lw);pane=mix(pane,lw,leaf);em=mix(em,vec3(1.,.76,.44)*glow*lw,leaf);pane*=1.-hole;
   c=mix(c,vec3(.03,.028,.024),hole);em=mix(em,vec3(1.,.8,.52)*(.03+.15*smoothstep(3.,.8,y)*smoothstep(.33,.6,y))*(1.-.55*cut0(d,-1.,.02,fz)),hole);
   float text=smoothstep(.35,.65,pict.r)*sign1;c=mix(c,vec3(.8),text);glass=pane*low;
  }else{ // the end with the driver: a wide dark window with the sign where it goes in it, and the lamps under it
   float ax=abs(x),low1=1.08-.3*smoothstep(1.05,.2,ax)*step(abs(vC.x),.75),win=cut0(y,low1,2.88,fy);glass=win;c=mix(c,vec3(.005),win);
   em+=pict*pict*sign1*step(2.2,y)*(.7+.9*dusk)*step(abs(vC.x),.8);
   float bird1=smoothstep(.35,.65,pict.r)*sign1*step(y,1.)*(1.-win)*step(abs(vC.x),.5);c=mix(c,vec3(.8),bird1);
#if LEVEL<2
   if(abs(vC.x)<.7&&fw.x<.08){vec2 h=vec2(x+.12,y-1.98);float cap=step(.03,h.y)*step(length(h),.15),face1=1.-smoothstep(.12,.13+fw.x,length(h*vec2(1.12,.9))),coat1=1.-smoothstep(1.,1.08,length(vec2(h.x/.31,(h.y+.55)/.42)));coat1*=step(y,1.86);
    vec3 man=mix(vec3(.012,.03,.022)*coat1,vec3(.24,.14,.095),face1);man=mix(man,vec3(.01,.035,.02),cap);em+=man*(.32+.5*dusk)*max(coat1,face1)*(1.-sign1*step(2.2,y));} // the driver, in a cap
   em+=vec3(.4,.5,.46)*.02*cut0(abs(x*.55+(y-1.2)*.8-.25),-1.,.012,fw.x)*step(y,2.1)*win; // (a wiper)
#endif
   float strip=cut0(ax,.62,1.16,fw.x)*cut0(y,.8+.1*smoothstep(.6,1.2,ax),.88+.1*smoothstep(.6,1.2,ax),fy)*step(.12,abs(vC.x));c=mix(c,vec3(.01),cut0(ax,.56,1.24,fw.x)*cut0(y,.72,1.04,fy)*(1.-win));
   em+=strip*(on>.5?vec3(1.,.96,.88)*(1.6+2.4*dusk):vec3(1.,.02,.012)*(.9+1.2*dusk));c=mix(c,vec3(.2),strip);}
  c=mix(c,vec3(.02,.021,.022),cut0(y,-1.,.3,fy)*(1.-glass));                                     // the skirt
#if LEVEL==0
  c*=1.-.3*low*(1.-glass)*(1.-sign1)*band(z/2.05,.006,fz/2.05);
#endif
  vec3 top=mix(vec3(.2,.215,.22),GREEN*.8,cut0(abs(x),1.02,2.,fw.x))*(.86+.2*vnoise(vL.xz*vec2(2.,.7)));c=mix(c,top,lid);glass*=low;rough=mix(mix(.3,.62,lid),.05,glass);
  c=mix(c,vec3(.09,.078,.06),.22*(1.-smoothstep(.3,1.1,y)));open*=.42+.58*smoothstep(.1,1.4,y);
 }else if(k==${BELLOWS}){c=vec3(.02,.021,.022)*(1.-.6*band(z/.105,.4,fz/.105));open*=.6;}
 else if(k==${DECK}){ // vC: how far it is from its edge by the track, and how far along the line
  float d=vC.x,s=vC.y,w=fwidth(d)+1e-4,ws=fwidth(s)+1e-4;vec2 p=vec2(d,s)/.5,f=vec2(w,ws)/.5;p.y+=.5*mod(floor(p.x),2.);float fine=1.-smoothstep(.3,1.,max(f.x,f.y));c=vec3(.3,.29,.275);c*=1.+fine*.2*(h21(floor(p))-.5);c*=1.-.4*fine*max(band(p.x,.04,f.x),band(p.y,.03,f.y));c*=.84+.3*vnoise(vW.xz*.6);
  c=mix(c,vec3(.42,.41,.39),cut0(d,-1.,.2,w));c=mix(c,vec3(.8,.8,.77)*(.86+.2*vnoise(vW.xz*3.)),cut0(d,.2,.3,w));float tac=cut0(d,.55,.85,w);c=mix(c,vec3(.62,.6,.55)*(1.-.4*band(s/.09,.5,ws/.09)),tac);c*=1.-.25*step(2.63,d);}
 else if(k==${SIDE}){c*=.78+.4*vnoise(vec2(z+x,y*2.)*1.3);open*=.5+.5*smoothstep(0.,.5,y);}
 else if(k==${ROOF}){float s=vC.y/.42,f=fwidth(vC.y)/.42;c=vec3(.03,.085,.052)*(1.-.4*band(s,.08,f))*(.8+.4*vnoise(vW.xz*.9));rough=.45;}
 else if(k==${PICT}){c=pict*pict*.8;em=pict*pict*vC.z*(.3+.8*dusk);rough=.35;}
 else if(k==${GLOW}){c=vec3(.6);em=vec3(1.,.93,.78)*(.5+1.9*dusk);}
 else if(k==${PANE}){float e2=pow(1.-max(dot(n,v),0.),3.),dots=band(y/.05,.4,fy/.05)*cut0(y,1.62,1.74,fy);alpha=.2+.6*e2;c=mix(vec3(.12,.18,.17),vec3(.7),dots);alpha=mix(alpha,.7,dots);glass=1.;rough=.1;}
 else if(k==${BOX}){c*=1.-.45*band(z/.16,.35,fz/.16)*step(abs(g.y),.4);c*=.85+.3*vnoise(vL.xz*2.);rough=.55;}
 else if(k==${GLOSS})rough=.35;
 else if(k==${DARK}){rough=.6;open*=.4;}
#if LEVEL==0
 c=surf(c,n,vW,v,rough,metal,open)+em;
#else
 float e=1.-max(dot(n,v),0.),e2=e*e;c=(rough<.6?surf(c,n,vW,v,max(rough,.16),metal,open)+uSkyCol*glass*(.05+.45*e2*e)*smoothstep(-.1,.5,reflect(-v,n).y):litBy(c,n,vW,0.,60.,open))+em;
#endif
 o=vec4(tone(fogged(c,vW))*alpha,alpha);
}`.replaceAll('cut0(','cover(');
 // ---- The tram: its outline as [half as wide, how high] with the way out from each corner, pulled along it.
 const P=[[1.17,.16],[1.28,.24],[1.32,.5],[1.325,1.2],[1.325,2.1],[1.3,2.7],[1.2,3],[.96,3.19],[.5,3.25],[0,3.26]].map((p,k,l)=>{if(k===l.length-1)return [...p,0,1];const a=l[Math.max(0,k-1)],b=l[k+1],w=Math.hypot(b[0]-a[0],b[1]-a[1]);return [...p,(b[1]-a[1])/w,(a[0]-b[0])/w];});
 const smooth=(m,q)=>{for(const k of [0,1,2,0,2,3])m.v(q[k][0],q[k][1],q[k][2]);},pale=[.33,.345,.35],dark=[.018,.018,.02],green=[.011,.2,.075];
 const body=(m,z0,z1,part,text)=>{const n=Math.ceil((z1-z0)/3),col=[0,part,text];m.as(WALL);for(let i=0;i<n;i++)for(const s of [-1,1])for(let k=1;k<P.length;k++){const at=(p,z)=>[[s*p[0],p[1],z],[s*p[2],p[3],0],col],a=mix(z0,z1,i/n),b=mix(z0,z1,(i+1)/n);smooth(m,[at(P[k-1],a),at(P[k-1],b),at(P[k],b),at(P[k],a)]);}};
 const lid=(m,z,n)=>{m.as(DARK);const L=[...P,...P.slice(0,-1).reverse().map(p=>[-p[0],p[1]])];for(let k=1;k<L.length-1;k++)for(const q of [L[0],L[k],L[k+1]])m.v([q[0],q[1],z],[0,0,n],dark);};
 const folds=(m,z0,z1)=>{const Q=P.map(p=>[p[0]*.93,.3+(p[1]-.16)*.92]),L=[...Q,...Q.slice(0,-1).reverse().map(p=>[-p[0],p[1]])];m.as(BELLOWS);for(let k=0;k<L.length;k++){const a=L[k],b=L[(k+1)%L.length],w=Math.hypot(b[0]-a[0],b[1]-a[1])||1,N=[(b[1]-a[1])/w,(a[0]-b[0])/w,0],c=[.02,.02,.02];smooth(m,[[[a[0],a[1],z0],N,c],[[a[0],a[1],z1],N,c],[[b[0],b[1],z1],N,c],[[b[0],b[1],z0],N,c]]);}};
 const under=(m,z0,z1)=>{m.as(DARK).box(-1.12,.05,z0,1.12,.3,z1,dark);};
 const cab=(()=>{const m=new Mesh(),Z=2.25,N=14,top=3.26,last=P.length-1;body(m,-4,Z,2,-2.7);lid(m,-4,-1);under(m,-2.6,2.2);
  // The nose: deepest just over the lamps, from where the window leans far back.
  const deep=y=>y<.95?1.95-.5*((.95-y)/.8)**2:mix(1.95,.12,((y-.95)/(top-.95))**1.55),at=(i,k)=>{const a=(i/N-.5)*Math.PI,p=P[k],s=Math.sin(a),c=Math.abs(Math.cos(a));return [p[0]*Math.sign(s)*Math.abs(s)**.62,p[1],Z+deep(p[1])*c**.66];};
  const nor=(i,k)=>{if(i<1||i>=N)return [Math.sign(i-N/2)*P[k][2],P[k][3],0];const a=at(i-1,k),b=at(i+1,k),e=at(i,Math.max(0,k-1)),f=at(i,Math.min(last,k+1)),u=b.map((q,j)=>q-a[j]),w=f.map((q,j)=>q-e[j]),r=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...r)||1;return k===last?[0,1,.1]:r.map(q=>q/l);};
  m.as(NOSE);for(let i=0;i<N;i++)for(let k=1;k<=last;k++){const q=(a,b)=>[at(a,b),nor(a,b),[a/N*2-1,0,0]];smooth(m,[q(i,k-1),q(i+1,k-1),q(i+1,k),q(i,k)]);}
  m.as(BOX).box(-.92,3.18,-3.5,.92,3.52,-1.1,pale,0,0,0,.93);m.box(-.8,3.18,-.7,.8,3.42,1.2,pale,0,0,0,.9);
  for(const s of [-1,1]){m.as(GLOSS).beam([s*1.3,2.72,2.5],[s*1.56,2.6,2.78],.025,dark);m.box(s*1.56-.05,2.12,2.72,s*1.56+.05,2.62,2.86,dark);} // the mirrors
  return m.build();})();
 const hung=(()=>{const m=new Mesh();body(m,-2.73,2.73,0,0);for(const s of [-1,1]){lid(m,s*2.73,s);folds(m,s>0?2.73:-3.25,s>0?3.25:-2.73);}m.as(BOX).box(-.95,3.18,-2.3,.95,3.58,-.25,pale,0,0,0,.94);m.box(-.95,3.18,.1,.95,3.58,2.3,pale,0,0,0,.94);under(m,-2.4,2.4);return m.build();})();
 const middle=(()=>{const m=new Mesh(),a=[.035,.036,.038],b=[.16,.06,.04];body(m,-1.98,1.98,1,0);lid(m,-1.98,-1);lid(m,1.98,1);under(m,-1.6,1.6);
  m.as(PAINT);m.box(-.6,3.2,-1.1,.6,3.42,1.05,a);for(const s of [-1,1])m.beam([s*.4,3.4,.85],[0,4.35,-.72],.035,a);m.beam([0,4.35,-.72],[0,5.24,.22],.035,b);for(const z of [.1,.34]){m.beam([-.62,tramWire-.04,z],[.62,tramWire-.04,z],.03,a);for(const s of [-1,1])m.beam([s*.62,tramWire-.04,z],[s*.86,tramWire-.2,z],.025,a);}m.beam([0,5.24,.1],[0,5.24,.34],.03,a);return m.build();})(); // with what reaches up to the wire
 const flat=[cab,hung,middle];
 // ---- What stands still, in pieces of the line of so many metres: the platforms with what is on them, and the poles.
 const SEG=110,still=Array.from({length:12},()=>new Mesh()),panes=tramStops.map(()=>new Mesh()),R=tramRoad,o=[0,0],lamps=[],steel=[.028,.05,.042],wood=[.3,.16,.075],stone=[.3,.29,.27];
 const spot=(side,s,a,y=0)=>{R.at(s,side*(R.half(s)+a),o);return [o[0],y,o[1]];};
 Object.assign(thingKinds,{kur:[1.25,'Väderskyddet vann.'],stolpe:[1.3,'Spårvagnsstolpen vann.']});
 const board=(m,p,yaw,w,y0,y1,r,glow)=>{const X=Math.cos(yaw),Z=-Math.sin(yaw),n=[Math.sin(yaw),0,Math.cos(yaw)];m.as(PICT);smooth(m,[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[[p[0]-X*(u-.5)*w+n[0]*.012,y1+(y0-y1)*v,p[2]-Z*(u-.5)*w+n[2]*.012],n,[mix(r[0],r[2],u),mix(r[1],r[3],v),glow]]));};
 tramStops.forEach((q,i)=>{for(const side of [-1,1]){
  const m=still[Math.floor((q.from+q.to)/2/SEG)],L=[q.from,q.from+2.5],n=Math.ceil((q.to-q.from-5)/4);for(let k=1;k<=n;k++)L.push(q.from+2.5+(q.to-q.from-5)*k/n);L.push(q.to);const up=[0,1,0],E=tramEdge,B=tramDeep,F=B+.55;
  for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k],h=tramDeckAt(q,a),j=tramDeckAt(q,b),deck=(s,w,y)=>[spot(side,s,w,y+.002),up,[w-E,s,0]];m.as(DECK);smooth(m,[deck(a,E,h),deck(b,E,j),deck(b,B,j),deck(a,B,h)]);smooth(m,[deck(a,B,h),deck(b,B,j),deck(b,F,.015),deck(a,F,.015)]);
   m.as(SIDE).quad(spot(side,a,E,-.3),spot(side,b,E,-.3),spot(side,b,E,j),spot(side,a,E,h),stone);}
  // The shelter: a roof on three posts along the back, glass behind and at the ends, a bench, a timetable, and the name of the stop along the edge of the roof.
  const Y=tramLow,roof1=tramRoofs[i*2+(side>0?1:0)],{mid,long}=roof1,yaw=R.yaw(mid),face=yaw-side*Math.PI/2,box=(s,a,ds,da,y0,y1,col,kind=GLOSS)=>{const e=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[s+u*ds,a+v*da]),low=e.map(p=>spot(side,p[0],p[1],y0)),top=e.map(p=>spot(side,p[0],p[1],y1));m.as(kind);for(let k=0;k<4;k++){const j=(k+1)%4;m.quad(low[k],low[j],top[j],top[k],col);}m.quad(...top,col);m.quad(...low,col);};
  const put=(kind,s,a,ds,da,y0,y1)=>{const p=spot(side,s,a);stand(kind,p[0],p[2],R.yaw(s),da,ds,y0,y1);};
  for(const s of [-2.6,0,2.6,...long?[-10.6,-6.6,6.6,10.6]:[]]){box(mid+s,3.86,long?.075:.05,long?.075:.05,Y-.1,TRUNDER,steel);put('kur',mid+s,3.86,.06,.06,0,TRUNDER);if(long)box(mid+s,3.55,.05,1.3,TRUNDER-.14,TRUNDER,steel);}
  {const {a0,a1}=roof1,s0=roof1.s0-mid,s1=roof1.s1-mid,c=[[s0,a0],[s1,a0],[s1,a1],[s0,a1]].map(([s,a])=>spot(side,mid+s,a,TRTOP)),d=c.map(p=>[p[0],TRUNDER,p[2]]);m.as(ROOF);smooth(m,c.map((p,k)=>[p,up,[0,k===0||k===3?0:s1-s0,0]]));m.as(PAINT);m.quad(...d,long?[.36,.2,.1]:[.4,.4,.38]);for(let k=0;k<4;k++){const j=(k+1)%4;m.quad(d[k],d[j],c[j],c[k],steel);}if(long)for(const s of [-8.6,-3.4,3.4,8.6]){const e=[[-.7,3],[.7,3],[.7,3.12],[-.7,3.12]].map(([u,a])=>spot(side,mid+s+u,a,TRUNDER-.01));m.as(GLOW).quad(...e,[.6,.6,.6]);const p=spot(side,mid+s,3.05);lamps.push([p[0],p[2]]);}}
  {const a=roof1.a0;box(mid,a+.02,2.25,.03,TRTOP,TRTOP+.44,[.01,.1,.055],PAINT);board(m,spot(side,mid,a-.015),face,4.3,TRTOP+.03,TRTOP+.42,tramSign.stop(i),.45);board(m,spot(side,mid,a+.055),face+Math.PI,4.3,TRTOP+.03,TRTOP+.42,tramSign.stop(i),.45);}
  {const g=panes[i].as(PANE),N=[Math.sin(face),0,Math.cos(face)],T=[Math.sin(yaw),0,Math.cos(yaw)],sheet=(a,b,n)=>smooth(g,[[a,Y+.12],[b,Y+.12],[b,2.6],[a,2.6]].map(([p,y])=>[[p[0],y,p[2]],n,[0,0,0]]));sheet(spot(side,mid-2.55,3.86),spot(side,mid-.05,3.86),N);sheet(spot(side,mid+.05,3.86),spot(side,mid+2.55,3.86),N);for(const s of [-2.6,2.6]){sheet(spot(side,mid+s,3.8),spot(side,mid+s,2.75),T);put('kur',mid+s,3.3,.03,.55,Y,2.45);box(mid+s,2.72,.03,.03,Y-.05,TRUNDER,steel);}put('kur',mid,3.86,2.6,.03,Y,2.45);}
  box(mid-1.1,3.5,1.1,.2,Y+.42,Y+.47,wood,PAINT);for(const s of [-1.9,-.3])box(mid+s,3.5,.04,.16,Y,Y+.42,steel,DARK);put('bench',mid-1.1,3.5,1.1,.2,Y,Y+.47);
  box(mid+1.35,3.8,.62,.03,1.02,1.86,steel);board(m,spot(side,mid+1.35,3.765),face,1.16,1.06,1.82,tramSign.info,.8);
  // Two lamps, a bench under the open sky, a bin, and at the end where the driver stops a post with the mark of the tramway.
  for(const s of long?[q.from+2.6,q.to-4.6]:[q.from+5,q.to-5]){box(s,3.8,.055,.055,Y-.1,4.5,steel);box(s,3.25,.09,.62,4.5,4.58,steel);const e=[[-.07,2.7],[.07,2.7],[.07,3.7],[-.07,3.7]].map(([u,a])=>spot(side,s+u,a,4.495));m.as(GLOW).quad(...e,[.6,.6,.6]);put('pillar',s,3.8,.06,.06,0,4.5);const p=spot(side,s,2.8);lamps.push([p[0],p[2]]);}
  {const s=mid+(side>0?-7.5:7.5);box(s,3.6,.9,.2,Y+.42,Y+.47,wood,PAINT);box(s,3.8,.9,.03,Y+.55,Y+.9,wood,PAINT);for(const e of [-.7,.7]){box(s+e,3.6,.04,.16,Y,Y+.42,steel,DARK);box(s+e,3.84,.03,.03,Y,Y+.9,steel,DARK);}put('bench',s,3.65,.9,.25,Y,Y+.9);box(mid+(side>0?4.2:-4.2),3.7,.2,.2,Y,Y+.85,[.012,.11,.05]);put('bench',mid+(side>0?4.2:-4.2),3.7,.2,.2,Y,Y+.85);}
  {const s=side>0?q.to-1.2:q.from+1.2,p=spot(side,s,3.3);box(s,3.3,.04,.04,-.1,3.3,steel);put('sign',s,3.3,.04,.04,0,3.3);box(s,2.98,.03,.3,2.66,3.28,steel);for(const t of [0,Math.PI])board(m,spot(side,s+(t?-.02:.02),2.98),R.yaw(s)+t,.56,2.69,3.25,tramSign.mark,.7);}
 }});
 // At the end of the line: two buffers.
 for(const side of [-1,1]){const p=spot(side,.6,0),y=R.yaw(0),r=[Math.cos(y),-Math.sin(y)],m=still[0];m.as(PAINT);for(const e of [-.75,.75])m.box(p[0]+r[0]*e-.09,-.1,p[2]+r[1]*e-.09,p[0]+r[0]*e+.09,.75,p[2]+r[1]*e+.09,steel);m.beam([p[0]-r[0]*1.1,.62,p[2]-r[1]*1.1],[p[0]+r[0]*1.1,.62,p[2]+r[1]*1.1],.13,[.55,.03,.02]);stand('stolpe',p[0],p[2],y,1.1,.15,0,.8);}
 // The poles stand to the left of the tracks with an arm over both, close together where the line bends; over a street there is none, and where one would be in the way it stands a few steps off.
 const holds=[],crossings=[];for(const w of lundRoads.lanes)if(w.street)for(let k=0;k<w.P.length;k+=2){const q=R.find(w.P[k],w.P[k+1],12);if(q)crossings.push([w.P[k],w.P[k+1],w.street.w/2+.6]);}
 const ways=[];for(const p of LUND.paths)for(const e of p.over)if(e.tram)ways.push([p,e]);
 const place=(s,side)=>{const at=tramStops.some(q=>s>q.from-.5&&s<q.to+.5);if(at)return null;const p=spot(side,s,tramWide+.72),x=p[0],z=p[2];if(houseAt(x,z)||housesAt(x,z).some(h=>houseEdge(h,x,z).d<.5)||crossings.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]))return null;
  for(const [w,e] of ways)if(Math.hypot(e.x-x,e.z-z)<9)for(let t=e.at-e.half-1;t<e.at+e.half+1;t+=.5){walkSpot(w,t);if(Math.hypot(spotX-x,spotZ-z)<w.w/2+.7)return null;}
  for(const l of lundCells.get(Math.floor(x/tile),Math.floor(z/tile))?.trees||[])if(Math.hypot(l.x-x,l.z-z)<1)return null;return [x,z];};
 for(let s=.2,last=-99;s<1240;){
  let hit=null,near=s;for(let e=0;e<16&&!hit;e+=.75)for(const u of e?[e,-e]:[0]){if(s+u<last+7||s+u<.2)continue;for(const side of [-1,1]){const p=place(s+u,side);if(p){hit=[s+u,side,...p];break;}}if(hit)break;}
  if(hit){const [S,side,x,z]=hit,m=still[Math.min(11,Math.floor(S/SEG))],top=6.75,ty=6.2,h=R.half(S),near1=[x,0,z],w=[-1,1].map(t=>{R.at(S,t*h,o);return [o[0],o[1]];}),far=side<0?w[1]:w[0],close=side<0?w[0]:w[1],l=Math.hypot(far[0]-x,far[1]-z),ux=(far[0]-x)/l,uz=(far[1]-z)/l,A=d=>[x+ux*d,z+uz*d];
   m.as(GLOSS).tube(x,-.3,.5,z,.15,.15,steel,0,0,0,8,true);m.tube(x,.5,top,z,.105,.075,steel,0,0,0,8,true);const end=A(l+.35);m.beam([x,ty,z],[end[0],ty+.1,end[1]],.045,steel);const tie=A(l*.72);m.beam([x,top-.06,z],[tie[0],ty+.09,tie[1]],.016,steel);
   for(const q of [close,far]){const d=Math.hypot(q[0]-x,q[1]-z),a=A(d-.55),b=A(d);m.as(DARK).beam([b[0],ty+.02,b[1]],[b[0],ty-.32,b[1]],.05,[.1,.034,.02]);m.beam([a[0],ty-.02,a[1]],[b[0],tramWire+.05,b[1]],.018,steel);m.beam([b[0],ty-.3,b[1]],[b[0],tramWire,b[1]],.012,steel);}
   stand('stolpe',x,z,0,.1,.1,0,top);stand('stolpe',x+ux*l/2,z+uz*l/2,Math.atan2(uz,-ux),l/2,.06,ty-.1,ty+.15);holds.push([S,w[0],w[1]]);last=S;}
  const k=clamp(Math.round(s),0,R.n-1);let bend=0;for(let i=0;i<26;i+=2)bend=Math.max(bend,Math.abs(R.bend[Math.min(R.n-1,k+i)]));s=(hit?Math.max(last,s-8):s)+clamp(Math.sqrt(3/Math.max(bend,1e-4)),11,33);}
 const settle=m=>{const D=m.d,own=hills.fit(Array.from({length:D.length/STRIDE},(_,k)=>k),(k,to)=>{to[0]=D[k*STRIDE];to[1]=D[k*STRIDE+2];},(a,b,t)=>{for(let k=0;k<STRIDE;k++)D.push(k===10?D[a*STRIDE+k]:mix(D[a*STRIDE+k],D[b*STRIDE+k],t));return D.length/STRIDE-1;},()=>.03),q=[];for(const c of own)for(let k=0;k<STRIDE;k++)q.push(D[c*STRIDE+k]);
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<q.length;k+=STRIDE){x0=Math.min(x0,q[k]);x1=Math.max(x1,q[k]);z0=Math.min(z0,q[k+2]);z1=Math.max(z1,q[k+2]);}m.d=q;m.build();m.x=(x0+x1)/2;m.z=(z0+z1)/2;m.r=Math.hypot(x1-x0,z1-z0)/2;m.clear();m.add(0,0,0,0,1,1,1,[0,0,0],MADE);m.upload();return m;}; // cut where the ground bends, so that it stands on it everywhere
 const stood=still.filter(m=>m.d.length).map(settle),clear1=panes.map(settle);
 // ---- The wires: one over each track, with a little sag, and one over either way through the switch.
 const wire=(()=>{const D=[],I=[],parts=[];let n=0;const span=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),from=I.length,m=5,at=t=>[mix(a[0],b[0],t),tramWire-4*t*(1-t)*Math.min(.16,l*.004),mix(a[1],b[1],t)];if(l>70)return;for(let k=0;k<m;k++){const p=at(k/m),q=at((k+1)/m);for(const [e,s] of [[0,-1],[0,1],[1,-1],[1,1]])D.push(...p,...q,e,s*.009);I.push(n,n+1,n+3,n,n+3,n+2);n+=4;}parts.push({from,n:I.length-from,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,r:l/2+2});};
  for(let k=1;k<holds.length;k++){span(holds[k-1][1],holds[k][1]);span(holds[k-1][2],holds[k][2]);}const e=s=>[-1,1].map(t=>{R.at(s,t*R.half(s),o);return [o[0],o[1]];}),a=e(41.5),b=e(65.5);span(a[0],b[1]);span(a[1],b[0]);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);[3,3,2].forEach((s,k)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,s,gl.FLOAT,false,32,[0,12,24][k]);});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,parts};})();
 // ---- The bed: one flat strip under both tracks, painted before the stains. 0 setts on the square and in the street for those on foot, 1 only rails where cars cross, 2 grass, 3 plates where a path crosses the grass.
 const bed=(()=>{
  const D=[],I=[],parts=[],cut=[[-1,0],[67.5,1],[79.5,0],[352.5,1],[374.5,2]],plates=[];let n=0;for(const [p,e] of ways){const s=e.tram[0][1];if(s>376&&s<930)plates.push([s-p.w/2-1.4,s+p.w/2+1.4]);}plates.sort((a,b)=>a[0]-b[0]);
  for(const [a,b] of plates){if(cut.at(-1)[0]>a){cut.at(-1)[0]=Math.max(cut.at(-1)[0],b);continue;}cut.push([a,3],[b,2]);}cut.push([R.len-1,9]);
  const strip=(s0,s1,kind,mid,wide,y)=>{let s=s0,k=0;while(true){const i=clamp(Math.round(s),0,R.n-1),h=R.half(s),half=mid?0:h,c=mid?mid(s)*h:0;for(const e of [-1,1]){R.at(s,c+e*(half+wide),o);D.push(o[0],y,o[1],s,e*(half+wide),half,kind);}n+=2;if(k++)I.push(n-4,n-3,n-2,n-3,n-1,n-2);if(s>=s1)break;s=Math.min(s1,s+(mid?1:Math.abs(R.bend[i])>.002?2:7));}};
  const close=from=>{const own=hills.fit(I.splice(from),(k,to)=>{to[0]=D[k*7];to[1]=D[k*7+2];},(a,b,t)=>{for(let k=0;k<7;k++)D.push(k===6?D[a*7+6]:mix(D[a*7+k],D[b*7+k],t));return n++;},()=>.018);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const k of own){I.push(k);x0=Math.min(x0,D[k*7]);x1=Math.max(x1,D[k*7]);z0=Math.min(z0,D[k*7+2]);z1=Math.max(z1,D[k*7+2]);}parts.push({from,n:own.length,x:(x0+x1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,z1-z0)/2});};
  for(let k=1;k<cut.length;k++)for(let a=cut[k-1][0];a<cut[k][0]-.01;){const b=Math.min(cut[k][0],a+90),from=I.length;strip(a,b,cut[k-1][1],null,1.75,.02);close(from);a=b;}
  {const from=I.length,x=s=>Math.cos(clamp((s-40.5)/26,0,1)*Math.PI);strip(40.5,66.5,4,x,.95,.0225);strip(40.5,66.5,4,s=>-x(s),.95,.0225);close(from);}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,parts,count:I.length/3};})();
 const BED_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec4 aAt;uniform mat4 uVP;out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;
void main(){vW=aPos;vN=vec3(0.,1.,0.);vL=aAt.xyz;vS=vec3(0.);vC=vec4(1.);vSeed=aAt.w;vA=1.;gl_Position=uVP*vec4(aPos,1.);}`;
 const BED_FS=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`
void main(){
 float s=vL.x,d=vL.y,ps=fwidth(s)+1e-4,pv=fwidth(d)+1e-4,px=max(ps,pv),u=abs(d),t=abs(u-vL.z),r=t-.7525,E=vL.z+1.62,a=0.,spec=0.;int k=int(vSeed+.5);vec2 p=vW.xz;vec3 c=vec3(.03);float fine=vnoise(p*6.3),wide=vnoise(p*.7),rim=cover(u,-1.,E,pv);
 if(k==0){ // small setts between the rails and a row of long stones along the edge
  vec2 q=vec2(s/.21,d/.13);q.x+=.5*mod(floor(q.y),2.);float near=1.-smoothstep(.25,.9,max(ps/.21,pv/.13));c=mix(vec3(.2,.19,.178),vec3(.265,.25,.23),wide)*(.86+.28*fine);c*=1.+near*.55*(h21(floor(q))-.5);c*=1.-.5*near*max(band(q.x,.1,ps/.21),band(q.y,.13,pv/.13));
  float row=cover(u,E-.24,E,pv);c=mix(c,vec3(.34,.33,.31)*(.8+.3*fine)*(1.-.45*band(s/.62,.03,ps/.62)),row);c*=1.-.4*cover(abs(u-E+.24),-1.,.012,pv);a=rim;}
 else if(k==2){ // grass, with a kerb of concrete outside it and beside each rail
  float kerb=cover(u,E-.13,E,pv),strip=cover(abs(r),-1.,.15,pv);c=mix(vec3(.05,.075,.02),vec3(.085,.09,.03),smoothstep(.35,.75,wide))*(.7+.6*fine);a=.62*rim*smoothstep(0.,.3,fine+.35);c=mix(c,vec3(.27,.26,.24)*(.75+.4*fine),max(kerb,strip));a=max(a,max(kerb,strip));}
 else if(k==3){c=vec3(.15,.147,.142)*(.8+.3*wide+.15*fine);c*=1.-.45*max(band(s/1.5,.012,ps/1.5),cover(abs(u-vL.z+1.),-1.,.014,pv));a=rim;}
 float joint=cover(abs(r),-1.,.085,pv);c=mix(c,vec3(.022),joint*(k==1?.75:1.));a=max(a,joint*(k==1?.8:1.));                       // what the rail lies in
 float head=cover(r,-.028,.034,pv),lip=cover(r,-.088,-.07,pv),groove=cover(r,-.07,-.028,pv);c=mix(c,vec3(.42,.43,.45)*(.8+.3*fine),head);c=mix(c,vec3(.2,.19,.18),lip);c=mix(c,vec3(.006),groove);spec=head*.8;
 if(a<.01)discard;c=litBy(c,vec3(0.,1.,0.),vW,spec,50.,texture(uOpen,p*(1./672.)).w);o=vec4(tone(fogged(c,vW))*a,a);
}`;
 const programs=[],bound=p=>{bindPicture(20,512,512,tramSheet,gl.CLAMP_TO_EDGE);gl.uniform1i(p.u.uSkylt,20);},warm=k=>programs[k]||(programs[k]=[program(VS,FS_(),k),program(BED_VS,BED_FS(),k)]);
 const seen=(m,far,h=4)=>Math.hypot(m.x-camera.x,m.z-camera.z)<far+m.r&&inView(m.x,h,m.z,m.r+h),reach=()=>sight.blocks*tile,five=fiveOf();
 const run=(list,far)=>{let from=-1,to=0;const lay=()=>{if(from>=0)gl.drawElements(gl.TRIANGLES,to-from,gl.UNSIGNED_INT,from*4);};for(const c of list){if(!seen(c,far,1))continue;if(c.from===to&&from>=0){to+=c.n;continue;}lay();from=c.from;to=from+c.n;}lay();};
 return {warm,flat,stood,holds,lamps,bed,clear(){},upload(){},
  draw(at){ // the rails and their bed, among the stains
   if(!at&&!bed.parts.some(c=>seen(c,reach(),1)))return;lightUniforms(warm(gfx)[1]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bed.vao);if(at)gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);else run(bed.parts,reach());gl.disable(gl.BLEND);gl.useProgram(progMesh.p);},
  stand(at){
   const own=at?[]:stood.filter(m=>seen(m,reach()));if(!at&&!own.length&&!flat.some(m=>m.n))return;const p=warm(gfx)[0];lightUniforms(p);bound(p);if(at){gl.bindVertexArray(stood[0].vao);gl.drawArraysInstanced(gl.TRIANGLES,0,3,1);}else{for(const m of flat)m.draw();for(const m of own)m.draw();}gl.useProgram(progMesh.p);},
  over(){ // the wires and the panes of the shelters, after all that is solid
   const p=lundRails.warm(gfx)[2],far=gfx?150:260;if(wire.parts.some(c=>seen(c,far))){gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,viewM);gl.uniform4f(p.u.uCam,camera.x,camera.y,camera.z,1/scale/(density||1));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(wire.vao);run(wire.parts,far);gl.disable(gl.BLEND);}
   const own=clear1.filter(m=>seen(m,gfx?70:110));if(own.length){const q=warm(gfx)[0];lightUniforms(q);bound(q);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(const m of own)m.draw();gl.depthMask(true);gl.disable(gl.BLEND);}gl.useProgram(progMesh.p);},
  shade(){for(const m of flat)m.draw();},shadeStill(M){for(const m of stood)if(throwsInto(M,m.x,3,m.z,m.r+3)){gl.useProgram(progDepth.p);m.draw();}},
  fill(t){ // the trams as they are at t: in a replay that is a moment ago
   for(const m of flat)m.clear();const far=reach()+12,now=t===lundTrains.clock;
   for(const r of lundTrams.runs){
    const mid=r.at[2];if(Math.abs(mid.x-camera.x)>far+20||Math.abs(mid.z-camera.z)>far+20)continue;let at=r.at,doors=r.doors,ahead=r.ahead;if(!now){const q=tramWhere(r,t);doors=q.doors;ahead=q.ahead;at=tramBend(q.way,q.u,five);}
    for(const c of r.cars){
     const k=ahead?4-c.p:c.p,e=at[k];if(!inView(e.x,2,e.z,6))continue;const lone=e.yaw+(ahead?Math.PI:0),yaw=lone+(c.p===4?Math.PI:0),m=flat[c.p%4===0?0:c.p===2?2:1]; // lone: which way it stands, whatever way it goes
     const platform=t<r.t0?1:t<r.t0+STAY?r.home?-1:1:-1; // on which side of it, as it stands, the platform is: 1 right
     m.add(e.x,0,e.z,yaw,1,1,1,[platform>0?doors:0,platform<0?doors:0,(k===0?1:0)+r.look*2+(ahead?16:0)],MADE);
     for(const h of c.mess){const f=c.p===4?-1:1;coat(m,1.9,tramTop,h.x*f,h.z*f,h.dir+(c.p===4?Math.PI:0),h.n,h.t,h.hot);}
     const l=c.len/2;if(fastest)blob(e.x+shadeX*1.7,.09,e.z+shadeZ*1.7,2,l+.6,e.yaw,.75);else blob(e.x,.09,e.z,1.5,l+.2,e.yaw,-.8);}}}};
})();
lundTramway.warm(gfx);decals.unshift(lundTramway);rehearsals.push([()=>lundTramway.warm(gfx)[0],at=>lundTramway.stand(at)],[()=>lundTramway.warm(gfx)[1],at=>lundTramway.draw(at)]);
{const old=warmLevel;warmLevel=n=>{lundTramway.warm(n);return old(n);};}
{const old=drawTrees;drawTrees=M=>{if(!M)lundTramway.stand();old(M);};}
{const old=drawShadowStatics;drawShadowStatics=M=>{old(M);lundTramway.shadeStill(M);};}
{const old=warmth.draw;warmth.draw=function(...a){if(!a.length)lundTramway.over();return old.apply(this,a);};}
moving.push(...lundTramway.flat);shadowCasters.push({draw:lundTramway.shade});
// ---- The trams among the other vehicles. Close to the bird each part of one is among `cars`, so aim, hits, stains and crashes work as with a bus; but it goes on, whatever happens to it.
{const old=traffic;traffic=()=>{old();lundTrams.move();for(const r of lundTrams.runs)for(const c of r.cars)if(Math.abs(c.x-bird.x)<170&&Math.abs(c.z-bird.z)<170)cars.push(c);};}
const withoutTrams=f=>(...a)=>{const all=cars;if(!all.some(c=>c.tram))return f(...a);cars=all.filter(c=>!c.tram);try{return f(...a);}finally{cars=all;}};
slips=withoutTrams(slips);buildMoving=withoutTrams(buildMoving);
{const old=drawSignals;drawSignals=()=>{old();const t=elapsed+trainsBack;lundTramway.fill(rewound||Math.abs(t-lundTrains.clock)<.06?t:lundTrains.clock);};}
{const old=carContact;carContact=(c,x,y,z,r=0)=>{
  if(!c.tram)return old(c,x,y,z,r);const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,side=dx*k-dz*s,on=dx*s+dz*k,top=tramTop-.35*Math.min(1,Math.abs(side)/tramWide)**4;
  const D=[tramWide+r-Math.abs(side),c.len/2+.2+r-Math.abs(on),top+r-y];if(Math.min(...D)<0||y<.05-r)return null;const end=on>0?c.k===0:c.k===4,cause='Spårvagnen vann.'; // (only the ends of the whole tram are ends)
  if(end&&D[1]<D[0]&&D[1]<D[2])return {n:[Math.sign(on)*s,0,Math.sign(on)*k],depth:D[1],car:true,cause,head:on>0?c.speed:0};
  return D[2]<D[0]?{n:[0,1,0],depth:D[2],car:true,cause}:{n:[Math.sign(side)*k,0,-Math.sign(side)*s],depth:D[0],car:true,cause};};}
{const old=onRoof;onRoof=(c,x,z)=>{if(!c.tram)return old(c,x,z);const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,l=c.len/2-.3,side=clamp(dx*k-dz*s,-1,1),on=clamp(dx*s+dz*k,-l,l);return [c.x+side*k+on*s,c.z-side*s+on*k];};}
{const old=carIn,five=[0,1,2,3,4].map(()=>({x:0,z:0,yaw:0}));carIn=(c,t)=>{if(!c.tram)return old(c,t);const q=tramWhere(c.run,lundTrains.clock+t),e=tramBend(q.way,q.u,five)[q.ahead?4-c.p:c.p];goneX=e.x-c.x;goneZ=e.z-c.z;};}
{const old=crashCar;crashCar=(c,...a)=>{if(!c.tram)return old(c,...a);if(elapsed-(c.bumped??-9)<1&&elapsed>=c.bumped)return;c.bumped=elapsed;crunch();shake=Math.max(shake,.4);scares.push({x:bird.x,z:bird.z,t:elapsed});if(scares.length>8)scares.shift();};} // nothing stops a tram
const tramSays=['PLING PLING!','ERSÄTTNINGSBUSS!','NÄSTA: TVÄTTHALLEN!','DEN VAR JU NYTVÄTTAD!','VI STÅR STILLA PÅ GRUND AV DUVA!','DEN KOSTADE EN MILJARD!','STIG AV I MITTEN!'];
{const old=soilCar;soilCar=(c,x,z,p)=>{
  if(!c.tram)return old(c,x,z,p);if(c.mess.length>5)c.mess.shift();soil(c,c.mess,x,z,p,1.1,c.len/2-.2);const h=c.mess.at(-1),r=c.run;if(r.ahead){h.x=-h.x;h.z=-h.z;h.dir+=Math.PI;} // (kept as it stands, not as it goes: it goes back the other way)
  if(r.soiled!==run){r.soiled=run;for(const e of r.cars)e.soiled=run;crunch();shake=Math.max(shake,.25);scares.push({x:c.x,z:c.z,t:elapsed});if(scares.length>8)scares.shift();carsHit++;run.buses++;award(40,'SPÅRVAGNSTRÄFF',p,0,[c.x,4.9,c.z]);bubble(c.x,4.7,c.z,tramSays[((r.n*3+c.p)%tramSays.length+tramSays.length)%tramSays.length]);} // (each tram counts once in a flight)
  const [rx,rz]=onRoof(c,x,z);splashAt(rx,tramTop,rz,p.big?9:4,p);splat(x,tramTop,z);};}
{const old=carUnder;carUnder=(...a)=>{const all=cars;if(!all.some(c=>c.tram&&c.soiled===run))return old(...a);cars=all.filter(c=>!c.tram||c.soiled!==run);try{return old(...a);}finally{cars=all;}};}
// One sign for each tram, on the part of it that is nearest, as long as it pays.
{const old=drawThreats;drawThreats=()=>{old();if(!cars.some(c=>c.tram))return;const near=new Map(),far=c=>Math.hypot(c.x-bird.x,c.z-bird.z);for(const c of cars)if(c.tram&&c.soiled!==run&&(!near.has(c.run)||far(c)<far(near.get(c.run))))near.set(c.run,c);hiddenCars??=cars;cars=cars.filter(c=>!c.tram||near.get(c.run)===c);};}
{const old=lookRound;lookRound=(D,far)=>{old(D,far);const [x,y,z]=D.o;if(y<13)for(const c of cars)if(c.tram&&!dollNear.cars.includes(c)&&Math.hypot(c.x-x,c.z-z)<8+far)dollNear.cars.push(c);};}
{const old=nightLights;nightLights=()=>{withoutTrams(old)();for(const r of lundTrams.runs){const c=r.cars[r.ahead?4:0];if(Math.abs(c.x-camera.x)<140&&Math.abs(c.z-camera.z)<140&&!(r.way.end===r.u))headBeams(c,4.1,.95,.85);}
  for(const [x,z] of lundTramway.lamps)if(Math.abs(x-camera.x)<110&&Math.abs(z-camera.z)<110)pool(x,tramLow+.04,z,0,5,5.5,[.08,.064,.038]);};}
// ---- Its sound: a hum that climbs with the speed, the wheels in the rails, a squeal where the line bends, and the bell: before it leaves, before it crosses a street, and when somebody sits in front of it.
{
 let set=null;const ding=(near,d=0)=>{for(const k of [0,.17])for(const [f,g,l] of [[1865,.05,.5],[2790,.024,.3],[4700,.012,.16]])tone(f,f*.996,l,'sine',g*near,d+k);},old=carEngines,marks=[[90,100],[345,378]];
 carEngines=playing=>{
  const all=cars;if(all.some(c=>c.tram))cars=all.filter(c=>!c.tram);old(playing);cars=all;if(!master)return;
  if(!set){const mk=(type,f)=>{const q=sound.createOscillator();q.type=type;q.frequency.value=f;q.start();return q;},gain=v=>{const g=sound.createGain();g.gain.value=v;return g;},filt=(type,f,q)=>{const b=sound.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;};
   const a=mk('triangle',140),b=mk('sawtooth',211),lp=filt('lowpass',700,.8),hum=gain(0),src=sound.createBufferSource(),bp=filt('bandpass',420,.7),roll=gain(0),hi=filt('bandpass',2350,28),cry=gain(0),pan=sound.createStereoPanner?sound.createStereoPanner():gain(1),low=gain(.35);
   src.buffer=noiseBuf;src.loop=true;a.connect(lp);b.connect(low);low.connect(lp);lp.connect(hum);hum.connect(pan);src.connect(bp);bp.connect(roll);roll.connect(pan);src.connect(hi);hi.connect(cry);cry.connect(pan);pan.connect(master);src.start();set={a,b,lp,hum,bp,roll,hi,cry,pan};}
  let r=null,d=75,x=0,z=0;if(playing)for(const q of lundTrams.runs)for(const c of q.at){const l=Math.hypot(c.x-bird.x,bird.y-1.5,c.z-bird.z);if(l<d){d=l;r=q;x=c.x-bird.x;z=c.z-bird.z;}}
  if(!r){for(const g of [set.hum,set.roll,set.cry])setParam(g.gain,0,.2);return;}
  const near=(1-d/75)**2,v=r.v,p=Math.min(1,v/12),k=clamp(Math.round(r.s-(r.ahead?14:-14)),0,tramRoad.n-1),bend=Math.max(Math.abs(tramRoad.bend[k]),r.s>38&&r.s<84&&r.home===(r.ahead?0:1)?.022:0),f=110+36*v+(r.cars[0].push>.2?14:0);
  setParam(set.a.frequency,f,.1);setParam(set.b.frequency,f*1.503,.1);setParam(set.lp.frequency,420+900*p,.1);setParam(set.bp.frequency,300+420*p,.1);
  setParam(set.hum.gain,vol.trafik*near*(.02+.09*Math.min(1,v/4)+.03*Math.abs(r.cars[0].push)),.12);setParam(set.roll.gain,vol.trafik*near*.5*p,.12);
  setParam(set.hi.frequency,2250+170*Math.sin(lundTrains.clock*1.7)+30*v,.1);setParam(set.cry.gain,vol.trafik*near*clamp((bend-.012)*60,0,1)*Math.min(1,v/3)*(1.1+.7*Math.sin(lundTrains.clock*5.3)),.12);
  if(set.pan.pan)setParam(set.pan.pan,clamp((x*Math.cos(bird.angle)-z*Math.sin(bird.angle))/Math.max(4,d),-.9,.9),.1);
  const t=lundTrains.clock;for(const q of lundTrams.runs){const c=q.at[0],l=Math.hypot(c.x-bird.x,bird.y-2,c.z-bird.z);if(l>85){q.was=null;continue;}
   const was=q.was;q.was={s:q.s,v:q.v};if(!was||t-q.bell<2.5)continue;const s=q.s,side=q.ahead?1:0,ahead1=(bird.x-c.x)*Math.sin(c.yaw)+(bird.z-c.z)*Math.cos(c.yaw),off=(bird.x-c.x)*Math.cos(c.yaw)-(bird.z-c.z)*Math.sin(c.yaw);
   if(was.v<.04&&q.v>=.04||marks.some(m=>{const at=q.ahead?m[0]-(m[0]===90?30:0):m[1];return (was.s-at)*(s-at)<0;})||q.v>1.5&&bird.y<4.5&&ahead1>0&&ahead1<8+q.v*2.6&&Math.abs(off)<2.6){q.bell=t;ding((1-l/85)**1.5);}}};}
// ---- Those who wait for the tram, on both platforms of every stop. When one stands with its doors open some get on and others get off, who then stand there instead (as at the station, lund/tag.js).
const tramWaiting=(()=>{
 const says=['NU GÅR DEN JU!','JAG SKULLE TILL SJUKHUSET!','MIN NYA VINTERJACKA!','DET STÅR INGET OM DETTA I TIDTABELLEN!','JAG HAR JU JOJO-KORT!','BUSSEN VAR BÄTTRE!','MIN TERMOS!','DET LUKTAR SPÅRVAGN!'],doorsAt=[9.8,12.9,20.1,23.2],E=tramWide,o=[0,0],q0=[0,0],decks=[];let made=0;
 tramStops.forEach((q,i)=>{for(const side of [-1,1]){const nose=side<0?q.from+1.5:q.to-1.5,doors=doorsAt.map(d=>nose-side*d),n=[7,5,6][i],a=q.from+5.5,b=q.to-5.5;decks.push({i,side,doors,folk:[],x:0,z:0,spots:Array.from({length:n},(_,k)=>[a+(b-a)*(k+.2+.6*hash(k,i*2+side,931))/n,E+.95+.85*hash(k,i*2+side,932)])});tramRoad.at((q.from+q.to)/2,side*4,o);Object.assign(decks.at(-1),{x:o[0],z:o[1]});}});
 const put=(p,s,d)=>{const R=tramRoad,h=R.half(s);R.at(s,p.T.side*(h+d),o);p.h.x=o[0];p.h.z=o[1];p.on=R.yaw(s);};
 function someone(T,spot,s,d,mode){
  const n=++made,A=k=>hash(n,T.i*2+T.side,k+940),h={id:'spa'+n,i:T.i,j:n%7,k:n,phase:A(1)*tau,x:0,y:tramLow,z:0,route:0,walk:0,yaw:0,running:false,fixed:true,umb:false,c:colors[Math.floor(A(2)*colors.length)],base:15,label:'RESENÄREN',shout:says[Math.floor(A(3)*says.length)]};
  const p={T,h,spot,s,d,vs:0,vd:0,mode,at:0,door:0,ts:s,td:d,next:0,pace:1.05+.4*A(4),gaze:0};put(p,s,d);h.yaw=p.on-T.side*1.57;outfit(h);T.folk.push(p);return p;
 }
 for(const T of decks)for(const q of T.spots)someone(T,q,q[0],q[1],'wait');
 // Which tram stands at this platform now: {id, doors, left: seconds until the doors close, halt: seconds since it stopped}.
 const call={r:null,doors:0,left:0,halt:0};
 function calls(T){for(const r of lundTrams.runs){const t=lundTrains.clock-r.t0;call.r=r;call.doors=r.doors;
   if(!T.i){if((r.home?1:-1)===T.side&&t>=0&&t<STAY){call.halt=t;call.left=STAY-2.4-t;return call;}continue;}
   if((r.ahead?1:-1)!==T.side||t>=0&&t<STAY)continue;const q=T.side<0?t+r.way.dur:t-STAY,h=r.way.stops.find(e=>e.i===T.i&&q>e.halt&&q<e.leave);if(h){call.halt=q-h.halt;call.left=h.leave-1-q;return call;}}return null;}
 function step(p,dt,clock,open){
  const {T,h}=p;if(scored.has(h.id)){p.vs=p.vd=0;h.fixed=true;if(p.mode!=='wait')p.mode='wait';return true;}
  let most=p.pace;
  if(p.mode==='wait'){if(clock>p.next){p.next=clock+5+11*Math.random();p.ts=p.spot[0]+.7*(Math.random()-.5);p.td=p.spot[1]+.4*(Math.random()-.5);p.gaze=Math.random()<.45?0:(Math.random()-.5)*2.4;}most=Math.min(most,.7);}
  else if(p.mode==='go'){if(clock>p.at){p.ts=T.doors[p.door]+.2*Math.sin(h.phase);p.td=Math.abs(p.s-T.doors[p.door])<.45?.3:E+.7;if(p.d<.6)return false;if(open<.7&&p.d>E-.1){p.mode='wait';p.next=0;}}}
  else if(clock>p.at){p.ts=p.d<E+.6?T.doors[p.door]:p.spot[0];p.td=p.d<E+.6?E+.9:p.spot[1];if(Math.abs(p.s-p.spot[0])<.4&&p.d>E+.8){p.mode='wait';p.next=clock+4;}} // out of the tram
  const es=p.ts-p.s,ed=p.td-p.d,e=Math.hypot(es,ed),v=e<.06?0:Math.min(most,Math.sqrt(1.8*e),e*2.2);let ws=e?es/e*v:0,wd=e?ed/e*v:0;
  for(const q of T.folk)if(q!==p&&v>.2){const a=p.s-q.s,b=p.d-q.d,r=Math.hypot(a,b);if(r<.7&&r>.01){const f=(.7-r)*2.2/r;ws+=a*f-b*f*.5;wd+=b*f+a*f*.5;}} // round each other
  const as=ws-p.vs,ad=wd-p.vd,l=Math.hypot(as,ad),k=l>2.4*dt?2.4*dt/l:1;p.vs+=as*k;p.vd+=ad*k;p.s+=p.vs*dt;p.d+=p.vd*dt;if(p.d>tramDeep-.35)p.d=tramDeep-.35;if(p.mode==='wait'&&p.d<E+.4)p.d=Math.min(E+.4,p.d+dt);
  const x=h.x,z=h.z,go=Math.hypot(p.vs,p.vd);put(p,p.s,p.d);h.fixed=go<.12;const to=go>.3?Math.atan2(h.x-x,h.z-z):p.on-T.side*1.57+p.gaze,turn=wrap(to-h.yaw+Math.PI,tau)-Math.PI;h.yaw+=clamp(turn*(1-Math.exp(-dt*6)),-3.5*dt,3.5*dt);return true;
 }
 return {decks,calls,step(dt){
  const clock=lundTrains.clock;
  for(const T of decks){
   if(Math.abs(T.x-bird.x)>150||Math.abs(T.z-bird.z)>150){if(T.away)continue;T.away=true;T.folk=T.folk.filter(p=>p.mode!=='off');for(const p of T.folk){p.mode='wait';p.next=0;p.vs=p.vd=0;[p.s,p.d]=p.spot;put(p,p.s,p.d);}for(const q of T.spots)if(!T.folk.some(p=>p.spot===q))someone(T,q,q[0],q[1],'wait');continue;} // (nobody sees them)
   T.away=false;const c=calls(T),open=c?c.doors:0,most=T.folk.length;
   if(c&&c.r!==T.off&&c.halt>.6&&c.left>5){T.off=c.r;let n=0; // first some get off
    for(const s of T.spots)if(T.folk.length<T.spots.length+3&&Math.random()<.5){const door=n++%4,p=someone(T,s,T.doors[door],.3,'off');p.door=door;p.at=clock+1+1.3*Math.random();p.h.yaw=p.on+T.side*1.57;}}
   if(c&&c.r!==T.met&&c.doors>.5&&c.left>4&&(T.i||c.left<26)){T.met=c.r;let n=0; // and then others get on; at the end of the line, where it stands for long, not until it is about to go
    for(const p of T.folk){if(p.mode!=='wait'||scored.has(p.h.id)||T.folk.length-n<=T.spots.length-3&&Math.random()<.5)continue;let door=0;T.doors.forEach((s,k)=>{if(Math.abs(s-p.s)<Math.abs(T.doors[door]-p.s))door=k;});if(Math.abs(T.doors[door]-p.s)>(T.i?5:20))continue;p.mode='go';p.door=door;p.at=clock+(T.i?.6:1.5)+(T.i?1:9)*Math.random();n++;}}
   T.folk=T.folk.filter(p=>step(p,dt,clock,open));
   if(!c&&T.folk.length<T.spots.length&&clock>(T.more||0)){T.more=clock+6+9*Math.random();const s=T.spots.find(q=>!T.folk.some(p=>p.spot===q));if(s){const q=tramStops[T.i],from=Math.random()<.5?q.from+.4:q.to-.4,p=someone(T,s,from,s[1],'off');p.door=0;p.d=s[1];}} // others come along the platform
   for(const p of T.folk)if(!(p.mode==='off'&&clock<p.at)&&Math.abs(p.h.x-bird.x)<95&&Math.abs(p.h.z-bird.z)<95){p.h.y=tramDeckAt(tramStops[T.i],p.s);people.push(p.h);}}}};
})();
{const old=gather;gather=(dt=0)=>{old(dt);tramWaiting.step(dt);};}
// ---- For the missions (lund/uppdrag.js): where the parts of all trams are now, and where they stop. What has been hit in this flight has soiled===run.
const lundTram={cars:()=>lundTrams.runs.flatMap(r=>r.cars),stops:tramStops.map(q=>{const o=tramRoad.at((q.from+q.to)/2,0,[0,0]);return {name:q.name,x:o[0],z:o[1]};})};
lundTrams.move();
