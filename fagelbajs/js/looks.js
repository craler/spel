'use strict';
// ---- Garderoben: things for the dove to wear, unlocked by playing and kept in this browser.
const looksLive=true; // false hides the wardrobe and everything worn
// On the test site (raw.githack.com) there is a button that unlocks everything, for trying the looks out.
let unlockAll=false;try{unlockAll=testSite&&localStorage.getItem('fagelbajs.unlockAll')==='yes';}catch{}
// Lifetime progress, saved on this device: points over all flights, the most stars reached, events completed, and (added
// as they are first counted) people hit, cars crashed, chilis eaten and the best score reached with every feather left.
let stats={total:0,maxStars:0,events:0};
for(const [k,v] of Object.entries(save.json('stats',{})))if(Number.isFinite(v))stats[k]=v;
function saveStats(){try{localStorage.setItem('fagelbajs.stats',JSON.stringify(stats));}catch{}}
// rarity: 1 vanlig, 2 ovanlig, 3 sällsynt, 4 episk, 5 legendarisk. have() gives how far along the requirement is: [now, needed].
const lookList=[
 {id:'keps',name:'Röd keps',slot:'head',rarity:1,about:'Upphittad på en bänk. Luktar varmkorv.',need:'Flyg en gång',have:()=>[Math.min(flights,1),1]},
 {id:'mossa',name:'Stickad mössa',slot:'head',rarity:1,about:'Stickad av någons mormor. Hon vill veta om duvan fryser.',need:'Träffa 50 fotgängare totalt',have:()=>[stats.hits||0,50]},
 {id:'party',name:'Partyhatt',slot:'head',rarity:2,about:'Kvarglömd på ett kalas. Tårtan är också borta.',need:'Klara en händelse på torget',have:()=>[Math.min(stats.events,1),1]},
 {id:'kock',name:'Kockmössa',slot:'head',rarity:2,about:'Köket har saknat den sedan soppan i tisdags.',need:'Ät tre chili',have:()=>[Math.min(stats.chilis||0,3),3]},
 {id:'pannband',name:'Ninjapannband',slot:'head',rarity:3,about:'Ingen såg vem som tappade det. Troligen en ninja.',need:'Bedriften Kombokung (kombo ×8)',have:()=>[+done.has('combo'),1]},
 {id:'cowboy',name:'Cowboyhatt',slot:'head',rarity:3,about:'Inlämnad av en häst.',need:'Krocka 50 bilar totalt',have:()=>[stats.cars||0,50]},
 {id:'hatt',name:'Hög hatt',slot:'head',rarity:4,about:'Det låg en kanin i den. Kaninen är utlämnad.',need:'Bedriften Objuden gäst',have:()=>[+done.has('wedding'),1]},
 {id:'viking',name:'Vikingahjälm',slot:'head',rarity:4,about:'Har legat här i tusen år. Ingen har frågat.',need:'Bedriften Pansarknäckare (slå ut en stridsvagn)',have:()=>[+done.has('tank'),1]},
 {id:'krona',name:'Krona',slot:'head',rarity:5,about:'Äkta guld, enligt kvittot. Kvittot är handskrivet.',need:'Nå fem stjärnor',have:()=>[Math.min(stats.maxStars,5),5]},
 {id:'gloria',name:'Gloria',slot:'head',rarity:5,about:'Svävar. Går inte att lägga på hyllan.',need:'300 poäng i en flygning innan du tappar en fjäder',have:()=>[Math.min(stats.clean||0,300),300]},
 {id:'bio',name:'3D-glasögon',slot:'eyes',rarity:2,about:'Kvarglömda på bion. Filmen var i 2D.',need:'Flyg fem gånger',have:()=>[Math.min(flights,5),5]},
 {id:'lapp',name:'Ögonlapp',slot:'eyes',rarity:3,about:'Passar ett öga i taget. Papegoja ingår inte.',need:'Bedriften Hökdansen (få höken att missa)',have:()=>[+done.has('hawk'),1]},
 {id:'brillor',name:'Pilotglasögon',slot:'eyes',rarity:3,about:'Kvarglömda i en cockpit. Planet landade ändå.',need:'Nå tre stjärnor',have:()=>[Math.min(stats.maxStars,3),3]},
 {id:'monokel',name:'Monokel',slot:'eyes',rarity:4,about:'Andra halvan av glasögonen har inte hittats.',need:'Nå fyra stjärnor',have:()=>[Math.min(stats.maxStars,4),4]},
 {id:'halsduk',name:'Halsduk',slot:'neck',rarity:2,about:'Fastnade i en rulltrappa. Rulltrappan mår bra.',need:'1 000 poäng totalt',have:()=>[stats.total,1000]},
 {id:'fluga',name:'Fluga',slot:'neck',rarity:2,about:'Inskriven som insekt. Felet är rättat.',need:'Bedriften Kulturfiende (pricka statyn)',have:()=>[+done.has('statue'),1]},
 {id:'slips',name:'Slips',slot:'neck',rarity:3,about:'Från ett kontor. Luktar måndag.',need:'Klara fem händelser på torget',have:()=>[Math.min(stats.events,5),5]},
 {id:'kedja',name:'Guldkedja',slot:'neck',rarity:4,about:'Väger mer än duvan. Duvan säger att det är lugnt.',need:'5 000 poäng totalt',have:()=>[stats.total,5000]},
 {id:'ryggsack',name:'Ryggsäck',slot:'back',rarity:2,about:'Innehåller en banan från i våras.',need:'Bedriften Plåtskadan (fem bilar på en flygning)',have:()=>[+done.has('cars'),1]},
 {id:'mantel',name:'Röd mantel',slot:'back',rarity:4,about:'Hjälten vill vara anonym och fryser.',need:'Flyg tio gånger',have:()=>[Math.min(flights,10),10]},
 {id:'jetpack',name:'Jetpack',slot:'back',rarity:5,about:'Provades inomhus. Därför saknas taket.',need:'25 000 poäng totalt',have:()=>[stats.total,25000]},
 {id:'gift',name:'Giftgrönt',slot:'poop',rarity:2,about:'Miljökontoret har varit här. De gick igen.',need:'Bedriften Halkbana (få en bil att halka)',have:()=>[+done.has('slip'),1]},
 {id:'blabar',name:'Blåbärsbajs',slot:'poop',rarity:2,about:'Duvan säger att det bara var ett blåbär.',need:'Träffa 200 fotgängare totalt',have:()=>[stats.hits||0,200]},
 {id:'regnbage',name:'Regnbågsbajs',slot:'poop',rarity:3,about:'Veterinären har slutat svara i telefon.',need:'Ät fem chili',have:()=>[Math.min(stats.chilis||0,5),5]},
 {id:'guld',name:'Guldbajs',slot:'poop',rarity:5,about:'Banken har tackat nej två gånger.',need:'10 000 poäng totalt',have:()=>[stats.total,10000]},
];
const lookSlots=[['head','Huvud'],['eyes','Ögon'],['neck','Hals'],['back','Rygg'],['poop','Bajs']];
const rarityNames=['','Vanlig','Ovanlig','Sällsynt','Episk','Legendarisk'];
let worn=save.json('look',{});
const unlocked=l=>{if(unlockAll)return true;const [a,b]=l.have();return a>=b;};
// tryOn is what the wardrobe is showing on the bird right now, slot by slot: it also lets a locked thing be looked at.
let tryOn=null;
function wearing(slot){
 if(!looksLive)return null;
 if(tryOn&&slot in tryOn)return tryOn[slot];
 const id=worn[slot],l=lookList.find(l=>l.id===id);return l&&unlocked(l)?id:null;
}
function wear(id){
 const l=lookList.find(l=>l.id===id);if(!l||!unlocked(l))return;
 worn[l.slot]=worn[l.slot]===id?null:id;saveWorn();
}
function saveWorn(){try{localStorage.setItem('fagelbajs.look',JSON.stringify(worn));}catch{}applyLook();}
// Colours that follow the look: golden droppings, or all the colours of the rainbow.
const gooKinds={none:['#f3f0e6','#ece6d2','#e0dabd','#f7f5ef','#d8d1b0'],guld:['#f6cf4a','#e8b830','#ffd85e','#d9a520','#f2c84a'],regnbage:['#f0453a','#f59a2a','#f2d92e','#44b85a','#3d8fe0','#9a5bd0'],
 gift:['#8fe04a','#6fcf3a','#aaf060','#58b82e','#c4f77c'],blabar:['#6a5fd8','#5148ba','#8577ea','#3f3a9c','#9a90f2']},
 gooSplat={guld:'#f2c84a',gift:'#d9f7a6',blabar:'#c6c1f8'}; // the pale flecks that are flung from a splat
