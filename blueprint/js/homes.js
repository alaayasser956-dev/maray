// The three house types as geometry. Local axes: +z is the street side, -z is the view.
import { Kit } from './kit.js';

export function villaShell() {
  const k = new Kit(), t = 0.3;
  k.box('stone', -8.6, 8.6, -0.6, -0.02, -7.4, 8.2);
  // ground floor walls
  k.box('trav', -8, -0.4, 0, 3.6, 6.7, 7).box('stone', 1.4, 8, 0, 3.6, 6.7, 7).box('stone', -0.4, 1.4, 2.9, 3.6, 6.7, 7);
  k.box('stone', -8, -7.7, 0, 3.6, -7, 6.7).box('stone', 7.7, 8, 0, 3.6, -7, 6.7);
  // back glazing, both floors
  k.box('glass', -7.7, 7.7, 0, 3.6, -6.95, -6.9);
  for (let x = -7.7; x <= 7.8; x += 3.08) k.box('dark', x - 0.04, x + 0.04, 0, 3.6, -7, -6.85);
  k.box('glass', -7.7, 3, 4, 7.2, -6.95, -6.9);
  for (let x = -7.7; x <= 3.1; x += 2.675) k.box('dark', x - 0.04, x + 0.04, 4, 7.2, -7, -6.85);
  // slab between floors with the stair opening
  k.box('stone', -8.6, 8.6, 3.6, 4, -9, 1.2).box('stone', -8.6, 1.45, 3.6, 4, 1.2, 8.4).box('stone', 2.95, 8.6, 3.6, 4, 1.2, 8.4).box('stone', 1.45, 2.95, 3.6, 4, 6, 8.4);
  // upper floor
  k.box('stone', -8, 3.3, 4, 7.2, 6.7, 7).box('stone', -8, -7.7, 4, 7.2, -7, 6.7).box('stone', 3, 3.3, 4, 7.2, -7, 6.7);
  k.box('stone', -8.6, 3.9, 7.2, 7.6, -9, 7.8);
  k.box('wood', -8.5, 3.8, 7.14, 7.2, -8.9, -7);
  k.box('wood', -8.5, 8.5, 3.54, 3.6, -8.9, -7);
  // street face: timber fins, slim windows, door
  for (let x = -7.6; x < 0; x += 0.32) k.box('wood', x, x + 0.1, 4.2, 7, 7, 7.22);
  k.box('glassD', 0.4, 2.7, 4.3, 6.9, 7, 7.05).box('glassD', 3.4, 7.2, 0.9, 2.6, 7, 7.05).box('glassD', -6.4, -2.2, 0, 2.9, 7, 7.05);
  k.box('dark', -0.5, -0.4, 0, 3, 6.6, 7.1).box('dark', 1.4, 1.5, 0, 3, 6.6, 7.1).box('dark', -0.5, 1.5, 2.9, 3, 6.6, 7.1);
  k.box('trav', -1.4, 2.4, -0.3, -0.02, 8.2, 12);
  // terrace rails and pool deck
  k.box('glassR', 3.4, 8.4, 4, 5, -8.8, -8.76).box('glassR', -8.4, 3.4, 4, 5, -8.8, -8.76);
  k.box('trav', -8.6, 8.6, -0.6, -0.04, -14, -7.4);
  k.box('pool', -6.5, 3, -0.06, 0.0, -13.2, -9.6);
  // car port and garden walls
  k.box('stone', 5.2, 9.6, 2.9, 3.15, 8.4, 13.4).box('dark', 9.3, 9.5, 0, 2.9, 13, 13.2).box('dark', 5.3, 5.5, 0, 2.9, 13, 13.2);
  k.box('hedge', -11, -10.4, -0.4, 1.3, -14, 12).box('hedge', 10.4, 11, -0.4, 1.3, -14, 12);
  return k;
}

