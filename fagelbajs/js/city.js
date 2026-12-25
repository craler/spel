'use strict';
// City layout. Every 42 m tile is one block: roads on the tile lines, a sidewalk ring, then the block itself.
// Block types: 0 houses, 1 park, 2 square. The type table repeats every 64 blocks and is also sent to the ground shader.
const CITY=64, cityType=new Uint8Array(CITY*CITY);
for(let j=0;j<CITY;j++)for(let i=0;i<CITY;i++){const h=hash(i,j,41);cityType[i+j*CITY]=(i&31)===5?3:h<.13?1:h<.27?2:0;} // one column of blocks in thirty-two is a canal street
const setType=(i,j,t)=>{cityType[(i&63)+(j&63)*CITY]=t;};
// The first thing the player sees: a park on the left, a square ahead on the right.
setType(0,0,0);setType(-1,0,1);setType(0,1,2);setType(-1,1,0);setType(0,-1,0);setType(-1,-1,0);
function blockType(i,j){return cityType[(i&63)+(j&63)*CITY];}
const wallPaint=['#a8483a','#c58a4e','#e2d2b0','#d4b07a','#9aa3a0','#c9c2b4','#8a4636','#b4c2ac','#d09a74','#ebe3d2','#7d8790','#c46a4a'];
const parkedPaint=['#2b3038','#c9ccd1','#7c2420','#27507a','#e9e6df','#5f7a4c','#8a8f96','#b98a2e'];
const parasolPaint=['#d4443c','#e8b23a','#2f7fa8','#3f9a6f','#e8e4da'];
const blockCache=new Map();
function block(i,j){
 const key=i+','+j;let b=blockCache.get(key);if(b)return b;
 const x=i*tile,z=j*tile,type=blockType(i,j),R=n=>hash(i,j,n);
 b={key,i,j,x,z,type,blds:[],trees:[],lamps:[],tables:[],stalls:[],benches:[],folk:[],parked:[],statue:null,chili:null};
 // Heights follow whole 3.1 m storeys so the window rows line up with the roof.
 const storeys=(n,lo,hi)=>3.1*(lo+Math.floor(R(n)*(hi-lo+1)))+.8;
 const add=(a,c,w,d,h,n)=>b.blds.push([x+a,z+c,w,d,h,Math.floor(R(n)*wallPaint.length),R(n+1)]);
 if(type===0){
  const v=Math.floor(R(5)*6);
  if(v===0){add(10,10,11,10,storeys(3,1,8),30);add(24,22,9,12,storeys(6,2,12),32);
   b.trees.push([x+28,z+14,1+R(9)*.4,R(10)],[x+14,z+28,1.1+R(11)*.4,R(12)]);}
  else if(v===1){add(9,9,24,8,storeys(3,2,7),30);add(9,25,24,8,storeys(6,2,9),32);}
  else if(v===2){add(11,11,20,20,storeys(3,5,12),30);}
  else if(v===4){add(9,9,24,24,storeys(3,1,2),30);add(15,15,12,12,storeys(6,7,12),32);} // a tower on a podium
  else if(v===5){add(9,9,15,24,storeys(3,3,6),30);add(26,13,7,16,storeys(6,6,11),32);}
  else{add(9,9,10,10,storeys(3,1,6),30);add(23,9,10,10,storeys(6,2,9),32);add(9,23,10,10,storeys(7,2,10),34);add(23,23,10,10,storeys(8,1,5),36);}
  // A rare treat: over a few roofs a chili floats (see eatChili in game.js). It hangs above whatever roof is under it.
  if(R(210)<.055){const q=b.blds[Math.floor(R(211)*b.blds.length)],cx=q[0]+q[2]/2,cz=q[1]+q[3]/2;
   const roof=Math.max(...b.blds.filter(o=>cx>=o[0]&&cx<=o[0]+o[2]&&cz>=o[1]&&cz<=o[1]+o[3]).map(o=>o[4]));b.chili=[cx,roof+4.6,cz];}
  if(R(13)<.55)for(let n=0;n<4;n++){ // street trees along two sides
   b.trees.push([x+11+n*6.8,z+5.9,.62+R(14+n)*.2,R(18+n)],[x+5.9,z+11+n*6.8,.62+R(22+n)*.2,R(26+n)]);}
 }else if(type===1){
  for(let n=0;n<13;n++){const a=n*tau/13+R(50+n)*.3,r=10.5+R(70+n)*3.2;
   b.trees.push([x+21+Math.cos(a)*r,z+21+Math.sin(a)*r,1+R(90+n)*.8,R(110+n)]);}
  for(let n=0;n<4;n++){const a=n*tau/4+.6;b.benches.push([x+21+Math.cos(a)*7.4,z+21+Math.sin(a)*7.4,a+Math.PI/2]);}
  // Picnics on the lawn.
  for(let n=0;n<3;n++){const a=n*tau/3+R(40)*tau,fx=21+Math.cos(a)*3.8,fz=21+Math.sin(a)*3.8;
   b.folk.push({x:x+fx+1.2,z:z+fz+.5,c:colors[n+1],base:15,label:'PICKNICK',shout:'MIN MACKA!'});}
 }else if(type===3){
  // Amsterdam-style: a row of narrow gabled houses on each side, a tree-lined quay, and the water in between.
  b.gables=[];
  for(let n=0;n<5;n++)for(const [side,a] of [[0,9],[1,27.5]]){
   const h=storeys(170+n*2+side,3,5),paint=Math.floor(R(180+n*2+side)*wallPaint.length);
   b.blds.push([x+a,z+8.5+n*5,5.5,5,h,paint,R(190+n*2+side)]);b.gables.push([x+a+2.75,z+11+n*5,h,R(200+n*2+side)]);
  }
  for(let n=0;n<4;n++)b.trees.push([x+15.4,z+11.5+n*6.4,.5+R(210+n)*.12,R(214+n)],[x+26.6,z+14+n*6.4,.5+R(218+n)*.12,R(222+n)]);
 }else if(type===2){
  b.statue=[x+21,z+21];b.blds.push([x+20.1,z+20.1,1.8,1.8,5.6,-1,0]); // the plinth is solid, drawn as a statue
  const spots=[[12,12],[30,12],[12,30],[30,30],[21,10.5],[21,31.5]];
  for(const [n,[sx,sz]] of spots.entries()){
   if(n<4){b.tables.push([x+sx,z+sz,Math.floor(R(60+n)*parasolPaint.length)]);
    b.folk.push({x:x+sx+1.15,z:z+sz+.3,c:colors[(n+2)%colors.length],base:15,label:'FIKAPAUS',shout:'MIN LATTE!'},{x:x+sx-1.1,z:z+sz-.4,c:colors[(n+5)%colors.length],base:15,label:'FIKAPAUS',shout:'MIN BULLE!'});}
   else{b.stalls.push([x+sx,z+sz,Math.floor(R(66+n)*parasolPaint.length)]);}
  }
  if(R(61)<.5||(i===0&&j===1)){ // a wedding party in front of the statue
   b.folk.push({x:x+20.3,z:z+16.2,c:'#f4f1ea',base:60,label:'BRÖLLOPSKAOS',shout:'MIN KLÄNNING!',bride:true},{x:x+21.6,z:z+16.2,c:'#1d2026',base:60,label:'BRÖLLOPSKAOS',shout:'MIN KOSTYM!'});
   for(let n=0;n<5;n++)b.folk.push({x:x+18.4+n*1.3,z:z+13.6-.5*(n%2),c:colors[(n*3)%colors.length],base:15,label:'BRÖLLOPSGÄST'});
  }
 }
 for(const [lx,lz] of [[5.5,5.5],[36.5,5.5],[5.5,36.5],[36.5,36.5]])b.lamps.push([x+lx,z+lz]);
 // Cars parked along two kerbs, facing the way the lane beside them runs.
 for(let n=0;n<4;n++){
  if(R(120+n)<.2)b.parked.push({x:x+12.5+n*5.6,z:z+3.9,yaw:j%2===0?Math.PI/2:-Math.PI/2,c:parkedPaint[Math.floor(R(130+n)*parkedPaint.length)]});
  if(R(140+n)<.2)b.parked.push({x:x+3.9,z:z+12.5+n*5.6,yaw:i%2===0?0:Math.PI,c:parkedPaint[Math.floor(R(150+n)*parkedPaint.length)]});
 }
 if(blockCache.size>=600)blockCache.delete(blockCache.keys().next().value);
 blockCache.set(key,b);return b;
}
function buildings(i,j){return block(i,j).blds;}
// How much of the sky each place in a block sees, from 0 to 1 (as 0 to 255): what makes a narrow street dim and a square bright.
// Sixteen by sixteen spots, each at four heights above the street (openAt), four numbers a spot. From every spot we look twelve ways and
// find how high up the houses reach; the lower the skyline, the more sky. Where a house stands there is no street to light, so the numbers
// there continue those just outside its walls, except the last one, which is what its roof sees. gl.js puts them in a texture.
const OPEN=16,openAt=[.2,6,14,28],openStep=tile/OPEN,houseGrid=new Map();
function heightGrid(i,j){ // the height of the house at every spot of a block, 0 where there is none
 const key=i+','+j;let g=houseGrid.get(key);if(g)return g;
 g=new Float32Array(OPEN*OPEN);const x0=i*tile,z0=j*tile;
 for(const [a,b,w,d,h] of block(i,j).blds)for(let n=0;n<OPEN;n++){const z=z0+(n+.5)*openStep;if(z<b||z>b+d)continue;
  for(let m=0;m<OPEN;m++){const x=x0+(m+.5)*openStep;if(x>=a&&x<=a+w)g[n*OPEN+m]=Math.max(g[n*OPEN+m],h);}}
 if(houseGrid.size>900)houseGrid.clear();
 houseGrid.set(key,g);return g;
}
const openRays=[];for(let a=0;a<12;a++)for(let k=0;k<8;k++){ // steps outwards in twelve directions, longer and longer
 const r=2.4*1.42**k,t=(a+.5)*tau/12,dx=Math.round(Math.cos(t)*r/openStep),dz=Math.round(Math.sin(t)*r/openStep);openRays.push(dx+dz*OPEN*3,Math.hypot(dx,dz)*openStep);}
