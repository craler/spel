'use strict';
// The tanks that roll in at five stars: their shape, and everything that is drawn about them. What they do is in updateTanks() in world.js.
// As large as the rules say (tankContact()): 7 m long, 3.8 m wide and 2.7 m high; only what is as thin as a pole reaches outside that. The nose points towards +z.
// Hull and turret are a mesh each, in two versions: close by (Snygg only), and a plain one for all the rest and for the shadows. None of them is made at the start:
// forgeTanks() makes them a piece at a time from four stars on.
// The finish of a corner, and what its two measures are: 0 armour plate (how far out towards the edges, -1 to 1), 1 round and painted, 2 track (which link, and what of it), 3 wheel
// (where on the disc), 4 rubber, 5 bare steel, 6 glass, 7 louvres (how far along), 8 fan (where on the disc), 9 canvas (how pale), 10 white paint, 11 other paint (which, see FLAT in shaders.js), 12 the dark inside.
// Its part, for gear() in shaders.js: 1 barrel, 2 the shield round it, 3 the commander's hatch, 4 the loader's, 5 the driver's, 6 an aerial, 7 a plain track, 8 a link, 9 a wheel.
const GUN=[2.1,1.15],MUZZLE=5.24,HATCH=[[.62,-.42],[-.6,-.3],[.52,1.78]]; // the axle of the gun [y,z], where the barrel ends, and the hatches [x,z] (gear() in shaders.js knows them too)
class Forge extends Mesh{
 constructor(){super();this.d=new Float32Array(STRIDE*6000);this.k=0;}
 v(p,n,c,w=0,part=0,fin=0){
  if(this.k+STRIDE>this.d.length){const g=new Float32Array(this.d.length*2);g.set(this.d);this.d=g;}
  const d=this.d,k=this.k;d[k]=p[0];d[k+1]=p[1];d[k+2]=p[2];d[k+3]=n[0];d[k+4]=n[1];d[k+5]=n[2];d[k+6]=c[0];d[k+7]=c[1];d[k+8]=c[2];d[k+9]=w;d[k+10]=part;d[k+11]=fin;this.k=k+STRIDE;
 }
 // A flat piece through four corners (or three, with the last one twice) that faces away from the point `from`. ao: how much light gets to it, or to each corner; for canvas and coloured paint, which it is.
 plate(a,b,c,d,from,fin=0,part=0,ao=1){
  const ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],vx=d[0]-b[0],vy=d[1]-b[1],vz=d[2]-b[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1;
  if(x*(a[0]+c[0]-2*from[0])+y*(a[1]+c[1]-2*from[1])+z*(a[2]+c[2]-2*from[2])<0)l=-l;
  const n=[x/l,y/l,z/l],P=[a,b,c,d];for(let k=0;k<(c===d?3:6);k++){const i=k<3?k:[0,2,3][k-3];this.v(P[i],n,fin===9||fin===11?[ao,0,1]:[i===0||i===3?-1:1,i<2?-1:1,ao[i]??ao],0,part,fin);}
  return this;
 }
 // A flat piece with any number of corners, as a fan from its middle. disc: its corners carry where on the disc they are instead of how close to the edge.
 poly(P,from,fin=0,part=0,ao=1,disc=0){
  const N=P.length,m=[0,1,2].map(k=>P.reduce((s,p)=>s+p[k],0)/N);
  for(let i=0;i<N;i++){const a=P[i],b=P[(i+1)%N],ux=a[0]-m[0],uy=a[1]-m[1],uz=a[2]-m[2],vx=b[0]-m[0],vy=b[1]-m[1],vz=b[2]-m[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z)||1;
   if(x*(m[0]-from[0])+y*(m[1]-from[1])+z*(m[2]-from[2])<0)l=-l;const n=[x/l,y/l,z/l],flat=fin===11?[ao,0,1]:0,at=i=>flat||(disc?[Math.cos(i/N*tau),Math.sin(i/N*tau),ao]:[1,0,ao]);
   this.v(m,n,flat||[0,0,ao],0,part,fin);this.v(a,n,at(i),0,part,fin);this.v(b,n,at(i+1),0,part,fin);}
  return this;
 }
 // A solid between a ring of four corners and another one over it. sides: which faces it has, the four round about, 4 the lid and 5 the bottom.
 block(B,T,fin=0,part=0,ao=1,sides='01234'){
  const m=[0,1,2].map(k=>[...B,...T].reduce((s,p)=>s+p[k],0)/8);
  for(const f of sides){const i=+f,j=(i+1)%4;if(i<4)this.plate(B[i],B[j],T[j],T[i],m,fin,part,fin===9||fin===11?ao:[ao*.8,ao*.8,ao,ao]);else{const q=i<5?T:B;this.plate(q[0],q[1],q[2],q[3],m,fin,part,ao);}}
  return this;
 }
 brick(x0,y0,z0,x1,y1,z1,fin=0,part=0,ao=1,taper=1,sides){
  const cx=(x0+x1)/2,cz=(z0+z1)/2,r=(y,k)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>[cx+(x-cx)*k,y,cz+(z-cz)*k]);return this.block(r(y0,1),r(y1,taper),fin,part,ao,sides);
 }
 bar(a,b,r,n,fin=5,part=0,ao=1,cap=false,r2=r,u=0){rod(this,a,b,r,r2,n,[u,0,ao],0,part,fin,cap);return this;} // (rod() in folk.js)
 ring(x,y,z,r,n,flat=1){return Array.from({length:n},(_,i)=>[x+Math.cos(i/n*tau)*r,y,z+Math.sin(i/n*tau)*r*flat]);}
 // Letters and figures as strokes of paint: O is the lower left-hand corner, U and V point to the right and up, h is how high they are.
 text(str,O,U,V,h,fin,u=0,wide=.13){
  const n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],P=(x,y)=>[0,1,2].map(k=>O[k]+(U[k]*x+V[k]*y)*h),w=wide/2;let at=0;
  for(const ch of str){for(const line of (glyphs[ch]||'').split('|')){const q=line.split(' ').map(s=>[+s[0]*.14,+s[1]/6]);
    for(let i=1;i<q.length;i++){const [a,b]=q[i-1],[c,d]=q[i],l=Math.hypot(c-a,d-b)||1,x=(c-a)/l*w,y=(d-b)/l*w,R=[P(at+a-x-y,b-y+x),P(at+a-x+y,b-y-x),P(at+c+x+y,d+y-x),P(at+c+x-y,d+y+x)];
     for(const k of [0,1,2,0,2,3])this.v(R[k],n,[u,0,1],0,0,fin);}}
   at+=ch===' '?.4:.78;}
  return this;
 }
}
const glyphs={0:'00 40 46 06 00',1:'20 26 15',2:'40 00 03 43 46 06',4:'06 03 43|46 40',5:'46 06 03 43 40 00',6:'46 06 00 40 43 03',B:'00 06 36 45 44 33 03|33 42 41 30 00',A:'00 05 16 36 45 40|03 43',J:'46 41 30 10 01'};
const pigeonMark=[[-.52,.27],[-.4,.42],[-.26,.46],[-.14,.33],[.12,.16],[.54,-.1],[.5,-.21],[.12,-.2],[-.1,-.25],[-.27,-.12],[-.36,.12]]; // somebody keeps count
function killMark(m,O,U,V,s){const n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],P=([x,y])=>[0,1,2].map(k=>O[k]+(U[k]*x+V[k]*y)*s),put=q=>{for(const p of q)m.v(P(p),n,[0,0,1],0,0,10);};
 pigeonMark.forEach((p,i)=>put([[-.1,.03],p,pigeonMark[(i+1)%pigeonMark.length]]));for(const x of [-.1,.02])put([[x,-.2],[x+.05,-.2],[x+.02,-.42]]);}
