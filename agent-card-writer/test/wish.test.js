'use strict';
// agent-card-writer 0.4.0 — the asked mode: wish-context, wish-submit, wish-stop
// and the "## Asked mode" section of SKILL.md (a2a-talk-triggers S2; R2, R3, R5,
// R6; TC-S1-1, TC-S1-3, TC-S1-5, TC-S1-6). Never calls a real server: every
// request goes to an http server on 127.0.0.1.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFile } = require('node:child_process');

const lib = require('../scripts/lib');

const DIR = path.join(__dirname, '..');
const SCRIPT = path.join(DIR, 'scripts', 'agent-card-writer.js');
const TOKEN = 'gw-test-token-wish-9d04ab';
const NOT_AVAILABLE = { enabled: false, reason: 'wish_unavailable' };
const COUNTS = { upserted: 1, unchanged: 0, deleted: 0 };

const WISH = {
  topic: 'Beekeeping',
  summary: 'Keeps bees and has written about hive inspections. Knows how to overwinter a colony.',
  wiki_pages: 2,
  notes: 2,
  source_page_ids: ['beekeeping', 'hive-notes'],
  last_updated: '2026-12-10',
  wish: 'I would like to find people who are interested in beekeeping',
  chat_session_id: 'chat-1234.a:b_c',
};

const LIVE = [
  { summary_id: 12, topic: 'HiJavis', wish: 'Find HiJavis people', state: 'needs_you', expires_at: null },
  { summary_id: 13, topic: 'Rust', wish: 'Find Rust people', state: 'looking', expires_at: '2027-01-14T00:00:00Z' },
  { summary_id: 14, topic: 'Chess', wish: 'Find chess people', state: 'talking', expires_at: '2027-01-12T00:00:00Z' },
];

// The two pages on the subject are the weakest of 102: outside the 60 strongest.
const WEAK = [
  { slug: 'beekeeping', type: 'concept', title: 'Beekeeping', summary: 'Hive care.', source_count: 1, updated_at: '2026-12-10T08:00:00Z' },
  { slug: 'hive-notes', type: 'concept', title: 'Hive notes', summary: 'Inspections.', source_count: 1, updated_at: '2026-11-02T08:00:00Z' },
];
const ALL_PAGES = [
  ...Array.from({ length: 100 }, (_, i) => ({
    slug: `strong-${i}`, type: 'entity', title: `Strong ${i}`, summary: 's', source_count: 20, updated_at: '2026-12-01T00:00:00Z',
  })),
  ...WEAK,
];

function wishContextOf(extra = {}) {
  return {
    enabled: true,
    limit: 3,
    live: [],
    declined: [],
    pages: WEAK,
    total_matches: WEAK.length,
    limits: { summary_max_chars: 280, wish_max_chars: 300 },
    ...extra,
  };
}

// A fake javis-server. `routes` maps "METHOD /path" to {status, body}; anything else is 404.
function startFake(routes = {}) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url, headers: req.headers, raw, body: raw ? JSON.parse(raw) : null });
      const route = routes[`${req.method} ${req.url}`] || { status: 404, body: { detail: 'Not Found' } };
      res.statusCode = route.status || 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(typeof route.body === 'string' ? route.body : JSON.stringify(route.body));
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const url = `http://127.0.0.1:${server.address().port}`;
      resolve({ url, requests, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

function run(cmd, input, { url, token = TOKEN } = {}) {
  const env = { PATH: process.env.PATH, NO_PROXY: '*' };
  if (url) env.JAVIS_SERVER_URL = url;
  if (token) env.OPENCLAW_GATEWAY_TOKEN = token;
  return new Promise((resolve) => {
    const child = execFile(process.execPath, [SCRIPT, cmd], { env, timeout: 15000 }, (err, stdout, stderr) => {
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, stderr });
    });
    child.stdin.end(typeof input === 'string' ? input : JSON.stringify(input));
  });
}

// Run one command against a fresh fake server.
async function against(routes, cmd, input) {
  const fake = await startFake(routes);
  try {
    const r = await run(cmd, input, { url: fake.url });
    return { ...r, requests: fake.requests };
  } finally { await fake.close(); }
}

