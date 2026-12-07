const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../extension/src/engine.js');
const L = require('../../extension/src/license.js');

const sn = (shortcut, body, createdAt = 0) => ({ id: shortcut, shortcut, body, title: '', createdAt });

test('findMatch: matches at end of text after boundary', () => {
  const list = [sn('/hi', 'Hello')];
  assert.equal(E.findMatch('/hi', list).shortcut, '/hi');
  assert.equal(E.findMatch('say /hi', list).shortcut, '/hi');
  assert.equal(E.findMatch('(/hi', list).shortcut, '/hi');
  assert.equal(E.findMatch('a/hi', list), null, 'no match inside a word');
  assert.equal(E.findMatch('/hi there', list), null);
  assert.equal(E.findMatch('', list), null);
});

test('findMatch: longest shortcut wins; Korean shortcuts work', () => {
  const list = [sn(';a', 'A'), sn(';addr', 'ADDR'), sn('ㅎㅇ;', '안녕하세요')];
  assert.equal(E.findMatch('x ;addr', list).shortcut, ';addr');
  assert.equal(E.findMatch('고객님 ㅎㅇ;', list).shortcut, 'ㅎㅇ;');
});

test('activeSnippets: free plan limited to first N by creation', () => {
  const many = Array.from({ length: 20 }, (_, i) => sn('/s' + i, 'b', 20 - i));
  const free = E.activeSnippets(many, false);
  assert.equal(free.length, E.FREE_SNIPPET_LIMIT);
  assert.equal(free[0].shortcut, '/s19'); // oldest first
  assert.equal(E.activeSnippets(many, true).length, 20);
});

test('validateShortcut: errors and prefix warnings', () => {
  const list = [sn('/addr', 'x'), sn('/a', 'y')];
  assert.deepEqual(E.validateShortcut('', list).errors, ['empty']);
  assert.ok(E.validateShortcut('/a b', list).errors.includes('whitespace'));
  assert.ok(E.validateShortcut('/addr', list).errors.includes('duplicate'));
  assert.equal(E.validateShortcut('/addr', list, '/addr').ok, true, 'editing itself is fine');
  const w = E.validateShortcut('/ad', list).warnings.map((x) => x.code);
  assert.ok(w.includes('prefix_of') && w.includes('has_prefix'));
  assert.ok(E.validateShortcut('x'.repeat(40), []).errors.includes('too_long'));
});

test('render: dates, offsets, formats and Korean weekday', () => {
  const now = new Date(2026, 11, 7, 9, 5, 3); // Mon 2026-12-07 09:05:03
  assert.equal(E.render('{date}', { now }).text, '2026-12-07');
  assert.equal(E.render('{date+3:M월 D일 (ddd)}', { now, lang: 'ko' }).text, '12월 10일 (목)');
  assert.equal(E.render('{date-7:YY.MM.DD}', { now }).text, '26.11.30');
  assert.equal(E.render('{time}', { now }).text, '09:05');
  assert.equal(E.render('{time:HH:mm:ss}', { now }).text, '09:05:03');
  assert.equal(E.render('{date+25:YYYY-MM-DD}', { now }).text, '2027-01-01', 'crosses year');
  assert.equal(E.render('{date:ddd}', { now, lang: 'en' }).text, 'Mon');
});

test('render: cursor, escapes, unknown tokens', () => {
  const r = E.render('Hi {cursor}!', {});
  assert.equal(r.text, 'Hi !');
  assert.equal(r.cursor, 3);
  assert.equal(E.render('no cursor', {}).cursor, 9);
  assert.equal(E.render('{{literal}}', {}).text, '{literal}');
  assert.equal(E.render('{unknown} {name}', {}).text, '{unknown} {name}');
  assert.equal(E.render('a{cursor}b{cursor}c', {}).cursor, 1, 'first cursor wins');
});

test('parseFields + render with values/defaults; fields disabled for free', () => {
  const body = '{input:고객명}님, 주문번호 {input:주문번호=미확인} 확인했습니다. {input:고객명}님 감사합니다.';
  const fields = E.parseFields(body);
  assert.deepEqual(fields.map((f) => f.label), ['고객명', '주문번호']);
  assert.equal(fields[1].def, '미확인');
  const r = E.render(body, { values: { 고객명: '김소미' } });
  assert.equal(r.text, '김소미님, 주문번호 미확인 확인했습니다. 김소미님 감사합니다.');
  const free = E.render(body, { values: { 고객명: 'X' }, allowFields: false });
  assert.equal(free.text, '님, 주문번호  확인했습니다. 님 감사합니다.');
  // value containing braces is not re-interpreted
  assert.equal(E.render('{input:a}', { values: { a: '{date}' } }).text, '{date}');
});

test('sanitizeImport: drops malformed and duplicates, accepts wrapper object', () => {
  const out = E.sanitizeImport({
    snippets: [
      { shortcut: '/a', body: 'A' },
      { shortcut: '/a', body: 'dup' },
      { shortcut: 'has space', body: 'x' },
      { shortcut: 5, body: 'x' },
      null,
      { shortcut: ' /b ', body: 'B', title: 'T' },
    ],
  });
  assert.deepEqual(out.map((s) => s.shortcut), ['/a', '/b']);
  assert.ok(out.every((s) => s.id && s.createdAt));
  assert.throws(() => E.sanitizeImport({ nope: 1 }), /invalid_format/);
});

// ---------- license ----------
const resp = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

test('license: granted / revoked / not found / network error', async () => {
  assert.equal((await L.validateWithPolar('K', async () => resp(200, { status: 'granted' }))).status, 'granted');
  assert.equal((await L.validateWithPolar('K', async () => resp(200, { status: 'revoked' }))).status, 'revoked');
  assert.equal((await L.validateWithPolar('K', async () => resp(404, {}))).status, 'invalid');
  assert.equal((await L.validateWithPolar('K', async () => { throw new Error('x'); })).status, 'error');
  assert.equal((await L.validateWithPolar('K', async () => resp(500, {}))).status, 'error');
  assert.equal((await L.validateWithPolar('  ', async () => resp(200, {}))).status, 'invalid');
  const expired = await L.validateWithPolar('K', async () => resp(200, { status: 'granted', expires_at: '2000-01-01T00:00:00Z' }));
  assert.equal(expired.status, 'invalid');
});

test('license: sends key + org id as JSON POST', async () => {
  let seen;
  await L.validateWithPolar(' KEY-1 ', async (url, init) => { seen = { url, init }; return resp(200, { status: 'granted' }); });
  assert.match(seen.url, /\/v1\/customer-portal\/license-keys\/validate$/);
  assert.equal(seen.init.method, 'POST');
  assert.equal(JSON.parse(seen.init.body).key, 'KEY-1');
});

test('license: isPro, grace period, applyResult keeps state on error', () => {
  const now = Date.now();
  const ok = L.applyResult(null, 'K', { status: 'granted' }, now);
  assert.equal(L.isPro(ok, now), true);
  assert.equal(L.isPro(ok, now + 50 * 864e5), false, 'beyond offline grace');
  const kept = L.applyResult(ok, 'K', { status: 'error', reason: 'network' }, now + 1000);
  assert.equal(L.isPro(kept, now + 1000), true);
  const revoked = L.applyResult(ok, 'K', { status: 'revoked' }, now);
  assert.equal(L.isPro(revoked, now), false);
  assert.equal(L.needsRevalidation(ok, now + 15 * 864e5), true);
  assert.equal(L.needsRevalidation(ok, now + 1000), false);
  assert.equal(L.isPro(null), false);
});
