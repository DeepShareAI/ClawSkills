'use strict';
/**
 * The one call this skill makes to javis-server.
 *
 * Contract: references/tool-contract.md.
 *
 * It sends rules and gets counts. Every skill in this container shares one
 * gateway token, so the search words stay on the server, and nothing the server
 * writes is relayed: a refusal becomes a code from its HTTP status, and a
 * success is cut down to the fields named in ACTIONS and COUNTS.
 *
 * Env:
 *   OPENCLAW_GATEWAY_TOKEN  required, Bearer auth to javis-server
 *   JAVIS_SERVER_URL        optional, defaults to http://javis-server:8000
 */

const DEFAULT_SERVER = 'http://javis-server:8000';
const PATH = '/api/skill/wiki/gaps-page';

/** The whole request body. A failed task search is a wrong name, not a gap. */
const RULES = Object.freeze({
  days: 30,
  tools: Object.freeze(['search_transcripts', 'wiki_search']),
});

/** What the reply's `status` may say was done, and the counts it may give. */
const ACTIONS = Object.freeze(['written', 'removed', 'none']);
const COUNTS = Object.freeze(['searches', 'items', 'listed']);

/** Bounds the whole call, reading the reply included. */
const REQUEST_TIMEOUT_MS = 30 * 1000;

function codeFor(status) {
  if (status === 401 || status === 403) return 'unauthorized';
  if (status === 404 || status === 405) return 'endpoint_missing';
  if (status === 413 || status === 422) return 'invalid_request';
  if (status >= 500) return 'internal_error';
  return 'http_error';
}

/** Send the rules once. Always resolves to an envelope, never throws. */
async function putGapsPage(deps = {}) {
  const base = deps.base || process.env.JAVIS_SERVER_URL || DEFAULT_SERVER;
  const token = deps.token === undefined ? process.env.OPENCLAW_GATEWAY_TOKEN : deps.token;
  if (!token) return { status: 'error', error: 'token_missing' };

  const controller = new AbortController();
  // Not unref'd: it has to fire for the wait to be bounded. Cleared below.
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs || REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}${PATH}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(RULES),
      // One request, to one host: a redirect is an error, not a second call.
      redirect: 'error',
      signal: controller.signal,
    });
    if (!res.ok) {
      if (res.body) res.body.cancel().catch(() => {});
      return { status: 'error', error: codeFor(res.status), http_status: res.status };
    }
    return readReply(await res.text(), res.status);
  } catch (_) {
    // The message is dropped: fetch quotes a header value it cannot send.
    return { status: 'error', error: 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

function readReply(text, httpStatus) {
  let reply = null;
  try {
    reply = JSON.parse(text);
  } catch (_) {
    // reported below
  }
  if (!reply || typeof reply !== 'object' || Array.isArray(reply)) {
    return { status: 'error', error: 'unparseable_response', http_status: httpStatus };
  }
  // The reply's `status` is what was done; ours says whether the run worked.
  const out = { status: 'ok', action: ACTIONS.includes(reply.status) ? reply.status : 'unknown' };
  for (const key of COUNTS) {
    if (Number.isInteger(reply[key])) out[key] = reply[key];
  }
  return out;
}

module.exports = { PATH, RULES, ACTIONS, COUNTS, REQUEST_TIMEOUT_MS, putGapsPage };
