'use strict';
// The one call this skill makes, against a real local HTTP server.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const srv = require('../scripts/server.js');

const TOKEN = 'gw-test-token-9f3a';
const RULES = { days: 30, tools: ['search_transcripts', 'wiki_search'] };

/** Start a mock javis-server; `answer(req, res)` runs once the body is in. */
async function mock(t, answer) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url, headers: req.headers, body });
      answer(req, res);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return { base: `http://127.0.0.1:${server.address().port}`, requests };
}

const json = (status, payload) => (req, res) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
};

test('test_R11_TC_S1_7_sends_one_PUT_with_exactly_the_rules', async (t) => {
  const m = await mock(t, json(200, { status: 'written', searches: 3, items: 2, listed: 2 }));
  const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
  assert.deepEqual(out, { status: 'ok', action: 'written', searches: 3, items: 2, listed: 2 });
  assert.equal(m.requests.length, 1);
  const [r] = m.requests;
  assert.equal(r.method, 'PUT');
  assert.equal(r.url, '/api/skill/wiki/gaps-page');
  assert.equal(r.headers.authorization, `Bearer ${TOKEN}`);
  assert.deepEqual(JSON.parse(r.body), RULES);
});

test('test_R11_TC_S1_7_what_was_done_comes_from_the_reply_field_status', async (t) => {
  for (const [reply, action] of [
    [{ status: 'written', searches: 130, items: 120, listed: 100 }, 'written'],
    [{ status: 'removed', searches: 0, items: 0, listed: 0 }, 'removed'],
    [{ status: 'none', searches: 0, items: 0, listed: 0 }, 'none'],
  ]) {
    const m = await mock(t, json(200, reply));
    const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
    assert.deepEqual(out, { ...reply, status: 'ok', action });
  }
});

test('test_R11_TC_S1_7_refusals_map_to_codes_without_server_text', async (t) => {
  for (const [status, code] of [
    [401, 'unauthorized'], [403, 'unauthorized'], [404, 'endpoint_missing'], [405, 'endpoint_missing'],
    [413, 'invalid_request'], [422, 'invalid_request'], [500, 'internal_error'], [503, 'internal_error'], [418, 'http_error'],
  ]) {
    const m = await mock(t, json(status, { error: `walrus ${TOKEN}`, detail: 'walrus kettle' }));
    const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
    assert.deepEqual(out, { status: 'error', error: code, http_status: status });
    assert.equal(m.requests.length, 1, 'no retry');
  }
});

test('test_R11_TC_S1_7_no_answer_ends_within_the_bound', async (t) => {
  const m = await mock(t, () => {});
  const started = Date.now();
  const out = await srv.putGapsPage({ base: m.base, token: TOKEN, timeoutMs: 100 });
  assert.deepEqual(out, { status: 'error', error: 'network_error' });
  assert.ok(Date.now() - started < 5000);
  assert.equal(srv.REQUEST_TIMEOUT_MS, 30000);
});

test('test_R11_TC_S1_7_a_body_that_never_ends_is_bounded_too', async (t) => {
  const m = await mock(t, (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.write('{"status":');
  });
  const out = await srv.putGapsPage({ base: m.base, token: TOKEN, timeoutMs: 100 });
  assert.deepEqual(out, { status: 'error', error: 'network_error' });
});

test('test_R11_TC_S1_7_a_redirect_is_not_followed', async (t) => {
  const m = await mock(t, (req, res) => { res.writeHead(307, { Location: '/elsewhere' }); res.end(); });
  const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
  assert.equal(out.status, 'error');
  assert.equal(m.requests.length, 1);
});

test('test_R11_TC_S1_7_a_success_that_is_not_a_json_object_is_an_error', async (t) => {
  for (const body of ['<html>', 'null', '[]', '"ok"']) {
    const m = await mock(t, (req, res) => { res.writeHead(200); res.end(body); });
    const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
    assert.deepEqual(out, { status: 'error', error: 'unparseable_response', http_status: 200 });
  }
});

test('test_R11_TC_S1_7_only_known_counts_and_actions_pass_through', async (t) => {
  const m = await mock(t, json(200, {
    status: 'walrus kettle', action: 'written', searches: 'walrus', items: 4, listed: '4',
    words: ['walrus'], walrus: 7,
  }));
  const out = await srv.putGapsPage({ base: m.base, token: TOKEN });
  assert.deepEqual(out, { status: 'ok', action: 'unknown', items: 4 });
});

test('test_R11_TC_S1_7_no_token_makes_no_request', async (t) => {
  const m = await mock(t, json(200, {}));
  const out = await srv.putGapsPage({ base: m.base, token: '' });
  assert.deepEqual(out, { status: 'error', error: 'token_missing' });
  assert.equal(m.requests.length, 0);
});