function applyLook(){
 const kind=wearing('poop')||'none',gold=kind==='guld';gooShade.splice(0,gooShade.length,...(gooKinds[kind]||gooKinds.none).map(rgb));
 gooMat=gold?-2:-1;gooGlow=kind==='gift'?.22:0;splatCol.splice(0,3,...rgb(gooSplat[kind]||'#f4f1e6'));
}
// ---- What things are made of ---------------------------------------------------------------------------------------
// Given to the tools below in place of a batch, as in S.surface(P,true,red,made.knit). fin is the number of the finish in dressed() in shaders.js, du and dv how many
// stitches, threads or grains go on a metre across and along the grid of points (the head is .16 wide and .6 round; round something closed it is always a whole number).
const made={
 knit:{fin:1,du:85,dv:95},rib:{fin:2,du:110,dv:95},          // knitted, with the columns running along the grid's rows of points, and the ribbing of a cuff
 weave:{fin:3,du:330,dv:330},canvas:{fin:3,du:190,dv:190},   // woven cloth, fine and coarse
 twill:{fin:4,du:260,dv:130},                                // fine slanting lines: caps, ties, coats
 felt:{fin:5,du:260,dv:260},leather:{fin:6,du:130,dv:130},
 satin:{fin:7,du:1,dv:1},velvet:{fin:8,du:1,dv:1},fur:{fin:9,du:170,dv:170},paper:{fin:10,du:300,dv:300},
 lacquer:{fin:11,du:1,dv:1},glass:{fin:12,du:1,dv:1},gem:{fin:13,du:1,dv:1}, // gem: every triangle becomes a facet, so few and large ones
 gold:{fin:14,du:60,dv:60},hammered:{fin:15,du:70,dv:70},brushed:{fin:16,du:60,dv:60}, // three kinds of metal, in any colour
 horn:{fin:17,du:60,dv:60},glitter:{fin:18,du:230,dv:230}
};
const finer=(m,k)=>({...m,du:m.du*k,dv:m.dv*k}),turned=m=>({...m,turn:true}); // the same in another size (2: twice as many), and with its columns or streaks going the other way
// ---- Building shapes -----------------------------------------------------------------------------------------------
// make(emit) gives the tools the models are built with. Everything ends up as a grid of points handed to surface(), which
// works out smooth normals and passes the triangles on, corner by corner, to emit(batch, point, normal, colour).
// The batch decides the material: one of `made` above, or, plainer, dyn is matt, cloth has a soft sheen, gloss shines, metal mirrors the sky and aglow shines by itself.
function make(emit,q=1){
 const seg=n=>Math.max(3,Math.round(n*q)); // how many sides something round gets at this level of detail
 const S={
  q,seg,map:null, // set to move every point of what is being built (a hat worn at an angle)
  surface(P,closed,col,batch=dyn){
   if(S.map)P=P.map(row=>row.map(S.map));
   const J=P.length,I=P[0].length,at=(j,i)=>P[clamp(j,0,J-1)][closed?((i%I)+I)%I:clamp(i,0,I-1)],N=[];
   for(let j=0;j<J;j++){const row=[];for(let i=0;i<I;i++){
    const a=at(j,i+1),b=at(j,i-1),c=at(j+1,i),d=at(j-1,i),ux=a[0]-b[0],uy=a[1]-b[1],uz=a[2]-b[2],vx=c[0]-d[0],vy=c[1]-d[1],vz=c[2]-d[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);row.push(l>1e-12?[nx/l,ny/l,nz/l]:null);}N.push(row);}
   // where the grid shrinks to a point (the top of a dome) the normal is borrowed from the row beside it
   for(let j=0;j<J;j++)for(let i=0;i<I;i++)if(!N[j][i])N[j][i]=N[j?j-1:1]?.[i]||[0,1,0];
   const C=typeof col==='function'?col:()=>col;
   if(batch.fin){ // something with a finish: every corner also gets its place on the surface, in stitches or threads
    const M=batch,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),K=closed?I:I-1,U=[0],V=[0];let wide=0,long=0;
    for(let j=0;j<J;j++){let w=0;for(let i=0;i<K;i++)w+=dist(P[j][i],P[j][(i+1)%I]);if(w>wide){wide=w;for(let i=0;i<K;i++)U[i+1]=U[i]+dist(P[j][i],P[j][(i+1)%I]);}} // counted where it is widest: a knitted hat has as many stitches all the way up
    for(let j=1;j<J;j++){let m=0;for(let i=0;i<I;i+=Math.max(1,I>>3))m=Math.max(m,dist(P[j][i],P[j-1][i]));V[j]=long+=m;}
    const ku=closed?Math.max(1,Math.round(wide*M.du))/(wide||1):M.du,put=(j,i)=>{const a=(U[i]||0)*ku,b=V[j]*M.dv,k=i%I;emit(attire,P[j][k],N[j][k],C(j,k),M.fin,M.turn?b:a,M.turn?a:b);};
    for(let j=0;j<J-1;j++)for(let i=0;i<K;i++){put(j,i);put(j+1,i);put(j+1,i+1);put(j,i);put(j+1,i+1);put(j,i+1);}
    return S;}
   for(let j=0;j<J-1;j++)for(let i=0;i<(closed?I:I-1);i++){const k=(i+1)%I;
    emit(batch,P[j][i],N[j][i],C(j,i));emit(batch,P[j+1][i],N[j+1][i],C(j+1,i));emit(batch,P[j+1][k],N[j+1][k],C(j+1,k));
    emit(batch,P[j][i],N[j][i],C(j,i));emit(batch,P[j+1][k],N[j+1][k],C(j+1,k));emit(batch,P[j][k],N[j][k],C(j,k));}
   return S;
  },
  // Turned on a lathe round a vertical axis through c: prof is rows of [radius, height]. sx and sz squash it.
  lathe(prof,c,col,batch,n=20,sx=1,sz=1){
   n=seg(n);return S.surface(prof.map(([r,y])=>Array.from({length:n},(_,i)=>{const a=i/n*tau;return [c[0]+r*Math.cos(a)*sx,c[1]+y,c[2]+r*Math.sin(a)*sz];})),true,col,batch);
  },
  ball(c,r,col,batch,n=8,sy=1){const m=q<1?3:5;return S.lathe(Array.from({length:m+1},(_,k)=>{const a=k/m*Math.PI;return [Math.max(1e-4,Math.sin(a))*r,Math.cos(a)*r*sy];}),c,col,batch,n);},
  // A round tube along a path of points. r is its radius, or a function of how far along (0..1) it is.
  tube(path,r,col,batch,n=6){
   if(q<1&&path.length>6)path=path.filter((_,k)=>k%2===0||k===path.length-1); // a long path needs fewer joints from afar
   n=seg(n);const R=typeof r==='function'?r:()=>r,m=path.length,rows=[];
   for(let k=0;k<m;k++){
    const a=path[Math.max(0,k-1)],b=path[Math.min(m-1,k+1)],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],tl=Math.hypot(...t)||1;t[0]/=tl;t[1]/=tl;t[2]/=tl;
    const up=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];let u=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]];const ul=Math.hypot(...u)||1;u=u.map(q=>q/ul);
    const v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]],rad=R(k/(m-1)),p=path[k];
    rows.push(Array.from({length:n},(_,i)=>{const q=i/n*tau,c=Math.cos(q)*rad,s=Math.sin(q)*rad;return [p[0]+u[0]*c+v[0]*s,p[1]+u[1]*c+v[1]*s,p[2]+u[2]*c+v[2]*s];}));
   }
   return S.surface(rows,true,col,batch);
  },
  // A row of sewn stitches along a path: each `step` long with a gap after it. Only seen up close, so there are none in flight.
  stitch(path,step,r,col,batch=made.satin){
   if(q<1)return S;let at=0,next=0,from=null;const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),put=(k,t)=>[0,1,2].map(i=>mix(path[k][i],path[k+1][i],t));
   for(let k=0;k<path.length-1;k++){const d=dist(path[k],path[k+1]);
    while(next<=at+d){const p=put(k,d?(next-at)/d:0);if(from){S.tube([from,p],r,col,batch,4);from=null;next+=step*.38;}else{from=p;next+=step*.62;}}at+=d;}
   return S;},
 };
 return S;
}
// For what changes shape every frame (cloth): built and drawn in one go, in world space.
const emitLive=(batch,p,n,c,fin=0,u=0,v=0)=>{batch.vert(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2]);if(fin){const o=batch.n*STRIDE;batch.data[o-3]=fin;batch.data[o-2]=u;batch.data[o-1]=v;}},live=make(emitLive),liveFar=make(emitLive,.5);
// In the wardrobe, the menu and the replay the bird is seen up close and everything is built in full detail. In flight it
// is a few centimetres across on the screen, and a version with a quarter of the triangles looks the same.
const lookDetail=()=>state==='play'?.5:1;
// Hats, glasses and the crown never change shape. Their triangles are worked out once, in the bird's own space, and are
// after that only carried along each frame. into() is the bird's own way of placing a point of its body in the world (see
// renderBird). Where the origin and three axes end up is asked for once, and every corner is then placed by plain arithmetic.
// share: 1 sits on the head, 0 rides on the body, and what lies round the neck, or on both (no share), follows the skin as the
// neck bends: for that the places are noted at nine steps up the neck, and a corner is placed between the two that it lies between.
const rigidCache=new Map(),neckSteps=8,carry=new Float64Array(12*(neckSteps+1));
function rigid(id,into,share,build){
 const q=lookDetail(),key=id+q;let R=rigidCache.get(key);
 if(!R){
  const rec=new Map();
  build(make((batch,p,n,c,fin=0,u=0,v=0)=>{let a=rec.get(batch);if(!a)rec.set(batch,a=[]);a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],fin,u,v);},q));
  R=[...rec].map(([batch,a])=>({batch,d:new Float32Array(a)}));rigidCache.set(key,R);
 }
 const F=carry,soft=share===undefined;
 for(let n=0;n<=(soft?neckSteps:0);n++){const k=n*12,w=soft?n/neckSteps:share;into(0,0,0,F,k,w);into(1,0,0,F,k+3,w);into(0,1,0,F,k+6,w);into(0,0,1,F,k+9,w);for(let i=3;i<12;i++)F[k+i]-=F[k+i%3];} // (where it is, and its three axes)
 for(const {batch,d} of R){
  batch.reserve(d.length/STRIDE);const out=batch.data;let o=batch.n*STRIDE;batch.n+=d.length/STRIDE;
  for(let k=0;k<d.length;k+=STRIDE,o+=STRIDE){
   const x=d[k],y=d[k+1],z=d[k+2],nx=d[k+3],ny=d[k+4],nz=d[k+5];let q=0,f=0;
   if(soft){const w=neckShare(y,z)*neckSteps;q=Math.min(neckSteps-1,Math.floor(w));f=w-q;q*=12;}
   for(let i=0;i<3;i++,q++){
    out[o+i]=F[q]+F[q+3]*x+F[q+6]*y+F[q+9]*z;out[o+3+i]=F[q+3]*nx+F[q+6]*ny+F[q+9]*nz;
    if(f){const p=q+12;out[o+i]+=f*(F[p]+F[p+3]*x+F[p+6]*y+F[p+9]*z-out[o+i]);out[o+3+i]+=f*(F[p+3]*nx+F[p+6]*ny+F[p+9]*nz-out[o+3+i]);}
   }
   out[o+6]=d[k+6];out[o+7]=d[k+7];out[o+8]=d[k+8];out[o+9]=d[k+9];out[o+10]=d[k+10];out[o+11]=d[k+11];
  }
 }
}
// ---- Fitting to the head. The head is a run of elliptical rings along the beak axis (bodyRings in render.js);
// these read its shape so that what the dove wears hugs it instead of floating at a guessed size.
function ringAt(z){
 const R=bodyRings;if(z<=R[0][0])return R[0];if(z>=R.at(-1)[0])return R.at(-1);
 let k=0;while(R[k+1][0]<z)k++;const t=(z-R[k][0])/(R[k+1][0]-R[k][0]);return R[k].map((v,i)=>mix(v,R[k+1][i],t));
}
function inHead(x,y,z){if(z<.17||z>.444)return false;const [,cy,w,h]=ringAt(z);return (x/w)**2+((y-cy)/h)**2<1;}
// A point on the head's surface: ring at z, angle a round it (pi/2 = the crown of the head), pushed out by off.
function headPt(z,a,off){const [,cy,w,h]=ringAt(z);return [(w+off)*Math.cos(a),cy+(h+off)*Math.sin(a),z];}
// Where a horizontal slice at height y leaves the head, in the direction phi (0 = towards the beak), pushed out by off.
function rimPt(y,phi,off,cz=.33){
 const dx=Math.sin(phi),dz=Math.cos(phi);let lo=0,hi=.22;
 if(!inHead(0,y,cz))return [0,y,cz];
 for(let k=0;k<22;k++){const m=(lo+hi)/2;if(inHead(dx*m,y,cz+dz*m))lo=m;else hi=m;}
 return [dx*(lo+off),y,cz+dz*(lo+off)];
}
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
// ---- The models ------------------------------------------------------------------------------------------------------
// Röd keps: a six-panel baseball cap in cotton twill. The panels swell a little between seams with a row of stitches on either side, each has a sewn
// eyelet, the back is cut out over a strap with a brass buckle, and the curved peak is quilted. On the front sits an embroidered badge with a fine swirl of poop.
function buildCap(S){
 const near=S.q===1,red=rgb('#a81c17'),deep=rgb('#650f0c'),thread=rgb('#c4493c'),twill=finer(made.twill,1.8),under=rgb('#3b4038'),brass=rgb('#c9a04a'),n=near?60:24,J=near?9:5,cz=.322,top=.448;
 const yb=phi=>.351-.012*(1-Math.cos(phi)),base=phi=>rimPt(yb(phi),phi,.0115,cz),gap=phi=>{const d=(wrap(phi,tau)-Math.PI)/.6;return d*d<1?.043*Math.sqrt(1-d*d):0;};
 // A point of the crown in the direction phi, at the angle th up from the edge (a quarter turn is the top), lifted off it. The front stands up straighter than the back.
 const skin=(phi,th,lift=0)=>{const b=base(phi),c=Math.max(0,Math.cos(th)),s=c**(.62-.14*Math.cos(phi))*(1+.03*Math.abs(Math.sin(3*phi))**.6*Math.sin(2*th)),l=Math.hypot(b[0],b[2]-cz),k=s+lift*c/l;
  return [b[0]*k,mix(b[1],top,Math.sin(th))+lift*Math.sin(th),cz+(b[2]-cz)*k];};
 const low=phi=>Math.asin(gap(phi)/(top-yb(phi))),P=[];
 for(let j=0;j<=J;j++)P.push(Array.from({length:n},(_,i)=>{const phi=i/n*tau;return skin(phi,mix(low(phi),Math.PI/2,(j/J)**.9));}));
 S.surface(P,true,(j,i)=>tint(blend(deep,red,near?clamp(.45+Math.abs(Math.sin(i/n*Math.PI*6))*1.6,0,1):i%4?1:.35),j?1:.8),twill);
 const seamAt=(phi,off,lift)=>Array.from({length:14},(_,k)=>{const th=mix(low(phi)+.05,1.42,k/13);return skin(phi+off/Math.max(.02,.1*Math.cos(th)**.6),th,lift);});
 if(near)for(let k=0;k<6;k++){const phi=k*tau/6;
  for(const s of [-1,1])S.stitch(seamAt(phi,s*.0045,.0005),.0125,.0009,thread);
  const e=skin(phi+tau/12,.92,0),o=skin(phi+tau/12,.92,.004);S.map=p=>[e[0]+p[0],e[1]+p[1],e[2]+p[2]]; // an eyelet: a ring of thread round a hole
  const d=[0,1,2].map(i=>(o[i]-e[i])*250),u=[d[2],0,-d[0]],ul=Math.hypot(...u),a=u.map(v=>v/ul),b=[d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]];
  S.surface([[.0062,0],[.0048,.0015],[.003,.0006],[1e-4,.0004]].map(([r,h])=>Array.from({length:9},(_,i)=>{const q=i/9*tau;return [0,1,2].map(m=>(a[m]*Math.cos(q)+b[m]*Math.sin(q))*r+d[m]*h);})),true,j=>j<2?thread:rgb('#160404'),made.satin);S.map=null;}
 S.lathe([[.0125,-.002],[.0115,.004],[.007,.0068],[1e-4,.0075]],[0,top-.001,cz],red,twill,12); // the button, covered in the same cloth
 S.tube(Array.from({length:n+1},(_,i)=>{const phi=(i%n)/n*tau;return skin(phi,low(phi),.0008);}),.0034,tint(red,.72),twill,5); // the taped edge
 // the strap across the cut-out at the back, and its buckle
 const strap=[-.001,.001,.012,.014].map((dy,j)=>Array.from({length:near?13:5},(_,i)=>{const phi=Math.PI+(i/(near?12:4)-.5)*1.36,p=rimPt(yb(phi),phi,j===0||j===3?.011:.0145,cz);return [p[0],p[1]+dy,p[2]];}));
 S.surface(strap,false,tint(red,.8),twill);
 const buckle=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>{const phi=Math.PI+.02+a*.1,p=rimPt(yb(phi),phi,.0165,cz);return [p[0],p[1]+.0065+b*.0085,p[2]];});
 S.tube(buckle,.0019,brass,made.gold,4);
 // the peak: its root follows the edge of the crown, and it is bent down at the sides like one that has been worn for years
 const peak=(u,t,dy)=>{const r=base(u*.95),len=.1*Math.sqrt(Math.max(0,1-Math.abs(u)**2.4)),x=r[0]*(1+.12*t)+Math.sin(u*1.2)*.006*t,z=r[2]-.006+t*(len+.006);return [x,r[1]+.004+dy-.2*len*t*t-.018*t-2*x*x*(.15+.85*t),z];};
 const pi=near?18:8,pj=near?6:2,face=dy=>Array.from({length:pj+1},(_,j)=>Array.from({length:pi+1},(_,i)=>peak(i/pi*2-1,j/pj,dy)));
 S.surface(face(.0035).reverse(),false,j=>tint(red,j>pj-1?.7:1),twill);S.surface(face(-.0035),false,under,twill);
 S.tube(Array.from({length:pi+1},(_,i)=>peak(i/pi*2-1,1,0)),.0043,tint(red,.82),twill,near?6:4);
 for(let k=1;k<=5;k++)S.stitch(Array.from({length:19},(_,i)=>peak((i/9-1)*(.8+.02*k),.12+k*.16,.0042)),.013,.0009,thread);
 // the badge: a round patch with a whipped edge. front(x,y) is the point of the front of the crown x to the side and y up.
 const front=(x,y,lift)=>{const th=Math.asin(clamp((y-yb(0))/(top-yb(0)),0,1)),z=skin(0,th)[2]-cz;return skin(Math.atan2(x,z),th,lift);},my=.394;
 const disc=(R,m,lift)=>Array.from({length:m},(_,i)=>{const a=-i/m*tau;return front(R*Math.cos(a),my+R*.9*Math.sin(a),lift);}),cream=rgb('#d9cfb4'),brown=rgb('#6a3b16');
 S.surface([disc(.028,near?24:8,.001),disc(.027,near?24:8,.003),disc(.014,near?24:8,.004),disc(1e-4,near?24:8,.0045)],true,cream,made.felt);
 if(!near)return;
 const hem=disc(.0285,52,.0025);S.tube([...hem,hem[0]],.0025,j=>j%2?deep:red,made.satin,4);
 for(const [w,y,r,k] of [[.0195,-.0135,.0064,.10],[.0142,-.0035,.0058,.12],[.0082,.0055,.0048,.1]]){ // three coils, each a little askew
  S.tube(Array.from({length:13},(_,i)=>{const u=i/6-1;return front(u*w,my+y+.004*u*u*(w/.0195)+k*u*w*.35,.005);}),t=>r*Math.max(.12,(1-(2*t-1)**4))**.6,j=>j%2?brown:tint(brown,1.45),made.satin,7);}
 S.tube([front(.0035,my+.0095,.005),front(.003,my+.0145,.006),front(-.001,my+.0185,.0055),front(-.005,my+.02,.005)],t=>.0042*(1-t)+.0004,j=>j%2?brown:tint(brown,1.45),made.satin,6);
 for(const s of [-1,1]){S.ball(front(s*.0062,my-.0015,.0102),.0036,rgb('#e8e4da'),made.satin,8);S.ball(front(s*.0062+.0004,my-.0013,.0132),.0018,rgb('#120a06'),gloss,6);}
}
// ---- Small parts that the fine hats share. A place on something round: b is a point on it that faces phi, and the answer moves u along it (the way phi grows), v up and w outwards.
const hatSpot=(b,phi)=>(u,v,w=0)=>[b[0]+Math.cos(phi)*u+Math.sin(phi)*w,b[1]+v,b[2]-Math.sin(phi)*u+Math.cos(phi)*w];
// A pearl, a rivet: like S.ball, but open underneath, since there are many of them and they all sit on something.
const hatBead=(S,c,r,col,batch)=>S.lathe((S.q<1?[[1e-4,1],[.95,.1],[.7,-.7]]:[[1e-4,1],[.7,.71],[1,.05],[.78,-.62]]).map(([a,y])=>[a*r,y*r]),c,col,batch,8);
// A flat band laid along a path: side is the way across it, w half its width (a number, or a function of how far along, 0..1) and h how much it stands out.
function hatStrap(S,path,side,w,h,col,batch){
 const W=typeof w==='function'?w:()=>w,m=path.length;
 return S.surface(path.map((p,k)=>{
  const a=path[Math.max(0,k-1)],b=path[Math.min(m-1,k+1)],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],N=[side[1]*z-side[2]*y,side[2]*x-side[0]*z,side[0]*y-side[1]*x],l=Math.hypot(...N)||1,r=W(k/(m-1));
  return (S.q<1?[[-1,0],[0,1],[1,0]]:[[-1,0],[-.75,1],[.75,1],[1,0]]).map(([u,v])=>[0,1,2].map(i=>p[i]+side[i]*r*u+N[i]/l*h*v));}),false,col,batch);
}
// A cut stone: a girdle, a ring of sloping facets and a flat table, in a gold setting with four claws. on() places it (see hatSpot), w and h are half its size, d its height.
function cutStone(S,on,w,h,d,col,gold){
 const ring=(k,z,m=S.q<1?5:8)=>Array.from({length:m},(_,i)=>{const a=(i+.5)/m*tau;return on(k*w*Math.cos(a),k*h*Math.sin(a),z);});
 S.surface([ring(1,0),ring(.6,d),ring(.001,d)],true,col,made.gem);
 if(S.q<1)return;
 S.surface([ring(1.3,-.002,12),ring(1.22,d*.5,12),ring(.92,d*.1,12)],true,gold,made.gold);
 for(let k=0;k<4;k++){const a=(k+.5)/4*tau,c=Math.cos(a),t=Math.sin(a);S.tube([on(1.15*w*c,1.15*h*t,d*.3),on(.78*w*c,.78*h*t,d*.98)],.0013,gold,made.gold,4);}
}
// Hög hatt: silky black felt, waisted, with a rolled top edge. The brim is bound with ribbon and rolls up at the sides, as it should. Round it a wine-red silk
// ribbon with a tailor's bow on the side, and, tucked in behind it, what the rabbit left.
function buildTopHat(S){
 const far=S.q<1,felt=rgb('#18171a'),black=rgb('#0b0b0d'),silk=rgb('#4c0a0e'),n=S.seg(48),c=[0,.38,.336],sz=1.08,nap=finer(made.felt,2.3);
 S.map=tip(c,-.05,-.07);
 const prof=[[.089,0],[.0862,.022],[.0848,.05],[.0855,.08],[.0885,.11],[.0935,.14],[.0955,.15],[.0948,.157],[.09,.1625],[.08,.1655],[.045,.167],[1e-4,.167]];
 S.surface((far?prof.filter((_,k)=>k%2===0||k===11):prof).map(([r,y])=>circ(c,n,r,y,sz)),true,felt,nap);
 // the brim: flat for the first half, and then bent upwards, the more the further out to the sides
 const brim=(a,t,d)=>{const s=Math.sin(a)**2,L=.041,A=.12+1.9*s**1.6,u=Math.max(0,t*2-1)*A,r=.087+L*Math.min(1,t*2)+L/A*Math.sin(u)-d*Math.sin(u),y=.003+L/A*(1-Math.cos(u))+d*Math.cos(u)-.013*(1-s)*t*t;
  return [c[0]+r*Math.sin(a),c[1]+y,c[2]+r*Math.cos(a)*sz];};
 const sheet=(T,d,col)=>S.surface(T.map(t=>Array.from({length:n},(_,i)=>brim(i/n*tau,t,d))),true,col,nap);
 sheet(far?[1,.75,.5,0]:[1,.9,.8,.7,.6,.5,.25,0],.002,felt);sheet(far?[0,.5,1]:[0,.5,.625,.75,.875,1],-.002,black);
 S.tube(Array.from({length:n+1},(_,i)=>brim(i/n*tau,1,0)),.0042,black,turned(finer(made.twill,2)),6);
 S.surface([[.0878,.003],[.0905,.006],[.0878,.034],[.0852,.037]].map(([r,y])=>circ(c,n,r,y,sz)),true,silk,made.satin);
 // the bow: two flat loops that follow the hat, and the knot round their middle
 const phi=.92,on=hatSpot([c[0]+.0888*Math.sin(phi),c[1]+.02,c[2]+.0888*Math.cos(phi)*sz],phi),bow=(u,v,w)=>on(u,v,w-u*u*5),m=S.seg(6);
 for(const s of [-1,1])S.surface(Array.from({length:m+1},(_,j)=>{const t=j/m,h=.0085+.0105*Math.sin(t*1.9),d=.001+.0065*Math.sin(Math.PI*Math.min(1,t*.95+.05))**.7;
  return Array.from({length:8},(_,i)=>{const q=-s*i/8*tau;return bow(s*(.002+.038*t),h*Math.cos(q),.002+d+d*Math.sin(q));});}),true,(j)=>tint(silk,j?1.5:.8),made.satin);
 hatStrap(S,[-1,-.6,0,.6,1].map(t=>on(0,.0145*t,.006+.006*Math.sqrt(1-.9*t*t))),[Math.cos(phi),0,-Math.sin(phi)],.0065,.0015,silk,made.satin);
 // the carrot
 const q=-.04,by=hatSpot([c[0]+.0855*Math.sin(q),c[1]+.036,c[2]+.0855*Math.cos(q)*sz],q),orange=rgb('#c04c0c'),leaf=rgb('#2f5f1c');
 S.tube([0,.2,.4,.6,.8,.95,1].map(t=>by(.014*t,-.008+.038*t,.0065*t-.003)),t=>t>.97?.003:.0045+.0045*t,(j)=>tint(orange,far||j%2?1:.72),made.paper,8);
 for(const [u,v] of far?[[.002,.028]]:[[-.011,.02],[-.005,.029],[.003,.032],[.011,.028],[.016,.018]])S.tube([0,.4,.75,1].map(t=>by(.013+u*t**1.4,.028+v*t,.0035+.006*Math.sin(t*3))),t=>(far?.004:.0013)+.0018*Math.sin(t*3),leaf,made.paper,4);
 S.map=null;
}
// Krona: a king's crown that follows the shape of the head. A band of ermine, a gold circlet with beaded edges and cut stones, four lilies and four pearls on points,
// two beaded arches that cross under an orb with a cross, and inside it all a puffed cap of velvet.
function buildCrown(S){
 const far=S.q<1,gold=rgb('#cb8b2a'),deep=rgb('#7a4a14'),velvet=rgb('#64091b'),fur=rgb('#cfc7b8'),tail=rgb('#121114'),pearl=rgb('#958a7f'),red=rgb('#d8101e'),blue=rgb('#1f55d6'),green=rgb('#0f9a4c');
 const n=S.seg(48),y0=.374,cz=.338,at=(phi,off,y)=>{const p=rimPt(y0,phi,off,cz);return [p[0],y,p[2]];},ring=(y,off,m=n)=>Array.from({length:m},(_,i)=>at(i/m*tau,off,y));
 // the ermine: hairs that hang down in two ragged layers, and the black tips of the tails
 const hair={...made.fur,du:300,dv:55};
 S.surface((far?[[-.012,.005],[-.004,.021],[.012,.021],[.023,.012]]:[[-.011,.005],[-.002,.0205],[.012,.0215],[.022,.0125]]).map(([y,o])=>ring(y0+y,o)),true,fur,hair);
 if(!far)for(const [y,o,dy] of [[-.001,.0208,-.0165],[.0105,.0218,-.0145]])
  S.surface([0,1].map(j=>Array.from({length:124},(_,i)=>{const k=j*(i%2?.6+.6*hash(i,3,1):.55);return at((i+1.5*k*(hash(i,5,1)-.3))/124*tau,o+.004*k*(1-k)-(y<0?.004*k:0),y0+y+dy*k);})),true,fur,hair);
 for(let k=0;k<(far?8:14);k++){const p=hatSpot(at((k+.5)/(far?8:14)*tau,.022,y0+(far?.004:k%2?.013:.003)),(k+.5)/(far?8:14)*tau);S.tube([[.0055,-.002],[.002,.0012],[-.006,.002],[-.013,.0005]].map(([v,w])=>p(0,v,w)),t=>(far?.0055:.0039)*Math.sin(.35+2.6*t**.8),tail,made.fur,5);}
 // the circlet
 S.surface((far?[[.021,.0165],[.057,.0165]]:[[.019,.011],[.022,.0165],[.055,.0165],[.058,.011]]).map(([y,o])=>ring(y0+y,o)),true,far?gold:(j)=>j===1||j===2?gold:deep,made.gold);
 if(!far)for(const y of [.0235,.0545])S.surface([0,1,2].map(j=>Array.from({length:84},(_,i)=>{const q=(j/2-.5)*Math.PI,r=i%2?.0038:.0016;return at(i/84*tau,.0158+r*Math.cos(q),y0+y+r*Math.sin(q));})),true,(j,i)=>i%2?gold:deep,made.gold);
 // the cap: gathered into eight soft folds, and held in by the arches
 const H=far?4:6,cap=[];for(let k=0;k<=H;k++){const t=k/H,s=Math.cos(t*Math.PI/2)**.75;cap.push(ring(y0+.052+.066*Math.sin(t*Math.PI/2),.012).map((p,i)=>{const g=s*(1+.15*Math.sin(t*Math.PI)**.6*(.25+.45*Math.abs(Math.sin(i/n*tau*2))+.3*Math.abs(Math.sin(i/n*tau*4))));return [p[0]*g,p[1],cz+(p[2]-cz)*g];}));}
 S.surface(cap,true,velvet,made.velvet);
 for(let k=0;k<8;k++){
  const phi=k/8*tau,tall=k%2===0,side=[Math.cos(phi),0,-Math.sin(phi)],on=hatSpot(at(phi,.0165,y0+.055),phi);
  cutStone(S,hatSpot(at(phi,.0172,y0+.039),phi),tall?.0145:.0088,tall?.0105:.0088,tall?.006:.0055,tall?(k%4?blue:red):green,gold);
  // a petal of gold: half its width at every height, thickest along the middle
  const petal=(rows,lean)=>S.surface(rows.map(([v,w])=>[[-w,0],[0,.42*w],[w,0],[0,-.42*w]].map(([u,o])=>on(u,v,o+lean*v))),true,gold,made.gold);
  if(!tall){petal(far?[[-.002,.011],[.018,.001]]:[[-.002,.012],[.004,.0065],[.011,.0035],[.018,.0025]],.06);hatBead(S,on(0,.0235,.0015),.0088,pearl,made.satin);continue;}
  petal(far?[[-.002,.01],[.012,.006],[.028,.0115],[.047,.001]]:[[-.002,.011],[.006,.0065],[.013,.0062],[.02,.0092],[.028,.0112],[.036,.0088],[.043,.004],[.048,.0008]],.1);
  for(const s of [-1,1])S.tube((far?[[0,.011],[.014,.025],[.0225,.017]]:[[0,.009],[.006,.013],[.0115,.0195],[.0165,.0245],[.0215,.0248],[.0245,.021],[.0235,.0165],[.0205,.0155]]).map(([u,v])=>on(s*u,v,.1*v)),t=>.0056-.0026*t,gold,made.gold,5);
  if(!far)hatStrap(S,[-1,-.5,0,.5,1].map(t=>on(-t*.0095,.0125,.0035-.003*t*t)),[0,1,0],.0032,.0016,gold,made.gold);
  // an arch, from behind the lily to the middle, where it dips under the orb
  const foot=at(phi,.0125,y0+.05),bend=t=>{const a=t*Math.PI/2,r=Math.cos(a)**.8*(1+.13*Math.sin(2*a));return [foot[0]*r,foot[1]+.104*Math.sin(a)**.85-.013*Math.exp(-((r/.3)**2)),cz+(foot[2]-cz)*r];};
  const m=far?5:10;hatStrap(S,Array.from({length:m+1},(_,j)=>bend(j/m)),side,.0062,.0028,gold,made.gold);
  for(let j=0;j<(far?3:6);j++){const p=bend(far?.3+.24*j:.25+.12*j),q=bend((far?.3+.24*j:.25+.12*j)+.01),dx=Math.hypot(q[0],q[2]-cz)-Math.hypot(p[0],p[2]-cz),dy=q[1]-p[1],l=Math.hypot(dx,dy);hatBead(S,hatSpot(p,phi)(0,-dx/l*.006,dy/l*.006),far?.0066:.0057,pearl,made.satin);}
 }
 const top=y0+.1535,flare=t=>.0028+.0034*Math.abs(2*t-1)**1.5;
 S.ball([0,top,cz],.0155,gold,made.gold,14);if(!far)S.lathe([[.0155,.0025],[.0175,.0015],[.0175,-.0015],[.0155,-.0025]],[0,top,cz],gold,made.gold,20);
 for(const [a,b] of [[[0,top+.012,cz],[0,top+.049,cz]],[[-.0165,top+.0335,cz],[.0165,top+.0335,cz]]])S.tube(far?[a,b]:[0,.2,.4,.5,.6,.8,1].map(t=>a.map((v,i)=>mix(v,b[i],t))),far?.0045:flare,gold,made.gold,6);
}
// Ninjapannband: a strip of red cloth, folded lengthwise and tied at the back of the head, with a steel plate on the forehead that bears the mark of the
// clan: a pigeon's footprint. The strip gathers into wrinkles towards the knot; the two ends leave it as folded cloth and go on as loose cloth (see drawLook).
function buildHeadband(S){
 const near=S.q===1,weave=finer(made.weave,1.5),red=rgb('#b0141a'),dark=rgb('#5e0a0e'),steel=rgb('#7d8791'),n=near?64:24,yc=phi=>.351+.006*Math.cos(phi)-.003*(1-Math.cos(phi)),b=headbandKnot();
 const D=near?[-1,-.93,-.6,-.28,-.05,.05,.35,.68,.93,1]:[-1,-.8,0,.8,1];
 S.surface(D.map((d,j)=>Array.from({length:n},(_,i)=>{const phi=i/n*tau,back=ease01(clamp((Math.abs(phi-Math.PI)-.12)/-1.1+1,0,1)),half=.0215-.0095*back,edge=j===0||j===D.length-1;
   return rimPt(yc(phi)+d*half,phi,edge?.004:.0115+(near?(j%2?.0016:-.0012)*(.35+2*back)*(1+.5*Math.sin(phi*5+j*1.9))+.0012*Math.sin(phi*11+j*2.4):.002*(j===2?-1:1)));})),
  true,(j,i)=>{const back=Math.abs(i/n-.5)<.16?1:0;return j===0||j===D.length-1?dark:j%2?red:blend(red,dark,.25+.35*back);},weave);
 // the knot: one turn of the strip pulled tight across the others, creased along the way it runs
 const X=near?[-.021,-.02,-.013,-.0065,0,.0065,.013,.02,.021]:[-.017,-.009,.009,.017],m=near?16:8;
 S.surface(X.map((x,j)=>Array.from({length:m},(_,i)=>{const a=i/m*tau,e=j===0||j===X.length-1?.35:1-.18*(x/.021)**2,cr=near?1+(j%2?.07:-.07)+.05*Math.sin(a*3+j):1;return [b[0]+x*(1+.25*Math.sin(a)),b[1]+.022*Math.sin(a)*e*cr-.18*x,b[2]-.004+.018*Math.cos(a)*e*cr];})),true,(j)=>j%2?red:blend(red,dark,near?.45:.2),weave);
 // the ends come out from under it, narrow and folded, and widen
 for(const s of [-1,1]){const to=bandEnd(s),J=near?8:3,I=near?8:2,from=[b[0]+s*.008,b[1]+s*.004,b[2]-.006];
  S.surface(Array.from({length:J+1},(_,j)=>{const t=j/J*1.05,under=t>1?.003:0,w=mix(.008,.0188,ease01(t))-under/2,lie=mix(s*1.1,0,ease01(t)),bow=t<1?Math.sin(Math.PI*t)**2:0;
   return Array.from({length:I+1},(_,i)=>{const u=i/I*2-1,fold=(near?Math.cos(u*7.5)*.004*Math.max(0,1-t)**1.2:0)-.0054*Math.min(1,(1-Math.abs(u))/.66)*Math.min(t,1); // (the same fold as the loose end has)
    return [mix(from[0],to[0],t)+u*w*Math.cos(lie)+s*.006*bow,mix(from[1],to[1],ease01(t))-under+u*w*Math.sin(lie)+fold+.012*bow,mix(from[2],to[2],t)];});}),false,(j,i)=>near&&i%2?red:blend(red,dark,(near?.5:.2)*(1-j/J)**2),cloth);}
 // the plate: a rounded oblong of brushed steel bent round the forehead, with bevelled edges, rivets and the engraving
 const on=(x,y,lift)=>rimPt(.353+y,x/.098,.0155+lift,.33),C=near?14:5;
 S.surface((near?[[-1,.93],[-.97,.965],[-.8,1],[0,1],[.8,1],[.97,.965],[1,.93]]:[[-1,.95],[0,1],[1,.95]]).map(([y,w],j,all)=>Array.from({length:C+1},(_,i)=>{const e=j===0||j===all.length-1||i===0||i===C,x=i===0||i===C?i/C*2-1:(i-1)/(C-2)*1.94-.97;
  return on(x*w*.054,y*.018,e?-.002:near?.0032:.002);})),false,(j,i)=>i===0||i===C||near&&j%6===0?tint(steel,.6):steel,made.brushed);
 if(!near)return;
 for(const s of [-1,1])for(const y of [-.011,0,.011])S.ball(on(s*.0465,y,.0034),.0024,steel,made.gold,8);
 const cut=(p,r)=>S.tube(p.map(([x,y])=>on(x,y,.0035)),r,rgb('#23272d'),made.lacquer,5);
 for(const [x,y] of [[-.0145,.0085],[0,.0135],[.0145,.0085]])cut([[0,-.0035],[x*.55,y*.5-.001],[x,y]],t=>.0027*(1-.7*t));
 cut([[0,-.0035],[.0004,-.009],[0,-.0135]],t=>.0027*(1-.65*t));cut([[-.0002,-.0036],[.0002,-.0034]],.0034);
}
const headbandKnot=()=>rimPt(.346,Math.PI,.0175),bandEnd=s=>[s*.034,.334+s*.004,.128]; // where the two loose ends begin, clear of the neck
// The end of a loose end has come undone: a few threads trail from it.
function fray(id,col){
 const [a,b]=chains[id].p.slice(-2).map(q=>q.p),o=bodyPoint([0,0,0]),r=bodyPoint([1,0,0]).map((v,i)=>v-o[i]),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
 for(let k=0;k<8;k++){const u=(k/7*2-1)*.02,far=.008+.013*((k*5)%7)/6,p=t=>[0,1,2].map(i=>b[i]+r[i]*(u+.004*Math.sin(k*4)*t)+(b[i]-a[i])/l*far*t-(i===1?.006*t*t:0));live.tube([p(0),p(.6),p(1)],.0009,col,cloth,3);}
}
// Solglasögon: gold-rimmed aviators. Two teardrop lenses of dark glass that wrap round to cover the eyes, each in a thin
// metal rim, joined by a double bridge over the beak, with arms that run back along the head.
function buildShades(S){
 const frame=rgb('#dcae3a'),dark=rgb('#0b0e12'),warm=rgb('#2b1d14'),glint=rgb('#7f93a8'),y=.314,at=(phi,dy,o)=>{const p=rimPt(y,phi,o,.33);return [p[0],y+dy,p[2]];};
 for(const s of [-1,1]){
  // the outline of a lens: q goes round it, 0 at the outer end; flat-ish on top, hanging lower towards the outside
  const out=q=>{const cq=Math.cos(q),sq=Math.sin(q);return [s*(1.08-.82*cq*(1-.08*sq)),.006+(sq>0?.031*sq:.045*sq*(1+.22*cq))];};
  const lr=S.seg(5),li=S.seg(24),lens=[];for(let r=0;r<=lr;r++){const k=r/lr,row=[];for(let i=0;i<li;i++){const [phi,dy]=out(i/li*tau);row.push(at(s*1.08+(phi-s*1.08)*k,.006+(dy-.006)*k,.0135+.006*(1-k*k)));}lens.push(row);}
  S.surface(lens,true,(j,i)=>blend(warm,dark,clamp((lens[j][i][1]-y+.045)/.06,0,1)),made.glass);
  S.tube(Array.from({length:li+1},(_,i)=>{const [phi,dy]=out(i/li*tau);return at(phi,dy,.0135);}),.0042,frame,made.gold,6);
  if(S.q===1)for(const [p0,w] of [[.62,.06],[.76,.026]]){ // two strokes of light across the glass
   const g=[];for(let k=0;k<=4;k++){const t=k/4;g.push([at(s*(p0+.2*t),.03-.045*t,.0205),at(s*(p0+w+.2*t),.03-.045*t,.0205)]);}S.surface(g,false,glint,gloss);}
  const arm=[];for(let k=0;k<=9;k++){const t=k/9;arm.push(at(s*mix(1.88,2.5,t),.03-.004*t-.03*Math.max(0,t-.75)**2*16,.011-.003*t));}S.tube(arm,.0033,frame,made.gold,5);
 }
 S.tube([at(-.2,.012,.016),at(0,.02,.02),at(.2,.012,.016)],.0036,frame,made.gold,5);S.tube([at(-.24,.034,.015),at(0,.04,.018),at(.24,.034,.015)],.003,frame,made.gold,5);
}
// Halsduk: a thick knitted scarf wrapped twice round the neck: ribbed, striped along its length in blue and cream, with a
// knot at the front. Its two ends hang loose (see ribbonEnd).
function buildScarf(S){
 const blue=rgb('#2f6fbf'),navy=rgb('#255596'),n=S.seg(44),Q=S.q<1?8:16;
 for(const [k,z,lean,size] of [[0,.178,.034,1],[1,.232,-.026,.9]]){
  const P=[];for(let c=0;c<=Q;c++){const q=c/Q*tau-Math.PI/2,rib=1+.075*Math.cos(q*8),row=[]; // eight knitted ribs run along it
   for(let i=0;i<n;i++){const a=i/n*tau,soft=1+.1*Math.sin(a*3+k*2)+.06*Math.sin(a*5+1.3*k); // a soft thing is never quite even
    row.push(headPt(z+Math.cos(q)*.034*size*rib*soft+lean*Math.sin(a)+.006*Math.sin(a*2+k),a,(.026+Math.sin(q)*.024*rib)*size*soft));}
   P.push(row);}
  S.surface(P,true,(c)=>Math.floor(c*8/Q)%2?navy:blue,cloth);
 }
 S.ball(scarfKnot(),.04,blue,cloth,10,.8);
}
const scarfKnot=()=>headPt(.214,-Math.PI/2+.5,.04);
// ---- More things to wear ---------------------------------------------------------------------------------------------
// Rule of thumb for which way a surface faces: rings laid out with brow() or circ() (x = sin, z = cos) go from the
// bottom up; rings round the neck with headPt() go from the tail towards the beak; tubes always face outwards.
// A map that tips whatever is being built round the point c: rz to the side (round the beak axis), rx forwards or back.
const tip=(c,rz,rx)=>{const cr=Math.cos(rz),sr=Math.sin(rz),cx=Math.cos(rx),sx=Math.sin(rx);
 return p=>{const x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],x1=x*cr-y*sr,y1=x*sr+y*cr;return [c[0]+x1,c[1]+y1*cx-z*sx,c[2]+y1*sx+z*cx];};};
