'use strict';
// HiJavis skill catalog — hijavis-skills.json schema v3.
// Proves R3 (test plan TC-S0-2): version 3, `skills` is the plain slug list
// today's app parses and equals the catalog slugs in order, every catalog
// entry carries the required keys, and each slug equals its folder's SKILL.md
// `name:`.
// Run from the ClawSkills root: node --test test/

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'hijavis-skills.json'), 'utf8'));

const REQUIRED = {
  slug: 'string',
  folder: 'string',
  default: 'boolean',
  display_name: 'string',
  summary: 'string',
  creator: 'string',
  license: 'string',
};

function skillMdName(folder) {
  const p = path.join(ROOT, folder, 'SKILL.md');
  assert.ok(fs.existsSync(p), `${folder}/SKILL.md exists`);
  const md = fs.readFileSync(p, 'utf8');
  const fm = md.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(fm, `${folder}/SKILL.md has front matter`);
  const line = fm[1].split('\n').find((l) => l.startsWith('name:'));
  assert.ok(line, `${folder}/SKILL.md has a name: line`);
  return line.slice('name:'.length).trim();
}

test('catalog [R3, TC-S0-2]: schema version is 3', () => {
  assert.equal(CATALOG.version, 3);
});

test('catalog [R3, TC-S0-2, R2]: skills is a plain slug list equal to the catalog slugs minus luma-event-manager, in order', () => {
  assert.ok(Array.isArray(CATALOG.skills));
  for (const s of CATALOG.skills) assert.equal(typeof s, 'string');
  assert.ok(Array.isArray(CATALOG.catalog) && CATALOG.catalog.length > 0);
  assert.deepEqual(
    CATALOG.skills,
    CATALOG.catalog.map((e) => e.slug).filter((s) => s !== 'luma-event-manager'),
  );
});

test('catalog [R3, TC-S0-2]: every entry has the required keys with the right types', () => {
  for (const e of CATALOG.catalog) {
    for (const [k, type] of Object.entries(REQUIRED)) {
      assert.ok(k in e, `${e.slug}: missing ${k}`);
      assert.equal(typeof e[k], type, `${e.slug}: ${k} should be ${type}`);
      if (type === 'string') assert.ok(e[k].trim().length > 0, `${e.slug}: ${k} is empty`);
    }
  }
});

test('catalog [R3, TC-S0-2]: slugs and folders are unique', () => {
  const slugs = CATALOG.catalog.map((e) => e.slug);
  const folders = CATALOG.catalog.map((e) => e.folder);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.equal(new Set(folders).size, folders.length);
});

test('catalog [R3, TC-S0-2]: every slug equals its folder SKILL.md name:', () => {
  for (const e of CATALOG.catalog) {
    assert.equal(skillMdName(e.folder), e.slug, `${e.folder}/SKILL.md name`);
  }
});

test('catalog [R3, TC-S0-2]: ships the agreed skills, defaults, creator and license', () => {
  assert.deepEqual(
    CATALOG.catalog.map((e) => [e.slug, e.folder, e.default]),
    [
      ['calendar-extractor', 'calendar-extractor', true],
      ['gmail-wiki-ingest', 'gmail-wiki-ingest', true],
      ['javis-todo-spend-tracker', 'todo-spend-tracker', true],
      ['javis-brainstorming', 'brainstorming', false],
      ['notebooklm-ingest', 'notebooklm-ingest', true],
      ['search-gaps', 'search-gaps', false],
      ['luma-event-manager', 'luma-event-manager', true],
    ],
  );
  for (const e of CATALOG.catalog) {
    assert.equal(e.creator, 'samuel-wei');
    assert.equal(e.license, e.slug === 'luma-event-manager' ? 'MIT' : 'MIT-0', `${e.slug}: license`);
  }
});

// all-skills-auto-install-store: R1, R2, R10 (TC-S0-3, TC-S1-1, TC-S3-1, TC-S4-1, TC-S4-3)
const LUMA_ENTRY = {
  slug: 'luma-event-manager',
  folder: 'luma-event-manager',
  default: true,
  display_name: 'Luma Event Manager',
  summary:
    'Finds Luma events by topic or place, RSVPs for you and shows your upcoming events once you connect your Luma account.',
  creator: 'samuel-wei',
  license: 'MIT',
  clawhub_stats: false,
};

