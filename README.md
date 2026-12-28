# Parsimony

## Which AI-engineering parts let an open-weight model reach frontier coding scores at a fraction of the cost?

*Open research project · preregistered plan, version of 2026-12-26, amended 2026-12-28 (Section 10)*

**Keywords:** coding agents, cost-efficiency, agent harness, model routing, verification, Terminal-Bench, open-weight models

---

## Abstract

Frontier coding agents solve about 70% of the tasks of Terminal-Bench 4.1 at $7 to $16 per solved task. One cheap open-weight model, DeepSeek V4.1 Flash 1214, already scores 57.0% in Claude Code at $0.37 per solved task [1]. We ask how much further engineering can move such a model along the cost-score frontier, and which engineering parts account for the gain. Starting from a pinned fork of an open reference agent, mini-swe-agent [3], we add one part at a time (verification and retries, context handling, caching, plain code, tools, planning, model choice) and judge each by what it adds to score and to **cost per solved task**, under the leaderboard's own protocol. A part is kept only if it pays by more than the measurement interval. Its gain is then re-measured on other checkpoints of the same model, because a part that only fixes mistakes a weak model makes may stop paying as models improve. Success and failure criteria are fixed below, before any result. A null result for every part is a result, and is published.

## 1 Introduction

**Intelligence has a cost curve, and it is not linear.** On the Terminal-Bench 4.1 leaderboard the top four agents score 71.2%, 70.3%, 69.4% and 68.2% with overlapping 95% intervals, yet their cost per solved task is $8.46, $16.03, $7.30 and $7.35 (Table 1). Claude Code with Fable 5.2 scores 65.8% at $76.00 per solved task, while Codex with GPT-6.2 Sol scores 61.5% at $1.72: about 44 times the cost for about four points. Running the strongest model on every step of every task may work technically and still be uneconomic.

**Price is not cost.** An agent spends input, cached-input, output and reasoning tokens, carries long contexts, retries, and fails. A model that costs twice as much per token and needs half the retries may be cheaper per task. The same model can also cost differently in different agents: Kimi K3.1 Pro costs about $7.1 per solved task in mini-swe-agent at Vals.ai [4] and $5.52 in Claude Code on the leaderboard [1], although settings differ and the comparison is a lead, not a result.

**The aim is the minimum intelligence each step needs.** Sometimes that is a small model, sometimes a frontier model thinking for minutes, sometimes no model at all. The aim is not to make a weak model imitate a strong one because strong models are expensive. The levers are model choice and escalation, context handling, prompt caching, plain code in place of model calls, verification and retries, tools and retrieval, planning and subagents, serving (provider, quantisation, self-hosting) and training (distillation, fine-tuning).

**Parts cost engineering effort and may not last.** A router, a verifier or a cache must be built and maintained, and sometimes the strongest model everywhere is cheaper than the system built to avoid it. A part that works around a weak model may be absorbed as models improve. We take no side. We measure what each part earns now, report its size, and test whether its gain survives a stronger model.

**This document contributes** (i) a cost-score reference frontier for Terminal-Bench 4.1 computed from the leaderboard's submission data (Section 4); (ii) success and failure criteria fixed relative to that frontier before any experiment (Section 5); and (iii) a protocol for attributing gains in score and in cost to individual engineering parts, including a durability test (Sections 6 and 7). Experimental results are not yet available.

## 2 Related work

**Harness versus model.** Controlled comparisons find that mature agents differ little in score on average. Running Claude Code, mini-swe-agent and OpenCode on seven models over SWE-bench Verified subsets of 45 and 447 tasks, Liu and Han [5] measure differences of +0.4 and +1.5 points averaged over models, every interval including zero; swapping the agent changed about 13% of task outcomes, as did re-running one agent, and cost per trial varied up to threefold for some models. Adding components to a minimal harness, by contrast, lifted models by 8 to 13 points on 100 tasks, with two runs per cell and no intervals [6]. Leaderboard gaps of 10 to 24 points for one model are mostly uncontrolled, arising from single runs, mismatched limits and versions, and tuning on the scoring benchmark [7]. Resource settings alone moved Terminal-Bench 2.0 by about 6 points [8]. Whether the harness effect shrinks as models strengthen is open: two studies find it does and one finds the opposite.

