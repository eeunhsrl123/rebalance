import {MODES} from './modes/index.js';
import {clearSessions,getSessions} from './storage.js';
import {aggregateWeekly,dailyProgress,totalStats,levelTrend,DAILY_GOAL_MIN,DAILY_FULL_MIN} from './stats.js';

export function renderDashboard(app, render) {
  const sessions=getSessions();
  const daily=dailyProgress(sessions);
  const totals=totalStats(sessions);
  const week=aggregateWeekly(sessions);
  const format=value => new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1}).format(value);
  app.innerHTML=`
    <div class="page-heading"><h1>운동 기록</h1><p>이 브라우저에 저장된 운동과 증상 변화를 확인하세요.</p></div>
    <section class="panel"><h2>오늘 운동량</h2>
      <div class="gauge-label"><strong class="mono">${format(daily.minutes)}분</strong><span>${daily.minutes>=DAILY_GOAL_MIN?'목표 달성 ✓':`/ 목표 ${DAILY_GOAL_MIN}분+`}</span></div>
      <div class="gauge" role="progressbar" aria-label="오늘 운동량" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(daily.percent)}"><div></div></div>
      <p class="muted">위 수치는 앱에서 움직인 시간을 합산합니다. 임상 지침의 하루 ${DAILY_GOAL_MIN}분·${DAILY_FULL_MIN}분은 전문가가 처방한 시선 안정화 운동에 적용됩니다.</p>
    </section>
    <div class="stat-grid">
      <div class="panel"><span>연속 운동</span><strong>${totals.streak}일</strong></div>
      <div class="panel"><span>총 세션</span><strong>${totals.count}회</strong></div>
      <div class="panel"><span>총 운동시간</span><strong>${format(totals.minutes)}분</strong></div>
    </div>
    <section class="panel"><h2>최근 7일 운동량</h2><canvas id="weekly" role="img"></canvas></section>
    <section class="panel"><h2>모드별 난이도 추이</h2><div class="trend-list"></div></section>
    <section class="panel"><h2>최근 세션</h2><div class="history-list"></div><button type="button" class="quiet-danger" id="clear-history">기록 모두 지우기</button><p id="history-status" role="status"></p></section>`;
  app.querySelector('.gauge > div').style.width = `${daily.percent}%`;
  const trendList=app.querySelector('.trend-list');
  for (const mode of MODES) {
    const levels=levelTrend(sessions,mode.id).slice(-12);
    const row=document.createElement('div');
    row.className='trend-row';
    const name=document.createElement('span');
    name.textContent=mode.name;
    const chart=document.createElement('span');
    chart.className='level-dots';
    chart.setAttribute('role','img');
    chart.setAttribute('aria-label',levels.length?`최근 난이도 ${levels.join(', ')}`:'기록 없음');
    for (const level of levels) {
      const dot=document.createElement('i');
      dot.style.setProperty('--dot-level',level);
      chart.append(dot);
    }
    const last=document.createElement('span');
    last.className='mono';
    last.textContent=levels.length?`Lv.${levels.at(-1)}`:'—';
    row.append(name,chart,last);
    trendList.append(row);
  }
  const list=app.querySelector('.history-list');
  if (!sessions.length) list.textContent='아직 저장된 운동이 없습니다.';
  for (const session of sessions.slice().reverse().slice(0,12)) {
    const mode=MODES.find(item => item.id===session.mode);
    const row=document.createElement('div');
    row.className='history-row';
    const name=document.createElement('strong');
    name.textContent=mode?.name??'운동';
    const meta=document.createElement('span');
    const symptom=session.symptomScore==null?'어지럼 미입력':`어지럼 ${session.symptomScore}/10`;
    meta.textContent=`${session.date} · Lv.${session.level} · ${session.durationSec}초 · ${session.completed?'완료':'중단'} · ${symptom}`;
    row.append(name,meta);
    list.append(row);
  }
  app.querySelector('#clear-history').addEventListener('click', () => {
    if (!confirm('저장된 운동 기록을 모두 지울까요?')) return;
    if (clearSessions()) render();
    else app.querySelector('#history-status').textContent='운동 기록을 지우지 못했습니다.';
  });
  const canvas=app.querySelector('#weekly');
  canvas.setAttribute('aria-label',week.map(day=>`${day.label}요일 ${format(day.minutes)}분`).join(', '));
  function draw() {
    const w=canvas.clientWidth, h=176, dpr=window.devicePixelRatio||1;
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d');
    ctx.scale(dpr,dpr);
    const step=w/7, baseline=h-26, max=Math.max(1,...week.map(day=>day.minutes));
    ctx.font='13px sans-serif'; ctx.textAlign='center';
    ctx.strokeStyle='#3b646a';
    ctx.beginPath(); ctx.moveTo(0,baseline); ctx.lineTo(w,baseline); ctx.stroke();
    week.forEach((day,i) => {
      const x=step*(i+.5), bar=day.minutes/max*(baseline-25), width=Math.min(42,step*.58);
      ctx.fillStyle=i===6?'#f2c66b':'#74d7c6';
      if (bar>0) {
        ctx.fillRect(x-width/2,baseline-bar,width,bar);
        ctx.fillText(format(day.minutes),x,baseline-bar-7);
      }
      ctx.fillStyle='#e8f0ef';
      ctx.fillText(day.label,x,h-6);
    });
  }
  const observer=new ResizeObserver(draw);
  observer.observe(canvas);
  return () => observer.disconnect();
}
