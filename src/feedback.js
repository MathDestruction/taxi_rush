let context, engine, volume;
export function enable() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    engine = context.createOscillator();
    volume = context.createGain();
    volume.gain.value = 0;
    engine.type = "triangle";
    engine.connect(volume).connect(context.destination);
    engine.start();
  }
  context.resume().catch(() => {});
}
export function quiet() {
  if (context) volume.gain.setTargetAtTime(0, context.currentTime, 0.02);
}
const cues = {
  charge: [620, 1300, 0.15, 12],
  boost: [110, 405, 0.26, 18],
  scrape: [155, 55, 0.11, 25],
  crash: [120, 31, 0.22, 60],
  hole: [94, 34, 0.18, 40],
  land: [83, 36, 0.23, 35],
  jump: [310, 520, 0.23, 0],
  barrier: [138, 38, 0.18, 45],
  near: [390, 740, 0.12, 8],
};
export function feedback(r, enabled) {
  const events = r.events.splice(0);
  if (!enabled) return;
  if (context) {
    const now = context.currentTime;
    engine.frequency.setTargetAtTime(
      42 + r.speed * 2.15 + r.thrust * 22,
      now,
      0.06,
    );
    volume.gain.setTargetAtTime(r.air ? 0.012 : 0.042, now, 0.04);
  }
  for (const name of events) {
    const [from, to, duration, ms] = cues[name];
    if (ms) navigator.vibrate?.(ms);
    if (!context) continue;
    const now = context.currentTime,
      osc = context.createOscillator(),
      gain = context.createGain();
    osc.type = from > 300 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(now + duration);
  }
}
