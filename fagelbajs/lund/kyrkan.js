'use strict';
// ---- Inside the cathedral. The doors of Lunds domkyrka stand open (lund/domkyrkan.js has them): in from the west between the towers, along the nave, over the altar and out through the apse, or
// out to either side through the transept. Here is all that is hollow in it: what the bird, the drops and the camera meet there, how it looks, who is there and what happens to them.
// It has the same frame as the outside: s runs along the church from the west front (0) to the apse (86), t across it towards the north from the middle of the nave, and y is up.
const lundChurch=(()=>{
 const turn=-.3532,cs=Math.cos(turn),sn=Math.sin(turn),X0=-27.75,Z0=-93.95,at=(s,y,t)=>[X0+s*cs-t*sn,y,Z0+s*sn+t*cs],alongOf=(x,z)=>(x-X0)*cs+(z-Z0)*sn,acrossOf=(x,z)=>(z-Z0)*cs-(x-X0)*sn;
 const FL=.3,CH=1.6,NW=6.9,AW=14.15,TS=55.1,TE=69.9,TN=19.5,MID=62.5,END=77,R=8.1,SPRING=14.4,RISE=6,BAY=5.4625,B0=10.7,LOFT=9,CROWNS=[16.16,32.55,48.94],HANG=20.2,CROWN=9.3,CLOCK=8.75;
 // ---- What is hollow. Rooms that reach into each other: s0,s1,t0,t1, the floor, and how each is closed above: arch [the way it runs, half its width, where it springs] or vault [where it springs, how much it rises].
 // (They reach well into each other, or there would be a wall in the air where they meet.)
 const rooms=[],room=(s0,s1,t0,t1,y0,o)=>rooms.push({s0,s1,t0,t1,y0,...o});
 room(-1.7,7,-3,3,FL,{arch:['s',3,4.6]});                       // the west door
 room(1.7,TS+6,-NW,NW,FL,{vault:[SPRING,RISE,B0,BAY*2]});          // the nave
 for(const n of [-1,1]){const a=n<0?-AW:8.1,b=n<0?-8.1:AW;
  room(11.2,53.9,a,b,FL,{vault:[6,2.9,B0,BAY]});                   // an aisle
  for(let k=0;k<8;k++){const c=B0+BAY*(k+.5);room(c-1.95,c+1.95,n<0?-11:3.5,n<0?-3.5:11,FL,{arch:['t',1.95,5.1,c]});} // the arches into it
  room(50.5,59,n*11.3-2.3,n*11.3+2.3,FL,{arch:['s',2.3,5.1,n*11.3]});
  room(MID-3,MID+3,n<0?-22.7:14,n<0?-14:22.7,FL,{arch:['t',3,5.1,MID]});} // the doors of the transept
 room(TS,TE,-TN,TN,FL,{vault:[SPRING,RISE,TS,TE-TS]});              // the transept and the crossing
 room(TE-3.5,END+1,-7.2,7.2,CH,{vault:[SPRING,RISE,TE,END-TE]});    // the choir
 room(79,88,-2.7,2.7,CH,{arch:['s',2.7,4.75]});                   // the way out in the east
 // What stands in there: boxes that cannot be flown through. what: for those who are hit there.
 const stuff=[['organ',1.7,6.2,-NW,NW,8.3,9.1],['organ',1.7,3.9,-5.6,5.6,9,19.6],['clock',CLOCK-1.85,CLOCK+1.85,6.1,7,FL,10.4],['clock',CLOCK-1.6,CLOCK+1.6,5.3,7,4,4.45],['altar',75.3,76.5,-1.7,1.7,CH,2.75],['pulpit',50.2,52.2,-6.9,-5,FL,3.6],['font',58.2,59.6,-7.4,-6,FL,1.5]]
  .map(([what,s0,s1,t0,t1,y0,y1])=>({what,s0,s1,t0,t1,y0,y1})),ROW=2.3,ROWS=16,PEWS=14.2;
 // How far inside a place is: metres to the nearest wall, floor or vault, less than nothing in the stone. near: what that is, and which way is out of it.
 const near={d:-9,n:[0,1,0],what:'',roof:false};
 function depth(s,y,t,drop){
  near.d=-9;near.what='';near.roof=false;const n=near.n;if(s<-2||s>89||y>20.6||y<-1||Math.abs(t)>23)return -9;
  let d=-9;
  for(const q of rooms){let e=y-q.y0,a=0,b=1,c=0,roof=false;const w0=s-q.s0,w1=q.s1-s,w2=t-q.t0,w3=q.t1-t;if(e<=d||w0<=d||w1<=d||w2<=d||w3<=d)continue;
   if(w0<e){e=w0;a=1;b=c=0;}if(w1<e){e=w1;a=-1;b=c=0;}if(w2<e){e=w2;c=1;a=b=0;}if(w3<e){e=w3;c=-1;a=b=0;}
   if(q.arch){const [way,w,h,m=0]=q.arch;if(y>h){const o=(way==='s'?t:s)-m,l=Math.hypot(o,y-h)||1;if(w-l<e){e=w-l;b=-(y-h)/l;a=way==='s'?0:-o/l;c=way==='s'?-o/l:0;roof=b<-.7;}}}
   else if(y>q.vault[0]){const h=ceiling(q,s,t)-y;if(h*.8<e){e=h*.8;a=c=0;b=-1;roof=true;}}
   if(e>d){d=e;n[0]=a;n[1]=b;n[2]=c;near.roof=roof;}}
  if(s>END-4){ // the apse: a round, with half a dome on it (and it reaches a bit into the choir, no wider than that is)
   const o=Math.max(0,s-END),l=(Math.hypot(o,t)||1)+(s<END?R-7.2:0),u=y-11.4;let e=Math.min(y-CH,s-END+4),k=e===y-CH?0:1;const w=u>0?R-Math.hypot(l,u):R-l;if(w<e){e=w;k=2;}
   if(e>d){d=e;near.roof=false;if(k===2){const L=u>0?Math.hypot(l,u):l;n[0]=-o/L;n[1]=u>0?-u/L:0;n[2]=-t/L;near.what=y>9?'mosaic':'';near.roof=n[1]<-.75;}else{n[0]=k;n[1]=1-k;n[2]=0;}}}
  if(d<=-1)return near.d=d;
  const box=(q,s0,s1,t0,t1,y0,y1)=>{const a=Math.max(s0-s,s-s1),b=Math.max(t0-t,t-t1),c=Math.max(y0-y,y-y1),e=Math.max(a,b,c);if(e>=d)return;d=e;near.what=q;near.roof=false;n[0]=n[1]=n[2]=0;if(c===e){n[1]=y-y1>y0-y?1:-1;near.roof=n[1]<0;}else if(a===e)n[0]=s-s1>s0-s?1:-1;else n[2]=t-t1>t0-t?1:-1;};
  for(const q of stuff)if(s>q.s0-3&&s<q.s1+3)box(q.what,q.s0,q.s1,q.t0,q.t1,q.y0,q.y1);
  if(y<3&&s>PEWS-1.5&&s<PEWS+ROWS*ROW+1&&Math.abs(t)<NW)for(const [a,b] of [[-6,-1.4],[1.4,6]]){
   if(!drop){box('pew',PEWS,PEWS+ROW*(ROWS-1)+.7,a,b,FL,1.25);continue;} // (the bird cannot get down between them, but a drop can)
   const k=clamp(Math.round((s-PEWS-.3)/ROW),0,ROWS-1)*ROW+PEWS;box('pew',k,k+.5,a,b,FL,.78);box('pew',k+.5,k+.62,a,b,FL,1.25);}
  return near.d=d;}
 function ceiling(q,s,t){const [y,rise,from,len]=q.vault,wide=(q.t1-q.t0)/2;let u=((s-from)%len+len)%len/len*2-1,mid=(q.t0+q.t1)/2,w=wide;if(from===TS){mid=Math.abs(t)<NW?0:Math.sign(t)*(NW+TN)/2;w=Math.abs(t)<NW?NW:(TN-NW)/2;}else if(s<B0&&from===B0&&len>BAY)u=(s-1.7)/(B0-1.7)*2-1;
  const v=clamp((t-mid)/w,-1,1);u=clamp(u,-1,1);return y+rise*Math.sqrt(1-Math.min(u*u,v*v));}
 const close=(x,z,r)=>Math.abs(x-11)<54+r&&Math.abs(z+108)<42+r,inAt=(x,y,z,drop)=>close(x,z,0)?depth(alongOf(x,z),y,acrossOf(x,z),drop):-9,indoors=(x,y,z)=>inAt(x,y,z)>0&&alongOf(x,z)>.5&&alongOf(x,z)<85.6&&Math.abs(acrossOf(x,z))<20.6;
 const outward=()=>[near.n[0]*cs-near.n[2]*sn,near.n[1],near.n[0]*sn+near.n[2]*cs];
 {const old=solid;solid=(x,y,z,r=0)=>{if(y<21&&close(x,z,0)&&depth(alongOf(x,z),y,acrossOf(x,z),!r)>=r)return false;return old(x,y,z,r);};}
 {const old=wallContact;wallContact=(b,radius)=>{const q=old(b,radius);if(b.y>21||!close(b.x,b.z,0))return q;const d=inAt(b.x,b.y,b.z);if(d<=-2||d>=radius||!q||d<0&&q.depth-radius<-d)return q&&d>=radius?null:q; // (from which side of the wall it came: out the shortest way)
   return {n:outward(),depth:radius-d,ground:near.n[1]>.9&&!near.what,roof:near.roof,cause:{organ:'Orgeln vann.',clock:'Klockan vann.',pew:'Kyrkbänken vann.',altar:'Altaret vann.',pulpit:'Predikstolen vann.',font:'Dopfunten vann.'}[near.what]||(near.n[1]>.9?'Kyrkgolvet vann.':'Domkyrkan vann.')};};}
 {const old=wallAt;wallAt=(x,y,z)=>{if(y<21&&close(x,z,0)){const d=inAt(x,y,z,true);if(d>-.5&&d<.5){if(Math.abs(near.n[1])>.75)return null;const n=outward(),l=Math.hypot(n[0],n[2]);return {yaw:Math.atan2(n[0],n[2]),x:x+n[0]/l*(.04-d),z:z+n[2]/l*(.04-d),within:true};}}return old(x,y,z);};}
 {const old=layAt;layAt=(x,y,z)=>y<21&&close(x,z,0)&&inAt(x,y,z,true)>-.3?flatLay:old(x,y,z);}
 {const old=layStain;layStain=s=>{const r=old(s);if(s.y<21&&s.y>=FL-.1&&close(s.x,s.z,0)&&inAt(s.x,s.y,s.z,true)>-.3){if(s.wall===undefined)r.set([-1e6,1e6,-1e6,1e6],12);else r.set([-2.2,2.2,-s.y,2.5],12);}return r;};}
 const floorAt=(x,z,y)=>{const s=alongOf(x,z);return inAt(x,Math.min(y,5),z)>-.5&&s>-1.4&&s<87?s>69.5?CH:FL:-9;};
 {const old=supportAt;supportAt=(x,z)=>{const h=old(x,z);return bird.y<21&&close(x,z,0)?Math.max(h,floorAt(x,z,bird.y)):h;};}
 // ---- The camera: it comes along in through the doors, and in there it never goes into a wall. inHall: how much the picture is of the inside (0…1), for the light.
 let pull=1,inHall=0;
 {const old=setCamera;setCamera=dt=>{old(dt);const c=camera,b=bird;if(!close(c.x,c.z,6)){pull=1;return;}
   let f=1;if(b.y<21&&inAt(b.x,b.y,b.z)>0){for(let k=1;k<=10;k++){const q=k/10,x=mix(b.x,c.x,q),y=mix(b.y,c.y,q),z=mix(b.z,c.z,q);if(inAt(x,y,z)<.45&&solid(x,y,z,.3)){f=Math.max(.12,(k-1)/10);break;}}}
   pull=f<pull?mix(pull,f,1-Math.exp(-dt*26)):mix(pull,f,1-Math.exp(-dt*3.5));if(f<pull-.25)pull=f+.25;if(pull<.995){c.x=mix(b.x,c.x,pull);c.y=mix(b.y+.25*(1-pull),c.y,pull);c.z=mix(b.z,c.z,pull);}};}
 // In there no sun and little sky comes in: what is drawn by the ordinary programs (the bird, people) gets the warm light of the candles instead.
 const warmSky=[1.75,1.36,.98],warmGround=[.95,.62,.36],mixed=[0,0,0],blend=(a,b,k)=>{for(let i=0;i<3;i++)mixed[i]=a[i]+(b[i]-a[i])*k;return mixed;};
 {const old=lightUniforms;lightUniforms=prog=>{old(prog);if(inHall<.01||prog!==progMesh&&prog!==progBird)return;const u=prog.u;if(u.uSkyCol)gl.uniform3fv(u.uSkyCol,blend(sky.sky,warmSky,inHall));if(u.uGroundCol)gl.uniform3fv(u.uGroundCol,blend(sky.ground,warmGround,inHall));};}

 // ---- The model: corners of eleven numbers: place, way, colour, what it is made of and how much light reaches it. Everything is given in s,y,t.
 const STONE=0,PLAIN=1,GLASS=2,GOLD=3,WOOD=4,METAL=5,FIRE=6,FLOOR=7,VAULT=8,N=11,C=o=>typeof o==='string'?rgb(o):o;
 const pale=C('#b9ab93'),dim=C('#8f826e'),cream=C('#d6c8ab'),oak=C('#5a3a22'),dark=C('#2c1c12'),gold=C('#d9a233'),brass=C('#b98a35'),blue=C('#1f3f86'),red=C('#a02a22'),white=C('#e9e3d4'),black=C('#17151a'),silver=C('#aeb2b4');
 function shape(){
  const d=[],m={d,
   v(p,n,c,k,l=1){d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],k,l);},
   // A flat piece, seen from the side that `to` points at.
   flat(P,to,c,k=STONE,l=1){const a=P[0],b=P[1],e=P[2],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const q=Math.hypot(...n)||1,f=n[0]*to[0]+n[1]*to[1]+n[2]*to[2]<0?-1:1;n=n.map(v=>v/q*f);
    for(let j=2;j<P.length;j++)for(const i of [0,j-1,j])m.v(P[i],n,c,k,Array.isArray(l)?l[i]:l);return m;},
   box(s0,s1,y0,y1,t0,t1,c,k=STONE,l=1,under=false){m.flat([[s0,y0,t0],[s1,y0,t0],[s1,y1,t0],[s0,y1,t0]],[0,0,-1],c,k,l).flat([[s0,y0,t1],[s1,y0,t1],[s1,y1,t1],[s0,y1,t1]],[0,0,1],c,k,l).flat([[s0,y0,t0],[s0,y0,t1],[s0,y1,t1],[s0,y1,t0]],[-1,0,0],c,k,l).flat([[s1,y0,t0],[s1,y0,t1],[s1,y1,t1],[s1,y1,t0]],[1,0,0],c,k,l).flat([[s0,y1,t0],[s1,y1,t0],[s1,y1,t1],[s0,y1,t1]],[0,1,0],c,k,l);
    if(under)m.flat([[s0,y0,t0],[s1,y0,t0],[s1,y0,t1],[s0,y0,t1]],[0,-1,0],c,k,l*.6);return m;},
   // Round and upright, or a lathe: [radius, height] from below. a0,a1: only a part of the way round.
   turned(s,t,P,c,k=PLAIN,n=8,l=1,a0=0,a1=tau){for(let j=1;j<P.length;j++){const [r,y]=P[j-1],[q,h]=P[j],e=Math.hypot(q-r,h-y)||1,nr=(h-y)/e,ny=(r-q)/e;for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,p=(w,u,g)=>[[s+Math.cos(w)*u,g,t+Math.sin(w)*u],[Math.cos(w)*nr,ny,Math.sin(w)*nr]],Q=[p(a,r,y),p(b,r,y),p(b,q,h),p(a,q,h)],col=typeof c==='function'?c(j,i):c;
     for(const g of q<.005?[0,1,2]:r<.005?[0,2,3]:[0,1,2,0,2,3])m.v(Q[g][0],Q[g][1],col,k,l);}}return m;},
   disc(P,r0,r1,n,col,k=PLAIN,l=1,a0=0,a1=tau){for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,q=(w,r)=>P(Math.cos(w)*r,Math.sin(w)*r),c=typeof col==='function'?col(i):col;m.flat(r0<.01?[q(a,0),q(a,r1),q(b,r1)]:[q(a,r0),q(a,r1),q(b,r1),q(b,r0)],P.out,c,k,l);}return m;}};
  return m;}
 // A wall with round-arched openings side by side: P(u,y,d) is a place on it, d in towards the room; {u, w, y, h: where the arch begins, deep, back}.
 const wallOn=(P,out)=>Object.assign(P,{out,side:[P(1,0,0)[0]-P(0,0,0)[0],0,P(1,0,0)[2]-P(0,0,0)[2]]});
 function pierced(m,P,u0,u1,y0,y1,holes,c=pale,k=STONE,n=10){
  if(gfx>1&&holes.length&&holes.every(o=>o.glass)){for(const o of holes)m.flat([P(o.u-o.w/2,o.y,.02),P(o.u+o.w/2,o.y,.02),...[0,1,2,3,4].map(j=>P(o.u+Math.cos(Math.PI*j/4)*o.w/2,o.h+Math.sin(Math.PI*j/4)*o.w/2,.02))],P.out,WHITE,GLASS);holes=[];}
  let u=u0;const f=(...q)=>m.flat(q.map(([a,b])=>P(a,b,0)),P.out,c,k);
  for(const o of holes){const l=o.u-o.w/2,r=o.u+o.w/2,arc=[...Array(n+1)].map((_,j)=>{const a=Math.PI*(1-j/n);return [o.u+Math.cos(a)*o.w/2,o.h+Math.sin(a)*o.w/2];}),e=-(o.deep??.5),h=n>>1;
   if(l-u>.01)f([u,y0],[l,y0],[l,y1],[u,y1]);if(o.y-y0>.01)f([l,y0],[r,y0],[r,o.y],[l,o.y]);f([l,y1],...arc.slice(0,h+1));f([r,y1],...arc.slice(h));f([l,y1],arc[h],[r,y1]);
   const S=P.side,ring=[[l,o.y],...arc,[r,o.y]],in_=o.in||c;for(let j=1;j<ring.length;j++){const a=ring[j-1],b=ring[j],q=[(b[1]-a[1]),-(b[0]-a[0])];m.flat([P(a[0],a[1],0),P(b[0],b[1],0),P(b[0],b[1],e),P(a[0],a[1],e)],[S[0]*q[0],q[1],S[2]*q[0]],in_,k,.85);}
   if(o.glass){m.flat([P(l,o.y,e),P(r,o.y,e),...arc.slice().reverse().map(([a,b])=>P(a,b,e))],P.out,WHITE,GLASS);m.flat([P(l,o.y,0),P(r,o.y,0),P(r,o.y,e),P(l,o.y,e)],[0,1,0],c,k);}
   u=r;}
  if(u1-u>.01)f([u,y0],[u1,y0],[u1,y1],[u,y1]);}
 // A vault over s0…s1, t0…t1: two barrels that cross. The creases run where it is cut.
 function vault(m,s0,s1,t0,t1,y,rise,n=8,c=cream){
  const S=(s0+s1)/2,T=(t0+t1)/2,A=(s1-s0)/2,B=(t1-t0)/2,e=j=>Math.sin((j/n*2-1)*Math.PI/2),h=(u,v)=>y+rise*Math.sqrt(Math.max(0,1-Math.min(u*u,v*v))),P=(i,j)=>[S+e(i)*A,h(e(i),e(j)),T+e(j)*B];
  const nor=(u,v,along)=>{const w=Math.min(.985,Math.abs(along?v:u)),k=rise/(along?B:A)*w/Math.sqrt(1-w*w)*Math.sign(along?v:u),l=Math.hypot(k,1);return along?[0,-1/l,-k/l]:[-k/l,-1/l,0];};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=[i,j],b=[i+1,j],q=[i+1,j+1],d=[i,j+1],tri=i===j||i+j===n-1?(i===j?[[a,b,q],[a,q,d]]:[[a,b,d],[b,q,d]]):[[a,b,q],[a,q,d]];
   for(const g of tri){const u=g.reduce((o,p)=>o+e(p[0]),0)/3,v=g.reduce((o,p)=>o+e(p[1]),0)/3,along=Math.abs(v)<Math.abs(u);for(const p of g){const U=e(p[0]),V=e(p[1]);m.v(P(...p),nor(U,V,along),c,VAULT,1-.35*(Math.abs(Math.abs(U)-Math.abs(V))<.02?1:0));}}}}
 // A band of stone under a vault, across the way s (at s, from t0 to t1) or along it.
 function rib(m,s,t0,t1,y,rise,w=.8,lower=.32,n=12,turned=false){const T=(t0+t1)/2,B=(t1-t0)/2,q=(j,k)=>{const a=Math.PI*(1-j/n);return [T+Math.cos(a)*(B-k),y+Math.sin(a)*(rise-k)];},P=turned?(a,h,o)=>[a,h,s+o]:(a,h,o)=>[s+o,h,a];
  for(let j=0;j<n;j++){const a=q(j,lower),b=q(j+1,lower),c=q(j,-.1),d=q(j+1,-.1),mid=[T-(a[0]+b[0])/2,-(a[1]+b[1])/2+y];m.flat([P(...a,-w/2),P(...b,-w/2),P(...b,w/2),P(...a,w/2)],turned?[mid[0],Math.min(mid[1],-.1),0]:[0,Math.min(mid[1],-.1),mid[0]],pale,STONE);for(const e of [-1,1])m.flat([P(...a,e*w/2),P(...b,e*w/2),P(...d,e*w/2),P(...c,e*w/2)],turned?[0,0,e]:[e,0,0],pale,STONE,.8);}}
 function hall(){
  const m=shape(),few=gfx>0,bare=gfx>1,V=[8,6,4][gfx];
  // The floor, in pieces that follow the hill. The carpet and the slabs are in the shader.
  const tiles=(s0,s1,t0,t1,y)=>{const a=Math.max(1,Math.round((s1-s0)/7)),b=Math.max(1,Math.round((t1-t0)/7));for(let i=0;i<a;i++)for(let j=0;j<b;j++){const p=(u,v)=>[s0+(s1-s0)*(i+u)/a,y,t0+(t1-t0)*(j+v)/b];m.flat([p(0,0),p(1,0),p(1,1),p(0,1)],[0,1,0],WHITE,FLOOR);}};
  tiles(-.8,B0,-NW,NW,FL);tiles(B0,TS,-AW,AW,FL);tiles(TS,TE,-TN-1,TN+1,FL);tiles(TE,86.1,-R,R,CH);
  for(let k=0;k<5;k++)m.box(68.2+.34*k,TE+.1,FL,FL+.26*(k+1),-7.2+.0,7.2,pale,STONE); // up to the choir
  // The nave: arches on pillars, a ledge, and a row of windows high up in every bay.
  for(const n of [-1,1]){
   const P=wallOn((u,y,d)=>[u,y,n*(NW-d)],[0,0,-n]),Q=wallOn((u,y,d)=>[u,y,n*(8.1+d)],[0,0,n]),O=wallOn((u,y,d)=>[u,y,n*(AW-d)],[0,0,-n]),bays=[...Array(8)].map((_,k)=>B0+BAY*(k+.5));
   pierced(m,P,1.7,TS,FL,9.6,bays.map(u=>({u,w:3.9,y:FL,h:5.1,deep:1.2,in:cream})),pale,STONE,[12,8,6][gfx]);pierced(m,P,1.7,TS,9.6,20.5,bays.map(u=>({u,w:1.7,y:11.5,h:14.5,deep:.55,glass:true})),pale,STONE,few?6:8);
   m.box(1.7,TS,9.2,9.6,n>0?NW-.24:-NW,n>0?NW:-NW+.24,cream,PLAIN,1,true);
   if(!bare)pierced(m,Q,B0,53.9,FL,9.4,bays.map(u=>({u,w:3.9,y:FL,h:5.1,deep:.01})),dim,STONE,few?6:12);
   pierced(m,O,B0,53.9,FL,9.4,bays.map(u=>({u,w:1.5,y:3.3,h:6.1,deep:.15,glass:true})),dim,STONE,few?6:8);
   m.flat([[11.2,FL,n*8.1],[11.2,FL,n*AW],[11.2,9.4,n*AW],[11.2,9.4,n*8.1]],[1,0,0],dim);
   for(let k=0;k<8;k++)vault(m,B0+BAY*k,B0+BAY*(k+1),n<0?-AW:8.1,n<0?-8.1:AW,6,2.9,bare?2:4,C('#b9ac92'));
   // Half-round shafts on the pillars: every other one goes all the way up to the vault.
   for(let k=0;k<=8;k++){const s=B0+BAY*k,tall=k%2===0,top=tall?SPRING:9.2,a0=n>0?Math.PI:0,r=tall?.42:.3;m.turned(s,n*NW,bare?[[r*1.4,FL],[r,FL+.6],[r,top-.75],[r*1.75,top]]:[[r*1.5,FL],[r*1.5,FL+.35],[r,FL+.6],[r,top-.75],[r*1.65,top-.12],[r*1.75,top]],(j)=>j>(bare?2:3)?cream:pale,STONE,[7,5,4][gfx],1,a0,a0+Math.PI);if(bare)continue;
    if(k&&k<8&&!few)m.turned(s,n*8.1,[[.42,FL],[.28,FL+.5],[.28,5.5],[.46,6]],dim,STONE,4,1,n>0?0:Math.PI,n>0?Math.PI:tau);
    for(const e of [-1,1])if(k+e>=0&&k+e<=8)m.turned(s+e*.8,n*7.5,[[.3,FL],[.2,FL+.45],[.2,4.55],[.38,5.1]],cream,STONE,few?4:6,1);}
   // The way from the aisle into the transept.
   const W=wallOn((u,y,d)=>[TS+d,y,n*(NW+u)],[1,0,0]),I=wallOn((u,y,d)=>[53.9-d,y,n*(NW+u)],[-1,0,0]),c=11.3-NW;pierced(m,W,0,TN-NW,FL,20.5,[{u:c,w:4.6,y:FL,h:5.1,deep:1.2,in:cream}]);pierced(m,I,1.2,AW-NW,FL,9.4,[{u:c,w:4.6,y:FL,h:5.1,deep:.01}],dim);
   // The transept: its gable with the open doors, and its east wall.
   const G=wallOn((u,y,d)=>[MID+u,y,n*(TN-d)],[0,0,-n]);pierced(m,G,-7.4,7.4,FL,10,[{u:0,w:6,y:FL,h:5.1,deep:.65,in:cream}],pale,STONE,few?8:12);pierced(m,G,-7.4,7.4,10,20.5,[-4.1,0,4.1].map(u=>({u,w:1.7,y:11,h:14.8,deep:.2,glass:true})));m.box(TS,TE,9.7,10.05,n>0?TN-.22:-TN,n>0?TN:-TN+.22,cream,PLAIN,1,true);
   const E=wallOn((u,y,d)=>[TE-d,y,n*(7.2+u)],[-1,0,0]);pierced(m,E,0,TN-7.2,FL,20.5,[{u:(TN-7.2)/2,w:2,y:9.5,h:13.6,deep:.5,glass:true}]);
   vault(m,TS,TE,n<0?-TN:NW,n<0?-NW:TN,SPRING,RISE,V);rib(m,n*(NW+.2),TS,TE,SPRING,RISE,1.1,.3,few?8:12,true);
   for(const [s,a] of [[TS,0],[TE,1]])m.turned(s,n*NW,[[.75,FL],[.75,FL+.4],[.52,FL+.7],[.52,SPRING-.9],[.9,SPRING-.1],[.95,SPRING]],pale,STONE,[8,5,4][gfx],1);
   // The choir and its window, and the edge where the apse begins.
   const K=wallOn((u,y,d)=>[u,y,n*(7.2-d)],[0,0,-n]);pierced(m,K,TE,END,CH,20.5,[{u:(TE+END)/2,w:1.7,y:9.5,h:13.6,deep:.4,glass:true}]);m.flat([[END,CH,n*7.2],[END,CH,n*R],[END,15.5,n*R],[END,15.5,n*7.2]],[1,0,0],pale);
   m.box(70.6,75,CH,CH+1.15,n>0?6.1:-7.2,n>0?7.2:-6.1,oak,WOOD);m.box(70.6,75,CH+1.15,CH+3.4,n>0?6.95:-7.2,n>0?7.2:-6.95,oak,WOOD);for(let k=0;k<6;k++)m.turned(70.8+k*.8,n*6.85,[[.12,CH+3.3],[.02,CH+4.3]],gold,METAL,4); // the choir stalls
  }
  const E0=wallOn((u,y,d)=>[1.7+d,y,u],[1,0,0]);pierced(m,E0,-NW,NW,FL,8.4,[{u:0,w:6,y:FL,h:4.6,deep:.02}],pale,STONE,14);pierced(m,E0,-NW,NW,8.4,20.5,[]);
  vault(m,1.7,B0,-NW,NW,SPRING,RISE,V);for(let k=0;k<4;k++)vault(m,B0+BAY*2*k,B0+BAY*2*(k+1),-NW,NW,SPRING,RISE,V);vault(m,TS,TE,-NW,NW,SPRING,RISE,V);vault(m,TE,END,-7.2,7.2,SPRING,RISE,V);
  for(let k=0;k<=4;k++)rib(m,B0+BAY*2*k,-NW,NW,SPRING,RISE,k===4?1.3:.8,.3,[12,8,6][gfx]);rib(m,TE,-7.2,7.2,SPRING,RISE,1.1,.3,[12,8,6][gfx]);
  // The apse: wall, little columns, two windows, the arch that stands open, and the half dome with its picture of gold.
  const A=wallOn((u,y,d)=>[END+Math.cos(u/R)*(R-d),y,Math.sin(u/R)*(R-d)],[-1,0,0]),half=Math.PI/2*R;
  {const n=[20,14,10][gfx];const piece=(a,b,y0,y1)=>{for(let k=0,q=Math.max(1,Math.round((b-a)/1.3));k<q;k++){const l=a+(b-a)*k/q,r=a+(b-a)*(k+1)/q,mid=(l+r)/2/R;m.flat([A(l,y0,0),A(r,y0,0),A(r,y1,0),A(l,y1,0)],[-Math.cos(mid),0,-Math.sin(mid)],pale);}};
   piece(-half,-2.7,CH,7.7);piece(2.7,half,CH,7.7);for(let k=0;k<12;k++){const a=Math.PI*(1-k/12),b=Math.PI*(1-(k+1)/12),l=Math.cos(a)*2.7,r=Math.cos(b)*2.7,h=4.75+Math.sin(a)*2.7,g=4.75+Math.sin(b)*2.7;m.flat([A(l,h,0),A(r,g,0),A(r,7.7,0),A(l,7.7,0)],[-1,0,0],pale);m.flat([A(l,h,0),A(r,g,0),A(r,g,-1),A(l,h,-1)],[0,-(h+g)/2+4,-(l+r)/2],cream);}for(const e of [-1,1])m.flat([A(e*2.7,CH,0),A(e*2.7,4.75,0),A(e*2.7,4.75,-1),A(e*2.7,CH,-1)],[0,0,-e],cream);
   const wins=[-.98,.98];let from=-half;for(const w of wins){piece(from,w*R-.9,7.7,11.4);const l=w*R-.9,r=w*R+.9,O=[-Math.cos(w),0,-Math.sin(w)];m.flat([A(l,7.7,0),A(r,7.7,0),A(r,8.1,0),A(l,8.1,0)],O,pale).flat([A(l,8.1,-.1),A(r,8.1,-.1),A(r,11,-.1),A(l,11,-.1)],O,WHITE,GLASS).flat([A(l,11,0),A(r,11,0),A(r,11.4,0),A(l,11.4,0)],O,pale);from=r;}piece(from,half,7.7,11.4);
   for(let k=0;k<n;k++){const a=-Math.PI/2+Math.PI*k/n,b=a+Math.PI/n,M=[9,6,5][gfx];for(let j=0;j<M;j++){const p=(w,i)=>{const e=i/M*Math.PI/2,q=[Math.cos(e)*Math.cos(w),Math.sin(e),Math.cos(e)*Math.sin(w)];return [[END+q[0]*R,11.4+q[1]*R,q[2]*R],q.map(v=>-v)];},Q=[p(a,j),p(b,j),p(b,j+1),p(a,j+1)];for(const g of j===M-1?[0,1,2]:[0,1,2,0,2,3])m.v(Q[g][0],Q[g][1],WHITE,GOLD);}
    for(const [y0,y1,d] of [[7.55,7.8,.16],[11.2,11.55,.2]])m.flat([A(a*R,y0,d),A(b*R,y0,d),A(b*R,y1,d),A(a*R,y1,d)],[-Math.cos(a),0,-Math.sin(a)],cream,PLAIN).flat([A(a*R,y0,0),A(b*R,y0,0),A(b*R,y0,d),A(a*R,y0,d)],[0,-1,0],dim,PLAIN);}
   if(!bare)for(let k=0;k<5;k++)for(const e of [-1,1]){const a=e*(.46+k*.25),q=A(a*R,0,.28);m.turned(q[0],q[2],few?[[.22,CH],[.14,CH+.4],[.14,5.6],[.28,6.1]]:[[.24,CH],[.24,CH+.2],[.14,CH+.4],[.14,5.6],[.28,6],[.28,6.15]],cream,STONE,few?4:6);if(k<4){const w=e*(.46+(k+.5)*.25),arc=[...Array(7)].map((_,j)=>{const f=Math.PI*j/6;return [w*R+Math.cos(f)*1,6.1+Math.sin(f)*1.05];});for(let j=0;j<6;j++)m.flat([A(...arc[j],.22),A(...arc[j+1],.22),A(arc[j+1][0]*1,arc[j+1][1]+.22,.22),A(arc[j][0],arc[j][1]+.22,.22)],[-Math.cos(w),0,-Math.sin(w)],cream,PLAIN);}}
   const top=[...Array(17)].map((_,j)=>{const f=Math.PI*j/16;return [END,11.4+Math.sin(f)*R,Math.cos(f)*R];});for(let j=0;j<16;j++)m.flat([top[j],top[j+1],[END,20.8,top[j+1][2]],[END,20.8,top[j][2]]],[-1,0,0],pale);}
  // The altar with its cloth, and a cross and two candles on it.
  m.box(75.3,76.5,CH,2.7,-1.7,1.7,white,PLAIN).box(75.2,76.6,2.6,2.75,-1.8,1.8,white,PLAIN).box(75.28,75.3,CH+.05,2.6,-.5,.5,red,PLAIN);m.box(75.9,76,2.75,4.3,-.06,.06,gold,METAL).box(75.9,76,3.6,3.74,-.45,.45,gold,METAL);for(const t of [-1.3,1.3]){m.turned(75.9,t,[[.16,2.75],[.05,2.85],[.05,3.3]],gold,METAL,5).turned(75.9,t,[[.045,3.3],[.045,3.75]],white,FIRE,4,.5);m.turned(75.9,t,[[.02,3.75],[.06,3.85],[.01,4.05]],C('#ffc860'),FIRE,4,5);}
  // The pulpit, with a lid over it, and the font.
  m.turned(51.2,-6,[[.3,FL],[.35,1.5],[.95,1.9],[1.05,2],[1.05,3.3],[1.15,3.35],[1.15,3.5],[.95,3.5],[.95,2.3],[.01,2.3]],(j,i)=>j===4&&i%2?gold:oak,WOOD,few?6:8);m.turned(51.2,-6,[[.1,5.6],[1.25,5.6],[1.3,5.85],[.7,6.2],[.15,7]],oak,WOOD,few?6:8).box(51,51.4,3.4,5.7,-6.9,-6.75,oak,WOOD);
  m.turned(58.9,-6.7,[[.7,FL],[.6,.5],[.35,.7],[.4,1],[.75,1.3],[.75,1.5],[.6,1.5],[.55,1.35],[.01,1.35]],dim,STONE,few?5:8);
  // The organ on its loft: oak, gold and pipes, the longest in the middle and out at the sides.
  m.box(1.7,6.2,8.5,9.05,-NW,NW,oak,WOOD,1,true).box(6,6.2,LOFT,9.95,-NW,NW,oak,WOOD).box(5.95,6.25,9.9,10.02,-NW,NW,gold,METAL,1,true);for(let k=0;k<11;k++)m.box(6.2,6.24,8.75,9.7,-6.5+k*1.24-.42,-6.5+k*1.24+.42,k%2?red:blue,PLAIN);
  for(const n of [-1,1])m.turned(5.6,n*4.4,[[.26,FL],[.18,.8],[.18,7.8],[.36,8.4]],oak,WOOD,6);
  m.box(1.75,3.3,LOFT,12.4,-5.6,5.6,oak,WOOD).box(3.3,3.9,LOFT,11,-1.1,1.1,dark,WOOD).box(3.9,4,10,10.25,-.9,.9,white,PLAIN);
  {const tower=(t,w,y1,n)=>{m.box(1.75,3.3,12.4,y1+.6,t-w-.12,t-w,oak,WOOD).box(1.75,3.3,12.4,y1+.6,t+w,t+w+.12,oak,WOOD).box(1.75,3.5,y1,y1+.65,t-w-.2,t+w+.2,oak,WOOD,1,true).box(1.75,2.3,12.4,y1,t-w,t+w,dark,WOOD);if(!bare)for(let k=0;k<3;k++)m.box(3.45,3.52,y1+.62+.18*k,y1+.8+.18*k,t-w*(1-.3*k),t+w*(1-.3*k),gold,METAL);
     for(let k=0;k<n;k++){const u=t-w+w*2*(k+.5)/n,f=Math.abs(k-(n-1)/2)/(n/2),r=w/n*.86,h=y1-.25-f*(y1-13.5)*.32;m.turned(2.95,u,bare?[[r,12.5],[r,h]]:[[r*.35,12.5],[r,13.1],[r,h]],k%2?silver:C('#c9ccca'),METAL,[7,3,2][gfx],1.1,-Math.PI*.55,Math.PI*.55);if(!bare)m.flat([[2.96+r,13.2,u-r*.45],[2.96+r,13.2,u+r*.45],[2.96+r,13.45,u+r*.45],[2.96+r,13.45,u-r*.45]],[1,0,0],dark,PLAIN,.3);}};
   tower(0,1.35,19.2,5);tower(-2.35,.8,16.6,5);tower(2.35,.8,16.6,5);tower(-4.35,1.05,18.2,5);tower(4.35,1.05,18.2,5);}
  // The clock: Horologium mirabile Lundense. The dial of the hours above, Mary and the kings in the middle, and the calendar below.
  {const s=CLOCK,D=6.1,F=(y,o=0)=>wallOn((a,b)=>[s-a,y+b,D-o],[0,0,-1]);m.box(s-1.85,s+1.85,FL,9.4,D,NW,C('#27406f'),PLAIN).box(s-2,s+2,9.35,9.6,D-.15,NW,gold,METAL,1,true).box(s-2,s+2,FL,.8,D-.1,NW,oak,WOOD);for(const e of [-1,1]){m.box(s+e*1.85-.13,s+e*1.85+.13,.8,9.35,D-.12,D+.2,red,PLAIN).turned(s+e*1.85,D-.05,[[.2,9.6],[.24,10],[.06,10.5],[.13,10.65],[.01,10.85]],gold,METAL,6);}
   const zodiac=['#c0392b','#2d6fb0','#d8a02c','#3b8a55','#8a4a9c','#d0702c'].map(C);let P=F(7.05,.05);
   m.disc(P,0,.62,20,C('#13305e'),PLAIN,1.3).disc(P,.62,.7,20,gold,METAL).disc(P,.7,1.1,24,i=>zodiac[(i>>1)%6],PLAIN,1.5).disc(P,1.1,1.18,24,gold,METAL).disc(P,1.18,1.6,24,i=>i%2?white:C('#d9cfae'),PLAIN,1.5).disc(P,1.6,1.74,24,gold,METAL);P=F(7.05,.07);for(let k=0;k<24;k++){const a=k/24*tau;m.flat([P(Math.cos(a-.02)*1.24,Math.sin(a-.02)*1.24),P(Math.cos(a+.02)*1.24,Math.sin(a+.02)*1.24),P(Math.cos(a+.035)*1.54,Math.sin(a+.035)*1.54),P(Math.cos(a-.035)*1.54,Math.sin(a-.035)*1.54)],P.out,black,PLAIN,.6);}
   P=F(2.3,.05);m.disc(P,0,.5,16,red,PLAIN,1.4).disc(P,.5,.58,20,gold,METAL).disc(P,.58,.95,24,i=>i%2?C('#1f5a3c'):C('#e2d6b4'),PLAIN,1.4).disc(P,.95,1.32,36,i=>i%3?white:zodiac[(i/3|0)%6],PLAIN,1.4).disc(P,1.32,1.43,24,gold,METAL);
   m.box(s-1.6,s+1.6,4,4.4,5.3,D,oak,WOOD,1,true).box(s-1.62,s+1.62,4.38,4.46,5.26,D,gold,METAL).box(s-.42,s+.42,4.46,5.35,D-.02,D+.1,gold,METAL);for(const e of [-1,1])m.box(s+e*1.35-.24,s+e*1.35+.24,4.46,5.25,D-.03,D+.1,black,PLAIN,.2); // two little doors that the kings come out of and go in by
   m.turned(s,D-.16,[[.22,4.46],[.2,4.75],[.12,4.98],[.02,5.0]],C('#2f6fc0'),PLAIN,6,1.4).turned(s,D-.16,[[.02,4.96],[.085,5.04],[.08,5.14],[.01,5.2]],C('#d9a684'),PLAIN,6,1.4);}
  // The pews.
  for(let k=0;k<ROWS;k++)for(const [a,b] of [[-6,-1.4],[1.4,6]]){const s=PEWS+k*ROW;m.flat([[s,.76,a],[s+.5,.76,a],[s+.5,.76,b],[s,.76,b]],[0,1,0],oak,WOOD).flat([[s,.6,a],[s,.76,a],[s,.76,b],[s,.6,b]],[-1,0,0],oak,WOOD).flat([[s+.5,1.25,a],[s+.6,1.25,a],[s+.6,1.25,b],[s+.5,1.25,b]],[0,1,0],oak,WOOD);for(const [q,o] of [[s+.5,-1],[s+.6,1]])m.flat([[q,FL,a],[q,1.25,a],[q,1.25,b],[q,FL,b]],[o,0,0],oak,WOOD);if(!bare)for(const t of [a,b-.1])m.box(s-.05,s+.62,FL,t===(a<0?b-.1:a)?1.35:1.1,t,t+.1,dark,WOOD);}
  return m.d;}
 // What moves, each round its own middle: a chandelier that hangs from 0,0,0, a bell likewise, a king, a knight, a hand of the clock.
 const parts=(()=>{
  const of=f=>{const m=shape();f(m);return Float32Array.from(m.d);},L=HANG-CROWN,ring=(m,r,y,h,c,n=14)=>m.turned(0,0,n<14?[[r-.04,y],[r,y+h],[r-.12,y+h]]:[[r,y],[r,y+h],[r-.1,y+h],[r-.1,y],[r,y]],c,METAL,n),lamp=low=>of(m=>{const n=low?10:14;
    m.box(-.03,.03,-L+1.5,0,-.03,.03,brass,METAL);ring(m,1.6,-L,.16,brass,n);ring(m,.8,-L+.75,.12,brass,n);m.turned(0,0,[[.02,-L-.4],[.26,-L-.15],[.12,-L+.2],[.1,-L+1.2],[.22,-L+1.45],[.02,-L+1.6]],brass,METAL,low?4:8);
    for(let k=0;k<4;k++){const a=k*tau/4,c=Math.cos(a),s=Math.sin(a);for(const [r,y,q,h] of [[.05,1.4,1.55,.12],[.1,.1,1.55,.05]])m.flat([[c*r-s*.03,-L+y,s*r+c*.03],[c*r+s*.03,-L+y,s*r-c*.03],[c*q+s*.03,-L+h,s*q-c*.03],[c*q-s*.03,-L+h,s*q+c*.03]],[0,1,0],brass,METAL);}
    for(let k=0;k<(low?12:18);k++){const u=low?8:12,o=k<u,a=k*tau/(o?u:low?4:6),r=o?1.55:.75,x=Math.cos(a)*r,z=Math.sin(a)*r,y=o?-L+.16:-L+.87;m.turned(x,z,[[.055,y],[.045,y+.34]],white,FIRE,low?3:4,.9).turned(x,z,low?[[.07,y+.4],[.001,y+.7]]:[[.02,y+.36],[.07,y+.46],[.005,y+.7]],C('#ffb84a'),FIRE,low?3:4,6);}});
  return {crown:lamp(false),small:lamp(true),
   bell:of(m=>m.box(-.12,.12,-.35,.2,-1.7,1.7,oak,WOOD).turned(0,0,[[.12,-.35],[.62,-.5],[.78,-.75],[.86,-1.6],[1.1,-2.15],[1.38,-2.5],[1.42,-2.62],[1.2,-2.55]],(j)=>j===3?C('#8a6a34'):C('#76592c'),METAL,14,1.6).turned(0,0,[[.05,-1],[.06,-2.5],[.2,-2.7],[.01,-2.95]],black,METAL,6)),
   king:of(m=>m.turned(0,0,[[.24,0],[.2,.45],[.13,.72],[.03,.76]],WHITE,PLAIN,7,1.5).turned(0,0,[[.02,.7],[.1,.78],[.095,.9],[.02,.97]],C('#c98f66'),PLAIN,6,1.4).turned(0,0,[[.1,.9],[.12,.93],[.14,1.06],[.02,.98]],gold,METAL,6,1.6).box(.1,.3,.42,.6,-.09,.09,gold,METAL)),
   knight:of(m=>m.turned(0,0,[[.3,0],[.34,.5],[.3,.9],[.12,1.02]],silver,METAL,7,1.4).turned(0,0,[[.02,.98],[.17,1.08],[.16,1.32],[.02,1.46]],silver,METAL,7,1.4).box(-.03,.03,1.4,1.75,-.06,.06,red,PLAIN,1.4).box(.2,.95,.72,.8,-.03,.03,white,METAL,1.6)),
   hand:of(m=>m.box(-.05,.05,-.3,1.45,-.02,.02,gold,METAL,1.6).turned(0,0,[[.1,-.03],[.1,.03]],gold,METAL,8)),short:of(m=>m.box(-.08,.08,-.25,.95,-.02,.02,C('#e05a2a'),METAL,1.8))};})();
 // ---- On the card.
 const attribute=()=>{for(const [k,n,o] of [[0,3,0],[1,3,3],[2,4,6],[3,1,10]]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,N*4,o*4);}};
 const store=(data,use)=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,use);attribute();gl.bindVertexArray(null);return {vao,buf};};
 let still=null,built=-1,count=0,lids=0;const loose={data:new Float32Array(N*3*2600),n:0,...store(null)};
 function build(){ // the first time somebody comes near, and again for another level of graphics
  built=gfx;  const D=hall(),toWorld=()=>{for(let k=0;k<D.length;k+=N){const [x,,z]=at(D[k],0,D[k+2]),a=D[k+3],b=D[k+5];D[k]=x;D[k+2]=z;D[k+3]=a*cs-b*sn;D[k+5]=a*sn+b*cs;}};toWorld();
  const own=hills.fit(Array.from({length:D.length/N},(_,k)=>k),(k,to)=>{to[0]=D[k*N];to[1]=D[k*N+2];},(a,b,t)=>{for(let k=0;k<N;k++)D.push(k===9?D[a*N+k]:mix(D[a*N+k],D[b*N+k],t));return D.length/N-1;},()=>.05);
  // From far away only the dark in the doorways is drawn.
  const m=shape();m.flat([[4,0,-3.2],[4,0,3.2],[4,8,3.2],[4,8,-3.2]],[-1,0,0],black,FIRE,1).flat([[84.6,1.4,-3],[84.6,1.4,3],[84.6,8,3],[84.6,8,-3]],[1,0,0],black,FIRE,1);for(const n of [-1,1])m.flat([[MID-3.2,0,n*19],[MID+3.2,0,n*19],[MID+3.2,8.5,n*19],[MID-3.2,8.5,n*19]],[0,0,n],black,FIRE,1);
  const Q=new Float32Array((own.length+m.d.length/N)*N);let o=0;for(const c of own)for(let k=0;k<N;k++)Q[o++]=D[c*N+k];count=own.length;for(let k=0;k<m.d.length;k+=N){const [x,y,z]=at(m.d[k],m.d[k+1],m.d[k+2]);Q.set([x,y,z,...m.d.slice(k+3,k+N)],o);o+=N;}lids=m.d.length/N;still=store(Q,gl.STATIC_DRAW);}
 function ready(){if(built===gfx)return;if(still){gl.deleteBuffer(still.buf);gl.deleteVertexArray(still.vao);}build();}
 const VS_=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in float aLit;
