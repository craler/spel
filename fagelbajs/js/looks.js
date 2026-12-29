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
 {id:'party',name:'Partyhatt',slot:'head',rarity:2,about:'Kvarglömd på ett kalas. Tårtan är också borta.',need:'Klara en händelse på stan',have:()=>[Math.min(stats.events,1),1]},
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
 {id:'slips',name:'Slips',slot:'neck',rarity:3,about:'Från ett kontor. Luktar måndag.',need:'Klara fem händelser på stan',have:()=>[Math.min(stats.events,5),5]},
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
const gooKinds={none:['#f3f0e6','#ece6d2','#e0dabd','#f7f5ef','#d8d1b0'],guld:['#f4b93a','#e09c1c','#ffce55','#c98010','#eeaa2a'],regnbage:['#f0453a','#f59a2a','#f2d92e','#44b85a','#3d8fe0','#9a5bd0'],
 gift:['#84e238','#62cc28','#a4f04a','#4aa820','#c0f760'],blabar:['#5746c4','#4233a0','#6a49c6','#30257c','#7a5cd4']},
 gooSplat={guld:'#f2c84a',gift:'#d9f7a6',blabar:'#c6c1f8'}; // the pale flecks that are flung from a splat
function applyLook(){
 const kind=wearing('poop')||'none',gold=kind==='guld';gooShade.splice(0,gooShade.length,...(gooKinds[kind]||gooKinds.none).map(rgb));
 gooMat=gold?-2:-1;gooGlow=kind==='gift'?.34:0;gooBits=kind==='blabar'?1:kind==='regnbage'?2:0;splatCol.splice(0,3,...rgb(gooSplat[kind]||'#f4f1e6'));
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
const bandRed=rgb('#b0141a');
function fray(id,col){
 const [a,b]=chains[id].p.slice(-2).map(q=>q.p),o=bodyPoint([0,0,0]),r=bodyPoint([1,0,0]).map((v,i)=>v-o[i]),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
 for(let k=0;k<8;k++){const u=(k/7*2-1)*.02,far=.008+.013*((k*5)%7)/6,p=t=>[0,1,2].map(i=>b[i]+r[i]*(u+.004*Math.sin(k*4)*t)+(b[i]-a[i])/l*far*t-(i===1?.006*t*t:0));live.tube([p(0),p(.6),p(1)],.0009,col,cloth,3);}
}
// ---- Tools for what sits on the face and round the neck ----
// The side of the head (s: 1 its right, -1 its left) at the height y and the place z along it, pushed out by off.
const cheek=(s,y,z,off=0)=>{const [,cy,w,h]=ringAt(z),u=clamp((y-cy)/(h+off),-1,1);return [s*(w+off)*Math.sqrt(1-u*u),y,z];};
// A smooth line through a few points, as m places along it. closed: it comes back to where it began (and the last place is the one before that).
const lineThrough=(P,m,closed)=>Array.from({length:m},(_,i)=>{const K=P.length,f=closed?i/m*K:i/(m-1)*(K-1),k=Math.min(Math.floor(f),closed?K-1:K-2),t=f-k,g=q=>P[closed?(k+q+K)%K:clamp(k+q,0,K-1)];
 return P[0].map((_,c)=>{const a=g(-1)[c],b=g(0)[c],d=g(1)[c],e=g(2)[c];return .5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t);});});
// The same line cut into m places at equal distances from each other.
function evenPath(P,m){
 const run=[0];for(let k=1;k<P.length;k++)run[k]=run[k-1]+Math.hypot(...P[k].map((v,e)=>v-P[k-1][e]));let k=0;
 return Array.from({length:m},(_,i)=>{const d=run.at(-1)*i/(m-1);while(k<P.length-2&&run[k+1]<d)k++;const t=(d-run[k])/(run[k+1]-run[k]);return P[k].map((v,e)=>mix(v,P[k+1][e],t));});
}
// A flat strip with a thickness (a strap, an arm of card): along path, 2w wide and 2h thick, both of which may vary along it (0..1). out(p,k) points away from the bird: the strip lies flat against it.
function strip(S,path,out,w,h,col,batch){
 const of=(v,t)=>typeof v==='function'?v(t):v,m=path.length,cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);};
 const X=S.q<1?[[-1,.3],[0,1],[1,.3],[0,-1]]:[[-.86,1],[0,1],[.86,1],[1,.6],[1,-.6],[.86,-1],[-.86,-1],[-1,-.6],[-1,.6]];
 return S.surface(path.map((p,k)=>{const a=path[Math.max(0,k-1)],b=path[Math.min(m-1,k+1)],t=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),s=unit(cross(t,out(p,k))),n=cross(s,t),u=k/(m-1),W=of(w,u),H=of(h,u);
  return X.map(([x,y])=>[0,1,2].map(i=>p[i]+s[i]*x*W+n[i]*y*H));}),true,col,batch);
}
// A small round spot of colour lying on something at c, which faces n.
function dot(S,c,n,r,col,batch,m=8){
 const l=Math.hypot(...n)||1,k=n.map(q=>q/l),u=Math.abs(k[1])>.8?[0,k[2],-k[1]]:[k[2],0,-k[0]],a=Math.hypot(...u),x=u.map(q=>q/a),y=[k[1]*x[2]-k[2]*x[1],k[2]*x[0]-k[0]*x[2],k[0]*x[1]-k[1]*x[0]];
 S.surface([r,r*.01].map((R,j)=>Array.from({length:m},(_,i)=>{const q=i/m*tau;return c.map((v,e)=>v+R*(x[e]*Math.cos(q)+y[e]*Math.sin(q))+k[e]*j*r*.07);})),true,col,batch);
}
// What follows the skin is moved by it (rigid() above, and pigeonHead in render.js): wornAt says where a point ends up on a dove at rest, and unworn(d) where to put one that is to end up at d.
// For what hangs free between the head and the breast, and would otherwise get a dent where the neck begins.
const wornAt=p=>{const w=neckShare(p[1],p[2]),H=pigeonHead,f=1-(1-H.size)*w;return [p[0]*f,.235+(p[1]-.235)*f+H.up*w,.2+(p[2]-.2)*f+H.on*w];};
const unworn=d=>{let p=d;for(let k=0;k<40;k++){const q=wornAt(p);p=p.map((v,i)=>v+.7*(d[i]-q[i]));}return p;};
// The eyes of a dove sit on the sides of its head, so glasses are two flat halves that meet at an angle over the beak. eyePane gives the sheet one half lies in: a runs outwards along it,
// b up, from its middle, and o is how far in front of it; it is bent a little, like any pair of glasses (bend: the radius).
const eyePane=(turn,far,mid,y0,bend)=>{const n=[Math.sin(turn),Math.cos(turn)],t=[n[1],-n[0]];
 return (s,a,b,o=0)=>{const d=far+o-a*a/(2*bend)-b*b/(4*bend),e=a-mid;return [s*(n[0]*d+t[0]*e),y0+b,n[1]*d+t[1]*e];};};
