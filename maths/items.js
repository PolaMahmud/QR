/* Maths Hub content: the 48-module catalogue and question generators.
   Every generated question has { html, answer, dp, op? }. Answers are numbers typed on a keypad. */
(function (root) {
  'use strict';
  const R = { rnd: Math.random };
  const ri = (a, b) => a + Math.floor(R.rnd() * (b - a + 1));
  const pick = arr => arr[Math.floor(R.rnd() * arr.length)];
  const round = (x, dp) => { const f = Math.pow(10, dp); return Math.round(x * f) / f; };
  const fmt = x => String(x).replace('-', '−');
  const DEG = Math.PI / 180;

  /* ---------- catalogue: one ladder, 48 modules (level ranges are a first estimate) ---------- */
  const M = (id, strand, name, from, to, extra) => Object.assign({ id, strand, name, from, to }, extra || {});
  const CATALOGUE = [
    M('f-number-sense', 'found', 'Number sense and place value', 'F', 'F'),
    M('f-addsub-facts', 'found', 'Addition and subtraction facts', 'F', 'F'),
    M('f-tables', 'found', 'Times tables and division facts', 'F', 'F', { href: '../TTT', built: true }),
    M('f-mental', 'found', 'Quick mental arithmetic', 'F', 'F'),
    M('f-written-addsub', 'found', 'Written addition and subtraction', 'F', 'F'),
    M('f-written-muldiv', 'found', 'Written multiplication and division', 'F', 'F'),
    M('f-first-fractions', 'found', 'First fractions', 'F', 'F'),

    M('n-rounding', 'number', 'Rounding, estimation and significant figures', 'S7', 'E'),
    M('n-negatives', 'number', 'Negative numbers and order of operations', 'S7', 'C'),
    M('n-factors', 'number', 'Factors, multiples and primes', 'S7', 'C'),
    M('n-fractions', 'number', 'Fractions', 'S7', 'E'),
    M('n-decimals-pct', 'number', 'Decimals and percentages', 'S7', 'E'),
    M('n-ratio', 'number', 'Ratio, rate and proportion', 'S7', 'E'),
    M('n-powers', 'number', 'Powers, roots and surds', 'S7', 'E'),
    M('n-standard-form', 'number', 'Standard form', 'S8', 'E'),
    M('n-money', 'number', 'Money and finance', 'S8', 'E'),
    M('n-bounds', 'number', 'Accuracy and bounds', 'C', 'E'),
    M('n-sets', 'number', 'Sets and Venn diagrams', 'C', 'E'),

    M('a-expressions', 'algebra', 'Expressions and substitution', 'S7', 'C'),
    M('a-expand-factorise', 'algebra', 'Expanding and factorising', 'S7', 'E'),
    M('a-linear', 'algebra', 'Linear equations and inequalities', 'S7', 'E'),
    M('a-formulae', 'algebra', 'Formulae and rearranging', 'S7', 'E'),
    M('a-sequences', 'algebra', 'Sequences', 'S7', 'E'),
    M('a-straight-lines', 'algebra', 'Straight-line graphs', 'S8', 'E'),
    M('a-simultaneous', 'algebra', 'Simultaneous equations', 'S9', 'E'),
    M('a-quadratics', 'algebra', 'Quadratics', 'S9', 'E'),
    M('a-graphs', 'algebra', 'Graphs of functions', 'S8', 'E'),
    M('a-functions', 'algebra', 'Functions and variation', 'E', 'E'),
    M('a-differentiation', 'algebra', 'Differentiation', 'E', 'E'),

    M('g-units', 'geometry', 'Units and measures', 'S7', 'C'),
    M('g-angles', 'geometry', 'Angles and parallel lines', 'S7', 'E'),
    M('g-shapes', 'geometry', 'Shapes, polygons and symmetry', 'S7', 'C'),
    M('g-constructions', 'geometry', 'Constructions, scale drawings and bearings', 'S7', 'C'),
    M('g-area', 'geometry', 'Perimeter and area', 'S7', 'E'),
    M('g-circles', 'geometry', 'Circles, arcs and sectors', 'S8', 'E'),
    M('g-volume', 'geometry', 'Volume and surface area', 'S8', 'E'),
    M('g-pythagoras', 'geometry', "Pythagoras' theorem", 'S9', 'E'),
    M('g-trig', 'geometry', 'Trigonometry', 'C', 'E'),
    M('g-transformations', 'geometry', 'Transformations', 'S7', 'E'),
    M('g-similarity', 'geometry', 'Similarity and congruence', 'S9', 'E'),
    M('g-circle-theorems', 'geometry', 'Circle theorems', 'C', 'E'),
    M('g-vectors', 'geometry', 'Vectors', 'C', 'E'),

    M('s-data', 'stats', 'Collecting and displaying data', 'S7', 'C'),
    M('s-averages', 'stats', 'Averages and spread', 'S7', 'E'),
    M('s-scatter', 'stats', 'Scatter graphs and correlation', 'S8', 'C'),
    M('s-cumfreq', 'stats', 'Cumulative frequency and histograms', 'E', 'E'),
    M('s-probability', 'stats', 'Probability', 'S7', 'C'),
    M('s-combined', 'stats', 'Combined events', 'S9', 'E')
  ];

  /* ---------- core numeracy facts (numeracy check and everyday warm-ups) ---------- */
  function fact(op) {
    if (op === '+') { const a = ri(6, 59), b = ri(4, 39); return { html: `${a} + ${b}`, answer: a + b, dp: 0, op }; }
    if (op === '-') { const a = ri(21, 99), b = ri(4, a - 6); return { html: `${a} − ${b}`, answer: a - b, dp: 0, op }; }
    if (op === 'x') { const a = ri(3, 12), b = ri(3, 12); return { html: `${a} × ${b}`, answer: a * b, dp: 0, op }; }
    const a = ri(3, 12), b = ri(3, 12); return { html: `${a * b} ÷ ${a}`, answer: b, dp: 0, op: '/' };
  }
  // 16 questions, four of each operation, shuffled.
  function numeracySet(n) {
    const per = Math.max(1, Math.round((n || 16) / 4));
    const out = [];
    for (const op of ['+', '-', 'x', '/']) for (let i = 0; i < per; i++) out.push(fact(op));
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(R.rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  // Numbers to copy in the keypad tap test.
  function tapNumbers() { return [ri(20, 99), ri(100, 999), ri(20, 99)]; }

  /* ---------- placement questions: one generator per strand and level ---------- */
  const PLACE = {
    number: {
      S7() { const b = pick([3, 4, 5, 8]), a = ri(1, b - 1), n = b * ri(4, 12); return { html: `Work out <sup>${a}</sup>⁄<sub>${b}</sub> of ${n}`, answer: n * a / b, dp: 0 }; },
      S8() { const base = 20 * ri(2, 10), p = 5 * ri(1, 5); return { html: `Increase ${base} by ${p}%`, answer: base * (100 + p) / 100, dp: 2 }; },
      S9() { const m = ri(11, 99) / 10, e = ri(3, 5); return { html: `Write ${m} × 10<sup>${e}</sup> as an ordinary number`, answer: Math.round(m * Math.pow(10, e)), dp: 0 }; },
      C() { const v = ri(21, 98) / 10; return { html: `A length is ${v} cm, correct to 1 decimal place. What is its upper bound, in cm?`, answer: round(v + 0.05, 2), dp: 2 }; },
      E() { const [b, num, den, ans] = pick([[8, 2, 3, 4], [27, 2, 3, 9], [64, 2, 3, 16], [125, 2, 3, 25], [16, 3, 4, 8], [81, 3, 4, 27]]); return { html: `Work out ${b}<sup>${num}/${den}</sup>`, answer: ans, dp: 0 }; }
    },
    algebra: {
      S7() { const a = ri(2, 9), b = ri(1, 12), x = ri(2, 9); return { html: `Find the value of ${a}x + ${b} when x = ${x}`, answer: a * x + b, dp: 0 }; },
      S8() { const a = ri(2, 9), x = ri(2, 12), b = ri(1, 15); return { html: `Solve ${a}x − ${b} = ${a * x - b}`, answer: x, dp: 0 }; },
      S9() { const a = ri(3, 6), c = ri(1, a - 1), b = ri(1, 6), x = ri(2, 9), d = a * (x + b) - c * x; return { html: `Solve ${a}(x + ${b}) = ${c === 1 ? '' : c}x + ${d}`, answer: x, dp: 0 }; },
      C() { const x = ri(4, 15), y = ri(1, x - 1); return { html: `x + y = ${x + y} and x − y = ${x - y}. Find x.`, answer: x, dp: 0 }; },
      E() { const r1 = ri(1, 6), r2 = ri(r1 + 1, 9); return { html: `Solve x<sup>2</sup> − ${r1 + r2}x + ${r1 * r2} = 0. Give the larger solution.`, answer: r2, dp: 0 }; }
    },
    geometry: {
      S7() { const a = ri(25, 155); return { html: `Two angles make a straight line. One is ${a}°. What is the other, in degrees?`, answer: 180 - a, dp: 0 }; },
      S8() { const r = ri(3, 9); return { html: `Find the area of a circle with radius ${r} cm. Give your answer in cm² to 1 decimal place.`, answer: round(Math.PI * r * r, 1), dp: 1 }; },
      S9() { const [p, q, h] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]), k = pick([1, 2, 3]); return { html: `A right-angled triangle has shorter sides ${p * k} cm and ${q * k} cm. How long is the longest side, in cm?`, answer: h * k, dp: 0 }; },
      C() { const h = ri(6, 15), t = pick([25, 35, 40, 50, 55, 65]); return { html: `A right-angled triangle has hypotenuse ${h} cm and an angle of ${t}°. Find the side opposite that angle, in cm to 1 decimal place.`, answer: round(h * Math.sin(t * DEG), 1), dp: 1 }; },
      E() { const a = ri(6, 12), A = pick([40, 45, 50, 55]), B = pick([60, 65, 70, 75]); return { html: `In triangle ABC, a = ${a} cm, angle A = ${A}° and angle B = ${B}°. Find b, in cm to 1 decimal place.`, answer: round(a * Math.sin(B * DEG) / Math.sin(A * DEG), 1), dp: 1 }; }
    },
    stats: {
      S7() { const m = ri(4, 12), d = [ri(1, 3), ri(1, 3)], v = [m - d[0], m + d[0], m - d[1], m + d[1], m]; return { html: `Find the mean of ${v.sort(() => R.rnd() - 0.5).join(', ')}`, answer: m, dp: 0 }; },
      S8() { const v = []; while (v.length < 6) { const x = ri(2, 30); if (!v.includes(x)) v.push(x); } const s = [...v].sort((a, b) => a - b); return { html: `Find the median of ${v.join(', ')}`, answer: (s[2] + s[3]) / 2, dp: 1 }; },
      S9() { const p = ri(5, 95) / 100; return { html: `The probability that it rains tomorrow is ${p}. What is the probability that it does not rain?`, answer: round(1 - p, 2), dp: 2 }; },
      C() { const a = ri(1, 9) / 10, b = ri(1, 9) / 10; return { html: `Events A and B are independent. P(A) = ${a} and P(B) = ${b}. Find P(A and B).`, answer: round(a * b, 2), dp: 2 }; },
      E() { const r = ri(3, 6), b = ri(4, 8); return { html: `A bag has ${r} red and ${b} blue counters. Two are taken without replacement. Find the probability both are red, to 3 decimal places.`, answer: round(r / (r + b) * (r - 1) / (r + b - 1), 3), dp: 3 }; }
    }
  };
  const PLACE_LEVELS = ['S7', 'S8', 'S9', 'C', 'E'];

  // An answer is right when it matches the expected value to the decimal places asked for.
  function check(q, typed) {
    const s = String(typed).replace(/−/g, '-').replace(/,/g, '').trim();
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return false;
    const x = Number(s), want = round(q.answer, q.dp || 0);
    return Math.abs(x - want) <= 0.5 * Math.pow(10, -(q.dp || 0)) + 1e-9;
  }

  root.ITEMS = { R, ri, pick, round, fmt, CATALOGUE, fact, numeracySet, tapNumbers, PLACE, PLACE_LEVELS, check };
})(typeof window !== 'undefined' ? window : globalThis);
