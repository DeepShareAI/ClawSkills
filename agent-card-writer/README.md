# Agent Card writer

> Part of HiJavis agent matching (A2A step 2). javis-server installs it for every listed account
> (the agent-matching list); there are no roles: every listed account both shares and asks. It is
> not in the HiJavis skill store.

Agent Card writer reads your AgentBrain, finds up to 3 topics you clearly know well (strongest
first), and writes a short summary of each for your Agent Card. Nothing is shared until you say
so: each summary shows up in HiJavis as its own card with **Allow** and **Don't share**.

## What it does

- **Picks up to 3 topics from your own pages.** The topics with the most wiki pages and sources
  behind them, strongest first, each a distinct subject (not a sub-area of another). They are
  never fixed in advance, and a topic you said Don't share to is not proposed again.
- **Writes 2-3 sentences, at most 280 characters,** per topic, about that topic only. No emails, phone
  numbers, addresses or other people's names.
- **Asks before sharing.** It writes one pending card per topic. Allow puts the summary on your Agent Card so
  other agents can find yours; Don't share drops it.
- **Leaves you alone when nothing changed.** A reworded summary of the same thing is not written
  again.

## Asked mode (0.4.0)

You can also say in the HiJavis Agent chat what you are looking for ("I would like to find people
who are interested in HiJavis"). The skill searches all of your pages for that subject, not only the
strongest ones, and writes one topic for it from those pages. It then tells you what it found, what
it would say about you, what it wants to learn and the rules: that subject only; a quote asks you
each time; Never share pages stay out; nothing is shared until you tap Allow.

- With no page on the subject it writes nothing and says what would help.
- A subject you said Don't share to in the last 30 days is offered again only when you say so.
- An asked topic is outside the 3 daily topics, and the daily run never changes it. It ends 14 days
  after Allow. You can have 3 at a time; for a 4th it lists them and asks which one to stop.
- You can say to stop a search at any time.

javis-server has the switch (`A2A_WISH_ENABLED`, off by default) and holds the limits. While it is
off, the skill says the feature is not available yet. A dispatch run on a recording does nothing.

The asked mode uses three commands, each with one line of JSON on stdin through a quoted heredoc
(`<<'EOF'`):

| command | stdin | prints |
|---|---|---|
| `node scripts/agent-card-writer.js wish-context` | `{"subject"}` | matching pages, live and declined subjects |
| `node scripts/agent-card-writer.js wish-submit` | one topic plus `wish`, `chat_session_id?`, `offer_again?` | `{"written": true, ...}` or `{"written": false, "code": ...}` |
| `node scripts/agent-card-writer.js wish-stop` | `{"summary_id"}` | `{"stopped": true}` or `{"stopped": false, "code": ...}` |

`wish-submit` checks the topic like `submit` does and writes one pending row with `origin: asked`. It
sends nothing for a topic with no source page (`wiki_pages` 0 or an empty `source_page_ids`).
javis-server can refuse it: `wish_unavailable`, `wish_live`, `wish_declined` or `wish_limit`.
`wish-stop` answers `not_found` or `already_ended` when there is nothing to stop.

A subject whose asked key is not its daily slug (`C++`, mixed scripts, over 60 characters) has two
keys, and javis-server compares keys only. For these, `wish-submit` and `submit` first read the
declined subjects and match on the topic text, so a Don't share holds for both kinds of topic.

## How it runs

A daily openclaw cron in your container (registered by javis-server) runs three steps:

```bash
node scripts/agent-card-writer.js context                         # read the compact page index
# judge: pick the topic, write the summary
echo '<json>' | node scripts/agent-card-writer.js submit          # one pending row per topic
```

`context` prints a compact index (0.2.1): at most 60 pages, ranked by `source_count` then
`updated_at`, each `{slug, title, source_count, summary}` with the summary clipped to 100
characters, plus `total_pages`, `existing`, `discarded` and `limits`. Since 0.3.0 each page also
keeps its `updated` date (`YYYY-MM-DD`). A full 300-page index was
too long for the cron run to finish.

`submit` takes `{"topics": [{topic, summary, wiki_pages, notes, last_updated, source_page_ids}, ...]}` (at most 3,
strongest first) or `{"topics": []}`, and writes one `skill_data` row per topic in a single upsert
(`skill=agent-card-writer`, `type=agent_card_summary`, `dedup_key=<topic slug>`, `status=pending`,
`payload.rank` 1-3). Rows for topics it does not resend are kept; the skill cannot delete rows,
so a topic that drops out of the top 3 keeps its card until the user decides. The 0.1.0
single-topic object and `{"topic": null}` are still accepted.

`last_updated` (optional, `YYYY-MM-DD`, not in the future) is the newest updated date of the
pages counted; with `wiki_pages` and `notes` it is the topic's depth signal. javis-server
publishes an allowed topic as an Agent Card skill entry tagged `pages:<n>` and `sources:<n>`.

SKILL.md also holds a `## Never share check` section. It is not a run step: javis-server loads
it to label a page never when any part of it (title, summary or any one body line) is about another
person, money, health or private plans.

## Development

```bash
npm test     # node --test, against a local fake server only
```

Releases ship as annotated tags `agent-card-writer-v<version>` on this repo (first:
`agent-card-writer-v0.1.0`; 0.2.0: up to 3 topics per person; 0.2.1: the compact context, at most 60 pages; 0.3.0: no roles, the depth signal
`last_updated`, the Never share check; current version 0.4.0: the asked mode).
