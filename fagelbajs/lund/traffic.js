'use strict';
// ---- Traffic on real streets. The drivers are those of js/traffic.js (how they hold their distance, brake and lose patience), and so is traffic() itself; what is new is what they drive on.
// A piece is a lane from one crossing to the next, or a turn over a crossing. A car is s metres into its piece c.way, with the next ones planned ahead of it in c.ahead and the last ones behind it in c.gone.
const lundRoads=(()=>{
 const pieces=[],into=new Map(),from=new Map(),nodes=new Map(),list=(m,k)=>{let l=m.get(k);if(!l)m.set(k,l=[]);return l;};
 for(const s of LUND.streets)for(const [n,k] of [[s.a,0],[s.b,s.line.length-2]]){let q=nodes.get(n);if(!q)nodes.set(n,q={n,x:s.line[k],z:s.line[k+1],ways:0,wide:0});q.ways++;q.wide=Math.max(q.wide,s.w);}
 function piece(P,o){ // P: [x,z,…] in small steps
  const n=P.length/2,cum=new Float32Array(n);for(let k=1;k<n;k++)cum[k]=cum[k-1]+Math.hypot(P[k*2]-P[k*2-2],P[k*2+1]-P[k*2-1]);
  const slow=[];for(let k=2;k<n-2;k+=2){const a=Math.atan2(P[k*2]-P[k*2-4],P[k*2+1]-P[k*2-3]),b=Math.atan2(P[k*2+4]-P[k*2],P[k*2+5]-P[k*2+1]),bend=Math.abs(wrap(b-a+Math.PI,tau)-Math.PI),l=(cum[k+2]-cum[k-2])/2;if(bend<.08)continue;const v=clamp(Math.sqrt(2.5*l/bend),2.8,14);if(v<11)slow.push([cum[k],v]);} // how fast a bend can be taken
  const q={n:pieces.length,P,cum,len:cum[n-1],slow,over:[],stops:[],...o};pieces.push(q);return q;}
 const lengthOf=l=>{let s=0;for(let k=2;k<l.length;k+=2)s+=Math.hypot(l[k]-l[k-2],l[k+1]-l[k-1]);return s;};
 function lane(s,back,cutA,cutB){
  let p=Array.from({length:s.line.length/2},(_,k)=>[s.line[k*2],s.line[k*2+1]]);if(back)p.reverse();
  for(let r=0;r<2;r++){const q=[p[0]];for(let k=1;k<p.length-1;k++){const [a,b,c]=[p[k-1],p[k],p[k+1]],f=Math.min(.25,3/Math.hypot(b[0]-a[0],b[1]-a[1])),g=Math.min(.25,3/Math.hypot(c[0]-b[0],c[1]-b[1]));q.push([mix(b[0],a[0],f),mix(b[1],a[1],f)],[mix(b[0],c[0],g),mix(b[1],c[1],g)]);}q.push(p.at(-1));p=q;} // no sharp corners
  const cum=[0];for(let k=1;k<p.length;k++)cum.push(cum[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));const L=cum.at(-1),a=cutA,b=L-cutB,n=Math.max(2,Math.ceil((b-a)/2.5)),out=new Float32Array(n*2+2),off=s.one?0:clamp(s.w/4,1.2,1.95);
  const at=d=>{let k=1;while(k<cum.length-1&&cum[k]<d)k++;const t=(d-cum[k-1])/(cum[k]-cum[k-1]||1);return [mix(p[k-1][0],p[k][0],t),mix(p[k-1][1],p[k][1],t)];};
  for(let k=0;k<=n;k++){const d=a+(b-a)*k/n,[x,z]=at(d),[x0,z0]=at(Math.max(0,d-1.2)),[x1,z1]=at(Math.min(L,d+1.2)),l=Math.hypot(x1-x0,z1-z0)||1;out[k*2]=x+(z1-z0)/l*off;out[k*2+1]=z-(x1-x0)/l*off;}
  return piece(out,{street:s,back,from:back?s.b:s.a,to:back?s.a:s.b,limit:[10.6,9.6,8.6,7.6,4.6][s.kind]*(s.stone?.86:1),cut:a,whole:L});}
 for(const s of LUND.streets){const L=lengthOf(s.line),cut=n=>{const q=nodes.get(n);return Math.min(q.ways>2?q.wide/2+2.6:.7,L*.4);};for(const back of s.one?[0]:[0,1]){const w=lane(s,back,cut(back?s.b:s.a),cut(back?s.a:s.b));list(from,w.from).push(w);list(into,w.to).push(w);}}
 const lanes=pieces.slice(),end=(w,far)=>{const P=w.P,n=P.length;const a=far?n-4:0;return Math.atan2(P[a+2]-P[a],P[a+3]-P[a+1]);};
 // The way over a crossing from lane a to lane b, made when somebody first wants to go there.
 function turn(a,b){
  const all=a.turns||(a.turns=new Map());let t=all.get(b.n);if(t)return t;const n=a.P.length,x0=a.P[n-2],z0=a.P[n-1],x1=b.P[0],z1=b.P[1],h0=end(a,true),h1=end(b,false),bend=wrap(h1-h0+Math.PI,tau)-Math.PI,d=Math.hypot(x1-x0,z1-z0),k=d*(.36+.06*Math.min(1.6,Math.abs(bend))),m=Math.max(3,Math.ceil(d)),P=new Float32Array(m*2+2);
  for(let i=0;i<=m;i++){const u=i/m,v=1-u,A=v*v*v,B=3*v*v*u,C=3*v*u*u,D=u*u*u;P[i*2]=A*x0+B*(x0+Math.sin(h0)*k)+C*(x1-Math.sin(h1)*k)+D*x1;P[i*2+1]=A*z0+B*(z0+Math.cos(h0)*k)+C*(z1-Math.cos(h1)*k)+D*z1;}
  t=piece(P,{turn:true,bend,node:a.to,a,b,limit:Math.min(a.limit,b.limit)});all.set(b.n,t);return t;}
 // Dead ends inside the map are no way to go: nobody turns into a street that they could not get out of again.
 const A=LUND.area,rim=n=>{const q=nodes.get(n);return Math.min(q.x-A[0],A[2]-q.x,q.z-A[1],A[3]-q.z)<70;},on=w=>list(from,w.to).filter(o=>!o.shut&&o.street!==w.street);
 for(let more=true;more;){more=false;for(const w of lanes)if(!w.shut&&!rim(w.to)&&!on(w).length)w.shut=more=true;}
 // Where people cross, and where the bus stops.
 const marked=new Map();for(const z of LUND.zebras)list(marked,z.street).push(z.s);
 for(const p of LUND.paths)for(const o of p.over)for(const w of lanes)if(w.street.id===o.street){const s=(w.back?lengthOf(w.street.line)-o.s:o.s)-w.cut;if(s>-2&&s<w.len+2&&!w.over.some(q=>Math.abs(q.s-s)<1))w.over.push({s:clamp(s,0,w.len),at:o.s,zebra:(marked.get(o.street)||[]).some(q=>Math.abs(q-o.s)<2.5)});}
 for(const w of lanes)w.over.sort((a,b)=>a.s-b.s);
 for(const t of LUND.things)if(t.kind===6){let best=null,least=7.5;for(const w of lanes)if(!w.shut&&w.street.kind<4&&w.len>24)for(let k=0;k<w.P.length;k+=2){const x=t.x-w.P[k],z=t.z-w.P[k+1],d=Math.hypot(x,z);if(d<least){const i=Math.min(k,w.P.length-4),dx=w.P[i+2]-w.P[i],dz=w.P[i+3]-w.P[i+1];if(x*dz-z*dx>0){least=d;best=[w,w.cum[k>>1]];}}}if(best&&best[1]>9&&best[1]<best[0].len-8&&!best[0].stops.length)best[0].stops.push(best[1]);} // (only on the right hand side)
 // A place every twenty metres where a car can turn up, by square of the map.
 const spots=[],cells=new Map();for(const w of lanes)if(!w.shut)for(let s=Math.min(6,w.len/2);s<w.len-3;s+=20){let k=0;while(w.cum[k+1]<s)k++;const q={n:spots.length,w,s,x:w.P[k*2],z:w.P[k*2+1],many:[.5,.46,.36,.24,.08][w.street.kind]*Math.min(1,(w.len-s)/20+.3)};spots.push(q);list(cells,Math.floor(q.x/tile)+','+Math.floor(q.z/tile)).push(q);}
 return {pieces,lanes,nodes,into,from,turn,on,spots,near(x,z,r){const out=[];for(let i=Math.floor((x-r)/tile);i<=(x+r)/tile;i++)for(let j=Math.floor((z-r)/tile);j<=(z+r)/tile;j++)for(const q of cells.get(i+','+j)||[])if(Math.abs(q.x-x)<r&&Math.abs(q.z-z)<r)out.push(q);return out;}};
})();
inTheWay=[]; // (the rules for the crossings of the grid are not needed)
// The place s metres into a piece: spotX, spotZ and spotYaw.
function pieceSpot(w,s){
 const {cum,P}=w,n=cum.length;s=clamp(s,0,w.len);let k=clamp(Math.floor(s/w.len*(n-1)),0,n-2);while(k>0&&cum[k]>s)k--;while(k<n-2&&cum[k+1]<s)k++;
 const t=(s-cum[k])/(cum[k+1]-cum[k]||1),dx=P[k*2+2]-P[k*2],dz=P[k*2+3]-P[k*2+1];spotX=P[k*2]+dx*t;spotZ=P[k*2+1]+dz*t;spotYaw=Math.atan2(dx,dz);
}
function spotAhead(c,D){
 let w=c.way,s=c.s+D;if(s<0)for(let k=c.gone.length-1;k>=0&&s<0;k--){w=c.gone[k];s+=w.len;}
 for(let k=0;s>w.len&&k<c.ahead.length&&D>0;k++){s-=w.len;w=c.ahead[k];}
 const over=Math.max(0,s-w.len)+Math.min(0,s);pieceSpot(w,s);if(over){spotX+=Math.sin(spotYaw)*over;spotZ+=Math.cos(spotYaw)*over;}
}
function placeCar(c){
 const w=c.bus?2.9:1.25;spotAhead(c,w);const x=spotX,z=spotZ;spotAhead(c,-w);const yaw=Math.atan2(x-spotX,z-spotZ),o=c.sway;c.yaw=yaw;c.x=(x+spotX)/2+Math.cos(yaw)*o;c.z=(z+spotZ)/2-Math.sin(yaw)*o;
}
// Plans on until the next hundred metres are known. A bus keeps to the big streets, and most people go straight on.
function planOn(c){
 let sum=c.way.len-c.s,last=c.ahead.at(-1)||c.way;for(const w of c.ahead)sum+=w.len;
 while(sum<100){
  if(last.turn){c.ahead.push(last=last.b);sum+=last.len;continue;}
  const ways=lundRoads.on(last);let all=0;const w=ways.map(o=>{const t=lundRoads.turn(last,o),b=Math.abs(t.bend),v=(b<.5?1:b<2.2?.34:.02)*(c.bus?busWay(o.street)?1.3:[2,1.6,1,.03,.001][o.street.kind]:[1.7,1.4,1,.6,.12][o.street.kind]);all+=v;return v;});
  if(!ways.length)return;let r=Math.random()*all,k=0;while(k<ways.length-1&&(r-=w[k])>0)k++;
  c.ahead.push(last=lundRoads.turn(last,ways[k]));sum+=last.len;
 }
}
// Through the old town they go by these.
const busWays=new Set(['Stora Södergatan','Kyrkogatan','Bredgatan','Bankgatan','Karl XI-gatan','Västra Stationstorget','Bantorget','Clemenstorget','Allhelgona kyrkogata']),busWay=s=>busWays.has(s.name)&&s.w>5.8;
const clashes=new Map();
function clashing(a,b){ // whether two turns get in each other's way
 if(a===b||a.a===b.a)return false;const key=Math.min(a.n,b.n)*65536+Math.max(a.n,b.n);let q=clashes.get(key);if(q!==undefined)return q;q=false;
 for(let i=0;i<a.P.length&&!q;i+=2)for(let j=0;j<b.P.length;j+=2)if((a.P[i]-b.P[j])**2+(a.P[i+1]-b.P[j+1])**2<5.3){q=true;break;}
 clashes.set(key,q);return q;
}
const pieceCars=(lanes,w)=>lanes.get(streetKey(w.n,0,0)),ticketsAt=n=>{let l=roads.nodes.get(n);if(!l)roads.nodes.set(n,l=[]);return l;};
// Is somebody on this crossing in the way of the lane w, or, where it is a zebra crossing and the driver is that kind, waiting to be let over?
function crossingBusy(w,o,kind){
 const l=zebras.get(w.street.id);if(!l)return false;let known=false,x=0,z=0,rx=0,rz=0;
 for(const h of l){if(Math.abs(h.s-o.at)>3.5)continue;if(h.waits!==undefined){if(o.zebra&&kind&&h.waits>.35)return true;continue;}
  if(!known){pieceSpot(w,o.s);known=true;x=spotX;z=spotZ;rx=Math.cos(spotYaw);rz=-Math.sin(spotYaw);}
  const u=(h.x-x)*rx+(h.z-z)*rz,v=h.vx*rx+h.vz*rz;if(Math.abs(u)<2.2||u*v<0&&Math.abs(u)<6)return true;}
 return false;
}
// The tickets for the crossings: a car has one for every turn that it has been let into and not left yet. Where two crossings lie close together it gets both or none, so that nobody stops in between.
const letInto=(c,w)=>c.tickets.some(t=>t.turn===w);
function leaveNode(c){for(const t of c.tickets||[]){const n=t.list.indexOf(t);if(n>=0)t.list.splice(n,1);}c.tickets=[];}
function enter(c,k,lanes){
 const all=[];for(;;k+=2){const T=c.ahead[k],b=c.ahead[k+1],U=c.ahead[k+2];if(!T||!T.turn)break;if(lundRoads.nodes.get(T.node).ways>2&&!letInto(c,T))all.push(T);if(!b||!U||b.len>c.len+4)break;}
 for(let n=0;n<all.length;n++)if(!mayEnter(c,all[n],n===all.length-1,lanes))return false;
 for(const T of all){const l=ticketsAt(T.node),t={list:l,turn:T,car:c};l.push(t);c.tickets.push(t);}return true;
}
function mayEnter(c,T,last,lanes){
 const node=T.node,far=c.waited>13;for(const o of ticketsAt(node))if(o.car!==c&&clashing(T,o.turn)&&!(far&&o.car.way!==o.turn))return false;
 const tail=last&&pieceCars(lanes,T.b);if(tail&&!far)for(const o of tail)if(o.s-o.len/2<c.len+1.5+(o.speed>3?-3.5:0))return false; // nobody stops in the middle of a crossing because it is full on the other side
 if(c.waited<5)for(const w of lundRoads.into.get(node)||[]){ // the bigger street goes first, and among equals whoever comes from the right, or straight on
  if(w===T.a||w.street===T.a.street)continue;const l=pieceCars(lanes,w);if(!l)continue;const mine=T.a.street.kind,theirs=w.street.kind;
  for(const o of l){const U=o.ahead[0];if(!U||!U.turn||o.speed<1.5||o.waited>1||w.len-o.s>7+o.speed*2.3||!clashing(T,U))continue;
   if(theirs<mine)return false;if(theirs>mine)continue;const n=w.P.length,m=T.a.P.length,ah=Math.atan2(w.P[n-2]-w.P[n-4],w.P[n-1]-w.P[n-3]),bh=Math.atan2(T.a.P[m-2]-T.a.P[m-4],T.a.P[m-1]-T.a.P[m-3]),d=wrap(ah-bh+Math.PI,tau)-Math.PI;
   if(d<-.6&&d>-2.5||Math.abs(d)>2.4&&T.bend<-.6&&U.bend>-.6)return false;}}
 return true;
}
function newCar(w,s){
 const R=Math.random,n=++roads.born,kind=w.street.kind,bus=(kind<3||busWay(w.street))&&w.street.w>5.8&&R()<.2,slow=!bus&&R()<.05;
 const c={id:'car:'+n,lane:n,bus,cab:!bus&&R()<.12,x:0,y:0,z:0,yaw:0,tilt:0,along:R()*20,direction:1,speed:0,stopped:false,brakes:false,blink:0,hatch:R()<.5,color:bus?'#4c9f38':R()<.62?parkedPaint[Math.floor(R()*parkedPaint.length)]:carPaint[Math.floor(R()*carPaint.length)],
  I:w.n,J:0,d:0,q:-1,way:w,s,ahead:[],gone:[],off:0,sway:0,nod:0,len:bus?10.6:4.2,tickets:[],waited:0,still:0,errand:null,served:0,
  pace:slow?.55:bus?.88:.78+.42*R(),power:bus?1.4:slow?1.3:1.8+1.7*R(),gap:.75+.9*R(),react:.25+.9*R()*R(),kind:R()<.86,own:R()*tau}; // (what these mean is told in js/traffic.js)
 planOn(c);const before=lundRoads.into.get(w.from)||[];for(const o of before)if(o.street!==w.street){c.gone=[o,lundRoads.turn(o,w)];break;} // where it would have come from
 c.speed=Math.min(w.limit*c.pace*.8,Math.sqrt(4*Math.max(0,w.len-s-c.len/2-1)));placeCar(c);carPool.set(c.id,c);return c;
}
const spotFree=q=>{for(const m of [carPool,wrecks])for(const c of m.values())if(Math.abs(c.x-q.x)<(c.bus?14:10)&&Math.abs(c.z-q.z)<(c.bus?14:10))return false;return true;};
function fillStreets(dt){ // as in js/traffic.js: a street that comes into reach has its cars on it already, and who drives out of reach is made up for by others that come in
 const R=roads,cell=Math.round(bird.x/21)+','+Math.round(bird.z/21),near=118,far=136;
 for(const c of carPool.values())if(Math.abs(c.x-bird.x)>far||Math.abs(c.z-bird.z)>far){leaveNode(c);carPool.delete(c.id);}
 if(cell!==R.cell){R.cell=cell;const now=new Set();R.wish=0;for(const q of lundRoads.near(bird.x,bird.z,near)){now.add(q);R.wish+=q.many;if(!R.full.has(q)&&Math.random()<q.many&&spotFree(q))newCar(q.w,q.s);}R.full=now;}
 R.wait-=dt;if(R.wait>0||carPool.size>=R.wish)return;R.wait=.3;const l=[...R.full],q=l[Math.floor(Math.random()*l.length)];if(!q||Math.random()>q.many*4)return;
 if(Math.max(Math.abs(q.x-bird.x),Math.abs(q.z-bird.z))<88||!spotFree(q))return;pieceSpot(q.w,q.s);if((q.x-bird.x)*Math.sin(spotYaw)+(q.z-bird.z)*Math.cos(spotYaw)>20)return;newCar(q.w,q.s);
}
function oncoming(c,far){const s=Math.sin(c.yaw),k=Math.cos(c.yaw);for(const o of carPool.values()){const dx=o.x-c.x,dz=o.z-c.z,on=dx*s+dz*k;if(on>-4&&on<far&&Math.abs(dx*k-dz*s)<4.6&&Math.cos(o.yaw-c.yaw)<-.6)return true;}return false;}
function drive(c,dt,lanes,boxes,blocks){
 const v=c.speed,half=c.len/2,rush=trafficFactor,look=v*v/4+14;let top=c.way.limit*c.pace*rush,a=9,stop=false;planOn(c);
 const power=c.power*Math.sqrt(rush),keep=(gap,u=0)=>{const want=1.5+v*c.gap/Math.sqrt(rush)+v*(v-u)/(2*Math.sqrt(power*3.2)),k=Math.max(0,want)/Math.max(gap,.25);a=Math.min(a,power*(1-k*k));};
 const slow=(u,D)=>{const most=Math.sqrt(u*u+4.6*Math.max(0,D));top=Math.min(top,Math.max(1.2,most));if(v>most)a=Math.min(a,(most-v)*3);},wait=D=>{if(D>-2.2){keep(D+1.3);stop=true;}};
 let w=c.way,base=-c.s,lead=99,theirs=0,turning=0,pass=0; // base: how far it is to the beginning of w
 for(let k=-1;k<c.ahead.length&&base<Math.max(look,40);k++){
  if(k>=0){base+=w.len;w=c.ahead[k];if(base>look&&base>40)break;slow(w.limit*c.pace*rush,base);}
  if(w.turn&&!turning&&Math.abs(w.bend)>.5&&base<24)turning=w.bend>0?64:128;
  for(const [s,u] of w.slow)if(base+s>-1&&base+s<look)slow(u*(.86+.16*c.pace)*Math.sqrt(rush),base+s);
  if(w.turn&&base>-.5&&lundRoads.nodes.get(w.node).ways>2&&!letInto(c,w)){ // a crossing that it has not been let into yet
   const line=base-half-.7;if(!(k<2&&line<v*v/4.4+7&&enter(c,k,lanes))&&line<look)wait(Math.max(line,-2.1));}
  if(lead===99){const l=pieceCars(lanes,w);if(l)for(const o of l){if(o===c||k<0&&o.s<=c.s)continue;const D=base+o.s-o.len/2-half;if(D<lead){lead=D;theirs=o.speed;}}
   if(w.turn)for(const t of ticketsAt(w.node))if(t.car!==c&&t.turn.a===w.a&&t.turn!==w&&t.car.way===t.turn&&t.car.s<5){const D=base+t.car.s-t.car.len/2-half;if(D>-2&&D<lead){lead=D;theirs=t.car.speed;}}} // whoever goes another way is still in front for a moment
  if(!w.turn){for(const o of w.over){const D=base+o.s-half-1.9;if(D<-1.4||D>look)continue;if(crossingBusy(w,o,D>v*v/5&&c.kind&&c.waited<7))wait(D);}
   if(c.bus&&k<0)for(const s of w.stops)if(c.served!==w.n&&s>c.s-2){wait(s-c.s);if(c.stopped&&s-c.s<2.5&&(c.stay=(c.stay||4+4*Math.random())-dt)<=0){c.served=w.n;c.stay=0;}}}
 }
 if(lead<99)keep(lead,theirs);
 for(const o of blocks){const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>26*26||o.since<c.react)continue;for(let D=half;D<Math.min(24,v*v/6+half+9);D+=1.1){spotAhead(c,D);if(Math.hypot(o.x-spotX,o.z-spotZ)<o.r){wait(D-half-.6);c.stuck=true;break;}}}
 for(const h of strollers.values()){const dx=h.x-c.x,dz=h.z-c.z,on=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw);if(on<-half-2||on>half+4+v*Math.max(1.5,v/7))continue;const aside=dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw);if(Math.abs(aside)>4)continue;
  if(h.rides&&h.seat&&!h.run&&Math.cos(h.yaw-c.yaw)>.75&&aside>-.4){ // somebody on a bicycle, going the same way: round them with room to spare, unless something comes the other way
   const need=clamp((c.bus?2.35:1.95)-aside+(c.pass||0),0,1.45);if(!need)continue;const free=need<.4||c.way.street&&c.way.street.one||!oncoming(c,14+v*3.2);if(free||on<half)pass=Math.max(pass,need);
   if(on>half-.5&&(!free||(c.pass||0)<need-.4))keep(on-half-1,h.v);continue;}
  if(on<half-.4||on>half+3+v*v/7)continue; // and people who are simply in the way
  spotAhead(c,on);const u=Math.hypot(h.x-spotX,h.z-spotZ);if(u<(c.bus?1.75:1.45)){wait(on-half-.7);if(on-half<4)c.stuck=true;}}
 a=clamp(Math.min(a,power*(1-Math.pow(v/top,4))),-8.5,power);const was=v;c.speed=Math.max(0,v+a*dt);if(c.speed<.05&&a<=.02)c.speed=0;a=(c.speed-was)/dt;
 c.push=mix(c.push||0,a,1-Math.exp(-dt*7));c.nod=mix(c.nod,clamp(a*.0042,-.02,.012),1-Math.exp(-dt*8));c.stopped=c.speed<.1;c.brakes=c.stopped||c.push<-.7;
 c.waited=c.stopped||c.speed<1&&stop?c.waited+dt:c.speed>3?0:c.waited;c.still=c.stopped?c.still+dt:0;
 const ds=c.speed*dt;c.along+=ds;c.s+=ds;
 while(c.s>=c.way.len){if(!c.ahead.length){leaveNode(c);carPool.delete(c.id);return;} // out of the map
  c.s-=c.way.len;c.gone.push(c.way);if(c.gone.length>7)c.gone.shift();c.way=c.ahead.shift();c.I=c.way.n;}
 if(c.tickets.length){let past=c.s-half-.5;for(let k=c.gone.length-1;k>=0;k--){const w=c.gone[k];if(past>0&&w.turn){const n=c.tickets.findIndex(t=>t.turn===w);if(n>=0){const t=c.tickets[n],m=t.list.indexOf(t);if(m>=0)t.list.splice(m,1);c.tickets.splice(n,1);}}past+=w.len;}} // the tail is out of it
 c.sway=(c.bus?.4:1)*(.13*Math.sin(c.along*.11+c.own)+.05*Math.sin(c.along*.29+c.own*3));c.pass=mix(c.pass||0,pass,1-Math.exp(-ds*.3));c.sway-=c.pass;
 const before=c.yaw;placeCar(c);const swing=wrap(c.yaw-before+Math.PI,tau)-Math.PI;c.lean=mix(c.lean||0,clamp(swing/dt*c.speed*.004,-.03,.03),1-Math.exp(-dt*5));c.blink=c.bus&&c.stay>0&&c.stopped?64:turning;
}
// ---- Those that stand by the kerb, where the map says that one may: with gaps, and never on a crossing or at a corner.
(()=>{
 const near=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of lundCells.get(Math.floor(x/tile)+i,Math.floor(z/tile)+j)?.parked||[])if(Math.hypot(q.x-x,q.z-z)<4.9)return true;return false;};
 for(const w of lundRoads.lanes){const s=w.street,side=w.back?2:1;if(s.one?!s.park:!(s.park&side))continue;
  for(const right of s.one?[s.park&1?1:0,s.park&2?-1:0]:[1])if(right)for(let d=6;d<w.len-6;d+=5.7){
   if(hash(w.n,Math.round(d*10),right+3)<.24||w.over.some(o=>Math.abs(o.s-d)<6))continue;pieceSpot(w,d);const off=s.w/2+1-(s.one?0:clamp(s.w/4,1.2,1.95)),x=spotX+Math.cos(spotYaw)*off*right,z=spotZ-Math.sin(spotYaw)*off*right;if(near(x,z))continue;
   lundCells.cell(x,z).parked.push({x,z,yaw:spotYaw+(right<0&&!s.one?Math.PI:0)+(hash(w.n,d,8)-.5)*.05});}}
})();
// The map's car parks reach in under a wall here and there: no car stands where one of its corners would be in a house.
for(const c of lundCells.all())c.parked=c.parked.filter(q=>{const s=Math.sin(q.yaw),k=Math.cos(q.yaw);for(const a of [-2.1,-1,0,1,2.1])for(const b of [-.9,.9]){const x=q.x+s*a+k*b,z=q.z+k*a-s*b;if(housesAt(x,z).some(h=>houseEdge(h,x,z).d<.2))return false;}return true;});
blockCache.clear(); // (some squares were made while the scripts loaded, before the cars had their places)
