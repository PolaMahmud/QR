/* Maths Hub accounts: keeps a signed-in student's progress in their account.
   Progress is always saved on the device first, exactly as before, so everything works offline
   and for students without an account. When a student is signed in:
   - on page load, before the page starts, the account copy is fetched and merged in;
   - every few seconds, and when the page is hidden, changed records are sent up.
   Each record (mathsHub.profile.v1, mathsHub.<module>.v1, ...) is one row. When the same record
   changed on two devices, the newer change wins and the other copy is kept on the device under
   mhBackup.<key>.<time>, so nothing is thrown away.
   The Times Tables Trainer's own record (timesTablesTrainer.v1) is sent up as a copy, and is only
   ever written here on a device that has none. mathsHub.placementDraft.v1 stays on the device. */
(function (root) {
  'use strict';
  const C = root.MHCloud;
  const META = 'mhSync.v1';
  const BACKUP = 'mhBackup.';
  const TRAINER = 'timesTablesTrainer.v1';
  const LOCAL_ONLY = ['mathsHub.placementDraft.v1'];
  const EVERY = 15000;          // how often changes are looked for and sent
  const START_WAIT = 5000;      // longest a page waits for the account copy before starting
  const KEEPALIVE_MAX = 60000;  // browsers refuse bigger requests while a page closes
  const BACKUPS_PER_KEY = 2;

  /* ---------- device storage ---------- */
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
  function allKeys() {
    const out = [];
    try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) {}
    return out;
  }
  function hash(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36) + '.' + s.length;
  }
  function blankMeta() { return { user: null, trainerOwner: null, seen: {}, ts: {}, base: {}, rts: {}, student: null, lastSync: 0 }; }
  function loadMeta() {
    try {
      const m = JSON.parse(get(META) || 'null');
      if (m && typeof m === 'object') { const b = blankMeta(); for (const k of Object.keys(b)) if (m[k] === undefined) m[k] = b[k]; return m; }
    } catch (e) {}
    return blankMeta();
  }
  let meta = loadMeta();
  const saveMeta = () => set(META, JSON.stringify(meta));

  function synced(k) {
    if (!k) return false;
    if (k === TRAINER) return !!meta.user && meta.trainerOwner === meta.user;
    return k.startsWith('mathsHub.') && !k.includes('.unreadable-') && !LOCAL_ONLY.includes(k);
  }
  // When a record was last changed: its own 'updated' time if it has one, else "long ago".
  function ownTime(raw) {
    try { const o = JSON.parse(raw); if (o && typeof o === 'object') { const t = +o.updated || +o.created; if (t > 0) return t; } } catch (e) {}
    return 1;
  }
  // Note any record that changed on this device since we last looked.
  function scan() {
    const now = Date.now(), dirty = [];
    for (const k of allKeys()) {
      if (!synced(k)) continue;
      const raw = get(k); if (raw == null) continue;
      const h = hash(raw);
      if (meta.seen[k] !== h) { meta.ts[k] = meta.seen[k] === undefined ? ownTime(raw) : now; meta.seen[k] = h; }
      if (meta.base[k] !== h) dirty.push(k);
    }
    return dirty;
  }
  function keepBackup(k, raw) {
    if (raw == null) return;
    const prefix = BACKUP + k + '.';
    set(prefix + Date.now(), raw);
    const old = allKeys().filter(x => x.startsWith(prefix)).sort();
    while (old.length > BACKUPS_PER_KEY) del(old.shift());
  }
  function accept(k, raw, clientTs) {
    const h = hash(raw);
    meta.seen[k] = h; meta.base[k] = h; meta.ts[k] = clientTs; meta.rts[k] = clientTs;
  }

  /* ---------- account copy ---------- */
  const enc = encodeURIComponent;
  async function fetchRows(keys) {
    let path = 'mh_records?select=key,raw,client_ts&user_id=eq.' + enc(meta.user);
    if (keys) path += '&key=in.(' + keys.map(k => '"' + k.replace(/"/g, '') + '"').join(',') + ')';
    const r = await C.rest(path);
    return r.ok && Array.isArray(r.data) ? r.data : null;
  }
  // Merge the account copy into the device. Returns true if anything on the device changed.
  async function pull() {
    const rows = await fetchRows();
    if (!rows) return null;
    let changed = false;
    scan();
    for (const row of rows) {
      const k = row.key, R = row.raw, rts = +row.client_ts || 0;
      if (typeof R !== 'string') continue;
      if (k === TRAINER) {
        if (get(TRAINER) == null) { set(TRAINER, R); meta.trainerOwner = meta.user; accept(k, R, rts); changed = true; }
        else if (synced(TRAINER) && hash(get(TRAINER)) === hash(R)) accept(k, R, rts);
        continue;
      }
      if (!synced(k)) continue;
      const L = get(k);
      if (L == null) { set(k, R); accept(k, R, rts); changed = true; continue; }
      const hl = hash(L), hr = hash(R);
      if (hl === hr) { accept(k, R, Math.max(rts, meta.ts[k] || 0)); continue; }
      const localEdited = meta.base[k] !== hl;
      const remoteChanged = meta.base[k] !== hr;
      if (!localEdited || (remoteChanged && rts > (meta.ts[k] || 0))) {
        if (localEdited) keepBackup(k, L);           // both changed: the device's older copy is kept
        set(k, R); accept(k, R, rts); changed = true;
      } else {
        if (remoteChanged) keepBackup(k, R);         // both changed: the account's older copy is kept
        meta.rts[k] = rts;                           // the device copy is newer and is sent up next
      }
    }
    meta.lastSync = Date.now();
    saveMeta();
    return changed;
  }

  // One send at a time: a second call waits for the first, then sends whatever changed since.
  let inFlight = null;
  function push(opts) {
    opts = opts || {};
    if (!ready || !meta.user) return Promise.resolve(true);
    if (opts.keepalive && inFlight) return inFlight;
    const run = () => pushNow(opts);
    inFlight = (inFlight ? inFlight.then(run, run) : run()).finally(() => { if (inFlight === mine) inFlight = null; });
    const mine = inFlight;
    return mine;
  }
  async function pushNow(opts) {
    const dirty = scan();
    saveMeta();
    if (!dirty.length) { status('saved'); return true; }
    status('saving');
    // Another device may have sent a newer copy since this page started.
    if (!opts.keepalive) {
      const now = await fetchRows(dirty);
      if (!now) { status('offline'); return false; }
      for (const row of now) if ((+row.client_ts || 0) !== (meta.rts[row.key] || 0) && hash(row.raw) !== meta.base[row.key]) keepBackup(row.key, row.raw);
    }
    const rows = dirty.map(k => ({ user_id: meta.user, key: k, raw: get(k), client_ts: Math.round(meta.ts[k] || Date.now()) })).filter(r => r.raw != null);
    const body = JSON.stringify(rows);
    if (opts.keepalive && body.length > KEEPALIVE_MAX) return false;
    const r = await C.rest('mh_records?on_conflict=user_id,key', {
      method: 'POST', body: rows, keepalive: !!opts.keepalive,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }
    });
    if (!r.ok) { status(r.signedOut ? 'signedout' : 'offline'); return false; }
    for (const row of rows) { const h = hash(row.raw); meta.base[row.key] = h; meta.rts[row.key] = row.client_ts; }
    meta.lastSync = Date.now(); saveMeta(); status('saved');
    return true;
  }

  /* ---------- signing in and out ---------- */
  async function signIn(username, password) {
    const r = await C.signInStudent(username, password);
    if (!r.ok) return r;
    const id = C.userId;
    const s = await C.rest('mh_students?select=username,display_name,active&user_id=eq.' + enc(id));
    if (!s.ok || !Array.isArray(s.data) || !s.data.length) {
      await C.signOut();
      return { ok: false, error: s.offline ? 'No internet connection. Try again when you are online.' : 'This is not a student account. Teachers sign in on the teacher page.' };
    }
    if (meta.user && meta.user !== id) {
      // Someone else used this device before: keep their unsent changes aside, then clear their records.
      for (const k of allKeys()) {
        if (k === TRAINER || !synced(k)) continue;
        const raw = get(k);
        if (raw != null && meta.base[k] !== hash(raw)) keepBackup(k, raw);
        del(k);
      }
      const owner = meta.trainerOwner;
      meta = blankMeta(); meta.trainerOwner = owner;
    }
    meta.user = id;
    if (!meta.trainerOwner) meta.trainerOwner = id;   // the first student on a device owns its trainer record
    meta.student = { username: s.data[0].username, name: s.data[0].display_name };
    saveMeta();
    const pulled = await pull();
    if (pulled === null) return { ok: false, error: 'Signed in, but your progress could not be fetched. Try again in a moment.' };
    ready = true;
    await push();
    return { ok: true };
  }
  async function signOut(removeFromDevice) {
    if (ready) await push();
    await C.signOut();
    if (removeFromDevice) {
      for (const k of allKeys()) {
        if (k === TRAINER || !synced(k)) continue;
        if (meta.base[k] !== hash(get(k) || '')) keepBackup(k, get(k));
        del(k);
      }
      const owner = meta.trainerOwner === meta.user ? null : meta.trainerOwner;
      meta = blankMeta(); meta.trainerOwner = owner;
    } else {
      meta.student = null;   // meta.user stays, so the next different student starts clean
    }
    saveMeta();
    ready = false;
  }

  /* ---------- page start ---------- */
  let ready = false;          // true once the account copy has been merged on this page load
  let timer = null;
  function start(run) {
    let started = false;
    const go = () => { if (!started) { started = true; try { run && run(); } catch (e) { setTimeout(() => { throw e; }); } } };
    drawBar();
    if (!C || !C.configured() || !C.session || !meta.user) { go(); return; }
    status('syncing');
    let late = false;
    const wait = setTimeout(() => { late = true; status('offline'); go(); }, START_WAIT);
    pull().then(res => {
      clearTimeout(wait);
      if (late) return;              // the page already started from the device copy; no merging now
      if (res === null) { status(C.session ? 'offline' : 'signedout'); go(); return; }
      ready = true; go();
      push(); loop();
    }, () => { clearTimeout(wait); if (!late) { status('offline'); go(); } });
  }
  function loop() {
    if (timer) return;
    timer = setInterval(() => { push(); }, EVERY);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push({ keepalive: true }); });
    root.addEventListener('pagehide', () => push({ keepalive: true }));
  }

  /* ---------- account bar and dialogs ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let bar = null, state = 'idle';
  function ago(t) {
    if (!t) return '';
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return new Date(t).toLocaleDateString();
  }
  function status(s) { state = s; drawBar(); }
  function drawBar() {
    if (typeof document === 'undefined' || !C || !C.configured()) return;
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'acct';
      bar.id = 'acctBar';
      const top = document.querySelector('header.top');
      if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
      bar.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.act === 'in') openSignIn();
        if (b.dataset.act === 'out') openSignOut();
      });
    }
    if (!C.session || !meta.user || !meta.student) {
      bar.innerHTML = '<span class="acct-text">Have a student account? Sign in to keep your progress on every device.</span> <button class="btn small" data-act="in">Sign in</button>';
      return;
    }
    const who = esc(meta.student.name || meta.student.username);
    const words = {
      syncing: 'Fetching your progress…',
      saving: 'Saving to your account…',
      saved: 'Saved to your account ' + ago(meta.lastSync),
      offline: 'Saved on this device. It goes to your account when you are back online.',
      signedout: 'Signed out. Sign in again to keep saving to your account.',
      idle: meta.lastSync ? 'Saved to your account ' + ago(meta.lastSync) : ''
    };
    const signedOut = state === 'signedout' || !C.session;
    bar.innerHTML = '<span class="acct-text"><b>' + who + '</b> · ' + esc(words[state] || '') + '</span> ' +
      (signedOut ? '<button class="btn small" data-act="in">Sign in</button>' : '<button class="btn small" data-act="out">Sign out</button>');
  }
  function dialog(html) {
    const d = document.createElement('dialog');
    d.className = 'acct-dialog';
    d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove());
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    return d;
  }
  function openSignIn() {
    const d = dialog(
      '<form method="dialog" class="acct-form">' +
      '<h2>Sign in</h2>' +
      '<p class="lead">Use the username and password your teacher gave you.</p>' +
      '<label class="field-label" for="acctUser">Username</label>' +
      '<input id="acctUser" type="text" class="name" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" required>' +
      '<label class="field-label" for="acctPass">Password</label>' +
      '<input id="acctPass" type="password" class="name" autocomplete="current-password" maxlength="72" required>' +
      '<p class="acct-err" id="acctErr" role="alert"></p>' +
      '<div class="actions"><button class="btn primary" id="acctGo" value="go">Sign in</button><button class="btn" value="cancel" formnovalidate>Cancel</button></div>' +
      '</form>');
    const err = d.querySelector('#acctErr'), go = d.querySelector('#acctGo');
    d.querySelector('form').addEventListener('submit', async e => {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      go.disabled = true; err.textContent = 'Signing in…';
      const r = await signIn(d.querySelector('#acctUser').value, d.querySelector('#acctPass').value);
      if (!r.ok) { go.disabled = false; err.textContent = r.error; return; }
      err.textContent = 'Signed in. Loading your progress…';
      location.reload();
    });
    setTimeout(() => d.querySelector('#acctUser').focus(), 30);
  }
  function openSignOut() {
    const d = dialog(
      '<form method="dialog" class="acct-form">' +
      '<h2>Sign out</h2>' +
      '<p class="lead">Your progress stays in your account either way.</p>' +
      '<div class="actions acct-col">' +
      '<button class="btn primary" value="keep">Sign out, keep my progress on this device</button>' +
      '<button class="btn" value="remove">Sign out and remove my progress from this device</button>' +
      '<button class="btn" value="cancel">Cancel</button></div>' +
      '<p class="acct-err" id="acctErr" role="alert"></p>' +
      '</form>');
    d.querySelector('form').addEventListener('submit', async e => {
      const v = e.submitter && e.submitter.value;
      if (!v || v === 'cancel') return;
      e.preventDefault();
      for (const b of d.querySelectorAll('button')) b.disabled = true;
      d.querySelector('#acctErr').textContent = 'Saving and signing out…';
      await signOut(v === 'remove');
      location.reload();
    });
  }

  root.MHSync = {
    start, signIn, signOut, push, pull, scan, hash,
    get meta() { return meta; }, get ready() { return ready; }, get state() { return state; },
    _reset() { meta = loadMeta(); ready = false; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
