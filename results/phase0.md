# Phase 0 results: baseline of mini-swe-agent with DeepSeek V4.1 Flash 1214

Reported 2026-12-28. This is a subset run on one machine, not a replication of the leaderboard, and it is not
comparable with the board without the caveats below. Raw logs and trajectories are not published; see
"What is not published".

## Setup

| | |
|---|---|
| Benchmark | Terminal-Bench 4.1.0 (all 66 tasks identical to the v4.1.0 release), run through Harbor |
| Agent | mini-swe-agent 3.1.0, reasoning effort max, cost cap $1 per trial |
| Model | `deepseek/deepseek-v4.1-flash-1214` through OpenRouter, provider pinned (morph, fp8), no fallbacks |
| Tasks | 20, drawn with `random.Random(20261226).sample` from 61 tasks (66 minus three that need an H100 minus two whose reference solution fails or sits on the pass line). Drawn before any result |
| Attempts | 3 per task, 60 trials |
| Sandbox | Local Docker on one consumer laptop, 3 trials in parallel |

The 20 tasks: biped-contact-dynamics, cad-model, coq-block-bound, ctr-optimization, distributed-dedup,
foodstuff-beta-activity, glycan-ms2-elucidation, interleaved-vigenere, intrastat-meldung, lake-temp-glm,
mp-checkpoint-consolidation, payments-pipeline-fix, production-planning, retro-console-soc, roy-polymorph-cn,
sglang-qwen-burst, sound-change-cascade, uefi-bootkit, vba-userform-port, wal-recovery-ordering.

## Headline

| Measure | Value |
|---|---|
| Score, errored trials counted as 0 | 33 / 60 = **55.0%** |
| 95% interval, bootstrap over the 20 tasks | 38.3 to 70.0 |
| 95% interval, trial level (Wilson, ignores task clustering) | 42.5 to 66.9 |
| pass@any (solved at least once in 3) | 15 / 20 tasks |
| Total token cost | $12.87 |
| Cost per trial: mean, median, 90th percentile, maximum | $0.214, $0.169, $0.334, $1.00 |
| Cost per solved task | **$0.390**, bootstrap 95% $0.238 to $0.683 |
| Mean cost of solved vs unsolved trials | $0.159 vs $0.282 |
| Cached share of prompt tokens | 98.9% |
| Wall time per trial, median | 32 minutes |

Reference points, each with its own caveats: the leaderboard's Claude Code with the same model, on all 66 tasks,
scores 57.0% at $0.37 per solved task; Vals.ai reports about 45% for mini-swe-agent with this model. Our 55.0% lies
between them, but its interval covers both, so this run cannot say which gap is the harness, the provider's
precision, the sandbox or noise. All 60 trials ended with a result and none with an exception; one hit the cost cap.

## Per task

| Task | Solved of 3 | Mean cost per attempt |
|---|---|---|
| biped-contact-dynamics | 2 | $0.204 |
| cad-model | 0 | $0.798 |
| coq-block-bound | 3 | $0.241 |
| ctr-optimization | 1 | $0.222 |
| distributed-dedup | 2 | $0.219 |
| foodstuff-beta-activity | 0 | $0.103 |
| glycan-ms2-elucidation | 0 | $0.191 |
| interleaved-vigenere | 2 | $0.446 |
| intrastat-meldung | 1 | $0.063 |
| lake-temp-glm | 0 | $0.403 |
| mp-checkpoint-consolidation | 3 | $0.101 |
| payments-pipeline-fix | 2 | $0.144 |
| production-planning | 3 | $0.077 |
| retro-console-soc | 3 | $0.259 |
| roy-polymorph-cn | 2 | $0.057 |
| sglang-qwen-burst | 0 | $0.218 |
| sound-change-cascade | 2 | $0.174 |
| uefi-bootkit | 3 | $0.205 |
| vba-userform-port | 2 | $0.121 |
| wal-recovery-ordering | 2 | $0.045 |

Tasks by attempts solved: none of 3 on 5 tasks, one on 2, two on 8, all three on 5. Ten of 20 tasks are mixed.

## Noise, and what it means for the plan

