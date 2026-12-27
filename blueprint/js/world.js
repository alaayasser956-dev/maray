// The compound: lake, course, roads, trees, 42 homes, sky and light.
import * as THREE from 'three';
import { Water } from '../vendor/jsm/Water.js';
import { mergeGeometries } from '../vendor/jsm/BufferGeometryUtils.js';
import { Kit, rng } from './kit.js';
import { villaShell, twin, town, clubhouse } from './homes.js';
import { TYPES } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SPAN = 1000; // ground size in metres
export const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches;

/* ---------- lake outline: everything else is placed from it ---------- */
const N = 480, shore = [];
for (let i = 0; i < N; i++) {
  const a = (i / N) * Math.PI * 2, r = 1 + 0.1 * Math.sin(2 * a + 0.6) + 0.06 * Math.sin(3 * a + 1.2);
  shore.push({ x: Math.cos(a) * 132 * r, z: Math.sin(a) * 86 * r });
}
shore.forEach((p, i) => {
  const q = shore[(i + 1) % N], o = shore[(i + N - 1) % N], tx = q.x - o.x, tz = q.z - o.z, l = Math.hypot(tx, tz);
  p.nx = tz / l; p.nz = -tx / l;
});
export function along(u, d) {
  const f = (((u % 1) + 1) % 1) * N, i = Math.floor(f), t = f - i, a = shore[i % N], b = shore[(i + 1) % N];
  const nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, l = Math.hypot(nx, nz);
  return { x: a.x + (b.x - a.x) * t + (nx / l) * d, z: a.z + (b.z - a.z) * t + (nz / l) * d, nx: nx / l, nz: nz / l };
}
const ring = (d, u1 = 0, u2 = 1, wob = 0) => {
  const out = [], n = Math.ceil((u2 - u1) * 240);
  for (let i = 0; i <= n; i++) { const u = u1 + ((u2 - u1) * i) / n; out.push(along(u, d + Math.sin(u * 40) * wob)); }
  return out;
};
export const ISLAND = { x: 52, z: 12, r: 17 };
const CLUB_U = 0.25;

/* ---------- homes ---------- */
function layout() {
  const homes = [];
  const put = (type, p, face) => homes.push({ type, x: p.x, z: p.z, rot: Math.atan2(p.nx * face, p.nz * face) });
  for (let i = 0; i < 14; i++) { // lakeside villas, leaving the clubhouse front and a park open
    const u = CLUB_U + 0.095 + (i * 0.81) / 13;
    put('villa', along(u, 27), 1);
  }
  const outer = [['town', 4], ['twin', 2], ['twin', 2], ['town', 4], ['twin', 2], ['twin', 2], ['town', 4], ['twin', 2], ['twin', 2], ['town', 4]];
  outer.forEach(([type, n], r) => {
    const c = along(CLUB_U + 0.075 + (r * 0.85) / 9, 73), w = TYPES[type].size[0] + (type === 'twin' ? 0.3 : 0);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * w;
      put(type, { x: c.x + c.nz * o, z: c.z - c.nx * o, nx: c.nx, nz: c.nz }, -1);
    }
  });
  return homes.map((h, i) => ({ ...h, n: i + 1 }));
}
export const homes = layout();
export const SHOW = homes[9]; // the villa whose interior is modelled