// Solglasögon: a pair of aviators. Two drop-shaped lenses of smoked glass in thin gold rims, a bar over the brow and a bridge that rests on the root of the beak with two small pads,
// and arms that run back from their hinges along the head, bend down behind the ears and end in dark tips against the feathers.
const shadesPane=eyePane(.93,.312,.258,.308,.19);
function buildShades(S){
 const gold=rgb('#cd9f4c'),top=rgb('#0b1012'),low=rgb('#64482a'),sky=rgb('#7fa3bd'),horn=rgb('#2a1a12'),pad=rgb('#a98d66'),P=shadesPane,near=S.q===1;
 const drop=[[-.90,.50],[-.62,.79],[0,.88],[.62,.81],[.95,.47],[.97,-.08],[.74,-.62],[.28,-.93],[-.22,-.87],[-.64,-.50],[-.89,0]].map(([a,b])=>[a*.077,b*.060]);
 for(const s of [-1,1]){
  const m=near?48:20,edge=lineThrough(drop,m,true),K=near?[0,.14,.28,.42,.55,.67,.78,.88,1]:[0,.6,1],lens=K.map(k=>edge.map(([a,b])=>P(s,a*k,b*k,-.0005)));
  // smoked dark at the top and paler downwards, with the sky lying over it as a soft slanting band
  S.surface(lens,true,(j,i)=>{const a=edge[i][0]*K[j]/.077,b=edge[i][1]*K[j]/.060,q=a-b*.5+.30;return blend(blend(top,low,clamp(.42-.55*b,0,1)**1.4),sky,(.5*Math.exp(-((q/.24)**2))+.16*Math.exp(-(((q-.62)/.13)**2)))*clamp(.7+.6*b,0,1));},made.glass);
  S.tube([...edge,edge[0],edge[1]].map(([a,b])=>P(s,a,b)),.003,gold,made.gold,7);
  // the hinge, and the arm behind it
  const h=P(s,.0755,.029,-.002),arm=lineThrough([h,[h[0]+s*.0035,h[1]+.001,h[2]-.012],cheek(s,.334,.283,.032),cheek(s,.322,.258,.012),cheek(s,.297,.236,.0045),cheek(s,.262,.222,.003)],near?22:9);
  S.tube(arm,.0031,gold,made.gold,near?6:8);S.tube(arm.slice(near?-10:-4),near?t=>.0036+.0022*Math.sin(Math.PI*Math.min(1,t*1.15+.05))**.6:.005,horn,made.lacquer,7);
  if(near){roundBox(S,[h[0]+s*.001,h[1],h[2]-.002],[.0045,.0062,.0052],.4,gold,made.gold,6,10);
   const n=P(s,-.067,-.008),q=cheek(s,.300,.4385,.005);S.tube(lineThrough([n,[n[0]-s*.001,n[1]+.002,n[2]-.008],q],7),.0012,gold,made.gold,5); // a pad rests against the root of the beak
   S.map=p=>[q[0]+p[0]*.42-s*p[2]*.5,q[1]+p[1]*1.5,q[2]+p[2]];S.ball([0,0,0],.0055,pad,made.lacquer,10);S.map=null;}
 }
 for(const [a,b,y,z,r] of [[.0685,.012,.327,.4615,.0034],[.055,.0445,.360,.4585,.0029]]){ // the bridge, on the root of the beak, and the bar over the brow: bows from rim to rim
  const e=P(1,-a,b);S.tube(Array.from({length:near?15:5},(_,k)=>{const t=k/(near?14:4)*2-1,u=1-t*t;return [e[0]*t,mix(e[1],y,u),mix(e[2],z,u)];}),r,gold,made.gold,7);}
}
// Halsduk: a thick knitted scarf, wound twice round the neck in soft folds, the upper turn over the lower one, and tied at the front: a turn of the scarf goes round both
// and is pulled tight. One end, short, lies flat on the breast with its fringe; the other, longer, hangs loose (see ribbonEnd).
function buildScarf(S){
 const blue=rgb('#336bb0'),deep=rgb('#173a70'),near=S.q===1,n=near?52:20,Q=near?20:6,wool=turned(finer(made.knit,.8));
 // across a turn: a wide band folded lengthwise, so that its outside is two or three soft ridges with creases between them. fold is 1 on a ridge, 0 in a crease; tied is how near the knot it is
 const fold=(q,a,k)=>Math.abs(Math.sin(1.5*q+.55+.6*Math.sin(a*2+k*2.1)+.3*Math.sin(a*5+k)))**.7,tied=a=>Math.exp(-(((a>Math.PI?a-tau:a)-scarfAt)**2)/.09);
 for(const [k,z,lean,wide,thick,lift] of [[0,.178,.006,.041,.026,.019],[1,.226,-.012,.036,.024,.021]]){
  const P=[];for(let c=0;c<=Q;c++){const q=c/Q*tau-Math.PI/2,row=[];
   for(let i=0;i<n;i++){const a=i/n*tau,g=near?.70+.44*fold(q,a,k):1.02,soft=(1+.07*Math.sin(a*3+k*2)+.05*Math.sin(a*4+1.3*k))*(1-.22*tied(a)),low=Math.max(0,-Math.sin(a)); // a soft thing is never quite even, and it sags in front
    row.push(headPt(z+Math.cos(q)*wide*soft*(near?.88+.14*g:1)+lean*Math.sin(a)+.004*Math.sin(a*2+k),a,(lift+Math.sin(q)*thick*g)*soft+.010*low*low));}
   P.push(row);}
  S.surface(P,true,(c,i)=>near?blend(deep,blue,clamp(1.6*fold(c/Q*tau-Math.PI/2,i/n*tau,k)-.05,0,1)):c%2?blue:tint(blue,.8),wool);
 }
 // the knot: a band folded in three that comes up between the two turns and goes over the upper one
 const a=scarfAt,K=near?20:6,J=near?16:5,path=evenPath(lineThrough([[.216,.030],[.205,.054],[.212,.076],[.230,.082],[.249,.072],[.262,.048],[.255,.022]].map(([z,o])=>headPt(z,a,o)),40),J),side=[Math.cos(a-Math.PI/2),Math.sin(a-Math.PI/2),0];
 const crease=(q,j)=>Math.abs(Math.cos(1.5*q+.6*Math.sin(j/J*5)))**.8;
 S.surface(path.map((p,j)=>{const u=path[Math.max(0,j-1)],v=path[Math.min(J-1,j+1)],d=[v[0]-u[0],v[1]-u[1],v[2]-u[2]],l=Math.hypot(...d),t=d.map(q=>q/l),e=side[0]*t[0]+side[1]*t[1],w=side.map((q,i)=>q-t[i]*e),h=Math.hypot(...w),o=[w[1]*t[2]-w[2]*t[1],w[2]*t[0]-w[0]*t[2],w[0]*t[1]-w[1]*t[0]],fat=Math.sin(Math.PI*j/(J-1));
  return Array.from({length:K},(_,i)=>{const q=i/K*tau,g=near?.74+.36*crease(q,j):1;return p.map((c,x)=>c+(w[x]*Math.cos(q)*(.024+.013*fat)-o[x]*Math.sin(q)*(.010+.012*fat))*g/h);});}),true,(j,i)=>near?blend(deep,blue,clamp(1.6*crease(i/K*tau,j),0,1)):blue,wool);
 // the short end: out from under the knot and flat down over the breast of the lower turn, with two cream stripes (where the colour changes there are two rows at the same place) and a fringe
 const cream=rgb('#ece6d6'),down=evenPath(lineThrough([[.232,.058],[.216,.064],[.200,.068],[.184,.068],[.168,.064]].map(([z,o])=>headPt(z,a-.02,o)),60),41),T=near?[0,4,8,12,16,20,23,23,26,26,30,30,33,33,37,40]:[0,14,24,24,33,33,40],pale=j=>near?j===7||j===8||j===11||j===12:j===3||j===4;
 strip(S,T.map(k=>down[k]),p=>[p[0],p[1]-ringAt(p[2])[1],0],t=>.024+.013*Math.min(1,t*2),.0055,j=>pale(j)?cream:blue,finer(made.knit,.8));
 for(let k=0,m=near?11:4;k<=m;k++){const x=(k/m*2-1)*.034;S.tube([[.171,.065],[.157,.062],[.140+.003*Math.sin(k*1.7),.055]].map(([z,o],i)=>headPt(z,a-.02+(x+.003*i*Math.sin(k*2.3))/.18,o)),near?.0023:.005,cream,cloth,near?5:4);}
}
const scarfAt=-Math.PI/2+.42,scarfKnot=()=>headPt(.140,scarfAt+.3,.024); // where round the neck it is tied, and where the loose end comes out from under the turns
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
// Ögonlapp: a pirate's patch of black leather over the right eye, softly domed, with a bound edge, a seam and a skull and crossbones sewn on it. Its strap runs slanting round the head to a brass buckle.
function buildPatch(S){
 const black=rgb('#2b2729'),dark=rgb('#19171a'),thread=rgb('#a89a84'),bone=rgb('#efe9da'),brass=rgb('#c79a4a'),hide=finer(made.leather,2),near=S.q===1,m=near?40:14;
 const shape=lineThrough([[-.96,.50],[-.55,.80],[0,.88],[.55,.80],[.96,.50],[.90,-.10],[.58,-.70],[0,-1],[-.58,-.70],[-.90,-.10]],m,true); // (seen from the side: a little wider on top)
 const at=(u,v,o)=>{const k=Math.min(1,Math.hypot(u,v));return eyeAt(eyePhi+.47*u,.053*v,.0035+.0165*(1-k*k)+(o||0));},ring=(k,o)=>shape.map(([u,v])=>at(u*k,v*k,o));
 S.surface((near?[1,.94,.8,.6,.4,.2,.002]:[1,.6,.002]).map(k=>ring(k,0)),true,black,hide);
 if(near)S.surface([ring(1.03,-.004),ring(1.05,.0005),ring(1.0,.0028),ring(.94,.0024),ring(.9,-.001)],true,dark,hide);
 S.stitch([...ring(.83,.0008),...ring(.83,.0008).slice(0,1)],.0072,.0009,thread);
 // the skull, a little raised, with the bones crossed behind it
 const q=near?.0014:.004,head=lineThrough([[-.40,.20],[-.30,.46],[0,.56],[.30,.46],[.40,.20],[.30,-.02],[.19,-.08],[.17,-.26],[0,-.29],[-.17,-.26],[-.19,-.08],[-.30,-.02]],near?28:8,true);
 for(const s of [-1,1]){const rod=[[-.52*s,-.44],[-.2*s,-.24],[.2*s,.02],[.52*s,.22]].map(([u,v])=>at(u,v-.1,q*.7));S.tube(rod,near?.0026:.004,bone,cloth,near?6:4);
  if(near)for(const [e,w] of [[0,-1],[3,1]])for(const d of [[.03,.09],[.08,-.05]])S.ball(at((e?.52:-.52)*s+w*s*d[0],(e?.22:-.44)-.1+w*d[1],q*.7),.0037,bone,cloth,7);}
 S.surface([[1.02,0],[1,.0018],[.7,.0034],[.35,.004],[.002,.0042]].filter((_,j)=>near||j===1||j===4).map(([k,o])=>head.map(([u,v])=>at(u*k,.12+(v-.12)*k,near?o:o+.003))),true,bone,cloth);
 const face=(u,v,r)=>{const p=at(u,v,near?.0038:.008);dot(S,p,[1,.05,.04],r,dark,cloth,near?10:5);};
 for(const s of [-1,1])face(s*.17,.19,near?.0052:.006);
 if(near){face(0,.02,.0024);for(const u of [-.08,0,.08])S.tube([at(u,-.12,.0036),at(u,-.25,.0026)],.0007,dark,cloth,3);}
 // the strap: it begins and ends under the patch. At the back, where one end goes through the buckle, it lies double.
 const high=phi=>.345-.037*Math.cos(phi-eyePhi),lie=(phi,dy,o)=>{const y=high(phi)+dy,p=rimPt(y,phi,o,.33);return [p[0],y,p[2]];},off=p=>[p[0],(p[1]-.27)*.5,p[2]-.32];
 const run=(a,b,o,n)=>Array.from({length:n},(_,k)=>lie(mix(a,b,k/(n-1)),0,o));
 strip(S,run(eyePhi+.3,eyePhi+tau-.3,.0025,near?44:22),off,.0062,.0014,black,hide);
 const z=2.72;if(near){strip(S,run(z-.42,z+.1,.0055,10),off,.0060,.0014,black,hide);for(const d of [.2,.28,.36])dot(S,lie(z-d,0,.0072),off(lie(z-d,0,0)),.0012,brass,made.gold,6);
  for(const d of [-.13])strip(S,[lie(z+d,-.0085,.0072),lie(z+d,0,.0078),lie(z+d,.0085,.0072)],off,.0022,.0011,dark,hide);} // (its holes, and the loop that holds it down)
 const frame=[[-.075,-.0085],[-.075,.0085],[.075,.0085],[.075,-.0085]];for(let k=0;k<4;k++){const [a,b]=frame[k],[c,d]=frame[(k+1)%4];S.tube([lie(z+a,b,.0085),lie(z+c,d,.0085)],near?.0019:.0026,brass,made.gold,6);if(near)S.ball(lie(z+a,b,.0085),.0019,brass,made.gold,6);}
 if(near)S.tube([lie(z+.075,0,.0095),lie(z-.08,0,.0098)],.0013,brass,made.gold,5);
}
// 3D-glasögon: the paper kind from the cinema: one piece of white card bent over the beak, with a notch for it, a window of red foil and one of cyan, "3D" printed between them
// the way it looks without the glasses, and two arms of card folded back along the head.
function buildMovieGlasses(S){
 const card=rgb('#f3f0e8'),back=rgb('#cfcabd'),red=rgb('#e01f2b'),cyan=rgb('#0fb4cf'),near=S.q===1,y0=.311,P=eyePane(.95,.313,.258,0,.24);
 // the bend of the card seen from above, from the left end to the right one, and the place u metres to the right of its middle, at the height y and o in front of it
 const half=[[-.068,0],[-.03,0],[.01,0],[.045,-.0045],[.062,-.011],[.077,-.021]].map(([a,o])=>{const p=P(1,a,0,o);return [p[0],p[2]];}),bend=lineThrough([...half.map(([x,z])=>[-x,z]).reverse(),[-.026,.4595],[.026,.4595],...half],121),run=[0];
 for(let k=1;k<=120;k++)run[k]=run[k-1]+Math.hypot(bend[k][0]-bend[k-1][0],bend[k][1]-bend[k-1][1]);const end=run[120]/2;
 const at=(u,y,o)=>{const d=clamp(u+end,0,end*2);let k=0;while(k<119&&run[k+1]<d)k++;const a=bend[k],b=bend[k+1],l=run[k+1]-run[k],t=(d-run[k])/l;return [mix(a[0],b[0],t)-(b[1]-a[1])/l*o,y0+y,mix(a[1],b[1],t)+(b[0]-a[0])/l*o];};
 // half the card's outline, and that of a window in it, seen from the middle of the window: in the direction q the edge is this far off
 const box=(u,y,a,b,r)=>Math.hypot(Math.max(0,Math.abs(u)-a+r),Math.max(0,Math.abs(y)-b+r))<r,mid=end-.0795,m=near?64:20;
 const reach=(q,inside)=>{const c=Math.cos(q),n=Math.sin(q);let d=0,step=.004;while(step>1e-5)if(inside(mid+c*(d+step),n*(d+step)))d+=step;else step/=4;return [mid+c*d,n*d];};
 const rim=[],win=[];for(let i=0;i<m;i++){const q=i/m*tau;rim.push(reach(q,(u,y)=>u>0&&(u<end-.03||box(u-end+.1,y,.1,.046,.018))&&Math.abs(y)<.046-.11*Math.max(0,u-end+.055)&&(u/.041)**2+((y+.052)/.064)**2>1));win.push(reach(q,(u,y)=>box(u-mid,y,.0625,.0325,.012)));}
 for(const s of [-1,1]){
  const on=(L,o,k=1)=>L.map(([u,y])=>at(s*(mid+(u-mid)*k),y*k,o)),foil=s>0?cyan:red;
  S.surface(near?[on(rim,-.0016),on(rim,.0004),on(rim,.0016,.988),on(win,.0016,1.03),on(win,.0008),on(win,-.0016)]:[on(rim,0),on(win,0)],true,(j)=>near&&(j===0||j===5)?back:card,made.paper);
  // the foil is never quite flat, and the sky lies in it as a pale slanting streak
  const K=near?[1,.75,.5,.25,.002]:[1,.002];S.surface(K.map(k=>on(win,-.0006+.0016*Math.sin(k*9),k)),true,(j,i)=>{const u=(win[i][0]-mid)*K[j]/.0625,y=win[i][1]*K[j]/.0325;return near?blend(tint(foil,.72+.2*y),[1,1,1],.42*Math.exp(-(((u-y*.35+.25)/.22)**2))):foil;},made.glass);
  const e=at(s*end,.02,0),arm=lineThrough([e,[e[0]-s*.001,e[1],e[2]-.014],cheek(s,.330,.280,.019),cheek(s,.321,.257,.009),cheek(s,.300,.238,.005),cheek(s,.268,.223,.004)],near?22:8);
  const out=p=>[p[0],(p[1]-ringAt(p[2])[1])*.7,-.02];strip(S,arm,out,t=>mix(.0185,.0135,t)*(near?Math.sqrt(1-clamp((t-.88)/.121,0,1)**2):1),.0016,(j)=>j?card:back,made.paper);
  if(near)for(let k=4;k<20;k+=3)dot(S,arm[k].map((v,i)=>v+out(arm[k])[i]*.03),out(arm[k]),.0034,k%2?red:cyan,made.paper);
 }
 if(near)for(const [col,dx,o] of [[cyan,.0022,.0019],[red,-.0012,.0024]])for(const L of [[[-.019,.0385],[-.012,.041],[-.006,.0375],[-.0072,.0325],[-.013,.0308],[-.0065,.0285],[-.005,.0235],[-.011,.0195],[-.019,.0225]],[[.0045,.0405],[.012,.040],[.018,.0355],[.0185,.0265],[.013,.0208],[.0045,.0205],[.0045,.030],[.0045,.0405]]])
  S.tube(L.map(([u,y])=>at(dx-u,y,o)),.0016,col,made.paper,4);
}
// Monokel: an eyeglass in the right eye: a gold rim with a milled edge like that of a coin, and a small ring for the fine chain, which hangs in a soft bow down to a clip in the feathers of the breast.
// The glass itself is only the light it adds: a faint film with two streaks where the sky lies in it, so the eye shows through.
function buildMonocle(S){
 const gold=rgb('#cd9f4c'),dark=rgb('#8a6326'),P=eyePane(1.45,.1612,.3214,.306,.11),near=S.q===1,m=near?112:18,R=.0445,on=(q,r,o)=>P(1,r*Math.cos(q),r*Math.sin(q),o),turn=f=>Array.from({length:m},(_,i)=>f(i/m*tau,i));
 S.surface((near?[[-.0030,-.0022],[-.0030,.0020],[-.0016,.0034],[.0010,.0034],[.0024,.0024,1],[.0026,0,1],[.0024,-.0024,1],[.0010,-.0034],[-.0016,-.0034],[-.0030,-.0022]]:[[-.003,0],[0,.004],[.003,0],[0,-.004],[-.003,0]])
  .map(([r,o,mill])=>turn((q,i)=>on(q,R+r+(mill&&i%2?.0011:0),o))),true,gold,made.gold);
 const glass=[1,.86,.7,.5,.25,.002].filter((_,k)=>near||k===0||k===5);
 S.surface(glass.map(k=>turn(q=>on(q,(R-.002)*k,-.0006))),true,(j,i)=>{const q=i/m*tau,k=glass[j],d=k*(Math.cos(q)*.8-Math.sin(q)*.6),l=.006+.02*k**6+(near?.07*Math.exp(-(((d+.52)/.12)**2))+.03*Math.exp(-(((d+.2)/.05)**2)):0);return [l*.8,l*.92,l];},glow);
 const p=on(-1.2,R+.0095,0),loop=(c,r,w)=>S.tube(Array.from({length:11},(_,i)=>{const a=i/10*tau;return [c[0],c[1]+r*Math.sin(a),c[2]+r*Math.cos(a)];}),w,gold,made.gold,5);
 if(near)loop(p,.0055,.0014);S.ball(on(-1.2,R+.0035,0),.0034,gold,made.gold,8);
 // the chain: beads so small that they pass for links
 const n=near?61:11,end=headPt(.215,-.62,.004),A=wornAt([p[0],p[1]-.005,p[2]]),B=wornAt([end[0]+.003,end[1]-.003,end[2]+.006]),path=evenPath(Array.from({length:40},(_,k)=>{const t=k/39,sag=4*t*(1-t);return unworn(A.map((v,e)=>mix(v,B[e],t)+[.011,-.030,-.004][e]*sag));}),n);
 if(near)S.surface(path.map((_,k)=>{const a=path[Math.max(0,k-1)],b=path[Math.min(n-1,k+1)],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),u=[d[1]/l,-d[0]/l,0],c=Math.hypot(...u)||1,x=u.map(q=>q/c),y=[x[1]*d[2]/l-x[2]*d[1]/l,x[2]*d[0]/l-x[0]*d[2]/l,x[0]*d[1]/l-x[1]*d[0]/l],r=k%2?.0012:.0026;
  return Array.from({length:4},(_,i)=>{const q=i/4*tau;return path[k].map((v,e)=>v+(x[e]*Math.cos(q)+y[e]*Math.sin(q))*r);});}),true,(j)=>j%2?dark:gold,made.gold);
 else S.tube(path,.0026,gold,made.gold,6);
 if(near){loop([end[0]+.003,end[1]-.001,end[2]+.004],.0042,.0012);const out=[Math.cos(.6),-Math.sin(.6),0];
  strip(S,[0,.3,.7,1].map(t=>end.map((v,e)=>v+out[e]*(.0015+.004*t)-[0,0,1][e]*(.003+.020*t))),()=>out,t=>.0062-.0022*t,.0022,gold,made.gold);S.tube([-1,1].map(q=>[end[0]+out[1]*q*.0075+out[0]*.0052,end[1]-out[0]*q*.0075+out[1]*.0052,end[2]-.013]),.0016,gold,made.gold,6);} // (the jaw of the clip, and its pin)
}
// The top of the breast, just under the chin, where a bow tie or the knot of a tie sits: the point, the direction up
// along the breast and the direction straight out from it.
const throat=()=>{const p=headPt(.23,-Math.PI/2,0),n=[0,-.35,.94];return {c:[p[0],p[1]+n[1]*.018,p[2]+n[2]*.018],u:[0,.94,.35],n};};
const neckRing=(S,off,dz=0,m=S.seg(36))=>Array.from({length:m},(_,i)=>{const a=i/m*tau;return headPt(.205-.022*Math.sin(a)+dz,a,off);});
// Fluga: a silk bow tie in red with small white dots. On each side a loop puffed up in front of a flat end that peeks out behind it, both gathered by the knot, from which the folds run out.
function buildBowTie(S){
 const red=rgb('#b51224'),dark=rgb('#620a16'),white=rgb('#f6efe4'),{c,u,n}=throat(),near=S.q===1,L=near?12:4,V=near?12:3,silk=made.satin;
 const put=(x,up,out)=>[c[0]+x,c[1]+u[1]*up+n[1]*out,c[2]+u[2]*up+n[2]*out],ease=t=>t*t*(3-2*t);
 for(const s of [-1,1]){
  // t: 0 at the knot, 1 at the outer end. v: 1 at the upper edge, -1 at the lower one. Half the height, how far out it lies (it follows the breast), how thick it is and how deep the folds are there.
  const wing=(long,tall,back,full,turn)=>{const face=(t,v,side)=>{const h=(.010+tall*ease(Math.min(1,t*1.06))**.8)*(1-.05*Math.max(0,t-.85)/.15),x=.009+long*t*(1-.10*v*v*t),puff=full*Math.sin(Math.PI*Math.min(1,.16+t*.86))**.7*Math.max(0,1-v*v)**.6,
     f=near?.0052*(1-t)**.8*Math.min(1,t*5)*Math.cos(v*8.5+.6)*(1-v*v):0;return put(s*x,v*h+turn*x,.004-back-x*x*1.7+side*(puff+.0012)+f);},P=[];
   for(let j=0;j<=L;j++)P.push([...Array.from({length:V+1},(_,i)=>face(j/L,1-2*i/V,1)),...Array.from({length:V+1},(_,i)=>face(j/L,2*i/V-1,-1))]);
   const M=P[L].reduce((a,p)=>a.map((q,e)=>q+p[e]/P[L].length),[0,0,0]);P.push(P[L].map(p=>p.map((q,e)=>mix(q,M[e],.02))),P[L].map(()=>M)); // (its end is closed)
   return [face,s>0?P:P.map(r=>r.slice().reverse())];};
  const shade=(j,i)=>blend(dark,red,clamp(.25+j/L*2.2,0,1));
  S.surface(wing(.081,.037,.013,.002,-.10)[1],true,(j,i)=>tint(shade(j,i),.78),silk);
  const [face,P]=wing(.074,.031,0,.0125,.05);S.surface(P,true,shade,silk);
  if(near)for(const [t,vs] of [[.27,[0]],[.44,[-.45,.45]],[.60,[-.72,0,.72]],[.77,[-.42,.42]],[.92,[-.78,0,.78]]])for(const v of vs){ // the dots, each lying on the silk
   const p=face(t,v,1),a=face(t+.03,v,1),b=face(t,v+.05,1),d=[a[0]-p[0],a[1]-p[1],a[2]-p[2]],e=[b[0]-p[0],b[1]-p[1],b[2]-p[2]],o=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]].map(q=>q*s),l=Math.hypot(...o);dot(S,p.map((q,k)=>q+o[k]/l*.0007),o,.0036,white,silk,9);}
 }
 // the knot, a band drawn round the middle in small pleats
 const K=near?16:6,J=near?12:3;S.surface(Array.from({length:J+1},(_,j)=>{const x=j/J*2-1,e=Math.sqrt(1-Math.min(1,Math.abs(x))**6)*.999+.001,g=near?1+.07*Math.cos(x*8):1;
  return Array.from({length:K},(_,i)=>{const q=-i/K*tau;return put(x*.0145,.0175*e*g*Math.sign(Math.cos(q))*Math.abs(Math.cos(q))**.7*(1+.10*x*x),.004+.0165*e*g*Math.sign(Math.sin(q))*Math.abs(Math.sin(q))**.7);});}),true,(j)=>near&&j%4===2?tint(red,.72):tint(red,.92),silk);
 const r=neckRing(S,.0028);strip(S,[...r,r[0]],p=>[p[0],p[1]-ringAt(p[2])[1],0],.0085,.0016,tint(red,.85),silk);
}
// Slips: a white shirt collar, turned down, with stitched edges, two points and a button in each, and the knot of a striped tie. The tie itself is loose cloth (see ribbonEnd).
const tieBlue=rgb('#1f3263'),tieRed=rgb('#c02330');
function buildTie(S){
 const white=rgb('#f4f1ea'),inside=rgb('#d5d2ca'),thread=rgb('#a9b4c4'),{c,u,n}=throat(),near=S.q===1,I=near?44:16;
 // the collar: t runs round the neck from the throat past the nape and back, v from the fold at the top down to the edge, o out from the bird. Towards the throat it grows longer and swings aside into a point.
 const leaf=(t,v,o)=>{const e=Math.abs(t*2-1)**7,open=mix(.07,.40*(.25+.75*v),e),a=-Math.PI/2+mix(open,tau-open,t),top=.205-.022*Math.sin(a)+.022;return headPt(top-(.040+.020*e)*v,a,.0045+.0125*Math.sin(Math.min(1,v*1.6)*Math.PI/2)-.004*v+(o||0));};
 const row=(v,o)=>Array.from({length:I+1},(_,i)=>leaf(i/I,v,o));
 S.surface(near?[row(1,-.0022),row(.5,-.0022),row(.08,-.003),row(0,-.0012),row(.0,.0004),row(.10,.0006),row(.3,.0006),row(.55,.0006),row(.8,.0006),row(1,.0004),row(1,-.0022)].reverse():[row(1,0),row(.4,0),row(0,-.002)],false,(j)=>near&&j>7?inside:white,near?finer(made.weave,1.4):cloth);
 S.surface([Array.from({length:I},(_,i)=>headPt(.205-.022*Math.sin(i/I*tau)-.006,i/I*tau,.001)),Array.from({length:I},(_,i)=>headPt(.205-.022*Math.sin(i/I*tau)+.0215,i/I*tau,.004))],true,inside,cloth); // the band it stands on
 const edge=[];for(let k=1;k<=8;k++)edge.push(leaf(.0045,k/8*.9,.0014));for(let i=1;i<=60;i++)edge.push(leaf(mix(.0045,.9955,i/60),.9,.0014));for(let k=7;k>0;k--)edge.push(leaf(.9955,k/8*.9,.0014));S.stitch(edge,.0066,.00075,thread);
 if(near)for(const t of [.030,.970]){const p=leaf(t,.76,.0016);S.map=q=>p.map((v,e)=>v+[1,0,0][e]*q[0]+n[e]*q[1]+u[e]*q[2]);S.lathe([[1e-4,.0010],[.0026,.0010],[.0034,.0020],[.0043,.0016],[.0045,0]],[0,0,0],rgb('#e4ded0'),made.lacquer,14);S.map=null;}
 // the knot: wide at the top and narrow where the tie comes out. Its rows of points run along the stripes, two at the same place where the colour changes, so that the stripes are sharp.
 const K=near?22:6,lo=-.026,hi=.021,slant=near?.75:0,rows=near?[-1,-.046,-.040,-.034,-.028,-.023,-.018,-.018,-.011,-.011,-.004,.004,.010,.010,.017,.017,.022,.027,.032,.038,.044,1]:[-1,lo,hi,1],red=j=>near&&(j===7||j===8||j===13||j===14);
 S.surface(rows.map((d,j)=>Array.from({length:K},(_,i)=>{const q=i/K*tau,cq=Math.cos(q),sq=Math.sin(q);let up=d,x=0,h=0;
  for(let k=0;k<4;k++){const t=(hi-up)/(hi-lo),e=Math.abs(d)===1?.01:1-.22*(2*t-1)**8;x=Math.sign(cq)*Math.abs(cq)**.7*mix(.031,.0175,t)*e*(1+.10*(1-t)*(1-t));h=Math.sign(sq)*Math.abs(sq)**.7*mix(.018,.0125,t)*e;up=clamp(d-slant*x,lo,hi);}
  const o=h+.003-(near&&sq>0?.0035*Math.exp(-((x/.006)**2))*clamp((.004-up)/.03,0,1):0);return [c[0]+x,c[1]+u[1]*up+n[1]*o,c[2]+u[2]*up+n[2]*o];})),true,j=>red(j)?tieRed:tieBlue,finer(made.twill,1.6)); // (and a dimple where the tie comes out)
}
// Guldkedja: a heavy curb chain, every link twisted so that it lies flat and goes through the next, and on it a medallion the size of the dove's ambitions: a heap in polished gold
// with rubies for eyes on a hammered ground, in a ring of cut stones.
function buildChain(S){
 const gold=rgb('#d9a441'),deep=rgb('#7d5a22'),ruby=rgb('#e0182c'),ice=rgb('#e8f1fa'),{u,n}=throat(),near=S.q===1,K=27,M0=K*8;let path=[];
 for(let i=0;i<=M0;i++){const a=i/M0*tau+Math.PI/2,sag=Math.max(0,-Math.sin(a));path.push(headPt(.2-.024*Math.sin(a),a,.0075+.03*sag**3));}
 path=evenPath(path,M0+1);const at=k=>path[((Math.round(k)%M0)+M0)%M0],frame=k=>{const p=at(k),a=at(k-2),b=at(k+2),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),t=[0,1,2].map(e=>(b[e]-a[e])/l),g=[p[0],p[1]-ringAt(p[2])[1],.02],d=g[0]*t[0]+g[1]*t[1]+g[2]*t[2],o=g.map((v,e)=>v-d*t[e]),m=Math.hypot(...o),h=o.map(v=>v/m);
  return {p,t,h,s:[t[1]*h[2]-t[2]*h[1],t[2]*h[0]-t[0]*h[2],t[0]*h[1]-t[1]*h[0]]};};
 if(near)for(let k=0;k<K;k++){const {p,t,h,s}=frame(k*8),Q=14,R=5,rows=[];
  for(let j=0;j<=Q;j++){const q=j/Q*tau,row=[];for(let i=0;i<R;i++){const w=i/R*tau,r=1+.0046/.0128*Math.cos(w),x=.0185*Math.sign(Math.cos(q))*Math.abs(Math.cos(q))**.85*(1+.0046/.0185*Math.cos(w)),y0=.0128*Math.sign(Math.sin(q))*Math.abs(Math.sin(q))**.85*r,z0=.0040*Math.sin(w),roll=.68*Math.cos(q),y=y0*Math.cos(roll)-z0*Math.sin(roll),z=y0*Math.sin(roll)+z0*Math.cos(roll);
   row.push(p.map((v,e)=>v+t[e]*x+s[e]*y+h[e]*(z+.002)));}rows.push(row);}
  S.surface(rows,true,gold,made.gold);}
 else{const P=[];for(let k=0;k<K*2;k++)P.push(at(k*4));strip(S,[...P,P[0]],(p,k)=>frame(k*4).h,t=>Math.round(t*K*2)%2?.0068:.0125,.0045,(j)=>j%2?deep:gold,made.gold);}
 let z=.14;while(z<.23&&ringAt(z)[1]-ringAt(z)[3]<.03)z+=.004; // where the breast is at the height the medallion hangs
 const M=[0,.012,z+.024],low=at(M0/2);
 S.map=p=>[M[0]+p[0],M[1]-p[2]*u[1]+p[1]*n[1],M[2]-p[2]*u[2]+p[1]*n[2]]; // from here on y is out from the breast and z down along it
 S.lathe(near?[[1e-4,.0045],[.018,.0045],[.0335,.0045]]:[[1e-4,.005],[.036,.005]],[0,0,0],near?deep:gold,near?made.hammered:made.gold,near?28:10); // the ground
 S.lathe(near?[[.0335,.0045],[.0345,.0078],[.0365,.0082],[.0375,.0062],[.0455,.0062],[.0465,.0088],[.0495,.0085],[.052,.004],[.052,-.003],[1e-4,-.004]]:[[.036,.005],[.045,.007],[.051,.002],[.045,-.004]],[0,0,0],gold,made.gold,near?40:12);
 if(near)for(let k=0;k<16;k++){const a=k/16*tau;S.lathe([[1e-4,.0042],[.0021,.0040],[.0040,.0012],[.0036,-.001]],[.0415*Math.cos(a),.0066,.0415*Math.sin(a)],ice,made.gem,6);}
 // the heap: three rolls, each lying on the one below it, and a curled tip
 for(const [r,h,d] of near?[[.0265,.0105,.0150],[.0205,.0125,.0040],[.0140,.0130,-.0065]]:[[.026,.011,.009],[.015,.013,-.007]])S.lathe([[1e-4,h],[.5*r,.93*h],[.82*r,.66*h],[.97*r,.3*h],[r,0]],[0,.0045,d],gold,made.gold,near?22:7,1,.40);
 if(near){S.tube(lineThrough([[-.007,.010,-.013],[.001,.013,-.0165],[.0055,.012,-.0205],[.003,.010,-.0255]],9),t=>.0052*(1-t)**.7+.0008,gold,made.gold,8);
  for(const s of [-1,1]){S.lathe([[1e-4,.0022],[.0046,.0016],[.0052,0]],[s*.0078,.0165,.0035],gold,made.gold,12);S.lathe([[1e-4,.0034],[.0018,.0030],[.0036,.0008]],[s*.0078,.0176,.0035],ruby,made.gem,7);}
  S.tube(Array.from({length:7},(_,k)=>{const a=mix(.6,Math.PI-.6,k/6);return [.0095*Math.cos(a),.0142,.0115+.0045*Math.sin(a)];}),.0011,deep,made.brushed,5);}
 S.map=null;
 // the bail it hangs in
 const top=[0,M[1]+u[1]*.050,M[2]+u[2]*.050],B=[[-.002,.004],[.010,.010],[.014,.001],[.006,-.010],[-.004,-.004]];
 S.surface(Array.from({length:near?13:5},(_,j)=>{const q=j/(near?12:4)*tau,w=mix(.0085,.0055,.5-.5*Math.cos(q));return [[-1,0],[-.8,1],[.8,1],[1,0]].map(([x,o])=>{const up=mix(0,low[1]+.012-top[1],.5-.5*Math.cos(q)),out=Math.sin(q)*(.0105+o*.0015);return [x*w,top[1]+up+n[1]*out,mix(top[2],low[2],.5-.5*Math.cos(q))+n[2]*out];});}),false,gold,made.gold);
}
// What is carried on the back lies along its slope, between the wings, held by two straps over the shoulders.
const onBack=(put=>p=>put([p[0],p[1]-.022,p[2]]))(tip([0,.25,.02],0,-.27)); // (down on the back, flames and all)
// A flat strap along a path: w half its width, th half as thick as it is, up(k) which way its flat side faces at point k; with a thread it has a seam along the middle.
function strap(S,path,up,w,th,col,fin,thread){
 const m=path.length,sec=S.q<1?[[-1,0],[0,1],[1,0],[0,-1]]:[[-1,0],[-.86,1],[.86,1],[1,0],[.86,-1],[-.86,-1]],rows=[],seam=[];
 for(let k=0;k<m;k++){const p=path[k],a=path[Math.max(0,k-1)],b=path[Math.min(m-1,k+1)],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],u=up(k,p),x=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]],l=Math.hypot(...x)||1,ul=Math.hypot(...u)||1;
  const at=(c,h)=>[0,1,2].map(i=>p[i]+x[i]/l*c*w+u[i]/ul*h*th);rows.push(sec.map(([c,h])=>at(c,h)));seam.push(at(0,1.05));}
 S.surface(rows,true,col,fin);if(thread)S.stitch(seam,.013,.0014,thread);
}
// The two straps over the shoulders: down in front of the wings and back in under them, each with a steel buckle on the breast.
const strapWay=[[.085,.4],[.135,.85],[.155,1.4],[.125,1.92],[.045,2.1],[-.05,1.9],[-.13,1.45]]; // (how far forwards, and how far round from the top)
function packStraps(S,col,fin,thread,steel){for(const s of [-1,1]){
  const n=S.q<1?7:24,at=(t,o)=>{const x=t*(strapWay.length-1),i=Math.min(strapWay.length-2,Math.floor(x)),g=k=>strapWay[clamp(k,0,strapWay.length-1)],[z,a]=[0,1].map(c=>catmull(g(i-1)[c],g(i)[c],g(i+1)[c],g(i+2)[c],x-i));return headPt(z,Math.PI/2-s*a,o);};
  strap(S,Array.from({length:n+1},(_,k)=>at(k/n,.009+.022*(1-k/n)**9)),(k,p)=>[p[0],p[1]-.12,.03],.0135,.0045,col,fin,thread);
  if(S.q===1){const c=at(.36,.015),a=at(.34,.015),t=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],l=Math.hypot(...t),y=t.map(v=>v/l*.012),z=[0,-t[2]/l*.018,t[1]/l*.018],pt=(i,j)=>[c[0]+y[0]*i+z[0]*j,c[1]+y[1]*i+z[1]*j,c[2]+y[2]*i+z[2]*j];
   for(const i of [-1,0,1])S.tube([pt(i,-1),pt(i,1)],.0028,steel,made.brushed,5);for(const j of [-1,1])S.tube([pt(-1,j),pt(1,j)],.0028,steel,made.brushed,5);}}}
