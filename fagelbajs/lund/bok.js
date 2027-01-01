'use strict';
// ---- The book of Lund: what there is to find in the town besides the missions, in groups (the lost doves, the characters, …). What has been found is remembered for good. Here is only the keeping;
// how it is shown is in lund/bokvy.js. A file that hides something in the town calls lundBook.group once and lundBook.find every time the bird comes upon one of them.
const lundBook=(()=>{
 const groups=[],kept=save.json('bok',{}),found=new Map(),put=()=>save.put('bok',Object.fromEntries([...found].map(([g,s])=>[g,[...s]])));
 return {groups,news:null,
  // {id, name, note: one line about it, unit: what they are ('duvor'), color, icon: a path in 100×100, all: what is said when the last one has been found, items:[{id, name, text: said when it is found, hint: where to look, icon?, color?}]}
  group(g){groups.push(g);const old=Array.isArray(kept[g.id])?kept[g.id]:[];found.set(g.id,new Set(old.filter(k=>g.items.some(i=>i.id===k))));return g;},
  more(g,item){groups.find(q=>q.id===g).items.push(item);if(Array.isArray(kept[g])&&kept[g].includes(item.id))found.get(g).add(item.id);}, // one more for a group of another file
  has:(g,id)=>!!found.get(g)?.has(id),count:g=>found.get(g)?.size||0,total:g=>groups.find(q=>q.id===g)?.items.length||0,
  all:()=>groups.reduce((n,g)=>n+found.get(g.id).size,0),of:()=>groups.reduce((n,g)=>n+g.items.length,0),
  // Found one: true the first time. Then there is a sign with its name, a few notes, and it stands in the book from then on. quiet: the caller says it in its own way.
  find(g,id,quiet){const s=found.get(g),G=groups.find(q=>q.id===g),it=G?.items.find(i=>i.id===id);if(!it||s.has(id))return false;s.add(id);put();this.news=[G,it];(run.found||=[]).push(it.name);
   if(!quiet){const full=s.size===G.items.length;if(!full&&lundSigns.busy())feedLine('I boken: '+it.name);else banner(it.name,full&&G.all?G.all:(it.text.length<(ui.form==='pc'?60:31)?it.text+' ':'')+s.size+' av '+G.items.length+' '+G.unit,full?'fest':'way',full?4:2.8);[784,988,1319].forEach((f,k)=>tone(f,f*1.01,k>1?.3:.1,'triangle',.07,k*.08));rumble(.2,.5,140);if(full)fanfare(true);}
   if(typeof cardButton==='function')cardButton();return true;},
  forget(){for(const s of found.values())s.clear();put();},
 };
})();