/* ---------- painted ground ---------- */
function groundTexture() {
  const S = small ? 2048 : 4096, c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(7), k = S / SPAN;
  c.width = c.height = S;
  g.scale(k, k); g.translate(SPAN / 2, SPAN / 2);
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#5b7a3a'; g.fillRect(-500, -500, SPAN, SPAN);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `hsla(${84 + r() * 16},${30 + r() * 14}%,${24 + r() * 16}%,.12)`;
    g.beginPath(); g.arc(r() * SPAN - 500, r() * SPAN - 500, 4 + r() * 22, 0, 7); g.fill();
  }
  const line = (pts, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); pts.forEach((p) => g.lineTo(p.x, p.z)); g.stroke(); };
  const blob = (x, z, R, style, seed = 1) => {
    g.fillStyle = style; g.beginPath();
    for (let a = 0; a < 6.3; a += 0.12) { const q = R * (1 + 0.16 * Math.sin(2 * a + seed) + 0.1 * Math.sin(3 * a + seed * 2)); g.lineTo(x + Math.cos(a) * q, z + Math.sin(a) * q * 0.8); }
    g.fill();
  };
  const stripe = (a, b, w, ang) => {
    const p = document.createElement('canvas'); p.width = p.height = 64;
    const q = p.getContext('2d'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); q.fillStyle = b; q.fillRect(0, 0, 32, 64);
    const pat = g.createPattern(p, 'repeat');
    pat.setTransform(new DOMMatrix().rotate(ang).scale(w / 32)); return pat;
  };
  // gardens between lake and road
  line(ring(22), 46, stripe('#6f9447', '#698d43', 3, 20));
  line(ring(84), 26, '#668b40');
  // fairways, greens and bunkers
  const holes = [[0.33, 0.45], [0.47, 0.58], [0.6, 0.72], [0.74, 0.86], [0.88, 0.99], [1.01, 1.12]];
  const flags = [];
  holes.forEach(([a, b], i) => {
    const p = ring(140, a, b, 9);
    line(p, 50, '#64883f');
    line(p, 37, stripe('#86ad55', '#7aa14b', 6, i * 34 + 15));
    const e = p[p.length - 1], s = p[0];
    blob(e.x, e.z, 19, '#7da650', i); blob(e.x, e.z, 13, '#9cc46a', i);
    blob(s.x, s.z, 5, '#96be63', i + 3);
    flags.push({ x: e.x + 2, z: e.z - 1 });
    for (const [u, d, R] of [[0.35, 23, 7], [0.62, -23, 8], [0.93, 21, 6], [0.95, -20, 7]]) {
      const w = along(a + (b - a) * u, 140 + d); blob(w.x, w.z, R + 0.8, '#5d8039', i + u * 9); blob(w.x, w.z, R, '#eadfc3', i + u * 9);
    }
  });
  // cart path, roads, promenade
  line(ring(103), 2.6, '#d3ccbb');
  const gate = [along(CLUB_U, 48), along(CLUB_U, 330)];
  line(ring(50), 12.5, '#cfc9bd'); line(gate, 15, '#cfc9bd');
  line(ring(50), 7.5, '#77787a'); line(gate, 9, '#77787a');
  line(gate, 0.5, '#e8e4da');
  line(ring(4.5), 4.4, '#dcd3c0');
  // clubhouse forecourt
  const f = along(CLUB_U, 27); g.save(); g.translate(f.x, f.z); g.rotate(-Math.atan2(f.nx, f.nz)); g.fillStyle = '#d6cdbb'; g.fillRect(-32, -24, 64, 44); g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false;
  return { t, flags };
}

