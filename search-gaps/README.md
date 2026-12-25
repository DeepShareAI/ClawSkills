# Search Gaps

> **Requires the HiJavis iPhone app.** This skill runs inside HiJavis.
> https://apps.apple.com/us/app/hijavis/id6745134765

When Claude or ChatGPT searches your Javis and finds nothing, that says
something: you expected it to be there. This skill keeps one page in your Agent
Brain, **"What I looked for and did not find"**, so you can see what is missing
and add it.

## What it does

- Updates the page once a day.
- Covers the last 30 days of searches in your recordings and your wiki.
- Puts the searches you repeated first, with a count and the last date.
- Removes the page when nothing was missed in the last 30 days.

## How to use it

Install it from the HiJavis skill store. The daily run starts by itself. To
update the page now, say:

- "update my search gaps"
- "refresh my search gaps page"
- "更新我的搜索缺口"

To stop it, remove the skill in the store.

## Good to know

- **Your search words stay on the Javis server.** The skill only asks for the
  page to be updated, and gets numbers back.
- **It may not be available for your account yet.** Then no page is made.
- If the page cannot be updated, the next daily run tries again.

## Development

No dependencies. Run the tests with `npm test` in this folder.

## Release order

The HiJavis store lists this skill as soon as its release tag (for example
`search-gaps-v0.1.0`) exists. Two things must be live before that:

- **The endpoint and the daily job.** The skill calls
  `PUT /api/skill/wiki/gaps-page`, and javis-server registers its daily job after
  a store install. Both come with the javis-server release that adds the page.
- **`clawhub_stats`.** The catalog entry sets `clawhub_stats: false`, because
  this skill is not published on ClawHub. A javis-server older than 0.6.6.10
  drops that flag.

So the order is fixed:

1. Merge the catalog change to ClawSkills `main`.
2. Deploy the javis-server release that has the gaps page endpoint (it is later
   than javis-server 0.6.6.10, so it also keeps the flag) and check it is live.
3. Only then cut the `search-gaps-vX.Y.Z` release tag.

How this maps onto the Javis release tooling:

- `/jv-wrapup` does not cut the `search-gaps-vX.Y.Z` tag for this skill.
- `/jv-deploy` lists every catalog slug without a tag as a back-fill target that
  runs before javis-server. Until the release of step 2 is live, drop that target
  with **Change the targets** and the reply
  `skip clawskills:search-gaps: tag only after the javis-server release with the gaps page is live`.
  Quote that skip in `Decisions:` and run the javis-server precondition with
  `ALLOW_UNTAGGED=1`.
- After that, publish `clawskills:search-gaps` with `--no-clawhub`.
