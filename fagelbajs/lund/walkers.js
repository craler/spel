'use strict';
// ---- Those who are on foot, on the pavements, paths and squares of the real map. How they move their legs, turn their heads and look about is as in js/walkers.js; new is where they walk.
// Everybody has a way to go: h.way, one of the paths, h.s metres along it, in the direction h.dir, and h.next, the one after that. A point runs along it (h.tx, h.tz) and they come after it, so that
// no corner makes anybody jerk. Who they are follows from where they live, so it is the same people every time.
const lundWalks=(()=>{
 const ways=LUND.paths,at=new Map(),cells=new Map(),put=(m,k,v)=>{const l=m.get(k);if(l)l.push(v);else m.set(k,[v]);},busyness=[0,.014,.032,.058,.08,.092,.1,.106,.112,.12];
 for(const p of ways){
  const L=p.line,n=L.length/2;p.cum=new Float32Array(n);for(let k=1;k<n;k++)p.cum[k]=p.cum[k-1]+Math.hypot(L[k*2]-L[k*2-2],L[k*2+1]-L[k*2-1]);p.len=p.cum[n-1];p.room=null;let through=0;for(let s=.5;s<p.len;s+=1.5){walkSpot(p,s);if(houseAt(spotX,spotZ))through++;}if(through)continue; // (a gateway: nobody walks through walls)
  put(at,p.a,[p,1]);put(at,p.b,[p,-1]);
  p.over.sort((a,b)=>a.at-b.at);for(const o of p.over){const s=LUND.streets[o.street],q=streetSpot(s,o.s);walkSpot(p,o.at);const c=Math.abs(Math.sin(spotYaw-q[2]));o.half=(s.w/2+.35)/Math.max(.5,c);o.x=q[0];o.z=q[1];o.zebra=LUND.zebras.some(z=>z.street===o.street&&Math.abs(z.s-o.s)<2.5);}
  if(p.len>3)for(let s=1.5;s<p.len;s+=5){walkSpot(p,s);put(cells,Math.floor(spotX/tile)+','+Math.floor(spotZ/tile),{p,s,many:busyness[Math.min(9,p.busy)]*Math.min(5,p.len-s+1.5)});}}
 return {at,cells};
})();
function streetSpot(s,d){const L=s.line;let c=0;for(let k=2;k<L.length;k+=2){const dx=L[k]-L[k-2],dz=L[k+1]-L[k-1],l=Math.hypot(dx,dz)||1;if(d<=c+l||k===L.length-2){const t=clamp((d-c)/l,0,1);return [L[k-2]+dx*t,L[k-1]+dz*t,Math.atan2(dx,dz)];}c+=l;}}
function walkSpot(p,s){ // the place s metres along a path: spotX, spotZ, and spotYaw for those who walk from a to b
 const {cum,line:L}=p;let k=1;while(k<cum.length-1&&cum[k]<s)k++;const t=clamp((s-cum[k-1])/(cum[k]-cum[k-1]||1),0,1),dx=L[k*2]-L[k*2-2],dz=L[k*2+1]-L[k*2-1];spotX=L[k*2-2]+dx*t;spotZ=L[k*2-1]+dz*t;spotYaw=Math.atan2(dx,dz);
}
// How far to the left and to the right of a path there is room to walk: not into a house, not past the edge of it.
function roomOf(p){
 if(p.room)return p.room;const most=p.kind===2?Math.max(2,p.w/2-.4):p.busy>2&&p.kind!==3?1.5:.75,room=[most,most];
 for(let s=0;s<=p.len;s+=2.5)for(const side of [0,1])while(room[side]>.05){walkSpot(p,s);const o=(room[side]+.35)*(side?1:-1),x=spotX+Math.cos(spotYaw)*o,z=spotZ-Math.sin(spotYaw)*o;if(!houseAt(x,z))break;room[side]-=.25;}
 return p.room=room;
}
// ---- Who is out. Those who live in a square of the map: more of them where more people walk.
function walkersOf(b){
 if(b.walkers)return b.walkers;b.walkers=[];const {i,j}=b,spots=lundWalks.cells.get(i+','+j);if(!spots)return b.walkers;
 let sum=0;for(const q of spots)sum+=q.many;const n=Math.min(18,Math.floor(sum+hash(i,j,501)));let last=null;
 for(let k=0;k<n;k++){
  const R=m=>hash(i*13+k,j,m+500);let r=(k+R(9))/n*sum,q=spots[0];for(const s of spots){q=s;if((r-=s.many)<0)break;}
  const bike=R(4)>(q.p.kind===5?.4:.8)&&q.p.kind!==4,jog=!bike&&R(4)<.05,old=!jog&&R(1)<.13,hasty=!jog&&!old&&R(1)>.84;
  const h={id:i+','+j+','+k,k,i,j,homeI:i,homeJ:j,home:q,phase:hash(i,j,k)*tau,pace:bike?3.7+1.9*R(2):jog?3+1.1*R(2):old?.62+.2*R(2):hasty?1.65+.3*R(2):1+.45*R(2),jog,umbRoll:hash(i,j,k+20),calm:old?.5:hasty?3:1,
   c:jog?'#d9f03a':colors[Math.floor(hash(i,j,k+8)*colors.length)],x:0,y:0,z:0,route:0,yaw:0,running:false,umb:false,chase:-1,run:null,mate:null,lead:null,zebra:{h:null},side:R(6)};
  if(jog){h.base=30;h.label='JOGGAREN';h.shout='MITT VARVREKORD!';h.star=false;}
  else if(bike)asRider(h,R(7));
  else if(last&&!last.jog&&!last.bike&&!last.mate&&R(3)<.36){h.mate=last;h.home=last.home;}
  b.walkers.push(h);last=h;
 }
 return b.walkers;
}
// Which side they keep to: to the right of the middle, each at a distance of their own.
function sideOf(h){const [l,r]=roomOf(h.way),a=h.dir>0?r:l,b=h.dir>0?l:r;return h.lead?clamp(h.lead.off-.62,-b,a):clamp(mix(-b*.25,a,h.side),h.paired?Math.min(a,.62-b):-b,a);}
function setOut(h){
 const R=n=>hash(h.homeI*13+h.k,h.homeJ,n+600),q=h.home;
 Object.assign(h,{way:q.p,s:clamp(q.s+(R(3)-.5)*4,.1,q.p.len-.1),dir:R(1)<.5?1:-1,v:h.pace,mode:'walk',until:0,rest:elapsed+R(2)*24/h.calm,next:null,over:null,left:null,gaze:null,seen:elapsed,run:null,paired:false,lead:h.mate&&!scored.has(h.mate.id)?h.mate:null,waits:0,look:0,think:0});
 if(h.lead){h.lead.paired=true;keepUp(h);}h.off=sideOf(h);h.ox=NaN;aimAt(h,0);h.x=h.tx;h.z=h.tz;h.yaw=spotYaw+(h.dir<0?Math.PI:0);h.i=Math.floor(h.x/tile);h.j=Math.floor(h.z/tile);
}
const keepUp=h=>{const q=h.lead;for(const k of ['way','s','dir','v','mode','over','next','until'])h[k]=q[k];};
function alone(h){if(h.lead){h.lead=null;h.waits=h.look=0;}}
// Where the point is that they walk after: off metres to the right of the middle.
function aimAt(h,dt){ // (which side that is changes in no time at a corner: they take a few steps to get over there)
 walkSpot(h.way,h.s);const x=spotX,z=spotZ,o=h.off*h.dir;let dx=Math.cos(spotYaw)*o,dz=-Math.sin(spotYaw)*o;
 if(h.ox===h.ox){dx-=h.ox;dz-=h.oz;const l=Math.hypot(dx,dz),most=(.12+.55*h.v)*dt,k=l>most?most/l:1;dx=h.ox+dx*k;dz=h.oz+dz*k;}h.ox=dx;h.oz=dz;h.tx=x+dx;h.tz=z+dz;
}
// The way on from the end of a path. In a hurry (to: where the bird is) the one that leads there; otherwise where most people go, and seldom back.
function wayOn(h){
 const n=h.dir>0?h.way.b:h.way.a,l=lundWalks.at.get(n);let sum=0,pick=null;const h0=headingOut(h.way,-h.dir)+Math.PI;
 const w=l.map(([p,d])=>{if(p===h.way&&l.length>1)return 0;const bend=Math.abs(wrap(headingOut(p,d)-h0+Math.PI,tau)-Math.PI),v=Math.sqrt(p.busy)*(bend<.6?1.6:bend<1.9?.7:.08)*(lundWalks.at.get(d>0?p.b:p.a).length<2?.15:1)*(p.len<.8?.6:1)*(h.bike?[1,1,1,1,0,4][p.kind]:1);sum+=v;return v;});
 let r=Math.random()*sum;for(let k=0;k<l.length;k++)if(w[k]>0){pick=l[k];if((r-=w[k])<0)break;}
 return pick||l[0];
}
function headingOut(p,d){const L=p.line,n=L.length;return d>0?Math.atan2(L[2]-L[0],L[3]-L[1]):Math.atan2(L[n-4]-L[n-2],L[n-3]-L[n-1]);}
function goOn(h,to){ // over to the next path when the end of this one is reached
 for(let k=0;k<8;k++){if(to>=0&&to<=h.way.len){h.s=to;return;}
  const past=to<0?-to:to-h.way.len,[p,d]=h.next||wayOn(h);h.next=null;h.way=p;h.dir=d;to=d>0?past:p.len-past;}
 h.s=clamp(to,0,h.way.len);
}
// ---- Over the street.
function crossingAhead(h,far){
 for(const o of h.way.over){const D=(o.at-h.s)*h.dir-o.half;if(D>-.4&&D<far)return o;}
 if(!h.next){const D=h.dir>0?h.way.len-h.s:h.s;if(D<far+4)h.next=wayOn(h);} // (one that begins right round the corner)
 return null;
}
function clearToCross(o){
 for(const t of tanks)if(Math.hypot(t.x-o.x,t.z-o.z)<24)return false;
 for(const c of carPool.values()){if(Math.abs(c.x-o.x)>46||Math.abs(c.z-o.z)>46)continue;let base=-c.s,w=c.way;
  for(let k=0;k<4&&w;k++){if(w.street&&w.street.id===o.street){const q=w.over.find(q=>q.at===o.s);if(q){const D=base+q.s-c.len/2,past=base+q.s+c.len/2;if(past>-1&&D<(c.speed<.5?.3:2+c.speed*2.3))return false;}}base+=w.len;w=c.ahead[k];if(base>50)break;}}
 return true;
}
const zebraHas=(o,z)=>{z.s=o.s;const l=zebras.get(o.street);if(l)l.push(z);else zebras.set(o.street,[z]);};
// ---- Somebody on their own walk, dt seconds on.
function stroll(h,dt){
 let want=h.pace;
 if(h.lead){
  if(scored.has(h.lead.id)||!strollers.has(h.lead.id)||h.lead.run){if(scored.has(h.lead.id)&&h.mode!=='cross'){h.mode='stand';h.until=elapsed+3+3*hash(h.phase,1,9);h.gaze=[h.lead.x,h.lead.z];}alone(h);}
  else{keepUp(h);h.gaze=h.mode==='stand'?h.lead.gaze||[h.lead.x,h.lead.z]:null;h.off+=clamp(sideOf(h)-h.off,-.5*dt,.5*dt);return;}
 }
 if(h.mode==='walk'||h.mode==='stand')for(const s of scares){
  if(s.t<=h.seen||elapsed-s.t<.15+.7*hash(h.phase,2,9)||doomed(h))continue;h.seen=s.t;
  if(Math.abs(s.x-h.x)<17&&Math.abs(s.z-h.z)<17&&elapsed-s.t<3){h.mode='stand';h.until=elapsed+2.5+4.5*Math.random();h.gaze=[s.x,s.z];}}
 if(h.mode==='stand'){want=0;if(elapsed>h.until&&!doomed(h)){h.mode='walk';h.gaze=null;h.rest=elapsed+(9+28*Math.random())/h.calm;if(Math.random()<.12){h.dir=-h.dir;h.next=null;h.off=-h.off;}}}
 else if(h.mode==='wait'){want=0;h.waits+=dt;if((h.look-=dt)<=0){h.look=.25;if(clearToCross(h.over)&&!doomed(h))h.mode='cross';else if(h.waits>20){h.mode='walk';h.over=null;h.dir=-h.dir;h.next=null;h.off=-h.off;}}}
 else if(h.mode==='cross'){want=h.jog||h.bike?h.pace:Math.max(1.25,h.pace*1.15);if((h.s-h.over.at)*h.dir>h.over.half||!h.way.over.includes(h.over)){h.mode='walk';h.over=null;}}
 else{const o=crossingAhead(h,.35+h.v*.45);if(o){h.over=o;h.mode='wait';h.waits=h.look=0;if(h.v>.5&&clearToCross(o))h.mode='cross';} // (nobody stops at an empty street)
  else if(!h.jog&&!h.bike&&elapsed>h.rest&&!doomed(h)&&h.way.kind!==3){h.mode='stand';h.until=elapsed+1.8+6*Math.random()*Math.random()/Math.min(1,h.calm);const r=Math.random(),a=spotYaw+(h.dir<0?Math.PI:0)+(h.off>0?1.5:-1.5);h.gaze=r<.6?[h.x+Math.sin(a)*4,h.z+Math.cos(a)*4]:null;}}
 h.v+=clamp(want-h.v,-3*dt,(h.jog||h.bike?3:1.8)*dt);goOn(h,h.s+h.dir*h.v*dt);h.off+=clamp(sideOf(h)-h.off,-.5*dt,.5*dt);
}
// Once the hunt is on, everyone leaves the path and runs straight for the bird, each to a place of their own below it, round the corners of the houses. There they stand and look up.
function hunt(h,dt){
 let r=h.run;if(!r||h.chase!==chaseSerial){r=h.run={vx:Math.sin(h.yaw)*h.v,vz:Math.cos(h.yaw)*h.v,go:true,side:h.umbRoll<.5?1:-1,along:0,late:.1+.7*h.umbRoll,check:1.5,x:h.x,z:h.z,turned:0};h.chase=chaseSerial;h.mode='hunt';h.gaze=null;h.over=null;h.next=null;}
 const a=h.phase*5,X=bird.x+Math.sin(a)*(1.5+h.side*7),Z=bird.z+Math.cos(a)*(1.5+h.side*7),top=(2.75+.55*wanted)*(h.bike?1.25:h.calm<1?.74:.86+.3*h.umbRoll),dx=X-h.x,dz=Z-h.z,d=Math.hypot(dx,dz)||1;
 r.late-=dt;if((r.check-=dt)<=0){if(r.go&&r.late<0&&Math.hypot(h.x-r.x,h.z-r.z)<1.1){r.late=1.5+3*h.umbRoll;r.along=0;}r.x=h.x;r.z=h.z;r.check=1;} // (whoever gets nowhere stands still and looks up)
 if(d>3)r.go=true;else if(d<.8)r.go=false;const v=r.go&&r.late<0?Math.min(top,d*1.7):0;let wx=dx/d*v,wz=dz/d*v;r.along-=dt;
 let first=true;for(const q of housesAt(h.x,h.z)){if(h.x<q.x0-1||h.x>q.x1+1||h.z<q.z0-1||h.z>q.z1+1)continue;const E=houseEdge(q,h.x,h.z);if(E.d>.95)continue;
  const tx=-E.nz,tz=E.nx;let into=wx*E.nx+wz*E.nz;
  if(first&&v>0&&(into<0||r.along>0)){let on=wx*tx+wz*tz;if(r.along>0)on=r.side*v;else if(Math.abs(on)<v*.45){if(Math.abs(on)>v*.12)r.side=Math.sign(on);r.along=1.2+1.6*h.umbRoll;on=r.side*v;} // straight at a wall: along it for a while, and see
   wx=tx*on;wz=tz*on;into=0;}
  else if(into<0){wx-=E.nx*into;wz-=E.nz*into;if(Math.hypot(wx,wz)<.3*v&&elapsed-r.turned>1){r.side=-r.side;r.turned=elapsed;}}
  first=false;const out=clamp((.55-E.d)*5,0,2.5);wx+=E.nx*out;wz+=E.nz*out;if(E.d<.1){const q=Math.min(.1-E.d,2*dt);h.x+=E.nx*q;h.z+=E.nz*q;}}
 const ax=wx-r.vx,az=wz-r.vz,l=Math.hypot(ax,az),k=l>11*dt?11*dt/l:1;r.vx+=ax*k;r.vz+=az*k;h.x+=r.vx*dt;h.z+=r.vz*dt;h.v=Math.hypot(r.vx,r.vz);
}
// It is over: back to the nearest path.
function backToPath(h){
 let best=null,least=1e9;for(let i=h.i-1;i<=h.i+1;i++)for(let j=h.j-1;j<=h.j+1;j++)for(const q of lundWalks.cells.get(i+','+j)||[]){walkSpot(q.p,q.s);const d=Math.hypot(spotX-h.x,spotZ-h.z);if(d<least){least=d;best=q;}}
 if(best){h.way=best.p;h.s=best.s;}h.off=sideOf(h);h.next=null;h.run=null;h.mode='walk';h.rest=elapsed+5;h.ox=NaN;
}
function moveWalker(h,dt){
 const hit=scored.has(h.id),x=h.x,z=h.z;let yaw=null,running=false;
 if(hit){alone(h);if(h.bike&&h.seat){h.seat=false;h.left=[h.x,h.z,h.yaw];}if(h.mode!=='cross'||!h.over||elapsed-(fallen.get(h.id)??-9)<6.4){h.running=h.hunts=h.umb=false;if(h.mode==='cross'){const q=h.zebra;q.waits=undefined;q.x=h.x;q.z=h.z;q.vx=q.vz=0;zebraHas(h.over,q);}return;} // they stay where it happened, except out in the street: up again, they get out of it first
  h.leaves=true;h.v=Math.max(1.1,Math.min(1.5,h.pace));goOn(h,h.s+h.dir*h.v*dt);if(!h.way.over.includes(h.over)||(h.s-h.over.at)*h.dir>h.over.half){h.mode='over';h.leaves=false;}}
 else if(wanted)hunt(h,dt);else{if(h.run)backToPath(h);stroll(h,dt);}
 if(h.mode!=='hunt'){aimAt(h,dt);const dx=h.tx-h.x,dz=h.tz-h.z,k=Math.min(1-Math.exp(-dt*(h.bike?3:h.v>2?6:3.6)),Math.max(1.7,h.v*1.6)*dt/(Math.hypot(dx,dz)||1));h.x+=dx*k;h.z+=dz*k;}
 const vx=dt>0?(h.x-x)/dt:0,vz=dt>0?(h.z-z)/dt:0,v=Math.hypot(vx,vz);
 if(v>.35)yaw=Math.atan2(vx,vz);
 if(h.mode==='hunt'){if(v<=.6)yaw=Math.atan2(bird.x-h.x,bird.z-h.z);running=v>.6;}
 else if(h.mode==='wait'){const o=h.over;yaw=spotYaw+(h.dir<0?Math.PI:0);if(!h.lead){const q=h.zebra;q.waits=h.waits;zebraHas(o,q);}}
 else if(h.gaze&&h.v<.4&&v<.5)yaw=Math.atan2(h.gaze[0]-h.x,h.gaze[1]-h.z);
 else running=h.jog&&v>1;
 if(h.bike){h.seat=!hit;running=false;}h.y=0;
 if(h.mode==='cross'&&h.over){const q=h.zebra;q.waits=undefined;q.x=h.x;q.z=h.z;q.vx=vx;q.vz=vz;zebraHas(h.over,q);}
 if(yaw!==null)h.yaw=yaw;h.i=Math.floor(h.x/tile);h.j=Math.floor(h.z/tile);h.hunts=wanted>0&&!hit;h.running=running;h.umb=!hit&&wanted>=3&&h.umbRoll<.3&&!brokeUmb.has(h.id);
}
function footIn(h,t){ // where somebody will be in t seconds: what the aim goes by
 paveX=h.x;paveZ=h.z;if(!h.way||h.mode!=='walk'&&h.mode!=='cross')return;
 let p=h.way,s=h.s+h.dir*h.v*t;if((s<0||s>p.len)&&h.next){const past=s<0?-s:s-p.len;const [q,d]=h.next;p=q;s=d>0?past:p.len-past;}
 walkSpot(p,s);paveX+=spotX+h.ox-h.tx;paveZ+=spotZ+h.oz-h.tz;
}
// ---- Those who stay put: the market on Mårtenstorget, the cafés, the students on the lawn of Lundagård.
const lundLife=new Map();
(()=>{
 const at=(x,z)=>{const key=Math.floor(x/tile)+','+Math.floor(z/tile);let c=lundLife.get(key);if(!c)lundLife.set(key,c={tables:[],stalls:[],folk:[]});return c;};
 const free=(x,z,r)=>{if(housesAt(x,z).some(h=>houseEdge(h,x,z).d<r)||houseAt(x,z))return false;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=lundCells.get(Math.floor(x/tile)+i,Math.floor(z/tile)+j);if(!c)continue;
   if(c.trees.some(t=>Math.hypot(t.x-x,t.z-z)<r+.5)||c.lamps.some(l=>Math.hypot(l[0]-x,l[1]-z)<r)||c.parked.some(p=>Math.hypot(p.x-x,p.z-z)<r+2.2)||c.benches.some(p=>Math.hypot(p.x-x,p.z-z)<r+.6)||c.things.some(p=>Math.hypot(p.x-x,p.z-z)<r+.8)||c.walls.some(w=>Math.hypot(w.x-x,w.z-z)<r+w.l/2))return false;}
  return true;};
 const clear=(x,z,r)=>{for(const m of lundLife.values())for(const q of [...m.tables,...m.stalls])if(Math.hypot(q[0]-x,q[1]-z)<r)return false;return true;},R=(x,z,k)=>hash(Math.round(x*10),Math.round(z*10),k),paint=(x,z)=>Math.floor(R(x,z,7)*parasolPaint.length);
 const folk=(x,z,label,shouts,base=15,c)=>at(x,z).folk.push({x,z,c:c||colors[Math.floor(R(x,z,3)*colors.length)],base,label,shout:shouts[Math.floor(R(x,z,5)*shouts.length)]});
 const inside=(q,x,z)=>insideRings(q,x,z);
 const square=(x,z)=>LUND.squares.find(q=>q.box[0]<x&&q.box[2]>x&&q.box[1]<z&&q.box[3]>z&&inside(q,x,z));
 // The market: rows of stalls, with somebody in front of each.
 const M=square(161,-366)||square(150,-350);
 if(M){let n=0;for(let a=0;a<6;a++)for(let b=0;b<5&&n<16;b++){const x=128+a*6.6-b*.9,z=-372+b*7.2+a*.9;if(!inside(M,x,z)||!free(x,z,2.6)||!clear(x,z,6))continue;at(x,z).stalls.push([x,z,paint(x,z)]);n++;
   folk(x+.6,z+1.9*(b%2?-1:1),'TORGHANDEL',['MINA JORDGUBBAR!','FÄRSKPOTATISEN!','TRE FÖR TVÅ!','MIN SVAMP!','MIN SPETTEKAKA!']);if(R(x,z,8)<.5)folk(x-1,z+2.1*(b%2?-1:1),'TORGKUND',['MIN KASSE!','JAG VILLE HA RABATT!','EKOLOGISKT!']);}}
 // The cafés: tables with parasols near the walls round the squares.
 const street=(x,z,r)=>LUND.streets.some(s=>{const l=s.line;for(let k=2;k<l.length;k+=2){const dx=l[k]-l[k-2],dz=l[k+1]-l[k-1],t=clamp(((x-l[k-2])*dx+(z-l[k-1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(l[k-2]+dx*t-x,l[k-1]+dz*t-z)<s.w/2+r)return true;}return false;}); // (cars go through some of the squares)
 const cafe=(q,most,shouts)=>{let n=0;const [x0,z0,x1,z1]=q.box;for(let x=x0+2;x<x1&&n<most;x+=3.4)for(let z=z0+2;z<z1&&n<most;z+=3.4){if(R(x,z,11)<.35||!inside(q,x,z)||!free(x,z,1.9)||!clear(x,z,3.6))continue;let d=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const h of housesAt(x+i*6,z+j*6))d=Math.min(d,houseEdge(h,x,z).d);if(d>6||street(x,z,2))continue;
   at(x,z).tables.push([x,z,paint(x,z)]);n++;folk(x+1.15,z+.3,'FIKAPAUS',shouts);if(R(x,z,12)<.7)folk(x-1.1,z-.4,'FIKAPAUS',shouts);}};
 for(const [x,z,n] of [[-30,-251,10],[161,-366,8],[-310,245,6],[-323,-131,6],[-314,36,3]]){const q=square(x,z);if(q)cafe(q,n,['MIN LATTE!','MIN BULLE!','MIN RÄKMACKA!','JAG HADE JUST SATT MIG!']);}
 // Students on the lawns, in rings of three or four; tourists and a professor or two.
 const lawns=(x0,z0,x1,z1,n,label,shouts)=>{let left=n;for(let k=0;k<n*14&&left;k++){const x=mix(x0,x1,hash(k,n,81)),z=mix(z0,z1,hash(k,n,82));if(!LUND.green.some(g=>g.box[0]<x&&g.box[2]>x&&g.box[1]<z&&g.box[3]>z&&inside(g,x,z))||!free(x,z,2.4))continue;left--;
   const m=3+Math.floor(hash(k,n,83)*2);for(let a=0;a<m;a++){const w=a*tau/m+hash(k,n,84)*tau;folk(x+Math.cos(w)*1.5,z+Math.sin(w)*1.5,label,shouts,20);}}};
 lawns(-60,-70,95,60,7,'LUNDASTUDENT',['MIN TENTA!','MIN HATT!','JAG SKULLE BARA PLUGGA!','MIN KURSBOK!','CSN BETALAR!','MIN FALAFEL!','JAG BYTER TILL UPPSALA!']);
 lawns(-500,-700,-260,-400,7,'PICKNICK',['MIN MACKA!','FILTEN ÄR NYTVÄTTAD!','MIN KUBB!']);lawns(520,-200,680,20,3,'BOTANIKERN',['MIN ORKIDÉ!','DET DÄR ÄR INTE GÖDSEL!']);
 // A wedding has just come out of the west door of the cathedral.
 {const s=.35,a=-.94,put=(out,on,label,c,base,more)=>{const x=-22.5+a*out+s*on,z=-95.5+s*out-a*on;if(!houseAt(x,z))at(x,z).folk.push({x,z,c,base,label,...more});};
  put(17,-.7,'BRÖLLOPSKAOS','#f4f1ea',60,{shout:'MIN KLÄNNING!',bride:true});put(17,.7,'BRÖLLOPSKAOS','#1d2026',60,{shout:'MIN KOSTYM!'});
  for(let n=0;n<8;n++)put(19.5+n%4*1.5,n<4?-2.6-.3*(n%2):2.6+.3*(n%2),'BRÖLLOPSGÄST',colors[n*3%colors.length],15,{});}
 for(const [x,z,label,shout,base,c] of [[-52,-112,'TURISTEN','MIN SELFIE!',25,'#e8b23a'],[-50,-116,'TURISTEN','DET HÄR STOD INTE I GUIDEBOKEN!',25,'#2f6f9f'],[-47,-98,'DOMPROSTEN','GUD SER DIG!',50,'#17181b'],[-8,52,'PROFESSORN','MIN AVHANDLING!',50,'#4a3524'],[14,53,'REKTORN','JAG HÖJER INTAGNINGSKRAVEN!',60,'#1d2026']])if(!houseAt(x,z))at(x,z).folk.push({x,z,label,shout,base,c});
})();
{const old=block;block=(i,j)=>{const b=old(i,j);if(!b.lively){b.lively=true;const l=lundLife.get(i+','+j);if(l){b.tables.push(...l.tables);b.stalls.push(...l.stalls);b.folk.push(...l.folk);}}return b;};}
