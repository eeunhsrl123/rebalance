import {MODES,getMode} from './modes/index.js';
import {REDUCE_MOTION} from './modes/marker.js';
import {resolveStartLevel,recommendModeId,safetyCeiling} from './difficulty.js';
import {getSettings,getSessions,saveSettings,hasSafetyAck,rememberLevel,addSession,updateLastSession} from './storage.js';
import {toDateKey} from './stats.js';
import {setSoundEnabled,resumeAudio} from './audio.js';
import {runExercise} from './engine.js';
import {renderDashboard} from './dashboard.js';
import {disclaimer,redFlags,acute,instructions,safetyNotes,references,faq} from './content.js';

const app=document.querySelector('#app');
const sound=document.querySelector('#sound');
const icons={
  pursuit:'<path d="M4 20c7 0 5-10 12-10s5 10 12 10"/><circle cx="16" cy="10" r="3"/>',
  saccade:'<circle cx="6" cy="16" r="3"/><path d="M12 16h12m-4-4 4 4-4 4"/><circle cx="27" cy="16" r="2"/>',
  vor:'<circle cx="16" cy="16" r="4"/><path d="M7 8a12 12 0 0 1 18 0M4 6v5h5m19 15v-5h-5M7 24a12 12 0 0 0 18 0"/>',
  gazeshift:'<circle cx="7" cy="12" r="4"/><circle cx="25" cy="12" r="4"/><path d="M6 23h20m-4-3 4 3-4 3"/>',
  optokinetic:'<path d="M6 5v22m7-22v22m7-22v22m7-22v22"/><circle cx="16" cy="16" r="4" fill="#14303a"/>',
  ballgame:'<path d="M5 7h8m6 0h8M9 12h14M8 26h16"/><circle cx="17" cy="19" r="3"/>'
};
const icon=id=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`;
const routeMode=mode=>`#/exercise/${mode.id}`;
const button=(href,label,kind='primary')=>`<a class="button ${kind}" href="${href}">${label}</a>`;
const banner=()=>`<aside class="disclaimer">${disclaimer}</aside>`;
const list=items=>`<ul>${items.map(item=>`<li>${item}</li>`).join('')}</ul>`;
const cards=()=>`<div class="mode-grid">${MODES.map(mode=>`
  <a class="mode-card" href="${routeMode(mode)}"><span class="mode-icon">${icon(mode.id)}</span>
  <span><strong>${mode.name}</strong><small>${mode.short}</small></span><span aria-hidden="true" class="mode-arrow">↗</span></a>`).join('')}</div>`;

function segments(id,label,values,selected) {
  return `<div class="segment-field"><strong id="${id}-label">${label}</strong>
    <div id="${id}" class="segments" role="group" aria-labelledby="${id}-label">${values.map(([value,text])=>
      `<button type="button" data-value="${value}" aria-pressed="${value===selected}">${text}</button>`).join('')}</div></div>`;
}
function bindSegments(id,callback) {
  const group=app.querySelector('#'+id);
  group.addEventListener('click',event => {
    const clicked=event.target.closest('button');
    if (!clicked) return;
    for (const button of group.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button===clicked));
    callback(Number(clicked.dataset.value)||null);
  });
}
const times=[[60,'60초'],[90,'90초'],[120,'120초']];
const target=`<svg class="hero-target" viewBox="0 0 360 260" fill="none" aria-hidden="true">
  <path d="M180 12v36m0 164v36M62 130h36m164 0h36" stroke="#47776f" stroke-width="1.5"/>
  <circle cx="180" cy="130" r="91" stroke="#47776f" stroke-width="1.2"/>
  <circle cx="180" cy="130" r="61" stroke="#74d7c6" stroke-width="2"/>
  <circle cx="180" cy="130" r="13" fill="#f2c66b"/>
  <circle class="orbit" cx="180" cy="39" r="5" fill="#74d7c6"/>
</svg>`;

