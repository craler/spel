'use strict';
// The performance meter (Inställningar → Prestanda), for finding out how the game runs on a real phone or school computer.
// Only on the test site: main.js loads this file there and nowhere else.
// It flies one and the same route on every graphics level with the game's own code for everything that is worked out and drawn, and times
// every picture. Nothing is saved or sent, and afterwards everything is as it was: keepWorld() looks after the game, endMeter() after the rest.
const lap={ // times in seconds from where the timing starts; what comes before that is the warm-up, flown but not counted
 from:-2.5,to:20,
 corners:[[0,-69],[0,42],[42,42],[42,126],[260,126]],round:9, // along these streets, x and z, with corners of this radius
 height:[[-2.5,24,0],[1.5,24,0],[4.2,4.6,0],[9.6,4.6,0],[14.4,44,5],[15.2,45.5,-3],[17.2,12,-25],[18.2,5.6,0],[20,6.6,.5]], // [time, height, climb in m/s]
 pace:[[-2.5,14],[2,14],[4.2,15],[9.6,15],[11,11],[14.4,10.5],[15.5,13],[17.2,16],[18.2,33],[20,27]], // [time, speed over the ground]
 dive:[15,17.3],spray:[[3,5.6],[7.5,9.6],[15.4,17.8]], // Shift and Space held
 wanted:2}; // stars: people chase the bird and throw fruit, but no hawk