uniform mat4 uVP;out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;
const float C=${cs.toFixed(6)},S=${sn.toFixed(6)};
void main(){vW=aPos;vC=vec4(aCol.rgb,1.);vSeed=aCol.a;vA=aLit;vS=vec3(0.);vec2 q=aPos.xz-vec2(${X0},${Z0});vL=vec3(q.x*C+q.y*S,aPos.y,q.y*C-q.x*S);vN=vec3(aNor.x*C+aNor.z*S,aNor.y,aNor.z*C-aNor.x*S);gl_Position=uVP*vec4(aPos,1.);}`;
 const FS_=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`
uniform vec3 uRay; // towards the sun as it shines in, in s,y,t
const float C=${cs.toFixed(6)},S=${sn.toFixed(6)};
vec3 stained(vec2 p){ // leaded glass: lozenges, with a round picture here and there
 vec2 q=vec2(p.x+p.y,p.x-p.y)*1.6,i=floor(q);float h=h21(i+3.);return h<.26?vec3(1.,.72,.25):h<.5?vec3(.25,.5,1.):h<.68?vec3(1.,.2,.14):h<.84?vec3(.95,.92,.8):vec3(.2,.8,.42);}
float oval(vec2 p,vec2 c,vec2 r){p=(p-c)/r;return step(dot(p,p),1.);}
float stick(vec2 p,vec2 a,vec2 b,float r){p-=a;b-=a;return step(length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)),r);}
vec3 mosaic(vec2 p){ // Christ in glory in gold, blue and white, under a dove. It is quite a fat dove.
 float x=abs(p.x),a=atan(p.x,9.9-p.y);vec3 c=vec3(.78,.47,.08);
 c=mix(c,vec3(1.,.72,.2),step(.62,fract(a*4.5+.5))*step(p.y,9.2)*.6);
 c=mix(c,vec3(.03,.10,.33),step(1.,length((p-vec2(0.,5.))/vec2(3.6,5.3)))*step(.45,fract(length((p-vec2(0.,5.))/vec2(3.6,5.3))*2.6))*.85);
 vec2 g=vec2(fract(p.x*.62)-.5,fract(p.y*.62)-.5);if(length((p-vec2(0.,5.))/vec2(3.6,5.3))>1.)c=mix(c,vec3(1.,.8,.35),step(length(g),.13));
 float robe=step(x,mix(1.75,.72,clamp((p.y-1.4)/4.4,0.,1.)))*step(1.4,p.y)*step(p.y,6.2);vec3 cloth=mix(vec3(.82,.8,.72),vec3(.62,.62,.6),step(.6,fract(p.x*2.2+p.y*.12)));
 cloth=mix(cloth,vec3(.09,.2,.55),step(p.x*1.5+p.y*.55,2.6)*step(p.y,5.8));c=mix(c,cloth,robe);
 float arm=stick(vec2(x,p.y),vec2(.55,5.7),vec2(2.35,7.),.36);c=mix(c,vec3(.82,.8,.72),arm);c=mix(c,vec3(.72,.4,.24),oval(vec2(x,p.y),vec2(2.62,7.2),vec2(.3)));
 c=mix(c,vec3(.75,.1,.06),oval(p,vec2(0.,7.1),vec2(1.35)));c=mix(c,vec3(1.,.76,.22),oval(p,vec2(0.,7.1),vec2(1.18)));c=mix(c,vec3(.2,.1,.05),oval(p,vec2(0.,6.95),vec2(.64,.84)));c=mix(c,vec3(.74,.42,.26),oval(p,vec2(0.,7.1),vec2(.44,.52)));c=mix(c,vec3(.03),oval(vec2(x,p.y),vec2(.17,7.2),vec2(.09)));
 vec2 d=p-vec2(0.,10.2);vec3 w=vec3(1.,.98,.92);c=mix(c,w,oval(d,vec2(0.),vec2(.62,.5)));c=mix(c,w,step(abs(d.y-.35-.35*abs(d.x)),.42-.17*abs(d.x))*step(abs(d.x),2.1));c=mix(c,w,oval(d,vec2(0.,-.55),vec2(.3)));c=mix(c,vec3(.8,.3,.1),oval(d,vec2(0.,-.62),vec2(.1,.16)));
 if(p.y<1.15){float n=floor(p.x/.95),h=h21(vec2(n,4.)),u=(fract(p.x/.95)-.5)*.95;c=vec3(.05,.14,.36);c=mix(c,h<.3?vec3(.6,.12,.08):h<.6?vec3(.75,.7,.6):h<.8?vec3(.12,.38,.2):vec3(.75,.45,.1),oval(vec2(u,p.y),vec2(0.,.05),vec2(.34,.62)));c=mix(c,vec3(1.,.75,.2),oval(vec2(u,p.y),vec2(0.,.8),vec2(.25)));c=mix(c,vec3(.7,.42,.27),oval(vec2(u,p.y),vec2(0.,.78),vec2(.15)));}
 return c;}
