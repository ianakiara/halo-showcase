# Submission

## Track

- Track: `ft-meta`
- Model: `meta-models/Muse-Glimmer-30B` (rev `1297fd7dfeac4598948a5d15886968435c81c2b7`, Apache 2.0)
- Category (optimization tracks): not applicable
- Reference row (optimization tracks): not applicable
- Best-use tracks: none
- Team lead: @ianakiara
- Reviewed source branch: `private/member/ani/ft-meta-ts-forecast` (from `whitecircle/halo` base `b9da225f323f6deb8153d9db6b7fc401abca8b73`)

## What changed and why

We fine-tuned Muse-Glimmer-30B with anchored stock Halo LoRA to forecast with prediction intervals and abstain on synthetic unforecastable traps. The recipe is `configs/ft_meta_ts_forecast/muse_glimmer_30b_ts_lora_anchored_r64.yaml`. Method and ablation details are in `competition/SUBMISSION_DETAILS.md`. Both files are on branch `private/member/ani/ft-meta-ts-forecast`.

## Result

The aggregate receipt covers 450 items from six domains held out from fine-tuning, with three deterministic reads of those same items. The public evaluation export’s contents and publication order relative to checkpoint and rule lock remain unverified. A cold paired reproduction remains unverified.

| Benchmark metric (`450` items, `3` repeats) | Bare `Muse-Glimmer-30B` | Prompted Bare | Classical Ensemble | Trained (`arm_d_ckpt110`) |
|---|---|---|---|---|
| **Calibrated forecast passes** | 211/450 | 188/450 | 194/450 | **315/450 (+23.11 pp vs bare)** |
| Forecast passes on forecastable items | 81/300 | 70/300 | **194/300** | 166/300 |
| Median MASE (executed forecasts, lower better) | `0.9608` | `0.9006` | `0.8825` | **`0.8253`** |
| 80% prediction interval coverage (nominal `0.80`) | `0.5470` | `0.5629` | `0.8374` | **`0.8242`** |
| Abstention recall / F1 (`n=150` traps) | `0.8667` / `0.6807` | `0.7867` / `0.7841` | `0.0000` / `0.0000` | **`0.9933` / `0.9085`** |
| Forecast emission on synthetic traps | 15/150 (`0.1000`) | 16/150 (`0.1066`) | 150/150 (`1.0000`) | **1/150 (`0.0067`)** |
| False abstentions on forecastable hard negatives | 27/48 | 6/48 | 0/48 | **4/48** |
| Strict JSON compliance | `0.9178` | `0.7200` | `1.0000` | **`1.0000`** |

The trained pass rate is exactly 315/450 = 0.7000. The [aggregate receipt](sealed_r3_summary.json) floors the floating-point mean just below 0.7 to 0.6999 in its conservative headline. The public copy omits intervals that pooled deterministic reads of the same items.

The gain over bare is calibrated abstention plus better forecasting. The classical ensemble leads on forecastable items (194/300 vs 166/300 trained). Executed-subset MASE uses different items per arm.

- Every domain held out from fine-tuning improved on `calibrated_forecast_pass_rate`: `exchange_rate` (`0.6250->0.7361`), `monash_hospital` (`0.5770->0.7692`), `monash_kdd_cup_2018` (`0.3718->0.8333`), `monash_tourism_monthly` (`0.4872->0.5256`; median MASE `1.0062->1.0832` on different executed subsets), `taxi_1h` (`0.3889->0.7083`), and `wind_farms_daily` (`0.3612->0.6250`).
- **General-500 selection gate passed at −0.60 pp** (449/500 → 446/500). See the [paired gate receipt](g1_locked_500_summary.json).

## How to reproduce

The full training schedule took 2,667 s (44.45 min). [Training receipt](train_receipt.json)

```bash
# Training (submitted run.command)
bash scripts/ft_meta_ts_forecast/reproduce.sh

# Cold Evaluation (finetune.eval_command)
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=. python -B -m scripts.ft_meta_ts_forecast.judge_eval \
  --submission competition/submission.yaml ${MODEL:+--model="$MODEL"} --split sealed \
  --seeds "${SEEDS:-101,102,103}" --out-dir "${OUT_DIR:-${HALO_DATA_ROOT:-${TMPDIR:-/tmp}}/ft_meta_ts_eval}" \
  ${ADAPTER_REVISION:+--adapter-revision="$ADAPTER_REVISION"}
```

## What it builds on

- `whitecircle/halo` (`b9da225f323f6deb8153d9db6b7fc401abca8b73`)
- `meta-models/Muse-Glimmer-30B` (rev `1297fd7dfeac4598948a5d15886968435c81c2b7`, Apache 2.0)
- `autogluon/chronos_datasets` (rev `eeecad0b82a8c237e212ce6f8d1abecb513e2cec`)
- `HuggingFaceH4/ultrachat_200k` & GSM8K (on-policy general anchor replay)
- `cais/mmlu` (MIT) & `deepmind/aqua_rat` (Apache 2.0) for G1 non-regression evaluation

## Limits

- Forecast horizons vary by item. Conformal calibration claims apply only to horizons with fitted calibration. The trap-emission metric counts forecasts on synthetic unforecastable series.

## Acknowledgment

- Rules read and accepted by: @anispiderman, 2026-12-12 (team lead @ianakiara to add handle/date before final review)
