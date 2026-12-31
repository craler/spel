'use strict';
// The houses of Lund as one big model that stays on the graphics card: walls with the facades of facade() in shaders.js, and roofs with real slopes, eaves and gables.
// It lies there sorted by district, and each picture draws the districts that are seen. What is small (gutters, balconies, steps, awnings, hollyhocks) comes after all the rest and is only drawn
// for the districts nearby. How a house is dressed is decided in lund/fasad.js, and lund/city.js is where the bird meets it.
while(lampYaw.length<20)lampYaw.push((lampYaw.length-4)*tau/16); // sixteen more ways to turn a lamp
const lundHouses=(()=>{
 const STRIDE_=44,WALLS=0,SLOPE=1,FLAT=2,PLAIN=3,STONE_=4,GLASS=5; // what a corner belongs to
 const shopping=(()=>{ // where people go shopping: there the ground floors have shop windows
  const seen=new Set(),names=/Stora Söder|Lilla Fiskar|Stora Fiskar|Kloster|Skomakar|Kyrkogatan|Mårtens|Kattesund|Botulf|Stortorget|Bredgatan|Petri|Gråbröder|Knut|Bangatan|Clemens|Bytare|Södra Esplanaden|Kung Oskars|Trollebergs/;
  const walk=l=>{for(let k=2;k<l.length;k+=2){const n=Math.ceil(Math.hypot(l[k]-l[k-2],l[k+1]-l[k-1])/3);for(let q=0;q<=n;q++)seen.add(Math.round(mix(l[k-2],l[k],q/n)/4)+','+Math.round(mix(l[k-1],l[k+1],q/n)/4));}};
  for(const s of LUND.streets)if(names.test(s.name))walk(s.line);for(const p of LUND.paths)if(p.kind===2)walk(p.line);for(const o of LUND.squares)for(const r of o.rings)walk(r);
  return (x,z)=>{const a=Math.round(x/4),b=Math.round(z/4);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(seen.has((a+i)+','+(b+j)))return true;return false;};})();
 let size=1<<16,data=new ArrayBuffer(size*STRIDE_),F=new Float32Array(data),B=new Uint8Array(data),I=new Int8Array(data),n=0;const index=[];
 // The small things have a buffer of their own, with only a place, a direction and a colour for each corner (20 bytes). Snabbast never shows them, so there they are not made until another level is chosen.
 let room2=1<<15,data2=new ArrayBuffer(room2*20),F2=new Float32Array(data2),B2=new Uint8Array(data2),I2=new Int8Array(data2),n2=0;const small=[],junk=[];let houses=index,tiny=gfx<2,into=houses;
 const grow=()=>{size*=2;const old=B;data=new ArrayBuffer(size*STRIDE_);F=new Float32Array(data);B=new Uint8Array(data);I=new Int8Array(data);B.set(old);};
 const corner=(x,y,z,N,col,kind,u,v,w,h,seed,wall,look=0,high=0)=>{
  if(into===small){
   if(n2>=room2){room2*=2;const old=B2;data2=new ArrayBuffer(room2*20);F2=new Float32Array(data2);B2=new Uint8Array(data2);I2=new Int8Array(data2);B2.set(old);}
   const o=n2*5,b=n2*20;F2[o]=x;F2[o+1]=y;F2[o+2]=z;for(let k=0;k<3;k++){I2[b+12+k]=Math.round(N[k]*127);B2[b+16+k]=Math.round(255*Math.sqrt(clamp(col[k],0,1)));}return n2++;}
  if(into===junk)return 0;
  if(n>=size)grow();const o=n*11,b=n*STRIDE_;F[o]=x;F[o+1]=y;F[o+2]=z;for(let k=0;k<3;k++)I[b+12+k]=Math.round(N[k]*127);for(let k=0;k<3;k++)B[b+16+k]=Math.round(255*Math.sqrt(clamp(col[k],0,1)));B[b+19]=0;
  F[o+5]=u;F[o+6]=v;F[o+7]=w;F[o+8]=h;F[o+9]=seed;B[b+40]=wall%251;B[b+41]=kind;B[b+42]=look;B[b+43]=high;return n++;}; // (look and high: see LUND_FRONT)
 const shares=new Map();function shareLike(s,shop){ // a share of a house's own with, or without, shop windows (fract(s*13.)<.72 in facade())
  const key=Math.floor(s*1024)*2+shop;let q=shares.get(key);if(q!==undefined)return q;q=Math.floor(s*1024);for(let k=0;k<200&&(q/1024*13%1<.7)!==!!shop;k++)q=(q+7)%1024;shares.set(key,q/=1024);return q;}
 const gableOf={0:WALL.gable,1:WALL.brickGable,2:WALL.gable,3:WALL.gable,4:WALL.gable,7:WALL.woodGable,10:WALL.metal,11:WALL.boards,14:WALL.brickGable};
 let wallId=0;
 // An upright wall from a to b, seen from the side that n points to, up to y1 and from y0.
 function upright(ax,az,bx,bz,y0,y1,N,col,seed,h,scale,off=0,look=0,high=0,id=wallId++){
  const w=Math.hypot(bx-ax,bz-az),c=[[bx,bz,w,y0],[ax,az,0,y0],[ax,az,0,y1],[bx,bz,w,y1]].map(([x,z,u,y])=>corner(x,y,z,N,col,WALLS,u,y*scale+off,w,h,seed,id,look,high));
  into.push(c[0],c[1],c[2],c[0],c[2],c[3]);
 }
 // ---- What is built on to a house.
 // A flat face, bulging outwards everywhere, seen from the side that N points to. at: u and v of each corner, for the surfaces that go by them.
 function plate(P,N,col,kind=PLAIN,at=null,w=1,h=1,seed=0,wall=0,look=0,high=0){
  const [a,b,c]=P,ok=((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]))*N[0]+((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))*N[1]+((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*N[2]>0;
  const id=P.map((q,k)=>corner(q[0],q[1],q[2],N,col,kind,at?at[k][0]:0,at?at[k][1]:0,w,h,seed,wall,look,high));for(let k=2;k<P.length;k++)into.push(id[0],ok?id[k-1]:id[k],ok?id[k]:id[k-1]);}
 // Along one side of a house: at(u,y,d) is u metres along the wall, y up and d out from it. T is the way along, N the way out.
 const alongside=(ax,az,nx,nz)=>({N:[nx,0,nz],T:[-nz,0,nx],back:[nz,0,-nx],at:(u,y,d)=>[ax-nz*u+nx*d,y,az+nx*u+nz*d]});
 function lump(W,u0,u1,y0,y1,d0,d1,col,below=false){ // a box on a wall
  const {at,N,T,back}=W;plate([at(u0,y0,d1),at(u1,y0,d1),at(u1,y1,d1),at(u0,y1,d1)],N,col);plate([at(u0,y0,d0),at(u0,y0,d1),at(u0,y1,d1),at(u0,y1,d0)],back,col);plate([at(u1,y0,d0),at(u1,y0,d1),at(u1,y1,d1),at(u1,y1,d0)],T,col);
  plate([at(u0,y1,d0),at(u1,y1,d0),at(u1,y1,d1),at(u0,y1,d1)],[0,1,0],col);if(below)plate([at(u0,y0,d0),at(u1,y0,d0),at(u1,y0,d1),at(u0,y0,d1)],[0,-1,0],col);}
 const onRoad=(()=>{ // whether cars, or trams, go there
  const near=new Map(),lay=(l,half)=>{for(let k=2;k<l.length;k+=2){const [ax,az,bx,bz]=l.subarray(k-2,k+2),e=[ax,az,bx,bz,half],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/5)),keys=new Set();for(let q=0;q<=n;q++){const x=Math.floor(mix(ax,bx,q/n)/8),z=Math.floor(mix(az,bz,q/n)/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)keys.add((x+i)*4096+z+j);}for(const key of keys){let c=near.get(key);if(!c)near.set(key,c=[]);c.push(e);}}};
  for(const s of LUND.streets)lay(s.line,s.w/2+.1);for(const r of LUND.rails)lay(r.line,1.7);
  return (x,z)=>{for(const [ax,az,bx,bz,half] of near.get(Math.floor(x/8)*4096+Math.floor(z/8))||[]){const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(ax+dx*t-x,az+dz*t-z)<half)return true;}return false;};})();
 const covered=(h,k,q)=>{ // how high the neighbours reach that stand against this side
  const p=h.ring,ax=p[k*2],az=p[k*2+1],dx=p[q*2]-ax,dz=p[q*2+1]-az,l=Math.hypot(dx,dz)||1;let top=0;
  for(const t of [.06,.3,.5,.7,.94])for(const d of [.45,1.1]){const x=ax+dx*t+dz/l*d,z=az+dz*t-dx/l*d;for(const o of lundCells.get(Math.floor(x/tile),Math.floor(z/tile))?.houses||[])if(o!==h)top=Math.max(top,roofHigh(o,x,z));}
  return top;};
 const zinc=rgb('#8d9294'),iron=[.02,.021,.023],step=rgb('#9a958a'),chalk=[.5,.48,.43],awnings=['#4d6656','#7d3b3a','#3f5066','#c9bfa2','#a88a4a','#8f5340','#d5cfbf'].map(rgb),petals=['#c2637f','#7e1f35','#e2b9bf','#e6dcae','#b23a4c','#efe6da','#5a1426'].map(rgb);
 function hollyhock(W,u,d,R){ // some leaves, a stem and a row of flowers up it
  const {at,N,T}=W,tall=1.5+.9*R(1),lean=(R(2)-.5)*.3,green=[.05,.1,.03],pale=[.075,.13,.04],col=petals[Math.floor(R(3)*petals.length)],F=[N[0]*.95,.3,N[2]*.95];
  plate([at(u-.03,0,d),at(u+.03,0,d),at(u+lean+.012,tall,d+.05),at(u+lean-.012,tall,d+.05)],N,green);
  for(let k=0;k<4;k++){const x=u+(k-1.5)*.17,y=.12+.2*R(k+4),e=.15+.07*R(k+8);plate([at(x,y-e,d+.06),at(x+e,y,d+.12),at(x,y+e,d+.05),at(x-e,y,d+.12)],F,k%2?green:pale);}
  const n=5+Math.floor(R(12)*3);for(let k=0;k<n;k++){const t=.4+.56*k/n,y=tall*t,e=.115*(1.25-.75*t),x=u+lean*t+(k%2?.045:-.045)*(1.3-t);plate([at(x-e,y,d+.1),at(x,y-e,d+.09),at(x+e,y,d+.1),at(x,y+e,d+.07)],F,k===n-1?pale:col);}
 }
 // A dormer on the roof over side k, its middle u metres along it. s: how steep the roof is, wide and tall: the front of it, d0: how far in from the wall it stands. Gives back whether there was room.
 function dormer(h,W,s,u,wide,tall,d0,gabled,age,seed,lid,sheet,paint){
  const {at,N,T,back}=W,y0=h.eave+s*d0,y1=y0+tall,o=.12,lift=.8,deep=tall/(gabled?s:s-.2),y2=y1+(gabled?wide/2*lift:.2*deep),far=gabled?(y2-y0)/s:deep,ok=(x,d,m)=>{const q=at(x,0,-d),y=roofHigh(h,q[0],q[2])-h.eave-s*d;return y>-m&&(m>.2||y<.12);};
  if(y2>h.eave+h.rise-.25||!ok(u-wide/2-.3,d0+.12,.12)||!ok(u+wide/2+.3,d0+.12,.12)||!ok(u-wide/2-.1,d0+deep,.15)||!ok(u+wide/2+.1,d0+deep,.15)||gabled&&!ok(u,d0+far,.15))return false;
  const a=u-wide/2,b=u+wide/2,low=y0-.06,front=[at(a,low,-d0),at(b,low,-d0),at(b,y1,-d0)],uv=[[0,0],[wide,0],[wide,tall]];if(gabled){front.push(at(u,y2,-d0));uv.push([wide/2,tall+y2-y1]);}front.push(at(a,y1,-d0));uv.push([0,tall]);
  plate(front,N,paint,WALLS,uv,wide,tall,seed,wallId++,age+64);
  const cheek=gabled?paint.map(v=>v*.9):sheet;for(const [x,M] of [[a,back],[b,T]])plate([at(x,low,-d0),at(x,y1,-d0),at(x,gabled?y1:y2,-d0-deep)],M,cheek);
  if(gabled)for(const [x,M,q] of [[a-o,back,-1],[b+o,T,1]]){const l=Math.hypot(lift,1),n=[M[0]*lift/l,1/l,M[2]*lift/l],y=y1-o*lift,r=wide/2*l;plate([at(x,y,-d0+.14),at(u,y2,-d0+.14),at(u,y2,-d0-far),at(x,y,-d0-deep+o*lift/s)],n,lid,SLOPE,[[q*50,.5],[q*50,.5+r],[q*50+far,.5+r],[q*50+deep,.5]],99,9,seed);}
  else{const l=Math.hypot(.2,1);plate([at(a-.08,y1-.02,-d0+.16),at(b+.08,y1-.02,-d0+.16),at(b+.08,y2+.01,-d0-deep-.05),at(a-.08,y2+.01,-d0-deep-.05)],[N[0]*.2/l,1/l,N[2]*.2/l],sheet,PLAIN);}
  if(!tiny)return true;into=small;const edge=gabled?chalk:sheet;if(gabled)for(const [x,q] of [[a-o,-1],[b+o,1]])plate([at(x,y1-o*lift-.16,-d0+.14),at(u,y2-.16,-d0+.14),at(u,y2,-d0+.14),at(x,y1-o*lift,-d0+.14)],N,edge);else plate([at(a-.08,y1-.13,-d0+.16),at(b+.08,y1-.13,-d0+.16),at(b+.08,y1-.02,-d0+.16),at(a-.08,y1-.02,-d0+.16)],N,edge);into=houses;
  return true;}
 function stepped(h,W,w,rise,put){ // a gable that goes up in steps past the roof, of brick, as in the Middle Ages and again around 1900
  const {at,N,T,back}=W,In=N.map(v=>-v),n=clamp(Math.round(w/1.9),3,7),half=j=>w/2*(1-j/n),top=j=>h.eave+rise*(j+1)/n+(j===n-1?.45:.22),lid=chalk.map(v=>v*.62),red=put.paint.map(v=>v*.85),m=w/2,t=.36,e=.04;
  for(let j=0;j<n;j++){const a=m-half(j),b=m+half(j),y0=j?top(j-1):h.eave,y1=top(j);
   plate([at(a,y0,0),at(b,y0,0),at(b,y1,0),at(a,y1,0)],N,put.paint,WALLS,[[a,put.v(y0)],[b,put.v(y0)],[b,put.v(y1)],[a,put.v(y1)]],w,put.drawn,put.seed,put.wall,put.look,put.high);
   plate([at(a,y0-.3,-t),at(b,y0-.3,-t),at(b,y1,-t),at(a,y1,-t)],In,red);
   for(const [x,M] of [[a,back],[b,T]])plate([at(x,y0,0),at(x,y0,-t),at(x,y1,-t),at(x,y1,0)],M,red);
   const next=j<n-1?half(j+1):0;for(const [p,q] of next?[[a,m-next],[m+next,b]]:[[a,b]])plate([at(p-e,y1,e),at(q+e,y1,e),at(q+e,y1,-t-e),at(p-e,y1,-t-e)],[0,1,0],lid);}
 }
 // What there is along a wall with windows, in the cells that front() in lund/fasad.js counts out: steps, awnings, signs, balconies, a downpipe and, in the lanes, hollyhocks. All of it is thin or small.
 function hang(h,look,W,len,stretch,k,shop,eaves){
  const {at,N,T,back}=W,{age,share:s}=look,{cnt,bay,m,every,first}=lundBays(len,age,s),R=q=>hash(h.id*7+k,q,97),floors=Math.max(1,Math.round((h.eave-.8)/3.1)),mid=c=>m+(c+.5)*bay,isDoor=c=>(c+first)%every===0,free=(u,d)=>{const q=at(u,0,d);return !onRoad(q[0],q[2]);},Y=y=>y/stretch;
  if(!tiny)return;into=small;
  if(eaves&&len>5&&!h.shared[k]){const u=.24,c=R(1)<.6?zinc.map(v=>v*.7):R(1)<.8?iron:look.paint.map(v=>v*.7);lump(W,u-.055,u+.055,.2,h.eave-.12,.03,.15,c);}
  for(let c=0;c<cnt;c++)if(isDoor(c)&&free(mid(c),.6)){
   if(!shop){const w=age<2?.72:.95;lump(W,mid(c)-w,mid(c)+w,0,.13,0,.42,step);if(age>2&&R(80+c)<.55)lump(W,mid(c)-.95,mid(c)+.95,Y(2.62),Y(2.62)+.11,0,1.05,R(3)<.5?iron:chalk.map(v=>v*.8),true);}}
  if(shop)for(let c=0;c<cnt;c+=2){const last=Math.min(c+2,cnt),q=R(20+c),col=awnings[Math.floor(R(40+c)*awnings.length)],a=m+c*bay+.12,b=m+last*bay-.12;
   if(q<.4&&free((a+b)/2,1.25)&&free(a,1.2)&&free(b,1.2)){const y=Y(2.95),z=Y(2.95)-.52,d=1.05,l=Math.hypot(.52,1),M=[N[0]*.46,.88,N[2]*.46],P=[at(a,y,.04),at(b,y,.04),at(b,z,d),at(a,z,d)];
     plate(P,M,col);plate(P,M.map(v=>-v),col.map(v=>v*.55));plate([at(a,z-.2,d),at(b,z-.2,d),at(b,z,d),at(a,z,d)],N,col.map(v=>v*.92));plate([at(a,y,.04),at(a,z,.04),at(a,z,d)],back,col.map(v=>v*.85));plate([at(b,y,.04),at(b,z,.04),at(b,z,d)],T,col.map(v=>v*.85));}
   else if(q>.72&&free(b,1)){const y=Y(3.2),col=awnings[Math.floor(R(60+c)*awnings.length)];for(const [M,e] of [[back,-.03],[T,.03]])plate([at(b+e,y,.16),at(b+e,y,.8),at(b+e,y+.62,.8),at(b+e,y+.62,.16)],M,col);plate([at(b-.03,y,.8),at(b+.03,y,.8),at(b+.03,y+.62,.8),at(b-.03,y+.62,.8)],N,col);lump(W,b-.015,b+.015,y+.66,y+.7,0,.85,iron);}}
  if(floors>2&&stretch*h.eave>9)for(let f=1;f<floors;f++)for(let c=0;c<cnt;c++){
   if(age>2?s*53%1<.62&&(c+Math.floor(s*8)+1)%3===0:s*53%1<.4&&c===Math.floor(cnt/2)&&f===1){
    const y=Y(f*3.1),half=age>2?bay*.38:.95,d=age>2?1.15:.62,u=mid(c),col=age<3?iron:s*41%1<.5?[.3,.31,.3]:look.paint.map(v=>v*.8);
    if(age>2){ // a floor and a front with two sides, seen from both sides
     const a=at(u-half,y-.14,d),b=at(u+half,y-.14,d),e=at(u+half,y+1.02,d),f=at(u-half,y+1.02,d),A=at(u-half,y-.14,0),D=at(u+half,y-.14,0),E=at(u+half,y+1.02,0),G=at(u-half,y+1.02,0),dim=col.map(v=>v*.75),slab=chalk.map(v=>v*.7),up=P=>[P[0],y,P[2]];
     plate([a,b,e,f],N,col);plate([a,b,e,f],N.map(v=>-v),dim);plate([A,a,f,G],back,col);plate([A,a,f,G],T,dim);plate([D,b,e,E],T,col);plate([D,b,e,E],back,dim);plate([A,D,b,a],[0,-1,0],slab);plate([A,D,b,a].map(up),[0,1,0],slab);}
    else{lump(W,u-half,u+half,y-.16,y,0,d,chalk.map(v=>v*.9),true);lump(W,u-half,u+half,y+.94,y+1,d-.05,d,iron);for(let q=0;q<=7;q++){const x=u-half+q/7*2*half;plate([at(x-.016,y,d),at(x+.016,y,d),at(x+.016,y+.95,d),at(x-.016,y+.95,d)],N,iron);}for(const x of [u-half,u+half])for(let q=1;q<3;q++)for(const M of [T,back])plate([at(x,y,d*q/3-.016),at(x,y,d*q/3+.016),at(x,y+.95,d*q/3+.016),at(x,y+.95,d*q/3-.016)],M,iron);}}}
  if(age<2&&!shop&&look.lane&&lundLook.lanes(at(len/2,0,2)[0],at(len/2,0,2)[2],1))for(let c=0;c<=cnt;c++){
   const u=m+c*bay;if(R(70+c)>.5||u<.3||u>len-.3||!free(u,.75)||c<cnt&&isDoor(c)&&bay<2.4&&R(5)<.5||[...h.ends].length>1)continue;
   const many=2+Math.floor(R(90+c)*3);for(let q=0;q<many;q++)hollyhock(W,u+(q-(many-1)/2)*.27,.16+.1*R(110+c*5+q),e=>hash(h.id+c*31+q*7,k,e+200));}
  into=houses;}
 function add(h){
  const look=lundLook(h),{age,share,roof}=look,p=h.ring,cnt=p.length/2,paint=look.paint,own=houseSeed(look.wall,roof,share),plain=houseSeed(gableOf[h.wall]??WALL.gable,h.roof,h.share),sheds=h.wall===10||h.wall===11;
  const floors=Math.max(1,Math.round((h.eave-.8)/3.1)),drawn=3.1*floors+.8,stretch=drawn/h.eave,bare=h.eave<2.2||h.x1-h.x0<2.5&&h.z1-h.z0<2.5,bits=age+8*(look.timber+16*look.vines);
  const real=!!h.faces,rim=real||h.eave<4?0:.28,next=new Int32Array(cnt),prev=new Int32Array(cnt);let from=0;for(const e of h.ends){for(let k=from,j=e-1;k<e;j=k++){next[j]=k;prev[k]=j;}from=e;}
  const nx=new Float32Array(cnt),nz=new Float32Array(cnt),len=new Float32Array(cnt);for(let k=0;k<cnt;k++){const q=next[k],x=p[q*2]-p[k*2],z=p[q*2+1]-p[k*2+1],l=len[k]=Math.hypot(x,z)||1;nx[k]=z/l;nz[k]=-x/l;}
  const over=new Map();if(real&&age)for(const f of h.faces)if(f.gable){let e=-1,high=0;for(let k=0;k<f.t.length;k++){const a=f.t[k],b=f.t[k-k%3+(k+1)%3];high=Math.max(high,h.tops[a*3+2]);if(a<cnt&&b<cnt){if(next[a]===b)e=a;else if(next[b]===a)e=b;}}if(e>=0&&high>.4)over.set(e,high);} // the sides with a gable over them, and how high it is
  const wallOn=[],rises=k=>Math.min(255,Math.round((over.get(k)||0)*8)),reach=new Float32Array(cnt);
  for(let k=0;k<cnt;k++){ // the walls
   const q=next[k],ax=p[k*2],az=p[k*2+1],bx=p[q*2],bz=p[q*2+1],N=[nx[k],0,nz[k]];wallOn[k]=wallId++;if(len[k]<.05)continue;
   if(!age){const y=h.shared[k]&&h.wall===WALL.panel&&len[k]>2.6?Math.ceil((covered(h,k,q)*stretch+.35)/3.1)*3.1/stretch:99;
    if(y<h.eave-2.2){if(y>.1)upright(ax,az,bx,bz,0,y,N,paint,plain,h.eave+20,1,10);upright(ax,az,bx,bz,y,h.eave,N,paint,own,drawn,stretch);if(rim)upright(ax,az,bx,bz,h.eave,h.eave+rim,N,paint,plain,20,1,10);}
    else if(h.shared[k]||len[k]<2.6||bare)upright(ax,az,bx,bz,0,h.eave+rim,N,paint,sheds?own:plain,sheds?h.eave:h.eave+20,1,sheds?0:10);
    else{upright(ax,az,bx,bz,0,h.eave,N,paint,own,sheds?h.eave:drawn,sheds?1:stretch);if(rim)upright(ax,az,bx,bz,h.eave,h.eave+rim,N,paint,plain,20,1,10);}
    continue;}
   const high=rises(k),wall=(y0,y1,more)=>upright(ax,az,bx,bz,y0,y1,N,paint,own,drawn,stretch,0,bits+8*more-(h.shared[k]&&look.vines?128:0),high,wallOn[k]);
   if(h.shared[k]){ // against a neighbour: from the storey where that one ends there are windows again
    const hid=reach[k]=covered(h,k,q),y=(Math.ceil((hid*stretch+.35)/3.1)*3.1)/stretch;if(!bare&&len[k]>2.4&&y<h.eave-2.2){if(y>.1)wall(0,y,4);wall(y,h.eave+rim,0);}else wall(0,h.eave+rim,4);continue;}
   if(len[k]<1.8||bare){wall(0,h.eave+rim,4);continue;}
   const mx=(ax+bx)/2+nx[k]*5,mz=(az+bz)/2+nz[k]*5,shop=h.eave>5&&!look.timber&&(shopping(mx,mz)||shopping(ax+nx[k]*4,az+nz[k]*4)||shopping(bx+nx[k]*4,bz+nz[k]*4))&&hash(h.id,k,61)<.86;
   wall(0,h.eave+rim,shop?2:0);if(len[k]>2.4)hang(h,look,alongside(ax,az,nx[k],nz[k]),len[k],stretch,k,shop,real&&!over.has(k));
  }
  const T=h.tops,at=k=>[T[k*3],h.eave+T[k*3+2],T[k*3+1]],lid=look.lid;
  if(!real){ // a flat roof with a low wall round it
   let long=0,turn=0;for(let k=0;k<cnt;k++)if(len[k]>long){long=len[k];turn=Math.atan2(-nx[k],nz[k]);}const cs=Math.cos(turn),sn=Math.sin(turn),lx=x=>x-h.x0,lz=z=>z-h.z0,U=(x,z)=>[lx(x)*cs+lz(z)*sn+20,lz(z)*cs-lx(x)*sn+20];
   const ids=[];for(let k=0;k<cnt;k++){const [x,,z]=at(k),[u,v]=U(x,z);ids.push(corner(x,h.eave,z,[0,1,0],lid,FLAT,u,v,99,99,own,0));}
   for(let k=0;k<h.tris.length;k+=3){const [a,b,c]=[h.tris[k],h.tris[k+1],h.tris[k+2]],up=(T[b*3]-T[a*3])*(T[c*3+1]-T[a*3+1])-(T[b*3+1]-T[a*3+1])*(T[c*3]-T[a*3]);into.push(ids[a],up<0?ids[b]:ids[c],up<0?ids[c]:ids[b]);}
   if(rim){const deep=.32,col=lid.map(v=>v*.7+.03),inn=k=>{const j=prev[k],d=1+nx[j]*nx[k]+nz[j]*nz[k],m=Math.min(deep/Math.max(d,.35),deep*1.4);return [p[k*2]-(nx[j]+nx[k])*m,p[k*2+1]-(nz[j]+nz[k])*m];};
    for(let k=0;k<cnt;k++){const q=next[k],a=[p[k*2],p[k*2+1]],b=[p[q*2],p[q*2+1]],c=inn(q),d=inn(k),y=h.eave+rim,up=[0,1,0],In=[-nx[k],0,-nz[k]];if(len[k]<.4)continue;
     const s=[a,b,c,d].map(e=>corner(e[0],y,e[1],up,col,PLAIN,0,0,1,1,own,0));into.push(s[0],s[2],s[1],s[0],s[3],s[2]);
     const w=[[d,h.eave],[c,h.eave],[c,y],[d,y]].map(([e,v])=>corner(e[0],v,e[1],In,col.map(v=>v*.8),PLAIN,0,0,1,1,own,0));into.push(w[0],w[1],w[2],w[0],w[2],w[3]);}}
   return;
  }
  // The slopes. along runs level and up runs up the slope, both in metres, so that tiles and sheets lie as they should.
  const wide=h.eave<4?.22:.38,verge=.22,ring=(a,b)=>a<cnt&&b<cnt&&(next[a]===b||next[b]===a),eaves=new Map(); // eaves: which slope (m/m) hangs out over each edge
  const face=h.faces.map(f=>{ // the way it leans
   if(f.gable)return null;let gx=0,gz=0,most=0;for(let k=0;k<f.t.length;k+=3){const [ax,ah,az]=at(f.t[k]),[bx,bh,bz]=at(f.t[k+1]),[cx,ch,cz]=at(f.t[k+2]),D=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);if(Math.abs(D)>most){most=Math.abs(D);gx=((bh-ah)*(cz-az)-(ch-ah)*(bz-az))/D;gz=((ch-ah)*(bx-ax)-(bh-ah)*(cx-ax))/D;}}
   const s=Math.hypot(gx,gz);if(s>.02)for(let k=0;k<f.t.length;k+=3)for(let q=0;q<3;q++){const a=f.t[k+q],b=f.t[k+(q+1)%3];if(ring(a,b)){const e=next[a]===b?a:b;if(!h.shared[e]&&T[a*3+2]<.1&&T[b*3+2]<.1)eaves.set(e,s);}}
   return {gx,gz,s};});
  const tri=(ids,ok)=>into.push(ids[0],ok?ids[1]:ids[2],ok?ids[2]:ids[1]);
  h.faces.forEach((f,fi)=>{
   if(!f.gable){const {gx,gz,s}=face[fi],l=Math.hypot(gx,1,gz),N=[-gx/l,1/l,-gz/l],dx=s>.02?gx/s:1,dz=s>.02?gz/s:0,rise=Math.hypot(1,s)/Math.max(s,.02),soft=s>.02,map=new Map();let high=0;for(const k of f.t)high=Math.max(high,T[k*3+2]);
    const id=k=>{let c=map.get(k);if(c===undefined){const [x,y,z]=at(k);map.set(k,c=corner(x,y,z,N,lid,SLOPE,(z-h.z0)*dx-(x-h.x0)*dz+50,soft?T[k*3+2]*rise:((x-h.x0)*dx+(z-h.z0)*dz),99,soft?high*rise:9,own,0));}return c;};
    for(let k=0;k<f.t.length;k+=3){const [a,b,c]=[f.t[k],f.t[k+1],f.t[k+2]],up=(T[b*3]-T[a*3])*(T[c*3+1]-T[a*3+1])-(T[b*3+1]-T[a*3+1])*(T[c*3]-T[a*3]);tri([id(a),id(b),id(c)],up<0);}
    return;}
   // An upright end: its triangles, and the roof that goes on a little past it.
   const count=new Map();let e=-1;for(let k=0;k<f.t.length;k+=3)for(let q=0;q<3;q++){const a=f.t[k+q],b=f.t[k+(q+1)%3],key=Math.min(a,b)*1000+Math.max(a,b);count.set(key,(count.get(key)||0)+1);if(ring(a,b))e=next[a]===b?a:b;}
   if(e<0)return;const N=[nx[e],0,nz[e]],w=len[e],ax=p[e*2],az=p[e*2+1],dx=-nz[e],dz=nx[e],id=wallOn[e],ids=new Map(),kind=h.shared[e]?10:0,high=rises(e),bare4=h.shared[e]&&reach[e]>h.eave+.4,W=alongside(ax,az,nx[e],nz[e]),put=k=>{let c=ids.get(k);if(c===undefined){const [x,y,z]=at(k);ids.set(k,c=age?corner(x,y,z,N,paint,WALLS,(x-ax)*dx+(z-az)*dz,drawn+y-h.eave,w,drawn,own,id,bits+(bare4?32:0)-(h.shared[e]&&look.vines?128:0),high):corner(x,y,z,N,paint,WALLS,(x-ax)*dx+(z-az)*dz,y-h.eave+kind,w,20,plain,id));}return c;};
   if(look.steps&&!h.shared[e]&&w>5.5&&w<17&&high){stepped(h,W,w,high/8,{paint,drawn,seed:own,wall:id,look:bits,high,v:y=>drawn+y-h.eave});return;}
   for(let k=0;k<f.t.length;k+=3){const [a,b,c]=[f.t[k],f.t[k+1],f.t[k+2]].map(at),x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);tri([f.t[k],f.t[k+1],f.t[k+2]].map(put),x*N[0]+z*N[2]>0);}
   if(h.shared[e])return;
   for(const [key,c] of count){if(c>1)continue;const a=Math.floor(key/1000),b=key%1000;if(ring(a,b))continue;const A=at(a),C=at(b);if(Math.abs(A[1]-C[1])<.05&&Math.hypot(A[0]-C[0],A[2]-C[2])<.05)continue;
    const flat=Math.hypot(C[0]-A[0],C[2]-A[2])||1,s=(C[1]-A[1])/flat,l=Math.hypot(1,s),M=[-(C[0]-A[0])/flat*s/l,1/l,-(C[2]-A[2])/flat*s/l],out=[A,C,[C[0]+N[0]*verge,C[1],C[2]+N[2]*verge],[A[0]+N[0]*verge,A[1],A[2]+N[2]*verge]];overhang(out,M,own,lid,.5);if(age&&tiny){into=small;const [,,c,d]=out,e=N.map((v,q)=>v*.012);plate([[d[0]+e[0],d[1]-.2,d[2]+e[2]],[c[0]+e[0],c[1]-.2,c[2]+e[2]],[c[0]+e[0],c[1]+.03,c[2]+e[2]],[d[0]+e[0],d[1]+.03,d[2]+e[2]]],N,roof===ROOF.tiles&&h.share<.6?chalk:roof<4?iron:zinc);into=houses;}} // (a board along the edge)
  });
  // Where it hangs out over the walls.
  for(const [k,s] of eaves){
   const q=next[k],y=h.eave-s*wide,l=Math.hypot(1,s),N=[nx[k]*s/l,1/l,nz[k]*s/l],reach=(v,other,sign)=>{ // where the edge ends at a corner: it meets the next one, or goes on past the end of the roof
    const x=p[v*2],z=p[v*2+1];if(eaves.has(other)){const d=1+nx[k]*nx[other]+nz[k]*nz[other];if(d>.3)return [x+(nx[k]+nx[other])*wide/d,z+(nz[k]+nz[other])*wide/d];}
    const more=h.shared[other]||nx[k]*nx[other]+nz[k]*nz[other]>.9?0:verge;return [x+nx[k]*wide-nz[k]*sign*more,z+nz[k]*wide+nx[k]*sign*more];};
   const a=reach(k,prev[k],-1),b=reach(q,next[k],1);overhang([[p[k*2],h.eave,p[k*2+1]],[p[q*2],h.eave,p[q*2+1]],[b[0],y,b[1]],[a[0],y,a[1]]],N,own,lid,.05);
   for(const [v,o,c,sign] of [[k,prev[k],a,-1],[q,q,b,1]])if(!eaves.has(o)&&!h.shared[o]&&nx[k]*nx[o]+nz[k]*nz[o]<.9)overhang([[p[v*2],h.eave,p[v*2+1]],[p[v*2]-nz[k]*sign*verge,h.eave,p[v*2+1]+nx[k]*sign*verge],[c[0],y,c[1]]],N,own,lid,.3); // the corner that is left between the two
   if(!age)continue;
   if(tiny){into=small;const o=.11,c=roof===ROOF.copper?rgb('#7f9f8f'):h.share*5%1<.6?zinc:iron,O=[nx[k],0,nz[k]],e=[nx[k]*o,nz[k]*o];plate([[a[0],y-.12,a[1]],[b[0],y-.12,b[1]],[b[0],y+.02,b[1]],[a[0],y+.02,a[1]]].map(P=>[P[0]+e[0],P[1],P[2]+e[1]]),O,c); // the gutter
    plate([[a[0],y-.03,a[1]],[b[0],y-.03,b[1]],[b[0]+e[0],y-.03,b[1]+e[1]],[a[0]+e[0],y-.03,a[1]+e[1]]],[0,1,0],c.map(v=>v*.35));into=houses;}
   const L=len[k];if(s<.3||s>2.2||L<4.6||h.eave<2.8)continue;
   const W=alongside(p[k*2],p[k*2+1],nx[k],nz[k]),B4=lundBays(L,age,share),sheet=roof===ROOF.copper?rgb('#7f9f8f'):roof===ROOF.grey?zinc.map(v=>v*.8):[.045,.047,.052],busy=[],room=(u,w)=>u-w>.55&&u+w<L-.55&&!busy.some(q=>Math.abs(q[0]-u)<q[1]+w+.35),R4=q=>hash(h.id*5+k,q,113),mid4=c=>B4.m+(c+.5)*B4.bay;
   if(look.front&&L>8){const wide=2.9+.7*R4(1),u=mid4(B4.cnt>>1);if(room(u,wide/2)&&dormer(h,W,s,u,wide,2.05,.02,true,age,own,lid,sheet,paint))busy.push([u,wide/2]);}
   if(look.dormers&&B4.cnt>1&&s>.6){const every=age<2?R4(2)<.5?2:3:R4(2)<.6?2:1,wide=age<2?1.2:1.34,tall=age<2?1.22:1.42;for(let c=every>1?Math.floor(every/2)-(B4.cnt%2&&every===2?1:0):0;c<B4.cnt;c+=every){const u=mid4(Math.max(c,0));if(room(u,wide/2)&&dormer(h,W,s,u,wide,tall,age<2?.75:.55,look.dormers>1||s<.75,age,own,lid,sheet,paint))busy.push([u,wide/2]);}}
   if(look.lights)for(let c=0;c<B4.cnt;c++){const u=mid4(c)+(R4(c+20)-.5)*.6;if(R4(c+40)>.34||!room(u,.45))continue;const l=Math.hypot(1,s),d=.9+1.3*R4(c+60),far=d+1.05/l;const q=W.at(u,0,-far-.4);if(roofHigh(h,q[0],q[2])-h.eave-s*(far+.4)<-.1)continue; // windows that lie in the roof
     const M=[nx[k]*s/l,1/l,nz[k]*s/l],up=.06;plate([[-.4,d],[.4,d],[.4,far],[-.4,far]].map(([x,e])=>W.at(u+x,h.eave+s*e+up,-e)),M,[.05,.05,.055],GLASS,[[0,0],[.8,0],[.8,1.05],[0,1.05]],.8,1.05,own);busy.push([u,.45]);}
  }
 }
 // A strip of roof that hangs in the air: the upper side, and the underside in the dark.
 function overhang(P,N,seed,lid,v){
  const [a,b,c]=P,x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),ok=x*N[0]+y*N[1]+((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*N[2]>0,under=N.map(v=>-v);
  const up=P.map(q=>corner(q[0],q[1],q[2],N,lid,SLOPE,q[0]+q[2],v,99,9,seed,0)),low=P.map(q=>corner(q[0],q[1]-.03,q[2],under,[.12,.11,.1],PLAIN,0,0,1,1,seed,0));
  for(let k=2;k<P.length;k++){into.push(up[0],ok?up[k-1]:up[k],ok?up[k]:up[k-1]);into.push(low[0],ok?low[k]:low[k-1],ok?low[k-1]:low[k]);}
 }
 // ---- What lund/kanda.js builds its houses with. Corners are [x,y,z], in the order they have against the clock for whoever looks at the face from outside.
 const kit={
  // An ordinary wall with windows, from a to b along the ground with the house on the left hand and the street on the right. kind: one of WALL. plain: without windows. floors: the height that the storeys are counted from.
  wall(ax,az,bx,bz,y0,y1,{paint='#c9b79a',kind=0,roof=5,share=.5,plain=false,shop=false,floors=y1}={}){
   const l=Math.hypot(bx-ax,bz-az)||1,N=[(bz-az)/l,0,-(bx-ax)/l];if(plain)upright(ax,az,bx,bz,y0,y1,N,lundLook.tame(rgb(paint)),houseSeed(gableOf[kind]??WALL.gable,roof,share),y1+20,1,10);
   else{const drawn=3.1*Math.max(1,Math.round((floors-.8)/3.1))+.8;upright(ax,az,bx,bz,y0,y1,N,lundLook.tame(rgb(paint)),houseSeed(kind,roof,shareLike(share,shop)),drawn,drawn/floors);}},
  // Any flat face. as: 'plain' (just the colour), 'stone' (blocks of hewn stone), 'roof' (roof: 2 black sheet, 3 grey sheet, 4 copper, 5 tiles; it runs up the slope by itself), 'glass' (a dark window),
  // or, for upright faces of any shape, 'brick' or 'plaster': the same surface as kit.wall gives with plain. (what lies level gets just the colour)
  // wall: faces with the same number belong together, so that the stones go on from one to the next (face() gives the number back). along: how far along the wall each corner is, for a wall that bends.
  face(points,{col='#8f8b80',as='plain',roof=3,size=99,share=.5,wall=wallId++,along=null}={}){
   const P=points,c=(as==='brick'?lundLook.tame:v=>v)(typeof col==='string'?rgb(col):col);let nx=0,ny=0,nz=0;for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);}
   const l=Math.hypot(nx,ny,nz);if(l<1e-6)return wall;const N=[nx/l,ny/l,nz/l],flat=Math.hypot(N[0],N[2]),tx=flat>.02?N[2]/flat:1,tz=flat>.02?-N[0]/flat:0,low=Math.min(...P.map(q=>q[1])),rise=as==='roof'&&flat>.02?1/flat:1,high=(Math.max(...P.map(q=>q[1]))-low)*rise;
   const skin=flat<.02?-1:as==='brick'?WALL.brickGable:as==='plaster'?WALL.gable:-1,type=skin<0?{stone:STONE_,roof:SLOPE,glass:GLASS}[as]??PLAIN:WALLS;
   const id=P.map((q,k)=>corner(q[0],q[1],q[2],N,c,type,along?along[k]:q[0]*tx+q[2]*tz+500,flat>.02?as==='roof'?(q[1]-low)*rise:q[1]+(skin<0?0:10):q[2]*tx-q[0]*tz+500,size,high,houseSeed(Math.max(skin,0),roof,share),wall));
   for(let k=2;k<P.length;k++)into.push(id[0],id[k-1],id[k]);return wall;},
 };
 // Long walls and wide roofs are cut where the ground under them bends (lund/backar.js): the corner that lies the share t of the way from a to b.
 const halfway=(a,b,t)=>{if(n>=size)grow();B.copyWithin(n*STRIDE_,(t<.5?a:b)*STRIDE_,(t<.5?a:b)*STRIDE_+STRIDE_);for(const k of [0,1,2,5,6,7,8])F[n*11+k]=mix(F[a*11+k],F[b*11+k],t);return n++;};
 const halfway2=(a,b,t)=>{into=small;const c=corner(0,0,0,[0,0,0],[0,0,0]);into=houses;B2.copyWithin(c*20,(t<.5?a:b)*20,(t<.5?a:b)*20+20);for(let k=0;k<3;k++)F2[c*5+k]=mix(F2[a*5+k],F2[b*5+k],t);return c;};
 const trim=c=>{const own=hills.fit(small.splice(c.first),(k,to)=>{to[0]=F2[k*5];to[1]=F2[k*5+2];},halfway2,()=>.04);for(const k of own)small.push(k);c.few=small.length-c.first;};
 // All of them, district by district (84 m across), so that what is not seen need not be drawn.
 const chunks=[];
 {const W=84,sorted=new Map();for(const h of LUND.houses){if(h.made)continue;const key=Math.floor((h.x0+h.x1)/2/W)*1000+Math.floor((h.z0+h.z1)/2/W);if(!sorted.has(key))sorted.set(key,[]);sorted.get(key).push(h);}
  for(const [,l] of [...sorted].sort((a,b)=>a[0]-b[0])){const c={from:index.length,first:0,n:0,few:0,houses:l,x0:1e9,z0:1e9,x1:-1e9,z1:-1e9,top:0};c.first=small.length;for(const h of l){add(h);c.x0=Math.min(c.x0,h.x0);c.z0=Math.min(c.z0,h.z0);c.x1=Math.max(c.x1,h.x1);c.z1=Math.max(c.z1,h.z1);c.top=Math.max(c.top,h.eave+h.rise);}
   finish(c);}
  function finish(c){const own=hills.fit(index.splice(c.from),(k,to)=>{to[0]=F[k*11];to[1]=F[k*11+2];},halfway,a=>B[a*STRIDE_+41]===WALLS?.11:.04);for(const k of own)index.push(k);c.n=index.length-c.from;trim(c);c.x=(c.x0+c.x1)/2;c.z=(c.z0+c.z1)/2;c.r=Math.hypot(c.x1-c.x0,c.z1-c.z0,c.top)/2+.5;chunks.push(c);}
  for(const m of lundMarks){const from=index.length,first=n;m.build(kit);const c={from,first:small.length,n:0,few:0,x0:1e9,z0:1e9,x1:-1e9,z1:-1e9,top:0};for(let k=first;k<n;k++){const o=k*11;c.x0=Math.min(c.x0,F[o]);c.x1=Math.max(c.x1,F[o]);c.top=Math.max(c.top,F[o+1]);c.z0=Math.min(c.z0,F[o+2]);c.z1=Math.max(c.z1,F[o+2]);}if(n>first)finish(c);}}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,B.subarray(0,n*STRIDE_),gl.STATIC_DRAW);
 for(const [loc,size,type,norm,off] of [[0,3,gl.FLOAT,false,0],[1,3,gl.BYTE,true,12],[2,4,gl.UNSIGNED_BYTE,true,16],[3,4,gl.FLOAT,false,20],[4,1,gl.FLOAT,false,36],[5,4,gl.UNSIGNED_BYTE,false,40]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,norm,STRIDE_,off);}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(index),gl.STATIC_DRAW);gl.bindVertexArray(null);
 const facts={corners:n,triangles:index.length/3,small:0,chunks:chunks.length};let vao2=null;
 function store(){ // the small things go to the card
  vao2=gl.createVertexArray();gl.bindVertexArray(vao2);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,B2.subarray(0,n2*20),gl.STATIC_DRAW);
  for(const [loc,size,type,norm,off] of [[0,3,gl.FLOAT,false,0],[1,3,gl.BYTE,true,12],[2,4,gl.UNSIGNED_BYTE,true,16]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,norm,20,off);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(small),gl.STATIC_DRAW);gl.bindVertexArray(null);facts.small=small.length/3;data2=F2=B2=I2=null;small.length=0;}
 data=F=B=I=null;index.length=0;houses=into=junk;
 if(tiny)store();else data2=F2=B2=I2=null;
 let made=0;
 function furnish(){ // from Snabbast to a level that shows them: only now are they made, a few districts each frame so that the flight never stops for it
  if(!tiny){tiny=true;room2=1<<15;data2=new ArrayBuffer(room2*20);F2=new Float32Array(data2);B2=new Uint8Array(data2);I2=new Int8Array(data2);n2=0;}
  for(const t=performance.now();made<chunks.length&&performance.now()-t<3;made++){const c=chunks[made];c.first=small.length;for(const h of c.houses||[]){add(h);junk.length=0;}trim(c);}
  if(made>=chunks.length)store();return !!vao2;}
 // ---- What they look like.
 const VS_=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in vec4 aAt;layout(location=4) in float aSeed;layout(location=5) in vec4 aWho;
