// The five staff lines from the logo, as five real strings. Each one is a small wave simulation.
import { play, sound, level } from './audio.js';
const NOTES = [69, 66, 62, 57, 50], P = 96, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const energy = { v: 0 };
export function strings(cv) {
  const c = cv.getContext('2d'), host = cv.closest('[data-strum]') || cv.parentElement, S = NOTES.map(() => ({ y: new Float32Array(P), p: new Float32Array(P), e: 0 }));
  let W, H, D, live = false, raf = 0, last = null, idle = 0, col = getComputedStyle(cv).getPropertyValue('--line').trim() || '255,255,255';
  const Y = i => H * (.14 + .18 * i);
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; draw() };
  const pluck = (i, x, v, loud = true) => {
    const s = S[i], k = Math.max(3, Math.min(P - 4, Math.round(x * P))), a = Math.max(-1, Math.min(1, v)) * Math.min(26, H * .16);
    for (let j = 1; j < P - 1; j++) { const d = Math.abs(j - k), h = d < 9 ? a * (1 - d / 9) : 0; s.y[j] += h; s.p[j] += h }
    s.e = 1; energy.v = Math.min(1, energy.v + Math.abs(v) * .45); if (loud && sound.on) play('guitar', NOTES[i], .3 + Math.abs(v) * .5); start()
  };
  function step() {
    for (const s of S) if (s.e > .002) { let m = 0; for (let n = 0; n < 5; n++) { const { y, p } = s; for (let j = 1; j < P - 1; j++) { const a = y[j - 1] + y[j + 1] - 2 * y[j]; p[j] = y[j] + (y[j] - p[j]) * .9965 + .62 * a } s.y = p; s.p = y } for (const v of s.y) m = Math.max(m, Math.abs(v)); s.e = Math.min(1, m / 6); if (m < .05) { s.y.fill(0); s.p.fill(0); s.e = 0 } }
  }
  function draw() {
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = 'round';
    S.forEach((s, i) => {
      const y0 = Y(i); c.beginPath(); c.moveTo(0, y0);
      if (s.e) for (let j = 1; j < P; j++) c.lineTo(j / (P - 1) * W, y0 + s.y[j]); else c.lineTo(W, y0);
      if (s.e > .02) { c.strokeStyle = `rgba(${i % 2 ? '234,31,224' : '0,174,239'},${.5 * s.e})`; c.lineWidth = 14; c.stroke(); c.lineWidth = 6; c.stroke() }
      c.strokeStyle = `rgba(${col},${.62 + .38 * s.e})`; c.lineWidth = 1.6 + s.e * 1.2; c.stroke()
    })
  }
  function loop() { raf = 0; step(); draw(); if (live && S.some(s => s.e)) start() }
  const start = () => { if (!raf && live) raf = requestAnimationFrame(loop) };
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(([e]) => { live = e.isIntersecting; live ? start() : (last = null) }, { rootMargin: '40px' }).observe(cv);
  host.addEventListener('pointermove', ev => {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / W, y = ev.clientY - r.top, t = performance.now();
    if (last && t - last.t < 140) S.forEach((_, i) => { const a = Y(i); if ((last.y - a) * (y - a) < 0) pluck(i, x, Math.sign(y - last.y) * Math.min(1, .28 + Math.abs(y - last.y) / 60)) });
    last = { y, t }; idle = t
  }, { passive: true });
  host.addEventListener('pointerdown', ev => { if (ev.target.closest('a,button,input,summary')) return; const r = cv.getBoundingClientRect(), y = ev.clientY - r.top; if (y > 0 && y < H) { const i = Math.max(0, Math.min(4, Math.round((y / H - .14) / .18))); pluck(i, (ev.clientX - r.left) / W, .8) } });
  if (!calm) setInterval(() => { if (live && !document.hidden && performance.now() - idle > 4200) pluck(Math.random() * 5 | 0, .15 + Math.random() * .7, .34 + Math.random() * .2, false) }, 2600);
  const strum = (v = .8, d = 60) => [4, 3, 2, 1, 0].forEach((i, n) => setTimeout(() => pluck(i, .3 + n * .08, v), n * d));
  cv.strum = strum; return { pluck, strum }
}
// Headlines whose letters are faders: they swell near the pointer and with the sound, while the line keeps its width.
export function fader(h) {
  if (calm) return; const text = h.textContent.replace(/\s+/g, ' ').trim(); h.setAttribute('aria-label', text);
  const lines = [...(h.querySelectorAll('.ln').length ? h.querySelectorAll('.ln') : [h])].map(l => { const ch = [...l.textContent]; l.textContent = ''; l.setAttribute('aria-hidden', 'true'); let w = null; return ch.map(x => { if (x === ' ') { l.append(' '); w = null; return null } if (!w) { w = document.createElement('span'); w.className = 'w'; l.append(w) } const s = document.createElement('span'); s.className = 'ch'; s.textContent = x; w.append(s); return { s, k: 0, g: 0 } }).filter(Boolean) });
  if (lines.length === 1 && !h.querySelector('.ln')) h.removeAttribute('aria-hidden');
  const base = +(getComputedStyle(h).getPropertyValue('--wd') || 66); let mx = -9999, my = -9999, live = false, raf = 0, rest = 0, box = [];
  const measure = () => box = lines.map(l => l.map(o => { const r = o.s.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }));
  const kick = () => { rest = 0; if (!raf && live) raf = requestAnimationFrame(tick) };
  function tick(t) {
    raf = 0; energy.v *= .955; const lv = Math.max(energy.v, sound.on ? level() : 0); let moving = lv > .01;
    if (!box.length) measure();
    lines.forEach((l, li) => { let sum = 0; l.forEach((o, i) => { const [x, y] = box[li][i], d = Math.hypot((mx - x) / 150, (my - y) / 130), g = Math.max(0, 1 - d) * 1.25 + lv * 1.1 * Math.max(0, Math.sin(t / 105 + i * 1.9 + li * 2.4)); o.k += (g - o.k) * .16; if (Math.abs(g - o.k) > .004) moving = true; sum += 1 + o.k }); const n = l.length / sum; l.forEach(o => { const w = Math.max(50, Math.min(150, base * (1 + o.k) * n)); if (Math.abs(w - o.g) > .15) { o.s.style.fontStretch = w.toFixed(1) + '%'; o.g = w } }) });
    if (moving || ++rest < 20) raf = requestAnimationFrame(tick)
  }
  new IntersectionObserver(([e]) => { live = e.isIntersecting; box = []; if (live) kick() }).observe(h);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; if (live) kick() }, { passive: true });
  addEventListener('scroll', () => { box = [] }, { passive: true }); addEventListener('resize', () => { box = [] }); setInterval(() => { if (live && energy.v > .05) kick() }, 90)
}
