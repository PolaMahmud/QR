/* Foundations: the five remaining modules, all at the Foundations level. Each gen() returns { html, answer, dp, tip } or a fraction answer from fracAns. */
(function (root) {
  'use strict';
  const I = root.ITEMS, { ri, pick, round, fmt, gcd, fracAns } = I, R = I.R;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const M = I.MODULES;
  const c = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US');
  const F = (n, d, html, tip) => Object.assign(fracAns(n, d), { html, tip });
  const SIMP = ' Give your answer in its simplest form.';
  const PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const money = x => '$' + x.toFixed(2);

  // A bar split into d equal parts with n parts shaded.
  function strip(n, d) {
    const x0 = 20, W = 280, w = W / d; let b = '';
    for (let i = 0; i < n; i++) b += `<polygon class="bar" points="${+(x0 + i * w).toFixed(1)},20 ${+(x0 + (i + 1) * w).toFixed(1)},20 ${+(x0 + (i + 1) * w).toFixed(1)},70 ${+(x0 + i * w).toFixed(1)},70"/>`;
    b += `<polygon points="${x0},20 ${x0 + W},20 ${x0 + W},70 ${x0},70"/>`;
    for (let i = 1; i < d; i++) { const x = +(x0 + i * w).toFixed(1); b += `<line x1="${x}" y1="20" x2="${x}" y2="70"/>`; }
    return `<svg class="dg" viewBox="0 0 320 90" width="320" height="90" role="img" aria-label="A bar in ${d} equal parts">${b}</svg>`;
  }

  M['f-number-sense'] = [
    SK('digit-value', 'F', 'Value of a digit', () => {
      const n = ri(1000, 99999), s = String(n), i = ri(0, s.length - 1), d = +s[i], p = s.length - 1 - i; if (d === 0) return null;
      if (s.indexOf(String(d)) !== i || s.lastIndexOf(String(d)) !== i) return null;
      return { html: `What is the value of the digit ${d} in ${c(n)}?`, answer: d * 10 ** p, dp: 0, tip: `The ${d} is in the ${PLACE[p]} column, so it is worth ${c(d * 10 ** p)}.` };
    }),
    SK('partition', 'F', 'Build a number from its parts', () => {
      const th = ri(1, 9), h = ri(0, 9), t = ri(0, 9), o = ri(0, 9), parts = [[th, 'thousands'], [h, 'hundreds'], [t, 'tens'], [o, 'ones']].filter(p => p[0]);
      return { html: `Write the number that has ${and(parts.map(p => p[0] + ' ' + (p[0] === 1 ? p[1].slice(0, -1) : p[1])))}.`, answer: th * 1000 + h * 100 + t * 10 + o, dp: 0, tip: 'Put each digit in its column. Use 0 for any column that is missing.' };
    }),
    SK('more-less', 'F', '10, 100 or 1000 more or less', () => {
      const n = ri(1000, 9999), k = pick([10, 100, 1000]), up = R.rnd() < 0.5; if (!up && n - k < 0) return null;
      return { html: `What is ${c(k)} ${up ? 'more' : 'less'} than ${c(n)}?`, answer: up ? n + k : n - k, dp: 0, tip: `Only the ${k === 10 ? 'tens' : k === 100 ? 'hundreds' : 'thousands'} digit changes, unless it goes past 9 or below 0.` };
    }),
    SK('round', 'F', 'Round to the nearest 10, 100 or 1000', () => {
      const n = ri(1001, 99999), k = pick([10, 100, 1000]), r = Math.round(n / k) * k; if (n % k === 0) return null;
      return { html: `Round ${c(n)} to the nearest ${c(k)}.`, answer: r, dp: 0, tip: `Look at the digit after the ${k === 10 ? 'tens' : k === 100 ? 'hundreds' : 'thousands'}: 5 or more rounds up, 4 or less rounds down.` };
    }),
    SK('order', 'F', 'Compare and order numbers', () => {
      const base = ri(1000, 9000), a = [0, 1, 2, 3].map(() => base + ri(-900, 900)); if (new Set(a).size < 4) return null;
      const big = R.rnd() < 0.5, v = big ? Math.max(...a) : Math.min(...a);
      return { html: `Which is the ${big ? 'largest' : 'smallest'} of these numbers? ${a.join(', ')}`, answer: v, dp: 0, tip: 'Compare the thousands first, then the hundreds, then the tens.' };
    }),
    SK('negatives', 'F', 'Negative numbers and temperature', () => {
      const t = ri(-12, 8), d = ri(2, 15), up = R.rnd() < 0.5, e = up ? t + d : t - d;
      return { html: `The temperature is ${fmt(t)}°C. It ${up ? 'rises' : 'falls'} by ${d}°C. What is the new temperature, in °C?`, answer: e, dp: 0, tip: `Count ${up ? 'up' : 'down'} ${d} on a number line from ${fmt(t)}.` };
    })
  ];

  M['f-addsub-facts'] = [
    SK('bonds-10-20', 'F', 'Number bonds to 10 and 20', () => {
      const to = pick([10, 20]), a = ri(1, to - 1);
      return { html: `${a} + ? = ${to}`, answer: to - a, dp: 0, tip: `${to} − ${a}. Count up from ${a} to ${to}.` };
    }),
    SK('bonds-100', 'F', 'Number bonds to 100', () => {
      const a = R.rnd() < 0.4 ? ri(1, 9) * 10 : ri(11, 89);
      return { html: `${a} + ? = 100`, answer: 100 - a, dp: 0, tip: a % 10 ? `Count up to the next ten (${Math.ceil(a / 10) * 10}), then to 100.` : `${a / 10} tens and ${10 - a / 10} tens make 10 tens.` };
    }),
    SK('facts-20', 'F', 'Adding and subtracting within 20', () => {
      const a = ri(6, 9), b = ri(11 - a, 9), s = a + b;
      return R.rnd() < 0.5 ? { html: `${a} + ${b}`, answer: s, dp: 0, tip: `Make 10 first: ${a} + ${10 - a} = 10, then add ${b - (10 - a)}.` }
        : { html: `${s} − ${b}`, answer: a, dp: 0, tip: `Think of the addition fact: ${b} + ? = ${s}.` };
    }),
    SK('missing', 'F', 'Missing numbers', () => {
      const a = ri(12, 60), b = ri(12, 39), k = pick(['add', 'sub']);
      return k === 'add' ? { html: `? + ${b} = ${a + b}`, answer: a, dp: 0, tip: `Use the inverse: ${a + b} − ${b}.` }
        : { html: `${a + b} − ? = ${a}`, answer: b, dp: 0, tip: `Use the inverse: ${a + b} − ${a}.` };
    }),
    SK('fact-family', 'F', 'Fact families', () => {
      const a = ri(15, 80), b = ri(15, 80), s = a + b, k = pick([0, 1]);
      return { html: `${a} + ${b} = ${s}. Use this to work out ${s} − ${k ? a : b}.`, answer: k ? b : a, dp: 0, tip: 'Addition and subtraction undo each other: the same three numbers make the fact family.' };
    }),
    SK('add-2d', 'F', 'Add and subtract two-digit numbers', () => {
      const a = ri(21, 89), b = ri(11, 79), up = R.rnd() < 0.5; if (!up && b >= a) return null;
      return up ? { html: `${a} + ${b}`, answer: a + b, dp: 0, tip: `Add the tens (${a - a % 10} + ${b - b % 10}), then the ones (${a % 10} + ${b % 10}).` }
        : { html: `${a} − ${b}`, answer: a - b, dp: 0, tip: `Take away the tens (${b - b % 10}), then the ones (${b % 10}).` };
    })
  ];

  M['f-written-addsub'] = [
    SK('col-add', 'F', 'Column addition', () => {
      const a = ri(1000, 8999), b = ri(100, 9999 - a); if ((a % 10) + (b % 10) < 10 && (a % 100) + (b % 100) < 100) return null;
      return { html: `Work out ${c(a)} + ${c(b)}.`, answer: a + b, dp: 0, tip: 'Line up the columns. Add from the ones, carrying 1 into the next column when a column makes 10 or more.' };
    }),
    SK('col-sub', 'F', 'Column subtraction', () => {
      const a = ri(2000, 9999), b = ri(100, a - 100); if (a % 10 >= b % 10 && Math.floor(a / 10) % 10 >= Math.floor(b / 10) % 10) return null;
      return { html: `Work out ${c(a)} − ${c(b)}.`, answer: a - b, dp: 0, tip: 'Line up the columns. Subtract from the ones, exchanging 1 from the next column when the top digit is too small.' };
    }),
    SK('zeros', 'F', 'Subtracting across zeros', () => {
      const a = pick([1000, 2000, 3000, 5000, 10000, 1001, 2005, 4002]), b = ri(101, Math.min(a - 1, 999) + (a > 2000 ? 900 : 0)); if (b >= a) return null;
      return { html: `Work out ${c(a)} − ${c(b)}.`, answer: a - b, dp: 0, tip: `Exchange across the zeros, or count up from ${c(b)} to ${c(a)}.` };
    }),
    SK('money', 'F', 'Adding and subtracting money', () => {
      const a = ri(150, 4999) / 100, b = ri(150, 4999) / 100, k = R.rnd() < 0.5;
      if (k) return { html: `A book costs ${money(a)} and a pen costs ${money(b)}. How much do they cost altogether, in dollars?`, answer: round(a + b, 2), dp: 2, tip: 'Line up the decimal points, then add as normal.' };
      const paid = pick([10, 20, 50]); if (a >= paid) return null;
      return { html: `Sara pays for a ${money(a)} lunch with a $${paid} note. How much change does Sara get, in dollars?`, answer: round(paid - a, 2), dp: 2, tip: `${paid} − ${a.toFixed(2)}. Write $${paid} as $${paid}.00 and line up the decimal points.` };
    }),
    SK('word-addsub', 'F', 'Word problems', () => {
      const a = ri(2500, 6000), b = ri(300, 2400), k = pick(['more', 'left', 'total']);
      if (k === 'more') return { html: `A school has ${c(a)} books. It buys ${c(b)} more. How many books does it have now?`, answer: a + b, dp: 0, tip: `${c(a)} + ${c(b)}.` };
      if (k === 'left') return { html: `A farmer has ${c(a)} eggs and sells ${c(b)} of them. How many eggs are left?`, answer: a - b, dp: 0, tip: `${c(a)} − ${c(b)}.` };
      return { html: `${c(a)} people watch a match on Saturday and ${c(b)} on Sunday. How many more watch on Saturday?`, answer: a - b, dp: 0, tip: `Find the difference: ${c(a)} − ${c(b)}.` };
    })
  ];

  M['f-written-muldiv'] = [
    SK('mul-1d', 'F', 'Multiply by a one-digit number', () => {
      const a = ri(112, 989), b = ri(3, 9);
      return { html: `Work out ${a} × ${b}.`, answer: a * b, dp: 0, tip: `Short multiplication: ${b} × ${a % 10} ones, then ${b} × the tens, then ${b} × the hundreds, carrying as you go.` };
    }),
    SK('mul-2d', 'F', 'Multiply two-digit numbers', () => {
      const a = ri(13, 98), b = ri(13, 49); if (a % 10 === 0 || b % 10 === 0) return null;
      const t = b - b % 10, o = b % 10;
      return { html: `Work out ${a} × ${b}.`, answer: a * b, dp: 0, tip: `Split ${b} into ${t} and ${o}: ${a} × ${t} = ${a * t} and ${a} × ${o} = ${a * o}. Add them.` };
    }),
    SK('short-div', 'F', 'Short division', () => {
      const b = ri(3, 9), q = ri(24, 199), a = b * q;
      return { html: `Work out ${a} ÷ ${b}.`, answer: q, dp: 0, tip: `Bus stop method: how many ${b}s go into each digit, from the left, carrying any remainder to the next digit.` };
    }),
    SK('remainder', 'F', 'Division with remainders', () => {
      const b = ri(3, 9), q = ri(12, 99), r = ri(1, b - 1), a = b * q + r, k = R.rnd() < 0.5;
      return { html: `${a} ÷ ${b} = ${k ? '?' : q} remainder ${k ? r : '?'}. Find the missing number.`, answer: k ? q : r, dp: 0, tip: `${b} × ${q} = ${b * q}, and ${a} − ${b * q} = ${r}.` };
    }),
    SK('word-muldiv', 'F', 'Multiplication and division problems', () => {
      const k = pick(['boxes', 'share', 'rows', 'up']);
      if (k === 'boxes') { const n = ri(12, 48), b = ri(14, 36); return { html: `A box holds ${n} pencils. How many pencils are in ${b} boxes?`, answer: n * b, dp: 0, tip: `${n} × ${b}.` }; }
      if (k === 'share') { const p = ri(3, 9), each = ri(14, 95); return { html: `${p * each} stickers are shared equally between ${p} children. How many does each child get?`, answer: each, dp: 0, tip: `${p * each} ÷ ${p}.` }; }
      if (k === 'rows') { const r = ri(12, 28), s = ri(14, 32); return { html: `A hall has ${r} rows of ${s} chairs. How many chairs is that?`, answer: r * s, dp: 0, tip: `${r} × ${s}.` }; }
      const per = ri(4, 9), n = per * ri(6, 30) + ri(1, per - 1);
      return { html: `${n} people need taxis. Each taxi takes ${per} people. How many taxis are needed?`, answer: Math.ceil(n / per), dp: 0, tip: `${n} ÷ ${per} = ${Math.floor(n / per)} remainder ${n % per}. The people left over need one more taxi.` };
    })
  ];

  M['f-first-fractions'] = [
    SK('shaded', 'F', 'Fraction shaded', () => {
      const d = pick([2, 3, 4, 5, 6, 8, 10, 12]), n = ri(1, d - 1);
      return F(n, d, `What fraction of the bar is shaded?${SIMP}` + strip(n, d), gcd(n, d) > 1 ? `${n} of the ${d} equal parts are shaded: ${n}/${d}. Divide top and bottom by ${gcd(n, d)}.` : `${n} of the ${d} equal parts are shaded.`);
    }),
    SK('of-amount', 'F', 'Fraction of an amount', () => {
      const d = pick([2, 3, 4, 5, 6, 8, 10]), n = ri(1, d - 1), each = ri(2, 12), a = d * each; if (gcd(n, d) > 1) return null;
      return { html: `Find ${n}/${d} of ${a}.`, answer: n * each, dp: 0, tip: n === 1 ? `Divide ${a} by ${d}.` : `Divide ${a} by ${d} to get ${each}, then multiply by ${n}.` };
    }),
    SK('equivalent', 'F', 'Equivalent fractions', () => {
      const d = pick([2, 3, 4, 5, 6]), n = ri(1, d - 1), k = ri(2, 6); if (gcd(n, d) > 1) return null;
      return R.rnd() < 0.5 ? { html: `${n}/${d} = ?/${d * k}`, answer: n * k, dp: 0, tip: `${d} × ${k} = ${d * k}, so multiply the top by ${k} too.` }
        : { html: `${n}/${d} = ${n * k}/?`, answer: d * k, dp: 0, tip: `${n} × ${k} = ${n * k}, so multiply the bottom by ${k} too.` };
    }),
    SK('simplify', 'F', 'Simplify a fraction', () => {
      const d = pick([2, 3, 4, 5, 6, 7, 8, 9]), n = ri(1, d - 1), k = ri(2, 6); if (gcd(n, d) > 1) return null;
      return F(n, d, `Write ${n * k}/${d * k} in its simplest form.`, `Divide the top and the bottom by ${k}.`);
    }),
    SK('add-same', 'F', 'Add and subtract with the same denominator', () => {
      const d = pick([5, 6, 7, 8, 9, 10, 12]), a = ri(1, d - 2), b = ri(1, d - 1 - a), up = R.rnd() < 0.5;
      if (up) return F(a + b, d, `Work out ${a}/${d} + ${b}/${d}.${SIMP}`, `The bottoms are the same, so add the tops: ${a} + ${b}. Then simplify if you can.`);
      const t = a + b;
      return F(t - b, d, `Work out ${t}/${d} − ${b}/${d}.${SIMP}`, `The bottoms are the same, so take away the tops: ${t} − ${b}. Then simplify if you can.`);
    }),
    SK('compare', 'F', 'Compare unit fractions', () => {
      const [a, b] = [ri(2, 12), ri(2, 12)]; if (a === b) return null;
      const big = R.rnd() < 0.5;
      return F(1, big ? Math.min(a, b) : Math.max(a, b), `Which is ${big ? 'bigger' : 'smaller'}: 1/${a} or 1/${b}?`, 'With 1 on top, the bigger the bottom number, the smaller each part.');
    })
  ];

  const wrap = sk => { const g = sk.gen; sk.gen = () => { for (let i = 0; i < 200; i++) { const q = g(); if (q && Number.isFinite(q.answer)) { q.html = q.html.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); q.tip = q.tip.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); return q; } } throw new Error('generator ' + sk.id); }; return sk; };
  for (const k of ['f-number-sense', 'f-addsub-facts', 'f-written-addsub', 'f-written-muldiv', 'f-first-fractions']) M[k] = M[k].map(wrap);
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
