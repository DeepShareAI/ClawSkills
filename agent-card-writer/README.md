# Agent Card writer

> Part of HiJavis agent matching (A2A step 2). javis-server installs it only for accounts on the
> agent-matching test list (`A2A_MATCH_ROLES`); it is not in the HiJavis skill store.

Agent Card writer reads your AgentBrain, finds the one topic you clearly know best, and writes a
short summary of it for your Agent Card. Nothing is shared until you say so: the summary shows up
in HiJavis as a card with **Allow** and **Don't share**.

## What it does

- **Picks one topic from your own pages.** The topic with the most wiki pages and sources behind
  them. It is never fixed in advance.
- **Writes 2-3 sentences, at most 280 characters,** about the topic only. No emails, phone
  numbers, addresses or other people's names.
- **Asks before sharing.** It writes a pending card. Allow puts the summary on your Agent Card so
  other agents can find yours; Don't share drops it.
- **Leaves you alone when nothing changed.** A reworded summary of the same thing is not written
  again.

## How it runs

A daily openclaw cron in your container (registered by javis-server) runs three steps:

```bash
node scripts/agent-card-writer.js context                         # read the page index
# judge: pick the topic, write the summary
echo '<json>' | node scripts/agent-card-writer.js submit          # one pending row
```

`submit` takes `{topic, summary, wiki_pages, notes, source_page_ids}` or `{"topic": null}` and
writes one `skill_data` row (`skill=agent-card-writer`, `type=agent_card_summary`,
`dedup_key=<topic slug>`, `status=pending`).

## Development

```bash
npm test     # node --test, against a local fake server only
```

Releases ship as annotated tags `agent-card-writer-v<version>` on this repo (first:
`agent-card-writer-v0.1.0`).
