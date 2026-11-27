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

// 전체 기록에서 세팅하는 요일을 구합니다(기록의 20% 이상). 예: 월·수
export function settingWeekdays(events){
 const starts=[...new Set(events.map(e=>e.start))],counts=new Map();
 for(const s of starts){const d=new Date(date(s)).getUTCDay();counts.set(d,(counts.get(d)??0)+1);}
 const threshold=Math.max(2,Math.ceil(starts.length*0.2));
 return [...counts].filter(([,n])=>n>=threshold).map(([d])=>d).sort();
}

// from~until 사이에서 오늘(today) 이후의 세팅 요일마다 추천을 1개씩 채웁니다.
// 세팅은 하루에 한 곳만 하므로, 실제 일정이 시작하는 날과 공휴일(holiday)만 비웁니다.
// 같은 주에는 같은 지점을 두 번 추천하지 않습니다. 날마다 이번 주에 아직 안 한 지점 중 주기상 가장 늦어진 지점을 고르고, 섹터는 세팅한 지 가장 오래된 곳입니다.
export function recommend(events,{from,until,today,holiday=()=>false}){
 const start=from>today?from:today,branches=Object.keys(BRANCHES),weekdays=settingWeekdays(events);
 if(!weekdays.length)return [];
 const cycles=Object.fromEntries(branches.map(b=>[b,branchCycle(events,b)]));
 const busy=new Set(events.map(e=>e.start)),picked=[];
 const offDay=(a,b)=>{for(let t=date(a);t<=date(b);t+=DAY)if(holiday(iso(t)))return true;return false;};
 // 지점의 다음 차례: 그 요일 칸의 마지막 세팅 + 간격. 요일이 맞지 않으면 가장 짧은 간격으로 봅니다.
 const dueOn=(branch,day)=>{
  const c=cycles[branch];if(!c.slots.length)return null;
  const weekday=new Date(date(day)).getUTCDay(),slot=c.slots.find(s=>s.weekday===weekday);
  const interval=slot?.interval??Math.min(...c.slots.map(s=>s.interval));
  const own=[...events,...picked].filter(e=>e.branch===branch&&e.start<day&&(!slot||new Date(date(e.start)).getUTCDay()===weekday)).map(e=>e.start).sort();
  const last=own.at(-1);
  return {due:last?date(last)+interval*DAY:-Infinity,interval,duration:slot?.duration??c.slots[0].duration,fits:!!slot};
 };
 for(let t=date(start);iso(t)<=until;t+=DAY){
  const day=iso(t);
  if(!weekdays.includes(new Date(t).getUTCDay())||busy.has(day))continue;
  const options=[];
  for(const branch of branches){
   const d=dueOn(branch,day);if(!d)continue;
   const end=iso(t+d.duration*DAY);
   if(offDay(day,end)||events.some(e=>e.branch===branch&&e.start<=end&&e.end>=day)||picked.some(p=>p.branch===branch&&p.start<=end&&p.end>=day))continue;
   const last=lastSetDates([...events,...picked],branch,day);
   // 곧(한 주기 안에) 실제로 잡혀 있는 섹터는 고르지 않습니다.
   const soon=new Set(events.filter(e=>e.branch===branch&&e.start>=day&&date(e.start)-t<=d.interval*DAY).flatMap(e=>splitSector(e.sector,branch)));
   const order=baseSectors(branch),sectors=order.filter(s=>!soon.has(s));
   if(!sectors.length)continue;
   sectors.sort((a,b)=>(last[a]??'')<(last[b]??'')?-1:(last[a]??'')>(last[b]??'')?1:order.indexOf(a)-order.indexOf(b));
   // 번호가 이어지는 섹터는 이어서 합니다. 예: 남천점 브라운1 다음 세팅은 브라운2
   const prev=[...events,...picked].filter(e=>e.branch===branch&&e.start<day).sort((a,b)=>a.start.localeCompare(b.start)).at(-1);
   const prevParts=prev?splitSector(prev.sector,branch):[],m=prevParts.length===1?prevParts[0].match(/^(.*?)(\d+)$/):null;
   const follow=m?`${m[1]}${Number(m[2])+1}`:null;
   const sector=follow&&sectors.includes(follow)?follow:sectors[0],since=last[sector]?Math.round((t-date(last[sector]))/DAY):null;
   // 같은 주(월~일)에 이미 세팅한(실제·추천) 지점은 고르지 않습니다.
   const monday=t-((new Date(t).getUTCDay()+6)%7)*DAY,weekStart=iso(monday),weekEnd=iso(monday+6*DAY);
   const sameWeek=[...events,...picked].some(e=>e.branch===branch&&e.start>=weekStart&&e.start<=weekEnd);
   if(sameWeek)continue;
   options.push({branch,sector,since,end,fits:d.fits,late:(t-d.due)/(d.interval*DAY)});
  }
  if(!options.length)continue;
  // 이 요일에 세팅하던 지점 먼저 → 차례가 많이 지난 순 → 섹터가 오래된 순 → 지점 순서
  options.sort((a,b)=>b.fits-a.fits||b.late-a.late||(b.since??Infinity)-(a.since??Infinity)||branches.indexOf(a.branch)-branches.indexOf(b.branch));
  const o=options[0];
  picked.push({id:`rec:${o.branch}:${day}`,recommended:true,branch:o.branch,sector:o.sector,start:day,end:o.end,time:cycles[o.branch].time,note:cycles[o.branch].note,since:o.since});
 }
 return picked;
}

// 사람이 읽는 주기 설명. 예: '남천점 · 월·수 · 2주 간격'
const WEEKDAYS='일월화수목금토';
export function describeCycle(events,branch){
 const c=branchCycle(events,branch);
 if(!c.slots.length)return `${branch} · 기록 부족`;
 const intervals=[...new Set(c.slots.map(s=>s.interval))].map(n=>n%7===0?`${n/7}주`:`${n}일`).join('/');
 return `${branch} · ${c.slots.map(s=>WEEKDAYS[s.weekday]).join('·')} · ${intervals} 간격`;
}
