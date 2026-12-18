# launch-smoke: throwaway toy for the tmux-stage-launch smoke test

Date: 2026-12-17
Research note: `2026-12-17-launch-smoke-research.md` (same folder)

## Intent

The tmux-stage-launch feature (javisdevskills 1.20.0) lets `/jv-build` on the Mac start the Linux half of a
split build in a tmux session over SSH. Its smoke test needs a real feature to hand over: one that is split
(`Build split: mac none; linux ClawSkills`), builds in seconds, and can be thrown away. `launch-smoke` is that
feature. It has no value of its own and never reaches `main`.

## Goals

- A feature small enough that the Linux build has nothing to get wrong: one comment line in one file.
- A real split build: the Mac hands over, the Linux PC builds ClawSkills and opens a PR, the Mac collects.
- A test gate that runs on a fresh Linux clone with no `npm install` and no `.env`.

## Non-goals

- No behaviour change in any skill, no user-visible text, no UI.
- No version bump, no tag, no ClawSkills publish, no deploy.

## Anti-goals

- The line on `main`. A merge of this PR is a failure of the toy, even if every test passes.
- A build that fails for reasons that have nothing to do with tmux-stage-launch (a missing dependency on the
  Linux PC, an unrelated skill's test).

## Constraints

- ClawSkills has no `README.md` at its root (F1). The idea named "the ClawSkills README.md"; the user picked
  `calendar-extractor/README.md` instead.
- ClawSkills is not on `mac-only.txt` (F7), so it builds on the Linux PC. The Mac part is `none`.
- The pipeline docs (this spec, the research note, progress.md) live in ClawSkills, so the docs commit and the
  feature commit share one branch, `feat/launch-smoke`. Neither is merged.
- ClawSkills ignores `docs/superpowers/progress/` (`.gitignore:6`; only `docs/superpowers/specs/` is tracked),
  so progress.md is not in the docs commit unless the build forces it. It reaches the Linux PC on the Javis
  task `jv launch-smoke`.

## Approaches

1. **Append to a skill's README: `calendar-extractor/README.md` (picked).** A true append to an existing file.
   The per-unit gate is `cd ClawSkills/calendar-extractor && npm test`, which is `node --test` with no
   dependencies (F3). Picked by the user on 2026-12-17.
2. **Create a new root `README.md` holding only the line.** Closest to the idea's words, but no test-map line
   matches a root README, so the gate is the catch-all: the suites of all nine skill folders, and
   `luma-event-manager` needs `npm install` before `npm run build`. That risks a red build unrelated to the
   launch feature. Not picked.
3. **Append to the root `AGENTS.md`.** The gate is `true` (a no-op), so the build is fastest, but the file is
   not a README and agents read it as instructions. Not picked.

## Design

The whole change, on branch `feat/launch-smoke` of ClawSkills, cut from `origin/main` at build time:

```diff
--- a/calendar-extractor/README.md
+++ b/calendar-extractor/README.md
@@ (end of file)
 <the file's current last line, unchanged>
+<!-- launch-smoke toy -->
```

- The line is exactly `<!-- launch-smoke toy -->`, added after the current last line, with one newline after
  it and no blank line before it. The file ends with a newline today (F2), so the diff is one added line and
  no removed or changed line.
- An HTML comment is not shown when Markdown is rendered (F4), so the README reads the same as before.
- Nothing reads the line: no test, no script and no catalog entry depends on the end of this README (F5).

Pipeline settings for this feature:

- `Build split: mac none; linux ClawSkills`. The Mac hands over and collects; the Linux PC builds and opens the
  PR and never merges.
- `version bump: none` (no code change; the user also said so).
- `Deploy order: none`.
- No UI part, so no mockup.

End of life: the user closes the PR without merging and deletes `feat/launch-smoke` once the
tmux-stage-launch smoke test is done. The pipeline for this feature stops at the merge choice; `/jv-deploy`,
`/jv-smoketest` and `/jv-wrapup` are not expected to run for it.

## Requirements

- **R1** On `feat/launch-smoke`, `calendar-extractor/README.md` ends with the line `<!-- launch-smoke toy -->`
  followed by exactly one newline, and its diff against the branch base is one added line and no removed line.
- **R2** The feature commit changes no file other than `calendar-extractor/README.md`. The only other files on
  the branch are the pipeline docs under `docs/superpowers/` (the spec and the research note; progress.md
  only if the build's docs commit adds it).
- **R3** The feature is built as a split: progress.md says `Build split: mac none; linux ClawSkills`, the Linux
  PC makes the feature commit, its gate `cd ClawSkills/calendar-extractor && npm test` passes, and it opens a
  PR against `main` without merging it.
- **R4** The PR is never merged: after the smoke test it is closed, `origin/main` holds no line
  `<!-- launch-smoke toy -->`, `calendar-extractor/package.json` on `origin/main` still says the version it
  had at the start (0.7.4), no new `calendar-extractor-v*` tag exists, and nothing was deployed or published.
- **R5** The rendered `calendar-extractor/README.md` of the branch on GitHub shows no text `launch-smoke`.

## Left to the builder

- The commit message of the feature commit (suggested: `chore(launch-smoke): add toy comment line`).
- The PR title and body. The body must say the PR is a throwaway and must not be merged.

## Ownership

| component | owner | why |
|---|---|---|
| The comment line at the end of `calendar-extractor/README.md` (R1, R2, R5) | openclaw skill | it lives in the skill's own folder; nothing on the server, nothing reusable |
| The split build run and the unmerged PR (R3, R4) | other (jv pipeline run) | a property of how this toy goes through `/jv-build`, not of any product component |

No `javis-server foundation` row: the toy adds nothing to the server.

## Feasibility

Sources are the `F#` rows of the research note.

| assumption | verdict | citation |
|---|---|---|
| "The ClawSkills README.md" exists at the repo root | No. Only skill folders have one; the user picked `calendar-extractor/README.md` | F1, https://github.com/DeepShareAI/ClawSkills/tree/main |
| The target file exists on `main` and ends with a newline, so an append is a one-line diff | Yes | F2 |
| The Linux gate for this file is fast and needs no install | Yes: `node --test`, no dependencies | F3 |
| The line is invisible in the rendered README | Likely: an HTML comment starts an HTML block, also right after a paragraph | F4, https://spec.commonmark.org/0.31.2/#html-blocks |
| Nothing depends on the end of this README | Yes: the one test that reads skill READMEs looks for a `## Release order` heading in some catalog entries | F5 |
| No version bump is due | Yes: `ClawSkills/calendar-extractor` is 0.7.4 at origin and at its latest tag, and the change is not code | F6 |
| ClawSkills builds on Linux | Yes: `mac-only.txt` lists only `javisiosapp` | F7 |

Open questions (confidence `unknown`):

- F8: whether the Linux PC is ready for a ClawSkills build (clone under `JV_WORKSPACE`, Node 18 or later).
  The first `/javis-dev:jv-build --linux "jv launch-smoke"` run settles it; a missing clone is made by that run.

## Requirement IDs

| ID | Requirement (one checkable claim) | Spec § | Owner |
|---|---|---|---|
| R1 | On `feat/launch-smoke`, `calendar-extractor/README.md` ends with the line `<!-- launch-smoke toy -->` followed by exactly one newline, and its diff against the branch base is one added line and no removed line | Requirements, Design | openclaw skill |
| R2 | The feature commit changes no file other than `calendar-extractor/README.md`; the only other files on the branch are the pipeline docs under `docs/superpowers/` | Requirements | openclaw skill |
| R3 | The feature is built as a split (`Build split: mac none; linux ClawSkills`): the Linux PC makes the feature commit, its gate `cd ClawSkills/calendar-extractor && npm test` passes, and it opens a PR against `main` without merging it | Requirements, Design | other (jv pipeline run) |
| R4 | The PR is never merged: after the smoke test it is closed, `origin/main` holds no toy line, `calendar-extractor/package.json` on `origin/main` still says 0.7.4, no new `calendar-extractor-v*` tag exists, and nothing was deployed or published | Requirements, Design | other (jv pipeline run) |
| R5 | The rendered `calendar-extractor/README.md` of the branch on GitHub shows no text `launch-smoke` | Requirements, Design | openclaw skill |
