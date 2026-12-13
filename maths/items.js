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
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  // A fraction question's answer: simplest form, shown as n/d (or a whole number).
  function fracAns(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(Math.abs(n), d) || 1; n /= g; d /= g; return { answer: n / d, frac: [n, d], form: 'frac', show: d === 1 ? fmt(n) : fmt(n) + '/' + d, dp: 6 }; }

  /* ---------- catalogue: one ladder, 48 modules (level ranges are a first estimate) ---------- */
  const M = (id, strand, name, from, to, extra) => Object.assign({ id, strand, name, from, to }, extra || {});
  const CATALOGUE = [
    M('f-number-sense', 'found', 'Number sense and place value', 'F', 'F'),
    M('f-addsub-facts', 'found', 'Addition and subtraction facts', 'F', 'F'),
    M('f-tables', 'found', 'Times tables and division facts', 'F', 'F', { href: '../TTT', built: true }),
    M('f-mental', 'found', 'Quick mental arithmetic', 'F', 'E', { href: 'mental.html', built: true }),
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
    if (q.form === 'frac') {
      // A fraction answer must be in its simplest form; a whole-number answer may be typed as a whole number.
      // A guided step marked loose takes any equal fraction, since only the final answer has to be simplified.
      const [n, d] = q.frac, m = s.match(/^(-?\d+)\/(\d+)$/);
      if (m) { const a = +m[1], b = +m[2]; return b > 0 && b !== 1 && a * d === n * b && (q.loose || gcd(Math.abs(a), b) === 1); }
      return (d === 1 || q.loose) && /^-?\d+$/.test(s) && +s * d === n;
    }
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return false;
    const x = Number(s), want = round(q.answer, q.dp || 0);
    return Math.abs(x - want) <= 0.5 * Math.pow(10, -(q.dp || 0)) + 1e-9;
  }


  /* ---------- Quick mental arithmetic: 22 skills on the same ladder ---------- */
  // Each skill gives a question with a short "how to do it in your head" tip.
  const sq = n => n * n;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const MENTAL = [
    SK('m-bonds100', 'F', 'Number bonds to 100', () => { const a = ri(11, 89); const up = Math.ceil(a / 10) * 10;
      return { html: `${a} + ? = 100`, answer: 100 - a, dp: 0, tip: up === a ? `${a} is a whole ten, so count up in tens to 100.` : `Count up to the next ten, then to 100: ${a} to ${up} is ${up - a}, ${up} to 100 is ${100 - up}. Together ${100 - a}.` }; }),
    SK('m-add-1d', 'F', 'Add a single digit across a ten', () => { const u = ri(2, 8), a = ri(1, 8) * 10 + u, b = ri(11 - u, 9);
      const k = 10 - u; return { html: `${a} + ${b}`, answer: a + b, dp: 0, tip: `Make a ten first: ${a} + ${k} = ${a + k}, then add the other ${b - k}.` }; }),
    SK('m-sub-1d', 'F', 'Take away a single digit across a ten', () => { const t = ri(2, 9) * 10, u = ri(1, 7), a = t + u, b = ri(u + 1, 9);
      return { html: `${a} − ${b}`, answer: a - b, dp: 0, tip: `Go back to the ten first: ${a} − ${u} = ${t}, then take away ${b - u} more.` }; }),
    SK('m-double-half', 'F', 'Doubles and halves', () => { if (R.rnd() < 0.5) { const a = ri(1, 4) * 10 + ri(1, 9); return { html: `Double ${a}`, answer: 2 * a, dp: 0, tip: `Double the tens and the ones separately: ${a - a % 10} doubled is ${2 * (a - a % 10)}, ${a % 10} doubled is ${2 * (a % 10)}.` }; }
      const a = 2 * ri(13, 49); return { html: `Half of ${a}`, answer: a / 2, dp: 0, tip: `Halve an easy part, then the rest: half of ${a - a % 20} is ${(a - a % 20) / 2}, half of ${a % 20} is ${(a % 20) / 2}.` }; }),

    SK('m-add-2d', 'S7', 'Add two 2-digit numbers', () => { const a = ri(24, 78), b = ri(15, 69); const bt = b - b % 10;
      return { html: `${a} + ${b}`, answer: a + b, dp: 0, tip: `Add the tens, then the ones: ${a} + ${bt} = ${a + bt}, then + ${b % 10} = ${a + b}.` }; }),
    SK('m-sub-2d', 'S7', 'Take away 2-digit numbers', () => { const b = ri(17, 58), a = b + ri(14, 40); const up = Math.ceil(b / 10) * 10;
      return { html: `${a} − ${b}`, answer: a - b, dp: 0, tip: up === b ? `Count up from ${b} to ${a} in tens and ones.` : `Count up from ${b}: to ${up} is ${up - b}, ${up} to ${a} is ${a - up}. Together ${a - b}.` }; }),
    SK('m-x10', 'S7', 'Multiply and divide by 10, 100 and 1000', () => { const p = pick([10, 100, 1000]);
      if (R.rnd() < 0.5) { const a = ri(12, 99) / 10; return { html: `${a} × ${p}`, answer: round(a * p, 3), dp: 3, tip: `× ${p} moves every digit ${String(p).length - 1} place${p > 10 ? 's' : ''} to the left.` }; }
      const a = ri(12, 999); return { html: `${a} ÷ ${p}`, answer: round(a / p, 3), dp: 3, tip: `÷ ${p} moves every digit ${String(p).length - 1} place${p > 10 ? 's' : ''} to the right.` }; }),
    SK('m-x-1d', 'S7', 'Multiply a 2-digit number by a single digit', () => { const a = ri(1, 4) * 10 + ri(1, 9), b = ri(3, 9); const t = a - a % 10;
      return { html: `${a} × ${b}`, answer: a * b, dp: 0, tip: `Split it: ${t} × ${b} = ${t * b} and ${a % 10} × ${b} = ${(a % 10) * b}. Add them.` }; }),

    SK('m-dec-add', 'S8', 'Add and subtract decimals', () => { const A = ri(1, 8), x = ri(1, 9), B = ri(1, 6), y = ri(1, 9), a = A + x / 10, b = B + y / 10;
      if (R.rnd() < 0.5) return { html: `${a} + ${b}`, answer: round(a + b, 1), dp: 1, tip: `Add the whole numbers: ${A} + ${B} = ${A + B}. Add the tenths: 0.${x} + 0.${y} = ${round((x + y) / 10, 1)}. Together ${round(a + b, 1)}.` };
      const [hi, lo] = a > b ? [a, b] : [b, a]; return { html: `${hi} − ${lo}`, answer: round(hi - lo, 1), dp: 1, tip: `Count up from ${lo} to ${hi}, or work in tenths: ${Math.round(hi * 10)} − ${Math.round(lo * 10)} tenths.` }; }),
    SK('m-pct', 'S8', 'Easy percentages of amounts', () => { const p = pick([10, 20, 25, 50, 5, 75]), n = p === 25 || p === 75 ? 4 * ri(3, 30) : 20 * ri(2, 25);
      const how = { 10: 'divide by 10', 20: 'find 10% and double it', 25: 'divide by 4', 50: 'halve it', 5: 'find 10% and halve it', 75: 'find 25% and take it 3 times' }[p];
      return { html: `${p}% of ${n}`, answer: n * p / 100, dp: 1, tip: `For ${p}%, ${how}.` }; }),
    SK('m-squares', 'S8', 'Square numbers to 15²', () => { const a = ri(4, 15); return { html: `${a}<sup>2</sup>`, answer: sq(a), dp: 0, tip: `${a}² means ${a} × ${a} = ${sq(a)}. Squares up to 15² are worth knowing by heart.` }; }),
    SK('m-neg', 'S8', 'Add and subtract negative numbers', () => { const plus = R.rnd() < 0.5, a = plus ? -ri(2, 12) : (ri(-9, 8) || -3), b = plus ? ri(2, 15) : ri(Math.max(2, a + 1), 15);
      return { html: `${fmt(a)} ${plus ? '+' : '−'} ${b}`, answer: plus ? a + b : a - b, dp: 0, tip: `Start at ${fmt(a)} on a number line and move ${b} to the ${plus ? 'right' : 'left'}.` }; }),

    SK('m-frac-amount', 'S9', 'Fractions of amounts', () => { const d = pick([3, 4, 5, 6, 8]), n = pick([...Array(d - 1).keys()].map(i => i + 1).filter(i => gcd(i, d) === 1)), x = d * ri(3, 15);
      return { html: `<sup>${n}</sup>⁄<sub>${d}</sub> of ${x}`, answer: x * n / d, dp: 0, tip: `Divide by the bottom, times by the top: ${x} ÷ ${d} = ${x / d}, then × ${n}.` }; }),
    SK('m-near', 'S9', 'Multiply numbers near a round number', () => { const r = pick([20, 30, 50, 100]), d = pick([-2, -1, 1]), a = r + d, b = ri(3, 9);
      return { html: `${a} × ${b}`, answer: a * b, dp: 0, tip: `${a} is ${r} ${d < 0 ? '−' : '+'} ${Math.abs(d)}: ${r} × ${b} = ${r * b}, then ${d < 0 ? 'take away' : 'add'} ${Math.abs(d)} × ${b} = ${Math.abs(d) * b}.` }; }),
    SK('m-neg-muldiv', 'S9', 'Multiply and divide negative numbers', () => { const a = ri(2, 12), b = ri(2, 12), sa = pick([1, -1]), sb = pick([1, -1]);
      const sign = 'Same signs give a positive answer, different signs give a negative one.';
      if (R.rnd() < 0.5) return { html: `${fmt(sa * a)} × ${fmt(sb * b)}`, answer: sa * sb * a * b, dp: 0, tip: sign };
      return { html: `${fmt(sa * a * b)} ÷ ${fmt(sb * a)}`, answer: sa * sb * b, dp: 0, tip: sign }; }),
    SK('m-roots', 'S9', 'Square and cube roots', () => { if (R.rnd() < 0.6) { const a = ri(4, 15); return { html: `√${sq(a)}`, answer: a, dp: 0, tip: `Which number times itself makes ${sq(a)}? ${a} × ${a} = ${sq(a)}.` }; }
      const a = ri(2, 6); return { html: `∛${a * a * a}`, answer: a, dp: 0, tip: `Which number times itself three times makes ${a * a * a}? ${a} × ${a} × ${a} = ${a * a * a}.` }; }),

    SK('m-pct-change', 'C', 'Percentage increase and decrease', () => { const p = pick([5, 10, 15, 20, 25, 30]), n = 20 * ri(2, 20), up = R.rnd() < 0.5;
      return { html: `${up ? 'Increase' : 'Decrease'} ${n} by ${p}%`, answer: n * (100 + (up ? p : -p)) / 100, dp: 1, tip: `${p}% of ${n} is ${n * p / 100}. ${up ? 'Add it to' : 'Take it away from'} ${n}.` }; }),
    SK('m-powers', 'C', 'Powers', () => { const [b, e] = pick([[2, 5], [2, 6], [2, 7], [2, 8], [2, 10], [3, 3], [3, 4], [5, 3], [4, 3], [10, 4], [6, 2]]);
      return { html: `${b}<sup>${e}</sup>`, answer: Math.pow(b, e), dp: 0, tip: `${b} to the power ${e} means ${e} lots of ${b} multiplied together.` }; }),
    SK('m-dec-mul', 'C', 'Multiply decimals', () => { const a = ri(2, 9), b = ri(2, 9);
      if (R.rnd() < 0.5) return { html: `0.${a} × 0.${b}`, answer: round(a * b / 100, 2), dp: 2, tip: `${a} × ${b} = ${a * b}. There are two decimal places in the question, so two in the answer.` };
      const t = pick([20, 30, 40, 50]); return { html: `0.${a} × ${t}`, answer: round(a * t / 10, 1), dp: 1, tip: `${a} × ${t} = ${a * t}, then divide by 10 for the one decimal place.` }; }),

    SK('m-stdform', 'E', 'Standard form in your head', () => { const a = ri(2, 4), b = ri(2, 3), m = ri(2, 6), n = ri(2, 6);
      if (R.rnd() < 0.5) return { html: `(${a} × 10<sup>${m}</sup>) × (${b} × 10<sup>${n}</sup>) = ${a * b} × 10<sup>?</sup>`, answer: m + n, dp: 0, tip: `Multiply the numbers (${a} × ${b} = ${a * b}) and add the powers (${m} + ${n}).` };
      const k = ri(3, 5), d = ri(11, 99) / 10; return { html: `${round(d / Math.pow(10, k), k + 1)} = ${d} × 10<sup>?</sup>`, answer: -k, dp: 0, tip: `Count how many places the digits move to make ${d}: ${k} places, so the power is −${k}.` }; }),
    SK('m-frac-index', 'E', 'Fractional and negative indices', () => { const opts = [['8', '1/3', 2], ['27', '1/3', 3], ['16', '1/2', 4], ['16', '3/4', 8], ['27', '2/3', 9], ['8', '2/3', 4], ['4', '−1', 0.25], ['2', '−2', 0.25], ['10', '−2', 0.01], ['25', '1/2', 5], ['32', '1/5', 2]];
      const [b, e, ans] = pick(opts); return { html: `${b}<sup>${e}</sup>`, answer: ans, dp: 2, tip: e.startsWith('−') ? 'A negative power means one over: work out the positive power, then divide 1 by it.' : 'The bottom of the fraction is the root, the top is the power: take the root first.' }; }),
    SK('m-reverse-pct', 'E', 'Reverse percentages', () => { const p = pick([10, 20, 25, 50]), orig = 20 * ri(2, 15), up = R.rnd() < 0.6, now = orig * (100 + (up ? p : -p)) / 100;
      return { html: `After a ${p}% ${up ? 'increase' : 'decrease'} a price is ${now}. What was it before?`, answer: orig, dp: 1, tip: `${now} is ${100 + (up ? p : -p)}% of the old price. Divide by ${(100 + (up ? p : -p)) / 100}.` }; })
  ];
  const MENTAL_TARGET = { F: 8000, S7: 10000, S8: 10000, S9: 12000, C: 15000, E: 15000 };

  root.ITEMS = { R, ri, pick, round, fmt, CATALOGUE, fact, numeracySet, tapNumbers, PLACE, PLACE_LEVELS, check, MENTAL, MENTAL_TARGET, gcd, fracAns, MODULES: {}, MODULE_TARGET: { F: 15000, S7: 20000, S8: 25000, S9: 30000, C: 40000, E: 50000 } };

  /* Guided steps: each step is one line of working, marked on its own, with a "choose" list for when a student is stuck.
     S.num  a number answer; S.ex  an expression (form: expanded, factorised or any); S.eq  an equation line.
     alt lists wrong answers to offer beside the right one; ones equal in value to the right answer are dropped. */
  const I = root.ITEMS;
  const X = () => I.expr || { check: () => false, sameEquation: () => false };   // expr.js marks algebra; pages without it still load
  const pickAlts = (right, cands, same) => { const out = []; for (const c of cands) if (out.length < 2 && !same(c) && !out.includes(c) && c !== right) out.push(c); return out; };
  // A guided question has several lines of working, so it gets more time before it counts as slow.
  I.timeSteps = re => { for (const k of Object.keys(I.MODULES)) if (re.test(k)) for (const sk of I.MODULES[k]) { let most = 0; for (let i = 0; i < 12; i++) { const q = sk.gen(); if (q && q.steps) most = Math.max(most, q.steps.length); } if (most) sk.timeScale = Math.max(1.5, most * 0.8); } };
  I.S = {
    // Each builder adds near misses (one more, one less) after the planned wrong answers, so there are always two to offer.
    num: (ask, v, alt) => ({ ask, answer: v, dp: 0, show: fmt(v), keys: 'num', alt: pickAlts(fmt(v), alt.filter(a => Number.isFinite(a) && (!Number.isInteger(v) || Number.isInteger(a))).concat([v + 1, v - 1, v + 2]).map(fmt), c => c === fmt(v)) }),   // a whole-number step never offers a decimal choice, which would give the answer away
    ex: (ask, show, mode, alt, nf) => ({ ask, form: 'expr', expr: show, mode: mode || 'any', nf, show, keys: /y/.test(show) ? 'exprY' : 'expr', alt: pickAlts(show, alt.concat(show === '0' ? ['1', '−1'] : [show + ' + 1', show + ' − 1']), c => X().check({ form: 'expr', expr: show, mode: 'any' }, c)) }),
    eq: (ask, show, alt, single) => { const m = show.match(/^(.*) = (−?\d+)$/), near = m ? [1, -1, 2].map(d => `${m[1]} = ${fmt(+m[2].replace('−', '-') + d)}`) : [];
      return { ask, form: 'eq', expr: show, single: !!single, show, keys: /y/.test(show) ? 'eqY' : 'eq', alt: pickAlts(show, alt.concat(near), c => X().sameEquation(c, show)) }; },
    // S.dec  a number answer given to dp decimal places.
    dec: (ask, v, dp, alt) => { const r = round(v, dp); return { ask, answer: r, dp, show: fmt(r), keys: 'num', alt: pickAlts(fmt(r), alt.concat([r + 1, r - 1, r + 2]).map(x => fmt(round(x, dp))), c => c === fmt(r)) }; },
    // S.fr  a fraction answer n/d, simplified, typed with the / key; wrong answers are [n, d] pairs.
    fr: (ask, n, d, alt, loose) => { const f = fracAns(n, d); if (loose) f.loose = true; return Object.assign(f, { ask, keys: 'frac', alt: pickAlts(f.show, alt.concat([[n + d, d], [-n, d], [n, d + 1]]).filter(([, q]) => q !== 0).map(([p, q]) => fracAns(p, q).show), c => I.check(f, c)) }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
