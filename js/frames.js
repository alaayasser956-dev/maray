// Keeps decoded frames ready on the graphics card, ahead of the camera.
// Every shot is cut into groups of 8 frames that can be decoded on their own, in either direction.
export const GROUP = 8;
const READY = 'VideoDecoder' in self && 'EncodedVideoChunk' in self;

// the few parts of an mp4 file needed to hand its frames to the decoder
function unpack(buf) {
  const d = new DataView(buf), box = {}, name = (o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  (function read(a, b) {
    while (a + 8 <= b) {
      const n = d.getUint32(a) || b - a, t = name(a + 4);
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(t)) read(a + 8, a + n); else if (!box[t]) box[t] = a + 8;
      if (t === 'stsd') { let k = a + 16 + 8 + 78; const end = a + n; while (k + 8 <= end) { const m = d.getUint32(k); if (name(k + 4) === 'avcC') { box.avcC = [k + 8, m - 8]; break; } k += m; } }
      a += n;
    }
  })(0, buf.byteLength);
  const count = d.getUint32(box.stsz + 8), fixed = d.getUint32(box.stsz + 4), chunks = d.getUint32(box.stco + 4), runs = d.getUint32(box.stsc + 4), at = [];
  for (let c = 0, r = 0, s = 0; c < chunks && s < count; c++) {
    while (r + 1 < runs && d.getUint32(box.stsc + 8 + (r + 1) * 12) <= c + 1) r++;
    let o = d.getUint32(box.stco + 8 + c * 4);
    for (let k = d.getUint32(box.stsc + 8 + r * 12 + 4); k-- && s < count; s++) { const n = fixed || d.getUint32(box.stsz + 12 + s * 4); at.push([o, n]); o += n; }
  }
  const conf = new Uint8Array(buf, ...box.avcC), hex = (x) => x.toString(16).padStart(2, '0');
  return { buf, at, count, config: { codec: `avc1.${hex(conf[1])}${hex(conf[2])}${hex(conf[3])}`, description: conf, optimizeForLatency: true } };
}

export async function makeFrames(gl, newTexture, onFail) {
  if (!READY) return null;
  const shots = {}, slots = Array.from({ length: 6 }, () => ({ key: '', tex: Array.from({ length: GROUP }, newTexture), has: 0, used: 0 }));
  let wanted = [], working = false, dead = false, dec = null, conf = '', clock = 0, seq = 0, shown = [], step = 1, behind = 0, calmFor = 0, raised = 0, open = [];
  const runs = new Map(); // decode run -> the slot it fills
  const fail = (e) => { console.warn('Frame decoder stopped, using video playback.', e?.message || e); if (!dead) { dead = true; onFail?.(); } };
  const made = () => new VideoDecoder({
    output(f) {
      const id = Math.round(f.timestamp / 1000), i = id % GROUP, s = runs.get((id - i) / GROUP);
      try { if (s && (i % step === 0 || s.end === i)) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, s.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f); s.has |= 1 << i; } } catch (e) { fail(e); }
      f.close();
    }, error: fail,
  });
  async function work() {
    if (working || dead) return; working = true;
    try {
      for (;;) {
        const next = wanted.find(([n, g]) => shots[n] && !slots.some((s) => s.key === n + g)); if (!next) break;
        const [n, g] = next, shot = shots[n], keep = wanted.map((w) => w[0] + w[1]);
        const slot = slots.filter((s) => !keep.includes(s.key) && !s.busy && !shown.includes(s)).sort((a, b) => a.used - b.used)[0]; if (!slot) break;
        slot.key = n + g; slot.has = 0; slot.end = g * GROUP + GROUP > shot.count ? (shot.count - 1) % GROUP : -1; slot.used = ++clock; slot.busy = true; const run = ++seq; runs.set(run, slot);
        if (!dec || dec.state === 'closed') { dec = made(); conf = ''; }
        if (conf !== n) { dec.configure(shot.config); conf = n; }
        for (let i = g * GROUP; i < Math.min(shot.count, (g + 1) * GROUP); i++) dec.decode(new EncodedVideoChunk({ type: i % GROUP ? 'delta' : 'key', timestamp: (run * GROUP + i % GROUP) * 1000, data: new Uint8Array(shot.buf, ...shot.at[i]) }));
        // two groups in flight, so the decoder never waits for us
        const end = dec.flush().finally(() => { runs.delete(run); slot.busy = false; }); end.catch(() => {}); open.push(end);
        if (open.length > 1) await open.shift();
      }
    } catch (e) { fail(e); }
    working = false;
  }
  return {
    get ok() { return !dead; },
    has: (n) => !!shots[n], count: (n) => shots[n]?.count || 0,
    async add(n, buf) { const s = unpack(buf); const r = await VideoDecoder.isConfigSupported(s.config).catch(() => null); if (!r?.supported) { fail('format not supported'); return false; } shots[n] = s; return true; },
    // list of [shot, group], most urgent first
    want(list) { wanted = list; work(); },
    get step() { return step; },
    // how many frames are ready in front of position f, going in direction way
    lead(n, f, way) {
      const top = shots[n].count - 1; let k = 0;
      for (; k < 24; k++) { const x = Math.floor(f) + (way > 0 ? k + 1 : -k), j = way > 0 ? Math.min(top, Math.ceil(x / step) * step) : x - x % step; if (x < 0 || x > top) return 24; const s = slots.find((x) => x.key === n + ((j / GROUP) | 0)); if (!s || !(s.has & (1 << j % GROUP))) break; }
      // a slow device: keep every 2nd frame and blend between them; go back when there is room
      if (k < 13) { calmFor = 0; if (++behind > 30 && step < 2) { step *= 2; behind = 0; raised++; } } else { behind = Math.max(0, behind - 0.5); if (k > 23 && ++calmFor > 500 && step > 1 && raised < 5) { step /= 2; calmFor = 0; } }
      return k;
    },
    // the closest ready frames on both sides of position f, and how far between them it lies
    get(n, f) {
      const top = shots[n].count - 1, i = Math.min(top, f | 0); let at = null;
      const pick = (k) => { const s = slots.find((x) => x.key === n + ((k / GROUP) | 0)); if (!s || !(s.has & (1 << k % GROUP))) return null; s.used = ++clock; at = s; return s.tex[k % GROUP]; };
      let a = null, b = null, ia = i, ib = i + 1;
      for (; ia >= 0 && ia > i - 12 && !(a = pick(ia)); ia--); const sa = at;
      for (; ib <= top && ib < i + 13 && !(b = pick(ib)); ib++); const sb = at;
      if (i >= top && a) { b = a; ib = ia + 1; }
      const gap = a && b ? ib - ia : 99;
      if (a && b && gap <= 8) { shown = [sa, sb]; return [a, b, (f - ia) / gap, gap]; }
      if (!a && !b) return null;
      const near = b && (!a || ib - f < f - ia); shown = [near ? sb : sa]; const t = near ? b : a; return [t, t, 0, 99];
    },
  };
}
