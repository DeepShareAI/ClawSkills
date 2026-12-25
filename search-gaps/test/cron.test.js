'use strict';
// Registering the daily job: safe to repeat, one job and never two.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const cron = require('../scripts/cron.js');

/** An in-memory openclaw whose `--name` does not de-duplicate, like the real one. */
function fakeOpenclaw(jobs = [], { fail } = {}) {
  const state = { jobs: jobs.slice(), calls: [], seq: 0 };
  state.run = async (argv) => {
    state.calls.push(argv);
    const verb = argv[1];
    if (fail === verb) return { code: 1, stdout: '' };
    if (verb === 'list') return { code: 0, stdout: JSON.stringify({ jobs: state.jobs, total: state.jobs.length }) };
    if (verb === 'add') {
      const flag = (f) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined);
      state.seq += 1;
      state.jobs.push({
        id: `new-${state.seq}`, name: flag('--name'), enabled: true,
        schedule: { kind: 'cron', expr: flag('--cron'), tz: flag('--tz') },
      });
    }
    if (verb === 'remove') state.jobs = state.jobs.filter((j) => j.id !== argv[2]);
    return { code: 0, stdout: '' };
  };
  state.verbs = () => state.calls.map((a) => a[1]);
  return state;
}

const job = (id, over = {}) => ({
  id, name: cron.JOB_NAME, enabled: true,
  schedule: { kind: 'cron', expr: cron.SCHEDULE, tz: 'America/Los_Angeles' }, ...over,
});

test('test_R11_TC_S1_7_the_job_runs_once_a_day', () => {
  assert.equal(cron.JOB_NAME, 'search-gaps-daily-v1');
  assert.match(cron.SCHEDULE, /^\d{1,2} \d{1,2} \* \* \*$/);
  assert.match(cron.MESSAGE, /search-gaps/);
  assert.match(cron.MESSAGE, /node scripts\/search-gaps\.js run/);
});

// Written out, not read from cron.js: javis-server registers this same job from
// its own copy, so a change on this side alone has to fail here.
test('test_R11_TC_S1_7_schedule_and_message_are_the_ones_javis_server_registers', () => {
  assert.equal(cron.SCHEDULE, '0 5 * * *');
  assert.equal(cron.MESSAGE, 'Run the search-gaps skill now, following its SKILL.md: node scripts/search-gaps.js run — once. It asks Javis to rewrite the wiki page of searches that found nothing, and prints counts only. Do nothing else: do not search, open or write any page. If it fails, reply with the error code it printed and stop.');
});

test('test_R11_TC_S1_7_cron_add_uses_the_flags_the_deployed_openclaw_takes', () => {
  assert.deepEqual(cron.buildCronAdd({ tz: 'Europe/Paris' }), [
    'cron', 'add', '--cron', cron.SCHEDULE, '--message', cron.MESSAGE,
    '--name', cron.JOB_NAME, '--agent', 'main', '--session', 'isolated', '--no-deliver',
    '--tz', 'Europe/Paris',
  ]);
  assert.ok(!cron.buildCronAdd().includes('--tz'));
});

test('test_R11_TC_S1_7_registering_twice_leaves_one_job', async () => {
  const oc = fakeOpenclaw();
  assert.equal((await cron.register({ tz: 'Europe/Paris' }, oc.run)).action, 'created');
  assert.equal((await cron.register({ tz: 'Europe/Paris' }, oc.run)).action, 'unchanged');
  assert.equal((await cron.register({}, oc.run)).action, 'unchanged');
  assert.equal(oc.jobs.length, 1);
});

test('test_R11_TC_S1_7_the_job_a_store_install_made_is_left_as_it_is', async () => {
  const oc = fakeOpenclaw([job('store')]);
  assert.equal((await cron.register({}, oc.run)).action, 'unchanged');
  assert.deepEqual(oc.verbs(), ['list']);
});

test('test_R11_TC_S1_7_duplicates_shrink_to_one', async () => {
  const oc = fakeOpenclaw([job('a'), job('b'), { id: 'other', name: 'another-skill-daily' }]);
  assert.equal((await cron.register({}, oc.run)).action, 'deduplicated');
  assert.deepEqual(oc.jobs.map((j) => j.id), ['a', 'other']);
});

test('test_R11_TC_S1_7_a_wrong_or_disabled_job_is_replaced_and_keeps_its_zone', async () => {
  for (const old of [
    job('old', { enabled: false }),
    job('old', { schedule: { kind: 'cron', expr: '0 * * * *', tz: 'America/Los_Angeles' } }),
  ]) {
    const oc = fakeOpenclaw([old]);
    assert.equal((await cron.register({}, oc.run)).action, 'replaced');
    assert.deepEqual(oc.verbs(), ['list', 'add', 'remove'], 'add first: never a moment with no job');
    assert.equal(oc.jobs.length, 1);
    assert.equal(oc.jobs[0].schedule.tz, 'America/Los_Angeles');
  }
  const oc = fakeOpenclaw([job('old')]);
  assert.equal((await cron.register({ tz: 'Europe/Paris' }, oc.run)).action, 'replaced');
  assert.deepEqual(oc.jobs.map((j) => j.schedule.tz), ['Europe/Paris']);
});

test('test_R11_TC_S1_7_an_unreadable_list_adds_nothing', async () => {
  for (const listed of [{ code: 1, stdout: '{"jobs":[]}' }, { code: 0, stdout: 'garbage' }, { code: 0, stdout: '{}' }]) {
    const calls = [];
    const out = await cron.register({}, async (argv) => { calls.push(argv[1]); return listed; });
    assert.deepEqual(out, { status: 'error', error: 'cron_failed', step: 'list' });
    assert.deepEqual(calls, ['list']);
  }
});

test('test_R11_TC_S1_7_a_failed_add_keeps_the_old_job', async () => {
  const oc = fakeOpenclaw([job('old', { enabled: false })], { fail: 'add' });
  assert.deepEqual(await cron.register({}, oc.run), { status: 'error', error: 'cron_failed', step: 'add' });
  assert.deepEqual(oc.jobs.map((j) => j.id), ['old']);
});

test('test_R11_TC_S1_7_a_failed_remove_is_reported_and_the_next_run_converges', async () => {
  const oc = fakeOpenclaw([job('a'), job('b')], { fail: 'remove' });
  assert.deepEqual(await cron.register({}, oc.run), { status: 'error', error: 'cron_failed', step: 'remove' });
  const again = fakeOpenclaw(oc.jobs);
  await cron.register({}, again.run);
  assert.equal(again.jobs.length, 1);
});

test('test_R11_TC_S1_7_a_warning_line_before_the_list_is_skipped', () => {
  assert.equal(cron.parseJobs(`[warn] old config\n${JSON.stringify({ jobs: [job('a')] }, null, 2)}\n`).length, 1);
});
