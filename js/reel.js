// The picture. One canvas shows a single unbroken camera move: scroll position picks the
// frame, and at every stop the frame resolves into a sharper still that has real depth.
import { makeFrames, GROUP } from './frames.js';

const FS = `precision highp float;
varying vec2 p;
uniform sampler2D f0,f1,sa,sb,da,db,dy;
uniform vec2 vis,sway; uniform float crop0,crop1,fmix,film,cross,rest,near,day,dayRest;
vec3 still(sampler2D im,sampler2D dp,float push){
  vec2 uv=.5+(p-.5)*vis,q=uv;
  for(int i=0;i<3;i++){float d=texture2D(dp,q).r;q=.5+(uv-.5)/(1.+push*(.35+d))+sway*(d*1.5+.1);}
  return texture2D(im,clamp(q,.001,.999)).rgb;}
vec3 frame(sampler2D im,float crop){
  vec2 uv=.5+(p-.5)*vis+sway*.6;uv.x=.5+(uv.x-.5)/crop;return texture2D(im,clamp(uv,.002,.998)).rgb;}
void main(){
  vec3 col=vec3(0.);
  if(rest<1.){
    if(film>0.)col=mix(frame(f0,crop0),frame(f1,crop1),fmix);
    if(film<1.){float k=smoothstep(.35,.75,cross);vec3 S=vec3(0.);
      if(k<1.)S+=still(sa,da,cross*.5)*(1.-k); if(k>0.)S+=still(sb,db,(cross-1.)*.12)*k;
      col=mix(S,col,film);}
  }
  if(rest>0.){vec3 N=near<.5?still(sa,da,0.):still(sb,db,0.);col=mix(col,N,rest);}
  if(day>0.){vec3 D=near<.5?still(dy,da,0.):still(dy,db,0.);
    float e=smoothstep(-.14,.14,day*1.3-.15-p.x);col=mix(col,D,e*dayRest);}
  gl_FragColor=vec4(col,1.);}`;
