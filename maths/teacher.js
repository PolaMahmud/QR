/* Maths Hub teacher page: first-time setup, sign in, add students, reset passwords,
   switch accounts off and on, and see where each student is. Accounts are made by the
   mh-admin function on the server; this page never holds the server's secret key. */
(function () {
  'use strict';
  const C = window.MHCloud;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const STRAND_SHORT = { found: 'Facts', number: 'Number', algebra: 'Algebra', geometry: 'Geometry', stats: 'Stats' };
  const SCREENS = ['signin', 'setup', 'dash'];
  let teacher = null, students = [];

  function show(id) { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); }
  function fnError(r) {
    if (r.offline) return 'No internet connection. Try again when you are online.';
    return (r.data && (r.data.error || r.data.message)) || ('Something went wrong (' + r.status + ').');
  }
  function ago(iso) {
    if (!iso) return 'Not yet';
    const t = new Date(iso).getTime(), s = Math.round((Date.now() - t) / 1000);
    if (s < 90) return 'Just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    const d = Math.round(s / 86400);
    return d === 1 ? 'Yesterday' : d + ' days ago';
  }
  // Easy-to-read passwords: two words and a number, like "river-47-maple".
  const WORDS = ['apple', 'river', 'maple', 'tiger', 'cloud', 'lemon', 'piano', 'comet', 'otter', 'mango', 'cedar', 'falcon', 'pebble', 'rocket', 'meadow', 'harbor', 'violet', 'walnut', 'zebra', 'sunny', 'orbit', 'canyon', 'breeze', 'koala'];
  function newPassword() {
    const r = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    return WORDS[r(WORDS.length)] + '-' + (10 + r(90)) + '-' + WORDS[r(WORDS.length)];
  }
  function suggestUsername(name) {
    const parts = String(name).toLowerCase().normalize('NFKD').replace(/[^\w\s.-]/g, '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    let u = parts[0] + (parts[1] ? '.' + parts[1][0] : '');
    u = u.replace(/[^a-z0-9._-]/g, '');
    return u.length >= 3 ? u.slice(0, 30) : (u + '123').slice(0, 30);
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

  /* ---------- who is signed in ---------- */
  async function boot() {
    if (!C.configured()) { $('notSetUp').classList.remove('hidden'); show(null); return; }
    if (!C.session) { show('signin'); drawWho(); return; }
    const r = await C.rest('mh_teachers?select=user_id,name&user_id=eq.' + enc(C.userId));
    if (r.ok && Array.isArray(r.data) && r.data.length) { teacher = r.data[0]; drawWho(); show('dash'); await loadRoster(); return; }
    if (r.offline) { $('listLead').textContent = 'No internet connection.'; show('dash'); return; }
    await C.signOut(); show('signin'); drawWho();
    $('signinErr').textContent = 'That account is not a teacher account.';
  }
  function drawWho() {
    $('who').innerHTML = teacher ? '<span class="hint-text">' + esc(teacher.name || 'Teacher') + '</span> <button class="btn small" id="outBtn">Sign out</button>' : '';
    const b = $('outBtn');
    if (b) b.onclick = async () => { await C.signOut(); teacher = null; drawWho(); show('signin'); };
  }

  $('signinForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('signinBtn').disabled = true; $('signinErr').textContent = 'Signing in…';
    const r = await C.signInEmail($('tEmail').value, $('tPass').value);
    $('signinBtn').disabled = false;
    if (!r.ok) { $('signinErr').textContent = r.error; return; }
    $('signinErr').textContent = ''; $('tPass').value = '';
    await boot();
  });
  $('toSetup').onclick = () => show('setup');
  $('backToSignin').onclick = () => show('signin');
  $('setupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('setupErr');
    if ($('sPass').value !== $('sPass2').value) { err.textContent = 'The two passwords are not the same.'; return; }
    $('setupBtn').disabled = true; err.textContent = 'Creating the teacher account…';
    const r = await C.fn('mh-admin', { action: 'setup-teacher', code: $('sCode').value.trim(), name: $('sName').value.trim(), email: $('sEmail').value.trim(), password: $('sPass').value }, { anonymous: true });
    if (!r.ok) { $('setupBtn').disabled = false; err.textContent = fnError(r); return; }
    const s = await C.signInEmail($('sEmail').value, $('sPass').value);
    $('setupBtn').disabled = false;
    for (const id of ['sCode', 'sPass', 'sPass2']) $(id).value = '';
    if (!s.ok) { err.textContent = 'The account is ready. Sign in with it: ' + s.error; show('signin'); return; }
    err.textContent = '';
    await boot();
  });

  /* ---------- students ---------- */
  async function loadRoster() {
    $('listLead').textContent = 'Loading…';
    const s = await C.rest('mh_students?select=user_id,username,display_name,active,created_at&order=display_name.asc');
    if (!s.ok) { $('listLead').textContent = s.offline ? 'No internet connection.' : fnError(s); return; }
    students = s.data || [];
    const byId = {};
    for (const st of students) { byId[st.user_id] = st; st.last = null; st.modules = 0; st.profile = null; }
    if (students.length) {
      const ids = students.map(st => st.user_id).join(',');
      const rec = await C.rest('mh_records?select=user_id,key,updated_at&user_id=in.(' + ids + ')');
      for (const r of (rec.ok && rec.data) || []) {
        const st = byId[r.user_id]; if (!st) continue;
        if (!st.last || r.updated_at > st.last) st.last = r.updated_at;
        if (/^mathsHub\.(?!profile\.)[\w-]+\.v1$/.test(r.key)) st.modules++;
      }
      const prof = await C.rest('mh_records?select=user_id,raw&key=eq.mathsHub.profile.v1&user_id=in.(' + ids + ')');
      for (const r of (prof.ok && prof.data) || []) {
        const st = byId[r.user_id]; if (!st) continue;
        try { st.profile = MH.normalizeProfile(JSON.parse(r.raw)); } catch (e) {}
      }
    }
    drawRoster();
  }
  function levelsText(p) {
    if (!p) return '<span class="hint-text">No progress yet</span>';
    const lv = MH.strandLevels(p);
    const parts = [];
    for (const k of ['found', 'number', 'algebra', 'geometry', 'stats']) {
      const i = lv[k];
      parts.push(esc(STRAND_SHORT[k]) + ' ' + (i ? esc(MH.LEVEL_SHORT[MH.LEVELS[i - 1]]) : '–'));
    }
    return parts.join('<br>');
  }
  function drawRoster() {
    const active = students.filter(s => s.active).length;
    $('listLead').textContent = students.length ? `${students.length} student${students.length === 1 ? '' : 's'}, ${active} with the account switched on.` : 'No students yet. Add one above.';
    if (!students.length) { $('roster').innerHTML = ''; return; }
    let h = '<thead><tr><th>Student</th><th>Last saved</th><th>Levels</th><th>Modules</th><th></th></tr></thead><tbody>';
    for (const s of students) {
      h += '<tr' + (s.active ? '' : ' class="off"') + '>' +
        '<td><b>' + esc(s.display_name || s.username) + '</b><br><span class="hint-text">' + esc(s.username) + (s.active ? '' : ' · switched off') + '</span></td>' +
        '<td>' + esc(ago(s.last)) + '</td>' +
        '<td class="lv">' + levelsText(s.profile) + '</td>' +
        '<td>' + s.modules + '</td>' +
        '<td class="acts"><button class="btn small" data-act="pass" data-id="' + esc(s.user_id) + '">New password</button> ' +
        '<button class="btn small' + (s.active ? ' danger' : '') + '" data-act="active" data-id="' + esc(s.user_id) + '">' + (s.active ? 'Switch off' : 'Switch on') + '</button></td></tr>';
    }
    $('roster').innerHTML = h + '</tbody>';
  }
  $('roster').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const st = students.find(s => s.user_id === b.dataset.id); if (!st) return;
    if (b.dataset.act === 'pass') resetPassword(st);
    if (b.dataset.act === 'active') toggleActive(st);
  });
  function resetPassword(st) {
    const d = dialog('<form method="dialog" class="acct-form"><h2>New password for ' + esc(st.display_name || st.username) + '</h2>' +
      '<label class="field-label" for="rPass">New password</label>' +
      '<div class="row"><input id="rPass" type="text" class="name" maxlength="72" spellcheck="false" required> <button class="btn small" type="button" id="rNew">New password</button></div>' +
      '<p class="acct-err" id="rErr" role="alert"></p>' +
      '<div class="actions"><button class="btn primary" value="go">Save password</button><button class="btn" value="cancel" formnovalidate>Cancel</button></div></form>');
    const inp = d.querySelector('#rPass'); inp.value = newPassword();
    d.querySelector('#rNew').onclick = () => { inp.value = newPassword(); };
    d.querySelector('form').addEventListener('submit', async e => {
      if (e.submitter && e.submitter.value === 'cancel') return;
      e.preventDefault();
      const err = d.querySelector('#rErr'); err.textContent = 'Saving…';
      const r = await C.fn('mh-admin', { action: 'reset-password', user_id: st.user_id, password: inp.value });
      if (!r.ok) { err.textContent = fnError(r); return; }
      err.textContent = 'Saved. Give ' + (st.display_name || st.username) + ' the new password: ' + inp.value;
      for (const b of d.querySelectorAll('button[value="go"], #rNew')) b.remove();
      d.querySelector('button[value="cancel"]').textContent = 'Done';
    });
  }
  async function toggleActive(st) {
    const r = await C.fn('mh-admin', { action: 'set-active', user_id: st.user_id, active: !st.active });
    if (!r.ok) { $('listLead').textContent = fnError(r); return; }
    st.active = !st.active; drawRoster();
  }

  /* ---------- add a student ---------- */
  let userTouched = false;
  $('aName').addEventListener('input', () => { if (!userTouched) $('aUser').value = suggestUsername($('aName').value); });
  $('aUser').addEventListener('input', () => { userTouched = true; $('aUser').value = $('aUser').value.toLowerCase().replace(/\s/g, ''); });
  $('newPass').onclick = () => { $('aPass').value = newPassword(); };
  $('aPass').value = newPassword();
  $('addForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('aName').value.trim(), user = $('aUser').value.trim().toLowerCase(), pass = $('aPass').value;
    const err = $('addErr');
    if (!C.usernameOK(user)) { err.textContent = 'Usernames are 3 to 30 small letters, numbers, dots, dashes or underscores, starting with a letter or number.'; return; }
    if (pass.length < 8) { err.textContent = 'Passwords need at least 8 characters.'; return; }
    $('addBtn').disabled = true; err.textContent = 'Adding…';
    const r = await C.fn('mh-admin', { action: 'create-student', username: user, display_name: name, password: pass });
    $('addBtn').disabled = false;
    if (!r.ok) { err.textContent = fnError(r); return; }
    err.textContent = '';
    const done = $('addDone');
    done.innerHTML = '<b>' + esc(name) + '</b> can now sign in on the Maths Hub.<br>Username: <b>' + esc(user) + '</b><br>Password: <b>' + esc(pass) + '</b>';
    done.classList.remove('hidden');
    $('aName').value = ''; $('aUser').value = ''; userTouched = false; $('aPass').value = newPassword();
    await loadRoster();
  });

  boot();
})();