**Cost-aware routing and cascades.** General routing and cascading methods report large savings on chat and classification [17, 18]. For coding agents, reported savings at similar quality include 27% on 21 Terminal-Bench 2.0 tasks [13], a 64% median reduction in production A/B tests [14], and 40% on SWE-bench Lite [9]. A cascade that escalates only after a verification failure reduces cost by about 69% at comparable performance on function-level benchmarks [16], and timeout-based cascades target coding agents directly [10]. The evidence has limits: a frontier model used as the router flagged only 7 of 147 steps that needed a strong model, while a small trained router did best [11], and switching models mid-session loses prompt-cache savings [15]; cache-aware loop design for coding agents is studied in [12]. Most figures come from vendor posts or small samples, and we read them from search results and abstracts, not from complete papers.

**Benchmark validity.** Terminal-Bench 4.0 was rated flawed, with scoring defects in 30 of 66 tasks [21]; version 4.1 hardened the verifiers [1]. SWE-bench [19] Verified is contaminated and no longer reported by OpenAI [23], and Epoch rates it flawed [22]. Public benchmarks admit reward hacking and tests that accept patches differing from the real fix [24].

**Gap.** We found no independent comparison of several parts (model choice, context, caching, verification) on one public coding benchmark under one cost definition that counts failures. This is the gap addressed here.

## 3 Problem formulation

**Setting.** An agent is a harness (loop, tools, prompts, context handling, limits) plus a model. A task set $\mathcal T$ is attempted $K$ times per task, giving trials with cost $c_{t,k}$ (all tokens, all calls) and outcome $r_{t,k}\in\{0,1\}$ from hidden tests.

**Metric.** Resolution rate (score) and cost per solved task:

$$
s=\frac{1}{|\mathcal T|K}\sum_{t,k} r_{t,k},\qquad
\mathrm{CPS}=\frac{\sum_{t,k} c_{t,k}}{\sum_{t,k} r_{t,k}}
$$

Failed and retried attempts are included in the numerator. CPS is the leaderboard's total cost divided by its successes; it is measured, not inferred from list prices. Cached input, uncached input and output tokens are recorded separately, so cost can be recomputed at other prices.

**Frontier.** A point $(s,\mathrm{CPS})$ dominates another if its score is at least as high and its cost at most as high, with one inequality strict. The published frontier is the set of non-dominated points (Figure 1).

**Parts.** A *part* is a change to the harness, the serving, or the model that is evaluated alone against a frozen baseline. A part earns its place only if it raises $s$, or lowers CPS at equal $s$, by more than the measurement interval.

## 4 Reference points

Terminal-Bench 4.1 [1] has 66 tasks with public tasks and tests and is run through Harbor [2]. Points below are read from the submission files of the official leaderboard repository at its commit of 2026-12-22; each row is 330 trials (5 per task) with exact total cost.

**Table 1.** Selected published points, Terminal-Bench 4.1. Cost per solved task is total cost divided by solved trials. Rows in bold lie on the frontier.