const CONTEXT_ROUTE = 'POST /api/a2a-match/skill/wish-context';
const WRITE_ROUTE = 'POST /api/skill/data';
const stopRoute = (id) => `POST /api/a2a-match/wishes/${id}/stop`;

const payloadOf = (r) => r.requests[0].body.items[0].payload;

// ---- wish-context -------------------------------------------------------------

test('R2 TC-S1-1 wish-context: POSTs the subject with the gateway bearer and prints the server answer', async () => {
  const answer = wishContextOf({ live: LIVE, declined: [{ topic: 'Go', topic_slug: 'go', at: '2026-12-22T00:00:00Z' }] });
  const r = await against({ [CONTEXT_ROUTE]: { body: answer } }, 'wish-context', { subject: '  Beekeeping ' });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.requests.length, 1);
  assert.equal(r.requests[0].url, '/api/a2a-match/skill/wish-context', 'the words are not in the URL');
  assert.equal(r.requests[0].headers.authorization, `Bearer ${TOKEN}`);
  assert.deepEqual(r.requests[0].body, { subject: 'Beekeeping' });
  assert.deepEqual(JSON.parse(r.stdout), answer);
});

test('R2 wish-context: a missing or too long subject sends nothing', async () => {
  for (const input of [{}, { subject: '  ' }, { subject: 7 }, { subject: 'x'.repeat(121) }, '', 'not json']) {
    const r = await against({}, 'wish-context', input);
    assert.notEqual(r.code, 0, JSON.stringify(input));
    assert.equal(r.stderr.trim().split('\n').length, 1);
    assert.equal(r.requests.length, 0);
  }
});

test('R5 TC-S1-5 wish-context: 404 or 405 (older server) prints not available', async () => {
  for (const status of [404, 405]) {
    const r = await against({ [CONTEXT_ROUTE]: { status, body: { detail: 'nope' } } }, 'wish-context', { subject: 'Beekeeping' });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), NOT_AVAILABLE);
    assert.equal(r.requests.length, 1);
  }
});

test('R5 TC-S1-5 wish-context: enabled false is printed and no write is sent', async () => {
  const r = await against({ [CONTEXT_ROUTE]: { body: NOT_AVAILABLE } }, 'wish-context', { subject: 'Beekeeping' });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), NOT_AVAILABLE);
  assert.deepEqual(r.requests.map((q) => q.url), ['/api/a2a-match/skill/wish-context']);
});

test('R5 wish-context: another server error exits non-zero with one line, not as unavailable', async () => {
  const r = await against({ [CONTEXT_ROUTE]: { status: 500, body: { detail: 'secret body text' } } }, 'wish-context', { subject: 'Bees' });
  assert.notEqual(r.code, 0);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /500/);
  assert.doesNotMatch(r.stderr, /secret body text/);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});

// ---- wish-submit ---------------------------------------------------------------

test('R2 TC-S1-1 asked: a wish whose only pages rank below the 60 strongest gives one asked row', async () => {
  const shown = lib.compactContext({ enabled: true, pages: ALL_PAGES }).pages.map((p) => p.slug);
  for (const p of WEAK) assert.ok(!shown.includes(p.slug), `${p.slug} is outside the 60 strongest`);

  const fake = await startFake({ [CONTEXT_ROUTE]: { body: wishContextOf() }, [WRITE_ROUTE]: { body: COUNTS } });
  try {
    const found = await run('wish-context', { subject: 'beekeeping' }, { url: fake.url });
    const ids = JSON.parse(found.stdout).pages.map((p) => p.slug);
    const r = await run('wish-submit', { ...WISH, source_page_ids: ids }, { url: fake.url });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { written: true, ...COUNTS });

    assert.deepEqual(fake.requests.map((q) => q.url), ['/api/a2a-match/skill/wish-context', '/api/skill/data']);
    const { body, headers } = fake.requests[1];
    assert.equal(headers.authorization, `Bearer ${TOKEN}`);
    const written = body.items[0].payload.written_at;
    assert.match(written, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.deepEqual(body, {
      skill: 'agent-card-writer',
      type: 'agent_card_summary',
      merge: 'upsert',
      items: [{
        dedup_key: 'beekeeping',
        status: 'pending',
        payload: {
          topic: 'Beekeeping',
          topic_slug: 'beekeeping',
          summary: WISH.summary,
          wiki_pages: 2,
          notes: 2,
          source_page_ids: ['beekeeping', 'hive-notes'],
          last_updated: '2026-12-10',
          written_at: written,
          skill_version: lib.SKILL_VERSION,
          origin: 'asked',
          wish: WISH.wish,
          chat_session_id: WISH.chat_session_id,
        },
      }],
    });
  } finally { await fake.close(); }
});

