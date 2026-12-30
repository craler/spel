import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const {items}=vm.runInNewContext(readFileSync(new URL('../optics.js',import.meta.url),'utf8')+';Optics');
assert.equal(items.length,36);
assert.equal(new Set(items.map(q=>q.id)).size,36);
for (const level of [1,2,3]) {
  const set=items.filter(q=>q.level===level);
  assert.equal(new Set(set.map(q=>q.family)).size,12);
  for (const stage of [0,1,2]) assert.equal(set.filter(q=>q.stage===stage).length,4);
}
const read=(source,re)=>Array.from(source.matchAll(re),m=>m.slice(1).map(Number));
const extreme=(list,mode=Math.max)=>{
  assert.equal(list.length,3);
  assert.ok(new Set(list).size<=2);
  if(new Set(list).size===1)return 'Alla lika';
  const best=mode(...list);
  assert.equal(list.filter(r=>r===best).length,1);
  return String(list.indexOf(best)+1);
};
let n=0;
for (const item of items) {
  const pictures=new Set(),answers=new Map();
  for(let v=0;v<12;v++){
    const q=item.vary(v), pic=q.picture, answer=q.a[0];
    n++;
    assert.equal(q.id,item.id);
    assert.ok(q.optics && q.title && q.hint && q.why && q.q);
    assert.equal(q.a.length,4);
    assert.equal(new Set(q.a).size,4);
    assert.equal(pic,item.vary(v).picture);
    if(v===0) assert.equal(pic,item.picture);
    pictures.add(pic);
    answers.set(answer,(answers.get(answer)||0)+1);
    const slides=q.walkthrough();
    assert.ok(slides.length>=3);
    for(const frame of slides) assert.ok(frame.caption && frame.html);
    for(const svg of [pic,q.solution,...slides.map(f=>f.html)]) {
      assert.match(svg,/^<svg .*viewBox="0 0 600 300".*<\/svg>$/);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity|<script| id=|href=|onload=/);
      for(const [x,y,r] of read(svg,/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g)){
        if(x>0) assert.ok(x>=r&&600-x>=r&&y>=r&&300-y>=r,q.id+' '+v);
      }
    }
    // Kontrollera svaren mot de faktiskt ritade formerna.
    const short=/kortast|minst|mörkast/.test(q.q);
    const best=xs=>extreme(xs,short?Math.min:Math.max);
    if (['opt-circles','opt-plates'].includes(q.family)) {
      assert.equal(answer,best(read(pic,/<circle cx="0" cy="0" r="(\d+)"/g).flat()));
    } else if (['opt-arrows','opt-train','opt-stripes'].includes(q.family)) {
      assert.equal(answer,best(read(pic,/<rect x="0" y="-6" width="(\d+)"/g).flat()));
    } else if (q.family==='opt-grid') {
      assert.equal(answer,String(pic.match(/#89868f/g)?.length||0));
    } else if (q.family==='opt-shade') {
      assert.equal(answer,best(read(pic,/rgb\((\d+),/g).flat()));
    } else if (q.family==='opt-bridge') {
      const [[a,b]]=read(pic,/M66 ([-\d.]+)L190 ([-\d.]+)/g);
      const rays=read(pic,/M410 ([-\d.]+)L506 ([-\d.]+)/g);
      const y=b+(b-a)*220/124;
      assert.equal(rays.length,3);
      const i=rays.findIndex(([z])=>Math.abs(y-z)<.001);
      assert.equal(answer,i<0?'Inget':String(i+1));
      for(const [c,d] of rays) assert.ok(Math.abs((b-a)/124-(d-c)/96)<.001);
    } else if (q.family==='opt-cafe') {
      const [[a,b,c]]=read(pic,/M60 ([\d.]+)L300 ([\d.]+)L540 ([\d.]+)" fill="none" stroke="#9b93a9"/g);
      assert.equal(answer,a>c?'Uppåt':a<c?'Nedåt':a===b?'Vågrätt':'Böjer av');
    } else if (q.family==='opt-hatch') {
      const lines=read(pic,/M95 ([-\d.]+)L563 ([-\d.]+)/g);
      assert.equal(lines.length,3);
      const i=lines.findIndex(([a,b])=>a!==b);
      assert.equal(answer,i<0?'Inget':String(i+1));
    } else if(q.family==='opt-arcs'){
      assert.equal(answer,best(read(pic,/A(\d+) \d+ 0 0 0/g).flat()));
    } else if(q.family==='opt-triangles') {
      const triangles=read(pic,/translate\((\d+) 134\) rotate\([-\d]+\)"><path d="M-48/g);
      assert.equal(answer,triangles.length?String((triangles[0][0]+100)/200):'Ingen');
    } else assert.fail(q.family);
  }
  assert.equal(pictures.size,12,item.id);
  assert.equal(answers.size,4);
  for(const count of answers.values()) assert.equal(count,3);
}
console.log('OK •',items.length,'illusioner och',n,'bildvarianter med facit och animerade bevis.');
