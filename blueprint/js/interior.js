// The furnished show villa: rooms, two moods, and the walking route between stops.
import * as THREE from 'three';
import { Kit } from './kit.js';

export function buildInterior(world, loadTex) {
  const { std, maps, showGroup } = world, W = (m, s) => { const t = m.clone(); t.repeat.setScalar(1 / s); return t; };
  const art = loadTex('art'); art.colorSpace = THREE.SRGBColorSpace;
  const turned = (m) => { const t = m.clone(); t.rotation = Math.PI / 2; return t; };
  const M = {
    floor: std('#fff', 0.45), feature: std('#fff', 0.4), joinery: std('#fff', 0.55), counter: std('#fff', 0.25), table: std('#fff', 0.35),
    sofa: std('#e9e2d5', 1), cushion: std('#9fae8f', 1), throwC: std('#ff5a47', 1), rug: std('#e4ddcf', 1), curtain: std('#f3eee4', 1, { side: THREE.DoubleSide, transparent: true, opacity: 0.86 }),
    wall: std('#f2ede4', 0.95), ceil: std('#faf8f3', 1), metal: std('#b89b6a', 0.3, { metalness: 0.9 }), black: std('#23282a', 0.4, { metalness: 0.4 }),
    glow: std('#fff', 1, { emissive: '#ffd9a6', emissiveIntensity: 1.5 }), leaf: std('#54713a', 0.9, { side: THREE.DoubleSide }), pot: std('#d9d2c4', 0.8), bed: std('#fbf9f4', 1), deck: std('#fff', 0.8, { map: maps.trav }),
  };
  const k = new Kit();
  // linings
  k.box('floor', -7.7, 7.7, -0.02, 0.01, -6.9, 6.7).box('ceil', -7.7, 7.7, 3.54, 3.58, -6.9, 1.2).box('ceil', -2, 1.45, 3.54, 3.58, 1.2, 6.7);
  k.box('wall', -7.7, -2, 0, 3.55, 1, 1.2).box('wall', 3, 7.7, 0, 3.55, 1, 1.2).box('wall', -2.2, -2, 0, 3.55, 1.2, 6.7).box('wall', 3, 3.2, 0, 3.55, 1.2, 6.7);
  k.box('feature', -7.7, -7.62, 0, 3.55, -6.9, 1);
  // cove light and downlights
  k.box('glow', -7.6, 7.6, 3.5, 3.53, 0.86, 0.96).box('glow', -7.6, -7.5, 3.5, 3.53, -6.6, 0.9);
  // hall: joinery wall, console, mirror
  for (let z = 1.3; z < 6.6; z += 0.24) k.box('joinery', -1.99, -1.94, 0, 3.5, z, z + 0.17);
  k.soft('table', -1.9, -1.45, 0.78, 0.86, 2.8, 4.8, 0.03).box('black', -1.85, -1.8, 0, 0.78, 2.95, 3).box('black', -1.85, -1.8, 0, 0.78, 4.6, 4.65);
  k.cyl('pot', -1.68, 0.86, 1.2, 3.2, 0.1, 0.14).ball('glow', -1.68, 1.12, 4.45, 0.15).cyl('metal', -1.68, 0.86, 1, 4.45, 0.05);
  // stairs with timber treads and glass
  for (let i = 0; i < 16; i++) { const z = 1.5 + i * 0.281; k.box('joinery', 1.55, 2.98, i * 0.25 + 0.17, i * 0.25 + 0.25, z, z + 0.31); }
  // living: L sofa facing the lake, table, chairs, rug, art
  k.soft('rug', -6.9, -1.2, 0.01, 0.035, -5.6, -0.8, 0.01);
  k.soft('sofa', -6.7, -2.2, 0.12, 0.46, -1.7, -0.6, 0.1).soft('sofa', -6.7, -2.2, 0.4, 0.86, -0.85, -0.5, 0.12).soft('sofa', -6.9, -5.8, 0.12, 0.46, -4.4, -0.6, 0.1).soft('sofa', -7, -6.65, 0.4, 0.86, -4.4, -0.5, 0.12);
  for (const x of [-5.6, -4.3, -3]) k.soft('sofa', x - 0.6, x + 0.6, 0.44, 0.6, -1.7, -0.86, 0.07);
  k.soft('cushion', -5.6, -5.05, 0.58, 1, -1.12, -0.92, 0.09).soft('cushion', -2.95, -2.4, 0.58, 1, -1.12, -0.92, 0.09).soft('throwC', -4.6, -4.1, 0.58, 0.96, -1.16, -0.97, 0.09).soft('cushion', -6.66, -6.46, 0.46, 0.92, -3.9, -3.3, 0.09);
  k.cyl('table', -4.2, 0.26, 0.34, -3.3, 0.72, 0.72, 48).cyl('black', -4.2, 0, 0.26, -3.3, 0.28).cyl('table', -3.2, 0.36, 0.42, -3.9, 0.42, 0.42, 40).cyl('black', -3.2, 0, 0.36, -3.9, 0.14);
  k.box('pot', -4.45, -4.05, 0.34, 0.39, -3.45, -3.15).cyl('pot', -3.95, 0.34, 0.62, -3.5, 0.08, 0.11);
  for (const [x, z] of [[-2, -5.1], [-0.6, -3.9]]) k.soft('cushion', x - 0.42, x + 0.42, 0.2, 0.45, z - 0.42, z + 0.42, 0.09).soft('cushion', x + 0.25, x + 0.47, 0.35, 0.88, z - 0.42, z + 0.42, 0.09).cyl('black', x, 0, 0.2, z, 0.25, 0.05);
  k.cyl('metal', -7.2, 0, 2, -5.6, 0.025).cyl('metal', -7.2, 0, 0.03, -5.6, 0.2).cyl('glow', -7.2, 1.85, 2.2, -5.6, 0.24, 0.17);
  k.box('black', -7.6, -7.55, 0.98, 2.92, -4.1, -1.3);
  // kitchen
  k.box('joinery', 7.05, 7.7, 0, 3.5, -5.6, 0.95); for (let z = -5.5; z < 0.9; z += 0.8) k.box('black', 7.03, 7.06, 0.05, 3.45, z, z + 0.015);
  k.box('black', 7.02, 7.06, 1, 2.3, -2.7, -1.5).box('counter', 7.0, 7.4, 1.02, 1.06, -4.7, -3.1);
  k.box('counter', 3.7, 5, 0.86, 0.94, -4.9, -1.1).box('counter', 3.7, 5, 0, 0.86, -4.9, -4.82).box('counter', 3.7, 5, 0, 0.86, -1.18, -1.1).box('joinery', 4.05, 4.98, 0, 0.86, -4.82, -1.18);
  k.box('metal', 4.6, 4.64, 0.94, 1.3, -3.02, -2.98).box('metal', 4.35, 4.64, 1.28, 1.31, -3.02, -2.98).cyl('pot', 4.2, 0.94, 1.02, -1.8, 0.14, 0.2);
  for (const [a, b] of [[4.12, -1.82], [4.25, -1.75], [4.2, -1.88]]) k.ball('leaf', a, 1.05, b, 0.055);
  for (const z of [-4.2, -3.35, -2.5, -1.75]) k.soft('sofa', 3.0, 3.42, 0.62, 0.7, z - 0.21, z + 0.21, 0.03).soft('sofa', 2.98, 3.05, 0.7, 0.94, z - 0.2, z + 0.2, 0.03).cyl('metal', 3.2, 0, 0.62, z, 0.02).cyl('metal', 3.2, 0, 0.02, z, 0.19);
  for (const z of [-4.1, -3, -1.9]) k.cyl('black', 4.35, 2.15, 3.55, z, 0.008).ball('glow', 4.35, 2.05, z, 0.15);
  // plants
  const plant = (x, y, z, s) => { k.cyl('pot', x, y, y + 0.45 * s, z, 0.2 * s, 0.26 * s); for (let i = 0; i < 13; i++) { const g = new THREE.SphereGeometry(0.2 * s, 8, 6).scale(1, 0.09, 2.2).translate(0, 0, 0.42 * s).rotateX(-0.5 - (i % 4) * 0.24).rotateY(i * 2.4).translate(x, y + (0.5 + i * 0.075) * s, z); k.add('leaf', g); } k.cyl('pot', x, y + 0.4 * s, y + 1.35 * s, z, 0.02); };
  plant(-7.1, 0, 0.4, 1.3);
  // curtains
  const drape = (x1, x2, y1, y2) => { const g = new THREE.PlaneGeometry(x2 - x1, y2 - y1, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + x1) * 26) * 0.06); g.computeVertexNormals(); k.add('curtain', g.translate((x1 + x2) / 2, (y1 + y2) / 2, -6.7)); };
  drape(-7.6, -6.5, 0.02, 3.5); drape(6.4, 7, 0.02, 3.5); drape(-7.6, -6.2, 4.05, 7.1); drape(1.6, 2.9, 4.05, 7.1);
  // upstairs: landing and main bedroom
  k.box('floor', -7.7, 3, 3.99, 4.02, -6.9, 1.4).box('floor', -7.7, 1.45, 3.99, 4.02, 1.4, 6.7).box('floor', 1.45, 3, 3.99, 4.02, 6, 6.7).box('ceil', -7.7, 3, 7.14, 7.18, -6.9, 6.7);
  k.box('wall', -7.7, 0, 4, 7.15, 1, 1.2).box('wall', 1.2, 3, 4, 7.15, 1, 1.2).box('wall', 0, 1.2, 6.7, 7.15, 1, 1.2);
  k.box('glow', -7.5, 2.9, 7.08, 7.12, 0.86, 0.94).box('wall', -7.7, 1.45, 4, 7.15, 6.62, 6.7);
  k.box('feature', -7.7, -7.6, 4, 7.15, -6.9, 1); for (let z = -5.6; z < 0.1; z += 0.95) k.soft('sofa', -7.6, -7.42, 4.1, 5.5, z, z + 0.93, 0.07);
  k.soft('rug', -7, -2.6, 4.02, 4.045, -5.4, -0.2, 0.01).box('joinery', -7.4, -5.05, 4.08, 4.3, -3.95, -1.65).soft('bed', -7.38, -5.1, 4.28, 4.58, -3.9, -1.7, 0.1).soft('sofa', -6.2, -5.02, 4.36, 4.64, -3.96, -1.64, 0.08).soft('cushion', -5.75, -5, 4.42, 4.67, -3.98, -1.62, 0.07);
  for (const z of [-3.35, -2.25]) k.soft('bed', -7.35, -6.85, 4.55, 4.85, z - 0.46, z + 0.46, 0.13).soft('sofa', -7.05, -6.75, 4.56, 4.88, z - 0.34, z + 0.34, 0.11); k.soft('throwC', -6.85, -6.62, 4.58, 4.84, -3.1, -2.5, 0.09);
  for (const z of [-4.6, -1]) k.soft('table', -7.4, -6.9, 4.1, 4.5, z - 0.28, z + 0.28, 0.02).cyl('black', -7.15, 5.3, 7.15, z, 0.008).ball('glow', -7.15, 5.2, z, 0.13);
  k.soft('sofa', -4.65, -4.15, 4.2, 4.5, -3.7, -1.9, 0.08).box('black', -4.6, -4.2, 4.02, 4.2, -3.6, -3.5).box('black', -4.6, -4.2, 4.02, 4.2, -2.1, -2);
  k.soft('cushion', -1.1, -0.2, 4.2, 4.48, -5.6, -4.7, 0.1).soft('cushion', -0.42, -0.18, 4.35, 4.95, -5.6, -4.7, 0.1).cyl('black', -0.65, 4.02, 4.2, -5.15, 0.28, 0.06).cyl('table', -1.5, 4.42, 4.47, -5.7, 0.25, 0.25, 32).cyl('black', -1.5, 4.02, 4.42, -5.7, 0.03);
  plant(1.1, 4.02, -6, 1.3);
  k.box('joinery', 2.6, 3, 4.02, 7.1, -4.8, 0.95);
  // terrace: loungers, dining, planters
  for (const x of [-5.2, -3.2, -1.2]) k.soft('bed', x - 0.36, x + 0.36, 0.22, 0.36, -9.3, -7.95, 0.05).add('bed', new THREE.BoxGeometry(0.72, 0.12, 0.75).rotateX(-0.7).translate(x, 0.52, -7.72)).box('joinery', x - 0.38, x + 0.38, 0.12, 0.22, -9.3, -7.4);
  k.soft('table', 4.2, 7.4, 0.7, 0.77, -11.4, -10.2, 0.02).box('black', 4.5, 4.6, 0, 0.7, -11.2, -10.4).box('black', 7, 7.1, 0, 0.7, -11.2, -10.4);
  for (const x of [4.8, 5.8, 6.8]) for (const [z, s] of [[-11.95, -1], [-9.65, 1]]) k.soft('sofa', x - 0.26, x + 0.26, 0.4, 0.48, z - 0.25, z + 0.25, 0.03).soft('sofa', x - 0.26, x + 0.26, 0.46, 0.86, z + s * 0.22 - 0.03, z + s * 0.22 + 0.03, 0.02).box('black', x - 0.24, x + 0.24, 0, 0.4, z - 0.02, z + 0.02);
  plant(-7.6, 0, -9, 1.9); plant(8, 0, -13, 1.8);

  const g = k.group(M);
  for (const m of g.children) if (/glow|ceil|curtain/.test(m.name)) m.castShadow = false;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.86).rotateY(Math.PI / 2), std('#fff', 0.8, { map: art })); pic.position.set(-7.54, 1.95, -2.7); g.add(pic);
  const lamps = [[-4.4, 2.9, -2.5, 9], [4.4, 1.9, -3, 9], [0.3, 2.9, 3.6, 7], [-5.5, 5.6, -2.8, 9], [0.4, 6.6, 4, 6], [0, 2.8, -9.5, 8]].map(([x, y, z, d]) => { const l = new THREE.PointLight('#ffd2a0', 0, d, 1.6); l.position.set(x, y, z); g.add(l); return l; });
  g.visible = false; showGroup.add(g);

  const set = (n, o) => { Object.assign(M[n], o); if (o.color) M[n].color = new THREE.Color(o.color); M[n].needsUpdate = true; };
  const oak = W(maps.oak, 2.2), trav = W(maps.trav, 2.6), marble = W(maps.marble, 2.8), walnut = W(maps.walnut, 1.8), oakV = turned(W(maps.oak, 2.2));
  oakV.rotation = 0;
  const MOODS = {
    light: { time: 0.35, lamp: 2, floor: { map: oak, color: '#ffffff', roughness: 0.5 }, feature: { map: trav, color: '#ffffff' }, joinery: { map: oakV, color: '#fbeedd' }, counter: { map: trav, color: '#ffffff' }, table: { map: trav, color: '#ffffff' }, sofa: { color: '#ece6da' }, cushion: { color: '#93a784' }, rug: { color: '#e9e3d6' }, wall: { color: '#f4f0e8' }, curtain: { color: '#ffffff' } },
    dark: { time: 1.6, lamp: 13, floor: { map: trav, color: '#cfc6b8', roughness: 0.25 }, feature: { map: marble, color: '#ffffff' }, joinery: { map: walnut, color: '#ffffff' }, counter: { map: marble, color: '#ffffff' }, table: { map: marble, color: '#ffffff' }, sofa: { color: '#d8cdbb' }, cushion: { color: '#2f5b56' }, rug: { color: '#b9ae9c' }, wall: { color: '#ddd5c8' }, curtain: { color: '#e6dccb' } },
  };
  function setMood(name) {
    const m = MOODS[name]; for (const n in M) if (m[n]) set(n, m[n]);
    lamps.forEach((l) => (l.intensity = m.lamp)); M.glow.emissiveIntensity = name === 'dark' ? 3 : 1.1; return m.time;
  }

  // stops: local position and look target; route: points walked through to reach each stop from the one before
  const S = {
    door: { p: [0.5, 1.75, 17], l: [0.5, 1.9, 0] },
    hall: { p: [0.35, 1.65, 6.35], l: [-0.35, 1.55, -4] },
    living: { p: [1.7, 1.55, 0.2], l: [-4.7, 1.2, -4.6] },
    kitchen: { p: [0.6, 1.6, -0.6], l: [5.6, 1.15, -3.7] },
    bedroom: { p: [1.7, 5.6, 0.3], l: [-5.2, 4.75, -3.9] },
    terrace: { p: [6.9, 1.75, -7.7], l: [-3.2, 0.7, -16.5] },
  };
  const ROUTE = {
    'door>hall': [], 'hall>living': [[0.3, 1.6, 2.5]], 'living>kitchen': [[0.4, 1.58, -1.8]],
    'kitchen>bedroom': [[0.7, 1.6, 0.4], [2.2, 1.9, 1.5], [2.25, 3.8, 4], [2.2, 5.6, 6.1], [0.6, 5.65, 5.4], [0.6, 5.62, 2]],
    'bedroom>terrace': null,
  };
  const world3 = (a) => showGroup.localToWorld(new THREE.Vector3(...a));
  showGroup.updateMatrixWorld(true);
  return { group: g, setMood, stops: S, route: ROUTE, at: world3 };
}