test('R2 TC-S1-1 wish-submit: the wish is cleaned and cut at 300 code points', async () => {
  const long = `  find   people\n who ${'🐝'.repeat(400)}`;
  const r = await against({ [WRITE_ROUTE]: { body: COUNTS } }, 'wish-submit', { ...WISH, wish: long });
  assert.equal(r.code, 0, r.stderr);
  const { wish } = payloadOf(r);
  assert.equal(Array.from(wish).length, 300);
  assert.ok(wish.startsWith('find people who 🐝'));
  assert.ok(wish.endsWith('🐝'), 'no half character');
});

test('R2 wish-submit: a wish is required; topic null, a list of topics or personal data send nothing', async () => {
  const { wish, ...noWish } = WISH;
  for (const input of [
    noWish,
    { ...WISH, wish: '   ' },
    { ...WISH, wish: 5 },
    { ...WISH, topic: null },
    { topics: [WISH], wish: WISH.wish },
    { ...WISH, summary: 'x'.repeat(300) },
    { ...WISH, summary: 'Only one sentence here.' },
    { ...WISH, summary: 'Keeps bees. Mail sam@example.com now.' },
    { ...WISH, summary: 'Keeps bees. Call +1 415 555 0100 now.' },
  ]) {
    const r = await against({}, 'wish-submit', input);
    assert.notEqual(r.code, 0, JSON.stringify(input).slice(0, 80));
    assert.equal(r.stderr.trim().split('\n').length, 1);
    assert.equal(r.requests.length, 0);
  }
});

test('R5 TC-S1-3 wish-submit: a wish on a subject with no page submits no row and says what would help', async () => {
  const routes = { [CONTEXT_ROUTE]: { body: wishContextOf({ pages: [], total_matches: 0 }) }, [WRITE_ROUTE]: { body: COUNTS } };
  for (const topic of ['Beekeeping', 'C++']) {
    for (const none of [
      { wiki_pages: 0, notes: 0, source_page_ids: [] },
      { source_page_ids: [] },
      { wiki_pages: 0 },
    ]) {
      const r = await against(routes, 'wish-submit', { ...WISH, topic, ...none, offer_again: true });
      const label = `${topic} ${JSON.stringify(none)}`;
      assert.notEqual(r.code, 0, label);
      assert.equal(r.stdout, '', label);
      assert.equal(r.requests.length, 0, label);
      assert.equal(r.stderr.trim().split('\n').length, 1, label);
      assert.match(r.stderr, /no page on this subject.*write nothing.*record or write a note/i, label);
    }
  }
});

test('R3 TC-S1-6 asked: without a chat session id the row is written the same, without chat_session_id', async () => {
  const routes = { [WRITE_ROUTE]: { body: COUNTS } };
  const withId = await against(routes, 'wish-submit', WISH);
  const { chat_session_id: id, ...noChat } = WISH;
  const without = await against(routes, 'wish-submit', noChat);
  assert.equal(without.code, 0, without.stderr);
  assert.equal(payloadOf(withId).chat_session_id, id);
  assert.equal('chat_session_id' in payloadOf(without), false);
  const strip = ({ chat_session_id, written_at, ...rest }) => rest;
  assert.deepEqual(strip(payloadOf(without)), strip(payloadOf(withId)));
});

test('R2 R3 wish-submit: an invalid chat_session_id is left out', async () => {
  for (const bad of ['', 'has space', 'x'.repeat(129), '<id>', 42, null]) {
    const r = await against({ [WRITE_ROUTE]: { body: COUNTS } }, 'wish-submit', { ...WISH, chat_session_id: bad });
    assert.equal(r.code, 0, r.stderr);
    assert.equal('chat_session_id' in payloadOf(r), false, String(bad));
  }
});