// The route as sixty places a second. It does not come out of the flight model, so numbers from different versions of the game can be compared.
function bakeLap(){
 const C=lap.corners,R=lap.round,legs=C.slice(1).map((c,k)=>({x:C[k][0],z:C[k][1],a:Math.atan2(c[0]-C[k][0],c[1]-C[k][1]),long:Math.hypot(c[0]-C[k][0],c[1]-C[k][1])-(k?R:0)-(k<C.length-2?R:0)}));
 const place=d=>{
  for(const [k,g] of legs.entries()){
   const s=Math.sin(g.a),c=Math.cos(g.a),from=k?R:0,next=legs[k+1];
   if(d<=g.long||!next)return [g.x+s*(from+d),g.z+c*(from+d),g.a,0];
   d-=g.long;const side=Math.sign(wrap(next.a-g.a+Math.PI,tau)-Math.PI);
   if(d<=R*Math.PI/2){const a=g.a+side*d/R;return [g.x+s*(from+g.long)+R*side*(c-Math.cos(a)),g.z+c*(from+g.long)+R*side*(Math.sin(a)-s),a,side];}
   d-=R*Math.PI/2;
  }
 };
 const span=(list,t)=>{let k=1;while(k<list.length-1&&t>list[k][0])k++;const a=list[k-1],b=list[k];return [a,b,b[0]-a[0],clamp((t-a[0])/(b[0]-a[0]),0,1)];};
 const out=[];let far=0,bank=0;
 for(let i=0;i<=(lap.to-lap.from)*60+1;i++){
  const t=lap.from+i/60,[p,q,,f]=span(lap.pace,t),v=mix(p[1],q[1],f),[a,b,w,u]=span(lap.height,t),u2=u*u,u3=u2*u;
  const y=(2*u3-3*u2+1)*a[1]+(u3-2*u2+u)*w*a[2]+(3*u2-2*u3)*b[1]+(u3-u2)*w*b[2],vy=((6*u2-6*u)*(a[1]-b[1])/w)+(3*u2-4*u+1)*a[2]+(3*u2-2*u)*b[2];
  const [x,z,angle,side]=place(far),turn=side*v/R;far+=v/60;bank+=(Math.atan(turn*v/gravity)-bank)*.13;
  out.push([x,y,z,angle,bank,Math.atan2(vy,v),Math.hypot(v,vy),turn]);
 }
 return out;
}
function followLap(b,t){
 const L=probe.lap,f=clamp((t-lap.from)*60,0,L.length-1.001),i=Math.floor(f),p=L[i],q=L[i+1],k=f-i;
 b.x=mix(p[0],q[0],k);b.y=mix(p[1],q[1],k);b.z=mix(p[2],q[2],k);b.angle=mix(p[3],q[3],k);b.bank=mix(p[4],q[4],k);b.path=mix(p[5],q[5],k);b.speed=mix(p[6],q[6],k);b.turn=p[7];
 b.vy=b.vySet=b.speed*Math.sin(b.path);b.vp=b.path+b.nose;b.vb=b.bank;
}
// Everything that flying changes, put aside. The function that comes back puts it back. What a new flight replaces is kept as it is, what it changes in place is copied.
// (node fagelbajs/test/run.js checks that nothing is missing here.)
function keepWorld(){
 const was={state,bird,elapsed,hits,drops,stains,scored,cooldown,camView,people,camera,wingPhase,scale,reversePitch,rig,crash,slowmo,shake,chaseSerial,roads,goneX,goneZ,spotX,spotZ,spotYaw,greenLeft,hawk,heli,lastClock,tanks,tankWait,
  events,eventSerial,lastEventAt,eventGap,lastKind,combo,comboTime,bestCombo,feathers,shield,carsHit,replay,killClip,killPending,killBest,killPlay,points,cars,sprayCount,halfStep,crowdTime,
  wanted,trafficClock,trafficFactor,throwWait,thrown,mist,tank,refillWait,emptyTank,run,slipTick,popups,feed,bubbles,splash,marker,markerGold,bannerUntil,lastDrop,lastBubble,
  warmSaid,racing,ringRun,foods:foods.map(f=>({...f})),foodNext,foodWas,meal:meal&&{...meal},chili:chili&&{...chili},chiliNext,chiliUntil,chiliFor,chiliWas,splashHot,growlAt,plume,crashVoice,sky,stats,paveX,paveZ,goals,goalsFlying,levelNews,goalShown,goalUntil,boats};
 const maps=[fallen,wrecks,alarms,carPool,zebras,strollers,blockCache,boatPool].map(m=>[m,[...m]]),umb=[...brokeUmb],blocks=[...nearBlocks],seen=[...scares],stick={...stickInput};
 people=[];cars=[];boats=[];boatPool.clear();crashVoice=null;scored=new Set();stats={...stats};goals=JSON.parse(JSON.stringify(goals));stickInput.x=stickInput.y=0;stickInput.on=false;
 return ()=>{
  ({state,bird,elapsed,hits,drops,stains,scored,cooldown,camView,people,camera,wingPhase,scale,reversePitch,rig,crash,slowmo,shake,chaseSerial,roads,goneX,goneZ,spotX,spotZ,spotYaw,greenLeft,hawk,heli,lastClock,tanks,tankWait,
   events,eventSerial,lastEventAt,eventGap,lastKind,combo,comboTime,bestCombo,feathers,shield,carsHit,replay,killClip,killPending,killBest,killPlay,points,cars,sprayCount,halfStep,crowdTime,
   wanted,trafficClock,trafficFactor,throwWait,thrown,mist,tank,refillWait,emptyTank,run,slipTick,popups,feed,bubbles,splash,marker,markerGold,bannerUntil,lastDrop,lastBubble,
   warmSaid,racing,ringRun,foods,foodNext,foodWas,meal,chili,chiliNext,chiliUntil,chiliFor,chiliWas,splashHot,growlAt,plume,crashVoice,sky,stats,paveX,paveZ,goals,goalsFlying,levelNews,goalShown,goalUntil,boats}=was);
  for(const [m,list] of maps){m.clear();for(const [k,v] of list)m.set(k,v);}
  brokeUmb.clear();for(const id of umb)brokeUmb.add(id);nearBlocks.clear();for(const k of blocks)nearBlocks.add(k);scares.length=0;scares.push(...seen);keys.clear();Object.assign(stickInput,stick);
 };
}
// The start of every round: a new flight in a city that has not been visited, with the same dice every time and nothing going on at the squares.
function newLap(){
 let s=20;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 reset();blockCache.clear();carPool.clear();camView=0;reversePitch=false;sky=skies[0];lastClock=wingPhase=0;eventGap=1e9;points=thresholds[lap.wanted-1];wanted=lap.wanted;state='play';followLap(bird,lap.from);
}

