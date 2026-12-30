import { play, wake, now, midi, sound } from './audio.js';
import { energy } from './strings.js'; import { load, save, staff } from './riff.js';
const $$ = (s, r = document) => [...r.querySelectorAll(s)], buzz = v => energy.v = Math.min(1, energy.v + v);
// ---------- piano keyboard, with a voice for each instrument
const BL = { 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 }, PC = 'awsedftgyhujkolp;';
export function keyboard(el, wrote) {
  const from = 60, oct = 2, whites = []; let voice = 'piano'; const map = {};
  for (let n = from; n <= from + 12 * oct; n++) { const s = n % 12, b = document.createElement('button'), blk = [1, 3, 6, 8, 10].includes(s); b.type = 'button'; b.className = blk ? 'bk' : 'wk'; b.dataset.n = n; b.setAttribute('aria-label', ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'][s] + (Math.floor(n / 12) - 1)); if (blk) b.style.setProperty('--at', whites.length); else whites.push(b); if (n - from > 0) b.tabIndex = -1; map[n] = b; el.append(b) }
  el.style.setProperty('--n', whites.length);
  const touch = n => { hit(n); wrote?.(n, voice) };
  const hit = (n, v = .7) => { const b = map[n]; play(voice, voice === 'guitar' ? n - 12 : n, v); buzz(.3); if (b) { b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 170) } };
  let down = false; el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; down = true; b.releasePointerCapture?.(e.pointerId); touch(+b.dataset.n) }); el.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (down && b) touch(+b.dataset.n) }); addEventListener('pointerup', () => down = false); addEventListener('pointercancel', () => down = false);
  el.addEventListener('keydown', e => { const b = e.target.closest('button'); if (!b) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touch(+b.dataset.n) } const n = +b.dataset.n + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0); if (map[n] && n !== +b.dataset.n) { b.tabIndex = -1; map[n].tabIndex = 0; map[n].focus() } });
  let seen = false; new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(el);
  addEventListener('keydown', e => { if (!seen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; const i = PC.indexOf(e.key.toLowerCase()); if (i >= 0) touch(from + i) });
  return { hit, voice: v => voice = v }
}
const RIFF = { piano: [[60, 0], [64, .16], [67, .32], [71, .48], [76, .64], [74, .96], [71, 1.12], [67, 1.28], [72, 1.6]], guitar: [[60, 0], [67, .13], [72, .26], [76, .39], [79, .52], [76, .78], [72, .91], [67, 1.04], [72, 1.3]], violin: [[67, 0], [72, .5], [76, 1], [74, 1.5], [72, 1.9]], trumpet: [[67, 0], [67, .2], [67, .4], [72, .6], [76, 1.1], [79, 1.5]], drums: [[60, 0], [64, .15], [62, .3], [64, .45], [60, .6], [60, .75], [62, .9], [65, 1.05], [67, 1.2], [65, 1.35], [69, 1.5]], voice: [[60, 0], [64, .5], [67, 1], [72, 1.5]] };
export function picker(root) {
  let tune = load(), last = 0; const st = staff(root.querySelector('.staff'), () => tune), bar = root.querySelector('.tune');
  const paint = () => { st.draw(); $$('button', bar).forEach(b => b.disabled = !tune.length); bar.querySelector('a').toggleAttribute('hidden', tune.length < 3) };
  const wrote = (n, v) => { st.stop(); const t = performance.now(); tune.push({ n, v, d: Math.round(t - last) }); last = t; if (tune.length > 48) tune.shift(); save(tune); st.pop(); paint() };
  const kb = keyboard(root.querySelector('.kb'), wrote), tabs = $$('[role=tab]', root), panels = $$('[role=tabpanel]', root); let timers = [];
  const show = (i, riff) => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; panels[j].hidden = i !== j }); const v = tabs[i].dataset.voice; kb.voice(v); timers.forEach(clearTimeout); if (riff) timers = RIFF[v].map(([n, t]) => setTimeout(() => kb.hit(n, .6), t * 1000)) };
  tabs.forEach((t, i) => { t.addEventListener('click', () => show(i, true)); t.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const j = (i + d + tabs.length) % tabs.length; show(j); tabs[j].focus() } }) }); show(0); paint();
  bar.querySelector('.again').addEventListener('click', () => st.replay('piano', o => { const v = tabs.find(t => t.getAttribute('aria-selected') === 'true').dataset.voice; kb.voice(o.v); kb.hit(o.n); kb.voice(v) })); bar.querySelector('.wipe').addEventListener('click', () => { st.stop(); tune = []; save(tune); paint() })
}
// ---------- drum machine
const BEATS = { Reggaeton: [98, { kick: '1000100010001000', snare: '0001001000010010', hat: '1010101010101010', conga: '0000000000000101', bass: '1000000010010000', keys: '0010000000100000' }], Salsa: [104, { kick: '0000001000000010', snare: '0000000000000000', hat: '1000101010001010', conga: '0010001100100011', bass: '0000001000001000', keys: '1010010110100101' }], 'Hip hop': [88, { kick: '1000001001100000', snare: '0000100000001000', hat: '1010101110101011', conga: '0000000000000010', bass: '1000001000100000', keys: '1000000000000000' }], House: [122, { kick: '1000100010001000', snare: '0000100000001000', hat: '0010001000100010', conga: '0001000000010010', bass: '0010001000100011', keys: '0010010000100100' }] };
export function sequencer(root) {
  const grid = root.querySelector('.grid'), rows = ['kick', 'snare', 'hat', 'conga', 'bass', 'keys'], nm = ['Kick', 'Snare', 'Hi-hat', 'Conga', 'Bass', 'Keys'], on = rows.map(() => Array(16).fill(0)), cells = rows.map(() => []), bn = [40, 40, 43, 40, 40, 45, 43, 38], bpm = root.querySelector('input'), lab = root.querySelector('.bpm'), btn = root.querySelector('.run'); let step = 0, next = 0, tm = 0;
  rows.forEach((r, i) => { const h = document.createElement('span'); h.className = 'rn'; h.textContent = nm[i]; grid.append(h); for (let s = 0; s < 16; s++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'st' + (s % 4 === 0 ? ' q' : ''); b.style.setProperty('--h', i); b.setAttribute('aria-label', `${nm[i]}, step ${s + 1}`); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { set(i, s, !on[i][s]); if (on[i][s] && !tm) fire(i, s, 0) }); cells[i].push(b); grid.append(b) } });
  const set = (i, s, v) => { on[i][s] = v ? 1 : 0; cells[i][s].setAttribute('aria-pressed', !!v) };
  const fire = (i, s, t) => play(rows[i], rows[i] === 'bass' ? bn[s >> 1] : rows[i] === 'keys' ? (s < 8 ? 64 : 67) : rows[i] === 'conga' ? 55 + (s % 3) * 3 : 60, .75, t);
  const load = k => { const [t, p] = BEATS[k]; bpm.value = t; lab.textContent = t + ' BPM'; rows.forEach((r, i) => [...p[r]].forEach((c, s) => set(i, s, +c))); $$('[data-beat]', root).forEach(b => b.setAttribute('aria-pressed', b.dataset.beat === k)) };
  const run = () => { while (next < now() + .12) { const s = step, t = next; rows.forEach((_, i) => on[i][s] && fire(i, s, t)); setTimeout(() => { cells.forEach(r => r.forEach((c, j) => c.classList.toggle('hot', j === s))); if (on[0][s]) buzz(.5) }, Math.max(0, (t - now()) * 1000)); next += 15 / bpm.value * (step % 2 ? .94 : 1.06); step = (step + 1) % 16 } };
  const stop = () => { clearInterval(tm); tm = 0; btn.textContent = 'Play the beat'; root.classList.remove('going'); cells.flat().forEach(c => c.classList.remove('hot')) };
  btn.addEventListener('click', () => { if (tm) return stop(); wake(); step = 0; next = now() + .06; tm = setInterval(run, 25); btn.textContent = 'Stop'; root.classList.add('going') });
  bpm.addEventListener('input', () => lab.textContent = bpm.value + ' BPM'); $$('[data-beat]', root).forEach(b => b.addEventListener('click', () => load(b.dataset.beat))); root.querySelector('.clear').addEventListener('click', () => rows.forEach((_, i) => on[i].forEach((_, s) => set(i, s, 0))));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && tm) stop() }).observe(root); load('Reggaeton')
}
// ---------- student, parent, teacher: one chord
export function triad(root) {
  const b = $$('button[data-n]', root), msg = root.querySelector('[aria-live]'), full = msg.textContent;
  const paint = () => { const off = b.filter(x => x.getAttribute('aria-pressed') === 'false'); root.classList.toggle('whole', !off.length); root.dataset.off = off.map(x => x.dataset.k).join(' '); msg.textContent = off.length ? `Take away the ${off.map(x => x.dataset.k).join(' and the ')}, and it falls apart.` : full };
  b.forEach(x => x.addEventListener('click', () => { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') === 'false'); paint(); const l = b.filter(y => y.getAttribute('aria-pressed') === 'true'); wake(); l.forEach((y, i) => play('piano', +y.dataset.n, .6, now() + i * .05)); if (l.length === 3) play('piano', 48, .6, now() + .16); buzz(.5) }))
}
// ---------- colour keys for the youngest players
export function colorkeys(root) { const v = root.dataset.voice || 'piano'; $$('button', root).forEach(b => { const go = () => { play(b.dataset.v || v, +b.dataset.n, .7); buzz(.35); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop') }; b.addEventListener('pointerdown', go); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } }) }) }
// ---------- sing a note. The microphone is read on this device only; nothing is recorded or sent.
export function pitch(root) {
  const go = root.querySelector('.go'), say = root.querySelector('[aria-live]'), cv = root.querySelector('canvas'), c = cv.getContext('2d'), T = [[60, 'C'], [64, 'E'], [67, 'G'], [72, 'high C']]; let st, ac, an, buf, k = 0, held = 0, trail = [], live = false;
  const stop = m => { live = false; st?.getTracks().forEach(t => t.stop()); st = null; ac?.close(); ac = null; go.textContent = 'Start singing'; if (m) say.textContent = m };
  const f0 = () => { an.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; if (e / buf.length < .00012) return 0; const sr = ac.sampleRate, lo = sr / 900 | 0, hi = sr / 75 | 0, n = buf.length - hi; let best = 0, at = 0, arr = []; for (let l = lo; l < hi; l++) { let s = 0, a = 0, b = 0; for (let i = 0; i < n; i += 2) { s += buf[i] * buf[i + l]; a += buf[i] ** 2; b += buf[i + l] ** 2 } s /= Math.sqrt(a * b) || 1; arr[l] = s; if (s > best) { best = s; at = l } } if (best < .82) return 0; for (let l = lo + 1; l < at; l++) if (arr[l] > best * .94 && arr[l] > arr[l - 1] && arr[l] >= arr[l + 1]) { at = l; break } return sr / at };
  const paint = (trail, held) => { const D = Math.min(2, devicePixelRatio), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D) } c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, H / 2 + i * H * .18); c.lineTo(W, H / 2 + i * H * .18); c.stroke() } c.fillStyle = `rgba(0,174,239,${.18 + held / 90})`; c.fillRect(0, H / 2 - H * .055, W, H * .11); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#ea1fe0'; c.beginPath(); let pen = false; trail.forEach((o, i) => { if (o === null) { pen = false; return } const x = i / 150 * W * .92, y = H / 2 - o * H * .09; pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true }); c.stroke(); };
  const idle = Array.from({ length: 150 }, (_, i) => i < 8 ? null : Math.cos(i / 9) * 3.6 * Math.exp(-i / 34) + Math.sin(i / 3.1) * .12); new ResizeObserver(() => live || paint(trail.length ? trail : idle, 12)).observe(cv);
  const ask = () => { say.textContent = `Sing ${T[k][1]}. Any octave is fine.`; play('piano', T[k][0], .7) };
  const loop = () => {
    if (!live) return; requestAnimationFrame(loop); const f = f0(); let off = null; if (f) { off = (69 + 12 * Math.log2(f / 440) - T[k][0]) % 12; if (off > 6) off -= 12; if (off < -6) off += 12 } trail.push(off); if (trail.length > 150) trail.shift(); const good = off !== null && Math.abs(off) < .6; held = good ? held + 1 : Math.max(0, held - 2);
    paint(trail, held);
    if (held > 38) { held = 0; trail = []; buzz(1); k++; if (k === T.length) { k = 0;[60, 64, 67, 72].forEach((n, i) => play('piano', n, .6, now() + i * .09)); stop('You sang the whole chord. Come show us in person.') } else ask() }
  };
  go.addEventListener('click', async () => { if (live) return stop('Stopped. The microphone is off.'); try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } }) } catch { say.textContent = 'We need your microphone for this one. Nothing is recorded or sent.'; return } wake(); ac = new AudioContext(); an = ac.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(2048); ac.createMediaStreamSource(st).connect(an); k = 0; held = 0; trail = []; live = true; go.textContent = 'Stop'; ask(); loop() });
  addEventListener('pagehide', () => stop())
}