uniform mat4 uVP;out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;flat out vec4 vWho;
void main(){float kind=mod(floor(aSeed),16.);bool end=kind>4.5&&kind<6.5||kind>14.5;
 vW=aPos;vN=aNor;vC=vec4(aCol.rgb*aCol.rgb,1.);vSeed=aSeed;vA=1.;vWho=aWho;vL=aWho.y>.5?vec3(aAt.xy,0.):vec3(aAt.x,aAt.y,aAt.x);vS=vec3(aAt.z,aAt.w,end?aAt.z:.01);gl_Position=uVP*vec4(aPos,1.);}`;
 const cut=(a,b)=>{const i=FS.indexOf(a),j=FS.indexOf(b);if(i<0||j<i)throw Error('Lund: '+a);return FS.slice(i,j);};
 // The facades think that a wall stands square to the map. Here every wall has a direction of its own: they are shown the light and the eye as seen from the wall.
 const turnedIn=s=>s.replace(/\buSun\b/g,'gSun').replace(/\bskyBase\(/g,'skyIn(').replace(/skyLight\(-n,\.7\)/g,'skyLight(-gN,.7)').replace(/floor\(n\.x\*3\.\+n\.z\*7\.\+\.25\)\*17\./g,'vWho.x*17.');
 const FS_=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`flat in vec4 vWho;vec3 gSun,gT,gN;