// ---- The measuring
let probe=null,probeResult=null,probeNote='',hush=''; // probe: the run that is on, if any. hush: the key or tap that ended it, which must not do anything else as well
const levelNames=['Snygg','Snabb','Snabbast'],levelName=n=>n<0?'Ultra':levelNames[n];
function meterRounds(more){ // Ultra comes last of the levels, and only if the device can do it at all
 const rounds=levelNames.map((name,level)=>({name,level,part:1})),level=levelInUse();if(canUltra())rounds.push({name:'Ultra',level:-1,part:1});
 if(more){if(!fastest)rounds.push({name:'Utan rörliga skuggor',level,part:1,still:true});rounds.push({name:'75 % skärpa',level,part:.75});}
 return rounds;
}
function startMeter(more){
 if(probe)return;
 const rounds=meterRounds(more);
 const overlayHid=$('overlay').hidden,crashed=document.body.classList.contains('crashed'),banner=$('crash-banner').hidden,note=[$('feedback').className,$('feedback').innerHTML];
 const was={level:levelInUse(),density,lastTune,quickFor,muted,master,wind,flights},own={frame,keepPace,startCrash,hurt,snare,finish,addPoints,checkFeats,saveStats,eatChili,togglePause,flyBird,drawFrame},put=save.put,random=Math.random;
 muted=true;setAudio();master=wind=null; // no sound, not even a silent one: it would all come out at once if the audio is asleep in a pause
 const world=keepWorld();
 probe={rounds,i:-1,t0:0,last:0,gaps:[],js:[],lap:bakeLap(),wide:innerWidth,upright:innerHeight>innerWidth,done:[],frame,wake:null,now:0,level:levelInUse(),
  putBack(){
   ({frame,keepPace,startCrash,hurt,snare,finish,addPoints,checkFeats,saveStats,eatChili,togglePause,flyBird,drawFrame}=own);save.put=put;Math.random=random;delete gl.blitFramebuffer;
   world();({muted,master,wind,flights}=was);setAudio();setLevel(was.level);({density,lastTune,quickFor}=was);fit();shadowDirty=true;cape.pts=null;if(looksLive)updateCape(0); // the cape was left hanging in the air of the route
   $('overlay').hidden=overlayHid;$('crash-banner').hidden=banner;document.body.classList.remove('measuring');document.body.classList.add('menu');document.body.classList.toggle('crashed',crashed);[$('feedback').className,$('feedback').innerHTML]=note;
  }};
 // Nothing may end the flight, pay for it or note it anywhere, and nothing may trade the picture for speed.
 keepPace=startCrash=hurt=snare=finish=checkFeats=saveStats=eatChili=togglePause=save.put=()=>{};addPoints=n=>{points+=n;};flights=99;
 flyBird=(b,dt,orders)=>{own.flyBird(b,dt,orders);followLap(b,probe.now+=dt);}; // the flight is worked out as always, and then put on the route
 frame=meterFrame;
 $('overlay').hidden=true;document.body.classList.remove('menu');document.body.classList.add('measuring');document.body.append(meterSign);
 try{navigator.wakeLock.request('screen').then(w=>{if(probe)probe.wake=w;else w.release();}).catch(()=>{});}catch{} // two minutes without a touch is enough for a phone to go dark
}
function endMeter(note=''){
 const p=probe;if(!p)return;probe=null;p.putBack();meterSign.remove();if(p.wake)p.wake.release().catch(()=>{});
 probeNote=note;if(!note){probeResult={rounds:p.done,hz:p.hz,level:p.level};probeResult.line=resultLine(probeResult);}
 openView('meter');document.querySelector('.panel').scrollTop=0;const b=$('view').querySelector('button');if(b)b.focus({preventScroll:true});
}
function nextRound(){
 const p=probe,r=p.rounds[++p.i];if(!r){endMeter();return;}
 setLevel(r.level);density=topDensity()*r.part;fit();newLap();blockGeo.clear();shadowDirty=true;p.t0=0;p.gaps=[];p.js=[];
 // Without moving shadows: the stored shadows of the city are copied only when they have been drawn anew, and nothing is added to them.
 if(r.still){let last=null;const copy=WebGL2RenderingContext.prototype.blitFramebuffer,draw=drawFrame;gl.blitFramebuffer=(...a)=>{if(a[8]!==gl.DEPTH_BUFFER_BIT)copy.apply(gl,a);else if(shadowAt!==last){last=shadowAt;copy.apply(gl,a);}};drawFrame=(casters,scene,decals)=>draw([],scene,decals);r.undo=()=>{delete gl.blitFramebuffer;drawFrame=draw;};}
}
function meterFrame(now){ // stands in for frame() in main.js while it measures
 const p=probe;if(!p){frame(now);return;}
 let asked=false;const next=()=>{asked=true;requestAnimationFrame(frame);},turn=()=>{nextRound();asked=true;frame(now);}; // turn: a canvas of a new size is empty, so it is drawn at once and not at the next picture
 try{
  const r=p.rounds[p.i],since=now-p.last;p.last=now;if(!p.t0)p.t0=now;
  const t=(now-p.t0)/1000;
  if(!r){ // the first second nothing is drawn: how often does the screen ask for a picture?
   if(t>0)p.gaps.push(since);if(t>=1){p.hz=refreshRate(p.gaps);turn();return;}
   next();showSign(p,'Skärmen',1-t+p.rounds.length*(lap.to-lap.from));return;
  }
  const at=t+lap.from,held=([a,b])=>at>=a&&at<b;
  if(at>=lap.to){
   p.done.push(sumUp(r,p.gaps,p.js));if(r.undo)r.undo();turn();return;
  }
  const dt=stepTime(since/1000),L=p.lap[Math.floor((at-lap.from)*60)];keys.clear();
  if(held(lap.dive))keys.add('ShiftLeft');else if(Math.abs(L[5])>.15)keys.add(L[5]>0?'ArrowDown':'ArrowUp');
  if(L[7])keys.add(L[7]>0?'ArrowRight':'ArrowLeft');if(lap.spray.some(held))keys.add('Space');
  slowmo=0;p.now=at-dt;asked=true;const a=performance.now();p.frame(now);const js=performance.now()-a;
  if(at>=0){p.gaps.push(since);p.js.push(js);}
  showSign(p,r.name,(p.rounds.length-p.i)*(lap.to-lap.from)-t);
 }catch(e){console.error(e);if(!asked)next();endMeter('Något gick fel: '+e.message);}
}
function refreshRate(gaps){ // the middle half of the gaps, and then the nearest kind of screen there is
 const g=[...gaps].sort((a,b)=>a-b),m=g.slice(g.length>>2,Math.ceil(g.length*.75)),hz=1000*m.length/m.reduce((a,b)=>a+b,0);
 const near=[30,48,50,60,72,75,90,100,120,144,165,240].reduce((a,b)=>Math.abs(hz/b-1)<Math.abs(hz/a-1)?b:a);
 return Math.abs(hz/near-1)<.05?near:Math.round(hz)||0;
}
function sumUp(r,gaps,js){
 const g=[...gaps].sort((a,b)=>a-b),n=g.length,q=f=>g[Math.min(n-1,Math.max(0,Math.ceil(f*n)-1))]||0;
 return {name:r.name,mp:glCanvas.width*glCanvas.height/1e6,median:q(.5),p95:q(.95),p99:q(.99),max:q(1),js:js.reduce((a,b)=>a+b,0)/Math.max(1,n),slow:100*g.filter(v=>v>20).length/Math.max(1,n),n};
}

