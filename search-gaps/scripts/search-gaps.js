#!/usr/bin/env node
'use strict';
/**
 * search-gaps: keep the wiki page of searches that found nothing up to date.
 *
 *   run                   send the rules to javis-server once, print the counts
 *   schedule [--tz ZONE]  make sure the daily job exists exactly once
 *
 * Prints one JSON object and exits 0, or the code's own number from EXIT_CODES.
 */
const { spawn } = require('node:child_process');

const { putGapsPage } = require('./server.js');
const { register } = require('./cron.js');

const EXIT_CODES = Object.freeze({
  bad_input: 1,
  token_missing: 2,
  unauthorized: 3,
  invalid_request: 4,
  internal_error: 5,
  network_error: 6,
  unparseable_response: 7,
  endpoint_missing: 8,
  http_error: 9,
  cron_failed: 10,
});

const OPENCLAW_TIMEOUT_MS = 60 * 1000;

/** Run `openclaw` with an argv array. Its stderr is dropped, never printed. */
function openclaw(argv) {
  return new Promise((resolve) => {
    const child = spawn('openclaw', argv, { stdio: ['ignore', 'pipe', 'ignore'] });
    // Not spawn's own `timeout`: that timer stays armed when openclaw is not
    // there to start, and holds this process open for the whole minute.
    const timer = setTimeout(() => child.kill('SIGKILL'), OPENCLAW_TIMEOUT_MS);
    const finish = (result) => { clearTimeout(timer); resolve(result); };
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => { stdout += d; });
    child.on('error', () => finish({ code: 127, stdout: '' }));
    child.on('close', (code) => finish({ code, stdout }));
  });
}

async function dispatch(args, deps) {
  const [cmd, ...rest] = args;
  if (cmd === 'run' && rest.length === 0) return putGapsPage(deps);
  if (cmd === 'schedule' && rest.length === 0) return register({}, deps.openclaw || openclaw);
  if (cmd === 'schedule' && rest.length === 2 && rest[0] === '--tz' && /^[A-Za-z]/.test(rest[1])) {
    return register({ tz: rest[1] }, deps.openclaw || openclaw);
  }
  return { status: 'error', error: 'bad_input', usage: 'search-gaps.js run | schedule [--tz <zone>]' };
}

async function runCommand(args, deps = {}) {
  const out = await dispatch(args, deps);
  return { out, exitCode: out.status === 'ok' ? 0 : EXIT_CODES[out.error] };
}

if (require.main === module) {
  runCommand(process.argv.slice(2)).then(({ out, exitCode }) => {
    console.log(JSON.stringify(out));
    process.exitCode = exitCode;
  });
}

module.exports = { EXIT_CODES, runCommand };
