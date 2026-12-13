/* Statistics strand: 6 modules. Each gen() returns { html, answer, dp, tip } or a fraction answer from fracAns.
   Charts (bar chart, pictogram, pie chart, scatter graph, histogram, tree diagram) are drawn by code as sharp SVG; tables are plain HTML. */
(function (root) {
  'use strict';
  const I = root.ITEMS, { ri, pick, round, fmt, fracAns } = I, R = I.R;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const M = I.MODULES;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const sorted = a => a.slice().sort((x, y) => x - y);
  const median = a => { const s = sorted(a), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R.rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const picks = (a, k) => shuffle(a).slice(0, k);
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const list = a => a.map(fmt).join(', ');
  const par = n => n < 0 ? '(' + fmt(n) + ')' : fmt(n);
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const FRAC = ' Give your answer as a fraction in its simplest form.';
  const F = (n, d, html, tip) => Object.assign(fracAns(n, d), { html, tip });

  /* ---------- tables ---------- */
  // The first row is the heading row; with side = true the first cell of each row is a heading too.
  const table = (rows, side) => '<table class="tb">' + rows.map((r, i) => '<tr>' + r.map((c, j) => (i === 0 || (side && j === 0)) ? `<th>${c}</th>` : `<td>${c}</td>`).join('') + '</tr>').join('') + '</table>';
  const LT = '&lt;';
  const S = I.S;   // guided step builders, in items.js

  /* ---------- charts: lines, polygons and text, coloured by the page ---------- */
  const fx = x => +x.toFixed(1);
  const T = (x, y, s, a, c) => `<text x="${fx(x)}" y="${fx(y)}"${a ? ` text-anchor="${a}"` : ''}${c ? ` class="${c}"` : ''}>${s}</text>`;
  const Ln = (x1, y1, x2, y2, c) => `<line${c ? ` class="${c}"` : ''} x1="${fx(x1)}" y1="${fx(y1)}" x2="${fx(x2)}" y2="${fx(y2)}"/>`;
  const box = (x1, y1, x2, y2) => `<polygon class="bar" points="${fx(x1)},${fx(y1)} ${fx(x1)},${fx(y2)} ${fx(x2)},${fx(y2)} ${fx(x2)},${fx(y1)}"/>`;
  const ring = (cx, cy, r, a0, a1, n) => range(0, n).map(i => { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return fx(cx + r * Math.cos(t)) + ',' + fx(cy + r * Math.sin(t)); }).join(' ');
  const svg = (w, h, body, label) => `<svg class="dg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;

  function barChart(names, vals) {
    const mx = Math.max(...vals), step = mx <= 10 ? 1 : 2, top = Math.ceil(mx / step) * step;
    const x0 = 50, y0 = 190, W = 270, H = 160, n = names.length, slot = W / n, bw = slot * 0.6;
    let b = T(x0 - 8, 16, 'Frequency', 'start', 's');
    for (let v = 0; v <= top; v += step) { const y = y0 - v / top * H; b += Ln(x0, y, x0 + W, y, 'grid') + T(x0 - 8, y + 5, v, 'end', 's'); }
    names.forEach((nm, i) => { const x = x0 + slot * i + (slot - bw) / 2; b += box(x, y0, x + bw, y0 - vals[i] / top * H) + T(x + bw / 2, y0 + 20, nm, 'middle', 's'); });
    return svg(330, 222, b + Ln(x0, y0, x0 + W, y0) + Ln(x0, y0, x0, y0 - H - 6), 'Bar chart');
  }
  function pictogram(names, vals, k, unit) {
    const x0 = 112, gap = 26, sym = (x, y, half) => `<polygon points="${half ? ring(x, y, 10, 90, 270, 18) : ring(x, y, 10, 0, 360, 36)}"/>`;
    let b = '';
    names.forEach((nm, i) => { const y = 26 + 34 * i, full = Math.floor(vals[i] / k); b += T(10, y + 6, nm, 'start', 's');
      for (let j = 0; j < full; j++) b += sym(x0 + gap * j, y);
      if (vals[i] % k) b += sym(x0 + gap * full, y, true); });
    const yk = 26 + 34 * names.length + 10;
    b += Ln(10, yk - 22, 310, yk - 22, 'grid') + T(10, yk + 6, 'Key:', 'start', 's') + sym(x0, yk) + T(x0 + 18, yk + 6, `= ${k} ${unit}`, 'start', 's');
    return svg(320, yk + 22, b, 'Pictogram');
  }
  function pie(secs) {
    const cx = 170, cy = 116, r = 104; let b = `<polygon points="${ring(cx, cy, r, 0, 360, 90)}"/>`, a = -90;
    for (const s of secs) { const t = a * Math.PI / 180, m = (a + s.angle / 2) * Math.PI / 180, lx = cx + 0.6 * r * Math.cos(m), ly = cy + 0.6 * r * Math.sin(m);
      b += Ln(cx, cy, cx + r * Math.cos(t), cy + r * Math.sin(t)) + T(lx, ly - 2, s.name, 'middle', 's') + T(lx, ly + 15, s.angle + '°', 'middle', 's'); a += s.angle; }
    return svg(340, 232, b, 'Pie chart');
  }
  // Three angles from lo to 150 and a fourth from lo to 180, all multiples of step, adding to 360.
  function pieAngles(step) {
    const lo = Math.ceil(45 / step) * step, a = [0, 0, 0].map(() => step * ri(lo / step, Math.floor(150 / step))), last = 360 - sum(a);
    return last < lo || last > 180 ? null : shuffle([...a, last]);
  }
  function scatter(pts, xt, yt) {
    const x0 = 50, y0 = 196, W = 260, H = 166;
    let b = Ln(x0, y0, x0 + W, y0) + Ln(x0, y0, x0, y0 - H) + T(x0 + W / 2, y0 + 24, xt, 'middle', 's') + T(x0 - 8, 18, yt, 'start', 's');
    for (const [x, y] of pts) { const px = x0 + x / 10 * W, py = y0 - y / 10 * H; b += Ln(px - 4, py - 4, px + 4, py + 4, 'thin') + Ln(px - 4, py + 4, px + 4, py - 4, 'thin'); }
    return svg(330, 230, b, 'Scatter graph');
  }
  function histogram(cls, top, xt) {
    const x0 = 50, y0 = 196, W = 280, H = 160, sx = W / 80, sy = H / top;
    let b = T(x0 - 8, 16, 'Frequency density', 'start', 's');
    for (let v = 0; v <= top + 1e-9; v += 0.5) { const y = y0 - v * sy; b += Ln(x0, y, x0 + W, y, 'grid'); if (v % 1 === 0) b += T(x0 - 8, y + 5, v, 'end', 's'); }
    for (const c of cls) b += box(x0 + c.a * sx, y0, x0 + c.b * sx, y0 - c.fd * sy);
    for (let v = 0; v <= 80; v += 10) b += Ln(x0 + v * sx, y0, x0 + v * sx, y0 + 5, 'thin') + T(x0 + v * sx, y0 + 21, v, 'middle', 's');
    b += Ln(x0, y0, x0 + W, y0) + Ln(x0, y0, x0, y0 - H - 6) + T(x0 + W / 2, y0 + 42, xt, 'middle', 's');
    return svg(350, 246, b, 'Histogram');
  }
  // Two-stage tree for red (R) and blue (B): p = first-stage labels, q = second-stage labels [[after R], [after B]].
  function tree(p, q) {
    const b = Ln(20, 120, 126, 63) + Ln(20, 120, 126, 177) + T(140, 66, 'R', 'middle') + T(140, 186, 'B', 'middle') +
      T(66, 84, p[0], 'end') + T(66, 168, p[1], 'end') +
      Ln(154, 60, 290, 32) + Ln(154, 60, 290, 88) + Ln(154, 180, 290, 152) + Ln(154, 180, 290, 208) +
      T(215, 36, q[0][0], 'middle') + T(215, 96, q[0][1], 'middle') + T(215, 156, q[1][0], 'middle') + T(215, 216, q[1][1], 'middle') +
      T(300, 38, 'R') + T(300, 94, 'B') + T(300, 158, 'R') + T(300, 214, 'B') + T(140, 16, '1st', 'middle', 's') + T(300, 16, '2nd', 'start', 's');
    return svg(330, 232, b, 'Tree diagram');
  }

  const FRUIT = ['Apple', 'Pear', 'Mango', 'Grape', 'Kiwi', 'Lime', 'Plum', 'Peach'];
  const TRANS = [{ n: 'Walk', p: 'walk' }, { n: 'Bus', p: 'go by bus' }, { n: 'Car', p: 'go by car' }, { n: 'Bike', p: 'cycle' }, { n: 'Train', p: 'go by train' }];

  M['s-data'] = [
    SK('bar-read', 'S7', 'Read a bar chart', () => {
      const n = ri(4, 5), names = picks(FRUIT, n), vals = names.map(() => ri(1, 20)), ch = barChart(names, vals), k = pick(['one', 'total', 'diff']), lead = 'The bar chart shows the favourite fruit of some students. ';
      if (k === 'one') { const i = ri(0, n - 1); return { html: lead + `How many students chose ${names[i]}?` + ch, answer: vals[i], dp: 0, tip: `Read across from the top of the ${names[i]} bar to the frequency scale.` }; }
      if (k === 'total') return { html: lead + 'How many students were asked altogether?' + ch, answer: sum(vals), dp: 0, tip: `Add the heights of all the bars: ${vals.join(' + ')}.` };
      const [i, j] = picks(range(0, n - 1), 2); if (vals[i] === vals[j]) return null;
      const [a, c] = vals[i] > vals[j] ? [i, j] : [j, i];
      return { html: lead + `How many more students chose ${names[a]} than ${names[c]}?` + ch, answer: vals[a] - vals[c], dp: 0, tip: `${names[a]} is ${vals[a]} and ${names[c]} is ${vals[c]}, so ${vals[a]} − ${vals[c]}.` };
    }),
    SK('pictogram', 'S7', 'Read a pictogram', () => {
      const k = pick([2, 4, 10]), n = ri(3, 4), t = picks(TRANS, n), vals = t.map(() => ri(1, 13) * k / 2), ch = pictogram(t.map(x => x.n), vals, k, 'students'), lead = 'The pictogram shows how some students travel to school. ';
      if (R.rnd() < 0.7) { const i = ri(0, n - 1); return { html: lead + `How many students ${t[i].p}?` + ch, answer: vals[i], dp: 0, tip: `Each circle is ${k} students and a half circle is ${k / 2}.` }; }
      return { html: lead + 'How many students are shown altogether?' + ch, answer: sum(vals), dp: 0, tip: `Each circle is ${k} students and a half circle is ${k / 2}. Add the rows: ${vals.join(' + ')}.` };
    }),
    SK('two-way', 'S8', 'Two-way tables', () => {
      const cols = picks(['Football', 'Tennis', 'Swimming', 'Running'], 3), g = [0, 1].map(() => cols.map(() => ri(3, 15))), rt = g.map(sum), ct = [0, 1, 2].map(j => g[0][j] + g[1][j]);
      const r = ri(0, 1), c = ri(0, 2), useCol = R.rnd() < 0.5, cell = (i, j) => (i === r && j === c) ? '?' : g[i][j];
      const rows = [['', ...cols, 'Total'], ...[0, 1].map(i => ['Year ' + (7 + i), ...[0, 1, 2].map(j => cell(i, j)), (useCol && i === r) ? '' : rt[i]]), ['Total', ...ct, rt[0] + rt[1]]];
      const tip = useCol ? `Use the ${cols[c]} column: ${ct[c]} − ${g[1 - r][c]}.` : `Use the Year ${7 + r} row: ${rt[r]} − ${g[r].filter((_, j) => j !== c).join(' − ')}.`;
      return { html: 'The two-way table shows the sport chosen by students in Year 7 and Year 8. Find the number marked ?.' + table(rows, true), answer: g[r][c], dp: 0, tip };
    }),
    SK('pie-angle', 'S8', 'Work out pie chart angles', () => {
      const tot = pick([24, 30, 36, 40, 45, 60, 72, 90, 120]), t = picks(TRANS, 4), f = [0, 0, 0].map(() => ri(2, tot / 2)), last = tot - sum(f);
      if (last < 2) return null; f.push(last);
      const i = ri(0, 3), each = 360 / tot;
      return { html: `${tot} students were asked how they travel to school. Find the angle for ${t[i].n} in a pie chart of the results.` + table([['Transport', ...t.map(x => x.n)], ['Frequency', ...f]], true),
        answer: f[i] * each, dp: 0, tip: `Each student gets 360 ÷ ${tot} = ${each}°, so ${t[i].n} gets ${f[i]} × ${each}°.`, steps: [
          S.num(`The whole pie is 360° for ${tot} students. Degrees for each student = 360 ÷ ${tot} =`, each, [each * 2, 360 - tot, each + 1]),
          S.num(`${t[i].n}: ${f[i]} × ${each}° =`, f[i] * each, [f[i] + each, f[i] * each / 2, f[i]])] };
    }),
    SK('pie-freq', 'S9', 'Read a pie chart', () => {
      const a = pieAngles(15); if (!a) return null;
      const t = picks(TRANS, 4), tot = pick([24, 48, 72, 96, 120, 240]), i = ri(0, 3);
      return { html: `The pie chart shows how ${tot} students travel to school. How many students ${t[i].p}?` + pie(t.map((x, j) => ({ name: x.n, angle: a[j] }))),
        answer: a[i] * tot / 360, dp: 0, tip: `${t[i].n} is ${a[i]}° out of 360°: ${a[i]} ÷ 360 × ${tot}.`, steps: [
          S.num(`${t[i].n} is ${a[i]}° out of 360°. First, ${a[i]} × ${tot} =`, a[i] * tot, [a[i] + tot, a[i] * 360, a[i] * tot / 2]),
          S.num(`Now divide by 360: ${a[i] * tot} ÷ 360 =`, a[i] * tot / 360, [a[i], a[i] * tot / 180, a[i] * tot / 360 + 1])] };
    }),
    SK('stem-leaf', 'S9', 'Stem-and-leaf diagrams', () => {
      const n = pick([11, 13, 15]), lo = ri(1, 5), d = range(1, n).map(() => ri(lo * 10, lo * 10 + 39)), s = sorted(d), med = R.rnd() < 0.5;
      const rows = range(lo, lo + 3).map(st => `<tr><th>${st}</th><td class="lv">${s.filter(v => Math.floor(v / 10) === st).map(v => v % 10).join(' ')}</td></tr>`).join('');
      const ex = s[0], key = `<small>Key: ${Math.floor(ex / 10)} | ${ex % 10} means ${ex}</small>`;
      return { html: `The stem-and-leaf diagram shows the marks of ${n} students. Find the ${med ? 'median' : 'range'} of the marks.<table class="tb sl">${rows}</table>${key}`,
        answer: med ? median(d) : s[n - 1] - s[0], dp: 0, tip: med ? `The leaves are already in order. The median is the ${ord((n + 1) / 2)} value.` : `Highest − lowest: ${s[n - 1]} − ${s[0]}.` };
    }),
    SK('grouped-read', 'C', 'Grouped frequency tables', () => {
      const w = pick([5, 10]), st = pick([0, 10, 20, 40]), f = range(1, 5).map(() => ri(1, 15)), tot = sum(f), j = ri(1, 4), bd = st + j * w;
      const tb = table([['Mass (m kg)', 'Frequency'], ...f.map((x, i) => [`${st + i * w} ${LT} m ≤ ${st + (i + 1) * w}`, x])]), lead = `The table shows the masses of ${tot} parcels. `;
      if (R.rnd() < 0.5) return { html: lead + `How many parcels have a mass of more than ${bd} kg?` + tb, answer: sum(f.slice(j)), dp: 0, tip: `Add the frequencies of the classes above ${bd} kg: ${f.slice(j).join(' + ')}.` };
      const k = sum(f.slice(0, j));
      return { html: lead + `What percentage of the parcels have a mass of ${bd} kg or less? Give your answer to 1 decimal place.` + tb, answer: round(100 * k / tot, 1), dp: 1, tip: `${k} of the ${tot} parcels are ${bd} kg or less: ${k} ÷ ${tot} × 100.` };
    }),
    SK('pie-percent', 'C', 'Pie charts and percentages', () => {
      const a = pieAngles(18); if (!a) return null;
      const t = picks(TRANS, 4), i = ri(0, 3);
      return { html: `The pie chart shows how some students travel to school. What percentage of the students ${t[i].p}?` + pie(t.map((x, j) => ({ name: x.n, angle: a[j] }))),
        answer: a[i] / 3.6, dp: 1, tip: `${a[i]}° out of 360°: ${a[i]} ÷ 360 × 100.` };
    })
  ];

  M['s-averages'] = [
    SK('mmmr', 'S7', 'Mean, median, mode and range', () => {
      const n = pick([5, 7, 9]), k = pick(['mean', 'median', 'mode', 'range']); let d;
      if (k === 'mode') { const m = ri(2, 20); d = shuffle([m, m, ...picks(range(1, 25).filter(v => v !== m), n - 2)]); }
      else d = range(1, n).map(() => ri(1, 25));
      if (k === 'mean') { const r = sum(d) % n; if (r) { d[n - 1] -= r; if (d[n - 1] < 1) d[n - 1] += n; } }
      const s = sorted(d), html = `Here are ${n} numbers: ${list(d)}. Find the ${k}.`;
      if (k === 'mean') return { html, answer: sum(d) / n, dp: 0, tip: `Add them up (${sum(d)}) and divide by ${n}.` };
      if (k === 'median') return { html, answer: median(d), dp: 0, tip: `In order: ${list(s)}. The median is the middle one.` };
      if (k === 'mode') return { html, answer: d.find((v, i) => d.indexOf(v) !== i), dp: 0, tip: 'The mode is the number that appears most often.' };
      return { html, answer: s[n - 1] - s[0], dp: 0, tip: `Largest − smallest: ${s[n - 1]} − ${s[0]}.` };
    }),
    SK('median-even', 'S8', 'Median of an even number of values', () => {
      const n = pick([6, 8]), d = range(1, n).map(() => ri(1, 30)), s = sorted(d);
      return { html: `Find the median of these ${n} numbers: ${list(d)}.`, answer: median(d), dp: 1, tip: `In order: ${list(s)}. The median is halfway between ${s[n / 2 - 1]} and ${s[n / 2]}.` };
    }),
    SK('freq-mean', 'S8', 'Mean from a frequency table', () => {
      const xs = range(0, 5), f = xs.map(() => ri(1, 12)), tot = sum(f), s = sum(xs.map((x, i) => x * f[i]));
      return { html: 'The table shows the number of pets owned by some students. Find the mean number of pets. Give your answer to 2 decimal places.' + table([['Pets', ...xs], ['Frequency', ...f]], true),
        answer: round(s / tot, 2), dp: 2, tip: `Multiply each number of pets by its frequency and add: ${s}. Divide by the total frequency, ${tot}.`, steps: [
          S.num('How many students are there altogether? Add the frequencies:', tot, [sum(xs), 6, tot + 1]),
          S.num('How many pets altogether? Multiply each number of pets by its frequency and add:', s, [sum(f.map((x, i) => x + xs[i])), sum(xs), tot * 5]),
          S.dec(`Mean = ${s} ÷ ${tot}. To 2 decimal places:`, s / tot, 2, [tot / s, s / 6, sum(xs) / 6])] };
    }),
    SK('missing-value', 'S9', 'Find a missing value from the mean', () => {
      const n = ri(4, 7), m = ri(8, 20), d = range(1, n - 1).map(() => ri(m - 7, m + 7)), last = n * m - sum(d);
      if (last < 0 || last > 40) return null;
      return { html: `The mean of ${n} numbers is ${m}. ${n - 1} of the numbers are ${list(d)}. Find the other number.`, answer: last, dp: 0, tip: `The ${n} numbers add up to ${n} × ${m} = ${n * m}. Take away the ones you know (${sum(d)}).`, steps: [
          S.num(`All ${n} numbers add up to ${n} × ${m} =`, n * m, [n + m, (n - 1) * m, n * m + m]),
          S.num(`The ${n - 1} you know add up to`, sum(d), [sum(d) + 1, n * m, sum(d) - d[0]]),
          S.num(`The other number = ${n * m} − ${sum(d)} =`, last, [n * m + sum(d), m, last + 1])] };
    }),
    SK('new-mean', 'S9', 'Mean after adding a value', () => {
      const n = ri(4, 12), m = ri(3, 15), x = ri(1, 30); if (x === m) return null;
      return { html: `The mean mass of ${n} parcels is ${m} kg. Another parcel of ${x} kg is added. Find the new mean mass, to 2 decimal places.`, answer: round((n * m + x) / (n + 1), 2), dp: 2,
        tip: `The ${n} parcels have a total mass of ${n} × ${m} = ${n * m} kg. Add ${x} kg and divide by ${n + 1}.`, steps: [
          S.num(`Total mass of the ${n} parcels = ${n} × ${m} =`, n * m, [n + m, (n + 1) * m, n * m + x]),
          S.num(`Add the new parcel: ${n * m} + ${x} =`, n * m + x, [n * m, n * m - x, m + x]),
          S.dec(`There are now ${n + 1} parcels. New mean = ${n * m + x} ÷ ${n + 1}. To 2 decimal places:`, (n * m + x) / (n + 1), 2, [(n * m + x) / n, (m + x) / 2, (n * m + x) / (n + 2)])] };
    }),
    SK('freq-median', 'C', 'Median from a frequency table', () => {
      const xs = range(1, 6), f = xs.map(() => ri(1, 10)); if (sum(f) % 2 === 0) f[0]++;
      const tot = sum(f), pos = (tot + 1) / 2; let c = 0, ans = 0; for (let i = 0; i < 6; i++) { c += f[i]; if (c >= pos) { ans = xs[i]; break; } }
      return { html: 'The table shows the number of goals scored in some matches. Find the median number of goals.' + table([['Goals', ...xs], ['Frequency', ...f]], true),
        answer: ans, dp: 0, tip: `There are ${tot} matches, so the median is the ${ord(pos)} value. Add up the frequencies until you reach it.` };
    }),
    SK('grouped-mean', 'C', 'Estimate the mean from grouped data', () => {
      const w = 10, st = pick([0, 10, 20]), f = range(1, 5).map(() => ri(1, 12)), mids = f.map((_, i) => st + i * w + w / 2), s = sum(mids.map((x, i) => x * f[i])), tot = sum(f);
      return { html: 'The table shows the times some students took to finish a puzzle. Work out an estimate of the mean time. Give your answer to 1 decimal place.' +
          table([['Time (t minutes)', 'Frequency'], ...f.map((x, i) => [`${st + i * w} ${LT} t ≤ ${st + (i + 1) * w}`, x])]),
        answer: round(s / tot, 1), dp: 1, tip: `Use the midpoints ${mids.join(', ')}. Multiply each by its frequency and add (${s}), then divide by ${tot}.`, steps: [
          S.num(`What is the midpoint of the first group, ${st} < t ≤ ${st + w}?`, mids[0], [st + w, st, w]),
          S.num(`Multiply each midpoint (${mids.join(', ')}) by its frequency and add:`, s, [sum(f.map((x, i) => x * (st + (i + 1) * w))), sum(mids), s + tot]),
          S.num('Total frequency =', tot, [5, tot + 1, sum(mids)]),
          S.dec(`Estimate of the mean = ${s} ÷ ${tot}. To 1 decimal place:`, s / tot, 1, [s / 5, tot / s * 100, sum(mids) / 5])] };
    }),
    SK('combined-mean', 'C', 'Mean of two groups together', () => {
      const n1 = ri(10, 30), n2 = ri(10, 30), m1 = ri(40, 80), m2 = ri(40, 80); if (m1 === m2) return null; const T = n1 * m1 + n2 * m2;
      return { html: `Class A has ${n1} students with a mean mark of ${m1}. Class B has ${n2} students with a mean mark of ${m2}. Find the mean mark of all ${n1 + n2} students, to 2 decimal places.`,
        answer: round(T / (n1 + n2), 2), dp: 2, tip: `Total marks: ${n1} × ${m1} + ${n2} × ${m2} = ${T}. Divide by ${n1 + n2}.`, steps: [
          S.num(`Class A's total marks = ${n1} × ${m1} =`, n1 * m1, [n1 + m1, n2 * m1, n1 * m2]),
          S.num(`Class B's total marks = ${n2} × ${m2} =`, n2 * m2, [n2 + m2, n1 * m2, n2 * m1]),
          S.dec(`Mean of everyone = (${n1 * m1} + ${n2 * m2}) ÷ ${n1 + n2}. To 2 decimal places:`, T / (n1 + n2), 2, [(m1 + m2) / 2, T / 2, T / (n1 + n2 + 1)])] };
    }),
    SK('iqr', 'E', 'Quartiles and interquartile range', () => {
      const n = pick([11, 15]), d = range(1, n).map(() => ri(10, 60)), s = sorted(d), q = (n + 1) / 4, lq = s[q - 1], uq = s[3 * q - 1];
      const k = pick(['iqr', 'lq', 'uq']), word = { iqr: 'interquartile range', lq: 'lower quartile', uq: 'upper quartile' }[k];
      const q1 = S.num(`Put the numbers in order. The lower quartile is the ${ord(q)} value:`, lq, [s[q], s[q - 2], d[q - 1]]), q3 = S.num(`The upper quartile is the ${ord(3 * q)} value:`, uq, [s[3 * q], s[3 * q - 2], d[3 * q - 1]]);
      return { html: `Here are ${n} numbers: ${list(d)}. Find the ${word}.`, answer: k === 'iqr' ? uq - lq : k === 'lq' ? lq : uq, dp: 0,
        tip: `In order: ${list(s)}. The lower quartile is the ${ord(q)} value (${lq}) and the upper quartile is the ${ord(3 * q)} value (${uq}).`,
        steps: k === 'iqr' ? [q1, q3, S.num(`Interquartile range = ${uq} − ${lq} =`, uq - lq, [uq + lq, s[n - 1] - s[0], uq - lq + 1])] : undefined };
    }),
    SK('mean-algebra', 'E', 'Mean with algebra', () => {
      const k = ri(3, 4), terms = range(1, k).map(() => ({ a: pick([1, 1, 2, 3]), c: ri(-5, 8) })), x = ri(2, 12), A = sum(terms.map(t => t.a)), C = sum(terms.map(t => t.c)), tot = A * x + C;
      if (tot % k || tot <= 0) return null;
      const ts = t => (t.a === 1 ? 'x' : t.a + 'x') + (t.c > 0 ? ' + ' + t.c : t.c < 0 ? ' − ' + -t.c : ''), m = tot / k, cs = C > 0 ? ' + ' + C : C < 0 ? ' − ' + -C : '';
      return { html: `The mean of ${and(terms.map(ts))} is ${fmt(m)}. Find x.`, answer: x, dp: 0,
        tip: `Added together they make ${A}x${cs}. This equals ${k} × ${par(m)} = ${fmt(tot)}, so solve for x.`, steps: [
          S.num(`There are ${k} expressions, so they add up to ${k} × ${fmt(m)} =`, tot, [m, tot + k, k + m]),
          S.eq(`Add the expressions and set them equal to ${fmt(tot)}:`, `${A}x${cs} = ${fmt(tot)}`, [`${A}x${cs} = ${fmt(m)}`, `${A + 1}x${cs} = ${fmt(tot)}`, `${k}x${cs} = ${fmt(tot)}`]),
          ...(C ? [S.eq(`${C > 0 ? 'Subtract ' + C + ' from' : 'Add ' + -C + ' to'} both sides:`, `${A}x = ${fmt(tot - C)}`, [`${A}x = ${fmt(tot + C)}`, `${A}x = ${fmt(tot)}`])] : []),
          S.num(`x = ${fmt(tot - C)} ÷ ${A} =`, x, [tot - C - A, (tot - C) * A, x + 1])] };
    })
  ];

  const PAIRS = {
    1: [['Hours of revision', 'Test mark'], ['Height', 'Shoe size'], ['Temperature', 'Ice creams sold'], ['Age of a tree', 'Height of the tree']],
    '-1': [['Age of a car', 'Value of the car'], ['Temperature', 'Cost of heating'], ['Speed', 'Journey time'], ['Height above sea level', 'Air temperature']],
    0: [['Shoe size', 'Test mark'], ['House number', 'Height'], ['Day of the month', 'Rainfall'], ['Hair length', 'Test mark']]
  };
  const CORR = ' Type 1 for positive, −1 for negative or 0 for no correlation.';
  const corrTip = t => t === 1 ? 'As one goes up, the other goes up: positive correlation.' : t === -1 ? 'As one goes up, the other goes down: negative correlation.' : 'There is no pattern linking them: no correlation.';
  function corrR(p) { const n = p.length, mx = sum(p.map(a => a[0])) / n, my = sum(p.map(a => a[1])) / n; let sxy = 0, sxx = 0, syy = 0;
    for (const [x, y] of p) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; } return sxy / Math.sqrt(sxx * syy); }

  M['s-scatter'] = [
    SK('corr-type', 'S8', 'Type of correlation', () => {
      const t = pick([1, -1, 0]), [xt, yt] = pick(PAIRS[t]);
      const pts = range(1, 12).map(() => { const x = ri(5, 95) / 10, y = t ? 5 + t * 0.75 * (x - 5) + (R.rnd() - 0.5) * 2.4 : ri(5, 95) / 10; return [x, Math.min(9.5, Math.max(0.5, y))]; });
      // Keep crosses apart so each one can be seen on its own.
      if (pts.some((p, i) => pts.some((q, j) => j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6))) return null;
      const r = corrR(pts); if (t ? t * r < 0.75 : Math.abs(r) > 0.2) return null;
      return { html: `The scatter graph shows ${yt.toLowerCase()} against ${xt.toLowerCase()}. What type of correlation does it show?${CORR}` + scatter(pts, xt, yt), answer: t, dp: 0, tip: corrTip(t) };
    }),
    SK('corr-context', 'S8', 'Correlation in context', () => {
      const t = pick([1, -1, 0]), [a, b] = pick(PAIRS[t]);
      return { html: `What type of correlation would you expect between ${a.toLowerCase()} and ${b.toLowerCase()}?${CORR}`, answer: t, dp: 0, tip: corrTip(t) };
    }),
    SK('lobf-estimate', 'S9', 'Estimate from a line of best fit', () => {
      const m = pick([0.5, 1.5, 2, 3, -0.5, -1, -2]), x1 = ri(1, 5), y1 = ri(20, 40), dx = pick([4, 6, 8]), x2 = x1 + dx, y2 = y1 + m * dx, d = ri(1, dx - 1);
      return { html: `A line of best fit passes through the points (${x1}, ${y1}) and (${x2}, ${fmt(y2)}). Use the line to estimate y when x = ${x1 + d}.`, answer: y1 + m * d, dp: 1,
        tip: `The gradient is (${fmt(y2)} − ${y1}) ÷ (${x2} − ${x1}) = ${fmt(m)}. From x = ${x1} go ${d} along, so y = ${y1} + ${par(m)} × ${d}.` };
    }),
    SK('mean-point', 'S9', 'The mean point', () => {
      const xs = range(1, 5).map(() => ri(1, 20)), ys = range(1, 5).map(() => ri(10, 60)), v = pick(['x', 'y']), d = v === 'x' ? xs : ys;
      return { html: `A line of best fit passes through the mean point of the data. Find the mean of the ${v} values.` + table([['x', ...xs], ['y', ...ys]], true),
        answer: sum(d) / 5, dp: 1, tip: `Add the ${v} values (${sum(d)}) and divide by 5.` };
    }),
    SK('lobf-gradient', 'C', 'Gradient of a line of best fit', () => {
      const x1 = ri(0, 10), x2 = x1 + ri(3, 12), y1 = ri(10, 50), y2 = ri(10, 50); if (y1 === y2) return null; const dy = y2 - y1, dx = x2 - x1;
      return { html: `A line of best fit passes through (${x1}, ${y1}) and (${x2}, ${y2}). Find its gradient, to 2 decimal places.`, answer: round(dy / dx, 2), dp: 2,
        tip: `Gradient = change in y ÷ change in x = (${y2} − ${y1}) ÷ (${x2} − ${x1}).`, steps: [
          S.num(`Change in y = ${y2} − ${y1} =`, dy, [-dy, y2 + y1, dx]),
          S.num(`Change in x = ${x2} − ${x1} =`, dx, [-dx, x2 + x1, dy]),
          S.dec(`Gradient = ${fmt(dy)} ÷ ${dx}. To 2 decimal places:`, dy / dx, 2, [dx / dy, -dy / dx, dy * dx])] };
    }),
    SK('lobf-equation', 'C', 'Equation of a line of best fit', () => {
      const m = pick([0.5, 1.5, 2, 2.5, 3, -0.5, -1.5, -2]), mx = ri(2, 15), my = ri(20, 60), c = my - m * mx;
      return { html: `A line of best fit has gradient ${fmt(m)} and passes through the mean point (${mx}, ${my}). Its equation is y = ${fmt(m)}x + c. Find c.`, answer: c, dp: 2,
        tip: `Put the mean point in: ${my} = ${fmt(m)} × ${mx} + c, so c = ${my} − ${par(m * mx)}.` };
    })
  ];

  // Equal classes of width 10 from 0: frequencies f, and the class labels for t.
  const tClass = (i, w, st) => `${st + i * w} ${LT} t ≤ ${st + (i + 1) * w}`;
  const HIST = [[10, 10, 20, 40], [20, 10, 10, 20, 20], [10, 20, 20, 30], [10, 10, 10, 20, 30], [20, 20, 40], [10, 30, 20, 20]];
  M['s-cumfreq'] = [
    SK('cf-table', 'E', 'Cumulative frequency', () => {
      const f = range(1, 6).map(() => ri(2, 20)), j = ri(2, 5);
      return { html: `The table shows how long some people waited at a bank. Find the cumulative frequency for t ≤ ${j * 10}.` + table([['Time (t minutes)', 'Frequency'], ...f.map((x, i) => [tClass(i, 10, 0), x])]),
        answer: sum(f.slice(0, j)), dp: 0, tip: `Add the frequencies up to ${j * 10} minutes: ${f.slice(0, j).join(' + ')}.` };
    }),
    SK('cf-count', 'E', 'Use a cumulative frequency table', () => {
      const f = range(1, 6).map(() => ri(2, 20)), cf = f.map((_, i) => sum(f.slice(0, i + 1))), n = cf[5], tb = table([['Time (t minutes)', 'Cumulative frequency'], ...cf.map((c, i) => [`t ≤ ${(i + 1) * 10}`, c])]);
      const lead = `The table shows the cumulative frequencies of the times ${n} people waited at a bank. `;
      if (R.rnd() < 0.5) { const j = ri(1, 4); return { html: lead + `How many people waited more than ${j * 10} minutes?` + tb, answer: n - cf[j - 1], dp: 0, tip: `${cf[j - 1]} people waited ${j * 10} minutes or less, so ${n} − ${cf[j - 1]}.` }; }
      const [a, b] = sorted(picks(range(1, 6), 2));
      return { html: lead + `How many people waited more than ${a * 10} minutes but no more than ${b * 10} minutes?` + tb, answer: cf[b - 1] - cf[a - 1], dp: 0, tip: `${cf[b - 1]} − ${cf[a - 1]}.` };
    }),
    SK('cf-positions', 'E', 'Median and quartiles on a cumulative frequency graph', () => {
      const n = 4 * ri(10, 50), k = pick(['median', 'lower quartile', 'upper quartile']), v = k === 'median' ? n / 2 : k === 'lower quartile' ? n / 4 : 3 * n / 4;
      return { html: `A cumulative frequency graph shows ${n} values. To estimate the ${k}, which cumulative frequency do you read across from?`, answer: v, dp: 0,
        tip: k === 'median' ? `Half of ${n}.` : k === 'lower quartile' ? `A quarter of ${n}.` : `Three quarters of ${n}.` };
    }),
    SK('hist-fd', 'E', 'Frequency density', () => {
      const bd = pick([[0, 10, 15, 20, 30, 50], [0, 5, 10, 20, 40, 60], [20, 30, 35, 40, 50, 80]]), f = range(1, 5).map(() => ri(2, 30)), i = ri(0, 4), w = bd[i + 1] - bd[i];
      return { html: `The table shows the heights of some plants. A histogram is drawn. Find the frequency density for the class ${bd[i]} ${LT} h ≤ ${bd[i + 1]}.` +
          table([['Height (h cm)', 'Frequency'], ...f.map((x, j) => [`${bd[j]} ${LT} h ≤ ${bd[j + 1]}`, x])]),
        answer: round(f[i] / w, 2), dp: 2, tip: `Frequency density = frequency ÷ class width = ${f[i]} ÷ ${w}.`, steps: [
          S.num(`Class width = ${bd[i + 1]} − ${bd[i]} =`, w, [bd[i + 1], bd[i + 1] + bd[i], (bd[i + 1] + bd[i]) / 2]),
          S.dec(`Frequency density = frequency ÷ class width = ${f[i]} ÷ ${w}. To 2 decimal places:`, f[i] / w, 2, [w / f[i], f[i] * w, f[i] / bd[i + 1]])] };
    }),
    SK('hist-freq', 'E', 'Read a histogram', () => {
      const ws = pick(HIST); let a = 0; const cls = ws.map(w => { const c = { a, b: a + w, fd: ri(1, 8) / 2 }; a += w; return c; });
      const top = Math.max(1, Math.ceil(Math.max(...cls.map(c => c.fd)))), ch = histogram(cls, top, 'Time (minutes)'), lead = 'The histogram shows how long some people waited at a bank. ';
      if (R.rnd() < 0.7) { const c = pick(cls), w = c.b - c.a; return { html: lead + `How many people waited more than ${c.a} minutes and up to ${c.b} minutes?` + ch, answer: c.fd * w, dp: 0, tip: `Frequency = frequency density × class width = ${c.fd} × ${w}.`, steps: [
          S.num(`Class width = ${c.b} − ${c.a} =`, w, [c.b, c.b + c.a, w + 1]),
          S.dec(`Read the frequency density from the height of that bar:`, c.fd, 1, [c.fd + 0.5, c.fd * 2, c.fd - 0.5 || c.fd + 1]),
          S.num(`Frequency = ${fmt(c.fd)} × ${w} =`, c.fd * w, [c.fd + w, c.fd * w + w, c.fd])] }; }
      const fs = cls.map(c => c.fd * (c.b - c.a));
      return { html: lead + 'How many people are shown altogether?' + ch, answer: sum(fs), dp: 0, tip: `Work out frequency density × class width for each bar and add: ${cls.map(c => c.fd + ' × ' + (c.b - c.a)).join(' + ')}.`, steps: [
          ...cls.map((c, j) => S.num(`Bar ${j + 1}, from ${c.a} to ${c.b}: frequency density × width = ${fmt(c.fd)} × ${c.b - c.a} =`, fs[j], [c.fd + c.b - c.a, c.fd, c.b - c.a])),
          S.num(`Add them: ${fs.join(' + ')} =`, sum(fs), [sum(cls.map(c => c.fd)), sum(fs) + 1, sum(fs) - fs[0]])] };
    })
  ];

  const COL = ['red', 'blue', 'green', 'yellow'];
  M['s-probability'] = [
    SK('single', 'S7', 'Probability of one event', () => {
      const k = ri(2, 3), c = picks(COL, k), n = c.map(() => ri(1, 9)), tot = sum(n), i = ri(0, k - 1), not = R.rnd() < 0.3, num = not ? tot - n[i] : n[i];
      return F(num, tot, `A bag has ${and(c.map((x, j) => n[j] + ' ' + x))} counters. One counter is taken at random. Find the probability that it is ${not ? 'not ' : ''}${c[i]}.${FRAC}`,
        `There are ${tot} counters and ${num} of them ${num === 1 ? 'is' : 'are'} ${not ? 'not ' : ''}${c[i]}, so ${num}/${tot}.`);
    }),
    SK('complement', 'S7', 'Probability of an event not happening', () => {
      const p = ri(1, 99) / 100;
      return { html: `The probability that a train is late is ${p}. Find the probability that it is not late.`, answer: round(1 - p, 2), dp: 2, tip: `The probabilities add up to 1: 1 − ${p}.` };
    }),
    SK('missing-prob', 'S8', 'Probabilities add up to 1', () => {
      const c = picks(COL, 4), p = [0, 0, 0].map(() => ri(1, 8) * 0.05), x = round(1 - sum(p), 2); if (x < 0.05 || x > 0.5) return null;
      const j = ri(0, 3), row = p.map(v => round(v, 2)); row.splice(j, 0, 'x');
      return { html: 'A spinner can land on four colours. The table shows the probabilities. Find x.' + table([['Colour', ...c.map(s => s[0].toUpperCase() + s.slice(1))], ['Probability', ...row]], true),
        answer: x, dp: 2, tip: `The four probabilities add up to 1: x = 1 − (${p.map(v => round(v, 2)).join(' + ')}).` };
    }),
    SK('expected', 'S8', 'Expected number of outcomes', () => {
      if (R.rnd() < 0.4) { const n = 6 * ri(5, 50); return { html: `A fair six-sided dice is rolled ${n} times. How many times would you expect it to land on 6?`, answer: n / 6, dp: 0, tip: `The probability of a 6 is 1/6, so 1/6 of ${n}.` }; }
      const p = pick([0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.45, 0.6]), n = pick([20, 40, 60, 80, 100, 120, 200, 300, 500]), e = round(p * n, 6); if (e % 1) return null;
      return { html: `The probability that a spinner lands on red is ${p}. It is spun ${n} times. How many times would you expect it to land on red?`, answer: e, dp: 0, tip: `${p} × ${n}.` };
    }),
    SK('or-rule', 'S8', 'Either one event or another', () => {
      const c = picks(COL, 2), a = ri(1, 7) * 0.05, b = ri(1, 7) * 0.05;
      return { html: `A spinner lands on ${c[0]} with probability ${round(a, 2)} and on ${c[1]} with probability ${round(b, 2)}. Find the probability that it lands on ${c[0]} or ${c[1]}.`,
        answer: round(a + b, 2), dp: 2, tip: `It cannot land on both at once, so add: ${round(a, 2)} + ${round(b, 2)}.` };
    }),
    SK('rel-freq', 'S9', 'Relative frequency', () => {
      const n = pick([20, 25, 50, 100, 200]), k = ri(1, n - 1);
      return { html: `A drawing pin is dropped ${n} times. It lands point up ${k} times. Find the relative frequency of landing point up, as a decimal.`, answer: round(k / n, 3), dp: 3, tip: `${k} ÷ ${n}.` };
    }),
    SK('sample-space', 'S9', 'Sample space for two dice', () => {
      const all = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) all.push([a, b]);
      const k = pick(['sum', 'more', 'double']);
      if (k === 'double') return F(6, 36, `Two fair six-sided dice are rolled. Find the probability of getting a double.${FRAC}`, 'There are 36 equally likely outcomes and 6 of them are doubles.');
      const s = k === 'sum' ? ri(2, 12) : ri(6, 10), c = all.filter(([a, b]) => k === 'sum' ? a + b === s : a + b > s).length;
      return F(c, 36, `Two fair six-sided dice are rolled and their scores are added. Find the probability that the total is ${k === 'sum' ? s : 'more than ' + s}.${FRAC}`,
        `There are 36 equally likely outcomes. ${c} of them give a total ${k === 'sum' ? 'of ' + s : 'more than ' + s}.`);
    }),
    SK('indep', 'C', 'Independent events', () => {
      const a = ri(1, 9) / 10, b = ri(1, 9) / 10, both = R.rnd() < 0.6;
      return { html: `The probability that Sam is late for school is ${a}. The probability that Kim is late is ${b}. These are independent. Find the probability that ${both ? 'both are late' : 'neither is late'}.`,
        answer: round(both ? a * b : (1 - a) * (1 - b), 2), dp: 2, tip: both ? `Multiply: ${a} × ${b}.` : `Not late: ${round(1 - a, 1)} and ${round(1 - b, 1)}. Multiply them.` };
    }),
    SK('venn', 'C', 'Probability from a Venn situation', () => {
      const N = ri(25, 40), A = ri(8, 20), B = ri(6, 18), both = ri(1, Math.min(A, B) - 1), either = A + B - both; if (either >= N) return null;
      const k = pick(['neither', 'only', 'either']), num = k === 'neither' ? N - either : k === 'only' ? A - both : either, w = { neither: 'neither language', only: 'French but not Spanish', either: 'at least one of the two languages' }[k];
      return F(num, N, `In a group of ${N} students, ${A} study French, ${B} study Spanish and ${both} ${both === 1 ? 'studies' : 'study'} both. One student is chosen at random. Find the probability that they study ${w}.${FRAC}`,
        k === 'neither' ? `${A} + ${B} − ${both} = ${either} study at least one, so ${N - either} study neither.` : k === 'only' ? `${A} − ${both} = ${A - both} study French only.` : `${A} + ${B} − ${both} = ${either}. Take off the ${both} once so they are not counted twice.`);
    })
  ];

  M['s-combined'] = [
    SK('two-spinners', 'S9', 'Two spinners', () => {
      const a = ri(3, 5), b = ri(3, 6), all = []; for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) all.push([i, j]);
      const k = pick(['same', 'sum', 'even']), s = ri(3, a + b - 1);
      const c = all.filter(([i, j]) => k === 'same' ? i === j : k === 'sum' ? i + j === s : (i * j) % 2 === 0).length, w = { same: 'both show the same number', sum: `the total is ${s}`, even: 'the product of the two numbers is even' }[k];
      return Object.assign(F(c, a * b, `Spinner A has the numbers 1 to ${a}. Spinner B has the numbers 1 to ${b}. Both are fair and are spun once. Find the probability that ${w}.${FRAC}`,
        `There are ${a} × ${b} = ${a * b} equally likely outcomes. List them and count: ${c} of them work.`), { steps: [
          S.num(`How many equally likely outcomes are there? ${a} × ${b} =`, a * b, [a + b, a * b - 1, 2 * a * b]),
          S.num(`List the pairs. How many have ${w.replace('the total is', 'a total of').replace('both show the same number', 'the same number on both').replace('the product of the two numbers is even', 'an even product')}?`, c, [c + 1, c - 1 || c + 2, a * b - c]),
          S.fr(`Probability = ${c} out of ${a * b}. In its simplest form:`, c, a * b, [[a * b, c], [c, a + b], [a * b - c, a * b]])] });
    }),
    SK('and-frac', 'S9', 'Both of two independent events', () => {
      const [a, b] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 6], [5, 6]]), [c, d] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [4, 5], [5, 6], [3, 7]]), both = R.rnd() < 0.6;
      const lead = `The probability that Ali scores a goal is ${a}/${b}. The probability that Ben scores a goal is ${c}/${d}. These are independent. `;
      return both ? F(a * c, b * d, lead + `Find the probability that both score.${FRAC}`, `Multiply: ${a}/${b} × ${c}/${d}.`)
        : Object.assign(F((b - a) * (d - c), b * d, lead + `Find the probability that neither scores.${FRAC}`, `Not scoring: ${b - a}/${b} and ${d - c}/${d}. Multiply them.`), { steps: [
          S.fr(`The probability that Ali does not score = 1 − ${a}/${b} =`, b - a, b, [[a, b], [b, b - a], [1, b]]),
          S.fr(`The probability that Ben does not score = 1 − ${c}/${d} =`, d - c, d, [[c, d], [d, d - c], [1, d]]),
          S.fr(`Neither scores: ${fracAns(b - a, b).show} × ${fracAns(d - c, d).show}. In its simplest form:`, (b - a) * (d - c), b * d, [[a * c, b * d], [(b - a) + (d - c), b + d], [b * d - (b - a) * (d - c), b * d]])] });
    }),
    SK('tree-with', 'C', 'Tree diagrams with replacement', () => {
      const r = ri(2, 8), b = ri(2, 8), t = r + b, P = [`${r}/${t}`, `${b}/${t}`], ch = tree(P, [P, P]), k = pick(['rr', 'bb', 'mix', 'one']);
      const lead = `A bag has ${r} red and ${b} blue counters. A counter is taken, its colour is noted and it is put back. Then a second counter is taken. R is red and B is blue. `;
      const W = { rr: ['both counters are red', r * r, `${r}/${t} × ${r}/${t}`], bb: ['both counters are blue', b * b, `${b}/${t} × ${b}/${t}`], mix: ['the counters are different colours', 2 * r * b, `Red then blue plus blue then red: 2 × ${r}/${t} × ${b}/${t}`], one: ['at least one counter is red', t * t - b * b, `1 − P(both blue) = 1 − ${b}/${t} × ${b}/${t}`] }[k];
      const steps = k === 'mix' ? [S.fr(`Red then blue: ${r}/${t} × ${b}/${t} =`, r * b, t * t, [[r + b, 2 * t], [r * b, t], [r * r, t * t]], true),
          S.fr(`Blue then red is the same. Add both ways: 2 × ${r * b}/${t * t}. In its simplest form:`, 2 * r * b, t * t, [[r * b, t * t], [2 * r * b, 2 * t * t], [r * b, 2 * t * t]])]
        : k === 'one' ? [S.fr(`First find P(both blue) = ${b}/${t} × ${b}/${t} =`, b * b, t * t, [[2 * b, 2 * t], [r * r, t * t], [b, t]], true),
          S.fr(`At least one red = 1 − ${b * b}/${t * t}. In its simplest form:`, t * t - b * b, t * t, [[b * b, t * t], [t * t - b, t * t], [r * r, t * t]])] : undefined;
      return Object.assign(F(W[1], t * t, lead + `Find the probability that ${W[0]}.${FRAC}` + ch, W[2] + '.'), { steps });
    }),
    SK('at-least', 'C', 'At least one', () => {
      const [a, b] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 10]]), n = b - a;
      return Object.assign(F(b * b - n * n, b * b, `The probability that a seed grows is ${a}/${b}. Two seeds are planted and grow independently. Find the probability that at least one seed grows.${FRAC}`,
        `1 − P(neither grows) = 1 − ${n}/${b} × ${n}/${b}.`), { steps: [
          S.fr(`The probability that one seed does not grow = 1 − ${a}/${b} =`, n, b, [[a, b], [b, n], [1, b]]),
          S.fr(`Neither grows: ${fracAns(n, b).show} × ${fracAns(n, b).show} =`, n * n, b * b, [[2 * n, 2 * b], [a * a, b * b], [2 * n, b]], true),
          S.fr(`At least one grows = 1 − P(neither). In its simplest form:`, b * b - n * n, b * b, [[n * n, b * b], [a * a, b * b], [2 * a, b]])] });
    }),
    SK('without', 'E', 'Without replacement', () => {
      const r = ri(2, 8), b = ri(2, 8), t = r + b, k = pick(['rr', 'same', 'mix']);
      const lead = `A bag has ${r} red and ${b} blue counters. Two counters are taken at random, without replacement. `;
      const RR = S.fr(`Both red: ${r}/${t} × ${r - 1}/${t - 1} =`, r * (r - 1), t * (t - 1), [[r * r, t * t], [r * (r - 1), t * t], [2 * r - 1, 2 * t - 1]], true);
      if (k === 'rr') return Object.assign(F(r * (r - 1), t * (t - 1), lead + `Find the probability that both are red.${FRAC}`, `${r}/${t} × ${r - 1}/${t - 1}: after one red is taken there are ${r - 1} red out of ${t - 1}.`), { steps: [
          S.fr(`P(the first is red) =`, r, t, [[b, t], [r, b], [r - 1, t - 1]]),
          S.fr(`One red has gone. P(the second is red) =`, r - 1, t - 1, [[r, t], [r - 1, t], [r, t - 1]]),
          S.fr(`Multiply: ${fracAns(r, t).show} × ${fracAns(r - 1, t - 1).show}. In its simplest form:`, r * (r - 1), t * (t - 1), [[r * r, t * t], [2 * r - 1, 2 * t - 1], [r * (r - 1), t * t]])] });
      if (k === 'same') return Object.assign(F(r * (r - 1) + b * (b - 1), t * (t - 1), lead + `Find the probability that both are the same colour.${FRAC}`, `P(both red) + P(both blue) = ${r}/${t} × ${r - 1}/${t - 1} + ${b}/${t} × ${b - 1}/${t - 1}.`), { steps: [RR,
          S.fr(`Both blue: ${b}/${t} × ${b - 1}/${t - 1} =`, b * (b - 1), t * (t - 1), [[b * b, t * t], [b * (b - 1), t * t], [2 * b - 1, 2 * t - 1]], true),
          S.fr(`Add them. In its simplest form:`, r * (r - 1) + b * (b - 1), t * (t - 1), [[r * r + b * b, t * t], [2 * r * b, t * (t - 1)], [r * (r - 1) * b * (b - 1), (t * (t - 1)) ** 2]])] });
      return Object.assign(F(2 * r * b, t * (t - 1), lead + `Find the probability that they are different colours.${FRAC}`, `Red then blue plus blue then red: ${r}/${t} × ${b}/${t - 1} + ${b}/${t} × ${r}/${t - 1}.`), { steps: [
          S.fr(`Red then blue: ${r}/${t} × ${b}/${t - 1} =`, r * b, t * (t - 1), [[r * b, t * t], [r + b, 2 * t - 1], [r * (r - 1), t * (t - 1)]], true),
          S.fr(`Blue then red is the same. Add both ways: 2 × ${r * b}/${t * (t - 1)}. In its simplest form:`, 2 * r * b, t * (t - 1), [[r * b, t * (t - 1)], [2 * r * b, t * t], [r * b, 2 * t * (t - 1)]])] });
    }),
    SK('tree-without', 'E', 'Tree diagrams without replacement', () => {
      const r = ri(2, 7), b = ri(2, 7), t = r + b, u = t - 1, ch = tree([`${r}/${t}`, `${b}/${t}`], [[`${r - 1}/${u}`, `${b}/${u}`], [`${r}/${u}`, `${b - 1}/${u}`]]), k = pick(['bb', 'mix', 'one']);
      const lead = `A bag has ${r} red and ${b} blue counters. Two counters are taken at random, without replacement. R is red and B is blue. `;
      const W = { bb: ['both counters are blue', b * (b - 1), `${b}/${t} × ${b - 1}/${u}`], mix: ['the counters are different colours', 2 * r * b, `${r}/${t} × ${b}/${u} + ${b}/${t} × ${r}/${u}`], one: ['at least one counter is red', t * u - b * (b - 1), `1 − P(both blue) = 1 − ${b}/${t} × ${b - 1}/${u}`] }[k];
      const BB = (fin) => S.fr(`Follow B then B: ${b}/${t} × ${b - 1}/${u} =`.replace(' =', fin ? '. In its simplest form:' : ' ='), b * (b - 1), t * u, [[b * b, t * t], [b * (b - 1), t * t], [2 * b - 1, t + u]], !fin);
      const steps = k === 'bb' ? [S.fr(`After one blue is taken, how likely is a second blue? Read the B branch after B:`, b - 1, u, [[b, t], [b, u], [b - 1, t]]), BB(true)]
        : k === 'one' ? [BB(false), S.fr(`At least one red = 1 − ${b * (b - 1)}/${t * u}. In its simplest form:`, t * u - b * (b - 1), t * u, [[b * (b - 1), t * u], [t * t - b * b, t * t], [r * (r - 1), t * u]])]
        : [S.fr(`Red then blue: ${r}/${t} × ${b}/${u} =`, r * b, t * u, [[r * b, t * t], [r + b, t + u], [r * (r - 1), t * u]], true),
          S.fr(`Blue then red: ${b}/${t} × ${r}/${u} =`, r * b, t * u, [[r * b, t * t], [r + b, t + u], [b * (b - 1), t * u]], true),
          S.fr(`Add them: ${r * b}/${t * u} + ${r * b}/${t * u}. In its simplest form:`, 2 * r * b, t * u, [[r * b, t * u], [2 * r * b, 2 * t * u], [2 * r * b, t * t]])];
      return Object.assign(F(W[1], t * u, lead + `Find the probability that ${W[0]}.${FRAC}` + ch, W[2] + '.'), { steps });
    }),
    SK('conditional', 'E', 'Conditional probability', () => {
      const cols = picks(['Chess', 'Art', 'Music', 'Drama'], 3), g = [0, 1].map(() => cols.map(() => ri(3, 20))), ct = [0, 1, 2].map(j => g[0][j] + g[1][j]), rt = g.map(sum), all = rt[0] + rt[1];
      const tb = table([['', ...cols, 'Total'], ...[0, 1].map(i => ['Year ' + (10 + i), ...g[i], rt[i]]), ['Total', ...ct, all]], true);
      const lead = 'The table shows the club chosen by students in Year 10 and Year 11. ';
      if (R.rnd() < 0.5) { const j = ri(0, 2), i = ri(0, 1); return Object.assign(F(g[i][j], ct[j], lead + `A student who chose ${cols[j]} is picked at random. Find the probability that they are in Year ${10 + i}.${FRAC}` + tb, `Only look at the ${ct[j]} students who chose ${cols[j]}. ${g[i][j]} of them are in Year ${10 + i}.`), { steps: [
          S.num(`We already know they chose ${cols[j]}. How many students chose ${cols[j]}?`, ct[j], [all, rt[i], g[i][j]]),
          S.num(`How many of them are in Year ${10 + i}?`, g[i][j], [g[1 - i][j], rt[i], ct[j]]),
          S.fr(`Probability = ${g[i][j]} out of ${ct[j]}. In its simplest form:`, g[i][j], ct[j], [[g[i][j], all], [g[i][j], rt[i]], [ct[j], all]])] }); }
      const i = ri(0, 1), j = ri(0, 2);
      return Object.assign(F(g[i][j], rt[i], lead + `A student in Year ${10 + i} is picked at random. Find the probability that they chose ${cols[j]}.${FRAC}` + tb, `Only look at the ${rt[i]} students in Year ${10 + i}. ${g[i][j]} of them chose ${cols[j]}.`), { steps: [
          S.num(`We already know they are in Year ${10 + i}. How many students are in Year ${10 + i}?`, rt[i], [all, ct[j], g[i][j]]),
          S.num(`How many of them chose ${cols[j]}?`, g[i][j], [g[1 - i][j], ct[j], rt[i]]),
          S.fr(`Probability = ${g[i][j]} out of ${rt[i]}. In its simplest form:`, g[i][j], rt[i], [[g[i][j], all], [g[i][j], ct[j]], [rt[i], all]])] });
    })
  ];

  const wrap = sk => { const g = sk.gen; sk.gen = () => { for (let i = 0; i < 200; i++) { const q = g(); if (q && Number.isFinite(q.answer)) { q.html = q.html.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); q.tip = q.tip.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); return q; } } throw new Error('generator ' + sk.id); }; return sk; };
  for (const k of Object.keys(M)) if (/^s-/.test(k)) M[k] = M[k].map(wrap);
  I.timeSteps(/^s-/);
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