// ---- What is shown
const meterSign=document.createElement('div');meterSign.id='metersign';
function showSign(p,what,left){
 const text=(p.i<0?'Mäter':'Mäter '+(p.i+1)+' av '+p.rounds.length)+': '+what+'|'+Math.max(0,Math.ceil(left))+' s kvar · Esc eller ett tryck avbryter';
 if(text!==p.sign){p.sign=text;const [a,b]=text.split('|');meterSign.innerHTML='<b>'+a+'</b>'+b;}
}
const komma=(v,n=1)=>v.toFixed(n).replace('.',',');
// The computer in a few words. (render.js has a function called screen, so the size of the real one is asked for in a frame of its own.)
function deviceLine(){
 const ua=navigator.userAgent,found=(re,f)=>{const m=ua.match(re);return m?f(m):'';},touchMac=/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
 const system=found(/(iPhone|iPad).*? OS (\d+)_(\d+)/,m=>m[1]+' iOS '+m[2]+'.'+m[3])||(touchMac?'iPad':'')||found(/CrOS/,()=>'Chromebook')||found(/Android (\d+)/,m=>'Android '+m[1])||found(/Windows|Macintosh|Linux/,m=>m[0])||'Okänd';
 const browser=found(/(Edg|OPR|CriOS|FxiOS|Firefox|SamsungBrowser)\w*\/(\d+)/,m=>m[1]+' '+m[2])||found(/Chrome\/(\d+)/,m=>'Chrome '+m[1])||found(/Version\/(\d+[.\d]*).*Safari/,m=>'Safari '+m[1]);
 const info=gl.getExtension('WEBGL_debug_renderer_info'),card=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)).replace(/^ANGLE \((.*)\)$/,'$1').replace(/\s*(\(0x[0-9a-f]+\)|Direct3D.*|, or similar.*)/gi,'').slice(0,70);
 let size='';try{const f=document.createElement('iframe');f.hidden=true;document.body.append(f);const s=f.contentWindow.screen;size=s.width+'×'+s.height;f.remove();}catch{}
 return [system+(browser?' '+browser:''),card,(navigator.hardwareConcurrency||'?')+' kärnor','skärm '+size+', fönster '+innerWidth+'×'+innerHeight+', dpr '+String(Math.round((devicePixelRatio||1)*100)/100).replace('.',',')].join(' · ');
}
function resultLine(q){
 return 'Prestanda '+meterVersion+' · '+deviceLine()+' · cirka '+q.hz+' Hz · kantutjämning '+(gl.getContextAttributes().antialias?'på':'av')+' · grafik '+qualityNames[quality]+' ('+levelName(q.level)+')'+
  ' | ms per bild: median / 95 % / 99 % / längsta | '+q.rounds.map(r=>r.name+' '+komma(r.mp,2)+' MP: '+[r.median,r.p95,r.p99,r.max].map(v=>komma(v)).join(' / ')+', JS '+komma(r.js)+', över 20 ms '+komma(r.slow)+' %').join(' | ');
}
function resultTable(q){
 const row=(name,f)=>'<tr><th>'+name+'</th>'+q.rounds.map(r=>'<td>'+f(r)+'</td>').join('')+'</tr>';
 return '<table><tr><th>ms per bild</th>'+q.rounds.map(r=>'<th>'+r.name+'</th>').join('')+'</tr>'+row('Megapixel',r=>komma(r.mp,2))+row('Median',r=>komma(r.median))+row('95 %',r=>komma(r.p95))+row('99 %',r=>komma(r.p99))+
  row('Längsta',r=>komma(r.max))+row('JavaScript',r=>komma(r.js))+row('Över 20 ms',r=>Math.round(r.slow)+' %')+'</table>';
}
const minutes=n=>{const s=Math.ceil((1+n*(lap.to-lap.from))/5)*5;return Math.floor(s/60)+' min '+(s%60?s%60+' s':'');};
views.meter=()=>['Prestanda','Provflygning, en duva i taget',(probeNote?'<p class="meternote">'+esc(probeNote)+'</p>':'')+
 (probeResult?resultTable(probeResult)+'<p class="cause">Skärmen visar cirka '+probeResult.hz+' bilder i sekunden. Kopiera raden och skicka den:</p><code id="meterline">'+esc(probeResult.line)+'</code><button class="back" data-measure="copy">Kopiera</button>':
  '<p class="cause">Duvan flyger samma runda på '+(canUltra()?'Snygg, Snabb, Snabbast och Ultra':'Snygg, Snabb och Snabbast')+' medan spelet tar tid på varje bild. Rör ingenting så länge. Inget sparas och inget skickas.</p>')+
 '<button class="back" data-measure="three">'+(probeResult?'Mät igen':'Mät')+' · '+minutes(meterRounds().length)+'</button><button class="back" data-measure="more">Mät mer · '+minutes(meterRounds(true).length)+'</button>'+
 '<p class="cause">Mät mer provar också '+(gfx<2?'utan rörliga skuggor och ':'')+'med lägre upplösning, på '+levelName(levelInUse())+'.</p>'];
