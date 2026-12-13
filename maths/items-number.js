/* Number strand: 11 modules of levelled skills. Each skill gen() returns { html, answer, dp, tip } (fractions use fracAns). */
(function (root) {
  'use strict';
  const I = root.ITEMS, { ri, pick, round, fmt, gcd, fracAns } = I, R = I.R;
  const SK = (id, level, name, gen) => ({ id, level, name, gen });
  const F = (n, d) => `<sup>${fmt(n)}</sup>⁄<sub>${d}</sub>`;
  const lcm = (a, b) => a / gcd(a, b) * b;
  // A numerator from 1 to d-1 with no common factor with d, so the fraction shown is already simplest.
  const top = d => { let n = ri(1, d - 1); while (gcd(n, d) > 1) n = ri(1, d - 1); return n; };
  const pw = (b, e) => `${b}<sup>${fmt(e)}</sup>`;
  const sf = (x, n) => { if (x === 0) return 0; const k = Math.floor(Math.log10(Math.abs(x))) + 1 - n; return round(Math.round(x / Math.pow(10, k)) * Math.pow(10, k), Math.max(0, -k)); };
  const M = I.MODULES;
  const S = I.S;   // guided step builders, in items.js
  const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).replace('-', '⁻').replace(/\d/g, d => SUPD[d]);   // 10⁵ in step text
  const f = (n, d) => fmt(n) + '/' + d;   // a fraction as typed text, for step questions

  M['n-rounding'] = [
    SK('round-place', 'S7', 'Round to the nearest 10, 100 or 1000', () => { const p = pick([10, 100, 1000]), x = ri(1001, 98999) + (R.rnd() < 0.3 ? 0 : 0);
      return { html: `Round ${x} to the nearest ${p}`, answer: Math.round(x / p) * p, dp: 0, tip: `Look at the digit after the ${p}s place: 5 or more rounds up, 4 or less rounds down.` }; }),
    SK('round-dp', 'S7', 'Round to decimal places', () => { const d = pick([1, 2]), x = ri(10000, 99999) / 1000;
      return { html: `Round ${x} to ${d} decimal place${d > 1 ? 's' : ''}`, answer: round(x, d), dp: d, tip: `Keep ${d} digit${d > 1 ? 's' : ''} after the point, then look at the next digit: 5 or more rounds up.` }; }),
    SK('round-sf', 'S8', 'Round to significant figures', () => { const n = pick([1, 2, 3]), x = pick([ri(10000, 999999), ri(1000, 99999) / 1000, ri(100, 9999) / 100000]);
      const a = sf(x, n); return { html: `Round ${x} to ${n} significant figure${n > 1 ? 's' : ''}`, answer: a, dp: 8, tip: `Start counting at the first digit that is not zero. Keep ${n}, round, and fill any gap before the decimal point with zeros.` }; }),
    SK('estimate', 'S9', 'Estimate by rounding to 1 significant figure', () => { const a = ri(21, 89) / 10, b = ri(110, 890) / 10, c = pick([2, 3, 4, 5]) + ri(1, 4) / 10;
      const ea = sf(a, 1), eb = sf(b, 1), ec = sf(c, 1);
      return { html: `Estimate ${a} × ${b} ÷ ${c} by rounding each number to 1 significant figure`, tip: `Round first: ${ea} × ${eb} ÷ ${ec}. Then work it out.`, steps: [
        S.num(`${a} to 1 significant figure is`, ea, [Math.floor(a) === ea ? ea + 1 : Math.floor(a), a * 10, ea * 10]),
        S.num(`${b} to 1 significant figure is`, eb, [eb / 10, Math.round(b), eb + 10]),
        S.num(`${c} to 1 significant figure is`, ec, [ec + 1, ec * 10, ec - 1]),
        S.dec(`So the estimate is ${ea} × ${eb} ÷ ${ec} =`, ea * eb / ec, 4, [ea * eb * ec, a * b / c, ea * eb])] }; })
  ];

  M['n-negatives'] = [
    SK('bidmas-1', 'S7', 'Order of operations', () => { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9);
      return pick([{ html: `${a} + ${b} × ${c}`, answer: a + b * c, dp: 0, tip: `Multiply before you add: ${b} × ${c} = ${b * c}, then + ${a}.` },
        { html: `${a * c + b} − ${a} × ${c}`, answer: b, dp: 0, tip: `Multiply first: ${a} × ${c} = ${a * c}, then subtract.` }]); }),
    SK('neg-addsub', 'S7', 'Add and subtract negative numbers', () => { const a = ri(-12, 12) || -5, b = ri(2, 12), t = pick(['+-', '--', '-']);
      if (t === '+-') return { html: `${fmt(a)} + (−${b})`, answer: a - b, dp: 0, tip: 'Adding a negative is the same as subtracting.' };
      if (t === '--') return { html: `${fmt(a)} − (−${b})`, answer: a + b, dp: 0, tip: 'Subtracting a negative is the same as adding.' };
      return { html: `${fmt(a)} − ${b}`, answer: a - b, dp: 0, tip: 'Move left on the number line.' }; }),
    SK('neg-muldiv', 'S8', 'Multiply and divide negative numbers', () => { const a = ri(2, 12), b = ri(2, 12), sa = pick([1, -1]), sb = pick([1, -1]);
      return R.rnd() < 0.5 ? { html: `(${fmt(sa * a)}) × (${fmt(sb * b)})`, answer: sa * sb * a * b, dp: 0, tip: 'Same signs give a positive, different signs give a negative.' }
        : { html: `(${fmt(sa * a * b)}) ÷ (${fmt(sb * a)})`, answer: sa * sb * b, dp: 0, tip: 'Same signs give a positive, different signs give a negative.' }; }),
    SK('bidmas-2', 'S8', 'Brackets and powers first', () => { const a = ri(2, 6), b = ri(1, 5), c = ri(2, 4);
      return pick([{ html: `(${a} + ${b})<sup>2</sup> − ${c}`, answer: sq(a + b) - c, dp: 0, tip: `Brackets first (${a + b}), then the power (${sq(a + b)}), then subtract.` },
        { html: `${c} × ${a}<sup>2</sup> + ${b}`, answer: c * a * a + b, dp: 0, tip: `Power first: ${a}² = ${a * a}. Then multiply, then add.` }]); }),
    SK('neg-powers', 'S9', 'Negative numbers and powers', () => { const a = ri(2, 6);
      return pick([{ html: `(−${a})<sup>2</sup>`, answer: a * a, dp: 0, tip: 'A negative times a negative is positive.' },
        { html: `−${a}<sup>2</sup>`, answer: -a * a, dp: 0, tip: `Without brackets only ${a} is squared: −(${a} × ${a}).` },
        { html: `(−${Math.min(a, 4)})<sup>3</sup>`, answer: -Math.pow(Math.min(a, 4), 3), dp: 0, tip: 'Three negatives multiplied give a negative.' }]); }),
    SK('neg-mixed', 'C', 'Mixed calculations with negatives', () => { const a = ri(2, 6), b = ri(2, 9), c = ri(2, 5);
      return { html: `(${fmt(-a)})<sup>2</sup> − ${b} × (${fmt(-c)})`, answer: a * a + b * c, dp: 0, tip: `(${fmt(-a)})² = ${a * a}; ${b} × (${fmt(-c)}) = ${fmt(-b * c)}; subtracting a negative adds.` }; })
  ];
  const sq = n => n * n;

  M['n-factors'] = [
    SK('hcf', 'S7', 'Highest common factor', () => { const g = pick([2, 3, 4, 5, 6, 8, 12]); let a = ri(2, 9), b = ri(2, 9); while (gcd(a, b) !== 1 || a === b) b = ri(2, 9);
      return { html: `Find the highest common factor of ${a * g} and ${b * g}`, answer: g, dp: 0, tip: 'List the factors of the smaller number and find the biggest one that also divides the other.' }; }),
    SK('lcm', 'S7', 'Lowest common multiple', () => { const a = pick([4, 6, 8, 9, 10, 12, 15]), b = pick([6, 8, 9, 10, 12, 14, 15, 18]);
      return { html: `Find the lowest common multiple of ${a} and ${b}`, answer: lcm(a, b), dp: 0, tip: 'Write out the multiples of the bigger number until one is also a multiple of the other.' }; }),
    SK('primes-count', 'S8', 'Prime numbers', () => { const a = pick([10, 20, 30, 40, 50, 60]), b = a + 20; let n = 0;
      for (let k = a; k <= b; k++) { let p = k > 1; for (let j = 2; j * j <= k; j++) if (k % j === 0) p = false; if (p) n++; }
      return { html: `How many prime numbers are there between ${a} and ${b}?`, answer: n, dp: 0, tip: 'A prime has exactly two factors. Check each odd number for factors 3, 5 and 7.' }; }),
    SK('prime-factors', 'S8', 'Product of prime factors', () => { const e2 = ri(1, 4), e3 = ri(1, 3), e5 = ri(0, 1), n = Math.pow(2, e2) * Math.pow(3, e3) * Math.pow(5, e5);
      const ask = pick(['2', '3']);
      return { html: `${n} = 2<sup>a</sup> × 3<sup>b</sup>${e5 ? ' × 5' : ''}. Find ${ask === '2' ? 'a' : 'b'}.`, answer: ask === '2' ? e2 : e3, dp: 0, tip: 'Keep dividing by 2 until you can\'t, then by 3. Count how many times.' }; }),
    SK('hcf-big', 'C', 'HCF and LCM from prime factors', () => { const A = [ri(1, 3), ri(0, 2), ri(0, 1)], B = [ri(1, 3), ri(0, 2), ri(0, 1)]; let a;
      const v = e => Math.pow(2, e[0]) * Math.pow(3, e[1]) * Math.pow(5, e[2]); a = v(A); let b = v(B), n = 0; while ((a % b === 0 || b % a === 0) && n++ < 30) b = v([ri(1, 3), ri(0, 2), ri(0, 1)]); if (a % b === 0 || b % a === 0) { a = 12; b = 90; } const which = pick(['HCF', 'LCM']);
      return { html: `Find the ${which} of ${a} and ${b}`, answer: which === 'HCF' ? gcd(a, b) : lcm(a, b), dp: 0, tip: which === 'HCF' ? 'Write both as products of primes. The HCF uses the lower power of each shared prime.' : 'Write both as products of primes. The LCM uses the higher power of every prime.' }; }),
    SK('lcm-problem', 'C', 'Problems with LCM', () => { const a = pick([6, 8, 10, 12, 15]), b = pick([9, 14, 16, 18, 20]);
      return { html: `One bus leaves every ${a} minutes and another every ${b} minutes. They leave together at 9:00. How many minutes until they next leave together?`, answer: lcm(a, b), dp: 0, tip: `The answer is the lowest common multiple of ${a} and ${b}.` }; })
  ];

  M['n-fractions'] = [
    SK('frac-simplify', 'S7', 'Simplify fractions', () => { const d = ri(3, 12), n = ri(1, d - 1), k = ri(2, 6); const f = fracAns(n * k, d * k);
      return Object.assign(f, { html: `Simplify ${F(n * k, d * k)}`, tip: 'Divide the top and bottom by their highest common factor. Type the answer like 3/4.' }); }),
    SK('frac-same', 'S7', 'Add fractions with the same denominator', () => { const d = pick([5, 7, 8, 9, 11, 12]); let a, b; do { a = top(d); b = top(d); } while (a + b >= d);
      return Object.assign(fracAns(a + b, d), { html: `${F(a, d)} + ${F(b, d)}`, tip: 'Add the tops, keep the bottom, then simplify.' }); }),
    SK('frac-add', 'S8', 'Add and subtract fractions', () => { const b = pick([3, 4, 5, 6]), d = pick([2, 3, 4, 5, 8].filter(x => x !== b)), plus = R.rnd() < 0.6; let a = ri(1, b - 1), c = ri(1, d - 1); while (gcd(a, b) > 1) a = ri(1, b - 1); while (gcd(c, d) > 1) c = ri(1, d - 1);
      const L = lcm(b, d), A = a * L / b, C = c * L / d, swap = !plus && a * d < c * b, [n1, d1, t1, n2, d2, t2] = swap ? [c, d, C, a, b, A] : [a, b, A, c, d, C], tot = plus ? t1 + t2 : t1 - t2;
      return { html: `${F(n1, d1)} ${plus ? '+' : '−'} ${F(n2, d2)}`, tip: `Use a common denominator, ${L}. Change both fractions, then ${plus ? 'add' : 'subtract'} the tops.`, steps: [
        S.num(`The lowest common denominator of ${d1} and ${d2} is`, L, [d1 + d2, L * 2, d1 * d2 * 2]),
        S.num(`${f(n1, d1)} = ?/${L}. The top is`, t1, [n1, n1 + L - d1, n1 * d1]),
        S.num(`${f(n2, d2)} = ?/${L}. The top is`, t2, [n2, n2 + L - d2, n2 * d2]),
        S.fr(`So ${f(t1, L)} ${plus ? '+' : '−'} ${f(t2, L)} = ${f(tot, L)}. In its simplest form, that is`, tot, L, [[tot, L * 2], [plus ? n1 + n2 : n1 - n2, d1 + d2], [plus ? t1 - t2 : t1 + t2, L]])] }; }),
    SK('frac-mul', 'S8', 'Multiply fractions', () => { const b = ri(2, 9), d = ri(2, 9), a = top(b), c = top(d);
      return Object.assign(fracAns(a * c, b * d), { html: `${F(a, b)} × ${F(c, d)}`, tip: 'Multiply the tops and multiply the bottoms, then simplify.' }); }),
    SK('frac-div', 'S9', 'Divide fractions', () => { const b = ri(2, 9), d = ri(2, 9), a = top(b), c = top(d);
      return { html: `${F(a, b)} ÷ ${F(c, d)}`, tip: `Keep the first, flip the second and multiply: ${a}/${b} × ${d}/${c}.`, steps: [
        S.fr(`Keep ${f(a, b)} and flip the second fraction. ${f(c, d)} becomes`, d, c, [[c, d], [-c, d], [d, c + 1]]),
        S.fr(`Multiply: ${f(a, b)} × ${f(d, c)} =`, a * d, b * c, [[a * c, b * d], [a + d, b + c], [a * d, b]])] }; }),
    SK('frac-mixed', 'S9', 'Mixed numbers', () => { const w1 = ri(1, 3), w2 = ri(1, 3), b = pick([2, 3, 4]), d = pick([3, 5, 6, 8].filter(x => x !== b)); let a = ri(1, b - 1), c = ri(1, d - 1); while (gcd(a, b) > 1) a = ri(1, b - 1); while (gcd(c, d) > 1) c = ri(1, d - 1);
      const p = w1 * b + a, q = w2 * d + c;
      return { html: `${w1}${F(a, b)} + ${w2}${F(c, d)}<br><small>Give the answer as an improper fraction</small>`, tip: 'Change both to improper fractions, use a common denominator, add, then simplify.', steps: [
        S.fr(`${w1} ${f(a, b)} as an improper fraction:`, p, b, [[w1 + a, b], [w1 * a + b, b], [p, b + 1]]),
        S.fr(`${w2} ${f(c, d)} as an improper fraction:`, q, d, [[w2 + c, d], [w2 * c + d, d], [q, d + 1]]),
        S.fr(`Add ${f(p, b)} + ${f(q, d)} with a common denominator, then simplify:`, p * d + q * b, b * d, [[p + q, b + d], [p * d + q * b, b + d], [p * d + q, b * d]])] }; }),
    SK('frac-dec', 'C', 'Fractions to decimals', () => { const d = pick([8, 16, 20, 25, 40, 3, 6, 7, 9, 11]), n = top(d);
      return { html: `Write ${F(n, d)} as a decimal${[3, 6, 7, 9, 11].includes(d) ? ', to 3 decimal places' : ''}`, answer: round(n / d, [3, 6, 7, 9, 11].includes(d) ? 3 : 6), dp: [3, 6, 7, 9, 11].includes(d) ? 3 : 6, tip: `Divide ${n} by ${d}.` }; }),
    SK('recurring', 'E', 'Recurring decimals to fractions', () => { if (R.rnd() < 0.5) { const a = ri(1, 8); return Object.assign(fracAns(a, 9), { html: `Write 0.${a}${a}${a}… (0.${a} recurring) as a fraction`, tip: `Let x = 0.${a}${a}${a}…, so 10x = ${a}.${a}${a}…  Subtract: 9x = ${a}.` }); }
      let ab = ri(10, 98); while (ab % 11 === 0) ab = ri(10, 98);
      return Object.assign(fracAns(ab, 99), { html: `Write 0.${ab}${ab}… (${ab} recurring) as a fraction`, tip: `Let x = 0.${ab}${ab}…, so 100x = ${ab}.${ab}…  Subtract: 99x = ${ab}.` }); })
  ];

  M['n-decimals-pct'] = [
    SK('frac-pct', 'S7', 'Fractions as percentages', () => { const d = pick([2, 4, 5, 10, 20, 25, 50]), n = top(d);
      return { html: `Write ${F(n, d)} as a percentage`, answer: n / d * 100, dp: 2, tip: `Make the bottom 100, or divide ${n} by ${d} and multiply by 100.` }; }),
    SK('pct-of', 'S7', 'Percentages of amounts', () => { const p = pick([12, 15, 35, 45, 65, 85]), n = 20 * ri(2, 20);
      return { html: `Find ${p}% of ${n}`, answer: round(n * p / 100, 2), dp: 2, tip: `Find 10% (${n / 10}) and 5% or 1%, then build ${p}%.` }; }),
    SK('pct-change', 'S8', 'Percentage change', () => { const a = 20 * ri(2, 20), p = pick([5, 10, 15, 20, 25, 30, 40]), up = R.rnd() < 0.5, b = a * (100 + (up ? p : -p)) / 100, ch = Math.abs(b - a);
      return { html: `A price changes from ${a} to ${b}. What is the percentage ${up ? 'increase' : 'decrease'}?`, tip: `Change ÷ original × 100: ${ch} ÷ ${a} × 100.`, steps: [
        S.num(`The change is ${up ? `${b} − ${a}` : `${a} − ${b}`} =`, ch, [a + b, b, ch * 2]),
        S.dec(`Divide by the original price and multiply by 100: ${ch} ÷ ${a} × 100 =`, p, 1, [ch / b * 100, ch, 100 - p])] }; }),
    SK('multiplier', 'S9', 'Percentage multipliers', () => { const p = pick([3, 5, 8, 12, 15, 20, 35]), up = R.rnd() < 0.5;
      return { html: `What do you multiply by to ${up ? 'increase' : 'decrease'} an amount by ${p}%?`, answer: round(1 + (up ? p : -p) / 100, 2), dp: 2, tip: `${up ? 'Increase' : 'Decrease'}: 100% ${up ? '+' : '−'} ${p}% = ${100 + (up ? p : -p)}%, which is ${round(1 + (up ? p : -p) / 100, 2)}.` }; }),
    SK('reverse-pct', 'C', 'Reverse percentages', () => { const p = pick([5, 10, 15, 20, 25, 40]), orig = 20 * ri(3, 30), up = R.rnd() < 0.6, m = round(1 + (up ? p : -p) / 100, 2), now = round(orig * m, 2);
      return { html: `After a ${p}% ${up ? 'increase' : 'decrease'}, a price is ${now}. What was the original price?`, tip: `${now} is ${100 + (up ? p : -p)}% of the original, so divide by ${m}.`, steps: [
        S.dec(`${now} is ${100 + (up ? p : -p)}% of the original. As a multiplier, that is`, m, 2, [round(1 - (up ? p : -p) / 100, 2), p / 100, 100 + (up ? p : -p)]),
        S.dec(`Original price = ${now} ÷ ${m} =`, orig, 2, [now * m, now * (1 - (up ? p : -p) / 100), now - now * p / 100 * (up ? 1 : -1)])] }; }),
    SK('repeated-pct', 'E', 'Repeated percentage change', () => { const p = pick([2, 3, 4, 5, 8, 10]), n = ri(2, 6), a = 100 * ri(5, 50), up = R.rnd() < 0.6, m = round(1 + (up ? p : -p) / 100, 2);
      return { html: `A value of ${a} ${up ? 'grows' : 'falls'} by ${p}% each year. Find its value after ${n} years, to 2 decimal places.`, tip: `Multiply by ${m} once for each year: ${a} × ${m}^${n}.`, steps: [
        S.dec(`${up ? 'Growing' : 'Falling'} by ${p}% each year means multiplying by`, m, 2, [round(1 - (up ? p : -p) / 100, 2), p / 100, 1 + (up ? p : -p) / 10]),
        S.dec(`Multiply once for each year: ${a} × ${m}${sup(n)}, to 2 decimal places =`, a * m ** n, 2, [a * (1 + (up ? p : -p) * n / 100), a * m * n, a * m ** (n - 1)])] }; })
  ];

  M['n-ratio'] = [
    SK('ratio-simplify', 'S7', 'Simplify ratios', () => { const a = ri(1, 9), b = ri(1, 9), k = ri(2, 8); const g = gcd(a, b);
      return { html: `${a * k} : ${b * k} = ${a / g} : ?<br><small>in its simplest form</small>`, answer: b / g, dp: 0, tip: 'Divide both parts by their highest common factor.' }; }),
    SK('ratio-share', 'S7', 'Share in a ratio', () => { const a = ri(1, 5); let b = ri(1, 5); while (b === a) b = ri(1, 5); const unit = ri(3, 20), tot = (a + b) * unit, big = Math.max(a, b);
      return { html: `Share ${tot} in the ratio ${a} : ${b}. How much is the larger share?`, tip: `There are ${a + b} parts. One part is ${tot} ÷ ${a + b} = ${unit}.`, steps: [
        S.num(`How many parts are there altogether? ${a} + ${b} =`, a + b, [a * b, big, a + b + 1]),
        S.num(`One part = ${tot} ÷ ${a + b} =`, unit, [tot / big, unit + 1, tot - a - b]),
        S.num(`The larger share is ${big} parts: ${big} × ${unit} =`, big * unit, [Math.min(a, b) * unit, tot - unit, big + unit])] }; }),
    SK('best-buy', 'S8', 'Best buys', () => { const g = pick([250, 400, 500, 750]), price = ri(150, 900) / 100;
      return { html: `A ${g} g pack costs $${price.toFixed(2)}. What is the price per 100 g, to the nearest cent?`, tip: `Divide the price by ${g / 100} to get the price of 100 g.`, steps: [
        S.dec(`How many lots of 100 g are in ${g} g?`, g / 100, 1, [g / 10, 100 / g, g / 1000]),
        S.dec(`Price per 100 g = $${price.toFixed(2)} ÷ ${g / 100}, to the nearest cent =`, price / g * 100, 2, [price * g / 100, price / g, price * 100 / (g / 100) / 100 + 0.1])] }; }),
    SK('proportion', 'S8', 'Direct proportion', () => { const n = pick([4, 5, 6, 8]), m = pick([3, 10, 12, 14].filter(x => x !== n)), per = ri(30, 120);
      return { html: `A recipe for ${n} people uses ${per * n} g of flour. How much flour is needed for ${m} people, in grams?`, tip: `Find the amount for 1 person (${per * n} ÷ ${n}), then multiply by ${m}.`, steps: [
        S.num(`Flour for 1 person: ${per * n} ÷ ${n} =`, per, [per * n - n, per * n / 2, per + n]),
        S.num(`Flour for ${m} people: ${per} × ${m} =`, per * m, [per * n + m, per * (m - n), per * m + per])] }; }),
    SK('speed', 'S9', 'Speed, distance and time', () => { const s = ri(30, 90), t = pick([1.5, 2, 2.5, 3, 0.75]), k = pick(['d', 's', 't']), d = s * t;
      if (k === 'd') return { html: `A car travels at ${s} km/h for ${t} hours. How far does it go, in km?`, answer: d, dp: 2, tip: 'Distance = speed × time.' };
      if (k === 's') return { html: `A car travels ${d} km in ${t} hours. What is its average speed, in km/h?`, answer: s, dp: 2, tip: 'Speed = distance ÷ time.' };
      return { html: `A car travels ${d} km at ${s} km/h. How many hours does it take?`, answer: t, dp: 2, tip: 'Time = distance ÷ speed.' }; }),
    SK('inverse', 'C', 'Inverse proportion', () => { const w = pick([2, 3, 4, 5, 6]), d = pick([6, 8, 10, 12, 15]), w2 = pick([2, 3, 4, 5, 6, 10].filter(x => x !== w && (w * d) % x === 0));
      return { html: `${w} workers take ${d} days to build a wall. How many days would ${w2} workers take?`, answer: w * d / w2, dp: 2, tip: `The total work is ${w} × ${d} = ${w * d} worker-days. Divide by ${w2}.` }; }),
    SK('ratio-diff', 'E', 'Ratio problems', () => { const a = ri(2, 7); let b = a + ri(1, 4); while (gcd(a, b) > 1) b++; const unit = ri(3, 15), D = (b - a) * unit;
      return { html: `Ali and Ben share money in the ratio ${a} : ${b}. Ben gets ${D} more than Ali. How much is shared in total?`, tip: `The difference is ${b - a} part${b - a > 1 ? 's' : ''}, so one part is ${D} ÷ ${b - a} = ${unit}. There are ${a + b} parts.`, steps: [
        S.num(`Ben has ${b - a} more part${b - a > 1 ? 's' : ''} than Ali. One part = ${D} ÷ ${b - a} =`, unit, [D, D / (a + b), unit + b - a]),
        S.num(`How many parts altogether? ${a} + ${b} =`, a + b, [b - a, a * b, a + b + 1]),
        S.num(`Total = ${a + b} × ${unit} =`, (a + b) * unit, [D * (a + b), b * unit, (a + b) * unit + D])] }; })
  ];

  M['n-powers'] = [
    SK('sq-cube', 'S7', 'Squares, cubes and roots', () => { const t = pick(['sq', 'cube', 'root', 'croot']), a = ri(2, t.includes('c') ? 6 : 15);
      if (t === 'sq') return { html: pw(a, 2), answer: a * a, dp: 0, tip: `${a} × ${a}` };
      if (t === 'cube') return { html: pw(a, 3), answer: a ** 3, dp: 0, tip: `${a} × ${a} × ${a}` };
      if (t === 'root') return { html: `√${a * a}`, answer: a, dp: 0, tip: `Which number times itself is ${a * a}?` };
      return { html: `∛${a ** 3}`, answer: a, dp: 0, tip: `Which number times itself three times is ${a ** 3}?` }; }),
    SK('index-laws', 'S8', 'Laws of indices', () => { const b = pick(['a', 'x', 'y']), m = ri(2, 9), n = ri(2, 7), t = pick(['mul', 'div', 'pow']);
      if (t === 'mul') return { html: `${pw(b, m)} × ${pw(b, n)} = ${pw(b, '?')}`, answer: m + n, dp: 0, tip: 'Multiplying: add the powers.' };
      if (t === 'div') return { html: `${pw(b, m + n)} ÷ ${pw(b, n)} = ${pw(b, '?')}`, answer: m, dp: 0, tip: 'Dividing: subtract the powers.' };
      return { html: `(${pw(b, m)})<sup>${n}</sup> = ${pw(b, '?')}`, answer: m * n, dp: 0, tip: 'A power of a power: multiply the powers.' }; }),
    SK('zero-neg', 'S9', 'Zero and negative powers', () => { const b = pick([2, 3, 4, 5, 10]), e = pick([0, -1, -2]);
      return { html: `Work out ${pw(b, e)} as a decimal${b === 3 && e < 0 ? ', to 4 decimal places' : ''}`, answer: round(Math.pow(b, e), 4), dp: 4, tip: e === 0 ? 'Anything (except 0) to the power 0 is 1.' : `A negative power means 1 over: 1 ÷ ${b}^${-e} = 1 ÷ ${b ** -e}.` }; }),
    SK('frac-idx', 'C', 'Fractional indices', () => { const [b, e, v] = pick([[25, '1/2', 5], [64, '1/3', 4], [8, '2/3', 4], [27, '2/3', 9], [16, '3/4', 8], [81, '1/4', 3], [32, '2/5', 4], [100, '3/2', 1000], [4, '5/2', 32]]);
      return { html: pw(b, e), answer: v, dp: 0, tip: 'The bottom of the fraction is the root, the top is the power. Take the root first.' }; }),
    SK('surd-simplify', 'E', 'Simplify surds', () => { const k = ri(2, 6), s = pick([2, 3, 5, 6, 7]);
      return { html: `√${k * k * s} = a√${s}. Find a.`, answer: k, dp: 0, tip: `Find the largest square factor: ${k * k * s} = ${k * k} × ${s}, and √${k * k} = ${k}.` }; }),
    SK('surd-add', 'E', 'Add and subtract surds', () => { const s = pick([2, 3, 5]), a = ri(2, 5); let b = ri(1, 4); while (b === a) b = ri(1, 4);
      return { html: `√${a * a * s} + √${b * b * s} = c√${s}. Find c.`, answer: a + b, dp: 0, tip: `Simplify each: √${a * a * s} = ${a}√${s} and √${b * b * s} = ${b}√${s}. Then add.` }; })
  ];

  M['n-standard-form'] = [
    SK('sf-big', 'S8', 'Large numbers in standard form', () => { const m = ri(11, 99) / 10, e = ri(3, 8), x = Math.round(m * 10 ** e);
      return { html: `${x.toLocaleString('en-GB')} = ${m} × 10<sup>?</sup>`, answer: e, dp: 0, tip: `Count how many places the digits move to make ${m}.` }; }),
    SK('sf-small', 'S9', 'Small numbers in standard form', () => { const m = ri(11, 99) / 10, e = ri(2, 6), x = round(m / 10 ** e, e + 2);
      return { html: `${x.toFixed(e + 1).replace(/0+$/, '')} = ${m} × 10<sup>?</sup>`, answer: -e, dp: 0, tip: 'For a number less than 1 the power is negative. Count the places the digits move.' }; }),
    SK('sf-ordinary', 'S9', 'Standard form to ordinary numbers', () => { const m = ri(11, 99) / 10, e = pick([-3, -2, 3, 4, 5]);
      return { html: `Write ${m} × 10<sup>${fmt(e)}</sup> as an ordinary number`, answer: round(m * 10 ** e, 6), dp: 6, tip: e > 0 ? `Move the digits ${e} places to the left (the number gets bigger).` : `Move the digits ${-e} places to the right (the number gets smaller).` }; }),
    SK('sf-mul', 'C', 'Multiply and divide in standard form', () => { const [a, b] = pick([[2, 2], [2, 3], [2, 4], [3, 3], [3, 2], [4, 2]]), m = ri(2, 7), n = ri(2, 6), mul = R.rnd() < 0.5;
      if (mul) { const p = a * b * 10 ** (m + n), e = Math.floor(Math.log10(p)), ab = a * b, steps = [
          S.num(`Multiply the numbers: ${a} × ${b} =`, ab, [a + b, ab * 10, ab + 1]),
          S.num(`Add the powers of 10: ${m} + ${n} =`, m + n, [m * n, m - n, m + n + 1])];
        if (ab >= 10) steps.push(S.dec(`${ab} × 10${sup(m + n)} is not in standard form. ${ab} = ${ab / 10} × 10, so A =`, ab / 10, 1, [ab, ab / 100, ab / 10 + 1]));
        return { html: `(${a} × 10<sup>${m}</sup>) × (${b} × 10<sup>${n}</sup>) = A × 10<sup>${e}</sup>. Find A.`, tip: `Multiply ${a} × ${b} and add the powers, then make sure A is between 1 and 10.`, steps: ab >= 10 ? steps : [steps[1], Object.assign(steps[0], { ask: `Multiply the numbers. A = ${a} × ${b} =` })] }; }
      const top = a * b; return { html: `(${top} × 10<sup>${m + n}</sup>) ÷ (${b} × 10<sup>${n}</sup>) = ${a} × 10<sup>?</sup>`, tip: 'Divide the numbers and subtract the powers.', steps: [
        S.num(`Divide the numbers: ${top} ÷ ${b} =`, a, [top - b, b, a + 1]),
        S.num(`Subtract the powers of 10: ${m + n} − ${n} =`, m, [m + 2 * n, n, m + 1])] }; }),
    SK('sf-add', 'E', 'Add in standard form', () => { const a = ri(2, 9), b = ri(2, 9), m = ri(4, 6), sum = a * 10 ** m + b * 10 ** (m - 1), e = Math.floor(Math.log10(sum));
      return { html: `${a} × 10<sup>${m}</sup> + ${b} × 10<sup>${m - 1}</sup> = A × 10<sup>${e}</sup>. Find A.`, answer: round(sum / 10 ** e, 4), dp: 4, tip: 'Write both as ordinary numbers (or with the same power), add, then put back into standard form.' }; })
  ];

  M['n-money'] = [
    SK('simple-int', 'S8', 'Simple interest', () => { const P = 100 * ri(5, 50), r = pick([2, 3, 4, 5, 6]), n = ri(2, 6);
      return { html: `$${P} is invested at ${r}% simple interest for ${n} years. How much interest is earned?`, tip: `Interest each year = ${r}% of ${P} = ${P * r / 100}. Multiply by ${n}.`, steps: [
        S.num(`Interest for one year: ${r}% of ${P} =`, P * r / 100, [P * r / 10, P / r, P * r / 100 + P]),
        S.num(`Interest for ${n} years: ${P * r / 100} × ${n} =`, P * r * n / 100, [P * r * n / 100 + P, P * r / 100 + n, P * r * (n - 1) / 100])] }; }),
    SK('compound-int', 'S9', 'Compound interest', () => { const P = 100 * ri(5, 50), r = pick([2, 3, 4, 5]), n = ri(2, 5), m = 1 + r / 100;
      return { html: `$${P} is invested at ${r}% compound interest per year. What is it worth after ${n} years, to the nearest cent?`, tip: `Multiply by ${m} for each year: ${P} × ${m}^${n}.`, steps: [
        S.dec(`Adding ${r}% each year means multiplying by`, m, 2, [r / 100, 1 + r / 10, 1 - r / 100]),
        S.dec(`Multiply once for each year: ${P} × ${m}${sup(n)}, to the nearest cent =`, P * m ** n, 2, [P * (1 + r * n / 100), P * m * n, P * m ** (n - 1)])] }; }),
    SK('exchange', 'C', 'Exchange rates', () => { const rate = ri(110, 190) / 100, amt = 10 * ri(5, 60), to = R.rnd() < 0.5;
      return to ? { html: `£1 = $${rate.toFixed(2)}. Change £${amt} to dollars.`, answer: round(amt * rate, 2), dp: 2, tip: `Multiply by ${rate.toFixed(2)}.` }
        : { html: `£1 = $${rate.toFixed(2)}. Change $${amt} to pounds, to the nearest penny.`, answer: round(amt / rate, 2), dp: 2, tip: `Divide by ${rate.toFixed(2)}.` }; }),
    SK('profit', 'C', 'Profit and loss as a percentage', () => { const cost = 10 * ri(4, 40), p = pick([10, 15, 20, 25, 30, 40]), up = R.rnd() < 0.7, sell = cost * (100 + (up ? p : -p)) / 100, ch = round(Math.abs(sell - cost), 2);
      return { html: `An item bought for $${cost} is sold for $${sell}. Find the percentage ${up ? 'profit' : 'loss'}.`, tip: `${up ? 'Profit' : 'Loss'} ÷ cost price × 100.`, steps: [
        S.dec(`The ${up ? 'profit' : 'loss'} is ${up ? `${sell} − ${cost}` : `${cost} − ${sell}`} =`, ch, 2, [cost + sell, sell, ch * 2]),
        S.dec(`Divide by the cost price and multiply by 100: ${ch} ÷ ${cost} × 100 =`, p, 1, [ch / sell * 100, ch, 100 - p])] }; }),
    SK('depreciation', 'E', 'Depreciation', () => { const P = 1000 * ri(8, 30), r = pick([8, 10, 12, 15, 20]), n = ri(2, 5), m = round(1 - r / 100, 2);
      return { html: `A car worth $${P} loses ${r}% of its value each year. What is it worth after ${n} years, to the nearest dollar?`, tip: `Multiply by ${m} for each year.`, steps: [
        S.dec(`Losing ${r}% each year means multiplying by`, m, 2, [r / 100, 1 + r / 100, 1 - r / 10]),
        S.dec(`Multiply once for each year: ${P} × ${m}${sup(n)}, to the nearest dollar =`, P * m ** n, 0, [P * (1 - r * n / 100), P * m * n, P * m ** (n - 1)])] }; })
  ];

  M['n-bounds'] = [
    SK('bound-dp', 'C', 'Bounds of a rounded number', () => { const d = pick([0, 1]), v = d ? ri(21, 98) / 10 : ri(12, 98), up = R.rnd() < 0.5, h = d ? 0.05 : 0.5;
      return { html: `A length is ${v} cm, correct to ${d ? '1 decimal place' : 'the nearest cm'}. What is its ${up ? 'upper' : 'lower'} bound?`, answer: round(v + (up ? h : -h), 3), dp: 3, tip: `Half of the unit of rounding is ${h}. ${up ? 'Add' : 'Subtract'} it.` }; }),
    SK('bound-10', 'C', 'Bounds when rounding to 10 or 100', () => { const u = pick([10, 100]), v = u * ri(3, 60), up = R.rnd() < 0.5;
      return { html: `A crowd is ${v} people, correct to the nearest ${u}. What is the ${up ? 'upper' : 'lower'} bound?`, answer: v + (up ? u / 2 : -u / 2), dp: 1, tip: `Half of ${u} is ${u / 2}.` }; }),
    SK('bound-calc', 'E', 'Bounds in calculations', () => { const a = ri(4, 15), b = ri(3, 12), up = R.rnd() < 0.5, h = up ? 0.5 : -0.5, w = up ? 'upper' : 'lower';
      return { html: `A rectangle is ${a} cm by ${b} cm, each correct to the nearest cm. Find the ${w} bound of its area, in cm².`, tip: `Use the ${w} bound of both lengths: ${a + h} × ${b + h}.`, steps: [
        S.dec(`The ${w} bound of ${a} cm is`, a + h, 1, [a - h, a + 2 * h, a]),
        S.dec(`The ${w} bound of ${b} cm is`, b + h, 1, [b - h, b + 2 * h, b]),
        S.dec(`Area = ${a + h} × ${b + h} =`, (a + h) * (b + h), 2, [a * b, (a - h) * (b - h), (a + h) * (b - h)])] }; }),
    SK('bound-div', 'E', 'Bounds when dividing', () => { const d = 10 * ri(10, 30), t = ri(2, 6), up = R.rnd() < 0.5;
      return { html: `A distance of ${d} m (nearest 10 m) is covered in ${t} s (nearest second). Find the ${up ? 'upper' : 'lower'} bound of the speed, in m/s to 2 decimal places.`, answer: round(up ? (d + 5) / (t - 0.5) : (d - 5) / (t + 0.5), 2), dp: 2, tip: up ? 'Largest speed = largest distance ÷ smallest time.' : 'Smallest speed = smallest distance ÷ largest time.' }; })
  ];

  M['n-sets'] = [
    SK('set-union', 'C', 'Number in A or B', () => { const ab = ri(2, 9), a = ab + ri(3, 15), b = ab + ri(3, 15);
      return { html: `n(A) = ${a}, n(B) = ${b} and n(A ∩ B) = ${ab}. Find n(A ∪ B).`, answer: a + b - ab, dp: 0, tip: 'Add n(A) and n(B), then take away the overlap so it is not counted twice.' }; }),
    SK('set-neither', 'C', 'Number in neither set', () => { const ab = ri(2, 9), a = ab + ri(3, 12), b = ab + ri(3, 12), out = ri(1, 9), tot = a + b - ab + out;
      return { html: `In a class of ${tot}, ${a} study French, ${b} study Spanish and ${ab} study both. How many study neither?`, answer: out, dp: 0, tip: `French or Spanish = ${a} + ${b} − ${ab}. Take that from ${tot}.` }; }),
    SK('set-only', 'E', 'Regions of a Venn diagram', () => { const ab = ri(2, 9), a = ab + ri(3, 12), b = ab + ri(3, 12), t = pick(['onlyA', 'onlyB', 'exactly1']);
      const ans = t === 'onlyA' ? a - ab : t === 'onlyB' ? b - ab : a + b - 2 * ab;
      return { html: `n(A) = ${a}, n(B) = ${b}, n(A ∩ B) = ${ab}. Find ${t === 'onlyA' ? "n(A ∩ B′)" : t === 'onlyB' ? "n(A′ ∩ B)" : 'the number in exactly one set'}.`, answer: ans, dp: 0, tip: 'Fill in the overlap first, then each set minus the overlap.' }; }),
    SK('set-solve', 'E', 'Find the overlap', () => { const ab = ri(2, 9), a = ab + ri(3, 12), b = ab + ri(3, 12), out = ri(0, 6), tot = a + b - ab + out;
      return { html: `${tot} students were asked. ${a} like tea, ${b} like coffee and ${out} like neither. How many like both?`, answer: ab, dp: 0, tip: `Tea or coffee = ${tot} − ${out} = ${tot - out}. Both = ${a} + ${b} − ${tot - out}.` }; })
  ];
})(typeof window !== 'undefined' ? window : globalThis);

/* Mark every catalogue module that has content as ready, linked to the shared module page. */
(function (root) {
  const I = root.ITEMS;
  I.timeSteps(/^n-/);   // more time for guided questions
  for (const m of I.CATALOGUE) if (I.MODULES[m.id] && I.MODULES[m.id].length && !m.built) { m.built = true; m.href = 'module.html?m=' + m.id; }
})(typeof window !== 'undefined' ? window : globalThis);