function home() {
  const recommended=getMode(recommendModeId(getSessions()));
  const settings=getSettings();
  app.innerHTML=`
    <section class="hero"><div><p class="eyebrow">전정 재활 · 눈 운동</p>
      <h1>한 점에 시선을 두고<br>균형을 되찾으세요</h1>
      <p class="hero-lead">움직이는 표적을 따라가거나 한 점에 시선을 고정해 보세요. 내게 편안한 속도로 시작하고 운동 뒤의 어지럼을 기록할 수 있어요.</p>
      <div class="actions">${button('#/exercise','운동 시작하기')}${button('#/learn','전정신경염 알아보기','secondary')}</div>
    </div><div class="target-field">${target}</div></section>
    <div class="home-columns">
      <section class="panel recommendation"><p class="eyebrow">오늘의 추천 운동</p><h2>${recommended.name}</h2><p>${recommended.short}</p>${button(routeMode(recommended),'바로 시작','secondary')}</section>
      <section class="panel"><h2>모든 운동 공통 설정</h2>
        ${segments('bulk-level','난이도',[[0,'자동'],...[1,2,3,4,5].map(level=>[level,String(level)])],settings.bulkLevel||0)}
        ${segments('bulk-time','운동 시간',times,settings.bulkDurationSec??60)}
      </section>
    </div>
    <section class="mode-section"><h2>눈 운동 6가지</h2>${cards()}</section>`;
  bindSegments('bulk-level',bulkLevel=>saveSettings({bulkLevel}));
  bindSegments('bulk-time',bulkDurationSec=>saveSettings({bulkDurationSec}));
}
function learn() {
  app.innerHTML=`
    <div class="page-heading"><p class="eyebrow">전정 재활 · 알아보기</p><h1>전정신경염 알아보기</h1><p>전정신경염은 귓속의 균형 정보를 뇌로 전달하는 전정신경에 이상이 생겨 갑작스러운 어지럼과 균형 문제를 일으키는 질환입니다.</p></div>
    <article class="reading">
      <section class="panel"><h2>왜 눈 운동이 회복에 좋을까요?</h2>
        <p>머리가 움직여도 표적이 또렷하게 보이도록 <abbr title="머리 움직임과 반대 방향으로 눈을 움직여 시야를 안정시키는 반사">전정안반사(VOR)</abbr>가 작동합니다. 의료진이 처방한 시선 안정화 운동은 뇌가 달라진 감각 정보에 적응하도록 돕습니다. 부드러운 추적과 빠른 시선 이동은 각기 다른 눈 움직임을 연습하는 활동입니다. 시선 안정화 처방은 치료사와 상의하세요.</p></section>
      <section class="panel"><h2>어떻게 하면 효과적일까요?</h2><p>${acute}</p>
        <p>상태가 안정된 뒤 치료사가 정한 운동을 짧게 나눠 반복하세요. 1~2분 단위로 나눌지, 하루에 몇 번 할지는 증상에 맞춰 조절할 수 있습니다. APTA 지침의 급성·아급성기 일측 전정기능 저하 기준은 하루 3회 이상, 시선 안정화 운동 합계 12분 이상입니다. 만성기 기준은 하루 3~5회, 합계 20분 이상입니다. 이 권고는 전문가의 평가와 지도 아래 적용됩니다.</p>
        <p>회복 속도는 개인마다 다릅니다. 서서 진행하려면 앉은 운동을 안정적으로 수행하고 치료사에게 낙상 위험을 평가받으세요.</p></section>
      <section class="panel"><h2>이럴 땐 전문의와 상담하세요</h2><p>어지럼이 심해지거나 운동을 멈춘 뒤에도 지속되는 경우, 또는 넘어질 뻔하거나 일상생활이 어렵다면 전문의와 상담하세요.</p><p class="danger-line">⚠ 아래 증상에는 즉시 응급 진료가 필요합니다.</p>${list(redFlags)}</section>
      <section class="panel"><h2>회복 타임라인</h2><ol class="timeline"><li><strong>급성기</strong> 갑자기 시작한 심한 어지럼은 먼저 의료진의 평가를 받고 안정을 취하세요.</li><li><strong>아급성기</strong> 상태가 안정되면 전문가의 계획에 맞춰 앉아서 가볍게 시작하세요.</li><li><strong>보상·회복기</strong> 뇌가 새로운 감각 정보에 적응합니다. 어려운 활동은 치료사와 단계적으로 조절하세요.</li></ol></section>
      <section class="panel"><h2>자주 묻는 질문</h2>${faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
      <section class="panel"><h2>용어 풀이</h2><dl><dt>전정안반사(VOR)</dt><dd>고개가 움직일 때 시야를 안정시키는 반사입니다.</dd><dt>전정 보상</dt><dd>뇌가 달라진 균형 정보에 적응하는 과정입니다.</dd><dt>시운동성 자극</dt><dd>흐르는 줄무늬처럼 시야를 넓게 채우는 움직임입니다.</dd></dl></section>
      <section class="panel"><h2>참고 자료</h2><p class="eyebrow">임상 감수 예정</p><ul>${references.map(([name,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></section>
      <section class="panel"><h2>균형 운동은 치료사와 함께</h2><p>안전하게 시작할 수 있도록 상담할 내용을 확인하세요.</p>${button('#/balance','균형 운동 안내','secondary')}</section>
    </article>`;
}
function balance() {
  app.innerHTML=`
    <div class="page-heading"><a class="back" href="#/learn">← 알아보기</a><h1>균형 운동은 치료사와 함께</h1>
      <p>서거나 걷는 운동은 어지럼이 생기면 넘어질 위험이 있습니다. 전정재활 치료사는 보행과 낙상 위험을 평가하고 안전한 자세와 보조 환경을 안내할 수 있습니다.</p></div>
    <section class="panel"><h2>치료사에게 물어볼 질문</h2>${list([
      '지금 제 상태에서 균형 운동을 시작해도 되나요?','어떤 자세와 보조 도구가 안전한가요?',
      '어떤 증상이 나타나면 운동을 멈춰야 하나요?','집에서 운동할 때 보호자나 치료사의 도움이 필요한가요?'
    ])}<p class="danger-line">⚠ 어지럽거나 몸이 불안정하면 앉아서 쉬고 이동할 때 도움을 받으세요.</p>
    ${button('#/exercise','눈 운동 하러 가기')}</section>`;
}

