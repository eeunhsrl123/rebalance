import {tick} from './audio.js';

export function runExercise({mode,level,durationSec,stageEl,instruction,firstTime}) {
  return new Promise(resolve => {
    const listeners = new AbortController();
    const listen = (element,event,handler) => element.addEventListener(event,handler,{signal:listeners.signal});
    const canvas = document.createElement('canvas');
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label',mode.name);
    const arena = document.createElement('div');
    arena.className='arena';
    arena.append(canvas);
    const overlay = document.createElement('div');
    overlay.className='exercise-overlay';
    overlay.setAttribute('role','status');
    arena.append(overlay);

    const hud = document.createElement('div');
    hud.className='hud';
    hud.innerHTML='<div class="readouts"><span aria-label="남은 시간" class="time"></span></div><div class="hud-actions"><button type="button" class="pause" aria-pressed="false">⏸ 일시정지</button><button type="button" class="stop">즉시 중지</button></div><p class="exercise-warning">⚠ 어지러우면 즉시 중지하세요.</p>';
    const timer=hud.querySelector('.time');
    const pause=hud.querySelector('.pause');
    let scoreEl;
    if (mode.hasScore) {
      scoreEl=document.createElement('span');
      scoreEl.setAttribute('aria-live','polite');
      hud.querySelector('.readouts').append(scoreEl);
    }

    const controls=document.createElement('div');
    controls.className='live-controls';
    controls.setAttribute('aria-label','운동 중 조절');
    stageEl.replaceChildren(hud,arena,controls);
    const notice=document.createElement('p');
    notice.className='exercise-notice';
    notice.textContent='이 사이트는 의학적 진단·치료를 대체하지 않는 보조 운동 도구입니다. 증상이 심하거나 악화되면 전문의와 상담하세요.';
    stageEl.append(notice);
    const ctx=canvas.getContext('2d');
    let width=arena.clientWidth, height=arena.clientHeight;
    const workout=mode.create({width,height,level});
    let elapsed=0, remainingCount=firstTime?5:3, duration=durationSec, raf, interval;
    let active=false, paused=false, finished=false, previous;
    const heldKeys=new Set();
    const keys=mode.id==='saccade'?[' ','Enter']:mode.id==='ballgame'?['ArrowLeft','ArrowRight']:[];
    const capturedHash=location.hash;

    function finish(completed,aborted=false) {
      if (finished) return;
      finished=true;
      cancelAnimationFrame(raf);
      clearInterval(interval);
      listeners.abort();
      observer.disconnect();
      resolve({mode:mode.id,level,durationSec:Math.round(elapsed*1000)/1000,completed,score:mode.hasScore?workout.getScore():null,aborted});
    }
    function addControl(spec,value,onChange) {
      const label=document.createElement('label');
      const heading=document.createElement('span');
      heading.textContent=spec.label;
      const input=document.createElement(spec.type==='select'?'select':'input');
      const output=document.createElement('output');
      if (spec.type==='range') {
        input.type='range';
        input.min=spec.min; input.max=spec.max; input.step=spec.step;
        output.textContent=value+(spec.unit??'');
      } else {
        for (const option of spec.options) input.add(new Option(option.label,option.value));
      }
      input.value=value;
      label.append(heading,input,output);
      controls.append(label);
      listen(input,'input',() => {
        const next=spec.type==='range'?Number(input.value):input.value;
        onChange(next);
        if (spec.type==='range') output.textContent=input.value+(spec.unit??'');
      });
      return {input,output};
    }
    const durationControl=addControl({label:'운동 시간',type:'range',min:3,max:120,step:1,unit:'초'},duration, value => {
      duration=Math.max(Math.ceil(elapsed)+3,value);
      durationControl.input.value=duration;
      renderHud();
    });
    for (const spec of mode.controls) addControl(spec,workout.params[spec.key],value => workout.setControl(spec.key,value));

    function renderHud() {
      const seconds=Math.max(0,Math.ceil(duration-elapsed));
      const time=[Math.floor(seconds/60),seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
      if (timer.textContent!==time) timer.textContent=time;
      if (scoreEl) {
        const current=`점수 ${workout.getScore()}`;
        if (scoreEl.textContent!==current) scoreEl.textContent=current;
      }
    }
    function draw() {
      ctx.clearRect(0,0,width,height);
      workout.render(ctx,width,height);
    }
    function resize() {
      width=arena.clientWidth; height=arena.clientHeight;
      const dpr=window.devicePixelRatio||1;
      canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      workout.resize?.(width,height);
      if (width && height) draw();
    }
    const observer=new ResizeObserver(resize);
    observer.observe(arena);
    function setOverlay(title,description='') {
      overlay.replaceChildren();
      overlay.hidden=!title;
      if (title) {
        const strong=document.createElement('strong');
        const text=document.createElement('span');
        strong.textContent=title;
        text.textContent=description;
        overlay.append(strong,text);
      }
    }
    function showCount() { setOverlay(remainingCount>0?String(remainingCount):'시작!',firstTime?instruction:''); }
    function frame(now) {
      if (location.hash!==capturedHash) { finish(false,true); return; }
      const raw=previous===undefined?0:(now-previous)/1000;
      previous=now;
      if (!paused) {
        elapsed=Math.min(duration,elapsed+raw);
        const dt=Math.min(.05,raw);
        const cue=workout.update(dt);
        if (cue) tick(cue);
        draw();
        durationControl.input.max=Math.max(120,Math.ceil(elapsed)+3);
        durationControl.input.min=Math.ceil(elapsed)+3;
        durationControl.input.value=Math.max(duration,Math.ceil(elapsed)+3);
        durationControl.output.textContent=`${duration}초`;
        renderHud();
        if (elapsed>=duration) { finish(true); return; }
      }
      raf=requestAnimationFrame(frame);
    }
    function releaseKeys() {
      for (const key of heldKeys) workout.onKey?.('up',key);
      heldKeys.clear();
    }
    function togglePause() {
      if (!active || finished) return;
      paused=!paused;
      releaseKeys();
      pause.textContent=paused?'▶ 계속':'⏸ 일시정지';
      pause.setAttribute('aria-pressed',String(paused));
      setOverlay(paused?'일시정지':'',paused?'‘계속’을 누르면 이어서 진행합니다':'');
      if (!paused) { previous=undefined; canvas.focus({preventScroll:true}); }
    }
    listen(window,'hashchange',() => finish(false,true));
    listen(pause,'click',togglePause);
    listen(hud.querySelector('.stop'),'click',() => finish(false));
    listen(document,'visibilitychange',() => { if (document.hidden && active && !paused) togglePause(); });
    for (const [event,type] of [['pointerdown','down'],['pointermove','move']]) {
      listen(canvas,event,e => {
        if (!active || paused) return;
        const rect=canvas.getBoundingClientRect();
        workout.onPointer?.(type,e.clientX-rect.left,e.clientY-rect.top);
      });
    }
    for (const [event,type] of [['keydown','down'],['keyup','up']]) {
      listen(canvas,event,e => {
        if (!active || paused || !keys.includes(e.key)) return;
        e.preventDefault();
        if (type==='up') heldKeys.delete(e.key);
        else if (e.repeat) return;
        else heldKeys.add(e.key);
        workout.onKey?.(type,e.key);
      });
    }
    listen(canvas,'blur',releaseKeys);
    listen(window,'blur',releaseKeys);
    pause.disabled=true;
    resize();
    renderHud();
    showCount();
    interval=setInterval(() => {
      remainingCount--;
      if (remainingCount>=0) { showCount(); return; }
      clearInterval(interval);
      active=true;
      pause.disabled=false;
      setOverlay('');
      canvas.focus({preventScroll:true});
      raf=requestAnimationFrame(frame);
    },1000);
  });
}
