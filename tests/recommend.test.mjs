import test from 'node:test';
import assert from 'node:assert/strict';
import {splitSector,branchCycle,recommend,lastSetDates,describeCycle} from '../recommend.mjs';
import {validDraft,writeDraft,draftDiff} from '../shared-store.mjs';
let n=0;
const ev=(branch,sector,start,end=start)=>({id:`e${n++}`,branch,sector,start,end,time:'08:00~18:00',note:'클로즈 세팅'});
// 부산대: 월요일마다 2주 간격, 비숍 → 아이스버그 → 버터밀크 순환
const bus=[ev('부산대점','비숍','2026-10-05','2026-10-06'),ev('부산대점','아이스버그','2026-10-19','2026-10-20'),ev('부산대점','버터밀크','2026-11-02','2026-11-03')];

test('combined sector names count for every sector',()=>{
 assert.deepEqual(splitSector('브라운1&2','남천점'),['브라운1','브라운2']);
 assert.deepEqual(splitSector('해피 & 미드나잇','서면점'),['해피','미드나잇']);
 assert.deepEqual(splitSector('지구력','남천점'),[]);
 const last=lastSetDates([ev('남천점','브라운1&2','2026-10-07')],'남천점','2026-11-01');
 assert.equal(last['브라운1'],'2026-10-07');assert.equal(last['브라운2'],'2026-10-07');assert.equal(last['레드'],null);
});

test('cycle uses the usual weekday and two-week interval',()=>{
 const c=branchCycle(bus,'부산대점');
 assert.deepEqual(c.slots.map(s=>[s.weekday,s.interval,s.duration]),[[1,14,1]]);
 assert.equal(describeCycle(bus,'부산대점'),'부산대점 · 월 · 2주 간격');
 // 2주·3주가 같은 횟수면 짧은 2주
 const tie=[ev('서면점','해피','2026-10-07'),ev('서면점','캐슬','2026-10-21'),ev('서면점','락랜드','2026-11-11')];
 assert.equal(branchCycle(tie,'서면점').slots[0].interval,14);
 assert.equal(describeCycle([],'서면점'),'서면점 · 기록 부족');
});

test('fills every setting weekday after today with the oldest sector',()=>{
 const recs=recommend(bus,{from:'2026-11-01',until:'2026-12-08',today:'2026-11-10'});
 assert.deepEqual(recs.map(r=>[r.sector,r.start,r.end]),[['비숍','2026-11-16','2026-11-17'],['아이스버그','2026-11-23','2026-11-24'],['버터밀크','2026-11-30','2026-12-01'],['비숍','2026-12-07','2026-12-08']]);
 assert.equal(recs[0].since,42);assert.ok(recs.every(r=>r.recommended&&r.id.startsWith('rec:')));
 // 이미 일정이 있는 날은 건너뛰고, 곧 잡힌 섹터는 피함
 const filled=[...bus,ev('부산대점','비숍','2026-11-30','2026-12-01')];
 assert.deepEqual(recommend(filled,{from:'2026-11-01',until:'2026-12-08',today:'2026-11-10'}).map(r=>[r.sector,r.start]),[['아이스버그','2026-11-16'],['버터밀크','2026-11-23'],['아이스버그','2026-12-07']]);
 // 오늘 이전은 추천하지 않음
 assert.deepEqual(recommend(bus,{from:'2026-10-01',until:'2026-11-20',today:'2026-11-20'}).map(r=>r.start),[]);
});