// The outline of the head where a horizontal slice at height y0 cuts it: (phi, off, y) is the point off outside it in the
// direction phi (0 = towards the beak), moved to the height y. Hats are built on it, so they follow the head's shape.
const brow=(y0,cz=.322)=>(phi,off,y=y0)=>{const p=rimPt(y0,phi,off,cz);return [p[0],y,p[2]];};
// A circle of n points round c at the height y (sz stretches it along the beak axis; lift(a) raises each point).
const circ=(c,n,r,y,sz=1,lift)=>Array.from({length:n},(_,i)=>{const a=i/n*tau;return [c[0]+r*Math.sin(a),c[1]+y+(lift?lift(a,r*Math.sin(a)):0),c[2]+r*Math.cos(a)*sz];});
// A rounded box: half-sizes a, b, d; e towards 0 is boxier, 1 is a ball.
function roundBox(S,c,[a,b,d],e,col,batch,J=10,I=20){
 const sp=v=>Math.sign(v)*Math.abs(v)**e,P=[];J=S.seg(J);I=S.seg(I);
 for(let j=0;j<=J;j++){const th=(.5-j/J)*Math.PI*.999,row=[];for(let i=0;i<I;i++){const ph=i/I*tau;row.push([c[0]+a*sp(Math.cos(th))*sp(Math.cos(ph)),c[1]+b*sp(Math.sin(th)),c[2]+d*sp(Math.cos(th))*sp(Math.sin(ph))]);}P.push(row);}
 return S.surface(P,true,col,batch);
}
// A colour for every square of a grid instead of for every corner, for patterns with sharp edges. surface() asks for a colour six times a square,
// one row of I squares after the other, so counting the questions tells which square it is.
const squares=(I,f)=>{let k=0;return ()=>{const q=Math.floor(k++/6);return f(Math.floor(q/I),q%I);};};
// n directions round something, so that f(direction) moves equally far from each to the next: as many stitches to a hand's breadth all the way round.
function evenly(n,f){
 const m=360,L=[0];let a=f(0);for(let k=1;k<=m;k++){const b=f(k/m*tau);L.push(L[k-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));a=b;}
 let k=0;return Array.from({length:n},(_,i)=>{const w=i/n*L[m];while(L[k+1]<w)k++;return (k+(w-L[k])/(L[k+1]-L[k]))/m*tau;});
}
// A pompom: a ball of cut yarn. Close up hundreds of ends stand out from it, darker further in.
function pompom(S,c,r,col,ends){
 S.ball(c,r*(S.q<1?1:.88),tint(col,S.q<1?1:.78),made.fur,S.q<1?12:14);if(S.q<1)return;
 for(let k=0;k<ends;k++){const y=1-2*(k+.5)/ends,a=k*2.39996,w=Math.sqrt(1-y*y),R=v=>{const s=Math.sin(k*12.9898+v*78.233)*43758.5453;return s-Math.floor(s);},d=[w*Math.cos(a)+(R(1)-.5)*.3,y+(R(2)-.5)*.3,w*Math.sin(a)+(R(3)-.5)*.3];
  const p=t=>[c[0]+d[0]*r*t,c[1]+d[1]*r*t-.05*r*t*t,c[2]+d[2]*r*t],l=.97+.13*R(4),shade=.8+.3*R(5);
  S.tube([p(.74),p(l)],t=>r*(.08-.03*t),j=>tint(col,shade*(j?1.08:.68)),cloth,3);}
}
// Stickad mössa: knitted by somebody's grandmother, so there are hearts on it. One square of the grid is one stitch. A ribbed cuff folded up,
// and over it a soft crown that bags out a little and leans backwards under the weight of its pompom.
const heartKnit=['..........','..........','.....#....','....###...','...#####..','..#######.','..#######.','...##.##..','..........','##.......#','###.....##','..###.###.','...#####..','.....#....']; // from the cuff up, ten stitches to a repeat
function buildBeanie(S){
 const near=S.q===1,green=rgb('#14694b'),dark=rgb('#0c4a35'),cream=rgb('#ddd2b8'),n=near?60:20,y0=.348,cz=.322,at=brow(y0,cz),A=evenly(n,phi=>at(phi,.02)),wide=.66;
 const ring=(y,off,rib=0)=>A.map((phi,i)=>at(phi,off+rib*Math.cos((i-.5)*Math.PI/2),y)),fit=(m,dv)=>({...m,du:n/wide,dv}),R=near?.0034:0;
 S.surface(near?[ring(y0-.004,.008),ring(y0-.013,.013,R*.6),ring(y0-.013,.021,R),ring(y0-.002,.0265,R),ring(y0+.016,.027,R),ring(y0+.031,.0255,R),ring(y0+.037,.021,R*.6),ring(y0+.034,.013)]
  :[ring(y0-.014,.008),ring(y0-.006,.026),ring(y0+.032,.026),ring(y0+.036,.013)],true,j=>j===0||j===(near?7:3)?tint(dark,.5):dark,near?fit(made.rib,105):made.rib);
 // the crown: how wide and how high, from under the cuff to the pompom
 const K=[[1.04,0],[1.12,.012],[1.18,.032],[1.18,.057],[1.1,.083],[.95,.107],[.73,.125],[.47,.135],[.21,.135],[.03,.13]],top=y0+.026,J=near?19:7,rows=[];
 const lean=(x,h,z)=>{const t=clamp(h/.13,0,1.1);return [x+.012*t*t,top+h-.045*t*t*clamp((cz-z)/.1,-.6,1.2),z-.05*t*t];};
 for(let j=0;j<=J;j++){const f=j/J*(K.length-1),k=Math.min(K.length-2,Math.floor(f)),s=mix(K[k][0],K[k+1][0],f-k),h=mix(K[k][1],K[k+1][1],f-k),t=j/J;
  rows.push(A.map((phi,i)=>{const p=at(phi,.008),g=s*(1+(.05*t*t*Math.sin(phi*7+1)+.022*t*Math.sin(phi*3+2)))+.02*t*(1-t)*4*Math.max(0,-Math.cos(phi))*Math.sin(h*105);return lean(p[0]*g,h,cz+(p[2]-cz)*g);}));}
 S.surface(rows,true,squares(n,near?(j,i)=>(heartKnit[j]?heartKnit[j][(i+5)%10]==='#':j%3===1&&(i+(j%2)*3)%6===0)?cream:green:(j,i)=>j===1||j===3||(j===2&&i%3===0)?cream:green),near?fit(made.knit,108):made.knit);
 pompom(S,lean(0,.153,cz),.036,cream,430);
}
// Partyhatt: a cone rolled from printed card, stapled where it overlaps, which is why the spiral of stripes (every other one glitter, thin gold
// lines between them) does not quite meet there. A ruffle of crêpe paper round the rim, a burst of tinsel at the top and an elastic under the chin.
function buildPartyHat(S){
 const near=S.q===1,cols=['#e8a800','#c81463','#0f74c4','#3f9a14'].map(rgb),gold=rgb('#e8b44a'),white=rgb('#bcb6ab'),c=[0,.386,.318],H=.2,R=.076,turns=.45,seam=2.35,J=near?16:6,m=near?4:2;
 S.map=tip(c,-.15,-.12);
 const cone=(u,t,lift=0)=>{const a=seam+u*tau,r=R*(1-t*.985)+.0026*u+lift;return [c[0]+r*Math.sin(a),c[1]+H*t,c[2]+r*Math.cos(a)];};
 const line=(k,t)=>clamp((k/8-turns)+turns*t,0,1.035); // how far round the card the line before stripe k has come at the height t
 for(let k=0;k<12;k++){
  S.surface(Array.from({length:J+1},(_,j)=>Array.from({length:m+1},(_,i)=>cone(mix(line(k,j/J),line(k+1,j/J),i/m),j/J))),false,cols[k%4],near&&k%2?made.glitter:made.lacquer);
  if(near)S.surface(Array.from({length:J+1},(_,j)=>[-1,1].map(s=>{const u=line(k,j/J);return cone(u>0&&u<1.035?u+s*.0045:u,j/J,.0008);})),false,gold,made.gold);
 }
 if(near)for(const t of [.1,.42])S.tube([cone(1.015,t,.0006),cone(1.02,t,.0018),cone(1.045,t,.0018),cone(1.05,t,.0006)],.0011,rgb('#b8bec6'),made.gold,4);
 if(near)S.surface(Array.from({length:J+1},(_,j)=>[-.0014,.0008].map(l=>cone(1.0355,j/J,l))),false,rgb('#d8d2c4'),made.paper); // the raw edge of the card
 // the ruffle: gathered against the card and waving more and more outwards
 const n=near?176:26,frill=(r,y,wave)=>Array.from({length:n},(_,i)=>{const a=i/n*tau,w=near?Math.sin(a*19+.6*Math.sin(a*5)):i%2*2-1;return [c[0]+(r+wave*.35*w)*Math.sin(a),c[1]+y+wave*w,c[2]+(r+wave*.35*w)*Math.cos(a)];});
 S.surface([frill(R+.029,.002,.0065),frill(R+.016,-.001,.0042),frill(R+.006,.001,.002),frill(R+.0005,.009,0)],true,j=>j?tint(white,j===2?.8:1):blend(white,cols[1],.75),made.paper);
 // the tinsel: narrow strips of coloured foil that fall over to all sides
 const foil=[gold,rgb('#c9ced6'),...cols],top=[c[0],c[1]+H-.006,c[2]],many=near?84:12;
 for(let k=0;k<many;k++){const a=k*2.39996,out=.25+.75*((k*7)%11)/10,l=.05+.018*((k*5)%7)/6,w=near?.0019:.006,wind=near?.9:0,K=near?5:2;
  S.surface(Array.from({length:K+1},(_,j)=>{const t=j/K,r=l*out*Math.sin(t*1.7),y=l*(1.15-.5*out)*Math.sin(t*(1.2+1.5*out)),b=a+wind*t+Math.sin(k)*.4*t,q=b+1.57+t*wind*2,p=[top[0]+r*Math.sin(b),top[1]+y,top[2]+r*Math.cos(b)];
   return [-1,1].map(s=>[p[0]+s*w*Math.sin(q),p[1]+s*w*.6*Math.cos(t*4+k),p[2]+s*w*Math.cos(q)]);}),false,foil[k%6],made.gold);}
 S.map=null; // and the elastic, half sunk in the feathers, behind the eyes and close under the beak
 S.tube(Array.from({length:25},(_,k)=>{const a=1-k/24*5.14;return headPt(.304-.018*Math.cos(a)**2+.02*Math.max(0,-Math.sin(a))**3,a,near?.0002:.002);}),near?.0019:.003,white,cloth,4);
}
// Kockmössa: a chef's toque of starched cotton. A stiff band folded up double and buttoned where it closes, and out of it a crown gathered into
// pleats that billow out and sink a little to one side. There is still some of Tuesday's soup on it.
function buildChefHat(S){
 const near=S.q===1,white=rgb('#cbc8c0'),shade=rgb('#6f7688'),soup=rgb('#c4581a'),y0=.37,cz=.322,at=brow(y0,cz),n=near?64:20;
 S.map=tip([0,y0,cz],-.1,-.08);
 const ring=(y,off)=>Array.from({length:n},(_,i)=>at(i/n*tau,off,y));
 // the band: the cloth itself, and round it the turned-up fold, which stands off it by its own thickness
 S.surface(near?[ring(y0-.011,.006),ring(y0-.013,.011),ring(y0-.011,.0155),ring(y0+.004,.0165),ring(y0+.036,.0175),ring(y0+.0375,.0165),ring(y0+.0365,.0125),ring(y0+.037,.0115),ring(y0+.056,.0115)]
  :[ring(y0-.012,.006),ring(y0-.011,.0165),ring(y0+.037,.0175),ring(y0+.056,.0115)],true,near?j=>j===6||j===7?blend(white,shade,.75):j===8?blend(white,shade,.35):white:j=>j===3?blend(white,shade,.4):white,made.paper);
 if(near){for(const y of [-.0075,.0325])S.stitch([...ring(y0+y,.0176),at(0,.0176,y0+y)],.0085,.001,tint(white,.82));
  const e=dy=>at(1.05,.0195,y0+dy);S.tube([e(-.011),e(.036)],.0013,blend(white,shade,.25),made.paper,4);for(const y of [.002,.024])S.ball(at(.93,.0185,y0+y),.0042,rgb('#e4e0d6'),made.horn,10,.9);}
 // the crown: every pleat is a rounded fold with a sharp crease on either side, in shade down in the creases
 const F=near?26:10,U=near?[0,.12,.32,.68,.88]:[0,.5],m=F*U.length,K=[[1.02,.05,.0],[1.1,.058,.05],[1.27,.072,.075],[1.46,.094,.085],[1.56,.118,.08],[1.53,.14,.075],[1.36,.158,.07],[1.05,.168,.07],[.68,.17,.07],[.32,.165,.06],[.02,.16,0]],rows=near?K:[K[0],K[2],K[4],K[6],K[8],K[10]];
 const puff=i=>Math.sin(Math.PI*U[i%U.length])**.7,big=i=>{const f=Math.floor(i/U.length);return 1+.35*Math.sin(f*2.7+1)+.2*Math.sin(f*5.1);};
 S.surface(rows.map(([g,dy,pl])=>Array.from({length:m},(_,i)=>{const phi=(Math.floor(i/U.length)+U[i%U.length])/F*tau,p=at(phi,.0095),k=g*(1+pl*big(i)*(puff(i)-.45)),h=(dy-.05)/.12,side=Math.sin(phi-.9);
   return [p[0]*k+.016*h*h,y0+dy+.007*pl*10*puff(i)*h-.02*h*h*side*g*.8,cz+(p[2]-cz)*k-.012*h*h];})),true,(j,i)=>{const t=j/(rows.length-1),dip=(1-puff(i))*(near?.75:.6);return blend(white,shade,clamp(dip*(1-(near?.35:.9)*t)+(j===0?.55:j===1?.25:0),0,1));},made.paper);
 if(near)for(const [phi,dy,r] of [[.4,.017,.0088],[.385,.006,.0042],[.53,.024,.0034],[.55,.0105,.0021],[.28,.0255,.0016]]) // the soup
  S.surface([1,.8,1e-3].map((s,j)=>Array.from({length:12},(_,i)=>{const a=-i/12*tau,w=r*s*(1+.13*Math.sin(a*2+phi*40)+.09*Math.sin(a*3+phi*9));return at(phi+w*Math.cos(a)*9,.0176+.0011*(j>0),y0+dy+w*Math.sin(a));})),true,j=>j?soup:tint(soup,.7),made.lacquer);
 S.map=null;
}
// Vikingahjälm: four hammered steel plates held by riveted brass bands, a nose guard, and two thick horns with growth rings and dark tips in brass collars.
// The runes round the brow say DUVA DIARRE, twice, so that nobody can say they were not told.
const hatRunes={D:'0004 2024 0024 0420',U:'0004 0423 2320',V:'0004 0423 2302',A:'0004 0423 0322',I:'1014',R:'0004 0423 2302 0220',E:'0004 2024 0413 1324'}; // each stroke from x, y to x, y on a grid of 2 by 4
function buildViking(S){
 const far=S.q<1,steel=rgb('#6a737e'),brass=rgb('#a8722a'),dark=rgb('#3a2a14'),ivory=rgb('#c9b48a'),bone=rgb('#8d7348'),tar=rgb('#241a14'),n=S.seg(48),y0=.346,cz=.33,at=brow(y0,cz),base=y0+.016;
 const dome=(phi,t,off=0)=>{const p=at(phi,.012+off),s=Math.max(.004,(1-t**2.1)**.6);return [p[0]*s,base+(.084+off)*t,cz+(p[2]-cz)*s];};
 S.surface((far?[0,.3,.6,.85,1]:[0,.14,.3,.46,.62,.77,.89,.965,1]).map(t=>Array.from({length:n},(_,i)=>dome(i/n*tau,t,.005*Math.abs(Math.sin(i/n*tau*2))*Math.sin(Math.PI*(.12+.8*t))))),true,steel,made.hammered);
 // the bands over it, one from front to back and one from ear to ear
 const over=far?[0,.35,.7,1]:[0,.14,.3,.46,.62,.77,.89,.97];
 for(const phi of [0,Math.PI/2]){
  hatStrap(S,[...over.map(t=>dome(phi,t,.003)),...over.map(t=>dome(phi+Math.PI,t,.003)).reverse().slice(far?1:0)],[Math.cos(phi),0,-Math.sin(phi)],.0115,.0035,brass,made.gold);
  if(!far)for(const t of [.2,.44,.68,.88])for(const p of [phi,phi+Math.PI])hatBead(S,dome(p,t,.0065),.0045,steel,made.gold);
 }
 hatBead(S,[0,base+.09,cz],.011,brass,made.gold);
 // the brow band: a raised rim above and below, and between them runes that stand out from the dark ground
 S.surface((far?[[-.014,.006],[-.012,.0205],[.018,.0205],[.0195,.011]]:[[-.015,.006],[-.014,.0195],[-.012,.0212],[-.009,.0212],[-.0075,.018],[.0125,.018],[.014,.0212],[.017,.0212],[.019,.0195],[.0195,.011]]).map(([y,o])=>Array.from({length:n},(_,i)=>at(i/n*tau,o,y0+y))),true,(j)=>!far&&(j===4||j===5)?dark:brass,made.gold);
 if(!far)[...' DUVA DIARRE DUVA DIARRE'].forEach((l,k)=>{
  if(l===' ')return hatBead(S,at(-k/24*tau,.0195,y0+.0025),.006,steel,made.gold);
  const p=(x,y)=>at(-(k+(x/2-.5)*.52)/24*tau,.0185,y0-.005+y*.00375);for(const [a,b,c,d] of hatRunes[l].split(' '))S.tube([p(+a,+b),p(+c,+d)],.0014,brass,made.gold,4);});
 // the nose guard
 for(const [w,o,col,mat] of [[.0035,0,steel,made.hammered],[0,.0028,brass,made.gold]])if(o||!far)
  hatStrap(S,[-.05,-.044,-.034,-.022,-.012,-.002].map(y=>{const p=rimPt(Math.max(y0+y,.306),0,.016+o,cz);return [0,y0+y+w*(y<-.045?-.6:0),p[2]-(y<-.045?.001:0)];}),[1,0,0],t=>w+.0075+.0085*Math.max(0,1-3*t)**1.5+.002*t,.004,col,mat);
 // the horns: along an arc that starts outwards and ends straight up. One is the other's mirror image.
 const L=.21,a0=.08,turnBy=1.6,z0=cz-.008,arc=(s,t,r)=>{const q=a0+turnBy*t,k=L/turnBy,x=.086+k*(Math.sin(q)-Math.sin(a0)),y=y0+.052+k*(Math.cos(a0)-Math.cos(q)),z=z0-.02*t+.045*t*t,m=S.seg(14);
   return Array.from({length:m},(_,i)=>{const e=s*i/m*tau,c=Math.cos(e)*r;return [s*(x+Math.sin(q)*c),y-Math.cos(q)*c,z+Math.sin(e)*r];});},
  thick=t=>.0315*(1-.97*t)**.72,rows=[];
 if(far)for(const t of [0,.2,.4,.6,.75,.9,1])rows.push([t,1,t>.7?1:0]);
 else{for(let k=0;k<9;k++)for(const [f,r] of [[0,.95],[.3,1.035],[.75,1]])rows.push([.08+(k+f)*.062,1+(r-1)*(1-k/11),f?.08*k/9:.45]);for(const t of [.65,.71,.77,.83,.89,.95,.985,1])rows.push([t,1,Math.min(1,(t-.58)*4.5)]);} // [how far out, how thick, how dark]
 for(const s of [-1,1]){
  S.surface(rows.map(([t,r])=>arc(s,t,thick(t)*r)),true,(j)=>{const [t,,d]=rows[j];return t>.6?blend(ivory,tar,d):blend(ivory,bone,d*1.8);},made.horn);
  S.surface((far?[[-.2,.036],[.1,.034]]:[[-.2,.0375],[.015,.0375],[.03,.0335],[.085,.0325],[.095,.0345],[.115,.0342],[.125,.029]]).map(([t,r])=>arc(s,t,r)),true,brass,made.gold);
 }
}
// Cowboyhatt: worn brown felt with a cattleman's crease (one deep fold along the top, a dent on either side of it in front), a brim that is rolled up at the sides, stitched
// and bound, a plaited band with a silver star, and two feathers in it. It was handed in by a horse, and the horse has had a bite of it.
function buildCowboy(S){
 const far=S.q<1,felt=rgb('#482f1e'),worn=rgb('#6b482c'),dark=rgb('#2f1d11'),band=rgb('#2c1a0e'),thread=rgb('#c9a876'),silver=rgb('#8b939e'),n=S.seg(48),c=[0,.381,.336],sz=1.13,nap=finer(made.felt,1.9);
 S.map=tip(c,-.05,-.08);
 const prof=[[.0895,0],[.0885,.02],[.0868,.045],[.0845,.07],[.0815,.09],[.0765,.106],[.068,.117],[.056,.122],[.042,.1235],[.028,.124],[.014,.124],[1e-4,.124]];
 const crown=(r,y)=>Array.from({length:n},(_,i)=>{const a=i/n*tau,t=clamp((y-.06)/.055,0,1);let x=r*Math.sin(a),z=r*Math.cos(a)*sz;x*=1-1.1*t*Math.max(0,z); // narrower in front
  const fold=.036*Math.exp(-((x/.02)**2))*t**1.5*(.3+.7*clamp((z+.085)/.05,0,1));let d=0;for(const s of [-1,1]){const w=t*Math.exp(-(((x-s*.055)/.024)**2)-((z-.046)/.038)**2);d+=.024*w;x-=s*.012*w;}
  return [c[0]+x,c[1]+y-fold-d+.1*t*z,c[2]+z];});
 S.surface((far?prof.filter((_,k)=>[0,3,5,6,7,9,11].includes(k)):prof).map(([r,y])=>crown(r,y)),true,(j,i)=>far?felt:blend(felt,worn,clamp((j-4)*.22,0,.7)),nap);
 // the brim. The bite is in the edge, at the back: three arcs, one for each big tooth
 const bite=2.72,wide=.23,A=Array.from({length:n},(_,i)=>i/n*tau);if(!far)A.push(...Array.from({length:16},(_,k)=>bite-wide+wide*2*(k+.5)/16));A.sort((p,q)=>p-q);
 const edge=a=>{const u=(a-bite)/wide;return .19-(Math.abs(u)<1?(1-u*u)**.5*(.043+.008*Math.abs(Math.sin((u+1)*Math.PI*1.5))):0);};
 const brim=(a,t,d)=>{const r=mix(.086,edge(a),t);return [c[0]+r*Math.sin(a),c[1]+.003+d+.085*Math.sin(a)**2*(r-.086)**2/.0108-.024*Math.cos(a)**2*t,c[2]+r*Math.cos(a)*sz];};
 const sheet=(T,d,col)=>S.surface(T.map(t=>A.map(a=>brim(a,t,d))),true,col,nap);
 sheet(far?[1,.7,.4,0]:[1,.95,.85,.7,.55,.4,.2,0],.0028,(j)=>far||j>1?felt:worn);sheet(far?[0,.6,1]:[0,.35,.7,1],-.0028,dark);
 const B=[...A,A[0]+tau],raw=a=>Math.abs(a-bite)<wide;
 S.tube(B.map(a=>brim(a,1,0)),far?.0055:t=>raw(B[Math.round(t*(B.length-1))])?.0032:.0052,(j)=>!far&&raw(B[j])?worn:dark,nap,6);
 S.stitch([...B.filter(a=>a>bite+wide),...B.filter(a=>a<bite-wide)].map(a=>brim(a,.93,.0042)),.0105,.0011,thread);
 // the band: three rows of plait between two cords
 S.surface((far?[[.0915,.002],[.0905,.03]]:[[.0895,.001],[.0925,.004],[.0918,.0275],[.0872,.0305]]).map(([r,y])=>circ(c,n,r,y,sz)),true,far?band:tint(band,1.7),{...turned(made.knit),du:80,dv:104});
 if(!far)for(const [r,y] of [[.0925,.0035],[.0912,.0285]])S.tube([...circ(c,n,r,y,sz),circ(c,1,r,y,sz)[0]],.0022,band,made.leather,4);
 const on=(phi,y,r=.0925)=>hatSpot([c[0]+r*Math.sin(phi),c[1]+y,c[2]+r*Math.cos(phi)*sz],phi);
 // the star: every point has its own ridge, so that it glitters
 const st=on(.5,.0165),R=.021,tipOf=k=>{const a=k/10*tau,r=k%2?R*.42:R;return st(r*Math.sin(a),r*Math.cos(a),.0035);};
 if(!far)S.surface([[.0165,0],[.0165,.002],[.0145,.0032],[1e-4,.0032]].map(([r,w])=>Array.from({length:20},(_,i)=>st(r*Math.sin(i/20*tau),r*Math.cos(i/20*tau),w))),true,tint(silver,.3),made.hammered);
 for(let k=0;k<10;k++){const m=st(0,0,.009);S.surface([[m,m],[tipOf(k),tipOf(k+1)]],false,silver,made.gold);if(!far&&k%2===0)hatBead(S,tipOf(k),.0028,silver,made.gold);}
 // the feathers: one of the pigeon's own, with its two bars, and a rust-red one
 for(const [phi,lean,len,shade,bars] of [[1.2,.42,.15,'#7d8591','#1b1d22'],[1.02,.12,.112,'#8a3014','#3a130a']]){
  const p=on(phi,.012,.091),pale=rgb(shade),bar=rgb(bars),J=far?4:12;
  S.surface(Array.from({length:J+1},(_,j)=>{const t=j/J,h=t*len,w=.0165*(len/.15)*Math.max(.09,Math.sin(Math.PI*clamp((t-.14)/.9,0,1))**.55),bow=.004+.03*t*t;
   return [-1,0,1].map(s=>p(Math.sin(lean+t*.35)*h+s*w*Math.cos(lean),Math.cos(lean+t*.35)*h-s*w*Math.sin(lean)-Math.abs(s)*w*.45,bow+(s?0:.0022)));}),false,(j,i)=>{const t=j/J;return far?(j>2?bar:pale):t>.86||t>.52&&t<.7?bar:i===1?tint(pale,1.25):pale;},made.satin);
 }
 S.map=null;
}
// Gloria: a ring of light floating over the head. It always shows the camera its bright side, so it is drawn afresh every frame, and place() puts a point of the bird's own space in
// the world. The ring is white-hot where it faces the eye and gold towards its edges, or it would drown in a bright sky. Round it lies its light, a band that faces the camera
// and fades to nothing. (It ends below black: haze is added to all that is drawn, and without that its edge would show from afar.) And sparks flare up here and there.
function drawHalo(place){
 const far=lookDetail()<1,S=far?liveFar:live,n=far?26:60,m=far?5:12,time=performance.now()/1000,none=[-.03,-.03,-.03],c=[0,.51,.325],lean=tip(c,-.08,-.16),shine=1+.08*Math.sin(time*2.1);
 const ring=(a,q=0,r=0)=>place(lean([(.088+r*Math.cos(q))*Math.sin(a),c[1]+r*Math.sin(q),c[2]+(.088+r*Math.cos(q))*Math.cos(a)])),less=(a,b)=>a.map((q,i)=>q-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},cross=(a,b)=>unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]),eye=p=>unit([camera.x-p[0],camera.y-p[1],camera.z-p[2]]),go=(p,a,k)=>p.map((q,i)=>q+a[i]*k);
 const mid=Array.from({length:n},(_,j)=>ring(j/n*tau)),see=mid.map(eye),out=mid.map((p,j)=>cross(less(mid[(j+1)%n],mid[(j+n-1)%n]),see[j]));
 const skin=Array.from({length:n+1},(_,j)=>Array.from({length:m},(_,i)=>ring(j/n*tau,i/m*tau,.0052)));
 S.surface(skin,true,(j,i)=>blend([2.6,1.5,.3],[5,4.3,2.8],Math.max(0,dot(unit(less(skin[j][i],mid[j%n])),see[j%n]))**1.6),aglow);
 // inwards the light reaches less far the flatter the ring is seen, or its near side and its far side would fill the hole between them
 const hub=place(c),up=unit(less(place(lean([c[0],c[1]+.1,c[2]])),hub)),clear=Math.min(1,1.1*Math.abs(dot(up,eye(hub))));
 const light=[[-.022*clear,none],[-.01*clear,[.022,.013,-.01]],[0,[.17,.1,.01]],[.013,[.025,.0165,-.006]],[.038,none]].filter((_,k)=>!far||k%2===0||k===3);
 S.surface(light.map(([o])=>mid.map((p,j)=>go(p,out[j],o))),true,(j)=>light[j][1].map(q=>q*shine),glow);
 for(let k=0;k<(far?3:4);k++){
  const f=time*.4+k*.37,on=f-Math.floor(f),size=.03*Math.sin(Math.PI*on)**4,p=ring(hash(Math.floor(f),k,3)*tau),v=eye(p),side=cross([0,1,0],v),rise=cross(v,side),q=go(p,v,.012);
  S.surface([Array(8).fill(q),Array.from({length:8},(_,i)=>{const r=size*(i%2?.2:i%4?.7:1);return go(go(q,side,r*Math.sin(i/4*Math.PI)),rise,r*Math.cos(i/4*Math.PI));})],true,(j)=>j?none:[1.6,1.3,.7],glow);
 }
}
// The right eye, for what is worn over only one: the head's outline at its height, and the direction it lies in.
const eyeAt=(phi,dy,o)=>{const p=rimPt(.306+dy,phi,o,.33);return [p[0],.306+dy,p[2]];},eyePhi=1.53;
// Ögonlapp: a black leather patch over the right eye, on a strap that runs slanting round the head.
function buildPatch(S){
 const black=rgb('#16171b'),edge=rgb('#30333b'),m=S.seg(20),R=S.seg(4),P=[];
 for(let r=R;r>=0;r--){const k=r/R,row=[];for(let i=0;i<m;i++){const q=i/m*tau;row.push(eyeAt(eyePhi+.43*k*Math.cos(q),.043*k*Math.sin(q)*(Math.sin(q)<0?1.2:1),.007+.005*(1-k*k)));}P.push(row);}
 S.surface(P,true,(j)=>j===0?edge:black,gloss);
 const n=S.seg(40),strap=d=>Array.from({length:n},(_,i)=>{const phi=i/n*tau,y=.345-.037*Math.cos(phi-eyePhi)+d,p=rimPt(y,phi,d?.003:.0075,.33);return [p[0],y,p[2]];});
 S.surface([strap(-.0065),strap(0),strap(.0065)],true,edge,cloth);
}
// 3D-glasögon: the paper kind from the cinema. A white card frame that wraps round the head, one red lens and one cyan.
function buildMovieGlasses(S){
 const paper=rgb('#f4f1ea'),red=rgb('#e3262e'),cyan=rgb('#17bfd3'),at=brow(.313,.33),m=S.seg(28);
 const band=(p0,p1,d0,d1,o,col,batch)=>S.surface([d0,d1].map(d=>Array.from({length:m+1},(_,i)=>at(mix(p0,p1,i/m),o,.313+d))),false,col,batch);
 band(-1.96,1.96,-.036,.036,.011,paper,cloth);band(.22,1.84,-.027,.027,.0135,cyan,gloss);band(-1.84,-.22,-.027,.027,.0135,red,gloss);
 band(1.96,2.6,.008,.036,.008,paper,cloth);band(-2.6,-1.96,.008,.036,.008,paper,cloth);
}
// Monokel: a gold-rimmed eyeglass held in the right eye, with a fine cord that hangs loose from it (see ribbonEnd).
function buildMonocle(S){
 const gold=rgb('#e6b83e'),glint=rgb('#d6e6f2'),m=S.seg(24),ring=(q,o)=>eyeAt(eyePhi+.37*Math.cos(q),.039*Math.sin(q),o);
 S.tube(Array.from({length:m+1},(_,i)=>ring(i/m*tau,.012)),.0058,gold,metal,6);
 if(S.q===1)for(const [p0,w] of [[-.14,.05],[-.02,.02]]){const g=[];for(let k=3;k>=0;k--){const t=k/3;g.push([eyeAt(eyePhi+p0+.12*t,.022-.04*t,.0125),eyeAt(eyePhi+p0+w+.12*t,.022-.04*t,.0125)]);}S.surface(g,false,glint,gloss);}
 S.ball(monoclePin(),.0085,gold,metal,6);
}
const monoclePin=()=>eyeAt(eyePhi,-.046,.013);
// The top of the breast, just under the chin, where a bow tie or the knot of a tie sits: the point, the direction up
// along the breast and the direction straight out from it.
const throat=()=>{const p=headPt(.23,-Math.PI/2,0),n=[0,-.35,.94];return {c:[p[0],p[1]+n[1]*.018,p[2]+n[2]*.018],u:[0,.94,.35],n};};
const neckRing=(S,off,dz=0,m=S.seg(36))=>Array.from({length:m},(_,i)=>{const a=i/m*tau;return headPt(.205-.022*Math.sin(a)+dz,a,off);});
// Fluga: a red bow tie on a band round the neck. Two puffed wings pinched together by a knot.
function buildBowTie(S){
 const red=rgb('#c8202c'),dark=rgb('#8c141e'),{c,u,n}=throat(),Q=S.seg(12),L=S.seg(8);
 for(const s of [-1,1]){const P=[];
  for(let a=0;a<=L+1;a++){const t=Math.min(1,a/L),cap=a>L?.05:1,cx=s*(.012+.07*t),hh=(.009+.033*t**.8)*cap,th=(.006+.011*Math.sin(Math.PI*t)+.004*t)*cap,row=[];
   for(let i=0;i<Q;i++){const q=i/Q*tau,a1=hh*Math.cos(q),a2=th*Math.sin(q)*s+.006-cx*cx*1.4;row.push([c[0]+cx,c[1]+u[1]*a1+n[1]*a2,c[2]+u[2]*a1+n[2]*a2]);}P.push(row);}
  S.surface(P,true,(j)=>j<2||j>L?dark:red,cloth);}
 S.ball([c[0],c[1]+n[1]*.008,c[2]+n[2]*.008],.018,dark,cloth,8,.9);
 const r=neckRing(S,.004);S.tube([...r,r[0]],.006,dark,cloth,5);
}
// Slips: a white collar and the knot of a tie. The tie itself is loose cloth (see ribbonEnd).
function buildTie(S){
 const navy=rgb('#22386b'),white=rgb('#f3f0ea'),{c,n}=throat();
 S.surface([neckRing(S,.003,-.017),neckRing(S,.012,-.013),neckRing(S,.012,.013),neckRing(S,.003,.017)],true,white,cloth);
 roundBox(S,[c[0],c[1]+n[1]*.006,c[2]+n[2]*.006],[.021,.021,.015],.7,navy,cloth,6,10);
}
// Guldkedja: a heavy gold chain that sags under the neck, with a round medallion set with a red stone.
function buildChain(S){
 const gold=rgb('#f2c544'),deep=rgb('#b98a28'),ruby=rgb('#c8202c'),{u,n}=throat(),m=S.q<1?30:60,path=[];
 for(let i=0;i<=m;i++){const a=i/m*tau+Math.PI/2,sag=Math.max(0,-Math.sin(a));path.push(headPt(.2-.024*Math.sin(a),a,.009+.03*sag**3));}
 S.tube(path,t=>.009*(1+.28*Math.cos(t*m*Math.PI)),(j)=>j%2?gold:deep,metal,6);
 let z=.14;while(z<.23&&ringAt(z)[1]-ringAt(z)[3]<.03)z+=.004; // where the breast is at the height the medallion hangs
 const M=[0,.03,z+.022],low=path[m/2];
 S.tube([low,[M[0],M[1]+u[1]*.04,M[2]+u[2]*.04]],.004,gold,metal,4);
 S.map=p=>[M[0]+p[0],M[1]-p[2]*u[1]+p[1]*n[1],M[2]-p[2]*u[2]+p[1]*n[2]];
 S.lathe([[1e-4,.009],[.031,.009],[.041,.005],[.044,0],[.041,-.005],[1e-4,-.006]],[0,0,0],(j)=>j===2||j===3?deep:gold,metal,20);
 S.ball([0,.011,0],.015,ruby,gloss,8,.7);S.map=null;
}
// What is carried on the back lies along its slope, between the wings, held by two straps over the shoulders.
const onBack=(put=>p=>put([p[0],p[1]-.022,p[2]]))(tip([0,.25,.02],0,-.27)); // (down on the back, flames and all)
function packStraps(S,col){for(const s of [-1,1]){const st=[];for(let k=0;k<=8;k++){const t=k/8;st.push(headPt(.125-.05*t,Math.PI/2-s*mix(.42,1.95,t),.011));}S.tube(st,.0105,col,cloth,5);}}
// Ryggsäck: a small red school bag with a front pocket, side pockets, zips and a carrying handle.
function buildBackpack(S){
 const red=rgb('#d8452f'),dark=rgb('#a52f1f'),grey=rgb('#3b3f47'),yellow=rgb('#f2c544'),y=.25,z=.02;
 S.map=onBack;
 roundBox(S,[0,y+.058,z-.005],[.09,.056,.105],.5,red,made.canvas,10,20);
 roundBox(S,[0,y+.108,z-.04],[.064,.022,.05],.55,dark,made.canvas,6,14);
 for(const s of [-1,1])roundBox(S,[s*.094,y+.05,z-.03],[.02,.035,.045],.6,dark,made.canvas,6,10);
 S.tube([[-.07,y+.113,z+.035],[0,y+.119,z+.04],[.07,y+.113,z+.035]],.0045,grey,cloth,4);
 S.tube([[-.045,y+.129,z-.02],[.045,y+.129,z-.02]],.004,yellow,metal,4);
 const h=[];for(let k=0;k<=6;k++){const t=k/6*Math.PI;h.push([.03*Math.cos(t),y+.075+.018*Math.sin(t),z+.1+.028*Math.sin(t)]);}S.tube(h,.007,grey,cloth,5);
 S.map=null;packStraps(S,grey);
}
// Jetpack: two steel tanks with a red stripe, joined by a block and a brass pipe, each ending in a dark nozzle that glows
// inside. The flames are drawn afresh every frame (see drawLook).
const jetNozzle=s=>[s*.06,.314,-.155];
function buildJetpack(S){
 const silver=rgb('#c9d0d8'),red=rgb('#d8452f'),dark=rgb('#3a3f47'),brass=rgb('#c99a3a'),hot=rgb('#ffb347'),y=.314,z=.02;
 S.map=onBack;
 for(const s of [-1,1]){const x=s*.06,P=[];for(let k=0;k<=14;k++)P.push([x,y,z-.12+.23*k/14]);
  S.tube(P,t=>.052*Math.sqrt(Math.max(.02,1-Math.max(0,Math.abs(2*t-1)-.72)**2/.0784)),(j)=>(S.q<1?j===5:j===9||j===10)?red:silver,metal,14);
  S.tube([[x,y,z-.11],[x,y,z-.14],[x,y,z-.175]],t=>.02+.018*t,dark,metal,10);
  S.ball([x,y,z-.166],.027,hot,aglow,8,.6);}
 roundBox(S,[0,y-.014,z],[.035,.03,.075],.5,dark,metal,6,10);
 S.tube([[-.06,y+.036,z+.04],[0,y+.05,z+.04],[.06,y+.036,z+.04]],.011,brass,metal,6);
 S.ball([0,y+.02,z-.02],.014,brass,metal,8);
 S.map=null;packStraps(S,dark);
}
function drawLook(into,onSkin,toBody){ // onSkin places a point that follows the skin where it lies, toBody one that rides on the body
 const head=wearing('head');
 if(head==='keps')rigid('keps',into,undefined,buildCap);
 if(head==='hatt')rigid('hatt',into,1,buildTopHat);
 if(head==='krona')rigid('krona',into,1,buildCrown);
 if(head==='pannband'){
  rigid('pannband',into,undefined,buildHeadband);
  const red=rgb('#b0141a'),dark=rgb('#7d0d12');
  for(const s of [-1,1]){ribbonEnd('band'+s,onSkin(bandEnd(s)),13,.027,t=>.0165+.005*t,(i,j)=>tint(red,i===1?.68:j%4===2?.85:1),dark,1);if(lookDetail()===1)fray('band'+s,red);}
 }
 if(head==='mossa')rigid('mossa',into,undefined,buildBeanie);
 if(head==='party')rigid('party',into,1,buildPartyHat);
 if(head==='kock')rigid('kock',into,1,buildChefHat);
 if(head==='viking')rigid('viking',into,1,buildViking);
 if(head==='cowboy')rigid('cowboy',into,1,buildCowboy);
 if(head==='gloria')drawHalo(p=>{const o=[0,0,0];into(p[0],p[1],p[2],o,0,1);return o;});
 const eyes=wearing('eyes'),neck=wearing('neck'),back=wearing('back');
 if(eyes==='brillor')rigid('brillor',into,1,buildShades);
 if(eyes==='lapp')rigid('lapp',into,undefined,buildPatch);
 if(eyes==='bio')rigid('bio',into,1,buildMovieGlasses);
 if(eyes==='monokel'){rigid('monokel',into,1,buildMonocle);const gold=rgb('#e6b83e');ribbonEnd('monokel',onSkin(monoclePin()),10,.024,.0035,()=>gold,gold);}
 if(neck==='fluga')rigid('fluga',into,undefined,buildBowTie);
 if(neck==='kedja')rigid('kedja',into,undefined,buildChain);
 if(neck==='slips'){
  rigid('slips',into,undefined,buildTie);
  const {c,u,n}=throat(),navy=rgb('#22386b'),red=rgb('#c8202c');
  ribbonEnd('slips',onSkin([c[0],c[1]-u[1]*.014+n[1]*.012,c[2]-u[2]*.014+n[2]*.012]),11,.03,t=>t>.84?.002+.034*(1-t)/.16:.013+.025*t,(i,j)=>j%3===1?red:navy,navy,1);
 }
 if(back==='ryggsack')rigid('ryggsack',into,0,buildBackpack);
 if(back==='jetpack'){
  rigid('jetpack',into,0,buildJetpack);
  // the flames: longer the faster the bird flies (see burn in goo.js)
  const power=clamp(Math.hypot(forwardSpeed(),bird.vy)/30,.35,1.2);flames.length=0;
  for(const k of [-1,1]){const f=jetNozzle(k);flames.push([toBody(onBack(f)),toBody(onBack([f[0],f[1],f[2]-.24-.3*power])),power]);}
 }
 if(neck==='halsduk'){
  rigid('halsduk',into,undefined,buildScarf);
  const k=scarfKnot(),blue=rgb('#2f6fbf'),navy=rgb('#255596'),cream=rgb('#ece6d6');
  for(const [n,dx] of [[0,-.03],[1,.03]])ribbonEnd('scarf'+n,onSkin([k[0]+dx,k[1]-.02,k[2]+.01*n]),13,.036,.04,(i,j)=>j===9||j===10?cream:i===1?blue:navy,cream,true); // two cream stripes near the end
 }
 drawCape(onSkin);
}
// ---- Garderoben: the wardrobe ------------------------------------------------------------------------------------------
// A screen of its own: the bird on show up in the sky, to be turned by dragging, and beside it a shelf for each part of the
// body with a tile for every thing there is. A tile carries a real picture of the thing (see makeThumb), grey and with a lock
// until it has been earned. Picking a tile puts the thing on the bird at once: for good if it is unlocked, otherwise only to look at.
const W={slot:'head',first:null,receipt:0,pick:{},yaw:.95,tilt:.2,dist:1.1,span:.8,aim:[0,.33,.3],lastDrag:-9,thumbs:{},queue:[],fresh:new Set(),told:new Set(),box:null};
try{W.told=new Set(JSON.parse(localStorage.getItem('fagelbajs.lookTold')||'[]'));W.fresh=new Set(JSON.parse(localStorage.getItem('fagelbajs.lookNew')||'[]'));}catch{}
function saveNews(){try{localStorage.setItem('fagelbajs.lookTold',JSON.stringify([...W.told]));localStorage.setItem('fagelbajs.lookNew',JSON.stringify([...W.fresh]));}catch{}markNav();}
// How the bird is looked at for each part of the body: from which side, how steeply, and how many metres fit across the picture.
const stageView={
 head:{yaw:.95,tilt:.07,dist:1.3,span:.88,aim:[0,.35,.28]},eyes:{yaw:.62,tilt:.03,dist:1.2,span:.63,aim:[0,.297,.323]},neck:{yaw:1,tilt:.06,dist:1.5,span:1.05,aim:[0,.2,.2]},
 back:{yaw:2.5,tilt:.4,dist:3,span:2.5,aim:[0,.05,-.5]},poop:{yaw:1.7,tilt:-.04,dist:3.4,span:2.7,aim:[0,-.3,-.34]}};
