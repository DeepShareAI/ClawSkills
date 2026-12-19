# board-smoke: one hidden comment line in a skill README

Date: 2026-12-18 · Research: `2026-12-18-board-smoke-research.md` (same folder) · Size: a small change

## Intent

board-smoke is a toy feature. It gives the jv pipeline a real but harmless change to carry: one hidden
comment line in one README. The user named it a toy and gave no further reason; the name suggests it is
there to try the GitHub issue board of javis-dev 1.21 (Claude's reading, not the user's words). Nothing in
this spec depends on that reading.

The value is in the run, not in the line. So the change must be as small as a change can be, must not
alter anything a person or a program sees, and must never reach `main`.

## Goals, non-goals, anti-goals

- **Goal:** one added line on a feature branch, shown in an open pull request that is later closed
  without a merge.
- **Non-goal:** improving the README. The line carries no information for readers.
- **Anti-goal:** any trace on `main`, in a release tag, in a user's container, or in a version number.
  The toy fails if it leaves one, even when every stage ran cleanly.

## Constraints

- ClawSkills has no `README.md` at its root (research F1). The user picked
  `calendar-extractor/README.md`, an existing file.
- Two other toys use the same file: launch-smoke adds a line at the end, and dialogue-smoke plans one
  under the title (F11). This line stays away from both places.
- `.gitignore` ignores `docs/superpowers/*` except `specs/` (F10).
- The ClawSkills checkout on the Mac is on `feat/launch-smoke` with another feature's uncommitted
  edits. This feature does not touch them.

## Approaches

| approach | trade-off | verdict |
|---|---|---|
| A. Add the line to `calendar-extractor/README.md` | An existing file; the diff is one added line; the same file both earlier toys picked. | **Picked by the user.** |
| B. Create a `README.md` at the repo root | The literal reading of "the README of ClawSkills", but it adds a new file that holds only a comment. | Not picked. |
| C. Add the line to another skill's README | Same as A with no precedent; `luma-event-manager/README.md` is read by a test (F6). | Not picked. |

How far the toy goes was a second choice: open a PR and never merge (picked by the user), run every
stage and merge to `main`, or stop after stage 1.

## Design

The line, exactly:

```
<!-- board-smoke toy -->
```

It goes into `calendar-extractor/README.md` as a new line directly above the `## Good to know`
heading. On `origin/main@4d37d84` that heading is line 58 and line 57 is blank (F2), so afterwards:

```
57  (blank)
58  <!-- board-smoke toy -->
59  ## Good to know
```

No blank line is added and no other line changes; the file grows from 60 to 61 lines. The exact text
and position are Claude's call, shown to the user and not changed.

The comment is hidden when the file is rendered, and the heading under it still renders as a heading
(F3, F4).

The branch is `feat/board-smoke`, cut from `origin/main`. The build is split: the Mac hands ClawSkills
to the Linux PC, which makes the branch, runs the gate `cd calendar-extractor && npm test` (F5) and
opens the pull request against `main`. The Mac collects the result. At the merge choice the answer is
not to merge. After the test plan's cases have run against the branch and the pull request, the pull
request is closed without a merge (`gh pr close`, F12), on the user's word.

## Steps

| S-id | step | repo | R ids | depends on | done when |
|---|---|---|---|---|---|
| S1 | Add the hidden comment line to `calendar-extractor/README.md` on branch `feat/board-smoke` | ClawSkills | R1, R2, R3, R4, R5 | none | The branch differs from `main`, outside `docs/`, by exactly that one added line; the skill's tests pass; the rendered README looks the same as on `main`. |
| S2 | Open the pull request, keep it unmerged, close it after the test | ClawSkills | R6, R7 | S1 | The pull request for `feat/board-smoke` is closed and not merged, and `main` does not hold the line. |

## Requirements

- **R1 The line.** On `feat/board-smoke`, `calendar-extractor/README.md` holds the line
  `<!-- board-smoke toy -->` exactly once. The line before it is blank and the line after it is
  `## Good to know`.
- **R2 One added line.** Against the commit of `main` the branch was cut from, the branch's diff
  outside `docs/` is one added line and no removed line, in `calendar-extractor/README.md` only. The
  file has 61 lines and ends with a newline.
- **R3 Hidden.** GitHub's rendered view of the branch's `calendar-extractor/README.md` shows no
  "board-smoke" text, and "Good to know" is still shown as a heading.
- **R4 Tests pass.** `cd calendar-extractor && npm test` exits 0 on the branch.
- **R5 No release.** On the branch, `calendar-extractor/package.json` still says version `0.7.4`. No
  `calendar-extractor-v*` tag is created by this feature, and nothing is deployed or published.
- **R6 Pull request, not merged.** After the build, a pull request from `feat/board-smoke` to `main`
  is open on `DeepShareAI/ClawSkills`. It is not merged at any time.
- **R7 End of life.** After the test, the pull request is closed without a merge, and
  `calendar-extractor/README.md` on `origin/main` does not hold the line.

## Not here

- No merge to `main`, so no deploy, no smoke-test stage and no wrap-up: `/jv-deploy` needs a merge.
  The feature's progress file stays at the build stage, waiting at the merge choice. It is not set to
  DONE.
