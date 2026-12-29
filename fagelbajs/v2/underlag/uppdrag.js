// Careers with three missions at a time, drawn from logged v2 flights. node missions.js flights2.jsonl
const {by}=require('./ana.js'),{q,avg}=require('./stat.js');
const lab=(r,re)=>r.E.filter(e=>re.test(e[1])).length,car=/PLÅTSMÄLL|BUSSEN|CABBEN/,thing=/PLÅTSMÄLL|BUSSEN|CABBEN|BILLARM|BILSALONG|KEDJE|BAJSHALKA|KULTUR|BALLONG|PANSAR|STRIDS/;
const ppl=r=>r.E.filter(e=>!thing.test(e[1])).length+r.x.filter(x=>x[1]==='HALKADE').length,low=r=>r.E.filter(e=>e[4]>=0&&e[4]<14).length,dive=r=>r.E.filter(e=>e[3]).length;
const T=(name,f,goal)=>({name:name.replace('#',goal),f,goal,tot:true}),F=(name,f,goal=1)=>({name:name.replace('#',goal),f,goal});
const A=[T('Träffa # personer',ppl,5),T('Pricka # bilar',r=>lab(r,car),4),T('Träffa # personer',ppl,25),T('Sätt igång # billarm',r=>lab(r,/BILLARM/),8),T('Flyg i # sekunder',r=>r.t,180),T('Pricka # bilar',r=>lab(r,car),12),T('Träffa # personer',ppl,60),T('# träffar under 14 meter',low,20),T('Orsaka # krockar och halkor',r=>lab(r,/KEDJE|BAJSHALKA/),6),T('Flyg i # sekunder',r=>r.t,600),T('Träffa # personer',ppl,120),T('Pricka # bilar',r=>lab(r,car),30),T('# träffar i störtdyk',dive,25),T('Träffa # personer',ppl,250),T('# guldstjärnor',r=>r.stars,40)];
const B=[F('Få # poäng i en flygning',r=>r.pts,100),F('Kombo ×#',r=>r.combo,4),F('Nå # stjärnor',r=>r.w,2),F('Få # poäng i en flygning',r=>r.pts,350),F('Pricka # bilar i en flygning',r=>lab(r,car),3),F('Träffa # personer i en flygning',ppl,12),F('Kombo ×#',r=>r.combo,7),F('Få # poäng i en flygning',r=>r.pts,700),F('Flyg i # sekunder i ett svep',r=>r.t,45),F('Nå # stjärnor',r=>r.w,3),F('# guldstjärnor i en flygning',r=>r.stars,4),F('Få # poäng i en flygning',r=>r.pts,1200),F('Kombo ×#',r=>r.combo,10),F('Träffa # personer i en flygning',ppl,30),F('Nå # stjärnor',r=>r.w,4),F('Få # poäng i en flygning',r=>r.pts,2500),F('Flyg i # sekunder i ett svep',r=>r.t,120),F('Nå # stjärnor',r=>r.w,5),F('Få # poäng i en flygning',r=>r.pts,5000)];
const C=[F('Träffa någon från under 14 meter',low),F('Pricka statyn',r=>lab(r,/KULTUR/)),F('Träffa någon i störtdyk',dive),F('Bajsa på bröllopet',r=>lab(r,/BRÖLLOP/)),F('Pricka bussen',r=>lab(r,/BUSSEN/)),F('Få en bil att halka',r=>lab(r,/BAJSHALKA/)),F('Flyg nära ögat (en meter från en vägg)',r=>r.x.filter(x=>/NÄRA/.test(x[1])).length),F('Pricka brud och brudgum',r=>lab(r,/BRÖLLOPSKAOS/),2),F('Fem låga träffar i en flygning',low,5),F('Pricka en taxi med taket nere',r=>lab(r,/CABBEN/)),F('Tre träffar i störtdyk i en flygning',dive,3),F('Få höken att missa',r=>r.dodges),F('Träff med ×4',r=>r.E.filter(e=>e[3]&&e[4]>=0&&e[4]<14).length),F('Kedjekrock',r=>lab(r,/KEDJE/)),F('Ät en chili',r=>r.chilis),F('Klara en händelse på torget',r=>r.ev),F('Slå ut en stridsvagn',r=>r.tanks)];
const skills=['slump','nyborjare','lugn','medel','bra','mycketbra'];
let sd=11;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
if(process.argv.includes('-p')){for(const [n,L] of [['A totalt (mean per flight)',A],['B i en flygning (chance per flight)',B],['C konststycken (chance per flight)',C]]){console.log(n.padEnd(44),skills.map(s=>s.slice(0,8).padStart(9)).join(''));for(const m of L)console.log('  '+m.name.padEnd(42),skills.map(s=>{const R=by.get(s);return (m.tot?avg(R.map(m.f)).toFixed(1):Math.round(100*R.filter(r=>m.f(r)>=m.goal).length/R.length)+'%').padStart(9);}).join(''));}}
// When a list runs out the game makes its own goals from what this player usually does (median of the last five flights).
const nice=x=>{const e=Math.pow(10,Math.floor(Math.log10(Math.max(1,x)))-1);return Math.max(1,Math.ceil(x/e/ (e<1?1:5))*(e<1?1:5)*e|0)||1;};
const own=(k,h,n)=>{const med=f=>{const v=h.slice(-5).map(f).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]||0;};
 const TA=[['personer',ppl],['bilar',r=>lab(r,car)],['låga träffar',low],['sekunder i luften',r=>r.t],['guldstjärnor',r=>r.stars]],TB=[['poäng',r=>r.pts],['personer',ppl],['kombo',r=>r.combo],['sekunder',r=>r.t]];
 if(k===0){const [nm,f]=TA[n%TA.length];return {name:nm,f,goal:Math.max(3,Math.ceil(3*avg(h.slice(-5).map(f)))),tot:true};}
 if(k===1){const [nm,f]=TB[n%TB.length];return {name:nm,f,goal:Math.ceil(1.25*Math.max(1,med(f)))};}
 return C[Math.floor(rnd()*C.length)];};
