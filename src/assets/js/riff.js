// A tune you played, written on the five lines. It stays in this browser tab only.
import { play, wake } from './audio.js';
const KEY = 'mm-riff', DIA = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], SH = [1, 3, 6, 8, 10];
export const load = () => { try { const r = JSON.parse(sessionStorage[KEY] || '[]'); return Array.isArray(r) ? r.filter(x => x && x.n >= 60 && x.n <= 84) : [] } catch { return [] } };
export const save = r => { try { sessionStorage[KEY] = JSON.stringify(r) } catch {} };
export function staff(cv, get) {
  const c = cv.getContext('2d'); let hot = -1, pop = 0, raf = 0;
  const draw = () => {
    raf = 0; const D = Math.min(2, devicePixelRatio), W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D) }
    const ink = getComputedStyle(cv).color, u = H / 21, y = s => H - u * (s + 3.5), all = get(), gap = Math.max(38, Math.min(64, W / 18)), fit = Math.floor((W - 30) / gap), off = Math.max(0, all.length - fit); c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = ink; c.globalAlpha = .5; for (let i = 0; i < 5; i++) c.fillRect(0, y(2 + i * 2) - 1, W, 2); c.globalAlpha = 1;
    all.slice(off).forEach((o, i) => {
      const s = DIA[o.n % 12] + 7 * (Math.floor(o.n / 12) - 5), x = 30 + i * gap, on = i + off === hot, Y = y(s); c.fillStyle = c.strokeStyle = on ? '#1ab8f8' : ink;
      c.lineWidth = 2; for (const l of s <= 0 ? [0] : s >= 14 ? [12, 14] : s >= 12 ? [12] : []) { c.globalAlpha = .6; c.fillRect(x - u * 1.9, y(l) - 1, u * 3.8, 2) } c.globalAlpha = 1;
      const k = i + off === all.length - 1 ? 1 + pop * .6 : on ? 1.25 : 1; c.save(); c.translate(x, Y); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, u * 1.28 * k, u * .92 * k, 0, 0, 7); c.fill(); c.restore();
      const up = s < 6; c.beginPath(); c.moveTo(x + (up ? 1 : -1) * u * 1.15, Y); c.lineTo(x + (up ? 1 : -1) * u * 1.15, Y + (up ? -1 : 1) * u * 6); c.stroke();
      if (SH.includes(o.n % 12)) { const a = x - u * 2.5; c.lineWidth = 1.6; c.beginPath(); for (const d of [-.32, .32]) { c.moveTo(a + d * u, Y - u * 1.2); c.lineTo(a + d * u, Y + u * 1.2) } for (const d of [-.4, .4]) { c.moveTo(a - u * .75, Y + d * u + u * .18); c.lineTo(a + u * .75, Y + d * u - u * .18) } c.stroke() }
    });
    if (pop > .02) { pop *= .82; ask() } else pop = 0
  };
  const ask = () => raf ||= requestAnimationFrame(draw); new ResizeObserver(ask).observe(cv); let T = [];
  return { draw: ask, pop() { pop = 1; ask() }, stop() { T.forEach(clearTimeout); T = []; hot = -1; ask() }, replay(voice, each) { this.stop(); wake(); let t = 0; const a = get(); a.forEach((o, i) => { t += i ? Math.max(90, Math.min(700, o.d || 250)) : 0; T.push(setTimeout(() => { hot = i; ask(); each ? each(o) : play(o.v || voice || 'piano', o.v === 'guitar' ? o.n - 12 : o.n, .7) }, t)) }); T.push(setTimeout(() => { hot = -1; ask() }, t + 600)) } }
}
// the booking page shows the tune you brought with you
export function brought(el) { const r = load(); if (r.length < 3) return; el.hidden = false; const s = staff(el.querySelector('canvas'), () => r); s.draw(); el.querySelector('.again').addEventListener('click', () => s.replay()); el.querySelector('.wipe').addEventListener('click', () => { s.stop(); save([]); el.hidden = true; document.querySelector('.form input')?.focus() }) }
