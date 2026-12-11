# Submission

<!-- One page at most. This file says in words what submission.yaml says in fields, so keep the two in step:
update this file in the same commit as the manifest, and state no number here that the manifest does not hold. -->

## Track

- Track: `ft-hf`
- Model: `LiquidAI/LFM3-VL-2B` (rev `2c4698d322e04fd09df81e41d9a21dbe88b438ea`, LFM Open License v1.0): the same value as `extra.model` in submission.yaml
- Category (optimization tracks): not applicable
- Reference row (optimization tracks): not applicable
- Best-use tracks: <!-- owner fills this in -->
- Team lead: <!-- @github-handle -->
- Branch of the public fork that holds the final code: `release/ft-hf-vlm-v2` (from `whitecircle/halo` base `f872dce7b4711790923f7981f4140d48be60b4d3`, zero edits to `halo/`)

## What changed and why

We train a LoRA adapter on `LiquidAI/LFM3-VL-2B` with stock Halo SFT (`scripts/training/sft.py`, zero edits to `halo/`) so that one camera frame gets one strict JSON fall report (`fall_detected`, `posture`, `alert_level`, `confidence`). The training data is 688 frames from two public sources with their own labels; two more public sources are used only in the sealed evaluation. The sealed split was built and moved off the training machine before any model ran, and it was scored once, after the checkpoint was picked.

## Result

**The preregistered bar was missed, and nothing here changes that.** The bar was a strict-accuracy gain of at least +15 pp over both `bare` and `prompted_bare` and a strict fall-F1 gain of at least +0.15. We measured +9.21 pp over `bare` (95% CI [+6.25, +12.23], which excludes +15) and +14.04 pp over `prompted_bare`; the fall-F1 gains are +0.077 and +0.138. Both verdict scripts, the registered comparator and the preregistered rule written out in full, say NO_SHIP. No rule or threshold was edited after the result.

On the sealed split (534 frames x 10 seeds, 5,340 rows; the frame is the unit, the seeds are samples at temperature 0.2), strict accuracy rises from 72.53% (`bare`) and 67.70% (`prompted_bare`, a zero-shot instruction prompt) to 81.74%. Per-frame (seed-mean across the 534 frames), trained improves on 89 frames, worsens on 25, and ties on 420 vs `bare` (exact two-sided sign test p = 1.3e-9; vs zero-shot instruction prompt: 123 better, 24 worse, 387 tied, p = 3.2e-17). Brier falls from 0.342 to 0.077. The trained arm hit the 256-token cap on under 1% of rows.

Per source (strict accuracy, `bare` / `prompted_bare` / trained):

| Source | Frames | bare | prompted | trained | Gain vs bare |
|---|---:|---:|---:|---:|---:|
| `DeZan/fall-detection` (unseen domain) | 198 | 83.8% | 83.5% | 96.1% | +12.2 pp |
| `Simuletic/CCTV_Incident_Dataset_Fall_Lying_Down_Detection` (unseen domain) | 111 | 83.0% | 60.6% | 99.5% | +16.5 pp |
| `Voxel51/GMNCSA24-FO` | 14 | 77.1% | 64.3% | 92.9% | +15.7 pp |
| `yhqs06/fall-detection-posture-classification` | 211 | 56.1% | 56.8% | 58.3% | +2.1 pp |

The two unseen-domain sources pooled gain +13.75 pp over `bare`. On the 500-item general check (300 MMLU, 200 AQuA-RAT; greedy, 1,024 tokens), our comparator returned `REGRESSION_FAIL` because both arms exceeded the 1% token-cap limit (`at_cap_exceeds_1pct: bare 23/500 [4.6%], trained 32/500 [6.4%]`); full-500 strict moves from 62.6% to 61.0% (-1.6 pp), lenient from 63.2% to 61.4% (-1.8 pp), and uncapped-458 strict moves -0.2 pp. The measured points are the same as `result.points` in `submission.yaml`.

