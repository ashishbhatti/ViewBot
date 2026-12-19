import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
await import('../public/holo.js');
const draw = globalThis.window.drawViewBotHolo;

// A stand-in canvas that records every drawing call.
function fakeCanvas(width = 1280, height = 720) {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => {
      calls.push([name, ...args]);
      if (name === 'measureText') return { width: [...String(args[0])].length * 12 };
      if (name === 'createLinearGradient') return { addColorStop() {} };
    },
    set: () => true,
  });
  return { width, height, getContext: () => ctx, calls, names: () => calls.map((c) => c[0]) };
}
const numbersIn = (calls) => calls.flatMap((c) => c.slice(1)).filter((a) => typeof a === 'number');

test('hologram: draws rings, brackets and the label for a valid target', () => {
  const canvas = fakeCanvas();
  draw(canvas, [412, 273, 570, 398], 'WAN', 1, 2500);
  const names = canvas.names();
  assert.equal(names[0], 'save');
  assert.equal(names.at(-1), 'restore');
  assert.ok(names.filter((n) => n === 'ellipse').length >= 10, 'target loop, ripples and three spinning rings');
  assert.ok(canvas.calls.some((c) => c[0] === 'fillText' && c[1] === 'WAN'));
  assert.equal(names.filter((n) => n === 'save').length, names.filter((n) => n === 'restore').length);
});

test('hologram: every coordinate is a finite number, at the edges and at any moment', () => {
  for (const box of [[412, 273, 570, 398], [0, 0, 20, 20], [980, 980, 1000, 1000], [0, 0, 1000, 1000], [500, 500, 501, 501]]) {
    for (const [progress, time] of [[0.01, 0], [0.4, 333], [0.75, 1e6], [1, 987654.3]]) {
      for (const size of [[1280, 720], [390, 844]]) {
        const canvas = fakeCanvas(...size);
        draw(canvas, box, 'इंटरनेट की तार यहाँ लगेगी, नीले WAN पोर्ट में', progress, time);
        const bad = numbersIn(canvas.calls).filter((n) => !Number.isFinite(n));
        assert.deepEqual(bad, [], `box ${box} progress ${progress} time ${time} size ${size}`);
      }
    }
  }
});

test('hologram: clears and draws nothing for no target, a bad box or zero progress', () => {
  for (const args of [[[], null, 0], [[412, 273, 570, 398], 'WAN', 0], [[570, 273, 412, 398], 'WAN', 1], [[1, 2, 3], 'WAN', 1], [[0, 0, 2000, 10], 'WAN', 1], ['nope', 'WAN', 1]]) {
    const canvas = fakeCanvas();
    draw(canvas, ...args, 100);
    assert.deepEqual(canvas.names(), ['save', 'setTransform', 'clearRect', 'restore']);
  }
  const canvas = fakeCanvas();
  draw(canvas, [412, 273, 570, 398], '', 1, 100); // no label: the mark is drawn, the card is not
  assert.ok(canvas.names().includes('ellipse'));
  assert.ok(!canvas.names().includes('fillText'));
});
