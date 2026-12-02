'use strict';
// R16 — notebooklm-ingest's REFUSALS table carries javis-server's
// `unsupported_credential` refusal (HTTP 403 in REFUSAL_STATUS, app/services/
// skill_wiki_sources.py). javis-server #224 added that code to
// REFUSAL_NEXT_STEPS; this bundle had no row, so test/contract.test.js failed.
// These cases pin the row on its own, so they hold even where the sibling
// javis-server checkout is absent and the contract suite skips.

const { test } = require('node:test');
const assert = require('node:assert/strict');

const srv = require('../scripts/server.js');

test('R16: REFUSALS has an unsupported_credential row', () => {
  const r = srv.REFUSALS.unsupported_credential;
  assert.ok(r, 'no row for the server code unsupported_credential');
  assert.ok(r.reason && !r.reason.includes('\n'), 'reason must be one line');
  assert.ok(r.next && r.next.length > 10, 'next must be an action');
  assert.notEqual(r.reason, r.next, 'the reason and the next action must differ');
});

test('R16: the next action is javis-server\'s REFUSAL_NEXT_STEPS wording', () => {
  assert.equal(
    srv.REFUSALS.unsupported_credential.next,
    'ask again from the Javis app or a Javis connector signed in as this account; nothing was changed',
  );
});

test('R16: a 403 unsupported_credential with no next_step falls back to the row', async () => {
  const fetch = async () => ({
    ok: false,
    status: 403,
    json: async () => ({ status: 'refused', error: 'unsupported_credential' }),
  });
  const out = await srv.pushSource({
    sourceId: '2eecd5b1-ca2d-493e-a57e-3158f6b8e1b3',
    title: 't', text: 'x', bodyHash: 'a'.repeat(64), notebook: 'n',
  }, { fetch, token: 't' });
  assert.equal(out.error, 'unsupported_credential');
  const d = srv.describeRefusal(out);
  assert.equal(d.code, 'unsupported_credential');
  assert.equal(d.reason, srv.REFUSALS.unsupported_credential.reason);
  assert.equal(d.next, srv.REFUSALS.unsupported_credential.next);
});

test('R16: unsupported_credential has its own exit code and an Errors row', () => {
  const cli = require('../scripts/notebooklm-ingest.js');
  assert.equal(cli.EXIT_CODES.unsupported_credential, 45);
  const md = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'SKILL.md'), 'utf8');
  assert.match(md, /^\| `unsupported_credential` \| 45 \|/m);
});