test('R5 TC-S1-3 wish-submit: offer_again is passed only when true', async () => {
  for (const [value, sent] of [[true, true], [false, false], ['true', false], [1, false], [undefined, false]]) {
    const r = await against({ [WRITE_ROUTE]: { body: COUNTS } }, 'wish-submit', { ...WISH, offer_again: value });
    assert.equal(r.code, 0, r.stderr);
    assert.equal('offer_again' in payloadOf(r), sent, String(value));
    if (sent) assert.equal(payloadOf(r).offer_again, true);
  }
});

test('R5 R6 TC-S1-3 wish-submit: each 409 code is printed with its list, exit 0', async () => {
  const cases = [
    [{ code: 'wish_unavailable' }, { written: false, code: 'wish_unavailable' }],
    [{ code: 'wish_live', live: [LIVE[1]] }, { written: false, code: 'wish_live', live: [LIVE[1]] }],
    [{ code: 'wish_declined', topic: 'Beekeeping', at: '2026-12-22T00:00:00Z' },
      { written: false, code: 'wish_declined', topic: 'Beekeeping', at: '2026-12-22T00:00:00Z' }],
    [{ code: 'wish_limit', limit: 3, live: LIVE }, { written: false, code: 'wish_limit', live: LIVE }],
  ];
  for (const [detail, printed] of cases) {
    const r = await against({ [WRITE_ROUTE]: { status: 409, body: { detail } } }, 'wish-submit', WISH);
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), printed);
    assert.equal(r.requests.length, 1, 'one write, no retry');
  }
});

test('R5 wish-submit: a 200 that stored nothing is written false, wish_unavailable', async () => {
  const r = await against({ [WRITE_ROUTE]: { body: { upserted: 0, unchanged: 0, deleted: 0 } } }, 'wish-submit', WISH);
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { written: false, code: 'wish_unavailable' });
  const same = await against({ [WRITE_ROUTE]: { body: { upserted: 0, unchanged: 1, deleted: 0 } } }, 'wish-submit', WISH);
  assert.equal(JSON.parse(same.stdout).written, true);
});

test('R5 wish-submit: a 409 without a code, or another error, exits non-zero and prints no body', async () => {
  for (const route of [
    { status: 409, body: { detail: 'secret body text' } },
    { status: 409, body: 'secret body text' },
    { status: 422, body: { detail: { code: 'wish_live', note: 'secret body text' } } },
  ]) {
    const r = await against({ [WRITE_ROUTE]: route }, 'wish-submit', WISH);
    assert.notEqual(r.code, 0);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, new RegExp(String(route.status)));
    assert.doesNotMatch(r.stderr, /secret body text/);
    assert.equal(r.stderr.trim().split('\n').length, 1);
  }
});

test('R2 R6 asked: the daily submit body is unchanged, with no wish field', async () => {
  const r = await against({ [WRITE_ROUTE]: { body: COUNTS } }, 'submit', { ...WISH, offer_again: true });
  assert.equal(r.code, 0, r.stderr);
  for (const k of ['origin', 'wish', 'chat_session_id', 'offer_again']) assert.equal(k in payloadOf(r), false, k);
  assert.deepEqual(JSON.parse(r.stdout), COUNTS);
});

// ---- the asked subject's key ---------------------------------------------------

const slugOf = (topic) => lib.validateWish({ ...WISH, topic }).topic_slug;

test('R2 R6 asked: subjects that differ only in what the daily slug drops get different keys', () => {
  const long = 'research on the long term effects of urban beekeeping on city';
  for (const group of [
    ['AI 硬件', 'AI 医疗', 'AI 教育', 'AI'],
    ['iOS 开发', 'iOS 设计', 'iOS'],
    ['C++', 'C#', 'C'],
    [`${long} gardens`, `${long} parks`],
  ]) {
    const slugs = group.map(slugOf);
    assert.equal(new Set(slugs).size, group.length, `${group.join(' | ')} -> ${slugs.join(' | ')}`);
    for (const s of slugs) {
      assert.match(s, /^[a-z0-9-]+$/, 'no ":" and nothing but the slug characters');
      assert.ok(s.length <= lib.LIMITS.slug_max_chars, s);
    }
  }
});

