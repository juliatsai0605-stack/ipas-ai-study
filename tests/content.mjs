import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const bank=JSON.parse(readFileSync('bank.json','utf8'));
assert.equal(bank.length,950,'all 19 published papers must be available');
assert.equal(new Set(bank.map(x=>x.id)).size,950,'question IDs must remain unique');
const added=bank.filter(x=>x.id.startsWith('L11-115-3-')).sort((a,b)=>a.n-b.n);
assert.equal(added.length,50);
for(const q of added){
 assert.equal(q.o.length,4);assert.ok(q.o.every(x=>x.trim().length>0));
 assert.ok(q.q.length>20&&q.e.length>20);
 assert.match(q.sourceUrl,/ipas\.org\.tw/);assert.ok(q.sourcePage>=1&&q.sourcePage<=15);
 assert.match(q.sec,/^L11\d{3}$/);
}
const study=JSON.parse(readFileSync('study-content.json','utf8'));
const course=JSON.parse(readFileSync('course.json','utf8'));
const sections=course.levels.flatMap(l=>l.subjects.flatMap(s=>s.chapters.flatMap(c=>c.sections)));
assert.equal(sections.length,50);
for(const sec of sections){
 const x=study.lessons[sec.code];assert.ok(x,'missing lesson '+sec.code);
 assert.ok(x.explain.length>=2&&x.example.length>20&&x.memory.length>5);
 assert.ok(x.sources.length);
 assert.ok(!('audio' in x)&&!('dialogue' in x),'audio narration was removed at the user request');
 for(const id of x.practiceIds)assert.ok(bank.some(q=>q.id===id&&q.sec===sec.code),id);
 for(const id of x.sources)assert.ok(study.sources[id],id);
}
assert.ok(!JSON.stringify(study).includes('考過就嘉獎'));
console.log('PASS content: 950 unique questions, 50 text lessons, sources and practice links');

// 116 年備考更新：五份新卷、42 題補章、圖片
const codes=new Set(sections.map(s=>s.code));
assert.ok(bank.every(q=>codes.has(q.sec)&&q.sec.startsWith(q.sub)),'every question must belong to a section');
const {existsSync}=await import('node:fs');
const fresh=bank.filter(q=>q.x==='115-4'||(q.x==='115-2'&&q.sub.startsWith('L2')));
assert.equal(fresh.length,250);
for(const q of fresh){assert.ok(q.q.length>8&&q.o.length===4&&q.o.every(x=>x.trim())&&new Set(q.o).size===4&&q.a>=0&&q.a<4&&q.e.length>=20,q.id);assert.ok(!/[\u3400-\u9fff][,;:?!]/.test(q.q+q.o.join('|')+(q.ctx||'')),q.id);}
for(const q of bank)if(q.img)assert.ok(existsSync(q.img),q.img);
console.log('PASS 116 update: 250 new questions, all sections filled, images present');
