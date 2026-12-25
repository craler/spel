// Tests for the rules and the flight, in plain Node and without packages: node fagelbajs/test/run.js. Run them before every release.
const fs=require('fs'),path=require('path'),vm=require('vm');const {load}=require('./sim.js');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads'),root=(workerData||{}).root||process.argv[2]||path.join(__dirname,'..');
// The tests share nothing, so four copies of this file run side by side and each takes the next test that nobody has taken.
if(isMainThread){
 const taken=new Int32Array(new SharedArrayBuffer(4*200)),said=[],t0=Date.now();let left=4,failed=0;
 for(let n=0;n<4;n++)new Worker(__filename,{workerData:{root,taken}}).on('message',([k,line,bad])=>{said[k]=line;failed+=bad;}).on('error',e=>{failed++;said.push('FAIL '+(e.stack||e));})
  .on('exit',()=>{if(--left)return;console.log(said.filter(Boolean).join('\n')+'\n'+(failed?failed+' FAILED':'all fine')+', '+((Date.now()-t0)/1000).toFixed(1)+' s');process.exit(failed?1:0);});
 return;
}
let count=0;
const test=(name,f)=>{const k=count++;if(Atomics.compareExchange(workerData.taken,k,0,1))return;let e='';try{e=f()||'';}catch(x){e=x.message;}parentPort.postMessage([k,(e?'FAIL ':'ok   ')+name+(e?'  -> '+e:''),e?1:0]);};
const js=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/src="\.\/(js\/[\w.-]+)(\?v=[\w.]+)?"/g)],src=f=>fs.readFileSync(path.join(root,f),'utf8');
const open="block=(o=>(i,j)=>({...o(i,j),blds:[],trees:[],chili:null}))(block);balloons=()=>[];updateHawk=()=>{};updateEvent=()=>{};";
// ---- the files
test('every script parses, and no name is declared twice across the files',()=>{new vm.Script(js.map(m=>src(m[1])).join('\n;\n'));});
test('no code swallowed by a comment',()=>js.flatMap(m=>src(m[1]).split('\n').map((l,i)=>[m[1]+':'+(i+1),l.replace(/https?:\/\//g,'')]).filter(([,l])=>/\/\/.*\w\([^)]*\);\s*(\w|$)/.test(l))).map(q=>q[0]).join(' '));
test('every script and the style sheet carry the same version (?v=)',()=>{const v=new Set(js.map(m=>m[2]));v.add((fs.readFileSync(path.join(root,'index.html'),'utf8').match(/style\.css(\?v=[\w.]+)?/)||[])[1]);return v.size===1&&!v.has(undefined)?'':'versions: '+[...v].join(', ');});
// ---- the rules
test('60 s of random play from 12 places: no exception, no NaN, stars always follow the points',()=>{
 for(let n=1;n<=12;n++){const G=load({root,seed:n*977});G.start();G.eval(`bird.x=${(n%5)*42*7};bird.z=${n*42*3};bird.y=30;points=${n%3*1800};addPoints(1)`);let r=n;const rnd=()=>(r=r*16807%2147483647)/2147483647;let k=[];
  for(let i=0;i<3600;i++){if(i%15===0)k=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','Space','Space','KeyQ'].filter(()=>rnd()<.35);G.step({keys:k,dt:[1/60,1/30,1/20,1/120][n%4]});
   if(i%60===0){const q=G.snap(),bad=Object.entries(q).filter(([,v])=>typeof v==='number'&&!Number.isFinite(v)).map(q=>q[0]);if(bad.length)return 'start '+n+', frame '+i+': '+bad;const lv=G.eval('thresholds.filter(t=>points>=t).length');if(q.wanted!==lv)return 'stars '+q.wanted+' at '+q.points+' points';if(q.state==='end')break;}}}});
test('the clock: under 100 points ends at 60 s, 100 points does not',()=>{const a=[99,100].map(p=>{const G=load({root});G.start();G.eval(open+`bird.y=60;addPoints(${p});elapsed=59.5`);for(let i=0;i<60;i++)G.step();return G.snap().state;});return a.join()==='end,play'?'':a.join();});
test('time up: feats of the last moment count and no key is left pressed',()=>{const G=load({root});G.start();G.eval(open+'bird.y=60;elapsed=59.95;hits=1;slipTick=1');for(let i=0;i<9;i++)if(G.eval('state')==='play')G.step({keys:['Space']});const a=G.eval('[done.has("first"),keys.size]');return a.join()==='true,0'?'':'feat saved: '+a[0]+', keys held: '+a[1];});
test('a person who is hit again pays nothing more',()=>{const G=load({root});G.start();G.step();return G.eval(`(()=>{const h=people.find(h=>!h.fixed);bird.y=60;const hit=()=>{const p={x:h.x,y:h.y+2,z:h.z,vx:0,vy:-9,vz:0,age:0,end:1,alt:12,spread:1,seed:1,r:.1};drops.push(p);simulate(1/120);simulate(1/120);simulate(1/120);simulate(1/120);};hit();const a=hits;hit();hit();return a===1&&hits===1?'':'hits '+a+' then '+hits;})()`);});
test('a crash that the player had no part in pays nothing',()=>{const G=load({root});G.start();G.step();return G.eval(`(()=>{const [a,b]=cars.filter(c=>!c.parked);const tank={x:a.x,z:a.z,yaw:0,hp:14,splats:[],ax:0,dir:1,turret:0,cool:9,aim:0,speed:0,mode:'drive',plan:null,pitch:0,roll:0,recoil:0,exhaust:0,fired:-9};tanks=[tank];wanted=5;tankWait=99;updateTanks(1/60);if(!wrecks.has(a.id))return 'the tank missed';crashCar(b,a);return points?points+' points for a car that a tank ran over':'';})()`);});
test('nothing survives from one flight into the next',()=>{const G=load({root});G.start();const s="JSON.stringify([bird,points,hits,combo,wanted,feathers,shield,carsHit,drops,stains,thrown,tanks,hawk,events,popups,feed,tank,chiliUntil,slowmo,shake,run,scored.size,fallen.size,wrecks.size,alarms.size,lag.size])",a=G.eval(s);G.eval('points=3600;wanted=5;bird.y=40');for(let i=0;i<1200;i++)G.step({keys:i%200<100?['Space','ArrowLeft']:['ShiftLeft']});G.eval('state="end"');G.start();return G.eval(s)===a?'':'state differs';});
// ---- the end of a flight
const crashed=(extra='')=>{const G=load({root});G.start();G.eval(open+'const c=globalThis.__c=[0,0];countFlight=()=>{c[0]++;};panel=()=>{c[1]++;};bird.y=60;elapsed=5;points=40;'+extra+'startCrash({n:[0,0,-1],depth:0});');return G;},run=(G,s)=>{for(let i=0;i<s*60;i++)G.step();return G;},shown=G=>G.eval('[state,...globalThis.__c].join()');
test('a crash is over after about 4 s, or by a press after 1.2 s, and counts once however much is pressed',()=>{
 const slow=run(crashed(),3.9);if(shown(slow)!=='crash,0,0')return 'over too soon: '+shown(slow);run(slow,.6);if(shown(slow)!=='end,1,1')return 'never over: '+shown(slow);
 const G=run(crashed(),.8);G.eval('skipEnd()');if(shown(G)!=='crash,0,0')return 'skipped too early';run(G,.6);G.eval('skipEnd();skipEnd();endCrash();finish("a","b","c")');run(G,5);G.eval('skipEnd()');return shown(G)==='end,1,1'?'':'after skipping: '+shown(G);});
test('with a replay the crash is cut short and the panel waits for it; a press gives the panel at once, once',()=>{
 const clip='replay=Array.from({length:20},()=>({elapsed}));killPending={at:elapsed,pos:[0,0,0]};',G=run(crashed(clip),2.1);if(shown(G)!=='end,1,0'||!G.eval('!!killClip'))return shown(G);G.eval('skipEnd();skipEnd()');if(shown(G)!=='end,1,1')return 'from the replay: '+shown(G);
 const H=run(crashed(clip),1.4);H.eval('skipEnd()');return shown(H)==='end,1,1'?'':'from the crash: '+shown(H);});
test('without a name nothing is sent to the shared list, with one it is, and a refusal is noticed',()=>{const r=[['',''],['','Fjun'],['Fjun','Fjun'],['Anonym duva','Anonym duva'],['','   ']].map(([known,typed])=>{const G=load({root,store:known?{'fagelbajs.name':known}:{}});G.start();G.eval('const s=globalThis.__s=[];fetch=(u,o)=>{if(o&&o.method)s.push(JSON.parse(o.body).name);return new Promise(()=>{});};points=500;state="end";$("name").value='+JSON.stringify(typed)+';start()');return G.eval('globalThis.__s.join()')+'/'+JSON.parse(G.store['fagelbajs.scores'])[0].name+'/'+(G.store['fagelbajs.name']||'');});
 const want=['/Anonym duva/','Fjun/Fjun/Fjun','Fjun/Fjun/Fjun','/Anonym duva/','/Anonym duva/'];return r.join('|')===want.join('|')?'':r.join(' | ');});
test('the nearest thing in the wardrobe: the largest share, never something that is done, either-or things only when nothing else has begun',()=>{
 const s=src('js/looks.js'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))+b.length),near=(flights,stats,done)=>new Function('flights','stats','done',cut('const lookList=[','\n];')+cut('function nearestLook(','\n}')+'const q=nearestLook();return q?q.l.id+" "+q.a+"/"+q.b:"nothing";')(flights,stats,new Set(done));
 const all={total:1e6,maxStars:5,events:9,hits:999,cars:99,chilis:9,clean:999},feats=['combo','wedding','tank','hawk','statue','cars','slip'];
 const got=[near(1,{total:640,maxStars:0,events:0,hits:10},[]),near(4,{total:640,maxStars:0,events:0},[]),near(99,{total:1200,maxStars:0,events:0,cars:49},[]),near(0,{total:0,maxStars:0,events:0},[]),near(99,all,['combo','hawk','statue','cars','slip','tank']),near(99,all,feats),near(99,{...all,total:0,hits:0,cars:0,chilis:0,maxStars:0,events:1,clean:0},feats)];
 const want=['halsduk 640/1000','bio 4/5','cowboy 49/50',null,'hatt 0/1','nothing','slips 1/5'];const bad=got.findIndex((g,i)=>want[i]?g!==want[i]:!/ 0\/1$/.test(g));return bad<0?'':(bad+1)+': '+got[bad];});
// ---- the flight
test('the flight is the same at 20, 30, 60 and 120 pictures a second',()=>{const at=fps=>{const G=load({root});G.start();G.eval(open+'bird.y=90');for(const [s,k] of [[1,[]],[1.5,['ShiftLeft']],[1,[]],[1,['ArrowRight']],[1,['ArrowDown']]])for(let i=0;i<s*fps;i++)G.step({keys:k,dt:1/fps});return G.snap();},q=[20,30,60,120].map(at),d=Math.max(...q.map(p=>Math.hypot(p.x-q[2].x,p.y-q[2].y,p.z-q[2].z)));return d<2.5?'':'up to '+d.toFixed(1)+' m apart after 5.5 s';});
test('hands off: height and speed stay put for 10 s',()=>{const G=load({root});G.start();G.eval(open+'bird.y=30');for(let i=0;i<600;i++){G.eval('elapsed=5');G.step();}const q=G.snap();return Math.abs(q.y-30)<1&&Math.abs(q.total-14)<1?'':'y '+q.y.toFixed(1)+', speed '+q.total.toFixed(1);});
// ---- the flight camera (the second in the list)
const seen="(()=>{const p=payload(),r=point(at(p,landingTime(p))),b=point([bird.x,bird.y,bird.z]),t=Math.atan2(camera.sp,camera.cp);return [b?b[1]/height:9,r?r[1]/height:9,.43-Math.tan(t-Math.atan2(camera.y,240))*scale/height,t*57.3];})()";
const filmed=(w,h,y,legs,first='')=>{const G=load({root}),R=[];G.start();G.eval(open+`width=${w};height=${h};camTry=1;bird.y=${y};${first}`);for(const [s,k] of legs)for(let i=0;i<s*60;i++){G.step({keys:k});R.push([...G.eval(seen)]);}return R;};
test('today\'s camera is the first and the one in use',()=>{const G=load({root});return G.eval('camTry===0&&!camTries[0][1].fly&&!!camTries[1][1].fly')?'':'changed';});
test('level from 5 to 60 m, four screens: skyline and landing spot in the picture, the bird well inside it',()=>{for(const [w,h] of [[1280,720],[844,390],[667,375],[390,844]])for(const y of [5,8,14,21,35,60]){
 const [b,r,s]=filmed(w,h,y,[[1,[]]]).at(-1);if(b<.3||b>.6||r<b+.05||r>.78||r*h>h-110||s<.02)return w+'x'+h+' at '+y+' m: '+[b,r,s].map(x=>x.toFixed(2));}});
test('dives: the landing spot stays in the picture and the bird between 25 and 60 % of its height',()=>{for(const [k,y,s] of [['ArrowUp',45,2.5],['ShiftLeft',60,1.75],['ShiftLeft',35,1]]){
 const q=filmed(1280,720,y,[[.5,[]],[s,[k]]]).find(([b,r])=>b<.25||b>.6||r>.85||r<0);if(q)return k+' from '+y+' m: '+q.map(x=>x.toFixed(2));}});
test('letting go of a dive: the picture comes up without swinging past, and is never turned hard',()=>{const R=filmed(1280,720,60,[[.5,[]],[1.75,['ShiftLeft']],[1.8,[]]]).map(q=>q[3]),end=R.at(-1);let hard=0;
 for(let i=30;i<R.length;i++)hard=Math.max(hard,Math.abs(R[i]-2*R[i-1]+R[i-2])*3600);return Math.min(...R)<end-1||hard>900?'past '+(end-Math.min(...R)).toFixed(1)+' degrees, '+hard.toFixed(0)+' degrees/s2':'';});
test('a climb looks up, never down',()=>{const R=filmed(1280,720,12,[[.5,[]],[1.5,['ArrowDown']]]).map(q=>q[3]);return Math.max(...R.slice(30))>R[29]+1||R.at(-1)>5?'ends at '+R.at(-1).toFixed(0):'';});
test('climbing and pooping: the landing spot stays in the picture',()=>{const R=filmed(1280,720,14,[[.5,[]],[2,['ArrowDown','Space']]]),low=Math.max(...R.slice(40).map(q=>q[1]));return low<.97?'':'down to '+low.toFixed(2)+' of the height';});
test('one feather left: the picture hardly nods',()=>{const p=filmed(1280,720,20,[[5,[]]],'feathers=1').slice(90).map(q=>q[3]),n=Math.max(...p)-Math.min(...p);return n<3.2?'':n.toFixed(1)+' degrees';});
test('a window without any size does not break the flight camera',()=>{const G=load({root});G.start();G.eval(open+'camTry=1;width=height=0');for(let i=0;i<9;i++)G.step();G.eval('width=1280;height=720');for(let i=0;i<99;i++)G.step();return Number.isFinite(G.eval('camera.x+camera.y+camera.sp+scale'))?'':'NaN';});
// ---- the light
test('the share of sky: more where there are no houses, never less higher up, and worked out fast enough to do while flying',()=>{const G=load({root});return G.eval(`(()=>{let open=[0,0],dense=[0,0],bad=0;
 for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){const s=openSky(i,j),g=heightGrid(i,j),m=block(i,j).blds.length?dense:open;for(let k=0;k<256;k++){if(g[k])continue;m[0]+=s[k*4];m[1]++;if(s[k*4+1]<s[k*4]-1||s[k*4+2]<s[k*4+1]-1||s[k*4+3]<s[k*4+2]-1||s[k*4]<8)bad++;}}
 const a=open[0]/open[1],b=dense[0]/dense[1],t=Date.now();for(let k=0;k<40;k++)openSky(k%5,k%7);const ms=(Date.now()-t)/40;return bad?bad+' spots':a<b+12?'open '+a.toFixed(0)+', between houses '+b.toFixed(0):ms>4?ms+' ms a block':'';})()`);});
// ---- the performance meter (js/meter.js), which only the test site has
const meter=G=>G.eval('var views={},glCanvas=document.body;'+src('js/meter.js')+';({lap,bakeLap,keepWorld})');
test('the meter: only the test site loads it, and it shares no name with the game',()=>{if(js.some(m=>/meter/.test(m[1])))return 'index.html loads it for everyone';if(!/^if\(testSite\)\{[^\n]*meter\.js/m.test(src('js/main.js')))return 'main.js does not load it for the test site';new vm.Script([...js.map(m=>m[1]),'js/meter.js'].map(src).join('\n;\n'));});
test('the meter: its route is clear of houses, trees and balloons, at speeds the bird can fly',()=>{const G=load({root});G.start();G.set(meter(G));return G.eval(`(()=>{const L=__k.bakeLap(),from=__k.lap.from;for(const [n,[x,y,z,,,,v]] of L.entries()){const t=n/60,at=' at '+(t+from).toFixed(1)+' s';
 if(solid(x,y,z,1.2))return 'a wall'+at;if(y<4||v<8||v>45)return 'height '+y.toFixed(1)+', speed '+v.toFixed(1)+at;
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,s,q] of block(Math.floor(x/tile)+i,Math.floor(z/tile)+j).trees)if(Math.hypot(x-a,y-4.3*s*(.9+.25*q),z-b)<2.05*s+1||Math.hypot(x-a,z-b)<1&&y<3.5*s)return 'a tree'+at;
 bird.x=x;bird.z=z;for(const e of [t*.5,t*.8,t]){elapsed=e;if(balloons().some(q=>Math.hypot(x-q.x,y-q.y-7,z-q.z)<8||Math.hypot(x-q.x,z-q.z)<2&&y>q.y-4&&y<q.y+2))return 'a balloon'+at;}}})()`);});
test('the meter: afterwards the game is exactly as it was, down to what happens next',()=>{
 const fly=(G,n)=>{for(let i=0;i<n;i++)G.step({keys:['Space',...(i%90<45?['ArrowRight']:['ArrowDown'])]});},names=[...js.filter(m=>!/audio|gl\.js|shaders|render|looks|main/.test(m[1])).map(m=>src(m[1])).join('\n').matchAll(/^let ([^;]*);|;let ([^;]*);/gm)].flatMap(m=>(m[1]||m[2]).replace(/'[^']*'|\([^()]*\)|\[[^\]]*\]|\{[^{}]*\}/g,'').split(',').map(q=>q.trim().split('=')[0].trim())).filter(q=>/^\w+$/.test(q));
 const all='('+JSON.stringify([...new Set(names),'fallen','wrecks','chiliEaten','brokeUmb','alarms','lag','carPool','stats'])+').map(n=>[n,(v=>{try{return JSON.stringify(v,(k,q)=>q instanceof Map?[...q]:q instanceof Set?[...q]:q);}catch(e){return "?";}})((()=>{try{return eval(n);}catch{return 0;}})())])';
 const make=()=>{const G=load({root,seed:5});G.start();G.eval('bird.y=30;points=1200;addPoints(0)');fly(G,500);return G;},A=make(),B=make();if(A.snap().state!=='play'||A.snap().points<1200)return 'the test flight ended';
 const before=A.eval(all);A.set(meter(A));A.eval('globalThis.back=__k.keepWorld();globalThis.dice=Math.random;Math.random=()=>.4;reset();blockCache.clear();carPool.clear();state="play";points=5000;wanted=5;bird.y=40;stats.total=9;');fly(A,900);A.eval('Math.random=globalThis.dice;globalThis.back()');
 const after=A.eval(all),off=before.filter((b,i)=>b[1]!==after[i][1]).map(b=>b[0]).filter(n=>!/^(best|scores|done)$/.test(n));if(off.length)return 'keepWorld() in meter.js does not put back: '+off.join(', ');
 fly(A,400);fly(B,400);const end=[A,B].map(G=>JSON.stringify(G.snap()));return end[0]===end[1]?'':'the flight goes on differently';});
// ---- keys and thumbs (the lines are lifted out of main.js, which needs a page)
test('keys: a press shorter than a picture is used by one, the last of two opposite directions wins, nothing sticks',()=>{
 const code=(src('js/main.js').match(/^\/\/ -+ What is held down[\s\S]*?(?=^\/\/ -+ \(end of what is held down)/m)||[''])[0];if(!code)return 'the lines were not found in main.js';
 const K=new Function('const keys=new Set();'+code+'return {keys,press:pressKey,lift:liftKey,used:keysUsed};')(),now=()=>[...K.keys].join('+');
 K.press('ShiftLeft');K.lift('ShiftLeft');if(now()!=='ShiftLeft')return 'a short press is gone before a picture has used it';K.used();if(now())return 'and it stays afterwards';
 K.press('ArrowLeft');K.used();K.press('KeyD');if(now()!=='KeyD')return 'left + right gives '+now();K.lift('KeyD');K.used();if(now()!=='ArrowLeft')return 'right let go, left still held, gives "'+now()+'"';K.lift('ArrowLeft');if(now())return 'left stays';
 const all=['ArrowLeft','ArrowRight','KeyA','KeyD','ArrowUp','KeyS','ShiftLeft','Space'],down=new Set();let r=7;const rnd=n=>(r=r*16807%2147483647)%n;let since=new Set();
 for(let i=0;i<40000;i++){const c=all[rnd(8)],what=rnd(10);
  if(what<4){if(!down.has(c)){down.add(c);since.add(c);K.press(c);if(!K.keys.has(c))return 'a press that does not count';}}
  else if(what<8){if(down.delete(c))K.lift(c);}
  else if(what<9){for(const q of ['ShiftLeft','Space'])if(since.has(q)&&!K.keys.has(q))return 'a press was lost';since.clear();K.used();for(const q of K.keys)if(!down.has(q))return q+' stuck';if(K.keys.has('ArrowLeft')&&(K.keys.has('ArrowRight')||K.keys.has('KeyD')))return 'both ways at once';}
  else if(!rnd(40)){K.keys.clear();since.clear();} // pause or crash
 }
 for(const c of all){down.delete(c);K.lift(c);}K.used();return now()?now()+' stuck at the end':'';});
test('thumb: on a button it holds that one, on the seam both, off them what it held',()=>{const m=src('js/main.js').match(/^const thumbReach=(\d+)/m),f=src('js/main.js').match(/^function thumbHolds.*$/m);if(!m||!f)return 'not found in main.js';
 const holds=new Function('const thumbReach='+m[1]+';'+f[0]+'return thumbHolds;')(),at=(x,y,b=null)=>holds(x,y,b,[[770,312],[702,244]]).map(Number).join('');const a=[at(770,312),at(702,244),at(736,278),at(600,330,[true,false]),at(835,235)];return a.join()==='10,01,11,10,10'?'':a.join();});
// ---- what comes from outside
test('odd rows in the shared list cannot break it',()=>{const G=load({root});for(const row of [{name:'x',points:9,stars:-1},{name:'x',points:9,stars:1e9},{name:null,points:null,stars:null},null,5,{name:'<img src=x onerror=1>',points:'7',stars:'2'}]){G.eval(typeof G.eval('typeof cleanRows')==='string'&&G.eval('typeof cleanRows')==='function'?'shared=cleanRows('+JSON.stringify([row])+')':'shared='+JSON.stringify([row]));let h;try{h=G.eval('scoreList()');}catch(e){return JSON.stringify(row)+': '+e.message;}if(/<img/.test(h))return 'markup gets through';}});
test('damaged values in the browser memory cannot stop the start',()=>{for(const k of ['scores','look','stats','feats','vol','best','flights','quality','autoLevel','lookTold','name'])for(const v of ['null','{}','[]','[null]','x','-5','1e99','""']){try{const G=load({root,store:{['fagelbajs.'+k]:v}});G.start();G.eval('points=50;finish("a","b","c");saveScore("T");rankOf(best)');}catch(e){return k+' = '+v+': '+e.message;}}});