// level n -> n+1 costs: 1 mission for the first, 2 for the next three, then 3
const cost=l=>l<2?1:l<5?2:3,SWAP=+process.env.SWAP||4,LIM=process.env.LIM?process.env.LIM.split(',').map(Number):[99,99,99];
for(const s of skills){const R=by.get(s),N=400,M=60,lv=[],drought=[],tm=[],doneF=[];
 for(let c=0;c<N;c++){const idx=[0,0,0],seq=[A,B,C].map(L=>L.slice()),act=[0,1,2].map(k=>({m:seq[k][idx[k]++],p:0,age:0}));let star=0,lev=1,dry=0,maxd=0,t=0;const l=[],d=[],hist=[];const next=k=>idx[k]<seq[k].length&&idx[k]<LIM[k]?seq[k][idx[k]++]:own(k,hist,idx[k]++);
  for(let n=0;n<M;n++){const r=R[Math.floor(rnd()*R.length)];t+=r.t+20;hist.push(r);let got=0;
   for(let k=0;k<3;k++){const a=act[k];if(!a)continue;a.age++;if(a.m.tot)a.p+=a.m.f(r);else a.p=Math.max(a.p,a.m.f(r));
    if(a.p>=a.m.goal){got++;act[k]={m:next(k),p:0,age:0};}
    else if(!a.m.tot&&a.age>=SWAP){if(k===2)seq[k].push(a.m);act[k]={m:next(k),p:0,age:0};}}
   star+=got;while(star>=cost(lev)){star-=cost(lev);lev++;}l.push(lev);d.push(got);if(got)dry=0;else maxd=Math.max(maxd,++dry);if(n===19)tm.push(t/60);}
  lv.push(l);drought.push(maxd);doneF.push(d);}
 const at=n=>q(lv.map(l=>l[n-1]),.5);
 console.log(s.padEnd(10),'level after flight 1/2/3/5/10/15/20/30/60:',[1,2,3,5,10,15,20,30,60].map(at).join('/').padEnd(26),' flights with a mission done: 1-10',Math.round(100*avg(doneF.map(d=>d.slice(0,10).filter(x=>x).length/10)))+'%, 11-20',Math.round(100*avg(doneF.map(d=>d.slice(10,20).filter(x=>x).length/10)))+'%, 21-60',Math.round(100*avg(doneF.map(d=>d.slice(20,60).filter(x=>x).length/40)))+'%',' longest wait in first 20:',q(doneF.map(d=>{let m=0,c=0;for(const x of d.slice(0,20)){c=x?0:c+1;m=Math.max(m,c);}return m;}),.9),' min for 20 flights',avg(tm).toFixed(0));}
