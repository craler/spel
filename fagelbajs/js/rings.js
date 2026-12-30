'use strict';
// Ringbanan: a way to play of its own, chosen in the menu. One lap through a string of rings, against the clock and against a ghost: the bird's own best lap, a friend's, or that
// of the municipality's pigeon. Nothing chases the bird here, a knock costs time and no feathers, and nothing of it counts in the ordinary game.
// A lap is kept as the places the bird was at, four times a second. That is short enough to send to a friend as a link: no server has to know.
const course={r:4.7,near:27,fine:3,run:46, // how big a ring is (m); how far from its middle the bird may pass and still go on to the next one, and what it costs (s); how far before the first one it starts
 medals:[['guld',55],['silver',58],['brons',70]],
 rings:[ // x, y, z, and which way it faces in degrees where that is not simply from the one before to the one after. The first is both start and finish
  [0,16,84,0],[1,13,152,-3],[-46,3,189,-88],[-96,0,190,-90],[-146,0,190,-90],[-176,12,208,-20],[-160,28,240,60],[-108,44,247],[-52,50,252,90],[-6,27,252,90],[44,5.2,252,90],[96,5.6,253,90],
  [148,9,262,85],[196,17,240,140],[211,12,192,180],[211,7,128,180],[208,10,49,-140],[164,9,41,-90],[106,6,42,-90],[56,12,42,-88]]};
