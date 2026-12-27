import { STOPS, UPSTAIRS, TYPES, STATUS, HOMES, ROWS } from './data.js';
import { WARPS } from './warps.js';
import { makeReel, calm } from './reel.js';

const $ = (id) => document.getElementById(id), body = document.body;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LAST = STOPS.length - 1;
const film = $('film'), stage = $('stage'), reel = makeReel($('lens'), $('clips'));
let t = 0;            // where the camera is, in stops (2.5 is halfway from stop 2 to stop 3)
const drift = []; let kinds = [0, 0];
let home = null;      // home chosen on the map
let side = null;      // the walk upstairs: { u, dir }

/* ---------- captions, stops and floor plan ---------- */
const split = (s, by) => (by ? [...s] : s.split(' ')).map((w) => `<span>${w}</span>`).join(by ? '' : ' ');
const ALL = [...STOPS, UPSTAIRS];
$('captions').innerHTML = ALL.map((s, i) => {
  const tag = i ? 'h2' : 'h1', acts = [];
  if (s.id === 'home') acts.push('<button type="button" class="solid" data-act="in">Step inside</button>');
  if (s.up) acts.push('<button type="button" class="solid" data-act="up">Go upstairs</button>');
  if (s.side) acts.push('<button type="button" class="solid" data-act="down">Back downstairs</button>');
  if (s.end) acts.push('<button type="button" class="solid" data-act="homes">Choose your home</button>');
  if (s.day) acts.push(`<button type="button" class="line" data-act="day" data-day="${s.day}">See it by day</button>`);
  return `<div class="cap${i ? '' : ' first'}"><${tag} aria-label="${s.title}">${split(s.title, !i)}</${tag}><p>${s.text}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}</div>`;
}).join('');
const caps = [...$('captions').children].map((el) => ({ el, words: [...el.querySelectorAll('h1 span, h2 span')], rest: [...el.children].slice(1), last: -1 }));
// x: how far the camera is past this caption's stop. Text rises in, holds, and leaves upwards with the move.
function paintCap(c, x, first, last) {
  const inn = first ? 1 : ramp(-0.26, -0.05, x), out = last ? 0 : ramp(0.1, 0.3, x), key = inn * 10 - out;
  if (Math.abs(key - c.last) < 0.0005) return; c.last = key;
  const on = inn > 0.01 && out < 0.99; c.el.style.visibility = on ? 'visible' : 'hidden'; c.el.inert = !(inn > 0.6 && out < 0.4); if (!on) return;
  const n = c.words.length;
  c.words.forEach((w, i) => { const a = ramp((i / n) * 0.5, (i / n) * 0.5 + 0.5, inn), b = ramp((i / n) * 0.4, (i / n) * 0.4 + 0.6, out); w.style.transform = calm.matches ? '' : `translateY(${(1 - a) * 115 - b * 115}%)`; });
  c.rest.forEach((e, i) => { const a = ramp(0.3 + i * 0.12, 0.85 + i * 0.07, inn); e.style.opacity = a * (1 - ramp(0, 0.6, out)); e.style.transform = calm.matches ? '' : `translateY(${(1 - a) * 26 - out * 34}px)`; });
}
$('rail').innerHTML = STOPS.map((s, i) => `<button type="button" data-i="${i}"><span>${s.name}</span><i></i></button>`).join('');
$('plan').innerHTML = '<rect class="pool" x="14" y="-1" width="40" height="14" rx="2"/><path d="M4 20H96V98H62M46 98H4V20M4 58H38V98M70 98V58H96"/><path class="walk"/><circle r="5"/>';
const walk = $('plan').querySelector('.walk'), me = $('plan').querySelector('circle');
let railAt = -1;
function paintGuides() {
  const i = Math.round(t);
  if (i !== railAt) { railAt = i; [...$('rail').children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); }
  $('cue').classList.toggle('off', t > 0.06); body.classList.toggle('top', t < 0.3);
  const upstairs = side && side.u > 0.55; $('plan').classList.toggle('on', t > 4.35);
  if (t < 4.2) return;
  const pts = STOPS.slice(4).map((s) => s.dot), k = Math.min(Math.floor(t) - 4, pts.length - 2), u = clamp(t - 4 - k), a = pts[Math.max(0, k)], b = pts[Math.max(0, k) + 1];
  let at = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; walk.setAttribute('d', `M${[...pts.slice(0, Math.max(0, k) + 1), at].map((p) => p.join(' ')).join('L')}`);
  if (upstairs) at = UPSTAIRS.dot; walk.style.opacity = upstairs ? 0 : 1; me.setAttribute('cx', at[0]); me.setAttribute('cy', at[1]);
}

