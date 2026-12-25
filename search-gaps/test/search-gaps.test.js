'use strict';
// The command as the daily job runs it, and the bundle around it.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

const cli = require('../scripts/search-gaps.js');
const cron = require('../scripts/cron.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'search-gaps.js');
const TOKEN = 'gw-test-token-9f3a';
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** Run the real script in its own process; resolves its exit code and output. */
function run(args, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], { env: { PATH: process.env.PATH, ...env } });
    let output = '';
    child.stdout.on('data', (d) => { output += d; });
    child.stderr.on('data', (d) => { output += d; });
    child.on('close', (code) => resolve({ code, output }));
  });
}

async function mock(t, answer) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => { requests.push({ method: req.method, url: req.url, body }); answer(req, res); });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return { env: { JAVIS_SERVER_URL: `http://127.0.0.1:${server.address().port}`, OPENCLAW_GATEWAY_TOKEN: TOKEN }, requests };
}

test('test_R11_TC_S1_7_a_run_makes_one_request_and_prints_counts_only', async (t) => {
  const m = await mock(t, (req, res) => {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'written', searches: 3, items: 2, listed: 2, words: 'walrus kettle' }));
  });
  const { code, output } = await run(['run'], m.env);
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(output), { status: 'ok', action: 'written', searches: 3, items: 2, listed: 2 });
  assert.equal(m.requests.length, 1);
  assert.equal(m.requests[0].method, 'PUT');
  assert.deepEqual(JSON.parse(m.requests[0].body), { days: 30, tools: ['search_transcripts', 'wiki_search'] });
});

test('test_R11_TC_S1_7_every_failed_answer_exits_non_zero_without_the_token', async (t) => {
  const cases = [
    ['unauthorized', (req, res) => { res.writeHead(401); res.end(TOKEN); }],
    ['invalid_request', (req, res) => { res.writeHead(422); res.end(TOKEN); }],
    ['invalid_request', (req, res) => { res.writeHead(413); res.end(TOKEN); }],
    ['internal_error', (req, res) => { res.writeHead(500); res.end(TOKEN); }],
    ['internal_error', (req, res) => { res.writeHead(503); res.end(TOKEN); }],
    ['network_error', (req) => { req.socket.destroy(); }],
  ];
  const exits = new Set();
  for (const [error, answer] of cases) {
    const m = await mock(t, answer);
    const { code, output } = await run(['run'], m.env);
    assert.equal(JSON.parse(output).error, error);
    assert.equal(code, cli.EXIT_CODES[error]);
    assert.ok(code > 0);
    assert.ok(!output.includes(TOKEN));
    assert.equal(m.requests.length, 1);
    exits.add(code);
  }
  assert.equal(exits.size, new Set(cases.map(([error]) => error)).size, 'one exit number per code');
});

test('test_R11_TC_S1_7_a_server_that_never_answers_ends_non_zero', async (t) => {
  const m = await mock(t, () => {});
  const { out, exitCode } = await cli.runCommand(['run'], { base: m.env.JAVIS_SERVER_URL, token: TOKEN, timeoutMs: 100 });
  assert.equal(out.error, 'network_error');
  assert.equal(exitCode, cli.EXIT_CODES.network_error);
});

test('test_R11_TC_S1_7_a_token_a_header_cannot_hold_is_not_printed', async () => {
  const { code, output } = await run(['run'], { JAVIS_SERVER_URL: 'http://127.0.0.1:1', OPENCLAW_GATEWAY_TOKEN: `${TOKEN}\nx` });
  assert.ok(code > 0);
  assert.ok(!output.includes(TOKEN));
});

test('test_R11_TC_S1_7_a_missing_token_is_a_clear_error', async () => {
  const { code, output } = await run(['run'], {});
  assert.equal(JSON.parse(output).error, 'token_missing');
  assert.equal(code, cli.EXIT_CODES.token_missing);
});

test('test_R11_TC_S1_7_the_rules_cannot_be_changed_from_the_command_line', async (t) => {
  const m = await mock(t, (req, res) => { res.writeHead(200); res.end('{}'); });
  for (const args of [[], ['nope'], ['run', '--days', '1'], ['run', 'walrus'], ['schedule', '--cron', '* * * * *'], ['schedule', '--tz'], ['schedule', '--tz', '--x']]) {
    const { code, output } = await run(args, m.env);
    assert.equal(JSON.parse(output).error, 'bad_input', args.join(' '));
    assert.equal(code, cli.EXIT_CODES.bad_input);
  }
  assert.equal(m.requests.length, 0);
});

test('test_R11_TC_S1_7_schedule_registers_through_openclaw_and_calls_no_server', async () => {
  const calls = [];
  const openclaw = async (argv) => { calls.push(argv); return { code: 0, stdout: '{"jobs":[]}' }; };
  const { out, exitCode } = await cli.runCommand(['schedule', '--tz', 'Europe/Paris'], { openclaw });
  assert.equal(exitCode, 0);
  assert.equal(out.action, 'created');
  assert.deepEqual(calls.map((a) => a[1]), ['list', 'add']);
  assert.ok(calls[1].includes('Europe/Paris'));
});

test('test_R11_TC_S1_7_schedule_without_openclaw_fails_clearly', async () => {
  const started = Date.now();
  const { code, output } = await run(['schedule'], { PATH: '/nonexistent' });
  assert.ok(Date.now() - started < 10000, 'the bound does not hold the process open');
  assert.equal(JSON.parse(output).error, 'cron_failed');
  assert.equal(code, cli.EXIT_CODES.cron_failed);
});

test('test_R11_TC_S1_7_folder_name_slug_and_version_agree', () => {
  const md = read('SKILL.md');
  const front = md.match(/^---\n([\s\S]*?)\n---/)[1];
  assert.equal(path.basename(ROOT), 'search-gaps');
  assert.match(front, /^name: search-gaps$/m);
  assert.doesNotMatch(front, /metadata|routes/, 'no dispatcher route');
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, 'search-gaps');
  assert.equal(pkg.version, '0.1.0');
  assert.ok(!pkg.dependencies && !pkg.devDependencies);
});

test('test_R11_TC_S1_7_the_docs_name_every_error_code_and_the_real_job', () => {
  const md = read('SKILL.md');
  for (const [code, exit] of Object.entries(cli.EXIT_CODES)) {
    assert.ok(md.includes(`| \`${code}\` | ${exit} |`), `SKILL.md row for ${code}`);
  }
  const trigger = read('references/trigger-contract.md');
  for (const text of [cron.JOB_NAME, cron.SCHEDULE, cron.MESSAGE]) assert.ok(trigger.includes(text), text);
});

test('test_R11_TC_S1_7_the_catalog_entry_is_off_by_default', (t) => {
  const file = path.join(ROOT, '..', 'hijavis-skills.json');
  if (!fs.existsSync(file)) return t.skip('installed bundle: no catalog beside it');
  const entry = JSON.parse(fs.readFileSync(file, 'utf8')).catalog.find((e) => e.slug === 'search-gaps');
  assert.equal(entry.folder, 'search-gaps');
  assert.equal(entry.default, false);
  assert.equal(entry.clawhub_stats, false);
});