float window(vec2 h,float from,float step_,float y0,float y1,float w){float a=abs(fract((h.x-from)/step_)-.5)*step_;return smoothstep(w+.22,w-.12,a)*smoothstep(y0-.25,y0+.15,h.y)*smoothstep(y1+.25,y1-.35,h.y);}
void main(){
 vec3 f=vL,n=normalize(vN),e=uEye-vW,c=vC.rgb,em=vec3(0.);float far=length(e);e/=far;vec3 v=vec3(e.x*C+e.z*S,e.y,e.z*C-e.x*S);if(dot(n,v)<0.)n=-n;
 float k=vSeed,lit=vA,shine=0.;vec2 q=abs(n.y)>.72?f.xz:abs(n.x)>.6?vec2(f.z,f.y):vec2(f.x,f.y);vec2 px=fwidth(q)+1e-4;
 if(k>5.5&&k<6.5){o=vec4(tone(c*lit),1.);return;}
 if(k<.5){ // blocks of sandstone
  vec2 b=q/vec2(.92,.44),fb=px/vec2(.92,.44);float row=floor(b.y);b.x+=.5*mod(row,2.)+.3*h21(vec2(row,3.));float fine=1.-smoothstep(.3,1.,max(fb.x,fb.y)),r=h21(vec2(floor(b.x),row));
  c*=1.+fine*.3*(r-.5);c=mix(c,c*vec3(1.12,.98,.8),fine*step(.7,fract(r*7.)));c*=1.-.32*fine*max(band(b.x,.04,fb.x),band(b.y,.08,fb.y));
#if LEVEL<2
  c*=.8+.4*vnoise(q*.6)*(1.-.0*f.y);c*=.93+.14*vnoise(q*7.);
#endif
 }else if(k>1.5&&k<2.5){ // a window with the day behind it
  vec3 g=stained(q);vec2 w=abs(fract(vec2(q.x+q.y,q.x-q.y)*1.6)-.5),fw=px*1.6;float lead=max(smoothstep(.44-fw.x,.47,w.x),smoothstep(.44-fw.y,.47,w.y));lead=max(lead,step(.95,fract(q.y*.8+.5)));float bright=mix(.8,1.7,smoothstep(-.3,.6,dot(n,-uRay)));
  o=vec4(tone(g*g*bright*(1.-.85*lead)*vec3(1.25,1.15,1.)),1.);return;
 }else if(k<3.5&&k>2.5){
  float up=asin(clamp((f.y-11.4)/${R},0.,1.)),a=atan(f.z,f.x-${END}.);vec2 p=vec2(-a*cos(up*.8),up)*${R},cell=vec2(LEVEL==2?.24:.15),i=floor(p/cell);float h=h21(i),fine=1.-smoothstep(.5,1.3,max(fwidth(p.x),fwidth(p.y))/cell.x);c=mosaic((i+.5)*cell);c*=mix(1.,.72+.56*h,fine);
  vec2 j=abs(fract(p/cell)-.5);c*=1.-.35*fine*smoothstep(.38,.5,max(j.x,j.y));float t=fract(h*9.+dot(v,vec3(3.3,2.1,4.7)));em=c*c*vec3(1.6,1.3,.8)*(.30+.9*fine*pow(t,9.));c*=.8;
 }else if(k<4.5&&k>3.5){c*=.75+.5*vnoise(vec2(q.x*(abs(n.y)>.7?1.:9.),q.y*(abs(n.y)>.7?14.:1.3)));shine=.12;}
 else if(k<5.5&&k>4.5){shine=1.;}
 else if(k<7.5&&k>6.5){ // slabs, worn in the middle, and the red carpet
  vec2 b=f.xz/1.15;b.x+=.5*mod(floor(b.y),2.);vec2 fb=fwidth(f.xz)/1.15+1e-4;float fine=1.-smoothstep(.3,1.,max(fb.x,fb.y)),r=h21(floor(b));c=mix(vec3(.17,.155,.135),vec3(.30,.265,.215),r);if(f.x>${TS.toFixed(1)}&&f.y<1.)c=mix(c,mod(floor(f.x/1.5)+floor(f.z/1.5),2.)<.5?vec3(.34,.31,.26):vec3(.07,.065,.065),.75);c*=1.-.35*fine*max(band(b.x,.03,fb.x),band(b.y,.03,fb.y));shine=.25;
  float w=abs(f.z);if(w<1.12&&f.x>.5&&f.x<75.2){c=w>.86&&w<1.?vec3(.62,.40,.10):vec3(.30,.018,.022)*(.85+.3*vnoise(f.xz*9.));shine=0.;}
 }else if(k>7.5){ // plaster, with a painted line along the ribs
  c*=.92+.16*vnoise(q*.8);}
 // Light: a little from everywhere, cooler up by the windows; the candles; the day through the doors; and the sun through the windows on its side.
 float open=smoothstep(2.,17.,f.y);vec3 L=mix(vec3(.185,.145,.105),vec3(.27,.25,.235),open)*(.78+.22*n.y);
 L*=.55+.45*smoothstep(0.,1.6,f.y-(f.x>69.?${CH}:${FL})+max(n.y,0.)*2.);
 if(abs(f.z)>7.6&&f.x<54.5)L*=.82;
 for(int i=0;i<4;i++){vec3 d=(i<3?vec3(${CROWNS[0]}+${(CROWNS[1]-CROWNS[0]).toFixed(3)}*float(i),${CROWN+.4},0.):vec3(75.,4.6,0.))-f;float r=dot(d,d);L+=(i<3?vec3(1.25,.72,.33):vec3(.9,.55,.26))*(.3+.7*max(dot(n,d)/sqrt(r),0.))/(1.+r*(i<3?.045:.03));}
 {vec3 day=mix(vec3(.75,.85,1.05),uSunCol*.3,.35);for(int i=0;i<4;i++){vec3 d=(i==0?vec3(0.,4.,0.):i==1?vec3(86.5,5.,0.):vec3(${MID},4.5,i==2?21.:-21.))-f;float r=dot(d,d);L+=day*(.25+.75*max(dot(n,d)/sqrt(r),0.))*1.1/(1.+r*.055);}}
 float sg=sign(uRay.z),side=f.z*sg;vec3 sun=vec3(0.);
 {bool aisle=side>7.5&&f.x<54.;float wall=aisle?${AW}:f.x>${TS}?${TN}:${NW};if(side<wall&&(aisle||f.x>${TS}||side>-7.)){vec3 h=f+uRay*((wall*sg-f.z)/uRay.z);float w=f.x>${TS}?window(h.xy,${(MID-6.15).toFixed(2)},4.1,11.,15.4,.8)*step(abs(h.x-${MID}),6.1):h.x>${B0}&&h.x<54.4?window(h.xy,${B0},${BAY},aisle?3.4:11.6,aisle?6.7:15.2,.8):0.;
   if(w>0.)sun=uSunCol*w*max(dot(n,uRay),0.)*mix(vec3(1.),stained(h.xy*.62)*1.5,.6)*.55;}}
 if(shine>0.){vec3 r=reflect(-v,n);if(k<5.5&&k>4.5){float s=.5+.5*r.y;em+=c*(vec3(.55,.42,.26)*s*s+vec3(1.7,1.15,.55)*pow(max(1.-abs(r.y-.25),0.),6.)*.7);c*=.75;}else em+=shine*vec3(.5,.42,.32)*pow(1.-max(dot(n,v),0.),4.)*(L+sun);}
 c=c*(L*lit+sun)+em;
#ifdef ULTRA
 direct=.35;
#endif
 o=vec4(tone(c),1.);
}`;
 const programs=[],warm=k=>programs[k]||(programs[k]=program(VS_,FS_(),k));warm(gfx);
 {const old=warmLevel;warmLevel=n=>{warm(n);return old(n);};}
 const ray=[0,.6,.6],reachIn=[170,130,95],doors=[[-.8,4,0,-1,0],[86,4.6,0,1,0],[MID,4.5,20.8,0,1],[MID,4.5,-20.8,0,-1]].map(([s,y,t,a,b])=>({p:at(s,y,t),a:a*cs-b*sn,b:a*sn+b*cs}));
 // Which of it there is to see: nothing, only the dark in the doorways, or all.
 const view={all:false,door:false,towers:false};
 function look(){
  const c=camera;view.all=view.door=false;const off=Math.hypot(Math.max(Math.abs(c.x-11)-50,0),Math.max(Math.abs(c.z+108)-38,0));view.towers=off<230&&inView(...at(5,36,0),17);if(off>330)return;
  if(c.y<21&&inAt(c.x,c.y,c.z)>-.5){view.all=true;return;}
  for(const d of doors){const x=c.x-d.p[0],z=c.z-d.p[2],l=Math.hypot(x,c.y-d.p[1],z);if((x*d.a+z*d.b)<-.6||(x*d.a+z*d.b)/l<.05&&l>8||!inView(...d.p,5))continue;view.door=true;if(l<reachIn[gfx])view.all=true;}}
 function put(q,s,y,t,yaw=0,a=0,b=0,k=1,col=null){ // one of the parts: turned by yaw, then leaning a along s and b along t, and moved to its place
  const M=loose,n=q.length;if(M.n*N+n>M.data.length){const big=new Float32Array((M.n*N+n)*2);big.set(M.data.subarray(0,M.n*N));M.data=big;}const D=M.data;let o=M.n*N;
  const c1=Math.cos(yaw),s1=Math.sin(yaw),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  for(let i=0;i<n;i+=N,o+=N)for(let j=0;j<2;j++){const e=i+j*3,g=j?1:k;let x=q[e]*g,h=q[e+1]*g,z=q[e+2]*g,X=x*c1-z*s1,Z=x*s1+z*c1;x=X*ca-h*sa;h=X*sa+h*ca;z=Z*cb-h*sb;h=Z*sb+h*cb;if(!j){x+=s;h+=y;z+=t;D[o]=X0+x*cs-z*sn;D[o+1]=h;D[o+2]=Z0+x*sn+z*cs;}else{D[o+3]=x*cs-z*sn;D[o+4]=h;D[o+5]=x*sn+z*cs;
   const tint=col&&q[i+6]===1;D[o+6]=tint?col[0]:q[i+6];D[o+7]=tint?col[1]:q[i+7];D[o+8]=tint?col[2]:q[i+8];D[o+9]=q[i+9];D[o+10]=q[i+10];}}
  M.n+=n/N;}
 solidScene.push({draw(){if(!view.all&&!view.door&&!loose.n)return;const p=warm(gfx);lightUniforms(p);gl.uniform3fv(p.u.uRay,ray);
  if(still&&(view.all||view.door)){gl.bindVertexArray(still.vao);if(view.all)gl.drawArrays(gl.TRIANGLES,0,count);else gl.drawArrays(gl.TRIANGLES,count,lids);}
  if(loose.n){gl.bindVertexArray(loose.vao);gl.drawArrays(gl.TRIANGLES,0,loose.n);}gl.useProgram(progMesh.p);}});
 rehearsals.push([()=>warm(gfx),([x,y,z])=>{const p=warm(gfx);loose.n=0;put(parts.hand,alongOf(x,z),y,acrossOf(x,z));gl.bindBuffer(gl.ARRAY_BUFFER,loose.buf);gl.bufferData(gl.ARRAY_BUFFER,loose.data.subarray(0,loose.n*N),gl.DYNAMIC_DRAW);lightUniforms(p);gl.bindVertexArray(loose.vao);gl.drawArrays(gl.TRIANGLES,0,loose.n);loose.n=0;}]);
 rehearsals.push([()=>{ready();hiss();return null;}]); // (the hall itself, and what its echo is made of, are got ready in the menu as well, and not in the doorway)

 // ---- What goes on in there. Everything that swings or walks is worked out from when it was set going, so that a replay shows it again.
 const crowns=CROWNS.map(s=>({s,at:-99,a:0,b:0,out:-99})),bells=[1,-1].map(n=>({t:n*11.45,at:-99,k:0})),flock={at:-99,t:0},clock={at:-99},organ={at:-99,soft:-99},visit={in:false,door:-1,said:-99,since:-99,sung:-99};
 const swing=(q,w,fade)=>{const t=elapsed-q.at;return t<0||t>fade*6?0:Math.exp(-t/fade)*Math.sin(t*w);};
 function sway(q,a,b){const now=swing(q,1.7,7),t=elapsed-q.at,go=t<0||t>42?0:Math.exp(-t/7)*Math.cos(t*1.7);q.a=clamp(q.a*go+a,-.3,.3);q.b=clamp(q.b*go+b,-.3,.3);q.at=elapsed;} // (what is left of the old swing goes on in the new one)
 const glowFan=(p,r,c)=>{const K=camera,near=clamp((Math.hypot(p[0]-K.x,p[1]-K.y,p[2]-K.z)-r)/8,0,1);if(!near)return;c=c.map(v=>v*near);const n=[0,1,0],R=[K.c,0,-K.s],U=[K.sp*K.s,K.cp,K.sp*K.c],z=[0,0,0],q=a=>{const x=Math.cos(a)*r,y=Math.sin(a)*r;return [p[0]+R[0]*x+U[0]*y,p[1]+U[1]*y,p[2]+R[2]*x+U[2]*y];};for(let i=0;i<8;i++)glow.smooth([p,q(i*tau/8),q((i+1)*tau/8)],[n,n,n],[c,z,z]);};
 workshop.fill(()=>{
  loose.n=0;look();inHall=view.all?mix(inHall,+indoors(camera.x,camera.y,camera.z),.2):0;if(!view.all&&!view.door&&!view.towers)return;ready();
  {const d=sky.dir,s=d[0]*cs+d[2]*sn,t=d[2]*cs-d[0]*sn,T=Math.sign(t||1)*Math.max(.5,Math.abs(t)),l=Math.hypot(s*.6,Math.max(.5,d[1]),T);ray[0]=s*.6/l;ray[1]=Math.max(.5,d[1])/l;ray[2]=T/l;}
  if(view.towers){for(const q of bells){const a=.62*Math.min(1,(elapsed-q.at)/1.2)*swing(q,2.35,4.5);put(parts.bell,5.35,37.9,q.t,0,a,0,1.12);}jackdaws();}
  if(view.all){
   for(const q of crowns){const w=swing(q,1.7,7);put(gfx?parts.small:parts.crown,q.s,HANG,0,0,q.a*w,q.b*w);const L=HANG-CROWN,p=at(q.s+Math.sin(q.a*w)*L,CROWN+.5,Math.sin(q.b*w)*L),f=1+.06*Math.sin(elapsed*13+q.s)+.05*Math.sin(elapsed*7.3+q.s);glowFan(p,3.4,[.13*f,.075*f,.026*f]);}
   glowFan(at(75.7,3.9,0),2.4,[.13,.075,.03]);
   {const t=elapsed-clock.at,on=t>=0&&t<11,s=CLOCK,h=elapsed*.012+4.2+(on?3*ease01(t/2.2):0);put(parts.short,s,7.05,5.98,0,0,0);loose.n-=parts.short.length/N;handAt(parts.short,h);handAt(parts.hand,h*12);
    for(const e of [-1,1]){const hit=on&&t<4.2?Math.max(0,Math.sin((t*1.25+(e>0?.5:0))*tau))**2:0;put(parts.knight,s+e*.95,9.6,6.45,e>0?Math.PI:0,0,0,1.05,null);loose.n-=0;if(hit)loose.n-=parts.knight.length/N,put(parts.knight,s+e*(.95-.12*hit),9.6,6.45,(e>0?Math.PI:0),e*.35*hit,0,1.05);}
    if(on)for(let k=0;k<4;k++){const u=clamp((t-2.4-k*.75)/4.6,0,1);if(u<=0||u>=1)continue;const mid=Math.abs(u-.5)<.07?1:0,x=1.35-2.7*ease01((u-.0)),bow=.35*Math.max(0,1-Math.abs(u-.5)/.12);put(parts.king,s+x,4.47+.05*Math.abs(Math.sin(u*38)),5.62+.28*(2*u-1)**2,Math.PI,0,-bow,k===3?.72:.95,[red,C('#2f8a4c'),C('#7a3fa0'),C('#c98a2c')][k]);}
    if(on)glowFan(at(s,5.2,5.4),2.6,[.12*Math.sin(Math.PI*t/11),.09*Math.sin(Math.PI*t/11),.03]);}
   // The sun comes in slanting through the high windows.
   const sg=Math.sign(ray[2]),n=[0,1,0],z=[0,0,0],str=Math.min(1,(sky.sun[0]+sky.sun[1])/7)*.018,c0=sky.sun.map(v=>v/Math.max(...sky.sun)*str),beam=(s,y0,y1,t,w)=>{const m=at(s-ray[0]/ray[1]*6,7,t-ray[2]/ray[1]*6),far=clamp(1.25-Math.hypot(m[0]-camera.x,m[1]-camera.y,m[2]-camera.z)/34,0,1);if(far<.02)return;const c1=c0.map(v=>v*far*1.5),go=(y,ds)=>{const k=(y-.4)/ray[1];return at(s+ds-ray[0]*k,.4,t-ray[2]*k);};
     for(const [a,b] of [[[-w,(y0+y1)/2],[w,(y0+y1)/2]],[[0,y0],[0,y1]]]){const A=at(s+a[0],a[1],t),B=at(s+b[0],b[1],t),D=go(b[1],b[0]),E=go(a[1],a[0]);glow.smooth([A,B,D],[n,n,n],[c1,c1,z]);glow.smooth([A,D,E],[n,n,n],[c1,z,z]);}};
   for(let k=0;k<8;k+=gfx>1?2:1){const s=B0+BAY*(k+.5);if(inView(...at(s,8,0),8))beam(s,11.6,15.3,sg*NW,.8);}
   if(gfx<2)for(const s of [MID-4.1,MID,MID+4.1])if(inView(...at(s,8,sg*12),9))beam(s,11.1,15.6,sg*TN,.8);}
  if(loose.n){gl.bindBuffer(gl.ARRAY_BUFFER,loose.buf);gl.bufferData(gl.ARRAY_BUFFER,loose.data.subarray(0,loose.n*N),gl.DYNAMIC_DRAW);}
 });
 function handAt(q,a){put(q,0,0,0,0,a,0);const M=loose,n=q.length/N,D=M.data,[x,y,z]=at(CLOCK,7.05,5.96),o=(M.n-n)*N;for(let i=o;i<M.n*N;i+=N){D[i]+=x-X0;D[i+1]+=y;D[i+2]+=z-Z0;}}
 // The jackdaws that live in the towers. A few are always out; when the bells ring, or somebody comes too close, all of them come out at once.
 function jackdaws(){
  const t=elapsed-flock.at,out=t>=0&&t<26,all=gfx>1?12:22,B=M.birds.crow;for(let k=0;k<all;k++){const h=hash(k,3,71),g=hash(k,8,72),home=k<4;if(!home&&!out)continue;
   const e=home&&!out?1:Math.min(ease01((t-.05*k*h)/2.2),1-ease01((t-20-5*h)/1)*+!home);if(e<=0)continue;const dir=g<.5?1:-1,w=(.52+.34*h)*dir,r=(home?14:9)+9*g+3*Math.sin(elapsed*.7+k),a=elapsed*w+k*2.4,from=k%2?bells[0].t:bells[1].t,x=mix(5.35,5.35+Math.cos(a)*(r+4),e),z=mix(from,Math.sin(a)*(r+9),e),y=mix(37,43+6*h+2.4*Math.sin(elapsed*.9+k*1.7)-5*g,e)+1.5*Math.sin(e*Math.PI);
   const p=at(x,y,z),q=at(5.35+Math.cos(a+.05*dir)*(r+4),0,Math.sin(a+.05*dir)*(r+9)),yaw=Math.atan2(q[0]-p[0],q[2]-p[2]);B.add(p[0],p[1],p[2],yaw-Math.PI/2,1,1,1,WHITE,0,elapsed*(19+4*h)+k,.75,dir*-.5);}}

 // ---- The sound of it: a long echo on everything that is heard in there, an organ, a choir, a trumpet and two bells, each built of the partials that make it what it is.
 let echo=null,echoes=false,pipes=null;
 function sounds(){return !!sound&&!muted&&!!master;}
 let noise=null;function hiss(){return noise||=[0,1].map(()=>{const n=124800,D=new Float32Array(n);let low=0;for(let k=0;k<n;k++){const t=k/n;low+=((Math.random()*2-1)-low)*(.75-.6*t);D[k]=low*Math.exp(-6.2*t)*Math.min(1,k/500);}return D;});} // (2.6 seconds, at the usual 48000 a second)
 function makeEcho(){
  const q=hiss(),b=sound.createBuffer(2,q[0].length,sound.sampleRate),conv=sound.createConvolver(),wet=sound.createGain();q.forEach((D,c)=>b.copyToChannel(D,c));conv.buffer=b;wet.gain.value=0;conv.connect(wet);wet.connect(ears);echo={of:sound,conv,wet};echoes=false;}
 {const old=setupAudio;setupAudio=()=>{old();if(master&&(!echo||echo.of!==sound)){makeEcho();organPipes();}};} // (when the flight begins, where nobody feels it)
 function resound(on){ // lets all sound go through the echo as well while the bird is inside
  if(!sound||!master)return;if(!echo||echo.of!==sound){if(!on)return;makeEcho();}
  if(on&&!echoes)master.connect(echo.conv);echo.wet.gain.setTargetAtTime(on?.85:0,sound.currentTime,on?.12:.5);
  if(!on&&echoes)setTimeout(()=>{if(!echoes&&echo)try{master.disconnect(echo.conv);}catch{}},2600);echoes=on;}
 function organPipes(){if(pipes&&pipes.of===sound)return;const a=new Float32Array([0,1,.85,.42,.62,.16,.3,.05,.42,0,.12,0,.18,0,0,0,.16]);pipes=sound.createPeriodicWave(new Float32Array(a.length),a);pipes.of=sound;}
 // The organ, the choir and the clock are written down many seconds ahead. So that they are not heard all over the town by somebody who has flown on, they go through a way out of their own, and so do the bells.
 const ways={};function way_(k){let w=ways[k];if(!w||w.of!==sound){const g=sound.createGain();g.gain.value=k==='nave'?1:farBell();g.connect(master);w=ways[k]={of:sound,g};}return w.g;}
 const farBell=()=>{const p=at(5.35,37,0);return 1/(1+(Math.hypot(p[0]-bird.x,p[1]-bird.y,p[2]-bird.z)/60)**2);};
 function carry(){for(const k in ways){const w=ways[k];if(w.of!==sound)continue;const s=Math.max(0,-alongOf(bird.x,bird.z),alongOf(bird.x,bird.z)-84),t=Math.max(0,Math.abs(acrossOf(bird.x,bird.z))-18);setParam(w.g.gain,k!=='nave'?farBell():visit.in?1:.45/(1+(Math.hypot(s,t,Math.max(0,bird.y-20))/22)**2),.3);}}
 function hushed(){later.length=0;for(const k in ways){const g=ways[k].g.gain;try{g.cancelScheduledValues(0);g.setTargetAtTime(0,sound.currentTime,.06);}catch{}delete ways[k];}}
 const env=(g,t,dur,attack,release)=>{const v=sound.createGain(),p=v.gain;p.setValueAtTime(0,t);p.linearRampToValueAtTime(g,t+attack);p.setValueAtTime(g,Math.max(t+attack,t+dur-release*.4));p.setTargetAtTime(0,Math.max(t+attack,t+dur-release*.4),release*.4);v.connect(way_('nave'));return v;};
 // A whole hymn is some fifty voices of ten parts each: they are strung up a few at a time, half a second before they are to sing, and not all in the picture where the bird comes in.
 const later=[];
 {const old=ambience;ambience=(playing,dt)=>{old(playing,dt);if(!later.length)return;if(!sounds()){later.length=0;return;}const now=sound.currentTime;let n=0;for(let k=0;k<later.length&&n<5;k++){const q=later[k];if(q[0]>now+.5)continue;later.splice(k--,1);n++;voice(q[1],q[2],Math.max(0,q[0]-now),q[3],q[4]);}};}
 function voice(kind,f,delay,dur,g){
  if(!sounds()||g<.0015)return;if(delay>.5){later.push([sound.currentTime+delay,kind,f,dur,g]);return;}const t=sound.currentTime+delay,o=sound.createOscillator();g*=vol.ovrigt;o.frequency.value=f;let end=dur+.5;
  if(kind==='organ'){organPipes();
   const thin=gfx>1,v=env(thin?g*1.35:g,t,dur,.028,.16);o.setPeriodicWave(pipes);o.connect(v);if(!thin){const w=sound.createOscillator();w.setPeriodicWave(pipes);w.frequency.value=f*1.0032;w.connect(v);w.start(t);w.stop(t+end);}}
  else if(kind==='choir'){const v=env(g*2.6,t,dur+.12,.13,.3),lfo=sound.createOscillator(),deep=sound.createGain();lfo.frequency.value=5+f%1;deep.gain.value=f*.007;lfo.connect(deep);deep.connect(o.frequency);lfo.start(t);lfo.stop(t+end);o.type='sawtooth';
   for(const [h,q,k] of [[680,5,1],[1120,8,.6],[2700,9,.18]]){const b=sound.createBiquadFilter(),k2=sound.createGain();b.type='bandpass';b.frequency.value=h;b.Q.value=q;k2.gain.value=k;o.connect(b);b.connect(k2);k2.connect(v);}}
  else{const v=env(g,t,dur,.022,.09),b=sound.createBiquadFilter();o.type='sawtooth';b.type='lowpass';b.Q.value=1.4;b.frequency.setValueAtTime(f*1.4,t);b.frequency.linearRampToValueAtTime(f*5.5,t+.05);b.frequency.setTargetAtTime(f*3,t+.06,.12);o.connect(b);b.connect(v);}
  o.start(t);o.stop(t+end);}
 function toll(f,strokes){if(!sounds())return;const t0=sound.currentTime,end=t0+strokes.at(-1)[0]; // hum, prime, the minor third that makes a bell sad, fifth, and up: one set of them for all the strokes, as in a bell
  for(const [k,a,d] of [[.5,.62,6.5],[.502,.3,6],[1,.7,4.6],[1.19,.62,3.6],[1.5,.24,2.4],[2,.75,2.6],[2.52,.2,1.4],[3.01,.24,1.1],[4.1,.16,.7],[5.4,.1,.4]]){const o=sound.createOscillator(),v=sound.createGain();o.frequency.value=f*k;v.gain.setValueAtTime(0,t0);
   for(const [delay,g] of strokes){v.gain.setTargetAtTime(g*a*vol.ovrigt,t0+delay,.0022);v.gain.setTargetAtTime(0,t0+delay+.011,d/3.2);}o.connect(v);v.connect(way_('bells'));o.start(t0);o.stop(end+d*1.5);}}
 const note=n=>440*2**((n-69)/12),heard=(s,y,t,r)=>{const p=at(s,y,t),d=Math.hypot(p[0]-bird.x,p[1]-bird.y,p[2]-bird.z);return 1/(1+(d/r)**2);};
 function tune(kind,notes,beat,g,delay=0,lift=0){let t=delay;for(const [n,l] of notes){if(n)for(const q of Array.isArray(n)?n:[n])voice(kind,note(q+lift),t,l*beat*.96,g);t+=l*beat;}return t;}
 // Toccata in D minor, or as much of it as anybody needs.
 function roar(){const g=.15*heard(4,13,0,34)+.012;shake=Math.max(shake,.5);organ.at=elapsed;rumble(.5,.9,700);
  const run=[[81,.09],[79,.09],[81,.95],[0,.28],[79,.1],[77,.1],[76,.1],[74,.1],[73,.38],[74,.8]];let t=0;for(const l of [0,-12])tune('organ',run,1,g*.75,0,l);t=3.15;
  [[38,3.6],[49,3.3],[52,3],[55,2.7],[58,2.4],[61,2.1]].forEach(([n,l],k)=>voice('organ',note(n),t+k*.3,l,g*.6));t+=3.75;for(const n of [38,50,57,62,66,69])voice('organ',note(n),t,2.3,g*.55);}
 const dulci=[[65,2],[65,1],[69,2],[70,1],[72,2],[74,1],[72,3],[72,2],[74,1],[72,2],[70,1],[69,3],[65,3],[67,2],[67,1],[69,2],[67,1],[65,2],[67,1],[69,3],[69,2],[69,1],[67,2],[67,1],[65,5]],
  earth=[[[65,60,57],1],[[65,60,57],.5],[[65,60,57],.5],[[67,60,58],1.5],[[64,60,55],.5],[[65,60,57],2],[[69,65,60],1],[[69,65,60],.5],[[69,65,60],.5],[[70,65,62],1.5],[[67,64,60],.5],[[69,65,60],2],[[72,69,65],1],[[77,69,65],1],[[76,72,67],1],[[74,70,65],1],[[72,69,65],1.5],[[70,67,64],.5],[[69,65,60],2.4]];
 function chime(){ // the knights strike, and then the kings come out
  if(elapsed-clock.at<11.5)return false;clock.at=elapsed;found('uret');const g=heard(CLOCK,7,6,26);for(let k=0;k<10;k++)tone(k%2?1980:1760,k%2?1960:1745,.5,'triangle',.05*g,.2+.4*k),tone(4400,4300,.12,'sine',.02*g,.2+.4*k);
  tune('brass',dulci,.158,.085*g,2.5);tune('organ',dulci.map(([n,l])=>[[n-12,n-(n===70||n===67?15:n===74?16:17)],l]),.158,.022*g,2.5);return true;}
 function ring(k,both=true){const q=bells[k];if(elapsed-q.at<7)return;const g=.3*farBell();q.at=elapsed;if(!finnGiant.busy)found('klockor');toll(k?116.5:98,[1,.85,.62,.4,.22].map((l,n)=>[.36+1.337*n,.27*l]));
  if(elapsed-flock.at>27){flock.at=elapsed;for(let n=0;n<9;n++){const w=.3+n*.17+.1*Math.random(),h=1500+500*Math.random();tone(h,h*.62,.11,'square',.018*g*4,w);}}
  if(both)setTimeout(()=>{if(state==='play')ring(1-k,false);},620);}
 churchBell=()=>ring(bird.z*cs>(Z0+at(5,0,0)[2])/2*cs&&acrossOf(bird.x,bird.z)>0?0:1); // (whoever rings a church bell in Lund rings these)

 // What there is to find, for the book of Lund.
 if(typeof lundBook!=='undefined')lundBook.group({id:'kyrkan',name:'I domkyrkan',note:'Dörrarna står öppna. Ingen sa att de var till för duvor.',unit:'kyrkfynd',color:'#8a5a2b',icon:'M44 4h12v14h14v12H56v14l30 22v30H62V76a12 12 0 0 0-24 0v20H14V66l30-22V30H30V18h14z',all:'Nu kan du gudstjänsten utantill.',items:[
  {id:'rakt',name:'Rakt igenom',text:'In i väster, ut i öster. Kortaste mässan någonsin.',hint:'Porten mellan tornen står öppen. Det gör korets bortre vägg också.'},{id:'orgel',name:'Toccatan',text:'Bach skrev aldrig in en duva. Nu är den med.',hint:'Högt över västporten, men bara inifrån.'},{id:'uret',name:'Horologium mirabile',text:'Riddarna slår, kungarna går och bugar. För dig, antagligen.',hint:'Innanför porten, mot norra väggen. Flyg nära.'},
  {id:'kronan',name:'Gungande ljus',text:'Ljuskronan svänger färdigt om en halv minut.',hint:'Det hänger ljus i mitten, lite högre än man brukar flyga.'},{id:'klockor',name:'Kajornas väckarklocka',text:'Tjugotvå kajor hade precis somnat.',hint:'Högst uppe i tornen är det öppet. Flyg nära, eller pricka.'}]});
 const found=id=>{if(state==='play'&&typeof lundBook!=='undefined')lundBook.find('kyrkan',id);};
 // ---- What a drop does in there. The first time it is worth something.
 const wares={organ:['MITT I PSALMEN',80,'INTE PÅ PEDALERNA!',[4.9,LOFT+2.2,0]],clock:['ASTRONOMISKA URET',80,'KLOCKAN BAJS SLAGEN!',[CLOCK,10.6,5]],altar:['ALTARDUKEN',60,'DEN VAR NYSTRUKEN!',[74.4,CH+2.2,0]],mosaic:['GULDMOSAIKEN',60,'HUNDRA ÅR UTAN EN FLÄCK!',[74.4,CH+2.2,0]],pulpit:['PREDIKSTOLEN',50,'OCH NU EN HÄLSNING FRÅN OVAN!',[51.2,4.6,-6]],font:['DOPFUNTEN',50,'VI DÖPER DIG TILL KLADD!',[58.9,3,-6.7]],pew:['KYRKBÄNKEN',10,'',null]};
 function struck(what,p,x,y,z){const w=wares[what];if(!w)return;const id='kyrka-'+what+(what==='pew'?Math.floor(alongOf(x,z)/ROW)+(acrossOf(x,z)>0?'n':'s'):'');if(what==='organ'&&elapsed-organ.at>8){roar();found('orgel');}if(what==='clock')chime();if(scored.has(id))return;scored.add(id);award(w[1],w[0],p,y,[x,y+2.4,z]);if(w[2]){lastBubble=-9;const q=at(...w[3]);bubble(q[0],q[1],q[2],w[2]);}}
 {const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(!p||state!=='play'||racing||!close(x,z,0))return;
   if(y<21){if(inAt(x,y,z,true)>-.6&&alongOf(x,z)>0&&near.what)struck(near.what,p,x,y,z);}
   else if(y>25&&alongOf(x,z)<11.4)ring(acrossOf(x,z)>0?0:1);};}
 // ---- Who is in there: the choir, somebody who preaches, somebody at the altar, the organist, those who have come to listen, and the one who has just mopped the floor.
 const facing=(a,b)=>Math.atan2(a*cs-b*sn,a*sn+b*cs),folk=[],someone=(s,y,t,yaw,label,shout,base,c,more)=>{const p=at(s,y,t),k=folk.length,h={x:p[0],y,z:p[2],id:'kyrka'+k,i:7,j:k,phase:k*.37+.2,walk:0,yaw,yaw0:yaw,running:false,fixed:true,base,label,shout,c,umb:false,...more};folk.push(h);return h;};
 const WEST=facing(-1,0),EAST=facing(1,0);
 someone(74.1,CH,0,WEST,'KYRKOHERDEN','INTE I GUDS HUS!',60,'#17181b',{talks:1});someone(51.2,2.35,-6,facing(-.5,1),'PREDIKANTEN','AMEN! DET RÄCKER!',60,'#17181b',{talks:2});someone(5,LOFT+.05,.2,WEST,'ORGANISTEN','JAG SPELAR JU!',60,'#4b2f63',{plays:true});
 for(let k=0;k<10;k++){const n=k%2?1:-1,j=k>>1;someone(70.7+(j%2)*.9,CH,n*(1.75+j*.86),facing(-1,-n*.16),'DOMKYRKOKÖREN',['FEL TONART!','HALLELUJA!','DET DÄR VAR INTE ETT C!','SOPRANERNA FÖRST!','JAG TAPPADE TONEN!'][j],25,k%3?'#efe9da':'#a3282a',{sings:true});}
 for(let k=0;k<18;k++){const n=k%2?1:-1,row=(k*5)%14,s=PEWS+row*ROW+1.42;someone(s,FL,n*(1.9+3.6*hash(k,2,91)),EAST,'FÖRSAMLINGEN',['MIN PSALMBOK!','AMEN!','JAG KOM FÖR TYSTNADEN!','KOLLEKTEN GÅR TILL TVÄTTEN!','DET LÄCKER FRÅN TAKET!','STÖR INTE KÖREN!'][k%6],20,['#4a5a78','#7a3b3b','#3f5f4a','#8a7a58','#5a4668','#c9b48a'][(k*7)%6],{});}
 someone(CLOCK-1,FL,2.6,facing(.25,1),'TURISTEN','JAG FILMAR!',25,'#e8b23a',{});someone(CLOCK+.8,FL,2.2,facing(-.1,1),'TURISTEN','ÄR DEN PÅ RIKTIGT?',25,'#2f6f9f',{});
 const mop=someone(20,FL,-11,EAST,'VAKTMÄSTAREN','JAG HAR JUST SVABBAT!',50,'#2f4f78',{fixed:false});
 function live(dt){
  const inside=visit.in,singing=elapsed-visit.sung<12&&elapsed>visit.sung,loud=elapsed-organ.at<5&&elapsed>=organ.at;
  for(const h of folk){if(gfx>1&&h.label==='FÖRSAMLINGEN'&&h.j%2)continue;const down=scored.has(h.id);
   if(h===mop){if(!down){const L=33,V=1.15,T=L/V+1.6,u=elapsed%(2*T),back=u>T,v=u%T,go=clamp(v/(T-1.6),0,1),s=back?46-L*go:13+L*go,p=at(s,FL,-11.3);h.x=p[0];h.z=p[2];const w=v>T-1.6?ease01((v-T+1.6)/1.6):0,yaw=(back?1:0)+w;h.yaw=EAST+Math.PI*yaw;h.fixed=w>.02;}}
   else if(!down){let to=h.yaw0;if(inside&&!h.plays&&!h.sings){const dx=bird.x-h.x,dz=bird.z-h.z;if(dx*dx+dz*dz<900)to=Math.atan2(dx,dz);}const turn_=wrap(to-h.yaw+Math.PI,tau)-Math.PI;h.yaw+=clamp(turn_*(1-Math.exp(-dt*3.2)),-2.6*dt,2.6*dt);
    h.dance=h.sings&&singing?2.6:h.plays&&loud?9:0;h.armsUp=h.talks?.34+.3*Math.sin(elapsed*(1.1+.3*h.talks)+h.phase):h.sings?(singing?.16:.1):h.plays?.42+(loud?.12*Math.sin(elapsed*17):0):loud?1:undefined;}
   people.push(h);}}
 {const old=gather;gather=(dt=0)=>{old(dt);if(!racing&&close(bird.x,bird.z,60))live(dt);};}
 // ---- Every step: in and out through the doors, the chandeliers, the organ that feels somebody close, and the bells that do too.
 const doorAt=(s,t)=>t>13?1:t<-13?2:s<12?0:s>76?3:-1;
 function step(dt){
  const b=bird;if(!close(b.x,b.z,40)){if(visit.in){visit.in=false;}if(echoes)resound(false);return;}
  const s=alongOf(b.x,b.z),t=acrossOf(b.x,b.z),inside=b.y<21&&indoors(b.x,b.y,b.z);
  if(inside!==visit.in){const door=doorAt(s,t);visit.in=inside;resound(inside);
   if(inside){visit.door=door;visit.since=elapsed;burst({type:'lowpass',from:500,to:180,gain:.10,attack:.05,dur:.5});
    if(!run.church){run.church=1;feedLine('IN I DOMKYRKAN',25);addPoints(25);visit.said=elapsed+.7;}
    if(elapsed-visit.sung>40){visit.sung=elapsed+.2;const g=.05*Math.max(.55,heard(71,3,0,40));tune('choir',earth,.6,g,.2);tune('choir',earth.map(([n,l])=>[[n[2]-12],l]),.6,g,.2);}}
   else if(visit.door>=0&&door>=0&&door!==visit.door&&elapsed-visit.since<25&&!run['thru'+visit.door+door]){run['thru'+visit.door+door]=1;feedLine(visit.door%3||door%3?'GENOM DOMKYRKAN':'RAKT IGENOM DOMKYRKAN',60);addPoints(60);if(door+visit.door===3&&door%3===0)found('rakt');[523,659,784,1047].forEach((f,k)=>tone(f,f,k>2?.4:.12,'triangle',.05,k*.08));}}
  if(inside&&visit.said>0&&elapsed>visit.said){visit.said=-99;const h=folk[s<48?1:0];if(!scored.has(h.id)){lastBubble=-9;bubble(h.x,h.y+2.3,h.z,s<48?'STÄNG DÖRREN! DET DRAR!':'DUVAN FÅR STANNA UTE!');}}
  if(!inside){const k=t>0?0:1,x=Math.max(Math.abs(s-5.35)-5.5,0),z=Math.max(Math.abs(Math.abs(t)-11.45)-5.5,0);if(b.y>30.5&&b.y<42&&x*x+z*z<20)ring(k);return;}
  if(s<13&&b.y>7&&elapsed-organ.soft>9&&elapsed-organ.at>8){organ.soft=elapsed;const g=.055*heard(4,13,0,22);for(const n of [41,53,60,65,69,72])voice('organ',note(n),0,1.6,g);for(const n of [41,53,58,62,65,70])voice('organ',note(n),1.6,1.1,g);for(const n of [36,52,60,64,67,72])voice('organ',note(n),2.7,1.9,g);}
  if(Math.abs(s-CLOCK)<5&&t>.6&&b.y<11&&!run.clockSeen){run.clockSeen=1;chime();}
  for(const q of crowns){const w=swing(q,1.7,7),L=HANG-CROWN,cs_=q.s+Math.sin(q.a*w)*L,ct=Math.sin(q.b*w)*L,dx=s-cs_,dz=t-ct,r=Math.hypot(dx,dz);
   if(r<2.1&&b.y>CROWN-.7&&b.y<CROWN+1.3&&elapsed-q.out>.7){q.out=elapsed;const v=forwardSpeed(),vs=Math.sin(b.angle)*cs+Math.cos(b.angle)*sn,vt=Math.cos(b.angle)*cs-Math.sin(b.angle)*sn;sway(q,vs*v*.012,vt*v*.012);b.speed*=.86;shake=Math.max(shake,.2);jingle(1);found('kronan');feedLine('LJUSKRONAN',10);addPoints(10);}
   for(let k=drops.length-1;k>=0;k--){const p=drops[k],o=[p.x+p.vx*p.age,p.y+p.vy*p.age-gravity*p.age*p.age/2,p.z+p.vz*p.age];if(Math.abs(o[1]-CROWN-.1)>.55)continue;const u=alongOf(o[0],o[2])-cs_,v=acrossOf(o[0],o[2])-ct;if(Math.hypot(u,v)>1.95)continue;
    drops.splice(k,1);const l=Math.hypot(p.vx,p.vz)||1;sway(q,(p.vx*cs+p.vz*sn)/l*.1+u*.02,(p.vz*cs-p.vx*sn)/l*.1+v*.02);splashAt(o[0],o[1],o[2],p.big?6:2,p);splat(o[0],o[1],o[2],p.big);jingle(.6);found('kronan');const id='kyrka-krona'+q.s;if(!scored.has(id)){scored.add(id);award(40,'LJUSKRONAN',p,o[1],[o[0],o[1]+1,o[2]]);}}}}
 const jingle=g=>{for(let k=0;k<7;k++){const f=1500+260*k+400*Math.random();tone(f,f*.99,.5+.5*Math.random(),'sine',.022*g,k*.055*Math.random()*2);}clang();};
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(!racing)step(dt);if(sound&&!halfStep)carry();};}
 {const old=reset;reset=()=>{old();for(const q of [...crowns,...bells,flock,clock])q.at=-99;for(const q of crowns){q.a=q.b=0;q.out=-99;}organ.at=organ.soft=-99;Object.assign(visit,{in:false,door:-1,said:-99,since:-99,sung:-99});pull=1;resound(false);hushed();};}
 return {depth:inAt,indoors,near,stuff,view,crowns,roar,chime,ring,folk,bells,flock,clock,organ,visit,sway,at,alongOf,acrossOf,rooms,get inHall(){return inHall;},get corners(){return [count,loose.n];}};
})();