/* ---------- camera ---------- */
let filmH = 1, stageH = 1, viewH = 1; // measured once, not on every frame
const span = () => filmH - stageH;
function measure() {
  filmH = film.offsetHeight; stageH = stage.offsetHeight; viewH = innerHeight; const y = scrollY;
  for (const d of drift) { const r = d.el.getBoundingClientRect(); d.top = r.top + y; d.h = r.height; }
  const k = $('kinds').getBoundingClientRect(); kinds = [k.top + y, k.bottom + y];
}
const target = () => clamp(scrollY / span()) * LAST;
const topOf = (i) => (i / LAST) * span();
// slower near a stop so there is time to look, never fully still
const ease = (u) => 0.3 * u + 0.7 * (u * u * u * (u * (u * 6 - 15) + 10));
const warp = (name, u) => { const w = WARPS[name]; if (!w) return u; const x = clamp(u) * (w.length - 1), i = Math.min(w.length - 2, x | 0); return w[i] + (w[i + 1] - w[i]) * (x - i); };

let pace = 1, lead = 0, way = 1; // the point the camera follows, and which way it is going
let pilot = null; // moves the page itself, so the visitor can take over at any moment
function flyTo(i, secs) {
  const from = scrollY, to = topOf(i), d = Math.abs(to - from) / topOf(1); if (d < 0.01) return Promise.resolve();
  if (calm.matches) { scrollTo(0, to); return Promise.resolve(); }
  return new Promise((ok) => { pilot = { from, to, start: performance.now(), ms: (secs || 1 + d * 3) * 1000, ok }; });
}
function letGo() { if (pilot) { pilot.ok(); pilot = null; } }
async function jump(i) {
  letGo(); side = null; $('veil').classList.add('on'); await wait(calm.matches ? 0 : 460);
  scrollTo(0, topOf(i)); t = lead = i; reel?.setDay(null); await Promise.race([reel?.still(STOPS[i].still).job, wait(2500)]); $('veil').classList.remove('on');
}
const goStop = (i) => (Math.abs(i - t) <= 2.2 && scrollY <= span() + 10 ? flyTo(i) : jump(i));
$('rail').onclick = (e) => { const b = e.target.closest('button'); if (b) { if (side) side = null; goStop(+b.dataset.i); } };
async function stepInside() { setHash('tour'); if (t < 3.9 || t > 4.9 || scrollY > span() + 10) await jump(4); const c = reel?.clip('enter'); if (c && !c.ready) await Promise.race([c.job, wait(6000)]); flyTo(5, 6); }
$('to-tour').onclick = (e) => { e.preventDefault(); stepInside(); };
$('to-film').onclick = (e) => { e.preventDefault(); setHash('film'); jump(0); };
$('captions').onclick = (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
  if (act === 'in') stepInside();
  if (act === 'homes') toHomes('all');
  if (act === 'up') { letGo(); reel?.setDay(null); reel?.clip('bedroom'); scrollTo(0, topOf(5)); side = { u: 0, dir: 1 }; }
  if (act === 'down') goDown();
  if (act === 'day') reel?.setDay(reel.day ? null : b.dataset.day);
};
function goDown() { if (side) { side.dir = -1; reel?.setDay(null); } }

/* scrolling while upstairs walks back down */
const held = (e) => { if (!side || !$('homes').hidden || $('visit').open) return false; e.preventDefault(); if (side.u > 0.6 && (e.type !== 'wheel' || Math.abs(e.deltaY) > 8)) goDown(); return true; };
addEventListener('wheel', (e) => { letGo(); held(e); }, { passive: false });
addEventListener('touchmove', (e) => { letGo(); held(e); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('homes').hidden && !$('visit').open) { sel ? (pick(null), place(true)) : $('map-close').click(); return; }
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && !/INPUT|SELECT|BUTTON|A/.test(e.target.tagName)) { letGo(); held(e); }
});
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') reel?.look((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2); });