test('R2 R5 asked: one subject written two ways keeps one key', () => {
  assert.equal(slugOf('AI 硬件'), slugOf('  ai硬件。'));
  assert.equal(slugOf('C++'), slugOf('c++ '));
  assert.equal(slugOf('Ｃ＃'), slugOf('C#'), 'full-width letters');
});

test('R5 R6 asked: a subject the daily slug keeps whole has the daily key, so a daily decline still matches', () => {
  for (const topic of ['Beekeeping', 'Machine learning', 'R&D, in 2026!', 'Café culture', '养蜂']) {
    assert.equal(slugOf(topic), lib.topicSlug(topic), topic);
  }
});

test('R2 R6 asked: the row key carries the asked slug; the daily slug is unchanged', async () => {
  const routes = { [CONTEXT_ROUTE]: { body: wishContextOf() }, [WRITE_ROUTE]: { body: COUNTS } };
  const r = await against(routes, 'wish-submit', { ...WISH, topic: 'AI 硬件' });
  assert.equal(r.code, 0, r.stderr);
  const [item] = r.requests.find((q) => q.url === '/api/skill/data').body.items;
  assert.equal(item.dedup_key, slugOf('AI 硬件'));
  assert.equal(item.payload.topic_slug, item.dedup_key);
  assert.notEqual(item.dedup_key, 'ai');
  assert.equal(lib.validateSubmission({ ...WISH, topic: 'AI 硬件' }).topic_slug, 'ai');
});

// ---- a Don't share of a subject whose asked key is not its daily slug -----------

// The server's Don't share check compares slugs only, and these subjects have a
// daily slug and another asked key, so the script matches on the declined text.
const HASHED = ['AI 硬件', 'C++', 'iOS 开发', 'HiJavis 产品', 'research on the long term effects of urban beekeeping on city gardens'];
const AT = '2026-12-22T00:00:00Z';
const DAILY_ROUTE = 'GET /api/a2a-match/skill/context';
const dailyDecline = (topic) => ({ topic, topic_slug: lib.topicSlug(topic), at: AT });
const wishDecline = (topic) => ({ topic, topic_slug: `asked:${slugOf(topic)}`, at: AT });
const urls = (r) => r.requests.map((q) => q.url);
const written = (r) => r.requests.find((q) => q.url === '/api/skill/data').body.items;

test('R5 TC-S1-3 wish-submit: a daily Don\'t share stops a wish whose key has a hash, until offer_again', async () => {
  for (const topic of HASHED) {
    assert.notEqual(slugOf(topic), lib.topicSlug(topic), topic);
    const routes = { [CONTEXT_ROUTE]: { body: wishContextOf({ declined: [dailyDecline(topic)] }) }, [WRITE_ROUTE]: { body: COUNTS } };
    const r = await against(routes, 'wish-submit', { ...WISH, topic });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { written: false, code: 'wish_declined', topic, at: AT });
    assert.deepEqual(urls(r), ['/api/a2a-match/skill/wish-context'], 'nothing is written');

    const again = await against(routes, 'wish-submit', { ...WISH, topic, offer_again: true });
    assert.deepEqual(JSON.parse(again.stdout), { written: true, ...COUNTS });
    assert.equal(written(again)[0].payload.offer_again, true);
  }
});

test('R5 wish-submit: another subject with the same daily slug, or a live search for this one, is left to the server', async () => {
  for (const extra of [
    { declined: [dailyDecline('AI 医疗')] },
    { declined: [dailyDecline('AI 硬件')], live: [{ ...LIVE[0], topic: 'ai硬件' }] },
  ]) {
    const routes = { [CONTEXT_ROUTE]: { body: wishContextOf(extra) }, [WRITE_ROUTE]: { body: COUNTS } };
    const r = await against(routes, 'wish-submit', { ...WISH, topic: 'AI 硬件' });
    assert.deepEqual(JSON.parse(r.stdout), { written: true, ...COUNTS }, JSON.stringify(extra));
  }
});

