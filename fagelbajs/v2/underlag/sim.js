// Headless, deterministic simulation of Duv-Diarré in plain Node: no browser, no drawing. ~100x faster than Playwright.
// Usage:  const {load}=require('<lab>/sim.js'); const G=load({root:'/home/user/spel/fagelbajs',seed:1});
//   G.eval('bird.y')                 -> read or run anything in the game's own global scope
//   G.start()                        -> begins a flight
//   G.step({keys:['Space','ArrowLeft'],stick:[x,y],dt:1/60}) -> one frame exactly like main.js frame() does it
//   G.snap()                         -> {t,x,y,z,angle,bank,speed(state var),vy,fwd,total,pitch,fold,climb,steep,points,wanted,hits,carsHit,feathers,state,tank,combo}
const fs=require('fs'),path=require('path'),vm=require('vm');
function load({root='/home/user/spel/fagelbajs',seed=1,host='spel.live',store={}}={}){
 const noop=()=>{};
 const dead=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='length'?0:k==='then'?undefined:(k in t?t[k]:(t[k]=dead())),set:(t,k,v)=>{t[k]=v;return true;},apply:()=>dead(),construct:()=>dead()});
 const els=new Map();
 const el=()=>{const o={style:{setProperty:noop},dataset:{},hidden:false,textContent:'',innerHTML:'',value:'',children:[],classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},append:noop,focus:noop,blur:noop,select:noop,remove:noop,setAttribute:noop,getAttribute:()=>'',addEventListener:noop,removeEventListener:noop,closest:()=>null,querySelector:()=>el(),querySelectorAll:()=>[],setPointerCapture:noop,hasPointerCapture:()=>false,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),offsetWidth:0,getContext:()=>dead(),toDataURL:()=>''};return o;};
 let s=seed>>>0;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 const M=Object.create(Math);for(const k of Object.getOwnPropertyNames(Math))Object.defineProperty(M,k,{value:Math[k],writable:true,configurable:true});M.random=rnd;
 let clock=0;
 const sb={console,Math:M,Intl,Map,Set,JSON,setTimeout:noop,clearTimeout:noop,setInterval:noop,requestAnimationFrame:noop,
  performance:{now:()=>clock},Date,innerWidth:1280,innerHeight:720,devicePixelRatio:1,navigator:{webdriver:true,userAgent:'sim'},
  location:{host,search:'',href:''},matchMedia:()=>({matches:false,addEventListener:noop}),addEventListener:noop,removeEventListener:noop,
  localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},
  fetch:()=>new Promise(noop),AudioContext:undefined,HTMLInputElement:function(){},
  document:{getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id);},createElement:()=>el(),querySelector:()=>el(),querySelectorAll:()=>[],body:el(),addEventListener:noop,documentElement:el(),hidden:false}};
 sb.window=sb.globalThis=sb;vm.createContext(sb);
 // core..game are the real thing. Of render.js only the camera maths and the pitch helpers are needed; the rest is stubbed.
 const read=f=>fs.readFileSync(path.join(root,'js',f),'utf8');
 const render=read('render.js'),grab=(name)=>{ // pull one top-level function out of render.js by name
  const i=render.search(new RegExp('^function '+name+'\\(','m'));if(i<0)return '';let d=0,k=render.indexOf('{',i);for(let j=k;j<render.length;j++){if(render[j]==='{')d++;else if(render[j]==='}'&&--d===0)return render.slice(i,j+1);}return '';};
 let src=['core.js','audio.js','city.js','world.js','events.js','flight.js','flight-old.js','game.js'].filter(f=>fs.existsSync(path.join(root,'js',f))).map(read) // flight.js is optional: prototypes of a new flight model may live there
 .join('\n;\n');
 const need=['flightPitch','rawPitch','pitchTarget','cameraPoint','screen','point','setCamera'].map(n=>new RegExp('function '+n+'\\(').test(src)?'':grab(n)).join('\n');
 const tries=(render.match(/^const camTries=[\s\S]*?\]\];\nlet camTry=\d+;/m)||[''])[0],cheek='var povCheek=false;';
 const have=n=>new RegExp('(?:function|const|let|var) +'+n+'\\b|[,;] *'+n+'=').test(src+need+tries);
 const stub={shadowDirty:'false',pausedDrawn:'false',looksLive:'false',flights:'0',skies:'[]',sky:'{dir:[.4,.7,.4]}',fogBoost:'1',lastTune:'0'};
 let pre='';for(const [k,v] of Object.entries(stub))if(!new RegExp('(?:const|let|var) +'+k+'\\b|let [^;\\n]*[ ,]'+k+'=').test(src))pre+='var '+k+'='+v+';\n';
 for(const f of ['setSky','openView','lookNews','updateCape','applyLook','previewLooks','homeMenu'])if(!have(f))pre+='function '+f+'(){return "";}\n';
 if(!have('countFlight'))pre+='var stats={total:0,maxStars:0,events:0};function countFlight(){}function saveStats(){}\n';
 vm.runInContext(pre+src+'\n'+tries+'\n'+(tries?cheek:'')+'\n'+need+'\nwidth=1280;height=720;scale=700;',sb,{filename:'duv-diarre.js'});
 const ev=c=>vm.runInContext(c,sb);
 const G={sb,store,eval:ev,seedRandom:n=>{s=n>>>0;},
  start(){ev('reset();state="play";');clock=0;return G;},
  step({keys=[],stick=null,dt=1/60}={}){
   sb.__k=keys;sb.__s=stick;sb.__dt=dt;clock+=dt*1000;
   ev(`keys.clear();for(const k of __k)keys.add(k);if(__s){stickInput.on=true;stickInput.x=__s[0];stickInput.y=__s[1];}else{stickInput.on=false;stickInput.x=stickInput.y=0;}
    {const real=__dt,d=real*(slowmo>0?.35:1);slowmo=Math.max(0,slowmo-real);
     if(state==='play'){halfStep=true;simulate(d/2);halfStep=false;if(state==='play')simulate(d/2);if(typeof setCamera==='function'&&state==='play')setCamera(real);}
     else if(state==='crash')advanceCrash(d);}`);return G;},
  snap(){return ev(`({t:elapsed,x:bird.x,y:bird.y,z:bird.z,angle:bird.angle,bank:bird.bank,speed:bird.speed,vy:bird.vy,fwd:forwardSpeed(),total:Math.hypot(forwardSpeed(),bird.vy),pitch:typeof flightPitch==='function'?flightPitch():0,fold:bird.fold,climb:bird.climb,steep:bird.steep,points:typeof points==='undefined'?0:points,wanted,hits,carsHit,feathers,state,tank,combo})`);}};
 return G;
}
module.exports={load};
if(require.main===module){const G=load();G.start();const t0=Date.now();for(let i=0;i<600;i++){G.step({keys:i%120<40?['Space']:i>300&&i<360?['ArrowUp']:[]});if(i%60===0){const q=G.snap();console.log(q.t.toFixed(1),'y',q.y.toFixed(1),'fwd',q.fwd.toFixed(1),'vy',q.vy.toFixed(1),'pts',q.points,q.state);}}console.log((Date.now()-t0)+' ms for 600 frames');}
