'use strict';
// ---- The waiters: at each of the cafés one goes to and fro with a tray of cinnamon buns held high. High is where pigeons are: whoever sweeps by gets a bun, which fills the belly at once, and the
// waiter has something to say about it. A waiter who is hit drops the lot.
const lundFika=(()=>{
 const FULL=6,PACE=1.05,REST=3.4,HAND=[0,2.1,.1],bite=2.7,more=45; // (HAND: where the tray is held with both hands, to the right, up and ahead; more: how long until there are new buns)
 const cries=['MIN BULLE!','DEN VAR TILL BORD FYRA!','DET DÄR ÄR INTE SJÄLVBETJÄNING!','42 KRONOR!','OCH DRICKSEN DÅ?','INTE PÄRLSOCKRET!'];
 // Where there is room to walk near the tables: the longest straight way out of a good many that touches nothing. Found while the page loads.
 const ways=[];
 {const tables=[],folk=[];for(const c of lundLife.values()){tables.push(...c.tables);folk.push(...c.folk);}
  const room=(x,z)=>{for(const t of tables)if(Math.hypot(t[0]-x,t[1]-z)<1.75)return false;for(const f of folk)if(Math.hypot(f.x-x,f.z-z)<.95)return false;return workshop.free(x,z,.75);};
  for(const [X,Z] of [[-30,-251],[-310,245],[-323,-131],[-314,36],[161,-366]]){const l=tables.filter(t=>Math.hypot(t[0]-X,t[1]-Z)<75);if(l.length<2)continue;let best=null;
   for(let n=0;n<l.length*26;n++){const t=l[n%l.length],a=hash(n,l.length,921)*tau,r=1.9+1.3*hash(n,l.length,922),x=t[0]+Math.sin(a)*r,z=t[1]+Math.cos(a)*r;if(!room(x,z))continue;const d=hash(n,l.length,923)*Math.PI,s=Math.sin(d),c=Math.cos(d);let p=0,q=0;while(p<7&&room(x+s*(p+.5),z+c*(p+.5)))p+=.5;while(q<7&&room(x-s*(q+.5),z-c*(q+.5)))q+=.5;if(p+q<5)continue;
    const near=l.filter(o=>{const u=clamp((o[0]-x)*s+(o[1]-z)*c,-q,p);return Math.hypot(x+s*u-o[0],z+c*u-o[1])<3.4;}).length,score=near*3+p+q;if(!best||score>best.score)best={score,x:x-s*q,z:z-c*q,s,c,len:p+q,yaw:d};}
   if(best)ways.push({...best,id:'kypare'+ways.length,buns:FULL,empty:-99,hit:null,took:-99,next:0,crash:-99,c0:hash(ways.length,5,924)});}}
 const white=rgb('#ecebe6'),silver=rgb('#aab2b8'),bun=rgb('#b06a2c'),dark=rgb('#7a431a'),sugar=rgb('#f6efe2');
 const tray=(()=>{const m=new Mesh();m.as(SHINY).tube(0,0,.022,0,.25,.31,silver,0,0,0,16,false);m.tube(0,.006,.012,0,.25,.25,silver,0,0,0,16,true);m.as(CLOTH).quad([-.13,.016,.13],[.13,.016,.13],[.13,.016,-.13],[-.13,.016,-.13],white);return workshop.moving(m,{shadow:false});})();
 const roll=(()=>{const m=new Mesh();m.as(PLASTER);m.ball(0,.05,0,.13,.062,.13,bun,0,0,0,10,5);const P=k=>{const a=k*.62,r=.018+.0052*k;return [Math.cos(a)*r*1.15,.108-.0011*k*k*.24,Math.sin(a)*r*1.15];};for(let k=0;k<17;k++)m.beam(P(k),P(k+1),.0085,dark);for(let k=0;k<9;k++){const a=k*2.4,r=.02+.085*Math.sqrt(k/9);m.box(Math.cos(a)*r-.009,.1-r*r*3.2,Math.sin(a)*r-.009,Math.cos(a)*r+.009,.122-r*r*3.2,Math.sin(a)*r+.009,sugar);}return workshop.moving(m,{shadow:false});})();
 const SEAT=Array.from({length:FULL},(_,k)=>k?[.155*Math.cos(k*tau/5),.155*Math.sin(k*tau/5)]:[0,0]),taken=[],loose=[],o=[0,0,0];
 const fit=w=>({code:8+(Math.floor(w.c0*4)|3<<6|[0,1,6][Math.floor(w.c0*3)]<<10),c:white,prop:0});
 // Where he is at t: along, a stop and a turn on the spot, and back. o: x, z, the way he faces.
 function at(w,t){const go=w.len/PACE,u=wrap(t+w.c0*40,2*(go+REST)),back=u>=go+REST,v=back?u-go-REST:u,k=Math.min(1,v/go),soft=k+(Math.sin(k*tau)/-tau)*.18,d=soft*w.len,turn=v>go?clamp((v-go-.9)/1.5,0,1):0,e=turn*turn*(3-2*turn);
  o[0]=w.x+w.s*(back?w.len-d:d);o[1]=w.z+w.c*(back?w.len-d:d);o[2]=w.yaw+(back?Math.PI:0)+e*Math.PI;return o;}
 const hand=w=>{const [x,z,a]=w.hit||at(w,elapsed),s=Math.sin(a),c=Math.cos(a);return [x-c*HAND[0]+s*HAND[2],HAND[1],z+s*HAND[0]+c*HAND[2]];}; // (right hand: to the right of the way he faces)
 const near=w=>Math.abs(w.x-bird.x)<110&&Math.abs(w.z-bird.z)<110;
 {const old=gather;gather=(dt=0)=>{old(dt);for(const w of ways){if(!near(w))continue;const [x,z,yaw]=w.hit||at(w,elapsed);
   people.push({x,y:0,z,id:w.id,i:0,j:0,route:0,walk:0,yaw,running:false,c:'#ecebe6',phase:w.c0*9,fixed:!!w.hit,base:45,label:'KYPAREN',shout:'NOTAN, TACK!',fit:fit(w),armsUp:w.hit?0:1});}};}
 function rob(w){
  const p=hand(w);w.buns--;w.took=elapsed;taken.push({t:elapsed,at:p});if(taken.length>4)taken.shift();if(!w.buns)w.empty=elapsed;
  tank=1;emptyTank=false;refillWait=0;munch();rumble(.15,.4,90);run.buns=(run.buns||0)+1;feedLine('KANELBULLE');bubble(p[0],2.7,p[2],cries[(run.buns-1)%cries.length]);if(run.buns===5)lundBook.find('stunder','fika');
 }
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing||typeof probe!=='undefined'&&probe)return;
   for(const w of ways){if(Math.abs(w.x-bird.x)>40||Math.abs(w.z-bird.z)>40){if(!w.buns&&elapsed-w.empty>more&&!w.hit)w.buns=FULL;continue;}
    if(!w.hit&&scored.has(w.id)){w.hit=[...at(w,elapsed)];w.crash=elapsed;const p=hand(w);for(let k=0;k<w.buns;k++){const a=k*1.05+w.c0*6,v=1.2+1.4*hash(k,3,925);loose.push({t:elapsed,at:[p[0]+SEAT[k][0],p[1],p[2]+SEAT[k][1]],v:[Math.cos(a)*v,2.2+hash(k,4,925),Math.sin(a)*v]});}if(loose.length>12)loose.splice(0,loose.length-12);w.buns=0;
     const loud=clamp(1.2-Math.hypot(w.x-bird.x,w.z-bird.z)/60,.2,1);for(let k=0;k<6;k++){tone(1900-170*k,1500-150*k,.16,'triangle',.05*loud*(1-k*.13),.25+k*.085+.004*k*k);burst({type:'bandpass',from:3200,to:2100,q:5,gain:.16*loud,dur:.05,delay:.25+k*.085});}}
    if(!w.buns||w.hit||elapsed<w.took+.9||bird.snare>0)continue;const p=hand(w);if(Math.hypot(p[0]-bird.x,p[2]-bird.z)<bite&&bird.y>.8&&bird.y<p[1]+2.6)rob(w);}};}
 {const old=reset;reset=()=>{old();taken.length=loose.length=0;for(const w of ways){w.buns=FULL;w.hit=null;w.took=w.crash=w.empty=-99;}};}
 const far=[95,75,48];
 workshop.fill(()=>{
  for(const w of ways){if(Math.hypot(w.x-camera.x,w.z-camera.z)>far[gfx]||!inView(w.x+w.s*w.len/2,1.2,w.z+w.c*w.len/2,w.len/2+1.5))continue;const p=hand(w),a=(w.hit||at(w,elapsed))[2];
   if(w.hit){const t=Math.min(elapsed-w.crash,1.1),y=Math.max(.03,p[1]+1.6*t-4.9*t*t),q=p[0]+.9*t,r=p[2]+.5*t;tray.add(q,y,r,a+5*t,1.25,1.25,1.25,WHITE,0);continue;}
   const sway=.02*Math.sin(elapsed*6.1+w.c0*9);tray.add(p[0],p[1]+sway,p[2],a,1.25,1.25,1.25,WHITE,0);
   if(w.buns)for(let k=0;k<w.buns;k+=gfx>1?2:1){const s=Math.sin(a),c=Math.cos(a),[u,v]=SEAT[k];roll.add(p[0]+(u*c+v*s)*1.25,p[1]+sway+.02,p[2]+(v*c-u*s)*1.25,k*1.7,1.35,1.35,1.35,WHITE,0);}}
  for(const f of taken){const t=(elapsed-f.t)/.45;if(t<0||t>1)continue;const q=birdPoint([0,.2,.42]),k=1.35*(1-.75*t*t);roll.add(mix(f.at[0],q[0],t),mix(f.at[1],q[1],t)+.3*Math.sin(t*Math.PI),mix(f.at[2],q[2],t),t*9,k,k,k,WHITE,0);}
  for(const f of loose){const t=elapsed-f.t;if(t<0||t>22)continue;const fall=(f.v[1]+Math.sqrt(f.v[1]**2+19.6*f.at[1]))/9.8,e=Math.min(t,fall)+(t>fall?.9*(1-Math.exp(-(t-fall)*1.8)):0),s=1.35*clamp(22-t,0,1);roll.add(f.at[0]+f.v[0]*e,t<fall?f.at[1]+f.v[1]*t-4.9*t*t:.02+.12*Math.abs(Math.sin((t-fall)*9))*Math.exp(-(t-fall)*4),f.at[2]+f.v[2]*e,e*7,s,s,s,WHITE,0);}
 });
 return {ways,at,hand,rob};
})();
