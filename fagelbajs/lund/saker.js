'use strict';
// The rules of the game, for a town that is not made of squares: what the bird, the stains, the chili and the food meet in Lund, and the small things that stand about there.
// Everything here wraps what is there already: first the real houses and streets, then, for anything else, the function as it was.
// ---- The way along streets and pavements: a point every five metres, by square.
const lundWays=(()=>{
 const road=new Map(),foot=new Map(),lay=(map,line,what)=>{for(let k=2;k<line.length;k+=2){const ax=line[k-2],az=line[k-1],bx=line[k],bz=line[k+1],n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/5));
  for(let q=0;q<n;q++){const x=mix(ax,bx,(q+.5)/n),z=mix(az,bz,(q+.5)/n),key=Math.floor(x/tile)+','+Math.floor(z/tile);if(!map.has(key))map.set(key,[]);map.get(key).push([x,z,what]);}}};
 for(const s of LUND.streets)lay(road,s.line,s);for(const p of LUND.paths)if(p.kind!==3&&p.kind!==4)lay(foot,p.line,p);
 const near=(map,x,z)=>{const i=Math.floor(x/tile),j=Math.floor(z/tile),out=[];for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)out.push(...map.get(a+','+b)||[]);return out;};
 const pick=(map,x,z)=>{const l=near(map,x,z);return l.length?l[Math.floor(Math.random()*l.length)]:null;};
 return {street:(x,z)=>pick(road,x,z),walk:(x,z)=>pick(foot,x,z),nearest(x,z){let best=null,least=70*70;for(const q of near(road,x,z)){const d=(q[0]-x)**2+(q[1]-z)**2;if(d<least&&q[2].name){least=d;best=q;}}return best;}};
})();
// The places that everybody knows by name, [name, x, z, how far they reach].
const lundPlaces=[['Lundagård',36,8,52],['Domkyrkoplatsen',-22,-150,30],['Krafts torg',87,-121,26],['Stortorget',-30,-251,40],['Mårtenstorget',161,-366,62],['Clemenstorget',-306,248,46],['Bantorget',-323,-131,48],['Stadsparken',-420,-560,170],['Botaniska trädgården',599,-90,105],['Lund C',-352,95,55],['Tegnérsplatsen',119,-33,22],['Petriplatsen',-79,157,24],['Knut den stores torg',-314,36,30],['Botulfsplatsen',30,-355,30],['Helgonabacken',256,390,60]];
placeName=()=>{for(const [name,x,z,r] of lundPlaces)if(Math.hypot(bird.x-x,bird.z-z)<r)return name;const q=lundWays.nearest(bird.x,bird.z);return q?q[2].name+' '+(1+Math.floor(hash(Math.round(q[0]/14),Math.round(q[1]/14),6)*60)):'Lund';};
// ---- Walls and roofs.
const wallOf=(x,z,most)=>{let best=null,least=most;for(const h of housesAt(x,z)){if(x<h.x0-most||x>h.x1+most||z<h.z0-most||z>h.z1+most)continue;const d=Math.abs(houseEdge(h,x,z).d);if(d<least){least=d;best=h;}}return best;};
{const old=wallAt;wallAt=(x,y,z)=>{
  const h=wallOf(x,z,.45);if(h){const E=houseEdge(h,x,z);if(y<=wallTop(h,E.x,E.z,E.nx,E.nz)-.15){const l=E.to,k=E.k,p=h.ring,dx=p[l*2]-p[k*2],dz=p[l*2+1]-p[k*2+1],e=Math.hypot(dx,dz)||1,nx=dz/e,nz=-dx/e;return {yaw:Math.atan2(nx,nz),x:E.x+nx*.03,z:E.z+nz*.03};}}
  return old(x,y,z);};}
{const old=wallContact;wallContact=(b,radius)=>{
  let hit=null;for(const h of housesAt(b.x,b.z)){
   if(b.x<h.x0-radius||b.x>h.x1+radius||b.z<h.z0-radius||b.z>h.z1+radius||b.y>h.eave+h.rise+radius)continue;
   const E=houseEdge(h,b.x,b.z),side=radius-E.d;if(side<0)continue;
   const inside=E.d<0,over=inside?roofHigh(h,b.x,b.z):wallTop(h,E.x,E.z,E.nx,E.nz),ny=slopeAt[1]||1,top=(over+radius-b.y)*(inside?ny:1);if(over<0||top<0)continue;
   const q=top<side?{n:inside?[slopeAt[0],ny,slopeAt[2]]:[0,1,0],depth:top}:{n:[E.nx,0,E.nz],depth:side};if(!hit||q.depth>hit.depth)hit=q;
  }
  if(hit){hit.ground=false;hit.cause=undefined;return hit;}
  return old(b,radius);};}
{const old=layAt;layAt=(x,y,z)=>{
  if(y>=.3)for(const h of housesAt(x,z)){if(Math.abs(y-roofHigh(h,x,z))>.8)continue;const g=[-slopeAt[0]/slopeAt[1],-slopeAt[2]/slopeAt[1]];g.edge=[h.x0,h.x1,h.z0,h.z1];return g;}
  return old(x,y,z);};}
{const old=supportAt;supportAt=(x,z)=>{let top=old(x,z);for(const h of housesAt(x,z)){const y=roofHigh(h,x,z);if(y>top&&y<bird.y+1)top=y;}return top;};}
{const old=groundUnder;groundUnder=(b,ahead)=>{let top=old(b,ahead);const s=Math.sin(b.angle),c=Math.cos(b.angle);for(let k=0;k<4;k++){const x=b.x+s*ahead*k/3,z=b.z+c*ahead*k/3;for(const h of housesAt(x,z)){const y=roofHigh(h,x,z);if(y>top&&y<b.y-.3)top=y;}}return top;};}
{const old=layStain;layStain=s=>{
  const r=old(s);if(s.wall===undefined||s.y<.3)return r;const h=wallOf(s.x,s.z,.6);if(!h)return r;
  const E=houseEdge(h,s.x,s.z),p=h.ring,sn=Math.sin(s.wall),cs=Math.cos(s.wall),u=k=>(p[k*2]-s.x)*cs-(p[k*2+1]-s.z)*sn,a=u(E.k),b=u(E.to);r.set([Math.min(a,b),Math.max(a,b),-s.y,wallTop(h,s.x,s.z,E.nx,E.nz)-s.y],12);return r;};}
