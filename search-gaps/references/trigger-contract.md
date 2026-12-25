# search-gaps: trigger contract

One `openclaw cron` job in the user's container starts the daily run.

| field | value |
|---|---|
| name | `search-gaps-daily-v1` |
| schedule | `0 5 * * *` in the user's time zone (UTC when it is not known) |
| session | isolated, agent `main`, `--no-deliver` |

Message:

```
Run the search-gaps skill now, following its SKILL.md: node scripts/search-gaps.js run — once. It asks Javis to rewrite the wiki page of searches that found nothing, and prints counts only. Do nothing else: do not search, open or write any page. If it fails, reply with the error code it printed and stop.
```

## Who registers it

**javis-server, after a store install.** A skill bundle cannot register a job by
being installed: nothing in it runs then. javis-server keeps a record per skill
(`_SKILL_CRONS` in `app/services/skill_install_service.py`) and adds the job after
the install and on its later checks. Without a `search-gaps` record there, a
store install has no daily run.

**`schedule`, by hand.** It repairs a missing, disabled or doubled job.

Both must use the same name, schedule and message, so the second one finds the
job and adds nothing. Change them in both places.

## One job, not two

`openclaw cron add --name` does not de-duplicate: adding twice makes two jobs.
`schedule` therefore reads `openclaw cron list --json --all` first.

- One good job: nothing changes.
- None: it adds one.
- Disabled, another schedule, or another zone than the `--tz` given: it adds the
  right one, then removes the old one by id.
- More than one: it keeps one and removes the rest.
- The list cannot be read: it adds nothing and ends with `cron_failed`.

## Changing the message

A job keeps the message it was added with. After a change, give the job a new
version suffix here and in javis-server, and make both remove the old name.

## What "daily" means

A stopped container runs nothing. openclaw runs a missed job once when the
container next starts. That is fine here: every run covers the last 30 days.
