import {AMBER} from './marker.js';
import {select} from './shared.js';
const seeds = [50,67,84,93,76,61];
export const dualControl = select('dual','이중과제',{off:'없음',on:'암산'});
export function drawDualTask(ctx,width,elapsed,enabled) {
  if (enabled !== 'on') return;
  ctx.save();
  ctx.fillStyle=AMBER;
  ctx.textAlign='center';
  ctx.font='500 15px sans-serif';
  ctx.fillText(`머릿속으로 ${seeds[Math.floor(elapsed/15)%seeds.length]}에서 3씩 빼 보세요`,width/2,54,width-20);
  ctx.restore();
}
