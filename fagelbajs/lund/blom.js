'use strict';
// ---- May in Lund: the cherry trees and the magnolias are in flower. A ring of them stands round the fountain in front of the university, and there are more at Tegnérsplatsen, in Bantorget, in the parks and
// by the library. Their petals come down the whole time, lie on the ground, and whirl up round a bird that flies close by.
const lundBlossom=(()=>{
 const pink=[.40,.135,.19],pale=[.46,.28,.31],deep=[.33,.065,.135],white=[.47,.40,.37],own=new Map(),all=[]; // the colours of the crowns, in linear light; own: by the number that a tree has (treeKind in js/props.js)
 // Where they are: x, z, how far round, how large a share of the trees there, and which colours. Only trees that are not too tall.
 const spots=[[100,-28,34,.9,[pale,white]],[-323,-131,48,.55,[pink,pale]],[-430,-470,95,.34,[pink,pale,deep]],[508,-108,135,.26,[pale,pink,white]],[262,452,75,.3,[pink,pale]],[170,-90,70,.6,[white,pink]],[30,506,60,.3,[pale,pink]],[-30,-251,42,.4,[pale]]];
 // The ring round the fountain is planted here: fourteen small cherry trees, wherever there is room.
 for(let k=0;k<14;k++){const a=(k+.5)/14*tau;for(const r of [27.5,29.5,31.5,25.5]){const x=53.3+r*Math.sin(a),z=67.3+r*Math.cos(a);if(!workshop.free(x,z,2.4))continue;const c=lundCells.get(Math.floor(x/tile),Math.floor(z/tile));if(!c)break;
  const t={x:Math.round(x*10)/10,z:Math.round(z*10)/10,size:.96+.2*hash(k,3,911),green:0};c.trees.push(t);all.push([t,k%5===2?deep:k%2?pink:pale]);break;}}
 for(const c of lundCells.all())for(const t of c.trees)for(const [n,[x,z,r,share,cols]] of spots.entries())if(!t.green&&t.size<1.62&&Math.hypot(t.x-x,t.z-z)<r&&hash(Math.round(t.x*10),Math.round(t.z*10),913)<share){all.push([t,cols[Math.floor(cols.length*hash(Math.round(t.x*10),n,914))]]);break;}
 const grown=all.map(([t,col],n)=>{const seed=treeSeed(t);own.set(seed,col);return {x:t.x,z:t.z,s:t.size,y:4.3*t.size*(.9+.25*seed),col,n,last:-9};});blockCache.clear();
 {const old=treeKind;treeKind=(size,seed)=>{const q=old(size,seed),col=own.get(seed);if(col)q.col=col;return q;};}
 const light=c=>c.map(v=>Math.min(.8,v*1.35+.06)),shades=new Map([pink,pale,deep,white].map(c=>[c,light(c)]));
 // What has fallen already: petals in drifts under every tree, thicker near the trunk.
 for(const [x,z,r] of [[53.3,67.3,40],...spots]){const mine=grown.filter(t=>Math.hypot(t.x-x,t.z-z)<r&&!t.laid);if(!mine.length)continue;
  workshop.still(m=>{for(const t of mine){t.laid=true;const col=shades.get(t.col);for(let k=0;k<46;k++){const a=k*2.39996+t.n,d=(.5+2.9*Math.sqrt(hash(k,t.n,915)))*t.s*(k%9?1:1.35),w=.07+.13*hash(k,t.n,916),b=hash(k,t.n,917)*tau,px=t.x+d*Math.sin(a),pz=t.z+d*Math.cos(a),y=.045,p=q=>[px+w*Math.sin(b+q)*(q%3?1:.7),y,pz+w*Math.cos(b+q)];if(houseAt(px,pz))continue;
   m.tri(p(0),p(2.1),p(4.2),col,0);}}},{far:[150,105,60],shadow:false});}
 // What is falling: a petal is a small bent leaf, and where it is follows from the time alone. whirls: where the bird came by, and when.
 const petal=new Mesh();petal.tri([-.055,0,-.03],[.055,.012,-.02],[0,.02,.075],[1,1,1],1).tri([0,.02,.075],[.055,.012,-.02],[-.055,0,-.03],[1,1,1],1);workshop.moving(petal,{shadow:false});
 const whirls=[],near=[];let looked=-9,blown=false;
 workshop.fill(()=>{
  if(racing||previewLooks()||state==='menu')return;const many=[18,11,6][gfx],reach=[85,62,45][gfx];
  if(Math.abs(elapsed-looked)>.4){looked=elapsed;near.length=0;for(const t of grown)if(Math.hypot(t.x-camera.x,t.z-camera.z)<reach)near.push(t);near.sort((a,b)=>Math.hypot(a.x-camera.x,a.z-camera.z)-Math.hypot(b.x-camera.x,b.z-camera.z));near.length=Math.min(near.length,[22,14,8][gfx]);}
  for(const t of near){if(!inView(t.x,t.y*.6,t.z,t.y+2))continue;const col=shades.get(t.col);
   for(let k=0;k<many;k++){const r=hash(k,t.n,918),pace=.075+.05*hash(k,t.n,919),f=(elapsed*pace+r)%1,a=k*2.39996+Math.floor(elapsed*pace+r)*1.7,d=t.s*(.6+1.5*hash(k,t.n,920)),top=t.y+.9*t.s*(1-hash(k,t.n,921)*1.4),y=top*(1-f),w=1-y/top,sway=.5*Math.sin(elapsed*(1.5+r)+k);
    petal.add(t.x+d*Math.sin(a)+w*1.9+sway,Math.max(.06,y),t.z+d*Math.cos(a)+w*.8+.4*Math.cos(elapsed*1.3+k*2),elapsed*(1+2*r)+k,1.25,1.25*(.4+.9*Math.abs(Math.sin(elapsed*3+k))),1.25,col,MADE);}}
  for(const q of whirls){const s=elapsed-q.at;if(s<0||s>3.2||!inView(q.x,q.y,q.z,7))continue;const col=shades.get(q.t.col),n=[46,30,16][gfx],fade=Math.min(1,(3.2-s)*1.6);
   for(let k=0;k<n;k++){const r=hash(k,q.n,922),a=k*2.39996+s*(3.4-s*.6)*(.5+r),d=.4+(1.2+2.6*r)*(1-Math.exp(-1.9*s)),y=q.y+(hash(k,q.n,923)-.35)*2.6*(1-Math.exp(-3*s))+1.3*s-.62*s*s*(1+.5*r);
    petal.add(q.x+q.vx*(1-Math.exp(-1.4*s))+d*Math.sin(a),Math.max(.06,y),q.z+q.vz*(1-Math.exp(-1.4*s))+d*Math.cos(a),a*2,1.5*fade,1.5*fade*(.4+.9*Math.abs(Math.sin(s*6+k))),1.5*fade,col,MADE);}}
 });
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(racing||state!=='play')return;for(const t of near){const dx=bird.x-t.x,dz=bird.z-t.z;if(Math.abs(dx)>6||Math.abs(dz)>6||elapsed-t.last<1.4)continue;const d=Math.hypot(dx,bird.y-t.y,dz);if(d>2.1*t.s+2.6)continue;
  t.last=elapsed;const k=Math.min(1,(2.1*t.s)/d);blown=true;whirls.push({t,at:elapsed,n:whirls.length+t.n,x:t.x+dx*k,y:t.y+(bird.y-t.y)*k,z:t.z+dz*k,vx:Math.sin(bird.angle)*bird.speed*.28,vz:Math.cos(bird.angle)*bird.speed*.28});if(whirls.length>6)whirls.shift();burst({type:'highpass',from:2600,to:1400,q:.5,gain:.03,attack:.05,dur:.5});}};}
 {const old=reset;reset=(...a)=>{const r=old(...a);whirls.length=0;looked=-9;for(const t of grown)t.last=-9;return r;};}
 return {trees:grown,whirls,get blown(){return blown;}};
})();