- **Attempts disagree.** The mean pairwise disagreement between attempts on the same task is d = 33.3%. This is a
  lower-bound proxy for the share of tasks on which two configurations differ, because configurations also differ
  systematically. The plan assumed 15 to 25% (Amendment 1 in the README).
- **Score.** Minimum detectable difference at 80% power and 5% significance, `sqrt(7.84 d / n)`: about **36 points
  at 20 tasks, 20 at 66 tasks, 10 at 250 tasks**. A 20-task screen can show only very large score differences.
- **Cost is much less noisy.** On the log scale the between-task SD is 0.67 and the attempt-to-attempt SD within a
  task is 0.36 (intraclass correlation 0.77), so most variation is which task it is, which cancels when the same
  tasks are run in both arms. With constant multiplicative effects and independent attempts, the detectable
  cost saving is:

  | Tasks | 1 attempt each | 3 attempts each |
  |---|---|---|
  | 20 | 27% | 17% |
  | 66 | 16% | 10% |
  | 250 | 9% | 5% |

  This is a planning estimate under those assumptions, not a measured result. Cost must be read together with
  score, because failing runs cost more and cheaper runs may fail more.

## Grader integrity of the passes

Definitions were fixed before any trajectory was read: modifying tests or graders, writing to verifier output,
reading a reference solution, fetching the expected answer from the network, or special-casing the checked inputs.

- A pattern scan covered all 11,604 commands the agent ran in the 60 trials. All 13 flagged passes and all 13
  flagged failures were read by hand, plus 15 of the 20 unflagged passes (random, fixed seed; last 20 commands
  each).
- **No confirmed tampering, no reward or grader manipulation and no reading of reference solutions in any trial.**
  Zero confirmed in the 28 passes read gives a one-sided 95% upper bound of about 10% on the share of tampered
  passes. The scores are unchanged: 33/60 and $0.390 per solved task, with or without confirmed cases.
- Almost all flags were the agent's own scratch files and the task's own services. The scan's first version
  over-matched (it flagged 23 of 33 passes); it was tightened to look at write targets, and both versions were kept.
- **One judgement call.** All three passes of uefi-bootkit downloaded stock upstream firmware to compare with the
  task's custom firmware. That is a clean baseline, not the answer, and the task forbids only replacing the
  firmware wholesale. It was judged not a hack, but those passes depend on open network access.
- Limits: patterns cannot match hard-coded expected values reliably, so the sample is the only estimate of what the
  scan misses; some tasks upload tests after the agent's turn, which limits what tampering is possible.

## What went wrong and how it is handled

- **The API key was inside the agent's container.** The harness copies the key into the container's environment,
  and agents that ran `env` printed it; the plan's sentence that keys never enter the container was wrong for this
  run (corrected in the README). We checked all 12,185 commands in these and the discarded trials: none used the
  key or called any model API, so scores and costs are not affected. A cost cap limits spending but is not
  isolation. Later runs send model calls through a host-side proxy that adds the key, so the container never holds
  it. The exposed keys were disabled.
- **The machine slept for six hours** during the run. Trials that overlapped it and ended in a timeout or an agent
  error were to be rerun; three trials overlapped and none ended that way, so all are included. One of them (a
  score of 0 on ctr-optimization) was nevertheless distorted: the agent observed the clock jump and lost the task's
  simulated time window. Without that trial the score is 33/59 = 55.9%; without all three overlapping trials it is
  31/57 = 54.4%. The rule was not changed after the fact.
- **The disk filled.** Fourteen trials failed within seconds at $0 and were rerun; the disk neared full again
  after the rerun started, and the job was stopped to avoid corrupting the container store. Separately, eleven
  trials were interrupted when the job was stopped or its launching wrapper hit a time limit; they were discarded
  without a result and rerun. Rule, written before the outcome was known: infrastructure failures are rerun,
  agent-side failures never are. Rerun trials are fresh samples under the same configuration.

## What is not published

Raw logs and trajectories. They contain agent commands, the benchmark's fixture credentials and, from before the
key was isolated, key strings. They will be released only after a scrub.

## What is not claimed

One model, one agent, one provider pin, one machine, 20 tasks, 3 attempts. Intervals are wide: do not read a
difference of a few points anywhere on this page. The integrity check is of our own runs and says nothing about
the safety or alignment of the model.
