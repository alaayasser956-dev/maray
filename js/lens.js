// Draws a still with real depth: near things move more than far things, and moving
// to the next still pushes the camera forward. Depth maps come from the 3D blueprint.
const FS = `precision highp float;
varying vec2 p; uniform sampler2D a,b,da,db; uniform vec2 vis,ca,cb,sway; uniform float t,wipe;
vec3 look(sampler2D im,sampler2D dp,vec2 c,float push){
  vec2 uv=c+(p-.5)*vis; vec2 q=uv;
  for(int i=0;i<3;i++){float d=texture2D(dp,q).r; q=c+(uv-c)/(1.+push*(.35+d))+sway*(d-.3);}
  return texture2D(im,clamp(q,.001,.999)).rgb;}
void main(){
  float m=smoothstep(0.,1.,t);
  vec3 col;
  if(wipe>.5){float e=smoothstep(-.12,.12,m*1.3-.15-p.x);col=mix(look(a,da,ca,0.),look(b,db,cb,0.),e);}
  else{vec3 A=look(a,da,ca,m*.55),B=look(b,db,cb,(m-1.)*.1);col=mix(A,B,smoothstep(.3,.85,t));}
  gl_FragColor=vec4(col,1.);}`;
const VS = 'attribute vec2 v;varying vec2 p;void main(){p=vec2(v.x*.5+.5,.5-v.y*.5);gl_Position=vec4(v,0.,1.);}';
const MARGIN = 1.05;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const isCalm = () => calm.matches;

export function makeLens(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }) || null;
  const small = Math.max(innerWidth, innerHeight * 1.78) * Math.min(devicePixelRatio, 2) < 1500;
  const url = (n) => `img/${n}${small ? '-s' : ''}.webp`, cache = new Map();
  const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  let U, blank;
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'v'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'v'), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['a', 'b', 'da', 'db', 'vis', 'ca', 'cb', 'sway', 't', 'wipe'].map((n) => [n, gl.getUniformLocation(pr, n)]));
    ['a', 'b', 'da', 'db'].forEach((n, i) => gl.uniform1i(U[n], i));
  }
  const upload = (img) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  if (gl) { const c = document.createElement('canvas'); c.width = c.height = 2; blank = upload(c); }
  // name: still, depth: depth map shared by its day and evening versions
  function load(name) {
    if (!cache.has(name)) {
      const depth = name.replace(/-(light|dark)$/, '');
      const job = Promise.all([image(url(name)), gl ? image(`img/d-${depth}.jpg`).catch(() => null) : null])
        .then(([i, d]) => (gl ? { tex: upload(i), dep: d ? upload(d) : blank } : { src: url(name) }));
      job.catch(() => cache.delete(name)); cache.set(name, job);
    }
    return cache.get(name);
  }

  let cur = null, nxt = null, k = 1, dur = 1, wipe = 0, done = null;
  let cx = 0.5, tx = 0.5, sx = 0, sy = 0, gx = 0, gy = 0, W = 1, H = 1, last = 0;
  const poster = document.getElementById('poster'), marks = [];
  function resize() {
    W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * d; canvas.height = H * d; gl?.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', resize); resize();
  // size of the whole picture in css pixels, and the share of it that is visible
  const full = () => { const w = Math.max(W, (H * 16) / 9) * MARGIN; return [w, (w * 9) / 16]; };
  const limit = (x) => { const v = W / full()[0] / 2; return Math.min(1 - v, Math.max(v, x)); };
  const rect = () => { const [w, h] = full(); return { w, h, x: W / 2 - cx * w, y: H / 2 - 0.5 * h }; };

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!calm.matches) { sx += (gx - sx) * Math.min(1, dt * 3); sy += (gy - sy) * Math.min(1, dt * 3); }
    cx += (limit(tx) - cx) * Math.min(1, dt * 7);
    if (nxt) { k = Math.min(1, k + dt / dur); }
    if (gl && cur) {
      const [w, h] = full(), B = nxt || cur;
      [cur.tex, B.tex, cur.dep, B.dep].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      const idle = calm.matches ? 0 : Math.sin(now / 5200) * 0.004;
      gl.uniform2f(U.vis, W / w, H / h); gl.uniform2f(U.ca, cx, 0.5); gl.uniform2f(U.cb, cx, 0.5);
      gl.uniform2f(U.sway, sx * 0.016 + idle, sy * 0.009); gl.uniform1f(U.t, nxt ? k : 0); gl.uniform1f(U.wipe, wipe);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = 1;
    }
    if (nxt && k >= 1) { cur = nxt; nxt = null; const f = done; done = null; f?.(); }
    const r = rect(); for (const f of marks) f(r);
    requestAnimationFrame(tick);
  }
  canvas.style.opacity = 0; requestAnimationFrame(tick);

  let turn = 0;
  return {
    load, rect, marks, canPan: () => full()[0] - W > 60,
    look(x, y) { gx = x; gy = y; },
    pan(dx) { tx = limit(tx - dx / full()[0]); },
    aim(x) { tx = limit(x); },
    // cut: show at once. otherwise move to it, resolving when it has arrived
    async show(name, { cut = false, time = 1.5, side = false } = {}) {
      const id = ++turn, s = await load(name); if (id !== turn) return false;
      if (!gl) { poster.removeAttribute('srcset'); poster.src = s.src; return true; }
      if (nxt) { cur = nxt; nxt = null; const f = done; done = null; f?.(); }
      if (cut || !cur) { cur = s; return true; }
      nxt = s; k = 0; dur = calm.matches ? 0.3 : time; wipe = side && !calm.matches ? 1 : 0;
      return new Promise((ok) => (done = () => ok(id === turn)));
    },
  };
}
