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
const test=(name,f)=>{const k=count++;if(process.env.ONLY&&!name.includes(process.env.ONLY))return; // ONLY="small things" node test/run.js: just those
 if(Atomics.compareExchange(workerData.taken,k,0,1))return;let e='';try{e=f()||'';}catch(x){e=x.message;}parentPort.postMessage([k,(e?'FAIL ':'ok   ')+name+(e?'  -> '+e:''),e?1:0]);};
const js=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/src="\.\/(js\/[\w.-]+)(\?v=[\w.]+)?"/g)],src=f=>fs.readFileSync(path.join(root,f),'utf8');
const open="block=(o=>(i,j)=>({...o(i,j),blds:[],trees:[],chili:null}))(block);balloons=()=>[];updateHawk=()=>{};updateEvent=()=>{};thingAt=()=>null;";
// ---- the files
test('every script parses, and no name is declared twice across the files',()=>{new vm.Script(js.map(m=>src(m[1])).join('\n;\n'));});
test('no code swallowed by a comment',()=>js.flatMap(m=>src(m[1]).split('\n').map((l,i)=>[m[1]+':'+(i+1),l.replace(/https?:\/\//g,'')]).filter(([,l])=>/\/\/.*\w\([^)]*\);\s*(\w|$)/.test(l))).map(q=>q[0]).join(' '));
test('every script and the style sheet carry the same version (?v=)',()=>{const v=new Set(js.map(m=>m[2]));v.add((fs.readFileSync(path.join(root,'index.html'),'utf8').match(/style\.css(\?v=[\w.]+)?/)||[])[1]);return v.size===1&&!v.has(undefined)?'':'versions: '+[...v].join(', ');});
// ---- the city
// What the city is dressed up with may only be added to: houses, trees, people and chilis stay where they were, down to the last decimal.
test('two hundred blocks are the same as when the districts were laid out',()=>{const G=load({root}),old=['key','i','j','x','z','type','blds','trees','lamps','tables','stalls','benches','folk','parked','statue','chili','air','extra'];let h=2166136261;
 for(let j=-5;j<5;j++)for(let i=-10;i<10;i++){const b=G.eval(`block(${i},${j})`),s=JSON.stringify(old.map(k=>b[k]===undefined?null:b[k]));for(let k=0;k<s.length;k++)h=Math.imul(h^s.charCodeAt(k),16777619);}
 return h>>>0===1501010140?'':'now '+(h>>>0);});
// The models in props.js, with a stand-in for the class that builds them.
const props=()=>{const core=src('js/core.js'),pick=(from,to)=>core.slice(core.indexOf(from),core.indexOf(to,core.indexOf(from)));
 return new Function('STRIDE',pick('const clamp=','\n')+'\n'+pick('function hash(','\n')+'\n'+src('js/props.js').split('// The trees stand in meshes of their own')[0]+'\nreturn {treeMesh,treeRise,treeKind,CROWN};')(12);};
test('the crown of every tree model is the ball that the rules crash the bird into, give or take a few leaves',()=>{const P=props(),rule=src('js/game.js');
 if(!rule.includes('cy=4.3*s*(.9+.25*seed)')||!rule.includes('d<2.05*s+.2'))return 'the rule in game.js has changed: look at CROWN and treeRise in props.js';
 if([[1,0],[1.7,.4],[.6,.99]].some(([s,seed])=>Math.abs(P.CROWN[0]*s+P.treeRise(s,seed)-4.3*s*(.9+.25*seed))>1e-9))return 'at another height';
 for(const kind of [0,1,2]){const h=[.64,.88,1.36][kind],{v}=P.treeMesh(kind),mid=[];for(let i=0;i<v.length;i+=12)if(v[i+11]===1){const p=v.slice(i,i+3),l=Math.hypot(...p);mid.push(p.map(x=>x*(1-.5*h/l)));} // (a cluster is h wide each way and drawn half of that further in: see TREE_VS; the last model is only drawn from far away)
  for(let n=0;n<60;n++){const y=1-2*(n+.5)/60,a=n*2.4,r=Math.sqrt(1-y*y),d=[r*Math.cos(a),y,r*Math.sin(a)],far=Math.max(...mid.map(p=>p[0]*d[0]+p[1]*d[1]+p[2]*d[2]))+.7*h;
   if(far<(kind<2?1.7:1.6)||far>2.75)return 'model '+kind+' reaches '+far.toFixed(2)+' towards '+d.map(v=>v.toFixed(1));}}});
// ---- the rules
test('houses: nothing on a roof over 1.2 m, over the edge or inside a tower, nothing on a wall that sticks out a metre, the same every time, and the block is left as it was',()=>{
 const s=src('js/houses.js'),G=load({root});return G.eval('var rgb=c=>c,WHITE=[1,1,1];'+s.slice(s.indexOf('const WALL='),s.indexOf('// How far off')).replace(/^const /gm,'var ')+s.slice(s.indexOf('function hangOn('),s.indexOf('// ---- The models.'))+`(()=>{const bad=[];let n=0;
  for(let i=-7;i<7;i++)for(let j=-7;j<7;j++){const b=block(i,j),was=JSON.stringify(b);let h=null,all='';const put=(list,x,y,z,yaw,sx,sy,sz,col,mat,a0,a1=0,a2=0)=>{all+=[list,x,y,z,sx,sy,sz,a0];n++;
    if(list==='house'||list==='plain'){h=b.blds.find(o=>o[0]===x&&o[1]===z);if(!h||h[2]!==sx||h[3]!==sz||h[4]!==sy)bad.push('size '+[i,j]);}
    else if(list==='roofs'||list==='more'){const t=b.blds.find(o=>o!==h&&o[4]>h[4]&&x+sx>o[0]&&x<o[0]+o[2]&&z+sz>o[1]&&z<o[1]+o[3]);
     if(y+sy+sz*Math.abs(Math.sin(a2))-roofTop(h,x+sx/2,z+sz/2)>1.2||x<h[0]||z<h[1]||x+sx>h[0]+h[2]||z+sz>h[1]+h[3]||t)bad.push(list+' '+[i,j,x-h[0],z-h[1],sy].map(v=>+v.toFixed(2)));}
    else if(list==='near'&&Math.min(sx,sz)>=1)bad.push('sticks out '+[i,j]);};
   dressBlock(b,put);const first=all;all='';dressBlock(b,put);if(all!==first)bad.push('differs '+[i,j]);if(JSON.stringify(b)!==was)bad.push('changed '+[i,j]);}
  return n<3000?'only '+n+' things':bad.slice(0,5).join(' | ');})()`);});
test('60 s of random play from 12 places: no exception, no NaN, stars always follow the points',()=>{
 for(let n=1;n<=12;n++){const G=load({root,seed:n*977});G.start();G.eval(`bird.x=${(n%5)*42*7};bird.z=${n*42*3};bird.y=30;points=${n%3*1800};addPoints(1)`);let r=n;const rnd=()=>(r=r*16807%2147483647)/2147483647;let k=[];
  for(let i=0;i<3600;i++){if(i%15===0)k=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','Space','Space','KeyQ'].filter(()=>rnd()<.35);G.step({keys:k,dt:[1/60,1/30,1/20,1/120][n%4]});
   if(i%60===0){const q=G.snap(),bad=Object.entries(q).filter(([,v])=>typeof v==='number'&&!Number.isFinite(v)).map(q=>q[0]);if(bad.length)return 'start '+n+', frame '+i+': '+bad;const lv=G.eval('thresholds.filter(t=>points>=t).length');if(q.wanted!==lv)return 'stars '+q.wanted+' at '+q.points+' points';if(q.state==='end')break;}}}});
test('a flight has no time limit',()=>{const G=load({root});G.start();G.eval(open+'bird.y=60');for(let i=0;i<2000;i++)G.step({dt:1/20});const q=G.snap();return q.state==='play'&&q.t>90?'':q.state+' after '+q.t.toFixed(0)+' s';});
test('the last moment of a flight counts, and no key is left pressed',()=>{const G=load({root});G.start();G.eval(open+'bird.y=60;hits=1;run.low=1;slipTick=1');G.step({keys:['Space']});G.eval('finish("a","b","c")');const a=G.eval('[done.has("first"),goals.done,keys.size]');return a.join()==='true,1,0'?'':'feat saved: '+a[0]+', missions: '+a[1]+', keys held: '+a[2];});
test('a wall: brushing it costs a feather and the bird flies on beside it; head on, or on the last feather, it is over',()=>{for(const [deg,speed,left,over] of [[20,14,3,0],[40,14,3,0],[58,14,3,0],[25,24,2,0],[89,14,3,1],[45,24,3,1],[20,14,1,1]]){const G=load({root});G.start();
 G.eval('run.wall=null;for(let j=1;j<12&&!run.wall;j++)for(let i=-3;i<4&&!run.wall;i++)for(const q of block(i,j).blds)if(q[4]>15&&q[3]>16&&!block(i,j).trees.some(t=>t[0]<q[0])){run.wall=q;break;}feathers='+left+';bird.angle='+deg*Math.PI/180+';bird.speed='+speed+';bird.y=9;bird.x=run.wall[0]-.3-Math.sin(bird.angle)*'+speed*.3+';bird.z=run.wall[1]+run.wall[3]*.35-Math.cos(bird.angle)*'+speed*.3);
 let inside=0;for(let i=0;i<90&&G.snap().state==='play';i++){G.step({dt:1/60});inside+=+G.eval('state==="play"&&solid(bird.x,bird.y,bird.z,.2)');}const [state,f,x]=G.eval('[state,feathers,bird.x-run.wall[0]]'),what=deg+' degrees at '+speed+' with '+left+': ';
 if(over?state!=='crash':state!=='play'||f!==left-1||inside||x>-.2)return what+state+', '+f+' feathers, '+inside+' steps inside, '+x.toFixed(1);}});
test('the ground: held down it is over at every height and speed, let go or pulled up as soon as the ring turns red it is not, let go half a second later it is, and hands off never lands',()=>{
 const fall=(y,v,keys,after,then)=>{const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y='+y+';bird.speed='+v);let red=0,i=0;for(;i<420&&G.eval('state')==='play';i++){if(!red&&G.eval('bird.late>0'))red=i+1;G.step({keys:red&&i>=red+after*60?then:keys,dt:1/60});}return G.eval('state')==='play'?'':G.eval('crash.ground')?'ground':'something else';};
 for(const k of ['ArrowUp','ShiftLeft+ArrowUp'])for(const y of [10,21,45,75])for(const v of [8,14,30]){const what=k+' from '+y+' m at '+v+': ';
  if(fall(y,v,k.split('+'),99,[])!=='ground')return what+'held, and nothing happened';if(y>10&&fall(y,v,k.split('+'),.5,[])!=='ground')return what+'let go much too late, and nothing happened';if(y>21||y>10&&v<30)for(const then of [[],['ArrowDown']])if(fall(y,v,k.split('+'),.1,then))return what+(then.length?'pulled up':'let go')+' in time, and it was over all the same';}
 for(const then of [['ShiftLeft'],['ShiftLeft','ArrowDown']])for(const y of [45,75])if(fall(y,20,['ShiftLeft','ArrowUp'],.1,then))return 'with Shift still held it cannot get out of a dive from '+y+' m: '+then;
 for(const y of [2,5,20])for(const v of [6,14,35])for(const k of [[],['ShiftLeft']])if(fall(y,v,k,99,k))return (k[0]||'hands off')+' from '+y+' m at '+v;});
test('a turn: the bird leans first and its weight comes after, more so the faster it goes; it costs speed, and it slides on when the player lets go',()=>{
 const turn=v=>{const G=load({root,seed:3}),fast=v>20?['ShiftLeft']:[];G.start();G.eval(open+'bird.y=60;bird.speed='+v);for(let i=0;i<(v>20?70:20);i++)G.step({keys:fast});
  const a0=G.eval('bird.angle'),v0=G.eval('bird.speed'),out={};let i=0;for(;i<300&&G.eval('bird.angle')-a0<Math.PI/2;i++){G.step({keys:[...fast,'ArrowRight']});if(i===8){out.bank=G.eval('bird.bank')*57.3;out.early=(G.eval('bird.angle')-a0)*57.3;out.nose=G.eval('bird.crab')*57.3;}}
  out.secs=i/60;out.lost=v0-G.eval('bird.speed');const a1=G.eval('bird.angle');for(let k=0;k<60;k++)G.step({keys:fast});out.on=(G.eval('bird.angle')-a1)*57.3;return out;};
 const slow=turn(14),fast=turn(28),say=q=>JSON.stringify(q,(k,x)=>typeof x==='number'?+x.toFixed(1):x);
 if(slow.bank<12||slow.nose<2)return 'nothing is seen to happen in the first moment: '+say(slow);
 if(fast.early>4||fast.secs<1.35*slow.secs||fast.secs>2.6)return 'the weight is not there: '+say(slow)+' '+say(fast);
 if(fast.lost<2.5||slow.lost>1)return 'what it costs: '+say(slow)+' '+say(fast);
 if(slow.on<8||fast.on<10)return 'stops dead: '+say(slow)+' '+say(fast);});
test('nothing helps: it goes as low as it is steered and stays there, and it flies straight into a wall that the player does nothing about',()=>{
 for(const [y,v] of [[1,14],[.7,30],[1.5,8]]){const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y='+y+';bird.speed='+v);for(let i=0;i<300;i++){G.step({dt:1/60});const h=G.eval('bird.y');if(G.eval('state')!=='play'||Math.abs(h-y)>.45)return 'hands off at '+y+' m and '+v+' m/s it is at '+h.toFixed(2)+' m after '+i+' pictures, '+G.eval('state');}}
 const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y=6;bird.speed=14');let low=9;for(let i=0;i<240&&low>1.1;i++){G.step({keys:G.eval('bird.y+bird.vy*.42')>.8?['ArrowUp']:[],dt:1/60});low=G.eval('bird.y');}for(let i=0;i<120;i++)G.step({dt:1/60});if(G.eval('state')!=='play'||G.eval('bird.y')>1.8)return 'let go near the street: '+G.eval('state')+' at '+G.eval('bird.y').toFixed(2)+' m';
 for(const keys of [[],['ShiftLeft']]){const G=load({root});G.start();G.eval('let w=null;for(let j=1;j<12&&!w;j++)for(let i=-3;i<4&&!w;i++)for(const q of block(i,j).blds)if(q[4]>15&&q[3]>16&&!block(i,j).trees.some(t=>t[0]<q[0])){w=q;break;}bird.angle=70*Math.PI/180;bird.speed=14;bird.y=11;bird.x=w[0]-9;bird.z=w[1]+w[3]*.35-3');let most=0;for(let i=0;i<90&&G.eval('state==="play"&&feathers===3');i++){G.step({keys,dt:1/60});if(G.eval('state==="play"&&feathers===3'))most=Math.max(most,Math.abs(G.eval('bird.bank')),Math.abs(G.eval('bird.angle')-70*Math.PI/180));}if(G.eval('state==="play"&&feathers===3'))return 'missed the wall';if(most>.03)return 'leans or turns '+most.toFixed(2)+' by itself before the wall';}});
test('no two files have a function of the same name (all share one scope, the last one would win without a word)',()=>{const fs=require('fs'),path=require('path'),dir=path.join(root,'js'),seen={},twice=[];
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')))for(const m of fs.readFileSync(path.join(dir,f),'utf8').matchAll(/^(?:async )?function\*? ([\w$]+)/gm)){if(seen[m[1]])twice.push(m[1]+' in '+seen[m[1]]+' and '+f);seen[m[1]]=f;}
 return twice.join(', ');});
test('chili: thrown forwards in thrusts, twice the ring, the rump down and it keeps its height; afterwards all is as before',()=>{const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y=30;bird.speed=14');for(let i=0;i<30;i++)G.step({dt:1/60});
 const ring=G.eval('hitRadius(bird.y)*bird.spread');G.eval('eatChili({key:"x"})');let top=0,ups=0,was=14,rising=false,wide=0,low=99,gush=[1,0];for(let i=0;i<600;i++){G.step({dt:1/60});const [v,r,y,g]=G.eval('[bird.speed,hitRadius(bird.y)*bird.spread,bird.y,bird.gush]');if(!rising&&v>was+2){rising=true;ups++;}if(rising&&v<was)rising=false;was=rising?Math.max(was,v):Math.min(was,v);top=Math.max(top,v);wide=Math.max(wide,r);low=Math.min(low,y);if(i>60)gush=[Math.min(gush[0],g),Math.max(gush[1],g)];}
 if(top<30||top>40||ups<4)return 'top speed '+top.toFixed(1)+' in '+ups+' thrusts';if(wide<1.9*ring)return 'the ring is '+(wide/ring).toFixed(2)+' times as wide';if(low<28)return 'down at '+low.toFixed(1)+' m';if(gush[0]>.4||gush[1]<.9)return 'always as hard: '+gush;
 for(let i=0;i<420;i++)G.step({dt:1/60});const [v,s,q]=G.eval('[bird.speed,bird.spread,bird.squirm]');return v<20&&s<1.1&&q<.01?'':'seven seconds later '+v.toFixed(1)+' m/s, spread '+s.toFixed(2)+', cramp '+q.toFixed(2);});
test('speed mode comes in two waves: a kick at once, a breath, and then a sprint that pulls harder and harder; a hard turn spills it, and a few seconds after it is all over',()=>{
 const G=load({root,seed:3}),v=()=>G.eval('bird.speed'),go=(s,...keys)=>{for(let i=0;i<Math.round(s*60);i++)G.step({keys,dt:1/60});return v();},S='ShiftLeft';G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y=30;bird.speed=14');
 const a=go(.4,S),b=go(.5,S),c=go(.5,S),d=go(.6,S),e=go(1,S),y=G.eval('bird.y'),say=[a,b,c,d,e].map(q=>q.toFixed(1)).join(' ')+' m/s, '+y.toFixed(1)+' m';if(a<22||b-a>3||d-c<1.6*(c-b)||e<35.5||e>38||y<17)return say;
 const t=go(1.4,S,'ArrowRight');if(t>33.5)return 'still '+t.toFixed(1)+' m/s after a hard turn';go(2.5,S);const q=go(4.5);if(q>24)return 'still '+q.toFixed(1)+' m/s afterwards';
 let top=0;for(let i=0;i<9;i++){top=Math.max(top,go(.2,S));go(.2);}return top<25?'':'tapping it gives '+top.toFixed(1)+' m/s';});
test('in a net the bird falls fast: nose up at once it only just lives, from 7 m in a thrown net and 13 m in a tank\'s, lower down or hands off it is over, and it does not shoot up again',()=>{
 for(const [secs,dies,lives] of [[1.4,4,7],[2.3,10,13]])for(const [y,late,over] of [[dies,0,true],[lives,0,false],[lives,.7,true],[lives+6,.7,false],[lives,99,true]]){
  const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y='+y+';snare('+secs+')');for(let i=0;i<300&&G.eval('state')==='play';i++)G.step({keys:i>=late*60?['ArrowDown']:[],dt:1/60});
  if((G.eval('state')!=='play')!==over)return secs+' s at '+y+' m, nose up after '+late+' s: '+G.eval('state');if(over&&G.eval('crash.cause')!=='Nätet vann.')return 'the cause is '+G.eval('crash.cause');}
 {const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y=40;snare(1.4)');for(let i=0;i<180;i++)G.step({keys:['ArrowDown'],dt:1/60});if(G.eval('bird.y')>41)return 'two seconds after the net it is already at '+G.eval('bird.y').toFixed(1)+' m';}
 const G=load({root,seed:3});G.start();G.eval(open+'traffic=()=>{cars.length=0;};updateThreats=()=>{};bird.y=60;snare(1.4)');for(let i=0;i<60;i++)G.step({keys:[],dt:1/60});return G.eval('bird.vy')<-12&&G.eval('bird.y')<54?'':'after a second it falls only '+(-G.eval('bird.vy')).toFixed(1)+' m/s';});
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
// ---- The plan of the city, and what happens in it.
test('the river: every bridge has water under it and dry land at both ends, no car drives in the water, and no boat hits a quay',()=>{const G=load({root,seed:3});G.start();
 const plan=G.eval(`(()=>{let wrong=0,long=0;for(const b of bridges){const at=u=>b.east?[(b.col*42)+8+u,b.row*42]:[b.line*42,b.row*42+8+u];if(b.n>1)long++;if(!(b.long>20&&b.crest>1))wrong++;}
  let wet=0,rail=0;for(let i=0;i<64;i++)for(let j=0;j<64;j++)if(blockType(i,j)===4)wet++;return {bridges:bridges.length,long,wrong,blocks:wet};})()`);
 const run=G.eval(`(()=>{updateThreats=updateHawk=updateEvent=()=>{};let wet=0,high=0,boatsSeen=0,aground=0;for(const [x,z] of [[25,1.5],[9,7.5],[20,36.5],[42,5.5]])for(let k=0;k<200;k++){elapsed+=.05;trafficClock+=.05;Object.assign(bird,{x:x*42,z:z*42,y:30});traffic();gather(.05);
  for(const c of cars){const d=deckAt(c.x,c.z);if(d===null&&overWater(c.x,c.z))wet++;if(d!==null&&Math.abs((c.y||0)-d)>.35)high++;}for(const b of boats){boatsSeen++;if(!overWater(b.x,b.z))aground++;}}return {wet,high,boatsSeen,aground};})()`);
 return plan.bridges>50&&plan.long>=2&&!plan.wrong&&plan.blocks>100&&!run.wet&&!run.high&&run.boatsSeen>100&&!run.aground?'':JSON.stringify({...plan,...run});});
test('the harbour lies by the water and not in the middle of town, and every crane has a ship that fits at its quay',()=>{const G=load({root});return G.eval(`(()=>{let ships=0,cranes=0;
  for(const [,m] of landmarkOf)if(m===ZONE.port)cranes++;
  for(let i=0;i<CITY;i++)for(let j=0;j<CITY;j++){const b=block(i,j),at=' at '+i+','+j;
   if(b.type!==4&&zoneOf(i,j)===ZONE.port){let near=9;for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++)if(blockType(i+a,j+c)===4)near=Math.min(near,Math.max(Math.abs(a),Math.abs(c)));if(near>2)return 'a harbour without water'+at;
    for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)if(zoneOf(i+a,j+c)===ZONE.high)return 'containers beside the towers'+at;}
   else if(b.extra.some(e=>e[0]==='container'||e[0]==='gantry'))return 'containers outside the harbour'+at;
   for(const [name,x,,z] of b.extra){const f=freighters.find(f=>f.name===name);if(!f)continue;ships++;
    for(let u=-1;u<=1.001;u+=.05)for(const w of [-1,1]){const X=x+u*(f.L/2-.2),Z=z+w*(f.W/2-.1)*(Math.abs(u)>.8?.5:1);if(!overWater(X,Z))return name+' on land'+at;if(deckAt(X,Z)!==null)return name+' under a bridge'+at;}}}
  return cranes<8?cranes+' cranes':ships!==cranes?ships+' ships for '+cranes+' cranes':'';})()`);});
test('everybody has clothes and something to say, on the boats and in the blocks',()=>{const G=load({root,seed:6});G.start();
 return G.eval(`(()=>{const bad=new Set(),look=h=>{if(!/^#[0-9a-f]{6}$/i.test(h.c)||!(h.base>0)||h.label===undefined&&h.base>10||h.shout===undefined&&h.label&&!/GÄST/.test(h.label))bad.add(h.label+' '+h.c+' '+h.shout);};
  for(let n=-12;n<12;n++)for(let kind=0;kind<5;kind++){const b={id:'x',kind,n};boatCrew(b);b.crew.forEach(look);}
  for(let i=-32;i<32;i++)for(let j=-32;j<32;j++)block(i,j).folk.forEach(look);return [...bad].slice(0,4).join(', ');})()`);});
test('bridges, landmarks and quays: nothing they push the bird with is anything but a number',()=>{const G=load({root,seed:4});G.start();
 return G.eval(`(()=>{const bad=[];bridges.forEach((b,n)=>{for(const q of bridgeFrame(b))if(q.some(v=>!isFinite(v))||Math.hypot(q[3]-q[0],q[4]-q[1],q[5]-q[2])<1e-6)bad.push('beam of bridge '+n);});
  const marks=[];for(let i=0;i<64;i++)for(let j=0;j<64;j++){const b=block(i,j);if(b.mark||b.air.length||b.type===4)marks.push([i,j]);}
  let hits=0;for(let k=0;k<60000&&bad.length<5;k++){const [i,j]=marks[k%marks.length],x=(i+Math.random()*1.3-.15)*42,z=(j+Math.random()*1.3-.15)*42,y=-2.5+(k%3?14:44)*Math.random();Object.assign(bird,{x,y,z});
   for(const s of [contact(.28),frameHit(x,y,z,.26),wheelHit(x,y,z,.28)])if(s){hits++;if(![...s.n,s.depth??0].every(isFinite)||Math.abs(Math.hypot(...s.n)-1)>.01)bad.push([i,j,y.toFixed(1),s.cause,s.n].join(' '));}}
  return hits<2000?'only '+hits+' hits':bad.slice(0,5).join(' | ');})()`);});
for(const kind of ['demo','konsert','parad','bilsalong','lopp'])test('event '+kind+': starts out of sight, keeps clear of traffic, who is hit stays put, enough hits pay the bonus and send the rest running, and then it is gone',()=>{const G=load({root,seed:5});G.start();
 const r=G.eval(`(()=>{updateThreats=updateHawk=updateTanks=()=>{};let ok=false,tries=0;elapsed=30;bird.y=40;for(;tries<60&&!ok;tries++){bird.x+=42;ok=startEvent('${kind}');}if(!ok)return {ok};const e=events[0],hidden=!eventSeen(e);startEvent=()=>false;inSight=()=>true;
  let inside=0,moved=0,most=0,ran=0;const at=new Map(),p0=points;
  for(let k=0;k<1000;k++){elapsed+=.08;trafficClock+=.08;bird.x=e.x+25;bird.z=e.z+5;traffic();gather(.08);updateEvent(.08);const crew=people.filter(h=>h.event);most=Math.max(most,crew.length);
   if(e.road&&!e.fled)for(const c of cars)if(!c.parked)for(const h of crew)if(!scored.has(h.id)){const s=Math.sin(c.yaw),o=Math.cos(c.yaw),dx=h.x-c.x,dz=h.z-c.z;if(Math.abs(dx*o-dz*s)<1&&Math.abs(dx*s+dz*o)<(c.bus?5:2.2))inside++;}
   for(const h of crew)if(scored.has(h.id)){const w=at.get(h.id);if(w&&Math.hypot(w[0]-h.x,w[1]-h.z)>.01)moved++;at.set(h.id,[h.x,h.z]);}else if(e.fled&&h.running)ran++;
   if(k>150&&k%25===0&&!e.done){const v=crew.find(h=>!scored.has(h.id));if(v){scored.add(v.id);fallen.set(v.id,elapsed);eventHit(v.id,v.x,v.z,v.label);}}}
  inSight=()=>false;updateEvent(.05);return {ok,hidden,inside,moved,most,ran,done:e.done,bonus:run.events,points:points-p0,left:events.length};})()`);
 return r.ok&&r.hidden&&!r.inside&&!r.moved&&r.most>18&&r.most<45&&r.ran>20&&r.done&&r.bonus===1&&r.points>=300&&!r.left?'':JSON.stringify(r);});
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
test('the pigeon can soil the sign of the wardrobe: white, or in every colour of what is loaded',()=>{
 if(!/function splatSign\(/.test(src('js/signs.js')))return ''; // (the splats come with the menus)
 const cut=(f,a,b)=>{const s=src(f),i=s.indexOf(a);return s.slice(i,s.indexOf(b,i)+b.length)+'\n';},[splatOf,kinds]=load({root}).eval('(()=>{'+cut('js/signs.js','function splatSign(','\n}')+cut('js/looks.js','const gooKinds=','};')+cut('js/looks.js','function splatOf(','\n}')+'return [splatOf,gooKinds];})()');
 const white=splatOf('none',7,30,50,50,40,'ny');if(!/^<svg .*<\/svg>$/s.test(white)||/NaN|undefined/.test(white))return 'no splat';
 return Object.keys(kinds).filter(k=>k!=='none').filter(k=>{const s=splatOf(k,7,30,50,50,40,'ny');return /NaN|undefined/.test(s)||!(k==='regnbage'?kinds[k]:[kinds[k][0],kinds[k][3]]).every(c=>s.includes(c));}).map(k=>k+' leaves the wrong colour').join(', ');});
test('what is written on the forms in the wardrobe: letters the signs have, and no longer than fits the form',()=>{
 const s=src('js/looks.js'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))+b.length),{lookList,shelfNote,receipt,nothing}=new Function(cut('const lookList=[','\n];')+cut('const shelfNote=','};')+cut('const receipt=','];')+cut('const nothing=','};')+'return {lookList,shelfNote,receipt,nothing};')();
 const has=/^[ -~åäöÅÄÖéÉ×·–’”…½]*$/,long=[...lookList.map(l=>[l.about,58]),...lookList.map(l=>[l.need,52]),...Object.values(shelfNote).flat().map(t=>[t,54]),...receipt.map(t=>[t,46]),...Object.values(nothing).flat().map(t=>[t,40])];
 return long.filter(([t,n])=>!t||t.length>n||!has.test(t)).map(q=>q[0]+' ('+q[0].length+')').join(', ');});
test('the nearest thing in the wardrobe: the largest share, never something that is done, either-or things only when nothing else has begun',()=>{
 const s=src('js/looks.js'),cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))+b.length),near=(flights,stats,done)=>new Function('flights','stats','done',cut('const lookList=[','\n];')+cut('function nearestLook(','\n}')+'const q=nearestLook();return q?q.l.id+" "+q.a+"/"+q.b:"nothing";')(flights,stats,new Set(done));
 const all={total:1e6,maxStars:5,events:9,hits:999,cars:99,chilis:9,clean:999},feats=['combo','wedding','tank','hawk','statue','cars','slip'];
 const got=[near(1,{total:640,maxStars:0,events:0,hits:10},[]),near(4,{total:640,maxStars:0,events:0},[]),near(99,{total:1200,maxStars:0,events:0,cars:49},[]),near(0,{total:0,maxStars:0,events:0},[]),near(99,all,['combo','hawk','statue','cars','slip','tank']),near(99,all,feats),near(99,{...all,total:0,hits:0,cars:0,chilis:0,maxStars:0,events:1,clean:0},feats)];
 const want=['halsduk 640/1000','bio 4/5','cowboy 49/50',null,'hatt 0/1','nothing','slips 1/5'];const bad=got.findIndex((g,i)=>want[i]?g!==want[i]:!/ 0\/1$/.test(g));return bad<0?'':(bad+1)+': '+got[bad];});
// ---- the flight
test('the flight is the same at 20, 30, 60 and 120 pictures a second',()=>{const at=fps=>{const G=load({root});G.start();G.eval(open+'bird.y=90');for(const [s,k] of [[1,[]],[1.5,['ShiftLeft']],[1,[]],[1,['ArrowRight']],[1,['ArrowDown']]])for(let i=0;i<s*fps;i++)G.step({keys:k,dt:1/fps});return G.snap();},q=[20,30,60,120].map(at),d=Math.max(...q.map(p=>Math.hypot(p.x-q[2].x,p.y-q[2].y,p.z-q[2].z)));return d<2.5?'':'up to '+d.toFixed(1)+' m apart after 5.5 s';});
test('hands off: height and speed stay put for 10 s',()=>{const G=load({root});G.start();G.eval(open+'bird.y=30');for(let i=0;i<600;i++){G.eval('elapsed=5');G.step();}const q=G.snap();return Math.abs(q.y-30)<1&&Math.abs(q.total-14)<1?'':'y '+q.y.toFixed(1)+', speed '+q.total.toFixed(1);});
// ---- the wings (pigeon.js)
const wingLegs=[[1,[]],[.9,['ArrowDown']],[.5,['ArrowRight']],[.4,['ArrowLeft']],[.7,['ShiftLeft']],[.6,['ArrowDown']],[.9,['KeyQ']],...[.3,.23,.26,.2].flatMap(s=>[[s,['ArrowDown']],[.06,[]]]),[.7,[],'snare(.5)'],[.4,[],'hurt("x",{n:[1,0,0],depth:0,thrown:true})'],[.5,[],'chiliUntil=elapsed+1'],[.4,[],'startCrash({n:[0,0,-1],depth:0,cause:"x"})']];
const winged=(dt,each,first='')=>{const G=load({root,seed:3});G.start();G.eval(open+'bird.y=80;'+first);for(const [s,keys,f] of wingLegs){if(f)G.eval(f);for(let i=0;i<s/dt;i++){G.step({keys,dt});const r=each(G,f||keys.join());if(r)return r;}}};
test('the wings are only for show: the flight, the aim, the camera and what happens next are the same without them',()=>{const run=first=>{const at=[];winged(1/60,G=>{at.push(G.eval('JSON.stringify([payload(),bird.x,bird.y,bird.z,bird.vb,bird.vp,camera,points,Math.random()])'));},first);return at;},a=run(''),b=run('movePigeon=()=>{};wingMoves=()=>{}');return a.length<300||a.join()!==b.join()?'they differ after '+a.findIndex((v,i)=>v!==b[i])+' of '+a.length+' pictures':'';});
test('no joint of the wings ever jumps, whatever the keys do, nor in a net, by a hit, on chili or in a crash',()=>{let was=null;return winged(1/1920,(G,now)=>{const w=G.eval('(()=>{const [l,r]=birdMoves(bird).wings;return [...l,...r];})()'),k=w.findIndex((v,i)=>!Number.isFinite(v)||was&&Math.abs(v-was[i])>.1),r=k<0?'':'number '+k+' of the wing goes from '+was?.[k]+' to '+w[k]+' in half a millisecond, '+(now||'level');was=w;return r;});});
test('the wings: quick strokes with glides between, at least six pictures to each, no two alike, and a beat ends only at the top of a stroke',()=>{try{for(const fps of [24,30,60])for(const keys of [[],['ArrowDown']]){
 global.frameTime=1/fps;const G=load({root,seed:3}),where=(keys[0]||'level')+' at '+fps+': ',most=Math.min(keys.length?6.5:4.8,fps/6*.97);G.start();G.eval(open+'bird.y=60');let was=null,beats=0,glides=0,time=0,top=0;const tops=[];
 for(let i=0;i<fps*(keys.length?3:12);i++){G.step({keys,dt:1/fps});const q=G.eval('(()=>{const w=birdMoves(bird).wings;return {at:wingPhase/tau,on:bird.beating,flap:bird.flap,l:w[0][2],r:w[1][2],tip:w[1][4]};})()'),go=was?q.at-was.at:0;
  if(was&&was.on){if(go>1/6+1e-6)return where+(1/go).toFixed(1)+' pictures to a stroke';if(!q.on&&q.at%1>go+1e-6)return where+'a beat stops '+(q.at%1).toFixed(2)+' into a stroke';}
  if(q.flap>.95&&was&&was.on&&q.on){beats+=go;time++;if(Math.floor(q.at)>Math.floor(was.at)){tops.push(top);top=0;}top=Math.max(top,q.tip);}else top=0;
  if(q.flap<.02){glides++;if(Math.min(q.l,q.r)<.03||Math.max(q.l,q.r)>.3)return where+'gliding with the wings at '+q.l.toFixed(2)+' and '+q.r.toFixed(2);}was=q;}
 const rate=beats/time*fps,like=tops.slice(1).some((v,i)=>v===tops[i]);if(rate<most||rate>8.6)return where+rate.toFixed(1)+' strokes a second';if(like)return where+'two strokes are the same';if(!keys.length&&(glides<fps*2||glides>fps*9))return where+'glides for '+(glides/fps).toFixed(1)+' s of 12';
 }}finally{delete global.frameTime;}});
// ---- the small things: lamp posts, stalls, balconies and the rest
const into=(kind,speed,o={})=>{const G=load({root,seed:3});G.start();return G.eval(`(()=>{traffic=()=>{cars.length=0;};updateThreats=updateHawk=updateEvent=()=>{};cars.length=0;elapsed=99;
 for(let i=-6;i<6;i++)for(let j=-6;j<6;j++){const q=thingsIn(block(i,j));for(const l of [q.street,q.all,q.roof])for(const o of l){if(o.kind!=='${kind}')continue;
  const from=${o.above?'[o.x+.3,o.y1+2.5,o.z]':'[o.x+4*o.s,Math.min(o.y1-.3,(o.y0+o.y1)/2+.4),o.z+4*o.c]'};if(solid(...from,1)||thingAt(...from,1))continue;
  Object.assign(bird,restFlight(),{x:from[0],y:from[1],z:from[2],angle:Math.atan2(-o.s,-o.c),bank:0,speed:${speed},vy:${o.above?-5:0},stumble:0});feathers=3;shield=0;state='play';
  for(let k=0;k<90&&state==='play'&&feathers===3;k++){${o.above?'bird.x=from[0];bird.z=from[2];bird.y-=.06;':''}simulate(1/60);if(${!!o.above}&&bird.vy>3)return 'up';}
  if(state==='crash')return crash.cause;if(feathers<3)return 'a feather';}}return 'nothing';})()`);};
test('small things: at normal speed a lamp post, a balcony or a stall costs a feather, in speed mode it is over; a parasol throws the bird up again',()=>{
 for(const [k,v,want,o] of [['lamp',14,'a feather'],['lamp',27,'Lyktstolpen vann.'],['balcony',14,'a feather'],['balcony',27,'Balkongen vann.'],['stall',13,'a feather'],['cabinet',26,'Elskåpet vann.'],['parasol',1,'up',{above:true}]]){const got=into(k,v,o);if(got!==want)return k+' at '+v+' m/s: '+got;}});
test('small things: none stands in a street, every one has something to say, and a level that does not draw it does not count it',()=>{const G=load({root});return G.eval(`(()=>{let n=[0,0];for(let i=-7;i<7;i++)for(let j=-7;j<7;j++){const b=block(i,j);
 for(const g of [0,1]){gfx=g;const q=thingsIn(b);for(const l of [q.all,q.street,q.roof])for(const o of l){n[g]++;const x=o.x-b.x,z=o.z-b.z;if(!crashNote[o.cause])return 'no words for '+o.cause;if(!(o.y1>o.y0&&o.y0>-.4&&o.w>0&&o.far>0))return 'the size of '+o.kind;
  if(o.kind!=='lamp'&&(x<5.3||x>36.7||z<5.3||z>36.7))return o.kind+' in the street at '+[x,z].map(v=>v.toFixed(1));}}gfx=0;}
 return n[1]<n[0]*.7?'':'as many on Snabb: '+n;})()`);});
// ---- the flight camera
const seen="(()=>{const p=payload(),r=point(at(p,landingTime(p))),b=point([bird.x,bird.y,bird.z]),t=Math.atan2(camera.sp,camera.cp);return [b?b[1]/height:9,r?r[1]/height:9,.43-Math.tan(t-Math.atan2(camera.y,240))*scale/height,t*57.3];})()";
const filmed=(w,h,y,legs,first='')=>{const G=load({root}),R=[];G.start();G.eval(open+`width=${w};height=${h};bird.y=${y};${first}`);for(const [s,k] of legs)for(let i=0;i<s*60;i++){G.step({keys:k});R.push([...G.eval(seen)]);}return R;};
test('the flight camera is the first and the one in use, and the one before it is still there',()=>{const G=load({root});return G.eval('camTry===0&&!!camTries[0][1].fly&&!camTries[1][1].fly')?'':'changed';});
test('level from 5 to 60 m, four screens: skyline and landing spot in the picture, the bird well inside it',()=>{for(const [w,h] of [[1280,720],[844,390],[667,375],[390,844]])for(const y of [5,8,14,21,35,60]){
 const [b,r,s]=filmed(w,h,y,[[1,[]]]).at(-1);if(b<.3||b>.6||r<b+.05||r>.78||r*h>h-110||s<.02)return w+'x'+h+' at '+y+' m: '+[b,r,s].map(x=>x.toFixed(2));}});
test('dives: the landing spot stays in the picture and the bird between 25 and 60 % of its height',()=>{for(const [k,y,s] of [['ArrowUp',45,2.5],['ShiftLeft+ArrowUp',60,1.75],['ShiftLeft+ArrowUp',35,1],['ShiftLeft',30,2.5]]){
 const q=filmed(1280,720,y,[[.5,[]],[s,k.split('+')]]).find(([b,r])=>b<.25||b>.6||r>.85||r<0);if(q)return k+' from '+y+' m: '+q.map(x=>x.toFixed(2));}});
test('letting go of a dive: the picture comes up without swinging past, and is never turned hard',()=>{const R=filmed(1280,720,63,[[.5,[]],[1.6,['ShiftLeft','ArrowUp']],[1.8,[]]]).map(q=>q[3]),end=R.at(-1);let hard=0;
 for(let i=30;i<R.length;i++)hard=Math.max(hard,Math.abs(R[i]-2*R[i-1]+R[i-2])*3600);return Math.min(...R)<end-1||hard>900?'past '+(end-Math.min(...R)).toFixed(1)+' degrees, '+hard.toFixed(0)+' degrees/s2':'';});
test('a climb looks up, never down',()=>{const R=filmed(1280,720,12,[[.5,[]],[1.5,['ArrowDown']]]).map(q=>q[3]);return Math.max(...R.slice(30))>R[29]+1||R.at(-1)>5?'ends at '+R.at(-1).toFixed(0):'';});
test('climbing and pooping: the landing spot stays in the picture',()=>{const R=filmed(1280,720,14,[[.5,[]],[2,['ArrowDown','Space']]]),low=Math.max(...R.slice(40).map(q=>q[1]));return low<.97?'':'down to '+low.toFixed(2)+' of the height';});
test('one feather left: the picture hardly nods',()=>{const p=filmed(1280,720,20,[[5,[]]],'feathers=1').slice(90).map(q=>q[3]),n=Math.max(...p)-Math.min(...p);return n<3.2?'':n.toFixed(1)+' degrees';});
test('a window without any size does not break the flight camera',()=>{const G=load({root});G.start();G.eval(open+'width=height=0');for(let i=0;i<9;i++)G.step();G.eval('width=1280;height=720');for(let i=0;i<99;i++)G.step();return Number.isFinite(G.eval('camera.x+camera.y+camera.sp+scale'))?'':'NaN';});
// ---- the light
test('the share of sky: more where there are no houses, never less higher up, and worked out fast enough to do while flying',()=>{const G=load({root});return G.eval(`(()=>{let open=[0,0],dense=[0,0],bad=0;
 for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){const s=openSky(i,j),g=heightGrid(i,j),m=block(i,j).blds.length?dense:open;for(let k=0;k<256;k++){if(g[k])continue;m[0]+=s[k*4];m[1]++;if(s[k*4+1]<s[k*4]-1||s[k*4+2]<s[k*4+1]-1||s[k*4+3]<s[k*4+2]-1||s[k*4]<8)bad++;}}
 const a=open[0]/open[1],b=dense[0]/dense[1],t=Date.now();for(let k=0;k<40;k++)openSky(k%5,k%7);const ms=(Date.now()-t)/40;return bad?bad+' spots':a<b+12?'open '+a.toFixed(0)+', between houses '+b.toFixed(0):ms>4?ms+' ms a block':'';})()`);});
// ---- the performance meter (js/meter.js), which only the test site has
const meter=G=>G.eval('var views={},glCanvas=document.body;'+src('js/meter.js')+';({lap,bakeLap,keepWorld})');
test('the meter: only the test site loads it, and it shares no name with the game',()=>{if(js.some(m=>/meter/.test(m[1])))return 'index.html loads it for everyone';if(!/^if\(testSite\)\{[^\n]*meter\.js/m.test(src('js/main.js')))return 'main.js does not load it for the test site';new vm.Script([...js.map(m=>m[1]),'js/meter.js'].map(src).join('\n;\n'));});
test('the meter: its route is clear of houses, trees and balloons, at speeds the bird can fly',()=>{const G=load({root});G.start();G.set(meter(G));return G.eval(`(()=>{const L=__k.bakeLap(),from=__k.lap.from;for(const [n,[x,y,z,,,,v]] of L.entries()){const t=n/60,at=' at '+(t+from).toFixed(1)+' s';
 if(solid(x,y,z,1.2))return 'a wall'+at;if(thingAt(x,y,z,.8))return 'a '+thingAt(x,y,z,.8).thing.kind+at;if(y<4||v<8||v>45)return 'height '+y.toFixed(1)+', speed '+v.toFixed(1)+at;
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,s,q] of block(Math.floor(x/tile)+i,Math.floor(z/tile)+j).trees)if(Math.hypot(x-a,y-4.3*s*(.9+.25*q),z-b)<2.05*s+1||Math.hypot(x-a,z-b)<1&&y<3.5*s)return 'a tree'+at;
 bird.x=x;bird.z=z;for(const e of [t*.5,t*.8,t]){elapsed=e;if(balloons().some(q=>Math.hypot(x-q.x,y-q.y-7,z-q.z)<8||Math.hypot(x-q.x,z-q.z)<2&&y>q.y-4&&y<q.y+2))return 'a balloon'+at;}}})()`);});
test('the meter: afterwards the game is exactly as it was, down to what happens next',()=>{
 const fly=(G,n)=>{for(let i=0;i<n;i++)G.step({keys:['Space',...(i%90<45?['ArrowRight']:['ArrowDown'])]});},names=[...js.filter(m=>!/audio|gl\.js|shaders|render|looks|main/.test(m[1])).map(m=>src(m[1])).join('\n').matchAll(/^let ([^;]*);|;let ([^;]*);/gm)].flatMap(m=>(m[1]||m[2]).replace(/'[^']*'|\([^()]*\)|\[[^\]]*\]|\{[^{}]*\}/g,'').split(',').map(q=>q.trim().split('=')[0].trim())).filter(q=>/^\w+$/.test(q));
 const all='('+JSON.stringify([...new Set(names),'fallen','wrecks','chiliEaten','brokeUmb','alarms','lag','carPool','stats'])+').map(n=>[n,(v=>{try{return JSON.stringify(v,(k,q)=>q instanceof Map?[...q]:q instanceof Set?[...q]:q);}catch(e){return "?";}})((()=>{try{return eval(n);}catch{return 0;}})())])';
 const make=()=>{const G=load({root,seed:5});G.start();G.eval('bird.y=30;points=1200;addPoints(0)');fly(G,500);return G;},A=make(),B=make();if(A.snap().state!=='play'||A.snap().points<1200)return 'the test flight ended';
 const before=A.eval(all);A.set(meter(A));A.eval('globalThis.back=__k.keepWorld();globalThis.dice=Math.random;Math.random=()=>.4;reset();blockCache.clear();carPool.clear();state="play";points=5000;wanted=5;bird.y=40;stats.total=9;');fly(A,900);A.eval('Math.random=globalThis.dice;globalThis.back()');
 const after=A.eval(all),off=before.filter((b,i)=>b[1]!==after[i][1]).map(b=>b[0]).filter(n=>!/^(best|scores|done)$/.test(n));if(off.length)return 'keepWorld() in meter.js does not put back: '+off.join(', ');
 fly(A,400);fly(B,400);const end=[A,B].map(G=>JSON.stringify(G.snap()));return end[0]===end[1]?'':'the flight goes on differently';});
// ---- how the pigeon moves (pigeon.js)
const moves={climb:[[60,[]],[150,['ArrowDown']],[40,[]]],turn:[[60,[]],[110,['ArrowRight']],[70,['ArrowLeft']],[50,[]]],dive:[[40,[]],[70,['ShiftLeft']],[60,['ArrowDown']],[50,[]]],brake:[[60,[]],[90,['KeyQ']],[60,[]]],poop:[[60,[]],[90,['Space']],[60,['ArrowRight','Space']],[60,[]]],net:[[60,[]],[90,[],'snare(1.4)'],[50,[]]],hit:[[60,[]],[70,[],'hurt("AJ!",{n:[1,0,0],depth:0,thrown:true})']]};
const flown=(name,G,each)=>{G.start();G.eval(open+'bird.y=48');for(const [n,keys,first] of moves[name]){if(first)G.eval(first);for(let i=0;i<n;i++){G.step({keys});if(G.eval('state')!=='play')return 'the test flight '+name+' ended';const r=each();if(r)return name+': '+r;}}};
test('the body, the head, the tail and the legs are only for show: the aim, the flight and the camera do not know of them',()=>{for(const name of Object.keys(moves)){
 const run=off=>{const G=load({root,seed:4}),at=[],read=G.eval('()=>JSON.stringify([payload(),camera,bird.vb,bird.vp,wingPhase,Math.random()])');if(off)G.eval('moveBody=()=>{}');const r=flown(name,G,()=>{at.push(read());});return r||at.join();},a=run(false);if(a!==run(true)||a.length<999)return name+(a.length<999?': '+a:' differs');}});
test('the head is held level with the horizon, whatever the body does, as far as the neck can turn, and hangs still while the wings lift the body',()=>{for(const name of Object.keys(moves)){const G=load({root,seed:4}),rode=[],read=G.eval(`()=>{const J=birdMoves(bird),b=bird,B=b.vb*1.02+J.roll,P=flightPitch()+J.nod,n=Math.hypot(...J.spin)||1e-9,k=J.spin.map(v=>v/n),c=Math.cos(n),s=Math.sin(n);
  const up=v=>(v[1]*Math.cos(B)-v[0]*Math.sin(B))*Math.cos(P)+v[2]*Math.sin(P),spun=v=>{const d=k[0]*v[0]+k[1]*v[1]+k[2]*v[2];return up([v[0]*c+(k[1]*v[2]-k[2]*v[1])*s+k[0]*d*(1-c),v[1]*c+(k[2]*v[0]-k[0]*v[2])*s+k[1]*d*(1-c),v[2]*c+(k[0]*v[1]-k[1]*v[0])*s+k[2]*d*(1-c)]);};
  const at=[0,.03,.07],h=[0,.25+J.bob+J.reach[1],.26+J.surge+J.reach[2]];h[0]=J.reach[0];const over=Math.max(0,Math.abs(B)-1.13),far=n>2.29?9:0;return [Math.abs(Math.asin(clamp(-spun([1,0,0]),-1,1))-Math.asin(clamp(Math.cos(b.lookPitch)*Math.sin(b.lookRoll),-1,1)))-over-far,Math.abs(Math.asin(clamp(spun([0,0,1]),-1,1))-b.lookPitch)-far,up(h)+spun(at),J.bob];}`);
 const r=flown(name,G,()=>{const [roll,nod,y,bob]=read();rode.push([y,bob]);if(roll>.03)return 'the head leans '+(roll*57).toFixed(0)+' degrees';if(nod>.03)return 'the head points '+(nod*57).toFixed(0)+' degrees off';});
 if(r)return r;if(name==='climb'){const of=k=>Math.max(...rode.slice(120,200).map(q=>q[k]))-Math.min(...rode.slice(120,200).map(q=>q[k]));if(of(0)>.4*of(1)||of(1)<.04)return 'the body rides '+of(1).toFixed(3)+' m, the head '+of(0).toFixed(3);}}});
test('nothing on the pigeon jumps: every joint moves from one picture to the next as fast as a bird can, not faster',()=>{const most={head:.42,tail:.2,legs:.25,bob:.04,nod:.06,squat:.4,girth:.05};for(const name of [...Object.keys(moves),'menu']){const G=load({root,seed:4});let was=null;
 const read=G.eval('()=>{const J=birdMoves(bird);return {head:[bird.lookYaw+bird.angle,bird.lookPitch,bird.lookRoll],tail:[...J.tail],legs:[J.legs],bob:[J.bob,J.surge,...J.reach],nod:[J.nod,J.roll],squat:[J.squat],girth:[J.girth]};}');
 const look=()=>{const q=read();if(!Object.values(q).flat().every(Number.isFinite))return 'not a number';
  if(was)for(const k in most)for(const [i,v] of q[k].entries()){const d=k==='head'?Math.abs(Math.atan2(Math.sin(v-was[k][i]),Math.cos(v-was[k][i]))):Math.abs(v-was[k][i]);if(d>most[k])return k+' '+i+' moves '+d.toFixed(3)+' in one picture';}was=q;};
 if(name==='menu'){G.start();G.step();for(let i=0;i<1500;i++){G.eval('state="menu";idlePigeon(1/60)');const r=look();if(r)return 'menu: '+r;}}else{const r=flown(name,G,look);if(r)return r;}}});
// ---- the poop
test('what a hit throws up depends on the drop alone, and goo lies where it hit however the car is turned: the replay shows it all again',()=>{const G=load({root});G.start();
 const [a,b]=G.eval('[.1,.9].map(v=>{Math.random=()=>v;splash=[];splashAt(1,0,2,6,{vx:3,vy:-9,vz:12,age:1.2,seed:17,big:true});return JSON.stringify(splash);})');if(a!==b||a==='[]')return 'another splash';
 const off=G.eval('[0,.7,2.4,-1.9].filter(yaw=>{const c={x:5,z:-3,yaw},at=[],s=Math.sin(yaw),k=Math.cos(yaw);soil(c,at,5+.3*k+1.1*s,-3-.3*s+1.1*k,{vx:0,vz:1,seed:3},.6,1.6);return Math.hypot(at[0].x-.3,at[0].z-1.1)>1e-6;})');return off.length?'wrong place on a car turned '+off:'';});
// ---- people and vehicles (js/folk.js): the shapes are built with the real Mesh, only nothing is sent to a graphics card
const folk=(G,what)=>G.eval('(()=>{const ISTRIDE=15,WHITE=[1,1,1],colorCache=new Map(),M={carShades:{}};'+src('js/gl.js').match(/^function rgb[\s\S]*?^\}/m)[0]+src('js/gl.js').match(/^class Mesh\{[\s\S]*?^\}/m)[0]+';Mesh.prototype.build=function(){return this;};'+src('js/folk.js')+'\n;'+what+'})()');
test('vehicles: near and far they are as big as what the bird crashes into, and no version is too heavy',()=>folk(load({root}),`const size=(m,f)=>{const a=[0,0,0];for(let i=0;i<m.d.length;i+=12){const p=[Math.abs(m.d[i]),m.d[i+1],Math.abs(m.d[i+2])];if(p.some(v=>!Number.isFinite(v)))return [9,9,9];if(f(...p))p.forEach((v,k)=>a[k]=Math.max(a[k],v));}return a;};
 for(const k of [...Object.keys(carKinds),'cab','lorry','bus'])for(const far of [0,1,2]){const m=k==='bus'?busMesh(far):k==='lorry'?lorryMesh(far):carMesh(k,far),[w,,l]=size(m,(x,y)=>y<.9),h=size(m,()=>true)[1],W=k==='bus'?[1.25,5.2,3]:[.92,2.05,1.48],n=m.d.length/36,what=k+' '+far+': ';
  if(Math.abs(w-W[0])>.03||Math.abs(l-W[1])>.03||h>W[2]+.15||k!=='cab'&&h<W[2]-(far<2?.06:.15))return what+[w,l,h].map(v=>v.toFixed(2));if(n>[2300,840,300][far])return what+n+' triangles';}
 for(const far of [0,1,2]){const m=figure(far),n=m.d.length/36,h=size(m,x=>x<.07)[1];if(n>[1700,500,170][far]||h<1.76||h>1.84)return 'a person: '+n+' triangles, '+h;}`)||'');
test('people and vehicles: what they wear and how they are painted depends on who they are, and on nothing else',()=>{const all=seed=>folk(load({root,seed}),`const a=[],kinds=new Set();for(let i=0;i<600;i++){const c=bodyOf({id:'c'+i%25+','+i,color:'#d9442f',bus:i%9===0}),h=outfit({id:'0,0,'+i,i:i%12,j:i%7,phase:i*.377,c:colors[i%8],fixed:i%5===0,jog:i%11===0});kinds.add(c.shape);
   if(!(h.code>=8&&h.code<8+2**23)||h.code%1||[...h.c,...c.col].some(v=>!(v>=0&&v<=1)))throw Error(JSON.stringify([h,c]));a.push(h.code,h.c,h.prop,c.shape,c.col,c.opts,c.mat);}if(kinds.size<7)throw Error([...kinds].join());return JSON.stringify(a);`);return all(1)===all(2)?'':'different the second time';});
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
test('thumb: on a button it holds that one, on the seam both, off them what it held, and never FART and BROMS at once',()=>{const m=src('js/main.js').match(/^const thumbReach=(\d+)/m),f=src('js/main.js').match(/^function thumbHolds[\s\S]*?\n\}/m);if(!m||!f)return 'not found in main.js';
 const holds=new Function('const thumbReach='+m[1]+';'+f[0]+'return thumbHolds;')(),at=(x,y,b=null)=>holds(x,y,b,[[770,312],[702,244],[786,218]]).map(Number).join(''); // BAJSA, FART, BROMS
 const a=[at(770,312),at(702,244),at(786,218),at(736,278),at(778,265),at(735,234),at(755,234),at(600,330,[true,false,false]),at(560,300)],want='100,010,001,110,101,010,001,100,010';return a.join()===want?'':a.join()+' instead of '+want;});
test('Auto goes up to Ultra on a strong computer only, after a calm while, once, and back for good if it is not smooth',()=>{
 const m=src('js/main.js'),a=m.indexOf('let paceNow=0'),b=m.indexOf('function frame(now)');if(a<0||b<a)return 'not found in main.js';
 const visit=(store,ua,cores=8,touch=0,can=true)=>new Function('navigator','matchMedia','localStorage','canUltra','post',`let quality='auto',autoLevel=0,autoUltra=false,gfx=0,ultra=false,fastest=false,frameTime=1/60,quickFor=0,lastTune=0,density=1;
  const mix=(a,b,k)=>a+(b-a)*k,topDensity=()=>1,fit=()=>{},warmLevel=()=>{},setLevel=n=>{gfx=Math.max(0,n);ultra=n<0;};${m.slice(a,b)};return (fps,secs)=>{for(let i=0;i<fps*secs;i++)keepPace(1/fps,0);return ultra?-1:gfx;};`)(
  {userAgent:ua,hardwareConcurrency:cores,maxTouchPoints:touch},()=>({matches:touch>1&&!/Windows/.test(ua)}),{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;}},()=>can,{warm(){}});
 const pc='Mozilla/5.0 (Windows NT 10.0; Win64; x64)',mine={},fly=visit(mine,pc),got=[fly(60,20),fly(60,10),fly(60,20),fly(30,4),fly(60,90),visit(mine,pc)(60,90)].join();if(got!=='0,-1,-1,0,0,0')return 'a strong computer: '+got;
 for(const [name,...who] of [['iPhone','iPhone; CPU iPhone OS 18_7',6,5],['iPad','Macintosh; Intel Mac OS X',8,5],['Android','Linux; Android 15',8,5],['four cores',pc,4],['no float targets',pc,8,0,false]])if(visit({},...who)(60,90)!==0)return name+' got it';});
// ---- what comes from outside
test('odd rows in the shared list cannot break it',()=>{const G=load({root});for(const row of [{name:'x',points:9,stars:-1},{name:'x',points:9,stars:1e9},{name:null,points:null,stars:null},null,5,{name:'<img src=x onerror=1>',points:'7',stars:'2'}]){G.eval(typeof G.eval('typeof cleanRows')==='string'&&G.eval('typeof cleanRows')==='function'?'shared=cleanRows('+JSON.stringify([row])+')':'shared='+JSON.stringify([row]));let h;try{h=G.eval('scoreList()');}catch(e){return JSON.stringify(row)+': '+e.message;}if(/<img/.test(h))return 'markup gets through';}});
test('damaged values in the browser memory cannot stop the start',()=>{for(const k of ['scores','look','stats','feats','vol','best','flights','quality','autoLevel','autoUltra','lookTold','name','goals'])for(const v of ['null','{}','[]','[null]','x','-5','1e99','""','{"done":-1,"now":[1,{"k":"constructor","n":2},{"k":"low","n":"x"}],"later":[["low"],5],"log":[7]}']){try{const G=load({root,store:{['fagelbajs.'+k]:v}});G.start();G.eval('points=50;finish("a","b","c");saveScore("T");goalPanel();levelNow()');}catch(e){return k+' = '+v+': '+e.message;}}});
