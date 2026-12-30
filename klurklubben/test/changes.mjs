// Kör separat med node test/changes.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const items=vm.runInNewContext(readFileSync(new URL('../changes.js',import.meta.url),'utf8')+';Changes.items');
assert.equal(items.length,18);
assert.equal(new Set(items.map(x=>x.id)).size,items.length);
let tested=0;
for(const level of [1,2,3]){
  const pool=items.filter(q=>q.level===level);
  assert.equal(new Set(pool.map(q=>q.family)).size,6);
  for(const s of [0,1,2])assert.equal(pool.filter(q=>q.stage===s).length,2);
}
for (const base of items) {
  const versions=new Set(),answers=new Set();
  let same=0;
  for(let v=0;v<12;v++){
    const q=base.vary(v);
    assert.equal(q.id,base.id);
    assert(q.change && q.hint.length && q.why.length);
    assert.equal(q.a.length,4);
    assert(q.a.every(x=>x.length<14));
    assert.deepEqual([...q.a].sort(),['Inget',...q.spots.map(x=>x.answer)].sort());
    assert.equal(new Set(q.a).size,4);
    for(const s of q.spots) {
      assert(s.x>=0&&s.x+s.w<=640&&s.y>=0&&s.y+s.h<=320);
      for(const t of q.spots)if(t!==s) {
        assert(s.x+s.w<=t.x||t.x+t.w<=s.x||s.y+s.h<=t.y||t.y+t.h<=s.y);
      }
    }
    const before=q.before.replace('Första bilden','Bilden');
    const after=q.picture.replace('Andra bilden','Bilden');
    assert.equal(before===after,q.a[0]==='Inget');
    assert.equal(base.vary(v).picture,q.picture);
    assert.equal(q.walkthrough().length,3);
    const all=[q.before,q.picture,q.solution,...q.walkthrough().map(t=>t.html)];
    for(const svg of all) {
      assert.match(svg,/^<svg .*?viewBox="0 0 640 320".*<\/svg>$/);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity|<script| id=| href=|\bon\w+=/);
    }
    if(q.a[0]==='Inget')same++;
    if(v===0)assert.equal(q.before,base.before);
    answers.add(q.a[0]);versions.add(q.before);tested++;
  }
  assert.equal(same,2);
  assert.equal(versions.size,12);
  assert.equal(answers.size,5);
}
console.log('OK • '+tested+' bildpar i sex miljöer med tre svårighetsgrader, tryckytor och facit.');