// Something sewn of stiff cloth, lying on its back: a box with rounded corners, half-sizes a, b, d, and a lid that bulges by puff. The lid is a grid of its own, so that the weave runs straight across it.
function sewn(S,[cx,cy,cz],[a,b,d],puff,col,fin,side=col,n=1){
 const I=S.seg(20+12*n),sp=v=>Math.sign(v)*Math.abs(v)**.36,k=Math.min(.012,b*.7),ring=(inset,y)=>Array.from({length:I},(_,i)=>{const q=i/I*tau;return [cx+(a-inset)*sp(Math.sin(q)),cy+y,cz+(d-inset)*sp(Math.cos(q))];});
 S.surface((S.q<1?[[0,-b],[0,b-k],[k,b]]:[[k*.6,-b],[0,-b+k],[0,b-k],[k*.3,b-k*.3],[k,b]]).map(r=>ring(...r)),true,side,fin);
 const J=S.seg(6+4*n),P=[];for(let j=0;j<=J;j++){const v=Math.sin((j/J-.5)*Math.PI)*.995,w=(a-k)*(1-Math.abs(v)**5.5)**.18,row=[];for(let i=0;i<=J;i++){const u=1-2*i/J,x=u*w,z=v*(d-k);row.push([cx+x,cy+b+puff*(1-u**4)*(1-v**4)+(S.q<1?0:.0012*Math.sin(x*61+z*23)*Math.sin(z*47)),cz+z]);}P.push(row);}
 S.surface(P,false,col,fin);
}
// A zip: a tape, brass teeth along it and a slider with a leather tab that hangs from its end.
function zip(S,path,up,tape,brass,leather){
 if(S.q<1)return;S.tube(path,.0042,tape,cloth,4);const top=path.map(p=>p.map((v,i)=>v+up[i]*.0036)),e=top.at(-1),q=top.at(-3),t=[e[0]-q[0],e[1]-q[1],e[2]-q[2]],l=Math.hypot(...t),at=(c,h)=>e.map((v,i)=>v+t[i]/l*c+up[i]*h);
 S.stitch(top,.0066,.0022,brass,made.gold);S.tube([at(-.009,.002),at(.003,.002)],.0046,brass,made.gold,6);strap(S,[at(.001,.005),at(.012,.006),at(.03,.002)],()=>up,.0058,.0014,leather,finer(made.leather,2.5));
}
// Ryggsäck: a small Swedish school rucksack: a red canvas bag with a blue front pocket and side pockets, zips with leather tabs, two short handles, a strip that shines in the light
// of cars, a round patch, and, for a bird that wants to be prepared, a roll of paper strapped on underneath. Its loose end is cloth (see drawLook).
const rollEnd=()=>onBack([0,.3395,-.127]);
function buildBackpack(S){
 const red=rgb('#961d14'),blue=rgb('#1b2c52'),night=rgb('#121d38'),leather=rgb('#8a4f24'),brass=rgb('#c99a3a'),thread=rgb('#e8c08a'),yellow=rgb('#d99a22'),paper=rgb('#d6d2c8'),card=rgb('#8f6c47'),y=.25,z=.02,fin=finer(made.canvas,1.9),hide=finer(made.leather,2.5);
 S.map=onBack;
 sewn(S,[0,y+.045,z],[.086,.043,.104],.009,red,fin);                     // the bag, and its pockets
 sewn(S,[0,y+.1,z-.046],[.064,.012,.045],.006,blue,fin,night,0);
 for(const s of [-1,1])sewn(S,[s*.095,y+.036,z-.034],[.015,.031,.044],.003,blue,fin,night,0);
 const arc=(a,d,h,c,n)=>Array.from({length:n+1},(_,k)=>{const q=(k/n-.5)*Math.PI*.98,e=v=>Math.sign(v)*Math.abs(v)**.42;return [a*e(Math.sin(q)),h,c+d*e(Math.cos(q))];});
 zip(S,arc(.0795,.1,y+.0862,z-.004,22),[0,.96,.28],night,brass,leather); // the lid's zip runs round the top of the bag, the pocket's along its upper edge
 zip(S,arc(.056,.027,y+.1145,z-.036,14),[0,1,0],yellow,brass,leather);
 S.stitch(arc(.071,.09,y+.0945,z-.003,18),.0125,.0013,thread);
 strap(S,[-.0625,-.05,0,.05,.0625].map(x=>[x,y+.1125+(Math.abs(x)>.06?-.001:.0066),z-.0635]),()=>[0,1,0],S.q<1?.0085:.0065,.0008,rgb('#aab4b8'),made.satin);   // the strip
 // two short handles of leather that meet, held together by a cuff with a brass snap
 for(const [h,lean] of S.q<1?[[.05,.04]]:[[.066,.03],[.03,.04]]){const p=[],n=S.seg(12);for(let k=0;k<=n;k++){const q=k/n*Math.PI;p.push([.036*Math.cos(q),y+mix(h,.052,Math.sin(q)**.6),z+.1+lean*1.25*Math.sin(q)**.7]);}strap(S,p,(k)=>[Math.cos(k/n*Math.PI),0,Math.sin(k/n*Math.PI)+.02],.0085,.0026,leather,hide);}
 if(S.q===1){S.tube([[-.013,y+.052,z+.1445],[.013,y+.052,z+.1445]],.0135,night,made.weave,10);S.ball([0,y+.066,z+.145],.0045,brass,made.gold,8,.6);}
 // the patch: a white splat on blue
 {const c=[0,y+.0985,z+.047];S.lathe((S.q<1?[[1e-4,.003],[.02,.003],[.0275,.001]]:[[1e-4,.0035],[.022,.003],[.0222,.0042],[.0268,.0042],[.028,-.002]]),c,(j)=>j<2?blue:paper,made.felt,22);
  const n=S.seg(34),blot=k=>Array.from({length:n},(_,i)=>{const a=i/n*tau,r=(.0098+.0032*Math.sin(a*5+1)+.0026*Math.sin(a*3)+.0022*Math.sin(a*8+2))*k;return [c[0]+r*Math.cos(a),c[1]+.0036+.0022*(1-k**3),c[2]+r*Math.sin(a)];});
  S.surface(S.q<1?[blot(.02),blot(1)]:[blot(.02),blot(.6),blot(1)],true,paper,gloss);if(S.q===1)for(const [x,q,r] of [[.0155,.006,.0022],[-.0145,.0085,.0028],[-.004,-.0165,.002]])S.lathe([[1e-4,r*.6],[r*.8,r*.4],[r,-.001]],[c[0]+x,c[1]+.0036,c[2]+q],paper,gloss,8);}
 // the roll of paper under the bag, in two leather straps with buckles
 const R=.043,rc=[y+.046,z-.104-R*.93],turn=(x,r,q)=>[x,rc[0]+r*Math.cos(q),rc[1]+r*Math.sin(q)],Q=S.seg(22),hoop=(x,r)=>Array.from({length:Q},(_,i)=>turn(x,r,i/Q*tau));
 S.surface((S.q<1?[[-.061,.0135],[-.061,R],[.061,R],[.061,.0135]]:[[-.04,.0135],[-.0615,.0135],[-.062,.016],[-.0615,R*.95],[-.059,R],[.059,R],[.0615,R*.95],[.062,.016],[.0615,.0135],[.04,.0135]]).map(r=>hoop(...r)),true,(j)=>S.q===1&&(j<2||j>7)?card:paper,made.paper);
 if(S.q===1)for(const s of [-1,1]){const p=[[s*.034,y+.03,z-.098]];for(let k=0;k<=16;k++)p.push(turn(s*.034,R+.0024,mix(-1.1,4.25,k/16)));strap(S,p,(k,q)=>[0,q[1]-rc[0],q[2]-rc[1]],.0068,.0022,leather,hide);
  const at=(x,q)=>turn(s*.034+x,R+.0062,q);S.tube([at(-.0095,-.45),at(.0095,-.45),at(.0095,-.1),at(-.0095,-.1),at(-.0095,-.45)],.0016,brass,made.gold,5);S.tube([at(0,-.45),at(0,-.1)],.0012,brass,made.gold,4);}
 S.map=null;packStraps(S,blue,made.weave,yellow,rgb('#8f979f'));
}
// Jetpack: two tanks of brushed steel with red noses, riveted bands, a warning stripe and a fin each, a block between them with a pressure gauge, a hand wheel and hoses,
// and two bells, sooty and stained by the heat, that glow inside. The flames are drawn afresh every frame (see drawLook).
const jetNozzle=s=>{const at=onBack([s*.06,.314,-.155]),b=onBack([s*.06,.314,-1.155]);return {at,out:b.map((v,i)=>v-at[i])};}; // the middle of the mouth of a bell (.036 wide from there to the rim) and the way it blows, one metre, in the bird's own space
function buildJetpack(S){
 const steel=rgb('#7b848c'),band=rgb('#4d545b'),soot=rgb('#1c1a1a'),red=rgb('#8f150d'),dark=rgb('#22262c'),black=rgb('#101114'),yellow=rgb('#d99a12'),brass=rgb('#c0902f'),white=rgb('#dcd8cc'),y=.314,z=.02,R=.05,near=S.q===1;
 S.map=onBack;
 for(const s of [-1,1]){
  const x=s*.06,n=near?24:11,bell=near?18:7,ringed=(rows,col,fin,m=n)=>S.surface(rows.map(([r,h])=>Array.from({length:m},(_,i)=>{const q=i/m*tau;return [x+r*Math.cos(q),y+r*Math.sin(q),z+h];})),true,col,fin),on=(r,q,h)=>[x+r*Math.cos(q),y+r*Math.sin(q),z+h];
  ringed(near?[[.02,-.124],[.036,-.119],[.046,-.11],[R,-.097],[R,-.06],[R,.078]]:[[.02,-.122],[R,-.1],[R,.078]],(j)=>near?blend(soot,steel,[.1,.25,.45,.7,1,1][j]):j?steel:soot,made.brushed);
  ringed((near?[0,.25,.5,.75,1]:[0,.55,1]).map(t=>[Math.max(1e-4,(R+.0012)*Math.cos(t*Math.PI/2)**.8),.077+.05*Math.sin(t*Math.PI/2)]),red,made.lacquer);
  // the warning stripe: slanting bars, black and yellow by turns
  if(near)for(let k=0;k<20;k++)S.surface([0,1].map(j=>[0,.5,1].map(i=>on(R+.0018,(k+i+j*1.1)/20*tau,-.052+.026*j))),false,k%2?yellow:black,made.lacquer);
  else ringed([[R+.002,-.052],[R+.002,-.026]],yellow,made.lacquer);
  if(near){
   for(const h of [-.082,.055]){ringed([[R,h-.0075],[R+.0024,h-.0065],[R+.0024,h+.0065],[R,h+.0075]],band,made.brushed);for(let k=0;k<6;k++)S.ball(on(R+.0024,(k+.5)/6*Math.PI*1.2-.31,h),.0025,steel,made.gold,4);}
   for(const h of [.006,.026])ringed([[R+.0003,h-.0009],[R+.0003,h+.0009]],soot,cloth); // the joints between the plates
   S.surface([0,1].map(j=>[on(R+.0005,Math.PI/2-s*.62-.2,.01+j*.012),on(R+.0005,Math.PI/2-s*.62+.2,.01+j*.012)]),false,white,made.lacquer); // a label
  }
  // the bell
  const heat=['#30343a','#2a2a30','#4a3a5c','#7a4a2c','#2b2422','#171414'].map(rgb);
  ringed(near?[[.021,-.12],[.0225,-.13],[.0175,-.137],[.0245,-.147],[.032,-.161],[.036,-.175]]:[[.02,-.12],[.018,-.137],[.036,-.175]],(j)=>heat[near?j:j*2],made.brushed,bell);
  ringed(near?[[.036,-.175],[.0335,-.1745],[.029,-.163],[.02,-.15],[1e-4,-.143]]:[[.035,-.175],[1e-4,-.146]],(j)=>near?[soot,rgb('#5a1206'),rgb('#d8420c'),rgb('#ffa02e'),rgb('#ffe9b0')][j]:[rgb('#a02a08'),rgb('#ffd080')][j],aglow,bell);
  // the fin: swept back, on the outside
  const fin=(t,u,h)=>{const l=mix(-.02,-.075,t)-u*mix(.075,.03,t);return [x+s*(R-.004+.036*t)*Math.cos(.35)-h*Math.sin(.35)*s,y+(R-.004+.036*t)*Math.sin(.35)+h*Math.cos(.35),z+l];};
  S.surface((near?[0,.5,1]:[0,1]).map(t=>[[0,0],[.5,.0032],[1,0],[.5,-.0032]].map(([u,h])=>fin(t,u,h*(1-.6*t)))),true,red,made.lacquer);
  if(near){const hose=[];for(let k=0;k<=24;k++){const t=k/24;hose.push([s*(.016+.03*t-.012*Math.sin(t*Math.PI)),y+.022+.02*Math.sin(t*Math.PI)-.012*t,z-.055-.072*t]);}S.tube(hose,t=>.0062*(1+.14*Math.cos(t*24*Math.PI)),black,made.lacquer,5);S.ball(hose[0],.0095,brass,made.gold,8);} // a ribbed hose to the bell
 }
 roundBox(S,[0,y-.012,z-.004],[.032,.034,.08],.5,dark,made.hammered,8,14);
 S.tube(near?[[-.06,y+.03,z+.064],[-.045,y+.052,z+.064],[0,y+.056,z+.064],[.045,y+.052,z+.064],[.06,y+.03,z+.064]]:[[-.05,y+.045,z+.064],[.05,y+.045,z+.064]],.0088,brass,made.gold,8);
 // the gauge, tipped towards the one who looks from behind: a brass rim, a white face with the last part red, and a needle that is well into the red
 const onBlock=S.map,g=tip([0,y+.032,z+.012],0,-.3);S.map=p=>onBlock(g(p));const c=[0,y+.03,z+.012],dial=(q,r,h)=>[r*Math.sin(q),c[1]+h,c[2]+r*Math.cos(q)];
 S.lathe(near?[[1e-4,.0085],[.0185,.0085],[.0188,.0115],[.0215,.0125],[.0238,.01],[.0238,-.012]]:[[1e-4,.01],[.0225,.01],[.0225,-.01]],c,(j)=>j<(near?2:1)?white:brass,near?made.gold:made.lacquer,20);
 if(near){S.lathe([[1e-4,.0092],[.0183,.0092]],c,white,made.paper,20);S.surface([.0125,.0172].map(r=>Array.from({length:7},(_,i)=>dial(mix(-2.35,-1.1,i/6),r,.0097))),false,red,made.lacquer);
  for(let k=0;k<=8;k++){const q=mix(2.35,-2.35,k/8);S.tube([dial(q,.0125,.0098),dial(q,.0168,.0098)],.0006,black,cloth,3);}
  S.tube([dial(-1.75+Math.PI,.005,.0112),dial(-1.75,.015,.0112)],t=>.0013*(1-.6*t),black,made.lacquer,4);S.ball([0,c[1]+.011,c[2]],.0026,brass,made.gold,6,.7);}
 S.map=onBlock;
 if(near){const w=[0,y+.037,z-.045],rim=Array.from({length:17},(_,i)=>[w[0]+.0145*Math.sin(i/16*tau),w[1],w[2]+.0145*Math.cos(i/16*tau)]);S.tube(rim,.0026,red,made.lacquer,6); // the hand wheel
  for(const q of [0,1.047,2.094])S.tube([-1,1].map(e=>[e*.0145*Math.sin(q),w[1],w[2]+e*.0145*Math.cos(q)]),.0014,red,made.lacquer,4);S.tube([[0,y+.015,w[2]],[0,w[1]+.003,w[2]]],.0036,brass,made.gold,6);}
 S.map=null;packStraps(S,rgb('#4a3120'),finer(made.leather,4),rgb('#d8b98a'),rgb('#8f979f'));
}
function drawLook(into,onSkin,toBody){ // onSkin places a point that follows the skin where it lies, toBody one that rides on the body
 const head=wearing('head');
 if(head==='keps')rigid('keps',into,undefined,buildCap);
 if(head==='hatt')rigid('hatt',into,1,buildTopHat);
 if(head==='krona')rigid('krona',into,1,buildCrown);
 if(head==='pannband'){
  rigid('pannband',into,undefined,buildHeadband);
  for(const s of [-1,1]){ribbonEnd('band'+s,onSkin(bandEnd(s)),13,.027,t=>.0165+.005*t,i=>i===1?tint(bandRed,.85):bandRed,tint(bandRed,.7),1,finer(made.weave,1.5));if(lookDetail()===1)fray('band'+s,bandRed);}
 }
 if(head==='mossa')rigid('mossa',into,undefined,buildBeanie);
 if(head==='party')rigid('party',into,1,buildPartyHat);
 if(head==='kock')rigid('kock',into,1,buildChefHat);
 if(head==='viking')rigid('viking',into,1,buildViking);
 if(head==='cowboy')rigid('cowboy',into,1,buildCowboy);
 if(head==='gloria')drawHalo(p=>{const o=[0,0,0];into(p[0],p[1],p[2],o,0,1);return o;});
 const eyes=wearing('eyes'),neck=wearing('neck'),back=wearing('back');
 if(eyes==='brillor')rigid('brillor',into,undefined,buildShades);
 if(eyes==='lapp')rigid('lapp',into,undefined,buildPatch);
 if(eyes==='bio')rigid('bio',into,undefined,buildMovieGlasses);
 if(eyes==='monokel')rigid('monokel',into,undefined,buildMonocle);
 if(neck==='fluga')rigid('fluga',into,undefined,buildBowTie);
 if(neck==='kedja')rigid('kedja',into,undefined,buildChain);
 if(neck==='slips'){
  rigid('slips',into,undefined,buildTie);
  const {c,u,n}=throat(); // slanting stripes on blue, and a point at the end
  ribbonEnd('slips',onSkin([c[0],c[1]-u[1]*.020+n[1]*.008,c[2]-u[2]*.020+n[2]*.008]),14,.0258,t=>t>.88?.001+.037*(1-t)/.12:.0145+.0235*t,(i,j,t,v)=>(t*39+9-v*2.6)%9<3?tieRed:tieBlue,tieBlue,1,made.twill);
 }
 if(back==='ryggsack'){
  rigid('ryggsack',into,0,buildBackpack);
  const paper=rgb('#d6d2c8'),line=tint(paper,.72);ribbonEnd('papper',toBody(rollEnd()),9,.045,()=>.0575,(i,j)=>j%3===2?line:paper,paper,1,made.paper); // the loose end of the roll, in squares
 }
 if(back==='jetpack'){
  rigid('jetpack',into,0,buildJetpack);
  // the flames: longer the faster the bird flies (see jetFlame in goo.js)
  const power=clamp(Math.hypot(forwardSpeed(),bird.vy)/30,.35,1.2);flames.length=0;
  for(const k of [-1,1]){const {at,out}=jetNozzle(k);flames.push([toBody(at),toBody(at.map((v,i)=>v+out[i]*(.24+.3*power))),power]);}
 }
 if(neck==='halsduk'){
  rigid('halsduk',into,undefined,buildScarf);
  const blue=rgb('#336bb0'),cream=rgb('#ece6d6');
  ribbonEnd('scarf1',onSkin(scarfKnot()),16,.0315,t=>.022+.017*Math.min(1,t*4),(i,j,t)=>t>.64&&t<.69||t>.78&&t<.83?cream:blue,cream,true,finer(made.knit,.8)); // two cream stripes near the end
 }
 if(back==='mantel'){rigid('mantel',into,undefined,buildCapeCollar);drawCape();}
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
  if(['mantel','ryggsack','pannband','halsduk','slips','monokel'].includes(l.id))for(let i=0;i<45;i++){updateCape(1/60);dyn.n=0;goo.n=0;glow.n=0;for(const b of extraBatches)b.n=0;renderBird();} // let the cloth settle in the wind first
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
// (as it is drawn, with the head at its smaller size, see pigeonHead: or whatever hangs from the head would lie on a skull that is not there)
const ringTable=(()=>{const t=new Float32Array((ringN+1)*3),H=pigeonHead,R=bodyRings.map(([z,y,w,h])=>{const k=neckShare(y,z),f=1-(1-H.size)*k;return [.2+(z-.2)*f+H.on*k,.235+(y-.235)*f+H.up*k,w*f,h*f];});
 for(let k=0,n=0;k<=ringN;k++){const z=mix(ringZ0,ringZ1,k/ringN);while(n<R.length-2&&R[n+1][0]<z)n++;const a=R[n],b=R[n+1],f=clamp((z-a[0])/(b[0]-a[0]),0,1);for(let i=0;i<3;i++)t[k*3+i]=z>R.at(-1)[0]+.03?1e-3:mix(a[i+1],b[i+1],f);}return t;})();
function noteBird(){
 const o=bodyPoint([0,0,0]),x=bodyPoint([1,0,0]),y=bodyPoint([0,1,0]),z=bodyPoint([0,0,1]);
 B.ox=o[0];B.oy=o[1];B.oz=o[2];B.x=[x[0]-o[0],x[1]-o[1],x[2]-o[2]];B.y=[y[0]-o[0],y[1]-o[1],y[2]-o[2]];B.z=[z[0]-o[0],z[1]-o[1],z[2]-o[2]];
}
const capeHem=i=>headPt(.08,mix(.62,Math.PI-.62,i/(cape.cols-1)),.022),capePin=i=>bodyPoint(capeHem(i)); // where it is pinned: on the bird, and in the world
function resetCape(){
 cape.pts=[];for(let j=0;j<cape.rows;j++)for(let i=0;i<cape.cols;i++){const q=capeHem(i),w=bodyPoint([q[0]*(1+j*capeFlare),q[1]+.03,q[2]-j*.075]);cape.pts.push({p:w,o:w.slice()});}
 cape.rest=[];for(let i=0;i<cape.cols-1;i++){const a=capePin(i),b=capePin(i+1);cape.rest.push(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));}
}
// What cloth can lie on under the bird: the street, the road of a bridge or, down in the river, the water.
const clothFloor=()=>groundAt(bird.x,bird.z,bird.y+.3)+.03;
function updateCape(dt){
 if(wearing('back')!=='mantel'){cape.pts=null;return;}
 birdMoves(bird);noteBird();const pins=Array.from({length:cape.cols},(_,i)=>capePin(i));
 if(!cape.pts||Math.hypot(...[0,1,2].map(k=>cape.pts[0].p[k]-pins[0][k]))>3+60*dt){resetCape();cape.pins=pins;}
 const low=clothFloor(),C=cape.cols,R=cape.rows,P=cape.pts,seg=.075,h=1/240,speed=Math.hypot(forwardSpeed(),bird.vy),air=airAt(),from=cape.pins||pins;
 const side=[pins[C-1][0]-pins[0][0],pins[C-1][1]-pins[0][1],pins[C-1][2]-pins[0][2]],sl=Math.hypot(...side)||1;side[0]/=sl;side[1]/=sl;side[2]/=sl; // across the shoulders
 cape.acc=Math.min(cape.acc+dt,.06);const steps=Math.floor(cape.acc/h);cape.acc-=steps*h;
 const now=performance.now()/1000*5,wind=Math.hypot(air[0],air[2]),diag=cape.rest.map(w=>Array.from({length:R},(_,j)=>Math.hypot(w*(1+j*capeFlare),seg)));
 for(let s=1;s<=steps;s++){const f=s/steps;
  for(let j=0;j<R;j++)for(let i=0;i<C;i++){
   const q=P[j*C+i];if(j===0){q.o=q.p;q.p=[mix(from[i][0],pins[i][0],f),mix(from[i][1],pins[i][1],f),mix(from[i][2],pins[i][2],f)];q.pin=true;continue;} // the shoulders glide with the bird between frames
   const p=q.p,o=q.o,vx=(p[0]-o[0])/h,vy=(p[1]-o[1])/h,vz=(p[2]-o[2])/h;
   // gusts vary smoothly over the cloth, so it billows in waves instead of shivering point by point
   const t=now-j*.42,g=.36+.09*Math.max(speed,wind);
   // the air that fills a cape also holds it open: each side is pushed outwards, more the further down the cape it is
   const open=(i/(C-1)-.5)*(3+.5*speed)*Math.min(1,j/5),k=5;
   o[0]=p[0]+vx*h*.996+((air[0]+g*Math.sin(t+i*.25)-vx)*k+side[0]*open)*h*h;o[1]=p[1]+vy*h*.996+((air[1]+g*2.2*Math.sin(t*1.15+i*.2)-vy)*k-9.8+side[1]*open)*h*h;
   o[2]=p[2]+vz*h*.996+((air[2]+g*Math.cos(t*.8)-vz)*k+side[2]*open)*h*h;q.o=p;q.p=o;
  }
  const link=(A,B,L)=>{const a=A.p,b=B.p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,c=(l-L)/l,wa=A.pin?0:B.pin?1:.5,wb=1-wa;
   a[0]+=dx*c*wa;a[1]+=dy*c*wa;a[2]+=dz*c*wa;b[0]-=dx*c*wb;b[1]-=dy*c*wb;b[2]-=dz*c*wb;};
  const stiff=(A,B,L)=>{const a=A.p,b=B.p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];if(dx*dx+dy*dy+dz*dz<L*L)link(A,B,L);}; // heavy cloth lies in wide folds: it may not be creased double
  for(let it=0;it<5;it++){
   for(let j=0;j<R;j++)for(let i=0;i<C;i++){const q=P[j*C+i],w=cape.rest[Math.min(i,C-2)]*(1+j*capeFlare);
    if(i<C-1)link(q,P[j*C+i+1],w);if(j<R-1)link(q,P[(j+1)*C+i],seg);if(j<R-1&&i<C-1)link(q,P[(j+1)*C+i+1],diag[i][j]);if(j<R-2)link(q,P[(j+2)*C+i],seg*2);
    if(it&1&&j&&i<C-2)stiff(q,P[j*C+i+2],w*1.8);}
   for(let j=1;j<R;j++)for(let i=0;i<C;i++){const q=P[j*C+i];pushOutOfBird(q,.04);if(q.p[1]<low)q.p[1]=low;}
  }
 }
 cape.pins=pins;
}
const catmull=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t); // the smooth curve from b to c, on the way from a to d
// What holds it: a collar of the same velvet, turned down over the top of the cape and edged with gold cord, a gold button on each shoulder and a chain between them across the chest.
function buildCapeCollar(S){
 const red=rgb('#7d0a14'),deep=rgb('#4c050c'),gold=rgb('#d0901e'),I=S.seg(22),half=t=>mix(.44,.3,t),row=(z,off,t)=>Array.from({length:I+1},(_,i)=>{const a=mix(half(t),Math.PI-half(t),i/I),k=Math.sin(a);return headPt(z-.035*(1-k),a,off*(.55+.45*k));});
 const R=[[.092,.006,0],[.112,.022,.2],[.128,.045,.5],[.126,.06,.7],[.11,.067,.85],[.09,.066,.95],[.066,.06,1]].filter((_,k)=>S.q===1||k%2===0),P=R.map(r=>row(...r)).reverse();
 S.surface(P,false,(j)=>j>P.length-3?deep:red,made.velvet);S.tube([...P.map(r=>r[0]).reverse(),...P[0].slice(1,-1),...P.map(r=>r[I])],.0042,gold,made.twill,5);
 for(const s of [-1,1]){const c=headPt(.142,Math.PI/2+s*1.2,.03),n=[-s*.9,.42,.1];S.map=p=>[c[0]+p[0]*.42-s*p[1]*.9,c[1]+p[1]*.42+s*p[0]*.9,c[2]+p[2]];S.lathe([[1e-4,.012],[.011,.0105],[.0135,.006],[.018,.0075],[.0225,.006],[.0245,0],[1e-4,-.006]].filter((_,k)=>S.q===1||k%2===0),[0,0,0],(j)=>j===2?tint(gold,.6):gold,made.gold,18);S.map=null;}
 const m=S.q<1?12:46;S.tube(Array.from({length:m+1},(_,k)=>{const t=k/m;return headPt(.142-.012*Math.sin(t*Math.PI),Math.PI/2+1.22+t*(tau-2.44),.012+.018*(2*t-1)**8+.008*Math.sin(t*Math.PI));}),t=>.0058*(1+(S.q<1?0:.34)*Math.cos(t*m*Math.PI)),gold,made.gold,5);
}
// The cape as it is drawn: heavy crimson velvet outside, gold satin inside, a gold border between two cords, and on the back, raised in gold thread, the emblem of the trade.
// The mesh has a line of points where the border begins, so that its edge is a clean one, and it takes its shape from smooth curves through the points that are simulated.
function drawCape(){
 if(!cape.pts)return;
 const far=lookDetail()<1,S=far?liveFar:live,C=cape.cols,R=cape.rows,red=rgb('#7d0a14'),deep=rgb('#4c050c'),gold=rgb('#c8820f'),dark=rgb('#3a040a'),lining=rgb('#b87a1a');
 const e=far?1:2,nI=far?4:18,nJ=far?10:27,rim=far?.03:.024,long=(R-1)*.075,top=cape.rest.reduce((a,b)=>a+b),wide=v=>top*(1+v*(R-1)*capeFlare),I=nI+2*e,J=nJ+e; // e: strips across the border; rim: how wide that is; wide(v): the whole cloth, v of the way down
 const g=(j,i)=>cape.pts[clamp(j,0,R-1)*C+clamp(i,0,C-1)].p,G=[],N=[];
 for(let j=0;j<=J;j++){const v=j<=nJ?j/nJ*(1-rim/long):1-(J-j)/e*rim/long,y=v*(R-1),j0=Math.min(R-2,Math.floor(y)),b=rim/wide(v),row=[];
  for(let i=0;i<=I;i++){const u=i<e?i/e*b:i>I-e?1-(I-i)/e*b:mix(b,1-b,(i-e)/nI),x=u*(C-1),i0=Math.min(C-2,Math.floor(x)),p=[0,0,0];
   for(let k=0;k<3;k++){const c=q=>catmull(g(q,i0-1)[k],g(q,i0)[k],g(q,i0+1)[k],g(q,i0+2)[k],x-i0);p[k]=catmull(c(j0-1),c(j0),c(j0+1),c(j0+2),y-j0);}
   p.u=u;p.v=v;row.push(p);}
  G.push(row);}
 for(let j=0;j<=J;j++)N.push(G[j].map((_,i)=>{ // which way is out
  const a=G[j][Math.max(0,i-1)],b=G[j][Math.min(I,i+1)],c=G[Math.min(J,j+1)][i],d=G[Math.max(0,j-1)][i],u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return [n[0]/l,n[1]/l,n[2]/l];}));
 const off=(p,n,h)=>[p[0]+n[0]*h,p[1]+n[1]*h,p[2]+n[2]*h];
 // the folds that are finer than what is simulated: gathered under the collar, wide and shallow further down. They lie still in the cloth.
 if(!far)for(let j=0;j<=J;j++)for(let i=0;i<=I;i++){const p=G[j][i],{u,v}=p,k=ease01(v*2.4);G[j][i]=off(p,N[j][i],Math.min(1,v*14)*((1-k)*.009*Math.cos(u*tau*4)+k*.009*Math.sin(u*13+v*4)+.0025*Math.sin(v*17-u*5)*Math.sin(u*Math.PI)));}
 const sheet=(j0,j1,i0,i1,h,col,fin)=>{const P=[];for(let j=j0;j<=j1;j++){const row=[];for(let i=i0;i<=i1;i++)row.push(off(G[j][i],N[j][i],typeof h==='number'?h:h(j,i)));P.push(row);}S.surface(P,false,col,fin);};
 sheet(0,nJ,e,I-e,.003,(j)=>j<2-e?deep:red,made.velvet);sheet(0,J,0,I,-.002,lining,made.satin);
 const puff=(j,i)=>.003+(!far&&(j===nJ+1&&i>0&&i<I||i===1&&j<J||i===I-1&&j<J)?.003:0);sheet(0,J,0,e,puff,gold,made.satin);sheet(0,J,I-e,I,puff,gold,made.satin);sheet(nJ,J,e,I-e,puff,gold,made.satin);
 if(!far)for(const [k,r] of [[0,.0042],[e,.0034]]){const path=[];for(let j=0;j<=J-k;j++)path.push([j,k]);for(let i=k+1;i<=I-k;i++)path.push([J-k,i]);for(let j=J-k-1;j>=0;j--)path.push([j,I-k]);S.tube(path.map(([j,i])=>off(G[j][i],N[j][i],k?.0045:.0005)),r,k?tint(gold,.8):gold,made.twill,k?4:5);}
 // The emblem: three coils and a tip that curls over, sewn on cushioned over a dark edge. at() is the point x metres to the side and y up from its foot, h above the cloth wherever it happens to be.
 const foot=.67,at=(x,y,h)=>{const v=foot-y/long,r=clamp(v/(1-rim/long),0,1)*nJ,c=e+nI*clamp(.5+x/(wide(v)-2*rim),0,1),j=Math.min(nJ-1,Math.floor(r)),i=Math.min(I-e-1,Math.floor(c)),fy=r-j,fx=c-i,A=G[j][i],B=G[j+1][i+1],D=fy>fx?G[j+1][i]:G[j][i+1],a=1-Math.max(fx,fy),b=Math.min(fx,fy),d=1-a-b;
  return off([A[0]*a+B[0]*b+D[0]*d,A[1]*a+B[1]*b+D[1]*d,A[2]*a+B[2]*b+D[2]*d],N[j][i],h);};
 const coil=(P,r,m,grow,h,col,fin)=>{const K=far?2:grow?2:6,rows=[];for(let q=0;q<=m;q++){const t=.5-.5*Math.cos(q/m*Math.PI),[x,y]=P(t),[x0,y0]=P(t-.02),[x1,y1]=P(t+.02),l=Math.hypot(x1-x0,y1-y0),nx=(y0-y1)/l,ny=(x1-x0)/l,w=r(t)+grow,lx=(x1-x0)/l*grow*(2*t-1),ly=(y1-y0)/l*grow*(2*t-1);
   rows.push(Array.from({length:K+1},(_,k)=>{const u=k/K*2-1;return at(x+lx+nx*w*u,y+ly+ny*w*u,h+(grow?0:.012*Math.sqrt(1-u*u)*Math.min(1,w/.03)));}));}S.surface(rows,false,col,fin);};
 const round=(t,k)=>Math.sqrt(Math.max(0,1-Math.abs(2*t-1)**k)),ring=(w,y,r,k,m)=>[t=>[mix(-w,w,t),y+w*.1*(2*t-1)**2+.016*(2*t-1)],t=>r*round(t,k)+1e-4,m];
 const swirl=[ring(.15,.05,.05,6,14),ring(.115,.138,.044,5.5,13),ring(.076,.215,.037,5,11),[t=>[.004+.062*t*t,.258+.098*t-.03*t**3],t=>.042*(1-t)**.75*Math.min(1,.7+t*3)+1e-4,11]];
 if(!far)for(const [P,r,m] of swirl)coil(P,r,m,.0075,.0055,dark,made.velvet);
 for(const [P,r,m] of swirl)coil(P,r,far?5:m,0,far?.02:.006,gold,made.satin);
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
 const low=clothFloor(),n=ch.p.length,h=1/240,air=airAt(),now=performance.now()/1000*5;ch.acc=Math.min(ch.acc+dt,.06);const from=ch.pin||pin;let steps=Math.floor(ch.acc/h);ch.acc-=steps*h;
 for(let s=1;s<=steps;s++){const f=s/steps,P=[mix(from[0],pin[0],f),mix(from[1],pin[1],f),mix(from[2],pin[2],f)];
  for(let i=1;i<n;i++){const q=ch.p[i],v=[(q.p[0]-q.o[0])/h,(q.p[1]-q.o[1])/h,(q.p[2]-q.o[2])/h];
   const t=now+i*.45+ch.seed,g=.5+.12*Math.max(speed,Math.hypot(air[0],air[2])),w=[air[0]+g*Math.sin(t),air[1]+g*.7*Math.sin(t*1.3),air[2]+g*Math.cos(t*.9)],k=6;
   const a=[(w[0]-v[0])*k,(w[1]-v[1])*k-9.8,(w[2]-v[2])*k];q.o=q.p;q.p=[q.p[0]+v[0]*h*.997+a[0]*h*h,q.p[1]+v[1]*h*.997+a[1]*h*h,q.p[2]+v[2]*h*.997+a[2]*h*h];}
  ch.p[0].o=ch.p[0].p;ch.p[0].p=P;
  for(let it=0;it<5;it++){for(let i=0;i<n-1;i++){const a=ch.p[i].p,b=ch.p[i+1].p,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6,c=(l-seg)/l,wa=i===0?0:.5,wb=1-wa;
    a[0]+=dx*c*wa;a[1]+=dy*c*wa;a[2]+=dz*c*wa;b[0]-=dx*c*wb;b[1]-=dy*c*wb;b[2]-=dz*c*wb;}
   for(let i=1;i<n;i++){pushOutOfBird(ch.p[i],.022);if(ch.p[i].p[1]<low)ch.p[i].p[1]=low;}}
 }
 ch.pin=pin;
}
// A loose end of cloth hanging from pin: n points long. Close up it is drawn on a smooth curve through them, with two sides and an edge, gathered where it leaves its knot
// and softly wrinkled further out; the wrinkles lie still in the cloth. In flight it is one sheet, three strips wide.
// col(i,j,t,u) colours it: which of the three strips across, which point along, and the same two exactly, t 0..1 and u -1..1; edge is the colour of the last bit and, on a flat end, of
// its fringe. width may be a function of how far along it is (0..1), and anything as narrow as a cord is a round one; flat = true is thick and ends in a fringe, 1 lies flat without one.
// fin: what it is made of (`made`), with knitting and threads running along it.
function ribbonEnd(id,pin,n,seg,width,col,edge,flat,fin=cloth){
 let ch=chains[id];
 if(!ch||Math.hypot(ch.p[0].p[0]-pin[0],ch.p[0].p[1]-pin[1],ch.p[0].p[2]-pin[2])>1){ch=chains[id]={p:Array.from({length:n},(_,i)=>{const p=[pin[0],pin[1]-i*seg,pin[2]];return {p,o:p.slice()};}),acc:0,seed:Math.random()*9};}
 noteBird();stepChain(ch,pin,seg,clothDt,Math.hypot(forwardSpeed(),bird.vy));
 const far=lookDetail()<1,S=far?liveFar:live,m=far?1:3,N=(n-1)*m,q=i=>ch.p[clamp(i,0,n-1)].p,P=[],plain=typeof width==='number';
 for(let j=0;j<=N;j++){const i=Math.floor(j/m),t=(j-i*m)/m;P.push(t?[0,1,2].map(k=>catmull(q(i-1)[k],q(i)[k],q(i+1)[k],q(i+2)[k],t)):q(i));}
 if(plain&&width<.006){S.tube(P,width*.7,col(1,0,0,0),fin,5);return;}
 let w=B.x,d=null;const G=[],K=far?3:6,thick=far?0:flat===true?.0045:.0014,soft=flat===true?.4:1; // w: which way is across it, carried along the curve without ever turning suddenly
 for(let j=0;j<=N;j++){
  const a=P[Math.max(0,j-1)],b=P[Math.min(N,j+1)],p=P[j],t=j/N,dl=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;d=[(b[0]-a[0])/dl,(b[1]-a[1])/dl,(b[2]-a[2])/dl];
  const k=w[0]*d[0]+w[1]*d[1]+w[2]*d[2],x=[w[0]-d[0]*k,w[1]-d[1]*k,w[2]-d[2]*k],l=Math.hypot(...x);if(l>.05)w=[x[0]/l,x[1]/l,x[2]/l];
  const up=[d[1]*w[2]-d[2]*w[1],d[2]*w[0]-d[0]*w[2],d[0]*w[1]-d[1]*w[0]],free=ease01(t*5),s=plain?width*(flat?1:1-.25*t)*mix(1-.45*soft,1,free):width(t);
  const at=(u,h)=>{let y=.006*(1-u*u)+h;if(plain&&!far)y+=s*soft*((1-free)*.3*Math.cos(u*9)+free*.13*Math.sin(u*3.4+t*8+ch.seed)*Math.sin(t*11-u*1.7));return [p[0]+w[0]*s*u+up[0]*y,p[1]+w[1]*s*u+up[1]*y,p[2]+w[2]*s*u+up[2]*y];};
  const row=h=>Array.from({length:K+1},(_,i)=>at(1-2*i/K,h));G.push(far?row(0):[...row(thick),...row(-thick).reverse()]);if(!far&&j===N)G.push([...row(0),...row(0).reverse()]);
 }
 S.surface(G,!far,(j,i)=>{const k=Math.min(j,N)/m,u=1-2*(i>K?2*K+1-i:i)/K;return k>=n-2?edge:col(clamp(Math.floor((u+1)*1.5),0,2),Math.round(k),k/(n-1),u);},fin);
 if(flat===true){const L=G.at(-1); // a fringe of tassels
  for(let f=0,c=far?3:8;f<=c;f++){const k=f/c*K,i=Math.min(K-1,Math.floor(k)),p=[0,1,2].map(x=>mix(L[i][x],L[i+1][x],k-i)),to=(l,g)=>[p[0]+d[0]*l,p[1]+d[1]*l-g,p[2]+d[2]*l];
   S.tube(far?[p,to(.03,.012)]:[to(-.006,0),to(.003,0),to(.017,.004+.003*Math.sin(f*2.1)),to(.034,.013)],far?.007:x=>.0042+.0014*Math.sin(x*3),edge,cloth,4);}}
}