// The same for the small pictures on the tiles, thing by thing.
const thumbView={keps:{yaw:.9,tilt:.22,dist:1.1,span:.44,aim:[0,.341,.332]},pannband:{yaw:1.15,tilt:.2,dist:1.2,span:.55,aim:[0,.31,.25]},hatt:{yaw:.9,tilt:.12,dist:1.2,span:.49,aim:[0,.402,.315]},
 krona:{yaw:.9,tilt:.16,dist:1.2,span:.44,aim:[0,.411,.315]},brillor:{yaw:.55,tilt:.08,dist:1,span:.37,aim:[0,.306,.349]},halsduk:{yaw:1,tilt:.12,dist:1.3,span:.7,aim:[0,.18,.22]},
 mantel:{yaw:2.55,tilt:.5,dist:2.8,span:1.9,aim:[0,.05,-.55]},regnbage:{yaw:1.7,tilt:0,dist:3,span:1.5,aim:[0,-.5,-.5]},guld:{yaw:1.7,tilt:0,dist:3,span:1.5,aim:[0,-.5,-.5]},
 gift:{yaw:1.7,tilt:0,dist:3,span:1.5,aim:[0,-.5,-.5]},blabar:{yaw:1.7,tilt:0,dist:3,span:1.5,aim:[0,-.5,-.5]},
 mossa:{yaw:.9,tilt:.2,dist:1.1,span:.49,aim:[0,.38,.305]},party:{yaw:.9,tilt:.1,dist:1.2,span:.55,aim:[0,.419,.315]},kock:{yaw:.9,tilt:.1,dist:1.2,span:.58,aim:[0,.419,.315]},
 viking:{yaw:.7,tilt:.12,dist:1.2,span:.63,aim:[0,.393,.315]},cowboy:{yaw:.9,tilt:.16,dist:1.2,span:.62,aim:[0,.385,.315]},gloria:{yaw:.9,tilt:.2,dist:1.2,span:.55,aim:[0,.402,.315]},
 bio:{yaw:.55,tilt:.08,dist:1,span:.37,aim:[0,.306,.349]},lapp:{yaw:1.05,tilt:.08,dist:1,span:.39,aim:[.04,.306,.332]},monokel:{yaw:1.05,tilt:.04,dist:1,span:.39,aim:[.04,.289,.332]},
 fluga:{yaw:.6,tilt:-.2,dist:1.2,span:.56,aim:[0,.13,.25]},slips:{yaw:.75,tilt:-.12,dist:1.3,span:.74,aim:[0,.06,.18]},kedja:{yaw:.65,tilt:-.18,dist:1.2,span:.6,aim:[0,.1,.23]},
 ryggsack:{yaw:2.35,tilt:.5,dist:1.6,span:.9,aim:[0,.27,0]},jetpack:{yaw:2.45,tilt:.42,dist:1.7,span:1.05,aim:[0,.27,-.06]}};
