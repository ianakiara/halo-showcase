# Submission

Public evidence copy of the final ft-gemma v2 submission (`247e6ab8`).

## Track

- Track: `ft-gemma`
- Model: `google/gemma-4-E2B` (rev `433813a669639fd7eaa83155828e9000ed357d53`, Apache 2.0)
- Best-use tracks: none
- Team lead: `@ianakiara`
- Intended public branch `ft/gemma-fall-stream` (Halo base `f46dfdbb0bd1217101ed308fd449485d0602d01e`).

## What changed and why

Closeby v2 keeps the streaming scorer and prompt format (`p0`, vision budget 70, fp32 logit margin). Stock Halo SFT trains rank-16 LoRA across the language model’s attention and MLP projections. The [UP-Fall split manifest](manifest.json) records 1,084 clips across 17 subjects and 1,965 training windows, including 945 falls and 1,020 hard-negative daily activities. The split audit found zero shared subjects, clips, or frame paths.

## Result

SEALED UP-Fall includes 262 camera clips and 9,590 looks from subjects 2, 4, 15, and 16. Camera 1 and Camera 2 views of the same trial are paired and dependent. The three paired repeats on one H200 used the same seed-42 adapter. Reported DEV selection on subjects 11 and 17 chose margin thresholds of `+4.375` for the adapter and `+0.875` for bare Gemma. Both rules use `0.25 s` and `1-of-1`. The checkpoint and rule lock chronology remains unverified, as do the contents and publication timing of the public evaluation export. A catch is an alert in `[fall_start, fall_end + 2.0 s]`.

The [sealed aggregate](sealed_r3_aggregate.json) records the held-out results. The 95% intervals use a clip-level bootstrap. Paired views can make these intervals narrower than trial-level intervals.

| SEALED metric (262 camera clips, 9,590 looks, 3x repeats) | Bare Gemma 4 E2B | Trained (`arm_g1_s42` ckpt-246) |
| --- | ---: | ---: |
| Clip F1 `[95% CI]` | 0.6064 `[0.5525, 0.6633]` | **0.95** `[0.9182, 0.9764]` |
| Look AUROC `[95% CI]` | 0.2669 `[0.2381, 0.2979]` | **0.9661** `[0.9567, 0.9746]` |
| Fall clips caught, of 114 | 114.0 | **114.0** |
| No-fall clips with false alarm, of 148 | 148.0 (`1.0` rate) | **12.0** (`0.0811` rate) |
| False alarms per monitored hour `[95% CI]` | 187.3481 `[168.4278, 204.1721]` | **15.1904** `[7.5628, 24.1936]` |
| Precision | 0.4352 | **0.9047** |
| Median time to alert, s `[95% CI]` | **1.3432** `[1.186, 1.648]` | 1.4089 `[1.2824, 1.6631]` |
| Native uncalibrated `thr=0.0` Clip F1 (`FA / 148`) | 0.6064 (`148.0`) | **0.8321** (`46.0`, `58.2299 FA/hr`) |
| Retrain seeds 43 / 44 Clip F1 (AUROC) | 0.6064 (0.2669) | **0.95** / **0.95** (0.9671 / 0.9609) |
| Activities 01-04 caught of 24 / Act 05 labeled of 18 (zero-span FA of 6) | 24 / 18 (6 FA) | **24 / 18** (6 FA) |
| ADL FAs: Act 06Walk (`/22`), 07-10 (`/24` ea), 11Lay (`/24`) | 22.0 / 24.0 / 24.0 | **1.0 / 0.0 / 5.0** |

Bare Gemma alerts on every clip. The trained adapter cuts false alarms by `91.9%` and adds `0.0657 s` to median alert time.

On DEV, clip F1 was 0.625 for [bare Gemma](dev_bare_report.json) and 1.0 for the [selected adapter](dev_g1_ckpt246_report.json). Look AUROC was 0.2373 and 0.9745, respectively. The [selection config](pick_v2.json) records the rules and adapter hashes.

## How to reproduce

Run `bash scripts/fall_stream_v2/train_v2.sh` on the submission checkout to train from the pinned UP-Fall sources. The three sealed passes of the selected adapter took 237.62 to 241.53 s each with precomputed pose. End-to-end runtime is unmeasured. [Pass 1](sealed_trained_s42_r1_receipt.json) · [Pass 2](sealed_trained_s42_r2_receipt.json) · [Pass 3](sealed_trained_s42_r3_receipt.json)

```bash
# Set EVAL_DATA to a verified local evaluation dataset.
export EVAL_DATA=/path/to/upfall_eval
SPLIT=sealed SEED=42 ADAPTER='' bash scripts/fall_stream_v2/eval_v2.sh
SPLIT=sealed SEED=42 ADAPTER=Anivashisht/halo-gemma-4-e2b-upfall-v2-lora \
  ADAPTER_REVISION=7673ab02339ad14691576649ce05daedca9b6dc4 bash scripts/fall_stream_v2/eval_v2.sh
```

## What it builds on

- `google/gemma-4-E2B` rev `433813a669639fd7eaa83155828e9000ed357d53` (Apache 2.0)
- `hanhutdev/UP_fall_dataset` rev `840cc48eed1503982f64f77ffb023853a06d9058` & `simplexsigil2/omnifall` rev `83572a37b9e3081df8c06a56874b1d1f2a19386c` (`labels/up_fall.csv`, CC BY-NC-SA 4.0)
- `PekingU/rtdetr_r50vd_coco_o365` rev `457857ce...` & `usyd-community/vitpose-base-simple` rev `a93ac0c6...` (Apache 2.0)
- `whitecircle/halo` base `f46dfdbb0bd1217101ed308fd449485d0602d01e` & Closeby v1 `scripts/fall_stream/`

## Limits

- TRAIN, DEV, and SEALED share one staged lab and the same two cameras. Healthy volunteers perform falls and daily activities for the benchmark. Long activity clips are capped at 12 s.
- The [OmniFall README](https://huggingface.co/datasets/simplexsigil2/omnifall/blob/83572a37b9e3081df8c06a56874b1d1f2a19386c/README.md#license) specifies [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) for annotations and split definitions. UP-Fall frames have separate research terms. The 6 zero-span `activity_05` clips account for 6 of the trained arm's 12 false-alarm clips.

## Acknowledgment

- Rules read and accepted by: @anispiderman, 2026-12-12