function showGate(mode) {
  app.innerHTML=`
    <div class="page-heading"><a class="back" href="#/exercise">← 다른 운동</a><h1>먼저 안전을 확인하세요</h1></div>
    <section class="panel safety-gate"><h2>이런 증상이 있으면 즉시 응급 진료를 받으세요</h2>
      <p>아래 증상이 하나라도 있으면 운동하지 마세요. 뇌졸중 등 응급 상태일 수 있습니다.</p>
      <ul class="red-flags">${redFlags.map(item=>`<li class="danger-line">⚠ ${item}</li>`).join('')}</ul>
      <p>${acute}</p><p class="muted">30일마다 다시 나타납니다.</p>
      <button type="button" class="primary" id="ack">확인했습니다 · 해당 없음</button><p id="ack-status" role="status"></p>
    </section>`;
  app.querySelector('#ack').addEventListener('click',() => {
    if (saveSettings({safetyAck:true,safetyAckTs:Date.now()})) route();
    else app.querySelector('#ack-status').textContent='안전 확인을 저장할 수 없습니다. 브라우저의 사이트 저장 설정을 확인하세요.';
  });
}
const vorDiagram=`<figure class="vor-diagram">
  <svg viewBox="0 0 300 85" role="img" aria-label="중앙 표적과 좌우 고개 돌림 방향"><circle cx="150" cy="41" r="23" fill="none" stroke="#74d7c6"/><circle cx="150" cy="41" r="9" fill="#74d7c6"/>
  <path d="M82 46H48l12-9m-12 9 12 9m158-9h34l-12-9m12 9-12 9" fill="none" stroke="#f2c66b" stroke-width="3" stroke-linecap="round"/></svg>
  <figcaption>VORx1 · 표적은 고정, 고개만 좌우 약 30° 이내의 편안한 범위로 움직이세요.</figcaption></figure>`;