function openSky(i,j){
 const W=OPEN*3,win=new Float32Array(W*W),out=new Uint8Array(OPEN*OPEN*4),sum=new Float32Array(4),t=new Float32Array(4),own=heightGrid(i,j); // the block and its neighbours
 for(let bj=0;bj<3;bj++)for(let bi=0;bi<3;bi++){const g=heightGrid(i+bi-1,j+bj-1);for(let n=0;n<OPEN;n++)win.set(g.subarray(n*OPEN,n*OPEN+OPEN),(bj*OPEN+n)*W+bi*OPEN);}
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  const at=(n+OPEN)*W+m+OPEN,o=(n*OPEN+m)*4,here=own[n*OPEN+m];sum.fill(0);
  const l0=openAt[0],l1=openAt[1],l2=openAt[2],l3=Math.max(openAt[3],here+.2),lr=here?here+.2:l3; // (on a roof the last height is the roof's own)
  for(let a=0,q=0;a<12;a++){let t0=0,t1=0,t2=0,t3=0;
   for(let k=0;k<8;k++,q+=2){const h=win[at+openRays[q]];if(!h)continue;const r=openRays[q+1];
    if((h-l0)/r>t0)t0=(h-l0)/r;if((h-l1)/r>t1)t1=(h-l1)/r;if((h-l2)/r>t2)t2=(h-l2)/r;if((h-lr)/r>t3)t3=(h-lr)/r;}
   sum[0]+=1/(1+t0*t0);sum[1]+=1/(1+t1*t1);sum[2]+=1/(1+t2*t2);sum[3]+=1/(1+t3*t3);}
  for(let c=0;c<4;c++)out[o+c]=Math.round(255*sum[c]/12);
 }
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){ // inside the walls: the mean of what is just outside them
  const here=own[n*OPEN+m];if(!here)continue;const o=(n*OPEN+m)*4;
  for(let c=0;c<3;c++){if(openAt[c]>here)continue;let s=0,k=0;
   for(let r=1;r<4&&!k;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const x=m+a,z=n+b;if(x<0||z<0||x>=OPEN||z>=OPEN||own[z*OPEN+x])continue;s+=out[(z*OPEN+x)*4+c];k++;}
   out[o+c]=k?s/k:120;}
 }
 for(const [x,z,size] of block(i,j).trees){ // under a tree there is less of it
  const cx=(x-i*tile)/openStep-.5,cz=(z-j*tile)/openStep-.5,R=2.6*size/openStep;
  for(let n=Math.max(0,Math.ceil(cz-R));n<=Math.min(OPEN-1,cz+R);n++)for(let m=Math.max(0,Math.ceil(cx-R));m<=Math.min(OPEN-1,cx+R);m++){
   const far=Math.hypot(m-cx,n-cz)/R;if(far<1)out[(n*OPEN+m)*4]*=1-.45*(1-far*far);}
 }
 return out;
}
// What the shade gets back from the sunlit houses across the street, for the same places and the same rays as openSky(). Low sun: the street lies in shade, but
// the walls that face the sun glow, and that warm light is what makes the difference between a dead shadow and a living one. Four numbers a spot, 0 to 255:
// how much of what the pavement sees above it is sunlit wall (times how squarely the sun meets it), the same for a wall that faces away from the sun east or
// west and for one that does north or south, and how much of the ground round about lies in the sun. sun: the direction to it. shadeFloor: up to what height the
// houses keep the sun from each spot of a block.
const shadeGrids=new Map();let shadeSun=null;
function shadeFloor(i,j,sun){
 if(shadeSun!==sun){shadeGrids.clear();shadeSun=sun;}
 const key=i+','+j;let g=shadeGrids.get(key);if(g)return g;g=new Float32Array(OPEN*OPEN);
 const flat=Math.hypot(sun[0],sun[2]),drop=sun[1]/flat,step=3.6,near=[];
 for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)near.push(heightGrid(i+a,j+b));
 for(let k=1;k<=11;k++){const dx=Math.round(sun[0]/flat*step*k/openStep),dz=Math.round(sun[2]/flat*step*k/openStep),less=drop*step*k;
  for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){const x=m+dx+OPEN,z=n+dz+OPEN,h=near[(x>>4)+(z>>4)*3][(z&15)*OPEN+(x&15)]-less;if(h>g[n*OPEN+m])g[n*OPEN+m]=h;}}
 if(shadeGrids.size>900)shadeGrids.clear();
 shadeGrids.set(key,g);return g;
}
function sunBounce(i,j,sun){
 const W=OPEN*3,high=new Float32Array(W*W),floor=new Float32Array(W*W),out=new Uint8Array(OPEN*OPEN*4),own=heightGrid(i,j),eye=1.6;
 const ways=[];for(let a=0;a<12;a++){const t=(a+.5)*tau/12,dx=Math.cos(t),dz=Math.sin(t),ax=Math.abs(dx),az=Math.abs(dz); // for each way we look: how squarely the sun meets the walls seen there
  ways.push((ax*Math.max(0,-Math.sign(dx)*sun[0])+az*Math.max(0,-Math.sign(dz)*sun[2]))/(ax+az),Math.max(0,-dx*Math.sign(sun[0])),Math.max(0,-dz*Math.sign(sun[2])));}
 for(let bj=0;bj<3;bj++)for(let bi=0;bi<3;bi++){const g=heightGrid(i+bi-1,j+bj-1),f=shadeFloor(i+bi-1,j+bj-1,sun);
  for(let n=0;n<OPEN;n++){const at=(bj*OPEN+n)*W+bi*OPEN;high.set(g.subarray(n*OPEN,n*OPEN+OPEN),at);floor.set(f.subarray(n*OPEN,n*OPEN+OPEN),at);}}
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  if(own[n*OPEN+m])continue;const at=(n+OPEN)*W+m+OPEN,o=(n*OPEN+m)*4;let up=0,wx=0,wz=0,lit=floor[at]<.5?2:0,all=2;
  for(let a=0,q=0;a<12;a++){
   const facing=ways[a*3];let best=0,lo=0,last=at;
   for(let k=0;k<8;k++,q+=2){const c=at+openRays[q],h=high[c],r=openRays[q+1];
    if(!h){if(!best){const w=1/(k+1);all+=w;if(floor[c]<.5)lit+=w;}last=c;continue;}
    if((h-eye)/r>best){best=(h-eye)/r;lo=Math.min(best,Math.max(0,floor[last]-eye)/r);}}
   if(!best||!facing)continue;
   up+=facing*(1/(1+lo*lo)-1/(1+best*best));const side=facing*(best/Math.hypot(1,best)-lo/Math.hypot(1,lo));wx+=side*ways[a*3+1];wz+=side*ways[a*3+2];
  }
  out[o]=Math.min(255,255*2.5*up/12);out[o+1]=Math.min(255,255*1.6*wx/3.86);out[o+2]=Math.min(255,255*1.6*wz/3.86);out[o+3]=255*lit/all;
 }
 return fillIn(out,own,4);
}
// Inside the walls there is no street to light: the numbers there continue those just outside, so that nothing leaks through a wall when they are blended.
function fillIn(out,own,channels){
 const s=[0,0,0,0];
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  if(!own[n*OPEN+m])continue;const o=(n*OPEN+m)*4;s.fill(0);
  for(let r=1,k=0;r<4&&!k;r++){
   for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const x=m+a,z=n+b;if(x<0||z<0||x>=OPEN||z>=OPEN||own[z*OPEN+x])continue;k++;for(let c=0;c<channels;c++)s[c]+=out[(z*OPEN+x)*4+c];}
   if(k)for(let c=0;c<channels;c++)out[o+c]=s[c]/k;}
 }
 return out;
}
// The canal runs down the middle of its blocks, a storey below street level. The cross streets pass over it as bridges.
const WATER=-2.6;
function inCanal(x,z){
 const i=Math.floor(x/tile);if(blockType(i,Math.floor(z/tile))!==3)return false;
 const qx=x-i*tile,qz=wrap(z,tile);return qx>16.5&&qx<25.5&&qz>8&&qz<34;
}
function solid(x,y,z,r=0){
 if(y<=r+(y<1.5&&inCanal(x,z)?WATER:0))return true;
 return buildings(Math.floor(x/tile),Math.floor(z/tile)).some(([a,b,w,d,h])=>
 x>=a-r&&x<=a+w+r&&z>=b-r&&z<=b+d+r&&y<=h+r);
}