const VS = 'attribute vec2 v;varying vec2 p;void main(){p=vec2(v.x*.5+.5,.5-v.y*.5);gl_Position=vec4(v,0.,1.);}';
const MARGIN = 1.05, FPS = 48;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function makeReel(canvas, box) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return null;
  const tall = () => innerWidth / innerHeight < 0.72;
  const px = Math.max(innerWidth, innerHeight * 1.78) * Math.min(devicePixelRatio || 1, 2);
  const size = px < 1500 ? '-s' : '', cut = tall() ? '-p' : '', CROP = cut ? 0.4225 : 1;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const SAMPLERS = ['f0', 'f1', 'sa', 'sb', 'da', 'db', 'dy'], U = {};
  for (const n of [...SAMPLERS, 'vis', 'sway', 'crop0', 'crop1', 'fmix', 'film', 'cross', 'rest', 'near', 'day', 'dayRest']) U[n] = gl.getUniformLocation(pr, n);
  SAMPLERS.forEach((n, i) => gl.uniform1i(U[n], i));
  const texture = (src) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); return t;
  };
  const dot = document.createElement('canvas'); dot.width = dot.height = 2; const blank = texture(dot);

  /* stills with their depth maps */
  const image = async (src) => {
    const r = await fetch(src); if (!r.ok) throw 0; const b = await r.blob();
    try { return await createImageBitmap(b); } catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; }
  };
  const line = []; const turn = () => new Promise((ok) => line.push(ok)); // one upload per frame
  const stills = {};
  function still(name) {
    if (!stills[name]) {
      const s = (stills[name] = { tex: null, dep: blank });
      s.job = Promise.all([image(`img/${name}${size}.webp`), image(`img/d-${name.replace(/-(light|dark)$/, '')}.jpg`).catch(() => null)])
        .then(async ([i, d]) => { await turn(); s.tex = texture(i); i.close?.(); if (d) { s.dep = texture(d); d.close?.(); } return true; }).catch(() => { delete stills[name]; return false; });
    }
    return stills[name];
  }

  const store = makeFrames(gl, () => texture(dot), () => { for (const n in clips) if (!clips[n].v) delete clips[n]; }); let frames = null; store.then((f) => (frames = f));

  /* shots: whole file in memory, so any frame can be reached at once */
  const clips = {}, blobs = {};
  function clip(name, onProgress) {
    if (clips[name]) return clips[name];
    const c = (clips[name] = { name, v: null, ready: false, fresh: false });
    c.job = (async () => {
      if (!blobs[name]) {
      const r = await fetch(`video/${name}${cut}.mp4`); if (!r.ok) throw 0;
      const total = +r.headers.get('content-length') || 0, parts = [], rd = r.body.getReader(); let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) onProgress?.(got / total); }
      blobs[name] = new Blob(parts, { type: 'video/mp4' }); }
      await store;
      if (frames?.ok && await frames.add(name, await blobs[name].arrayBuffer())) { c.ready = true; return true; }
      const v = (c.v = document.createElement('video')); v.muted = v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); box.append(v); v.addEventListener('seeked', () => (c.fresh = true));
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; v.src = URL.createObjectURL(blobs[name]); v.load(); });
      await v.play().then(() => v.pause()).catch(() => {});
      c.ready = true; return true;
    })().catch(() => { c.v?.remove(); setTimeout(() => delete clips[name], 4000); return false; });
    return c;
  }
  // some phones only decode after a touch
  addEventListener('pointerdown', () => { for (const n in clips) if (clips[n].ready && clips[n].v?.paused) clips[n].v.play().then(() => clips[n].v.pause()).catch(() => {}); }, { once: true });

  /* two frame textures, blended so slow scrolling still looks fluid */
  const F = [texture(dot), texture(dot)]; let cur = 0, mixAt = 0, gap = 40, have = null;
  function take(c, now) {
    cur ^= 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F[cur]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c.v);
    gap = clamp(now - mixAt, 16, 60); mixAt = now; have = c.name;
  }

  let W = 1, H = 1, most = Math.max(innerWidth, 2048), slow = 0, trial = null, beat = 16;
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; const d = Math.min(devicePixelRatio || 1, 2, most / W);
    canvas.width = W * d; canvas.height = H * d; gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', resize); resize();
  let hold = null, late = 0, misses = 0, total = 0;
  let film = 0, sx = 0, sy = 0, gx = 0, gy = 0, dayName = null, day = 0, dayTo = 0;

  return {
    still, clip, clips,
    // frees the decoder, keeps the file
    drop(name) { const c = clips[name]; if (!c?.ready || !c.v) return; delete clips[name]; if (have === name) have = null; URL.revokeObjectURL(c.v.src); c.v.removeAttribute('src'); c.v.load(); c.v.remove(); },
    look(x, y) { gx = x; gy = y; },
    async setDay(name) { if (name) { await still(name).job; dayName = name; dayTo = 1; } else dayTo = 0; },
    // 1: the pictures ahead are ready, the camera may run; towards 0: it has to wait for them
    room(name, u, way) { return frames?.ok && frames.has(name) && !calm.matches ? clamp(frames.lead(name, clamp(u) * (frames.count(name) - 1), way) / 20 - 0.1) : 1; },
    stats: () => ({ blended: misses, late, step: frames?.step, total, size: canvas.width }),
    get day() { return dayTo > 0; },
    // a, b: stop stills. c: the shot between them. u: 0 to 1 along it.
    // way: where the camera is going, next: the shot after this one
    draw(now, dt, a, b, c, u, way, next) {
      line.shift()?.();
      // a machine that cannot keep up gets a slightly smaller picture instead of a stutter
      if (dt < 0.2 && trial !== 'done') {
        beat += (dt * 1000 - beat) * 0.05;
        if (trial) { if (++trial.n > 50) { if (beat > trial.was * 0.9) { most = trial.most; trial = 'done'; resize(); } else trial = null; slow = 0; } } // no faster: put the quality back
        else if (beat > 24) { if (++slow > 40 && canvas.width > 1100) { trial = { n: 0, was: beat, most }; most = Math.round(canvas.width * 0.8); resize(); } } else slow = 0;
      }
      const A = still(a), B = still(b); if (!A.tex && !B.tex) return false;
      let ok = false, pair = null;
      if (c && !calm.matches) {
        const k = clips[c];
        if (frames?.ok && frames.has(c)) {
          const f = clamp(u) * (frames.count(c) - 1); const last = (n) => (frames.count(n) - 1) / GROUP | 0, g = f / GROUP | 0, list = [];
          for (let k = 0; k < 4; k++) { const j = g + k * way; if (j >= 0 && j <= last(c)) list.push([c, j]); else if (next && frames.has(next)) { list.push([next, way > 0 ? k - (last(c) - g) - 1 : last(next) - (k - g - 1)]); } }
          frames.want(list);
          pair = frames.get(c, f); const off = pair ? pair[3] : 99; if (pair) hold = pair; else if (hold) pair = hold; ok = !!pair; if (u > 0.03 && u < 0.97) { total++; if (off > 1) misses++; if (off > 8) late++; }
        } else if (k?.ready && k.v) {
          const v = k.v, end = v.duration - 1.5 / FPS, want = clamp(u) * end;
          if (k.fresh) { k.fresh = false; take(k, now); }
          if (!v.seeking && Math.abs(want - v.currentTime) > 0.4 / FPS) v.currentTime = want;
          else if (have !== c && !v.seeking) take(k, now);
          ok = have === c;
        }
      }
      film += ((ok ? 1 : 0) - film) * (1 - Math.exp(-dt * 9)); if (ok && film > 0.98) film = 1; if (!ok && film < 0.01) film = 0;
      if (!calm.matches) { const e = 1 - Math.exp(-dt * 2.6); sx += (gx - sx) * e; sy += (gy - sy) * e; }
      const idle = calm.matches ? 0 : Math.sin(now / 5200) * 0.0022;
      const edge = Math.min(u, 1 - u), rest = 1 - smooth(0.004, 0.03, edge), near = u < 0.5 ? 0 : 1;
      day = clamp(day + Math.sign(dayTo - day) * dt / 1.5 , 0, 1); if (Math.abs(dayTo - day) < 0.01) day = dayTo; if (calm.matches) day = dayTo;
      const w = Math.max(W, (H * 16) / 9) * MARGIN, h = (w * 9) / 16, D = dayName && stills[dayName]?.tex;
      [pair ? pair[0] : F[cur ^ 1], pair ? pair[1] : F[cur], A.tex || B.tex, B.tex || A.tex, A.dep, B.dep, D || blank].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform2f(U.vis, W / w, H / h); gl.uniform2f(U.sway, sx * 0.011 + idle, sy * 0.007);
      gl.uniform1f(U.crop0, CROP); gl.uniform1f(U.crop1, CROP); gl.uniform1f(U.fmix, pair ? pair[2] : clamp((now - mixAt) / gap)); gl.uniform1f(U.film, film);
      gl.uniform1f(U.cross, u); gl.uniform1f(U.rest, (near ? B : A).tex ? rest : 0); gl.uniform1f(U.near, near); gl.uniform1f(U.day, D ? day : 0); gl.uniform1f(U.dayRest, 1 - smooth(0.02, 0.12, edge));
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
  };
}
