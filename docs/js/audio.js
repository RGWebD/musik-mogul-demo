// Every sound on the site is made here, live, with the Web Audio API. No samples, no downloads.
let ctx, out, send, an, buf, on = false;
const cache = new Map();
export const midi = n => 440 * 2 ** ((n - 69) / 12);
export const sound = {
  get on() { return on },
  set(v) { on = v; if (v) wake(); document.documentElement.classList.toggle('sound-on', v); dispatchEvent(new CustomEvent('sound', { detail: v })) }
};
export const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t } catch {} };
export function wake() {
  if (ctx) { ctx.resume(); return ctx }
  session('playback'); // iPhone: play even when the side switch is on silent
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
  an = ctx.createAnalyser(); an.fftSize = 512; buf = new Uint8Array(an.fftSize);
  out = ctx.createGain(); out.gain.value = .75; out.connect(comp); comp.connect(an); an.connect(ctx.destination);
  const n = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 }
  const conv = ctx.createConvolver(); conv.buffer = ir; send = ctx.createGain(); send.gain.value = .28; send.connect(conv); conv.connect(comp);
  return ctx;
}
export const now = () => ctx ? ctx.currentTime : 0;
export function level() { if (!an) return 0; an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += ((v - 128) / 128) ** 2; return Math.min(1, Math.sqrt(s / buf.length) * 4) }
const amp = (t, peaks) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); for (const [dt, v, lin] of peaks) lin ? g.gain.linearRampToValueAtTime(v, t + dt) : g.gain.exponentialRampToValueAtTime(Math.max(v, .0001), t + dt); g.connect(out); g.connect(send); return g };
const osc = (type, f, t, len, to, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(t + len); return o };
const noise = (t, len, to) => { if (!cache.has('n')) { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; cache.set('n', b) } const s = ctx.createBufferSource(); s.buffer = cache.get('n'); s.connect(to); s.start(t, Math.random() * .4, len); return s };
const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b };
const vib = (o, t, depth, rate = 5.6) => { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(depth, t + .35); l.connect(g); g.connect(o.detune); l.start(t); l.stop(t + 3) };

const voices = {
  guitar(f, t, v) { // Karplus-Strong: a real plucked-string model
    const N = Math.round(ctx.sampleRate / f), k = 'g' + N;
    if (!cache.has(k)) {
      const L = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(1, L, ctx.sampleRate), d = b.getChannelData(0), r = new Float32Array(N);
      let p = 0; for (let i = 0; i < N; i++) { p = p * .45 + (Math.random() * 2 - 1) * .55; r[i] = p }
      for (let i = 0; i < L; i++) { const a = i % N, x = r[a]; d[i] = x * Math.min(1, (L - i) / 4000); r[a] = (x + r[(a + 1) % N]) * .4985 }
      cache.set(k, b)
    }
    const s = ctx.createBufferSource(); s.buffer = cache.get(k); s.playbackRate.value = f / (ctx.sampleRate / N);
    const g = ctx.createGain(); g.gain.value = v * 1.1; s.connect(g); g.connect(out); g.connect(send); s.start(t)
  },
  piano(f, t, v) {
    const g = amp(t, [[.004, v * .5, 1], [.25, v * .22], [2.2, .0001]]), lp = filt('lowpass', Math.min(9000, f * 9), .3, g);
    [[1, 1], [2, .5], [3, .28], [4, .16], [5, .09], [6.02, .05]].forEach(([h, a]) => { const x = ctx.createGain(); x.gain.setValueAtTime(a, t); x.gain.exponentialRampToValueAtTime(.0001, t + 2.3 / Math.sqrt(h)); x.connect(lp); osc('sine', f * h * (1 + .0004 * h * h), t, 2.4, x, Math.random() * 3) });
    noise(t, .02, filt('bandpass', 2200, .8, amp(t, [[.002, v * .12, 1], [.03, .0001]])))
  },
  violin(f, t, v) { const g = amp(t, [[.11, v * .2, 1], [.7, v * .17, 1], [1.25, .0001]]), pk = filt('peaking', 1100, 1.4, g); pk.gain.value = 5; const lp = filt('lowpass', 3400, .6, pk); for (const d of [-5, 5]) vib(osc('sawtooth', f, t, 1.3, lp, d), t, 14) },
  trumpet(f, t, v) { const g = amp(t, [[.035, v * .24, 1], [.5, v * .18, 1], [.75, .0001]]), lp = filt('lowpass', 700, 1.2, g); lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(Math.min(8000, f * 7), t + .07); lp.frequency.linearRampToValueAtTime(f * 4, t + .5); vib(osc('sawtooth', f, t, .8, lp), t, 9, 5); osc('square', f, t, .8, filt('lowpass', f * 3, .5, lp)) },
  voice(f, t, v) { const g = amp(t, [[.12, v * .9, 1], [.8, v * .7, 1], [1.3, .0001]]); const s = ctx.createGain(); s.gain.value = .5; for (const [q, a, w] of [[760, 1, 8], [1180, .6, 9], [2600, .25, 10]]) { const x = ctx.createGain(); x.gain.value = a; x.connect(g); s.connect(filt('bandpass', q, w, x)) } for (const d of [-7, 6]) vib(osc('sawtooth', f, t, 1.4, s, d), t, 26, 5.2) },
  bass(f, t, v) { const g = amp(t, [[.006, v * .55, 1], [.32, .0001]]); osc('triangle', f, t, .4, g); osc('sawtooth', f, t, .4, filt('lowpass', f * 5, 2, g)) },
  keys(f, t, v) { for (const h of [0, 3, 7]) { const g = amp(t, [[.005, v * .13, 1], [.3, .0001]]); osc('square', f * 2 ** (h / 12), t, .35, filt('lowpass', 1900, 1, g)) } },
  kick(_, t, v) { const g = amp(t, [[.002, v, 1], [.32, .0001]]), o = osc('sine', 150, t, .35, g); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .11) },
  snare(_, t, v) { noise(t, .2, filt('highpass', 1500, .5, amp(t, [[.001, v * .5, 1], [.17, .0001]]))); osc('triangle', 190, t, .12, amp(t, [[.001, v * .4, 1], [.1, .0001]])) },
  hat(_, t, v) { noise(t, .06, filt('highpass', 7500, .6, amp(t, [[.001, v * .28, 1], [.045, .0001]]))) },
  conga(f, t, v) { const g = amp(t, [[.002, v * .7, 1], [.24, .0001]]), o = osc('sine', f, t, .3, g); o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .03) },
  bell(_, t, v) { const g = amp(t, [[.001, v * .16, 1], [.16, .0001]]); for (const f of [560, 845]) osc('square', f, t, .2, filt('bandpass', 1500, 1, g)) },
};
const kit = ['kick', 'snare', 'hat', 'conga', 'conga', 'bell', 'snare', 'kick'];
export function play(name, note = 60, vel = .7, at = 0) {
  wake(); const t = Math.max(ctx.currentTime, at || 0) + .002;
  if (name === 'drums') { const i = [0, 2, 4, 5, 7, 9, 11].indexOf(((note % 12) + 12) % 12), k = kit[i < 0 ? 2 : i]; return voices[k](i === 3 ? 210 : 300, t, vel) }
  voices[name](name === 'conga' && note < 128 ? midi(note) : midi(note), t, vel)
}
