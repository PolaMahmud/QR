/* Maths Hub app: welcome, placement quiz, results, module list and settings. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DRAFT = 'mathsHub.placementDraft.v1';
  const DRAFT_MAX_AGE = 3 * 24 * 3600 * 1000;
  const NUMERACY_COUNT = 16;
  const PL = ITEMS.PLACE_LEVELS;               // S7, S8, S9, C, E
  const PLACE_STRANDS = ['number', 'algebra', 'geometry', 'stats'];
  const STRAND_NAME = Object.fromEntries(MH.STRANDS.map(s => [s.id, s.name]));
  const GOAL_NAME = { checkpoint: 'Cambridge Checkpoint', core: 'IGCSE Core', extended: 'IGCSE Extended', unsure: 'Not sure yet' };
  const TEST_PAGE = true;   // on the test page a backup never writes the trainer's own record
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  let p = MH.loadProfile();
  let q = null;            // the running quiz, kept in DRAFT so it can be carried on later
  let shownAt = 0;

  if (!MH.storageOK) $('storageWarn').classList.remove('hidden');

  /* ---------- screens ---------- */
  const SCREENS = ['welcome', 'quiz', 'result', 'home', 'settings'];
  function show(id) {
    for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
    const tabbed = id === 'home' || id === 'settings';
    $('tabs').classList.toggle('hidden', !tabbed);
    for (const b of $('tabs').querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.tab === id));
    if (id === 'home') renderHome();
    if (id === 'settings') renderSettings();
    window.scrollTo(0, 0);
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) show(b.dataset.tab); });

  function setPressed(box, goal) { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.goal === goal)); }

  /* ---------- welcome ---------- */
  $('nameIn').value = p.name || '';
  setPressed($('goalChoice'), p.goal);
  $('goalChoice').addEventListener('click', e => { const b = e.target.closest('button[data-goal]'); if (!b) return; p.goal = b.dataset.goal; setPressed($('goalChoice'), p.goal); });
  function keepWelcome() { p.name = $('nameIn').value.trim().slice(0, 30); MH.saveProfile(p); }
  $('startPlacement').addEventListener('click', () => { keepWelcome(); startQuiz(); });
  $('skipPlacement').addEventListener('click', () => { keepWelcome(); show('home'); });

  /* ---------- placement quiz ---------- */
  function readDraft() {
    const d = MH.read(DRAFT).value;
    if (!d || typeof d !== 'object' || !d.stage || Date.now() - (d.started || 0) > DRAFT_MAX_AGE) return null;
    return d;
  }
  function saveDraft() { if (q) MH.write(DRAFT, q); }
  function dropDraft() { try { localStorage.removeItem(DRAFT); } catch (e) {} }

  function startQuiz() {
    q = {
      started: Date.now(), stage: 'tap', i: 0,
      tap: { nums: ITEMS.tapNumbers(), ms: [] },
      num: { qs: ITEMS.numeracySet(NUMERACY_COUNT), ans: [] },
      strands: Object.fromEntries(PLACE_STRANDS.map(s => [s, { lo: -1, hi: PL.length, idx: PL.indexOf('S9'), confirm: false, done: false, log: [] }])),
      si: 0, cur: null
    };
    nextQuestion();
    saveDraft();
    show('quiz');
    renderQuestion();
  }
  function resumeQuiz() { q = readDraft(); if (!q) return startQuiz(); show('quiz'); renderQuestion(); }

  // Rough total for the progress bar: 3 + 16 + about 4 per strand.
  function progressInfo() {
    const base = q.tap.nums.length + NUMERACY_COUNT;
    const asked = q.tap.ms.length + q.num.ans.length + PLACE_STRANDS.reduce((a, s) => a + q.strands[s].log.length, 0);
    const left = PLACE_STRANDS.reduce((a, s) => a + (q.strands[s].done ? 0 : Math.max(1, 4 - q.strands[s].log.length)), 0);
    const total = Math.max(asked + left, base + 4 * PLACE_STRANDS.length);
    return { asked, total };
  }

  function nextQuestion() {
    if (q.stage === 'tap') {
      if (q.tap.ms.length < q.tap.nums.length) { const n = q.tap.nums[q.tap.ms.length]; q.cur = { kind: 'tap', html: String(n), answer: n, dp: 0 }; return; }
      q.stage = 'num';
    }
    if (q.stage === 'num') {
      if (q.num.ans.length < q.num.qs.length) { q.cur = Object.assign({ kind: 'num' }, q.num.qs[q.num.ans.length]); return; }
      q.stage = 'strand';
    }
    while (q.si < PLACE_STRANDS.length && q.strands[PLACE_STRANDS[q.si]].done) q.si++;
    if (q.si >= PLACE_STRANDS.length) { q.stage = 'end'; q.cur = null; return; }
    const s = PLACE_STRANDS[q.si], st = q.strands[s];
    q.cur = Object.assign({ kind: 'strand', strand: s, level: PL[st.idx] }, ITEMS.PLACE[s][PL[st.idx]]());
  }

  // Binary search over S7..E: lo is the highest level passed, hi the lowest failed.
  function stepStrand(st, ok) {
    const L = st.idx;
    st.log.push({ level: PL[L], ok });
    if (st.confirm) {
      if (!ok) { st.hi = L; st.lo = L - 1; }
      st.done = true; return;
    }
    if (ok) st.lo = Math.max(st.lo, L); else st.hi = Math.min(st.hi, L);
    if (st.hi - st.lo > 1) { st.idx = Math.floor((st.lo + st.hi) / 2); return; }
    // One more question at the highest level passed, so a lucky guess does not decide it.
    if (st.lo >= 0) { st.idx = st.lo; st.confirm = true; return; }
    st.done = true;
  }

  function renderQuestion() {
    const c = q.cur;
    if (!c) return finishQuiz();
    const { asked, total } = progressInfo();
    $('qBar').style.width = Math.min(100, Math.round(asked / total * 100)) + '%';
    $('qCount').textContent = (asked + 1) + ' of about ' + total;
    const part = c.kind === 'tap' ? 'Part 1 of 3: Keypad warm-up. Type the number you see.'
      : c.kind === 'num' ? 'Part 2 of 3: Number facts. Answer as quickly as you can.'
      : 'Part 3 of 3: ' + STRAND_NAME[c.strand] + '. Take your time. Tap "Not learned yet" if you have not met this.';
    $('qPart').textContent = part;
    const qt = $('qText');
    qt.className = c.kind === 'strand' ? 'question long' : c.kind === 'tap' ? 'question tapnum' : 'question';
    qt.innerHTML = c.html;            // question text comes only from our own generators
    $('notLearned').classList.toggle('hidden', c.kind !== 'strand');
    const a = $('answer');
    a.value = ''; a.className = '';
    a.readOnly = coarse;
    if (!coarse) a.focus();
    shownAt = performance.now();
  }

  function submit(typed, skipped) {
    if (!q || !q.cur) return;
    const c = q.cur;
    const raw = String(typed == null ? '' : typed).trim();
    if (!skipped && !raw) { $('answer').classList.add('shake'); setTimeout(() => $('answer').classList.remove('shake'), 400); return; }
    const ms = Math.round(performance.now() - shownAt);
    const ok = !skipped && ITEMS.check(c, raw);
    if (c.kind === 'tap') q.tap.ms.push(ok ? ms : null);
    else if (c.kind === 'num') q.num.ans.push({ ok, ms, op: c.op, t: Date.now() });
    else stepStrand(q.strands[c.strand], ok);
    nextQuestion();
    saveDraft();
    renderQuestion();
  }

  $('checkBtn').addEventListener('click', () => submit($('answer').value));
  $('answer').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit($('answer').value); } });
  $('answer').addEventListener('input', () => { const a = $('answer'); a.value = a.value.replace(/[^0-9.\-−]/g, ''); });
  $('notLearned').addEventListener('click', () => submit('', true));
  $('keypad').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const a = $('answer'), k = b.dataset.k;
    if (k === 'ok') return submit(a.value);
    if (k === 'del') { a.value = a.value.slice(0, -1); return; }
    if (k === '−') { a.value = a.value.startsWith('−') ? a.value.slice(1) : '−' + a.value; return; }
    if (k === '.' && a.value.includes('.')) return;
    if (a.value.length < 12) a.value += k;
  });
  $('pauseQuiz').addEventListener('click', () => { saveDraft(); q = null; show('home'); });

  /* ---------- results ---------- */
  // Number-fact speed is judged against the bar of the student's Number start level (Stage 7 at the lowest).
  function workLevel(strands) {
    const L = strands.number || 'S7';
    return L === 'F' ? 'S7' : L;
  }
  function finishQuiz() {
    const taps = q.tap.ms.filter(x => x != null);
    const keypadMs = taps.length ? Math.min(2500, MH.median(taps)) : null;
    const stats = MH.numeracyStats(q.num.ans, keypadMs);
    const strands = {}, passed = {};
    for (const s of PLACE_STRANDS) {
      const st = q.strands[s];
      strands[s] = PL[Math.min(st.hi, PL.length - 1)];
      passed[s] = st.lo >= 0 ? PL[st.lo] : null;
    }
    const wl = workLevel(strands);
    const route = MH.routing(stats, wl);
    if (route.kind === 'accuracy') strands.found = 'F';
    p.placement = { date: Date.now(), strands, passed, topped: PLACE_STRANDS.filter(s => q.strands[s].hi >= PL.length),
      numeracy: { acc: stats.acc, ms: stats.ms, level: MH.levelFromStats(stats), route: route.kind, workLevel: wl } };
    p.numeracy.keypadMs = keypadMs;
    p.numeracy.level = MH.levelFromStats(stats);
    p.numeracy.answers = q.num.ans.slice(-MH.WINDOW);
    p.history.push({ t: Date.now(), kind: 'placement', strands, numeracy: { acc: stats.acc, ms: stats.ms } });
    if (p.history.length > 200) p.history = p.history.slice(-200);
    MH.addReward(p, 'placement', 'Placement quiz done');
    MH.saveProfile(p);
    dropDraft();
    q = null;
    renderResult();
    show('result');
  }

  function pct(x) { return Math.round(x * 100) + '%'; }
  function secs(ms) { return (ms / 1000).toFixed(1).replace(/\.0$/, '') + ' s'; }
  function numeracyNote(pl) {
    const n = pl.numeracy, bar = MH.BARS[n.workLevel], lv = MH.LEVEL_SHORT[n.workLevel];
    const got = 'Number facts: ' + (n.acc == null ? 'no answers' : pct(n.acc) + ' right') + (n.ms != null ? ', ' + secs(n.ms) + ' per answer' : '') + '. ';
    const want = 'The bar for ' + lv + ' is ' + pct(bar.acc) + ' right in ' + secs(bar.ms) + '. ';
    const next = n.route === 'accuracy' ? 'Start with Foundations: get the facts right first, then speed comes. The Times Tables Trainer is ready now.'
      : n.route === 'speed' ? 'The facts are right but slower than the bar. A 5-minute warm-up each day will bring the speed up.'
      : n.route === 'met' ? 'That meets the bar. A short review once a week keeps it there.'
      : 'Not enough answers to judge yet.';
    return { html: esc(got) + esc(want) + '<br>' + esc(next), met: n.route === 'met' };
  }
  function renderResult() {
    const pl = p.placement;
    $('resLead').textContent = (p.name ? p.name + ', h' : 'H') + 'ere is where to start in each part. You can move up as soon as you show you are ready.';
    $('resGrid').innerHTML = PLACE_STRANDS.map(s => {
      const top = pl.topped.includes(s);
      return `<span>${esc(STRAND_NAME[s])}</span><span class="lv">${top ? 'Review at ' : ''}${esc(MH.LEVEL_SHORT[pl.strands[s]])}</span>`;
    }).join('');
    const nn = numeracyNote(pl);
    $('resNumeracy').innerHTML = nn.html;
    $('resNumeracy').classList.toggle('met', nn.met);
  }
  $('toModules').addEventListener('click', () => show('home'));

  /* ---------- home ---------- */
  const LV_INDEX = L => MH.LEVELS.indexOf(L);
  function rangeText(m) { return m.from === m.to ? MH.LEVEL_SHORT[m.from] : MH.LEVEL_SHORT[m.from] + ' to ' + MH.LEVEL_SHORT[m.to]; }
  function renderHome() {
    const d = readDraft(), pl = p.placement;
    const pc = $('placeCard');
    if (d) { $('placeText').innerHTML = '<strong>Placement quiz half done.</strong> Carry on where you stopped.'; $('placeBtn').textContent = 'Carry on'; $('placeBtn').onclick = resumeQuiz; pc.classList.remove('hidden'); }
    else if (!pl) { $('placeText').innerHTML = '<strong>Find your starting points.</strong> The placement quiz takes about 15 minutes.'; $('placeBtn').textContent = 'Start'; $('placeBtn').onclick = startQuiz; pc.classList.remove('hidden'); }
    else { $('placeText').innerHTML = (p.name ? 'Hi <strong>' + esc(p.name) + '</strong>. ' : '') + 'Your starting points are marked below.'; $('placeBtn').textContent = 'See my results'; $('placeBtn').onclick = () => { renderResult(); show('result'); }; pc.classList.remove('hidden'); }

    const out = [];
    for (const s of MH.STRANDS) {
      const mods = ITEMS.CATALOGUE.filter(m => m.strand === s.id);
      const start = pl && pl.strands[s.id];
      let startId = null;
      if (start) { const hit = mods.find(m => LV_INDEX(m.from) <= LV_INDEX(start) && LV_INDEX(start) <= LV_INDEX(m.to)); startId = hit && hit.id; }
      out.push(`<div class="strand"><h3>${esc(s.name)} <span class="m">${start ? 'Your level: ' + esc(MH.LEVEL_SHORT[start]) : mods.length + ' modules'}</span></h3><ul class="mods">`);
      for (const m of mods) {
        const ready = !!m.built;
        const name = ready ? `<a href="${esc(m.href)}">${esc(m.name)}</a>` : esc(m.name);
        const tag = m.id === startId ? ' <span class="start-here">Start here</span>' : '';
        out.push(`<li class="${ready ? 'ready' : ''}" data-mod="${esc(m.id)}"><span>${name}${tag}</span><span class="lv">${ready ? 'Ready' : esc(rangeText(m))}</span></li>`);
      }
      out.push('</ul></div>');
    }
    $('catalogue').innerHTML = out.join('');
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    $('setName').value = p.name || '';
    setPressed($('setGoal'), p.goal);
    $('setPlaceText').textContent = p.placement ? 'Last taken ' + new Date(p.placement.date).toLocaleDateString() + '.' : 'Not taken yet.';
    $('backupMsg').textContent = '';
  }
  $('setName').addEventListener('change', () => { p.name = $('setName').value.trim().slice(0, 30); MH.saveProfile(p); });
  $('setGoal').addEventListener('click', e => { const b = e.target.closest('button[data-goal]'); if (!b) return; p.goal = b.dataset.goal; setPressed($('setGoal'), p.goal); MH.saveProfile(p); });
  $('retakeBtn').addEventListener('click', () => { dropDraft(); startQuiz(); });
  $('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(MH.exportAll(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'maths-hub-backup-' + MH.today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    $('backupMsg').textContent = 'Backup file saved.';
  });
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async () => {
    const f = $('importFile').files[0]; if (!f) return;
    try {
      const written = MH.importAll(JSON.parse(await f.text()), { skipTrainer: TEST_PAGE });
      p = MH.loadProfile();
      $('backupMsg').textContent = 'Backup loaded (' + written.length + ' records).';
      renderSettings();
      $('backupMsg').textContent = 'Backup loaded (' + written.length + ' records).';
    } catch (e) { $('backupMsg').textContent = 'That file is not a Maths Hub or Times Tables Trainer backup.'; }
    $('importFile').value = '';
  });

  /* ---------- start ---------- */
  if (!p.placement && !p.goal && !readDraft()) show('welcome'); else show('home');

  // For tests only.
  window.__MH_APP = { get q() { return q; }, get p() { return p; }, submit, stepStrand, show };
})();