const meterVersion=((document.currentScript&&document.currentScript.src||'').split('v=')[1]||'utan nummer');
{const s=document.createElement('style');s.textContent=`#metersign{position:fixed;left:50%;top:84px;transform:translateX(-50%);padding:9px 18px 10px;border:2px solid #f7f7f2;border-radius:9px;outline:3px solid #15458c;background:#15458c;color:#f7f7f2;font:600 13px/1.3 Skylt,sans-serif;text-align:center;white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums}
body.measuring .tools{visibility:hidden}
#metersign b{display:block;font-size:17px}
#view table{width:100%;margin:0 0 12px;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
#view table th{padding:5px 3px;font-weight:700;text-align:left;vertical-align:bottom;line-height:1.15}#view table tr:first-child th+th{text-align:right}
#view table td{padding:5px 3px;text-align:right;white-space:nowrap}#view table tr+tr{border-top:1px solid #14171b2e}
#meterline{display:block;max-height:7.5em;margin:8px 0 0;overflow:auto;padding:9px 11px;border:2px solid #14171b;border-radius:7px;background:#fff;font-size:12px;line-height:1.45;user-select:text;-webkit-user-select:text;touch-action:auto;word-break:break-word}
#view [data-measure]{margin-bottom:2px}#view [data-measure]+.cause{margin-top:10px;font-size:14px}.meternote{margin:0 0 12px;font-weight:700}`;document.body.append(s);}