// ---- What stands on the roofs: worked out once for each house. [list, x, y, z, yaw, width, height, depth, colour, seed]; x,z is its corner, as the models want it.
const roofThings=h=>h.onRoof||(h.onRoof=(()=>{
 const out=[],R=n=>hash(h.id,n,71),set=(list,x,y,z,yaw,w,t,d,col,wall,roof,n)=>{const s=Math.sin(yaw),c=Math.cos(yaw);out.push([list,x-w/2*c-d/2*s,y,z+w/2*s-d/2*c,yaw,w,t,d,col,houseSeed(wall,roof,R(n)),x,z]);};
 if(h.eave<3.2||h.made)return out;const T=h.tops,I=h.tris;
 if(h.faces){ // chimneys beside the ridge
  if(h.wall===WALL.metal)return out;const seen=new Set();let n=0;for(let k=0;k<h.gable;k+=3)for(let q=0;q<3;q++){
   const a=I[k+q],b=I[k+(q+1)%3],key=Math.min(a,b)*1000+Math.max(a,b);if(seen.has(key))continue;seen.add(key);if(T[a*3+2]<h.rise*.75||T[b*3+2]<h.rise*.75||h.rise<1)continue;
   const dx=T[b*3]-T[a*3],dz=T[b*3+1]-T[a*3+1],l=Math.hypot(dx,dz);if(l<3)continue;const m=Math.max(1,Math.round(l/13)),yaw=Math.atan2(dx,dz);
   for(let c=0;c<m&&n<7;c++,n++){if(R(n+3)<.18)continue;const t=(c+.5+.5*(R(n+11)-.5))/m,off=(R(n+19)<.5?-1:1)*.75,x=T[a*3]+dx*t+off*dz/l,z=T[a*3+1]+dz*t-off*dx/l,y=roofHigh(h,x,z);if(y<0)continue;set(n?'more':'roofs',x,y-.6,z,yaw,.62,1.75+.35*R(n+27),.85+.5*R(n+31),h.wall===1||R(1)<.5?roofTone.clay:roofTone.chalk,WALL.chimney,ROOF.chimney,n+40);}}
  return out;}
 const w=h.x1-h.x0,d=h.z1-h.z0,size=w*d,want=size<45?1:size<140?2:size<500?4:7;let yaw=0,long=0;for(let k=0;k<h.ends[0];k++){const q=(k+1)%h.ends[0],x=h.ring[q*2]-h.ring[k*2],z=h.ring[q*2+1]-h.ring[k*2+1],l=Math.hypot(x,z);if(l>long){long=l;yaw=Math.atan2(x,z);}}
 const taken=[];for(let n=0,k=0;n<want&&k<want*5;k++){
  const x=h.x0+w*R(k+50),z=h.z0+d*R(k+90),big=n%3===0&&size>70,r=big?1.9:1;if(houseEdge(h,x,z).d>-r-.6||taken.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+r+.5))continue;taken.push([x,z,r]);n++;
  if(big)set('roofs',x,h.eave,z,yaw,1.5+1.2*R(k),1+.5*R(k+5),2+1.2*R(k+6),R(2)<.5?roofTone.pale:roofTone.metal,WALL.machine,ROOF.machine,k);
  else if(n%3===1)out.push(['vent',x,h.eave,z,yaw,1,1,1,WHITE,0,x,z]);else set('more',x,h.eave,z,yaw,1.15,.34,1.7,roofTone.pale,WALL.metal,ROOF.skylight,k);}
 return out;
})());
dressBlock=(b,put)=>{let top=8;for(const h of b.houses){top=Math.max(top,h.eave+h.rise+2);for(const [list,x,y,z,yaw,w,t,d,col,seed,cx,cz] of roofThings(h))if(Math.floor(cx/tile)===b.i&&Math.floor(cz/tile)===b.j)put(list,x,y,z,yaw,w,t,d,col,1,seed);}return top;};
// ---- And in the streets: bicycles in their hundreds, bollards, walls, hedges and fences.
const slabTone=[rgb('#8d8478'),hedge,rgb('#23282a')];
dressStreet=(b,put)=>{
 const slab=(x,z,yaw,w,l,y,t,col,mat,a0=0)=>{const s=Math.sin(yaw),c=Math.cos(yaw);put('low',x-w/2*c-l/2*s,y,z+w/2*s-l/2*c,yaw,w,t,l,col,mat,a0);};
 for(const w of b.walls){
  if(w.kind===0){slab(w.x,w.z,w.yaw,.34,w.l,0,w.h,slabTone[0],MADE,STONE);slab(w.x,w.z,w.yaw,.44,w.l+.05,w.h,.09,slabTone[0],MADE,CONCRETE);}
  else if(w.kind===1)slab(w.x,w.z,w.yaw,.72,w.l+.1,0,w.h,hedge,4,hash(w.x,w.z,3));
  else{slab(w.x,w.z,w.yaw,.05,w.l,w.h-.08,.06,slabTone[2],0);slab(w.x,w.z,w.yaw,.04,w.l,.16,.05,slabTone[2],0);const n=Math.max(2,Math.round(w.l/1.5));for(let k=0;k<n;k++){const t=(k+.5)/n*w.l-w.l/2;slab(w.x+Math.sin(w.yaw)*t,w.z+Math.cos(w.yaw)*t,w.yaw,.06,.06,0,w.h,slabTone[2],0);}}
 }
 for(const t of b.things){
  if(t.kind===2)put('bikes',t.x,0,t.z,t.yaw);
  else if(t.kind===1)slab(t.x,t.z,t.yaw,.16,.16,0,.82,slabTone[2],0);
 }
};
{const old=block;block=(i,j)=>{const b=old(i,j);if(!b.dressed){b.dressed=true;for(const t of b.things)if(t.kind===5)b.extra.push(['fountain',t.x,0,t.z,t.yaw,1,1,1,0]);else if(t.kind===10)b.extra.push(['flag',t.x,0,t.z,t.yaw,1,1,1,0]);}return b;};}
Object.assign(thingKinds,{wall:[1.2,'Muren vann.'],fence:[1.35,'Staketet vann.']});
{const old=thingsIn;thingsIn=b=>{const q=old(b);if(!q.lund){q.lund=true;for(const o of q.street)if(o.kind==='hedge'&&o.w<.3){const [kind,[soft,cause]]=o.w>.1&&o.d>.1?['wall',thingKinds.wall]:['fence',thingKinds.fence];Object.assign(o,{kind,soft,cause:o.d<.12&&o.w>.07?thingKinds.bollard[1]:cause});}}return q;};}
warmOver=b=>{
 if(b.warm!==undefined)return b.warm;b.warm=null;if(hash(b.i,b.j,611)>warmAir.share)return null;
 const at=[];for(const h of b.houses)if(h.eave+h.rise<warmAir.top-24)for(const [list,,y,,,w,t,d,,seed,cx,cz] of roofThings(h))if(Math.floor(cx/tile)===b.i&&Math.floor(cz/tile)===b.j){const wall=Math.floor(seed)%16;if(list!=='vent'&&(wall===WALL.chimney||wall===WALL.machine))at.push([cx,y+t,cz,Math.min(.3,.3*Math.min(w,d))]);}
 if(!at.length)return null;const [x,y,z,flue]=at[Math.floor(hash(b.i,b.j,612)*at.length)];return b.warm={x,z,flue,y0:y,y1:Math.min(warmAir.top,y+warmAir.tall),seed:hash(b.i,b.j,613)};
};
// ---- Chili and food turn up over real roofs, streets and squares.
chiliSpots.tak.find=(x,z)=>{const l=housesAt(x,z).filter(h=>h.eave>5&&h.eave+h.rise<48),h=l[Math.floor(Math.random()*l.length)];if(!h)return null;for(let k=0;k<6;k++){const a=between(h.x0,h.x1),c=between(h.z0,h.z1),y=roofHigh(h,a,c);if(y>0)return [a,y+between(2.6,4.6),c];}return null;};
chiliSpots.gata.find=(x,z)=>{const q=lundWays.street(x,z);return q?[q[0],between(2.6,5.5),q[1]]:null;};
chiliSpots.bro.often=0;chiliSpots.bro.find=()=>null;
foodSpot=(x,z)=>{
 if(Math.random()<.2){const l=housesAt(x,z).filter(h=>!h.faces&&h.eave>4&&h.eave<30),h=l[Math.floor(Math.random()*l.length)];if(h)for(let k=0;k<5;k++){const a=between(h.x0,h.x1),c=between(h.z0,h.z1);if(houseEdge(h,a,c).d<-1.6)return [a,h.eave,c];}}
 const q=lundWays.walk(x,z);return q?[q[0],0,q[1]]:null;
};
// ---- What Lund does without, for now: boats, marches and concerts, and the lights over the crossings of the made-up town.
floatBoats=()=>{boats.length=0;};updateEvent=()=>{};updateTanks=()=>{tanks=[];};drawSignals=()=>{};
// ---- Where the flight begins, and where the map ends: there the wind turns the bird round.
const lundStart=[-88,-236,31],lundLimit=[LUND.area[0]+130,LUND.area[1]+130,LUND.area[2]-130,LUND.area[3]-130];
{const old=reset;reset=()=>{old();bird.x=lundStart[0];bird.z=lundStart[1];bird.y=lundStart[2];bird.angle=Math.atan2(-14-bird.x,-96-bird.z);};}
let edgeSaid=-99;
{const old=updateWarmth;updateWarmth=dt=>{
  old(dt);const b=bird,out=Math.max(lundLimit[0]-b.x,b.x-lundLimit[2],lundLimit[1]-b.z,b.z-lundLimit[3]);if(out<0)return;
  const home=wrap(Math.atan2(-b.x,60-b.z)-b.angle+Math.PI,tau)-Math.PI;b.angle+=clamp(home,-1,1)*dt*clamp(out/30,.2,2.2);if(elapsed-edgeSaid>9){edgeSaid=elapsed;banner('HÄR SLUTAR LUND','Vinden vänder dig hem igen','',2);}
 };}
{const old=postSigns;postSigns=()=>{old();if(state!=='pause')$('place').textContent='Lund, provbana';};}
board=()=>scores;
reset();
// ---- The bicycles that somebody rides, and those that have been left lying beside whoever fell off. Where saddle, pedals and handlebars are is what the riders' limbs go by (lund/cyklister.js).
{const dark=rgb('#33241a'),chrome=rgb('#9aa0a3'),bike=down=>{const m=new Mesh(),tyre=rgb('#17181a'),A=([x,y,z])=>down?[y+.35,.06+x*.9+.05*y,z]:[x,y,z],P=(y,z,x=0)=>A([x,y,z]);
  for(const z of [-.55,.55]){for(let i=0;i<14;i++){const at=(k,r)=>P(.34+r*Math.sin(k*tau/14),z+r*Math.cos(k*tau/14));m.quad(at(i,.34),at(i+1,.34),at(i+1,.285),at(i,.285),tyre);}
   for(let i=0;i<5;i++){const at=(k,x)=>{const a=(z<0?.3:.5)+k*.5;return P(.34+.375*Math.sin(a),z+.375*Math.cos(a),x);};m.quad(at(i,-.03),at(i,.03),at(i+1,.03),at(i+1,-.03),WHITE,1);} // the mudguards, in the colour of the frame
   for(const k of [0,1,2])m.beam(P(.34+.28*Math.sin(k*1.047+.4),z+.28*Math.cos(k*1.047+.4)),P(.34-.28*Math.sin(k*1.047+.4),z-.28*Math.cos(k*1.047+.4)),.006,chrome);}
  for(const [a,b] of [[P(.34,-.55),P(.32,-.06)],[P(.32,-.06),P(.84,.4)],[P(.88,-.23),P(.32,-.06)],[P(.62,.21),P(.66,-.16)],[P(1.0,.36),P(.34,.55)],[P(.34,-.55),P(.72,-.18)]])m.beam(a,b,.022,WHITE,1);
  m.beam(P(1.0,.36),P(1.07,.3),.018,chrome);bar(m,P(1.07,.27,-.27),P(1.07,.27,.27),.02,iron);
  if(!down){m.box(-.075,.88,-.36,.075,.94,-.1,dark);m.box(-.18,.7,.47,.18,.93,.77,paleWood);m.box(-.06,.7,-.86,.06,.73,-.3,iron);m.box(-.03,.66,-.89,.03,.74,-.86,rgb('#c22a22'));}else bar(m,P(.91,-.35),P(.91,-.11),.06,dark);
  return m.build();},up=bike(false),flat=bike(true),paint=['#1f262b','#7d2b25','#2c5a63','#b9b29f','#c8a23a','#3d6b3a'].map(rgb);
 const crank=(()=>{const m=new Mesh();for(const s of [-1,1]){m.box(Math.min(s*.05,s*.075),s<0?0:-.165,-.014,Math.max(s*.05,s*.075),s<0?.165:0,.014,chrome);m.box(Math.min(s*.06,s*.16),s*-.165-.014,-.05,Math.max(s*.06,s*.16),s*-.165+.014,.05,iron);}return m.build();})(); // (the left one is up when the step begins)
 for(const m of [up,flat,crank]){moving.push(m);solidScene.push(m);if(m!==crank)shadowCasters.push(m);}
 const old=otherBirds.fill;otherBirds.fill=()=>{old.call(otherBirds);for(const h of people){if(!h.bike)continue;const f=h.left,far=Math.max(Math.abs(h.x-camera.x),Math.abs(h.z-camera.z));if(far>95||!inView(h.x,1,h.z,3))continue;const c=paint[Math.floor(h.phase*31)%paint.length],k=.93+.14*hash(h.phase,3,7);
   if(f){flat.add(f[0]+.6*Math.cos(f[2]),0,f[1]-.6*Math.sin(f[2]),f[2],1,1,1,c);continue;}
   const g=strides.get(h.id),yaw=g?.yaw??h.yaw;up.add(h.x,0,h.z,yaw,k,k,k,c);if(g&&far<45)crank.add(h.x-.06*k*Math.sin(yaw),.32*k,h.z-.06*k*Math.cos(yaw),yaw,k,k,k,c,0,0,0,g.walk);}};
 // Nobody rides in a long skirt or with bags in their hand; a third of them wear a helmet, and many have what they need on their back.
 const dressed=outfit;outfit=h=>{const f=dressed(h);if(!h.bike||f.rides)return f;f.rides=true;f.prop=0;let w=f.code-8;const R=n=>hash(h.phase,n,733),put=(at,size,v)=>{w=w&~((1<<size)-1<<at)|v<<at;};
  if((w>>13&3)>1)put(13,2,R(1)<.5?1:0);if(R(2)<.34)put(10,3,4);else if((w>>10&7)>4&&(w>>10&7)!==6)put(10,3,R(3)<.5?1:2);if(R(4)<.45)put(16,2,1);else if((w>>16&3)===3)put(16,2,0);put(21,1,0);f.code=8+w;return f;};
}
busPaint.splice(0,9,rgb('#4c9f38'));

