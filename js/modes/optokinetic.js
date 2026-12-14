// Pavlou (2010) discusses optokinetic stimulation for visually induced dizziness.
import {drawGazeTarget,REDUCE_MOTION} from './marker.js';
import {instance,range,select,axes} from './shared.js';
const contrast = {low:.16,mid:.28,high:.42};

export default {
  id:'optokinetic',name:'시운동성 습관화',short:'움직이는 배경 위 고정점을 봐요.',description:'움직이는 줄무늬 위의 고정점을 바라보세요. 자극이 견디기 어렵다면 즉시 중지하세요.',
  hasScore:false,defaultDurationSec:60,
  controls:[range('speed','속도',8,160,1),select('direction','방향',{...axes,r:'회전'}),select('anchor','고정 닻',{on:'켜기 (권장)',off:'끄기'}),select('contrast','대비',{low:'낮음',mid:'중간',high:'높음'})],
  create({width,height,level}) {
    return instance(width,height,{speed:(REDUCE_MOTION?20:30)+(level-1)*22,direction:level<=2?'h':level===3?'v':'r',anchor:'on',contrast:'low'},(_,params) => {
      let phase=0;
      return {
        update(dt) { phase=(phase+dt*params.speed)%2880; },
        render(ctx,w,h) {
          ctx.save();
          ctx.translate(w/2,h/2);
          if (params.direction==='r') ctx.rotate(phase*Math.PI/180);
          if (params.direction==='v') ctx.rotate(Math.PI/2);
          const extent=Math.hypot(w,h);
          ctx.fillStyle=`rgba(116,215,198,${contrast[params.contrast]})`;
          const shift=params.direction==='r'?0:phase%72;
          for (let x=-extent+shift;x<=extent;x+=72) ctx.fillRect(x,-extent,29,extent*2);
          ctx.restore();
          if (params.anchor==='on') drawGazeTarget(ctx,w/2,h/2,{glyph:'E',crosshair:true});
        }
      };
    });
  }
};
