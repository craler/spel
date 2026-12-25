// Prototype of the v2 rules, laid over today's code in the simulator (nothing in the repo is touched).
// v2({bounce, limit, score, heat, home}) returns code to run before a flight.
//  bounce  a wall, roof, tree or the ground costs one feather and throws the bird off, if it hit slower than `limit` m/s into the surface
//  score   low ×2, dive ×2, high ×½ and high hits neither build nor keep a combo
//  heat    the wanted level follows the mess made (base value, no multipliers), not the points
//  home    a nest lights up at `home` stars; reaching it ends the flight with points × (1+.25·stars)
module.exports=(o={})=>`
var V2=${JSON.stringify({bounce:true,limit:26,score:true,heat:[60,200,450,850,1400],home:2,arm:20,...o})},BN=[],HEAT=0,NEST=null,HOMED=0,NESTT=[];
if(V2.bounce){const _sc=startCrash;startCrash=function(surface){
 if(surface===undefined)surface=contact(.28);if(!surface)return;
 const b=bird,v=forwardSpeed(),n=surface.n,V=[Math.sin(b.angle)*v,b.vy,Math.cos(b.angle)*v],vn=-(V[0]*n[0]+V[1]*n[1]+V[2]*n[2]);
 if(feathers<=1||vn>V2.limit||surface.thrown||/Höken/.test(surface.cause||''))return _sc(surface);
 if(shield<=0){feathers--;if(run.cleanPts===undefined)run.cleanPts=points;combo=0;comboTime=0;BN.push([+elapsed.toFixed(1),+vn.toFixed(1)]);}
 shield=1.5;const out=Math.max(5,vn*.35);for(let i=0;i<3;i++)V[i]+=(vn+out)*n[i];
 b.x+=n[0]*((surface.depth||0)+.3);b.y+=n[1]*((surface.depth||0)+.3);b.z+=n[2]*((surface.depth||0)+.3);
 for(let k=0;k<12&&solid(b.x,b.y,b.z,.3);k++){b.x+=n[0]*.4;b.y+=n[1]*.4;b.z+=n[2]*.4;}
 b.angle=Math.atan2(V[0],V[2]);b.speed=clamp(Math.hypot(V[0],V[2]),10,22);b.vy=clamp(V[1],-4,9);b.steep=0;b.fold=0;b.climb=.2;b.bank=0;
};}
if(V2.heat){addPoints=function(n){points+=n;let level=0;while(level<maxWanted&&HEAT>=V2.heat[level])level++;if(level>wanted){wanted=level;throwWait=1.1;}};}
if(V2.score){award=function(base,label,p,targetY=0,pos){
 let mult=1,high=false;if(p){if(p.dive)mult*=2;const fall=p.alt-targetY;if(fall<16)mult*=2;else if(fall>32){mult*=.5;high=true;}}
 if(!high){combo=comboTime>0?combo+1:1;comboTime=2.6;bestCombo=Math.max(bestCombo,combo);}
 const amount=Math.max(1,Math.round(base*mult*(high?1:1+.25*Math.min(8,combo-1))));hits++;if(base>=30&&p)run.stars++;if(base>=40&&p)slowmo=.35;HEAT+=base;addPoints(amount);
};}else if(V2.heat){const _aw=award;award=function(base,...r){HEAT+=base;_aw(base,...r);};}
if(V2.upg){const U=V2.upg,sub=(f,...r)=>{let t=f.toString();for(const [a,b] of r){if(!t.includes(a))throw 'saknas '+a;t=t.split(a).join(b);}return eval('('+t+')');};
 if(U.tank)drop=sub(drop,['tank-1/60','tank-1/90']);
 if(U.refill)recharge=sub(recharge,['dt*.26','dt*.4']);
 if(U.combo)award=sub(award,['comboTime=2.6','comboTime=3.6']);
 if(U.feather){const _r=reset;reset=function(){_r();feathers=4;};simulate=sub(simulate,['ragged=3-feathers','ragged=Math.max(0,3-feathers)']);}
 if(U.blob){const _sp=splat;splat=function(x,y,z,big){_sp(x,y,z,big);if(V2.inB||!V2.cur||!V2.cur.mega)return;const p=V2.cur;p.mega=false;V2.inB=true;for(const h of people)if(!scored.has(h.id)&&Math.hypot(h.x-x,h.z-z)<3.5&&!h.umb){scored.add(h.id);fallen.set(h.id,elapsed);eventHit(h.id);award(h.base||10,h.label||'SPLATT',p,h.y,[h.x,2,h.z]);}V2.inB=false;};
  const _d=drop;drop=function(){const n=drops.length,full=tank>.9;_d();if(drops.length>n&&full&&drops.at(-1).big)drops.at(-1).mega=true;};
  const _at=at;at=function(p,t){if(p.mega!==undefined)V2.cur=p;return _at(p,t);};}
}
if(V2.arm){updateThreats=eval('('+updateThreats.toString().replace(/armSpeed/g,String(V2.arm))+')');}
if(V2.home){const _ue=updateEvent;updateEvent=function(dt){_ue(dt);if(state!=='play'||wanted<V2.home)return;const b=bird;
 if(!NEST||Math.hypot(NEST[0]-b.x,NEST[2]-b.z)>420){let best=null;for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){const q=block(Math.floor(b.x/tile)+i,Math.floor(b.z/tile)+j);if(q.type!==0)continue;for(const r of q.blds){const x=r[0]+r[2]/2,z=r[1]+r[3]/2,d=Math.hypot(x-b.x,z-b.z),a=((x-b.x)*Math.sin(b.angle)+(z-b.z)*Math.cos(b.angle))/d;if(r[4]>28||d<220||d>320||a<.3)continue;const s=hash(q.i,q.j,Math.floor(elapsed));if(!best||s>best[3])best=[x,r[4]+3,z,s];}}NEST=best;NESTT.push(+elapsed.toFixed(1));}
 if(NEST&&Math.hypot(NEST[0]-b.x,NEST[2]-b.z)<7&&b.y>NEST[1]-4&&b.y<NEST[1]+7){HOMED=wanted;points=Math.round(points*(1+.25*wanted));finish('HEMMA','','');}
};}
`;
