/* Algebra answers: read what a student types (3x + 15, (x + 2)(x − 5), 2x = 8, x² − 9 ...) and compare it with the
   expected answer as polynomials in x and y, so any correct way of writing it is accepted.
   On top of "same value", a step can ask for a form:
     expanded    no brackets left and like terms collected (3x + 15, not 3(x + 5) or 2x + x + 15)
     factorised  a product with at least nf factors that contain a letter, each bracket fully factorised
     square      a completed square: (x + a)² + b
     any         same value, any form
     eq          an equation equal to the expected one (sides may be swapped): 3x = 15 or 15 = 3x
   Loaded after items.js; adds ITEMS.expr and lets ITEMS.check mark answers with form 'expr' or 'eq'. */
(function (root) {
  'use strict';
  const I = root.ITEMS;
  const EPS = 1e-9;

  /* ---------- polynomials: Map "i,j" -> coefficient of x^i y^j ---------- */
  const P = {
    c: v => new Map(v ? [['0,0', v]] : []),
    v: n => new Map([[n === 'x' ? '1,0' : '0,1', 1]]),
    add(a, b, s = 1) { const r = new Map(a); for (const [k, v] of b) { const w = (r.get(k) || 0) + s * v; if (Math.abs(w) < EPS) r.delete(k); else r.set(k, w); } return r; },
    mul(a, b) { let r = new Map(); for (const [k1, v1] of a) for (const [k2, v2] of b) { const [i1, j1] = k1.split(',').map(Number), [i2, j2] = k2.split(',').map(Number); r = P.add(r, new Map([[(i1 + i2) + ',' + (j1 + j2), v1 * v2]])); } return r; },
    scale(a, s) { return P.mul(a, P.c(s)); },
    isConst: a => [...a.keys()].every(k => k === '0,0'),
    constVal: a => a.get('0,0') || 0,
    eq(a, b) { const d = P.add(a, b, -1); return [...d.values()].every(v => Math.abs(v) < 1e-7); },
    hasVar: a => [...a.keys()].some(k => k !== '0,0'),
  };

  /* ---------- reading what was typed ---------- */
  const SUPS = { '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  function tokens(str) {
    const s = String(str).replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '').toLowerCase();
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const t = s.slice(i, j); if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) throw 0; out.push({ t: 'n', v: +t }); i = j; continue; }
      if (c === 'x' || c === 'y') { out.push({ t: 'v', v: c }); i++; continue; }
      if (SUPS[c]) { out.push({ t: '^' }); out.push({ t: 'n', v: SUPS[c] }); i++; continue; }
      if ('+-*/^()='.includes(c)) { out.push({ t: c }); i++; continue; }
      throw 0;
    }
    return out;
  }
  // Parse to a small tree so the form can be checked as well as the value.
  function parse(str) {
    const tk = tokens(str); let p = 0;
    const peek = () => tk[p] && tk[p].t, take = t => { if (peek() !== t) throw 0; return tk[p++]; };
    function sum() {
      const items = []; let sign = 1;
      if (peek() === '-') { p++; sign = -1; } else if (peek() === '+') p++;
      items.push({ sign, node: prod() });
      while (peek() === '+' || peek() === '-') { const s = tk[p++].t === '-' ? -1 : 1; items.push({ sign: s, node: prod() }); }
      return items.length === 1 && items[0].sign === 1 ? items[0].node : { t: 'sum', items };
    }
    function prod() {
      const f = [pow()], div = [];
      for (;;) {
        const k = peek();
        if (k === '*') { p++; f.push(pow()); }
        else if (k === '/') { p++; div.push(pow()); }
        else if (k === 'n' || k === 'v' || k === '(') f.push(pow());   // 3x, x(x + 1), (x + 1)(x − 2)
        else break;
      }
      return f.length === 1 && !div.length ? f[0] : { t: 'prod', f, div };
    }
    function pow() {
      let b = atom();
      while (peek() === '^') { p++; const e = take('n').v; if (!Number.isInteger(e) || e < 0 || e > 9) throw 0; b = { t: 'pow', b, e }; }
      return b;
    }
    function atom() {
      const k = peek();
      if (k === 'n') return { t: 'num', v: tk[p++].v };
      if (k === 'v') return { t: 'var', v: tk[p++].v };
      if (k === '(') { p++; const e = sum(); take(')'); return { t: 'br', e }; }
      if (k === '-') { p++; return { t: 'neg', a: pow() }; }
      throw 0;
    }
    const tree = sum();
    if (p !== tk.length) throw 0;
    return tree;
  }
  function value(n) {
    switch (n.t) {
      case 'num': return P.c(n.v);
      case 'var': return P.v(n.v);
      case 'br': return value(n.e);
      case 'neg': return P.scale(value(n.a), -1);
      case 'pow': { let r = P.c(1); const b = value(n.b); for (let i = 0; i < n.e; i++) r = P.mul(r, b); return r; }
      case 'sum': return n.items.reduce((r, it) => P.add(r, value(it.node), it.sign), new Map());
      case 'prod': { let r = n.f.reduce((r, x) => P.mul(r, value(x)), P.c(1)); for (const d of n.div) { const v = value(d); if (!P.isConst(v) || Math.abs(P.constVal(v)) < EPS) throw 0; r = P.scale(r, 1 / P.constVal(v)); } return r; }
    }
    throw 0;
  }
  const read = str => { try { const t = parse(str); return { tree: t, val: value(t) }; } catch (e) { return null; } };

  /* ---------- forms ---------- */
  const hasBracket = n => n.t === 'br' || (n.t === 'sum' && n.items.some(i => hasBracket(i.node))) || (n.t === 'prod' && n.f.concat(n.div).some(hasBracket)) || (n.t === 'pow' && hasBracket(n.b)) || (n.t === 'neg' && hasBracket(n.a));
  const termCount = n => n.t === 'sum' ? n.items.length : 1;
  function expanded(r) { return !hasBracket(r.tree) && termCount(r.tree) === Math.max(1, r.val.size); }
  // A bracket is fully factorised when its whole-number coefficients share no common factor.
  function bracketOK(v) {
    const c = [...v.values()];
    if (!c.every(x => Number.isInteger(Math.round(x * 1e6) / 1e6))) return true;
    let g = 0; for (const x of c) g = I.gcd(g, Math.abs(Math.round(x)));
    return g <= 1;
  }
  function factors(n) {
    if (n.t === 'neg') return factors(n.a);
    if (n.t === 'prod' && !n.div.length) return n.f.flatMap(factors);
    if (n.t === 'pow' && n.b.t === 'br') return Array(n.e).fill(n.b);
    return [n];
  }
  // Completed square: one squared bracket holding the letter, plus or minus a number, like (x + 3)² − 5.
  function completed(r) {
    const t = r.tree, items = t.t === 'sum' ? t.items.map(i => i.node) : [t];
    const lettered = items.filter(n => P.hasVar(value(n)));
    if (lettered.length !== 1) return false;
    const n = lettered[0], core = n.t === 'prod' && !n.div.length ? n.f.filter(f => P.hasVar(value(f))) : [n.t === 'neg' ? n.a : n];
    if (core.length !== 1 || core[0].t !== 'pow' || core[0].b.t !== 'br' || core[0].e !== 2) return false;
    return items.length <= 2 && items.every(x => x === n || (!hasBracket(x) && P.isConst(value(x))));   // one number after the square, collected
  }
  function factorised(r, nf) {
    const top = r.tree.t === 'neg' ? r.tree.a : r.tree;
    if (top.t === 'sum') return false;                        // still a sum of terms, so not factorised
    const fs = factors(r.tree).filter(f => P.hasVar(value(f)));
    if (fs.length < (nf || 2)) return false;
    return fs.every(f => f.t !== 'br' || bracketOK(value(f.e)));
  }

  /* ---------- marking ---------- */
  // q.expr: the expected expression (or equation, for form 'eq'), written the same way a student would type it.
  function check(q, typed) {
    if (q.form === 'eq') {
      const sides = String(typed).split('='), want = String(q.expr).split('=');
      if (sides.length !== 2 || want.length !== 2) return false;
      const L = read(sides[0]), R = read(sides[1]), WL = read(want[0]), WR = read(want[1]);
      if (!L || !R) return false;
      const d = P.add(L.val, R.val, -1), w = P.add(WL.val, WR.val, -1);
      if (!(P.eq(d, w) || P.eq(d, P.scale(w, -1)))) return false;
      // The side with the letter must be as simple as asked: "x = 5" step wants a single term on one side.
      if (q.single) return [L, R].some(s => termCount(s.tree) === 1 && P.hasVar(s.val) && !hasBracket(s.tree)) && [L, R].some(s => P.isConst(s.val) && termCount(s.tree) === 1);
      return true;
    }
    const r = read(typed), want = read(q.expr);
    if (!r || !want || !P.eq(r.val, want.val)) return false;
    if (q.mode === 'expanded') return expanded(r);
    if (q.mode === 'factorised') return factorised(r, q.nf);
    if (q.mode === 'square') return completed(r);
    return true;
  }
  // Same equation up to multiplying both sides by a number (2x = 12 and 4x = 24): used to keep such lines out of the wrong choices.
  function sameEquation(a, b) {
    const d = s => { const [l, r] = String(s).split('='); const L = read(l), R = read(r); return L && R ? P.add(L.val, R.val, -1) : null; };
    const A = d(a), B = d(b); if (!A || !B || !B.size) return false;
    const [k, v] = B.entries().next().value, lam = (A.get(k) || 0) / v;
    return Math.abs(lam) > EPS && P.eq(A, P.scale(B, lam));
  }
  I.expr = { read, check, sameEquation, parse, P, expanded: s => { const r = read(s); return !!r && expanded(r); }, factorised: (s, nf) => { const r = read(s); return !!r && factorised(r, nf); } };

  // ITEMS.check now also marks algebra answers, and accepts "x = 3" for a number answer.
  const base = I.check;
  I.check = function (q, typed) {
    if (q.form === 'expr' || q.form === 'eq') return check(q, typed);
    const t = String(typed).trim().replace(/^[a-z]\s*=\s*/i, '');
    return base(q, t);
  };
})(typeof window !== 'undefined' ? window : globalThis);
