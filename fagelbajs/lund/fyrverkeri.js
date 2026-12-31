'use strict';
// ---- Fireworks over the roofs. They go up when a place has got all its three missions done, when the whole of Lund has, and all through New Year's Eve and New Year's Day.
// Every rocket is a handful of numbers, and all that is seen of it is worked out from how long ago it was let off, so that the replay shows the same thing again.
const fireworks=(()=>{
 const sent=[],sparks=triBatch(2),SHOWS=[
  {n:64,r:17,life:1.7,fall:3.2,cols:['#ff2a1f','#ff9a5a']},{n:64,r:18,life:1.8,fall:3.2,cols:['#1f86ff','#a8dcff']},{n:56,r:16,life:1.7,fall:3.2,cols:['#ffc400','#1f7dff']}, // (the last one: blue and yellow)
  {n:46,r:15,life:3,fall:7.5,cols:['#ff9a1f','#ff6a10'],long:2.1,crackle:true},                 // a weeping willow of gold
  {n:40,r:17,life:1.6,fall:2.6,cols:['#1fd84a','#b4ff9a'],ring:true},{n:52,r:15,life:1.7,fall:3,cols:['#ff2aa0','#ff8ad0'],heart:true},
  {n:44,r:14,life:2.6,fall:12,cols:['#fbf8ee','#e9e2cc'],long:1.5,wet:true}],col=SHOWS.map(s=>s.cols.map(rgb));               // and one that looks like something a pigeon would send up
 let queue=[],serial=0,next=0;
 const ears=s=>clamp(1-Math.hypot(s.x-bird.x,s.z-bird.z)/420,.08,1),up=1.25;
 // Lets off n rockets, a little apart in time, from roofs and streets ahead of the bird and to its sides. (The camera looks down on the town: what is to be seen must not go much higher than the bird.)
 function volley(n,wait=0,gap=.42){for(let k=0;k<n;k++)queue.push(elapsed+wait+k*gap*(.6+.8*Math.random()));}
 function send(){
  const a=bird.angle+between(-.55,.55),d=between(62,125),x=clamp(bird.x+Math.sin(a)*d,LUND.area[0]+40,LUND.area[2]-40),z=clamp(bird.z+Math.cos(a)*d,LUND.area[1]+40,LUND.area[3]-40),h=houseAt(x,z),y0=h?Math.max(0,roofHigh(h,x,z)):0;
  const s={x,z,y0,y1:Math.max(y0+between(15,20),bird.y-between(3,13)),t:elapsed,kind:Math.floor(Math.random()*SHOWS.length),seed:++serial,yaw:Math.atan2(bird.x-x,bird.z-z),lean:between(-5,5),told:false};sent.push(s);if(sent.length>14)sent.shift();
  const v=ears(s);tone(420,1500,up*.95,'sine',.022*v);burst({type:'bandpass',from:900,to:2600,q:3,gain:.05*v,attack:.05,dur:up*.8});
 }
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||typeof probe!=='undefined'&&probe)return;
   if(queue.length&&elapsed>=Math.min(...queue)){queue.splice(queue.indexOf(Math.min(...queue)),1);send();}
   for(const s of sent)if(!s.told&&elapsed>s.t+up){s.told=true;const v=ears(s),late=Math.hypot(s.x-bird.x,s.y1-bird.y,s.z-bird.z)/340,q=SHOWS[s.kind];burst({from:620,to:45,gain:.75*v,attack:.003,dur:.8,delay:late});tone(110,38,.45,'sine',.12*v,late);
     if(q.crackle)for(let k=0;k<9;k++)burst({type:'highpass',from:3500,to:2500,gain:.07*v,attack:.001,dur:.03,delay:late+.9+k*.1+.05*Math.random()});}
   if(newYear&&elapsed>next){if(!next){next=elapsed+2.5;}else{if(!said){said=true;banner('Gott nytt år!','Lund skjuter. Duvor håller höjden.','fest',3.6);volley(7);}else volley(1+Math.floor(Math.random()*3));next=elapsed+between(13,26);}}};}
 let said=false;const day=new Date(),newYear=day.getMonth()===11&&day.getDate()===31||day.getMonth()===0&&day.getDate()===1;
 {const old=reset;reset=()=>{old();sent.length=0;queue=[];next=0;said=false;};}
 // ---- What is seen: every spark is a thin streak from where it was a moment ago to where it is, turned to the camera.
 const a=[0,0,0],b=[0,0,0];
 function streak(w,c,k){const ex=camera.x-b[0],ey=camera.y-b[1],ez=camera.z-b[2],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],sx=dy*ez-dz*ey,sy=dz*ex-dx*ez,sz=dx*ey-dy*ex,l=Math.hypot(sx,sy,sz)||1,e=w*Math.hypot(ex,ey,ez)/l,r=c[0]*k,g=c[1]*k,f=c[2]*k;
  sparks.vert(b[0]-sx*e,b[1]-sy*e,b[2]-sz*e,0,1,0,r,g,f);sparks.vert(b[0]+sx*e,b[1]+sy*e,b[2]+sz*e,0,1,0,r,g,f);sparks.vert(a[0],a[1],a[2],0,1,0,r*.8,g*.8,f*.8);}
 function place(s,q,k,t,to){ // where spark k is, t seconds after the bang
  const R=n=>hash(s.seed,k,n);let x,y,z;const c=Math.cos(s.yaw),n=Math.sin(s.yaw);
  if(q.heart){const u=k/q.n*tau,h=.062*16*Math.sin(u)**3,v=.062*(13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u));x=h*c;y=v+.1;z=-h*n;}
  else if(q.ring){const u=k/q.n*tau;x=Math.cos(u)*c;y=Math.sin(u)*.82;z=-Math.cos(u)*n+Math.sin(u)*.5;}
  else{y=1-2*(k+.5)/q.n;const r=Math.sqrt(1-y*y),u=k*2.39996+s.seed;x=r*Math.cos(u);z=r*Math.sin(u);}
  const go=.8*q.r*(q.ring||q.heart?1:.86+.2*R(1))*(1-Math.exp(-3.1*t))/(1-Math.exp(-3.1)),air=q.fall*(t-(1-Math.exp(-1.4*t))/1.4);
  to[0]=s.x+s.lean+x*go;to[1]=s.y1+y*go-air;to[2]=s.z+z*go;}
 workshop.fill(()=>{
  sparks.n=0;if(!sent.length)return;const less=gfx===2?2:1;
  for(const s of sent){const t=elapsed-s.t,q=SHOWS[s.kind];if(t<0||t>up+q.life||!inView(s.x,s.y1-6,s.z,34))continue;const cs=col[s.kind];
   if(t<up){const p=u=>{const e=1-(1-clamp(u/up,0,1))**1.8;return [s.x+s.lean*e+.35*Math.sin(u*34),mix(s.y0,s.y1,e),s.z];};for(let k=0;k<4;k++){const u=t-k*.05,v=p(u),w=p(u-.09);for(let e=0;e<3;e++){b[e]=v[e];a[e]=w[e];}streak(.0034-.0006*k,[1.6,1.15,.55],1.5-.3*k);}continue;}
   const f=t-up,share=f/q.life,back=.15*(q.long||1)*(1+1.4*share);
   if(f<.22){const k=1-f/.22,r=4+22*f,m=[s.x+s.lean,s.y1,s.z],n=14;for(let i=0;i<n;i++){const u=i/n*tau,v=(i+1)/n*tau,P=u=>[m[0]+(Math.cos(u)*camera.c)*r,m[1]+Math.sin(u)*r,m[2]-Math.cos(u)*camera.s*r];glow.smooth([m,P(u),P(v)],[[0,1,0],[0,1,0],[0,1,0]],[cs[0].map(c=>c*.22*k+.1*k),[0,0,0],[0,0,0]]);}}
   for(let k=0;k<q.n;k+=less){const own=hash(s.seed,k,2),end=.72+.28*own;if(share>end)continue;place(s,q,k,f,b);place(s,q,k,Math.max(0,f-back),a);const left=1-share/end,blink=q.crackle&&share>.45?(hash(s.seed+Math.floor(elapsed*17),k,3)<.5?.35:1.7):1;
    streak((q.wet?.0052:.0044)*(.55+.45*left)*less**.5,k%3?cs[0]:cs[1],(f<.1?1.5:.62+.4*left)*blink);}}
 });
 solidScene.push({draw(){if(!sparks.n)return;sparks.upload();sparks.draw();}});
 // ---- When they go up.
 {const old=jobDone;jobDone=()=>{const p=job&&job.p;old();if(p&&doneIn(p)===p.jobs.length)volley(doneAll()===allJobs?18:5,.8);};}
 return {volley,sent};
})();
