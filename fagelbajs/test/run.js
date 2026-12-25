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
test('a flight has no time limit',()=>{const G=load({root});G.start();G.eval(open+'bird.y=60');for(let i=0;i<2000;i++)G.step({dt:1/20});const q=G.snap();return q.state==='play'&&q.t>90?'':q.state+' after '+q.t.toFixed(0)+' s';});
test('the last moment of a flight counts, and no key is left pressed',()=>{const G=load({root});G.start();G.eval(open+'bird.y=60;hits=1;run.low=1;slipTick=1');G.step({keys:['Space']});G.eval('finish("a","b","c")');const a=G.eval('[done.has("first"),goals.done,keys.size]');return a.join()==='true,1,0'?'':'feat saved: '+a[0]+', missions: '+a[1]+', keys held: '+a[2];});
test('a wall: brushing it costs a feather and the bird flies on beside it; head on, or on the last feather, it is over',()=>{for(const [deg,speed,left,over] of [[20,14,3,0],[40,14,3,0],[58,14,3,0],[25,24,2,0],[89,14,3,1],[45,24,3,1],[20,14,1,1]]){const G=load({root});G.start();
 G.eval('run.wall=null;for(let j=1;j<12&&!run.wall;j++)for(let i=-3;i<4&&!run.wall;i++)for(const q of block(i,j).blds)if(q[4]>15&&q[3]>16&&!block(i,j).trees.some(t=>t[0]<q[0])){run.wall=q;break;}FLIGHT.wary=0;feathers='+left+';bird.angle='+deg*Math.PI/180+';bird.speed='+speed+';bird.y=9;bird.x=run.wall[0]-.3-Math.sin(bird.angle)*'+speed*.3+';bird.z=run.wall[1]+run.wall[3]*.35-Math.cos(bird.angle)*'+speed*.3);
 let inside=0;for(let i=0;i<90&&G.snap().state==='play';i++){G.step({dt:1/60});inside+=+G.eval('state==="play"&&solid(bird.x,bird.y,bird.z,.2)');}const [state,f,x]=G.eval('[state,feathers,bird.x-run.wall[0]]'),what=deg+' degrees at '+speed+' with '+left+': ';
 if(over?state!=='crash':state!=='play'||f!==left-1||inside||x>-.2)return what+state+', '+f+' feathers, '+inside+' steps inside, '+x.toFixed(1);}});