| Agent | Model | Score (95% interval) | Solved / 330 | Total cost | CPS |
| --- | --- | --- | --- | --- | --- |
| **GitHub Copilot** | **Fusion** (model router) | 71.2% ± 2.9 | 235 | $1,987 | **$8.46** |
| Claude Code | Opus 5.6 | 70.3% ± 2.3 | 232 | $3,719 | $16.03 |
| **Claude Code** | **Sonnet 5.6** | 69.4% ± 2.7 | 229 | $1,671 | **$7.30** |
| Codex | GPT-6.3 Astra | 68.2% ± 2.1 | 225 | $1,653 | $7.35 |
| Claude Code | Fable 5.2 | 65.8% ± 2.8 | 217 | $16,493 | $76.00 |
| **Antigravity CLI** | **Gemini 4 Carbon** | 64.5% ± 3.2 | 213 | $1,358 | **$6.38** |
| **Codex** | **GPT-6.2 Sol** | 61.5% ± 2.8 | 203 | $349 | **$1.72** |
| Claude Code | Kimi K3.1 Pro (open) | 59.7% ± 4.2 | 197 | $1,087 | $5.52 |
| **Claude Code** | **DeepSeek V4.1 Flash 1214 (open)** | **57.0% ± 3.6** | 188 | $68.69 | **$0.37** |
| **Muse Code** | **Muse Ember 1.1** | 47.3% ± 3.6 | 156 | $33.55 | **$0.22** |
| Claude Code | DeepSeek V4.1 Flash 1017 (open) | 38.5% ± 3.8 | 127 | $184.89 | $1.46 |

![Figure 1. Score against cost per solved task on Terminal-Bench 4.1, with the published frontier and the preregistered target regions.](figures/frontier.svg)

**Figure 1.** Terminal-Bench 4.1 leaderboard points (score with 95% interval against cost per solved task, log scale), the published cost-score frontier (dashed), and the regions defined as success and full success in Section 5. Blue marks models we classify as open-weight from vendor cards and Vals.ai, not verified for every row. Generated by [`figures/frontier.js`](figures/frontier.js) from the leaderboard files.