export function twin() {
  const k = new Kit(), w = 5.2;
  k.box('stone', -w, w, 0, 3.4, -6, 6).box('stone', -w, w, 3.4, 3.7, -7.6, 7);
  k.box('trav', -w, 1.4, 3.7, 6.9, -6.6, 6.2).box('stone', -w - 0.1, 1.9, 6.9, 7.2, -7.6, 7);
  k.box('glassD', -4.7, 4.7, 0.1, 3.2, -6.06, -6).box('glassD', -4.6, 0.9, 3.9, 6.7, -6.66, -6.6);
  k.box('glassD', -4.4, -1.4, 4.4, 6.5, 6.2, 6.26).box('glassD', 2, 4.6, 0.9, 2.7, 6, 6.06);
  for (let x = -1; x < 1.3; x += 0.3) k.box('wood', x, x + 0.1, 3.8, 6.9, 6.2, 6.4);
  k.box('wood', -0.9, 0.4, 0, 2.7, 6, 6.08).box('glassR', 1.9, w, 3.7, 4.7, -7.5, -7.46);
  k.box('trav', -w, w, -0.2, 0.06, -10.5, -6).box('hedge', -5.3, -5.1, 0, 1.3, -15, -6).box('hedge', 5.1, 5.3, 0, 1.3, -15, -6);
  k.box('trav', -2, 1.4, -0.2, 0.05, 6, 15);
  return k;
}

export function town() {
  const k = new Kit(), w = 3.6;
  k.box('stone', -w, w, 0, 3.2, -5.5, 5.5).box('trav', -w, w, 3.2, 6.4, -6.2, 5.9).box('stone', -w, 1.2, 6.4, 9.2, -4, 5.5);
  k.box('stone', -w, w, 6.4, 6.6, -6.6, 6.3).box('stone', -w, 1.7, 9.2, 9.45, -5.2, 6);
  k.box('glassD', -3.2, 3.2, 0.1, 2.9, -5.56, -5.5).box('glassD', -3, 3, 3.6, 6.1, -6.26, -6.2).box('glassD', -3, 0.8, 6.8, 9, -4.06, -4);
  k.box('glassD', -3, -0.4, 3.9, 5.9, 5.9, 5.96).box('glassD', -2.8, 0.4, 7, 8.8, 5.5, 5.56).box('wood', 1.2, 2.5, 0, 2.6, 5.5, 5.58);
  for (let x = 0.6; x < 3.3; x += 0.3) k.box('wood', x, x + 0.1, 3.4, 6.4, 5.9, 6.1);
  k.box('glassR', 1.7, w, 6.6, 7.5, -6.5, -6.46);
  k.box('trav', -w, w, -0.2, 0.06, -9, -5.5).box('hedge', -3.65, -3.5, 0, 1.2, -13, -6).box('trav', 0.8, 2.9, -0.2, 0.05, 5.5, 14);
  return k;
}

export function clubhouse() {
  const k = new Kit();
  k.box('trav', -26, 26, -0.6, 0.15, -20, 10);
  k.box('stone', -22, -16, 0, 4.6, -6, 6).box('stone', 14, 22, 0, 4.6, -6, 6).box('wood', -4, 0, 0, 4.6, -3, 6);
  k.box('glassD', -16, 14, 0, 4.6, -5, 5);
  for (let x = -16; x <= 14; x += 3) k.box('dark', x - 0.06, x + 0.06, 0, 4.6, -5.1, 5.1);
  k.box('stone', -28, 28, 4.6, 5.2, -13, 10).box('wood', -27.8, 27.8, 4.5, 4.6, -12.8, 9.8);
  for (let x = -26; x <= 26; x += 6.5) k.box('stone', x - 0.18, x + 0.18, 0, 4.6, -12.3, -11.9);
  k.box('stone', -12, 8, 5.2, 9, -4, 5).box('glassD', -11.4, 7.4, 5.4, 8.6, -4.08, -4).box('stone', -14, 10, 9, 9.5, -8, 7);
  k.box('pool', -18, 10, 0.12, 0.2, -19, -14.5);
  // pier
  k.box('wood', 15, 18, -0.1, 0.1, -46, -20);
  for (let z = -44; z < -20; z += 5) k.box('dark', 15, 15.2, -2, 0.7, z, z + 0.2).box('dark', 17.8, 18, -2, 0.7, z, z + 0.2);
  return k;
}
