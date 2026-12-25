'use strict';
/**
 * The daily `openclaw cron` job.
 *
 * Contract: references/trigger-contract.md.
 *
 * javis-server registers this job when the skill is installed from the store.
 * `schedule` is the same registration by hand, so both use one name, schedule
 * and message, and whichever runs second finds the job and adds nothing.
 *
 * `cron add --name` does NOT de-duplicate: adding twice makes two jobs. So the
 * list is read first, and a list that cannot be read adds nothing.
 */

/** Bump the suffix when MESSAGE changes: a job keeps the message it was added with. */
const JOB_NAME = 'search-gaps-daily-v1';
const SCHEDULE = '0 5 * * *';
const MESSAGE = 'Run the search-gaps skill now, following its SKILL.md: '
  + 'node scripts/search-gaps.js run — once. It asks Javis to rewrite '
  + 'the wiki page of searches that found nothing, and prints counts '
  + 'only. Do nothing else: do not search, open or write any page. If '
  + 'it fails, reply with the error code it printed and stop.';

/** Flags, not positionals: the deployed openclaw refuses `cron add "<expr>" "<prompt>"`. */
function buildCronAdd({ tz } = {}) {
  const argv = [
    'cron', 'add',
    '--cron', SCHEDULE,
    '--message', MESSAGE,
    '--name', JOB_NAME,
    '--agent', 'main',
    '--session', 'isolated',
    '--no-deliver',
  ];
  if (tz) argv.push('--tz', tz);
  return argv;
}

/** The jobs in `cron list --json --all` output, or null when it cannot be read. */
function parseJobs(stdout) {
  const text = String(stdout == null ? '' : stdout);
  // openclaw can print a warning line before the JSON.
  for (const start of text.matchAll(/^[ \t]*[{[]/gm)) {
    try {
      const data = JSON.parse(text.slice(start.index));
      const jobs = Array.isArray(data) ? data : data.jobs;
      if (Array.isArray(jobs)) return jobs.filter((j) => j && typeof j === 'object');
    } catch (_) {
      // not the start of the JSON; try the next line
    }
  }
  return null;
}

const zoneOf = (job) => (job.schedule && job.schedule.tz) || undefined;

function isWanted(job, tz) {
  return job.enabled !== false
    && Boolean(job.schedule) && job.schedule.expr === SCHEDULE
    && (!tz || zoneOf(job) === tz);
}

/**
 * Leave exactly one current job. `run(argv)` runs openclaw and resolves
 * `{code, stdout}`. Adding comes before removing, so a failure never leaves the
 * user with no job; running it again finishes a half-done pass.
 */
async function register({ tz } = {}, run) {
  const failed = (step) => ({ status: 'error', error: 'cron_failed', step });

  const listed = await run(['cron', 'list', '--json', '--all']);
  const jobs = listed.code === 0 ? parseJobs(listed.stdout) : null;
  if (!jobs) return failed('list');

  const mine = jobs.filter((j) => j.name === JOB_NAME);
  const keep = mine.find((j) => isWanted(j, tz));
  const surplus = mine.filter((j) => j !== keep);

  if (!keep) {
    const zone = tz || mine.map(zoneOf).find(Boolean);
    if ((await run(buildCronAdd({ tz: zone }))).code !== 0) return failed('add');
  }
  for (const job of surplus) {
    // Removal is by id; openclaw has no --name flag there.
    if (!job.id || (await run(['cron', 'remove', String(job.id)])).code !== 0) return failed('remove');
  }

  let action = 'unchanged';
  if (!keep) action = mine.length ? 'replaced' : 'created';
  else if (surplus.length) action = 'deduplicated';
  return { status: 'ok', action, name: JOB_NAME, schedule: SCHEDULE };
}

module.exports = { JOB_NAME, SCHEDULE, MESSAGE, buildCronAdd, parseJobs, register };
