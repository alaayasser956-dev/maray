// Camera marks for the scroll film, composed relative to the shoreline.
import { along, ISLAND, SHOW, homes } from './world.js';
import { CHAPTERS } from './data.js';
const off = (h, side, fwd, y) => { const s = Math.sin(h.rot), c = Math.cos(h.rot); return [h.x + side * c + fwd * s, y, h.z - side * s + fwd * c]; };
const T = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.time]));
const club = along(0.25, 20), water = along(0.25, -75), lakeEye = along(0.515, -34), lakeTo = along(0.665, 14);
export const FILM = {
  arrive: { p: [-95, 105, 235], l: [18, 0, -14], fov: 42, time: T.arrive },
  lake: { p: [lakeEye.x, 3.2, lakeEye.z], l: [lakeTo.x, 5, lakeTo.z], fov: 38, time: T.lake, sh: [-40, -40, 150] },
  golf: { p: [ISLAND.x + 24, 9.5, ISLAND.z + 40], l: [ISLAND.x - 4, 1.5, ISLAND.z - 8], fov: 44, time: T.golf, sh: [ISLAND.x, 0, 130] },
  club: { p: [water.x - 20, 4.2, water.z + 18], l: [club.x + 2, 5.5, club.z], fov: 42, time: T.club, sh: [club.x, club.z, 90] },
  home: { p: off(SHOW, -9, 27, 3), l: off(SHOW, 0.5, 3, 3.3), fov: 46, time: T.home, sh: [SHOW.x, SHOW.z, 40] },
};
export { off, homes };
