// APTA CPG (2022): eye–head exercises can be selected within a structured rehabilitation plan.
import {drawGazeTarget,nextGlyph,AMBER,MINT} from './marker.js';
import {instance,range,select,axes} from './shared.js';
import {drawDualTask,dualControl} from './dualtask.js';

export default {
  id:'gazeshift',name:'두 표적 시선 전환',short:'눈부터, 고개는 그다음에 움직여요.',description:'박자에 맞춰 강조된 표적으로 눈을 먼저 옮긴 뒤 고개가 따라가게 하세요.',
  hasScore:false,defaultDurationSec:60,
  controls:[range('bpm','박자',20,100,1,' BPM'),range('separation','표적 간격',.3,.9,.01),select('axisMode','방향',axes),dualControl],
  create({width,height,level}) {
    return instance(width,height,{bpm:30+(level-1)*8,separation:Math.min(.9,.4+(level-1)*.12),axisMode:level>=3?'v':'h',dual:'off'},(_,params) => {
      let elapsed=0,phase=0,active=0;
      const glyphs=[nextGlyph(),nextGlyph()];
      return {
        update(dt) {
          elapsed+=dt; phase+=dt*params.bpm/60;
          if (phase<1) return;
          phase%=1; active=1-active; glyphs[active]=nextGlyph(glyphs[active]);
          return active?760:620;
        },
        render(ctx,w,h) {
          const vertical=params.axisMode==='v';
          const distance=Math.max(0,(vertical?h:w)-60)*params.separation/2;
          glyphs.forEach((glyph,i) => {
            const offset=(i?1:-1)*distance;
            drawGazeTarget(ctx,w/2+(vertical?0:offset),h/2+(vertical?offset:0),{
              glyph,color:i===active?AMBER:MINT,emphasis:i===active,core:i===active?19:14
            });
          });
          drawDualTask(ctx,w,elapsed,params.dual);
        }
      };
    });
  }
};