vec3 skyIn(vec3 d){return skyBase(gT*d.x+vec3(0.,d.y,0.)+gN*d.z);}
`+turnedIn(cut('float under(','// v towards the eye, dl how much'))+turnedIn(cut('// Houses that stand outside the town','vec3 wall(vec3 base'))+LUND_FRONT+`
vec3 slope(vec3 lid,vec3 n,vec3 v,float far,vec3 dl,float open){ // tiles, or sheets with standing seams, up a real slope
 float code=floor(vSeed),s=vSeed-code,kind=floor(code*.0625),house=floor(s*997.),a=vL.x,up=vL.y,fa=dl.x,fu=dl.y,px=max(fa,fu),rough=1.,metal=0.;bool tiles=kind>4.5;
 vec3 c=tiles?lid*vec3(.7,.56,.5):kind<2.5?lid*.55:kind<3.5?lid*.42:lid*vec3(.62,.66,.6),across=normalize(vec3(n.z,0.,-n.x)+vec3(1e-4,0.,0.));
#if LEVEL==0
 float run=vnoise(vec2(a*1.4,up*.3)+house);
 if(tiles){
  vec2 t=vec2(a/.23,up/.36),f=vec2(fa/.23,fu/.36);float fine=1.-smoothstep(.15,.6,max(f.x,f.y));
  c*=1.+fine*.5*(h21(floor(t)+house)-.5);c*=1.-(.25+.35*fine)*band(t.y,.17,f.y);c*=.72+.56*run;c=mix(c,vec3(.13,.125,.09)*.8,.4*smoothstep(.56,.8,vnoise(vec2(a,up)*.9+house)));n=normalize(n+across*(fract(t.x)-.5)*1.1*fine);
 }else{
  float q=a/(kind<1.5?1.03:.58),fq=fa/(kind<1.5?1.03:.58),r=h21(vec2(floor(q),house)),fine=1.-smoothstep(.2,.7,fq),seam=band(q,.075,fq),low=band(q-.075,.08,fq);
  c*=1.+fine*.14*(r-.5);c*=.8+.4*run;c=mix(c,c*1.5+.006,seam);c*=1.-.45*low;c*=1.-.35*band(up/2.4+r,.016,fu/2.4)*fine;if(kind>3.5)c=mix(c,vec3(.075,.06,.042),.4*smoothstep(.55,.85,vnoise(vec2(a*2.,up*.22)+house+7.)));
  n=normalize(n+across*(r-.5)*.07*fine);if(kind>1.5){rough=kind>3.5?.66:.57;metal=kind<2.5?0.:kind<3.5?.4:.12;}
 }
 c*=1.-.4*cover(up,.86,.93,fu)*step(3.,vS.y);c=mix(c,vec3(.035),under(up,.12,fu));c*=1.-.3*(1.-smoothstep(.0,.25,vS.y-up))*step(.5,vS.y); // a rail that holds the snow back, the gutter, and the ridge
 if(!tiles&&kind>1.5)return surf(c,n,vW,v,rough,metal,open);
#else
 vec2 t=tiles?vec2(up/.36,fu/.36):vec2(a/.58,fa/.58);c*=1.-.35*band(t.x,.16,t.y);
#endif
 return litBy(c,n,vW,0.,60.,open);
}
vec3 level(vec3 lid,vec3 n,vec3 v,float far,vec3 dl,float open){ // a flat roof: felt or gravel (as in roof() in shaders.js)
 float code=floor(vSeed),s=vSeed-code,kind=floor(code*.0625),house=floor(s*997.);vec2 p=vL.xy;vec3 c=kind<.5?vec3(.05)+lid*.16:kind<1.5?vec3(.1,.095,.085)+lid*.5:lid*.45,em=vec3(0.);
#if LEVEL==0
 float w=max(dl.x,dl.y),near=1.-smoothstep(.03,.14,w),wide=vnoise(p*.29+house),grit=mix(vnoise(p*7.),vnoise(p*31.),.6*(1.-smoothstep(.01,.05,w)));
 if(kind<.5||kind>1.5){float q=p.x/1.03,id=floor(q),r=h21(vec2(id,house)),fq=dl.x/1.03,al=p.y/7.3+r;
  c*=(.88+.24*mix(.5,h21(vec2(id,floor(al)+house)),1.-smoothstep(.4,1.,fq)))*(.74+.52*wide);c*=1.+near*.5*(grit-.5);c*=1.-.3*band(q,.06,fq);c*=1.-.35*band(al,.014,dl.y/7.3);
  vec2 ps=vec2(4.9,4.1),pc=floor(p/ps),pq=p-pc*ps;float ph=h21(pc+house);if(ph>.6){vec2 a=vec2(.5,.6),b=a+vec2(.9+2.6*fract(ph*37.),.8+2.*fract(ph*71.));float in1=cover(pq.x,a.x,b.x,dl.x)*cover(pq.y,a.y,b.y,dl.y),in2=cover(pq.x,a.x+.09,b.x-.09,dl.x)*cover(pq.y,a.y+.09,b.y-.09,dl.y);c*=1.-.6*in1+.32*in2;}
 }else{c*=(.74+.5*wide)*(1.+near*(1.5*(vnoise(p*13.)-.5)+.5*(grit-.5)));c=mix(c,vec3(.1,.105,.055),.6*smoothstep(.5,.85,vnoise(p*.55+house+9.)));}
 float k=vnoise(p*.23+house*1.31+5.)-.08*uWet*4.,pool=(1.-smoothstep(.285,.30,k))*near;c*=1.+.35*(smoothstep(.27,.30,k)-smoothstep(.31,.36,k))*near;
 if(pool>.0){float g=1.-max(v.y,0.),g2=g*g;c*=1.-.45*pool;em=mirror(reflect(-v,normalize(n+vec3(grit-.5,0.,wide-.5)*.012)))*(.03+.97*g2*g2*g)*pool*(.3+.7*open);}
#else
 if(kind<.5)c*=1.2-.4*band(p.x/1.03,.12,dl.x/1.03);
#endif
 return litBy(c,n,vW,0.,60.,open)+em;
}
vec3 pane(vec3 n,vec3 v,vec3 dl,float open){ // a dark window with the sky in it; the small ones lie in a roof and have a frame
 if(vS.x<9.){vec2 e=min(vL.xy,vS.xy-vL.xy);float k=cover(min(e.x,e.y),-9.,.08,max(dl.x,dl.y));if(k>.5)return litBy(vC.rgb,n,vW,0.,60.,open);}
#if LEVEL==0
 return litBy(vec3(.012,.014,.017),n,vW,0.,60.,open)+mirror(reflect(-v,n))*(.06+.7*pow(1.-max(dot(n,v),0.),4.))*(.35+.65*open);
#else
 return litBy(vec3(.045,.055,.068),n,vW,0.,60.,open);
#endif
}
vec3 hewn(vec3 c,vec3 n,vec3 v,float far,vec3 dl,float open){ // blocks of hewn stone, no two of one colour, darker where the rain runs
#if LEVEL==0
 vec2 q=vL.xy/vec2(.95,.44),f=dl.xy/vec2(.95,.44);float row=floor(q.y);q.x+=.5*mod(row,2.)+.3*h21(vec2(row,3.));float fine=1.-smoothstep(.25,.9,max(f.x,f.y)),r=h21(vec2(floor(q.x),row)+vWho.x),wide=vnoise(vL.xy*vec2(.35,.12)+vWho.x*3.);
 c*=1.+fine*.34*(r-.5);c=mix(c,c*vec3(1.13,1.,.82),fine*step(.72,fract(r*7.)));c*=.74+.5*wide;c*=1.-.45*fine*max(band(q.x,.035,f.x),band(q.y,.07,f.y));c*=.93+.14*vnoise(vL.xy*9.)*(1.-smoothstep(.02,.1,max(dl.x,dl.y)))+.0;
#else
 c*=.86+.2*step(.5,fract(vL.y/.88));
#endif
 return litBy(c,n,vW,0.,60.,open);
}
void main(){
 vec3 v=uEye-vW,dl=fwidth(vL)+1e-4,n=normalize(vN),c;float far=length(v);v/=far;
 if(vWho.y<.5){
  gN=normalize(vec3(n.x,0.,n.z));gT=vec3(-gN.z,0.,gN.x);gSun=vec3(dot(uSun,gT),uSun.y,dot(uSun,gN));float spec,open=skyShare(vW,n);vec3 em,m=vec3(0.,0.,1.);
  vec3 to=vec3(dot(v,gT),v.y,dot(v,gN));c=vWho.z<.5?facade(vC.rgb,m,to,far,dl,spec,em):front(vC.rgb,m,to,far,dl,spec,em);n=normalize(gT*m.x+vec3(0.,m.y,0.)+gN*m.z);c=litBy(c,n,vW,spec,60.,open*(.62+.38*smoothstep(0.,3.4,vW.y)))+em;
 }else{float open=texture(uOpen,vW.xz*(1./672.)).w;c=vWho.y<1.5?slope(vC.rgb,n,v,far,dl,open):vWho.y<2.5?level(vC.rgb,n,v,far,dl,open):vWho.y>4.5?pane(n,v,dl,open):vWho.y>3.5?hewn(vC.rgb,n,v,far,dl,skyShare(vW,n)):litBy(vC.rgb,n,vW,0.,60.,n.y<0.?open*.4:open);}
 o=vec4(tone(fogged(c,vW)),1.);
}`;
 const programs=[];let depth=null;const warm=k=>programs[k]||(programs[k]=program(VS_,FS_(),k));
 const run=(keep,from,many)=>{let a=-1,b=0;for(const c of chunks){if(!c[many]||!keep(c))continue;if(c[from]===b&&a>=0){b+=c[many];continue;}if(a>=0)gl.drawElements(gl.TRIANGLES,b-a,gl.UNSIGNED_INT,a*4);a=c[from];b=a+c[many];}if(a>=0)gl.drawElements(gl.TRIANGLES,b-a,gl.UNSIGNED_INT,a*4);};
 const away=c=>Math.hypot(Math.max(c.x0-camera.x,camera.x-c.x1,0),Math.max(c.z0-camera.z,camera.z-c.z1,0)),smallReach=[150,75,0]; // how far off each level shows what is small (m)
 return {facts,warm,chunks,
  draw(){
   const p=warm(gfx),far=sight.blocks*tile,near=smallReach[gfx];lightUniforms(p);gl.uniform1f(p.u.uReach,near);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.bindVertexArray(vao);
   run(c=>away(c)<far&&inView(c.x,c.top/2,c.z,c.r),'from','n');if(near&&(vao2||furnish())){gl.bindVertexArray(vao2);gl.vertexAttrib4f(3,0,0,1,1);gl.vertexAttrib1f(4,0);gl.vertexAttrib4f(5,0,PLAIN,0,0);run(c=>away(c)<near&&inView(c.x,c.top/2,c.z,c.r),'first','few');}
   gl.disable(gl.CULL_FACE);gl.useProgram(progMesh.p);
  },
  shade(M){
   depth??=compile(`#version 300 es
layout(location=0) in vec3 aPos;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPos,1.);}`,`#version 300 es
precision mediump float;void main(){}`,'');
   gl.useProgram(depth.p);gl.uniformMatrix4fv(depth.u.uVP,false,M);gl.bindVertexArray(vao);run(c=>throwsInto(M,c.x,c.top/2,c.z,c.r),'from','n');gl.useProgram(progDepth.p);
  }};
})();
lundHouses.warm(gfx);
{const old=warmLevel;warmLevel=n=>{lundHouses.warm(n);return old(n);};}
{const old=drawShadowStatics;drawShadowStatics=M=>{old(M);lundHouses.shade(M);};}
{const old=drawTrees;drawTrees=M=>{if(!M)lundHouses.draw();old(M);};} // (after everything else that is solid and before the ground, see drawFrame in gl.js)
bindGround=()=>{bindPicture(9,512,256,groundPicture,gl.REPEAT);gl.uniform1i(progGround.u.uGround,9);groundPaint.bind(progGround);};