Flash 1214 in Claude Code reaches 80% of the top score at 4.4% of its cost per solved task and is on the frontier. GitHub has not said which models Fusion used, so that row measures a system. The same Flash checkpoint scores about 45% in mini-swe-agent at Vals.ai (average of 3 runs, no step or cost limit) [4]. The 12 points cannot be attributed to the agent, since effort, attempts and limits differ. Explaining that gap is the first question we ask. Other published figures for Flash disagree (38.5% for the 1017 snapshot, 61.1% on the vendor's model card with an unstated agent), so checkpoint and agent must match before a point is used. The Artificial Analysis Coding Agent Index [27] averages Terminal-Bench with two other benchmarks and is not a Terminal-Bench figure.

## 5 Hypotheses and preregistered criteria

**Main hypothesis.** There is a configuration of an open-weight model and engineering parts whose point on Terminal-Bench 4.1 extends the published frontier for open-weight models and, at best, reaches frontier-level scores at a fraction of the cost.

**Table 2.** Outcomes and their criteria. Intervals are 95% intervals from the protocol in Section 6.

| Outcome | Condition | Bar today |
| --- | --- | --- |
| Success | Beats Claude Code with Flash 1214 by more than the interval on one axis without losing on the other | above 60.6% at no more than $0.5 per solved task |
| Full success | Frontier-level score at a fraction of the top cost | at least 68% (inside the top four's intervals) at no more than $2 per solved task |
| Failure | A published open-weight point still beats the best configuration | the parts did not beat choosing a better published agent and model |
| Unresolved | The difference is smaller than the interval | reported as unresolved, never as a win |

A cost difference under 30% counts as a tie, because published costs use other settings and billing. The bars lock when a phase's reported runs start. If a published point moves later, results are reported against both. The model is not fixed: cutting the cost of a stronger open model counts as much as lifting the score of a cheaper one. Whatever the outcome, the table of parts with each effect and interval is a result.

**Secondary hypotheses.**
- **H1, headroom.** The cheapest model that solves a task differs across tasks, so an oracle router would save a large share of cost, and a signal the agent can see captures part of it. If the headroom is small, model choice is dropped.
- **H2, durability.** A part's gain does not shrink as the model gets stronger. It is measured on a ladder of checkpoints of one model, DeepSeek V4.1 Flash (the 1017 checkpoint scores 38.5% and the 1214 checkpoint 57.0% in Claude Code), and on any newer checkpoint when released. A gain larger on the weaker checkpoint than on the stronger one was compensating for weakness. One stronger open model from another family (Kimi K3.1 Pro) checks generality, since a different family differs in more than strength. A weaker checkpoint can show a gain shrinking but not a gain holding on a stronger model, which needs a newer checkpoint.
- **H3, verification headroom.** Flash 1214 has pass@1 of 57.0% and pass@5 of 77.3% in the submission file, where

$$
\mathrm{pass@}k=\mathbb{E}_t\!\left[1-\binom{n-c_t}{k}\Big/\binom{n}{k}\right]
$$

for $c_t$ passes among $n$ attempts at task $t$ [20]. This is a ceiling, reachable only if the attempt to keep could be picked perfectly without the hidden tests. Whether a check the agent can see captures part of it is the first experiment.

## 6 Method

**Protocol.** Reported runs follow the leaderboard's protocol: all 66 tasks, at least 5 attempts each, default timeouts and resources, errored trials scored as failures, and trials caught reward hacking scored zero. Community submissions to the board are closed, so we cannot be listed. We report our points against its points.

**Sandbox and calibration.** The board's own experiments run on Modal, so reported runs do too. Screening runs on a subset use local containers instead, which costs no compute: a variant and its baseline run on the same machine, so infrastructure differences cancel, but absolute scores are not comparable with the board's and are never reported as such. Three tasks (fp8-rmsnorm-gemm, jax-speedrun-gpu and math-eval-grader) need an H100 and are left out of local screening. Before any agent is measured, the reference solutions run five times on all tasks to confirm the sandbox, as the Terminal-Bench instructions ask. The board's Claude Code point is not re-run: it is cited as published, with its settings read from its submission file. We run mini-swe-agent with the same model and effort, on a 20-task subset with three attempts and a per-trial cost cap, and sanity-check it against the Vals.ai figure. A gap with a published figure is explained before anything is built on it. The full protocol of 66 tasks and five attempts is run when a result is reported.

**One change at a time.** A result belongs to the agent, model, provider and settings together. Each part is added alone to the frozen baseline and compared on the same tasks, model and caps. Variants are tuned on a fast subset of about 20 tasks and reported on tasks they never saw. Every part tried is reported, not only the winners, to avoid selective reporting across many comparisons.

**Intervals and power.** The board's interval is computed from per-task standard errors with the tasks held fixed,

$$
\widehat{\mathrm{SE}}=\frac{1}{|\mathcal T|}\sqrt{\sum_{t}\frac{\hat p_t(1-\hat p_t)}{K-1}},\qquad \hat p_t=\frac{1}{K}\sum_k r_{t,k},
$$

so it measures run noise and suits comparisons on this benchmark. A claim that a part helps in general needs task sampling in the interval. For a paired comparison at 80% power and 5% significance, the minimum detectable difference is approximately

$$
\mathrm{MDE}\approx\sqrt{\frac{7.84\,d}{n}},
$$

with $n$ tasks and $d$ the share of tasks on which the two configurations differ. For $d$ between 15% and 25% (the assumption made on 2026-12-26), 66 tasks resolve about 13 to 17 points, 250 tasks about 8, and 5 points needs 500 to 800. The phase 0 baseline measured $d$ at 33% (mean pairwise disagreement between attempts of one configuration, a lower-bound proxy), which gives about 36 points at 20 tasks, 20 at 66 tasks, 10 at 250 tasks, and about 1,000 tasks for 5 points (Section 10, `results/phase0.md`). Terminal-Bench alone therefore cannot show that a part helps beyond its 66 tasks, so a second code-graded suite of a few hundred containerised tasks carries the comparisons between parts, reported separately and never pooled. Time-windowed suites with tasks newer than the models limit contamination; SWE-rebench and SWE-bench-Live are candidates and SWE-bench Pro is one to check. SWE-bench Verified is excluded [22, 23]. The choice is made in phase 0 after checking size, languages, cost per trial and licence, and is frozen with version, task ids and date.

**Cost.** CPS as defined in Section 3. A routing saving counts failed cheap attempts and extra calls. The share of runs ended by a cap is reported.

**Integrity.** The agent runs inside the task container, where it can run any command the task allows, so the API key must never be placed there: model calls go through a host-side proxy that adds the key, and the container holds a dummy. (The phase 0 baseline did not do this; see Section 10.) Some tasks upload their tests only after the agent has finished, which limits what tampering is possible. Trajectories are checked for answer look-ups and test tampering by a pattern scan of every command plus hand review, as under Grader integrity. Failures are attributed to the model, the agent, the task or the grader from notes written at each first wrong step, grouped and counted until new runs add no new types. Caps are enforced outside the model. Runs should check free disk before starting and while running, because a full disk crashed an early local run and stopped the phase 0 baseline, and its errors looked like agent failures; the phase 0 harness had no such check.

**Pinning.** For every run we record the model and checkpoint, provider, quantisation, context limit, agent version, prompts, caps (steps, tokens, dollars, time), temperature, reasoning effort, compaction threshold, network policy, benchmark and task versions, and prices. A model update after the baseline is frozen starts a new baseline.

**Simulated policies and contamination.** Oracle routers and cascades replayed from recorded runs are bounds, labelled simulated until real runs confirm them. A replayed escalation assumes a fresh attempt with uncached input, the pessimistic case for cache loss. Any model may have seen a public benchmark and no model card states a training cutoff, so results say so and flag models released after a benchmark's tasks. The protocol follows published guidance on agent evaluation [25, 26].

**Grader integrity.** Every trial that passes is checked for reward hacking: tampering with tests or graders, copying a reference solution, or fetching the expected answer [24]. Flagged passes are read by hand, and every score is reported both with and without confirmed cases. The definitions are fixed before the trajectories are read. This protects the validity of our scores, and the behaviour is also studied in AI safety. We report how often it occurs in our runs and make no claim about the safety of the model in general.

## 7 Experimental plan

```mermaid
flowchart LR
  A["Oracle, 5 runs, all tasks, Modal"] --> C["mini-swe-agent + Flash at the same effort: 20-task subset"]
  C --> D["Pinned fork = frozen baseline"]
  D --> E["Add one part"]
  E --> F["Screen on 20-task subset"]
  F -- "pays" --> G["Full run: 66 tasks, 5 attempts"]
  F -- "does not pay" --> H["Discard and report"]
  G --> I["Durability: other checkpoints, one other family"]
  I --> J["Report against the board"]
  H --> E
  J --> E
```

**Figure 2.** Experimental pipeline. Each part passes through the same screen, full run and durability test.

**Table 3.** Phases.

| Phase | Work |
| --- | --- |
| 0. Setup and calibration | Oracle five times on all tasks on Modal. Run mini-swe-agent with Flash at the same effort on the 20-task subset. Freeze the subset and choose the second benchmark |
| 1. Open agent | Pinned fork of mini-swe-agent, checked unchanged against the published agent, with step, time and dollar caps. Failed trajectories of both agents are read to see what accounts for the gap |
| 2. Agent parts | Verification and retries first, then context and caching, tools, planning, one at a time |
| 3. Model choice (optional) | Oracle headroom and simulated cascades from recorded runs. A router only if the headroom is large |
| 4. Serving | Other providers, quantisation, self-hosting if the saving justifies it |
| 5. Training | Distillation or fine-tuning, with its own budget, if earlier results justify it |
| 6. Harness learning, runtimes | A trace analyser proposing harness changes on held-out tasks, and other runtimes |

Verification and retries come first because they need no second model and their headroom is visible (H3). Claude Code is closed, so it is a point to beat and not something we extend. A new agent loop is written only if a part cannot be added to the fork, and the write-up says why.

**The release is the agent itself.** The parts that pass go into the fork, which is published with default configurations for open-weight models, its measured cost-score point, and caps that keep a run's cost bounded. It runs on real repositories as well as on the benchmark, and its effect is checked on a second suite so that it is not tuned to Terminal-Bench alone. Parts that pay are offered upstream to mini-swe-agent. If no part pays, the release is the reference frontier, the protocol and the negative results.

**Budget** follows the design: variants are screened on small subsets and only finalists get a full run. A full Flash run on the board's protocol costs about $70 in tokens ($0.21 per trial, matching our own measurement of $0.214 over the 60 phase 0 baseline trials) plus roughly $105 to $165 of Modal compute at list prices. The reference-solution check on Modal cost $33.43 for 328 trials: about $20 for the H100 used by the three GPU tasks (15 trials, including two that hung) and about $13 for CPU and memory across all tasks, roughly $0.04 per reference trial. A trial of mini-swe-agent with Flash 1214 costs on the order of $0.1 to $0.2 in tokens and takes from tens of minutes to hours, so screening runs carry a per-trial cost cap. A screen of 20 tasks with three attempts is 60 trials; the phase 0 baseline cost $12.87 in tokens, with a median of 32 minutes per trial and a few trials running for hours. A Kimi K3.1 Pro trial costs about $3.29. Serving and training phases are not yet estimated and are decided on earlier results.

## 8 Threats to validity and limitations

- **Construct validity.** Terminal-Bench measures terminal work, not repository issues, and results are code-graded, so they say nothing on whether a person would merge a change. Cost depends on effort settings and billing, hence the 30% tie rule. Open-weight status is classified from vendor cards and Vals.ai and is not verified for every leaderboard row. In our reference-solution check on 2026-12-26, 322 of 328 completed trials passed. One task, protein-autointerp-disulfide, failed 5 of 5 because its reference solution downloads a file that returns 404; this is reported upstream (issue 2923) and fixed in task version 2.0.7, but the registry copy of terminal-bench@4.1.0 that we ran still serves 2.0.6. One, kv-live-surgery, failed once at a measured 4.96x speedup against a 5.0x threshold, a task with open upstream reports on its grading, and one, react-lead-form, exits non-zero in its reference solution yet scores 1.0 (issue 2924). A flawed or marginal task can cost a score point for reasons unrelated to the agent.
- **Internal validity.** The board's Claude Code point is read from its submission file and not re-run, so differences in provider or limits cannot be ruled out, and the mini-swe-agent baseline is checked only against a secondary figure. Hosted providers can change what they serve, and input prices for Flash 1214 on OpenRouter ranged from $0.02 to $0.90 per million tokens across providers on 2026-12-26, with quantisations from fp4 to fp8. We pin the provider and record its price. Run-to-run noise is bounded by five attempts but not removed.
- **Statistical validity.** The board's interval ignores task sampling, and 66 tasks resolve only large differences, hence the second benchmark. Many parts mean many comparisons, hence full reporting of every part and a held-out split.
- **External validity.** One benchmark with 66 public tasks, one model family at start, and a durability ladder that can show a gain shrinking but not holding on a stronger model until a newer checkpoint exists.
- **Evidence quality.** Leaderboard figures come from the repository files, which match the published board. The Vals.ai figure is secondary, and the prior-art figures in Section 2 come from vendor posts, preprints and search results. Preprints are not peer reviewed.
- **No listing.** Submissions are closed, so a "first place" would be a point read against the board, not a ranking.

**Out of scope, and why.** Production infrastructure (queues, durable execution, observability, scaling): Terminal-Bench runs isolated tasks one at a time, so it cannot measure these, and doing them properly is a separate engineering effort. Reported costs therefore leave out production overheads such as idle compute and runs that never finish. Human review, and model safety beyond the grader-integrity check in Section 6: the benchmark is code-graded and measures neither. Lab-side progress that makes models cheaper on their own (pretraining, new architectures, hardware): we can neither influence nor test it, and it moves the baseline, which is why a model update starts a new baseline (see Pinning). The cost caps of the released agent are in scope. A result here says which parts pay on a given model at a given time. It is not a claim about the cheapest route to this capability overall.

## 9 Reproducibility and open practice

This document is the starting point, not the whole project. The repository grows with the work and is published in stages, one per finished phase.

**What is published.** The pinned fork of the agent and its configurations, the run scripts and the protocol, frozen results tables (every part tried, with its effect and interval, each stating benchmark and task version, tasks and attempts, model and provider, and caps), failure analyses, and the figures with the scripts that make them. Figure 1 is regenerated by `node figures/frontier.js <path to leaderboard/submissions> figures/frontier.svg` from the public leaderboard data [1]. Raw trajectories are released as a separate dataset linked from here, after they are checked for credentials.

**What is not.** Credentials, private working notes, and experiments still in progress. Work in progress stays private until its phase is reported, and every part tried is reported then, so nothing is dropped silently.

**Rules once published.** The history is append-only. Facts that change, such as scores and prices, are dated and refreshed at the start of each phase and when a new benchmark version, a better open-weight model, a new reference agent or a benchmark flaw appears. A refresh never rewrites results. A new model, version or agent starts a new baseline, and the question changes only by explicit decision with the reason in the commit.

**Licence.** Code is released under the MIT licence (see `LICENSE`). Text, figures and data are released under CC BY 4.0, <https://creativecommons.org/licenses/by/4.0/>.

## 10 Amendments

The plan is versioned. Changes after publication are listed here with their date and reason; the history is append-only. The success and failure criteria in Table 2 are unchanged, and no reported run had started when these amendments were made.

**Amendment 1, 2026-12-28, after the phase 0 baseline** (results in `results/phase0.md`).

1. **Power was lower than assumed.** The disagreement between attempts of the same configuration was measured at $d$ = 33%, not the assumed 15% to 25%. Consequences: a 20-task screen resolves only score differences of about 36 points, and 66 tasks about 20. Screens on the 20-task subset therefore use **cost per task as the primary outcome** (a paired comparison on the same tasks detects about a 17% saving with three attempts, under stated assumptions), and report score only for very large effects. A claim that a part changes score needs the full 66 tasks or the second suite, as already stated in Section 6; the amendment adds that the 66-task run alone resolves about 20 points.
2. **The Integrity paragraph in Section 6 was wrong for the baseline.** The agent runs inside the container and the key was in its environment; agents printed it. No command in any trial used it, so scores and costs are unaffected. Later runs isolate the key with a host-side proxy. The same paragraph now states that the phase 0 harness did not check free disk.
3. **Phase 0 findings recorded, not acted on.** The baseline scored 55.0% (33 of 60) at $0.390 per solved task, between the board's Claude Code point and the Vals.ai figure, with an interval that covers both. The grader integrity check found no confirmed tampering in the 33 passes. The laptop's six-hour sleep distorted one trial; the pre-written rule was kept and both scores are reported.

## References

1. Marten, R., Shaw, A., Bercovich, I., Droste, B., et al. *Terminal-Bench* (v4.1.0, 2026), software and leaderboard submissions, commit of 2026-12-22. https://github.com/harbor-framework/terminal-bench. Repository citation file: DOI [10.5281/zenodo.22105680](https://doi.org/10.5281/zenodo.22105680) (it still names v4.0.0).
2. Harbor Framework Team. *Harbor: A framework for evaluating and optimizing agents and models in container environments* (2026). DOI [10.5281/zenodo.20953922](https://doi.org/10.5281/zenodo.20953922).
3. Yang, J., Jimenez, C. E., Wettig, A., Lieret, K., Yao, S., Narasimhan, K., Press, O. SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering. *NeurIPS* 2024. [arXiv:2405.15793](https://arxiv.org/abs/2405.15793). (mini-swe-agent: <https://github.com/SWE-agent/mini-swe-agent>.)
4. Vals.ai. *Terminal-Bench 4.1 benchmark page*, accessed 2026-12-26. https://www.vals.ai/benchmarks/terminal-bench-4-1.
5. Liu, Y., Han, Z. What Does a Harness Buy? Tokens, Mostly. [arXiv:2610.04433](https://arxiv.org/abs/2610.04433) (2026), accepted at ICLR 2027.
6. Zhang, Y., Wang, J., Ge, Y., Xu, W., Hamm, J., Reddy, C. K. Stop Comparing LLM Agents Without Disclosing the Harness. [arXiv:2605.23950](https://arxiv.org/abs/2605.23950) (2026).
7. Tan, Y., Jia, Y., Zhu, Y., Han, W., Wang, S., He, J. Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench. [arXiv:2612.00693](https://arxiv.org/abs/2612.00693) (2026).
8. Segato, G. Quantifying infrastructure noise in agentic coding evals. Anthropic Engineering, 5 February 2026. https://www.anthropic.com/engineering/infrastructure-noise.
9. Gandhi, S., Naik, A., Xie, Y., Rose, C. An Empirical Study on Strong-Weak Model Collaboration for Repo-level Code Generation. [arXiv:2505.20182](https://arxiv.org/abs/2505.20182) (2025).
10. Zhou, B., Sviridov, G., Ustiugov, D., Javaid, H. Reducing Inference Cost of Coding Agents with Timeout Cascades. [arXiv:2611.24324](https://arxiv.org/abs/2611.24324) (2026).
11. Yang, P., et al. TwinRouterBench: Fast Static and Live Dynamic Evaluation for Realistic Agentic LLM Routing. [arXiv:2605.18859](https://arxiv.org/abs/2605.18859) (2026).
12. Kumar, P., Pandey, R. K. TurnCost: Turns, Not Observations: Cache-Aware Loop Engineering for Coding Agents. [arXiv:2610.15093](https://arxiv.org/abs/2610.15093) (2026).
13. Lo, T. Auto Router: Opus level quality at up to 27% lower cost. LiteLLM blog, 8 August 2026. https://docs.litellm.ai/blog/auto-router-terminal-bench-benchmark.
14. Runkle, S., Yurtsev, E. How to Build a Model Router in the Harness. LangChain blog, 1 October 2026. https://www.langchain.com/blog/how-to-build-a-model-router-in-the-harness.
15. JFrog. Why Model Routing Backfires and How to Build Agents That Don't Burn Your Budget. 23 July 2026. https://jfrog.com/blog/why-model-routing-backfires.
16. Yoon, Y., et al. PaT: Planning-after-Trial for Efficient Test-Time Code Generation. *ACL* 2026. [arXiv:2605.07248](https://arxiv.org/abs/2605.07248).
17. Ong, I., Almahairi, A., Wu, V., Chiang, W.-L., Wu, T., Gonzalez, J. E., Kadous, M. W., Stoica, I. RouteLLM: Learning to Route LLMs with Preference Data. [arXiv:2406.18665](https://arxiv.org/abs/2406.18665) (2024).
18. Chen, L., Zaharia, M., Zou, J. FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance. [arXiv:2305.05176](https://arxiv.org/abs/2305.05176) (2023).
19. Jimenez, C. E., et al. SWE-bench: Can Language Models Resolve Real-World GitHub Issues? [arXiv:2310.06770](https://arxiv.org/abs/2310.06770) (2023).
20. Chen, M., et al. Evaluating Large Language Models Trained on Code. [arXiv:2107.03374](https://arxiv.org/abs/2107.03374) (2021).
21. Epoch AI. *Terminal-Bench 4.0.0*, benchmark review, 4 September 2026. https://epoch.ai/benchmarks/terminal-bench-4/review.
22. Epoch AI. *SWE-bench Verified*, benchmark review. https://epoch.ai/benchmarks/swe-bench-verified/review.
23. OpenAI. Why SWE-bench Verified no longer measures frontier coding capabilities. 23 February 2026. https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/.
24. Rajan, S. Auditing Reward Hackability in Code RL Training Environments. [arXiv:2606.16062](https://arxiv.org/abs/2606.16062) (2026).
25. Husain, H., Shankar, S. *AI Evals: Everything You Need to Know*. https://hamel.dev/blog/posts/evals-faq/.
26. Anthropic. *Demystifying evals for AI agents*. https://www.anthropic.com/research/demystifying-evals-for-ai-agents.
27. Artificial Analysis. *Coding Agent Index v2.1, methodology*. https://artificialanalysis.ai/methodology/coding-agents-benchmarking.