// Some things are too small for the view of their part of the body, or sit where it does not look: these get their own.
const itemView={fluga:{yaw:.7,tilt:-.14,dist:1.4,span:.9,aim:[0,.16,.24]},slips:{yaw:.85,tilt:-.08,dist:1.5,span:1.1,aim:[0,.08,.16]},kedja:{yaw:.7,tilt:-.14,dist:1.4,span:.9,aim:[0,.14,.22]},
 ryggsack:{yaw:2.3,tilt:.42,dist:2,span:1.5,aim:[0,.22,-.05]},jetpack:{yaw:2.4,tilt:.38,dist:2.1,span:1.7,aim:[0,.2,-.15]}};
const wardrobeOpen=()=>!$('wardrobe').hidden;
const wornNow=slot=>{const l=lookList.find(l=>l.id===worn[slot]);return l&&unlocked(l)?l.id:null;};
const isNew=l=>W.fresh.has(l.id)&&!unlockAll;
function markNav(){const b=document.querySelector('#nav [data-view=looks]');if(b)b.classList.toggle('news',W.fresh.size>0&&!unlockAll);}
function openWardrobe(){
 if(!looksLive)return;
 W.pick={};for(const [slot] of lookSlots)W.pick[slot]=wornNow(slot);
 W.queue=lookList.filter(l=>!W.thumbs[l.id]);W.box=null;W.lastDrag=-9;
 $('wardrobe').hidden=false;document.body.classList.add('wardrobe');pausedDrawn=false;
 const l=lookList.find(l=>l.id===W.first);W.first=null;if(l)W.slot=l.slot; // straight from the ticket: that thing is put on at once
 drawShelf();if(l)pickLook(l.slot,l.id);else{drawWardrobeUI();showPicks();}
 dirtySign();swingTag();showPicked();document.querySelector('.tile.on')?.focus({preventScroll:true});
}
function closeWardrobe(){
 $('wardrobe').hidden=true;document.body.classList.remove('wardrobe');tryOn=null;applyLook();pausedDrawn=false;
 $('go').focus({preventScroll:true}); // Space flies, it does not open the wardrobe again
}
// What the bird on show is wearing: the picked thing in every slot, earned or not.
function showPicks(){tryOn={};for(const [slot] of lookSlots)tryOn[slot]=W.pick[slot]||null;applyLook();}
function pickLook(slot,id){
 const l=lookList.find(l=>l.id===id);W.pick[slot]=id||null;
 if(!id||unlocked(l)){worn[slot]=id||null;saveWorn();} // earned: it is worn from now on; locked: only tried on here
 if(id&&W.fresh.delete(id))saveNews();
 showPicks();drawWardrobeUI(true);showPicked();if(slot==='poop')splatWardrobe(id||'none');
 if(id&&unlocked(l)&&state!=='pause')tone(190,60,.09,'triangle',.1,.2); // the stamp comes down
}
// ---- The wardrobe as the city's lost property office: a shelf for each part of the body, and a form for what is on the bird.
const shelfSign={head:'huvud',eyes:'ogon',neck:'hals',back:'rygg',poop:'duva'};
const shelfNote={ // a note on every shelf, another one after each flight
 head:['Hattar lämnas ut till den som har huvud.','En hatt per huvud. Vi har haft problem.','Har du tappat huvudet? Fel lucka.'],
 eyes:['Ta inte två par. Duvan har bara två ögon.','Kan du läsa det här? Då räcker det med ett par.','Fågelskådning går åt båda hållen.'],
 neck:['Duvor utan hals hänvisas till hyllan för huvud.','Giraffer hänvisas till lucka fyra.','Slips är inget krav. Det är duvan som vill.'],
 back:['Väskor öppnas inte. Vi har lärt oss.','Jetpack startas utomhus. Tack.','Lyft med benen. Duvan har två.'],
 poop:['Den här hyllan torkas av varje fredag.','Rör ej. Nymålat. Nej, inte målat.','Handskar finns vid utgången. Fanns.']};
