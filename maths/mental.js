/* Quick mental arithmetic: daily warm-up and single-skill practice. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MOD = 'f-mental';
  const SKILLS = ITEMS.MENTAL;
  const LEVELS = MH.LEVELS;
  const STATE_NAME = ['New', 'Learning', 'Secure', 'Mastered'];
  const WARM_FACTS = 8, WARM_SKILLS = 12, PRACTICE = 10;
  const ADVANCE_MS = window.__MH_FAST ? 0 : 700;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  let p = MH.loadProfile();
  let mod = MH.loadModule(MOD);
  if (!MH.storageOK) $('storageWarn').classList.remove('hidden');
  MH.applyTheme(p);
  const SPRINT_MS = 60000;

  // Starting level: what the student chose here, else the Number placement, else Foundations.
  function startLevel() {
    if (LEVELS.includes(mod.level)) return mod.level;
    const n = p.placement && p.placement.strands && p.placement.strands.number;
    if (p.placement && p.placement.numeracy && p.placement.numeracy.route === 'accuracy') return 'F';
    return LEVELS.includes(n) ? n : 'F';
  }
  let level = startLevel();
  const skillRec = id => mod.skills[id] || (mod.skills[id] = MH.blankSkill());
  const skillState = sk => MH.skillLevel(mod.skills[sk.id], ITEMS.MENTAL_TARGET[sk.level]);

  function show(id) { for (const s of ['menu', 'quiz', 'summary']) $(s).classList.toggle('hidden', s !== id); window.scrollTo(0, 0); }

  /* ---------- menu ---------- */
  function renderMenu() {
    $('levelSeg').innerHTML = LEVELS.map(L => `<button data-l="${L}" aria-pressed="${L === level}">${esc(MH.LEVEL_SHORT[L])}</button>`).join('');
    const out = [];
    for (const L of LEVELS) {
      const sks = SKILLS.filter(s => s.level === L);
      const done = sks.filter(s => skillState(s) === 3).length;
      out.push(`<div class="strand"><h3>${esc(MH.LEVEL_NAME[L])} <span class="m">${done} of ${sks.length} mastered</span></h3><ul class="mods">`);
      for (const s of sks) { const st = skillState(s); out.push(`<li><button class="skill" data-skill="${s.id}">${esc(s.name)}</button><span class="lvl-tag s${st}">${STATE_NAME[st]}</span></li>`); }
      out.push('</ul></div>');
    }
    $('skillList').innerHTML = out.join('');
    $('factsNote').textContent = factsLine();
    const open = MH.hasReward(p, 'mode-sprint');
    $('sprintBtn').classList.toggle('hidden', !open);
    $('sprintLead').textContent = open
      ? 'As many number facts as you can in one minute.' + (mod.sprintBest ? ` Your best is ${mod.sprintBest}.` : '')
      : 'Locked. Meet any number-facts bar on two different days to unlock it.';
  }
  $('sprintBtn').addEventListener('click', () => start('sprint'));
  $('levelSeg').addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b) return; level = b.dataset.l; mod.level = level; MH.saveModule(MOD, mod); renderMenu(); });
  $('skillList').addEventListener('click', e => { const b = e.target.closest('button[data-skill]'); if (b) start('practice', b.dataset.skill); });
  $('warmBtn').addEventListener('click', () => start('warm'));

  // One line on number-fact speed and accuracy against the next bar.
  function factsLine() {
    const nm = p.numeracy, st = MH.numeracyStats(nm.answers, nm.keypadMs);
    const target = MH.nextLevel(nm.level);
    if (!st.n) return 'Number facts in the warm-up count towards your number-facts bar.';
    const now = `Number facts, last ${st.n} answers: ${Math.round(st.acc * 100)}% right` + (st.ms != null ? `, ${(st.ms / 1000).toFixed(1)} s each.` : '.');
    if (!target) return now + ' You have cleared every bar.';
    const b = MH.BARS[target], days = (nm.clears[target] || []).length;
    const need = st.n < 20 ? ` ${20 - st.n} more answers before it can be judged.` : '';
    return now + ` Next bar, ${MH.LEVEL_SHORT[target]}: ${Math.round(b.acc * 100)}% right in ${(b.ms / 1000).toFixed(1)} s, on two different days (${days} of 2 so far).` + need;
  }

  /* ---------- building a round ---------- */
  function warmSkills() {
    const i = LEVELS.indexOf(level);
    const here = SKILLS.filter(s => s.level === level), below = i > 0 ? SKILLS.filter(s => s.level === LEVELS[i - 1]) : [];
    const used = {}, out = [];
    for (let k = 0; k < WARM_SKILLS; k++) {
      // Two in three from this level, one in three from the level below as review; weakest skills first.
      const pool = (below.length && k % 3 === 2) ? below : here;
      const scored = pool.map(s => ({ s, score: skillState(s) * 2 + (used[s.id] || 0) * 3 + ITEMS.R.rnd() }));
      scored.sort((a, b) => a.score - b.score);
      const s = scored[0].s; used[s.id] = (used[s.id] || 0) + 1; out.push(s);
    }
    return out;
  }
  function build(mode, skillId) {
    const qs = [];
    if (mode === 'warm') {
      const ops = ['+', '-', 'x', '/'];
      for (let k = 0; k < WARM_FACTS; k++) qs.push(Object.assign({ kind: 'fact', name: 'Number facts' }, ITEMS.fact(ops[k % 4])));
      for (const s of warmSkills()) qs.push(Object.assign({ kind: 'skill', skill: s.id, name: s.name }, s.gen()));
      // Spread the facts through the round: a fact every few questions.
      const facts = qs.filter(x => x.kind === 'fact'), sk = qs.filter(x => x.kind === 'skill');
      for (let i = facts.length - 1; i > 0; i--) { const j = Math.floor(ITEMS.R.rnd() * (i + 1)); [facts[i], facts[j]] = [facts[j], facts[i]]; }
      const mixed = [];
      while (facts.length || sk.length) { if (facts.length) mixed.push(facts.shift()); if (sk.length) mixed.push(sk.shift()); if (sk.length && mixed.length % 5 === 4) mixed.push(sk.shift()); }
      return mixed;
    }
    if (mode === 'sprint') { const ops = ['+', '-', 'x', '/']; return Array.from({ length: 4 }, (_, k) => Object.assign({ kind: 'fact', name: 'Number facts' }, ITEMS.fact(ops[Math.floor(ITEMS.R.rnd() * 4)]))); }
    const s = SKILLS.find(x => x.id === skillId);
    for (let k = 0; k < PRACTICE; k++) qs.push(Object.assign({ kind: 'skill', skill: s.id, name: s.name }, s.gen()));
    return qs;
  }

  /* ---------- running a round ---------- */
  let R = null, shownAt = 0, timer = null, tick = null;
  function sprintClock() { $('qCount').textContent = Math.max(0, Math.ceil((SPRINT_MS - (performance.now() - R.t0)) / 1000)) + ' s left'; }
  function start(mode, skillId) {
    R = { mode, skillId, qs: build(mode, skillId), i: 0, answers: [], started: Date.now(),
      before: Object.fromEntries(SKILLS.map(s => [s.id, skillState(s)])), numBefore: p.numeracy.level, hinted: false, waiting: false,
      t0: performance.now() };
    show('quiz'); renderQ();
    clearInterval(tick);
    if (mode === 'sprint') tick = setInterval(() => { if (!R || R.mode !== 'sprint') return clearInterval(tick); sprintClock(); if (performance.now() - R.t0 >= SPRINT_MS) finish(); }, 250);
  }
  function renderQ() {
    if (R.mode === 'sprint') {
      if (R.qs.length - R.i < 3) { const ops = ['+', '-', 'x', '/']; R.qs.push(Object.assign({ kind: 'fact', name: 'Number facts' }, ITEMS.fact(ops[Math.floor(ITEMS.R.rnd() * 4)]))); }
      $('qBar').style.width = Math.min(100, Math.round((performance.now() - R.t0) / SPRINT_MS * 100)) + '%';
      sprintClock();
    } else {
      $('qBar').style.width = Math.round(R.i / R.qs.length * 100) + '%';
      $('qCount').textContent = (R.i + 1) + ' of ' + R.qs.length;
    }
    const c = R.qs[R.i];
    $('qSkill').textContent = c.name;
    $('qText').className = c.html.length > 34 ? 'question long' : 'question';
    $('qText').innerHTML = c.html;            // question text comes only from our own generators
    $('feedback').innerHTML = '';
    const a = $('answer'); a.value = ''; a.className = ''; a.readOnly = coarse; a.disabled = false;
    if (!coarse) a.focus();
    $('hintBtn').classList.toggle('hidden', c.kind !== 'skill');
    $('nextBtn').classList.add('hidden');
    $('okKey').textContent = 'OK';
    R.hinted = false; R.waiting = false;
    shownAt = performance.now();
  }
  function shownAnswer(c) { return ITEMS.fmt(ITEMS.round(c.answer, c.dp)); }
  function submit() {
    if (!R) return;
    if (R.waiting) return next();
    const c = R.qs[R.i], raw = $('answer').value.trim();
    if (!raw) { $('answer').classList.add('shake'); setTimeout(() => $('answer').classList.remove('shake'), 400); return; }
    const ms = Math.round(performance.now() - shownAt);
    const ok = ITEMS.check(c, raw);
    R.answers.push({ ok, ms, hinted: R.hinted, kind: c.kind, skill: c.skill, html: c.html, answer: shownAnswer(c), typed: raw });
    if (c.kind === 'fact') {
      const res = MH.recordNumeracy(p, { ok: ok && !R.hinted, ms, op: c.op });
      if (res.cleared) R.cleared = res.cleared;
      if (res.movedUp) R.movedUp = res.movedUp;
      MH.saveProfile(p);
    } else {
      MH.recordSkill(skillRec(c.skill), ok, ms, R.hinted);
      if (!ok) mod.mistakes[c.skill] = (mod.mistakes[c.skill] || 0) + 1;
      MH.saveModule(MOD, mod);
    }
    const a = $('answer'); a.disabled = coarse ? false : true;
    if (R.mode === 'sprint') {
      // No stopping to explain in a sprint: show a quick mark and go on.
      a.className = ok ? 'good' : 'bad';
      if (performance.now() - R.t0 >= SPRINT_MS) return finish();
      R.waiting = true;
      timer = setTimeout(next, window.__MH_FAST ? 0 : (ok ? 150 : 500));
      if (!ok) $('feedback').innerHTML = `<span class="fb-bad" style="padding:4px 12px">${c.html} = <b>${esc(shownAnswer(c))}</b></span>`;
      return;
    }
    if (ok) {
      a.className = 'good';
      $('feedback').innerHTML = '<span class="fb-good">Right</span>';
      R.waiting = true;
      timer = setTimeout(next, ADVANCE_MS);
    } else {
      a.className = 'bad';
      const s = c.kind === 'skill' ? SKILLS.find(x => x.id === c.skill) : null;
      $('feedback').innerHTML = `<div class="fb-bad"><div class="line1">Not quite</div><div class="line2">${c.html} = <b>${esc(shownAnswer(c))}</b></div>${c.tip ? '<div class="tip"></div>' : ''}</div>`;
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
    if (R.mode === 'sprint' && performance.now() - R.t0 >= SPRINT_MS) return finish();
    if (R.i >= R.qs.length) return finish();
    renderQ();
  }
  $('checkBtn').addEventListener('click', submit);
  $('nextBtn').addEventListener('click', next);
  $('answer').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && R && R.waiting && document.activeElement !== $('answer') && document.activeElement !== $('nextBtn')) { e.preventDefault(); next(); } });
  $('answer').addEventListener('input', () => { const a = $('answer'); a.value = a.value.replace(/[^0-9.\-−]/g, ''); });
  $('hintBtn').addEventListener('click', () => {
    const c = R && R.qs[R.i]; if (!c || !c.tip || R.waiting) return;
    R.hinted = true;
    $('feedback').innerHTML = '<div class="hint-box"></div>';
    $('feedback').firstChild.textContent = c.tip;
    $('hintBtn').classList.add('hidden');
  });
  $('keypad').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b || !R) return;
    const a = $('answer'), k = b.dataset.k;
    if (k === 'ok') return submit();
    if (R.waiting) return;
    if (k === 'del') { a.value = a.value.slice(0, -1); return; }
    if (k === '−') { a.value = a.value.startsWith('−') ? a.value.slice(1) : '−' + a.value; return; }
    if (k === '.' && a.value.includes('.')) return;
    if (a.value.length < 12) a.value += k;
  });
  $('quitBtn').addEventListener('click', () => { clearTimeout(timer); clearInterval(tick); if (R && R.answers.length) finish(); else { R = null; renderMenu(); show('menu'); } });

  /* ---------- end of a round ---------- */
  function finish() {
    clearTimeout(timer); clearInterval(tick);
    if (!R || R.done) return;
    R.done = true;
    const A = R.answers, right = A.filter(a => a.ok).length;
    const secs = Math.round((Date.now() - R.started) / 1000);
    mod.sessions.push({ t: Date.now(), mode: R.mode, skill: R.skillId || null, level, asked: A.length, correct: right, hinted: A.filter(a => a.hinted).length, secs });
    // Move the warm-up level on once every skill at this level is mastered.
    let movedLevel = null; const fromLevel = level;
    const here = SKILLS.filter(s => s.level === level);
    if (R.mode === 'warm' && here.length && here.every(s => skillState(s) === 3) && MH.nextLevel(level)) { movedLevel = MH.nextLevel(level); level = movedLevel; mod.level = level; }
    // A level counts as mastered on a day when every skill at it is mastered at the end of a round.
    const d = MH.today();
    for (const L of LEVELS) {
      const sks = SKILLS.filter(s => s.level === L);
      if (sks.every(s => skillState(s) === 3)) { const days = mod.mastered[L] || (mod.mastered[L] = []); if (!days.includes(d)) days.push(d); }
    }
    let newBest = false;
    if (R.mode === 'sprint') { if (right > (mod.sprintBest || 0)) { newBest = !!mod.sprintBest || right > 0; mod.sprintBest = right; } }
    const tt = MH.read(MH.TRAINER).value;
    const newRewards = A.length ? MH.checkRewards(p, { mental: mod, trainerSessions: tt && Array.isArray(tt.sessions) ? tt.sessions : [] }) : [];
    MH.snapshot(p);
    MH.saveModule(MOD, mod); MH.saveProfile(p);

    $('sScore').textContent = right;
    $('sOf').textContent = R.mode === 'sprint' ? 'right in one minute' : 'out of ' + A.length + ' right';
    const mins = Math.floor(secs / 60), s = secs % 60;
    const newly = SKILLS.filter(x => R.before[x.id] < 3 && skillState(x) === 3).map(x => x.name);
    $('sLead').textContent = `Took ${mins ? mins + ' min ' : ''}${s} s.` + (newly.length ? ' Newly mastered: ' + newly.join(', ') + '.' : '');
    const banners = [];
    if (R.movedUp) banners.push(`Number facts now meet the ${MH.LEVEL_SHORT[R.movedUp]} bar.`);
    else if (R.cleared) banners.push(`You cleared the ${MH.LEVEL_SHORT[R.cleared]} number-facts bar today. Clear it on one more day to move up.`);
    if (movedLevel) banners.push(`Every ${MH.LEVEL_SHORT[fromLevel]} skill is mastered. Warm-ups now use ${MH.LEVEL_SHORT[movedLevel]}.`);
    if (newBest) banners.push(`New sprint best: ${right}.`);
    const got = newRewards.filter(r => !/^numeracy-/.test(r.id));
    if (got.length) banners.push('New reward' + (got.length > 1 ? 's' : '') + ': ' + got.map(r => r.name).join(', ') + '.');
    $('sUnlock').textContent = banners.join(' ');
    $('sUnlock').classList.toggle('hidden', !banners.length);
    $('sFacts').textContent = factsLine();
    const wrong = A.filter(a => !a.ok);
    $('sMistakes').innerHTML = wrong.length ? '<h3 style="margin:16px 0 0;font-size:15px">To look at again</h3><ul class="mistake-list">' +
      wrong.map(a => `<li><b>${a.html} = ${esc(a.answer)}</b><span>You wrote ${esc(a.typed)}</span></li>`).join('') + '</ul>' : '';
    show('summary');
  }
  $('againBtn').addEventListener('click', () => start(R.mode, R.skillId));
  window.addEventListener('pagehide', () => { if (R && !R.done && R.answers.length) finish(); });
  $('menuBtn').addEventListener('click', () => { R = null; renderMenu(); show('menu'); });

  renderMenu();
  window.__MH_MENTAL = { get R() { return R; }, get mod() { return mod; }, get p() { return p; }, get level() { return level; }, submit, next, start };
})();