test('one per setting day across branches, skipping busy days and holidays',()=>{
 // 월: 부산대점(2주), 수: 남천점·서면점 번갈아
 const hist=[...bus,ev('남천점','레드','2026-10-07'),ev('서면점','해피','2026-10-14'),ev('남천점','화이트','2026-10-21'),ev('서면점','캐슬','2026-10-28'),ev('남천점','브라운1','2026-11-04')];
 const recs=recommend(hist,{from:'2026-11-10',until:'2026-11-30',today:'2026-11-10',holiday:d=>d==='2026-11-25'});
 assert.deepEqual(recs.map(r=>[r.start,r.branch]),[['2026-11-11','서면점'],['2026-11-16','부산대점'],['2026-11-18','남천점'],['2026-11-23','부산대점'],['2026-11-30','부산대점']]);
 // 같은 주에는 같은 지점을 반복하지 않음
 const weekly=recommend(hist,{from:'2026-11-10',until:'2027-01-31',today:'2026-11-10'});
 const keys=weekly.map(r=>{const t=Date.parse(r.start+'T00:00:00Z');const d=(new Date(t).getUTCDay()+6)%7;return new Date(t-d*86400000).toISOString().slice(0,10)+r.branch;});
 assert.equal(new Set(keys).size,keys.length);
 // 다른 지점 실제 일정이 시작하는 날은 비움
 assert.deepEqual(recommend([...hist,ev('남천점','레드','2026-11-16')],{from:'2026-11-10',until:'2026-11-17',today:'2026-11-10'}).map(r=>r.start),['2026-11-11']);
});

test('numbered sectors follow in order',()=>{
 // 브라운2가 더 오래되지 않았어도, 브라운1 다음 남천점 세팅은 브라운2
 const hist=[ev('남천점','레드','2026-08-26'),ev('남천점','화이트','2026-09-02'),ev('남천점','브라운2','2026-09-09'),ev('남천점','브라운1','2026-09-16')];
 const recs=recommend(hist,{from:'2026-09-17',until:'2026-09-30',today:'2026-09-17'});
 assert.equal(recs[0].sector,'브라운2');
});

test('never the same branch twice in a week',()=>{
 // 부산대점만 있으면 월·수 중 월요일만 추천하고 수요일은 비움
 const two=[...bus,ev('부산대점','비숍','2026-11-04','2026-11-05'),ev('부산대점','아이스버그','2026-11-11','2026-11-12')];
 const recs=recommend(two,{from:'2026-11-16',until:'2026-11-29',today:'2026-11-16'});
 assert.deepEqual(recs.map(r=>r.start),['2026-11-16','2026-11-23']);
 // 그 주에 실제 일정이 있으면 그 지점은 추천하지 않음
 assert.deepEqual(recommend([...two,ev('부산대점','버터밀크','2026-11-20')],{from:'2026-11-16',until:'2026-11-22',today:'2026-11-16'}),[]);
});

test('drafts hold only that month and diff against real events',async()=>{
 const a=ev('남천점','레드','2026-12-02'),b=ev('남천점','화이트','2026-12-07');
 const row={id:'2026-12:A',month:'2026-12',slot:'A',events:[a,b]};
 assert.ok(validDraft(row));
 assert.ok(!validDraft({...row,events:[ev('남천점','레드','2027-01-04')]}));
 assert.ok(!validDraft({...row,id:'2026-12:D',slot:'D'}));
 assert.ok(!validDraft({...row,events:[a,a]}));
 const original=globalThis.fetch;let sent;
 globalThis.fetch=async(url,options)=>{sent={url,body:JSON.parse(options.body),method:options.method};return {ok:true,json:async()=>[{...sent.body}]};};
 try{await writeDraft({...row,events:[{...a,version:3}]},2);assert.equal(sent.method,'PATCH');assert.match(sent.url,/version=eq\.2/);assert.equal(sent.body.version,3);assert.equal(sent.body.events[0].version,undefined);}
 finally{globalThis.fetch=original;}
 const c=ev('남천점','브라운1','2026-12-09');
 const d=draftDiff([a,b],[{...a,start:'2026-12-03',end:'2026-12-03'},c]);
 assert.deepEqual(d.added.map(e=>e.id),[c.id]);
 assert.deepEqual(d.changed.map(x=>x.next.start),['2026-12-03']);
 assert.deepEqual(d.removed.map(e=>e.id),[b.id]);
 assert.deepEqual(draftDiff([{...a,show_logo:true}],[{...a}]),{added:[],changed:[],removed:[]});
});
