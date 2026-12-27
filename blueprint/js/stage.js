// Renderer and camera framing. Film and tour frames are composed at 16:9 and cropped to the
// window, so a still rendered from the same camera always lines up with the live 3D.
import * as THREE from 'three';
export function makeStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let dpr = Math.min(devicePixelRatio || 1, 1.75);
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 4000);
  const size = { w: 1, h: 1 };
  const resize = () => { size.w = innerWidth; size.h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false); };
  addEventListener('resize', resize); resize();
  function frame(focus = 0.5, zoom = 1, px = 0, py = 0) {
    const h = Math.max(size.h, (size.w * 9) / 16) * zoom, w = (h * 16) / 9;
    const x = Math.min(Math.max(w * focus - size.w / 2 + px, 0), w - size.w), y = Math.min(Math.max((h - size.h) / 2 + py, 0), h - size.h);
    camera.aspect = 16 / 9; camera.setViewOffset(w, h, x, y, size.w, size.h);
    return { w, h, x, y };
  }
  function free() { camera.clearViewOffset(); camera.aspect = size.w / size.h; camera.updateProjectionMatrix(); }
  // step the resolution down if a device cannot keep up
  let slow = 0;
  function pace(dt) { slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > 0.8) { dpr = Math.max(0.8, dpr - 0.3); slow = 0; resize(); } }
  return { renderer, camera, size, frame, free, pace };
}