## How to reproduce

```bash
# 1. scoring: the three arms, both verdicts, the CIs and the per-source table (about 84 minutes on one RTX 6000 PRO)
# run from the checkout root. Submission defaults: the eval data (finetune.eval_data) in data/ft_hf_vlm/
# (sealed.jsonl and images/), the adapter (finetune.checkpoint) in models/ft_hf_vlm_adapter/, the native
# model dir built from the pinned snapshot in models/lfm3_vl_native/ (RUNBOOK section 0). Export a variable
# to use another path; OUT_DIR must be new. With these pinned inputs the kit also reads the committed
# general non-regression receipt (competition/receipts/general_compare_checkpoint-120.json).
SEALED="${SEALED:-data/ft_hf_vlm/sealed.jsonl}" ADAPTER="${ADAPTER:-models/ft_hf_vlm_adapter}" \
  MODEL_DIR="${MODEL_DIR:-models/lfm3_vl_native}" DATA_ROOT="${DATA_ROOT:-data/ft_hf_vlm}" \
  bash scripts/ft_hf_vlm/release_kit.sh "${OUT_DIR:-out/ft_hf_release_kit}"
# 2. training (from the work dir that holds data/ and models/: the config reads the training set
# (finetune.dataset) from data/train_sft_dataset/ and the native model dir from models/lfm3_vl_native/;
# see docs/ft_hf_vlm/RUNBOOK.md). The manifest's run.command is this step: bash scripts/ft_hf_vlm/reproduce.sh from
# the checkout root (REPO defaults to it; the checkout root is then the work dir; it first builds models/lfm3_vl_native/
# from the pinned snapshot and data/train_sft_dataset/ with build_splits.py --out data, ffmpeg 5.1 or newer, reusing a
# completed build) trains into a new directory per run (TRAIN_OUT_DIR, default the config's
# output_dir plus a UTC timestamp), which it prints; it runs from the submission branch only and without
# reproduce.sh exits 1 and says so.
bash scripts/ft_hf_vlm/reproduce.sh
# The training step alone (reproduce.sh runs it last), once data/train_sft_dataset/ and models/lfm3_vl_native/ are
# in the work dir and REPO is the checkout root:
# PYTHONPATH="$REPO:$REPO/scripts/ft_hf_vlm" torchrun --standalone --nproc_per_node=1 "$REPO/scripts/ft_hf_vlm/run_torch_conv.py" \
#   "$REPO/scripts/training/sft.py" "$REPO/scripts/ft_hf_vlm/configs/lfm3_vl_sft.yaml"
```

`finetune.eval_command` in submission.yaml scores one arm with three seeds (101-103); the reported result is the kit's ten seeds (101-110). It scores the trained adapter by default; to score the base model, run it in a subshell so the exports do not carry over: `(export ARM=bare ADAPTER=; <eval_command>)`.

The kit checks by default that `sealed.jsonl` (`7f45796c...`) and the adapter files `adapter_model.safetensors` (`c217bebf...`) and `adapter_config.json` match the digests pinned in `scripts/ft_hf_vlm/release_kit.sh` (set `KIT_ALLOW_CUSTOM_INPUTS=1` to evaluate fresh inputs or another adapter; then the general non-regression check reads only a receipt passed as `GENERAL_COMPARE`), and it never edits a rule or a graded row. It passes the base revision to the eval but does not hash the model files: build the native model dir from the pinned snapshot (RUNBOOK section 0). It exits nonzero if an arm, the comparator, the ship rule or the CIs fail; a NO_SHIP verdict is a result, not a failure. 1 GPU; the three arms share it. Attention is `sdpa` in bf16, and LFM3-VL's width-7 short conv runs on transformers' torch path because the pip `causal_conv1d` kernel only supports widths 2 to 4 (the measured binding is in every receipt as `conv_path`). Receipts: `competition/receipts/`.

