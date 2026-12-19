// Local translation tracker. A fixed template avoids gradually drifting to a
// different object. Loss is final until the user requests a fresh pointer.
window.ViewBotTracker = (() => {
  'use strict';
  const small = document.createElement('canvas');
  const ctx = small.getContext('2d', {willReadFrequently: true});
  let ref = null;
  function reset() {
    ref = null;
    small.width = small.height = 0;
    return null;
  }

  function gray(frame, w, h) {
    if (small.width !== w || small.height !== h) {
      small.width = w;
      small.height = h;
    }
    ctx.drawImage(frame, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    const pixels = new Uint8Array(w * h);
    for (let i = 0, p = 0; i < pixels.length; i++, p += 4) {
      pixels[i] = (77 * rgba[p] + 150 * rgba[p + 1] + 29 * rgba[p + 2]) >> 8;
    }
    return pixels;
  }

  function start(frame, box) {
    reset();
    if (!ctx || !frame?.width || !frame.height || !Array.isArray(box) || box.length !== 4 ||
        !box.every(v => Number.isFinite(v) && v >= 0 && v <= 1000)) return false;
    const [top, left, bottom, right] = box;
    if (bottom <= top || right <= left) return false;
    const scale = Math.min(1, 352 / Math.max(frame.width, frame.height));
    const w = Math.round(frame.width * scale), h = Math.round(frame.height * scale);
    if (Math.min(w,h) < 24) return false;
    let pixels;
    try { pixels = gray(frame, w, h); } catch { reset(); return false; }
    const padX = Math.max(7, Math.round((right - left) * w * .00014));
    const padY = Math.max(7, Math.round((bottom - top) * h * .00014));
    const x0 = Math.max(0, Math.floor(left * w / 1000) - padX);
    const x1 = Math.min(w, Math.ceil(right * w / 1000) + padX);
    const y0 = Math.max(0, Math.floor(top * h / 1000) - padY);
    const y1 = Math.min(h, Math.ceil(bottom * h / 1000) + padY);
    const stepX = Math.max(1, Math.ceil((x1 - x0) / 22));
    const stepY = Math.max(1, Math.ceil((y1 - y0) / 22));
    const offsets = [];
    let sum = 0, texture = 0;
    for (let y = y0; y < y1; y += stepY) {
      for (let x = x0; x < x1; x += stepX) {
        const p = y * w + x;
        offsets.push(p);
        sum += pixels[p];
        if (x + 1 < w) texture += Math.abs(pixels[p + 1] - pixels[p]);
        if (y + 1 < h) texture += Math.abs(pixels[p + w] - pixels[p]);
      }
    }
    const n = offsets.length;
    const pattern = Float64Array.from(offsets, i => pixels[i] - sum / n);
    const power = pattern.reduce((s,v) => s + v * v, 0);
    if (power < n * 100 || texture < n * 4) { reset(); return false; }
    ref = {w,h, aspect:frame.width/frame.height, box:box.slice(), x0,x1,y0,y1,
      offsets:Int32Array.from(offsets), pattern, power, x:0, y:0};
    return true;
  }

  function update(frame) {
    if (!ref || !frame?.width || !frame.height ||
        Math.abs(frame.width / frame.height / ref.aspect - 1) > .02) return reset();
    const {w,h,x0,x1,y0,y1,offsets,pattern,power,box} = ref;
    let pixels;
    try { pixels = gray(frame,w,h); } catch { return reset(); }
    const radius = Math.ceil(Math.max(w,h) * .05);
    const minX = Math.max(-x0, ref.x - radius), maxX = Math.min(w - x1, ref.x + radius);
    const minY = Math.max(-y0, ref.y - radius), maxY = Math.min(h - y1, ref.y + radius);
    const n = offsets.length, stride = maxX - minX + 1;
    const scores = new Float32Array(stride * (maxY - minY + 1));
    let best = -1, bx = 0, by = 0, index = 0;
    // Zero-mean normalized correlation tolerates modest auto-exposure changes.
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const shift = y * w + x;
        let dot = 0, sum = 0, squares = 0;
        for (let i = 0; i < n; i++) {
          const v = pixels[offsets[i] + shift];
          dot += pattern[i] * v;
          sum += v;
          squares += v * v;
        }
        const energy = squares - sum * sum / n;
        const score = energy > n * 49 ? dot / Math.sqrt(power * energy) : -1;
        scores[index++] = score;
        if (score > best) { best = score; bx = x; by = y; }
      }
    }
    if (best < .8) return reset();
    // Equally good matches in separate places are unsafe, e.g. a row of identical keys.
    index = 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (scores[index++] >= best - .035 && (Math.abs(x - bx) > 3 || Math.abs(y - by) > 3)) return reset();
      }
    }
    ref.x = bx;
    ref.y = by;
    const dx = Math.round(1000 * bx / w), dy = Math.round(1000 * by / h);
    return [box[0] + dy, box[1] + dx, box[2] + dy, box[3] + dx];
  }

  return {start, update, reset};
})();