- No root `README.md`.
- No version bump, no tag, no ClawSkills publish, no ClawHub upload.
- No visible README text and no UI.
- No change to launch-smoke or dialogue-smoke, their branches or their lines.
- No requirement about the GitHub issue or its board card. Whether this feature gets one is asked
  after the spec is approved, and the board's behaviour is tested by the javisdevskills feature that
  built it.

## Done when

The pull request for `feat/board-smoke` on `DeepShareAI/ClawSkills` is closed and unmerged; before it
closed, its diff outside `docs/` was the one added comment line; and `origin/main` shows no change from
this feature: no line, no tag, no new version.

## Left to the builder

- Whether the branch `feat/board-smoke` is deleted when the pull request is closed (`gh pr close -d`)
  or kept. Either meets R7.
- The commit message and the pull request text.
- The `/jv-build` docs commit must force-add the progress file and the test plan (F10), or the Linux
  run cannot read them from the pushed branch.

## Ownership

| component | owner | why |
|---|---|---|
| The comment line in `calendar-extractor/README.md` (R1 to R5) | openclaw skill | It lives in the skill's own folder and is specific to this toy. Nothing on javis-server changes and nothing else reuses it. |
| The branch, the pull request and its closing (R6, R7) | other (jv pipeline run) | They are steps of this run of the pipeline, on GitHub. No product component owns them. |

## Feasibility

Findings are in the research note; `F#` refers to its rows.

| assumption | verdict | source |
|---|---|---|
| The target file exists and one inserted line gives a one-line diff | Holds: 60 lines, ends with a newline, line 57 blank, line 58 the heading | F2, `calendar-extractor/README.md:57-58` on `origin/main@4d37d84` |
| An HTML comment line is hidden when rendered and ends on its own line | Holds: a kind 2 HTML block starts at `<!--` and ends on the line that contains `-->`, with no blank line needed | F3, https://github.github.com/gfm/#html-blocks |
| The heading directly under the comment still renders as a heading | Likely: it follows from the two rules together, but the spec shows no example of this exact pair. R3 checks it on GitHub. | F4, https://github.github.com/gfm/#atx-headings |
| No test or script depends on this README | Holds: only `test/catalog.test.js` opens a skill README, and only for `clawhub_stats: false` entries (`luma-event-manager`) | F6, `test/catalog.test.js:143-145` |
| The gate runs without an install | Holds: `node --test`, no dependencies | F5, `<plugin>/skills/_shared/test-map/ClawSkills.txt:4` |
| No version bump is due and the line reaches no user | Holds: no code changes, no tag is cut, skills install from tags only | F7, F8 |
| ClawSkills builds on the Linux PC | Holds: only `javisiosapp` is on the Apple list | F9, `<plugin>/skills/_shared/mac-only.txt:9` |
| The line does not collide with the other toys | Holds: no open PR, and the other two lines go elsewhere in the file | F11 |
| A pull request can be closed without a merge | Likely: `gh pr close` does it; GitHub's help page was not readable in this session | F12, https://cli.github.com/manual/gh_pr_close |

Open questions:

- **F13 (unknown):** whether the Linux PC is ready to build ClawSkills (a clone under `JV_WORKSPACE`,
  Node 18 or later). The first Linux build run settles it; it clones a missing repo itself.

## References

- The idea, as typed: "add a one-line comment to the README of ClawSkills (toy feature board-smoke)".
- launch-smoke, the earlier toy on the same file: `docs/superpowers/specs/2026-12-17-launch-smoke-design.md`.
- GitHub Flavored Markdown spec: https://github.github.com/gfm/

## Requirement IDs

| ID | Requirement (one checkable claim) | Spec § | Owner |
|---|---|---|---|
| R1 | On `feat/board-smoke`, `calendar-extractor/README.md` holds the line `<!-- board-smoke toy -->` exactly once; the line before it is blank and the line after it is `## Good to know`. | Requirements, Design | openclaw skill |
| R2 | Against the commit of `main` the branch was cut from, the branch's diff outside `docs/` is one added line and no removed line, in `calendar-extractor/README.md` only; the file has 61 lines and ends with a newline. | Requirements, Design | openclaw skill |
| R3 | GitHub's rendered view of the branch's `calendar-extractor/README.md` shows no "board-smoke" text, and "Good to know" is still shown as a heading. | Requirements, Design | openclaw skill |
| R4 | `cd calendar-extractor && npm test` exits 0 on the branch. | Requirements, Design | openclaw skill |
| R5 | On the branch, `calendar-extractor/package.json` still says version `0.7.4`; no `calendar-extractor-v*` tag is created by this feature, and nothing is deployed or published. | Requirements, Not here | openclaw skill |
| R6 | After the build, a pull request from `feat/board-smoke` to `main` is open on `DeepShareAI/ClawSkills`; it is not merged at any time. | Requirements, Design | other (jv pipeline run) |
| R7 | After the test, the pull request is closed without a merge, and `calendar-extractor/README.md` on `origin/main` does not hold the line. | Requirements, Done when | other (jv pipeline run) |
