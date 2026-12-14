// APTA CPG (2022), Action Statement 4: isolated pursuit is not indicated for gaze stabilization.
import {clamp} from '../difficulty.js';
import {drawGazeTarget,nextGlyph,AMBER} from './marker.js';
import {instance,range,select} from './shared.js';
import {drawDualTask,dualControl} from './dualtask.js';

export default {
  id:'pursuit',name:'부드러운 추적',short:'움직이는 표적을 눈으로 따라가요.',description:'머리를 고정하고 움직이는 표적을 눈으로 따라가는 연습입니다.',
  hasScore:false,defaultDurationSec:60,
  controls:[range('speed','속도',0.6,3,0.05),select('path','경로',{h:'수평',circle:'원',eight:'8자'}),dualControl],
  create({width,height,level}) {
    return instance(width,height,{speed:clamp(.95+level*.32,.6,3),path:level<=2?'h':level===3?'circle':'eight',dual:'off'},(_,params) => {
      let elapsed=0, phase=0, glyph=nextGlyph();
      return {
        update(dt) {
          if (Math.floor((elapsed+dt)/5)>Math.floor(elapsed/5)) glyph=nextGlyph(glyph);
          elapsed+=dt; phase+=dt*params.speed;
        },
        render(ctx,w,h) {
          const y = params.path === 'h' ? 0 : Math.cos(phase*(params.path==='eight'?2:1));
          drawGazeTarget(ctx,w/2+Math.sin(phase)*w*.32,h/2+y*h*.25,{color:AMBER,glyph});
          drawDualTask(ctx,w,elapsed,params.dual);
        }
      };
    });
  }
};
