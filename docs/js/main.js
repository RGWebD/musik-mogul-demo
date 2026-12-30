import { sound, play } from './audio.js'; import { strings, fader, energy } from './strings.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
$$('canvas[data-strings]').forEach(strings);
document.fonts.ready.then(() => $$('[data-fader]').forEach(fader));
// a skipped page wipe is fine, not an error
for (const n of ['pageswap', 'pagereveal']) addEventListener(n, e => { const v = e.viewTransition; if (v) for (const k of ['ready', 'finished', 'updateCallbackDone']) v[k]?.catch?.(() => {}) });
// sound switch
$$('.snd').forEach(b => b.addEventListener('click', () => { sound.set(!sound.on); if (sound.on) { const s = $$('canvas[data-strings]').find(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }); s ? s.strum(.9, 75) : [50, 57, 62, 66, 69].forEach((n, i) => setTimeout(() => play('guitar', n, .6), i * 75)) } }));
addEventListener('sound', e => $$('.snd').forEach(b => { b.classList.toggle('lit', e.detail); const w = e.detail ? b.dataset.on || 'Sound on' : b.dataset.off || 'Sound off'; b.setAttribute('aria-label', w); const t = $('.lbl', b); if (t) t.textContent = w }));
// menu
const menu = $('#menu'), mb = $('.mbtn'); const setMenu = v => { root.classList.toggle('menu-open', v); mb.setAttribute('aria-expanded', v); menu.inert = !v; $('.mt', mb).textContent = v ? 'Close' : 'Menu'; $$('main,footer').forEach(x => x.inert = v); if (v) $('a', menu).focus({ preventScroll: true }) }; menu.inert = true;
mb.addEventListener('click', () => setMenu(!root.classList.contains('menu-open'))); addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); mb.focus() } }); menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false) }); addEventListener('pageshow', () => setMenu(false));
$$('.set a', menu).forEach((a, i) => a.addEventListener('pointerenter', () => { if (sound.on) play('guitar', [50, 54, 57, 62, 66, 69, 74, 78][i % 8], .35) }));
// bar hides going down, returns going up
let ly = 0; addEventListener('scroll', () => { const y = scrollY; root.classList.toggle('bar-solid', y > 40); root.classList.toggle('bar-away', y > ly && y > 500); if (Math.abs(y - ly) > 4) ly = y }, { passive: true });
// things arrive once
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 }); $$('.rise,.bars').forEach(e => io.observe(e));
// the road: five bars wipe one stage into the next
const road = $('.road'); if (road && !calm) {
  const sh = $$('.shot', road), tx = $$('.stop', road), dot = $$('.prog i', road); let tick = 0;
  const seq = p => { const o = []; for (let i = 0; i < 5; i++) { const w = Math.max(0, Math.min(1, p * 1.8 - i * .2)) * 100, a = i * 20 - .06, b = (i + 1) * 20 + .06; i % 2 ? o.push(`0% ${a}%,${100 - w}% ${a}%,${100 - w}% ${b}%,100% ${b}%,100% ${a}%,0% ${a}%`) : o.push(`0% ${a}%,${w}% ${a}%,${w}% ${b}%,0% ${b}%`) } return `polygon(${o.join(',')})` };
  const run = () => { tick = 0; const r = road.getBoundingClientRect(), t = Math.max(0, Math.min(.9999, -r.top / (r.height - innerHeight))) * sh.length; const cur = Math.min(sh.length - 1, Math.floor(t + .12)); sh.forEach((s, i) => { const p = i === 0 ? 1 : Math.max(0, Math.min(1, (t - i + .34) / .34)); s.style.clipPath = p >= 1 ? 'none' : p <= 0 ? 'inset(0 100% 0 0)' : seq(p); s.style.visibility = p <= 0 ? 'hidden' : 'visible' }); tx.forEach((x, i) => x.classList.toggle('on', i === cur)); dot.forEach((d, i) => d.style.transform = `scaleX(${Math.max(0, Math.min(1, t - i))})`) };
  road.classList.add('live'); addEventListener('scroll', () => tick ||= requestAnimationFrame(run), { passive: true }); addEventListener('resize', run); run()
}
// questions are piano keys
$$('.faq details').forEach((d, i) => d.addEventListener('toggle', () => { if (d.open && sound.on) play('piano', [60, 62, 64, 65, 67, 69, 71, 72, 74][i % 9], .6) }));
// video and photo viewer
const dlg = $('#view'); if (dlg) {
  const box = $('.vbox', dlg); let set = [], at = 0; const close = () => { box.innerHTML = ''; dlg.close() }; const put = () => { const a = set[at]; box.innerHTML = ''; const i = new Image; i.src = a.href; i.alt = $('img', a)?.alt || ''; box.append(i); dlg.classList.toggle('many', set.length > 1) };
  const step = d => { if (set.length > 1) { at = (at + d + set.length) % set.length; put(); if (sound.on) play('piano', 60 + at % 12, .4) } };
  document.addEventListener('click', e => { const y = e.target.closest('[data-yt]'), v = e.target.closest('[data-mp4]'), p = e.target.closest('[data-photo]'); if (!y && !v && !p) return; e.preventDefault(); set = []; dlg.classList.remove('many'); if (p) { set = $$('[data-photo]'); at = set.indexOf(p); put() } else if (y) { const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${y.dataset.yt}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.title = y.dataset.title || 'Video'; box.append(f) } else { const m = document.createElement('video'); m.src = v.dataset.mp4; m.controls = true; m.autoplay = true; m.playsInline = true; box.append(m) } dlg.showModal() });
  $('.x', dlg).addEventListener('click', close); $('.pv', dlg).addEventListener('click', () => step(-1)); $('.nx', dlg).addEventListener('click', () => step(1)); dlg.addEventListener('cancel', () => box.innerHTML = ''); dlg.addEventListener('click', e => { if (e.target === dlg) close() }); dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) })
}
// local time where online students live
const clocks = $$('[data-tz]'); if (clocks.length) { const t = () => clocks.forEach(c => c.textContent = new Intl.DateTimeFormat('en-US', { timeZone: c.dataset.tz, weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date)); t(); setInterval(t, 10000) }
// demo forms: checked, then stopped here. Nothing is sent.
$$('form[data-demo]').forEach(f => { const out = $('[role=status]', f); f.noValidate = true; f.addEventListener('submit', e => { e.preventDefault(); let bad = null; $$('[required]', f).forEach(i => { const ok = i.checkValidity(); i.setAttribute('aria-invalid', !ok); const m = $('#' + i.id + '-e', f); if (m) m.textContent = ok ? '' : i.type === 'email' ? 'Enter an email like name@example.com.' : 'Please fill this in.'; if (!ok && !bad) bad = i }); if (bad) { out.textContent = ''; return bad.focus() } out.innerHTML = 'This is a design demo, so nothing was sent. On the finished site this goes straight to Musik Mogul. To reach them today, call <span style="white-space:nowrap">305-528-1377</span>.'; f.classList.add('sent'); energy.v = 1; [60, 64, 67, 72].forEach((n, i) => sound.on && setTimeout(() => play('piano', n, .6), i * 90)) }) });
// parts that load only where they are used, and only when close
const need = (s, file, fn) => $$(s).forEach(el => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); import(file).then(m => m[fn](el)) } }, { rootMargin: '500px' }); o.observe(el) });
need('.picker', './play.js', 'picker'); need('.seq', './play.js', 'sequencer'); need('.pads', './play.js', 'colorkeys'); { const br = $('.brought'); if (br) import('./riff.js').then(m => m.brought(br)) } need('.triad', './play.js', 'triad'); need('.ckeys', './play.js', 'colorkeys'); need('.pitch', './play.js', 'pitch'); need('canvas.globe', './globe.js', 'globe');
const lit = $$('canvas.lights'); if (lit.length && !calm) { const go = () => import('./lights.js').then(m => lit.forEach(m.lights)); const later = () => setTimeout(go, root.classList.contains('opening-on') ? 2600 : 300); document.readyState === 'complete' ? later() : addEventListener('load', later) }

// the record player: the arm follows the track you are reading
const side = $('.album'); if (side) { const tr = $$('.track', side), arm = $('.arm', side); const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const i = tr.indexOf(e.target); tr.forEach((t, j) => t.classList.toggle('now', i === j)); arm.style.setProperty('--a', 14 + i * 2.6 + 'deg') } }), { rootMargin: '-42% 0px -48% 0px' }); tr.forEach(t => o.observe(t)) }

window.__mm = 1;
