/* Holographic drawing for the demo: one transparent frame per call, animated by the caller's clock. No libraries. */
(() => {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
  const CYAN = '#5cf2ff', BLUE = '#2f8bff', PINK = '#ff4fd8', DARK = 'rgba(4,22,54,.55)';
  const TAU = 2 * Math.PI;

  // box is [top, left, bottom, right] in 0..1000. progress 0..1 plays the reveal; timeMs drives the motion (0 = still).
  window.drawViewBotHolo = (canvas, box, label, progress = 1, timeMs = 0) => {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    if (!c || !w || !h) return;
    c.save();
    try {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      const p = clamp(Number(progress), 0, 1);
      if (!p || !Array.isArray(box) || box.length !== 4 || !box.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000)) return;
      const [y0, x0, y1, x1] = box;
      if (x1 <= x0 || y1 <= y0) return;
      const t = (Number(timeMs) || 0) / 1000;
      const u = Math.min(w, h), x = w * (x0 + x1) / 2000, y = h * (y0 + y1) / 2000;
      const pen = Math.max(1.2, u * 0.006);
      const rx = Math.max(3 * pen, w * (x1 - x0) / 2000 + 2 * pen), ry = Math.max(3 * pen, h * (y1 - y0) / 2000 + 2 * pen);
      const R = clamp(Math.max(rx, ry) * 1.3, pen * 9, u * 0.3);
      const flicker = 0.9 + 0.1 * Math.sin(t * 31) * Math.sin(t * 7.3);
      c.lineCap = c.lineJoin = 'round';

      // Every line is drawn three times: a dark edge so it shows on bright scenes, a glowing body, a white core.
      const line = (path, width = 1, color = CYAN, alpha = 1) => {
        if (alpha <= 0) return;
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = alpha * 0.9; c.shadowBlur = 0; c.strokeStyle = DARK; c.lineWidth = pen * width * 2.4;
        c.beginPath(); path(); c.stroke();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = alpha * flicker; c.shadowColor = color; c.shadowBlur = pen * 5; c.strokeStyle = color; c.lineWidth = pen * width;
        c.beginPath(); path(); c.stroke();
        c.shadowBlur = 0; c.globalAlpha = alpha * 0.85; c.strokeStyle = '#eaffff'; c.lineWidth = pen * width * 0.3;
        c.beginPath(); path(); c.stroke();
      };

      // Scan lines and a sweep inside the target, kept faint so the thing being pointed at stays visible.
      const seen = ease(p / 0.4);
      c.save();
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip();
      c.globalCompositeOperation = 'lighter'; c.shadowBlur = 0;
      c.globalAlpha = 0.1 * flicker * seen; c.fillStyle = CYAN;
      for (let yy = y - ry + ((t * pen * 6) % (pen * 4)); yy < y + ry; yy += pen * 4) c.fillRect(x - rx, yy, 2 * rx, pen * 0.7);
      const sweep = y - ry + ((t * 0.45) % 1) * 2 * ry, band = c.createLinearGradient(0, sweep - ry * 0.35, 0, sweep);
      band.addColorStop(0, 'rgba(92,242,255,0)'); band.addColorStop(1, 'rgba(92,242,255,.35)');
      c.globalAlpha = seen; c.fillStyle = band; c.fillRect(x - rx, sweep - ry * 0.35, 2 * rx, ry * 0.35);
      c.restore();

      // Ripples spreading out from the target.
      c.globalCompositeOperation = 'lighter'; c.shadowBlur = 0; c.strokeStyle = CYAN; c.lineWidth = pen * 0.5;
      for (let j = 0; j < 2; j++) {
        const k = (t * 0.5 + j * 0.5) % 1;
        c.globalAlpha = (1 - k) * 0.45 * ease(p / 0.5);
        c.beginPath(); c.ellipse(x, y, rx * (1 + k * 0.9), ry * (1 + k * 0.9), 0, 0, TAU); c.stroke();
      }

      // The mark itself: a dashed loop that tightens onto the target and keeps turning.
      const s = 1 + 0.6 * (1 - seen);
      c.setLineDash([pen * 7, pen * 4]); c.lineDashOffset = -t * pen * 14;
      line(() => c.ellipse(x, y, rx * s, ry * s, 0, 0, TAU), 1.1);
      c.setLineDash([]);

      // Three rings spinning on different axes. The half facing the viewer is brighter, which reads as depth.
      const grow = ease(p / 0.5);
      for (let i = 0; i < 3; i++) {
        const tilt = t * (0.9 + i * 0.35) + i * 2.1;
        const squash = Math.max(0.08, Math.abs(Math.cos(tilt)));
        const turn = i * Math.PI / 3 + t * 0.25;
        const r = Math.max(pen, R * (1 + i * 0.16) * grow);
        const front = Math.sin(tilt) > 0 ? 0 : Math.PI;
        const color = i === 1 ? BLUE : CYAN;
        line(() => c.ellipse(x, y, r, r * squash, turn, front + Math.PI, front + TAU), 0.5, color, 0.35 * grow);
        line(() => c.ellipse(x, y, r, r * squash, turn, front, front + Math.PI), 0.8, color, 0.95 * grow);
      }

      // Lock-on brackets that close in on the corners.
      const off = pen * 3 + (1 - ease(p / 0.35)) * u * 0.09, arm = clamp(Math.min(rx, ry) * 0.55, pen * 4, u * 0.045);
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const bx = x + dx * (rx + off), by = y + dy * (ry + off);
        line(() => { c.moveTo(bx - dx * arm, by); c.lineTo(bx, by); c.lineTo(bx, by - dy * arm); }, 0.9, CYAN, ease(p / 0.25));
      }

      let text = String(label || '').trim().replace(/\s+/g, ' ');
      if (!text) return;
      const font = Math.max(11, 0.034 * u);
      c.font = '600 ' + font + 'px system-ui, sans-serif';
      if (c.measureText(text).width > 0.42 * u) {
        // Shorten by whole written characters, so Devanagari clusters are never split.
        const letters = typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter().segment(text), (g) => g.segment) : Array.from(text);
        letters.length = Math.min(letters.length, 28);
        do { letters.pop(); text = letters.join('').trimEnd() + '…'; } while (letters.length && c.measureText(text).width > 0.42 * u);
      }
      const tw = c.measureText(text).width + font * 1.4, th = font * 1.9, pad = pen * 3;

      // A callout: a leader from the rings to a floating card, on the side with more room.
      const sx = x < w * 0.6 ? 1 : -1, sy = y > h * 0.3 ? -1 : 1;
      const fromX = x + sx * Math.max(rx, R * 1.36) * 0.7071, fromY = y + sy * Math.max(ry, R * 1.36) * 0.7071;
      const left = clamp(sx > 0 ? fromX + u * 0.06 : fromX - u * 0.06 - tw, pad, Math.max(pad, w - tw - pad));
      const top = clamp(sy < 0 ? fromY - u * 0.06 - th : fromY + u * 0.06, pad, Math.max(pad, h - th - pad));
      const ex = sx > 0 ? left : left + tw, ey = sy < 0 ? top + th : top;
      const leaderA = ease((p - 0.3) / 0.3), cardA = ease((p - 0.5) / 0.3);
      line(() => { c.moveTo(fromX, fromY); c.lineTo(ex, ey); c.lineTo(sx > 0 ? left + tw : left, ey); }, 0.7, CYAN, leaderA);
      if (leaderA > 0) { // a pulse travelling along the leader
        const k = (t * 0.9) % 1;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = leaderA; c.fillStyle = '#eaffff'; c.shadowColor = CYAN; c.shadowBlur = pen * 4;
        c.beginPath(); c.arc(fromX + (ex - fromX) * k, fromY + (ey - fromY) * k, pen * 1.1, 0, TAU); c.fill();
      }
      if (cardA <= 0) return;
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = cardA * 0.95; c.shadowBlur = 0;
      const fill = c.createLinearGradient(left, top, left, top + th);
      fill.addColorStop(0, 'rgba(8,40,78,.78)'); fill.addColorStop(1, 'rgba(4,18,40,.64)');
      c.fillStyle = fill; c.fillRect(left, top, tw, th);
      c.save();
      c.beginPath(); c.rect(left, top, tw, th); c.clip();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = cardA * 0.13; c.fillStyle = CYAN;
      for (let yy = top + ((t * pen * 5) % (pen * 3)); yy < top + th; yy += pen * 3) c.fillRect(left, yy, tw, pen * 0.6);
      c.restore();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = cardA * flicker; c.fillStyle = CYAN; c.shadowColor = CYAN; c.shadowBlur = pen * 4;
      c.fillRect(sx > 0 ? left : left + tw - pen * 1.2, top, pen * 1.2, th);
      // The label, with a slight pink and cyan fringe under white text.
      c.shadowBlur = 0; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tx = left + tw / 2, ty = top + th / 2 + font * 0.04;
      c.globalAlpha = cardA * 0.55; c.fillStyle = PINK; c.fillText(text, tx - pen * 0.5, ty);
      c.fillStyle = CYAN; c.fillText(text, tx + pen * 0.5, ty);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = cardA; c.fillStyle = '#fff'; c.shadowColor = CYAN; c.shadowBlur = pen * 3;
      c.fillText(text, tx, ty);
    } finally { c.restore(); }
  };
})();
