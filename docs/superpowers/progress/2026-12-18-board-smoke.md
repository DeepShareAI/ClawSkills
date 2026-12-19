# board-smoke
Stage: 3-build | Status: IN-PROGRESS
Spec: /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-18-board-smoke-design.md@uncommitted     Tests artifact: https://claude.ai/artifact/GZTn9Bw5RBbQrNtbWtFc9V
Task: jv board-smoke
Branches/PRs: ClawSkills feat/board-smoke (local)
Completed:
- 1-brainstorm step 3 — progress.md created (baseline ClawSkills feat/launch-smoke@bb52069)
- 1-brainstorm step 2.5a — version table recorded (see Decisions)
- 1-brainstorm step 5 — research: /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-18-board-smoke-research.md
- 1-brainstorm — spec /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-18-board-smoke-design.md (Steps S1-S2, Ownership, Feasibility, R1-R7) and research /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-18-board-smoke-research.md written; spec approved by the user, 2026-12-18: "Approve and continue" (choice)
- 2-testplan — coverage gate exit 0: requirements=7 cases=9 uncovered=0 [] unknown_req=[] dup_ids=[] unparsed=0 reqs_drift=[] mockups=0 m_uncovered=[] format=[] legacy_unchanged=[] + https://claude.ai/artifact/GZTn9Bw5RBbQrNtbWtFc9V + Requirement IDs table written (uncommitted)
Decisions:
- fable reminder shown (claude-fable-5-2) — Claude, 2026-12-18
- Risk: low — Claude, 2026-12-18: docs-only, one comment line in a README; no user data, no deploy effect
- purpose: toy feature board-smoke — the user, 2026-12-18 (stated in the idea)
- version table: 2026-12-19 00:45Z ClawSkills no version list entry; ClawSkills/calendar-extractor 0.7.4 / calendar-extractor-v0.7.4 ok — Claude, 2026-12-18 (calendar-extractor read as the likely target, the file both earlier toys used; re-read if another skill is picked)
- target file: calendar-extractor/README.md, an existing file (not a new top-level README.md, not another skill's README) — the user, 2026-12-18 ("calendar-extractor/README.md (Recommended)" (choice))
- scope: open a PR, never merge; the PR is closed after the test, nothing reaches main, and the deploy, smoke test and wrap-up stages are left out — the user, 2026-12-18 ("Open a PR, never merge (Recommended)" (choice))
- design: the line is the hidden HTML comment "board-smoke toy" (written as an HTML comment, exact text in the spec), on its own line directly above the "## Good to know" heading of calendar-extractor/README.md; one added line — Claude, 2026-12-18 (shown in the scope question and not changed; away from the end of the file, where launch-smoke adds its line, and from the title, where dialogue-smoke plans its line)
- UI verdict: no UI part — Claude, 2026-12-18 (an HTML comment is not rendered, and the line never reaches main or a release tag)
- build split: yes, split — the user, 2026-12-18 ("Yes, split (Recommended)" (choice); Mac none, Linux ClawSkills)
- version bump: none (auto: one hidden comment line in a README, no code change; ClawSkills has no version list entry and calendar-extractor/package.json is not touched) — Claude, 2026-12-18
- feature size: normal — the user, 2026-12-18
- steps: S1 add the line on feat/board-smoke (R1 to R5); S2 open the PR, keep it unmerged, close it after the test (R6, R7) — Claude, 2026-12-18 (shown in the feature size question)
- Risk re-judged against the written spec: still low — Claude, 2026-12-18
- spec approved: "Approve and continue" (choice) — the user, 2026-12-18 (spec sha256 5dc72576b2c4)
- issues approved — the user, 2026-12-18
- stage-end choice after the failed board sync: "Continue to the test plan" (choice) — the user, 2026-12-18 (the issue question stays open; issues approved stands)
- test plan suites: S0 Preconditions (1 case), S1 The change on the branch (5), S2 Split build and pull request (1), S3 End of life after the pull request is closed (2) — Claude, 2026-12-18
- test plan stages: A = no deploy target (Deploy order: none; every case is stage A); no before-deploy cases; no retired cases; no requirement is covered only by Unit or Harness — Claude, 2026-12-18
- stage-end choice after the test plan: "Continue to build" (choice) — the user, 2026-12-18
- jv-build 2026-12-18: stopped at step 2 before any branch, commit or push; feat/board-smoke not created; ClawSkills default branch main, origin/main@4d37d84 — Claude, 2026-12-18
- launch-smoke edits stashed so the build can switch branches: "stash them and go on" — the user, 2026-12-18 (ClawSkills stash@{0} "launch-smoke edits, stashed for board-smoke build 2026-12-18": AGENTS.md, CLAUDE.md, docs/superpowers/progress/2026-12-17-launch-smoke.md)
- ClawSkills base: main@4d37d84
- unit 0 — skipped (version bump: none) — Claude, 2026-12-18
Open issues:
- ClawSkills stash@{0} holds the launch-smoke edits; bring them back with git stash pop on feat/launch-smoke (this pipeline does not pop it)
- test plan: the spec leaves out the deploy and smoke-test stages, so no stage runs the 9 cases by itself; S0 to S2 are run by hand (or by a session) after the build, S3 after the pull request is closed
- board sync failed: gh-board: DeepShareAI/ClawSkills is a public repo: issue text is for the org only, so nothing was sent (move the feature or the step row to a private repo, or record issues: none)
- research F13 (unknown): whether the Linux PC is ready to build ClawSkills (clone under JV_WORKSPACE, Node 18 or later); settled by the first Linux build run
- research F4, F12 (likely): the heading under the comment line still renders (checked by R3 on GitHub); a PR can be closed without a merge (gh pr close help read, GitHub help page 404)
- gitnexus index stale for ClawSkills (1 commit behind HEAD); explored with git and Read instead
Deploy order: none
Risk: low (docs-only: one comment line in a README; no user data, no deploy effect)
Build split: mac none; linux ClawSkills
Next action: /jv-build /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/progress/2026-12-18-board-smoke.md
