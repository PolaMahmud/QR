/* Teaching animations for the Maths Hub: short worked examples drawn in code, so they stay sharp on any screen.
   Version 2, after Pola's view of the first samples:
     - motion is smooth: every move is a tween driven frame by frame, with easing, and pieces travel from where they were to where they go
     - layout is fixed: each scene is one SVG drawing with its own coordinates, every row is measured and kept on one line,
       and a row that would be too wide is scaled down instead of wrapping, so nothing overlaps
     - the caption appears word by word as each step plays, and an optional voice reads it out (the browser's own speech, no download)
   Templates (each builds one kind of picture from numbers, so one template can teach many questions):
     TX.expand   a number times a bracket: the number travels to each term, then the parts gather into the answer
     TX.powers   multiplying powers of the same letter: each power opens into its letters, which are then counted
     TX.balance  solving x + a = b on a balance; a second view shows "change side, change sign"
   Controls on every scene: Play (runs through), Step (one step at a time), Again (back to the start), Voice on or off. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', W = 360;
  const reduce = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const s = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const E = { inOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), lin: t => t };
  const raf = root.requestAnimationFrame ? f => root.requestAnimationFrame(f) : f => setTimeout(f, 16);
  const now = () => (root.performance && performance.now) ? performance.now() : Date.now();

  /* ---------- voice: the browser's own speech, read in step with the caption ---------- */
  const VOICE_KEY = 'mathsHub.voice';
  const canSpeak = () => !!(root.speechSynthesis && root.SpeechSynthesisUtterance);
  const voiceOn = () => { try { return localStorage.getItem(VOICE_KEY) !== 'off'; } catch (e) { return true; } };
  const setVoice = on => { try { localStorage.setItem(VOICE_KEY, on ? 'on' : 'off'); } catch (e) { /* private mode */ } };
  // The voice: the most natural English voice the device has, unless the learner picked one.
  // Names with Natural, Neural, Online, Premium, Enhanced or Siri are the newer, less robotic voices.
  const NAME_KEY = 'mathsHub.voiceName', RATE_KEY = 'mathsHub.voiceRate';
  const getPref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const voiceRate = () => { const r = +getPref(RATE_KEY, '0.9'); return r >= 0.6 && r <= 1.3 ? r : 0.9; };
  function voiceScore(v) {
    const n = v.name || '', l = v.lang || '';
    let sc = 0;
    if (/natural|neural|online|premium|enhanced|siri/i.test(n)) sc += 10;
    if (/google/i.test(n)) sc += 6;
    if (/compact|espeak|robot|novelty|bad news|bells|boing|bubbles|cellos|whisper|zarvox|trinoids|albert|jester|organ|superstar|wobble|bahh|good news/i.test(n)) sc -= 20;
    if (/^en[-_]US/i.test(l)) sc += 3; else if (/^en[-_](GB|AU|IE|NZ|ZA)/i.test(l)) sc += 2; else if (/^en/i.test(l)) sc += 1;   // Pola liked the US voice best
    return sc;
  }
  const englishVoices = () => (canSpeak() ? speechSynthesis.getVoices() || [] : []).filter(v => /^en/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a) || a.name.localeCompare(b.name));
  let chosen = null;
  function pickVoice() {
    if (chosen || !canSpeak()) return chosen;
    const vs = englishVoices(), want = getPref(NAME_KEY, '');
    chosen = (want && vs.find(v => v.name === want)) || vs[0] || null;
    return chosen;
  }
  if (canSpeak() && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { chosen = null; pickVoice(); });
  function speakNow(text, onstart, onboundary, fin) {
    const u = new SpeechSynthesisUtterance(text), v = pickVoice();
    if (v) u.voice = v; u.lang = v ? v.lang : 'en-US'; u.rate = voiceRate(); u.pitch = 1;
    u.onend = fin; u.onerror = fin; u.onstart = onstart; u.onboundary = onboundary;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  // A small panel to choose the voice and how fast it talks, with a button to hear it.
  function voicePicker(host) {
    const box = document.createElement('div'); box.className = 'tx-vpick';
    box.innerHTML = '<label>Voice <select class="tx-vsel"></select></label><label>Speed <input class="tx-vrate" type="range" min="0.7" max="1.15" step="0.05"></label><button type="button" class="btn small tx-vhear">Hear it</button><p class="tx-vnote"></p>';
    host.appendChild(box);
    const sel = box.querySelector('.tx-vsel'), rate = box.querySelector('.tx-vrate'), note = box.querySelector('.tx-vnote');
    rate.value = voiceRate();
    const fill = () => {
      const vs = englishVoices(), cur = pickVoice();
      sel.innerHTML = vs.map((v, i) => `<option value="${i}">${v.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}${voiceScore(v) >= 10 ? ' ★' : ''}</option>`).join('');
      if (cur) sel.value = String(vs.indexOf(cur));
      note.textContent = !canSpeak() ? 'This browser cannot speak.' : !vs.length ? 'No English voices found yet.' : vs.some(v => voiceScore(v) >= 10) ? '★ marks the most natural voices on this device.' : 'This device only has basic voices. Natural ones can be added in the phone\'s settings: on iPhone, Accessibility, Spoken Content, Voices, English, then download an Enhanced or Premium voice.';
    };
    fill(); if (canSpeak() && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', fill);
    sel.onchange = () => { const v = englishVoices()[+sel.value]; if (v) { setPref(NAME_KEY, v.name); chosen = null; pickVoice(); } };
    rate.oninput = () => setPref(RATE_KEY, rate.value);
    box.querySelector('.tx-vhear').onclick = () => { if (canSpeak()) speakNow('Three times ex makes three ex. Now add the powers: five plus two is seven.', null, null, null); };
    return box;
  }
  // How a caption is read aloud: symbols become words.
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function toSpeech(t) {
    return t.replace(/([a-z])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (m, l, p) => `${l} to the power ${p.split('').map(c => SUPS.indexOf(c)).join('')}`)
      .replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/ = /g, ' equals ').replace(/−\s?/g, ' minus ').replace(/\+\s?/g, ' plus ')
      .replace(/(\d)x\b/g, '$1 ex').replace(/\bx\b/g, 'ex').replace(/\bex's\b/g, "ex's").replace(/\s+/g, ' ').trim();
  }

  /* ---------- tweens, which stop at once when the scene is reset ---------- */
  function clock() {
    let gen = 0;
    return {
      stop() { gen++; },
      get gen() { return gen; },
      // Runs fn(eased t) every frame for ms. Resolves early, without another frame, if the scene was reset meanwhile.
      tween(ms, fn, ease = E.inOut) {
        const g = gen;
        return new Promise(res => {
          if (reduce() || ms <= 0) { fn(1); return res(); }
          const t0 = now();
          const tick = () => { if (g !== gen) return res(); const p = Math.min(1, (now() - t0) / ms); fn(ease(p)); if (p < 1) raf(tick); else res(); };
          raf(tick);
        });
      },
      wait(ms) { const g = gen; return new Promise(res => setTimeout(res, reduce() ? Math.min(ms, 200) : ms)).then(() => g === gen); }
    };
  }

  /* ---------- tokens: one piece of maths text (with an optional power) placed by its baseline-left corner ---------- */
  // Widths are measured when the browser can; otherwise they are estimated from the characters, a little generously.
  const EST = { '(': .46, ')': .46, '+': .84, '−': .84, '×': .84, '=': .84, '÷': .84, ' ': .35 };
  const est = (t, size) => [...t].reduce((w, c) => w + (EST[c] || (/[0-9]/.test(c) ? .7 : .68)) * size, 0);
  const measure = (el, t, size) => { try { const w = el.getComputedTextLength(); if (w > 0) return w; } catch (e) { /* not drawn yet */ } return est(t, size); };
  function tok(layer, spec, size) {
    if (typeof spec === 'string') spec = { t: spec };
    const g = s('g', { class: 'tk ' + (spec.cls || '') + (/^[+−×=÷()]$/.test(spec.t) ? ' op' : '') });
    const tx = s('text', { x: 0, y: 0, 'font-size': size }); tx.textContent = spec.t; g.appendChild(tx);
    layer.appendChild(g);
    let w = measure(tx, spec.t, size);
    if (spec.sup) { const sp = s('text', { x: w + size * 0.04, y: -size * 0.42, 'font-size': size * 0.58, class: 'sup' }); sp.textContent = spec.sup; g.appendChild(sp); w += size * 0.06 + measure(sp, spec.sup, size * 0.58); }
    const T = { g, w, size, x: 0, y: 0, k: 1, o: 1, spec,
      put(x, y, k = T.k, o = T.o) { T.x = x; T.y = y; T.k = k; T.o = o; g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})`); g.setAttribute('opacity', clamp01(o).toFixed(3)); g.setAttribute('data-w', (w * k).toFixed(2)); return T; },
      cx() { return T.x + T.w * T.k / 2; }
    };
    return T.put(0, 0, 1, 0);
  }
  // Lays a row out on one line, centred on cx, at scale `zoom`; if it is wider than maxW the whole row is scaled down to fit.
  function row(toks, cx, y, maxW = W - 24, zoom = 1, gapEm = 0.28) {
    const gaps = toks.map((t, i) => i ? Math.max(toks[i - 1].size, t.size) * gapEm : 0);
    const total = toks.reduce((a, t, i) => a + t.w + gaps[i], 0) * zoom, k = Math.min(1, maxW / total) * zoom;
    let x = cx - total * (k / zoom) / 2;
    return toks.map((t, i) => { x += gaps[i] * k; const p = { x, y, k }; x += t.w * k; return p; });
  }
  // Moves tokens from where they are to their places (and opacities), all together.
  const glide = (C, toks, places, ms = 700, opac) => { const from = toks.map(t => ({ x: t.x, y: t.y, k: t.k, o: t.o })); return C.tween(ms, e => toks.forEach((t, i) => { const a = from[i], b = places[i]; t.put(lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.k, b.k, e), lerp(a.o, opac ? opac[i] : 1, e)); })); };
  const fade = (C, toks, to, ms = 450) => { const from = toks.map(t => t.o); return C.tween(ms, e => toks.forEach((t, i) => t.put(t.x, t.y, t.k, lerp(from[i], to, e)))); };
  // A row that writes itself in, one piece after another, each rising slightly into place.
  function writeIn(C, toks, places, gapMs = 120) {
    const total = gapMs * (toks.length - 1) + 380;
    toks.forEach((t, i) => t.put(places[i].x, places[i].y + 10, places[i].k, 0));
    return C.tween(total, e => { const el = e * total; toks.forEach((t, i) => { const q = E.out(clamp01((el - i * gapMs) / 380)); t.put(places[i].x, places[i].y + 10 * (1 - q), places[i].k, q); }); }, E.lin);
  }
  const bez = (p0, c, p1, t) => ({ x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x, y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y });
  const layer = (svg, cls) => { const g = s('g', { class: cls || '' }); svg.appendChild(g); return g; };

  /* ---------- the player: drawing, word-by-word caption, Play, Step, Again, Voice ---------- */
  function player(host, title, H) {
    const card = h('div', 'tx-card');
    card.appendChild(h('h3', 'tx-title', title));
    const top = h('div', 'tx-top'); card.appendChild(top);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tx-svg', role: 'img', 'aria-label': title });
    const stage = h('div', 'tx-stage'); stage.appendChild(svg); card.appendChild(stage);
    const say = h('p', 'tx-say'); say.setAttribute('aria-live', 'polite'); card.appendChild(say);
    const bar = h('div', 'tx-bar');
    const bPlay = h('button', 'btn primary small', 'Play'), bStep = h('button', 'btn small', 'Step'), bAgain = h('button', 'btn small', 'Again');
    const bVoice = h('button', 'btn small tx-voice');
    for (const b of [bPlay, bStep, bAgain, bVoice]) { b.type = 'button'; bar.appendChild(b); }
    const dots = h('span', 'tx-dots'); bar.appendChild(dots);
    card.appendChild(bar); host.appendChild(card);
    if (!canSpeak()) bVoice.hidden = true;
    const paintVoice = () => { const on = voiceOn(); for (const b of document.querySelectorAll('.tx-voice')) { b.textContent = on ? 'Voice on' : 'Voice off'; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); } };
    paintVoice();
    const C = clock();
    const P = { card, svg, top, C, steps: [], intro: '', reset: () => {} };
    let i = 0, busy = false;
    const paint = () => {
      dots.innerHTML = P.steps.map((_, j) => `<i class="${j < i ? 'on' : ''}"></i>`).join('');
      bStep.disabled = busy || i >= P.steps.length; bPlay.disabled = busy || i >= P.steps.length;
      bPlay.textContent = i === 0 ? 'Play' : i >= P.steps.length ? 'Done' : 'Carry on';
      card.dataset.busy = busy ? '1' : '';
    };
    // The caption: words fade in one by one, in time with the voice when it is on.
    function caption(text, speakText) {
      const g = C.gen, words = text.split(' ');
      say.innerHTML = words.map(w => `<span class="w">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
      const spans = [...say.querySelectorAll('.w')], starts = []; let c = 0; for (const w of words) { starts.push(c / text.length); c += w.length + 1; }
      const showTo = f => spans.forEach((sp, j) => { if (starts[j] <= f + 1e-9) sp.classList.add('on'); });
      const spoken = speakText || toSpeech(text), voice = voiceOn() && canSpeak();
      let heard = -1, started = false;
      const speech = new Promise(res => {
        if (!voice) return res();
        try {
          let done = false; const fin = () => { if (!done) { done = true; res(); } };
          speakNow(spoken, () => { started = true; }, ev => { started = true; if (ev.charIndex != null) heard = Math.max(heard, (ev.charIndex + 1) / spoken.length); }, fin);
          setTimeout(fin, spoken.length * 110 / voiceRate() + 3000);   // never wait for ever if the browser goes quiet
        } catch (e) { res(); }
      }).then(() => { heard = 1; });
      const per = voice ? spoken.length * 62 / voiceRate() : Math.max(900, words.length * 240);   // about how long the words take
      let t0 = now();
      const reveal = new Promise(res => {
        const tick = () => {
          if (g !== C.gen) return res();
          if (voice && !started && heard < 1 && now() - t0 < 1500) { t0 = now(); return raf(tick); }   // wait for the voice to begin
          const timed = (now() - t0) / per, f = heard >= 0 ? Math.max(heard, Math.min(timed, heard + 0.15)) : timed;
          showTo(f);
          if (f >= 1 || reduce()) { showTo(1); return res(); }
          raf(tick);
        };
        tick();
      });
      return Promise.all([speech, reveal]);
    }
    async function one() {
      const st = P.steps[i], g = C.gen; i++; paint();
      await Promise.all([caption(st.say, st.speak), st.run()]);
      return g === C.gen;
    }
    async function play() {
      if (busy) return; busy = true; const g = C.gen; paint();
      while (i < P.steps.length && g === C.gen) { if (!(await one())) return; if (i < P.steps.length && !(await C.wait(650))) return; }
      if (g === C.gen) { busy = false; paint(); }
    }
    async function step() { if (busy || i >= P.steps.length) return; busy = true; const g = C.gen; paint(); await one(); if (g === C.gen) { busy = false; paint(); } }
    function again() {
      C.stop(); if (canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
      busy = false; i = 0; P.reset(); say.innerHTML = P.intro ? `<span class="w on">${P.intro}</span>` : ''; paint();
    }
    bPlay.onclick = play; bStep.onclick = step; bAgain.onclick = again;
    bVoice.onclick = () => { setVoice(!voiceOn()); paintVoice(); if (!voiceOn() && canSpeak()) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
    P.start = again; P.play = play; P.step = step;
    return P;
  }

  /* ---------- 1. a number times a bracket: k(t1 ± t2 ...) ---------- */
  // spec: { k: '3', terms: [{ sign: '', show: 'x', prod: '3x' }, { sign: '+', show: '5', prod: '15' }] }
  function expand(host, spec) {
    const n = spec.terms.length, H = 250, inner = spec.terms.map(t => (t.sign ? ' ' + t.sign + ' ' : '') + t.show).join('');
    const P = player(host, `Expand ${spec.k}(${inner})`, H), C = P.C;
    const arrows = layer(P.svg, 'tx-arrows'), L = layer(P.svg);
    const col = j => 'c' + (j % 2 + 1), it = t => (/[a-z]/.test(t) ? ' it' : '');
    // Row 1: the question, k(t1 + t2).
    const kT = tok(L, { t: spec.k, cls: 'k' }, 40), q = [kT, tok(L, '(', 40)], terms = [];
    spec.terms.forEach((t, j) => { if (t.sign) q.push(tok(L, t.sign, 40)); const e = tok(L, { t: t.show, cls: col(j) + it(t.show) }, 40); q.push(e); terms.push(e); });
    q.push(tok(L, ')', 40));
    const qPlaces = row(q, W / 2, 104);
    // Row 2: one small sum for each term, k × t = product, in its own column.
    const colW = W / n, lines = spec.terms.map((t, j) => {
      const neg = t.sign === '−', a = [tok(L, spec.k, 22), tok(L, '×', 22), tok(L, { t: neg ? `(−${t.show})` : t.show, cls: col(j) + it(t.show) }, 22), tok(L, '=', 22), tok(L, { t: (neg ? '−' : '') + t.prod, cls: col(j) + ' b' }, 22)];
      return { a, places: row(a, colW * (j + 0.5), 168, colW - 14) };
    });
    // Row 3: the answer, gathered from the products.
    const res = [], resFrom = [];
    spec.terms.forEach((t, j) => {
      if (j) { res.push(tok(L, t.sign || '+', 34)); resFrom.push(null); }
      res.push(tok(L, { t: (j === 0 && t.sign === '−' ? '−' : '') + t.prod, cls: col(j) + ' b' }, 34)); resFrom.push(lines[j].a[4]);
    });
    const resPlaces = row(res, W / 2, 228);
    const ghost = tok(L, { t: spec.k, cls: 'k' }, 40);
    P.reset = () => {
      arrows.innerHTML = '';
      q.forEach((t, i) => { t.put(qPlaces[i].x, qPlaces[i].y, qPlaces[i].k, 1); t.g.classList.remove('lit'); });
      lines.forEach(l => l.a.forEach(t => t.put(0, 0, 1, 0))); res.forEach(t => t.put(0, 0, 1, 0)); ghost.put(0, 0, 1, 0);
    };
    P.intro = `Everything inside the bracket gets multiplied by ${spec.k}.`;
    const topOf = t => ({ x: t.cx(), y: t.y - t.size * t.k * 0.78 });
    spec.terms.forEach((t, j) => P.steps.push({
      say: `${spec.k} × ${t.sign === '−' ? '(−' + t.show + ')' : t.show} = ${t.sign === '−' ? '−' : ''}${t.prod}`,
      speak: `${spec.k} times ${t.sign === '−' ? 'minus ' : ''}${toSpeech(t.show)} makes ${t.sign === '−' ? 'minus ' : ''}${toSpeech(t.prod)}.`,
      run: async () => {
        kT.g.classList.add('lit'); terms[j].g.classList.add('lit');
        // The number travels over to the term, drawing its arrow behind it.
        const a = topOf(kT), b = topOf(terms[j]), lift = 30 + 12 * j, c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift * 2 };
        const path = s('path', { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, class: 'tx-line ' + col(j) }); arrows.appendChild(path);
        let len = 0; try { len = path.getTotalLength(); } catch (e) { /* estimate below */ } if (!len) len = Math.hypot(b.x - a.x, b.y - a.y) * 1.4 + lift;
        path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
        const head = s('path', { d: '', class: 'tx-head ' + col(j) }); arrows.appendChild(head);
        await C.tween(1100, e => {
          path.style.strokeDashoffset = (len * (1 - e)).toFixed(1);
          const p = bez(a, c, b, e); ghost.put(p.x - kT.w * 0.35, p.y + 4, 0.7, e < 0.85 ? Math.min(1, e * 4) * 0.9 : (1 - e) * 6);
        });
        const ang = Math.atan2(b.y - c.y, b.x - c.x), HL = 9;
        head.setAttribute('d', `M${b.x} ${b.y} L${b.x - HL * Math.cos(ang - 0.5)} ${b.y - HL * Math.sin(ang - 0.5)} M${b.x} ${b.y} L${b.x - HL * Math.cos(ang + 0.5)} ${b.y - HL * Math.sin(ang + 0.5)}`);
        await writeIn(C, lines[j].a, lines[j].places, 140);
      }
    }));
    const ans = res.map(t => t.spec.t).join(' ');
    P.steps.push({ say: `So ${spec.k}(${inner}) = ${ans}`, speak: `Put the parts together. The answer is ${toSpeech(ans)}.`, run: async () => {
      // Each product travels down into the answer; the signs between them appear as they land.
      res.forEach((t, i) => { const f = resFrom[i]; if (f) t.put(f.x, f.y, f.k * 22 / 34, 1); else t.put(resPlaces[i].x, resPlaces[i].y, resPlaces[i].k, 0); });
      await glide(C, res.filter((_, i) => resFrom[i]), resPlaces.filter((_, i) => resFrom[i]), 900);
      await fade(C, res.filter((_, i) => !resFrom[i]), 1, 350);
    } });
    P.start(); return P;
  }

  /* ---------- 2. multiplying powers: x^m × x^n ---------- */
  function powers(host, spec) {
    const { base: x, m, n } = spec, SUP = d => String(d).split('').map(c => SUPS[c]).join(''), H = 262;
    const P = player(host, `Work out ${x}${SUP(m)} × ${x}${SUP(n)}`, H), C = P.C;
    const L = layer(P.svg);
    const A = tok(L, { t: x, sup: String(m), cls: 'c1 it' }, 40), X = tok(L, '×', 40), B = tok(L, { t: x, sup: String(n), cls: 'c2 it' }, 40);
    const topRow = [A, X, B], topPlaces = row(topRow, W / 2, 74);
    // The letters: one tile for each, with a small × between tiles (a bigger one between the two groups at first).
    const tiles = [], smalls = [];
    for (let i = 0; i < m + n; i++) {
      const g = s('g', { class: 'tile ' + (i < m ? 'c1' : 'c2') }); g.append(s('rect', { x: -15, y: -19, width: 30, height: 34, rx: 8 }));
      const t = s('text', { x: 0, y: 6, 'text-anchor': 'middle', 'font-size': 22, class: 'it' }); t.textContent = x; g.appendChild(t);
      const num = s('text', { x: 0, y: 36, 'text-anchor': 'middle', 'font-size': 13, class: 'num' }); g.appendChild(num);
      L.appendChild(g); tiles.push({ g, num, x: 0, y: 0, k: 1 });
      if (i < m + n - 1) smalls.push(tok(L, '×', i === m - 1 ? 26 : 13));
    }
    const setTile = (T, x0, y0, k, o) => { Object.assign(T, { x: x0, y: y0, k }); T.g.setAttribute('transform', `translate(${x0.toFixed(2)} ${y0.toFixed(2)}) scale(${k.toFixed(4)})`); T.g.setAttribute('opacity', clamp01(o).toFixed(3)); T.g.setAttribute('data-w', (30 * k).toFixed(2)); };
    // Places for the tiles: two groups at first, then closed up into one.
    function tilePlaces(split) {
      const gapIn = 16, gapMid = split ? 44 : gapIn, total = (m + n) * 30 + (m + n - 2) * gapIn + gapMid, k = Math.min(1, (W - 24) / total);
      let cx = W / 2 - total * k / 2; const ps = [], mids = [];
      for (let i = 0; i < m + n; i++) { ps.push({ x: cx + 15 * k, y: 156, k }); cx += 30 * k; if (i < m + n - 1) { const g = (i === m - 1 ? gapMid : gapIn) * k; mids.push(cx + g / 2); cx += g; } }
      return { ps, mids, k };
    }
    const smallAt = (sm, midX, y, k, o) => sm.put(midX - sm.w * k / 2, y, k, o);
    const R = [tok(L, { t: x, sup: `${m}+${n}`, cls: 'it' }, 34), tok(L, '=', 34), tok(L, { t: x, sup: String(m + n), cls: 'it b' }, 34)], rPlaces = row(R, W / 2, 242);
    P.reset = () => {
      topRow.forEach((t, i) => { t.put(topPlaces[i].x, topPlaces[i].y, topPlaces[i].k, 1); t.g.classList.remove('lit'); });
      tiles.forEach(T => { setTile(T, W / 2, 156, 0.3, 0); T.num.textContent = ''; }); smalls.forEach(t => t.put(0, 0, 1, 0)); R.forEach(t => t.put(0, 0, 1, 0));
    };
    P.intro = 'A power tells you how many of the letter are multiplied together.';
    const openUp = async (from, to, src) => {
      src.g.classList.add('lit');
      const { ps, mids, k } = tilePlaces(true), sx = src.cx(), sy = src.y - 14, g0 = C.gen, dur = 650, stag = 110, total = dur + stag * (to - from - 1);
      await C.tween(total, e => {
        const el = e * total;
        for (let i = from; i < to; i++) { const p = E.out(clamp01((el - (i - from) * stag) / dur)); setTile(tiles[i], lerp(sx, ps[i].x, p), lerp(sy, ps[i].y, p), lerp(0.35, k, p), p); }
      }, E.lin);
      if (g0 !== C.gen) return;
      const idx = []; for (let i = from; i < to - 1; i++) idx.push(i);
      await C.tween(300, e => idx.forEach(i => smallAt(smalls[i], mids[i], 162, k, e)));
    };
    P.steps.push({ say: `${x}${SUP(m)} means ${m} ${x}'s multiplied together.`, run: () => openUp(0, m, A) });
    P.steps.push({ say: `${x}${SUP(n)} means ${n} ${x}'s multiplied together.`, run: async () => {
      const { mids, k } = tilePlaces(true); await C.tween(300, e => smallAt(smalls[m - 1], mids[m - 1], 165, k, e)); await openUp(m, m + n, B);
    } });
    P.steps.push({ say: `Put them side by side and count every ${x}.`, run: async () => {
      // The gap closes, the big × shrinks to match the others, then each letter is counted.
      const a = tilePlaces(true), b = tilePlaces(false), big = smalls[m - 1], bigK = big.k;
      await C.tween(700, e => {
        tiles.forEach((T, i) => setTile(T, lerp(a.ps[i].x, b.ps[i].x, e), 156, b.k, 1));
        smalls.forEach((sm, i) => i === m - 1 ? smallAt(sm, lerp(a.mids[i], b.mids[i], e), lerp(165, 162, e), lerp(bigK, 0.5 * b.k, e), 1) : smallAt(sm, lerp(a.mids[i], b.mids[i], e), 162, b.k, 1));
      });
      for (let i = 0; i < tiles.length; i++) {
        const T = tiles[i]; T.num.textContent = String(i + 1);
        await C.tween(240, e => setTile(T, T.x, T.y, b.k * (1 + 0.16 * Math.sin(Math.PI * e)), 1), E.lin);
      }
    } });
    P.steps.push({ say: `That is ${m + n} ${x}'s, so add the powers: ${m} + ${n} = ${m + n}. So ${x}${SUP(m)} × ${x}${SUP(n)} = ${x}${SUP(m + n)}`, run: () => writeIn(C, R, rPlaces, 160) });
    P.start(); return P;
  }

  /* ---------- 3. the balance: x + a = b ---------- */
  function balance(host, spec) {
    const { a, b } = spec, xv = b - a;
    const P = player(host, `Solve x + ${a} = ${b}`, 300), C = P.C, svg = P.svg;
    const view = h('div', 'tx-views', '<button type="button" class="btn small on" data-v="bal">Balance</button><button type="button" class="btn small" data-v="sign">Change side, change sign</button>');
    P.top.appendChild(view);
    // The scale: the beam turns about the pivot; each pan sits on a short post at a beam end and stays upright,
    // so nothing crosses the things on the pans.
    const PX = 180, PY = 128, ARM = 115, POST = 14, scale = layer(svg, 'tx-scale');
    scale.append(s('polygon', { points: `${PX},${PY} ${PX - 24},${PY + 92} ${PX + 24},${PY + 92}`, class: 'tx-stand' }), s('line', { x1: PX - 70, y1: PY + 93, x2: PX + 70, y2: PY + 93, class: 'tx-floor' }));
    const beam = s('rect', { x: PX - ARM - 6, y: PY - 4, width: 2 * ARM + 12, height: 8, rx: 4, class: 'tx-beamrect' }); scale.appendChild(beam);
    const pan = side => { const g = s('g', { class: 'tx-pan' }), cx = PX + side * ARM; g.append(s('line', { x1: cx, y1: PY, x2: cx, y2: PY - POST, class: 'tx-string' }), s('rect', { x: cx - 60, y: PY - POST - 7, width: 120, height: 7, rx: 3.5, class: 'tx-dish' })); scale.insertBefore(g, beam); return { g, cx, base: PY - POST - 8 }; };
    const Lp = pan(-1), Rp = pan(1);
    scale.appendChild(s('circle', { cx: PX, cy: PY, r: 6, class: 'tx-pivot' }));
    const unit = (p, ux, uy, take) => { const g = s('g', { class: 'tx-unit' + (take ? ' take' : '') }); g.append(s('rect', { x: ux - 8, y: uy - 16, width: 16, height: 16, rx: 3 })); const t = s('text', { x: ux, y: uy - 4.5, 'text-anchor': 'middle' }); t.textContent = '1'; g.appendChild(t); p.g.appendChild(g); return { g, take }; };
    const xBox = s('g', { class: 'tx-xbox' }); xBox.append(s('rect', { x: Lp.cx - 55, y: Lp.base - 32, width: 32, height: 32, rx: 5 })); const xt = s('text', { x: Lp.cx - 39, y: Lp.base - 10, 'text-anchor': 'middle' }); xt.textContent = 'x'; xBox.appendChild(xt); Lp.g.appendChild(xBox);
    const leftOnes = [], rightOnes = [];
    for (let i = 0; i < a; i++) leftOnes.push(unit(Lp, Lp.cx - 6 + (i % 3) * 19, Lp.base - Math.floor(i / 3) * 19, true));
    for (let i = 0; i < b; i++) rightOnes.push(unit(Rp, Rp.cx - 38 + (i % 5) * 19, Rp.base - Math.floor(i / 5) * 19, i >= b - a));
    const rightTake = rightOnes.filter(u => u.take);
    let ang = 0;
    function tilt(deg) {
      ang = deg; const r = deg * Math.PI / 180, dy = ARM * Math.sin(r), dx = ARM * (1 - Math.cos(r));
      beam.setAttribute('transform', `rotate(${deg.toFixed(3)} ${PX} ${PY})`);
      Lp.g.setAttribute('transform', `translate(${dx.toFixed(2)} ${(-dy).toFixed(2)})`); Rp.g.setAttribute('transform', `translate(${(-dx).toFixed(2)} ${dy.toFixed(2)})`);
    }
    // A swing that settles: it overshoots a little and comes to rest, like a real balance.
    const swing = to => { const from = ang; return C.tween(1500, e => tilt(to + (from - to) * Math.exp(-4.5 * e) * Math.cos(8.5 * e) * (1 - e)), E.lin).then(() => tilt(to)); };
    const setUnit = (u, lift, o) => { u.g.setAttribute('transform', `translate(0 ${(-lift).toFixed(2)})`); u.g.setAttribute('opacity', o.toFixed(3)); };
    const liftOff = list => { const dur = 600, stag = 90, total = dur + stag * (list.length - 1); return C.tween(total, e => { const el = e * total; list.forEach((u, i) => { const p = E.inOut(clamp01((el - i * stag) / dur)); setUnit(u, 46 * p, 1 - p); }); }, E.lin); };
    // The equation, laid out again (smoothly) whenever pieces join or leave it.
    const EQ = layer(svg), mk = (t, cls) => tok(EQ, { t, cls }, 30);
    const e = { x: mk('x', 'c1 it'), p: mk('+', 'c2'), a: mk(String(a), 'c2'), m1: mk('−', 'c2'), a1: mk(String(a), 'c2'), eq: mk('='), b: mk(String(b)), m2: mk('−', 'c2'), a2: mk(String(a), 'c2'), ans: mk(String(xv), 'b'), sm: mk('−', 'c2') };
    let eqY = 270, zoom = 1;
    const placeRow = list => row(list, W / 2, eqY, W - 24, zoom);
    // Glides `list` into one row; pieces in `leaving` fade out where they are (or into `into`, if given).
    const arrange = (list, ms = 650, leaving = [], into = null) => {
      const ps = placeRow(list);
      list.forEach((t, i) => { if (t.o < 0.01) t.put(ps[i].x, ps[i].y + 12, ps[i].k, 0); });
      const dest = into ? ps[list.indexOf(into)] : null;
      return glide(C, [...list, ...leaving], [...ps, ...leaving.map(t => dest ? { x: dest.x, y: dest.y, k: t.k * 0.6 } : { x: t.x, y: t.y, k: t.k })], ms, [...list.map(() => 1), ...leaving.map(() => 0)]);
    };
    const putRow = list => { Object.values(e).forEach(t => t.put(0, 0, 1, 0)); placeRow(list).forEach((p, i) => list[i].put(p.x, p.y, p.k, 1)); };
    const pulse = (toks, ms = 600) => { const base = toks.map(t => ({ y: t.y })); return C.tween(ms, k => toks.forEach((t, i) => t.put(t.x, base[i].y - 6 * Math.sin(Math.PI * k), t.k, 1)), E.lin); };
    let mode = 'bal';
    const balSteps = [
      { say: `On the left: x and ${a} ones. On the right: ${b} ones. The scale is level, so both sides weigh the same.`, run: () => pulse([e.eq]) },
      { say: `To get x on its own, take ${a} ones off the left. Now the left is lighter, so the scale tips.`, run: async () => { await Promise.all([liftOff(leftOnes), arrange([e.x, e.p, e.a, e.m1, e.a1, e.eq, e.b])]); await swing(11); } },
      { say: `Take ${a} ones off the right as well, and it balances again. Whatever you do to one side, do to the other.`, run: async () => { await Promise.all([liftOff(rightTake), arrange([e.x, e.p, e.a, e.m1, e.a1, e.eq, e.b, e.m2, e.a2])]); await swing(0); } },
      { say: `x weighs the same as ${xv} ones, so x = ${xv}`, run: () => arrange([e.x, e.eq, e.ans], 800, [e.p, e.a, e.m1, e.a1, e.b, e.m2, e.a2], e.ans) }
    ];
    const signSteps = [
      { say: `Start with x + ${a} = ${b}. The + ${a} is stopping x from being on its own.`, run: () => pulse([e.p, e.a]) },
      { say: `Move + ${a} over the equals sign. When it changes side, it changes sign, so + ${a} becomes − ${a}.`, run: async () => {
        // + a travels in an arc over the = sign; on the way the + turns into −, and the rest of the row makes room.
        const list = [e.x, e.eq, e.b, e.sm, e.a], to = placeRow(list), fp = { x: e.p.x, y: e.p.y, k: e.p.k }, fa = { x: e.a.x, y: e.a.y }, others = [e.x, e.eq, e.b], oFrom = others.map(t => t.x);
        await C.tween(1400, k => {
          const lift = 64 * Math.sin(Math.PI * k), sw = clamp01((k - 0.35) / 0.3);
          e.p.put(lerp(fp.x, to[3].x, k), lerp(fp.y, to[3].y, k) - lift, lerp(fp.k, to[3].k, k), 1 - sw);
          e.sm.put(lerp(fp.x, to[3].x, k), lerp(fp.y, to[3].y, k) - lift, lerp(fp.k, to[3].k, k), sw);
          e.a.put(lerp(fa.x, to[4].x, k), lerp(fa.y, to[4].y, k) - lift, to[4].k, 1);
          others.forEach((t, i) => t.put(lerp(oFrom[i], to[i].x, k), to[i].y, to[i].k, 1));
        });
      } },
      { say: `Work out ${b} − ${a} = ${xv}, so x = ${xv}. It is the same as taking ${a} from both sides, written faster.`, run: () => arrange([e.x, e.eq, e.ans], 800, [e.b, e.sm, e.a], e.ans) }
    ];
    P.reset = () => {
      const sign = mode === 'sign';
      scale.setAttribute('display', sign ? 'none' : 'inline'); svg.setAttribute('viewBox', `0 0 ${W} ${sign ? 170 : 300}`);
      eqY = sign ? 112 : 270; zoom = sign ? 1.3 : 1;
      [...leftOnes, ...rightOnes].forEach(u => setUnit(u, 0, 1)); tilt(0);
      putRow([e.x, e.p, e.a, e.eq, e.b]);
      P.steps.length = 0; P.steps.push(...(sign ? signSteps : balSteps));
      P.intro = sign ? 'A quicker way to write the same thing.' : 'An equation is like a balance: both sides weigh the same.';
    };
    view.onclick = ev => { const btn = ev.target.closest('button[data-v]'); if (!btn) return; mode = btn.dataset.v; for (const v of view.children) v.classList.toggle('on', v === btn); P.start(); };
    P.start(); return P;
  }

  root.TX = { expand, powers, balance, toSpeech, row, voicePicker, voiceScore };
})(window);
