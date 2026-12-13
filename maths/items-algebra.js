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
      return { ask, form: 'eq', expr: show, single: !!single, show, keys: /y/.test(show) ? 'eqY' : 'eq', alt: pickAlts(show, alt.concat(near), c => X().sameEquation(c, show)) }; }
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
      return { html: `Find ${poly([[a, 2], [-b, 1], [c, 0]])} when x = ${fmt(x)}`, answer: a * x * x - b * x + c, dp: 0, tip: `x² = ${x * x}, so ${a} × ${x * x} − ${b} × ${par(x)} + ${c}. Watch the signs.` }; })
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
    SK('diff-squares', 'C', 'Difference of two squares', () => { const a = ri(1, 4), b = ri(2, 12), t = R.rnd() < 0.5;
      if (t) return { html: `x² − ${b * b} = (x + k)(x − k). Find k.`, answer: b, dp: 0, tip: `${b * b} = ${b}², so x² − ${b}² = (x + ${b})(x − ${b}).` };
      return { html: `${a * a > 1 ? a * a : ''}x² − ${b * b} = (${a > 1 ? a : ''}x + k)(${a > 1 ? a : ''}x − k). Find k.`, answer: b, dp: 0, tip: `Both terms are squares: (${a > 1 ? a : ''}x)² and ${b}².` }; }),
    SK('factorise-a', 'E', 'Factorise when x² has a coefficient', () => { const a = pick([2, 3, 5]), c = pick([1, 2, 3].filter(x => x !== a)); let b = nz(-7, 7), d = nz(-7, 7); while (gcd(a, Math.abs(b)) > 1) b = nz(-7, 7); while (gcd(c, Math.abs(d)) > 1) d = nz(-7, 7);
      return { html: `${poly([[a * c, 2], [a * d + b * c, 1], [b * d, 0]])} = ${bracket(a, b)}(${c > 1 ? c : ''}x + k). Find k.`, answer: d, dp: 0, tip: `The number terms multiply to ${fmt(b * d)}, so ${par(b)} × k = ${fmt(b * d)}. Check the x terms add to ${term(a * d + b * c, 'x', 1)}.` }; }),
    SK('expand-triple', 'E', 'Expand three brackets', () => { const p = nz(-4, 4), q = nz(-4, 4), r = nz(-4, 4), ask = pick(['a', 'b', 'c']);
      const A = p + q + r, B = p * q + q * r + p * r, C = p * q * r;
      return { html: `${bracket(1, p)}${bracket(1, q)}${bracket(1, r)} = x³ + ax² + bx + c. Find ${ask}.`, answer: ask === 'a' ? A : ask === 'b' ? B : C, dp: 0, tip: `Expand two brackets first: ${bracket(1, p)}${bracket(1, q)} = ${poly([[1, 2], [p + q, 1], [p * q, 0]])}. Then multiply by ${bracket(1, r)}.` }; })
  ];

  M['a-linear'] = [
    SK('two-step', 'S7', 'Solve two-step equations', () => { const a = ri(2, 9), x = ri(-5, 12), b = nz(-15, 15), c = a * x + b;
      return { html: `Solve ${poly([[a, 1], [b, 0]])} = ${fmt(c)}`, tip: `Undo the ${b > 0 ? '+ ' + b : '− ' + -b} first, on both sides. Then divide both sides by ${a}.`, steps: [
        S.eq(`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides:`, `${term(a, 'x', 1)} = ${fmt(a * x)}`, [`${term(a, 'x', 1)} = ${fmt(c + b)}`, `${term(a, 'x', 1)} = ${fmt(c)}`, `${term(a, 'x', 1)} = ${fmt(-(a * x))}`]),
        S.eq(`Divide both sides by ${a}:`, `x = ${fmt(x)}`, [`x = ${fmt(a * x - a)}`, `x = ${fmt(-x)}`, `x = ${fmt(a * x * a)}`], true)] }; }),
    SK('both-sides', 'S8', 'Unknowns on both sides', () => { const c = ri(1, 6), a = c + ri(1, 5), x = ri(-6, 10), b = nz(-12, 12), d = (a - c) * x + b, n = a - c;
      const steps = [
        S.eq(`Take ${term(c, 'x', 1)} from both sides:`, `${poly([[n, 1], [b, 0]])} = ${fmt(d)}`, [`${poly([[a + c, 1], [b, 0]])} = ${fmt(d)}`, `${poly([[n, 1], [b, 0]])} = ${fmt(d + c)}`, `${poly([[a, 1], [b, 0]])} = ${fmt(d)}`]),
        S.eq(`${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides:`, `${term(n, 'x', 1)} = ${fmt(d - b)}`, [`${term(n, 'x', 1)} = ${fmt(d + b)}`, `${term(n, 'x', 1)} = ${fmt(b - d)}`, `${term(n, 'x', 1)} = ${fmt(d)}`], n === 1)];
      if (n > 1) steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(d - b - n)}`, `x = ${fmt(x + 1)}`], true));
      return { html: `Solve ${poly([[a, 1], [b, 0]])} = ${poly([[c, 1], [d, 0]])}`, tip: `Get the x terms on one side by taking ${term(c, 'x', 1)} from both sides. Then solve as usual.`, steps }; }),
    SK('brackets', 'S8', 'Equations with brackets', () => { const k = ri(2, 5), b = nz(-6, 6), c = ri(1, k - 1), x = ri(-4, 10), d = k * (x + b) - c * x, n = k - c;
      const steps = [
        S.eq('Expand the bracket:', `${poly([[k, 1], [k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`, [`${poly([[k, 1], [b, 0]])} = ${poly([[c, 1], [d, 0]])}`, `${poly([[1, 1], [k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`, `${poly([[k, 1], [-k * b, 0]])} = ${poly([[c, 1], [d, 0]])}`]),
        S.eq(`Take ${term(c, 'x', 1)} from both sides:`, `${poly([[n, 1], [k * b, 0]])} = ${fmt(d)}`, [`${poly([[k + c, 1], [k * b, 0]])} = ${fmt(d)}`, `${poly([[n, 1], [k * b, 0]])} = ${fmt(d - c)}`, `${poly([[k, 1], [k * b, 0]])} = ${fmt(d)}`]),
        S.eq(`${k * b > 0 ? 'Subtract' : 'Add'} ${Math.abs(k * b)} on both sides:`, `${term(n, 'x', 1)} = ${fmt(d - k * b)}`, [`${term(n, 'x', 1)} = ${fmt(d + k * b)}`, `${term(n, 'x', 1)} = ${fmt(k * b - d)}`, `${term(n, 'x', 1)} = ${fmt(d)}`], n === 1)];
      if (n > 1) steps.push(S.eq(`Divide both sides by ${n}:`, `x = ${fmt(x)}`, [`x = ${fmt(-x)}`, `x = ${fmt(x + 1)}`, `x = ${fmt(d - k * b - n)}`], true));
      return { html: `Solve ${k}${bracket(1, b)} = ${poly([[c, 1], [d, 0]])}`, tip: 'Expand the bracket first, then get the x terms on one side.', steps }; }),
    SK('frac-eq', 'S9', 'Equations with fractions', () => { if (R.rnd() < 0.5) { const d = ri(2, 6), x = ri(-5, 15), b = nz(-6, 6), r = (x + b) / d;
        if (Number.isInteger(r)) return { html: `Solve <sup>${poly([[1, 1], [b, 0]])}</sup>⁄<sub>${d}</sub> = ${fmt(r)}`, answer: x, dp: 0, tip: `Multiply both sides by ${d} first.` }; }
      // (2x + b)/3 = (x + k)/2  ->  2(2x + b) = 3(x + k)  ->  x = 3k − 2b
      const b = nz(-5, 5), k = nz(-6, 6);
      return { html: `Solve <sup>${poly([[2, 1], [b, 0]])}</sup>⁄<sub>3</sub> = <sup>${poly([[1, 1], [k, 0]])}</sup>⁄<sub>2</sub>`, answer: 3 * k - 2 * b, dp: 0, tip: `Cross-multiply: 2${bracket(2, b)} = 3${bracket(1, k)}. Then solve.` }; }),
    SK('inequality', 'S9', 'Solve inequalities', () => { const a = ri(2, 8), x = ri(-4, 10), b = nz(-12, 12), s = pick(['<', '≤', '>', '≥']), E = t => t.replace('<', '&lt;').replace('>', '&gt;');
      return { html: `Solve ${poly([[a, 1], [b, 0]])} ${E(s)} ${a * x + b}. The answer is x ${E(s)} k. Find k.`, answer: x, dp: 0, tip: `Solve it like an equation: ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)}, then divide by ${a}. The sign stays the same because ${a} is positive.` }; }),
    SK('ineq-integers', 'C', 'Integers that satisfy an inequality', () => { const a = ri(2, 3), b = nz(-5, 5); const lo = ri(-8, 0), hi = lo + ri(6, 14);
      const xs = []; for (let x = -50; x <= 50; x++) { const v = a * x + b; if (v > lo && v <= hi) xs.push(x); }
      return { html: `How many integers x satisfy ${fmt(lo)} &lt; ${poly([[a, 1], [b, 0]])} ≤ ${fmt(hi)}?`, answer: xs.length, dp: 0, tip: `Do the same to all three parts: ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)}, divide by ${a}. Then list the whole numbers in the range.` }; }),
    SK('ineq-negative', 'C', 'Inequalities with a negative x term', () => { const a = ri(2, 6), x = ri(-5, 8), b = ri(1, 20);
      return { html: `Solve ${b} − ${term(a, 'x', 1)} &lt; ${b - a * x}. The answer is x &gt; k. Find k.`, answer: x, dp: 0, tip: `Subtract ${b}: −${a}x < ${fmt(-a * x)}. Dividing by a negative number turns < into >.` }; }),
    SK('algebraic-frac-eq', 'E', 'Equations with x in the denominator', () => { const a = ri(2, 6), b = ri(2, 6); let p = nz(-5, 5), q = nz(-5, 5); while (a === b) { /* keep a and b different */ return null; }
      // a/(x + p) = b/(x + q)  ->  a(x + q) = b(x + p)  ->  x = (b p − a q)/(a − b)
      return Object.assign(fracAns(b * p - a * q, a - b), { html: `Solve <sup>${a}</sup>⁄<sub>${poly([[1, 1], [p, 0]])}</sub> = <sup>${b}</sup>⁄<sub>${poly([[1, 1], [q, 0]])}</sub>`, tip: `Cross-multiply: ${a}${bracket(1, q)} = ${b}${bracket(1, p)}. Give a fraction if it is not whole.` }); })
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
    SK('formula-back', 'S8', 'Work backwards from a formula', () => { const m = ri(2, 9), c = nz(-10, 10), x = ri(-5, 12);
      return { html: `y = ${poly([[m, 1], [c, 0]])}. Find x when y = ${m * x + c}.`, answer: x, dp: 0, tip: `Put y = ${m * x + c} and solve ${m * x + c} = ${poly([[m, 1], [c, 0]])}.` }; }),
    SK('subject-1', 'S9', 'Change the subject', () => { const u = ri(2, 20), a = ri(2, 10), t = ri(2, 9);
      return { html: `Make t the subject of v = u + at. Use it to find t when v = ${u + a * t}, u = ${u} and a = ${a}.`, answer: t, dp: 0, tip: 't = (v − u) ÷ a.' }; }),
    SK('subject-square', 'C', 'Change the subject with powers and roots', () => { const r = ri(2, 15);
      return pick([{ html: `A = πr². Find r when A = ${round(Math.PI * r * r, 2)}, to 2 decimal places.`, answer: r, dp: 2, tip: 'r = √(A ÷ π).' },
        { html: `E = ½mv². Find v when E = ${r * r * 2} and m = 4.`, answer: r, dp: 2, tip: 'v = √(2E ÷ m).' }]); }),
    SK('subject-twice', 'E', 'Subject appears twice', () => { const y = pick([3, 4, 5, 6, 7, -2, -3]);
      // y = (2x + 3)/(x − 1)  ->  x = (y + 3)/(y − 2)
      return Object.assign(fracAns(y + 3, y - 2), { html: `y = <sup>2x + 3</sup>⁄<sub>x − 1</sub>. Find x when y = ${fmt(y)}.`, tip: 'Multiply out: y(x − 1) = 2x + 3, so yx − 2x = y + 3 and x = (y + 3) ÷ (y − 2). Give a fraction if it is not whole.' }); })
  ];

  M['a-sequences'] = [
    SK('next-term', 'S7', 'Continue a sequence', () => { const a = ri(-10, 20), d = nz(-7, 9);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a + i * d)).join(', ')}, … What is the next term?`, answer: a + 4 * d, dp: 0, tip: d > 0 ? `The terms go up by ${d} each time.` : `The terms go down by ${-d} each time.` }; }),
    SK('term-from-rule', 'S8', 'Find a term from the nth term', () => { const a = ri(2, 9), b = nz(-10, 10), n = pick([10, 12, 15, 20, 25, 50, 100]);
      return { html: `The nth term is ${poly([[a, 1], [b, 0]], 'n')}. Find the ${n}th term.`, answer: a * n + b, dp: 0, tip: `Put n = ${n}: ${a} × ${n} ${b < 0 ? '−' : '+'} ${Math.abs(b)}.` }; }),
    SK('nth-term', 'S8', 'Find the nth term', () => { const d = nz(-6, 9), a = ri(-8, 15), ask = pick(['a', 'b']);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a + i * d)).join(', ')}, … The nth term is an + b. Find ${ask}.`, answer: ask === 'a' ? d : a - d, dp: 0, tip: `a is the difference, ${fmt(d)}. For b, work out the term before the first: ${fmt(a)} − ${par(d)}.` }; }),
    SK('which-term', 'S9', 'Which term is it?', () => { const a = ri(2, 8), b = nz(-9, 12), n = ri(12, 60);
      return { html: `The nth term is ${poly([[a, 1], [b, 0]], 'n')}. Which term is equal to ${a * n + b}?`, answer: n, dp: 0, tip: `Solve ${poly([[a, 1], [b, 0]], 'n')} = ${a * n + b}.` }; }),
    SK('quad-next', 'C', 'Quadratic sequences', () => { const a = pick([1, 1, 2]), b = ri(-3, 4), c = ri(-5, 6), t = n => a * n * n + b * n + c;
      return { html: `${[1, 2, 3, 4].map(n => fmt(t(n))).join(', ')}, … What is the next term?`, answer: t(5), dp: 0, tip: `The differences go up by ${2 * a} each time. Find the next difference and add it.` }; }),
    SK('geometric', 'C', 'Geometric sequences', () => { const a = ri(1, 5), r = pick([2, 3, -2]), n = ri(6, 8);
      return { html: `${[0, 1, 2, 3].map(i => fmt(a * r ** i)).join(', ')}, … Find the ${n}th term.`, answer: a * r ** (n - 1), dp: 0, tip: `Each term is multiplied by ${fmt(r)}. The nth term is ${a} × ${par(r)}^(n − 1).` }; }),
    SK('quad-nth', 'E', 'nth term of a quadratic sequence', () => { const a = pick([1, 2, 3]), b = ri(-4, 5), c = ri(-5, 6), t = n => a * n * n + b * n + c, ask = pick(['a', 'b', 'c']);
      return { html: `${[1, 2, 3, 4].map(n => fmt(t(n))).join(', ')}, … The nth term is an² + bn + c. Find ${ask}.`, answer: ask === 'a' ? a : ask === 'b' ? b : c, dp: 0, tip: `The second difference is ${2 * a}, so a = ${a}. Take ${term(a, 'n', 2)} away from each term and find the nth term of what is left.` }; })
  ];

  M['a-straight-lines'] = [
    SK('gradient-points', 'S8', 'Gradient from two points', () => { const m = nz(-4, 5), x1 = ri(-5, 4), dx = ri(1, 5), y1 = ri(-6, 6);
      return { html: `Find the gradient of the line through (${fmt(x1)}, ${fmt(y1)}) and (${fmt(x1 + dx)}, ${fmt(y1 + m * dx)}).`, answer: m, dp: 2, tip: 'Gradient = change in y ÷ change in x.' }; }),
    SK('read-equation', 'S8', 'Gradient and intercept from an equation', () => { const m = nz(-6, 6), c = nz(-9, 9), k = pick([1, 2, 3]), ask = pick(['m', 'c']);
      const html = k === 1 ? `y = ${poly([[m, 1], [c, 0]])}` : `${k}y = ${poly([[k * m, 1], [k * c, 0]])}`;
      return { html: `${html}. What is the ${ask === 'm' ? 'gradient' : 'y-intercept'}?`, answer: ask === 'm' ? m : c, dp: 2, tip: k === 1 ? 'In y = mx + c, m is the gradient and c is the y-intercept.' : `Divide everything by ${k} first to get y = mx + c.` }; }),
    SK('line-through', 'S9', 'Equation of a line through a point', () => { const m = nz(-5, 5), x = ri(-4, 5), c = nz(-8, 8);
      return { html: `A line has gradient ${fmt(m)} and passes through (${fmt(x)}, ${fmt(m * x + c)}). Its equation is y = ${term(m, 'x', 1)} + c. Find c.`, answer: c, dp: 2, tip: `Put the point in: ${fmt(m * x + c)} = ${fmt(m)} × ${par(x)} + c.` }; }),
    SK('midpoint', 'C', 'Midpoint and length of a line segment', () => { const x1 = ri(-6, 6), y1 = ri(-6, 6), dx = nz(-8, 8), dy = nz(-8, 8), x2 = x1 + dx, y2 = y1 + dy, t = pick(['mx', 'my', 'len']);
      if (t === 'len') return { html: `Find the length of the line from (${fmt(x1)}, ${fmt(y1)}) to (${fmt(x2)}, ${fmt(y2)}), to 2 decimal places.`, answer: round(Math.hypot(dx, dy), 2), dp: 2, tip: `Use Pythagoras: √(${par(dx)}² + ${par(dy)}²).` };
      return { html: `Find the ${t === 'mx' ? 'x' : 'y'}-coordinate of the midpoint of (${fmt(x1)}, ${fmt(y1)}) and (${fmt(x2)}, ${fmt(y2)}).`, answer: t === 'mx' ? (x1 + x2) / 2 : (y1 + y2) / 2, dp: 2, tip: 'Add the two coordinates and halve.' }; }),
    SK('parallel', 'C', 'Parallel lines', () => { const m = nz(-5, 5), c0 = nz(-6, 6), x = ri(-3, 4), c = nz(-9, 9);
      return { html: `A line is parallel to y = ${poly([[m, 1], [c0, 0]])} and passes through (${fmt(x)}, ${fmt(m * x + c)}). Its equation is y = ${term(m, 'x', 1)} + c. Find c.`, answer: c, dp: 2, tip: `Parallel lines have the same gradient, ${fmt(m)}. Put the point in to find c.` }; }),
    SK('perp-gradient', 'E', 'Perpendicular gradients', () => { const n = nz(-5, 5), d = pick([1, 1, 2, 3]); const m = n / d; if (gcd(Math.abs(n), d) > 1) return null;
      return Object.assign(fracAns(-d, n), { html: `A line has gradient ${d === 1 ? fmt(n) : (n < 0 ? '−' : '') + `<sup>${Math.abs(n)}</sup>⁄<sub>${d}</sub>`}. What is the gradient of a line perpendicular to it?`, tip: 'Perpendicular gradients multiply to −1: turn the fraction upside down and change the sign.' }); }),
    SK('perp-line', 'E', 'Equation of a perpendicular line', () => { const m = pick([2, 3, -2, -3, 4]), x = m * ri(-2, 2) || m, c = nz(-6, 6), mp = -1 / m, y = mp * x + c;
      return { html: `A line is perpendicular to y = ${poly([[m, 1], [nz(-5, 5), 0]])} and passes through (${fmt(x)}, ${fmt(y)}). Its equation is y = mx + c. Find c.`, answer: c, dp: 2, tip: `The perpendicular gradient is −1/${m < 0 ? '(' + fmt(m) + ')' : m}. Put the point in to find c.` }; })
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
    SK('sim-multiply', 'C', 'Elimination after multiplying', () => { const x = ri(-5, 6), y = ri(-5, 6); const a = ri(2, 5), b = ri(1, 4), c = ri(1, 4), d = ri(2, 5); if (a * d === b * c) return null; const ask = pick(['x', 'y']);
      const eq = (p, q) => `${term(p, 'x', 1)} ${q < 0 ? '−' : '+'} ${term(Math.abs(q), 'y', 1)}`;
      return { html: `${eq(a, b)} = ${a * x + b * y}<br>${eq(c, -d)} = ${c * x - d * y}<br><small>Find ${ask}.</small>`, answer: ask === 'x' ? x : y, dp: 0, tip: 'Multiply one or both equations so a letter has the same number in front, then add or subtract to remove it.' }; }),
    SK('sim-context', 'C', 'Simultaneous equations in context', () => { const pa = ri(2, 9) * 10, pb = ri(2, 9) * 10 + 5, n1 = ri(2, 5), m1 = ri(1, 4), n2 = ri(1, 4), m2 = ri(2, 5); if (n1 * m2 === n2 * m1) return null; const ask = pick(['a', 'b']);
      const A = n => n + (n === 1 ? ' apple' : ' apples'), B = n => n + (n === 1 ? ' banana' : ' bananas');
      return { html: `${A(n1)} and ${B(m1)} cost ${n1 * pa + m1 * pb} cents. ${A(n2)} and ${B(m2)} cost ${n2 * pa + m2 * pb} cents. How much is one ${ask === 'a' ? 'apple' : 'banana'}, in cents?`, answer: ask === 'a' ? pa : pb, dp: 0, tip: 'Write two equations, one for each shopping list, and solve them together.' }; }),
    SK('sim-quad', 'E', 'A line and a curve', () => { const r1 = ri(-5, 5); let r2 = ri(-5, 5); while (r2 === r1) r2 = ri(-5, 5); const m = nz(-3, 4), k = ri(-6, 6), p = m - (r1 + r2), q = k + r1 * r2;
      return { html: `y = ${poly([[1, 2], [p, 1], [q, 0]])}<br>y = ${poly([[m, 1], [k, 0]])}<br><small>Find the larger x value where they meet.</small>`, answer: Math.max(r1, r2), dp: 2, tip: `Set them equal: ${poly([[1, 2], [p, 1], [q, 0]])} = ${poly([[m, 1], [k, 0]])}, rearrange to = 0 and factorise.` }; })
  ];

  M['a-quadratics'] = [
    SK('solve-factor', 'S9', 'Solve by factorising', () => { const p = ri(-8, 8); let q = ri(-8, 8); while (q === p) q = ri(-8, 8); const big = pick([true, false]);
      return { html: `Solve ${poly([[1, 2], [-(p + q), 1], [p * q, 0]])} = 0. Give the ${big ? 'larger' : 'smaller'} solution.`, answer: big ? Math.max(p, q) : Math.min(p, q), dp: 0, tip: `Factorise into (x − a)(x − b): find two numbers that multiply to ${fmt(p * q)} and add to ${fmt(-(p + q))}, then change their signs.` }; }),
    SK('solve-square', 'C', 'Solve ax² = b', () => { const a = ri(2, 5), x = ri(2, 12), c = ri(0, 1) ? ri(1, 20) : 0;
      return { html: `Solve ${a}x²${c ? ' + ' + c : ''} = ${a * x * x + c}. Give the positive solution.`, answer: x, dp: 2, tip: `${c ? 'Subtract ' + c + ', then d' : 'D'}ivide by ${a}, then square root.` }; }),
    SK('complete-square', 'C', 'Complete the square', () => { const h = nz(-6, 6), k = ri(-15, 10), ask = pick(['a', 'b']);
      return { html: `${poly([[1, 2], [2 * h, 1], [h * h + k, 0]])} = (x + a)² + b. Find ${ask}.`, answer: ask === 'a' ? h : k, dp: 0, tip: `a is half of ${fmt(2 * h)}. Then b = ${fmt(h * h + k)} − a².` }; }),
    SK('formula', 'E', 'The quadratic formula', () => { const a = ri(1, 4), b = ri(-9, 9), c = ri(-12, -1), D = b * b - 4 * a * c, big = pick([true, false]); const r = [(-b + Math.sqrt(D)) / (2 * a), (-b - Math.sqrt(D)) / (2 * a)];
      if (Number.isInteger(r[0] * 100)) return null;
      return { html: `Solve ${poly([[a, 2], [b, 1], [c, 0]])} = 0. Give the ${big ? 'larger' : 'smaller'} solution to 2 decimal places.`, answer: round(big ? Math.max(...r) : Math.min(...r), 2), dp: 2, tip: `x = (−b ± √(b² − 4ac)) ÷ 2a, with a = ${a}, b = ${fmt(b)}, c = ${fmt(c)}. b² − 4ac = ${fmt(D)}.` }; }),
    SK('turning', 'E', 'Turning points', () => { const h = nz(-6, 6), k = ri(-12, 10), ask = pick(['x', 'y']);
      return { html: `Find the ${ask}-coordinate of the turning point of y = ${poly([[1, 2], [-2 * h, 1], [h * h + k, 0]])}.`, answer: ask === 'x' ? h : k, dp: 0, tip: `Complete the square: y = (x ${h > 0 ? '−' : '+'} ${Math.abs(h)})² ${k < 0 ? '−' : '+'} ${Math.abs(k)}. The turning point is (${fmt(h)}, ${fmt(k)}).` }; }),
    SK('discriminant', 'E', 'How many solutions?', () => { const a = ri(1, 3), b = ri(-8, 8); const t = pick([0, 1, 2]); let c;
      if (t === 1) { if (b % (2) !== 0 || (b * b) % (4 * a) !== 0) return null; c = b * b / (4 * a); } else if (t === 2) c = Math.floor(b * b / (4 * a)) - ri(1, 5); else c = Math.floor(b * b / (4 * a)) + ri(1, 5);
      const D = b * b - 4 * a * c;
      return { html: `How many real solutions does ${poly([[a, 2], [b, 1], [c, 0]])} = 0 have?`, answer: D > 0 ? 2 : D === 0 ? 1 : 0, dp: 0, tip: `Work out b² − 4ac = ${fmt(D)}. Positive: 2 solutions; zero: 1; negative: none.` }; })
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
    SK('composite', 'E', 'Composite functions', () => { const a = ri(2, 4), b = nz(-5, 5), x = nz(-3, 4), t = R.rnd() < 0.5;
      return t ? { html: `f(x) = ${poly([[a, 1], [b, 0]])} and g(x) = x². Find fg(${fmt(x)}).`, answer: a * x * x + b, dp: 0, tip: `Do g first: g(${fmt(x)}) = ${x * x}. Then f(${x * x}).` }
        : { html: `f(x) = ${poly([[a, 1], [b, 0]])} and g(x) = x². Find gf(${fmt(x)}).`, answer: (a * x + b) ** 2, dp: 0, tip: `Do f first: f(${fmt(x)}) = ${fmt(a * x + b)}. Then square it.` }; }),
    SK('inverse', 'E', 'Inverse functions', () => { const a = ri(2, 6), b = nz(-9, 9), y = ri(-5, 12);
      return Object.assign(fracAns(y - b, a), { html: `f(x) = ${poly([[a, 1], [b, 0]])}. Find f<sup>−1</sup>(${fmt(y)}).`, tip: `f⁻¹(x) = (x ${b > 0 ? '−' : '+'} ${Math.abs(b)}) ÷ ${a}. Give a fraction if it is not whole.` }); }),
    SK('direct', 'E', 'Direct variation', () => { const n = pick([1, 2]), x1 = ri(2, 5), k = ri(2, 6), x2 = ri(2, 9); if (x2 === x1) return null;
      return { html: `y is directly proportional to x${n === 2 ? '²' : ''}. y = ${k * x1 ** n} when x = ${x1}. Find y when x = ${x2}.`, answer: k * x2 ** n, dp: 2, tip: `y = kx${n === 2 ? '²' : ''}. Find k: ${k * x1 ** n} ÷ ${x1 ** n} = ${k}.` }; }),
    SK('inverse-var', 'E', 'Inverse variation', () => { const n = pick([1, 2]), k = pick([36, 48, 72, 144]), x1 = pick([2, 3, 4, 6]), x2 = pick([2, 3, 4, 6, 12].filter(v => v !== x1));
      return { html: `y is inversely proportional to x${n === 2 ? '²' : ''}. y = ${round(k / x1 ** n, 4)} when x = ${x1}. Find y when x = ${x2}${Number.isInteger(k / x2 ** n) ? '' : ', to 2 decimal places'}.`, answer: round(k / x2 ** n, 2), dp: 2, tip: `y = k ÷ x${n === 2 ? '²' : ''}. Find k: ${round(k / x1 ** n, 4)} × ${x1 ** n} = ${k}.` }; })
  ];

  M['a-differentiation'] = [
    SK('power-rule', 'E', 'Differentiate a power of x', () => { const a = ri(2, 9), n = ri(2, 5);
      return { html: `y = ${term(a, 'x', n)}. dy/dx = k${term(1, 'x', n - 1)}. Find k.`.replace('kx¹', 'kx').replace(/k(x\^?\d?)/, 'k$1'), answer: a * n, dp: 0, tip: `Multiply by the power and take 1 off it: ${a} × ${n}.` }; }),
    SK('gradient-at', 'E', 'Gradient at a point', () => { const a = ri(1, 3), b = ri(-6, 6), c = ri(-9, 9), x = nz(-3, 3), cub = R.rnd() < 0.5;
      if (cub) return { html: `Find the gradient of y = ${poly([[1, 3], [b, 2], [c, 0]])} at x = ${fmt(x)}.`, answer: 3 * x * x + 2 * b * x, dp: 0, tip: `dy/dx = ${poly([[3, 2], [2 * b, 1]])}. Put x = ${fmt(x)}.` };
      return { html: `Find the gradient of y = ${poly([[a, 2], [b, 1], [c, 0]])} at x = ${fmt(x)}.`, answer: 2 * a * x + b, dp: 0, tip: `dy/dx = ${poly([[2 * a, 1], [b, 0]])}. Put x = ${fmt(x)}.` }; }),
    SK('stationary-x', 'E', 'Find a turning point', () => { const t = R.rnd() < 0.5;
      if (t) { const h = nz(-6, 6), c = ri(-9, 9), a = pick([1, 2]); return { html: `Find the x-coordinate of the turning point of y = ${poly([[a, 2], [-2 * a * h, 1], [c, 0]])}.`, answer: h, dp: 2, tip: `dy/dx = ${poly([[2 * a, 1], [-2 * a * h, 0]])}. Set it to 0.` }; }
      const k = pick([3, 12, 27, 48]), r = Math.sqrt(k / 3);
      return { html: `y = x³ − ${k}x has two turning points. Find the positive x-coordinate.`, answer: r, dp: 2, tip: `dy/dx = 3x² − ${k} = 0, so x² = ${k / 3}.` }; }),
    SK('stationary-y', 'E', 'Value at a turning point', () => { const h = nz(-5, 5), k = ri(-10, 10);
      return { html: `Find the minimum value of y = ${poly([[1, 2], [-2 * h, 1], [h * h + k, 0]])}.`, answer: k, dp: 0, tip: `dy/dx = ${poly([[2, 1], [-2 * h, 0]])} = 0 at x = ${fmt(h)}. Put that x back into y.` }; }),
    SK('nature', 'E', 'Maximum or minimum?', () => { const s = pick([1, -1]), h = nz(-4, 4);
      return { html: `y = ${poly([[s, 2], [-2 * s * h, 1], [ri(-5, 5), 0]])}. Find d²y/dx².`, answer: 2 * s, dp: 0, tip: `dy/dx = ${poly([[2 * s, 1], [-2 * s * h, 0]])}. Differentiate again. Positive means a minimum, negative a maximum.` }; })
  ];

  for (const k of Object.keys(M)) if (/^a-/.test(k)) M[k] = M[k].map(wrap);
  // A guided question has several lines of working, so it gets more time before it counts as slow.
  for (const k of Object.keys(M)) if (/^a-/.test(k)) for (const sk of M[k]) { const q = sk.gen(); if (q.steps) sk.timeScale = Math.max(1.5, q.steps.length * 0.8); }
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