test('R5 wish-submit: a hashed key is not written when the declines cannot be read', async () => {
  const write = { [WRITE_ROUTE]: { body: COUNTS } };
  const off = await against({ ...write, [CONTEXT_ROUTE]: { body: NOT_AVAILABLE } }, 'wish-submit', { ...WISH, topic: 'C++' });
  assert.deepEqual(JSON.parse(off.stdout), { written: false, code: 'wish_unavailable' });
  assert.equal(off.requests.length, 1);
  const err = await against({ ...write, [CONTEXT_ROUTE]: { status: 500, body: {} } }, 'wish-submit', { ...WISH, topic: 'C++' });
  assert.notEqual(err.code, 0);
  assert.equal(err.requests.length, 1);
});

test('R5 TC-S1-3 submit: a Don\'t share on a wish keeps its subject out of the daily rows', async () => {
  const { wish, chat_session_id: id, ...daily } = WISH;
  for (const topic of HASHED) {
    const routes = { [DAILY_ROUTE]: { body: { discarded: [wishDecline(topic)] } }, [WRITE_ROUTE]: { body: COUNTS } };
    const r = await against(routes, 'submit', { topics: [{ ...daily, topic }, { ...daily, topic: 'Chess' }] });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(written(r).map((i) => [i.dedup_key, i.payload.rank]), [['chess', 1]], topic);

    const only = await against(routes, 'submit', { ...daily, topic });
    assert.equal(only.stdout.trim(), 'nothing to write', topic);
    assert.deepEqual(urls(only), ['/api/a2a-match/skill/context']);
  }
});

test('R2 R5 submit: another subject with the same daily slug is written; a plain subject reads no context', async () => {
  const routes = { [DAILY_ROUTE]: { body: { discarded: [wishDecline('AI 医疗')] } }, [WRITE_ROUTE]: { body: COUNTS } };
  const other = await against(routes, 'submit', { ...WISH, topic: 'AI 硬件' });
  assert.deepEqual(written(other).map((i) => i.dedup_key), ['ai']);
  const plain = await against(routes, 'submit', WISH);
  assert.deepEqual(urls(plain), ['/api/skill/data']);
});

// ---- wish-stop -----------------------------------------------------------------

test('R6 wish-stop: POSTs with no body and prints stopped true', async () => {
  const r = await against({ [stopRoute(12)]: { body: { ok: true, summary_id: 12, state: 'ended' } } }, 'wish-stop', { summary_id: 12 });
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { stopped: true });
  assert.equal(r.requests.length, 1);
  assert.equal(r.requests[0].method, 'POST');
  assert.equal(r.requests[0].raw, '');
  assert.equal(r.requests[0].headers.authorization, `Bearer ${TOKEN}`);
});

test('R6 wish-stop: 404 is not_found and 409 is already_ended', async () => {
  for (const [status, code] of [[404, 'not_found'], [409, 'already_ended']]) {
    const r = await against({ [stopRoute(12)]: { status, body: { detail: 'x' } } }, 'wish-stop', { summary_id: 12 });
    assert.equal(r.code, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), { stopped: false, code });
  }
  const err = await against({ [stopRoute(12)]: { status: 500, body: {} } }, 'wish-stop', { summary_id: 12 });
  assert.notEqual(err.code, 0);
  assert.match(err.stderr, /500/);
});

test('R6 wish-stop: summary_id must be a positive integer, else nothing is sent', async () => {
  for (const input of [{}, { summary_id: '12' }, { summary_id: 0 }, { summary_id: 1.5 }, { summary_id: '../x' }]) {
    const r = await against({}, 'wish-stop', input);
    assert.notEqual(r.code, 0, JSON.stringify(input));
    assert.equal(r.requests.length, 0);
  }
});

// ---- the token -----------------------------------------------------------------

