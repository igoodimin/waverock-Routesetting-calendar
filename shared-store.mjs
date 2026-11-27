import {validArt} from './event-art.mjs';
import {SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY} from './config.mjs';
import {validHoliday} from './holidays.mjs';
import {validEvent} from './calendar.mjs';
export const configured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
async function request(query, method='GET', body, table='calendar_events') {
  if (!configured) throw Error('공용 저장 서버가 아직 연결되지 않았습니다.');
  const response = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${table}?${query}`, {
    method, headers: {apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type':'application/json', Prefer:'return=representation'},
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000), cache:'no-store'
  });
  if (!response.ok) throw Error('공용 서버 요청에 실패했습니다. 연결과 서버 설정을 확인해 주세요.');
  return response.json();
}
export async function readEvents() {
  const events=[];
  for(let offset=0;;) {
    const page=await request(`select=*&order=id&limit=500&offset=${offset}`);
    if(!Array.isArray(page) || !page.every(e=>validEvent(e)&&Number.isInteger(e.version))) throw Error('공용 일정 데이터 형식을 확인해 주세요.');
    events.push(...page); if(!page.length) return events; offset+=page.length;
  }
}
export async function writeEvent(event, version) {
  const query=version===undefined ? '' : `id=eq.${encodeURIComponent(event.id)}&version=eq.${version}`;
  const rows=await request(query, version===undefined?'POST':'PATCH', {...event,version:version===undefined?1:version+1});
  if(rows.length!==1) throw Error('다른 사용자가 이 일정을 변경하거나 삭제했습니다. 창을 닫고 다시 열어 수정해 주세요.');
  return rows[0];
}
export async function removeEvent(id,version) {
  const rows=await request(`id=eq.${encodeURIComponent(id)}&version=eq.${version}`,'DELETE');
  if(rows.length!==1) throw Error('다른 사용자가 이 일정을 변경하거나 삭제했습니다. 창을 닫고 다시 열어 확인해 주세요.');
}

export async function readHolidays() {
 const result=[];
 for(let offset=0;;){
  const page=await request(`select=*&order=id&limit=500&offset=${offset}`,'GET',undefined,'calendar_holidays');
  if(!Array.isArray(page)||!page.every(row=>validHoliday(row)&&Number.isInteger(row.version)&&row.version>0))throw Error('공용 공휴일 데이터 형식을 확인해 주세요.');
  result.push(...page);if(!page.length)return result;offset+=page.length;
 }
}
export async function writeHoliday(row,version){
 if(!validHoliday(row))throw Error('공휴일 날짜와 이름을 확인해 주세요.');
 const query=version===undefined?'':`id=eq.${encodeURIComponent(row.id)}&version=eq.${version}`;
 const rows=await request(query,version===undefined?'POST':'PATCH',{...row,version:version===undefined?1:version+1},'calendar_holidays');
 if(rows.length!==1)throw Error('다른 사용자가 공휴일을 변경했습니다. 창을 닫고 다시 열어 주세요.');
 return rows[0];
}

export async function readArt(){
 const result=[];
 for(let offset=0;;){
  const page=await request(`select=*&order=id&limit=50&offset=${offset}`,'GET',undefined,'calendar_art');
  if(!Array.isArray(page)||!page.every(row=>validArt(row)&&Number.isInteger(row.version)&&row.version>0))throw Error('이벤트 데이터 형식을 확인해 주세요.');
  result.push(...page);if(!page.length)return result;offset+=page.length;
 }
}
export async function writeArt(row,version){
 if(!validArt(row))throw Error('이벤트 날짜·이름·이미지를 확인해 주세요.');
 const query=version===undefined?'':`id=eq.${encodeURIComponent(row.id)}&version=eq.${version}`;
 const rows=await request(query,version===undefined?'POST':'PATCH',{...row,version:version===undefined?1:version+1},'calendar_art');
 if(rows.length!==1)throw Error('다른 사용자가 이벤트를 변경했습니다. 창을 닫고 다시 열어 주세요.');
 return rows[0];
}

export function validMonthState(row){
 return row&&typeof row.id==='string'&&/^(19\d{2}|20\d{2}|21\d{2}|2200)-(0[1-9]|1[0-2])$/.test(row.id)&&typeof row.is_draft==='boolean';
}
export async function readMonthState(id){
 const rows=await request(`id=eq.${encodeURIComponent(id)}&select=*`,'GET',undefined,'calendar_months');
 if(!Array.isArray(rows)||rows.length>1||!rows.every(row=>validMonthState(row)&&Number.isInteger(row.version)&&row.version>0))throw Error('월 상태 데이터를 확인해 주세요.');
 return rows[0]??null;
}
export async function writeMonthState(row,version){
 if(!validMonthState(row))throw Error('월 상태를 확인해 주세요.');
 const query=version===undefined?'':`id=eq.${encodeURIComponent(row.id)}&version=eq.${version}`;
 const rows=await request(query,version===undefined?'POST':'PATCH',{...row,version:version===undefined?1:version+1},'calendar_months');
 if(rows.length!==1)throw Error('다른 사용자가 월 상태를 변경했습니다. 최신 상태를 확인하고 다시 시도해 주세요.');
 return rows[0];
}

// 시안 A·B·C: 한 달에 시안마다 한 줄. events에는 그 달에 시작하는 일정 전체를 담습니다.
export const DRAFT_SLOTS=['A','B','C'];
export function validDraft(row){
 if(!row||typeof row.id!=='string')return false;
 const match=/^((?:19\d{2}|20\d{2}|21\d{2}|2200)-(?:0[1-9]|1[0-2])):([ABC])$/.exec(row.id);
 return Boolean(match)&&row.month===match[1]&&row.slot===match[2]&&Array.isArray(row.events)&&row.events.length<=200&&
  row.events.every(e=>validEvent(e)&&e.start.startsWith(row.month+'-'))&&new Set(row.events.map(e=>e.id)).size===row.events.length;
}
const draftBody=row=>({id:row.id,month:row.month,slot:row.slot,events:row.events.map(({version,...e})=>e)});
export async function readDrafts(month){
 const rows=await request(`month=eq.${encodeURIComponent(month)}&select=*&order=id`,'GET',undefined,'calendar_drafts');
 if(!Array.isArray(rows)||!rows.every(row=>validDraft(row)&&Number.isInteger(row.version)&&row.version>0))throw Error('시안 데이터 형식을 확인해 주세요.');
 return rows;
}
export async function writeDraft(row,version){
 const body=draftBody(row);
 if(!validDraft(body))throw Error('시안 일정을 확인해 주세요. 시안에는 그 달에 시작하는 일정만 넣을 수 있어요.');
 const query=version===undefined?'':`id=eq.${encodeURIComponent(row.id)}&version=eq.${version}`;
 const rows=await request(query,version===undefined?'POST':'PATCH',{...body,version:version===undefined?1:version+1},'calendar_drafts');
 if(rows.length!==1)throw Error('다른 사용자가 이 시안을 바꿨습니다. 새로고침한 뒤 다시 시도해 주세요.');
 return rows[0];
}
export async function removeDraft(id,version){
 const rows=await request(`id=eq.${encodeURIComponent(id)}&version=eq.${version}`,'DELETE',undefined,'calendar_drafts');
 if(rows.length!==1)throw Error('다른 사용자가 이 시안을 바꿨습니다. 새로고침한 뒤 다시 시도해 주세요.');
}
// 실제 일정(그 달) ↔ 시안 비교: 추가·수정·삭제 목록
const DIFF_FIELDS=['branch','sector','start','end','time','note','sector_en','note_en','show_logo'];
const diffField=(e,k)=>k==='show_logo'?e.show_logo!==false:(e[k]??'');
export function draftDiff(real,draft){
 const byId=new Map(real.map(e=>[e.id,e])),ids=new Set(draft.map(e=>e.id));
 return {added:draft.filter(e=>!byId.has(e.id)),
  changed:draft.filter(e=>byId.has(e.id)&&DIFF_FIELDS.some(k=>diffField(e,k)!==diffField(byId.get(e.id),k))).map(next=>({prev:byId.get(next.id),next})),
  removed:real.filter(e=>!ids.has(e.id))};
}
