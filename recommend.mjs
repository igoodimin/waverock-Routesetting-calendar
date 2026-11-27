// 지난 세팅 기록으로 지점별 주기를 읽고, 비어 있는 날짜에 다음 세팅을 추천합니다.
// 규칙: 지점이 주로 세팅하는 요일마다 같은 간격(기본 2주)으로 반복하고,
// 섹터는 그 시점에 세팅한 지 가장 오래된 곳을 고릅니다.
import {BRANCHES,DAY,iso,date} from './calendar.mjs';

const DEFAULT_INTERVAL=14;
const median=list=>{const s=[...list].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;};

// 간격을 주 단위로 맞춘 뒤 가장 자주 나온 값을 씁니다. 횟수가 같으면 짧은 쪽.
function mostCommonWeeks(gaps){
 const counts=new Map();for(const g of gaps){const w=Math.max(1,Math.round(g/7));counts.set(w,(counts.get(w)??0)+1);}
 const [weeks]=[...counts].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];return weeks*7;
}

// 묶인 섹터 이름을 실제 섹터 목록으로 풉니다. 예: '브라운1&2' → 브라운1·브라운2, '해피 & 미드나잇' → 해피·미드나잇
export function baseSectors(branch){return BRANCHES[branch].sectors.filter(s=>!s.includes('&'));}
export function splitSector(name,branch){
 const known=baseSectors(branch),parts=String(name).split('&').map(p=>p.trim()).filter(Boolean),result=[];
 parts.forEach((part,i)=>{
  if(known.includes(part))result.push(part);
  else if(i>0){const prefix=parts[0].replace(/\d+$/,''),joined=prefix+part;if(prefix!==parts[0]&&known.includes(joined))result.push(joined);}
 });
 return [...new Set(result)];
}

// 지점의 세팅 요일과 요일별 간격을 구합니다.
export function branchCycle(events,branch){
 const own=events.filter(e=>e.branch===branch);
 const starts=[...new Set(own.map(e=>e.start))].sort();
 const byDay=new Map();
 for(const s of starts){const d=new Date(date(s)).getUTCDay();(byDay.get(d)??byDay.set(d,[]).get(d)).push(s);}
 const threshold=Math.max(2,Math.ceil(starts.length*0.25));
 const slots=[...byDay].filter(([,list])=>list.length>=threshold).map(([weekday,list])=>{
  const gaps=list.slice(1).map((s,i)=>Math.round((date(s)-date(list[i]))/DAY));
  const interval=gaps.length?mostCommonWeeks(gaps):DEFAULT_INTERVAL;
  const durations=own.filter(e=>list.includes(e.start)).map(e=>Math.round((date(e.end)-date(e.start))/DAY));
  return {weekday,interval,dates:list,duration:Math.round(median(durations))};
 }).sort((a,b)=>a.weekday-b.weekday);
 const latest=[...own].sort((a,b)=>b.start.localeCompare(a.start))[0];
 return {branch,slots,count:starts.length,time:latest?.time??'08:00~18:00',note:latest?.note??BRANCHES[branch].note};
}

// 섹터별 마지막 세팅일(해당 날짜 이전 기준)
export function lastSetDates(events,branch,before){
 const last=Object.fromEntries(baseSectors(branch).map(s=>[s,null]));
 for(const e of events)if(e.branch===branch&&e.start<before)for(const s of splitSector(e.sector,branch))if(!last[s]||last[s]<e.start)last[s]=e.start;
 return last;
}

// from~until 사이에서 오늘(today) 이후의 빈 자리에 추천 일정을 만듭니다.
// 세팅은 하루에 한 곳만 합니다. 그래서 날짜마다 추천은 1개이고, 실제 일정이 시작하는 날·공휴일(holiday)은 비웁니다.
// 같은 날 여러 지점이 겹치면 세팅한 지 가장 오래된 섹터의 지점을 고릅니다.
export function recommend(events,{from,until,today,holiday=()=>false}){
 const start=from>today?from:today,candidates=[],cycles={};
 const branches=Object.keys(BRANCHES);
 for(const branch of branches){
  const cycle=cycles[branch]=branchCycle(events,branch);
  for(const slot of cycle.slots){
   const dates=slot.dates;
   dates.forEach((a,i)=>{
    const next=dates[i+1];
    for(let t=date(a)+slot.interval*DAY;;t+=slot.interval*DAY){
     const day=iso(t);
     if(day>until)break;
     if(next&&date(next)-t<slot.interval*DAY)break;
     if(day<start)continue;
     const end=iso(t+slot.duration*DAY);
     if(events.some(e=>e.branch===branch&&e.start<=end&&e.end>=day))continue;
     candidates.push({branch,start:day,end,interval:slot.interval});
    }
   });
  }
 }
 const busy=new Set(events.map(e=>e.start)),picked=[];
 const offDay=c=>{for(let t=date(c.start);t<=date(c.end);t+=DAY)if(holiday(iso(t)))return true;return false;};
 const byDay=new Map();
 for(const c of candidates)(byDay.get(c.start)??byDay.set(c.start,[]).get(c.start)).push(c);
 for(const day of [...byDay.keys()].sort()){
  if(busy.has(day))continue;
  const options=[];
  for(const c of byDay.get(day)){
   if(offDay(c)||picked.some(p=>p.branch===c.branch&&p.start<=c.end&&p.end>=c.start))continue;
   const pool=[...events,...picked],last=lastSetDates(pool,c.branch,c.start);
   // 곧(한 주기 안에) 실제로 잡혀 있는 섹터는 고르지 않습니다.
   const soon=new Set(events.filter(e=>e.branch===c.branch&&e.start>=c.start&&date(e.start)-date(c.start)<=c.interval*DAY).flatMap(e=>splitSector(e.sector,c.branch)));
   const order=baseSectors(c.branch),sectors=order.filter(s=>!soon.has(s));
   if(!sectors.length)continue;
   sectors.sort((a,b)=>(last[a]??'')<(last[b]??'')?-1:(last[a]??'')>(last[b]??'')?1:order.indexOf(a)-order.indexOf(b));
   const sector=sectors[0],since=last[sector]?Math.round((date(c.start)-date(last[sector]))/DAY):null;
   options.push({...c,sector,since});
  }
  if(!options.length)continue;
  // 한 번도 세팅 안 한 섹터(since=null)가 가장 먼저, 다음은 오래된 순, 같으면 지점 순서
  options.sort((a,b)=>(b.since??Infinity)-(a.since??Infinity)||branches.indexOf(a.branch)-branches.indexOf(b.branch));
  const o=options[0];
  picked.push({id:`rec:${o.branch}:${o.start}`,recommended:true,branch:o.branch,sector:o.sector,start:o.start,end:o.end,time:cycles[o.branch].time,note:cycles[o.branch].note,since:o.since});
 }
 return picked.sort((a,b)=>a.start.localeCompare(b.start)||a.branch.localeCompare(b.branch));
}

// 사람이 읽는 주기 설명. 예: '남천점 · 월·수 · 2주 간격'
const WEEKDAYS='일월화수목금토';
export function describeCycle(events,branch){
 const c=branchCycle(events,branch);
 if(!c.slots.length)return `${branch} · 기록 부족`;
 const intervals=[...new Set(c.slots.map(s=>s.interval))].map(n=>n%7===0?`${n/7}주`:`${n}일`).join('/');
 return `${branch} · ${c.slots.map(s=>WEEKDAYS[s.weekday]).join('·')} · ${intervals} 간격`;
}
