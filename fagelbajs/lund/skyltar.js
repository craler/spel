'use strict';
// ---- One sign at a time. So much can happen at once in Lund that the big signs would wipe each other out: here they wait for their turn instead. Danger goes before everything; a sign that has not yet
// been up long enough to be read comes back afterwards; and what nobody needs to hear again and again is said seldom.
const lundSigns=(()=>{
 const weight={hurt:3,alert:3,fest:2,way:2,stop:0},READ=1.5,STALE=9,put=banner;let line=[],up=null,lastStop=-99;
 banner=(title,sub='',kind='',time=2.2,icon='')=>{
  const w=title==='FINN!'?4:weight[kind]??1,now={title,sub,kind,time,icon,w,t:elapsed};if(state!=='play'){put(title,sub,kind,time,icon);up=now;return;}
  if(kind==='stop'){if(elapsed-lastStop<45&&elapsed>=lastStop||bannerOn)return;lastStop=elapsed;} // (the round sign with the pigeon says it too)
  if(bannerOn&&up&&up.title===title&&elapsed-up.t<up.time){put(title,sub,kind,time,icon);up=now;return;} // news about the same thing
  if(bannerOn&&up&&w<3&&(w<up.w||elapsed-up.t<READ)){line=line.filter(q=>q.title!==title);line.push(now);if(line.length>3){let k=0;line.forEach((q,n)=>{if(q.w<line[k].w)k=n;});line.splice(k,1);}return;}
  if(bannerOn&&up&&up.w>1&&up.w<3&&elapsed-up.t<READ*.7&&!up.again)line.unshift({...up,again:true,t:elapsed});
  put(title,sub,kind,time,icon);up=now;};
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(!line.length||state!=='play')return;line=line.filter(q=>elapsed-q.t<STALE);if(!line.length)return;
   if(bannerOn&&up&&elapsed-up.t>READ&&elapsed<bannerUntil-.15&&up.w<3)bannerUntil=elapsed+.15; // somebody waits: it has been read by now
   if(!bannerOn){const q=line.shift();put(q.title,q.sub,q.kind,Math.min(q.time,2.6),q.icon);up={...q,t:elapsed};}};}
 {const old=reset;reset=()=>{old();line=[];up=null;lastStop=-99;};}
 return {get line(){return line.map(q=>q.title);}};
})();