function setup(mode) {
  const settings=getSettings();
  if (!hasSafetyAck(settings)) { showGate(mode); return; }
  const sessions=getSessions();
  const start=resolveStartLevel({sessions,mode:mode.id,hasScore:mode.hasScore,bulkLevel:settings.bulkLevel,reduceMotion:REDUCE_MOTION});
  const ceiling=safetyCeiling(sessions,mode.id);
  const durationOptions=[60,90,120];
  let duration=durationOptions.includes(settings.bulkDurationSec)?settings.bulkDurationSec:mode.defaultDurationSec;
  app.innerHTML=`
    <div class="page-heading"><a class="back" href="#/exercise">← 다른 운동</a><h1>${mode.name}</h1><p>${mode.description}</p></div>
    <div class="setup-grid">
      <section class="panel"><h2>운동 설정</h2>
        <label class="level-label" for="level">난이도 <output id="level-value" for="level">Lv.${start.level}</output></label>
        <input id="level" type="range" min="1" max="5" value="${start.level}" ${ceiling===1?'disabled':''}>
        <p class="muted">(${start.source==='bulk'?'공통 설정':'추천'} Lv.${start.source==='bulk'?settings.bulkLevel:start.level})</p>
        ${ceiling<5?`<p>직전 운동의 중단 또는 어지럼 기록에 따라 안전 상한은 Lv.${ceiling}입니다.</p>`:''}
        ${REDUCE_MOTION?'<p>동작 줄이기 설정에 따라 시작 난이도를 한 단계 낮췄습니다.</p>':''}
        ${segments('exercise-duration','운동 시간',times,duration)}
        <button type="button" id="start" class="primary">시작</button>
      </section>
      <section class="panel"><h2>이렇게 하세요</h2><ul class="checklist">${instructions[mode.id].map(instruction=>`<li>${instruction}</li>`).join('')}</ul>${mode.id==='vor'?vorDiagram:''}</section>
    </div>
    <section class="panel safety-panel"><h2>운동 전 안전 안내</h2>${list(safetyNotes)}<p class="danger-line">⚠ ${redFlags.join(' / ')}</p></section>`;
  const input=app.querySelector('#level');
  input.addEventListener('input',() => {
    input.value=Math.min(ceiling,Number(input.value));
    app.querySelector('#level-value').textContent=`Lv.${input.value}`;
  });
  bindSegments('exercise-duration',value=>{duration=value;});
  app.querySelector('#start').addEventListener('click',() => startExercise(mode,Math.min(ceiling,Number(input.value)),duration));
}

let activeRun=null;
async function startExercise(mode,level,durationSec) {
  const settings=getSettings();
  if (!hasSafetyAck(settings)) { route(); return; }
  if (activeRun) return;
  const stage=document.createElement('div');
  stage.className='exercise-stage';
  activeRun=stage;
  const firstTime=!settings.seenModes?.[mode.id];
  rememberLevel(mode.id,level);
  saveSettings({seenModes:{...settings.seenModes,[mode.id]:true}});
  resumeAudio();
  document.body.classList.add('exercise-mode');
  app.replaceChildren(stage);
  const startedHash=location.hash;
  const result=await runExercise({mode,level,durationSec,stageEl:stage,instruction:instructions[mode.id][0],firstTime});
  if (activeRun!==stage) return;
  activeRun=null;
  document.body.classList.remove('exercise-mode');
  if (result.aborted || location.hash!==startedHash) return;
  const now=new Date();
  const {aborted,...record}=result;
  const ts=Math.max(now.getTime(),(Number(getSessions().at(-1)?.ts)||0)+1);
  const saved=addSession({...record,date:toDateKey(now),ts,symptomScore:null});
  showResult(mode,result,ts,saved);
}