const receipt=['Ingen bytesrätt efter första splatt.','Sparas på den här enheten, även fläckarna.','Lämnas åter ren. Det har aldrig hänt.','Kvitto lämnas på närmaste biltak.','Fjädrar i fodret ingår.'];
const nothing={head:['Barhuvad','Som naturen tänkt.'],eyes:['Bara ögon','Blicken är fri. Duvan ser dig.'],neck:['Bar hals','Duvans mamma är orolig.'],back:['Bar rygg','Lättare att lyfta så.'],poop:['Vanligt vitt','Godkänt av kommunen.']};
const share=([a,b])=>Math.min(1,(a||0)/b),thumb=l=>{const t=W.thumbs[l.id];return t?t[+!unlocked(l)]:'';};
// The things on the chosen shelf. Made anew when another shelf is chosen; what is picked, worn, new or locked is marked by drawWardrobeUI.
function drawShelf(){
 const things=lookList.filter(l=>l.slot===W.slot),grid=$('w-grid');
 grid.className=things.length>5?'':'fa';
 grid.innerHTML='<button class="tile" data-item=""><i><span class="rund">'+roundSign(shelfSign[W.slot],{over:W.slot!=='poop',size:W.slot==='poop'?62:56})+'</span></i><b>'+(W.slot==='poop'?'Vanligt':'Inget')+'</b></button>'+things.map(l=>{
  const [,b]=l.have();return '<button class="tile" data-item="'+l.id+'"><i><img alt="">'+(b>1?'<u><s></s></u>':'')+'</i><b>'+esc(l.name)+'</b><em class="las">'+signIcon('las')+'</em><em class="ja">'+signIcon('ja')+'</em><em class="nyhet">Ny</em></button>';}).join('')+
  '<p class="hyllan" style="--fri:'+(4-(things.length+1)%4)+';--fri3:'+(3-(things.length+1)%3)+'">'+shelfNote[W.slot][flights%3]+'</p>';
 grid.scrollLeft=grid.scrollTop=0;
}
// On a phone the shelf scrolls: what is picked is brought to where it can be seen.
function showPicked(){
 const grid=$('w-grid'),t=grid.querySelector('.on'),a=t?.getBoundingClientRect(),b=grid.getBoundingClientRect();if(!t)return;
 if(a.left<b.left||a.right>b.right)grid.scrollLeft+=a.left+a.width/2-b.left-b.width/2;
 if(a.top<b.top||a.bottom>b.bottom)grid.scrollTop+=a.top+a.height/2-b.top-b.height/2;
}
function drawWardrobeUI(stamp){
 const of=slot=>lookList.filter(l=>l.slot===slot),pick=W.pick[W.slot]||'';
 $('w-count').innerHTML='<small>Hämtat</small><b class="tn">'+lookList.filter(unlocked).length+'</b><small>av '+lookList.length+'</small>';
 $('w-tabs').innerHTML=lookSlots.map(([slot,name])=>'<button data-slot="'+slot+'" class="skylt lyse'+(slot===W.slot?' on':'')+'" aria-pressed="'+(slot===W.slot)+'">'+signIcon(shelfSign[slot])+name+(of(slot).some(isNew)?'<em class="nyhet">Ny</em>':'')+'</button>').join('');
 for(const b of $('w-grid').querySelectorAll('.tile')){
  const l=lookList.find(l=>l.id===b.dataset.item),open=!l||unlocked(l),on=pick===b.dataset.item,img=b.querySelector('img'),bar=b.querySelector('u');
  b.className='tile'+(on?' on':'')+(open?'':' locked')+(l&&wornNow(l.slot)===l.id?' worn':'')+(l&&isNew(l)?' new':'');b.setAttribute('aria-pressed',on);
  if(!l)continue;
  b.title=open?'':l.need;const src=thumb(l);if(src&&img.src!==src)img.src=src;
  if(bar){bar.hidden=open||!share(l.have());bar.firstChild.style.width=100*share(l.have())+'%';}
 }
 const l=lookList.find(l=>l.id===pick),info=$('w-info');
 if(!l){const [name,text]=nothing[W.slot];info.innerHTML='<div><small>Föremål</small><h3>'+name+'</h3><p>'+text+'</p></div><div class="k2"><small>Anmärkning</small><p>Hyllan är full. Välj något.</p><p class="fin">Allt du hämtar sparas på den här enheten.</p></div>';return;}
 const open=unlocked(l),[a,b]=l.have();
 info.innerHTML='<div><small><u>Föremål '+(117+37*lookList.indexOf(l))+'</u><span>'+starSign(1).repeat(l.rarity)+starSign(0).repeat(5-l.rarity)+'</span>'+rarityNames[l.rarity]+'</small><h3>'+esc(l.name)+'</h3><p>'+esc(l.about)+'</p></div>'+
  (open?'<div class="k2"><small>Utlämnat till</small><p class="vem">Duva, grå</p><p class="fin">'+receipt[W.receipt++%receipt.length]+'</p>'+(wornNow(l.slot)===l.id?'<em class="stampel'+(stamp===true?' nu':'')+'">Utlämnat</em>':'')+'</div>':
   '<div class="k2"><small>Lämnas ut mot</small><p class="krav"><span>'+esc(l.need)+'</span>'+(b>1?'<b class="tn">'+number(Math.min(a||0,b))+' / '+number(b)+'</b>':'')+'</p>'+(b>1?stopLine(ui.form==='wide'?200:314,b<=5?b:5,share([a,b]),{white:true,r:7,h:28,bus:a>0?28:0}):'')+'<p class="fin">Får provas, ej flygas.</p><em class="stampel prov">Endast provning</em></div>');
}
// ---- The pigeon has been here too. The splats are those of the menus (splatSign in signs.js), but in the colour of what the bird is loaded with.
function splatOf(kind,n,drip,x,y,d,how){
 const c=kind!=='none'&&gooKinds[kind],svg=splatSign(n,drip,'class="'+how+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;--d:calc('+Math.round(d)+'*var(--u))"');if(!c)return svg;
 let coat=0,finger=0; // (a splat is drawn three times: its shadow, its shaded side and its top, and then what was darker in it. In the rainbow every finger has its own colour.)
 return svg.replace(/ color="#\w+"| fill="#\w+"|<g transform="rotate\([^)]*\)"/g,q=>q[1]==='c'?(++coat===1?q:' color="'+c[coat===2?3:0]+'"'):q[1]==='f'?' fill="'+c[1]+'"':coat===3&&kind==='regnbage'?q+' color="'+c[finger++%c.length]+'"':q);
}
// One more on the sign that says what this is, x and y in hundredths of it. Only the last few stay.
let splatted=0;
function splatWardrobe(kind,x,y){
 const k=$('w-kladd'),old=k.querySelectorAll('.ny');if(old.length>7)old[0].remove();
 const r=i=>hash(++splatted,i,9);k.insertAdjacentHTML('beforeend',splatOf(kind,40+splatted,20+40*r(1),x??(ui.form==='pc'?88:74)+9*r(2)+(ui.form==='pc'?0:12*r(5)),y??18+44*r(3),50+34*r(4),'ny')); // (beside the letters, unless somebody aims)
 if(state!=='pause')try{sound ||= new AudioContext();sound.resume().catch(()=>{});setupAudio();play('hitsplat'+(1+splatted%4),.5);}catch{} // (the city keeps quiet in a pause)
}
// How dirty that sign is when one comes in: more for every few things that have been fetched, and never on a letter.
function dirtySign(){
 const got=lookList.filter(unlocked).length,spots=[[93,20,54,46],[3,99,46,0],[80,98,40,0],[60,3,40,16]];
 $('w-kladd').innerHTML=spots.slice(0,Math.ceil(got/5)).map(([x,y,d,drip],i)=>splatOf('none',i+11,drip,x,y,d,'gammal')).join('');
}
function swingTag(){const c=$('w-count');c.classList.remove('gung');void c.offsetWidth;c.classList.add('gung');}
$('w-stage').innerHTML='<p><span class="rund">'+roundSign('rond',{size:70})+'</span><b class="malad">Dra i duvan så vrider den sig</b></p>';
$('w-count').onclick=swingTag;
document.querySelector('#w-head h2').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();splatWardrobe(W.pick.poop||'none',100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);};
$('wardrobe').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='w-back')closeWardrobe();
 else if(b.dataset.slot){W.slot=b.dataset.slot;W.lastDrag=-9;drawShelf();drawWardrobeUI();showPicked();document.querySelector('#w-tabs .on').focus({preventScroll:true});}
 else if(b.classList.contains('tile'))pickLook(W.slot,b.dataset.item);
 else if(b.id==='w-clear'){for(const [slot] of lookSlots){W.pick[slot]=null;worn[slot]=null;}saveWorn();showPicks();drawWardrobeUI();}
 else if(b.id==='w-random'){ // one earned thing, or nothing, in every slot
  for(const [slot] of lookSlots){const mine=lookList.filter(l=>l.slot===slot&&unlocked(l)),l=mine[Math.floor(Math.random()*(mine.length+(slot==='head'?0:1)))];W.pick[slot]=worn[slot]=l?l.id:null;}
  saveWorn();showPicks();drawWardrobeUI(true);showPicked();}
 else if(b.dataset.unlockall){unlockAll=!unlockAll;try{localStorage.setItem('fagelbajs.unlockAll',unlockAll?'yes':'no');}catch{}for(const [slot] of lookSlots)if(W.pick[slot]&&!unlocked(lookList.find(l=>l.id===W.pick[slot])))W.pick[slot]=wornNow(slot);b.textContent=unlockAll?'Test: lås igen':'Test: lås upp allt';showPicks();drawWardrobeUI();markNav();}
});
if(testSite){const b=document.createElement('button');b.className='skylt lyse';b.dataset.unlockall=1;b.textContent=unlockAll?'Test: lås igen':'Test: lås upp allt';$('w-actions').prepend(b);}
// Dragging on the bird turns it; left alone for a few seconds it goes back to swaying gently.
{const st=$('w-stage');let from=null;
 st.onpointerdown=e=>{st.setPointerCapture(e.pointerId);from=[e.clientX,e.clientY];st.classList.add('held','used');};
 st.onpointermove=e=>{if(!from)return;W.yaw-=(e.clientX-from[0])*.011;W.tilt=clamp(W.tilt+(e.clientY-from[1])*.007,-.45,1.1);from=[e.clientX,e.clientY];W.lastDrag=performance.now()/1000;};
 st.onpointerup=st.onpointercancel=()=>{from=null;st.classList.remove('held');};}
