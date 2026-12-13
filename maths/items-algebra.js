/* Algebra strand: 11 modules of levelled skills. Each gen() returns { html, answer, dp, tip } (fractions use fracAns). */
(function (root) {
  'use strict';
  const I = root.ITEMS, { ri, pick, round, fmt, gcd, fracAns } = I, R = I.R;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const M = I.MODULES;
  const SUP = { 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
  const nz = (lo, hi) => { let v = 0; while (v === 0) v = ri(lo, hi); return v; };
  // One term with its coefficient: 3x², x, −x, 5.
  const term = (c, v, p) => { if (!v || p === 0) return fmt(c); const vv = v + (p > 1 ? SUP[p] || '^' + p : ''); return c === 1 ? vv : c === -1 ? '−' + vv : fmt(c) + vv; };
  // A polynomial from [coef, power] pairs, signs joined as + and −, zero terms dropped.
  const poly = (pairs, v = 'x') => { const t = pairs.filter(([c]) => c !== 0); if (!t.length) return '0';
    return t.map(([c, p], i) => { const s = term(Math.abs(c), v, p); return i === 0 ? (c < 0 ? '−' + s : s) : (c < 0 ? ' − ' : ' + ') + s; }).join(''); };
  const sgn = n => (n < 0 ? ' − ' : ' + ') + fmt(Math.abs(n));          // " + 5" or " − 5"
  const bracket = (a, b, v = 'x') => '(' + poly([[a, 1], [b, 0]], v) + ')';
  const par = n => n < 0 ? '(' + fmt(n) + ')' : fmt(n);
  /* Guided steps: each step is one line of working, marked on its own, with a "choose" list for when a student is stuck.
     S.num  a number answer; S.ex  an expression (form: expanded, factorised or any); S.eq  an equation line.
     alt lists wrong answers to offer beside the right one; ones equal in value to the right answer are dropped. */
  const X = () => I.expr || { check: () => false, sameEquation: () => false };   // expr.js marks algebra; pages without it still load
  const pickAlts = (right, cands, same) => { const out = []; for (const c of cands) if (out.length < 2 && !same(c) && !out.includes(c) && c !== right) out.push(c); return out; };
  const S = {
    // Each builder adds near misses (one more, one less) after the planned wrong answers, so there are always two to offer.
    num: (ask, v, alt) => ({ ask, answer: v, dp: 0, show: fmt(v), keys: 'num', alt: pickAlts(fmt(v), alt.concat([v + 1, v - 1, v + 2]).map(fmt), c => c === fmt(v)) }),
    ex: (ask, show, mode, alt, nf) => ({ ask, form: 'expr', expr: show, mode: mode || 'any', nf, show, keys: /y/.test(show) ? 'exprY' : 'expr', alt: pickAlts(show, alt.concat(show === '0' ? ['1', '−1'] : [show + ' + 1', show + ' − 1']), c => X().check({ form: 'expr', expr: show, mode: 'any' }, c)) }),
    eq: (ask, show, alt, single) => { const m = show.match(/^(.*) = (−?\d+)$/), near = m ? [1, -1, 2].map(d => `${m[1]} = ${fmt(+m[2].replace('−', '-') + d)}`) : [];
      return { ask, form: 'eq', expr: show, single: !!single, show, keys: /y/.test(show) ? 'eqY' : 'eq', alt: pickAlts(show, alt.concat(near), c => X().sameEquation(c, show)) }; },
    // S.dec  a number answer given to dp decimal places.
    dec: (ask, v, dp, alt) => { const r = round(v, dp); return { ask, answer: r, dp, show: fmt(r), keys: 'num', alt: pickAlts(fmt(r), alt.concat([r + 1, r - 1, r + 2]).map(x => fmt(round(x, dp))), c => c === fmt(r)) }; },
    // S.fr  a fraction answer n/d, simplified, typed with the / key; wrong answers are [n, d] pairs.
    fr: (ask, n, d, alt) => { const f = fracAns(n, d); return Object.assign(f, { ask, keys: 'frac', alt: pickAlts(f.show, alt.concat([[n + d, d], [-n, d], [n, d + 1]]).filter(([, q]) => q !== 0).map(([p, q]) => fracAns(p, q).show), c => I.check(f, c)) }); }
  };

  M['a-expressions'] = [
    SK('sub-1', 'S7', 'Substitute into an expression', () => { const a = ri(2, 9), b = ri(1, 12), x = ri(2, 10);
      return { html: `Find ${poly([[a, 1], [b, 0]], 'a')} when a = ${x}`, answer: a * x + b, dp: 0, tip: `Replace a with ${x}: ${a} × ${x} + ${b}.` }; }),
    SK('collect', 'S7', 'Collect like terms', () => { const a = ri(2, 9), b = ri(1, 8), c = ri(1, a - 1), d = ri(1, 6), ask = pick(['x', 'y']);
      return { html: `${poly([[a, 1]], 'x')} + ${term(b, 'y', 1)} − ${term(c, 'x', 1)} + ${term(d, 'y', 1)} = px + qy. Find ${ask === 'x' ? 'p' : 'q'}.`, answer: ask === 'x' ? a - c : b + d, dp: 0, tip: `Add the ${ask} terms on their own: ${ask === 'x' ? `${a} − ${c}` : `${b} + ${d}`}.` }; }),
    SK('sub-neg', 'S8', 'Substitute negative numbers', () => { const p = nz(-5, -1), q = ri(2, 6), a = ri(2, 4), b = ri(2, 5);
      return { html: `Find ${a}p² − ${b}q when p = ${fmt(p)} and q = ${q}`, answer: a * p * p - b * q, dp: 0, tip: `Square first: (${fmt(p)})² = ${p * p}. Then ${a} × ${p * p} − ${b} × ${q}.` }; }),
    SK('mul-terms', 'S8', 'Multiply terms', () => { const a = ri(2, 7), b = ri(2, 6);
      return { html: `${a}a × ${b}ab = k a²b. Find k.`, answer: a * b, dp: 0, tip: `Multiply the numbers (${a} × ${b}) and the letters separately: a × ab = a²b.` }; }),
    SK('formula-sub', 'S9', 'Substitute into a formula', () => { const u = ri(2, 20), a = ri(2, 9) * pick([1, 1, -1]), t = ri(2, 8);
      return { html: `v = u + at. Find v when u = ${u}, a = ${fmt(a)} and t = ${t}.`, answer: u + a * t, dp: 0, tip: `at means a × t = ${fmt(a)} × ${t} = ${fmt(a * t)}. Then add u.` }; }),
    SK('sub-quad', 'C', 'Substitute into harder expressions', () => { const a = ri(2, 4), b = ri(1, 6), c = ri(1, 9), x = nz(-4, 4);
      return { html: `Find ${poly([[a, 2], [-b, 1], [c, 0]])} when x = ${fmt(x)}`, tip: `x² = ${x * x}, so ${a} × ${x * x} − ${b} × ${par(x)} + ${c}. Watch the signs.`, steps: [
        S.num(`x² = ${par(x)}² =`, x * x, [2 * x, -x * x, x]),
        S.num(`${term(a, 'x', 2)} = ${a} × ${x * x} =`, a * x * x, [(a * x) ** 2, a + x * x, 2 * a * x]),
        S.num(`${term(b, 'x', 1)} = ${b} × ${par(x)} =`, b * x, [-b * x, b + x, b * x + 1]),
        S.num(`So ${a * x * x} − ${par(b * x)} + ${c} =`, a * x * x - b * x + c, [a * x * x + b * x + c, a * x * x - b * x - c, a * x * x - b * x + c + 1])] }; })
  ];

  M['a-expand-factorise'] = [
    SK('expand-1', 'S7', 'Expand a bracket', () => { const k = ri(2, 9), a = ri(1, 6), b = nz(-9, 9);
      return { html: `Expand ${k}${bracket(a, b)}`, tip: `Multiply each term inside the bracket by ${k}.`, steps: [
        S.ex(`${k} × ${term(a, 'x', 1)} =`, term(k * a, 'x', 1), 'any', [term(k + a, 'x', 1), term(a, 'x', 1), term(k * a + 1, 'x', 1)]),
        S.num(`${k} × ${par(b)} =`, k * b, [k + b, b, -k * b]),
        S.ex(`So ${k}${bracket(a, b)} =`, poly([[k * a, 1], [k * b, 0]]), 'expanded', [poly([[k * a, 1], [b, 0]]), poly([[a, 1], [k * b, 0]]), poly([[k * a, 1], [-k * b, 0]])])] }; }),
    SK('expand-simplify', 'S8', 'Expand and simplify', () => { const k = ri(2, 5), a = ri(1, 9), m = ri(2, 5), b = nz(-6, 6);
      const e1 = poly([[k, 1], [k * a, 0]]), e2 = poly([[m, 1], [m * b, 0]]);
      return { html: `Expand and simplify ${k}(x + ${a}) + ${m}${bracket(1, b)}`, tip: 'Expand each bracket, then collect the x terms and the number terms.', steps: [
        S.ex(`${k}(x + ${a}) =`, e1, 'expanded', [poly([[k, 1], [a, 0]]), poly([[1, 1], [k * a, 0]]), poly([[k, 1], [k + a, 0]])]),
        S.ex(`${m}${bracket(1, b)} =`, e2, 'expanded', [poly([[m, 1], [b, 0]]), poly([[m, 1], [-m * b, 0]]), poly([[1, 1], [m * b, 0]])]),
        S.ex(`Collect like terms: ${e1} + ${e2.replace(/^−/, '(−') + (e2.startsWith('−') ? ')' : '')} =`, poly([[k + m, 1], [k * a + m * b, 0]]), 'expanded', [poly([[k * m, 1], [k * a + m * b, 0]]), poly([[k + m, 1], [k * a - m * b, 0]]), poly([[k + m, 1], [a + b, 0]])])] }; }),
    SK('factorise-common', 'S8', 'Factorise with a common factor', () => { const k = ri(2, 9); let a = ri(2, 7), b = ri(1, 9); while (gcd(a, b) > 1) b = ri(1, 9);
      const e = poly([[k * a, 1], [k * b, 0]]);
      return { html: `Factorise ${e} fully`, tip: `Find the highest number that divides ${k * a} and ${k * b}, take it outside a bracket, and divide each term by it.`, steps: [
        S.num(`Highest common factor of ${k * a} and ${k * b} =`, k, [1, k * a, k * b, 2 * k]),
        S.ex(`So ${e} =`, `${k}${bracket(a, b)}`, 'factorised', [`${k}${bracket(k * a, b)}`, `${k}${bracket(a, k * b)}`, `${k}${bracket(a + 1, b)}`], 1)] }; }),
    SK('expand-double', 'S9', 'Expand double brackets', () => { const p = nz(-7, 7), q = nz(-7, 7);
      const B = bracket(1, p) + bracket(1, q);
      return { html: `Expand ${B}`, tip: 'Multiply every term in the first bracket by every term in the second, then collect the x terms.', steps: [
        S.ex('x × x =', 'x²', 'any', ['2x', 'x', 'x³']),
        S.ex(`x × ${par(q)} + ${par(p)} × x =`, poly([[p + q, 1]]), 'any', [poly([[p * q, 1]]), poly([[p - q, 1]]), poly([[-(p + q), 1]])]),
        S.num(`${par(p)} × ${par(q)} =`, p * q, [p + q, -p * q, p * q + 1]),
        S.ex(`So ${B} =`, poly([[1, 2], [p + q, 1], [p * q, 0]]), 'expanded', [poly([[1, 2], [p * q, 1], [p + q, 0]]), poly([[1, 2], [p * q, 0]]), poly([[1, 2], [p + q, 1], [-p * q, 0]])])] }; }),
    SK('factorise-quad', 'S9', 'Factorise a quadratic', () => { const p = nz(-7, 7); let q = nz(-7, 7); while (q === p) q = nz(-7, 7);
      const e = poly([[1, 2], [p + q, 1], [p * q, 0]]), lo = Math.min(p, q), hi = Math.max(p, q);
      return { html: `Factorise ${e}`, tip: `Find two numbers that multiply to ${fmt(p * q)} and add to ${fmt(p + q)}. They go in the brackets.`, steps: [
        S.num(`Two numbers multiply to ${fmt(p * q)} and add to ${fmt(p + q)}. The smaller one is`, lo, [-lo, hi, -hi, lo - 1]),
        S.num('The larger one is', hi, [-hi, lo, -lo, hi + 1]),
        S.ex(`So ${e} =`, bracket(1, p) + bracket(1, q), 'factorised', [bracket(1, -p) + bracket(1, -q), bracket(1, p) + bracket(1, -q), bracket(1, p + q) + bracket(1, p * q)], 2)] }; }),
    SK('diff-squares', 'C', 'Difference of two squares', () => { const a = pick([1, 1, 2, 3]); let b = ri(2, 12); while (gcd(a, b) > 1) b = ri(2, 12);
      const A = a > 1 ? a + 'x' : 'x', e = `${a > 1 ? a * a : ''}x² − ${b * b}`, steps = [];
      if (a > 1) steps.push(S.ex(`${a * a}x² is a square. ${a * a}x² = ( ? )². What goes in the bracket?`, A, 'any', [`${a * a}x`, `${a}x²`, `${a * a / 2}x`]));
      steps.push(S.num(`${b * b} is a square. ${b * b} = ( ? )². What goes in the bracket?`, b, [2 * b, b * b, b + 1]));
      steps.push(S.ex(`So ${e} =`, `(${A} + ${b})(${A} − ${b})`, 'factorised', [`(${A} − ${b})²`, `(${A} + ${b})²`, `(${A} + ${b * b})(${A} − 1)`], 2));
      return { html: `Factorise ${e}`, tip: `Both terms are squares: (${A})² and ${b}². A difference of two squares factorises as (${A} + ${b})(${A} − ${b}).`, steps }; }),
    SK('factorise-a', 'E', 'Factorise when x² has a coefficient', () => { const a = pick([2, 3, 5]), c = pick([1, 2, 3].filter(x => x !== a)); let b = nz(-7, 7), d = nz(-7, 7); while (gcd(a, Math.abs(b)) > 1) b = nz(-7, 7); while (gcd(c, Math.abs(d)) > 1) d = nz(-7, 7);
      const m = a * d + b * c, ac = a * c, bd = b * d; if (m === 0) return null;
      const e = poly([[ac, 2], [m, 1], [bd, 0]]), lo = Math.min(a * d, b * c), hi = Math.max(a * d, b * c);
      return { html: `Factorise ${e}`, tip: `Multiply ${ac} × ${par(bd)} = ${fmt(ac * bd)}. Find two numbers that multiply to ${fmt(ac * bd)} and add to ${fmt(m)}, split the middle term with them, then factorise in pairs.`, steps: [
        S.num(`Multiply the x² number by the number term: ${ac} × ${par(bd)} =`, ac * bd, [ac + bd, -ac * bd, bd]),
        S.num(`Two numbers multiply to ${fmt(ac * bd)} and add to ${fmt(m)}. The smaller one is`, lo, [-lo, hi, -hi]),
        S.num('The larger one is', hi, [-hi, lo, -lo]),
        S.ex(`Split the middle term into ${term(lo, 'x', 1)} and ${term(hi, 'x', 1)}, then factorise in pairs. So ${e} =`, bracket(a, b) + bracket(c, d), 'factorised', [bracket(a, d) + bracket(c, b), bracket(a, -b) + bracket(c, -d), bracket(a, b) + bracket(c, -d)], 2)] }; }),
    SK('expand-triple', 'E', 'Expand three brackets', () => { const p = nz(-4, 4), q = nz(-4, 4), r = nz(-4, 4);
      const B3 = bracket(1, p) + bracket(1, q) + bracket(1, r), Q = poly([[1, 2], [p + q, 1], [p * q, 0]]);
      return { html: `Expand ${B3}`, tip: `Expand two brackets first: ${bracket(1, p)}${bracket(1, q)} = ${Q}. Then multiply every term by x and by ${par(r)}, and collect.`, steps: [
        S.ex(`First, ${bracket(1, p)}${bracket(1, q)} =`, Q, 'expanded', [poly([[1, 2], [p * q, 1], [p + q, 0]]), poly([[1, 2], [p * q, 0]]), poly([[1, 2], [p + q, 1], [-p * q, 0]])]),
        S.ex(`x × (${Q}) =`, poly([[1, 3], [p + q, 2], [p * q, 1]]), 'expanded', [poly([[1, 2], [p + q, 1], [p * q, 0]]), poly([[1, 3], [p + q, 2], [p * q, 0]]), poly([[1, 3], [p + q, 1], [p * q, 0]])]),
        S.ex(`${par(r)} × (${Q}) =`, poly([[r, 2], [r * (p + q), 1], [r * p * q, 0]]), 'expanded', [poly([[r, 2], [p + q, 1], [p * q, 0]]), poly([[-r, 2], [-r * (p + q), 1], [-r * p * q, 0]]), poly([[r, 3], [r * (p + q), 2], [r * p * q, 1]])]),
        S.ex(`Collect like terms. So ${B3} =`, poly([[1, 3], [p + q + r, 2], [p * q + q * r + p * r, 1], [p * q * r, 0]]), 'expanded', [poly([[1, 3], [p + q + r, 2], [p * q + q * r + p * r, 1], [-p * q * r, 0]]), poly([[1, 3], [p * q * r, 0]]), poly([[1, 3], [p + q + r, 2], [p * q * r, 1], [p * q + q * r + p * r, 0]])])] }; })
  ];

  M['a-linear'] = [
    SK('two-step', 'S7', 'Solve two-step equations', () => { const a = ri(2, 9), x = ri(-5, 12), b = nz(-15, 15), c = a * x + b;
      return { html: `Solve ${poly([[a, 1], [b, 0]])} = ${fmt(c)}`, tip: `Undo the ${b > 0 ? '+ ' + b : '− ' + -b} first, on both sides. Then divide both sides by ${a}.`, steps: [
        S.eq(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides:`, `${term(a, 'x', 1)} = ${fmt(a * x)}`, [`${term(a, 'x', 1)} = ${fmt(c + b)}`, `${term(a, 'x', 1)} = ${fmt(c)}`, `${term(a, 'x', 1)} = ${fmt(-(a * x))}`]),
        S.eq(`Divide both sides by ${a}:`, `x = ${fmt(x)}`, [`x = ${fmt(a * x - a)}`, `x = ${fmt(-x)}`, `x = ${fmt(a * x * a)}`], true)] }; }),
    SK('both-sides', 'S8', 'Unknowns on both sides', () => { const c = ri(1, 6), a = c + ri(1, 5), x = ri(-6, 10), b = nz(-12, 12), d = (a - c) * x + b, n = a - c;
      const steps = [
        S.eq(`Take ${term(c, 'x', 1)} from both sides:`, `${poly([[n, 1], [b, 0]])} = ${fmt(d)}`, [`${poly([[a + c, 1], [b, 0]])} = ${fmt(d)}`, `${poly([[n, 1], [b, 0]])} = ${fmt(d + c)}`, `${poly([[a, 1], [b, 0]])} = ${fmt(d)}`]),
        S.eq(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides:`, `${term(n, 'x', 1)} = ${fmt(d - b)}`, [`${term(n, 'x', 1)} = ${fmt(d + b)}`, `${term(n, 'x', 1)} = ${fmt(b - d)}`, `${term(n, 'x', 1)} = ${fmt(d)}`], n === 1)];
      if (n > 1) steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(d - b - n)}`, `x = ${fmt(x + 1)}`], true));
      return { html: `Solve ${poly([[a, 1], [b, 0]])} = ${poly([[c, 1], [d, 0]])}`, tip: `Get the x terms on one side by taking ${term(c, 'x', 1)} from both sides. Then solve as usual.`, steps }; }),
    SK('brackets', 'S8', 'Equations with brackets', () => { const k = ri(2, 5), b = nz(-6, 6), c = ri(1, k - 1), x = ri(-4, 10), d = k * (x + b) - c * x, n = k - c;
      const steps = [
        S.eq('Expand the bracket:', `${poly([[k, 1], [k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`, [`${poly([[k, 1], [b, 0]])} = ${poly([[c, 1], [d, 0]])}`, `${poly([[1, 1], [k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`, `${poly([[k, 1], [-k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`]),
        S.eq(`Take ${term(c, 'x', 1)} from both sides:`, `${poly([[n, 1], [k * b, 0]])} = ${fmt(d)}`, [`${poly([[k + c, 1], [k * b, 0]])} = ${fmt(d)}`, `${poly([[n, 1], [k * b, 0]])} = ${fmt(d - c)}`, `${poly([[k, 1], [k * b, 0]])} = ${fmt(d)}`]),
        S.eq(`${k * b > 0 ? 'Subtract ' + Math.abs(k * b) + ' from' : 'Add ' + Math.abs(k * b) + ' to'} both sides:`, `${term(n, 'x', 1)} = ${fmt(d - k * b)}`, [`${term(n, 'x', 1)} = ${fmt(d + k * b)}`, `${term(n, 'x', 1)} = ${fmt(k * b - d)}`, `${term(n, 'x', 1)} = ${fmt(d)}`], n === 1)];
      if (n > 1) steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(x + 1)}`, `x = ${fmt(d - k * b - n)}`], true));
      return { html: `Solve ${k}${bracket(1, b)} = ${poly([[c, 1], [d, 0]])}`, tip: 'Expand the bracket first, then get the x terms on one side.', steps }; }),
    SK('frac-eq', 'S9', 'Equations with fractions', () => { if (R.rnd() < 0.5) { const d = ri(2, 6), x = ri(-5, 15), b = nz(-6, 6), r = (x + b) / d;
        if (Number.isInteger(r)) return { html: `Solve <sup>${poly([[1, 1], [b, 0]])}</sup>⁄<sub>${d}</sub> = ${fmt(r)}`, tip: `Multiply both sides by ${d} first. Then ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)}.`, steps: [
          S.eq(`Multiply both sides by ${d}:`, `${poly([[1, 1], [b, 0]])} = ${fmt(d * r)}`, [`${poly([[1, 1], [b, 0]])} = ${fmt(r)}`, `${poly([[1, 1], [d * b, 0]])} = ${fmt(d * r)}`, `${poly([[1, 1], [b, 0]])} = ${fmt(d + r)}`]),
          S.eq(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides:`, `x = ${fmt(x)}`, [`x = ${fmt(d * r + b)}`, `x = ${fmt(-x)}`, `x = ${fmt(r - b)}`], true)] }; }
      // (2x + b)/3 = (x + k)/2  ->  2(2x + b) = 3(x + k)  ->  x = 3k − 2b
      const b = nz(-5, 5), k = nz(-6, 6), x = 3 * k - 2 * b;
      return { html: `Solve <sup>${poly([[2, 1], [b, 0]])}</sup>⁄<sub>3</sub> = <sup>${poly([[1, 1], [k, 0]])}</sup>⁄<sub>2</sub>`, tip: `Multiply both sides by 6 to clear the fractions: 2${bracket(2, b)} = 3${bracket(1, k)}. Then solve.`, steps: [
        S.eq('Multiply both sides by 6 and expand:', `${poly([[4, 1], [2 * b, 0]])} = ${poly([[3, 1], [3 * k, 0]])}`, [`${poly([[2, 1], [b, 0]])} = ${poly([[1, 1], [k, 0]])}`, `${poly([[6, 1], [3 * b, 0]])} = ${poly([[2, 1], [2 * k, 0]])}`, `${poly([[4, 1], [b, 0]])} = ${poly([[3, 1], [k, 0]])}`, `${poly([[4, 1], [2 * b, 0]])} = ${poly([[3, 1], [2 * k, 0]])}`, `${poly([[4, 1], [2 * b, 0]])} = ${poly([[3, 1], [-3 * k, 0]])}`]),
        S.eq('Take 3x from both sides:', `${poly([[1, 1], [2 * b, 0]])} = ${fmt(3 * k)}`, [`${poly([[7, 1], [2 * b, 0]])} = ${fmt(3 * k)}`, `${poly([[1, 1], [2 * b, 0]])} = ${fmt(-3 * k)}`, `${poly([[1, 1], [2 * b, 0]])} = ${fmt(k)}`]),
        S.eq(`${2 * b > 0 ? 'Subtract ' + Math.abs(2 * b) + ' from' : 'Add ' + Math.abs(2 * b) + ' to'} both sides:`, `x = ${fmt(x)}`, [`x = ${fmt(3 * k + 2 * b)}`, `x = ${fmt(-x)}`, `x = ${fmt(k - b)}`], true)] }; }),
    SK('inequality', 'S9', 'Solve inequalities', () => { const a = ri(2, 8), x = ri(-4, 10), b = nz(-12, 12), s = pick(['<', '≤', '>', '≥']), E = t => t.replace('<', '&lt;').replace('>', '&gt;'), c = a * x + b;
      return { html: `Solve ${poly([[a, 1], [b, 0]])} ${E(s)} ${fmt(c)}`, tip: `Solve it like an equation: ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)}, then divide by ${a}. The sign stays the same because ${a} is positive.`, steps: [
        S.num(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides. ${term(a, 'x', 1)} ${s} ?`, a * x, [c + b, c, -a * x]),
        S.num(`Divide both sides by ${a}. ${a} is positive, so the sign stays the same. x ${s} ?`, x, [-x, a * x - a, x + 1])] }; }),
    SK('ineq-integers', 'C', 'Integers that satisfy an inequality', () => { const a = ri(2, 3), b = nz(-5, 5); const lo = ri(-8, 0), hi = lo + ri(6, 14);
      const xs = []; for (let x = -50; x <= 50; x++) { const v = a * x + b; if (v > lo && v <= hi) xs.push(x); }
      const f = xs[0], l = xs[xs.length - 1];
      return { html: `How many integers x satisfy ${fmt(lo)} &lt; ${poly([[a, 1], [b, 0]])} ≤ ${fmt(hi)}?`, tip: `Do the same to all three parts: ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)}, divide by ${a}. Then count the whole numbers in the range.`, steps: [
        S.num(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} all three parts: ${fmt(lo - b)} < ${term(a, 'x', 1)} ≤ ?`, hi - b, [hi + b, hi, b - hi]),
        S.num(`Divide all three parts by ${a}: ${fmt(round((lo - b) / a, 2))} < x ≤ ${fmt(round((hi - b) / a, 2))}. The smallest whole number x can be is`, f, [f - 1, -f, f + 2]),
        S.num('The largest whole number x can be is', l, [l + 1, -l, l - 1]),
        S.num(`So how many integers from ${fmt(f)} to ${fmt(l)}?`, xs.length, [l - f, l - f + 2, xs.length + 2])] }; }),
    SK('ineq-negative', 'C', 'Inequalities with a negative x term', () => { const a = ri(2, 6), x = ri(-5, 8), b = ri(1, 20);
      return { html: `Solve ${b} − ${term(a, 'x', 1)} &lt; ${fmt(b - a * x)}`, tip: `Subtract ${b}: −${a}x < ${fmt(-a * x)}. Dividing by a negative number turns < into >.`, steps: [
        S.num(`Subtract ${b} from both sides. −${a}x < ?`, -a * x, [a * x, 2 * b - a * x, b - a * x]),
        S.num(`Divide both sides by −${a}. Dividing by a negative number turns < into >. x > ?`, x, [-x, x + 1, -a * x])] }; }),
    SK('algebraic-frac-eq', 'E', 'Equations with x in the denominator', () => { const a = ri(2, 6), b = ri(2, 6); let p = nz(-5, 5), q = nz(-5, 5); if (a === b) return null;
      // a/(x + p) = b/(x + q)  ->  a(x + q) = b(x + p)  ->  (a − b)x = b p − a q
      const n = a - b, r = b * p - a * q, steps = [
        S.eq('Cross-multiply and expand both sides:', `${poly([[a, 1], [a * q, 0]])} = ${poly([[b, 1], [b * p, 0]])}`, [`${poly([[a, 1], [q, 0]])} = ${poly([[b, 1], [p, 0]])}`, `${poly([[a, 1], [a * p, 0]])} = ${poly([[b, 1], [b * q, 0]])}`, `${poly([[b, 1], [a * q, 0]])} = ${poly([[a, 1], [b * p, 0]])}`, `${poly([[a, 1], [a * q, 0]])} = ${poly([[b, 1], [-b * p, 0]])}`]),
        S.eq('Get the x terms on one side and the numbers on the other:', `${term(n, 'x', 1)} = ${fmt(r)}`, [`${term(a + b, 'x', 1)} = ${fmt(r)}`, `${term(n, 'x', 1)} = ${fmt(b * p + a * q)}`, `${term(n, 'x', 1)} = ${fmt(a * q - b * p + 2)}`], n === 1)];
      if (n !== 1) steps.push(S.fr(`Divide both sides by ${fmt(n)}. x =`, r, n, [[n, r || 1], [-r, n], [r, n + 1]]));
      return { html: `Solve <sup>${a}</sup>⁄<sub>${poly([[1, 1], [p, 0]])}</sub> = <sup>${b}</sup>⁄<sub>${poly([[1, 1], [q, 0]])}</sub>`, answer: r / n, tip: `Cross-multiply: ${a}${bracket(1, q)} = ${b}${bracket(1, p)}. Give a fraction if it is not whole.`, steps }; })
  ];
  // Retry wrapper: some generators return null for a bad draw, or give an unusable case.
  // It also writes negative numbers in the question with a true minus sign.
  const wrap = sk => { const g = sk.gen; sk.gen = () => { for (let i = 0; i < 50; i++) { const q = g(); if (q && (q.steps || Number.isFinite(q.answer))) { q.html = q.html.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); q.tip = q.tip.replace(/(^|[\s(,=>])-(\d)/g, '$1−$2'); return q; } } throw new Error('generator ' + sk.id); }; return sk; };
  // Guard: x must not make a denominator zero.
  M['a-linear'][7].gen = (g => () => { for (;;) { const q = g(); if (!q) continue; const m = q.html.match(/<sub>x([^<]*)<\/sub>/g); const x = q.answer; let okq = true;
    for (const s of m || []) { const n = s.replace(/<\/?sub>/g, '').replace('x', '').replace('−', '-').replace(/\s/g, ''); if (n && Math.abs(x + Number(n)) < 1e-9) okq = false; } if (okq) return q; } })(M['a-linear'][7].gen);

  M['a-formulae'] = [
    SK('use-formula', 'S7', 'Use a formula', () => { const l = ri(3, 20), w = ri(2, 15);
      return pick([{ html: `P = 2(l + w). Find P when l = ${l} and w = ${w}.`, answer: 2 * (l + w), dp: 0, tip: 'Add l and w first, then double.' },
        { html: `A = lw. Find A when l = ${l} and w = ${w}.`, answer: l * w, dp: 0, tip: 'lw means l × w.' }]); }),
    SK('formula-back', 'S8', 'Work backwards from a formula', () => { const m = ri(2, 9), c = nz(-10, 10), x = ri(-5, 12), Y = m * x + c;
      return { html: `y = ${poly([[m, 1], [c, 0]])}. Find x when y = ${fmt(Y)}.`, tip: `Put y = ${fmt(Y)} in, then solve ${fmt(Y)} = ${poly([[m, 1], [c, 0]])}.`, steps: [
        S.eq(`Put y = ${fmt(Y)} into the formula:`, `${fmt(Y)} = ${poly([[m, 1], [c, 0]])}`, [`${fmt(Y)} = ${poly([[m, 1], [-c, 0]])}`, `${fmt(Y)} = ${poly([[c, 1], [m, 0]])}`, `${fmt(Y + 1)} = ${poly([[m, 1], [c, 0]])}`]),
        S.eq(`${c > 0 ? 'Subtract ' + Math.abs(c) + ' from' : 'Add ' + Math.abs(c) + ' to'} both sides:`, `${fmt(m * x)} = ${term(m, 'x', 1)}`, [`${fmt(Y + c)} = ${term(m, 'x', 1)}`, `${fmt(Y)} = ${term(m, 'x', 1)}`, `${fmt(-m * x)} = ${term(m, 'x', 1)}`]),
        S.eq(`Divide both sides by ${m}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(x + 1)}`, `x = ${fmt(m * x - m)}`], true)] }; }),
    SK('subject-1', 'S9', 'Change the subject', () => { const u = ri(2, 20), a = ri(2, 10), t = ri(2, 9), v = u + a * t;
      return { html: `v = u + at. Find t when v = ${v}, u = ${u} and a = ${a}.`, tip: 'Make t the subject: take u from both sides, then divide by a. So t = (v − u) ÷ a.', steps: [
        S.num(`Take u from both sides: at = v − u = ${v} − ${u} =`, a * t, [v + u, v, a * t + 1]),
        S.num(`Divide both sides by a: t = ${a * t} ÷ ${a} =`, t, [a * t - a, t + 1, a])] }; }),
    SK('subject-square', 'C', 'Change the subject with powers and roots', () => { const r = ri(2, 15), A = round(Math.PI * r * r, 2);
      return pick([{ html: `A = πr². Find r when A = ${A}, to 2 decimal places.`, tip: 'r = √(A ÷ π).', steps: [
          S.dec(`Divide both sides by π: r² = ${A} ÷ π, to 2 decimal places:`, A / Math.PI, 2, [A * Math.PI, Math.sqrt(A), A / 3]),
          S.dec('Take the square root. r =', Math.sqrt(A / Math.PI), 2, [A / Math.PI / 2, Math.sqrt(A), r * r])] },
        { html: `E = ½mv². Find v when E = ${r * r * 2} and m = 4.`, tip: 'v = √(2E ÷ m).', steps: [
          S.num(`Multiply both sides by 2: mv² = 2E = 2 × ${r * r * 2} =`, 4 * r * r, [r * r, r * r * 2 + 2, 8 * r * r]),
          S.num(`Divide both sides by m = 4: v² = ${4 * r * r} ÷ 4 =`, r * r, [4 * r * r - 4, 2 * r * r, r]),
          S.num(`Take the square root: v = √${r * r} =`, r, [r * r, 2 * r, r + 1])] }]); }),
    SK('subject-twice', 'E', 'Subject appears twice', () => { const y = pick([3, 4, 5, 6, 7, -2, -3]), n = y - 2;
      // y = (2x + 3)/(x − 1)  ->  y(x − 1) = 2x + 3  ->  (y − 2)x = y + 3
      const steps = [
        S.eq(`Put y = ${fmt(y)} in and multiply both sides by (x − 1). Expand:`, `${poly([[y, 1], [-y, 0]])} = 2x + 3`, [`${poly([[y, 1], [-1, 0]])} = 2x + 3`, `${poly([[y, 1], [y, 0]])} = 2x + 3`, `${poly([[y, 1], [-y, 0]])} = 2x − 3`]),
        S.eq('Get the x terms on one side and the numbers on the other:', `${term(n, 'x', 1)} = ${fmt(y + 3)}`, [`${term(-n, 'x', 1)} = ${fmt(y + 3)}`, `${term(n, 'x', 1)} = ${fmt(y - 3)}`, `${term(n, 'x', 1)} = ${fmt(3 - y)}`], n === 1)];
      if (n !== 1) steps.push(S.fr(`Divide both sides by ${fmt(n)}. x =`, y + 3, n, [[n, y + 3 || 1], [y - 3, n], [y + 3, y]]));
      return { html: `y = <sup>2x + 3</sup>⁄<sub>x − 1</sub>. Find x when y = ${fmt(y)}.`, tip: 'Multiply out: y(x − 1) = 2x + 3, so yx − 2x = y + 3 and x = (y + 3) ÷ (y − 2). Give a fraction if it is not whole.', steps }; })
  ];

  M['a-sequences'] = [
    SK('next-term', 'S7', 'Continue a sequence', () => { const a = ri(-10, 20), d = nz(-7, 9);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a + i * d)).join(', ')}, … What is the next term?`, answer: a + 4 * d, dp: 0, tip: d > 0 ? `The terms go up by ${d} each time.` : `The terms go down by ${-d} each time.` }; }),
    SK('term-from-rule', 'S8', 'Find a term from the nth term', () => { const a = ri(2, 9), b = nz(-10, 10), n = pick([10, 12, 15, 20, 25, 50, 100]);
      return { html: `The nth term is ${poly([[a, 1], [b, 0]], 'n')}. Find the ${n}th term.`, answer: a * n + b, dp: 0, tip: `Put n = ${n}: ${a} × ${n} ${b < 0 ? '−' : '+'} ${Math.abs(b)}.` }; }),
    SK('nth-term', 'S8', 'Find the nth term', () => { const d = nz(-6, 9), a = ri(-8, 15);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a + i * d)).join(', ')}, … Find the nth term, an + b.`, tip: `a is the difference, ${fmt(d)}. For b, work out the term before the first: ${fmt(a)} − ${par(d)}.`, steps: [
        S.num('The difference between terms is a =', d, [-d, a, d + 1]),
        S.num(`b is the term before the first: ${fmt(a)} − ${par(d)} =`, a - d, [a + d, a, d - a])] }; }),
    SK('which-term', 'S9', 'Which term is it?', () => { const a = ri(2, 8), b = nz(-9, 12), n = ri(12, 60), V = a * n + b;
      return { html: `The nth term is ${poly([[a, 1], [b, 0]], 'n')}. Which term is equal to ${V}?`, tip: `Solve ${poly([[a, 1], [b, 0]], 'n')} = ${V}.`, steps: [
        S.num(`Solve ${poly([[a, 1], [b, 0]], 'n')} = ${V}. ${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides: ${a}n =`, a * n, [V + b, V, a * n + 1]),
        S.num(`Divide both sides by ${a}: n =`, n, [a * n - a, n + 1, V])] }; }),
    SK('quad-next', 'C', 'Quadratic sequences', () => { const a = pick([1, 1, 2]), b = ri(-3, 4), c = ri(-5, 6), t = n => a * n * n + b * n + c;
      return { html: `${[1, 2, 3, 4].map(n => fmt(t(n))).join(', ')}, … What is the next term?`, answer: t(5), dp: 0, tip: `The differences go up by ${2 * a} each time. Find the next difference and add it.` }; }),
    SK('geometric', 'C', 'Geometric sequences', () => { const a = ri(1, 5), r = pick([2, 3, -2]), n = ri(6, 8);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a * r ** i)).join(', ')}, … Find the ${n}th term.`, answer: a * r ** (n - 1), dp: 0, tip: `Each term is multiplied by ${fmt(r)}. The nth term is ${a} × ${par(r)}^(n − 1).` }; }),
    SK('quad-nth', 'E', 'nth term of a quadratic sequence', () => { const a = pick([1, 2, 3]), b = ri(-4, 5), c = ri(-5, 6), t = n => a * n * n + b * n + c;
      return { html: `${[1, 2, 3, 4].map(n => fmt(t(n))).join(', ')}, … Find the nth term, an² + bn + c.`, tip: `The second difference is ${2 * a}, so a = ${a}. Take ${term(a, 'n', 2)} away from each term and find the nth term of what is left.`, steps: [
        S.num('Find the differences, then the differences of those. The second difference is', 2 * a, [a, t(2) - t(1), 4 * a]),
        S.num('Halve the second difference. a =', a, [2 * a, a + 1, -a]),
        S.num(`Take ${term(a, 'n', 2)} away from each term: ${[1, 2, 3, 4].map(n => fmt(b * n + c)).join(', ')}. This goes up by b =`, b, [-b, c, b + c]),
        S.num('c is the term before the first of those. c =', c, [b + c, -c, c - b])] }; })
  ];

  M['a-straight-lines'] = [
    SK('gradient-points', 'S8', 'Gradient from two points', () => { const m = nz(-4, 5), x1 = ri(-5, 4), dx = ri(1, 5), y1 = ri(-6, 6), x2 = x1 + dx, y2 = y1 + m * dx;
      return { html: `Find the gradient of the line through (${fmt(x1)}, ${fmt(y1)}) and (${fmt(x2)}, ${fmt(y2)}).`, tip: 'Gradient = change in y ÷ change in x.', steps: [
        S.num(`Change in y: ${fmt(y2)} − ${par(y1)} =`, m * dx, [y2 + y1, -m * dx, m * dx + 1]),
        S.num(`Change in x: ${fmt(x2)} − ${par(x1)} =`, dx, [x2 + x1, -dx, dx + 1]),
        S.num(`Gradient = ${fmt(m * dx)} ÷ ${dx} =`, m, [-m, dx, m * dx])] }; }),
    SK('read-equation', 'S8', 'Gradient and intercept from an equation', () => { const m = nz(-6, 6), c = nz(-9, 9), k = pick([1, 2, 3]), ask = pick(['m', 'c']);
      const html = k === 1 ? `y = ${poly([[m, 1], [c, 0]])}` : `${k}y = ${poly([[k * m, 1], [k * c, 0]])}`;
      return { html: `${html}. What is the ${ask === 'm' ? 'gradient' : 'y-intercept'}?`, answer: ask === 'm' ? m : c, dp: 2, tip: k === 1 ? 'In y = mx + c, m is the gradient and c is the y-intercept.' : `Divide everything by ${k} first to get y = mx + c.` }; }),
    SK('line-through', 'S9', 'Equation of a line through a point', () => { const m = nz(-5, 5), x = ri(-4, 5), c = nz(-8, 8), y = m * x + c;
      return { html: `A line has gradient ${fmt(m)} and passes through (${fmt(x)}, ${fmt(y)}). Find its equation, y = mx + c.`, tip: `Put the point in: ${fmt(y)} = ${fmt(m)} × ${par(x)} + c, then find c.`, steps: [
        S.num(`Put the point into y = ${term(m, 'x', 1)} + c: ${fmt(y)} = ${fmt(m)} × ${par(x)} + c. Work out ${fmt(m)} × ${par(x)}:`, m * x, [m + x, -m * x, m * x + 1]),
        S.num(`So c = ${fmt(y)} − ${par(m * x)} =`, c, [y + m * x, -c, c + 1]),
        S.eq('So the equation is', `y = ${poly([[m, 1], [c, 0]])}`, [`y = ${poly([[m, 1], [-c, 0]])}`, `y = ${poly([[c, 1], [m, 0]])}`, `y = ${poly([[-m, 1], [c, 0]])}`])] }; }),
    SK('midpoint', 'C', 'Midpoint and length of a line segment', () => { const x1 = ri(-6, 6), y1 = ri(-6, 6), dx = nz(-8, 8), dy = nz(-8, 8), x2 = x1 + dx, y2 = y1 + dy, t = pick(['mx', 'my', 'len']);
      const P = `(${fmt(x1)}, ${fmt(y1)}) and (${fmt(x2)}, ${fmt(y2)})`;
      if (t === 'len') return { html: `Find the length of the line from (${fmt(x1)}, ${fmt(y1)}) to (${fmt(x2)}, ${fmt(y2)}), to 2 decimal places.`, tip: `Use Pythagoras: √(${par(dx)}² + ${par(dy)}²).`, steps: [
        S.num(`Change in x is ${fmt(dx)}. Square it: ${par(dx)}² =`, dx * dx, [2 * dx, -dx * dx, Math.abs(dx)]),
        S.num(`Change in y is ${fmt(dy)}. Square it: ${par(dy)}² =`, dy * dy, [2 * dy, -dy * dy, Math.abs(dy)]),
        S.num('Add them:', dx * dx + dy * dy, [dx * dx - dy * dy, Math.abs(dx + dy) ** 2, dx * dx + dy * dy + 1]),
        S.dec('Take the square root, to 2 decimal places:', Math.hypot(dx, dy), 2, [(dx * dx + dy * dy) / 2, Math.abs(dx) + Math.abs(dy), Math.hypot(dx, dy) + 0.5])] };
      const v = t === 'mx' ? [x1, x2] : [y1, y2], L = t === 'mx' ? 'x' : 'y';
      return { html: `Find the midpoint of ${P}. Give its ${L}-coordinate.`, tip: 'Add the two coordinates and halve.', steps: [
        S.num(`Add the ${L}-coordinates: ${fmt(v[0])} + ${par(v[1])} =`, v[0] + v[1], [v[1] - v[0], v[0] - v[1], v[0] + v[1] + 1]),
        S.dec('Halve it:', (v[0] + v[1]) / 2, 1, [v[0] + v[1], (v[1] - v[0]) / 2, -(v[0] + v[1]) / 2])] }; }),
    SK('parallel', 'C', 'Parallel lines', () => { const m = nz(-5, 5), c0 = nz(-6, 6), x = ri(-3, 4), c = nz(-9, 9);
      return { html: `A line is parallel to y = ${poly([[m, 1], [c0, 0]])} and passes through (${fmt(x)}, ${fmt(m * x + c)}). Its equation is y = ${term(m, 'x', 1)} + c. Find c.`, answer: c, dp: 2, tip: `Parallel lines have the same gradient, ${fmt(m)}. Put the point in to find c.` }; }),
    SK('perp-gradient', 'E', 'Perpendicular gradients', () => { const n = nz(-5, 5), d = pick([1, 1, 2, 3]); const m = n / d; if (gcd(Math.abs(n), d) > 1) return null;
      return Object.assign(fracAns(-d, n), { html: `A line has gradient ${d === 1 ? fmt(n) : (n < 0 ? '−' : '') + `<sup>${Math.abs(n)}</sup>⁄<sub>${d}</sub>`}. What is the gradient of a line perpendicular to it?`, tip: 'Perpendicular gradients multiply to −1: turn the fraction upside down and change the sign.' }); }),
    SK('perp-line', 'E', 'Equation of a perpendicular line', () => { const m = pick([2, 3, -2, -3, 4]), x = m * ri(-2, 2) || m, c = nz(-6, 6), mx = -x / m, y = mx + c, g = fracAns(-1, m).show;
      return { html: `A line is perpendicular to y = ${poly([[m, 1], [nz(-5, 5), 0]])} and passes through (${fmt(x)}, ${fmt(y)}). Its equation is y = mx + c. Find m and c.`, tip: `The perpendicular gradient is −1/${m < 0 ? '(' + fmt(m) + ')' : m}. Put the point in to find c.`, steps: [
        S.fr(`The perpendicular gradient is −1 ÷ ${par(m)}. m =`, -1, m, [[m, 1], [1, m], [-m, 1]]),
        S.num(`Put the point in: ${fmt(y)} = ${g} × ${par(x)} + c. Work out ${g} × ${par(x)}:`, mx, [-mx, x * m, mx + 1]),
        S.num(`So c = ${fmt(y)} − ${par(mx)} =`, c, [y + mx, -c, c + 1])] }; })
  ];

  M['a-simultaneous'] = [
    SK('sim-add', 'S9', 'Simultaneous equations by elimination', () => { const x = ri(-4, 8), y = ri(-4, 8), a = ri(1, 5), b = ri(1, 5), c = ri(1, 5);
      const eq = (p, q) => `${term(p, 'x', 1)} ${q < 0 ? '−' : '+'} ${term(Math.abs(q), 'y', 1)}`, e1 = a * x + b * y, n = a + c;
      const steps = [
        S.eq('Add the two equations. The y terms cancel:', `${term(n, 'x', 1)} = ${fmt(n * x)}`, [`${term(n, 'x', 1)} = ${fmt(e1 - (c * x - b * y))}`, `${term(a - c, 'x', 1)} = ${fmt((a - c) * x)}`, `${term(n, 'x', 1)} = ${fmt(-n * x)}`], n === 1)];
      if (n > 1) steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(x + 1)}`, `x = ${fmt(n * x - n)}`], true));
      steps.push(Object.assign(S.eq(a * x === 0 ? 'Put x = 0 into the first equation:' : `Put x = ${fmt(x)} into the first equation and ${a * x > 0 ? 'take ' + fmt(a * x) + ' from' : 'add ' + fmt(-a * x) + ' to'} both sides:`, `${term(b, 'y', 1)} = ${fmt(b * y)}`, [`${term(b, 'y', 1)} = ${fmt(e1 + a * x)}`, `${term(b, 'y', 1)} = ${fmt(e1)}`, `${term(b, 'y', 1)} = ${fmt(-b * y)}`], b === 1), { keys: 'eqY' }));
      if (b > 1) steps.push(Object.assign(S.eq(`Divide both sides by ${b}:`, `y = ${fmt(y)}`, [`y = ${fmt(-y)}`, `y = ${fmt(y + 1)}`, `y = ${fmt(b * y - b)}`], true), { keys: 'eqY' }));
      return { html: `${eq(a, b)} = ${fmt(e1)}<br>${eq(c, -b)} = ${fmt(c * x - b * y)}<br><small>Solve for x and y.</small>`, tip: `Add the two equations: + ${term(b, 'y', 1)} and − ${term(b, 'y', 1)} cancel, leaving only x.`, steps }; }),
    SK('sim-multiply', 'C', 'Elimination after multiplying', () => { const x = ri(-5, 6), y = ri(-5, 6); const a = ri(2, 5), b = ri(1, 4), c = ri(1, 4), d = ri(2, 5);
      const eq = (p, q) => `${term(p, 'x', 1)} ${q < 0 ? '−' : '+'} ${term(Math.abs(q), 'y', 1)}`, e1 = a * x + b * y, e2 = c * x - d * y, n = a * d + b * c;
      const steps = [S.eq(`Multiply the first equation by ${d}, so the y terms match:`, `${eq(a * d, b * d)} = ${fmt(d * e1)}`, [`${eq(a * d, b)} = ${fmt(d * e1)}`, `${eq(a * d, b * d)} = ${fmt(e1)}`, `${eq(a, b * d)} = ${fmt(d * e1)}`])];
      if (b > 1) steps.push(S.eq(`Multiply the second equation by ${b}:`, `${eq(b * c, -b * d)} = ${fmt(b * e2)}`, [`${eq(b * c, -d)} = ${fmt(b * e2)}`, `${eq(b * c, -b * d)} = ${fmt(e2)}`, `${eq(c, -b * d)} = ${fmt(b * e2)}`]));
      steps.push(S.eq('Add the two equations. The y terms cancel:', `${term(n, 'x', 1)} = ${fmt(n * x)}`, [`${term(a * d - b * c, 'x', 1)} = ${fmt(d * e1 - b * e2)}`, `${term(n, 'x', 1)} = ${fmt(d * e1 - b * e2)}`, `${term(n, 'x', 1)} = ${fmt(-n * x)}`]));
      steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(x + 1)}`, `x = ${fmt(n * x - n)}`], true));
      steps.push(S.eq(a * x === 0 ? 'Put x = 0 into the first equation:' : `Put x = ${fmt(x)} into the first equation and ${a * x > 0 ? 'take ' + fmt(a * x) + ' from' : 'add ' + fmt(-a * x) + ' to'} both sides:`, `${term(b, 'y', 1)} = ${fmt(b * y)}`, [`${term(b, 'y', 1)} = ${fmt(e1 + a * x)}`, `${term(b, 'y', 1)} = ${fmt(e1)}`, `${term(b, 'y', 1)} = ${fmt(-b * y)}`], b === 1));
      if (b > 1) steps.push(S.eq(`Divide both sides by ${b}:`, `y = ${fmt(y)}`, [`y = ${fmt(-y)}`, `y = ${fmt(y + 1)}`, `y = ${fmt(b * y - b)}`], true));
      return { html: `${eq(a, b)} = ${fmt(e1)}<br>${eq(c, -d)} = ${fmt(e2)}<br><small>Solve for x and y.</small>`, tip: `Multiply so the y terms have the same number in front (${b * d}y), then add the equations to remove y.`, steps }; }),
    SK('sim-context', 'C', 'Simultaneous equations in context', () => { const pa = ri(2, 9) * 10, pb = ri(2, 9) * 10 + 5, n1 = ri(2, 5), m1 = ri(1, 4), n2 = ri(1, 4), m2 = ri(2, 5); if (n1 * m2 === n2 * m1) return null; const ask = pick(['a', 'b']);
      const A = n => n + (n === 1 ? ' apple' : ' apples'), B = n => n + (n === 1 ? ' banana' : ' bananas'), T1 = n1 * pa + m1 * pb, T2 = n2 * pa + m2 * pb;
      const eq = (p, q) => `${term(p, 'x', 1)} + ${term(q, 'y', 1)}`;
      // Remove the letter that is not asked for: match its numbers by the lowest common multiple, then subtract.
      const t = ask === 'a' ? 'x' : 'y', o = ask === 'a' ? 'y' : 'x', c1 = ask === 'a' ? m1 : n1, c2 = ask === 'a' ? m2 : n2, L = c1 * c2 / gcd(c1, c2), k1 = L / c1, k2 = L / c2;
      const u1 = ask === 'a' ? n1 : m1, u2 = ask === 'a' ? n2 : m2, D = Math.abs(u1 * k1 - u2 * k2), val = ask === 'a' ? pa : pb;
      const mul = [k1 > 1 ? `the first equation by ${k1}` : '', k2 > 1 ? `the second by ${k2}` : ''].filter(Boolean).join(' and ');
      const steps = [
        S.eq('Let x be the price of one apple and y the price of one banana, in cents. Write the first shopping list as an equation:', `${eq(n1, m1)} = ${T1}`, [`${eq(m1, n1)} = ${T1}`, `${eq(n1, m1)} = ${T2}`]),
        S.eq('Now the second shopping list:', `${eq(n2, m2)} = ${T2}`, [`${eq(m2, n2)} = ${T2}`, `${eq(n2, m2)} = ${T1}`]),
        S.eq(`${mul ? 'Multiply ' + mul + ', then s' : 'S'}ubtract one equation from the other. The ${o} terms cancel:`, `${term(D, t, 1)} = ${fmt(D * val)}`, [`${term(u1 * k1 + u2 * k2, t, 1)} = ${fmt(k1 * T1 + k2 * T2)}`, `${term(D, t, 1)} = ${fmt(Math.abs(k1 * T1 - T2))}`, `${term(D, t, 1)} = ${fmt(Math.abs(T1 - T2))}`], D === 1)];
      if (D > 1) steps.push(S.eq(`Divide both sides by ${D}:`, `${t} = ${val}`, [`${t} = ${val + 10}`, `${t} = ${val - 5}`, `${t} = ${fmt(D * val - D)}`], true));
      return { html: `${A(n1)} and ${B(m1)} cost ${T1} cents. ${A(n2)} and ${B(m2)} cost ${T2} cents. How much is one ${ask === 'a' ? 'apple' : 'banana'}, in cents?`, tip: 'Write two equations, one for each shopping list, and solve them together.', steps }; }),
    SK('sim-quad', 'E', 'A line and a curve', () => { const r1 = ri(-5, 5); let r2 = ri(-5, 5); while (r2 === r1) r2 = ri(-5, 5); const m = nz(-3, 4), k = ri(-6, 6), p = m - (r1 + r2), q = k + r1 * r2;
      const fac = (a, b) => [a, b].map(r => r === 0 ? 'x' : bracket(1, -r)).join(''), quad = poly([[1, 2], [-(r1 + r2), 1], [r1 * r2, 0]]), lo = Math.min(r1, r2), hi = Math.max(r1, r2);
      return { html: `y = ${poly([[1, 2], [p, 1], [q, 0]])}<br>y = ${poly([[m, 1], [k, 0]])}<br><small>Find the larger x value where they meet.</small>`, tip: `Set them equal: ${poly([[1, 2], [p, 1], [q, 0]])} = ${poly([[m, 1], [k, 0]])}, rearrange to = 0 and factorise.`, steps: [
        S.eq('Set the two equal and move everything to one side:', `${quad} = 0`, [`${poly([[1, 2], [p + m, 1], [q + k, 0]])} = 0`, `${poly([[1, 2], [p, 1], [q - k, 0]])} = 0`, `${poly([[1, 2], [p - m, 1], [q, 0]])} = 0`]),
        S.ex(`Factorise ${quad}:`, fac(r1, r2), 'factorised', [fac(-r1, -r2), fac(r1, -r2), fac(r2 + 1, r1 - 1)], 2),
        S.num('So the larger x value is', hi, [-hi, lo, -lo])] }; })
  ];

  M['a-quadratics'] = [
    SK('solve-factor', 'S9', 'Solve by factorising', () => { const p = ri(-8, 8); let q = ri(-8, 8); while (q === p) q = ri(-8, 8); const big = pick([true, false]);
      const fac = (a, b) => [a, b].map(r => r === 0 ? 'x' : bracket(1, -r)).join(''), quad = poly([[1, 2], [-(p + q), 1], [p * q, 0]]), ans = big ? Math.max(p, q) : Math.min(p, q), other = big ? Math.min(p, q) : Math.max(p, q);
      return { html: `Solve ${quad} = 0. Give the ${big ? 'larger' : 'smaller'} solution.`, tip: `Factorise into (x − a)(x − b): find two numbers that multiply to ${fmt(p * q)} and add to ${fmt(-(p + q))}. Each bracket can be 0, so change their signs.`, steps: [
        S.ex(`Factorise ${quad}:`, fac(p, q), 'factorised', [fac(-p, -q), fac(p, -q), fac(p + 1, q - 1)], 2),
        S.num(`Each bracket can equal 0. So the ${big ? 'larger' : 'smaller'} solution is`, ans, [-ans, other, -other])] }; }),
    SK('solve-square', 'C', 'Solve ax² = b', () => { const a = ri(2, 5), x = ri(2, 12), c = ri(0, 1) ? ri(1, 20) : 0, steps = [];
      if (c) steps.push(S.eq(`Subtract ${c} from both sides:`, `${term(a, 'x', 2)} = ${a * x * x}`, [`${term(a, 'x', 2)} = ${a * x * x + 2 * c}`, `${term(a, 'x', 2)} = ${a * x * x + c}`, `${term(a, 'x', 1)} = ${a * x * x}`]));
      steps.push(S.eq(`Divide both sides by ${a}:`, `x² = ${x * x}`, [`x² = ${a * x * x}`, `x = ${x * x}`, `x² = ${a * x * x - a}`]));
      steps.push(S.num('Take the square root. The positive solution is x =', x, [x * x, 2 * x, -x]));
      return { html: `Solve ${a}x²${c ? ' + ' + c : ''} = ${a * x * x + c}. Give the positive solution.`, tip: `${c ? 'Subtract ' + c + ', then d' : 'D'}ivide by ${a}, then square root.`, steps }; }),
    SK('complete-square', 'C', 'Complete the square', () => { const h = nz(-6, 6), k = ri(-15, 10), c = h * h + k, e = poly([[1, 2], [2 * h, 1], [c, 0]]);
      const sq = (a, b) => `(x${sgn(a)})²${b ? sgn(b) : ''}`;
      return { html: `Write ${e} in the form (x + a)² + b`, tip: `a is half of ${fmt(2 * h)}. (x${sgn(h)})² gives an extra ${h * h}, so take it away: b = ${fmt(c)} − ${h * h}.`, steps: [
        S.num(`Half of ${fmt(2 * h)} is`, h, [2 * h, -h, h * h]),
        S.num(`(x${sgn(h)})² = x² ${sgn(2 * h).trim()}x + ${h * h}. The extra number to take away is`, h * h, [2 * h, -h * h, h]),
        S.num(`${fmt(c)} − ${h * h} =`, k, [c + h * h, -k, k + 1]),
        S.ex(`So ${e} =`, sq(h, k), 'square', [sq(h, c), sq(-h, k), sq(2 * h, k)])] }; }),
    SK('formula', 'E', 'The quadratic formula', () => { const a = ri(1, 4), b = ri(-9, 9), c = ri(-12, -1), D = b * b - 4 * a * c, big = pick([true, false]); const r = [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)];
      if (Number.isInteger(r[0] * 100)) return null; const ans = big ? Math.max(...r) : Math.min(...r), other = big ? Math.min(...r) : Math.max(...r);
      return { html: `Solve ${poly([[a, 2], [b, 1], [c, 0]])} = 0. Give the ${big ? 'larger' : 'smaller'} solution to 2 decimal places.`, tip: `x = (−b ± √(b² − 4ac)) ÷ 2a, with a = ${a}, b = ${fmt(b)}, c = ${fmt(c)}. b² − 4ac = ${fmt(D)}.`, steps: [
        S.num(`Work out b² − 4ac, with a = ${a}, b = ${fmt(b)} and c = ${fmt(c)}:`, D, [b * b + 4 * a * c, -D, b * b - 4 * a]),
        S.dec(`x = (${fmt(-b)} ${big ? '+' : '−'} √${D}) ÷ ${2 * a}. To 2 decimal places, x =`, ans, 2, [other, -ans, ans * 2])] }; }),
    SK('turning', 'E', 'Turning points', () => { const h = nz(-6, 6), k = ri(-12, 10), e = poly([[1, 2], [-2 * h, 1], [h * h + k, 0]]), sq = (a, b) => `(x${sgn(-a)})²${b ? sgn(b) : ''}`;
      return { html: `Find the turning point of y = ${e}.`, tip: `Complete the square: y = ${sq(h, k)}. The turning point is (${fmt(h)}, ${fmt(k)}).`, steps: [
        S.ex(`Complete the square: ${e} =`, sq(h, k), 'square', [sq(-h, k), sq(h, h * h + k), sq(2 * h, k)]),
        S.num('The bracket is 0 at the turning point. Its x-coordinate is', h, [-h, k, 2 * h]),
        S.num('Its y-coordinate is', k, [-k, h, h * h + k])] }; }),
    SK('discriminant', 'E', 'How many solutions?', () => { const a = ri(1, 3), b = ri(-8, 8); const t = pick([0, 1, 2]); let c;
      if (t === 1) { if (b % (2) !== 0 || (b * b) % (4 * a) !== 0) return null; c = b * b / (4 * a); } else if (t === 2) c = Math.floor(b * b / (4 * a)) - ri(1, 5); else c = Math.floor(b * b / (4 * a)) + ri(1, 5);
      const D = b * b - 4 * a * c, n = D > 0 ? 2 : D === 0 ? 1 : 0;
      return { html: `How many real solutions does ${poly([[a, 2], [b, 1], [c, 0]])} = 0 have?`, tip: `Work out b² − 4ac = ${fmt(D)}. Positive: 2 solutions; zero: 1; negative: none.`, steps: [
        S.num(`Work out b² − 4ac, with a = ${a}, b = ${fmt(b)} and c = ${fmt(c)}:`, D, [b * b + 4 * a * c, -D, 4 * a * c - b]),
        Object.assign(S.num(`b² − 4ac is ${D > 0 ? 'positive' : D === 0 ? 'zero' : 'negative'}. How many real solutions?`, n, []), { alt: [0, 1, 2].filter(v => v !== n).map(fmt) })] }; })
  ];

  M['a-graphs'] = [
    SK('table', 'S8', 'Complete a table of values', () => { const b = ri(-5, 5), c = ri(-6, 6), x = ri(-4, 4);
      return { html: `y = ${poly([[1, 2], [b, 1], [c, 0]])}. Find y when x = ${fmt(x)}.`, answer: x * x + b * x + c, dp: 0, tip: `x² = ${x * x}. Then ${b ? `${fmt(b)} × ${par(x)} = ${fmt(b * x)}, then ` : ''}add the rest.` }; }),
    SK('crossings', 'S9', 'Where a quadratic crosses the axes', () => { const p = nz(-6, 6); let q = nz(-6, 6); while (q === p) q = nz(-6, 6); const t = pick(['y', 'x']);
      if (t === 'y') return { html: `Where does y = (x ${sgn(p).trim()})(x ${sgn(q).trim()}) cross the y-axis? Give the y value.`, answer: p * q, dp: 0, tip: 'The y-axis is where x = 0.' };
      return { html: `y = (x ${sgn(p).trim()})(x ${sgn(q).trim()}) crosses the x-axis twice. Give the larger x value.`, answer: Math.max(-p, -q), dp: 0, tip: 'It crosses where y = 0, so one bracket must be 0.' }; }),
    SK('symmetry', 'C', 'Line of symmetry of a parabola', () => { const h = ri(-6, 6), c = ri(-8, 8);
      return { html: `The graph of y = ${poly([[1, 2], [-2 * h, 1], [c, 0]])} has a line of symmetry x = k. Find k.`, answer: h, dp: 2, tip: `k is halfway between the roots, which is −b ÷ 2a = ${fmt(2 * h)} ÷ 2.` }; }),
    SK('reciprocal', 'C', 'Reciprocal and cubic graphs', () => { const x = nz(-4, 4), k = pick([6, 8, 12, 24]);
      return pick([{ html: `y = <sup>${k}</sup>⁄<sub>x</sub>. Find y when x = ${fmt(x)}.`, answer: round(k / x, 2), dp: 2, tip: `${k} ÷ ${par(x)}.` },
        { html: `y = x³ − ${k}. Find y when x = ${fmt(x)}.`, answer: x ** 3 - k, dp: 0, tip: `${par(x)}³ = ${x ** 3}.` }]); }),
    SK('exponential', 'E', 'Exponential graphs', () => { const a = ri(2, 5), b = pick([2, 3]), x = ri(-2, 4), t = R.rnd() < 0.5;
      if (t) return { html: `y = ${a} × ${b}<sup>x</sup>. Find y when x = ${fmt(x)}${x < 0 ? ', to 2 decimal places' : ''}.`, answer: round(a * b ** x, 2), dp: 2, tip: `${b}^${x} = ${round(b ** x, 4)}, then multiply by ${a}.` };
      return { html: `y = k × b<sup>x</sup> passes through (0, ${a}) and (1, ${a * b}). Find b.`, answer: b, dp: 2, tip: `At x = 0, y = k, so k = ${a}. At x = 1, y = ${a}b.` }; }),
    SK('gradient-curve', 'E', 'Gradient of a curve from a chord', () => { const x = ri(1, 4), h = 1;
      return { html: `Estimate the gradient of y = x² at x = ${x} using the chord from x = ${x - h} to x = ${x + h}.`, answer: 2 * x, dp: 2, tip: `Gradient = change in y ÷ change in x = (${(x + h) ** 2} − ${(x - h) ** 2}) ÷ ${2 * h}.` }; })
  ];

  M['a-functions'] = [
    SK('evaluate', 'E', 'Evaluate a function', () => { const a = ri(2, 6), b = nz(-9, 9), x = nz(-5, 6);
      return { html: `f(x) = ${poly([[a, 1], [b, 0]])}. Find f(${fmt(x)}).`, answer: a * x + b, dp: 0, tip: `Replace x with ${fmt(x)}.` }; }),
    SK('composite', 'E', 'Composite functions', () => { const a = ri(2, 4), b = nz(-5, 5), x = nz(-3, 4), t = R.rnd() < 0.5, f = poly([[a, 1], [b, 0]]), fx = a * x + b;
      return t ? { html: `f(x) = ${f} and g(x) = x². Find fg(${fmt(x)}).`, tip: `Do g first: g(${fmt(x)}) = ${x * x}. Then f(${x * x}).`, steps: [
          S.num(`fg means do g first. g(${fmt(x)}) = ${par(x)}² =`, x * x, [2 * x, -x * x, fx]),
          S.num(`Now f(${x * x}) = ${a} × ${x * x}${sgn(b)} =`, a * x * x + b, [fx * fx, a * x * x - b, a * x * x])] }
        : { html: `f(x) = ${f} and g(x) = x². Find gf(${fmt(x)}).`, tip: `Do f first: f(${fmt(x)}) = ${fmt(fx)}. Then square it.`, steps: [
          S.num(`gf means do f first. f(${fmt(x)}) = ${a} × ${par(x)}${sgn(b)} =`, fx, [x * x, a * x - b, a + x + b]),
          S.num(`Now g(${fmt(fx)}) = ${par(fx)}² =`, fx * fx, [2 * fx, a * x * x + b, -fx * fx])] }; }),
    SK('inverse', 'E', 'Inverse functions', () => { const a = ri(2, 6), b = nz(-9, 9), y = ri(-5, 12);
      return { html: `f(x) = ${poly([[a, 1], [b, 0]])}. Find f<sup>−1</sup>(${fmt(y)}).`, tip: `f⁻¹(${fmt(y)}) is the x that makes f(x) = ${fmt(y)}. Solve ${poly([[a, 1], [b, 0]])} = ${fmt(y)}. Give a fraction if it is not whole.`, steps: [
        S.eq(`f⁻¹(${fmt(y)}) is the x that makes f(x) = ${fmt(y)}. Write that as an equation:`, `${poly([[a, 1], [b, 0]])} = ${fmt(y)}`, [`${poly([[1, 1], [b, 0]])} = ${fmt(a * y)}`, `${poly([[a, 1], [-b, 0]])} = ${fmt(y)}`, `${poly([[b, 1], [a, 0]])} = ${fmt(y)}`]),
        S.eq(`${b > 0 ? 'Subtract ' + Math.abs(b) + ' from' : 'Add ' + Math.abs(b) + ' to'} both sides:`, `${term(a, 'x', 1)} = ${fmt(y - b)}`, [`${term(a, 'x', 1)} = ${fmt(y + b)}`, `${term(a, 'x', 1)} = ${fmt(b - y)}`, `${term(a, 'x', 1)} = ${fmt(y)}`]),
        S.fr(`Divide both sides by ${a}. x =`, y - b, a, [[y + b, a], [a, y - b || 1], [y - b, a + 1]])] }; }),
    SK('direct', 'E', 'Direct variation', () => { const n = pick([1, 2]), x1 = ri(2, 5), k = ri(2, 6), x2 = ri(2, 9); if (x2 === x1) return null; const P = n === 2 ? '²' : '';
      return { html: `y is directly proportional to x${P}. y = ${k * x1 ** n} when x = ${x1}. Find y when x = ${x2}.`, tip: `y = kx${P}. Find k: ${k * x1 ** n} ÷ ${x1 ** n} = ${k}.`, steps: [
        S.num(`y = kx${P}, so k = ${k * x1 ** n} ÷ ${x1}${P} =`, k, [k * x1 ** n - x1 ** n, k * x1, x1]),
        S.num(`Now y = ${k} × ${x2}${P} =`, k * x2 ** n, [k * x2, k + x2 ** n, k * x2 ** n + k])] }; }),
    SK('inverse-var', 'E', 'Inverse variation', () => { const n = pick([1, 2]), k = pick([36, 48, 72, 144]), x1 = pick([2, 3, 4, 6].filter(v => k % v ** n === 0)), x2 = pick([2, 3, 4, 6, 12].filter(v => v !== x1)), P = n === 2 ? '²' : '', y2 = round(k / x2 ** n, 2);
      return { html: `y is inversely proportional to x${P}. y = ${k / x1 ** n} when x = ${x1}. Find y when x = ${x2}${Number.isInteger(k / x2 ** n) ? '' : ', to 2 decimal places'}.`, tip: `y = k ÷ x${P}. Find k: ${k / x1 ** n} × ${x1 ** n} = ${k}.`, steps: [
        S.num(`y = k ÷ x${P}, so k = ${k / x1 ** n} × ${x1}${P} =`, k, [k / x1 ** n / x1 ** n, k / x1 ** n + x1 ** n, k / x1]),
        S.dec(`Now y = ${k} ÷ ${x2}${P}${Number.isInteger(k / x2 ** n) ? '' : ', to 2 decimal places'} =`, k / x2 ** n, 2, [k * x2 ** n, k / x2, k / x1 ** n])] }; })
  ];

  M['a-differentiation'] = [
    SK('power-rule', 'E', 'Differentiate a power of x', () => { const a = ri(2, 9), n = ri(2, 5);
      return { html: `y = ${term(a, 'x', n)}. dy/dx = k${term(1, 'x', n - 1)}. Find k.`.replace('kx¹', 'kx').replace(/k(x\^?\d?)/, 'k$1'), answer: a * n, dp: 0, tip: `Multiply by the power and take 1 off it: ${a} × ${n}.` }; }),
    SK('gradient-at', 'E', 'Gradient at a point', () => { const a = ri(1, 3), b = ri(-6, 6), c = ri(-9, 9), x = nz(-3, 3), cub = R.rnd() < 0.5;
      const y = cub ? poly([[1, 3], [b, 2], [c, 0]]) : poly([[a, 2], [b, 1], [c, 0]]), d = cub ? [[3, 2], [2 * b, 1]] : [[2 * a, 1], [b, 0]], g = cub ? 3 * x * x + 2 * b * x : 2 * a * x + b;
      const alts = cub ? [poly([[3, 2], [b, 1]]), poly([[1, 2], [2 * b, 1]]), poly([[3, 2], [2 * b, 1], [c, 0]])] : [poly([[a, 1], [b, 0]]), poly([[2 * a, 1], [c, 0]]), poly([[2 * a, 2], [b, 1]])];
      return { html: `Find the gradient of y = ${y} at x = ${fmt(x)}.`, tip: `dy/dx = ${poly(d)}. Put x = ${fmt(x)}.`, steps: [
        S.ex('Differentiate. dy/dx =', poly(d), 'expanded', alts),
        S.num(`Put x = ${fmt(x)} into dy/dx:`, g, [-g, g + 1, cub ? x * x * x + b * x * x + c : a * x * x + b * x + c])] }; }),
    SK('stationary-x', 'E', 'Find a turning point', () => { const t = R.rnd() < 0.5;
      if (t) { const h = nz(-6, 6), c = ri(-9, 9), a = pick([1, 2]); return { html: `Find the x-coordinate of the turning point of y = ${poly([[a, 2], [-2 * a * h, 1], [c, 0]])}.`, tip: `dy/dx = ${poly([[2 * a, 1], [-2 * a * h, 0]])}. Set it to 0.`, steps: [
        S.ex('Differentiate. dy/dx =', poly([[2 * a, 1], [-2 * a * h, 0]]), 'expanded', [poly([[a, 1], [-2 * a * h, 0]]), poly([[2 * a, 1], [2 * a * h, 0]]), poly([[2 * a, 1], [-2 * a * h, 0], [c, 0]])]),
        S.eq('At a turning point dy/dx = 0. Solve it:', `x = ${fmt(h)}`, [`x = ${fmt(-h)}`, `x = ${fmt(2 * a * h)}`, `x = ${fmt(h + 1)}`], true)] }; }
      const k = pick([3, 12, 27, 48]), r = Math.sqrt(k / 3);
      return { html: `y = x³ − ${k}x has two turning points. Find the positive x-coordinate.`, tip: `dy/dx = 3x² − ${k} = 0, so x² = ${k / 3}.`, steps: [
        S.ex('Differentiate. dy/dx =', `3x² − ${k}`, 'expanded', [`3x² − ${k}x`, `x² − ${k}`, `3x − ${k}`]),
        S.eq(`Set 3x² − ${k} = 0 and divide by 3:`, `x² = ${k / 3}`, [`x² = ${k}`, `x = ${k / 3}`, `x² = ${k * 3}`]),
        S.num('Take the positive square root. x =', r, [k / 3, -r, 2 * r])] }; }),
    SK('stationary-y', 'E', 'Value at a turning point', () => { const h = nz(-5, 5), k = ri(-10, 10);
      return { html: `Find the minimum value of y = ${poly([[1, 2], [-2 * h, 1], [h * h + k, 0]])}.`, tip: `dy/dx = ${poly([[2, 1], [-2 * h, 0]])} = 0 at x = ${fmt(h)}. Put that x back into y.`, steps: [
        S.ex('Differentiate. dy/dx =', poly([[2, 1], [-2 * h, 0]]), 'expanded', [poly([[1, 1], [-2 * h, 0]]), poly([[2, 1], [2 * h, 0]]), poly([[2, 2], [-2 * h, 1]])]),
        S.eq('At the minimum, dy/dx = 0. Solve it:', `x = ${fmt(h)}`, [`x = ${fmt(-h)}`, `x = ${fmt(2 * h)}`, `x = ${fmt(h + 1)}`], true),
        S.num(`Put x = ${fmt(h)} back into y. The minimum value is`, k, [-k, h * h + k, h])] }; }),
    SK('nature', 'E', 'Maximum or minimum?', () => { const s = pick([1, -1]), h = nz(-4, 4);
      return { html: `y = ${poly([[s, 2], [-2 * s * h, 1], [ri(-5, 5), 0]])}. Find d²y/dx².`, tip: `dy/dx = ${poly([[2 * s, 1], [-2 * s * h, 0]])}. Differentiate again. Positive means a minimum, negative a maximum.`, steps: [
        S.ex('First, dy/dx =', poly([[2 * s, 1], [-2 * s * h, 0]]), 'expanded', [poly([[s, 1], [-2 * s * h, 0]]), poly([[2 * s, 1], [2 * s * h, 0]]), poly([[-2 * s, 1], [-2 * s * h, 0]])]),
        S.num('Differentiate again. d²y/dx² =', 2 * s, [-2 * s, s, 0])] }; })
  ];

  for (const k of Object.keys(M)) if (/^a-/.test(k)) M[k] = M[k].map(wrap);
  // A guided question has several lines of working, so it gets more time before it counts as slow.
  for (const k of Object.keys(M)) if (/^a-/.test(k)) for (const sk of M[k]) { let most = 0; for (let i = 0; i < 12; i++) { const q = sk.gen(); if (q.steps) most = Math.max(most, q.steps.length); } if (most) sk.timeScale = Math.max(1.5, most * 0.8); }
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