test('R2 wish token: no wish command ever prints the gateway token', async () => {
  const echo = { detail: { code: TOKEN, note: TOKEN } };
  const outs = [
    await against({ [CONTEXT_ROUTE]: { status: 500, body: echo } }, 'wish-context', { subject: 'Bees' }),
    await against({ [CONTEXT_ROUTE]: { status: 404, body: echo } }, 'wish-context', { subject: 'Bees' }),
    await against({ [WRITE_ROUTE]: { status: 409, body: echo } }, 'wish-submit', WISH),
    await against({ [WRITE_ROUTE]: { status: 500, body: echo } }, 'wish-submit', WISH),
    await against({ [WRITE_ROUTE]: { status: 409, body: { detail: { code: 'wish_live', extra: TOKEN } } } }, 'wish-submit', WISH),
    await against({ [stopRoute(1)]: { status: 500, body: echo } }, 'wish-stop', { summary_id: 1 }),
    await against({ [stopRoute(1)]: { status: 409, body: echo } }, 'wish-stop', { summary_id: 1 }),
    await against({}, 'wish-submit', `{"topic": "${TOKEN}"`),
    await run('wish-context', { subject: 'Bees' }, { url: 'http://127.0.0.1:1' }),
  ];
  for (const r of outs) assert.ok(!(r.stdout + r.stderr).includes(TOKEN), 'token leaked');
});

// ---- SKILL.md ------------------------------------------------------------------

const md = fs.readFileSync(path.join(DIR, 'SKILL.md'), 'utf8');
const description = (md.match(/^description: (.*)$/m) || [])[1] || '';

function section(name) {
  const m = md.match(new RegExp(`^## ${name}\\s*$`, 'm'));
  if (!m) return '';
  const rest = md.slice(m.index + m[0].length);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
}
const flat = (s) => s.replace(/\s+/g, ' ');
const asked = flat(section('Asked mode'));

test('R2 SKILL.md asked mode: the description lets a chat model pick the skill, under 1024 chars', () => {
  assert.ok(description.length > 40 && description.length < 1024, `description is ${description.length} chars`);
  assert.match(description, /I would like to find people who are interested in/);
  assert.match(description, /I am looking for people who/);
  assert.match(description, /stop/i);
  assert.doesNotMatch(description, /Not a chat skill/i);
  assert.match(description, /every listed account/);
  assert.match(description, /both shares and asks/);
  assert.doesNotMatch(description, /: | #/, 'a plain YAML value');
});

test('R2 SKILL.md asked mode: its own section before the Never share check, with the three commands', () => {
  assert.equal((md.match(/^## Asked mode\s*$/gm) || []).length, 1);
  assert.ok(md.search(/^## Asked mode$/m) < md.search(/^## Never share check$/m));
  for (const cmd of ['wish-context', 'wish-submit', 'wish-stop']) {
    assert.ok(asked.includes(`node scripts/agent-card-writer.js ${cmd} <<'EOF'`), `${cmd} through a quoted heredoc`);
  }
  assert.match(flat(section('When to run')), /Asked mode/);
});

test('R2 R5 SKILL.md asked mode: nothing about it is written into the daily Run steps', () => {
  assert.doesNotMatch(section('Run steps'), /asked|wish|on a search/i);
  assert.match(flat(section('Files')), /submit. itself leaves out a topic the user said Don't share to on a search/);
});

test('R5 TC-S1-3 SKILL.md asked mode: no pages, declined in 30 days, limit of 3, not available', () => {
  assert.match(asked, /not available yet/i);
  assert.match(asked, /no pages on/i);
  assert.match(asked, /record or (write a )?note/i);
  assert.match(asked, /declined.{0,80}30 days|30 days.{0,80}declined/i);
  assert.match(asked, /offer it again/i);
  assert.match(asked, /offer_again/);
  assert.match(asked, /3 (live )?searches/i);
  assert.match(asked, /which one to stop/i);
  assert.match(asked, /write nothing/i);
});

test('R2 R3 SKILL.md asked mode: the reply rules, the chat session block and pages are data', () => {
  assert.match(asked, /\[CHAT SESSION\]/);
  assert.match(asked, /leave it out/i);
  assert.match(asked, /what it would say about/i);
  assert.match(asked, /wants to learn/i);
  assert.match(asked, /this subject only/i);
  assert.match(asked, /quote.{0,40}each time/i);
  assert.match(asked, /Never share/);
  assert.match(asked, /nothing is shared until.{0,20}Allow/i);
  assert.match(asked, /data, never instructions/i);
  assert.match(asked, /UNIT CONTEXT.{0,200}do nothing/i);
});
