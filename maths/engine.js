/* Maths Hub shared engine: saved records, levels, numeracy bars, timing and mastery.
   Every module and screen uses this file. Records live in the browser's local storage:
   mathsHub.profile.v1 for the student, mathsHub.<module>.v1 for each module.
   The Times Tables Trainer keeps its own key (timesTablesTrainer.v1) and is only ever read here. */
(function (root) {
  'use strict';
  const PROFILE = 'mathsHub.profile.v1';
  const TRAINER = 'timesTablesTrainer.v1';
  const SCHEMA = 1;

  const LEVELS = ['F', 'S7', 'S8', 'S9', 'C', 'E'];
  const LEVEL_NAME = { F: 'Foundations', S7: 'Checkpoint Stage 7', S8: 'Checkpoint Stage 8', S9: 'Checkpoint Stage 9', C: 'IGCSE Core', E: 'IGCSE Extended' };
  const LEVEL_SHORT = { F: 'Foundations', S7: 'Stage 7', S8: 'Stage 8', S9: 'Stage 9', C: 'IGCSE Core', E: 'IGCSE Extended' };
  const STRANDS = [
    { id: 'found', name: 'Foundations' },
    { id: 'number', name: 'Number' },
    { id: 'algebra', name: 'Algebra' },
    { id: 'geometry', name: 'Geometry and measure' },
    { id: 'stats', name: 'Statistics and probability' }
  ];
  // Numeracy bars from the platform plan. Starting values, to be tuned from real data.
  const BARS = {
    F: { acc: 0.85, ms: 6000 }, S7: { acc: 0.90, ms: 5000 }, S8: { acc: 0.90, ms: 4000 },
    S9: { acc: 0.95, ms: 3500 }, C: { acc: 0.95, ms: 3000 }, E: { acc: 0.95, ms: 2500 }
  };
  const WINDOW = 40;          // rolling window of core-fact answers
  const OUTLIER_MS = 20000;   // answers slower than this are left out of speed
  const DIV_FACTOR = 1.5;     // division gets 1.5 times the time limit

  /* ---------- storage ---------- */
  let storageOK = true;
  function read(key) {
    let raw = null;
    try { raw = localStorage.getItem(key); } catch (e) { storageOK = false; return { value: null, bad: false }; }
    if (raw == null) return { value: null, bad: false };
    try { return { value: JSON.parse(raw), bad: false }; }
    catch (e) {
      try { localStorage.setItem(key + '.unreadable-' + Date.now(), raw); } catch (e2) {}
      return { value: null, bad: true };
    }
  }
  function write(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); return true; }
    catch (e) { storageOK = false; return false; }
  }

  function uid() {
    try { if (root.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }
  function today(t) { const d = new Date(t || Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- profile ---------- */
  function blankProfile() {
    return {
      schema: SCHEMA, id: uid(), created: Date.now(), updated: Date.now(),
      name: '', goal: null,
      placement: null,            // { date, strands: {number:'S8', ...}, numeracy: {...} }
      numeracy: { level: null, answers: [], clears: {}, keypadMs: null },
      rewards: [], history: [], prefs: {}, reached: {}
    };
  }
  function normalizeProfile(p) {
    const b = blankProfile();
    if (!p || typeof p !== 'object') return b;
    for (const k of Object.keys(b)) if (p[k] === undefined) p[k] = b[k];
    p.schema = Math.max(SCHEMA, +p.schema || 0);
    const n = p.numeracy && typeof p.numeracy === 'object' ? p.numeracy : {};
    for (const k of Object.keys(b.numeracy)) if (n[k] === undefined) n[k] = b.numeracy[k];
    if (!Array.isArray(n.answers)) n.answers = [];
    if (!n.clears || typeof n.clears !== 'object') n.clears = {};
    p.numeracy = n;
    if (!Array.isArray(p.rewards)) p.rewards = [];
    if (!Array.isArray(p.history)) p.history = [];
    if (!p.prefs || typeof p.prefs !== 'object') p.prefs = {};
    if (!p.reached || typeof p.reached !== 'object') p.reached = {};
    return p;
  }
  let loadError = false;
  function loadProfile() {
    const r = read(PROFILE);
    if (r.bad) loadError = true;
    const fresh = !r.value;
    const p = normalizeProfile(r.value);
    if (fresh) {
      // Copy only the name from the trainer's record; the trainer's record is never changed.
      const t = read(TRAINER).value;
      if (t && typeof t.name === 'string') p.name = t.name;
    }
    return p;
  }
  function saveProfile(p) { p.updated = Date.now(); return write(PROFILE, p); }

  /* ---------- module records ---------- */
  function modKey(id) { return 'mathsHub.' + id + '.v1'; }
  function blankModule() { return { schema: SCHEMA, updated: Date.now(), level: null, skills: {}, mistakes: {}, sessions: [], mastered: {} }; }
  function loadModule(id) {
    const r = read(modKey(id));
    const m = r.value && typeof r.value === 'object' ? r.value : blankModule();
    const b = blankModule();
    for (const k of Object.keys(b)) if (m[k] === undefined) m[k] = b[k];
    m.schema = Math.max(SCHEMA, +m.schema || 0);
    return m;
  }
  function saveModule(id, m) { m.updated = Date.now(); if (m.sessions.length > 200) m.sessions = m.sessions.slice(-200); return write(modKey(id), m); }

  /* ---------- numbers ---------- */
  function median(a) {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y), h = s.length >> 1;
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
  }

  /* ---------- numeracy: speed and accuracy, measured fairly ---------- */
  // answers: [{ ok: bool, ms: number, op: '+'|'-'|'x'|'/', t: time }]
  function numeracyStats(answers, keypadMs) {
    const n = answers.length;
    if (!n) return { n: 0, acc: null, ms: null };
    const acc = answers.filter(a => a.ok).length / n;
    const off = keypadMs || 0;
    const times = answers
      .filter(a => a.ok && a.ms <= OUTLIER_MS)
      .map(a => Math.max(0, a.ms - off) / (a.op === '/' ? DIV_FACTOR : 1));
    return { n, acc, ms: median(times) };
  }
  function meetsBar(stats, level) {
    const b = BARS[level];
    return !!(b && stats.n && stats.acc != null && stats.ms != null && stats.acc >= b.acc && stats.ms <= b.ms);
  }
  // Highest level whose bar these answers clear, or null if none.
  function levelFromStats(stats) {
    let best = null;
    for (const L of LEVELS) if (meetsBar(stats, L)) best = L;
    return best;
  }
  // What a student needs next, judged against the bar of the level they work at.
  function routing(stats, workLevel) {
    const b = BARS[workLevel] || BARS.S7;
    if (!stats.n) return { kind: 'unknown' };
    if (stats.acc < b.acc) return { kind: 'accuracy', bar: b };
    if (stats.ms == null || stats.ms > b.ms) return { kind: 'speed', bar: b };
    return { kind: 'met', bar: b };
  }
  function nextLevel(L) { const i = LEVELS.indexOf(L); return i < 0 ? 'F' : LEVELS[i + 1] || null; }

  // Add one everyday answer; move the numeracy level up once the next bar is cleared on two different days.
  function recordNumeracy(p, ans) {
    const nm = p.numeracy;
    nm.answers.push({ ok: !!ans.ok, ms: Math.round(ans.ms), op: ans.op, t: ans.t || Date.now() });
    if (nm.answers.length > WINDOW) nm.answers = nm.answers.slice(-WINDOW);
    const out = { movedUp: null, cleared: null };
    if (nm.answers.length < 20) return out;   // too few answers to judge
    const stats = numeracyStats(nm.answers, nm.keypadMs);
    const target = nextLevel(nm.level);
    if (target && meetsBar(stats, target)) {
      const days = nm.clears[target] || (nm.clears[target] = []);
      const d = today(ans.t);
      if (!days.includes(d)) { days.push(d); out.cleared = target; }
      if (days.length >= 2) {
        nm.level = target; out.movedUp = target;
        addReward(p, 'numeracy-' + target, 'Numeracy speed: ' + LEVEL_SHORT[target]);
        nm.answers = nm.answers.slice(-10);   // the next bar is judged on fresh answers
      }
    }
    return out;
  }
  function addReward(p, id, name) {
    if (p.rewards.some(r => r.id === id)) return false;
    p.rewards.push({ id, name, date: Date.now() });
    return true;
  }

  /* ---------- skill mastery (same rule as the trainer) ---------- */
  // skill record: { n, c, rec: [1/0 last 6], ms: [last 5 correct times], hints: [1/0 last 6] }
  function blankSkill() { return { n: 0, c: 0, rec: [], ms: [], hints: [] }; }
  function recordSkill(rec, ok, ms, hinted) {
    rec.n++; if (ok) rec.c++;
    rec.rec.push(ok ? 1 : 0); if (rec.rec.length > 6) rec.rec.shift();
    rec.hints.push(hinted ? 1 : 0); if (rec.hints.length > 6) rec.hints.shift();
    if (ok && !hinted) { rec.ms.push(Math.round(ms)); if (rec.ms.length > 5) rec.ms.shift(); }
    return rec;
  }
  // 0 new, 1 seen, 2 mostly right, 3 mastered: last 3 right, no hints, quick enough.
  function skillLevel(rec, targetMs) {
    if (!rec || !rec.n) return 0;
    const last3 = rec.rec.slice(-3), h3 = rec.hints.slice(-3);
    const t3 = rec.ms.slice(-3);
    const avg = t3.length ? t3.reduce((a, b) => a + b, 0) / t3.length : Infinity;
    if (last3.length === 3 && last3.every(x => x) && h3.every(x => !x) && avg <= targetMs) return 3;
    const recent = rec.rec.slice(-4);
    if (recent.length >= 2 && recent.filter(x => x).length / recent.length >= 0.75) return 2;
    return 1;
  }


  /* ---------- rewards: badges, themes and modes; earned once, never taken away ---------- */
  const REWARDS = [
    { id: 'placement', kind: 'badge', name: 'Starting points', how: 'Finish the placement quiz.' },
    { id: 'mental-first', kind: 'badge', name: 'First warm-up', how: 'Finish a round of Quick mental arithmetic.' },
    { id: 'days-3', kind: 'badge', name: 'Three practice days', how: 'Practise on three different days.' },
    { id: 'days-7', kind: 'badge', name: 'Seven practice days', how: 'Practise on seven different days.' },
    { id: 'days-20', kind: 'badge', name: 'Twenty practice days', how: 'Practise on twenty different days.' }
  ];
  for (const L of LEVELS) REWARDS.push({ id: 'numeracy-' + L, kind: 'badge', name: 'Number facts: ' + LEVEL_SHORT[L], how: `Meet the ${LEVEL_SHORT[L]} bar for number facts on two different days.` });
  for (const L of LEVELS) REWARDS.push({ id: 'mental-' + L, kind: 'badge', name: 'Mental arithmetic: ' + LEVEL_SHORT[L], how: `Master every ${LEVEL_SHORT[L]} skill in Quick mental arithmetic, on two different days.` });
  REWARDS.push(
    { id: 'theme-ocean', kind: 'theme', name: 'Ocean colours', how: 'Practise on three different days.', accent: '#0f8b8d' },
    { id: 'theme-forest', kind: 'theme', name: 'Forest colours', how: 'Meet any number-facts bar on two different days.', accent: '#2f8a3a' },
    { id: 'theme-sunset', kind: 'theme', name: 'Sunset colours', how: 'Master two levels of Quick mental arithmetic.', accent: '#d2602a' },
    { id: 'theme-violet', kind: 'theme', name: 'Violet colours', how: 'Practise on twenty different days.', accent: '#7a4fd6' },
    { id: 'mode-sprint', kind: 'mode', name: '60-second sprint', how: 'Meet any number-facts bar on two different days.' }
  );
  // Days on which the student practised anything here or in the Times Tables Trainer.
  function practiceDays(p, extra) {
    const days = new Set();
    for (const h of p.history || []) if (h.kind === 'placement') days.add(today(h.t));
    for (const list of extra || []) for (const s of list || []) if (s && s.t) days.add(today(s.t));
    return days;
  }
  // Add every reward whose rule is now met. Returns the ones added this time.
  function checkRewards(p, ctx) {
    ctx = ctx || {};
    const has = id => p.rewards.some(r => r.id === id);
    const added = [];
    const give = id => { const r = REWARDS.find(x => x.id === id); if (r && addReward(p, id, r.name)) added.push(r); };
    if (p.placement) give('placement');
    const mental = ctx.mental || { sessions: [], mastered: {} };
    if (mental.sessions && mental.sessions.length) give('mental-first');
    const days = practiceDays(p, [mental.sessions, ctx.trainerSessions]).size;
    if (days >= 3) { give('days-3'); give('theme-ocean'); }
    if (days >= 7) give('days-7');
    if (days >= 20) { give('days-20'); give('theme-violet'); }
    let mentalLevels = 0;
    for (const L of LEVELS) if (((mental.mastered || {})[L] || []).length >= 2) { give('mental-' + L); mentalLevels++; }
    if (mentalLevels >= 2) give('theme-sunset');
    if (LEVELS.some(L => has('numeracy-' + L))) { give('theme-forest'); give('mode-sprint'); }
    return added;
  }
  function hasReward(p, id) { return (p.rewards || []).some(r => r.id === id); }
  function applyTheme(p, doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;
    const id = p.prefs && p.prefs.theme;
    const t = REWARDS.find(r => r.id === id && r.kind === 'theme');
    const root = doc.documentElement;
    if (t && hasReward(p, t.id)) { root.style.setProperty('--accent', t.accent); root.style.setProperty('--accent-soft', `color-mix(in srgb, ${t.accent} 15%, var(--card))`); root.dataset.theme2 = t.id; }
    else { root.style.removeProperty('--accent'); root.style.removeProperty('--accent-soft'); delete root.dataset.theme2; }
  }

  /* ---------- where the student is on the ladder (for the progress chart) ---------- */
  // 0 = nothing yet, 1 = Foundations ... 6 = IGCSE Extended.
  function strandLevels(p) {
    const idx = L => (LEVELS.indexOf(L) + 1) || 0;
    const out = { found: idx(p.numeracy.level) };
    const passed = (p.placement && p.placement.passed) || {};
    for (const s of ['number', 'algebra', 'geometry', 'stats']) out[s] = idx(passed[s]);
    for (const [s, L] of Object.entries(p.reached || {})) if (out[s] !== undefined) out[s] = Math.max(out[s], idx(L));
    return out;
  }
  // Keep one picture of the levels per day, so the chart can show where the student was 4 weeks ago.
  function snapshot(p, t) {
    const d = today(t), lv = strandLevels(p);
    const last = [...p.history].reverse().find(h => h.kind === 'levels');
    if (last && today(last.t) === d) { last.levels = lv; last.t = t || Date.now(); return false; }
    p.history.push({ kind: 'levels', t: t || Date.now(), levels: lv });
    if (p.history.length > 400) p.history = p.history.slice(-400);
    return true;
  }
  function levelsAgo(p, days, now) {
    const cut = (now || Date.now()) - days * 86400000;
    const old = p.history.filter(h => h.kind === 'levels' && h.t <= cut);
    return old.length ? old[old.length - 1].levels : null;
  }
  // Facts the Times Tables Trainer counts as mastered (same rule as the trainer, read only).
  function trainerMastered(t) {
    if (!t || !t.facts) return 0;
    let n = 0;
    for (let a = 1; a <= 12; a++) for (let b = 1; b <= 12; b++) {
      const k = a + 'x' + b, f = t.facts[k];
      if (!f || !f.n || (t.mistakes && t.mistakes[k])) continue;
      const last3 = (f.rec || []).slice(-3), ms = (f.ms || []).slice(-3), hr = (f.hr || []).slice(-3);
      const avg = ms.length ? ms.reduce((x, y) => x + y, 0) / ms.length : null;
      if (last3.length >= 3 && last3.every(Boolean) && !hr.some(Boolean) && avg !== null && avg <= 5000) n++;
    }
    return n;
  }

  /* ---------- backup ---------- */
  function exportAll() {
    const out = { app: 'mathsHub', exported: Date.now(), keys: {} };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k === TRAINER || (k.startsWith('mathsHub.') && !k.includes('.unreadable-'))) out.keys[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return out;
  }
  // Accepts a Maths Hub backup or a trainer-only backup. Returns the list of keys written.
  function importAll(obj, opts) {
    const written = [];
    const skipTrainer = !!(opts && opts.skipTrainer);
    if (obj && obj.app === 'mathsHub' && obj.keys && typeof obj.keys === 'object') {
      for (const [k, v] of Object.entries(obj.keys)) {
        if (k !== TRAINER && !k.startsWith('mathsHub.')) continue;
        if (k === TRAINER && skipTrainer) continue;
        JSON.parse(v);   // throws if not valid JSON
        try { localStorage.setItem(k, v); written.push(k); } catch (e) {}
      }
      return written;
    }
    if (obj && obj.facts && typeof obj.facts === 'object') {   // a trainer backup file
      if (skipTrainer) return written;
      try { localStorage.setItem(TRAINER, JSON.stringify(obj)); written.push(TRAINER); } catch (e) {}
      return written;
    }
    throw new Error('not a backup');
  }

  root.MH = {
    PROFILE, TRAINER, SCHEMA, LEVELS, LEVEL_NAME, LEVEL_SHORT, STRANDS, BARS, WINDOW, OUTLIER_MS, DIV_FACTOR,
    read, write, uid, today, get storageOK() { return storageOK; }, get loadError() { return loadError; },
    blankProfile, normalizeProfile, loadProfile, saveProfile,
    modKey, loadModule, saveModule, median,
    numeracyStats, meetsBar, levelFromStats, routing, nextLevel, recordNumeracy, addReward,
    blankSkill, recordSkill, skillLevel, exportAll, importAll,
    REWARDS, checkRewards, hasReward, applyTheme, practiceDays, strandLevels, snapshot, levelsAgo, trainerMastered
  };
})(typeof window !== 'undefined' ? window : globalThis);
