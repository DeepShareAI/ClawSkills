# launch-smoke
Stage: 3-build | Status: IN-PROGRESS
Spec: /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-17-launch-smoke-design.md@uncommitted     Tests artifact: https://claude.ai/artifact/18RF8JARZsstaE6LsYnfrq
Task: jv launch-smoke
Branches/PRs: ClawSkills feat/launch-smoke (local)
Completed:
- 1-brainstorm step 3 — progress.md created (baseline ClawSkills feat/a2a-two-way-conversation@77dd2db; origin/main@4d37d84)
- 1-brainstorm step 5 — research: /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-17-launch-smoke-research.md
- 1-brainstorm — spec /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-17-launch-smoke-design.md (Ownership + Feasibility + R1-R5) and research /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/specs/2026-12-17-launch-smoke-research.md written; spec approved by the user, 2026-12-17: "Approve and continue" (choice)
- 2-testplan — coverage gate exit 0: requirements=5 cases=8 uncovered=0 [] unknown_req=[] dup_ids=[] unparsed=0 reqs_drift=[] mockups=0 m_uncovered=[] format=[] legacy_unchanged=[] + https://claude.ai/artifact/18RF8JARZsstaE6LsYnfrq + Requirement IDs table written (uncommitted)
Decisions:
- fable reminder shown (claude-fable-5-2) — Claude, 2026-12-17
- Risk: low — Claude, 2026-12-17 (one HTML comment line in a README, never merged to main; no behaviour, user data or deploy effect)
- purpose: throwaway smoke-test toy for the tmux-stage-launch feature (javisdevskills 1.20.0) — the user, 2026-12-17 (stated in the idea)
- never merge it to main; the PR is closed after the smoke test — the user, 2026-12-17 (stated in the idea)
- version table: 2026-12-18 00:34Z ClawSkills/calendar-extractor 0.7.4 / calendar-extractor-v0.7.4 ok — Claude, 2026-12-17 (re-read once the target file was picked; the first read, 00:33Z, was of ClawSkills, which has no version list entry)
- approach: append the line to calendar-extractor/README.md, an existing file (not a new root README.md, not AGENTS.md) — the user, 2026-12-17 ("calendar-extractor/README.md, as you recommend (answer-one-marker)")
- UI verdict: no UI part — Claude, 2026-12-17 (an HTML comment is not rendered; the idea also says "No UI")
- build split: yes, split — the user, 2026-12-17 (stated in the idea: "Build on two machines: Mac part none, Linux builds ClawSkills"; shown back in the target-file question and not changed, so no separate question was asked)
- version bump: none (auto: one comment line in a README, no code change; the idea also says "no version bump") — Claude, 2026-12-17
- design: the line is the HTML comment "launch-smoke toy" exactly as the spec's Design section gives it, added after the current last line with one newline after it and no blank line before it — Claude, 2026-12-17 (keeps the diff at one added line)
- Risk re-judged against the written spec: still low — Claude, 2026-12-17
- test plan suites: S0 Preconditions (1 case), S1 The change on the branch (4), S2 Split build and PR (1), S3 End of life after the PR is closed (2) — Claude, 2026-12-17
- test plan stages: A = no deploy target (Deploy order: none; every case is stage A); no before-deploy cases; no retired cases; no requirement is covered only by Unit or Harness — Claude, 2026-12-17
- ClawSkills base: main@4d37d84
- repos: ClawSkills only (owner openclaw skill; the owner other (jv pipeline run) names no repo); it is also the docs repo — Claude, 2026-12-17
- branch: feat/launch-smoke cut from origin/main with the checkout on feat/a2a-two-way-conversation (2 commits not on main, no PR) and AGENTS.md and CLAUDE.md left modified and uncommitted (GitNexus statistics line) — the user, 2026-12-17 ("Switch to feat/launch-smoke" (choice))
- unit 0 — skipped (version bump: none) — Claude, 2026-12-17
Open issues:
- Mac checkout of ClawSkills left feat/a2a-two-way-conversation (head 77dd2db, 2 commits not on main, never pushed as a PR) for feat/launch-smoke; switch back by hand once the Mac has collected the Linux build. AGENTS.md and CLAUDE.md stay modified and uncommitted and are never staged by this feature
- gitnexus index for ClawSkills is at main@4d37d84 while the checkout HEAD is 77dd2db; not re-indexed in stage 1 (the change touches no code symbol)
- F8 unknown: Linux PC readiness for a ClawSkills build (clone under JV_WORKSPACE, Node 18 or later) is settled only by the first --linux run
- F4 likely, not verified: the CommonMark rule that hides the comment line was not fetched in this session; R5 checks the rendered README
- ClawSkills .gitignore line 6 ignores docs/superpowers/progress/ (only docs/superpowers/specs/ is tracked), so progress.md and the topic folder are not in the docs commit unless /jv-build forces them; they travel on the Javis task
- the pipeline is expected to stop at the merge choice of /jv-build: the PR is closed by hand, never merged
- test plan: S3 (TC-S3-1, TC-S3-2) can run only after the PR is closed by hand; /jv-smoketest is not expected to run for this toy, so the cases are checked by hand during the tmux-stage-launch smoke test
- test plan: TC-S2-1 step 3 assumes the Linux run saves a decision that starts with "linux result:" on the Javis task (wording from jv-build/references/linux-run.md, not seen on a real task in this session)
Deploy order: none
Risk: low (one HTML comment line in a README, never merged to main; no behaviour, user data or deploy effect)
Build split: mac none; linux ClawSkills
Next action: /jv-build /Users/samuelwei/GoogleDrive/LLM/ClawSkills/docs/superpowers/progress/2026-12-17-launch-smoke.md
