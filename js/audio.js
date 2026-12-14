let enabled = true;
let context;
export function setSoundEnabled(value) { enabled=Boolean(value); }
export function resumeAudio() {
  if (!enabled || !globalThis.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state==='suspended') context.resume().catch(() => {});
  } catch {}
}
export function tick(freq=700,dur=.07,gain=.065) {
  if (!enabled || context?.state!=='running') return;
  const oscillator=context.createOscillator(), volume=context.createGain();
  const start=context.currentTime;
  oscillator.frequency.value=freq;
  volume.gain.setValueAtTime(gain,start);
  volume.gain.exponentialRampToValueAtTime(.001,start+dur);
  oscillator.connect(volume).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start+dur);
}