/* loads the shots around the camera first, then the rest, and lets go of far ones */
let loading = 0;
function feed() {
  if (!reel || calm.matches) return;
  const i = Math.floor(t + 0.0001), order = [i + 1, i, i + 2, i + 3].filter((k) => k >= 1 && k <= LAST).map((k) => STOPS[k].clip);
  for (const n of order) if (!reel.clips[n] && loading < 2) {
    loading++; const first = n === STOPS[1].clip;
    reel.clip(n, first ? (p) => { if (p < 1) $('cue-text').textContent = `Loading the flight ${Math.round(p * 100)}%`; } : null).job.then(() => { loading--; if (first) $('cue-text').textContent = 'Scroll to fly in'; });
  }
  for (const n in reel.clips) { const k = STOPS.findIndex((s) => s.clip === n); if (k > 0 && (k < i - 1 || k > i + 4)) reel.drop(n); if (n === 'bedroom' && (t < 4 || t > 6.5)) reel.drop(n); }
  for (const k of [i, i + 1, i + 2, i - 1]) if (STOPS[k]) reel.still(STOPS[k].still);
  if (t > 4.6 && t < 5.4 && !loading) { reel.clip('bedroom'); reel.still(UPSTAIRS.still); }
}

/* ---------- each frame ---------- */
let then = performance.now(), feedAt = 0, lastY = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - then) / 1000, 0, 0.05); then = now;
  if (pilot) { const x = clamp((now - pilot.start) / pilot.ms), e = x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2; scrollTo(0, pilot.from + (pilot.to - pilot.from) * e); if (x >= 1) letGo(); }
  const y = scrollY, inFilm = y < filmH;
  if (inFilm || Math.abs(target() - t) > 0.001) {
    const goal = target(), was = t;
    // two soft followers in a row: the camera gathers speed and settles like a crane, whatever the wheel does
    if (calm.matches) t = lead = goal; else { const n = Math.min(LAST - 1, Math.floor(t)), clip = STOPS[n + 1].clip, room = reel?.room(clip, warp(clip, ease(t - n)), goal < t ? -1 : 1) ?? 1;
      pace += (Math.max(0.015, room) - pace) * (1 - Math.exp(-dt * (room < pace ? 14 : 4))); // the camera never outruns the picture
      const max = 1.25 * dt * pace; lead += clamp((goal - lead) * (1 - Math.exp(-dt * 15)), -max * 1.6, max * 1.6); t += clamp((lead - t) * (1 - Math.exp(-dt * 9)) * Math.min(1, pace * 1.5), -max, max) * (room > 0 ? 1 : 0.1); }
    if (Math.abs(goal - t) < 0.0002) t = lead = goal; if (Math.abs(t - was) > 0.00005) way = Math.sign(t - was);
    let shown;
    if (side) {
      t = lead = 5; if (Math.abs(y - topOf(5)) > 2) scrollTo(0, topOf(5));
      side.u = calm.matches ? (side.dir > 0 ? 1 : 0) : clamp(side.u + (side.dir * dt) / (side.dir > 0 ? 5.5 : 2.8));
      const u = side.u; shown = reel?.draw(now, dt, STOPS[5].still, UPSTAIRS.still, 'bedroom', warp('bedroom', ease(u)), side.dir);
      paintCap(caps[5], u * 1.2); paintCap(caps[LAST + 1], (u - 1) * 0.6, false, true);
      if (side.dir < 0 && u <= 0) { side = null; t = 5; }
    } else {
      t = clamp(t, 0, LAST); const i = Math.min(LAST - 1, Math.floor(t)), u = t - i, b = STOPS[i + 1];
      shown = reel?.draw(now, dt, STOPS[i].still, b.still, b.clip, warp(b.clip, ease(u)), way, (way > 0 ? STOPS[i + 2] : STOPS[i])?.clip);
      for (let k = 0; k <= LAST; k++) paintCap(caps[k], t - k, !k, k === LAST); paintCap(caps[LAST + 1], -1);
      if (reel?.day && Math.abs(t - Math.round(t)) > 0.12) reel.setDay(null);
    }
    if (shown) $('lens').classList.add('on');
    const near = Math.abs(t - Math.round(t)); $('read').style.opacity = side ? 1 : (1 - ramp(0.2, 0.36, near)).toFixed(3); paintGuides();
    const day = !!reel?.day; if (day !== frame.day) { frame.day = day; for (const b of document.querySelectorAll('[data-act=day]')) b.textContent = day ? 'Back to evening' : 'See it by day'; }
  }
  if (now > feedAt) { feedAt = now + 250; feed(); }
  if (y !== lastY) {
    $('top').classList.toggle('away', y > filmH - 80 && y > lastY); lastY = y;
    body.classList.toggle('lit', kinds[0] - y < 40 && kinds[1] - y > 40);
  }
  if (!calm.matches && y > filmH - viewH * 1.5) for (const d of drift) {
    const top = d.top - y; if (top + d.h < -200 || top > viewH + 200) continue;
    const p = clamp((viewH - top) / (viewH + d.h)); d.img.style.transform = `translate3d(0,${d.wide ? (p - 0.5) * 12 : p * -13.5}%,0)`;
    if (!d.wide) d.cover.style.transform = `translate3d(0,${-ramp(0, 0.42, p) * 101}%,0)`;
  }
}

