// APTA CPG (2022) and Roller & Hall (2018): use head movement in therapist-directed gaze stabilization.
import {drawGazeTarget,nextGlyph,AMBER} from './marker.js';
import {instance,range,select,axes} from './shared.js';
import {drawDualTask,dualControl} from './dualtask.js';

export default {
  id:'vor',name:'시선 고정 (VOR)',short:'표적을 보며 고개를 움직여요.',description:'표적의 글자가 선명하게 보이는 범위에서 화살표와 박자에 맞춰 고개를 움직이세요.',
  hasScore:false,defaultDurationSec:60,
  controls:[range('bpm','박자',30,240,2,' BPM'),select('task','강도',{x1:'VORx1',x2:'VORx2',x0:'VOR 상쇄'}),select('axisMode','방향',{...axes,alt:'번갈아'}),dualControl,select('bg','배경',{plain:'없음',grid:'격자',pattern:'패턴'})],
  create({width,height,level}) {
    return instance(width,height,{bpm:40+(level-1)*20,task:'x1',axisMode:level>=4?'alt':'h',dual:'off',bg:'plain'},(_,params) => {
      let elapsed=0, phase=0, beat=0, glyph=nextGlyph();
      const direction=() => beat%2===0 ? 1 : -1;
      const vertical=() => params.axisMode==='v' || (params.axisMode==='alt' && Math.floor(beat/4)%2===1);
      return {
        update(dt) {
          if (Math.floor((elapsed+dt)/5)>Math.floor(elapsed/5)) glyph=nextGlyph(glyph);
          elapsed+=dt;
          phase+=dt*params.bpm/60;
          if (phase<1) return;
          phase%=1; beat++;
          return direction()>0?760:620;
        },
        render(ctx,w,h) {
          if (params.bg!=='plain') {
            ctx.strokeStyle='#28454d'; ctx.fillStyle='#28454d'; ctx.beginPath();
            for (let x=0;x<w;x+=32) {
              if (params.bg==='grid') { ctx.moveTo(x,0); ctx.lineTo(x,h); }
              else for (let y=0;y<h;y+=32) ctx.fillRect(x,y,2,2);
            }
            if (params.bg==='grid') for (let y=0;y<h;y+=32) { ctx.moveTo(0,y); ctx.lineTo(w,y); }
            ctx.stroke();
          }
          // Two direction cues make one full head cycle (240 BPM = 2 Hz).
          const motion=direction()*(2*phase-1);
          const offset=params.task==='x1'?0:(params.task==='x2'?-1:1)*motion*Math.min(w,h)*.14;
          drawGazeTarget(ctx,w/2+(vertical()?0:offset),h/2+(vertical()?offset:0),{glyph,crosshair:true});
          ctx.fillStyle=AMBER; ctx.textAlign='center'; ctx.font='600 34px sans-serif';
          ctx.fillText(vertical()?(direction()>0?'↓':'↑'):(direction()>0?'→':'←'),w/2,h*.25);
          drawDualTask(ctx,w,elapsed,params.dual);
        }
      };
    });
  }
};
