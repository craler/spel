'use strict';
// The plan of the city: which district every block belongs to, where the two rivers run and which streets have a bridge. It is worked out once when the page opens,
// from the same numbers every time, and repeats after 64 blocks. city.js then builds each block after it, and gl.js sends it to the shader that draws the ground.
// Every 42 m tile is one block with half a street round it. The streets lie on the tile lines, and every line has one lane of traffic: even lines one way, odd ones the other.
const CITY=64,cityAt=(i,j)=>(i&63)+(j&63)*CITY;
// What stands on a block: 0 houses (which ones depends on the district), 1 park, 2 square, 3 canal, 4 river.
const cityType=new Uint8Array(CITY*CITY),cityZone=new Uint8Array(CITY*CITY);
function blockType(i,j){return cityType[cityAt(i,j)];}
// ---- The districts. Each has houses, colours, streets and things of its own (city.js, houses.js, places.js). Where they lie is worked out further down, when the water is there.
const ZONE={inner:0,old:1,high:2,slabs:3,villas:4,port:5,green:6},zoneNames=['Innerstaden','Gamla stan','City','Miljonprogrammet','Villastaden','Hamnen','Storparken'];
function zoneOf(i,j){return cityZone[cityAt(i,j)];}
// Which kind of block it is within its own: parks 0 as always, 1 a football pitch, 2 a pond, 3 a playground, 4 a grove; squares 1 market day;
// the harbour 1 by the quay with the water to the south, 2 with the water to the north, 0 the row behind.
const cityLook=new Uint8Array(CITY*CITY);
const cityNear=new Float32Array(CITY*CITY); // how near the middle of a town it is: 1 there, 0 twelve blocks away and further
const landmarkOf=new Map(); // blocks with something that is seen from far away, as places in the table: which district's
// ---- The rivers. Each runs from west to east through one row of blocks and changes row now and then; here and there it widens into a lake three rows deep.
// Not every street that comes to the river gets a bridge: streets in pairs end at the quay instead, and what drives up one of them turns along the quay and comes back
// down the other (laneRoute below). riverLinks says for each river block where the water goes on: to the west 1, east 2, north 4, south 8, and over the corners
// north-west 16, north-east 32, south-west 64, south-east 128 (only where a lake covers a whole crossing).
const lowCrest=2.25; // how high the road of the small bridges rises (m)
const riverLinks=new Uint8Array(CITY*CITY),bridges=[],bridgeWest=new Int16Array(CITY*CITY).fill(-1),bridgeNorth=new Int16Array(CITY*CITY).fill(-1),riverWays=[];
// For each street that has gaps: its other half and the stretches where it is gone, counted in tile lines. streetGaps[0]: the ones that run north, [1]: those that run east.
const streetGaps=[new Map(),new Map()],bridgeLine=new Uint8Array(CITY),pairOf=new Int8Array(CITY);
{
 const sizes=[3,3,3,3,5,3,5,3,3,5,3,3,3,5,3,3,5,3];let at=0; // from one bridge to the next: 126 or 210 m
 for(const n of sizes){bridgeLine[at]=1;for(let k=1;k<n;k+=2){pairOf[at+k]=1;pairOf[at+k+1]=-1;}at+=n;}
 const sets=[{from:4,sway:3.2,turns:2,lag:.35,lakes:[[6,12],[39,45]]},{from:37,sway:4.4,turns:3,lag:2.1,lakes:[[17,25],[50,56]]}];
 for(const [n,s] of sets.entries()){
  const aim=i=>s.from+s.sway*(Math.sin(i/CITY*tau*s.turns+s.lag)-Math.sin(s.lag))*.7+1.2*Math.sin(i/CITY*tau*5)+.001;
  const inLake=i=>s.lakes.some(([a,b])=>i>=a&&i<b),way=[];let row=s.from,last=0;
  const wet=(i,j)=>{cityType[cityAt(i,j)]=4;},link=(i,j,bit)=>{riverLinks[cityAt(i,j)]|=bit;};
  for(let i=0;i<CITY;i++){
   wet(i,row);way.push([i,row]);link(i,row,1);
   const want=i>CITY-13?s.from:Math.round(aim(i+2)),free=pairOf[i]!==1&&!inLake(i)&&!inLake(i-1)&&!inLake(i+1)&&(i&31)!==5,d=Math.sign(want-row);
   if(free&&d&&d!==-last){link(i,row,d>0?8:4);row+=d;wet(i,row);link(i,row,d>0?4:8);way.push([i,row]);last=d;
    bridges.push({east:true,line:(d>0?row:row+1)&63,col:i,n:1});bridgeNorth[cityAt(i,d>0?row:row+1)]=bridges.length-1;}
   else last=0;
   link(i,row,2);
  }
  if(row!==s.from)console.warn('the river does not meet itself');
  riverWays.push(way);
  const rowAt=line=>way.filter(w=>w[0]===((line-1)&63)).at(-1)[1]; // the row where the river crosses a line
  for(const [a,b] of s.lakes){ // the river comes in and goes out through its northern row
   const r=rowAt(a+1),deep=3;s.rows??=[];
   if(s.rows.some(q=>q!==r&&Math.abs(q-r)<3))continue;
   s.rows.push(r);
   for(let i=a;i<b;i++)for(let j=r;j<r+deep;j++){wet(i,j);
    if(j>r)link(i,j,4);if(j<r+deep-1)link(i,j,8);if(i>a)link(i,j,1);if(i<b-1)link(i,j,2);
    if(i>a&&j>r)link(i,j,16);if(i<b-1&&j>r)link(i,j,32);if(i>a&&j<r+deep-1)link(i,j,64);if(i<b-1&&j<r+deep-1)link(i,j,128);}
   for(const [line,mate] of [[r+1,1],[r+2,-1]]){const g=streetGaps[1].get(line&63)||{mate,gaps:[]};g.gaps.push([a,b]);streetGaps[1].set(line&63,g);}
   (s.wide??=[]).push([a,b,r]);
  }
  for(let line=0;line<CITY;line++){
   const lake=(s.wide||[]).find(([a,b])=>line>a&&line<b),r=rowAt(line),deep=lake?3:1;
   if(bridgeLine[line]){bridges.push({east:false,line,row:r&63,n:deep});for(let k=0;k<deep;k++)bridgeWest[cityAt(line,r+k)]=bridges.length-1;}
   else{const g=streetGaps[0].get(line)||{mate:pairOf[line],gaps:[]};g.gaps.push([r,r+deep]);streetGaps[0].set(line,g);}
  }
 }
 for(const m of streetGaps)for(const g of m.values())g.gaps.sort((a,b)=>a[0]-b[0]);
 for(const [n,b] of bridges.entries()){b.long=(b.n-1)*42+26;b.crest=b.n>1?6.4:lowCrest;b.kind=b.n>1?2+n%2:hash(n,5,705)<.55?0:1;b.seed=hash(n,6,705);} // 0 stone, 1 a steel bow, 2 hung from towers by straight stays, 3 by a chain
}
// ---- How the towns lie. Four of them have grown together, each round a crossing of the river: two with towers of glass in the middle and the old town beside them at the
// water, two with the old town in the middle. Round that the inner city, then estates and parks, and small houses furthest out. The harbours keep to the quays, a good way
// from the middle, and those who live behind them live in slabs or tenements. A district is a ragged patch of some seven by seven blocks.
const townAt=[[1,9,ZONE.high],[33,2,ZONE.old],[16,42,ZONE.high],[44,34,ZONE.old]];
const harbours=[{n:0,from:14,to:22,north:true,south:true},{n:0,from:39,to:46,south:true},{n:1,from:28,to:36,north:true,south:true},{n:1,from:50,to:57,south:true}];
{
 const G=9,step=CITY/G,round=v=>v-CITY*Math.round(v/CITY),centres=[],kinds=new Array(G*G).fill(-1),far=(a,b)=>Math.hypot(round(a[0]-b[0]),round(a[1]-b[1]));
 for(let g=0;g<G*G;g++)centres.push([(g%G+.5+.62*(hash(g,1,701)-.5))*step,(Math.floor(g/G)+.5+.62*(hash(g,2,701)-.5))*step]);
 const near=(i,j)=>centres.reduce((b,c,g)=>{const d=round(c[0]-i)**2+round(c[1]-j)**2;return d<b[0]?[d,g]:b;},[1e9,0])[1];
 for(const c of townAt)centres[near(c[0],c[1])]=[c[0],c[1]];
 const wetRows=(n,i)=>{const rows=riverWays[n].filter(w=>w[0]===(i&63)).map(w=>w[1]);let a=Math.min(...rows),b=Math.max(...rows);while(cityType[cityAt(i,a-1)]===4)a--;while(cityType[cityAt(i,b+1)]===4)b++;return [a,b];};
 const toWater=c=>Math.min(...[0,1].map(n=>Math.min(...wetRows(n,Math.round(c[0])).map(r=>Math.abs(round(r-c[1]))))));
 const toHarbour=c=>Math.min(...harbours.map(h=>far(c,[clamp(c[0],h.from,h.to-1),wetRows(h.n,Math.round(clamp(c[0],h.from,h.to-1)))[0]])));
 const town=centres.map(c=>townAt.reduce((b,t,n)=>{const d=far(c,t);return d<b[0]?[d,n]:b;},[1e9,0])); // [how far to the nearest town, which one]
 // The first minutes: the inner city where the bird starts, the towers of the centre straight ahead behind the river, the old town to the left and small houses to the right.
 for(const [i,j,z] of [[0,0,ZONE.inner],[1,9,ZONE.high],[-7,5,ZONE.old],[8,-2,ZONE.villas],[8,9,ZONE.inner],[-8,-4,ZONE.slabs],[0,-8,ZONE.green]])kinds[near(i,j)]=z;
 for(const [n,t] of townAt.entries()){ // the middle and what lies round it
  const ring=centres.map((c,g)=>g).filter(g=>town[g][1]===n&&town[g][0]<9.8).sort((a,b)=>toWater(centres[a])-toWater(centres[b]));kinds[near(t[0],t[1])]=t[2];
  const free=()=>ring.filter(g=>kinds[g]<0),old=t[2]===ZONE.old;if(!old&&!ring.some(g=>kinds[g]===ZONE.old)&&free().length)kinds[free()[0]]=ZONE.old;
  if(old&&free().length>4)kinds[free()[0]]=ZONE.old;
  if(free().length)kinds[free().at(-1)]=ZONE.high;for(const g of free())kinds[g]=ZONE.inner;
 }
 for(let g=0;g<G*G;g++){if(kinds[g]>=0)continue; // further out: one that not too many of its neighbours are
  const x=g%G,y=Math.floor(g/G),beside=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)beside.push(kinds[(x+a+G)%G+(y+b+G)%G*G]);
  const d=town[g][0],share=toHarbour(centres[g])<7?[.6,0,0,1,0,0,0]:d<14.5?[.85,0,0,.7,.35,0,.6]:[.12,0,0,.52,1,0,.66];
  let best=0,most=-1;for(let z=0;z<7;z++){const v=share[z]*(.6+.8*hash(g,z,702))*.55**beside.filter(k=>k===z).length;if(v>most){most=v;best=z;}}
  kinds[g]=best;
 }
 const parks=[[0,0,2,3,4],[0,4],[0,2,4],[1,1,3,0,4],[1,3,4],[0],[0,1,2,2,3,4]],pickOf=(l,h)=>l[Math.floor(h*l.length)]; // which parks a district has: no football between the towers
 for(let j=0;j<CITY;j++)for(let i=0;i<CITY;i++){
  const at=cityAt(i,j),wx=i+1.5*(hash(i>>1,j>>1,703)-.5),wz=j+1.5*(hash(i>>1,j>>1,704)-.5),z=kinds[near(wx,wz)],h=hash(i,j,41);
  cityZone[at]=z;cityNear[at]=clamp(1-Math.min(...townAt.map(t=>far([i,j],t)))/12,0,1);if(cityType[at]===4)continue;
  const park=[.1,.05,.05,.1,.05,0,.66][z],square=[.15,.2,.2,.04,0,0,.04][z],k=hash(i,j,706),t=h<park?1:h<park+square?2:0;
  cityLook[at]=t===1?pickOf(parks[z],k):t===2&&k<[.42,.5,.15,.5,0,0,0][z]?1:0;
  cityType[at]=(i&31)===5&&Math.abs(round(j-(i<32?9:3)))<9?3:t; // a canal goes through the middle of two of the towns
 }
 const seen=townAt.map(()=>false);
 for(const g of centres.map((c,g)=>g).sort((a,b)=>town[a][0]-town[b][0])){ // what stands in the middle of a district. One television tower where there are towers, and one big wheel, to a town
  const i=Math.round(centres[g][0])&63,j=Math.round(centres[g][1])&63,at=cityAt(i,j),z=kinds[g],[d,n]=town[g];if(cityType[at]>2)continue;
  if(z===ZONE.high&&d>1||z===ZONE.green&&seen[n])continue;if(z===ZONE.green)seen[n]=true;
  landmarkOf.set(at,z);cityZone[at]=z;cityType[at]=z===ZONE.green?1:0;cityLook[at]=0;
 }
 for(const h of harbours)for(let i=h.from;i<h.to;i++){ // the harbours: a row along the quay, with a crane and a ship wherever there is no bridge on either side, and a row behind it
  const [a,b]=wetRows(h.n,i);
  for(const [on,row,way] of [[h.north,a,-1],[h.south,b,1]])if(on)for(const k of [1,2]){const at=cityAt(i,row+way*k);if(cityType[at]>2)continue;
   cityType[at]=0;cityZone[at]=ZONE.port;cityLook[at]=k>1?0:way<0?1:2;landmarkOf.delete(at);if(k===1&&!bridgeLine[i&63]&&!bridgeLine[(i+1)&63]&&landmarkOf.get(cityAt(i-1,row+way))!==ZONE.port)landmarkOf.set(at,ZONE.port);}
 }
}
const setType=(i,j,t,z)=>{cityType[cityAt(i,j)]=t;cityLook[cityAt(i,j)]=0;if(z!==undefined)cityZone[cityAt(i,j)]=z;landmarkOf.delete(cityAt(i,j));};
// The first thing the player sees: a park on the left, a square ahead on the right.
setType(0,0,0,0);setType(-1,0,1,0);setType(0,1,2,0);setType(-1,1,0,0);setType(0,-1,0,0);setType(-1,-1,0,0);
// ---- The ground is not at 0 everywhere: the water in the canals and the river lies a storey down, and a bridge goes over it in a bow.
const WATER=-3.2,DECK=.75,headRoom=.6; // how thick the road of a bridge is, and how much of the ball that is the bird counts against its underside: there it is only the back that can strike
// How high the road of a bridge is, u metres out on it.
const deckRise=(b,u)=>b.crest*.5*(1-Math.cos(clamp(u/b.long,0,1)*tau));
let overBridge=null,overAt=0; // the bridge that the last call of deckAt() found, and how far out on it
function deckAt(x,z){ // the height of the road of the bridge at x,z, or null where there is none
 const i=Math.floor(x/42),j=Math.floor(z/42);overBridge=null;if(blockType(i,j)!==4)return null;
 const qx=x-i*42,qz=z-j*42,link=riverLinks[cityAt(i,j)];let n=-1,b;
 if(qx<8||qx>34){const e=qx>34?1:0;n=bridgeWest[cityAt(i+e,j)];if(n>=0){b=bridges[n];const u=((j-b.row)&63)*42+qz-8;if(u>=0&&u<=b.long){overBridge=b;overAt=u;return deckRise(b,u);}}}
 if(qz<8||qz>34){const e=qz>34?1:0;n=bridgeNorth[cityAt(i,j+e)];if(n>=0&&qx>=8&&qx<=34){overBridge=b=bridges[n];overAt=qx-8;return deckRise(b,qx-8);}}
 return null;
}
// Whether there is water down there (also under a bridge).
function overWater(x,z){
 const i=Math.floor(x/42),j=Math.floor(z/42),t=blockType(i,j);if(t<3)return false;
 const qx=x-i*42,qz=z-j*42;if(t===3)return qx>16.5&&qx<25.5&&qz>8&&qz<34;
 const a=qx<8?0:qx>34?2:1,c=qz<8?0:qz>34?2:1;if(a===1&&c===1)return true;
 return (riverLinks[cityAt(i,j)]&(c===1?a?2:1:a===1?c?8:4:c?a?128:64:a?32:16))!==0;
}
// What is under something at the height y: a street, the road of a bridge or the water.
function groundAt(x,z,y=1e9){
 if(blockType(Math.floor(x/42),Math.floor(z/42))<3||!overWater(x,z))return 0;
 const d=deckAt(x,z);return d!==null&&y>d-DECK*.6?d:WATER;
}
// ---- Where traffic goes on a street that ends at a quay. lane: which line, along: how far along it. Gives back the closed round it is part of: up the even line, over
// along the quay, back down the odd one and over again. null for a street that goes on all the way.
function laneRoute(east,lane,along){
 const g=streetGaps[+east].get(lane&63);if(!g)return null;
 const k=Math.floor(along/42/CITY),out=[];
 for(let q=k-1;q<=k+1;q++)for(const [n,gap] of g.gaps.entries()){ // the free stretch after each gap
  const next=n+1<g.gaps.length?g.gaps[n+1][0]:g.gaps[0][0]+CITY;out.push([(q*CITY+gap[1])*42,(q*CITY+next)*42]);}
 const mate=lane+g.mate;return {up:lane%2===0?lane:mate,down:lane%2===0?mate:lane,free:out};
}
// Whether the stretch of street from tile line n to n+1 is dry land all the way (tanks do not trust bridges).
function firmStreet(east,line,n){
 const [i,j]=east?[n,line]:[line,n],bit=east?4:1;return !(blockType(i,j)===4&&riverLinks[cityAt(i,j)]&bit);
}
