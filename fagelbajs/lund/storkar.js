'use strict';
// ---- The storks of Lund: a pair with a nest on the round tower of AF-borgen. One of them goes off now and then to sail round over Lundagård, and comes home again. They greet it, and anybody else who
// comes near, the way storks do: head thrown right back, and the bill clattering.
const lundStorks=(()=>{
 const NEST=[136.2,24.1,42.6],TOP=NEST[1]+.95,white=rgb('#efece3'),black=rgb('#16171a'),red=rgb('#c03a1a'),straw=['#7d6440','#5f4a2e','#95794c','#6e5534'].map(rgb),NECK=[.86,.2]; // (NECK: where the neck grows out of the body, how high and how far forward)
 // The nest: sticks laid round and round, a rim of finer ones, and straw in the middle.
 workshop.still(m=>{const [x,y,z]=NEST;m.as(CLOTH).tube(x,y,y+.6,z,.85,1.28,straw[1],0,0,0,14,false);m.tube(x,y+.5,y+.62,z,1.1,.2,straw[0],0,0,0,14,true);
  for(let k=0;k<130;k++){const R=n=>hash(k,n,911),a=R(1)*tau,h=.05+.72*R(2)**.8,r=.86+.5*(h/.75)+.06*R(3),l=.4+.5*R(4),t=a+Math.PI/2+(R(5)-.5)*.75,c=[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],d=[Math.cos(t)*l,(R(6)-.4)*.3,Math.sin(t)*l];m.beam([c[0]-d[0],c[1]-d[1],c[2]-d[2]],[c[0]+d[0],c[1]+d[1],c[2]+d[2]],.014+.016*R(7),straw[k%4]);}},{far:[230,170,110]});
 // One that stands: the body with its long red legs, and the head with neck and bill apart, so that it can be thrown back.
 const body=(()=>{const m=new Mesh();m.ball(0,.8,-.06,.17,.19,.4,white,0,0,0,10,7,-.1).ball(0,.9,.14,.12,.15,.17,white,0,0,0,8,6);for(const s of [-1,1]){m.ball(s*.12,.84,-.16,.07,.14,.36,white,0,0,0,7,5).ball(s*.07,.8,-.42,.07,.09,.24,black,0,0,0,7,5);m.beam([s*.06,.02,.04],[s*.07,.38,.01],.014,red).beam([s*.07,.38,.01],[s*.07,.68,.02],.016,red);m.beam([s*.06,.02,.0],[s*.06,.015,.16],.012,red);}m.tri([-.07,.74,-.5],[.07,.74,-.5],[0,.68,-.72],white);return workshop.moving(m);})();
 const head=(()=>{const m=new Mesh(),N=[[0,-.04,-.03],[0,.12,.03],[0,.26,.0],[0,.38,.02],[0,.46,.08]],r=[.085,.062,.05,.048,.05];for(let k=0;k<4;k++)m.ball((N[k][0]+N[k+1][0])/2,(N[k][1]+N[k+1][1])/2,(N[k][2]+N[k+1][2])/2,(r[k]+r[k+1])/2,.105,(r[k]+r[k+1])/2,white,0,0,0,7,5);m.ball(0,.47,.1,.056,.062,.085,white,0,0,0,8,6);
  for(const s of [-1,1]){m.ball(s*.045,.485,.135,.013,.013,.013,black,0,0,0,5,3);m.tri([s*.026,.485,.16],[0,.445,.52],[s*.026,.445,.16],red);}m.tri([-.026,.485,.16],[.026,.485,.16],[0,.445,.52],red);m.tri([.026,.445,.16],[-.026,.445,.16],[0,.445,.52],red);m.quad([-.03,.0,.08],[.03,0,.08],[.02,-.13,.11],[-.02,-.13,.11],white);return workshop.moving(m);})();
 const flying=(()=>{const make=Mesh.prototype.build;Mesh.prototype.build=function(){return this;};let m;try{m=flyingBird({len:.8,fat:.15,neck:.5,skull:.46,beak:.36,tail:.13,fan:.12,span:2.1,chord:.42,lift:.3,body:'#efece3',head:'#efece3',bill:'#c03a1a',wing:'#efece3',edge:'#1a1b1f',tip:'#141518'});}finally{Mesh.prototype.build=make;}for(const s of [-1,1])m.beam([-.32,-.05,s*.05],[-.98,-.03,s*.05],.017,red);return workshop.moving(m);})();
 const T=74,AWAY=[16,58]; // seconds from one outing to the next, and between when and when in them it is gone
 let startled=-99,clatterAt=0,home=false,said=-99;
 const mid=[70,48],path=q=>{const D=AWAY[1]-AWAY[0],e=ramp(q,0,6)*(1-ramp(q,D-7,D)),a=q*.34+2.2,r=34+9*Math.sin(q*.21);return [mix(NEST[0],mid[0]+Math.cos(a)*r,e),mix(TOP+.55,43+7*Math.sin(q*.17)+3*Math.sin(q*.4),ramp(e,0,.8)),mix(NEST[2]+.3,mid[1]-Math.sin(a)*r,e)];};
 const where=()=>{const t=wrap(elapsed+21,T);return {t,away:t>AWAY[0]&&t<AWAY[1],since:t-AWAY[1]};};
 // How far back the heads are thrown, 0 to 1. After it has come home, and for a while after they have been startled.
 const thrown1=(w,k)=>{const s=w.since-.6-k*.35,u=elapsed-startled-k*.25,f=v=>v>0&&v<3.4?ramp(v,0,.45)*(1-ramp(v,2.6,3.4)):0;return Math.max(f(s),f(u));};
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing||typeof probe!=='undefined'&&probe)return;const d=Math.hypot(bird.x-NEST[0],bird.y-TOP,bird.z-NEST[2]);if(d>150)return;const w=where();
   if(d<24&&elapsed-startled>9){startled=elapsed;if(d<16)lundBook.find('stunder','stork');}
   const now=Math.max(thrown1(w,0),w.away?0:thrown1(w,1));if(now>.5&&elapsed>clatterAt){clatterAt=elapsed+.072;const v=clamp(1.25-d/90,0,1);burst({type:'bandpass',from:1500+500*Math.random(),to:900,q:4.5,gain:.30*v,attack:.001,dur:.028});}};}
 {const old=reset;reset=()=>{old();startled=said=-99;clatterAt=0;};}
 {const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(!p||state!=='play'||racing||y<NEST[1]-.6||Math.hypot(x-NEST[0],z-NEST[2])>2.3||typeof probe!=='undefined'&&probe||elapsed-said<4)return;said=startled=elapsed;award(40,'STORKBOET',p,y,[NEST[0],TOP+1.6,NEST[2]]);bubble(NEST[0],TOP+2,NEST[2],'KLAPPER KLAPPER!');};}
 const see=[210,160,95];
 workshop.fill(()=>{
  if(Math.abs(camera.x-NEST[0])>280||Math.abs(camera.z-NEST[2])>280)return;const w=where(),near=Math.hypot(camera.x-NEST[0],camera.z-NEST[2])<see[gfx]&&inView(NEST[0],TOP+.6,NEST[2],2);
  if(near)for(let k=0;k<2;k++){if(k===0&&w.away)continue;const s=k?1:-1,back=thrown1(w,k),look=.5*Math.sin(elapsed*.31+k*2)+.35*Math.sin(elapsed*.83+k),yaw=(k?-2.2:.7)+.25*Math.sin(elapsed*.17+k*3),x=NEST[0]+s*.5*Math.cos(.7),z=NEST[2]-s*.5*Math.sin(.7),y=TOP-.33,rattle=back>.5?.05*Math.sin(elapsed*88+k):0,preen=back?0:.95*ramp(Math.sin(elapsed*.23+k*2.6),.8,.95);
   body.add(x,y,z,yaw,1.6,1.6,1.6,WHITE,0);head.add(x+Math.sin(yaw)*NECK[1]*1.6,y+NECK[0]*1.6,z+Math.cos(yaw)*NECK[1]*1.6,yaw+look*(1-back),1.6,1.6,1.6,WHITE,0,0,0,0,-1.75*back+rattle+preen*(.7+.12*Math.sin(elapsed*7)));}
  if(w.away){const q=w.t-AWAY[0],D=AWAY[1]-AWAY[0],hard=1-ramp(q,3,6)+ramp(q,D-3,D),beat=ramp(Math.sin(elapsed*.5),.35,.75)*.45;const p=path(q);if(Math.hypot(p[0]-camera.x,p[2]-camera.z)<see[gfx]*1.3&&inView(p[0],p[1],p[2],3))airborne(flying,path,q,1.6,Math.min(.75,.04+beat+.7*hard),elapsed*(7+4*hard));}
 });
 return {NEST,startle(){startled=elapsed;},where(){const w=where();return w.away?path(w.t-AWAY[0]):null;}};
})();
