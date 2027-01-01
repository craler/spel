'use strict';
// ---- The workshop: what a new thing in Lund needs so as to stand there, move about and be flown into, for the files that build such things. The models are those of js/gl.js (Mesh, with its boxes, balls,
// tubes and beams) and are drawn by the ordinary program, with colours of their own and the surfaces of js/places.js: m.as(PAINT), m.as(STONE), m.as(PLANKS), m.as(CLOTH), m.as(LAMP), m.as(SHINY) …
const workshop=(()=>{
 const seen=(x,z,r,far,h)=>Math.hypot(x-camera.x,z-camera.z)<far+r&&inView(x,h/2,z,r+h/2),stills=[],movers=[],fills=[];
 // Something that stands still, built where it stands, in metres of the town (x east, z north, y over the ground): it is cut up so that it follows the hills. build(m) puts it together; what it makes is
 // drawn within `far` metres (a number, or one for each level of graphics), and throws a shadow.
 function still(build,{far=[260,200,150],shadow=true,glows=false}={}){
  const m=new Mesh();build(m);const D=m.d,n=D.length/STRIDE;if(!n)return null;
  const own=hills.fit(Array.from({length:n},(_,k)=>k),(k,to)=>{to[0]=D[k*STRIDE];to[1]=D[k*STRIDE+2];},(a,b,t)=>{for(let k=0;k<STRIDE;k++)D.push(k===10?D[a*STRIDE+k]:mix(D[a*STRIDE+k],D[b*STRIDE+k],t));return D.length/STRIDE-1;},()=>.04),q=[];
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=0;for(const c of own)for(let k=0;k<STRIDE;k++)q.push(D[c*STRIDE+k]);
  for(let k=0;k<q.length;k+=STRIDE){x0=Math.min(x0,q[k]);x1=Math.max(x1,q[k]);z0=Math.min(z0,q[k+2]);z1=Math.max(z1,q[k+2]);top=Math.max(top,q[k+1]);}
  m.d=q;m.build();m.clear();m.add(0,0,0,0,1,1,1,[1,1,1],MADE);m.upload();const s={mesh:m,x:(x0+x1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,z1-z0)/2,top,far,shadow,on:true};stills.push(s);return s;}
 // Something that there may be many of, or that moves: a model round 0,0,0 that is put out anew for every picture, in fill(). Then mesh.add(x,y,z,yaw,sx,sy,sz,colour,MADE) for each of them that can be seen:
 // corners made with the last number of tri/box/… (the tint, t) at 1 take that colour. shadow 'high': only the highest level of graphics draws its shadow (one draw call less on the others). It stands on the ground under its own corners, so what must not bend on a slope should be small.
 function moving_(mesh,{shadow=true}={}){if(!mesh.vao)mesh.build();moving.push(mesh);solidScene.push(mesh);if(shadow)shadowCasters.push(shadow==='high'?{draw(){if(!gfx)mesh.draw();}}:mesh);movers.push(mesh);return mesh;}
 solidScene.push({draw(){for(const s of stills)if(s.on&&seen(s.x,s.z,s.r,s.far[gfx]??s.far,s.top))s.mesh.draw();}});
 {const old=drawShadowStatics;drawShadowStatics=M=>{old(M);for(const s of stills)if(s.on&&s.shadow&&throwsInto(M,s.x,s.top/2,s.z,s.r+s.top/2))s.mesh.draw();};}
 {const old=drawSignals;drawSignals=()=>{old();for(const f of fills)f();};}
 return {
  still,moving:moving_,seen,
  fill:f=>{fills.push(f);}, // called while the picture is put together, once for each: the place to call mesh.add, dyn.tri, blob and so on. elapsed is the time that is shown, also in a replay
  // A box that cannot be flown through, or (d 0) a post of radius w. w, d: half as wide and as deep. kind: one of thingKinds in js/props.js; add new ones with Object.assign(thingKinds,{id:[how hard it may be struck, 'Vad som vann.']}).
  block:(kind,x,z,yaw,w,d,y0,y1)=>stand(kind,x,z,yaw,w,d,y0,y1),
  // Whether a place on the ground is free of houses, trees, lamps, parked cars, benches, walls and small things within r metres.
  free(x,z,r){if(houseAt(x,z)||housesAt(x,z).some(h=>houseEdge(h,x,z).d<r))return false;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const c=lundCells.get(Math.floor(x/tile)+i,Math.floor(z/tile)+j);if(c&&(c.trees.some(t=>Math.hypot(t.x-x,t.z-z)<r+.5)||c.lamps.some(l=>Math.hypot(l[0]-x,l[1]-z)<r)||c.parked.some(p=>Math.hypot(p.x-x,p.z-z)<r+2.2)||c.benches.some(p=>Math.hypot(p.x-x,p.z-z)<r+.6)||c.things.some(p=>Math.hypot(p.x-x,p.z-z)<r+.8)||c.walls.some(w=>Math.hypot(w.x-x,w.z-z)<r+w.l/2)))return false;}return true;},
  // Takes away what stands within r metres of a place, or inside a test (x,z)→true, to make room: what: any of 'trees','lamps','parked','benches','things','walls'. Only while the page loads.
  clear(where,what=['parked','lamps','benches','things']){const [x,z,r]=Array.isArray(where)?where:[],inside=typeof where==='function'?where:(a,b)=>Math.hypot(a-x,b-z)<r;for(const c of lundCells.all())for(const k of what)c[k]=c[k].filter(q=>!inside(...k==='lamps'?q:[q.x,q.z]));blockCache.clear();},
 };
})();