## What it builds on

- `https://github.com/whitecircle/halo` (`f872dce7b4711790923f7981f4140d48be60b4d3`, competition branch)
- `https://huggingface.co/LiquidAI/LFM3-VL-2B` (rev `2c4698d322e04fd09df81e41d9a21dbe88b438ea`, LFM Open License v1.0)
- `https://huggingface.co/datasets/Voxel51/GMNCSA24-FO` (MIT; Paula Ramos (Voxel51), derived from GMDCSA24, E. Alam et al., MIT)
- `https://huggingface.co/datasets/yhqs06/fall-detection-posture-classification` (CC BY 4.0; Patrick O. Ogbuitepu, University of Essex MSc dissertation, 2024; attribution required)
- `https://huggingface.co/datasets/DeZan/fall-detection` (MIT; sealed evaluation only)
- `https://huggingface.co/datasets/Simuletic/CCTV_Incident_Dataset_Fall_Lying_Down_Detection` (CC BY 4.0; Simuletic, 111-image synthetic overhead CCTV sample; attribution required; sealed evaluation only)
- `https://huggingface.co/datasets/cais/mmlu` (MIT) and `https://huggingface.co/datasets/deepmind/aqua_rat` (Apache-2.0), general check only

## Limits

- The preregistered bar was missed (see Result). The fall-F1 bar was missed too, so this is a smaller, real gain, not a shipped win.
- The gain is uneven. `yhqs06` is the largest and hardest source (211 of 534 frames) and moves only +2.1 pp; most of the headline comes from sources where `bare` was already near 83%. `Voxel51/GMNCSA24-FO` has 14 frames, too few to read.
- Labels are the public datasets' own labels on single frames, so this is not a clinical or deployment benchmark.
- Checkpoint 120 was picked by the locked rule on screen and dev pooled, from 5 checkpoints of which 4 were eligible and within about 2 pp of each other. Dev is optimistic by that choice and was not corrected.
- The general check is mixed: AQuA-RAT moves -4.0 pp (n = 200) and MMLU 0.0 pp. Both arms hit the 1,024-token cap on more than 1% of items (4.6% and 6.4%), so the comparator's automated `decision` field reads REGRESSION_FAIL; the preregistered rule uses the full-500 and uncapped deltas only, both inside -2.0 pp.
- The model is single-purpose: it turns one camera frame into one JSON fall report and is not meant as a general assistant. The general check above shows what the fine-tune costs elsewhere; the judges decide whether that check applies to it.
- The comparator's fall-F1 line parses the class leniently, while the preregistered rule's fall-F1 counts an invalid reply as a missed fall. The numbers above use the strict form.
- `docs/ft_hf_vlm/PREREGISTRATION.md` section 1 lists dataset ids and revisions, and an output schema (`fall`, `reason`), that differ from the files the run used. The hash-pinned manifest `docs/ft_hf_vlm/sources.json` (sha256 `dcf98914...`, bound in `splits_manifest.json`) and `scripts/ft_hf_vlm/scorer.py` are what the splits and the grader were built from, and this page follows them. The preregistration text was not edited.
- The splits come from `scripts/ft_hf_vlm/build_splits.py`, which extracts video frames with ffmpeg 5.1 or newer, stops on a failed extraction or a decoder error and records `ffmpeg -version` in `splits_manifest.json`. The released splits predate that record, and frame decoding and PNG encoding can differ across ffmpeg builds and platforms, so a rebuild need not be byte-identical: score with the released eval data (the kit checks the digest of `sealed.jsonl`).
- The three arms ran at the same time on one GPU. Sampling is at temperature 0.2, so a rerun reproduces the distribution, not the exact rows.

## Acknowledgment

<!-- Filled once per participant, after reading the Competition Terms and the README of this branch. -->

- Rules read and accepted by: <!-- @github-handle, YYYY-MM-DD -->
