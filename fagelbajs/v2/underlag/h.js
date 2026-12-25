// harness: fast compiled step, for all four models
const {load}=require('/tmp/claude-0/s/990365090746/scratchpad/lab/sim.js');
const L='/tmp/claude-0/s/990365090746/scratchpad/lab/';
const ROOT={T:'/tmp/claude-0/s/990365090746/scratchpad/lab/today',A:L+'proto-a',B:L+'proto-b',C:L+'proto-c',N:'/home/user/spel/fagelbajs',X:'/tmp/claude-0/s/990365090746/scratchpad/judge_num/bx',Y:'/tmp/claude-0/s/990365090746/scratchpad/judge_num/cx'};
const OPEN='var NOSLOW=1;block=((o)=>(i,j)=>{const b=o(i,j);return {...b,blds:[],trees:[],chili:null};})(block);balloons=()=>[];updateHawk=()=>{};updateTanks=()=>{};updateThreats=()=>{};updateEvent=()=>{};traffic=()=>{cars.length=0;};';
function make(m,{seed=1,open=false,setup='',noclock=true}={}){
 const G=load({root:ROOT[m],seed});G.m=m;
 G.eval(`function JS(ks,stick,dt){keys.clear();for(let i=0;i<ks.length;i++)keys.add(ks[i]);if(stick){stickInput.on=true;stickInput.x=stick[0];stickInput.y=stick[1];}else{stickInput.on=false;stickInput.x=stickInput.y=0;}
 dt=Math.min(.05,dt);if(typeof NOSLOW!=="undefined")slowmo=0;const d=dt*(slowmo>0?.35:1);slowmo=Math.max(0,slowmo-dt);if(state==='play'){halfStep=true;simulate(d/2);halfStep=false;if(state==='play')simulate(d/2);}else if(state==='crash')advanceCrash(d);return state;}
 function JQ(){const b=bird,f=forwardSpeed();return {x:b.x,y:b.y,z:b.z,a:b.angle,bank:b.bank,vb:(b.vb??b.bank),vy:b.vy,f,v:Math.hypot(f,b.vy),p:flightPitch(),turn:b.turn||0,fold:b.fold,state,points,hits,carsHit,elapsed,feathers,push:b.push,sp:b.speed};}
 function JC(){return crash?(crash.cause||(crash.vehicle?'bil':crash.ground?'mark':'hus')):'?';}`);
 if(noclock)G.eval('finish=()=>{state="end";};');
 if(open)G.eval(OPEN);if(setup)G.eval(setup);
 G.js=G.sb.JS;G.q=G.sb.JQ;G.why=G.sb.JC;G.start();return G;}
module.exports={make,ROOT,models:(process.env.M||'N').split(','),g:16};
