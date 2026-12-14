// APTA CPG (2022) gives rehabilitation context; this game is an adjunct visual activity.
import {clamp} from '../difficulty.js';
import {instance,range} from './shared.js';
import {AMBER,MINT} from './marker.js';
const radius=7;

export default {
  id:'ballgame',name:'공 게임',short:'공을 눈으로 쫓고 패들로 받아쳐요.',description:'포인터 또는 좌우 방향키로 패들을 움직이세요. 공을 놓쳐도 다시 나타납니다.',
  hasScore:true,defaultDurationSec:60,
  controls:[range('speed','공 속도',120,420,5,' px/s'),range('balls','공 개수',1,3,1),range('paddleW','패들 크기',60,220,2,' px')],
  create({width,height,level}) {
    return instance(width,height,{speed:200+(level-1)*55,balls:level>=4?2:1,paddleW:Math.max(70,150-(level-1)*16)},(view,params) => {
      let paddle=.5, score=0;
      const keys=new Set();
      const balls=[];
      function makeBall(i) { return {x:.36+i*.14,y:.65,dx:i%2?-.6:.6,dy:-.8}; }
      const rows=2+Math.min(2,Math.floor(level/2));
      const bricks=Array.from({length:rows*6},(_,i) => ({row:Math.floor(i/6),column:i%6,live:true}));
      function layout(brick) {
        const cell=view.width*.86/6;
        return {x:view.width*.07+brick.column*cell,y:32+brick.row*20,w:cell-5,h:14};
      }
      return {
        hasScore:true,
        update(dt) {
          const {width:w,height:h}=view;
          if (!w || !h) return;
          while (balls.length<params.balls) balls.push(makeBall(balls.length));
          balls.length=params.balls;
          const half=Math.min(params.paddleW,w-10)/2;
          paddle=clamp(paddle+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*420/w,half/w,1-half/w);
          const paddleY=h-27;
          for (let i=0;i<balls.length;i++) {
            const ball=balls[i];
            const oldY=ball.y*h;
            const x=clamp(ball.x*w+ball.dx*params.speed*dt,radius,w-radius);
            const y=Math.max(radius,oldY+ball.dy*params.speed*dt);
            if (x===radius || x===w-radius) ball.dx=x===radius?Math.abs(ball.dx):-Math.abs(ball.dx);
            if (y===radius) ball.dy=Math.abs(ball.dy);
            if (ball.dy>0 && oldY<=paddleY-radius && y>=paddleY-radius && Math.abs(x-paddle*w)<=half+radius) {
              ball.dx=clamp((x-paddle*w)/half,-.82,.82); ball.dy=-Math.sqrt(1-ball.dx**2); score++;
            }
            for (const brick of bricks) {
              if (!brick.live) continue;
              const box=layout(brick);
              if (x+radius<box.x || x-radius>box.x+box.w || y+radius<box.y || y-radius>box.y+box.h) continue;
              brick.live=false; ball.dy*=-1; score++; break;
            }
            ball.x=x/w; ball.y=y/h;
            if (y>h+radius) balls[i]=makeBall(i);
          }
          if (bricks.every(brick => !brick.live)) bricks.forEach(brick => {brick.live=true;});
        },
        render(ctx,w,h) {
          ctx.fillStyle=MINT;
          for (const brick of bricks.filter(brick => brick.live)) {
            const box=layout(brick);
            ctx.fillRect(box.x,box.y,box.w,box.h);
          }
          const size=Math.min(params.paddleW,w-10);
          ctx.fillRect(clamp(paddle*w-size/2,0,w-size),h-27,size,8);
          ctx.fillStyle=AMBER;
          for (const ball of balls) { ctx.beginPath(); ctx.arc(ball.x*w,ball.y*h,radius,0,Math.PI*2); ctx.fill(); }
        },
        onPointer(type,x) { paddle=x/view.width; },
        onKey(type,key) { if (type==='down') keys.add(key); else keys.delete(key); },
        getScore:() => score
      };
    });
  }
};
