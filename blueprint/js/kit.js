// Small geometry kit: collect boxes and other shapes per material, then merge them.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/jsm/RoundedBoxGeometry.js';

export function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Kit {
  constructor() { this.buckets = {}; }
  add(mat, geo) {
    if (geo.index) geo = geo.toNonIndexed();
    (this.buckets[mat] ||= []).push(geo);
    return this;
  }
  // x1..x2, y1..y2, z1..z2 in metres. UVs are in metres too, so textures keep one scale.
  box(mat, x1, x2, y1, y2, z1, z2) {
    const w = x2 - x1, h = y2 - y1, d = z2 - z1;
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) {
      const [a, b] = s[i >> 2];
      uv.setXY(i, uv.getX(i) * a + x1 * 0.37, uv.getY(i) * b + z1 * 0.21);
    }
    return this.add(mat, g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
  }
  soft(mat, x1, x2, y1, y2, z1, z2, r = 0.08) {
    const g = new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 3, r);
    return this.add(mat, g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
  }
  cyl(mat, x, y1, y2, z, r1, r2 = r1, seg = 20) {
    const g = new THREE.CylinderGeometry(r2, r1, y2 - y1, seg);
    return this.add(mat, g.translate(x, (y1 + y2) / 2, z));
  }
  ball(mat, x, y, z, r, sy = 1) {
    const g = new THREE.SphereGeometry(r, 20, 14).scale(1, sy, 1);
    return this.add(mat, g.translate(x, y, z));
  }
  merged() {
    return Object.entries(this.buckets).map(([mat, list]) => [mat, mergeGeometries(list)]);
  }
  group(mats, { cast = true } = {}) {
    const g = new THREE.Group();
    for (const [mat, geo] of this.merged()) {
      const m = new THREE.Mesh(geo, mats[mat]);
      m.name = mat;
      m.castShadow = cast && !/glass/i.test(mat);
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
}