// ---- The statues: those of the map, and Tegnér on the square that bears that name. One to a block, as the rules want it.
const lundStatues=(()=>{const m=new Map();for(const [x,z] of [[119,-33],...LUND.things.filter(t=>t.kind===9).map(t=>[t.x,t.z])]){const key=Math.floor(x/tile)+','+Math.floor(z/tile);if(!m.has(key)&&!housesAt(x,z).some(h=>houseEdge(h,x,z).d<1.6))m.set(key,[x,z]);}return m;})();
{const old=block;block=(i,j)=>{const b=old(i,j);if(!b.carved){b.carved=true;const s=lundStatues.get(i+','+j);if(s){b.statue=s;b.blds.push([s[0]-.9,s[1]-.9,1.8,1.8,5.6,-1,0]);}}return b;};}
{const old=thingsIn;thingsIn=b=>{const s=b.statue;b.statue=null;const q=old(b);b.statue=s;return q;};} // (without the bollards of the ordinary squares)
// Missions that cannot be done here are not given: nothing happens in the streets of Lund yet.
{const not=new Set(['event']),keep=t=>!not.has(t[0]);goalLists[2]=goalLists[2].filter(keep);goals.later=goals.later.filter(keep);if(not.has(goals.now[2]?.k))goals.now[2]=nextGoal(2);}
// The statues stand by themselves here, not in the middle of a square of bollards: made anew without them, in the place of those that the renderer knows.
{const tube=Mesh.prototype.tube;Mesh.prototype.tube=function(x,y,t,z,...q){return Math.abs(x)>6||Math.abs(z)>6?this:tube.call(this,x,y,t,z,...q);};Object.assign(M.statue,statueMesh());Object.assign(M.plain.statue,statueMesh(1));Mesh.prototype.tube=tube;}
// The crosses that count for those who aim well: [square it is told in, x, foot, z, how large]. (A square holds only one, so one of the two of the cathedral is told in the square beside.)
const lundCrosses=[['-1,-3',-26.7,53,-106.5,.8],['-1,-2',-18.8,53,-85.1,.8],['0,12',30.5,70.4,508,.7]];
{const old=block;block=(i,j)=>{const b=old(i,j);if(b.cross===undefined){const q=lundCrosses.find(c=>c[0]===b.key);b.cross=q?q.slice(1):null;}return b;};}