const ringSet=course.rings.map((p,k,l)=>{const a=l[(k+l.length-1)%l.length],b=l[(k+1)%l.length],up=.8*(b[1]-a[1]),flat=Math.hypot(b[0]-a[0],b[2]-a[2]),yaw=p[3]===undefined?Math.atan2(b[0]-a[0],b[2]-a[2]):p[3]*DEG,n=Math.hypot(flat,up);return {p:p.slice(0,3),d:[Math.sin(yaw)*flat/n,up/n,Math.cos(yaw)*flat/n]};});
const lapStep=.25; // seconds between the places that are kept
let racing=false,ringRun=null; // ringRun: {next, from: when the clock started or null, fine, path, splits, burst: rings just flown through, told: the last thing said, done}
function resetRace(){
 if(!racing){ringRun=null;return;}
 const {p,d}=ringSet[0],l=Math.hypot(d[0],d[2]),b=bird;b.angle=Math.atan2(d[0],d[2]);b.x=p[0]-d[0]/l*course.run;b.z=p[2]-d[2]/l*course.run;b.y=p[1];
 ringRun={next:0,from:null,fine:0,path:[],splits:[],missed:0,burst:[],told:null,done:0,ghost:rivalNow(),record:false};
}
const lapTime=()=>!ringRun||ringRun.from===null?0:(ringRun.done||elapsed)-ringRun.from+ringRun.fine;
// Called for every step of the flight, with where the bird was before it.
function updateRace(from,dt){
 const R=ringRun,b=bird,to=[b.x,b.y,b.z],on=t=>from.map((v,i)=>v+(to[i]-v)*t);
 for(let i=R.burst.length;i-->0;)if(elapsed-R.burst[i].at>.7)R.burst.splice(i,1);
 if(R.done){if(elapsed-R.done>1.2)lapPanel();return;}
 if(R.from!==null)while(R.path.length/3*lapStep<=elapsed-R.from)R.path.push(...on(clamp(1-(elapsed-R.from-R.path.length/3*lapStep)/dt,0,1)));
 const {p,d}=ringSet[R.next],side=q=>(q[0]-p[0])*d[0]+(q[1]-p[1])*d[1]+(q[2]-p[2])*d[2],a=side(from),c=side(to);if(a>=0||c<0)return;
 const t=a/(a-c),at=on(t),off=Math.hypot(at[0]-p[0],at[1]-p[1],at[2]-p[2]);if(off>course.near)return;
 passRing(off<course.r+.35,elapsed-dt*(1-t),at);
}
function passRing(ok,when,at){
 const R=ringRun,k=R.next,n=ringSet.length;if(ok)R.burst.push({k,at:elapsed});
 if(!k&&R.from===null){R.from=when;R.path.push(...at);R.next=1;ringTone(0,true);return;}
 if(!ok){R.fine+=course.fine;R.missed++;}
 const time=when-R.from+R.fine;R.splits[k||n]=time;R.next=(k+1)%n;
 const gap=R.ghost&&R.ghost.splits[k||n]!==undefined?time-R.ghost.splits[k||n]:null;R.told={at:elapsed,ok,gap};
 if(k){ringTone(k,ok);return;}
 R.done=when;endLap(time);
}
// ---- A lap that is kept: {name, ms, path, splits}. As text it is a string of bytes: the time, the name, and for every place how much the way bent since the one before.
const courseId=course.rings.flat().reduce((a,v)=>(a*31+Math.round(v)+4096)%65521,7);
function packLap(ms,name,path){
 const out=[1,courseId>>8,courseId&255],num=v=>{for(;v>127;v=Math.floor(v/128))out.push(v%128+128);out.push(v);},signed=v=>num(v<0?-2*v-1:2*v),letters=[...new TextEncoder().encode(name)].slice(0,40);
 num(ms);num(path.length/3);num(letters.length);out.push(...letters);
 const a=[0,0,0],v=[0,0,0];path.forEach((q,i)=>{const c=i%3,now=Math.round(q*4),go=now-a[c];signed(go-v[c]);v[c]=i<3?0:go;a[c]=now;});
 out.push(out.reduce((s,q)=>(s*7+q)%251,3));return btoa(String.fromCharCode(...out)).replace(/\+/g,'-').replace(/[/]/g,'_').replace(/=+$/,'');
}
// Gives null for anything that is not a lap of this very course: it may come from anybody.
function unpackLap(code){
 try{
  if(typeof code!=='string'||code.length>9000||!/^[\w-]+$/.test(code))return null;
  const s=atob(code.replace(/-/g,'+').replace(/_/g,'/')),q=Array.from(s,c=>c.charCodeAt(0));let i=3;
  if(q[0]!==1||q[1]*256+q[2]!==courseId||q.pop()!==q.reduce((s,v)=>(s*7+v)%251,3))return null;
  const num=()=>{let v=0,k=1;for(;;){const b=q[i++];if(b===undefined||k>1e10)throw 0;v+=(b&127)*k;if(b<128)return v;k*=128;}},signed=()=>{const v=num();return v%2?-(v+1)/2:v/2;};
  const ms=num(),n=num(),letters=num();if(ms<8000||ms>6e5||n<30||n>2400||letters>40)return null;
  const name=new TextDecoder().decode(new Uint8Array(q.slice(i,i+letters))).replace(/[^\p{L}\p{N} .!?_-]/gu,'').trim().slice(0,12);i+=letters;
  const path=[],a=[0,0,0],v=[0,0,0];for(let k=0;k<3*n;k++){const c=k%3,go=signed()+v[c];v[c]=k<3?0:go;a[c]+=go;path.push(a[c]/4);}
  if(i!==q.length)return null;
  for(let k=0;k<n;k++){if(Math.abs(path[3*k])>2e3||Math.abs(path[3*k+2])>2e3||path[3*k+1]<-4||path[3*k+1]>95)return null;if(k&&Math.hypot(path[3*k]-path[3*k-3],path[3*k+1]-path[3*k-2],path[3*k+2]-path[3*k-1])>28)return null;}
  const lap={code,name,ms,path,splits:[]};return splitLap(lap)?lap:null;
 }catch{return null;}
}
// Where a kept lap was after t seconds: a smooth curve through its places. Written into out.
function lapAt(lap,t,out){
 const P=lap.path,n=P.length/3,f=clamp(t/lapStep,0,n-1.001),i=Math.floor(f),u=f-i,g=(k,c)=>P[3*clamp(k,0,n-1)+c];
 for(let c=0;c<3;c++){const a=g(i-1,c),b=g(i,c),d=g(i+1,c),e=g(i+2,c);out[c]=b+.5*u*(d-a+u*(2*a-5*b+4*d-e+u*(3*(b-d)+e-a)));}
 return out;
}
// When it passed each ring, with what it had to pay. false if it left one out, or if the time it claims is not the one it took.
function splitLap(lap){
 const n=ringSet.length,a=[0,0,0],b=[0,0,0],end=(lap.path.length/3-1)*lapStep;let k=1,fine=0,from=lapAt(lap,0,a).slice(),T=0;
 for(let t=.02;t<=end+.001&&k<=n;t+=.02){
  lapAt(lap,t,b);const {p,d}=ringSet[k%n],x=(from[0]-p[0])*d[0]+(from[1]-p[1])*d[1]+(from[2]-p[2])*d[2],y=(b[0]-p[0])*d[0]+(b[1]-p[1])*d[1]+(b[2]-p[2])*d[2];
  if(x<0&&y>=0){const u=x/(x-y),off=Math.hypot(...p.map((v,c)=>mix(from[c],b[c],u)-v));if(off<=course.near+.5){if(off>course.r+.35)fine+=course.fine;T=t-.02*(1-u);lap.splits[k++]=T+fine;}}
  for(let c=0;c<3;c++)from[c]=b[c];
 }
 if(k<=n)return false;
 const owes=lap.ms/1000-T,times=Math.round(owes/course.fine);if(times<0||Math.abs(owes-times*course.fine)>.35)return false;
 lap.splits[n]=lap.ms/1000;return true;
}
// ---- Who to fly against. What is kept on this device: the best lap of its own, the last one a friend sent, and which of them is wanted.
const houseLap='Ac1zkLID4QEAAIABoAUAACIBAAADAAECAQICAgAEAQAEAgAAAQAAAAIAAgEAAQIDAQEAAgIFAQABAgAFAQEDAQEFAgMBAQABAAEBAAADAQEAAgABAQEBAgABAAEBAQEABAEDAQMAAgEAAAcAAgEAAQEAAgEAAAAAAAAAAAIAAgIAAQAAAAEAAAAAAgACAAABAgIEAgQAAAICAgIEAAICAgICAAACAAICBAICAQQGBAAEAQYGAAAGAgIGAQAEAAAEAAECAAAAAAEEAAACAAMCAAECAAMEAAEAAQMAAAACAgMAAQAAAAACAQEBAgAAAQACAgAAAQAAAQABAgIECgEBAgICAwACCwABAwECAgIBAQAAAAEAAAIAAAEAAAAAAwAAAAAAAwAEAwAAAQACAwECAwACAQEEAQIEAAECAQIEAAECAQICAgIEAAEABgACBgACBgAABAAAAgABBAABAAICAgADAAYAAAIDAAQBAgQAAgEBAQMAAgUDAgkDAQcDAgMBAQEDAAAAAAEBAAIBAQMBAAADAQEDAQEFAAMBAQABAAEDAQEAAgABAQAAAAEBAAAAAAAAAAEBAAAAAAEBAAAAAAAAAAABAAABAAEAAAACAgABAAAAAAECAAIBAAACAgAAAAACAgAAAQIAAgEBAQICAgIAAAEBAQIAAgAAAAIBAAABAAAAAAADAQIBAgIFAQIFAAIFAAgFAAgBAAgAAAQCAQIBAgACAQABAgECAQEBAAAAAAIAAAAAAAAAAQAAAgIBAAECAAIBAAAAAgACAQEBAgACAgAAAAAAAAMCAAAAAgAAAAAAAAICAAABAAIAAAIAAAQCAAIAAAQAAQACAgIAAQIAAgEAAQQAAAEAAAICAAIAAAAAAAACAAIAAAICAAAAAQIEAgIEAQIBAAAAAgG0';
let ringBook={own:null,friend:null,house:null,against:'own'};
function readRings(){const s=save.json('ringar',{});ringBook={own:unpackLap(s.own),friend:unpackLap(s.friend),house:unpackLap(houseLap),against:s.against||'own'};}
function keepRings(){save.put('ringar',{own:ringBook.own?.code||'',friend:ringBook.friend?.code||'',against:ringBook.against});}
const rivals=()=>['own','friend','house'].filter(k=>ringBook[k]),rivalNow=()=>ringBook.against==='none'?null:ringBook[ringBook.against]||ringBook.own||ringBook.house;
const rivalName=lap=>lap===ringBook.own?'Ditt bästa':lap===ringBook.house?'Kommunduvan':lap.name||'En kompis';
const lapText=s=>(s<60?'':Math.floor(s/60)+':')+(s%60).toFixed(2).padStart(s<60?1:5,'0').replace('.',','),gapText=s=>(s<0?'−':'+')+Math.abs(s).toFixed(2).replace('.',',');
const medalOf=s=>course.medals.find(m=>s<=m[1])?.[0]||'';
function endLap(time){
 const R=ringRun,ms=Math.round(time*1000),P=R.path,n=P.length;while(P.length/3*lapStep<=R.done-R.from+2*lapStep){const k=P.length;for(let c=0;c<3;c++)P.push(2*P[k-3+c]-P[k-6+c]);} // (a step or two past the finish)
 const lap=unpackLap(packLap(ms,save.text('name'),P)),was=ringBook.own;R.was=was?was.ms/1000:0;R.time=time;R.record=!was||ms<was.ms;
 if(R.record&&lap){ringBook.own=lap;keepRings();}
 fanfare(R.record);banner(lapText(time),R.record?was?'Nytt rekord! '+gapText(time-R.was):'Första varvet i mål':gapText(time-R.was)+' till ditt bästa','way',3);
}
// Back to the start at once: after a crash, or because the player asked for it. And out of here altogether.
function startRace(){racing=true;if(state==='play'||state==='pause')state='end';start();}
const againRing=startRace;
function leaveRing(){racing=false;state='menu';document.body.classList.remove('bana','replay','paus');reset();homeMenu();}
// ---- What is said about it: at the pause, in goal, and on its page in the menu. A click on something with data-ring comes to ringPress().
const ringButton=(what,name,kind='')=>'<button class="skylt lyse '+kind+'" data-ring="'+what+'">'+name+'</button>',medalName={guld:'Guld',silver:'Silver',brons:'Brons'};
const medalDot=m=>'<i class="medalj '+(m||'ingen')+'"></i>',ringRow=(name,value,on='')=>'<li class="'+on+'"><span>'+name+'</span><b class="tn">'+value+'</b></li>';
const ringBoard=(head,note,rows,buttons,kind='')=>'<div class="hallplats bana-tavla '+kind+'"><h2 class="skylt lyse tavelhuvud">'+head+'<small>'+note+'</small></h2><div class="skylt vit lyse tavla"><ul class="tider">'+rows+'</ul><p class="knappar">'+buttons+'</p></div></div>';
const medalRows=s=>course.medals.map(([m,t])=>ringRow(medalDot(m)+medalName[m],lapText(t),s&&s<=t?'fick':'')).join('');
function lapPause(){
 const R=ringRun,own=ringBook.own;
 panel('Ringbanan',ringBoard('Paus','Klockan står också',ringRow('Varvet hittills',lapText(lapTime()))+(own?ringRow('Ditt bästa',lapText(own.ms/1000)):'')+(R.ghost?ringRow('Spökduvan: '+rivalName(R.ghost),lapText(R.ghost.ms/1000)):''),ringButton('again','Börja om'+(touchMode||padOn?'':' (R)'))+ringButton('menu','Till menyn')),'Fortsätt flyga');
}
function lapPanel(){
 const R=ringRun,m=medalOf(R.time),next=course.medals.filter(q=>R.time>q[1]).at(-1),rival=R.ghost&&R.ghost!==ringBook.own&&Math.abs(R.ghost.ms-1000*R.was)>1?R.ghost:null;
 state='pause';keys.clear();pausedDrawn=false;document.body.classList.remove('replay');R.shown=true;
 panel('Ringbanan',ringBoard(lapText(R.time),R.record?R.was?'Nytt rekord!':'Första varvet i mål':'Ditt bästa: '+lapText(R.was),
  ringRow(medalDot(m)+(m?medalName[m]:'Ingen medalj än'),next?medalName[next[0]]+' under '+lapText(next[1]):'Bättre blir det inte')+
  (R.was?ringRow('Mot ditt bästa',gapText(R.time-R.was)):'')+(rival?ringRow('Mot '+rivalName(rival),gapText(R.time-rival.ms/1000)):'')+(R.missed?ringRow('Missade ringar: '+R.missed,'+'+R.missed*course.fine+' s'):''),
  ringButton('share','Utmana en kompis','gron')+ringButton('menu','Till menyn'),'mal'),'Ett varv till');
 if(sound)setTimeout(()=>{if(state==='pause'&&sound)sound.suspend().catch(()=>{});},700);
}
function ringPage(){
 const {own,friend,house}=ringBook,who=rivalNow(),n=ringSet.length;
 return ['Ringbanan',friend&&ringBook.fresh?(friend.name||'En kompis')+' utmanar dig!':'Ett varv, '+n+' ringar',
  '<p class="cause">Flyg genom ringarna så fort du kan. En missad ring kostar '+course.fine+' sekunder. Ingen jagar dig, och en krock startar bara om varvet.</p>'+
  '<button class="pil" data-ring="go">Flyg ett varv</button>'+
  '<ul class="tider">'+ringRow('Ditt bästa'+(own?medalDot(medalOf(own.ms/1000)):''),own?lapText(own.ms/1000):'–')+(friend?ringRow(rivalName(friend),lapText(friend.ms/1000)):'')+medalRows(own&&own.ms/1000)+'</ul>'+
  '<div class="setting"><span>Spökduva</span><button class="skylt val" data-ring="rival">'+(who?rivalName(who)+' '+lapText(who.ms/1000):'Ingen')+'</button></div>'+
  (own?'<p class="knappar">'+ringButton('share','Utmana en kompis','gron')+'</p>':'')];
}
const lapLink=lap=>location.href.split('#')[0]+'#varv='+lap.code;
async function shareLap(button){
 const lap=ringBook.own;if(!lap)return;const name=save.text('name').slice(0,12),made=unpackLap(packLap(lap.ms,name,lap.path))||lap,url=lapLink(made),text='Jag flög ringbanan i Duv-Diarré på '+lapText(lap.ms/1000)+'. Slå min spökduva!'; // (with the name as it is now)
 if(touchMode&&navigator.share)try{await navigator.share({title:'Duv-Diarré',text,url});return;}catch(e){if(e&&e.name==='AbortError')return;}
 try{await navigator.clipboard.writeText(text+' '+url);button.textContent='Länken är kopierad';}
 catch{const box=document.createElement('input');box.readOnly=true;box.value=url;box.className='lank';button.replaceWith(box);box.focus();box.select();}
}
function ringPress(what,button){
 if(what==='go'||what==='again')startRace();
 else if(what==='menu')leaveRing();
 else if(what==='share')shareLap(button);
 else if(what==='rival'){const all=[...rivals(),'none'],now=ringBook.against==='none'?'none':rivals().find(k=>ringBook[k]===rivalNow());ringBook.against=all[(all.indexOf(now)+1)%all.length];keepRings();openView('ring');}
}
// A lap that came with the address: it is kept, chosen, and shown. The address is made ordinary again.
function lapFromLink(){
 const code=(String(location.hash||'').match(/^#varv=([\w-]+)$/)||[])[1];if(!code)return false;
 try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
 const lap=unpackLap(code);if(!lap)return false;if(!ringBook.own||ringBook.own.code!==code){ringBook.friend=lap;ringBook.against='friend';ringBook.fresh=true;keepRings();}return true;
}
// ---- What is seen of it. The next ring is yellow and red, the ones after that white; the ghost is a pale pigeon that glows round its edges.
// Everything here is drawn by one small program. uHow: what it is (0 a ring, 1 the film in it, 2 the ghost), how much shows, how it beats, how shut its wings are.
const ghostVS=()=>`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec2 aAt;
uniform mat4 uVP,uM;uniform vec4 uHow,uSize;uniform vec3 uTint,uOther;out vec3 vA,vB,vN,vE;out vec3 vP;
${LIGHT}
void main(){
 vec3 p=aPos,n=aNor;
 if(uHow.x<.5){vec3 z=vec3(0.,0.,1.);n=aPos*aNor.x+z*aNor.y;p=aPos*uSize.x+n*uSize.y;}
 else if(uHow.x<1.5)p*=uSize.x;
 else if(aAt.x!=0.){ // a wing: it turns about the shoulder and bends a little at the wrist, and folds back along the body
  float s=sign(aAt.x),l=abs(aAt.x),a=uHow.z*(.55+.6*l),r=(p.x*s-.06)*(1.-.72*uHow.w);p=vec3(s*(.06+r*cos(a)),p.y+r*sin(a),p.z-uHow.w*l*.34);n=normalize(vec3(-s*sin(a),cos(a),0.));
 }
 vec4 w=uM*vec4(p,1.);vec3 N=normalize(mat3(uM)*n),lit=uSkyCol*(.75+.25*N.y)+uSunCol*(.25+.75*max(dot(N,uSun),0.));
 float own=uSize.z;vA=tone(fogged(uTint*mix(lit,vec3(1.9),own),w.xyz));vB=tone(fogged(uOther*mix(lit,vec3(1.9),own),w.xyz));vN=N;vE=uEye-w.xyz;vP=vec3(aAt,uHow.x<.5?0.:1.);if(uHow.x>.5&&uHow.x<1.5)vP=vec3(aPos.xy,1.);
 gl_Position=uVP*w;
}`;
const GHOST_FS=`#version 300 es
precision mediump float;
uniform highp vec4 uHow,uSize;in vec3 vA,vB,vN,vE,vP;out vec4 o;
void main(){
 if(uHow.x<.5){float s=abs(fract(vP.x*uSize.w)-.5)*2.,w=max(fwidth(vP.x*uSize.w)*2.,.02);o=vec4(mix(vA,vB,smoothstep(.5-w,.5+w,s)),1.)*uHow.y;}
 else if(uHow.x<1.5){float r=length(vP.xy),a=atan(vP.y,vP.x),k=smoothstep(.55,1.,r)*.55+.16*smoothstep(.55,1.,sin(a*3.+r*9.-uHow.z*3.))*smoothstep(.1,.5,r);o=vec4(vA,1.)*(k*uHow.y);}
 else{float rim=1.-abs(dot(normalize(vN),normalize(vE)));o=vec4(mix(vA,vB,rim*rim),1.)*(uHow.y*(.42+.58*rim));}
}`;
const ringColours={next:['#ffc400','#d3202b'],later:['#ffffff','#2f6fd0'],goal:['#ffffff','#15161a']};
const ringArt=(()=>{
 const progs=[],P=[0,0,0],A=[0,0,0],B=[0,0,0],M4=new Float32Array(16),pose={on:false,x:0,y:0,z:0,far:0,alpha:0};let vao=null,parts=null;
 const warm=k=>progs[k]||(progs[k]=program(ghostVS(),GHOST_FS,k));
 function make(){
  const d=[],v=(p,n,a=0,b=0)=>d.push(...p,...n,a,b);parts={};const from=()=>d.length/8,close=(name,at)=>parts[name]=[at,from()-at];
  let at=0;const N=60,T=8,rim=(i,j)=>{const a=i/N*tau,b=j/T*tau;v([Math.cos(a),Math.sin(a),0],[Math.cos(b),Math.sin(b),0],i/N,0);};
  for(let i=0;i<N;i++)for(let j=0;j<T;j++){rim(i,j);rim(i+1,j);rim(i+1,j+1);rim(i,j);rim(i+1,j+1);rim(i,j+1);}close('hoop',at);
  at=from();for(let i=0;i<40;i++){const q=k=>[Math.cos(k/40*tau),Math.sin(k/40*tau),0];v([0,0,0],[0,0,1]);v(q(i),[0,0,1]);v(q(i+1),[0,0,1]);}close('film',at);
  // The ghost: a body turned on a lathe, tail and wings.
  at=from();const L=[[-.4,.02,.03],[-.27,.075,.05],[-.1,.125,.1],[.06,.135,.115],[.19,.1,.1],[.27,.066,.075],[.325,.075,.078],[.38,.055,.06],[.42,.018,.02],[.475,.003,.004]],Y=[.01,.01,0,0,.02,.055,.085,.085,.075,.06],R=10;
  const ring=(i,j)=>{const a=j/R*tau,[z,x,y]=L[i],o=L[Math.max(0,i-1)],e=L[Math.min(L.length-1,i+1)],s=-(e[1]-o[1])/(e[0]-o[0]),n=[Math.cos(a),Math.sin(a),s],l=Math.hypot(...n);v([Math.cos(a)*x,Y[i]+Math.sin(a)*y,z],n.map(q=>q/l));};
  for(let i=0;i<L.length-1;i++)for(let j=0;j<R;j++){ring(i,j);ring(i+1,j);ring(i+1,j+1);ring(i,j);ring(i+1,j+1);ring(i,j+1);}
  const up=[0,1,0],flat=(a,b,c)=>{for(const [q,s] of [a,b,c])v(q,up,s);};
  for(let i=0;i<4;i++){const f=k=>[(k-2)*.075,.012,-.6+.03*Math.abs(k-2)];flat([[(i-2)*.02,.012,-.34],0],[f(i),0],[f(i+1),0]);}
  const W=[[.05,.13,-.13],[.24,.17,-.16],[.44,.15,-.2],[.62,.05,-.22],[.76,-.12,-.25]]; // how far out, where it begins, where it ends
  for(const s of [-1,1])for(let i=0;i<4;i++){const q=(k,e)=>[[s*W[k][0],.05,W[k][e]],s*(k+.25)/4.25];flat(q(i,1),q(i+1,1),q(i+1,2));flat(q(i,1),q(i+1,2),q(i,2));}close('bird',at);
  vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);attribs([[0,3,0],[1,3,3],[2,2,6]],8,0);gl.bindVertexArray(null);
 }
 function stand({p,d}){ // the way a ring stands, as a matrix
  const h=Math.hypot(d[0],d[2])||1;M4.set([d[2]/h,0,-d[0]/h,0,-d[0]*d[1]/h,h,-d[2]*d[1]/h,0,d[0],d[1],d[2],0,p[0],p[1],p[2],1]);
 }
 // Where the ghost is and how it holds itself: all of it follows from the way it flew. Before the clock has started it flies beside the bird up to the first ring.
 function place(){
  const R=ringRun,lap=R&&R.ghost;pose.on=false;if(!lap||R.shown)return;
  const {p,d}=ringSet[0],b=bird,t=R.from===null?((b.x-p[0])*d[0]+(b.z-p[2])*d[2])/Math.max(b.speed,8):elapsed-R.from,end=(lap.path.length/3-3)*lapStep;if(t>end+1)return;
  lapAt(lap,Math.max(t,0),P);lapAt(lap,Math.max(t,0)+.16,A);lapAt(lap,Math.max(Math.max(t,0)-.16,0),B);const w=t<.16?.16+Math.max(t,0):.32,V=A.map((v,i)=>(v-B[i])/w),flat=Math.hypot(V[0],V[2])||1,v=Math.hypot(...V)||1;
  if(t<0)for(let i=0;i<3;i++)P[i]+=V[i]*t;
  const c=V[2]/flat,s=V[0]/flat,side=t<.2?0:((A[0]-2*P[0]+B[0])*c-(A[2]-2*P[2]+B[2])*s)/.0256,rise=t<.2?0:(A[1]-2*P[1]+B[1])/.0256;pose.lean=mix(pose.lean||0,clamp(Math.atan(side/16),-1.25,1.25),.12);
  const near=Math.hypot(P[0]-b.x,P[1]-b.y,P[2]-b.z),eye=Math.hypot(P[0]-camera.x,P[1]-camera.y,P[2]-camera.z);
  Object.assign(pose,{on:true,x:P[0],y:P[1],z:P[2],c,s,sp:V[1]/v,cp:flat/v,far:near,eye,alpha:(.35+.5*ramp(near,1.5,9))*ramp(eye,1.2,4)*(1-ramp(t,end,end+1)),shut:ramp(-V[1]/v,.35,.7)*ramp(v,24,36),work:clamp(.45+rise/14+V[1]/9,.12,1),t});
 }
 return {warm,pose,
  fill(){ // the ghost's wake is a ribbon among the other thin things
   pose.on=false;if(!racing||!ringRun)return;place();if(!pose.on||!ringRun.from)return;
   const lap=ringRun.ghost,n=gfx<2?12:7,wide=.07+.0012*pose.eye,Q=[0,0,0],W=[0,0,0];lapAt(lap,Math.max(0,pose.t),Q);
   for(let i=0;i<n;i++){const t=pose.t-(i+1)*.9/n;if(t<0)break;lapAt(lap,t,W);const a=pose.alpha*.5*(1-i/n),e=pose.alpha*.5*(1-(i+1)/n),x=-pose.c*wide,z=pose.s*wide;
    for(const [q,k,f] of [[Q,1,a],[Q,-1,a],[W,-1,e],[Q,1,a],[W,-1,e],[W,1,e]])veil.vert(q[0]+x*k,q[1]+.02,q[2]+z*k,0,1,0,.75,.9,1,f);Q[0]=W[0];Q[1]=W[1];Q[2]=W[2];}
  },
  draw(trial){
   if(!trial&&(!racing||!ringRun||ringRun.shown))return;if(!vao)make();const p=warm(gfx),u=p.u,R=ringRun,px=1/(scale*density),n=ringSet.length;lightUniforms(p);gl.bindVertexArray(vao);
   const paint=(name,how,size,[a,b])=>{gl.uniformMatrix4fv(u.uM,false,M4);gl.uniform4f(u.uHow,...how);gl.uniform4f(u.uSize,...size);gl.uniform3fv(u.uTint,rgb(a));gl.uniform3fv(u.uOther,rgb(b));gl.drawArrays(gl.TRIANGLES,...parts[name]);};
   if(trial){M4.set([1,0,0,0,0,1,0,0,0,0,1,0,...trial,1]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);paint('bird',[2,.5,0,0],[1,1,.5,1],ringColours.later);gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(progMesh.p);return;}
   const seen=k=>{const [x,y,z]=ringSet[k].p;return inView(x,y,z,course.r+1)?Math.hypot(x-camera.x,y-camera.y,z-camera.z):0;},kind=(k,first)=>!k?ringColours.goal:first?ringColours.next:ringColours.later;
   if(!R.done){
    gl.depthMask(true);
    for(let i=0;i<(gfx<2?5:4);i++){const k=(R.next+i)%n;if(i&&k===1&&R.from!==null)break;const far=seen(k);if(!far)continue;stand(ringSet[k]);
     const beat=i?0:.5+.5*Math.sin(elapsed*5);paint('hoop',[0,1,0,0],[course.r+.12,Math.max(i?.13:.2+.03*beat,far*px*(i?1.1:1.9)),i?.12:.3+.16*beat,i&&k?6:9],kind(k,!i));}
    gl.depthMask(false);
   }
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   if(!R.done){const far=seen(R.next);if(far){stand(ringSet[R.next]);paint('film',[1,ramp(far,3,14),elapsed,0],[course.r,0,1,0],['#ffe27a','#ffffff']);}}
   for(const q of R.burst){const t=clamp((elapsed-q.at)/.7,0,1);if(!seen(q.k))continue;stand(ringSet[q.k]);paint('hoop',[0,(1-t)**2,0,0],[course.r*(1+1.1*Math.sqrt(t)),.2*(1-.6*t),1,9],kind(q.k,true));}
   if(pose.on&&inView(pose.x,pose.y,pose.z,3)){
    const {c,s,sp,cp,lean}=pose,k=1.35+Math.max(0,pose.eye-25)*.016,cb=Math.cos(lean),sb=Math.sin(lean),F=[s*cp,sp,c*cp],R0=[c,0,-s],U0=[-s*sp,cp,-c*sp],r=R0.map((v,i)=>k*(v*cb-U0[i]*sb)),w=U0.map((v,i)=>k*(v*cb+R0[i]*sb));
    M4.set([...r,0,...w,0,F[0]*k,F[1]*k,F[2]*k,0,pose.x,pose.y,pose.z,1]);paint('bird',[2,pose.alpha,(1-pose.shut)*(.16+Math.sin(elapsed*19)*.75*pose.work),pose.shut],[1,1,.55,1],['#9fd0ff','#ffffff']);
   }
   gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(progMesh.p);
  }};
})();
// On top of the picture: the name over the ghost, and where the next ring is when it is not in the picture.
function drawRaceSigns(){
 const R=ringRun,g=ringArt.pose,u=Math.max(1,ui.u);if(!R||R.done||state!=='play')return;
 if(g.on&&g.eye<90&&g.far>2.5){const m=point([g.x,g.y+.9+.012*g.eye,g.z]);if(m){const sp=plate(rivalName(R.ghost),Math.round(12*u),'vit');ctx.globalAlpha=.85*(1-ramp(g.eye,60,90));ctx.drawImage(sp.c,m[0]-sp.cw/2,m[1]-sp.ch,sp.cw,sp.ch);ctx.globalAlpha=1;}}
 const [x,y,z]=ringSet[R.next].p,v=cameraPoint([x,y,z]),s=v[2]>.6&&screen(v),big=s?.55*course.r*scale/v[2]:0;if(s&&s[0]>-big&&s[0]<width+big&&s[1]>-big&&s[1]<height+big)return; // (a part of it is seen)
 const a=Math.atan2(-v[1],v[0]*(v[2]<0?2:1)),k=u*(1+.08*Math.sin(elapsed*8)),X=width/2+Math.cos(a)*width*.36,Y=height*.46+Math.sin(a)*height*.3;
 ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.scale(k,k);ctx.beginPath();for(const [i,[p,q]] of [[-20,-9],[2,-9],[2,-21],[27,0],[2,21],[2,9],[-20,9]].entries())i?ctx.lineTo(p,q):ctx.moveTo(p,q);ctx.closePath();
 ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle=signCol.rod;ctx.stroke();ctx.lineWidth=1;ctx.fillStyle=signCol.gul;ctx.fill();ctx.restore();
}
// The signs in the corner: the clock and which ring is next, and for a moment after each ring how far ahead or behind the ghost it was.
function raceHud(playing){
 const R=ringRun;if(!R)return;const t=lapTime(),n=ringSet.length;hud('points',(t<60?t.toFixed(1):lapText(Math.floor(t*10)/10).slice(0,-1)).replace('.',','));hud('lap-n','Ring '+(R.from===null?0:R.next||n)+'/'+n);
 const told=playing&&R.told&&elapsed-R.told.at<2.2&&!R.done?R.told:null;
 extra('chip',told&&!told.ok?'Missad ring +'+course.fine+' s':'');extra('combo',told&&told.gap!==null?(told.gap<0?'<b class="fore">'+lapText(-told.gap)+'</b> före':'<b class="efter">'+lapText(told.gap)+'</b> efter')+' spöket':'');for(const k of [0,1])extra('fest'+k,'');
}