/* ---------- the three kinds of home ---------- */
$('kind-list').innerHTML = Object.entries(TYPES).map(([k, x]) => {
  const g = HOMES.filter((h) => h.type === k), open = g.filter((h) => h.status === 'open'), from = Math.min(...open.map((h) => h.price));
  return `<article class="kind"><div class="pic"><img src="img/${x.img}.webp" srcset="img/${x.img}-s.webp 1280w, img/${x.img}.webp 2400w" sizes="(max-width: 760px) 130vw, 62vw" loading="lazy" alt="${x.name} from outside"><i></i></div>
  <div><h3>${x.name}</h3><p>${x.text}</p><dl><dt>Bedrooms</dt><dd>${x.beds}</dd><dt>Built area</dt><dd>${x.area} sq ft</dd><dt>Sample price</dt><dd>From AED ${from.toFixed(1)}M</dd><dt>Available</dt><dd>${open.length} of ${g.length}</dd></dl>
  <div class="acts"><button type="button" class="solid" data-map="${k}">See them on the map</button>${k === 'villa' ? '<button type="button" class="line" data-tour>Step inside</button>' : ''}</div></div></article>`;
}).join('');
$('kind-list').onclick = (e) => { const m = e.target.closest('[data-map]'); if (m) toHomes(m.dataset.map); if (e.target.closest('[data-tour]')) stepInside(); };
for (const el of document.querySelectorAll('.pic')) drift.push({ el, img: el.firstElementChild, cover: el.lastElementChild });
drift.push({ el: $('site'), img: document.querySelector('.wide'), wide: true });

function setHash(h) { const want = h === 'film' ? location.pathname + location.search : '#' + h; if (h === 'film' ? location.hash : location.hash !== want) history.replaceState(null, '', want); }

/* ---------- map of homes ---------- */
let type = 'all', only = false, sel = null, view = { s: 1, x: 0, y: 0 };
const sheet = $('sheet'), pins = $('pins'), card = $('card');
$('types').innerHTML = [['all', 'All homes'], ...Object.entries(TYPES).map(([k, t]) => [k, `${t.plural}, ${t.beds} bed`])].map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join('');
const inRow = (n) => ROWS.find(([a, b]) => n >= a && n <= b);
pins.innerHTML = HOMES.map((h) => `<button type="button" data-n="${h.n}" class="${h.status}" style="left:${h.x}%;top:${h.y}%" aria-label="${TYPES[h.type].name} ${h.n}, ${STATUS[h.status]}"><b>${h.n}</b></button>`).join('')
  + ROWS.map(([a, b], i) => { const g = HOMES.slice(a - 1, b), m = (k) => g.reduce((s, h) => s + h[k], 0) / g.length; return `<button type="button" class="row" data-row="${i}" style="left:${m('x')}%;top:${Math.min(88.5, m('y'))}%" aria-label="${TYPES[g[0].type].plural} ${a} to ${b}, zoom in"><b>${a}–${b}</b></button>`; }).join('');
