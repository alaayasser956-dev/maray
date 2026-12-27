import { CHAPTERS, TYPES, STATUS, HOMES, ROWS, ROOMS } from './data.js';
import { makeLens, isCalm } from './lens.js';

const $ = (id) => document.getElementById(id), body = document.body;
const lens = makeLens($('lens'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mode = 'film', at = 0, busy = false, home = null;

/* ---------- flying shots ---------- */
const clips = {};
function clip(name) {
  if (clips[name]) return clips[name];
  const v = document.createElement('video');
  v.muted = v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
  const c = (clips[name] = { v, ready: false });
  c.job = fetch(`video/${name}.mp4`).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => new Promise((ok) => {
    v.oncanplaythrough = () => { c.ready = true; ok(true); }; v.onerror = () => ok(false); v.src = URL.createObjectURL(b); v.load();
  })).catch(() => { delete clips[name]; return false; });
  $('clips').append(v); return c;
}
lens.marks.push((r) => { for (const n in clips) Object.assign(clips[n].v.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); });

let hurry = null;
// Fly to a still. Falls back to a push through the picture if the clip cannot play.
async function fly(name, still) {
  const soft = () => lens.show(still, { time: 1.6 });
  if (isCalm()) return soft();
  const c = clip(name), ok = c.ready || (await Promise.race([c.job, wait(3500)]));
  if (!ok) return soft();
  const { v } = c; v.style.transition = 'none'; v.currentTime = 0;
  const swap = lens.load(still);
  try { await v.play(); } catch { return soft(); }
  v.style.opacity = 1;
  await new Promise((r) => { hurry = () => { v.playbackRate = 3; }; v.onended = r; setTimeout(r, 9000); });
  hurry = null; v.playbackRate = 1; await swap; await lens.show(still, { cut: true }); await wait(40);
  v.style.transition = 'opacity .7s'; v.style.opacity = 0;
}

/* ---------- film ---------- */
$('chapters').innerHTML = CHAPTERS.map((c, i) => `<button type="button" data-i="${i}">${c.name}</button>`).join('');
const cap = $('caption');
function paintChapter() {
  const c = CHAPTERS[at], n = CHAPTERS[at + 1];
  body.dataset.at = c.id; $('cap-title').textContent = c.title; $('cap-text').textContent = c.text;
  $('cap-acts').hidden = !!n; $('next').disabled = !n; $('next-name').textContent = n ? n.name : '';
  [...$('chapters').children].forEach((b, i) => { b.style.setProperty('--p', i <= at ? '100%' : '0%'); if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
}
async function go(i) {
  if (busy) { hurry?.(); return; }
  if (i === at || i < 0 || i >= CHAPTERS.length) return;
  busy = true; $('next').setAttribute('aria-busy', 'true'); cap.classList.add('out'); lens.aim(0.5);
  const c = CHAPTERS[i], step = i === at + 1;
  if (step) await fly(c.clip, c.id); else await lens.show(c.id, { time: 1.4 });
  at = i; paintChapter(); cap.classList.remove('out'); $('next').removeAttribute('aria-busy');
  const n = CHAPTERS[at + 1]; if (n) { clip(n.clip); lens.load(n.id); } else { clip('enter'); lens.load('hall-dark'); }
  await wait(350); busy = false;
}
$('chapters').onclick = (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
$('next').onclick = () => go(at + 1);

/* one move per wheel gesture or swipe */
let spin = 0, quiet;
addEventListener('wheel', (e) => {
  if (mode !== 'film' || $('visit').open) return;
  clearTimeout(quiet); quiet = setTimeout(() => (spin = 0), 160);
  if (busy || spin === null) { spin = null; return; }
  spin += e.deltaY; if (Math.abs(spin) > 50) { go(at + Math.sign(spin)); spin = null; }
}, { passive: true });
let drag = null;
$('stage').addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, l: e.clientX }; $('stage').setPointerCapture(e.pointerId); });
$('stage').addEventListener('pointermove', (e) => { if (drag) { lens.pan(e.clientX - drag.l); drag.l = e.clientX; } });
$('stage').addEventListener('pointerup', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = null;
  if (mode === 'film' && e.pointerType !== 'mouse' && Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.3) go(at + (dy < 0 ? 1 : -1));
});
$('stage').addEventListener('pointercancel', () => (drag = null));
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') lens.look((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2); });
addEventListener('keydown', (e) => {
  if ($('visit').open || /INPUT|SELECT/.test(e.target.tagName)) return;
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (mode === 'film' && (d || (e.key === ' ' && e.target === body))) { e.preventDefault(); go(at + (d || 1)); }
  if (mode === 'tour' && d) { e.preventDefault(); const i = ROOMS.findIndex((r) => r.id === room); visitRoom(ROOMS[(i + d + ROOMS.length) % ROOMS.length].id); }
  if (mode === 'homes' && e.key === 'Escape') pick(null);
});

/* ---------- modes ---------- */
function setMode(m) {
  mode = m; body.dataset.mode = m;
  for (const s of ['film', 'tour', 'homes']) $(s).hidden = s !== m;
  for (const [id, x] of [['to-homes', 'homes'], ['to-tour', 'tour']]) if (x === m) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current');
  const want = '#' + m; if (location.hash !== want && !(m === 'film' && !location.hash)) history.replaceState(null, '', want);
}
async function toFilm(i = 0) {
  if (busy) return; busy = true;
  at = i; paintChapter(); setMode('film'); cap.classList.remove('out'); lens.aim(0.5); clip(CHAPTERS[1].clip);
  await lens.show(CHAPTERS[i].id, { time: 1.2 }); busy = false;
}
$('to-film').onclick = (e) => { e.preventDefault(); toFilm(); };
$('to-homes').onclick = (e) => { e.preventDefault(); toHomes(); };
$('to-tour').onclick = (e) => { e.preventDefault(); if (mode !== 'tour') enterVilla(null); };
$('choose').onclick = () => toHomes();
$('enter').onclick = () => enterVilla(null);