addEventListener('resize',()=>{W.box=null;if(wardrobeOpen())requestAnimationFrame(()=>{W.box=null;drawWardrobeUI();showPicked();});}); // (after fit() has said which of the three pictures it is now)
if(looksLive){const b=document.createElement('button');b.dataset.view='looks';b.innerHTML='<i class="ruta brun">'+signIcon('huvud')+'</i>Garderob';$('nav').prepend(b);markNav();}
// The arrow in the ticket opens the wardrobe with that thing on.
addEventListener('click',e=>{const b=e.target.closest?.('[data-prova]');if(b)W.first=b.dataset.prova;},true);
// What has been earned since last time: said once on the ticket, and marked as new in the wardrobe until it has been looked at.
// With nothing new it says what is closest instead.
function lookNews(){
 if(unlockAll)return '';
 const fresh=lookList.filter(l=>unlocked(l)&&!W.told.has(l.id)).sort((a,b)=>b.rarity-a.rarity);if(!fresh.length)return lookNext(nearestLook());
 for(const l of fresh){W.told.add(l.id);W.fresh.add(l.id);}saveNews();W.slot=fresh[0].slot; // the wardrobe opens where the new thing is
 return '<div class="hel nytt"><div><small>Nytt i garderoben</small><p class="ifylld">'+esc(fresh[0].name)+(fresh.length>1?' <span>och '+(fresh.length-1)+' till</span>':'')+'</p></div><button type="button" class="pil" data-view="looks" data-prova="'+fresh[0].id+'">Prova</button></div>';
}
// The locked thing that is closest: the one with the largest share done. Things that are either done or not cannot be close, so they
// are only suggested when nothing that can be counted is under way, the most common first.
function nearestLook(list=lookList){
 const left=list.map(l=>{const [a,b]=l.have();return {l,a:a||0,b,share:(a||0)/b};}).filter(q=>q.a<q.b),going=left.filter(q=>q.b>1&&q.a>0);
 if(going.length)return going.reduce((m,q)=>q.share>m.share?q:m);
 const odd=left.filter(q=>q.b===1),rest=odd.length?odd:left;return rest.length?rest.reduce((m,q)=>q.l.rarity<m.l.rarity?q:m):null;
}
function lookNext(q){
 if(!q)return '';const count=q.b>1&&q.a>0;
 return '<div class="hel nytt nast"><div><small>Närmast i garderoben</small><p class="ifylld">'+esc(q.l.name)+'</p></div><div class="vag'+(count?' matt':'')+'"><p><span>'+esc(q.l.need)+'</span>'+(count?'<span class="tn">'+number(q.a)+' / '+number(q.b)+'</span>':'')+'</p>'+(count?stopLine(190,q.b<=5?q.b:5,q.share,{white:true,r:5,h:14}):'')+'</div></div>';
}
// ---- The bird on show. It is not the bird of the game (which may be lying dead in a street) but one of its own, gliding
// high above the same spot. While it is drawn it stands in for the real one, so that everything that draws a bird just works.
const stageBird={...restFlight(),...restMoves(),x:0,y:0,z:0,angle:0,bank:0,turn:0,spread:1,speed:14,vy:0,fold:0,steep:0,climb:0,flare:0,effort:.22,brake:0,snare:0,squirm:0,vb:0,vp:.03};
function onStage(draw,pooping){
 const real={bird,crash,drops,thrown,hawk,splash,mist,plume};
 stageBird.x=bird.x;stageBird.z=bird.z;stageBird.y=76;
 bird=stageBird;crash=null;thrown=[];hawk=null;splash=[];mist=[];plume=[];drops=pooping?demoDrops():[];fogBoost=2.5;
 try{draw();}finally{({bird,crash,drops,thrown,hawk,splash,mist,plume}=real);fogBoost=1;}
}
// A steady trickle to show what the droppings look like: drops born one after another at the vent, falling behind.
function demoDrops(){
 const v=ventPoint(),t=performance.now()/1000,gap=.055,first=Math.floor(t/gap),out=[];
 for(let k=15;k>=0;k--){const n=first-k,age=t-n*gap;
  out.push({x:v[0],y:v[1],z:v[2],vx:.5*Math.sin(n*.73),vy:-3,vz:-3.2+.4*Math.sin(n*2.1),age,r:n%7===0?.15:.06+.05*hash(n,2,6),seed:n,big:n%7===0,dark:n%4===0,hot:false});}
 return out;
}
// Aims the camera at a point of the bird (aim, in its own space) from the side yaw and the height tilt, so that the point
// lands at the pixel px,py and `span` metres at its distance fill `size` pixels.
function stageCamera(aim,yaw,tilt,dist,span,px,py,size){
 const T=birdPoint(aim),a=bird.angle+yaw,flat=dist*Math.cos(tilt),cx=T[0]+Math.sin(a)*flat,cz=T[2]+Math.cos(a)*flat,cy=T[1]+dist*Math.sin(tilt);
 scale=size/span*dist;
 const turn=Math.atan2(T[0]-cx,T[2]-cz)-Math.atan((px-width/2)/scale),pitch=tilt+Math.atan((height*.43-py)/scale);
 camera={x:cx,y:cy,z:cz,s:Math.sin(turn),c:Math.cos(turn),cp:Math.cos(pitch),sp:Math.sin(pitch),cr:1,sr:0,near:.05};
}
function drawWardrobe(dt){
 const v=itemView[W.pick[W.slot]]||stageView[W.slot],t=performance.now()/1000,k=1-Math.exp(-dt*5);
 if(t-W.lastDrag>3.5){W.yaw=mix(W.yaw,v.yaw+.4*Math.sin(t*.45),k*.35);W.tilt=mix(W.tilt,v.tilt,k*.35);}
 W.dist=mix(W.dist,v.dist,k);W.span=mix(W.span,v.span,k);for(let i=0;i<3;i++)W.aim[i]=mix(W.aim[i],v.aim[i],k);
 if(W.queue.length)makeThumb(W.queue.shift()); // one small picture a frame until every tile has its own
 if(!W.box){const r=$('w-stage').getBoundingClientRect();W.box=[r.left+r.width/2,r.top+r.height*.5,Math.min(r.width,r.height*1.2)];}
 onStage(()=>{
  clothDt=Math.min(dt||1/60,.05);updateCape(clothDt);
  stageCamera(W.aim,W.yaw,W.tilt,W.dist,W.span,W.box[0],W.box[1],W.box[2]);draw3D();
 },W.slot==='poop');
}
// The picture on a tile: the bird wearing only that thing, drawn in the middle of the screen and copied from there.
// (The frame that is shown is drawn afterwards, on top, so this one is never seen.)
function makeThumb(l){
 const size=Math.round(160*Math.min(devicePixelRatio||1,1.6)),side=Math.min(width,height)*.5,v=thumbView[l.id],was=tryOn,phase=wingPhase,now={...stageBird};
 tryOn={head:null,eyes:null,neck:null,back:null,poop:null,[l.slot]:l.id};applyLook();wingPhase=3.3;
 onStage(()=>{
  Object.assign(stageBird,restMoves(),{effort:.22});clothDt=1/60;
  if(['mantel','pannband','halsduk','slips','monokel'].includes(l.id))for(let i=0;i<45;i++){updateCape(1/60);dyn.n=0;goo.n=0;glow.n=0;for(const b of extraBatches)b.n=0;renderBird();} // let the cloth settle in the wind first
  stageCamera(v.aim,v.yaw,v.tilt,v.dist,v.span,width/2,height*.43,side);draw3D();
  const c=document.createElement('canvas'),px=side*density;c.width=c.height=size;
  const g=c.getContext('2d');g.drawImage(glCanvas,width/2*density-px/2,height*.43*density-px/2,px,px,0,0,size,size);const inColour=c.toDataURL('image/jpeg',.88);
  const q=g.getImageData(0,0,size,size),d=q.data;for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=95+.55*(.3*d[i]+.59*d[i+1]+.11*d[i+2]);g.putImageData(q,0,0);
  W.thumbs[l.id]=[inColour,c.toDataURL('image/jpeg',.8)]; // and pale and grey, for as long as it is locked
 },l.slot==='poop');
 tryOn=was;applyLook();wingPhase=phase;Object.assign(stageBird,now);
 const img=document.querySelector('#w-grid [data-item="'+l.id+'"] img');if(img)img.src=thumb(l);
}
// Progress is counted at the end of every flight, and when an event is completed.
function countFlight(){
 save.put('unfinished',{}); // it is counted here, so it must not be counted again next time (see noteFlight in main.js)
 stats.total+=points;stats.maxStars=Math.max(stats.maxStars,wanted);stats.hits=(stats.hits||0)+hits;stats.cars=(stats.cars||0)+carsHit;
 stats.clean=Math.max(stats.clean||0,run.cleanPts??points); // the score when the first feather was lost, or all of it
 saveStats();
}

