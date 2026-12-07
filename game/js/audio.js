// Generated match sound: whistle, kick thump, crowd swell. No audio files;
// the context starts on the first input, as browsers require.
let ctx = null;
let crowdGain = null;

export function startAudioOnFirstInput() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 700;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.035;
  src.connect(filter).connect(crowdGain).connect(ctx.destination);
  src.start();
}

export function setCrowdExcitement(level) {
  if (!ctx || !crowdGain) return;
  crowdGain.gain.setTargetAtTime(0.03 + level * 0.16, ctx.currentTime, 0.25);
}

export function whistleBlast(times) {
  if (!ctx) return;
  for (let i = 0; i < times; i++) {
    const t0 = ctx.currentTime + i * 0.28;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 2350;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.05, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  }
}

export function kickThump(power) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t0);
  osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
  gain.gain.setValueAtTime(Math.min(0.22, 0.05 + power * 0.0003), t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + 0.18);
}

export function crowdRoar() {
  if (!ctx || !crowdGain) return;
  const t0 = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t0);
  crowdGain.gain.setValueAtTime(0.30, t0);
  crowdGain.gain.exponentialRampToValueAtTime(0.05, t0 + 2.6);
}
