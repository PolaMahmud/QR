/* Maths Hub accounts: a small client for Supabase sign-in, tables and the admin function.
   No library needed, so pages still open offline. The sign-in is kept under mhAuth.v1,
   outside the mathsHub.* keys, so it is never put in a backup file or synced. */
(function (root) {
  'use strict';
  const CFG = root.MH_CLOUD || {};
  const AUTH_KEY = root.MH_AUTH_KEY || 'mhAuth.v1';   // the teacher page keeps its own sign-in
  const TIMEOUT = 8000;

  const configured = () => !!(CFG.url && CFG.key);
  const base = () => String(CFG.url || '').replace(/\/+$/, '');

  function loadSession() {
    try { const s = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); return s && s.access_token ? s : null; }
    catch (e) { return null; }
  }
  function saveSession(s) {
    try {
      if (s) localStorage.setItem(AUTH_KEY, JSON.stringify(s));
      else localStorage.removeItem(AUTH_KEY);
    } catch (e) {}
  }
  let session = loadSession();

  async function call(path, opts) {
    opts = opts || {};
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), opts.timeout || TIMEOUT) : null;
    try {
      const res = await fetch(base() + path, {
        method: opts.method || 'GET',
        headers: Object.assign({ apikey: CFG.key, 'Content-Type': 'application/json' }, opts.headers || {}),
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: ctl ? ctl.signal : undefined,
        keepalive: !!opts.keepalive
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
      return { ok: res.ok, status: res.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: null, offline: true };
    } finally { if (timer) clearTimeout(timer); }
  }

  function keep(data) {
    const now = Math.floor(Date.now() / 1000);
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || (now + (data.expires_in || 3600)),
      user: { id: data.user && data.user.id, email: data.user && data.user.email }
    };
    saveSession(session);
    return session;
  }

  function errorText(r) {
    if (r.offline) return 'No internet connection. Try again when you are online.';
    const d = r.data || {};
    const code = d.error_code || d.code || d.error;
    if (code === 'invalid_credentials' || code === 'invalid_grant') return 'That username or password is not right.';
    if (code === 'user_banned') return 'This account is switched off. Ask your teacher.';
    return d.msg || d.message || d.error_description || d.error || ('Something went wrong (' + r.status + ').');
  }

  async function signInEmail(email, password) {
    if (!configured()) return { ok: false, error: 'Accounts are not set up yet.' };
    const r = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: String(email).trim(), password } });
    if (!r.ok || !r.data || !r.data.access_token) return { ok: false, error: errorText(r) };
    return { ok: true, session: keep(r.data) };
  }
  function usernameOK(u) { return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(u); }
  function studentEmail(username) { return String(username).trim().toLowerCase() + '@' + (CFG.studentDomain || 'students.example.com'); }
  async function signInStudent(username, password) {
    const u = String(username || '').trim().toLowerCase();
    if (!usernameOK(u)) return { ok: false, error: 'Usernames are 3 to 30 letters or numbers, as your teacher gave them.' };
    return signInEmail(studentEmail(u), password);
  }

  let refreshing = null;
  // A fresh access token, or null when signed out. Offline keeps the session for later.
  async function token() {
    if (!session) return null;
    const now = Math.floor(Date.now() / 1000);
    if (session.expires_at - 60 > now) return session.access_token;
    if (!refreshing) {
      refreshing = (async () => {
        const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } });
        if (r.ok && r.data && r.data.access_token) { keep(r.data); return session.access_token; }
        if (!r.offline && r.status >= 400 && r.status < 500) { session = null; saveSession(null); }
        return null;
      })().finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  async function rest(path, opts) {
    opts = Object.assign({}, opts || {});
    const t = await token();
    if (!t) return { ok: false, status: 401, data: null, signedOut: !session };
    opts.headers = Object.assign({ Authorization: 'Bearer ' + t }, opts.headers || {});
    return call('/rest/v1/' + path, opts);
  }

  async function fn(name, body, opts) {
    opts = opts || {};
    const headers = {};
    if (!opts.anonymous) {
      const t = await token();
      if (!t) return { ok: false, status: 401, data: { error: 'Please sign in again.' } };
      headers.Authorization = 'Bearer ' + t;
    }
    return call('/functions/v1/' + name, { method: 'POST', body, headers, timeout: 20000 });
  }

  async function signOut() {
    const t = session && session.access_token;
    session = null; saveSession(null);
    if (t && configured()) await call('/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t }, timeout: 4000 });
  }

  root.MHCloud = {
    AUTH_KEY,
    configured,
    get session() { return session; },
    get userId() { return session && session.user ? session.user.id : null; },
    signInEmail, signInStudent, studentEmail, usernameOK, token, rest, fn, signOut, errorText
  };
})(typeof window !== 'undefined' ? window : globalThis);
