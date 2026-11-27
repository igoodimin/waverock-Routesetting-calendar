document.body.innerHTML="\n<header class=\"wr-header\"><a class=\"wr-home\" href=\"https://igoodimin.github.io/waverock-design-tools/\">← 디자인 툴</a><div class=\"header-intro\"><h1>세팅 달력</h1></div><span class=\"badge\">누구나 편집 가능한 공용 달력</span><nav class=\"language-nav\" aria-label=\"출력 언어\"><a id=\"link-ko\" href=\"index.html\">한국어</a><a id=\"link-en\" href=\"en.html\">English</a></nav></header>\n<main><div class=\"settings-sidebar\"><button type=\"button\" id=\"settings-toggle\" aria-controls=\"settings-panel\" aria-expanded=\"true\" aria-label=\"사이드바 숨기기\" data-tooltip=\"사이드바 숨기기\"><svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4\"/><path d=\"M9 3v18\"/></svg></button><aside id=\"settings-panel\">\n<section><h2>01 <span>수정할 일정</span></h2><div class=\"month-row\"><label>년도<input id=\"year\" type=\"number\" min=\"1900\" max=\"2200\" value=\"2026\"></label><label>월<select id=\"month\"></select></label></div><div class=\"month-navigation\"><button id=\"previous-month\" aria-label=\"이전 달\">← 이전 달</button><button id=\"next-month\" aria-label=\"다음 달\">다음 달 →</button></div><p id=\"range\" class=\"hint\"></p><p id=\"holiday-coverage\" class=\"hint\"></p></section>\n<section><h2>02 <span>세팅 일정 추가</span></h2><label>지점<select id=\"branch\"></select></label><label>섹터<select id=\"sector\"></select></label><p class=\"hint\">날짜칸을 클릭하거나 드래그하세요.<br>팝업에서 일정을 지정하고 저장하세요.</p><div class=\"legend\"><span class=\"dot nam\"></span>남천 <span class=\"dot seo\"></span>서면 <span class=\"dot bus\"></span>부산대</div><label class=\"toggle\"><input id=\"recommend-toggle\" type=\"checkbox\" checked> 추천 일정 보기 (흐린 점선 카드)</label><p class=\"hint\">지난 기록으로 세팅 요일과 지점별 주기를 읽어, 오늘 이후 세팅 요일마다 1개씩 추천합니다. 차례가 된 지점의 세팅한 지 가장 오래된 섹터를 고르고, 일정이 있는 날과 공휴일은 비웁니다. 누르면 일정으로 추가할 수 있어요. PNG에는 나오지 않습니다.</p><p id=\"cycle-info\" class=\"hint cycle-info\"></p></section>\n<section><h2>03 <span>이미지 추출</span></h2><button id=\"export\" class=\"primary\" disabled>PNG 다운로드</button><a id=\"sector-image-link\" class=\"link-button\" href=\"https://igoodimin.github.io/waverock-sector-image/\">지점별 세팅 이미지 만들기</a><p class=\"hint\">2160 × 2700 px · 150 dpi<br>1080 × 1350 디자인의 2배 해상도</p></section><p id=\"translation-warning\" class=\"hint\" role=\"status\"></p><p id=\"status\" role=\"status\" aria-live=\"polite\">디자인 소스를 불러오는 중…</p></aside></div>\n<div class=\"workspace\"><div class=\"draft-bar\"><div id=\"draft-tabs\" class=\"draft-tabs\" role=\"tablist\" aria-label=\"실제 일정과 시안 전환\"></div><div id=\"draft-actions\" class=\"draft-actions\"></div></div><p id=\"draft-message\" class=\"hint draft-message\" role=\"status\"></p><div class=\"preview-top\"><span>카드를 클릭하면 수정할 수 있어요</span><button type=\"button\" id=\"refresh\">새로고침</button></div><div id=\"calendar-views\" class=\"calendar-views\"></div><details class=\"schedule-list\"><summary>표시 중인 일정 <span id=\"count\">0</span></summary><div id=\"events\"></div></details></div></main>\n<dialog id=\"editor\"><form id=\"edit-form\"><div class=\"dialog-head\"><div><p class=\"eyebrow\">SETTING SCHEDULE</p><h2 id=\"editor-title\">세팅 일정 수정</h2></div><button type=\"button\" id=\"close\" class=\"icon\" aria-label=\"닫기\">×</button></div><label>지점<select id=\"edit-branch\"></select></label><label>섹터 선택<select id=\"edit-sector-choice\"></select></label><label>섹터명 · 직접 입력 가능<input id=\"edit-sector\" required maxlength=\"40\"></label><label>섹터명 · 영문<input id=\"edit-sector-en\" maxlength=\"40\" placeholder=\"미입력 시 국문 표시\"></label><div class=\"month-row\"><label>시작일<input id=\"edit-start\" type=\"date\" required></label><label>종료일<input id=\"edit-end\" type=\"date\" required></label></div><label>시간<input id=\"edit-time\" maxlength=\"40\" required></label><label>안내 문구<input id=\"edit-note\" maxlength=\"40\" required></label><label>안내 문구 · 영문<input id=\"edit-note-en\" maxlength=\"40\" placeholder=\"미입력 시 국문 표시\"></label><label class=\"toggle\"><input id=\"edit-show-logo\" type=\"checkbox\" checked> 카드에 로고 표시</label><p id=\"form-error\" role=\"alert\"></p><div class=\"dialog-actions\"><button type=\"button\" id=\"delete\" class=\"danger\">일정 삭제</button><button id=\"editor-save\" class=\"primary\" type=\"submit\">수정 저장</button></div><section class=\"art-editor\" aria-labelledby=\"art-title\"><h2 id=\"art-title\">이벤트 설정</h2><label>적용 날짜<input id=\"art-date\" type=\"date\" min=\"1900-01-01\" max=\"2201-12-31\"></label><label>이벤트명<textarea id=\"art-name\" rows=\"3\" maxlength=\"40\" placeholder=\"Enter로 줄바꿈 · 최대 3줄\" aria-describedby=\"art-text-hint\"></textarea></label><label>이벤트명 · 영문<textarea id=\"art-name-en\" rows=\"3\" maxlength=\"40\" placeholder=\"최대 3줄 · 미입력 시 국문 표시\"></textarea></label><p class=\"hint\" id=\"art-text-hint\">최대 3줄·전체 40자. 글씨 크기는 이미지가 없는 이벤트에 적용됩니다.</p><label>글씨 크기 (px)<input id=\"art-font-size\" type=\"number\" min=\"12\" max=\"36\" step=\"1\" value=\"20\"></label><label>이벤트 배경색<input id=\"art-background-color\" type=\"color\" value=\"#e4c64f\"></label><label>이벤트 이미지 · 선택<input id=\"art-file\" type=\"file\" accept=\"image/jpeg,image/png,image/webp\" aria-describedby=\"art-hint\"></label><p class=\"hint\" id=\"art-hint\">권장 크기: 632 × 608px (가로:세로 약 1.04:1). JPG·PNG·WebP, 10MB 이하.<br>날짜칸에 맞춰 중앙 크롭하며, 날짜는 이미지 위에 표시됩니다.<br>이미지가 없으면 선택한 배경색에 이벤트명을 표시합니다. 세팅 일정이 있으면 날짜·공휴일 아래 오른쪽 정렬, 없으면 중앙 정렬합니다.</p><img id=\"art-preview\" alt=\"이벤트 이미지 중앙 크롭 미리보기\" hidden><button type=\"button\" id=\"art-remove-image\">이미지 제거</button><p class=\"hint\">날짜별 이벤트 1개를 설정합니다. 아래 버튼은 이벤트만 저장하며 세팅 일정은 별도로 유지됩니다.</p><p id=\"art-error\" role=\"status\" aria-live=\"polite\"></p><div class=\"dialog-actions\"><button type=\"button\" id=\"art-delete\" class=\"danger\">이벤트 삭제</button><button type=\"button\" id=\"art-save\" class=\"primary\">이벤트 저장</button></div></section><section class=\"holiday-editor\" aria-labelledby=\"holiday-title\"><h2 id=\"holiday-title\">공휴일 설정</h2><label>적용 날짜<input id=\"holiday-date\" type=\"date\" min=\"1900-01-01\" max=\"2201-12-31\"></label><label>표시 방식<select id=\"holiday-mode\"><option value=\"auto\">한국 공식 공휴일 자동 표시</option><option value=\"custom\">공휴일명 직접 입력</option><option value=\"off\">공휴일 표시 해제</option></select></label><label>공휴일명<input id=\"holiday-name\" maxlength=\"40\" placeholder=\"공휴일명을 입력하세요\"></label><label>공휴일명 · 영문<input id=\"holiday-name-en\" maxlength=\"40\" placeholder=\"미입력 시 국문 표시\"></label><p class=\"hint\" id=\"holiday-hint\"></p><p class=\"hint\">아래 버튼은 공휴일만 저장합니다. 세팅 일정은 위 버튼으로 따로 저장하세요.</p><p id=\"holiday-error\" role=\"status\" aria-live=\"polite\"></p><button type=\"button\" id=\"holiday-save\" class=\"primary\">공휴일 저장</button></section></form></dialog>\n<dialog id=\"draft-confirm\"><div class=\"dialog-head\"><div><p class=\"eyebrow\">DRAFT</p><h2 id=\"draft-confirm-title\">시안 확정</h2></div></div><p id=\"draft-confirm-summary\" class=\"hint\"></p><ul id=\"draft-diff\" class=\"draft-diff\"></ul><p id=\"draft-confirm-error\" role=\"alert\"></p><div class=\"dialog-actions\"><button type=\"button\" id=\"draft-cancel\">취소</button><button type=\"button\" id=\"draft-apply\" class=\"primary\">실제 달력에 반영</button></div></dialog>\n";
function addHelp(anchor, label, notes) {
 const button=document.createElement('button');
 button.type='button';
 button.className='info-button';
 button.textContent='ⓘ';
 button.setAttribute('aria-label',label+' 설명');
 const tip=document.createElement('div');
 tip.className='info-popup';
 tip.popover='manual';
 tip.role='tooltip';
 tip.id='help-'+document.querySelectorAll('.info-popup').length;
 button.setAttribute('aria-describedby',tip.id);
 anchor.append(button);
 anchor.after(tip);
 tip.append(...notes);
 let timer;
 function close(){clearTimeout(timer);tip.hidePopover();}
 function open(){
  clearTimeout(timer);
  tip.showPopover();
  const rect=button.getBoundingClientRect();
  tip.style.left=Math.max(8,Math.min(rect.left,document.documentElement.clientWidth-tip.offsetWidth-8))+'px';
  tip.style.top=(rect.bottom+tip.offsetHeight+8<=innerHeight?rect.bottom+4:Math.max(8,rect.top-tip.offsetHeight-4))+'px';
 }
 function later(){timer=setTimeout(()=>{if(document.activeElement!==button&&!tip.matches(':hover'))close();},120);}
 button.onpointerenter=open;
 button.onfocus=open;
 button.onclick=open;
 button.onpointerleave=later;
 button.onblur=later;
 tip.onpointerenter=()=>clearTimeout(timer);
 tip.onpointerleave=later;
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&tip.matches(':popover-open')){event.preventDefault();close();}
 });
 document.addEventListener('pointerdown',event=>{
  if(!tip.contains(event.target)&&event.target!==button)close();
 });
}
for(const section of document.querySelectorAll('#settings-panel section,.art-editor,.holiday-editor')){
 const heading=section.querySelector('h2');
 addHelp(heading,heading.textContent.trim(),section.querySelectorAll('.hint:not(#range)'));
}
const previewHint=document.querySelector('.preview-top > span');
const previewNote=document.createElement('p');
previewNote.id='preview-instructions';
previewNote.textContent=previewHint.textContent;
previewHint.textContent='';
addHelp(previewHint,'달력 편집',[previewNote]);
const settingsToggle=document.getElementById('settings-toggle');
const settingsPanel=document.getElementById('settings-panel');
settingsToggle.addEventListener('click',()=>{
 const collapsed=!settingsPanel.hidden;
 settingsPanel.hidden=collapsed;
 settingsPanel.closest('main').classList.toggle('settings-collapsed',collapsed);
 settingsToggle.setAttribute('aria-expanded',String(!collapsed));
 const label=collapsed?'사이드바 표시':'사이드바 숨기기';
 settingsToggle.setAttribute('aria-label',label);
 settingsToggle.dataset.tooltip=label;
});
await import('./app.mjs');
