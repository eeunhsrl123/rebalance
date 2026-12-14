// APTA CPG (2022), Action Statement 4: isolated saccades are not indicated for gaze stabilization.
import {drawGazeTarget,nextGlyph,AMBER} from './marker.js';
import {instance,range,select} from './shared.js';

export default {
  id:'saccade',name:'빠른 시선 이동',short:'새 표적을 빠르게 찾아요.',description:'새 표적을 보고 화면에서 표적을 누르거나 Space 또는 Enter를 누르세요.',
  hasScore:true,defaultDurationSec:60,
  controls:[range('window','표적 유지',.6,2.5,.1,'초'),range('minJump','점프 거리',.1,.7,.05),select('dir','방향',{h:'수평',hv:'수평+수직',all:'전방향'})],
  create({width,height,level}) {
    return instance(width,height,{window:Math.max(.8,2.2-(level-1)*.32),minJump:.25+(level-1)*.12,dir:level<=2?'h':level===3?'hv':'all'},(view,params) => {
      let x=.18,y=.5,age=0,score=0,glyph=nextGlyph();
      function jump() {
        const axis = params.dir==='hv' && Math.random()<.5 ? 'v' : params.dir;
        const far = pos => pos<.5 ? .88 : .12;
        const move = pos => {
          const candidates = [.12,.25,.4,.6,.75,.88].filter(value => Math.abs(value-pos)>=params.minJump);
          return candidates.length ? candidates[Math.floor(Math.random()*candidates.length)] : far(pos);
        };
        if (axis==='all') { x=move(x); y=move(y); }
        else if (axis==='v') y=move(y);
        else { x=move(x); if (axis==='h') y=.5; }
        age=0;
        glyph=nextGlyph(glyph);
      }
      let cooldown=0;
      function hit() { if (cooldown<=0) { score++; jump(); cooldown=.25; } }
      return {
        hasScore:true,
        update(dt) { cooldown-=dt; age+=dt; if (age>=params.window) jump(); },
        render(ctx,w,h) { drawGazeTarget(ctx,x*w,y*h,{color:AMBER,glyph,core:20}); },
        onPointer(type,px,py) { if (type==='down' && Math.hypot(px-x*view.width,py-y*view.height)<=28) hit(); },
        onKey(type,key) { if (type==='down' && [' ','Enter'].includes(key)) hit(); },
        getScore:() => score
      };
    });
  }
};