// ---- Röd mantel: a cape that is real cloth. A grid of points joined by springs (Verlet), pinned across the
// shoulders, pulled by gravity and by the air streaming past the bird, with a little flutter that grows with speed.
// Points that end up inside the bird's body are pushed back out, so the cape drapes over the back and tail.
const cape={cols:8,rows:17,pts:null,acc:0,pins:null},capeFlare=.07; // how much wider each row is than the one before
// The cloth asks thousands of times a frame whether a point is inside the bird. So the bird's place and its three axes
// are noted once per step (noteBird), and the body's cross-sections are read from a table instead of being worked out.
const B={ox:0,oy:0,oz:0,x:[1,0,0],y:[0,1,0],z:[0,0,1]},ringZ0=-.49,ringZ1=.444,ringN=96;
const ringTable=(()=>{const t=new Float32Array((ringN+1)*3);for(let k=0;k<=ringN;k++){const r=ringAt(mix(ringZ0,ringZ1,k/ringN));t[k*3]=r[1];t[k*3+1]=r[2];t[k*3+2]=r[3];}return t;})();
function noteBird(){
 const o=bodyPoint([0,0,0]),x=bodyPoint([1,0,0]),y=bodyPoint([0,1,0]),z=bodyPoint([0,0,1]);
 B.ox=o[0];B.oy=o[1];B.oz=o[2];B.x=[x[0]-o[0],x[1]-o[1],x[2]-o[2]];B.y=[y[0]-o[0],y[1]-o[1],y[2]-o[2]];B.z=[z[0]-o[0],z[1]-o[1],z[2]-o[2]];
}
const capeHem=i=>headPt(.08,mix(.62,Math.PI-.62,i/(cape.cols-1)),.022),capePin=i=>bodyPoint(capeHem(i)); // where it is pinned: on the bird, and in the world
function resetCape(){
 cape.pts=[];for(let j=0;j<cape.rows;j++)for(let i=0;i<cape.cols;i++){const q=capeHem(i),w=bodyPoint([q[0]*(1+j*capeFlare),q[1]+.03,q[2]-j*.075]);cape.pts.push({p:w,o:w.slice()});}
 cape.rest=[];for(let i=0;i<cape.cols-1;i++){const a=capePin(i),b=capePin(i+1);cape.rest.push(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));}
}
function updateCape(dt){
 if(wearing('back')!=='mantel'){cape.pts=null;return;}
 birdMoves(bird);noteBird();const pins=Array.from({length:cape.cols},(_,i)=>capePin(i));
 if(!cape.pts||Math.hypot(...[0,1,2].map(k=>cape.pts[0].p[k]-pins[0][k]))>3+60*dt){resetCape();cape.pins=pins;}
 const C=cape.cols,R=cape.rows,P=cape.pts,seg=.075,h=1/240,speed=Math.hypot(forwardSpeed(),bird.vy),air=airAt(),from=cape.pins||pins;
 const side=[pins[C-1][0]-pins[0][0],pins[C-1][1]-pins[0][1],pins[C-1][2]-pins[0][2]],sl=Math.hypot(...side)||1;side[0]/=sl;side[1]/=sl;side[2]/=sl; // across the shoulders
 cape.acc=Math.min(cape.acc+dt,.06);const steps=Math.floor(cape.acc/h);cape.acc-=steps*h;
 const now=performance.now()/1000*5,wind=Math.hypot(air[0],air[2]),diag=cape.rest.map(w=>Array.from({length:R},(_,j)=>Math.hypot(w*(1+j*capeFlare),seg)));
 for(let s=1;s<=steps;s++){const f=s/steps;
  for(let j=0;j<R;j++)for(let i=0;i<C;i++){
   const q=P[j*C+i];if(j===0){q.o=q.p;q.p=[mix(from[i][0],pins[i][0],f),mix(from[i][1],pins[i][1],f),mix(from[i][2],pins[i][2],f)];q.pin=true;continue;} // the shoulders glide with the bird between frames
   const v=[(q.p[0]-q.o[0])/h,(q.p[1]-q.o[1])/h,(q.p[2]-q.o[2])/h];
   // gusts vary smoothly over the cloth, so it billows in waves instead of shivering point by point
   const t=now-j*.42,g=.4+.1*Math.max(speed,wind),w=[air[0]+g*Math.sin(t+i*.25),air[1]+g*2.2*Math.sin(t*1.15+i*.2),air[2]+g*Math.cos(t*.8)];
   // the air that fills a cape also holds it open: each side is pushed outwards, more the further down the cape it is
   const open=(i/(C-1)-.5)*(3+.5*speed)*Math.min(1,j/5),k=5,a=[(w[0]-v[0])*k+side[0]*open,(w[1]-v[1])*k-9.8+side[1]*open,(w[2]-v[2])*k+side[2]*open];
   q.o=q.p;q.p=[q.p[0]+v[0]*h*.996+a[0]*h*h,q.p[1]+v[1]*h*.996+a[1]*h*h,q.p[2]+v[2]*h*.996+a[2]*h*h];
  }
  const link=(A,B,L)=>{const a=A.p,b=B.p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,c=(l-L)/l,wa=A.pin?0:B.pin?1:.5,wb=1-wa;
   a[0]+=dx*c*wa;a[1]+=dy*c*wa;a[2]+=dz*c*wa;b[0]-=dx*c*wb;b[1]-=dy*c*wb;b[2]-=dz*c*wb;};
  for(let it=0;it<5;it++){
   for(let j=0;j<R;j++)for(let i=0;i<C;i++){const q=P[j*C+i],w=cape.rest[Math.min(i,C-2)]*(1+j*capeFlare);
    if(i<C-1)link(q,P[j*C+i+1],w);if(j<R-1)link(q,P[(j+1)*C+i],seg);if(j<R-1&&i<C-1)link(q,P[(j+1)*C+i+1],diag[i][j]);if(j<R-2)link(q,P[(j+2)*C+i],seg*2);}
   for(let j=1;j<R;j++)for(let i=0;i<C;i++){const q=P[j*C+i];pushOutOfBird(q,.04);if(q.p[1]<.03)q.p[1]=.03;}
  }
 }
 cape.pins=pins;
}
// Twice as many points each way, on smooth curves through the ones that are simulated: soft folds instead of facets.
function refine(G){
 const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),J=G.length,I=G[0].length,g=(j,i)=>G[clamp(j,0,J-1)][clamp(i,0,I-1)],out=[];
 for(let j=0;j<=2*(J-1);j++){const j0=j>>1,tj=(j&1)/2,row=[];
  for(let i=0;i<=2*(I-1);i++){const i0=i>>1,ti=(i&1)/2,p=[0,0,0];
   for(let k=0;k<3;k++){const col=q=>cr(g(q,i0-1)[k],g(q,i0)[k],g(q,i0+1)[k],g(q,i0+2)[k],ti);p[k]=cr(col(j0-1),col(j0),col(j0+1),col(j0+2),tj);}
   row.push(p);}
  out.push(row);}
 return out;
}
// The cape as it is drawn: crimson velvet outside with a gold border, a gold lining inside, a gold collar with a clasp on
// each shoulder and a chain across the chest, and on the back, in gold, the emblem of the trade.
function drawCape(onSkin){
 if(wearing('back')!=='mantel'||!cape.pts)return;
 const C=cape.cols,R=cape.rows,red=rgb('#b8102a'),deep=rgb('#7a0a1b'),gold=rgb('#e6b33a'),lining=rgb('#d9a52e');
 const raw=[];for(let j=0;j<R;j++)raw.push(cape.pts.slice(j*C,j*C+C).map(q=>q.p));
 const far=lookDetail()<1,S=far?liveFar:live,bw=far?0:1,G=far?raw:refine(raw),J=G.length,I=G[0].length,nor=(j,i)=>{ // which way the cloth faces at a point; the side away from this is the outside
  const a=G[j][Math.min(I-1,i+1)],b=G[j][Math.max(0,i-1)],c=G[Math.min(J-1,j+1)][i],d=G[Math.max(0,j-1)][i],u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return [n[0]/l,n[1]/l,n[2]/l];};
 const N=G.map((row,j)=>row.map((_,i)=>nor(j,i))),lift=(k)=>G.map((row,j)=>row.map((p,i)=>[p[0]+N[j][i][0]*k,p[1]+N[j][i][1]*k,p[2]+N[j][i][2]*k]));
 S.surface(lift(-.004),false,(j,i)=>i<=bw||i>=I-1-bw||j>=J-2-bw?gold:j<1+bw?deep:tint(red,.88+.12*Math.sin(i*(far?1.8:.9))),cloth);
 S.surface(lift(.004),false,lining,cloth);
 // the emblem: three heaped coils and a tip, laid on the cloth wherever it happens to be
 const at=(u,v)=>{const x=clamp(u,0,1)*(I-1),y=clamp(v,0,1)*(J-1),i=Math.min(I-2,Math.floor(x)),j=Math.min(J-2,Math.floor(y)),fx=x-i,fy=y-j,p=[0,0,0];
  for(let k=0;k<3;k++)p[k]=mix(mix(G[j][i][k],G[j][i+1][k],fx),mix(G[j+1][i][k],G[j+1][i+1][k],fx),fy)-N[j][i][k]*.0075;return p;};
 for(const [v0,ru,rv] of [[.57,.25,.062],[.485,.185,.054],[.41,.125,.046],[.35,.06,.036]]){ // (how far down the cape, half its width, half its height)
  const n=N[Math.round(v0*(J-1))][I>>1],out=[-n[0],-n[1],-n[2]],c=at(.5,v0);let prev=at(.5+ru,v0);
  for(let q=1,m=far?8:12;q<=m;q++){const a=q/m*tau,p=at(.5+ru*Math.cos(a),v0+rv*Math.sin(a));metal.vert(c[0],c[1],c[2],out[0],out[1],out[2],gold[0],gold[1],gold[2]);
   metal.vert(prev[0],prev[1],prev[2],out[0],out[1],out[2],gold[0],gold[1],gold[2]);metal.vert(p[0],p[1],p[2],out[0],out[1],out[2],gold[0],gold[1],gold[2]);prev=p;}
 }
 // collar, clasps and chain
 const collar=[raw[0],raw[0].map((_,i)=>{const l=capeHem(i);return bodyPoint([l[0]*1.06,l[1]+.032,l[2]+.02]);})];S.surface(collar,false,gold,metal);
 for(const a of [.62,Math.PI-.62])S.ball(onSkin(headPt(.095,a,.03)),.024,gold,metal,8,.6);
 S.tube(Array.from({length:15},(_,k)=>onSkin(headPt(.115,.62-k/14*(Math.PI+1.24),.012+.012*Math.sin(k/14*Math.PI)))),.0055,(j)=>j%2?gold:tint(gold,.7),metal,5);
}

// ---- Loose cloth ends (scarf ends, headband tails): a chain of points hanging from a pin, simulated like the cape:
// gravity, drag against the air the bird flies through, gusts that grow with speed, and kept out of the body.
const chains={};let clothDt=1/60; // set every frame by the main loop: game time while flying, real time in the menus
function airAt(){ // the air's velocity: still while flying (the bird moves through it), a steady breeze in the menu preview
 return state==='play'||state==='crash'?[0,0,0]:[-Math.sin(bird.angle)*9,0,-Math.cos(bird.angle)*9];
}
function pushOutOfBird(q,margin){
 const p=q.p,dx=p[0]-B.ox,dy=p[1]-B.oy,dz=p[2]-B.oz,lz=dx*B.z[0]+dy*B.z[1]+dz*B.z[2];
 if(lz<-.8||lz>ringZ1)return;
 const lx=dx*B.x[0]+dy*B.x[1]+dz*B.x[2],ly=dx*B.y[0]+dy*B.y[1]+dz*B.y[2];let nx=lx,ny=ly;
 if(lz>=ringZ0){
  const k=Math.round((lz-ringZ0)/(ringZ1-ringZ0)*ringN)*3,cy=ringTable[k],e=(lx/(ringTable[k+1]+margin))**2+((ly-cy)/(ringTable[k+2]+margin))**2;
  if(e>=1)return;const s=1/Math.sqrt(Math.max(e,1e-4));nx=lx*s;ny=cy+(ly-cy)*s;
 }else{if(Math.abs(lx)>=.22||ly>=.06+margin||ly<=-.04)return;ny=.06+margin;} // the tail fan
 const ex=nx-lx,ey=ny-ly,mx=B.x[0]*ex+B.y[0]*ey,my=B.x[1]*ex+B.y[1]*ey,mz=B.x[2]*ex+B.y[2]*ey; // out to the surface, without kicking it
 p[0]+=mx;p[1]+=my;p[2]+=mz;q.o[0]+=mx*.85;q.o[1]+=my*.85;q.o[2]+=mz*.85;
}
function stepChain(ch,pin,seg,dt,speed){
 const n=ch.p.length,h=1/240,air=airAt(),now=performance.now()/1000*5;ch.acc=Math.min(ch.acc+dt,.06);const from=ch.pin||pin;let steps=Math.floor(ch.acc/h);ch.acc-=steps*h;
 for(let s=1;s<=steps;s++){const f=s/steps,P=[mix(from[0],pin[0],f),mix(from[1],pin[1],f),mix(from[2],pin[2],f)];
  for(let i=1;i<n;i++){const q=ch.p[i],v=[(q.p[0]-q.o[0])/h,(q.p[1]-q.o[1])/h,(q.p[2]-q.o[2])/h];
   const t=now+i*.45+ch.seed,g=.5+.12*Math.max(speed,Math.hypot(air[0],air[2])),w=[air[0]+g*Math.sin(t),air[1]+g*.7*Math.sin(t*1.3),air[2]+g*Math.cos(t*.9)],k=6;
   const a=[(w[0]-v[0])*k,(w[1]-v[1])*k-9.8,(w[2]-v[2])*k];q.o=q.p;q.p=[q.p[0]+v[0]*h*.997+a[0]*h*h,q.p[1]+v[1]*h*.997+a[1]*h*h,q.p[2]+v[2]*h*.997+a[2]*h*h];}
  ch.p[0].o=ch.p[0].p;ch.p[0].p=P;
  for(let it=0;it<5;it++){for(let i=0;i<n-1;i++){const a=ch.p[i].p,b=ch.p[i+1].p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,c=(l-seg)/l,wa=i===0?0:.5,wb=1-wa;
    a[0]+=dx*c*wa;a[1]+=dy*c*wa;a[2]+=dz*c*wa;b[0]-=dx*c*wb;b[1]-=dy*c*wb;b[2]-=dz*c*wb;}
   for(let i=1;i<n;i++){pushOutOfBird(ch.p[i],.022);if(ch.p[i].p[1]<.03)ch.p[i].p[1]=.03;}}
 }
 ch.pin=pin;
}
// A loose end of cloth hanging from pin: n points long, drawn three points wide with a slight fold along the middle.
// col(i) colours the three strips across it; edge is the colour of the last bit and, on a flat end, of its fringe.
// width may be a function of how far along it is (0..1); flat = true lies flat and ends in a fringe, 1 lies flat without one.
function ribbonEnd(id,pin,n,seg,width,col,edge,flat){
 let ch=chains[id];
 if(!ch||Math.hypot(ch.p[0].p[0]-pin[0],ch.p[0].p[1]-pin[1],ch.p[0].p[2]-pin[2])>1){ch=chains[id]={p:Array.from({length:n},(_,i)=>{const p=[pin[0],pin[1]-i*seg,pin[2]];return {p,o:p.slice()};}),acc:0,seed:Math.random()*9};}
 noteBird();stepChain(ch,pin,seg,clothDt,Math.hypot(forwardSpeed(),bird.vy));
 const o=bodyPoint([0,0,0]),up=bodyPoint([0,1,0]).map((v,i)=>v-o[i]),right=bodyPoint([1,0,0]).map((v,i)=>v-o[i]),G=[];
 for(let i=0;i<n;i++){const a=ch.p[Math.max(0,i-1)].p,b=ch.p[Math.min(n-1,i+1)].p,d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],dl=Math.hypot(...d)||1;
  let w=flat?right:[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]];const l=Math.hypot(...w)||1,s=(typeof width==='function'?width(i/(n-1)):width*(flat?1:1-.25*i/n))/l,p=ch.p[i].p;
  const f=[(d[1]*w[2]-d[2]*w[1])/dl/l*.006,(d[2]*w[0]-d[0]*w[2])/dl/l*.006,(d[0]*w[1]-d[1]*w[0])/dl/l*.006]; // the fold stands a little proud
  G.push([-1,-.34,.34,1].map(k=>[p[0]+w[0]*s*k+f[0]*(1-k*k),p[1]+w[1]*s*k+f[1]*(1-k*k),p[2]+w[2]*s*k+f[2]*(1-k*k)]));}
 const S=lookDetail()<1?liveFar:live;S.surface(G,false,(j,i)=>j>=n-2?edge:col(Math.min(i,2),j),cloth);
 if(flat===true){const last=G.at(-1),prev=G.at(-2),d=[last[1][0]-prev[1][0],last[1][1]-prev[1][1],last[1][2]-prev[1][2]],dl=Math.hypot(...d)||1; // a fringe of tassels
  for(let f=0,m=S.q<1?3:6;f<=m;f++){const t=f/m,k=t*3,i=Math.min(2,Math.floor(k)),u=k-i,p=[0,1,2].map(q=>mix(last[i][q],last[i+1][q],u));
   S.tube([p,[p[0]+d[0]/dl*.03,p[1]+d[1]/dl*.03-.012,p[2]+d[2]/dl*.03]],S.q<1?.007:.0045,edge,cloth,4);}}
}