/* ---------- planting ---------- */
const paint = (g, bottom, top) => {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), b = new THREE.Color(bottom), t = new THREE.Color(top), c = new THREE.Color();
  g.computeBoundingBox(); const { min, max } = g.boundingBox;
  for (let i = 0; i < p.count; i++) { c.lerpColors(b, t, (p.getY(i) - min.y) / (max.y - min.y)).toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
};
function treeGeo(seed) {
  const r = rng(seed), parts = [paint(new THREE.CylinderGeometry(0.12, 0.22, 3, 6).translate(0, 1.5, 0), '#5a4a38', '#6d5b45')];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.IcosahedronGeometry(1.35 + r() * 0.7, 1), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const v = V(p.getX(j), p.getY(j), p.getZ(j)), q = 1 + 0.12 * Math.sin(v.x * 5 + i) * Math.sin(v.y * 6) + 0.08 * Math.sin(v.z * 9 + v.x * 4);
      p.setXYZ(j, v.x * q, v.y * q * 0.85, v.z * q);
    }
    const nm = g.attributes.normal; // round shading from the centre keeps low-poly crowns soft
    for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)).normalize(); nm.setXYZ(j, v.x, v.y, v.z); }
    const a = i * 1.1; parts.push(paint(g.translate(Math.cos(a) * 1.25 * (i ? 1 : 0), 3.6 + r() * 1.9, Math.sin(a) * 1.25 * (i ? 1 : 0)), '#2f4a22', '#7c9c4a'));
  }
  return mergeGeometries(parts);
}
function palmGeo() {
  const parts = [paint(new THREE.CylinderGeometry(0.16, 0.27, 8, 7).translate(0, 4, 0), '#7d6a52', '#a08b6c')];
  for (let i = 0; i < 16; i++) {
    const L = 3.3, g = new THREE.PlaneGeometry(0.95, L, 2, 7), p = g.attributes.position, up = i % 2 ? 0.95 : 0.35;
    for (let j = 0; j < p.count; j++) {
      const t = (p.getY(j) + L / 2) / L, w = p.getX(j) * (0.25 + Math.sin(Math.min(1, t * 1.05) * Math.PI) * 0.95);
      p.setXYZ(j, w, 8 + up * t * 1.7 - t * t * (2.1 + (i % 3) * 0.3) - Math.abs(w) * 0.5, t * L);
    }
    g.computeVertexNormals(); parts.push(paint(g.rotateY((i / 16) * Math.PI * 2 + (i % 2) * 0.2), '#4d6a2c', '#7f9c48'));
  }
  return mergeGeometries(parts);
}
function scatter(geo, mat, spots) {
  const m = new THREE.InstancedMesh(geo, mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((s, i) => {
    o.position.set(s.x, s.y || 0, s.z); o.rotation.y = s.a; o.scale.setScalar(s.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.setHSL(0.27, 0.05, 0.78 + s.t * 0.22));
  });
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m;
}

/* ---------- sky ---------- */
const SKY = [ // day, golden hour, blue evening
  { top: '#3f86c9', low: '#d3e6ee', sun: '#fff3df', power: 3.6, el: 48, hemi: 1.05, gnd: '#7c8a5c', env: 0.75, win: 0.0, exp: 0.92, water: '#1f5f66' },
  { top: '#5b8fbf', low: '#ffdcae', sun: '#ffc98a', power: 3.9, el: 17, hemi: 0.85, gnd: '#8a7c54', env: 0.7, win: 0.35, exp: 0.98, water: '#24585c' },
  { top: '#16294d', low: '#e39a7d', sun: '#ff9f78', power: 0.75, el: 5, hemi: 0.75, gnd: '#39424e', env: 0.55, win: 2.4, exp: 1.12, water: '#12303f' },
];
const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const lerp = (a, b, t) => a + (b - a) * t;

export function buildWorld(renderer, loadTex) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#d3e6ee', 260, 1500);

  const tex = (n, s) => { const t = loadTex(n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / s, 1 / s); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const std = (color, roughness = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const maps = { oak: tex('oak', 2.2), trav: tex('travertine', 2.6), marble: tex('marble', 2.8), walnut: tex('walnut', 1.8) };
  const mats = {
    stone: std('#f1ece2', 0.85), trav: std('#efe6d6', 0.7, { map: maps.trav }), wood: std('#ffffff', 0.6, { map: maps.walnut }),
    dark: std('#2d302f', 0.45, { metalness: 0.5 }), hedge: std('#4c6a2f', 1),
    glassD: std('#5b7680', 0.06, { metalness: 0.75, emissive: '#ffbe76' }), glass: std('#5b7680', 0.06, { metalness: 0.75, emissive: '#ffbe76' }),
    glassR: new THREE.MeshStandardMaterial({ color: '#cfe3e3', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }),
    pool: std('#4fb6bd', 0.05, { metalness: 0.1, emissive: '#2aa3ad', emissiveIntensity: 0.12 }), flag: std('#ff5a47', 0.7, { side: THREE.DoubleSide }),
    white: std('#ffffff', 0.5), green: std('#8fb95f', 0.95), sand: std('#eadfc3', 1), lamp: std('#fff', 1, { emissive: '#ffcf94' }),
  };

  /* sky dome */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: V(0, 1, 0) }, dusk: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,low,sunC,sun;uniform float dusk;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(low,top,pow(smoothstep(0.,.62,y),.62));
      vec2 q=v.xz/(y+.16)*1.5;float cl=n(q*vec2(1.,2.4))*.55+n(q*vec2(2.3,5.))*.3+n(q*vec2(5.,10.))*.15;
      c=mix(c,mix(vec3(1.),sunC,.55)*mix(1.,.75,dusk),smoothstep(.52,.86,cl)*.5*smoothstep(.02,.22,y));
      float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,900.)*4.+pow(s,14.)*.22);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), skyMat); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
  const envScene = new THREE.Scene(), envDome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat);
  const envFloor = new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-Math.PI / 2).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: '#5d7440' }));
  envScene.add(envDome, envFloor);
  const pmrem = new THREE.PMREMGenerator(renderer); let envRT;

  const sun = new THREE.DirectionalLight(); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25;
  const hemi = new THREE.HemisphereLight();
  scene.add(sun, sun.target, hemi);

  /* ground with the lake cut out */
  const { t: gt, flags } = groundTexture();
  // drawn in (x, -z) and laid flat, which keeps the faces pointing up
  const sq = new THREE.Shape([[-500, -500], [500, -500], [500, 500], [-500, 500]].map(([x, y]) => new THREE.Vector2(x, y)));
  sq.holes.push(new THREE.Path(shore.map((p) => new THREE.Vector2(p.x, -p.z))));
  const gg = new THREE.ShapeGeometry(sq).rotateX(-Math.PI / 2), gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gg.attributes.uv.setXY(i, gp.getX(i) / SPAN + 0.5, gp.getZ(i) / SPAN + 0.5);
  const ground = new THREE.Mesh(gg, std('#ffffff', 1, { map: gt }));
  ground.receiveShadow = true; scene.add(ground);
  const far = new THREE.Mesh(new THREE.RingGeometry(480, 2400, 64).rotateX(-Math.PI / 2).translate(0, -0.6, 0), std('#64803f', 1)); scene.add(far);

  /* shore wall */
  const wall = new THREE.BufferGeometry(), wp = [], wi = [];
  shore.forEach((p, i) => { wp.push(p.x, 0.02, p.z, p.x, -2, p.z); const a = i * 2, b = ((i + 1) % N) * 2; wi.push(a, a + 1, b, b, a + 1, b + 1); });
  wall.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wall.setIndex(wi); wall.computeVertexNormals();
  scene.add(new THREE.Mesh(wall, std('#c9bfab', 0.9, { side: THREE.DoubleSide })));

  /* water with mirror reflections */
  const nc = document.createElement('canvas'); nc.width = nc.height = 256;
  const nx = nc.getContext('2d'), id = nx.createImageData(256, 256), R = rng(3), waves = Array.from({ length: 26 }, () => [Math.round(R() * 14 - 7), Math.round(R() * 14 - 7), R() * 6.28, 0.3 + R() * 0.7]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    let dx = 0, dy = 0;
    for (const [a, b, p, w] of waves) { const c = Math.cos(((a * x + b * y) / 256) * 6.2832 + p) * w; dx += c * a; dy += c * b; }
    const i = (y * 256 + x) * 4; id.data[i] = 128 + dx * 3; id.data[i + 1] = 128 + dy * 3; id.data[i + 2] = 255; id.data[i + 3] = 255;
  }
  nx.putImageData(id, 0, 0);
  const wn = new THREE.CanvasTexture(nc); wn.wrapS = wn.wrapT = THREE.RepeatWrapping;
  const wg = new THREE.ShapeGeometry(new THREE.Shape(shore.map((p) => new THREE.Vector2(p.x, -p.z))));
  const water = new Water(wg, { textureWidth: small ? 512 : 1024, textureHeight: small ? 512 : 1024, waterNormals: wn, sunColor: 0xffffff, waterColor: 0x1f5f66, distortionScale: 1.1, fog: true });
  water.rotation.x = -Math.PI / 2; water.position.y = -0.55; water.material.uniforms.size.value = 5; scene.add(water);

  /* island green, flags, bridge, boats */
  const k = new Kit(), I = ISLAND;
  const isle = (r, y1, y2, m, dx = 0, dz = 0, s = 0) => {
    const sh = new THREE.Shape(); for (let a = 0; a < 6.283; a += 0.1) { const q = r * (1 + 0.1 * Math.sin(2 * a + s) + 0.05 * Math.sin(3 * a)); sh.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.85); }
    k.add(m, new THREE.ExtrudeGeometry(sh, { depth: y2 - y1, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(I.x + dx, y1, I.z + dz));
  };
  isle(I.r, -2, 0.1, 'trav'); isle(I.r - 0.7, 0, 0.45, 'hedge2'); isle(I.r - 5, 0.4, 0.5, 'green', 1, -1); isle(3, 0.4, 0.5, 'sand', -9.5, 5, 2); isle(2.6, 0.4, 0.5, 'sand', 6, 9.5, 1);
  mats.hedge2 = std('#6f9447', 1);
  const pole = (x, y, z) => { k.cyl('white', x, y, y + 4.2, z, 0.05, 0.05, 6); k.add('flag', new THREE.PlaneGeometry(1.5, 0.95, 6, 1).translate(x + 0.78, y + 3.6, z)); };
  pole(I.x + 2, 0.5, I.z - 2); flags.forEach((f) => pole(f.x, 0, f.z));
  const e = along(0.03, -1), bx = I.x + I.r - 1.5, L = Math.hypot(e.x - bx, e.z - I.z), br = new Kit();
  br.box('wood', 0, L, 0.35, 0.5, -1.1, 1.1).box('white', 0, L, 1.35, 1.42, -1.1, -1.03).box('white', 0, L, 1.35, 1.42, 1.03, 1.1);
  for (let x = 0; x <= L; x += 2.4) br.box('white', x, x + 0.08, -2, 1.4, -1.1, -1.02).box('white', x, x + 0.08, -2, 1.4, 1.02, 1.1);
  const bg = br.group(mats); bg.position.set(bx, 0, I.z); bg.rotation.y = -Math.atan2(e.z - I.z, e.x - bx); scene.add(bg);
  scene.add(k.group(mats));

  /* clubhouse, gate */
  const cp = along(CLUB_U, 24), club = clubhouse().group(mats); club.position.set(cp.x, 0, cp.z); club.rotation.y = Math.atan2(cp.nx, cp.nz); scene.add(club);
  const gp2 = along(CLUB_U, 128), gk = new Kit().box('stone', -13, -6, 0, 5, -1, 1).box('stone', 6, 13, 0, 5, -1, 1).box('trav', -14, 14, 5, 5.8, -3, 3).box('wood', -13.8, 13.8, 4.9, 5, -2.8, 2.8);
  const gate = gk.group(mats); gate.position.set(gp2.x, 0, gp2.z); gate.rotation.y = Math.atan2(gp2.nx, gp2.nz); scene.add(gate);

  /* homes, instanced per material */
  const shells = { villa: villaShell(), twin: twin(), town: town() }, inst = {}, o = new THREE.Object3D();
  for (const type in shells) {
    const list = homes.filter((h) => h.type === type); inst[type] = [];
    for (const [m, geo] of shells[type].merged()) {
      const im = new THREE.InstancedMesh(geo, mats[m], list.length);
      list.forEach((h, i) => { h.i = i; o.position.set(h.x, type === 'villa' ? 0.6 : 0, h.z); o.rotation.set(0, h.rot, 0); o.scale.setScalar(1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (!i || !h.m) h.m = o.matrix.clone(); });
      im.castShadow = m !== 'glassR'; im.receiveShadow = true; im.frustumCulled = false; inst[type].push(im); scene.add(im);
    }
  }
  // the show villa gets its own shell, because its glass is clear and its rooms are furnished
  const showGroup = new THREE.Group(); showGroup.applyMatrix4(SHOW.m); scene.add(showGroup);
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.07, depthWrite: false, envMapIntensity: 0.8 });
  showGroup.add(villaShell().group({ ...mats, glass: clear, stone: std('#f4f0e8', 0.9) }));
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  inst.villa.forEach((im) => im.setMatrixAt(SHOW.i, zero));

  /* trees */
  const r = rng(21), T = [], P = [];
  const spot = (x, z, s) => ({ x, z, s, a: r() * 6.28, t: r() });
  // nothing tall between the show villa and the water
  const inv = SHOW.m.clone().invert(), blocks = (x, z) => { const q = V(x, 0, z).applyMatrix4(inv); return q.z < -7 && q.z > -45 && q.x > -10 && q.x < 12; };
  const free = (x, z, m) => !blocks(x, z) && homes.every((h) => Math.hypot(h.x - x, h.z - z) > m);
  for (let i = 0; i < 170; i++) { const u = i / 170; if (Math.abs(u - CLUB_U) > 0.012) { if (i % 2) P.push(spot(along(u, 56.8).x, along(u, 56.8).z, 0.95 + r() * 0.25)); else { const p = along(u, 43.2); P.push(spot(p.x, p.z, 0.9 + r() * 0.25)); } } }
  for (let i = 0; i < 26; i++) { const d = 60 + i * 9; for (const s of [-9, 9]) { const p = along(CLUB_U, d); P.push(spot(p.x + p.nz * s, p.z - p.nx * s, 1.15)); } }
  for (let i = 0; i < 46; i++) { const u = r(), p = along(u, 7 + r() * 4); if (free(p.x, p.z, 17)) P.push(spot(p.x, p.z, 0.8 + r() * 0.5)); }
  for (const s of [-24, -20, -15, 13, 19, 23]) { const p = along(CLUB_U, 5); P.push(spot(p.x + s * p.nz, p.z - s * p.nx, 1.1)); }
  const nT = small ? 800 : 1400;
  while (T.length < nT) {
    const u = r(), q = r(), d = q < 0.2 ? 8 + r() * 30 : q < 0.4 ? 86 + r() * 14 : q < 0.55 ? 113 + r() * 6 : q < 0.7 ? 164 + r() * 12 : 180 + r() * 190, p = along(u, d);
    if (d < 40 && !free(p.x, p.z, 16.5)) continue; if (d < 104 && !free(p.x, p.z, 16)) continue;
    if (d < 45 && Math.abs(u - CLUB_U) < 0.07) continue;
    const g0 = along(CLUB_U, d); if (Math.hypot(g0.x - p.x, g0.z - p.z) < 14) continue;
    T.push(spot(p.x, p.z, (d > 110 ? 1.15 : 0.75) + r() * 0.75));
  }
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const A = T.filter((_, i) => i % 3 === 0), B = T.filter((_, i) => i % 3 === 1), C = T.filter((_, i) => i % 3 === 2);
  scene.add(scatter(treeGeo(1), leaf, A), scatter(treeGeo(5), leaf, B), scatter(treeGeo(9), leaf, C), scatter(palmGeo(), leaf, P));

  /* far skyline: generic towers in the haze */
  const sk = [], sr = rng(44);
  for (let i = 0; i < 80; i++) { const a = -2.3 + sr() * 1.5, d = 1250 + sr() * 260, h = 30 + Math.pow(sr(), 2.6) * 250 * Math.exp(-(((a + 1.45) / 0.55) ** 2)) + sr() * 40; sk.push([Math.cos(a) * d, h, Math.sin(a) * d, 16 + sr() * 26]); }
  const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), std('#8fa3b0', 0.4), sk.length);
  sk.forEach(([x, h, z, w], i) => { o.position.set(x, -1, z); o.rotation.set(0, i, 0); o.scale.set(w, h, w); o.updateMatrix(); sm.setMatrixAt(i, o.matrix); }); sm.frustumCulled = false; scene.add(sm);
  o.scale.setScalar(1);

  /* street lamps glow at dusk */
  const lampG = new THREE.SphereGeometry(0.17, 8, 6), lm = new THREE.InstancedMesh(lampG, mats.lamp, 110);
  for (let i = 0; i < 110; i++) { const p = i < 70 ? along(i / 70, 58.6) : along((i - 70) / 40, 2.6); o.position.set(p.x, i < 70 ? 4.4 : 1, p.z); o.rotation.set(0, 0, 0); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); }
  lm.frustumCulled = false; scene.add(lm);

  /* selected-home marker */
  const mark = new THREE.Mesh(new THREE.RingGeometry(13.2, 14, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a47', transparent: true, opacity: 0.95, fog: false })); mark.visible = false; mark.position.y = 0.5; scene.add(mark);

  let last = -1, lastEnv = -1, lastShadow = '';
  const focus = { x: 0, y: 0, z: 0, r: 330 };
  function setTime(t, force) {
    if (!force && Math.abs(t - last) < 0.002) return; last = t;
    const i = Math.min(1, Math.floor(t)), f = t - i, a = SKY[i], b = SKY[i + 1], S = (key) => lerp(a[key], b[key], f), C3 = (key) => lerpC(a[key], b[key], f);
    const el = THREE.MathUtils.degToRad(S('el')), az = lerp(0.95, -0.35, t / 2), dir = V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    api.sunDir = dir;
    skyMat.uniforms.top.value = C3('top'); skyMat.uniforms.low.value = C3('low'); skyMat.uniforms.sunC.value = C3('sun'); skyMat.uniforms.sun.value.copy(dir); skyMat.uniforms.dusk.value = Math.max(0, t - 1);
    scene.fog.color.copy(C3('low')); sun.color.copy(C3('sun')); sun.intensity = S('power');
    hemi.color.copy(C3('low')).lerp(C3('top'), 0.35); hemi.groundColor.copy(C3('gnd')); hemi.intensity = S('hemi');
    if (api.indoor) { hemi.color.lerp(new THREE.Color('#fff4e4'), 0.75); hemi.groundColor.set(t > 1 ? '#b08d6c' : '#d9cdbb'); hemi.intensity *= t > 1 ? 0.75 : 1.25; }
    scene.environmentIntensity = S('env') * (api.indoor ? 0.7 : 1); renderer.toneMappingExposure = S('exp');
    mats.glassD.emissiveIntensity = mats.glass.emissiveIntensity = S('win') * 0.55; mats.lamp.emissiveIntensity = S('win') * 2; mats.pool.emissiveIntensity = 0.12 + S('win') * 0.35;
    const u = water.material.uniforms; u.sunDirection.value.copy(dir); u.sunColor.value.copy(C3('sun')).multiplyScalar(0.6); u.waterColor.value.copy(C3('water'));
    if (force || Math.abs(t - lastEnv) > 0.12) { lastEnv = t; const n = pmrem.fromScene(envScene, 0, 0.1, 100); envRT?.dispose(); envRT = n; scene.environment = n.texture; }
    aim();
  }
  function aim() {
    const key = [last.toFixed(2), focus.x | 0, focus.z | 0, focus.r].join(); if (key === lastShadow) return; lastShadow = key;
    const c = sun.shadow.camera, d = Math.max(400, focus.r * 1.5);
    sun.target.position.set(focus.x, focus.y, focus.z); sun.position.copy(sun.target.position).addScaledVector(api.sunDir, d);
    c.left = c.bottom = -focus.r; c.right = c.top = focus.r; c.near = 10; c.far = d * 2; c.updateProjectionMatrix();
    sun.shadow.normalBias = focus.r > 100 ? 0.25 : 0.03; sun.shadow.needsUpdate = true;
  }
  const api = {
    scene, mats, maps, std, water, showGroup, clear, mark, setTime, sunDir: V(0, 1, 0), indoor: false,
    shadowAt(x, z, rad) { Object.assign(focus, { x, z, r: rad }); aim(); },
    tick(dt) { water.material.uniforms.time.value += dt * 0.35; },
  };
  renderer.shadowMap.autoUpdate = true; sun.shadow.autoUpdate = false;
  return api;
}
