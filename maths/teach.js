/* Teaching animations for the Maths Hub: short worked examples drawn in code (HTML and SVG), so they stay sharp on any screen.
   Each template builds one kind of picture from numbers, so the same template can teach many questions:
     TX.expand   a number times a bracket, with an arrow from the number to each term
     TX.powers   multiplying powers of the same letter, shown as the letters themselves in two colours
     TX.balance  solving x + a = b on a balance; a second view shows "change side, change sign"
   Every scene has the same controls: Play (runs through), Step (one step at a time) and Again (back to the start).
   Samples only for now: the style waits on Pola's view before the rest are made. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 900) : ms));
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const s = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  /* ---------- the player: caption, Play, Step, Again ---------- */
  function player(host, title, steps, reset) {
    const card = h('div', 'tx-card');
    card.appendChild(h('h3', 'tx-title', title));
    const stage = h('div', 'tx-stage'); card.appendChild(stage);
    const say = h('p', 'tx-say'); say.setAttribute('aria-live', 'polite'); card.appendChild(say);
    const bar = h('div', 'tx-bar');
    const bPlay = h('button', 'btn primary small', 'Play'), bStep = h('button', 'btn small', 'Step'), bAgain = h('button', 'btn small', 'Again');
    for (const b of [bPlay, bStep, bAgain]) { b.type = 'button'; bar.appendChild(b); }
    const dots = h('span', 'tx-dots'); bar.appendChild(dots);
    card.appendChild(bar); host.appendChild(card);
    let i = 0, busy = false, run = 0;
    const paint = () => {
      dots.innerHTML = steps.map((_, j) => `<i class="${j < i ? 'on' : ''}"></i>`).join('');
      bStep.disabled = busy || i >= steps.length; bPlay.disabled = busy || i >= steps.length;
      bPlay.textContent = i === 0 ? 'Play' : 'Carry on';
    };
    async function one() { const st = steps[i]; say.textContent = st.say; i++; paint(); await st.run(); }
    async function play() {
      if (busy) return; busy = true; const me = ++run; paint();
      while (i < steps.length && me === run) { await one(); if (i < steps.length) await wait(1500); }
      if (me === run) { busy = false; paint(); }
    }
    async function step() { if (busy || i >= steps.length) return; busy = true; const me = ++run; paint(); await one(); if (me === run) { busy = false; paint(); } }
    function again() { run++; busy = false; i = 0; reset(); say.textContent = steps.intro || ''; paint(); }
    bPlay.onclick = play; bStep.onclick = step; bAgain.onclick = again;
    return { card, stage, start() { again(); } };
  }

  /* ---------- 1. a number times a bracket: k(t1 ± t2 ...) ---------- */
  // spec: { k: '3', terms: [{ sign: '', show: 'x', prod: '3x' }, { sign: '+', show: '5', prod: '15' }] }
  function expand(host, spec) {
    const steps = [];
    const P = player(host, `Expand ${spec.k}(${spec.terms.map(t => (t.sign ? ' ' + t.sign + ' ' : '') + t.show).join('')})`, steps, reset);
    const st = P.stage; st.classList.add('tx-expand');
    const expr = h('div', 'tx-expr');
    const kEl = h('span', 'tx-t tx-k', spec.k); expr.appendChild(kEl);
    expr.appendChild(h('span', 'tx-t tx-br', '('));
    const tEls = spec.terms.map((t, j) => { if (t.sign) expr.appendChild(h('span', 'tx-t tx-op', t.sign)); const e = h('span', `tx-t tx-term c${j % 2 + 1}`, t.show); expr.appendChild(e); return e; });
    expr.appendChild(h('span', 'tx-t tx-br', ')'));
    const svg = s('svg', { class: 'tx-arrows', 'aria-hidden': 'true' });
    const prods = h('div', 'tx-prods');
    const pEls = spec.terms.map((t, j) => { const e = h('div', `tx-prod c${j % 2 + 1}`, `${spec.k} × ${t.sign === '−' ? '(−' + t.show + ')' : t.show} = <b>${t.sign === '−' ? '−' : ''}${t.prod}</b>`); prods.appendChild(e); return e; });
    const result = h('div', 'tx-result', `= ${spec.terms.map((t, j) => (j ? ` ${t.sign || '+'} ` : (t.sign === '−' ? '−' : '')) + `<b class="c${j % 2 + 1}">${t.prod}</b>`).join('')}`);
    st.append(expr, svg, prods, result);
    const arrows = [];
    function drawArrow(j) {
      const box = st.getBoundingClientRect(), a = kEl.getBoundingClientRect(), b = tEls[j].getBoundingClientRect();
      const x1 = a.left + a.width / 2 - box.left, x2 = b.left + b.width / 2 - box.left, y = a.top - box.top - 4;
      const lift = 26 + 14 * j, mid = (x1 + x2) / 2;
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
      const g = s('g', { class: `c${j % 2 + 1}` });
      const p = s('path', { d: `M${x1} ${y} Q${mid} ${y - lift * 2} ${x2} ${y - 2}`, class: 'tx-line' });
      const ang = Math.atan2((y - 2) - (y - lift * 2), x2 - mid), L = 9;
      const head = s('path', { d: `M${x2} ${y - 2} L${x2 - L * Math.cos(ang - 0.45)} ${y - 2 - L * Math.sin(ang - 0.45)} M${x2} ${y - 2} L${x2 - L * Math.cos(ang + 0.45)} ${y - 2 - L * Math.sin(ang + 0.45)}`, class: 'tx-head' });
      g.append(p, head); svg.appendChild(g); arrows[j] = g;
      const len = p.getTotalLength ? p.getTotalLength() : 200;
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = 0; g.classList.add('drawn'); }));
    }
    function reset() { svg.innerHTML = ''; for (const e of [...pEls, result]) e.classList.remove('show'); for (const e of [kEl, ...tEls]) e.classList.remove('lit'); }
    steps.intro = `Everything inside the bracket gets multiplied by ${spec.k}.`;
    spec.terms.forEach((t, j) => steps.push({ say: `${spec.k} times ${t.sign === '−' ? 'minus ' : ''}${t.show} makes ${t.sign === '−' ? '−' : ''}${t.prod}.`, run: async () => {
      kEl.classList.add('lit'); tEls[j].classList.add('lit'); drawArrow(j); await wait(700); pEls[j].classList.add('show'); await wait(500);
    } }));
    steps.push({ say: `Put the parts together: ${spec.k}(${spec.terms.map(t => (t.sign ? ' ' + t.sign + ' ' : '') + t.show).join('')}) = ${spec.terms.map((t, j) => (j ? ` ${t.sign || '+'} ` : '') + t.prod).join('')}.`, run: async () => { result.classList.add('show'); await wait(600); } });
    P.start(); return P;
  }

  /* ---------- 2. multiplying powers: x^m × x^n ---------- */
  function powers(host, spec) {
    const { base: x, m, n } = spec, SUP = d => String(d).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
    const steps = [];
    const P = player(host, `Work out ${x}${SUP(m)} × ${x}${SUP(n)}`, steps, reset);
    const st = P.stage; st.classList.add('tx-powers');
    const top = h('div', 'tx-expr', `<span class="tx-t c1">${x}<sup>${m}</sup></span><span class="tx-t tx-op">×</span><span class="tx-t c2">${x}<sup>${n}</sup></span>`);
    const row = h('div', 'tx-row');
    const chips = [];
    const group = (k, c) => { const g = h('span', `tx-group c${c}`); for (let i = 0; i < k; i++) { if (i) g.appendChild(h('span', 'tx-dot', '×')); const e = h('span', 'tx-chip', x); e.appendChild(h('i', 'tx-n', '')); g.appendChild(e); chips.push(e); } return g; };
    const g1 = group(m, 1), join = h('span', 'tx-join', '×'), g2 = group(n, 2);
    row.append(g1, join, g2);
    const result = h('div', 'tx-result', `${x}<sup>${m}</sup> × ${x}<sup>${n}</sup> = ${x}<sup>${m} + ${n}</sup> = <b>${x}<sup>${m + n}</sup></b>`);
    st.append(top, row, result);
    function reset() { g1.classList.remove('show'); g2.classList.remove('show'); row.classList.remove('merged'); result.classList.remove('show'); for (const c of chips) { c.classList.remove('counted'); c.lastChild.textContent = ''; } for (const e of top.children) e.classList.remove('lit'); }
    steps.intro = 'A power tells you how many of the letter are multiplied together.';
    steps.push({ say: `${x}${SUP(m)} means ${m} ${x}'s multiplied together.`, run: async () => { top.children[0].classList.add('lit'); g1.classList.add('show'); await wait(900); } });
    steps.push({ say: `${x}${SUP(n)} means ${n} ${x}'s multiplied together.`, run: async () => { top.children[2].classList.add('lit'); g2.classList.add('show'); await wait(700); } });
    steps.push({ say: `Put them side by side and count every ${x}.`, run: async () => { row.classList.add('merged'); await wait(500); for (let i = 0; i < chips.length; i++) { chips[i].classList.add('counted'); chips[i].lastChild.textContent = i + 1; await wait(260); } } });
    steps.push({ say: `That is ${m + n} ${x}'s, so the powers add: ${m} + ${n} = ${m + n}.`, run: async () => { result.classList.add('show'); await wait(600); } });
    P.start(); return P;
  }

  /* ---------- 3. the balance: x + a = b ---------- */
  function balance(host, spec) {
    const { a, b } = spec, x = b - a;
    const steps = [];
    const P = player(host, `Solve x + ${a} = ${b}`, steps, reset);
    const st = P.stage; st.classList.add('tx-balance');
    const eq = h('div', 'tx-expr tx-eq', `<span class="tx-t c1">x</span><span class="tx-t tx-op lft">+</span><span class="tx-t c2 lft">${a}</span><span class="tx-t tx-op lm">−</span><span class="tx-t c2 lm">${a}</span><span class="tx-t tx-op">=</span><span class="tx-t">${b}</span><span class="tx-t tx-op rgt">−</span><span class="tx-t c2 rgt">${a}</span>`);
    // Scale: beam pivots on the stand; pans hang from the beam ends and stay upright.
    const W = 380, H = 236, PX = 190, PY = 96, ARM = 125, DROP = 78;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tx-scale', role: 'img', 'aria-label': `A balance with x and ${a} ones on the left and ${b} ones on the right` });
    svg.append(s('polygon', { points: `${PX},${PY} ${PX - 26},${H - 14} ${PX + 26},${H - 14}`, class: 'tx-stand' }), s('line', { x1: PX - 70, y1: H - 13, x2: PX + 70, y2: H - 13, class: 'tx-floor' }));
    const beam = s('g', { class: 'tx-beam' }); beam.appendChild(s('rect', { x: PX - ARM - 6, y: PY - 4, width: 2 * ARM + 12, height: 8, rx: 4, class: 'tx-beamrect' }));
    beam.appendChild(s('circle', { cx: PX, cy: PY, r: 6, class: 'tx-pivot' }));
    const pan = side => {
      const g = s('g', { class: 'tx-pan' }), cx = PX + side * ARM;
      // A rod hangs from the beam end to a flat tray; the blocks stand on the tray in front of the rod.
      g.append(s('line', { x1: cx, y1: PY, x2: cx, y2: PY + DROP, class: 'tx-string' }), s('rect', { x: cx - 60, y: PY + DROP, width: 120, height: 7, rx: 3.5, class: 'tx-dish' }));
      return { g, cx, base: PY + DROP - 1 };
    };
    const L = pan(-1), Rr = pan(1);
    const unit = (cx, cy, cls) => { const g = s('g', { class: 'tx-unit ' + cls }); g.append(s('rect', { x: cx - 8, y: cy - 16, width: 16, height: 16, rx: 3 })); const t = s('text', { x: cx, y: cy - 4.5, 'text-anchor': 'middle' }); t.textContent = '1'; g.appendChild(t); return g; };
    // Left: the x box and a ones; right: b ones, in rows of 5.
    const xBox = s('g', { class: 'tx-xbox' }); xBox.append(s('rect', { x: L.cx - 54, y: L.base - 34, width: 34, height: 34, rx: 5 })); const xt = s('text', { x: L.cx - 37, y: L.base - 11, 'text-anchor': 'middle' }); xt.textContent = 'x'; xBox.appendChild(xt);
    L.g.appendChild(xBox);
    const leftOnes = [], rightOnes = [];
    for (let i = 0; i < a; i++) { const col = i % 3, rowi = Math.floor(i / 3); const u = unit(L.cx - 2 + col * 18, L.base - rowi * 18, 'take'); L.g.appendChild(u); leftOnes.push(u); }
    for (let i = 0; i < b; i++) { const col = i % 5, rowi = Math.floor(i / 5); const u = unit(Rr.cx - 36 + col * 18, Rr.base - rowi * 18, i >= b - a ? 'take' : 'keep'); Rr.g.appendChild(u); rightOnes.push(u); }
    beam.append(L.g, Rr.g); svg.appendChild(beam);
    const result = h('div', 'tx-result', `<b>x = ${x}</b>`);
    const view = h('div', 'tx-views', '<button type="button" class="btn small on" data-v="bal">Balance</button><button type="button" class="btn small" data-v="sign">Change side, change sign</button>');
    st.append(view, eq, svg, result);
    // Tilt: angle in degrees, positive drops the right pan. Pans stay upright by moving with the beam ends.
    function tilt(deg) {
      const r = deg * Math.PI / 180, dy = ARM * Math.sin(r), dx = ARM * (1 - Math.cos(r));
      beam.querySelector('rect').style.transform = `rotate(${deg}deg)`;
      L.g.style.transform = `translate(${dx}px, ${-dy}px)`; Rr.g.style.transform = `translate(${-dx}px, ${dy}px)`;
    }
    const lift = (list) => { for (const u of list) u.classList.add('gone'); };
    let mode = 'bal';
    const balSteps = [
      { say: `On the left: x and ${a} ones. On the right: ${b} ones. The scale is level.`, run: async () => { eq.classList.add('lit'); await wait(700); } },
      { say: `To get x on its own, take away ${a} ones. Take them only from the left and the scale tips.`, run: async () => { leftOnes.forEach(u => u.classList.add('mark')); await wait(500); lift(leftOnes); tilt(9); eq.classList.add('take-l'); await wait(900); } },
      { say: `Take ${a} from the right as well and it balances again. Whatever you do to one side, do to the other.`, run: async () => { rightOnes.filter(u => u.classList.contains('take')).forEach(u => u.classList.add('mark')); await wait(500); lift(rightOnes.filter(u => u.classList.contains('take'))); tilt(0); eq.classList.add('take-r'); await wait(900); } },
      { say: `x weighs the same as ${x} ones, so x = ${x}.`, run: async () => { result.classList.add('show'); await wait(500); } }
    ];
    const signSteps = [
      { say: `Start with x + ${a} = ${b}. The + ${a} is stopping x being on its own.`, run: async () => { eq.classList.add('lit'); await wait(600); } },
      { say: `Move + ${a} to the other side of the equals sign. When a term changes side, it changes sign: + ${a} becomes − ${a}.`, run: async () => { eq.classList.add('hop'); await wait(1300); } },
      { say: `Work out ${b} − ${a}, so x = ${x}. It is the same as taking ${a} from both sides, written faster.`, run: async () => { result.classList.add('show'); await wait(500); } }
    ];
    function reset() {
      for (const u of [...leftOnes, ...rightOnes]) u.classList.remove('gone', 'mark'); tilt(0);
      eq.className = 'tx-expr tx-eq'; result.classList.remove('show'); st.classList.toggle('signview', mode === 'sign');
      steps.length = 0; steps.push(...(mode === 'bal' ? balSteps : signSteps));
      steps.intro = mode === 'bal' ? 'An equation is like a balance: both sides weigh the same.' : 'A quicker way to write the same thing.';
    }
    view.onclick = e => { const btn = e.target.closest('button[data-v]'); if (!btn) return; mode = btn.dataset.v; for (const x of view.children) x.classList.toggle('on', x === btn); P.start(); };
    P.start(); return P;
  }

  root.TX = { expand, powers, balance };
})(window);
