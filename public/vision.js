// Local color practice only. No network, prompts, filenames, or stored image geometry.
(() => {
  'use strict';
  const BLUE = 1, YELLOW = 2, DARK = 3, ORANGE = 4;

  function classify(r, g, b) {
    if (b > 110 && b > g * 1.32 && b - r > 74) return BLUE;
    if (r > 132 && g > 95 && g > r * .69 && r >= g * .92 && b < g * .48) return YELLOW;
    if (r > 158 && g < r * .655 && g > r * .17 && b < r * .39) return ORANGE;
    if (r < 156 && g < 120 && b < 138) return DARK;
    return 0;
  }

  // Region size and all target positions come from connected components in the input.
  function regions(mask, w, h) {
    const visited = new Uint8Array(mask.length), stack = new Int32Array(mask.length);
    const candidates = [];
    for (let i = 0; i < mask.length; i++) {
      const color = mask[i];
      if (visited[i] || (color !== BLUE && color !== YELLOW)) continue;
      let left = w, right = 0, top = h, bottom = 0, size = 0, end = 0;
      const add = k => {
        if (!visited[k] && mask[k] === color) {
          visited[k] = 1;
          stack[end++] = k;
        }
      };
      add(i);
      while (end) {
        const p = stack[--end], x = p % w, y = Math.floor(p / w);
        left = Math.min(x, left); right = Math.max(x + 1, right);
        top = Math.min(y, top); bottom = Math.max(y + 1, bottom); size++;
        if (x) add(p - 1);
        if (x + 1 < w) add(p + 1);
        if (y) add(p - w);
        if (y + 1 < h) add(p + w);
      }
      const width = right - left, height = bottom - top, fill = size / (width * height);
      if (height < 14 || fill < .12 || fill > .84 || !left || !top || bottom === h || right === w) continue;
      const ratio = width / height;
      if (color === BLUE ? ratio < .78 || ratio > 1.65 : ratio < 1.7 || ratio > 9) continue;
      candidates.push({color, left, right, top, bottom, height});
    }
    return candidates;
  }

  // Gaps between vertical strips of the colored housing must contain a cavity or a plug.
  function sockets(mask, w, region) {
    const {left, right, top, height, color} = region;
    const from = top + Math.round(height * .30), to = top + Math.round(height * .72);
    const result = [];
    let start = -1, shadow = 0, plug = 0;
    for (let x = left; x <= right; x++) {
      let trim = 0, dark = 0, orange = 0;
      for (let y = from; x < right && y < to; y++) {
        const pixel = mask[y * w + x];
        trim += pixel === color; dark += pixel === DARK; orange += pixel === ORANGE;
      }
      if (x < right && trim < (to - from) * .38) {
        if (start === -1) start = x;
        shadow += dark; plug += orange;
      } else if (start >= 0) {
        const width = x - start, area = (to - from) * width;
        if (width > height * .36) {
          if (width > height * 1.45 || (shadow + plug) < area * .52) return [];
          result.push({...region, left: start, right: x, occupied: plug > area * .3});
        }
        start = -1; shadow = plug = 0;
      }
    }
    return result;
  }

  function panel(image) {
    const {width, height, data} = image || {};
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 48 || height < 40 ||
        data?.length !== width * height * 4) return null;
    const stride = Math.max(1, Math.ceil(Math.max(width, height) / 768));
    const w = Math.ceil(width / stride), h = Math.ceil(height / stride), mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = 4 * (y * width + x) * stride;
        if (data[i + 3] > 210) mask[y * w + x] = classify(data[i], data[i+1], data[i+2]);
      }
    }
    const components = regions(mask, w, h);
    const blue = components.filter(r => r.color === BLUE);
    const yellow = components.filter(r => r.color === YELLOW);
    if (blue.length !== 1 || yellow.length !== 1) return null;
    const [b] = blue, [y] = yellow;
    const gap = Math.max(y.left - b.right, b.left - y.right);
    if (gap < 0 || gap > b.height || Math.abs(b.top - y.top) > b.height * .3 ||
        Math.abs(b.height - y.height) > b.height * .3) return null;
    const row = sockets(mask,w,y), single = sockets(mask,w,b);
    if (single.length !== 1 || row.length < 2 || row.length > 8) return null;
    for (let k = 1; k < row.length; k++) {
      const pitch = row[k].left - row[k - 1].left;
      if (pitch < .62 * y.height || pitch > 1.55 * y.height) return null;
    }
    return {blue: {...b, occupied: single[0].occupied}, yellow: y, row, w, h};
  }

  const numbers = [
    /\b(first|pehla|pahla|1st)\b|पहला|पहले|पहली/,
    /\b(second|doosra|dusra|2nd)\b|दूसरा|दूसरी|दूसरे/,
    /\b(third|teesra|tisra|3rd)\b|तीसरा|तीसरी|तीसरे/,
    /\b(fourth|chautha|4th)\b|चौथा|चौथी|चौथे/
  ];

  window.findPorts = function findPorts(imageData, goal, lang) {
    if (typeof goal !== 'string' || !goal.trim()) return null;
    const g = goal.toLowerCase().normalize('NFC').replace(/[०-९]/g, n => String(n.charCodeAt(0) - 2406));
    if (/\b(usb|power|reset|red|green|password|switch|not|without|nahi|working|online|connected to the internet)\b|यूएसबी|रीसेट|पावर|लाल|हरा|नहीं|चालू|चल रहा/.test(g)) return null;
    const namesPort = /\b(ports?|sockets?|jacks?|lan|wan)\b|पोर्ट|सॉकेट|लैन|जैक/.test(g);
    const colorOnly = /^(blue|yellow|neela|nila|peela|pila|नीला|पीला)[.?!। ]*$/.test(g);
    const internetLead = /\binternet\b|इंटरनेट/.test(g) && /\b(taar|wire|cable)\b|तार|केबल/.test(g);
    if (!namesPort && !colorOnly && !internetLead) return null;
    const view = panel(imageData);
    if (!view) return null;
    const {blue, yellow, row, w, h} = view;
    const isBlue = /\b(blue|neela|nila|wan|internet)\b|नील[ाेी]|इंटरनेट|डब्ल्यूएएन/.test(g);
    const isYellow = /\b(yellow|peela|pila|peele|lan)\b|पील[ाेी]|लैन/.test(g);
    const right = /\b(right|daaye|daye)\b|दाएँ|दाएं|दाहिने/.test(g);
    const left = /\b(left|baaye|baye)\b|बाएँ|बाएं|बायें/.test(g);
    const cable = /\b(cable|wire|taar)\b|तार|केबल/.test(g);
    if ((isBlue && isYellow) || (right && left)) return null;
    if (/\b(empty|free|khaali|khali)\b|खाली/.test(g) && !(cable && (right || left))) return null;
    if (isBlue && /\b(color|colour|rang)\b|रंग/.test(g) && !/\b(blue|neela|nila)\b|नील[ाेी]/.test(g)) return null;
    let area, words;
    const choose = (en,hi,hinglish) => lang === 'hi' ? hi : lang === 'hinglish' ? hinglish : en;
    if (isBlue) {
      if (left || right || numbers.some(n => n.test(g)) || /\d/.test(g)) return null;
      area = blue;
      words = choose('Here is the blue socket. Check its label.', 'नीला पोर्ट यहाँ है। इसका लेबल देखिए।', 'Blue port yahan hai. Label check karein.');
    } else if (isYellow) {
      const ordinals = numbers.flatMap((pattern,i) => pattern.test(g) ? [i] : []);
      const digits = g.match(/\d+/g) || [];
      if (ordinals.length + digits.length > 1) return null;
      if (!ordinals.length && !digits.length) {
        if (left || right || /\b(fifth|sixth|last|middle)\b|पाँचवा|आखिरी|बीच/.test(g)) return null;
        area = yellow;
        words = choose('These are the yellow sockets.', 'ये पीले पोर्ट हैं।', 'Ye yellow ports hain.');
      } else {
        const offset = ordinals[0] ?? Number(digits[0]) - 1;
        area = row[right ? row.length - 1 - offset : offset];
        if (!area) return null;
        words = choose('This is the yellow socket in that position.', 'यहाँ इस पीले पोर्ट को देखिए।', 'Yeh wala yellow port dekhiye.');
      }
    } else if (cable && /\b(port|socket)\b|पोर्ट/.test(g)) {
      const all = [...row, blue].sort((a,b) => a.left - b.left);
      const occupied = all.filter(r => r.occupied);
      if (occupied.length !== 1) return null;
      if (right || left) {
        area = all[all.indexOf(occupied[0]) + (right ? 1 : -1)];
        if (!area || area.occupied) return null;
        words = choose('This socket is beside the orange plug.', 'यह पोर्ट नारंगी प्लग के बगल में है।', 'Ye port orange plug ke paas hai.');
      } else {
        if (!/\b(plugged|which|kis|lagi|connected)\b|किस|लगी/.test(g)) return null;
        area = occupied[0];
        words = choose('The orange plug is visible here.', 'नारंगी प्लग यहाँ दिख रहा है।', 'Orange plug yahan dikh raha hai.');
      }
    } else return null;
    const box = [area.top / h, area.left / w, area.bottom / h, area.right / w].map(n => Math.round(n * 1000));
    const label = area.color === BLUE ? choose('Blue port','नीला पोर्ट','Blue port') :
      area === yellow ? choose('Yellow ports','पीले पोर्ट','Yellow ports') : choose('Yellow port','पीला पोर्ट','Yellow port');
    return {status:'guide', box, label, say:words};
  };
})();
