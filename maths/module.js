/* Shared page for every content module: module.html?m=<id>. Practise at my level, or one skill at a time. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATE_NAME = ['New', 'Learning', 'Secure', 'Mastered'];
  const ROUND = 10, PRACTICE = 10;
  const ADVANCE_MS = window.__MH_FAST ? 0 : 700;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  const MOD = new URLSearchParams(location.search).get('m') || '';
  const META = ITEMS.CATALOGUE.find(m => m.id === MOD);
  const SKILLS = (META && ITEMS.MODULES[MOD]) || [];
  if (!META || !SKILLS.length) {
    $('missing').classList.remove('hidden'); $('mainCard').classList.add('hidden'); $('skillCard').classList.add('hidden');
    window.__MH_MODULE = { missing: true };
    return;
  }
  document.title = META.name + ' (test page)';
  $('modTitle').textContent = META.name;

  let p = MH.loadProfile();
  let mod = MH.loadModule(MOD);
  if (!MH.storageOK) $('storageWarn').classList.remove('hidden');
  MH.applyTheme(p);

  // Only the levels this module has questions for, in ladder order.
  const LEVELS = MH.LEVELS.filter(L => SKILLS.some(s => s.level === L));
  const idx = L => MH.LEVELS.indexOf(L);
  // Fit any ladder level to this module: the highest module level at or below it, else the lowest.
  function fit(L) { if (!MH.LEVELS.includes(L)) return LEVELS[0]; const below = LEVELS.filter(x => idx(x) <= idx(L)); return below.length ? below[below.length - 1] : LEVELS[0]; }
  // Starting level: what the student chose here, else how far they have got in this strand, else the placement result.
  function startLevel() {
    if (LEVELS.includes(mod.level)) return mod.level;
    const r = p.reached && p.reached[META.strand];
    const pl = p.placement && p.placement.strands && p.placement.strands[META.strand];
    const best = [r, pl].filter(L => MH.LEVELS.includes(L)).sort((a, b) => idx(b) - idx(a))[0];
    return best ? fit(best) : LEVELS[0];
  }
  let level = startLevel();
  // Guided questions have several lines of working, so their skills carry a longer time target (timeScale).
  const target = sk => (ITEMS.MODULE_TARGET[sk.level] || 30000) * (sk.timeScale || 1);
  const skillRec = id => mod.skills[id] || (mod.skills[id] = MH.blankSkill());
  const skillState = sk => MH.skillLevel(mod.skills[sk.id], target(sk));
  const levelDays = L => (mod.mastered[L] || []).length;

  function show(id) { for (const s of ['menu', 'quiz', 'summary']) $(s).classList.toggle('hidden', s !== id); window.scrollTo(0, 0); }

  /* ---------- menu ---------- */
  // A short Khan Academy video for a skill (its own, or one on the module's topic), opened in a new tab.
  const vidOf = id => (ITEMS.video ? ITEMS.video(MOD, id) : null);
  const vidLine = id => { const v = vidOf(id); return v ? `<div class="vid-line">Watch on Khan Academy: <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a></div>` : ''; };
  function renderMenu() {
    $('levelSeg').innerHTML = LEVELS.map(L => `<button data-l="${L}" aria-pressed="${L === level}">${esc(MH.LEVEL_SHORT[L])}</button>`).join('');
    const out = [];
    for (const L of LEVELS) {
      const sks = SKILLS.filter(s => s.level === L);
      const done = sks.filter(s => skillState(s) === 3).length;
      out.push(`<div class="strand"><h3>${esc(MH.LEVEL_NAME[L])} <span class="m">${done} of ${sks.length} mastered</span></h3><ul class="mods">`);
      for (const s of sks) { const st = skillState(s); const v = vidOf(s.id); out.push(`<li><button class="skill" data-skill="${s.id}">${esc(s.name)}</button>${v ? `<a class="vid" href="${esc(v.url)}" target="_blank" rel="noopener" title="Khan Academy: ${esc(v.title)}" aria-label="Khan Academy video: ${esc(v.title)}">▶ Video</a>` : ''}<span class="lvl-tag s${st}">${STATE_NAME[st]}</span></li>`); }
      out.push('</ul></div>');
    }
    $('skillList').innerHTML = out.join('');
    $('levelNote').textContent = levelLine();
  }
  function levelLine() {
    const sks = SKILLS.filter(s => s.level === level), done = sks.filter(s => skillState(s) === 3).length, days = levelDays(level);
    if (days >= 2) return `${MH.LEVEL_SHORT[level]} is mastered in this module.` + (nextModLevel(level) ? ` Move up to ${MH.LEVEL_SHORT[nextModLevel(level)]} when you are ready.` : ' This is the top level here.');
    if (done === sks.length) return `Every ${MH.LEVEL_SHORT[level]} skill is mastered (${days} of 2 days). Keep it up on one more day to master the level.`;
    return `${done} of ${sks.length} ${MH.LEVEL_SHORT[level]} skills mastered. Master them all on two different days to master the level.`;
  }
  const nextModLevel = L => LEVELS[LEVELS.indexOf(L) + 1] || null;
  $('levelSeg').addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b) return; level = b.dataset.l; mod.level = level; MH.saveModule(MOD, mod); renderMenu(); });
  $('skillList').addEventListener('click', e => { const b = e.target.closest('button[data-skill]'); if (b) start('practice', b.dataset.skill); });
  $('mainBtn').addEventListener('click', () => start('level'));

  /* ---------- building a round ---------- */
  function levelSkills() {
    const i = LEVELS.indexOf(level);
    const here = SKILLS.filter(s => s.level === level), below = i > 0 ? SKILLS.filter(s => s.level === LEVELS[i - 1]) : [];
    const used = {}, out = [];
    for (let k = 0; k < ROUND; k++) {
      // Two in three from this level, one in three from the level below as review; weakest skills first.
      const pool = (below.length && k % 3 === 2) ? below : here;
      const scored = pool.map(s => ({ s, score: skillState(s) * 2 + (used[s.id] || 0) * 3 + ITEMS.R.rnd() }));
      scored.sort((a, b) => a.score - b.score);
      const s = scored[0].s; used[s.id] = (used[s.id] || 0) + 1; out.push(s);
    }
    return out;
  }
  function build(mode, skillId) {
    const list = mode === 'level' ? levelSkills() : Array.from({ length: PRACTICE }, () => SKILLS.find(x => x.id === skillId));
    const qs = [], seen = new Set();
    for (const s of list) {
      // Avoid the same question twice in a round.
      let q = s.gen(), n = 0; while (seen.has(q.html) && n++ < 20) q = s.gen(); seen.add(q.html);
      qs.push(Object.assign({ skill: s.id, name: s.name }, q));
    }
    return qs;
  }

  /* ---------- running a round ---------- */
  let R = null, shownAt = 0, timer = null, keySet = 'num';
  // The keypad is shared with every other page (digits in the trainer's order); only the extra keys change per question.
  function useKeys(set) { if (set !== keySet || !$('keypad').firstChild) { keySet = set; MHKeypad.render($('keypad'), set); } }
  function start(mode, skillId) {
    R = { mode, skillId, qs: build(mode, skillId), i: 0, answers: [], started: Date.now(), before: Object.fromEntries(SKILLS.map(s => [s.id, skillState(s)])), hinted: false, waiting: false };
    show('quiz'); renderQ();
  }
  function renderQ() {
    $('qBar').style.width = Math.round(R.i / R.qs.length * 100) + '%';
    $('qCount').textContent = (R.i + 1) + ' of ' + R.qs.length;
    const c = R.qs[R.i];
    $('qSkill').textContent = c.name;
    const plain = c.html.replace(/<[^>]+>/g, '');
    $('qText').className = plain.length > 34 ? 'question long' : 'question';
    $('qText').innerHTML = c.html;            // question text comes only from our own generators
    $('feedback').innerHTML = '';
    const a = $('answer'); a.value = ''; a.className = ''; a.readOnly = coarse; a.disabled = false;
    a.placeholder = c.form === 'frac' ? 'Fraction, like 3/4' : '';
    a.inputMode = 'decimal';
    $('nextBtn').classList.add('hidden');
    $('work').innerHTML = ''; $('work').classList.toggle('hidden', !c.steps);
    $('choices').innerHTML = ''; $('choices').classList.add('hidden');
    $('stepAsk').classList.add('hidden');
    $('hintBtn').textContent = 'Show me how';
    $('hintBtn').classList.toggle('hidden', !c.tip);
    R.hinted = false; R.waiting = false; R.st = null;
    if (c.steps) { R.st = { i: 0, wrong: false, typed: [] }; showStep(); }
    else { useKeys(c.keys || (c.form === 'frac' ? 'frac' : 'num')); if (!coarse) a.focus(); }
    $('okKey').textContent = 'OK';
    shownAt = performance.now();
  }

  /* ---------- guided questions: one line of working at a time ---------- */
  // Each step is marked on its own. A wrong step shows the right line and the question carries on, so the student
  // always sees the whole method. "Stuck? Choose" offers the right line and two wrong ones; using it counts as a hint.
  function showStep() {
    const c = R.qs[R.i], st = c.steps[R.st.i], a = $('answer');
    $('stepAsk').innerHTML = `<span class="n">Step ${R.st.i + 1} of ${c.steps.length}</span> `;
    $('stepAsk').appendChild(document.createTextNode(st.ask));
    $('stepAsk').classList.remove('hidden');
    a.value = ''; a.className = ''; a.disabled = false;
    useKeys(st.keys);
    a.inputMode = /^(expr|eq)/.test(st.keys) ? 'text' : 'decimal';
    a.placeholder = st.form === 'eq' ? 'Like 3x = 12' : st.form === 'expr' ? 'Type it here' : '';
    $('choices').innerHTML = ''; $('choices').classList.add('hidden');
    $('hintBtn').textContent = 'Stuck? Choose'; $('hintBtn').classList.toggle('hidden', !st.alt || !st.alt.length);
    if (!coarse) a.focus();
  }
  function stepDone(ok, raw, chose) {
    const c = R.qs[R.i], st = c.steps[R.st.i];
    if (!ok) R.st.wrong = true;
    if (chose) R.hinted = true;
    R.st.typed.push(raw);
    const li = document.createElement('li');
    li.className = ok ? (chose ? 'chose' : 'ok') : 'bad';
    li.innerHTML = '<span class="w-ask"></span><b class="w-line"></b>' + (ok ? '' : '<span class="w-you"></span>');
    li.querySelector('.w-ask').textContent = st.ask;
    li.querySelector('.w-line').textContent = st.show;
    if (!ok) li.querySelector('.w-you').textContent = 'You put ' + raw;
    $('work').appendChild(li);
    R.st.i++;
    if (R.st.i < c.steps.length) return showStep();
    // Last line done: the whole question is marked once.
    const right = !R.st.wrong, ms = Math.round(performance.now() - shownAt), last = c.steps[c.steps.length - 1].show;
    R.answers.push({ ok: right, ms, hinted: R.hinted, skill: c.skill, html: c.html, answer: last, typed: R.st.typed.join(', then ') });
    MH.recordSkill(skillRec(c.skill), right, ms, R.hinted);
    if (!right) mod.mistakes[c.skill] = (mod.mistakes[c.skill] || 0) + 1;
    MH.saveModule(MOD, mod);
    $('stepAsk').classList.add('hidden'); $('choices').classList.add('hidden'); $('hintBtn').classList.add('hidden');
    const a = $('answer'); a.value = ''; a.disabled = !coarse;
    if (right) $('feedback').innerHTML = `<span class="fb-good">${R.hinted ? 'Done, with help' : 'Right'}</span>`;
    else {
      $('feedback').innerHTML = '<div class="fb-bad"><div class="line1">Not quite</div><div class="line2">The right working is above.</div><div class="tip"></div>' + vidLine(c.skill) + '</div>';
      $('feedback').querySelector('.tip').textContent = c.tip || '';
    }
    R.waiting = true;
    $('nextBtn').classList.remove('hidden'); $('okKey').textContent = 'Next';
    if (!coarse) $('nextBtn').focus();
  }
  function shownAnswer(c) { return c.form === 'frac' ? c.show : ITEMS.fmt(ITEMS.round(c.answer, c.dp)); }
  function submit() {
    if (!R) return;
    if (R.waiting) return next();
    const c = R.qs[R.i], raw = $('answer').value.trim();
    if (c.steps && raw) return stepDone(ITEMS.check(c.steps[R.st.i], raw), raw, false);
    if (!raw) { $('answer').classList.add('shake'); setTimeout(() => $('answer').classList.remove('shake'), 400); return; }
    const ms = Math.round(performance.now() - shownAt);
    const ok = ITEMS.check(c, raw);
    R.answers.push({ ok, ms, hinted: R.hinted, skill: c.skill, html: c.html, answer: shownAnswer(c), typed: raw });
    MH.recordSkill(skillRec(c.skill), ok, ms, R.hinted);
    if (!ok) mod.mistakes[c.skill] = (mod.mistakes[c.skill] || 0) + 1;
    MH.saveModule(MOD, mod);
    const a = $('answer'); a.disabled = !coarse;
    if (ok) {
      a.className = 'good';
      $('feedback').innerHTML = '<span class="fb-good">Right</span>';
      R.waiting = true;
      timer = setTimeout(next, ADVANCE_MS);
    } else {
      a.className = 'bad';
      $('feedback').innerHTML = `<div class="fb-bad"><div class="line1">Not quite</div><div class="line2">Answer: <b>${esc(shownAnswer(c))}</b></div>${c.tip ? '<div class="tip"></div>' : ''}${vidLine(c.skill)}</div>`;
      if (c.tip) $('feedback').querySelector('.tip').textContent = c.tip;
      R.waiting = true;
      $('nextBtn').classList.remove('hidden'); $('hintBtn').classList.add('hidden');
      $('okKey').textContent = 'Next';
      if (!coarse) $('nextBtn').focus();
    }
  }
  function next() {
    clearTimeout(timer);
    if (!R) return;
    R.i++;
    if (R.i >= R.qs.length) return finish();
    renderQ();
  }
  $('checkBtn').addEventListener('click', submit);
  $('nextBtn').addEventListener('click', next);
  $('answer').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && R && R.waiting && document.activeElement !== $('answer') && document.activeElement !== $('nextBtn')) { e.preventDefault(); next(); } });
  // Typed answers keep only the characters the question's keypad offers (algebra also allows letters, powers and brackets).
  $('answer').addEventListener('input', () => { const a = $('answer'); a.value = a.value.replace(/^(expr|eq)/.test(keySet) ? /[^0-9.\-−/xy^()+=²³ ]/g : /[^0-9.\-−/]/g, ''); });
  $('hintBtn').addEventListener('click', () => {
    const c = R && R.qs[R.i];
    if (c && c.steps && !R.waiting) {
      const st = c.steps[R.st.i], opts = [st.show, ...st.alt];
      for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(ITEMS.R.rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      $('choices').innerHTML = opts.map(o => `<button type="button" class="btn choice" data-c="${esc(o)}">${esc(o)}</button>`).join('');
      $('choices').classList.remove('hidden'); $('hintBtn').classList.add('hidden');
      return;
    }
    if (!c || !c.tip || R.waiting) return;
    R.hinted = true;
    $('feedback').innerHTML = '<div class="hint-box"><div class="hb-tip"></div>' + vidLine(c.skill) + '</div>';
    $('feedback').querySelector('.hb-tip').textContent = c.tip;
    $('hintBtn').classList.add('hidden');
  });
  $('keypad').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b || !R) return;
    const a = $('answer'), k = b.dataset.k;
    if (k === 'ok') return submit();
    if (R.waiting) return;
    MHKeypad.press(a, k, keySet);
  });
  $('choices').addEventListener('click', e => {
    const b = e.target.closest('button[data-c]'); const c = R && R.qs[R.i]; if (!b || !c || !c.steps || R.waiting) return;
    stepDone(b.dataset.c === c.steps[R.st.i].show, b.dataset.c, true);
  });
  $('quitBtn').addEventListener('click', () => { clearTimeout(timer); if (R && R.answers.length) finish(); else { R = null; renderMenu(); show('menu'); } });

  /* ---------- end of a round ---------- */
  function finish() {
    clearTimeout(timer);
    if (!R || R.done) return;
    R.done = true;
    const A = R.answers, right = A.filter(a => a.ok).length;
    const secs = Math.round((Date.now() - R.started) / 1000);
    mod.sessions.push({ t: Date.now(), mode: R.mode, skill: R.skillId || null, level, asked: A.length, correct: right, hinted: A.filter(a => a.hinted).length, secs });
    if (mod.sessions.length > 300) mod.sessions = mod.sessions.slice(-300);
    // A level counts as mastered on a day when every skill at it is mastered at the end of a round.
    const d = MH.today(), newLevels = [];
    for (const L of LEVELS) {
      if (SKILLS.filter(s => s.level === L).every(s => skillState(s) === 3)) {
        const days = mod.mastered[L] || (mod.mastered[L] = []);
        if (!days.includes(d)) { days.push(d); if (days.length === 2) newLevels.push(L); }
      }
    }
    // Two days at a level moves the strand on: the radar and ladder on the Progress screen use it.
    const top = LEVELS.filter(L => levelDays(L) >= 2).pop();
    const was = p.reached[META.strand];
    if (top && (!MH.LEVELS.includes(was) || idx(top) > idx(was))) p.reached[META.strand] = top;
    let movedLevel = null; const fromLevel = level;
    if (R.mode === 'level' && levelDays(level) >= 2 && nextModLevel(level)) { movedLevel = nextModLevel(level); level = movedLevel; mod.level = level; }
    const tt = MH.read(MH.TRAINER).value;
    const newRewards = A.length ? MH.checkRewards(p, { mental: MH.loadModule('f-mental'), trainerSessions: tt && Array.isArray(tt.sessions) ? tt.sessions : [] }) : [];
    MH.snapshot(p);
    MH.saveModule(MOD, mod); MH.saveProfile(p);

    $('sScore').textContent = right;
    $('sOf').textContent = 'out of ' + A.length + ' right';
    const mins = Math.floor(secs / 60), s = secs % 60;
    const newly = SKILLS.filter(x => R.before[x.id] < 3 && skillState(x) === 3).map(x => x.name);
    $('sLead').textContent = `Took ${mins ? mins + ' min ' : ''}${s} s.` + (newly.length ? ' Newly mastered: ' + newly.join(', ') + '.' : '');
    const banners = [];
    for (const L of newLevels) banners.push(`${MH.LEVEL_SHORT[L]} is now mastered in this module.`);
    if (movedLevel) banners.push(`Practice now uses ${MH.LEVEL_SHORT[movedLevel]}, one step up from ${MH.LEVEL_SHORT[fromLevel]}.`);
    const got = newRewards.filter(r => !/^numeracy-/.test(r.id));
    if (got.length) banners.push('New reward' + (got.length > 1 ? 's' : '') + ': ' + got.map(r => r.name).join(', ') + '.');
    $('sUnlock').textContent = banners.join(' ');
    $('sUnlock').classList.toggle('hidden', !banners.length);
    const wrong = A.filter(a => !a.ok);
    $('sMistakes').innerHTML = wrong.length ? '<h3 style="margin:16px 0 0;font-size:15px">To look at again</h3><ul class="mistake-list long">' +
      wrong.map(a => `<li><b>${a.html.replace(/<(svg|table)[\s\S]*?<\/\1>/g, '').replace(/<small>Key:[^<]*<\/small>/, '')}</b><span>Answer ${esc(a.answer)}. You wrote ${esc(a.typed)}.</span></li>`).join('') + '</ul>' : '';
    show('summary');
  }
  $('againBtn').addEventListener('click', () => start(R.mode, R.skillId));
  window.addEventListener('pagehide', () => { if (R && !R.done && R.answers.length) finish(); });
  $('menuBtn').addEventListener('click', () => { R = null; renderMenu(); show('menu'); });

  renderMenu();
  window.__MH_MODULE = { get R() { return R; }, get mod() { return mod; }, get p() { return p; }, get level() { return level; }, submit, next, start, LEVELS };
})();