const base = () => { const w = Math.max(innerWidth, (innerHeight * 16) / 9); return { w, h: (w * 9) / 16 }; };
const SPLIT = 2.1; // zoom at which attached homes get their own pins
function place(glide) {
  const { w, h } = base(); view.s = Math.min(6, Math.max(1, view.s));
  const low = sel && innerWidth <= 760 ? innerHeight * 0.6 : $('filter').offsetHeight + 24;
  view.x = Math.min(0, Math.max(innerWidth - w * view.s, view.x)); view.y = Math.min(0, Math.max(innerHeight - low - h * view.s, view.y));
  sheet.style.width = w + 'px'; sheet.style.height = h + 'px'; sheet.classList.toggle('glide', !!glide);
  sheet.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`; pins.style.setProperty('--k', 1 / view.s); paintPins();
}
const fits = (h) => (type === 'all' || h.type === type) && (!only || h.status === 'open');
function paintPins() {
  const near = view.s >= SPLIT;
  for (const b of pins.children) {
    let show;
    if (b.dataset.n) { const h = HOMES[b.dataset.n - 1]; show = fits(h) && (near || !inRow(h.n) || sel === h); b.setAttribute('aria-pressed', sel === h); }
    else { const [a, z] = ROWS[b.dataset.row]; show = !near && HOMES.slice(a - 1, z).some(fits) && !(sel && sel.n >= a && sel.n <= z); }
    b.classList.toggle('dim', !show);
  }
}
function paintFilter() {
  const n = HOMES.filter((h) => (type === 'all' || h.type === type) && h.status === 'open').length;
  $('count').textContent = `${n} homes available`; $('hint').hidden = innerWidth > 760;
  for (const b of $('types').children) b.setAttribute('aria-pressed', b.dataset.t === type); paintPins();
}
function focusOn(x, y, s) {
  const { w, h } = base(), phone = innerWidth <= 760;
  view.s = s; view.x = (phone ? innerWidth / 2 : (innerWidth - (sel ? 400 : 0)) / 2) - (x / 100) * w * s; view.y = innerHeight * (phone && sel ? 0.17 : 0.5) - (y / 100) * h * s; place(true);
}
function toHomes(kind) {
  setHash('homes'); $('homes').hidden = false; $('main').inert = true; $('top').inert = true; body.classList.add('held'); $('map-close').focus({ preventScroll: true });
  if (typeof kind === 'string') type = kind;
  if (!$('aerial').src) { const i = $('aerial'); i.srcset = 'img/map-s.webp 1280w, img/map.webp 2400w'; i.sizes = 'max(100vw, 178vh)'; i.src = 'img/map.webp'; }
  view = { s: 1, x: (innerWidth - base().w) / 2, y: innerWidth > 760 ? -22 : (innerHeight - base().h) / 2 - 70 }; pick(null); paintFilter(); place(false);
}
function pick(h, { zoom = true } = {}) {
  sel = h; card.hidden = !h; $('homes').classList.toggle('open', !!h); if (!h) { paintPins(); return; }
  const t = TYPES[h.type], dot = { open: '#7fd48b', held: '#c5d3a8', sold: '#8fa19c' }[h.status];
  card.innerHTML = `<button type="button" class="x" aria-label="Close">×</button><img src="img/${t.img}-s.webp" alt="${t.name} exterior"><div class="in"><h2>${t.name} ${h.n}</h2><p class="status" style="--dot:${dot}">${STATUS[h.status]}</p><p class="price">AED ${h.price.toFixed(1)}M <span>sample price</span></p><p class="text">${t.text}</p>
  <dl><div><dt>Bedrooms</dt><dd>${t.beds}</dd></div><div><dt>Bathrooms</dt><dd>${t.baths}</dd></div><div><dt>Built area</dt><dd>${t.area} sq ft</dd></div><div><dt>View</dt><dd>${t.view}</dd></div></dl>
  <div class="acts">${h.type === 'villa' ? '<button type="button" class="solid" data-do="in">Step inside</button>' : ''}<button type="button" class="${h.type === 'villa' ? 'line' : 'solid'}" data-do="visit">${h.status === 'open' ? 'Book a visit' : 'Ask about similar homes'}</button></div></div>`;
  card.scrollTop = 0; card.style.animation = 'none'; card.offsetWidth; card.style.animation = '';
  if (zoom) focusOn(h.x, h.y, 2.6); else paintPins();
  if (h.type === 'villa') reel?.clip('enter');
}
card.onclick = (e) => { if (e.target.closest('.x')) { pick(null); place(true); } const d = e.target.closest('[data-do]')?.dataset.do; if (d === 'in') { home = sel; closeMap(); stepInside(); } if (d === 'visit') openVisit(sel); };
$('types').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.t; if (sel && !fits(sel)) pick(null); paintFilter();
  const f = type !== 'all' && innerWidth <= 760 && HOMES.find((h) => fits(h) && h.status === 'open'); if (f) focusOn(f.x, f.y, 1); };
$('only-open').onchange = (e) => { only = e.target.checked; if (sel && !fits(sel)) pick(null); paintFilter(); };
function zoomAt(px, py, f, glide) { const s = Math.min(6, Math.max(1, view.s * f)), k = s / view.s; view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k; view.s = s; place(glide); }
$('zin').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 1.6, true); $('zout').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 1 / 1.6, true);
const map = $('map'), touch = new Map(); let moved = 0, gap = 0;
map.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
map.addEventListener('pointerdown', (e) => { touch.set(e.pointerId, e); if (touch.size === 1) moved = 0; gap = 0; });
addEventListener('pointermove', (e) => {
  const o = touch.get(e.pointerId); if (!o) return; const dx = e.clientX - o.clientX, dy = e.clientY - o.clientY; touch.set(e.pointerId, e);
  if (touch.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { view.x += dx; view.y += dy; place(false); } }
  else { const [a, b] = [...touch.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) zoomAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, g / gap); gap = g; moved = 99; }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { touch.delete(e.pointerId); gap = 0; });
pins.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || moved > 6) return;
  if (b.dataset.n) return pick(HOMES[b.dataset.n - 1]);
  const [a, z] = ROWS[b.dataset.row], g = HOMES.slice(a - 1, z); pick(null); focusOn((g[0].x + g[g.length - 1].x) / 2, (g[0].y + g[g.length - 1].y) / 2, innerWidth <= 760 ? 2.3 : z - a > 1 ? 4.2 : 3.4);
});
pins.addEventListener('focusin', () => { map.scrollLeft = map.scrollTop = 0; });
addEventListener('resize', () => { if (!$('homes').hidden) place(false); });
function closeMap() { $('homes').hidden = true; $('main').inert = false; $('top').inert = false; body.classList.remove('held'); setHash('film'); }
$('map-close').onclick = () => { closeMap(); $('to-homes').focus({ preventScroll: true }); };
$('choose').onclick = () => toHomes('all');
$('to-homes').onclick = (e) => { e.preventDefault(); toHomes('all'); };

/* ---------- visit ---------- */
const dlg = $('visit'), form = $('visit-form');
$('v-home').innerHTML = '<option value="Any home">Not sure yet</option>' + HOMES.filter((h) => h.status === 'open').map((h) => `<option>${TYPES[h.type].name} ${h.n}</option>`).join('');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
function openVisit(h) {
  form.hidden = false; $('visit-done').hidden = true; $('visit-error').textContent = ''; $('v-day').min = today();
  if (h) { $('v-home').value = `${TYPES[h.type].name} ${h.n}`; if (h.status !== 'open') $('v-home').value = 'Any home'; }
  dlg.showModal();
}
$('to-visit').onclick = $('foot-visit').onclick = () => openVisit(home);
$('visit-close').onclick = $('visit-ok').onclick = () => dlg.close();
dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
form.onsubmit = (e) => {
  e.preventDefault(); const say = (id, m) => { $('visit-error').textContent = m; $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); };
  for (const id of ['v-name', 'v-phone', 'v-day']) $(id).removeAttribute('aria-invalid');
  if (!$('v-name').value.trim()) return say('v-name', 'Add your name.');
  if ($('v-phone').value.replace(/\D/g, '').length < 7) return say('v-phone', 'Add a phone number with at least 7 digits.');
  if (!$('v-day').value || $('v-day').value < today()) return say('v-day', 'Choose a day from today onwards.');
  const [y, m, d] = $('v-day').value.split('-').map(Number), day = new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const pickd = $('v-home').value; $('visit-sum').textContent = `${$('v-name').value.trim()}, ${pickd === 'Any home' ? 'a tour of the community' : pickd} on ${day}.`;
  form.reset(); form.hidden = true; $('visit-done').hidden = false; $('visit-done').focus();
};

/* ---------- start ---------- */
history.scrollRestoration = 'manual';
paintFilter(); if (reel) reel.still('arrive');
if (matchMedia('(pointer: coarse)').matches) $('cue-text').textContent = 'Swipe up to fly in';
measure(); new ResizeObserver(measure).observe(document.documentElement); addEventListener('resize', measure);
requestAnimationFrame(frame);
self.maray = { stats: () => reel?.stats(), at: () => t };
const route = () => { const h = location.hash.slice(1); if (h === 'homes' && $('homes').hidden) toHomes('all'); if (h === 'tour') stepInside(); };
addEventListener('hashchange', route); route();
