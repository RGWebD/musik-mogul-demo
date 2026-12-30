// A globe drawn from real coastline data (Natural Earth). Each dot is land.
const R = Math.PI / 180, vec = (lo, la) => { const a = la * R, b = lo * R; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)] };
export async function globe(cv) {
  const root = cv.closest('[data-globe]'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, items = [...root.querySelectorAll('[data-ll]')], home = vec(-80.2, 25.8);
  const raw = await (await fetch(new URL('../land.json', import.meta.url))).json(), land = []; for (let i = 0; i < raw.length; i += 2) land.push(vec(raw[i] / 10, raw[i + 1] / 10));
  const cities = items.map(el => { const [lo, la] = el.dataset.ll.split(',').map(Number); return { el, v: vec(lo, la), lo, la, name: el.dataset.city } });
  const arcs = cities.map(({ v }) => { const d = Math.acos(Math.min(1, v[0] * home[0] + v[1] * home[1] + v[2] * home[2])), n = 40, o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.sin((1 - t) * d) / Math.sin(d) || 0, b = Math.sin(t * d) / Math.sin(d) || 0, h = 1 + Math.sin(t * Math.PI) * d * .16; o.push([0, 1, 2].map(k => (home[k] * a + v[k] * b) * h)) } return o });
  const c = cv.getContext('2d'); let W, D, ry = 50 * R, rx = 25 * R, ty = null, tx = 25 * R, act = -1, live = false, drag = null, born = performance.now();
  const size = () => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; cv.width = cv.height = W * D };
  new ResizeObserver(size).observe(cv); size();
  const pick = i => { act = i; items.forEach((e, j) => e.classList.toggle('on', j === i)); if (i >= 0) { const g = cities[i]; ty = -g.lo * R; tx = g.la * R * .8 } else ty = null };
  cities.forEach((g, i) => { g.el.addEventListener('pointerenter', () => pick(i)); g.el.addEventListener('click', () => pick(i)); g.el.addEventListener('focus', () => pick(i)) });
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, ry]; cv.setPointerCapture(e.pointerId); pick(-1) }); cv.addEventListener('pointermove', e => { if (drag) ry = drag[1] + (e.clientX - drag[0]) / 220 }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => drag = null);
  let auto = 0; if (!calm) setInterval(() => { if (live && !drag && !root.matches(':hover')) pick(auto++ % cities.length) }, 2600);
  function draw(t) {
    if (ty !== null && !drag) { let d = (ty - ry) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ry += d * (calm ? 1 : .055) } else if (!drag && !calm) ry -= .0016; rx += (tx - rx) * .055;
    const r = W * .4, m = W / 2, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const P = v => { const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy, y = v[1] * cx - z * sx; return [m + x * r, m - y * r, v[1] * sx + z * cx] };
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, W);
    let a = c.createRadialGradient(m, m, r * .9, m, m, r * 1.22); a.addColorStop(0, 'rgba(0,174,239,.5)'); a.addColorStop(1, 'rgba(0,174,239,0)'); c.fillStyle = a; c.beginPath(); c.arc(m, m, r * 1.22, 0, 7); c.fill();
    a = c.createRadialGradient(m - r * .4, m - r * .5, 0, m, m, r); a.addColorStop(0, '#23305a'); a.addColorStop(1, '#0a0d1c'); c.fillStyle = a; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill();
    const s = Math.max(1.3, W / 300); for (const v of land) { const p = P(v); if (p[2] > 0) { c.fillStyle = `rgba(224,240,255,${.3 + p[2] * .7})`; c.fillRect(p[0] - s / 2, p[1] - s / 2, s, s) } }
    const grow = Math.min(1, (t - born) / 1800); c.lineCap = 'round';
    arcs.forEach((q, i) => { const hot = i === act; c.strokeStyle = hot ? '#ea1fe0' : 'rgba(0,174,239,.5)'; c.lineWidth = hot ? 3 : 1.3; c.beginPath(); let pen = false; q.slice(0, Math.max(2, q.length * grow | 0)).forEach(v => { const p = P(v), vis = p[2] > 0 || Math.hypot(p[0] - m, p[1] - m) > r; vis ? (pen ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])) : 0; pen = vis }); c.stroke(); if (hot && !calm) { const p = P(q[Math.floor(t / 22 % q.length)]); if (p[2] > 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 4, 0, 7); c.fill() } } });
    cities.forEach((g, i) => { const p = P(g.v); if (p[2] < .05) return; const hot = i === act; c.fillStyle = hot ? '#ea1fe0' : '#00aeef'; c.beginPath(); c.arc(p[0], p[1], hot ? 7 : 3.5, 0, 7); c.fill(); if (hot) { c.strokeStyle = 'rgba(234,31,224,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 7 + (t / 45 % 20), 0, 7); c.stroke(); c.font = `900 ${Math.max(17, W / 26)}px Anybody`; c.fillStyle = '#fff'; const w = c.measureText(g.name).width; c.fillText(g.name, Math.min(W - w - 8, p[0] + 15), p[1] - 13) } });
    if (live && !(calm && t - born > 3000 && act < 0)) requestAnimationFrame(draw)
  }
  new IntersectionObserver(([e]) => { const w = live; live = e.isIntersecting; if (live && !w) { born = performance.now(); requestAnimationFrame(draw) } }).observe(cv)
}
