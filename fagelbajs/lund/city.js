'use strict';
// What stands in each square of the map of Lund, and where the bird crashes there. The houses have their real outlines, so they are not among the rectangles in blds, which are left empty:
// block(i,j).houses has them, and the functions that ask about houses are given here once more, first for the real ones and then, for anything else, as they were.
{const gone=new Set(lundMarks.flatMap(m=>m.instead||[]));LUND.houses=LUND.houses.filter(h=>!gone.has(h.id)).concat(lundSolids);} // (the houses that lund/kanda.js and the files after it build by hand)
const lundEdge=1.6; // how far outside a square a house can stand and still be asked about there (m)
const lundCells=(()=>{ // 'i,j' → the numbers of what stands there
 const cells=new Map(),at=(i,j)=>{const key=i+','+j;let c=cells.get(key);if(!c)cells.set(key,c={houses:[],trees:[],benches:[],things:[],parked:[],walls:[],lamps:[]});return c;},cell=(x,z)=>at(Math.floor(x/tile),Math.floor(z/tile));
 const enter=h=>{for(let i=Math.floor((h.x0-lundEdge)/tile);i<=Math.floor((h.x1+lundEdge)/tile);i++)for(let j=Math.floor((h.z0-lundEdge)/tile);j<=Math.floor((h.z1+lundEdge)/tile);j++)at(i,j).houses.push(h);};
 for(const h of LUND.houses)enter(h);
 for(const t of LUND.trees)cell(t.x,t.z).trees.push(t);
 for(const name of ['benches','things','parked'])for(const t of LUND[name])cell(t.x,t.z)[name].push(t);
 for(const w of LUND.walls)for(let k=2;k<w.line.length;k+=2){ // in pieces that are not too long
  const [ax,az,bx,bz]=w.line.subarray(k-2,k+2),l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/9));if(l<.3)continue;
  for(let q=0;q<n;q++){const x=mix(ax,bx,(q+.5)/n),z=mix(az,bz,(q+.5)/n);cell(x,z).walls.push({x,z,yaw:Math.atan2(bx-ax,bz-az),l:l/n,h:w.h,kind:w.kind});}}
 return {at,cell,enter,get:(i,j)=>cells.get(i+','+j),all:()=>cells.values()};
})();
// ---- The outlines.
const wallAtHand={d:0,nx:0,nz:0,x:0,z:0,k:0,to:0}; // what houseEdge() found: how far to the wall (less than nothing: inside), which way is out, the point on it, and the edge as the numbers of its corners
function houseEdge(h,x,z){
 const p=h.ring,E=wallAtHand;let best=1e18,free=1e18,inside=false,from=0,bk=0,bt=0,bx=0,bz=0,fk=-1,ft=0,fx=0,fz=0;
 for(const end of h.ends){
  for(let k=from,j=end-1;k<end;j=k++){
   const ax=p[j*2],az=p[j*2+1],cx=p[k*2],cz=p[k*2+1],dx=cx-ax,dz=cz-az;if((az>z)!==(cz>z)&&x<dx*(z-az)/dz+ax)inside=!inside;
   const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),qx=ax+t*dx,qz=az+t*dz,d=(qx-x)**2+(qz-z)**2;
   if(d<best){best=d;bk=j;bt=k;bx=qx;bz=qz;}
   if(!h.shared[j]&&d<free){free=d;fk=j;ft=k;fx=qx;fz=qz;} // (from inside there is no way out through a neighbour)
  }
  from=end;}
 if(inside&&fk>=0){best=free;bk=fk;bt=ft;bx=fx;bz=fz;}
 const l=Math.sqrt(best),dx=p[bt*2]-p[bk*2],dz=p[bt*2+1]-p[bk*2+1],e=Math.hypot(dx,dz)||1;E.x=bx;E.z=bz;E.k=bk;E.to=bt;E.d=inside?-l:l;
 if(!inside&&l>.02){E.nx=(x-bx)/l;E.nz=(z-bz)/l;}else{E.nx=dz/e;E.nz=-dx/e;}
 return E;
}
const slopeAt=[0,1,0]; // which way the roof faces that roofHigh() found
function roofHigh(h,x,z){ // how high the roof is over x,z, or -9 where the house is not
 if(x<h.x0||x>h.x1||z<h.z0||z>h.z1)return -9;const T=h.tops,I=h.tris;slopeAt[0]=slopeAt[2]=0;slopeAt[1]=1;
 for(let k=0;k<h.gable;k+=3){
  const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,ax=T[a],az=T[a+1],bx=T[b]-ax,bz=T[b+1]-az,cx=T[c]-ax,cz=T[c+1]-az,D=bx*cz-bz*cx;if(!D)continue;
  const px=x-ax,pz=z-az,u=(px*cz-pz*cx)/D,v=(bx*pz-bz*px)/D;if(u<-1e-4||v<-1e-4||u+v>1.0002)continue;
  const y=T[a+2],bh=T[b+2]-y,ch=T[c+2]-y;if(bh||ch){const gx=(bh*cz-ch*bz)/D,gz=(ch*bx-bh*cx)/D,l=Math.hypot(gx,1,gz);slopeAt[0]=-gx/l;slopeAt[1]=1/l;slopeAt[2]=-gz/l;}
  return h.eave+y+u*bh+v*ch;}
 return -9;
}
const housesAt=(x,z)=>block(Math.floor(x/tile),Math.floor(z/tile)).houses;
function houseAt(x,z){for(const h of housesAt(x,z))if(roofHigh(h,x,z)>-1)return h;return null;}
const wallTop=(h,x,z,nx,nz)=>{const y=roofHigh(h,x-nx*.06,z-nz*.06);return y<0?h.eave:y;}; // how high the wall goes at a place on it: up into the gable, where there is one
function insideRings(o,x,z){ // whether x,z lies in one of the green spots, squares and so on
 if(x<o.box[0]||z<o.box[1]||x>o.box[2]||z>o.box[3])return false;let inside=false;
 for(const p of o.rings)for(let k=0,j=p.length-2;k<p.length;j=k,k+=2)if((p[j+1]>z)!==(p[k+1]>z)&&x<(p[k]-p[j])*(z-p[j+1])/(p[k+1]-p[j+1])+p[j])inside=!inside;
 return inside;
}
// ---- The squares of the map. What kind each one is matters to the birds, the food and the warm air: 1 where it is mostly green and 2 on a square.
for(let i=Math.floor(LUND.area[0]/tile);i<=LUND.area[2]/tile;i++)for(let j=Math.floor(LUND.area[1]/tile);j<=LUND.area[3]/tile;j++){
 let green=0,paved=0;for(let a=0;a<4;a++)for(let b=0;b<4;b++){const x=(i+(a+.5)/4)*tile,z=(j+(b+.5)/4)*tile;if(LUND.green.some(o=>insideRings(o,x,z)))green++;else if(LUND.squares.some(o=>insideRings(o,x,z)))paved++;}
 const at=cityAt(i,j),built=(lundCells.get(i,j)?.houses||[]).length;cityType[at]=paved>6?2:green>9&&built<4?1:0;cityZone[at]=Math.hypot(i*tile-30,j*tile+170)<330?ZONE.old:ZONE.inner;
}
// The lamps that the map knows of are few: along the streets and the lanes there are more, as there are in the town.
(()=>{
 const seen=new Map(),put=(x,z,yaw)=>{
  const a=Math.floor(x/14),b=Math.floor(z/14);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const q of seen.get(i+','+j)||[])if(Math.hypot(q[0]-x,q[1]-z)<14)return;
  const c=lundCells.cell(x,z);for(const h of c.houses)if(houseEdge(h,x,z).d<.45)return;
  const key=a+','+b;if(!seen.has(key))seen.set(key,[]);seen.get(key).push([x,z]);c.lamps.push([x,z,4+((Math.round(yaw/tau*16)%16)+16)%16]);}; // (4 to 19: sixteen more ways to turn one, see lampYaw in lund/hus.js)
 for(const t of LUND.things)if(t.kind===0)put(t.x,t.z,t.yaw);
 const along=(line,step,off,turn)=>{let s=0,side=1,next=step*.4;for(let k=2;k<line.length;k+=2){const ax=line[k-2],az=line[k-1],dx=line[k]-ax,dz=line[k+1]-az,l=Math.hypot(dx,dz)||1;
  for(;next<s+l;next+=step){const t=(next-s)/l,nx=dz/l*side,nz=-dx/l*side;put(ax+dx*t+nx*off,az+dz*t+nz*off,Math.atan2(-nx,-nz));side*=turn;}s+=l;}};
 for(const s of LUND.streets)along(s.line,s.w>7?25:29,s.w/2+.7,-1);
 for(const p of LUND.paths)if(p.kind===2)along(p.line,24,Math.max(1.2,p.w/2-.5),-1);else if(p.kind===1&&p.busy>1)along(p.line,30,p.w/2+.5,1);
})();
function block(i,j){
 const key=i+','+j;let b=blockCache.get(key);if(b)return b;const c=lundCells.get(i,j)||{houses:[],trees:[],benches:[],things:[],parked:[],walls:[],lamps:[]},at=cityAt(i,j);
 b={key,i,j,x:i*tile,z:j*tile,type:cityType[at],zone:cityZone[at],look:0,mark:undefined,blds:[],air:[],extra:[],trees:[],lamps:c.lamps,tables:[],stalls:[],benches:c.benches.map(q=>[q.x,q.z,q.yaw]),folk:[],parked:[],statue:null,houses:c.houses,things:c.things,walls:c.walls};
 for(const t of c.trees)b.trees.push([t.x,t.z,t.size,treeSeed(t)]);
 for(const [n,q] of c.parked.entries())b.parked.push({x:q.x,z:q.z,yaw:q.yaw,c:parkedPaint[Math.floor(hash(i*7+n,j,130)*parkedPaint.length)]});
 blockCache.set(key,b);return b;
}
// The number that a tree gets decides what kind it is (treeKind in props.js, where k=seed*61%1): the tall, dark kind where the photo shows green in winter.
function treeSeed(t){
 let s=hash(Math.round(t.x*10),Math.round(t.z*10),9);const big=t.size>.9,from=big?.38:.55,to=big?.68:.7,tall=v=>v>=from&&v<to;
 for(let n=0;n<40&&tall(s*61%1)!==!!t.green;n++)s=(s+.00713)%1;return s;
}
function buildings(i,j){return block(i,j).houses.map(h=>[h.x0,h.z0,h.x1-h.x0,h.z1-h.z0,h.eave,-2,0,'',h.rise,0]);} // (only the hawk still asks, on its way up with its prey)
function heightGrid(i,j){
 const key=i+','+j;let g=houseGrid.get(key);if(g)return g;g=new Float32Array(OPEN*OPEN);const x0=i*tile,z0=j*tile;
 for(const h of block(i,j).houses){const m0=Math.max(0,Math.floor((h.x0-x0)/openStep)),m1=Math.min(OPEN-1,Math.floor((h.x1-x0)/openStep)),n0=Math.max(0,Math.floor((h.z0-z0)/openStep)),n1=Math.min(OPEN-1,Math.floor((h.z1-z0)/openStep));
  for(let n=n0;n<=n1;n++)for(let m=m0;m<=m1;m++){const y=roofHigh(h,x0+(m+.5)*openStep,z0+(n+.5)*openStep);if(y>g[n*OPEN+m])g[n*OPEN+m]=y;}}
 houseGrid.set(key,g);return g;
}
// ---- What the bird, the drops and the camera meet.
{const old=solid;solid=(x,y,z,r=0)=>{
  for(const h of housesAt(x,z)){
   if(y>h.eave+h.rise+r||x<h.x0-r||x>h.x1+r||z<h.z0-r||z>h.z1+r)continue;
   const over=roofHigh(h,x,z);if(over>-1){if(y<=over+r)return true;continue;}
   if(!r)continue;const E=houseEdge(h,x,z);if(E.d<=r&&y<=wallTop(h,E.x,E.z,E.nx,E.nz)+r)return true;
  }
  return old(x,y,z,r);};}