// ---- Starting, copying and stopping
document.querySelector('.panel').addEventListener('click',e=>{
 const b=e.target.closest('button[data-measure]');if(!b)return;const what=b.dataset.measure;
 if(what!=='copy'){probeNote='';startMeter(what==='more');return;}
 const line=$('meterline'),done=ok=>{b.textContent=ok?'Kopierat!':'Raden är markerad: kopiera den';};
 const mark=()=>{const r=document.createRange(),s=getSelection();r.selectNodeContents(line);s.removeAllRanges();s.addRange(r);let ok=false;try{ok=document.execCommand('copy');}catch{}done(ok);};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(line.textContent).then(()=>done(true),mark);else mark();
});
// While it measures no key and no tap gets through to the game. The first one stops it, and does nothing else: not when it repeats, and not as the click that follows a tap.
for(const type of ['keydown','keyup','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'])addEventListener(type,e=>{
 const key=type.startsWith('key');
 if(!probe){
  if(!hush)return;
  if(key?e.code!==hush:hush!=='tap')return;
  if(type==='pointerdown'||type==='keydown'&&!e.repeat){hush='';return;} // a new one: that is meant for the game
  if(type==='keyup'||type==='click')hush='';
 }else if(type==='pointerdown'||type==='keydown'&&e.code==='Escape'){hush=key?e.code:'tap';endMeter('Mätningen avbröts.');}
 if(!(key&&(e.ctrlKey||e.metaKey||/^F\d/.test(e.code))))e.preventDefault(); // (the browser keeps its own shortcuts)
 e.stopImmediatePropagation();
},{capture:true,passive:false});
// A flight that was paused when the measuring began is noted when the page goes away, as main.js would have done.
const leave=()=>{if(probe){endMeter('Mätningen avbröts: sidan doldes.');noteFlight();}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});addEventListener('pagehide',leave);
addEventListener('resize',()=>{if(probe&&(innerWidth!==probe.wide||(innerHeight>innerWidth)!==probe.upright))endMeter('Mätningen avbröts: skärmen vreds eller fönstret ändrades.');});
glCanvas.addEventListener('webglcontextlost',()=>endMeter('Mätningen avbröts: grafikkortet togs ifrån sidan.'));