// The way of a track round its wheels: a belt round the four outer ones, as points close together. [z, y, the way out z, y] for each length along it.
const trackWay=(()=>{
 const C=[[2.02,.4,.365],[-2.2,.4,.365],[-2.9,.77,.315],[2.84,.75,.3]],N=[],pts=[]; // front wheel, rear wheel, sprocket, idler [z, y, how far out the links lie]
 for(let i=0;i<4;i++){const [z,y,r]=C[i],[z2,y2,r2]=C[(i+1)%4],l=Math.hypot(z2-z,y2-y),a=(z2-z)/l,b=(y2-y)/l,k=(r-r2)/l,q=Math.sqrt(1-k*k);N.push([a*k-b*q,b*k+a*q]);}
 for(let i=0;i<4;i++){const [z,y,r]=C[i],p=N[(i+3)%4],n=N[i];let a=Math.atan2(p[1],p[0]),b=Math.atan2(n[1],n[0]);while(b>a)b-=tau;const s=Math.max(1,Math.ceil((a-b)/.12));
  for(let j=0;j<=s;j++){const t=a+(b-a)*j/s;pts.push([z+r*Math.cos(t),y+r*Math.sin(t),Math.cos(t),Math.sin(t)]);}}
 pts.push(pts[0]);const at=[0];for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const all=at.at(-1);return {all,links:Math.round(all/.19),at(s){s=(s%all+all)%all;let i=1;while(at[i]<s)i++;const t=(s-at[i-1])/(at[i]-at[i-1]||1),a=pts[i-1],b=pts[i],q=[0,1,2,3].map(k=>mix(a[k],b[k],t)),l=Math.hypot(q[2],q[3]);q[2]/=l;q[3]/=l;return q;}};
})(),PITCH=trackWay.all/trackWay.links;
// ---- The hull. Each yield is a good place to stop until the next picture.
function* forgeHull(m,far){
 const near=!far,up=(x0,x1,z0,y0,z1,y1,ao=1,fin=0)=>m.plate([x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1],[(x0+x1)/2,-9,(z0+z1)/2],fin,0,ao),D=1.66,R=1.6,nose=1.06,G=z=>mix(R,nose,(z-2.12)/1.28); // how high the deck, the roof and the nose are, and the slope between those two
 // The deck over the engine: two round fans, louvres in front of them, and lids round about. This is what the bird sees most of.
 if(near)for(const [a,b] of [[-3.36,-2.32],[-2.32,-1.28]])up(-.22,.22,a,D,b,D);else up(-1.8,1.8,-3.36,D,-1.28,D);
 for(const s of [-1,1]){
  if(near){up(s*.22,s*1.24,-3.36,D,-2.16,D);up(s*.22,s*1.24,-2.16,D,-1.28,D);for(const [a,b] of [[-3.36,-2.7],[-2.7,-1.9],[-1.9,-1.28]])up(s*1.24,s*1.8,a,D,b,D);}
  const n=far?12:26,x=s*.73,z=-2.74,r=.43,top=D+.05,O=m.ring(x,D,z,r+.05,n),Q=m.ring(x,top,z,r+.03,n),I=m.ring(x,top,z,r,n);
  if(near)for(let i=0;i<n;i++){const j=(i+1)%n;m.plate(O[i],O[j],Q[j],Q[i],[x,D,z],1);m.plate(Q[i],Q[j],I[j],I[i],[x,0,z],1);}
  m.poly(m.ring(x,far?top:D+.03,z,r,n),[x,0,z],8,0,1,1);
  if(near)for(let i=0;i<8;i++){const a=(i+.5)/8*tau;m.brick(x+Math.cos(a)*.475-.018,D,z+Math.sin(a)*.475-.018,x+Math.cos(a)*.475+.018,D+.03,z+Math.sin(a)*.475+.018,5,0,1,.8,'01234');}
  if(far){up(s*.28,s*1.18,-2.08,D+.01,-1.4,D+.01,1,7);const a=Math.min(s*1.36,s*1.46);m.brick(a,D,-3.1,a+.1,D+.05,-1.3,5,0,1,1,'0134');m.brick(s*1.68-.03,D,-2.3,s*1.68+.03,D+.06,-1.3,11,0,5,1,'0134');
   m.brick(s*.98-.15,G(2.96),2.86,s*.98+.15,G(2.96)+.17,3.02,1,0,1,.95,'0134');for(let i=0;i<n;i++){const j=(i+1)%n;m.plate(O[i],O[j],Q[j],Q[i],[x,D,z],1);}}
  else{
   m.plate([s*.28,D+.006,-2.08],[s*1.18,D+.006,-2.08],[s*1.18,D+.006,-1.38],[s*.28,D+.006,-1.38],[s*.7,0,-1.7],12);
   for(let i=0;i<10;i++){const q=-2.06+i*.068;m.plate([s*.3,D+.012,q],[s*1.16,D+.012,q],[s*1.16,D+.062,q+.046],[s*.3,D+.062,q+.046],[s*.7,0,q],0,0,[.5,.5,1,1]);}
   for(const [a,b,c,d] of [[.25,-2.1,1.21,-2.07],[.25,-1.39,1.21,-1.36],[.25,-2.07,.29,-1.39],[1.17,-2.07,1.21,-1.39]])m.brick(Math.min(s*a,s*c),D,b,Math.max(s*a,s*c),D+.07,d,0,0,1);
  }
 }
 yield;
 if(near){ // lids, eyes to lift it by, filler caps, tow ropes along the sides, and a spade, a sledgehammer and a crowbar for bad days
  for(const [x,z] of [[1.52,-2.3],[-1.52,-2.3]]){m.bar([x,D,z],[x,D+.035,z],.13,14,1,0,1,true);m.bar([x-.07,D+.05,z],[x+.07,D+.05,z],.014,4,5);}
  for(const [x,z] of [[.12,-3.2],[-.12,-3.2],[.12,-1.4],[-.12,-1.4]])m.bar([x-.03,D+.03,z],[x+.03,D+.03,z],.022,5,5);
  for(const s of [-1,1]){const P=[[1.36,-3.2],[1.4,-2.9],[1.38,-2.4],[1.41,-1.8],[1.38,-1.2],[1.42,-.5],[1.4,.2],[1.46,.9]].map(([x,z])=>[s*x,z>-1.28?R+.03:D+.03,z]);for(let i=1;i<P.length;i++)m.bar(P[i-1],P[i],.022,5,5);
   for(const p of [P[0],P.at(-1)])m.bar([p[0]-.045,p[1]+.012,p[2]],[p[0]+.045,p[1]+.012,p[2]],.05,8,5,0,1,true);
   for(const z of [-2.62,-1.55,-.2])m.brick(s*1.4-.05,D-.06,z-.025,s*1.4+.05,D+.065,z+.025,1,0,1,.8);}
  m.bar([1.68,D+.035,-2.05],[1.68,D+.035,-.95],.018,5,11,0,1,false,.018,5);m.brick(1.6,D+.01,-2.38,1.76,D+.035,-2.05,5);
  m.bar([-1.68,D+.035,-2.2],[-1.68,D+.035,-1.3],.02,5,11,0,1,false,.02,5);m.brick(-1.77,D+.005,-2.32,-1.59,D+.1,-2.2,5);m.bar([-1.6,D+.03,-3.1],[-1.6,D+.03,-2.45],.016,5,5);
 }
 // The roof under the turret, and the slope down to the nose.
 if(near){up(-1.8,0,-1.28,R,1.2,R,.6);up(0,1.8,-1.28,R,1.2,R,.6);up(-1.8,0,1.2,R,2.12,R,[.6,.6,1,1]);up(0,1.8,1.2,R,2.12,R,[.6,.6,1,1]);}else up(-1.8,1.8,-1.28,R,2.12,R,.75);
 up(-1.8,1.8,-1.28,R,-1.28,D,.7);
  if(near){up(-1.19,0,2.12,R,3.4,nose);up(0,1.19,2.12,R,3.4,nose);}else up(-1.19,1.19,2.12,R,3.4,nose);
 m.plate([-1.19,nose,3.4],[1.19,nose,3.4],[1.19,.52,2.66],[-1.19,.52,2.66],[0,1.1,2],0,0,[.8,.8,.35,.35]);
 for(const s of [-1,1]){ // the guards over the tracks, their rubber flaps, and the sides over the skirts
  m.plate([s*1.19,R,2.12],[s*1.86,R-.04,2.12],[s*1.86,1.13,3.42],[s*1.19,1.13,3.42],[s*1.5,0,2.6],0);m.plate([s*1.86,1.56,2.12],[s*1.86,1.13,3.42],[s*1.86,1.02,3.42],[s*1.86,1.3,2.12],[0,1.3,2.6],0,0,.9);
  m.plate([s*1.19,1.13,3.42],[s*1.86,1.13,3.42],[s*1.86,.9,3.48],[s*1.19,.9,3.48],[s*1.5,1,2],4);
  m.plate([s*1.8,D,-3.36],[s*1.8,D,-1.28],[s*1.8,1.36,-1.28],[s*1.8,1.36,-3.36],[0,1.5,-2],0,0,[1,1,.6,.6]);m.plate([s*1.8,R,-1.28],[s*1.8,R,2.12],[s*1.8,1.36,2.12],[s*1.8,1.36,-1.28],[0,1.5,0],0,0,[1,1,.6,.6]);
  // The skirts: three heavy blocks in front with a cut corner, thinner ones behind with a gap between each, and the last lifted over the sprocket.
  const thick=[[3.24,2.44,1.9],[2.42,1.62,1.9],[1.6,.82,1.9]],thin=[[.8,.05],[.03,-.72],[-.74,-1.49],[-1.51,-2.26],[-2.28,-3.2]];
  thick.forEach(([a,b,x],i)=>{const e=i?0:.3;m.block([[s*1.79,.66,b],[s*x,.66,b],[s*x,i?.66:.8,a],[s*1.79,i?.66:.8,a]],[[s*1.79,1.42,b],[s*x,1.42,b],[s*(x-(i?0:.03)),1.42-e*.4,a],[s*1.79,1.42-e*.4,a]],0,0,1,far?'124':'01245');
   if(near)for(const z of [b+.16,a-.2])m.bar([s*1.9,1.18,z],[s*1.915,1.18,z],.03,6,5,0,1,true);});
  thin.forEach(([a,b],i)=>{const y=i>3?.94:.7;m.plate([s*1.865,1.44,a],[s*1.865,1.44,b],[s*1.865,y+(i>3?.05:.07),b],[s*1.865,y,a-.03],[0,1.1,a],0,0,[1,1,.75,.75]);
   m.plate([s*1.865,y+.075,a],[s*1.865,y+.075,b],[s*1.862,y-.09,b+.02],[s*1.862,y-.09,a-.02],[0,1.1,a],4,0,.7);
   if(near){m.plate([s*1.8,1.44,a],[s*1.865,1.44,a],[s*1.865,1.44,b],[s*1.8,1.44,b],[s*1.8,1,a],0,0,.9);for(const z of [a-.14,b+.14])m.brick(s*1.86-.03,1.38,z-.05,s*1.86+.03,1.49,z+.05,5,0,.9,.9);}});
 }
 // The back: exhausts to both sides behind louvres, lamps, hooks, a number plate that no office would hand out, and the triangle that slow vehicles must carry.
 const B=-3.36;m.plate([-1.8,D,B],[1.8,D,B],[1.8,1.02,B],[-1.8,1.02,B],[0,1.3,0],0,0,[1,1,.8,.8]);m.plate([-1.19,1.02,B],[1.19,1.02,B],[1.19,.55,-3.02],[-1.19,.55,-3.02],[0,1,0],0,0,[.8,.8,.4,.4]);
 for(const s of [-1,1]){
  const a=Math.min(s*.92,s*1.64),b=Math.max(s*.92,s*1.64);m.brick(a,1.2,B-.1,b,1.56,B,1,0,1,1,near?'1345':'34');m.plate([a+.03,1.22,B-.104],[b-.03,1.22,B-.104],[b-.03,1.53,B-.104],[a+.03,1.53,B-.104],[a,1.4,0],7,0,.9);
  m.plate([s*1.2,1.04,B-.02],[s*1.86,1.04,B-.02],[s*1.86,.6,B-.09],[s*1.2,.6,B-.09],[s*1.5,1,-2],4);
  if(near){m.brick(s*1.74-.06,1.24,B-.06,s*1.74+.06,1.5,B,1);m.plate([s*1.74-.045,1.4,B-.064],[s*1.74+.045,1.4,B-.064],[s*1.74+.045,1.48,B-.064],[s*1.74-.045,1.48,B-.064],[0,1.4,0],11,0,4);
   m.brick(s*.62-.05,.78,B-.03,s*.62+.05,.94,-3.1,5);m.bar([s*.62-.09,.86,B-.06],[s*.62+.09,.86,B-.06],.035,7,5,0,1,true);}
 }
 yield;
 const Z=B-.012,tri=(k,u)=>{const c=[-.38,1.3],q=[[0,.62],[-.54,-.31],[.54,-.31]].map(([x,y])=>[x*k,y*k]),e=[];for(let i=0;i<3;i++){const a=q[i],b=q[(i+1)%3];for(const t of [.13,.87])e.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}
  const P=e.map(([x,y])=>[c[0]-x,c[1]+y,Z-u*.002]);for(let i=0;i<P.length;i++)for(const p of [[c[0],c[1],Z-u*.002],P[i],P[(i+1)%P.length]])m.v(p,[0,0,-1],[u,0,1],0,0,11);};
 tri(.36,0);tri(.235,1);
 if(near){
  const plate=(x0,x1,y0,y1,z,u)=>{for(const [x,y] of [[x0,y0],[x1,y0],[x1,y1],[x0,y0],[x1,y1],[x0,y1]])m.v([x,y,z],[0,0,-1],[u,0,1],0,0,11);};
  plate(.06,.62,1.24,1.36,Z-.002,6);plate(.06,.11,1.24,1.36,Z-.004,7);m.text('BAJ 512',[.125,1.262,Z-.006],[1,0,0],[0,1,0],.076,11,3,.15);
  m.brick(.2,1.42,B-.07,.44,1.58,B,1);m.bar([-.75,.98,B-.03],[-.3,.9,B-.05],.022,5,5);m.bar([-.3,.9,B-.05],[.3,.9,B-.05],.022,5,5);m.bar([.3,.9,B-.05],[.75,.98,B-.03],.022,5,5);
  // The nose: lamps behind bars, mirrors, spare links, the load class of the tank, the driver's hatch, and a parking ticket.
  for(const s of [-1,1]){const y=G(2.96);m.brick(s*.98-.15,y,2.86,s*.98+.15,y+.17,3.02,1,0,1,.95);m.plate([s*.98-.12,y+.03,3.024],[s*.98+.02,y+.03,3.024],[s*.98+.02,y+.15,3.02],[s*.98-.12,y+.15,3.02],[0,y,0],11,0,6);
   m.bar([s*.98-.19,y+.02,3.06],[s*.98-.19,y+.2,3.05],.012,4,5);m.bar([s*.98-.19,y+.2,3.05],[s*.98+.19,y+.2,3.05],.012,4,5);m.bar([s*.98+.19,y+.2,3.05],[s*.98+.19,y+.02,3.06],.012,4,5);
   m.bar([s*1.5,G(2.5)+.03,2.5],[s*1.58,G(2.5)+.34,2.46],.012,4,5);m.brick(s*1.58-.08,G(2.5)+.3,2.44,s*1.58+.08,G(2.5)+.44,2.47,4);m.plate([s*1.58-.07,G(2.5)+.31,2.437],[s*1.58+.07,G(2.5)+.31,2.437],[s*1.58+.07,G(2.5)+.43,2.437],[s*1.58-.07,G(2.5)+.43,2.437],[0,1,3],6);
   m.brick(s*.62-.05,.86,3.2,s*.62+.05,1.04,3.44,5);}
  for(let i=0;i<5;i++){const x=-.52+i*.26,a=[x-.1,.93,3.225],b=[x+.1,.93,3.225],c=[x+.1,.72,2.95],d=[x-.1,.72,2.95],o=q=>[q[0],q[1]-.05,q[2]+.05];m.block([a,b,c,d],[a,b,c,d].map(o),5,0,.8);}
  const lie=(x,z,h)=>[x,G(z)+h,z],slope=(nose-R)/1.28,sl=Math.hypot(1,slope),V=[0,-slope/sl,-1/sl];
  for(const [r,h,u] of [[.15,.008,3],[.135,.011,2]])m.poly(m.ring(-.72,0,2.5,r,14,1).map(p=>lie(p[0],p[2],h)),[0,-9,2],11,0,u);
  m.text('65',lie(-.65,2.555,.014),[-1,0,0],V,.12,11,3,.17);
  {const q=(x0,x1,z0,z1,h,u)=>{const P=[lie(x0,z0,h),lie(x1,z0,h),lie(x1,z1,h),lie(x0,z1,h)];for(const k of [0,1,2,0,2,3])m.v(P[k],[0,.92,.39],[u,0,1],0,0,11);};q(.02,.18,2.3,2.52,.012,2);q(.035,.165,2.32,2.36,.015,3);for(let i=0;i<4;i++)q(.04,.16-.03*(i&1),2.4+i*.028,2.41+i*.028,.015,3);}
  const [hx,hz]=HATCH[2];m.poly(m.ring(hx,R+.05,hz,.29,16,.86),[hx,0,hz],0,5);{const a=m.ring(hx,R,hz,.31,16,.86),b=m.ring(hx,R+.05,hz,.29,16,.86);for(let i=0;i<16;i++)m.plate(a[i],a[(i+1)%16],b[(i+1)%16],b[i],[hx,R,hz],1,5);}
  for(const x of [-.2,0,.2])m.brick(hx+x-.07,R,hz+.27,hx+x+.07,R+.09,hz+.36,1,0,1,.85);for(const x of [-.2,0,.2])m.plate([hx+x-.055,R+.02,hz+.362],[hx+x+.055,R+.02,hz+.362],[hx+x+.045,R+.08,hz+.356],[hx+x-.045,R+.08,hz+.356],[0,R,0],6);
  m.bar([-1.05,G(2.75)+.03,2.75],[-.4,G(2.35)+.03,2.35],.02,5,5);m.bar([-.4,G(2.35)+.03,2.35],[.3,G(2.7)+.03,2.7],.02,5,5);m.bar([.3,G(2.7)+.03,2.7],[1.02,G(2.42)+.03,2.42],.02,5,5);
 }
 yield;
 // ---- From here on nothing gets hit: the dark under it, the wheels and the tracks.
 m.coated=m.k/STRIDE;
 m.brick(-1.19,.52,-3.02,1.19,1.2,2.66,12,0,1,1,near?'01235':'135');for(const s of [-1,1])m.plate([s*1.19,1.2,-3.36],[s*1.8,1.2,-3.36],[s*1.8,1.2,3.36],[s*1.19,1.2,3.36],[s*1.5,9,0],12);
 const wheel=(s,z,y,r,kind)=>{
  const n=far?7:14,prof=far?[[1.78,r],[1.74,0]]:[[1.32,r],[1.75,r],[1.78,r*.93],[1.775,r*.76],[1.69,r*.7],[1.69,r*.34],[1.77,r*.28],[1.78,0]];
  for(let p=1;p<prof.length;p++)for(let i=0;i<n;i++){const [a,q]=prof[p-1],[b,w]=prof[p],dx=b-a,dr=w-q,l=Math.hypot(dx,dr)||1,put=(x,k,j)=>{const S=Math.sin(j/n*tau),C=Math.cos(j/n*tau);m.v([s*x,y+k*S,z+k*C],[-s*dr/l,S*dx/l,C*dx/l],[k*S/r,k*C/r,kind?.6:.8],r/PITCH,9,3);};
   put(a,q,i);put(a,q,i+1);put(b,w,i+1);if(w){put(a,q,i);put(b,w,i+1);put(b,w,i);}}
 };
 for(const s of [-1,1]){for(let i=0;i<7;i++)wheel(s,-2.2+i*4.22/6,.4,.33,0);yield;}
 for(const s of [-1,1]){wheel(s,-2.9,.77,.28,1);wheel(s,2.84,.75,.265,1);}
 for(const s of [-1,1]){
  const L=trackWay.links,X=1.53,put=(P,k)=>{for(const i of k)m.v(...P[i]);};
  if(far){ // a plain band with the links drawn on it
   const cut=[];for(let k=0;k<=30;k++)cut.push(k/30*trackWay.all);const q=cut.map(a=>trackWay.at(a));
   for(let i=0;i<30;i++){const a=q[i],b=q[i+1],w=X-.31,W=X+.31,h=.035,p=(e,x,o)=>[s*x,e[1]+e[3]*o,e[0]+e[2]*o],u=cut[i]/PITCH,v=cut[i+1]/PITCH;if(a[3]>.9&&b[3]>.9&&Math.abs(a[0])<2)continue;
    const c=(e,x,o,n,u)=>[p(e,x,o),n,[u,x,1],0,7,2],A=[c(a,w,h,[0,a[3],a[2]],u),c(a,W,h,[0,a[3],a[2]],u),c(b,W,h,[0,b[3],b[2]],v),c(b,w,h,[0,b[3],b[2]],v)],E=[c(a,W,h,[s,0,0],u),c(a,W,-h,[s,0,0],u),c(b,W,-h,[s,0,0],v),c(b,W,h,[s,0,0],v)];
    if(a[3]>-.98)put(A,[0,1,2,0,2,3]);put(E,[0,1,2,0,2,3]);}
   continue;}
  for(let i=0;i<L;i++){
   const e=trackWay.at((i+.5)*PITCH),f=trackWay.at((i+1.5)*PITCH),bottom=e[3]<-.97,top=e[3]>.9&&Math.abs(e[0])<2.4;
   // a place on the link: along it, out from it, and across. Its corners carry how far it is to the same place on the next link: that is how far they ever move.
   const at=(e,a,o)=>[e[1]+e[3]*o-e[2]*a,e[0]+e[2]*o+e[3]*a],c=(a,o,x,n,kind)=>{const p=at(e,a,o),q=at(f,a,o);return [[s*x,p[0],p[1]],n,[i,q[0]-p[0],q[1]-p[1]],kind,8,2];};
   const O=[0,e[3],e[2]],I=[0,-e[3],-e[2]],F=[0,-e[2],e[3]],K=[0,e[2],-e[3]],S=[s,0,0],h=PITCH*.44,q=(n,k,...p)=>put(p.map(([a,o,x])=>c(a,o,x,n,k)),[0,1,2,0,2,3]);
   const w=X-.31,W=X+.31;
   if(!bottom)q(O,0,[-h,.012,w],[h,.012,w],[h,.012,W],[-h,.012,W]);if(!top)q(S,2,[-h,.012,W],[h,.012,W],[h,-.03,W],[-h,-.03,W]);
   if(top)continue;
   q(I,0,[-h,-.03,w],[h,-.03,w],[h,-.03,W],[-h,-.03,W]);q(F,0,[h,.012,w],[h,.012,W],[h,-.03,W],[h,-.03,w]);q(K,0,[-h,.012,w],[-h,.012,W],[-h,-.03,W],[-h,-.03,w]);
   const g=h*.62;for(const [a,b] of bottom?[[X+.03,X+.28]]:[[X-.28,X-.03],[X+.03,X+.28]]){if(!bottom)q(O,1,[-g,.04,a],[g,.04,a],[g,.04,b],[-g,.04,b]);q(F,1,[g,.04,a],[g,.04,b],[h*.8,.012,b],[h*.8,.012,a]);q(K,1,[-g,.04,a],[-g,.04,b],[-h*.8,.012,b],[-h*.8,.012,a]);q(S,1,[-g,.04,b],[g,.04,b],[h*.8,.012,b],[-h*.8,.012,b]);}
   if(!bottom||i%2)q(S,2,[-.03,-.03,X+.03],[.03,-.03,X+.03],[.012,-.1,X+.01],[-.012,-.1,X+.01]);
  }
  yield;
 }
}
// ---- The turret, round its own middle. In front it comes to an edge like an arrow on both sides of the gun.
function* forgeTurret(m,far){
 const near=!far,T=2.5,mid=[0,2.1,-.6];
 for(const s of [-1,1]){
  const p=(x,y,z)=>[s*x,y,z],A1=p(.5,2.06,2.08),A2=p(1.47,2.06,1.2),T1=p(.5,T,1.12),T2=p(1.38,T,.46),B1=p(.5,1.72,1.5),B2=p(1.42,1.72,.62),at=[1,.05,-.66],r=z=>p(1.47,2.06,z),t=z=>p(1.38,T,z),b=z=>p(1.42,1.72,z),e=[...A1].map((v,i)=>mix(v,A2[i],.52)),f=[...T1].map((v,i)=>mix(v,T2[i],.52)),g=[...B1].map((v,i)=>mix(v,B2[i],.52));
  if(near)for(const [u,v,w,x,y,z] of [[A1,e,f,T1,g,B1],[e,A2,T2,f,B2,g]]){m.plate(u,v,w,x,mid);m.plate(u,v,y,z,mid,0,0,[.8,.8,.45,.45]);}else{m.plate(A1,A2,T2,T1,mid);m.plate(A1,A2,B2,B1,mid,0,0,[.8,.8,.45,.45]);}
  m.plate(A1,T1,B1,B1,[s*2,2,1.5],0,0,.7);
  for(const [a,c] of near?[[1.2,.28],[.26,-.66]]:[[1.2,-.66]]){m.plate(r(a),r(c),t(c),a>1?T2:t(a),[0,2.1,(a+c)/2]);m.plate(r(a),r(c),b(c),a>1?B2:b(a),[0,2.1,(a+c)/2],0,0,[.85,.85,.45,.45]);}
  m.plate(r(-.66),t(-.66),p(1.3,T,-.66),p(1.3,2.06,-.66),mid);m.plate(r(-.66),b(-.66),p(1.3,1.72,-.66),p(1.3,2.06,-.66),mid,0,0,.7);
  m.plate(p(.5,T,1.12),p(1.38,T,.46),p(1.38,T,-.66),p(.5,T,-.66),mid);
  // The bustle behind, with the lids that blow off if the ammunition goes up, and lockers on its sides.
  for(const [a,c] of near?[[-.66,-1.5],[-1.5,-2.42]]:[[-.66,-2.42]]){m.plate(p(0,T,a),p(1.3,T,a),p(1.3,T-(c<-2?.03:0),c),p(0,T-(c<-2?.03:0),c),mid);m.plate(p(1.3,T,a),p(1.3,T-(c<-2?.03:0),c),p(1.3,1.92,c),p(1.3,1.92,a),mid,0,0,[1,1,.6,.6]);}
  m.brick(Math.min(s*1.3,s*1.52),1.98,-2.36,Math.max(s*1.3,s*1.52),2.38,-1.44,0,0,1,1,far?(s<0?'0234':'0124'):'012345');
  if(near){m.brick(Math.min(s*1.51,s*1.53),2.3,-2.1,Math.max(s*1.51,s*1.53),2.35,-1.98,5);m.brick(Math.min(s*1.51,s*1.53),2.3,-1.82,Math.max(s*1.51,s*1.53),2.35,-1.7,5);
   m.brick(Math.min(s*.1,s*1.16),T-.02,-2.3,Math.max(s*.1,s*1.16),T+.025,-1.62,0,0,1,.985);
   for(const x of [.24,1.02])for(const z of [-2.2,-1.72])m.bar(p(x,T+.02,z),p(x,T+.045,z),.028,6,5,0,1,true);}
 }
 m.plate([-.5,T,1.12],[.5,T,1.12],[.5,T,-.66],[-.5,T,-.66],mid);m.plate([-1.3,1.92,-2.42],[1.3,1.92,-2.42],[1.3,T-.03,-2.42],[-1.3,T-.03,-2.42],mid,0,0,[.6,.6,.9,.9]);
 m.plate([-1.3,1.92,-.66],[1.3,1.92,-.66],[1.3,1.92,-2.42],[-1.3,1.92,-2.42],mid,12);if(near){m.plate([-1.42,1.72,.62],[1.42,1.72,.62],[1.42,1.72,-.66],[-1.42,1.72,-.66],mid,12);m.plate([-.5,1.72,1.5],[.5,1.72,1.5],[1.42,1.72,.62],[-1.42,1.72,.62],mid,12);m.plate([-1.3,1.72,-.66],[1.3,1.72,-.66],[1.3,1.92,-.66],[-1.3,1.92,-.66],mid,12);}
 {const n=far?8:20,a=m.ring(0,1.58,0,1.16,n),b=m.ring(0,1.74,0,1.16,n);for(let i=0;i<n;i++)m.plate(a[i],a[(i+1)%n],b[(i+1)%n],b[i],[0,1.6,0],12);}
 yield;
 // The gun: a shield that tips with it, a barrel in a sleeve against the sun, the thick piece that clears it of fumes, and at the end a small mirror to check that it is straight.
 m.brick(-.5,1.75,.5,.5,2.48,.74,12,0,1,1,'0123');
 m.block([[-.485,1.76,.72],[.485,1.76,.72],[.45,1.82,1.6],[-.45,1.82,1.6]],[[-.485,2.47,.72],[.485,2.47,.72],[.45,2.33,1.52],[-.45,2.33,1.52]],0,2,1,'01234');if(near){m.brick(-.3,1.9,1.5,.3,2.26,1.68,0,2,1,.9,'01234');for(const s of [-1,1])m.bar([s*.36,2.4,.9],[s*.36,2.4,1.3],.02,5,5,2);}
 {const n=far?7:14,y=GUN[0],b=(a,c,r,q=r,fin=1,cap)=>m.bar([0,y,a],[0,y,c],r,n,fin,1,1,cap,q);
  b(1.5,1.92,.17);b(1.92,3.36,.115);b(3.36,3.46,.115,.17);b(3.46,4,.17);b(4,4.12,.17,.105);b(4.12,5.04,.105);b(5.04,MUZZLE,.122,.122,4,true);
  if(near){for(const z of [1.93,2.42,2.9,3.32,4.72])b(z,z+.035,.124,.124,5);b(1.9,1.921,.172,.13,1);b(5.02,5.041,.105,.122,5);for(const z of [4.24,4.34,4.44])b(z,z+.045,.1075,.1075,10); // (three rings for three birds)
   b(MUZZLE,MUZZLE+.004,.062,.062,12,true);m.brick(-.03,y+.1,5.08,.03,y+.19,5.2,1,1);m.bar([.3,2.12,1.55],[.3,2.12,1.72],.03,7,5,2,1,true);}}
 yield;
 // On the roof: the gunner's sight behind its shutters, the commander's that sees all round, two hatches with periscopes, a machine gun, a fan and a gauge for the wind.
 m.brick(.62,T,.1,1.1,T+.27,.72,0,0,1,.94,'01234');m.plate([.67,T+.05,.716],[1.05,T+.05,.716],[1.04,T+.23,.712],[.68,T+.23,.712],[.8,T,0],6);
 m.bar([.2,T,.02],[.2,T+.12,.02],.19,far?8:16,1,0,1,true);m.bar([.2,T+.12,.02],[.2,T+.4,.02],.145,far?7:14,1,0,1,true);m.plate([.11,T+.2,.166],[.29,T+.2,.166],[.29,T+.36,.166],[.11,T+.36,.166],[.2,T,0],6);
 HATCH.slice(0,2).forEach(([x,z],k)=>{const n=far?8:18,a=m.ring(x,T,z,.38,n),b=m.ring(x,T+.075,z,.35,n),c=m.ring(x,T+.1,z,.3,n),d=m.ring(x,T+.075,z,.3,n);
  for(let i=0;i<n;i++){const j=(i+1)%n;m.plate(a[i],a[j],b[j],b[i],[x,T,z],1);if(near)m.plate(b[i],b[j],d[j],d[i],[x,0,z],1);else m.plate(b[i],b[j],c[j],c[i],[x,0,z],1,3+k);}
  m.poly(c,[x,0,z],0,3+k);if(far)return;m.poly(m.ring(x,T+.02,z,.3,n),[x,0,z],12);for(let i=0;i<n;i++)m.plate(d[i],d[(i+1)%n],c[(i+1)%n],c[i],[x,T,z],1,3+k);m.poly(m.ring(x,T+.085,z,.29,n),[x,9,z],1,3+k,.6);
  m.bar([x-.1,T+.13,z+.12],[x+.1,T+.13,z+.12],.013,4,5,3+k);m.brick(x-.12,T+.06,z-.37,x+.12,T+.12,z-.28,1);
  for(let i=0;i<7;i++){const q=(i/7+.07)*tau,cx=x+Math.cos(q)*.335,cz=z+Math.sin(q)*.335;if(Math.sin(q)<-.8)continue;m.brick(cx-.055,T+.05,cz-.045,cx+.055,T+.135,cz+.045,k?1:5,0,1,.8);}});
 yield;
 if(near){
  const [x,z]=HATCH[1];m.bar([x,T,z+.45],[x,T+.24,z+.45],.03,6,5);m.brick(x-.045,T+.24,z+.2,x+.045,T+.36,z+.72,5,0,1,.92);m.bar([x,T+.31,z+.72],[x,T+.31,z+1.24],.022,7,5,0,1,true);m.bar([x,T+.31,z+.8],[x,T+.31,z+1.08],.036,7,5);m.brick(x-.2,T+.2,z+.34,x-.045,T+.36,z+.56,11,0,8);
  m.bar([x,T+.3,z+.2],[x,T+.26,z+.02],.02,5,5);
  m.bar([-.1,T,-1.06],[-.1,T+.07,-1.06],.17,14,1,0,1,true);m.bar([-.1,T+.07,-1.06],[-.1,T+.1,-1.06],.1,10,5,0,1,true);m.bar([0,T,-2.3],[0,T+.62,-2.3],.016,5,5);m.bar([0,T+.62,-2.3],[0,T+.72,-2.3],.032,7,4,0,1,true);
  for(const s of [-1,1]){
   m.bar([s*1.12,T-.02,-2.28],[s*1.12,T+.13,-2.28],.05,8,4,0,1,true,.035);m.bar([s*1.12,T+.13,-2.28],[s*1.12,T+1.95,-2.28],.013,3,5,6,1,false,.007);
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=[s*1.3,2.1+j*.17,-.78-i*.15],q=.35+.22*i,d=[s*Math.sin(q+.5)*.2,.11,Math.cos(q+.5)*.2],b=a.map((v,k)=>v+d[k]);m.bar(a,b,.052,8,1,0,.9);m.bar(b,b.map((v,k)=>v+d[k]*.04),.044,8,12,0,1,true);} // smoke
   m.brick(Math.min(s*1.29,s*1.34),2.02,-1.32,Math.max(s*1.29,s*1.34),2.36,-.7,5);
   for(const [a,b] of [[.05,-.45]]){const y=T+.02,x=s*1.24;m.bar([x,y+.05,a],[x,y+.05,b],.012,4,5);m.bar([x,y-.02,a],[x,y+.05,a],.012,4,5);m.bar([x,y-.02,b],[x,y+.05,b],.012,4,5);}
   for(const z of [.95,-.5])m.bar([s*.42-.03,T+.03,z],[s*.42+.03,T+.03,z],.035,6,5);
  }
  // Marks: which tank it is, and how many birds. The rows on the sides lean as the armour does.
  m.text('122',[-1.02,T+.029,-2.2],[1,0,0],[0,0,1],.42,10,0,.12);for(let i=0;i<3;i++)killMark(m,[.42+i*.27,T+.03,-1.96],[-1,0,0],[0,0,1],.24); // (seen from behind)
  for(const s of [-1,1]){const U=[0,0,s],l=Math.hypot(.09,.44),V=[-s*.09/l,.44/l,0];for(let i=0;i<3;i++)killMark(m,[s*(1.47-.045)+s*.006,2.28,-.02-i*.2],U,V,.17);m.text('122',[s*1.526,2.05,s>0?-2.12:-1.66],[0,0,s],[0,1,0],.2,10,0,.14);}
 }
 yield;
 // The basket at the back, and what four people need for a week.
 if(far){ // (the plain one has the same things in it, as boxes)
  m.brick(-1.24,2,-2.97,1.24,2.4,-2.42,7,0,.6,1,'013');m.plate([-1.24,2.05,-2.97],[1.24,2.05,-2.97],[1.24,2.05,-2.42],[-1.24,2.05,-2.42],[0,0,-2.7],12);for(const [a,b] of [[-1.24,-2.985],[-1.24,-2.955]])m.plate([a,2.36,b],[1.24,2.36,b],[1.24,2.41,b],[a,2.41,b],[0,2.4,b>-2.97?-3:0],5);
  m.bar([-1.1,2.2,-2.72],[-.12,2.2,-2.72],.16,6,9,0,1,true,.15,.2);m.brick(.02,2.05,-2.92,.4,2.3,-2.5,11,0,9,.98,'01234');for(const q of [.5,.72])m.brick(q,2.05,-2.66,q+.17,2.44,-2.48,11,0,8,.95,'01234');m.ball(.72,2.16,-2.82,.24,.17,.12,[.5,0,1],0,0,9,6,3).ball(1.06,2.18,-2.7,.15,.2,.2,[.9,0,1],0,0,9,6,3);
  for(const s of [-1,1]){for(let j=0;j<2;j++)m.block([[s*1.3,2.04+j*.17,-1.28],[s*1.3,2.04+j*.17,-.72],[s*1.3,2.14+j*.17,-.72],[s*1.3,2.14+j*.17,-1.28]],[[s*1.45,2.13+j*.17,-1.22],[s*1.5,2.13+j*.17,-.62],[s*1.5,2.23+j*.17,-.62],[s*1.45,2.23+j*.17,-1.22]],1,0,.9,'01234');
   m.bar([s*1.12,T,-2.28],[s*1.12,T+.13,-2.28],.05,5,4,0,1,true);m.bar([s*1.12,T+.13,-2.28],[s*1.12,T+1.95,-2.28],.013,3,5,6,1,false,.007);m.brick(s*.63-.53,T-.02,-2.3,s*.63+.53,T+.025,-1.62,0,0,1,.985,'01234');}
  const [x,z]=HATCH[1];m.brick(x-.045,T+.12,z+.2,x+.045,T+.36,z+.72,5,0,1,.9,'01234');m.bar([x,T+.31,z+.72],[x,T+.31,z+1.24],.024,4,5);m.bar([-.1,T,-1.06],[-.1,T+.08,-1.06],.16,7,1,0,1,true);
  m.text('122',[-1.02,T+.029,-2.2],[1,0,0],[0,0,1],.42,10,0,.12);for(const s of [-1,1])m.text('122',[s*1.526,2.05,s>0?-2.12:-1.66],[0,0,s],[0,1,0],.2,10,0,.14);return;}
 {const z0=-2.44,z1=-2.97,x=1.24;for(const y of [2,2.2,2.4]){m.bar([-x,y,z1],[x,y,z1],.013,4,5);for(const s of [-1,1])m.bar([s*x,y,z0],[s*x,y,z1],.013,4,5);}
  for(let i=0;i<=8;i++){const q=-x+i*x/4;m.bar([q,2,z1],[q,2.4,z1],.01,4,5);m.bar([q,2,z0],[q,2,z1],.01,3,5);}for(const s of [-1,1])for(const z of [z1/3+z0*2/3,z1*2/3+z0/3])m.bar([s*x,2,z],[s*x,2.4,z],.01,4,5);
  m.bar([-1.1,2.16,-2.72],[-.12,2.16,-2.72],.15,10,9,0,1,true,.14,.2);m.bar([-.12,2.16,-2.72],[-1.1,2.16,-2.72],.14,10,9,0,1,true,.15,.2);for(const q of [-.9,-.6,-.3])m.bar([q-.02,2.16,-2.72],[q+.02,2.16,-2.72],.156,10,4);
  m.bar([-1,2.38,-2.66],[-.35,2.37,-2.68],.085,8,9,0,1,true,.085,.8);m.bar([-.35,2.37,-2.68],[-1,2.38,-2.66],.085,8,9,0,1,true,.085,.8);
  m.brick(.02,2.01,-2.92,.4,2.27,-2.5,11,0,9,.98);m.plate([.05,2.272,-2.72],[.37,2.272,-2.72],[.37,2.272,-2.69],[.05,2.272,-2.69],[.2,0,-2.7],4);for(const q of [.5,.72]){m.brick(q,2.01,-2.66,q+.17,2.44,-2.48,11,0,8,.95);m.bar([q+.04,2.47,-2.57],[q+.13,2.47,-2.57],.014,4,5);}
  m.ball(.72,2.14,-2.82,.24,.15,.12,[.5,0,1],0,0,9,10,5).ball(1.06,2.16,-2.7,.15,.19,.2,[.9,0,1],0,0,9,10,5);}
}
// ---- Making them. A piece for each picture from four stars on, and first the plain ones: should a tank stand there already, those are finished at once.
let tankForge=null,tankReady=0; // 1: the plain ones are there, 2: all of them
function* forgeAll(){
 for(const far of [1,0]){
  for(const [list,make] of [[M.tank,forgeHull],[M.turret,forgeTurret]]){const m=new Forge();for(const _ of make(m,far))yield;const to=list[far];to.d=m.d.subarray(0,m.k);to.build();to.coated=m.coated;yield;}
  if(far)for(const k of [0,1]){const from=[M.tank,M.turret][k][1],s=M.tankShade[k]; // the shadows: the same corners again, with a list of their own of where the tanks are
   s.count=from.count;s.vao=gl.createVertexArray();gl.bindVertexArray(s.vao);gl.bindBuffer(gl.ARRAY_BUFFER,from.vbo);attribs([[0,3,0],[1,3,3],[2,4,6],[3,2,10]],STRIDE,0);s.ibo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,s.ibo);attribs([[4,4,0],[5,3,4],[6,4,7],[7,4,11]],ISTRIDE,1);gl.bindVertexArray(null);}
  tankReady++;
 }
}
function forgeTanks(){
 if(tankReady>1||tankReady&&fast)return; // (the faster levels do without the close one)
 tankForge??=forgeAll();const t0=performance.now();while(tankReady<2&&(tanks.length&&!tankReady||performance.now()-t0<3))tankForge.next();
}
// ---- Drawing one. Where it is and what it does is in t; the rest is worked out from the time, so that the replay shows the same.
const tankTint=[0,0,0],tankSmoke=[rgb('#d9d6cf'),rgb('#4b4a4c'),rgb('#0e0d0d'),rgb('#d6cab2'),rgb('#a19d98')],flashCol=[[9,6.4,2.6],[3.2,1.1,.16],[0,0,0]];
// A soft cloud, lit from above and from where the sun is. (puff() in render.js is denser and has a rim: that is for the pillars of smoke.)
function cloud(x,y,z,r,alpha,col){
 if(alpha<.012)return;const c=camera;y=Math.max(y,c.cp*r*.96); // clear of the ground, or the road cuts it off in a straight line
 const ux=c.sp*c.s,uy=c.cp,uz=c.sp*c.c,L=sky.dir,nx=L[0]*.6-c.cp*c.s*.3,ny=L[1]*.6+.45,nz=L[2]*.6-c.cp*c.c*.3,l=Math.hypot(nx,ny,nz),h=alpha*.78,N=fast?6:8,turn=x*3+z*5;
 const v=(a,k,al)=>{const p=Math.cos(a)*r*k,q=Math.sin(a)*r*k;veil.vert(x+c.c*p+ux*q,y+uy*q,z-c.s*p+uz*q,nx/l,ny/l,nz/l,col[0],col[1],col[2],al);};
 for(let i=0;i<N;i++){const a=turn+i/N*tau,b=turn+(i+1)/N*tau;v(0,0,alpha);v(a,.55,h);v(b,.55,h);v(a,.55,h);v(a,1,.001);v(b,1,.001);v(a,.55,h);v(b,1,.001);v(b,.55,h);}
}
function drawTank(t){
 const alive=t.hp>0,away=(t.x-camera.x)**2+(t.z-camera.z)**2+(camera.y-2)**2,since=elapsed-t.fired,seen=inView(t.x,2,t.z,8);if(!seen&&!inView(t.x,5,t.z,24))return;
 const sy=Math.sin(t.yaw),cy=Math.cos(t.yaw),dead=alive?0:t.dead,yaw=t.turret+(alive?0:.3*(1-Math.exp(-dead*2))),rel=yaw-t.yaw,cr=Math.cos(rel),sr=Math.sin(rel),lift=t.lift||0,go=t.speed||0,left=t.left||0,right=t.right||0;
 // The shot throws the hull back on its springs, and it swings to rest. On the move it nods a little, and the engine shakes it.
 const kick=since>=0&&since<2?.085*Math.sin(since*8.5)*Math.exp(-since*3):0,run=Math.min(1,go/6),nod=alive?.007*run*Math.sin((left+right)*.62)+.0012*Math.sin(elapsed*47):0,jolt=alive?0:.05*Math.sin(dead*13)*Math.exp(-dead*4);
 const pitch=t.pitch-kick*cr+nod+jolt,roll=-t.roll+kick*sr+(alive?.004*run*Math.sin(left*.9):.012*Math.min(1,dead)),bob=alive?.012*run*Math.sin((left+right)*.8):-.03*Math.min(1,dead);
 const burnt=alive?0:Math.min(1,.25+dead*.45),open=alive?0:Math.min(1,dead*5)*(1-.12*Math.abs(Math.sin(dead*11))*Math.exp(-dead*3)),slide=since>=0&&since<1.4?.46*Math.min(1,since*30)*Math.exp(-Math.max(0,since-.06)*3.6):0,sway=.05*run*Math.sin(elapsed*9+t.id*9)+.3*kick*2;
 const n=fast||tankReady<2||away>60**2?1:0;
 if(seen){
  tankTint[0]=clamp(Math.abs(t.vl||0)/5-.4,0,1);tankTint[1]=clamp(Math.abs(t.vr||0)/5-.4,0,1);
  const p2=pitch*cr+roll*sr,r2=roll*cr-pitch*sr;
  for(const [a,b] of fastest?[[M.tank[n],M.turret[n]]]:[[M.tank[n],M.turret[n]],M.tankShade]){
   a.add(t.x,bob,t.z,t.yaw,roll,burnt,sway,tankTint,-3,left/PITCH%(trackWay.links*1e2),right/PITCH%(trackWay.links*1e2),pitch,open);b.add(t.x,bob,t.z,yaw,r2,burnt,sway,tankTint,-3,lift,slide,p2,open);}
  blob(t.x,.045,t.z,2.25,4.05,t.yaw,-.85);
  for(let i=Math.max(0,t.splats.length-4);i<t.splats.length;i++){const h=t.splats[i];coat(h.up?M.turret[n]:M.tank[n],1.1,h.up?2.52:1.68,h.x,h.z,h.dir,h.n,h.t,h.hot);}
 }
 if(fastest&&away>90**2||away>150**2)return;
 // The shot: a flash that lasts three pictures, a cloud that shoots out of the barrel and stays hanging, and dust thrown up from the street.
 if(t.muzzle&&since>=0&&since<3){
  const [mx,my,mz]=t.muzzle,dx=t.aimed?t.aimed[0]:sy,dy=t.aimed?t.aimed[1]:.2,dz=t.aimed?t.aimed[2]:cy;
  if(since<.13)flare(mx,my,mz,dx,dy,dz,1-since/.13,t.id+Math.floor(since*40));
  const N=fastest?4:fast?7:14,f=1-Math.exp(-since*3.4);
  for(let i=0;i<N;i++){const h=hash(i,t.fired,1),g=hash(i,t.fired,2)*tau,out=f*(.6+5.2*(i/N)*(.7+.6*h)),w=f*(.35+.6*h),r=.35+(.75+1.2*h)*f+.4*since,a=.72*(1-since/3)**1.5*(1-.4*i/N);
   cloud(mx+dx*out+Math.cos(g)*w+since*since*.25,my+dy*out+Math.sin(g)*w+since*.35,mz+dz*out+Math.sin(g*1.7)*w,r,a,mixColor(tankSmoke[4],tankSmoke[0],Math.min(1,.4*h+since)));}
  if(!fast&&since<1.8)for(let i=0;i<10;i++){const g=(i+hash(i,t.fired,3))/10*tau,out=1.2+3.2*f;cloud(t.x+Math.sin(yaw)*3.4+Math.cos(g)*out,.4+.6*f,t.z+Math.cos(yaw)*3.4+Math.sin(g)*out,.5+1*f,.3*(1-since/1.8)*Math.min(1,since*14),tankSmoke[3]);}
 }
 if(alive){
  const at=(x,z)=>[t.x+x*cy+z*sy,t.z-x*sy+z*cy],heavy=t.exhaust||0,N=fastest?2:fast?3:5;
  // Diesel smoke out of both sides at the back: hardly to be seen when it rolls along, black when it pulls away. It stays behind where it came out.
  if(away<100**2)for(const s of [-1,1])for(let i=0;i<N;i++){const f=(elapsed*.6+i/N+(s>0?.09:0))%1,[x,z]=at(s*(1.28+.15*f),-3.55-f*(go*.95+.8));cloud(x+.4*f*Math.sin(i*2.4),1.42+f*(1.1+1.6*heavy),z+.4*f*Math.cos(i*2.4),.2+(.6+.8*heavy)*f,(.12+.78*heavy)*(1-f)**1.1*Math.min(1,f*12),mixColor(tankSmoke[2],tankSmoke[1],f*(1.2-heavy)));}
  // Dust behind the tracks. Each puff belongs to a place on the street, and gets there as the tank passes it.
  const pivot=Math.abs((t.vl||0)-(t.vr||0))>.6;
  if(go>1&&away<80**2)for(const s of [-1,1]){const step=fast?1.5:.85,d=(left+right)*.5+s*.3,k0=Math.floor(d/step),M1=fastest?2:fast?3:6;
   for(let i=0;i<M1;i++){const back=d-(k0-i)*step,f=back/(step*M1),h=hash(k0-i,s,5),[x,z]=at(s*(1.53+.35*f*(h-.2)),-3.05-back);const r=.32+.95*f*(.6+.8*h);cloud(x,.62*r+.35*f*h,z,r,.62*Math.min(1,go/6)*(1-f)**1.3*Math.min(1,back*3)*(.5+h),tankSmoke[3]);}}
  else if(pivot&&away<80**2)for(const s of [-1,1])for(const e of [-1,1])for(let i=0;i<(fast?1:3);i++){const f=(elapsed*1.1+i/3+.17*(s+e))%1,[x,z]=at(s*(1.6+.7*f),e*(2.1+.5*f));cloud(x,.2+.6*f,z,.28+.7*f,.42*(1-f)*Math.min(1,f*6),tankSmoke[3]);}
 }else{ // black smoke out of the hatches and the engine, and for a while flames
  const at=(x,z,a)=>[t.x+x*Math.cos(a)+z*Math.sin(a),t.z-x*Math.sin(a)+z*Math.cos(a)],[ax,az]=at(-.6,-.3,yaw),[bx,bz]=at(.73,-2.7,t.yaw),grow=Math.min(1,.25+dead*.6);
  smokeColumn(ax,2.6,az,dead+7,t.id,1.9*grow);smokeColumn(bx,1.7,bz,dead+7,t.id+3,1.15*grow);
  if(dead<14){const k=Math.min(1,dead*4)*Math.min(1,(14-dead)/5),[cx,cz]=at(.62,-.42,yaw);blaze(ax,2.5,az,.34*k,1.5*k,t.id);blaze(cx,2.5,cz,.3*k,1.1*k,t.id+1);blaze(bx,1.66,bz,.42*k,1.2*k,t.id+2);}
 }
}
// Light added on top (the batch glow): the flash of the gun, as a long tongue and a star across it, and flames that lick upwards. They face the camera.
const flamePts=[[0,0,0],[0,0,0],[0,0,0]],upNor=[[0,1,0],[0,1,0],[0,1,0]];
function tongue(x,y,z,dx,dy,dz,wide,k,hot=0){ // a drop of light from x,y,z along d, `wide` metres to each side of that at its thickest
 const ex=camera.x-x,ey=camera.y-y,ez=camera.z-z;let ux=dy*ez-dz*ey,uy=dz*ex-dx*ez,uz=dx*ey-dy*ex;const l=Math.hypot(ux,uy,uz)||1;ux*=wide/l;uy*=wide/l;uz*=wide/l;
 const c=flashCol[hot].map(v=>v*k),e=flashCol[1].map(v=>v*k*.45),o=flashCol[2],P=(f,w)=>[x+dx*f+ux*w,y+dy*f+uy*w,z+dz*f+uz*w],A=P(.24,0),ring=[P(-.05,0),P(.05,.7),P(.26,1),P(.6,.55),P(1,0),P(.6,-.55),P(.26,-1),P(.05,-.7)],inner=[P(.02,0),P(.1,.32),P(.26,.45),P(.45,.25),P(.62,0),P(.45,-.25),P(.26,-.45),P(.1,-.32)];
 for(let i=0;i<8;i++){const j=(i+1)%8;glow.smooth([A,inner[i],inner[j]],upNor,[c,e,e]);glow.smooth([inner[i],ring[i],ring[j]],upNor,[e,o,o]);glow.smooth([inner[i],ring[j],inner[j]],upNor,[e,o,e]);}
}
function halo(x,y,z,r,k){ // a round soft light
 const c=camera,ux=c.sp*c.s,uy=c.cp,uz=c.sp*c.c,P=(a,q)=>{const u=Math.cos(a)*q,v=Math.sin(a)*q;return [x+c.c*u+ux*v,y+uy*v,z-c.s*u+uz*v];},m=[x,y,z],c0=flashCol[0].map(v=>v*k),c1=flashCol[1].map(v=>v*k*.4),c2=flashCol[1].map(v=>v*k*.055),o=flashCol[2];
 for(let i=0;i<14;i++){const a=i/14*tau,b=(i+1)/14*tau,p=P(a,r*.25),q=P(b,r*.25),s=P(a,r*.55),t=P(b,r*.55),u=P(a,r),v=P(b,r);glow.smooth([m,p,q],upNor,[c0,c1,c1]);glow.smooth([p,s,t],upNor,[c1,c2,c2]);glow.smooth([p,t,q],upNor,[c1,c2,c1]);glow.smooth([s,u,v],upNor,[c2,o,o]);glow.smooth([s,v,t],upNor,[c2,o,c2]);}
}
function flare(x,y,z,dx,dy,dz,k,seed){ // k: 1 at the bang, 0 when it is over
 const long=1.6+3.2*k;halo(x+dx*.5,y+dy*.5,z+dz*.5,1+1.7*k,.55*k+.1);tongue(x,y,z,dx*long,dy*long,dz*long,.5+.45*k,.5*k+.2);tongue(x,y,z,dx*long*.55,dy*long*.55,dz*long*.55,.8+.5*k,.3*k,1);
 for(let i=0;i<7;i++){const a=(i+.8*hash(i,seed,4))/7*tau,l=(.6+1.1*hash(i,seed,3))*(.5+k),u=Math.cos(a)*l,v=Math.sin(a)*l,on=.5+.9*hash(i,seed,2);tongue(x,y,z,dz*u+dx*on,v+dy*on,-dx*u+dz*on,.16+.2*hash(i,seed,1),.3*k,1);}
}
function blaze(x,y,z,r,h,seed){ // tongues that come and go, each on its own time
 for(let i=0;i<7;i++){const f=(elapsed*(1.5+.5*hash(i,seed,5))+hash(i,seed,6))%1,a=hash(i,seed,7)*tau,o=r*.75*hash(i,seed,8),l=h*(.35+.65*hash(i,seed,9))*(.45+.75*Math.sin(f*Math.PI));
  tongue(x+Math.cos(a)*o,y-.15+f*h*.35,z+Math.sin(a)*o,.3*l*Math.sin(elapsed*6+i*2),l,.24*l*Math.cos(elapsed*5+i),r*(.34+.25*(1-f)),.16*Math.sin(f*Math.PI),1);}
}