test('the ground: held down it is over at every height and speed, let go or pulled up when the ring turns red it is not, and hands off never lands',()=>{
 const fall=(y,v,keys,after,then)=>{const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y='+y+';bird.speed='+v);let red=0,i=0;for(;i<420&&G.eval('state')==='play';i++){if(!red&&G.eval('bird.late>0'))red=i+1;G.step({keys:red&&i>=red+after*60?then:keys,dt:1/60});}return G.eval('state')==='play'?'':G.eval('crash.ground')?'ground':'something else';};
 for(const k of ['ArrowUp','ShiftLeft'])for(const y of [10,21,45,75])for(const v of [8,14,30]){const what=k+' from '+y+' m at '+v+': ';
  if(fall(y,v,[k],99,[])!=='ground')return what+'held, and nothing happened';if(y>10)for(const then of [[],['ArrowDown']])if(fall(y,v,[k],.15,then))return what+(then.length?'pulled up':'let go')+' in time, and it was over all the same';}
 for(const y of [2,5,20])for(const v of [6,14,35])if(fall(y,v,[],99,[]))return 'hands off from '+y+' m at '+v;});
test('a net pulls the bird down but does not kill by itself: nose up or hands off it lives at every height, held down it is over',()=>{
 for(const secs of [1.4,2.3])for(const y of [2.5,4,9,14])for(const [keys,over] of [[[],false],[['ArrowDown'],false],[['ArrowUp'],true]]){
  const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y='+y+';snare('+secs+')');for(let i=0;i<300&&G.eval('state')==='play';i++)G.step({keys,dt:1/60});
  if((G.eval('state')!=='play')!==over)return secs+' s at '+y+' m, '+(keys[0]||'hands off')+': '+G.eval('state');}});
// ---- the hawk (js/hawk.js, js/blow.js)
const hawked=(seed,y,more='')=>{const G=load({root,seed});G.start();G.eval(open.replace('updateHawk=()=>{};','')+'traffic=()=>{cars.length=0;};updateThreats=()=>{};updateTanks=()=>{};updateEvent=()=>{};wanted=3;bird.y='+y+';bird.angle='+seed+';'+more);for(let i=0;i<20;i++)G.step({keys:[],dt:1/60});return G;};
test('the hawk: a blow costs one feather and does not kill by itself: hands off the bird lives at every height, and steers again when it lets go',()=>{
 for(let k=0;k<24;k++){const y=5+k%8,G=hawked(k+1,y),n=JSON.stringify([Math.sin(k),-.55,Math.cos(k)]);G.eval('shield=0;strike(hawk,bird,'+n+')');let low=99,most=0;
  if(G.eval('feathers')!==2||G.eval('heldBy(bird)')<1)return 'at '+y+' m: '+G.eval('feathers')+' feathers left';
  for(let i=0;i<60*11&&G.eval('state')==='play';i++){G.step({keys:[],dt:1/60});low=Math.min(low,G.eval('bird.y'));most=Math.max(most,G.eval('plume.length'));if(i===150&&G.eval('hawk&&hawk.mode==="grip"||bird.grip>0||heldBy(bird)>0'))return 'it never lets go';if(i===300)G.eval('wanted=0;');}
  if(G.eval('state')!=='play'||low<2||G.eval('feathers')!==2)return 'at '+y+' m: '+G.eval('state')+', lowest '+low.toFixed(1)+' m, '+G.eval('feathers')+' feathers';
  if(most>90||most<45||G.eval('plume.length'))return most+' loose feathers, '+G.eval('plume.length')+' still there afterwards';}});
test('the hawk: a bird that flies straight on is hit, one that swerves in the very last moment gets away',()=>{let hit=0,away=0;const n=12;
 for(let k=0;k<n;k++)for(const swerve of [false,true]){const G=hawked(k+1,24,'');G.eval('hawk.mode="lock";hawk.t=.3;');let i=0;for(;i<600&&!G.eval('hawk.near')&&G.eval('feathers')===3;i++)G.step({keys:[],dt:1/60});
  if(!G.eval('hawk.near'))return 'no last moment in attack '+k;for(i=0;i<120&&G.eval('hawk.mode')==='stoop';i++)G.step({keys:swerve?[k%2?'ArrowRight':'ArrowLeft']:[],dt:1/60});
  if(swerve)away+=G.eval('feathers')===3;else hit+=G.eval('feathers')===2;}
 return hit===n&&away>=n*.8?'':hit+' of '+n+' hit, '+away+' got away';});
test('the hawk: with the last feather it carries the bird off over the roofs, and the flight ends as after any crash',()=>{
 const G=hawked(5,12,'feathers=1;');G.eval('shield=0;strike(hawk,bird,[0,-.5,.8])');if(G.eval('state')!=='crash'||!G.eval('!!crash.haul'))return 'state '+G.eval('state');
 let t=0,top=0;for(;t<12&&G.eval('state')==='crash';t+=1/60){G.step({keys:[],dt:1/60});top=Math.max(top,G.eval('bird.y'));}
 return G.eval('state')==='end'&&t<6&&top>14&&G.eval('plume.length')<=90?'':G.eval('state')+' after '+t.toFixed(1)+' s, highest '+top.toFixed(1)+' m';});
// ---- the missions (js/goals.js). A flight here is only its numbers.
const career=(G,flights)=>flights.map(f=>{G.eval('reset();state="play";elapsed=30;Object.assign(run,'+JSON.stringify(f.run||{})+');points='+(f.points||0)+';bestCombo='+(f.combo||0)+';carsHit='+(f.cars||0)+';wanted='+(f.wanted||0)+';checkFeats();finish("a","b","c")');return G.eval('goals.now.map(m=>m.k+m.n+":"+m.p+":"+m.a).join(" ")+" | "+goals.done');});
test('missions: totals add up, one flight has to do the others, what is done gives way, nothing counts twice',()=>{const store={},G=load({root,store}),a=career(G,[{run:{people:3},combo:2},{run:{people:1},combo:2},{run:{people:4,low:1},combo:3}]);
 const want=['people5:3:1 combo3:0:1 low1:0:1 | 0','people5:4:2 combo3:0:2 low1:0:2 | 0','cars4:0:0 points200:0:0 statue1:0:0 | 3'];if(a.join()!==want.join())return a.join(', ');
 const H=load({root,store});return H.eval('goals.done+goals.now.map(m=>m.k).join()')==='3cars,points,statue'?'':'forgotten: '+H.eval('JSON.stringify(goals)');});
test('missions: leaving in the middle of a flight keeps what was done, once',()=>{const store={},G=load({root,store});G.eval('reset();state="play";elapsed=30;run.people=3;save.put("goals",goalsSoFar());run.people=4;save.put("goals",goalsSoFar())');const p=load({root,store}).eval('goals.now[0].p');G.eval('checkFeats();finish("a","b","c")');const q=load({root,store}).eval('goals.now[0].p');
 G.eval('reset();state="play";run.people=1;checkFeats();');const r=load({root,store});return p===4&&q===4&&r.eval('goals.done+goals.now[0].k')==='1cars'?'':[p,q,r.eval('goals.done+goals.now[0].k')].join();});
test('missions: a hard one is swapped after four tries, a trick comes back later, a total never goes',()=>{const G=load({root}),a=career(G,Array(4).fill({}));if(a[2]!=='people5:0:3 combo3:0:3 low1:0:3 | 0'||a[3]!=='people5:0:4 points200:0:0 statue1:0:0 | 0')return a.join(', ');
 const seen=new Set();for(let i=0;i<200;i++)seen.add(career(G,[{}])[0].split(' ')[2].split(':')[0]);return seen.size===17?'':[...seen].join();});
test('missions: 300 flights by a beginner and a master: always three, never one that is done from the start or out of reach, the level only rises',()=>{for(const k of [0,1,9]){const G=load({root});let level=0;for(let i=0;i<300;i++){const r=k*(1+i%3);career(G,[{run:{people:3*r,low:r,dives:r,alarms:r,stars:r,statue:+(r>5),guests:+(r>9),near:1},points:90*r,combo:1+r,cars:r,wanted:Math.min(5,r>>1)}]);
  const bad=G.eval('(()=>{reset();const l=levelNow(),b=goals.now.find((m,i)=>!Number.isInteger(m.n)||m.n<1||m.n>1e6||goalSum(m,i)>=m.n||/undefined|NaN/.test(goalText(m,i)));return b?JSON.stringify(b):goals.now.length!==3||!l.title||l.got>=l.cost?"level "+JSON.stringify(l):l.l;})()');if(typeof bad==='string')return bad+' in flight '+i;if(bad<level)return 'level '+level+' to '+bad;level=bad;}
  if(level<[1,8,40][[0,1,9].indexOf(k)])return 'level '+level+' after 300 flights of '+k;}});
test('the level: one mission to the first step, two to each of the next three, then three',()=>{const G=load({root});const a=[0,1,2,3,5,7,9,10,13].map(n=>G.eval('levelNow('+n+').l')).join();return a==='1,2,2,3,4,5,5,6,7'?'':a;});
test('a person who is hit again pays nothing more',()=>{const G=load({root});G.start();G.step();return G.eval(`(()=>{const h=people.find(h=>!h.fixed);bird.y=60;const hit=()=>{const p={x:h.x,y:h.y+2,z:h.z,vx:0,vy:-9,vz:0,age:0,end:1,alt:12,spread:1,seed:1,r:.1};drops.push(p);simulate(1/120);simulate(1/120);simulate(1/120);simulate(1/120);};hit();const a=hits;hit();hit();return a===1&&hits===1?'':'hits '+a+' then '+hits;})()`);});
test('a crash that the player had no part in pays nothing',()=>{const G=load({root});G.start();G.step();return G.eval(`(()=>{const [a,b]=cars.filter(c=>!c.parked);const tank={x:a.x,z:a.z,yaw:0,hp:14,splats:[],ax:0,dir:1,turret:0,cool:9,aim:0,speed:0,mode:'drive',plan:null,pitch:0,roll:0,recoil:0,exhaust:0,fired:-9};tanks=[tank];wanted=5;tankWait=99;updateTanks(1/60);if(!wrecks.has(a.id))return 'the tank missed';crashCar(b,a);return points?points+' points for a car that a tank ran over':'';})()`);});
test('nothing survives from one flight into the next',()=>{const G=load({root});G.start();const s="JSON.stringify([bird,points,hits,combo,wanted,feathers,shield,carsHit,drops,stains,thrown,tanks,hawk,events,popups,feed,tank,chiliUntil,slowmo,shake,run,scored.size,fallen.size,wrecks.size,alarms.size,lag.size])",a=G.eval(s);G.eval('points=3600;wanted=5;bird.y=40');for(let i=0;i<1200;i++)G.step({keys:i%200<100?['Space','ArrowLeft']:['ShiftLeft']});G.eval('state="end"');G.start();return G.eval(s)===a?'':'state differs';});
// ---- the hawk, as it is drawn
test('the hawk: a span of about four metres, claws on the back it holds, only plain numbers to remember, and never a number that is not one',()=>{const G=load({root});G.start();G.step();return G.eval(`(()=>{
 const b=bird,s=Math.sin(b.angle),c=Math.cos(b.angle),out=[];b.y=60;
 for(const [mode,tuck,dy,dz] of [['circle',0,40,-60],['lock',0,40,-60],['stoop',1,9,-9],['stoop',1,1.2,-1.4],['grip',0,.85,-.15],['grip',0,.75,-.52],['climb',0,3,9],['climb',0,.1,0]]){
  hawk={x:b.x+s*dz,y:b.y+dy,z:b.z+c*dz,vx:s*14,vy:mode==='stoop'?-20:0,vz:c*14,mode,t:1,orbit:0,flap:0,miss:9,tuck,dread:0,beat:0,size:2.3,bank:.1,yaw:b.angle};
  let wide=0;for(let i=0;i<90;i++){moveHawk(hawk,1/60);drawHawk();const P=hawkBird.rows,bad=P.findIndex(v=>!Number.isFinite(v));if(bad>=0)return mode+': row '+(bad>>2)+' is '+P[bad];wide=Math.max(wide,P[24*4]+P[37*4]);
   if(mode==='grip'&&i>20)for(const o of [8,11]){const f=[0,1,2].map(r=>P[r*4]*P[o*4]+P[r*4+1]*P[o*4+1]+P[r*4+2]*P[o*4+2]+P[r*4+3]),far=Math.hypot(f[0]-b.x,f[1]-b.y-.17,f[2]-b.z);if(far>.3)return 'the foot is '+far.toFixed(2)+' m from the back';}}
  if(mode==='circle'&&(wide<3.6||wide>4.2))return 'span '+wide.toFixed(2);
  const odd=Object.entries(hawk).find(([k,v])=>k!=='mode'&&typeof v!=='number');if(odd)return odd[0]+' is no number';
  const q=hawkClaw(hawk,{});if(!(Math.hypot(q.x-hawk.x,q.y-hawk.y,q.z-hawk.z)<1.2))return 'claw '+JSON.stringify(q);}
 hawk=null;return '';})()`);});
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
test('damaged values in the browser memory cannot stop the start',()=>{for(const k of ['scores','look','stats','feats','vol','best','flights','quality','autoLevel','lookTold','name','goals'])for(const v of ['null','{}','[]','[null]','x','-5','1e99','""','{"done":-1,"now":[1,{"k":"constructor","n":2},{"k":"low","n":"x"}],"later":[["low"],5],"log":[7]}']){try{const G=load({root,store:{['fagelbajs.'+k]:v}});G.start();G.eval('points=50;finish("a","b","c");saveScore("T");goalPanel();levelNow()');}catch(e){return k+' = '+v+': '+e.message;}}});