function showResult(mode,result,ts,saved) {
  app.innerHTML=`
    <div class="page-heading"><h1>운동 ${result.completed?'완료':'중단'}</h1><p>${result.completed?'운동을 마쳤어요. 편안히 앉아 잠시 쉬세요.':'중지를 선택했어요. 편안한 자세로 쉬면서 몸 상태를 살펴보세요.'}</p></div>
    <section class="panel result-card">
      ${result.score===null?'':`<p class="result-score"><span class="mono">${result.score}</span> 점</p>`}
      <p class="mono">${mode.name} · Lv.${result.level} · ${Math.round(result.durationSec)}초</p>
      <label for="symptom">운동 후 어지럼 0~10 <small>(입력해야 다음 단계로 올라갈 수 있어요)</small></label>
      <input type="range" id="symptom" min="0" max="10" value="0" aria-describedby="symptom-value">
      <div class="symptom-scale"><span>0 없음</span><output id="symptom-value" for="symptom">미입력</output><span>10 가장 심함</span></div>
      <button class="secondary" id="symptom-save" type="button">현재 값 기록</button>
      <p class="danger-line" id="symptom-note" role="status" hidden>⚠ 충분히 쉬고 다음엔 더 낮은 강도로 시작하세요. 어지럼이 심하거나 지속되면 전문의와 상담하세요.</p>
      <p id="save-status" role="status">${saved?'':'이 브라우저에 운동 기록을 저장할 수 없습니다.'}</p>
      <div class="actions"><button type="button" class="primary" id="again">한 번 더</button>${button('#/exercise','다른 운동','secondary')}${button('#/dashboard','기록 보기','secondary')}</div>
    </section>${banner()}`;
  const slider=app.querySelector('#symptom');
  function recordSymptom() {
    const value=Number(slider.value);
    app.querySelector('#symptom-value').textContent=`${value}/10`;
    app.querySelector('#symptom-note').hidden=value<6;
    const updated=saved && updateLastSession({symptomScore:value},ts);
    app.querySelector('#save-status').textContent=updated?'':'어지럼 값을 저장할 수 없습니다.';
  }
  slider.addEventListener('input',recordSymptom);
  app.querySelector('#symptom-save').addEventListener('click',recordSymptom);
  app.querySelector('#again').addEventListener('click',route);
  app.focus({preventScroll:true});
}

let cleanupDashboard;
function route() {
  cleanupDashboard?.();
  cleanupDashboard=undefined;
  document.body.classList.remove('exercise-mode');
  const [page='home',id]=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav===(page==='balance'?'learn':page)) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (page==='exercise' && id && getMode(id)) setup(getMode(id));
  else if (page==='exercise') app.innerHTML=`<div class="page-heading"><h1>눈 운동 선택</h1><p>오늘 몸 상태에 맞는 운동을 고르세요.</p></div>${cards()}`;
  else if (page==='learn') learn();
  else if (page==='balance') balance();
  else if (page==='dashboard') cleanupDashboard=renderDashboard(app,route);
  else home();
  app.insertAdjacentHTML('beforeend',banner());
  window.scrollTo(0,0);
  app.focus({preventScroll:true});
}
function drawSound(enabled) {
  setSoundEnabled(enabled);
  sound.textContent=enabled?'🔊 소리 켜짐':'🔇 소리 꺼짐';
  sound.setAttribute('aria-pressed',String(enabled));
}
drawSound(getSettings().sound);
for (const event of ['pointerdown','keydown']) window.addEventListener(event,resumeAudio,{passive:true});
sound.addEventListener('click',() => {
  const enabled=sound.getAttribute('aria-pressed')!=='true';
  saveSettings({sound:enabled});
  drawSound(enabled);
  if (enabled) resumeAudio();
});
window.addEventListener('hashchange',route);
route();
