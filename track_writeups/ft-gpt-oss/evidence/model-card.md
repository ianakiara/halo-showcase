---
license: apache-2.0
base_model: unsloth/gpt-oss-20b-BF16
library_name: peft
language:
  - en
tags:
  - halo
  - ft-gpt-oss
  - reward-model
  - generative-judge
---
# FastJudge · gpt-oss-20b

A rank-16 LoRA adapter for choosing between two replies. We trained it with Halo for the `ft-gpt-oss` track of the **White Circle Halo Competition**. The target is a short critique and a choice in JSON. On the first pass 10,541 of 10,578 calls met the strict format. We did not establish general chat performance on a formal benchmark.

## How we trained it

We kept `unsloth/gpt-oss-20b-BF16` frozen at `cc89b3e7fd423253264883a80a4fa5abc619649f`. Two teachers reviewed each candidate pair independently through OpenRouter. Their agreement is a model label. We presented the 1,112 retained training pairs in both orders, giving 2,224 rows.

Halo split those rows into 2,112 training rows and 112 internal validation rows. When we reconstructed the split with seed 42, 104 of 112 internal validation rows had a reversed copy in training. The separate 248-row validation file in the dataset was outside that split. We used the final checkpoint, step 264, after two epochs. The trainer ran for 803.7 seconds on one RTX PRO 6000 with data staged.

- LoRA rank 16, alpha 32, dropout 0.05 on `q_proj`, `k_proj`, `v_proj` and `o_proj`
- Stock Halo SFT, learning rate 0.0001, cosine schedule, 4,096-token sequences, seed 17
- Training config `configs/ft_gpt_oss_datadoctor/ft_gpt_oss_20b_datadoctor_1gpu.yaml`
- Adapter SHA-256 `360f459d8ab23896367694b7329ca6f92e1cb64e823c6146e9c181662318ee97`
- Training file SHA-256 `5172e60aa632d4fbafa3830c67cb9b52736546fb00f8d886b7bcb10765b408b5`

## RewardBench 2

Each of 1,763 non-tie items has a preferred reply and three alternatives. To earn the point, the judge must pick the preferred reply in all three comparisons, using one preselected order per pair. We also ran the reverse order. Both models used the same empty analysis channel, character limits of 1,600 for the prompt and 2,000 per reply, and a 1,024-token output cap.

| Measure | Base | FastJudge |
| --- | ---: | ---: |
| All three correct, three passes on the same items | 2,444 / 5,289 (46.21%) | 3,602 / 5,289 (68.10%) |
| All three correct, first pass | 812 / 1,763 (46.06%) | 1,212 / 1,763 (68.74%) |
| All six correct, first pass | 31.37% | 57.68% |
| Correct on 9,348 calls with two readable verdicts | 81.18% | 86.01% |
| Strict JSON, first pass | 61.31% | 99.65% |
| Runaway loops, first pass | 194 / 10,578 | 5 / 10,578 |
| Mean output tokens, first pass | 211.4 | 84.7 |
| Evaluation time after server readiness, first pass | 670.2 s | 351.8 s |

The primary gain was 21.89 percentage points across three passes. On pass one FastJudge alone solved 517 items and the base alone solved 117. A runaway loop hit the token cap and met the repeated-text rule in `loop_rate_vllm_receipt.json`. Evaluation used vLLM 0.32.0 with up to 128 concurrent requests.

**Readable verdicts.** On the 9,348 comparisons where both answers were readable, the gain was 4.84 percentage points (95% interval +3.85 to +5.82, clustered by item). Math fell by 0.64 points and precise instruction following by 1.03. This comparison selects a subset and uses individual calls, so it cannot decompose the full item-level gain.

**Reasoning enabled on the base.** A separate Hugging Face run reused 300 RewardBench 2 items. The prespecified parser recovered 783 additional base verdicts. FastJudge with reasoning off still won 199 items against 177 for the base with reasoning on (+7.33 points, paired 95% interval +1.33 to +13.67). Mean output was 85.15 tokens against 246.39.

## Protocol changes

The original Hugging Face test improved by 21.10 points. The base model hit the token limit on 2.22% of calls, above our planned 1% threshold for stopping. We went beyond that plan to measure three passes in vLLM with the same adapter. The old parser accepted two capped base outputs in pass three. Treating them as invalid leaves the all-three-wins totals unchanged. The current code invalidates capped outputs.

## Reproduction and limits

Use `ft/gpt-oss-datadoctor` at `9b402a9fbf5b4a60fafafb44bf2b84952675665e` and the pairwise prompt, parser and template in `scripts/competition/ft_gpt_oss_datadoctor/` and `jinja-templates/gpt-oss/gpt-oss-multiturn.jinja`. Load the adapter alongside the pinned base with `serve_vllm`. Use `run_submission_eval --arm both --suite rb2` with the adapter path, server URL and seeds 17, 29 and 43. See `competition/SUBMISSION_DETAILS.md` for exact commands, registered controls, sources and rounding. Figures follow the conservative competition convention. Gains use underlying counts and can differ from subtraction of the displayed rates.

RewardBench v1 informed development. A response-inclusive overlap scan flagged 36 scored RewardBench 2 items. The first-pass gain was 22.92 points after excluding them. Including critiques flagged 37 items, leaving a gain of 22.88 points on pass one. The input limits affected 1,040 of 1,763 items. In an exploratory analysis, the pooled gain on the remaining 723 was 15.58 points. Use for preference research only. The teachers were `deepseek/deepseek-v4.1-flash-1017` and `openai/gpt-6-luna` via OpenRouter.

The base and adapter use Apache-2.0. Halo has its own license.
