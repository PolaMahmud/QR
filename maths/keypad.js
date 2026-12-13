/* One on-screen keypad for every page (hub placement, mental arithmetic, modules and the trainer test copy).
   The digits are always in the trainer's order: 1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 OK, so students build one habit.
   Extra keys (minus, point, fraction bar, x, y, power, brackets, plus, equals) sit in a row above the digits
   and change with the question. Every button carries data-k; pages listen for clicks on the keypad. */
(function (root) {
  'use strict';
  const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
  const LABEL = { del: '⌫', ok: 'OK', '^': 'xⁿ', '−': '−', '/': '/' };
  const ARIA = { del: 'Delete', ok: 'Check', '^': 'Power', '−': 'Minus', '/': 'Fraction bar', '.': 'Decimal point', '(': 'Open bracket', ')': 'Close bracket', '+': 'Plus', '=': 'Equals' };
  // Sets of extra keys by kind of answer.
  const SETS = {
    none: [],
    num: ['−', '.'],
    frac: ['−', '/', '.'],
    expr: ['x', '^', '(', ')', '+', '−', '/'],
    exprY: ['x', 'y', '^', '(', ')', '+', '−', '/'],
    eq: ['x', '^', '(', ')', '+', '−', '=', '/'],
    eqY: ['x', 'y', '^', '(', ')', '+', '−', '='],
  };
  const btn = k => `<button type="button" data-k="${k}"${k === 'ok' ? ' class="go" id="okKey"' : ''} aria-label="${ARIA[k] || k}">${LABEL[k] || k}</button>`;
  function render(el, extras) {
    const ex = Array.isArray(extras) ? extras : (SETS[extras] || SETS.none);
    const okText = el.querySelector('#okKey') ? el.querySelector('#okKey').textContent : 'OK';
    el.innerHTML = (ex.length ? `<div class="kp-extra">${ex.map(btn).join('')}</div>` : '') + `<div class="kp-dig">${DIGITS.map(btn).join('')}</div>`;
    el.dataset.set = Array.isArray(extras) ? ex.join(' ') : extras;
    if (okText !== 'OK') el.querySelector('#okKey').textContent = okText;
  }
  // Pages mark their keypad with data-keys="num" (or another set); it is drawn as soon as this script runs.
  function mountAll() { for (const el of document.querySelectorAll('.keypad[data-keys]')) render(el, el.dataset.keys); }
  // Typing on the page's answer box: which keys of a set type a character, and how the minus key behaves.
  // For a number answer the minus key turns the sign on and off; in algebra it types a minus.
  function press(input, k, set, max) {
    const algebra = /^(expr|eq)/.test(set || '');
    if (k === 'del') { input.value = input.value.slice(0, -1); return; }
    if (k === '−' && !algebra) { input.value = input.value.startsWith('−') ? input.value.slice(1) : '−' + input.value; return; }
    if (!algebra && (k === '.' || k === '/') && input.value.includes(k)) return;
    if (input.value.length < (max || (algebra ? 40 : 14))) input.value += k;
  }
  root.MHKeypad = { DIGITS, SETS, render, mountAll, press };
  if (typeof document !== 'undefined') mountAll();
})(typeof window !== 'undefined' ? window : globalThis);