test('catalog [R1, TC-S0-3, TC-S1-1]: notebooklm-ingest is a default skill', () => {
  const e = CATALOG.catalog.find((x) => x.slug === 'notebooklm-ingest');
  assert.ok(e, 'notebooklm-ingest entry present');
  assert.equal(e.default, true);
});

test('catalog [R2, TC-S0-3, TC-S4-1]: luma-event-manager entry equals the spec entry and is last', () => {
  const last = CATALOG.catalog[CATALOG.catalog.length - 1];
  assert.deepEqual(last, LUMA_ENTRY);
  assert.equal(CATALOG.catalog.filter((x) => x.slug === 'luma-event-manager').length, 1);
});

test('catalog [R2, TC-S0-3, TC-S4-3]: legacy skills array does not contain luma-event-manager', () => {
  assert.ok(!CATALOG.skills.includes('luma-event-manager'));
});

test('catalog [R2, TC-S3-1]: clawhub_stats, when present, is a boolean', () => {
  for (const e of CATALOG.catalog) {
    if ('clawhub_stats' in e) assert.equal(typeof e.clawhub_stats, 'boolean', `${e.slug}: clawhub_stats`);
  }
});

test('catalog [R10, TC-S4-3]: a2a-asker, agent-card-writer and javis-access-broker are not in the catalog', () => {
  const slugs = CATALOG.catalog.map((e) => e.slug);
  const folders = CATALOG.catalog.map((e) => e.folder);
  for (const s of ['a2a-asker', 'agent-card-writer', 'javis-access-broker']) {
    assert.ok(!slugs.includes(s), `${s} not a catalog slug`);
    assert.ok(!folders.includes(s), `${s} not a catalog folder`);
    assert.ok(!CATALOG.skills.includes(s), `${s} not in legacy skills`);
  }
});

// F3: an old javis-server drops `clawhub_stats`, so it would show the upstream
// ClawHub author's stats on our card. The rollout order is written down in the
// skill's README: deploy the javis-server that keeps the flag before the
// skill's release tag is cut (the tag is what lists it in the store).
test('catalog [R2, R8, F3]: a clawhub_stats:false skill documents the server-before-tag rollout order', () => {
  for (const e of CATALOG.catalog.filter((x) => x.clawhub_stats === false)) {
    const p = path.join(ROOT, e.folder, 'README.md');
    assert.ok(fs.existsSync(p), `${e.folder}/README.md exists`);
    const md = fs.readFileSync(p, 'utf8');
    const m = md.match(/^## Release order\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
    assert.ok(m, `${e.folder}/README.md has a "## Release order" section`);
    assert.match(m[1], /javis-server 0\.6\.6\.10/, 'names the minimum javis-server version');
    assert.match(m[1], new RegExp(`${e.slug}-v\\d+\\.\\d+\\.\\d+`), 'names the release tag');
    assert.match(m[1], /clawhub_stats/, 'names the flag the old server drops');
  }
});

// F19: /jv-deploy turns every untagged catalog slug into a clawskills:<folder>
// back-fill target ordered before javis-server, and publishes it to ClawHub
// unless `clawhub inspect` already shows the version. For a clawhub_stats:false
// skill both are wrong (tag before server; upload under the upstream author's
// slug), so the README records how the operator skips the back-fill and
// publishes without ClawHub, and that /jv-wrapup does not cut the tag.
test('catalog [R2, R3, F19]: a clawhub_stats:false skill documents the jv-deploy back-fill skip and --no-clawhub', () => {
  for (const e of CATALOG.catalog.filter((x) => x.clawhub_stats === false)) {
    const md = fs.readFileSync(path.join(ROOT, e.folder, 'README.md'), 'utf8');
    const m = md.match(/^## Release order\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
    assert.ok(m, `${e.folder}/README.md has a "## Release order" section`);
    const s = m[1];
    assert.ok(s.includes(`skip clawskills:${e.folder}:`), 'names the quoted /jv-deploy back-fill skip');
    assert.ok(s.includes('ALLOW_UNTAGGED=1'), 'names the javis-server precondition override');
    assert.ok(s.includes('--no-clawhub'), 'publishes without a ClawHub upload');
    assert.match(s, /\/jv-wrapup/, 'says /jv-wrapup does not cut the tag');
  }
});
