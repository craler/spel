// Flight test battery. node battery.js <root of a fagelbajs folder> [--json]
// Everything is derived from the bird's POSITION over time (plus flightPitch() for the picture), so it works for any flight model.
const {load}=require('./sim.js');const root=process.argv[2]||'/home/user/spel/fagelbajs';const g=16;
function fly(segs,{y=60,open=true,setup=''}={}){
 const G=load({root});G.start();
 G.eval(`bird.y=${y};${open?'block=((o)=>(i,j)=>{const b=o(i,j);return {...b,blds:[],trees:[],chili:null};})(block);balloons=()=>[];updateHawk=()=>{};updateEvent=()=>{};':''}${setup}`);
 const P=[];const push=()=>P.push({x:G.eval('bird.x'),y:G.eval('bird.y'),z:G.eval('bird.z'),a:G.eval('bird.angle'),p:G.eval('flightPitch()'),st:G.eval('state')});push();
 for(const [secs,keys,stick] of segs)for(let i=0;i<Math.round(secs*60);i++){G.eval('elapsed=Math.min(elapsed,50)');G.step({keys:keys||[],stick:stick||null});push();}
 const R=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],vx=(b.x-a.x)*60,vy=(b.y-a.y)*60,vz=(b.z-a.z)*60,f=Math.hypot(vx,vz);R.push({t:i/60,y:b.y,f,vy,v:Math.hypot(f,vy),E:g*b.y+(f*f+vy*vy)/2,p:b.p,a:b.a,yaw:(b.a-a.a)*60,vx,vz,st:b.st});}
 for(let i=1;i<R.length;i++){const a=R[i-1],b=R[i];R[i].g=Math.hypot(b.vx-a.vx,b.vy-a.vy,b.vz-a.vz)*60/g;}R[0].g=0;return R;
}
const at=(R,t)=>R[Math.min(R.length-1,Math.max(0,Math.round(t*60)-1))],max=(R,k)=>Math.max(...R.map(r=>r[k])),min=(R,k)=>Math.min(...R.map(r=>r[k]));
const smooth=(R,k,n=4)=>R.map((_,i)=>{const s=R.slice(Math.max(0,i-n),i+n+1);return s.reduce((q,r)=>q+r[k],0)/s.length;});
const out={};
function dive(name,keys){
 const R=fly([[1,[]],[2,keys],[3,[]]],{y:140}),D=R.slice(60,180),U=R.slice(180),v0=at(R,1).v,dip=v0-min(R.slice(60,120),'v');
 const bottom=min(U,'y'),lost=at(R,3).y-bottom,drop=at(R,1).y-bottom,honest=Math.sqrt(v0*v0+2*g*drop);
 out[name]={'speed dip at entry (m/s, want ~0)':+dip.toFixed(1),'lowest forward speed in dive':+min(D,'f').toFixed(1),'speed after 1s':+at(R,2).v.toFixed(1),'speed after 2s':+at(R,3).v.toFixed(1),'fall in 2s (m)':+(at(R,1).y-at(R,3).y).toFixed(1),
  'height lost in pull-out (m)':+lost.toFixed(1),'peak g in pull-out':+Math.max(...smooth(U,'g')).toFixed(1),'top speed after pull-out':+max(U,'v').toFixed(1),'physics limit for that drop':+honest.toFixed(1),
  'free energy (want <=0 without flapping)':+((max(U,'v')**2-honest**2)/2).toFixed(0),'speed 3s after release':+R.at(-1).v.toFixed(1)};
}
dive('dive: ArrowUp 2s',['ArrowUp']);dive('dive: Shift 2s',['ShiftLeft']);
{ // zoom: tuck 1.6 s, then pull up hard
 const R=fly([[1,[]],[1.6,['ShiftLeft']],[4,['ArrowDown']]],{y:75});const U=R.slice(156),low=min(U,'y'),i=U.findIndex(r=>r.y===low),v=U[i].v,top=max(U.slice(i),'y');
 out['zoom: Shift 1.6s then hold climb']={'speed at bottom':+v.toFixed(1),'height won back (m)':+(top-low).toFixed(1),'physics limit v²/2g':+(v*v/2/g).toFixed(1),'speed at the top':+U.at(-1).v.toFixed(1)};}
{const R=fly([[1,[]],[5,['ArrowDown']]],{y:15});out['climb: hold 5s from level']={'height won (m)':+(R.at(-1).y-at(R,1).y).toFixed(1),'forward speed after 1s/3s/5s':[2,4,6].map(t=>+at(R,t).f.toFixed(1)).join(' / '),'climb rate after 1s/3s/5s':[2,4,6].map(t=>+at(R,t).vy.toFixed(1)).join(' / '),'path angle after 3s (deg)':+(Math.atan2(at(R,4).vy,at(R,4).f)*57.3).toFixed(0)};}
for(const [n,pre,y] of [['turn: from cruise',[[1.5,[]]],50],['turn: fast, after a tuck',[[1,[]],[1.6,['ShiftLeft']],[1.2,[]]],110]]){
 const t0=pre.reduce((s,q)=>s+q[0],0),R=fly([...pre,[2.5,['ArrowRight']],[1,[]]],{y}),T=R.slice(t0*60,(t0+2.5)*60),a0=at(R,t0).a,i90=T.findIndex(r=>Math.abs(r.a-a0)>Math.PI/2);
 out[n]={'speed going in':+at(R,t0).v.toFixed(1),'turn rate after .1/.25/.5/1s (deg/s)':[.1,.25,.5,1].map(t=>+(Math.abs(at(T,t).yaw)*57.3).toFixed(0)).join(' / '),'seconds to turn 90°':i90<0?'never':+(i90/60).toFixed(2),'speed lost in 2.5s':+(at(R,t0).v-T.at(-1).v).toFixed(1),'height lost in 2.5s':+(at(R,t0).y-T.at(-1).y).toFixed(1),'peak g':+Math.max(...smooth(T,'g')).toFixed(1),'still turning .5s after release (deg/s)':+(Math.abs(at(R,t0+3).yaw)*57.3).toFixed(0)};}
{const R=fly([[10,[]]],{y:30});out['hands off 10s']={'height drift (m)':+(R.at(-1).y-30).toFixed(1),'speed min/max':min(R,'v').toFixed(1)+' / '+max(R,'v').toFixed(1)};}
{const R=fly([[1,[]],[.12,['ArrowUp']],[1.5,[]]],{y:40});out['tap down .12s']={'height change (m)':+(R.at(-1).y-at(R,1).y).toFixed(2),'speed change':+(R.at(-1).v-at(R,1).v).toFixed(2)};}
{const R=fly([[1,[]],[.12,['ArrowRight']],[1.5,[]]],{y:40});out['tap right .12s']={'heading change (deg)':+((R.at(-1).a-at(R,1).a)*57.3).toFixed(1)};}
{const R=fly([[1,[]],[1,['ArrowUp']]],{y:80}),d=R.slice(60),p0=at(R,1).p,g0=0;const tp=d.findIndex(r=>Math.abs(r.p-p0)>.05),tv=d.findIndex(r=>r.vy<-1);
 out['response to ArrowUp']={'ms until the picture shows it (3° of pitch)':tp<0?'>1000':Math.round((tp+1)*1000/60),'ms until it sinks 1 m/s':tv<0?'>1000':Math.round((tv+1)*1000/60)};}
{const R=fly([[1,[]],[2,['ShiftLeft']],[2,['KeyQ']]],{y:150});out['brake Q after a dive']={'speed before':+at(R,3).v.toFixed(1),'after 1s':+at(R,4).v.toFixed(1),'after 2s':+at(R,5).v.toFixed(1)};}
if(process.argv.includes('--json'))console.log(JSON.stringify(out,null,1));else for(const [k,v] of Object.entries(out)){console.log('\n'+k);for(const [a,b] of Object.entries(v))console.log('   '+a.padEnd(48)+b);}