/* ---------- villa tour ---------- */
let room = 'hall', mood = 'dark';
$('rooms').innerHTML = ROOMS.map((r) => `<button type="button" data-room="${r.id}">${r.name}</button>`).join('');
$('plan').innerHTML = '<rect class="pool" x="14" y="2" width="44" height="13" rx="2"/><path d="M4 20H96V98H4Z"/><path d="M66 20V44M4 58H38V98M66 98V58H96" fill="none"/><circle id="me" r="5.5" cx="54" cy="78"/><text id="floor" x="50" y="112" hidden></text>';
const spots = $('spots');
let live = [];
function paintRoom() {
  const r = ROOMS.find((x) => x.id === room);
  $('room-name').textContent = r.name; $('room-home').textContent = `Lake villa${home ? ' ' + home.n : ''}, ${r.up ? 'upper' : 'ground'} floor`;
  for (const b of $('rooms').children) b.setAttribute('aria-pressed', b.dataset.room === room);
  for (const b of $('mood').children) b.setAttribute('aria-pressed', b.dataset.mood === mood);
  $('me').setAttribute('cx', r.dot[0]); $('me').setAttribute('cy', r.dot[1]);
  $('me').style.cx = r.dot[0] + 'px'; $('me').style.cy = r.dot[1] + 'px';
  spots.innerHTML = r.go.map(([to]) => `<button type="button" data-room="${to}"><i></i><span>${ROOMS.find((x) => x.id === to).name}</span></button>`).join('');
  live = r.go.map(([, x, y], i) => ({ el: spots.children[i], x: x / 100, y: y / 100 }));
}
lens.marks.push((r) => {
  if (mode !== 'tour') return;
  for (const s of live) {
    const raw = r.x + s.x * r.w, x = Math.min(innerWidth - 26, Math.max(26, raw)), y = Math.min(Math.max(r.y + s.y * r.h, 90), innerHeight - 210), left = x > innerWidth - 170;
    s.el.classList.toggle('left', left);
    s.el.style.transform = `translate(${x}px,${y - 22}px)${left ? ' translateX(-100%)' : ''}`;
  }
});
const FOCUS = { hall: 0.5, living: 0.42, kitchen: 0.52, bedroom: 0.38, terrace: 0.45 };
async function visitRoom(id) {
  if (busy || id === room) return; busy = true; spots.style.opacity = 0;
  const from = live.find((s) => s.el.dataset.room === id); if (from) lens.aim(from.x);
  await lens.show(`${id}-${mood}`, { time: 1.7 });
  room = id; lens.aim(FOCUS[id]); paintRoom(); spots.style.opacity = 1; busy = false; warm();
}
const warm = () => ROOMS.find((r) => r.id === room).go.forEach(([to]) => lens.load(`${to}-${mood}`));
$('rooms').onclick = spots.onclick = (e) => { const b = e.target.closest('button'); if (b) visitRoom(b.dataset.room); };
$('mood').onclick = async (e) => {
  const m = e.target.closest('button')?.dataset.mood; if (!m || m === mood || busy) return;
  busy = true; mood = m; paintRoom(); await lens.show(`${room}-${mood}`, { time: 1.6, side: true }); busy = false; warm();
};
async function enterVilla(h) {
  if (busy) return; busy = true; home = h; room = 'hall'; mood = 'dark'; cap.classList.add('out'); lens.aim(0.5);
  $('homes').hidden = true; $('film').hidden = true; $('tour').hidden = true; body.dataset.at = 'home'; body.dataset.mode = 'enter';
  clip('enter');
  if (!(mode === 'film' && at === CHAPTERS.length - 1)) await lens.show('home', { time: 1.2 });
  mode = 'enter'; await fly('enter', 'hall-dark');
  paintRoom(); setMode('tour'); spots.style.opacity = 1; busy = false; warm(); lens.load('hall-light');
}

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
function toHomes() {
  if (busy) return; setMode('homes');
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
  if (h.type === 'villa') { clip('enter'); lens.load('home'); }
}
card.onclick = (e) => { if (e.target.closest('.x')) { pick(null); place(true); } const d = e.target.closest('[data-do]')?.dataset.do; if (d === 'in') enterVilla(sel); if (d === 'visit') openVisit(sel); };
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
addEventListener('resize', () => { if (mode === 'homes') place(false); });

/* ---------- visit ---------- */
const dlg = $('visit'), form = $('visit-form');
$('v-home').innerHTML = '<option value="Any home">Not sure yet</option>' + HOMES.filter((h) => h.status === 'open').map((h) => `<option>${TYPES[h.type].name} ${h.n}</option>`).join('');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
function openVisit(h) {
  form.hidden = false; $('visit-done').hidden = true; $('visit-error').textContent = ''; $('v-day').min = today();
  if (h) { $('v-home').value = `${TYPES[h.type].name} ${h.n}`; if (h.status !== 'open') $('v-home').value = 'Any home'; }
  dlg.showModal();
}
$('to-visit').onclick = () => openVisit(mode === 'homes' ? sel : home);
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
paintChapter(); paintFilter();
lens.show('arrive', { cut: true }).then(() => { clip('lake'); lens.load('lake'); });
const route = () => { const h = location.hash.slice(1); if (h === mode) return; if (h === 'homes') toHomes(); else if (h === 'tour') enterVilla(null); else if (h === 'film') toFilm(); };
addEventListener('hashchange', route); route();
