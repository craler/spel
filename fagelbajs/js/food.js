'use strict';
// Food: what people drop and pigeons live on. A few pieces at a time lie about ahead of the bird, on squares, pavements and roofs. Whoever swoops low over one
// gets a full belly, and for a while something else comes out: crumbs spread, a sausage comes in three huge lumps, and pizza cheese sticks to whoever steps in it.
const foodReach=3,foodUp=4.2,foodMost=5,foodFar=230,foodPast=80; // how near the bird has to come, along the ground and in height (m); how many pieces lie about; how far away one is forgotten, and how far behind
const CHEESE=.25; // what `hot` is for a drop of cheese: neither the ordinary palette (0) nor that of the chili (true), see pal() in goo.js
const foodKinds={ // often: how likely, time: how long it works (s), loads: or how many times, wide: how much wider the ring is
 brod:{often:4,name:'BRÖDSMULOR',say:'Allt smular sig. Bred spridning',time:9,wide:1.75},
 korv:{often:3,name:'KORV',say:'Tre stora klumpar. Tryck, släpp, tryck',time:40,loads:3,wide:2.3},
 pizza:{often:3,name:'PIZZA',say:'Segt bajs. Den som kliver i det sitter fast',time:12,wide:1.25}};
let foods=[],foodNext=0,foodWas='',meal=null; // meal: what the bird has eaten, {kind, until, time, left: loads, ready: the button has been let go of since the last one}
const mealNow=()=>meal&&!chiliOn()?meal.kind:'',mealLeft=()=>meal.left?meal.left/foodKinds[meal.kind].loads:clamp((meal.until-elapsed)/meal.time,0,1);
function resetFood(){foods=[];foodNext=3;foodWas='';meal=null;}
// Somewhere ahead: beside the stalls and benches of a square, on a pavement, or on a flat roof. Gives [x, y, z] or nothing.
function foodSpot(x,z){
 const i=Math.floor(x/tile),j=Math.floor(z/tile),b=block(i,j),type=blockType(i,j);if(onEventSquare(i,j))return null;
 if(type===2)return [i*tile+between(11,31),0,j*tile+between(11,31)];
 if(Math.random()<.3){const l=b.blds.filter(o=>o[5]!==-1&&!o[8]&&o[4]>4&&o[4]<34&&Math.min(o[2],o[3])>6),o=l[Math.floor(Math.random()*l.length)];if(o)return [o[0]+o[2]*between(.3,.7),o[4],o[1]+o[3]*between(.3,.7)];}
 if(type>2)return null;const [px,pz]=pavement(i,j,Math.random()*4*sidewalkLength);return [px,0,pz];
}
function placeFood(){
 let r=Math.random()*10;const kind=Object.keys(foodKinds).find(k=>k!==foodWas&&(r-=foodKinds[k].often)<0)||(foodWas==='brod'?'pizza':'brod');
 for(let n=0;n<8;n++){
  const a=bird.angle+(Math.random()+Math.random()-1)*1.5,far=between(85,170),at=foodSpot(bird.x+Math.sin(a)*far,bird.z+Math.cos(a)*far);if(!at)continue;
  const [x,y,z]=at,off=Math.hypot(x-bird.x,z-bird.z);if(off<70||overWater(x,z)||solid(x,y+1.6,z,1.2)||thingAt(x,y+1.5,z,1)||foods.some(f=>Math.hypot(f.x-x,f.z-z)<45))continue;
  if([-1,0,1].some(i=>[-1,0,1].some(j=>treesOf(block(Math.floor(x/tile)+i,Math.floor(z/tile)+j)).some(([tx,tz,s])=>Math.hypot(x-tx,z-tz)<2.4*s+1.2))))continue;
  foods.push({x,y,z,kind,yaw:Math.random()*tau,born:elapsed,got:0});foodWas=kind;return;
 }
}
function updateFood(dt){
 if(meal&&!chiliOn()&&elapsed>meal.until){meal=null;feedLine('MAGEN SOM VANLIGT');}
 if(elapsed>foodNext){foodNext=elapsed+between(1.2,3);if(foods.length<foodMost)placeFood();}
 for(let k=foods.length;k-->0;){const f=foods[k],dx=f.x-bird.x,dz=f.z-bird.z,far=Math.hypot(dx,dz);
  if(f.got?elapsed-f.got>.22:far>foodFar||far>foodPast&&dx*Math.sin(bird.angle)+dz*Math.cos(bird.angle)<-.3*far){foods.splice(k,1);continue;}
  if(!f.got&&far<foodReach&&bird.y>f.y-.5&&bird.y-f.y<foodUp&&!(bird.snare>0))eatFood(f);
 }
}
function eatFood(f){
 const K=foodKinds[f.kind];f.got=elapsed;meal={kind:f.kind,until:(chiliOn()?chiliUntil:elapsed)+K.time,time:K.time,left:K.loads||0,ready:true};
 tank=1;emptyTank=false;refillWait=0;run.food++;run.menu|=1<<Object.keys(foodKinds).indexOf(f.kind);
 banner(K.name,K.say,'fest',1.9,f.kind);feedLine(K.name,5);addPoints(5);munch();checkFeats();
}
const foodSize=f=>f.got?clamp(1-(elapsed-f.got)/.2,0,1):1; // it is snapped up
// The drop that p is about to be, after a meal. Gives false when nothing comes out: a lump of sausage takes a press of its own.
function mealDrop(p,n){
 const kind=mealNow();if(!kind)return true;
 if(kind==='korv'){
  if(!meal.ready)return false;meal.ready=false;p.big=p.lump=true;p.r=.46;cooldown+=.3;lumpDrop();shake=Math.max(shake,.16);
  if(!--meal.left)meal=null;return true;
 }
 if(kind==='brod'&&!p.big){const a=n*2.39996,wide=Math.sqrt(hash(n,5,9))*.55*hitRadius(p.y)*bird.spread/Math.max(.3,flightTime(p,0));p.vx+=Math.cos(a)*wide;p.vz+=Math.sin(a)*wide;p.r*=.8;}
 if(kind==='pizza'){p.hot=CHEESE;p.sticky=true;p.r*=1.25;}
 return true;
}
// A lump lands: everything in the ring gets its share.
function lumpLands(p,x,y,z){
 const R=hitRadius(p.alt-y)*p.spread;lumpSplat(x,y,z);shake=Math.max(shake,clamp(.75-Math.hypot(x-bird.x,y-bird.y,z-bird.z)/90,.15,.6));
 for(let k=0;k<3;k++)splashAt(x+(hash(p.seed,k,31)-.5)*R*.5,y,z+(hash(p.seed,k,32)-.5)*R*.5,gfx?7:11,p);
 for(let k=0;k<9;k++){const a=k*2.39996+p.seed,r=R*.85*Math.sqrt(hash(p.seed,k,33)),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(solid(X,y+.4,Z)||overWater(X,Z)&&y<.2)continue;
  const s={x:X,y,z:Z,t:elapsed+.04*hash(p.seed,k,34),seed:hash(p.seed,k,35),r:.5+.7*hash(p.seed,k,36),hot:p.hot,n:p.seed+k,dir:a,run:.6,lay:layAt(X,y,Z)};if(s.lay)stains.push(s);}
 for(const h of people)if(!scored.has(h.id)&&Math.abs(h.y-y)<2.6&&Math.hypot(h.x-x,h.z-z)<R)soilPerson(h,p);
 for(const c of cars)if(Math.abs((c.y||0)-y)<3.4&&carContact(c,x,(c.y||0)+1,z,carEdge(R)))soilCar(c,x,z,p);
 const t=tanks.find(t=>t.hp>0&&y<4&&tankContact(t,x,2.3,z,R));if(t){t.hp-=5;soil(t,t.splats,x,z,p,1.5,2.9);if(t.hp<=0)killTank(t,p);else award(5,'PANSARTRÄFF',p,0,[t.x,3.6,t.z]);}
}
// ---- The models: a slice of bread in its crumbs, a hot dog that somebody dropped, and a pizza in its box with one slice gone. A size and a half too big, so that they show from the air.
function foodMeshes(){
 const crust=rgb('#a8682f'),crumb=rgb('#d9bd84'),toast=rgb('#b9853f'),R=(a,b)=>hash(a,b,77);
 const side=[[-.27,-.3],[0,-.31],[.27,-.3],[.29,-.27],[.28,0],[.28,.12],[.34,.2],[.33,.31],[.24,.37],[.08,.385],[-.08,.385],[-.24,.37],[-.33,.31],[-.34,.2],[-.28,.12],[-.28,0],[-.29,-.27]].reverse(),slice=(y,k)=>side.map(([x,z])=>[x*k,y,z*k]); // (a square loaf with a bulging top)
 const bread=new Mesh();skinMesh(bread,[slice(.02,.96),slice(.04,1),slice(.1,1),slice(.125,.95)],()=>crust);skinMesh(bread,[slice(.126,.95),slice(.128,.8),slice(.13,.001)],j=>j?crumb:toast);
 for(let k=0;k<26;k++){const a=R(k,1)*tau,r=.34+.55*Math.sqrt(R(k,2)),q=.022+.05*R(k,3)**2;bread.ball(Math.cos(a)*r,q*.7,Math.sin(a)*r,q*1.3,q,q,R(k,4)<.3?toast:crumb,0,0,0,5,3);}
 const dog=new Mesh(),arc=(z,x,y,r,flat=1,n=10)=>Array.from({length:n},(_,i)=>{const a=-i*tau/n;return [x+Math.cos(a)*r*flat+.12*z*z,y+Math.sin(a)*r,z];});
 const roll=(x,y,r,L,col,ends,flat)=>{const z=[-1,-.96,-.85,-.6,-.2,.2,.6,.85,.96,1],w=[.01,.4,.78,.96,1,1,.96,.78,.4,.01];skinMesh(dog,z.map((q,i)=>arc(q*L,x,y,r*w[i],flat)),j=>j<2||j>7?ends:col);};
 roll(-.13,.12,.125,.42,rgb('#d99a4e'),rgb('#b87430'),.9);roll(.13,.12,.125,.42,rgb('#d99a4e'),rgb('#b87430'),.9);roll(0,.2,.095,.56,rgb('#b23d22'),rgb('#8e2c18'));
 for(let k=0;k<16;k++){const at=i=>{const z=-.42+.84*i/16;return [(i%2?.05:-.05)+.12*z*z,.293,z];};dog.beam(at(k),at(k+1),.017,rgb('#f4c21a'));}
 const pie=new Mesh(),card=rgb('#c49a66'),inside=rgb('#dcc198'),N=24;
 pie.box(-.56,0,-.56,.56,.02,.56,inside);for(const [a,b,c,d] of [[-.56,-.56,.56,-.53],[-.56,.53,.56,.56],[-.56,-.56,-.53,.56],[.53,-.56,.56,.56]])pie.box(a,0,b,c,.1,d,card);
 pie.quad([-.56,.1,-.56],[.56,.1,-.56],[.56,.92,-1],[-.56,.92,-1],inside);pie.quad([-.56,.09,-.575],[-.56,.91,-1.015],[.56,.91,-1.015],[.56,.09,-.575],card);
 const p=(i,r,y)=>[Math.cos(i*tau/N)*r,y,Math.sin(i*tau/N)*r];
 for(let i=3;i<N;i++){pie.tri([0,.06,0],p(i+1,.42,.06),p(i,.42,.06),rgb('#efb93f'));pie.quad(p(i,.42,.06),p(i+1,.42,.06),p(i+1,.45,.105),p(i,.45,.105),rgb('#d8a04c'));pie.quad(p(i,.45,.105),p(i+1,.45,.105),p(i+1,.5,.03),p(i,.5,.03),rgb('#a86a2c'));}
 for(let k=0;k<11;k++){const a=(3.6+k*1.9)*tau/N,r=k%2?.31:.17;pie.ball(Math.cos(a)*r,.062,Math.sin(a)*r,.062,.016,.062,rgb(k%4===3?'#4f7a34':'#b02a1e'),0,0,0,8,4);}
 for(let k=0;k<3;k++){const a=(k+.4)*tau/N;pie.beam([Math.cos(a)*.05,.05,Math.sin(a)*.05],[Math.cos(a+.1)*(.2+.09*k),.03,Math.sin(a+.1)*(.2+.09*k)],.009,rgb('#f3cf6a'));} // cheese that did not want to let go
 return {brod:bread.build(),korv:dog.build(),pizza:pie.build()};
}
