export const REDUCE_MOTION = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
export const GLYPHS = ['E','H','K','N','R','U','X','3','4','7'];
export const MINT = '#74d7c6';
export const AMBER = '#f2c66b';
export function nextGlyph(previous, rand = Math.random, reduce = REDUCE_MOTION) {
  if (reduce && previous) return previous;
  const choices = GLYPHS.filter(glyph => glyph !== previous);
  return choices[Math.min(choices.length-1, Math.floor(rand()*choices.length))];
}
export function drawGazeTarget(ctx,x,y,{color=MINT,core=15,ring=core+6,crosshair=false,emphasis=false,glyph} = {}) {
  ctx.save();
  ctx.lineWidth = emphasis ? 2 : 1.5;
  ctx.strokeStyle = color;
  if (crosshair) {
    ctx.beginPath();
    ctx.moveTo(x-ring-8,y); ctx.lineTo(x+ring+8,y);
    ctx.moveTo(x,y-ring-8); ctx.lineTo(x,y+ring+8);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x,y,ring,0,2*Math.PI); ctx.stroke();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0B1418';
  ctx.beginPath(); ctx.arc(x,y,core,0,2*Math.PI); ctx.fill(); ctx.stroke();
  if (glyph) {
    ctx.fillStyle = '#0B1418';
    ctx.font = `600 ${core}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(glyph,x,y+1);
  }
  ctx.restore();
}
