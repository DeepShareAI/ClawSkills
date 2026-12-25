---
name: search-gaps
description: Keep one wiki page, "What I looked for and did not find", up to date for the user. Once a day an in-container openclaw cron turn runs one script command that sends javis-server fixed rules (the last 30 days, the transcript search and the wiki search) with the container's gateway token. javis-server reads the user's own failed searches and rewrites the page, or removes it when there are none. The search words never reach this container, and the script prints counts only. Also runs when the user asks. Triggers — 'update my search gaps', 'refresh my search gaps page', '更新我的搜索缺口'.
keywords: update my search gaps, refresh my search gaps page, search gaps, 更新我的搜索缺口, search-gaps
---

# Search gaps

> The user's assistants search their Javis, and some searches find nothing. One
> wiki page lists those, so the user can see what is missing. **javis-server
> writes the page.** You only tell it to, and you get counts back.

## When to act

1. **The daily `openclaw cron` turn** in this container (see "The trigger").
2. **The user asks**: "update my search gaps", "refresh my search gaps page",
   "更新我的搜索缺口".

Never run it on your own inside another turn. javis-server never routes a
recording or a note to this skill.

## What to do

Run this once, from the skill directory:

```
node scripts/search-gaps.js run
```

It makes one request and prints one JSON object:

```json
{"status":"ok","action":"written","searches":3,"items":2,"listed":2}
```

- `action`: `written` (the page is new or rewritten), `removed` (there is
  nothing to list, so the old page is gone), `none` (there was no page and none
  was made), or `unknown` (the server said something this version does not know).
- `searches`: how many searches found nothing. `items`: how many different ones;
  a repeated search counts once. `listed`: how many of those the page shows, 100
  at most.

**Daily run:** end there and say nothing. If it failed, reply with the error code
it printed and stop.

**When the user asked:** always reply with one line in their language, from the
counts. For example: "Your page 'What I looked for and did not find' is up to
date: 3 searches found nothing." On an error, say what the table below says.

## Rules

- **You never have the search words, and you do not look for them.** Every skill
  in this container shares one token, so the server keeps the words to itself.
  If the user wants to see them, point them to the page in Agent Brain.
- **The rules are fixed.** `run` takes no options. Do not call the endpoint
  yourself with other values.
- **Do not write or edit the page.** The next run replaces it.

## Errors

Each code has its own exit number. No row asks you to retry: the next daily run
does that.

| Code | Exit | Reason | What you say or do |
|---|---|---|---|
| `bad_input` | 1 | the command or an option is not one the script knows | Use the usage line it printed. |
| `token_missing` | 2 | the container has no gateway token | The container is not set up right. Say so and stop. |
| `unauthorized` | 3 | javis-server refused the gateway token | The container is not set up right. Say so and stop. |
| `invalid_request` | 4 | javis-server refused the rules | The skill and the server versions do not match. Say so and stop. |
| `internal_error` | 5 | javis-server failed | Say the page was not updated and the next daily run tries again. |
| `network_error` | 6 | no full answer within 30 seconds, or no connection | Say it is not certain the page was updated and the next daily run tries again. |
| `unparseable_response` | 7 | a success answer that is not a JSON object | Say it is not certain the page was updated. |
| `endpoint_missing` | 8 | this javis-server does not have the endpoint yet | Say this Javis version cannot do it yet and stop. |
| `http_error` | 9 | any other refusal; `http_status` has the number | Report the number and stop. |
| `cron_failed` | 10 | `openclaw cron` failed at the named `step` | Say the daily job may not be registered. Do not claim it is. |

## The trigger

One `openclaw cron` job named `search-gaps-daily-v1`. javis-server registers it
when the skill is installed from the HiJavis store, so normally there is nothing
to do. If the user says the daily run is missing, run:

```
node scripts/search-gaps.js schedule --tz <the user's IANA zone>
```

It is safe to repeat: it reads the job list first and leaves exactly one job. To
stop the daily run, the user removes the skill in the HiJavis store.

## References

- `references/tool-contract.md`: the request and the reply.
- `references/trigger-contract.md`: the job, and who registers it.
