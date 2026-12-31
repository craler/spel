'use strict';
// ---- Lund: the middle of the real town, as a map of its own (lund.html). The ordinary scripts are loaded first and these come in between them: they take away the made-up city,
// put the real one in its place and give new versions of the functions that knew that every street lies on a line of the grid. The game itself, the bird and the light are the same.
// Everything keeps to the grid of 42 m all the same: a "block" is only a square of the map here, with whatever happens to stand in it.
// x is east and z is north, in metres, with the middle of the map between the cathedral and the university. What karta.js holds is told in the program that baked it.
cityType.fill(0);cityLook.fill(0);cityZone.fill(ZONE.inner);cityNear.fill(1);landmarkOf.clear();riverLinks.fill(0);bridges.length=riverWays.length=0;bridgeWest.fill(-1);bridgeNorth.fill(-1);for(const m of streetGaps)m.clear();
const LUND=(()=>{
 const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',value=new Uint8Array(128);for(let n=0;n<64;n++)value[letters.charCodeAt(n)]=n;
 const open=s=>{let i=0;const n=()=>{let q=0,k=1,v;do{v=value[s.charCodeAt(i++)];q+=(v&31)*k;k*=32;}while(v>31);return q%2?-(q-1)/2:q/2;}; // whole numbers, five bits a letter
  return {n,more:()=>i<s.length,line(unit){const m=n(),p=new Float32Array(m*2);let x=0,z=0;for(let k=0;k<m;k++){x+=n();z+=n();p[k*2]=x*unit;p[k*2+1]=z*unit;}return p;}};};
 const each=(name,f)=>{const r=open(KARTA[name]),out=[];while(r.more())out.push(f(r,out.length));return out;};
 const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let k=0;k<p.length;k+=2){a=Math.min(a,p[k]);c=Math.max(c,p[k]);b=Math.min(b,p[k+1]);d=Math.max(d,p[k+1]);}return [a,b,c,d];};
 // The houses. ring: the corners of all rings after each other [x,z,…], ends: where each ring ends, shared: for every edge whether a neighbour stands against it. tops: the corners of the
 // roof, those of the rings (height 0) and then its own [x,z,h above the eaves]; tris: three of them each, up to `gable` they are roof and after that the upright ends of it.
 const houses=each('hus',(r,id)=>{
  const h={id,eave:r.n()/10,rise:r.n()/10},f=r.n();h.roof=f&7;h.wall=f>>3&15;h.paint=KARTA.farg[f>>7];h.lid=[r.n()/63,r.n()/63,r.n()/63];
  const rings=[];for(let k=r.n();k>0;k--)rings.push(r.line(.1));
  h.ends=[];let n=0;for(const p of rings)h.ends.push(n+=p.length/2);h.ring=new Float32Array(n*2);n=0;for(const p of rings){h.ring.set(p,n);n+=p.length;}n/=2;
  h.shared=new Uint8Array(n);for(let k=0;k<n;k+=15){const b=r.n();for(let j=0;j<15&&k+j<n;j++)h.shared[k+j]=b>>j&1;}
  const more=r.n(),roofs=[],gables=[];h.tops=new Float32Array((n+more)*3);for(let k=0;k<n;k++){h.tops[k*3]=h.ring[k*2];h.tops[k*3+1]=h.ring[k*2+1];}
  if(!h.rise&&!more){for(let k=r.n();k>0;k--)roofs.push(r.n(),r.n(),r.n());h.faces=null;}
  else{let x=0,z=0;for(let k=n;k<n+more;k++){x+=r.n();z+=r.n();h.tops[k*3]=h.ring[0]+x/10;h.tops[k*3+1]=h.ring[1]+z/10;h.tops[k*3+2]=r.n()/10;}
   h.faces=[];for(let k=r.n();k>0;k--){const q=r.n(),to=q%2?gables:roofs,t=[];for(let j=(q>>1)*3;j>0;j--)t.push(r.n());to.push(...t);h.faces.push({gable:q%2===1,t});}}
  h.tris=new Uint16Array([...roofs,...gables]);h.gable=roofs.length;[h.x0,h.z0,h.x1,h.z1]=box(h.ring);h.share=hash(id,7,3);return h;});
 const polygons=(name,extra=()=>({}))=>each(name,r=>{const o=extra(r);o.rings=[];for(let k=r.n();k>0;k--)o.rings.push(r.line(.2));o.box=box(o.rings[0]);return o;});
 const streets=each('gata',(r,id)=>{const o={id,a:r.n(),b:r.n()},f=r.n();o.one=f&1;o.kind=f>>1&7;o.stone=f>>4&1;o.park=f>>5&3;o.w=r.n()/10;o.name=KARTA.gator[r.n()];o.line=r.line(.1);return o;});
 const lanes=each('mera',r=>({kind:r.n(),w:r.n()/10,line:r.line(.1)}));
 const paths=each('gang',(r,id)=>{const o={id,a:r.n(),b:r.n(),kind:r.n(),w:r.n()/10,busy:r.n(),line:r.line(.1),over:[]};for(let k=r.n();k>0;k--)o.over.push({at:r.n()/10,street:r.n(),s:r.n()/10});return o;});
 let x=0,z=0;const trees=each('trad',r=>{x+=r.n();z+=r.n();const q=r.n();return {x:x/10,z:z/10,size:(q>>1)/20,green:q&1};});
 const spot=r=>({x:r.n()/10,z:r.n()/10,yaw:r.n()/20});
 return {houses,streets,lanes,paths,trees,green:polygons('gron'),squares:polygons('torg'),ponds:polygons('vatten'),yards:polygons('parkering'),rails:each('rals',r=>({tram:r.n(),line:r.line(.1)})),
  benches:each('bank',spot),walls:each('mur',r=>({kind:r.n(),h:r.n()/10,line:r.line(.1)})),things:each('sak',r=>({kind:r.n(),...spot(r)})),zebras:each('zebra',r=>({street:r.n(),s:r.n()/10})),parked:each('bilar',spot),
  land:(()=>{const [x0,z0,step,w,h]=KARTA.hojdruta,r=open(KARTA.hojd),at=new Float32Array(w*h);let v=0;for(let k=0;k<w*h;k++)at[k]=(v+=r.n())/10;return {x0,z0,step,w,h,at};})(),
  names:KARTA.namn,church:KARTA.egna,area:KARTA.ruta};
})();
// The little garden west of the tracks: grass between narrow paths. (The map has the paths but not the lawn. Those between the beds lie too close together to be told apart from the air: only the main ones are seen.)
{const ring=new Float32Array([-477,-11,-434,-21,-438,-36,-443,-54,-446,-68,-484,-61,-481,-24]);LUND.green.push({rings:[ring],box:[-484,-68,-434,-11]});
 for(const p of LUND.paths){const l=p.line,n=l.length;let x=0,z=0;for(let k=0;k<n;k+=2){x+=l[k]*2/n;z+=l[k+1]*2/n;}if(p.kind===1&&x>-484&&x<-434&&z>-70&&z<-12)p.w=p.id>468&&p.id<475||p.id===482||p.id>531&&p.id<544||p.id===558?1.7:.05;}}
