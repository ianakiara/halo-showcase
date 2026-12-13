# Closeby submission metrics: verified reference

Branch `ft/gemma-fall-stream` at `220a884a815f59b8e877ece16942b3f35d1b584f`. Seed-42 adapter SHA-256: `0e34b1deea18eb56501e0a93c8ab56c1848b37f2e6972d01bbe51d05c13f3c6d`.

The 83 sealed clips are staged: 38 falls and 45 no-fall clips. Three evaluation reads per primary arm matched on all reported metrics and confidence intervals.

| Result | Base with its frozen rule | LoRA seed 42 with its frozen rule |
| --- | ---: | ---: |
| Clip F1, conservative submission display | 0.4601 | 0.6666 |
| Clip F1, raw receipt | 0.4600938967 | 0.6666666667 |
| Falls caught (of 38) | 24.5 | 29 |
| No-fall clips with an alarm (of 45) | 44 | 20 |
| Median time to alert, in video seconds | 2.125 | 1.044 |

The fractional base catch count averages the two phase offsets. The seed-42 detector fired on 24 fewer no-fall clips (54.5% fewer); that is not a home false-alarm rate. F1 confidence intervals overlap: base [0.3350, 0.5751]; adapter [0.5412, 0.7826]. Seed 43 had the best single recorded F1, 0.6823 (29 catches, 18 false-alarm clips); seed 44 caught 30 falls with 24 false-alarm clips (F1 0.6521). Those alternate fits each have one evaluation report and do not replace seed 42. The recorded cold training run rebuilt identical adapter bytes in 1,873 seconds (32 minutes rounded up), not an inference-time measurement.

The [base](report_base.json), [seed-42](report_adapter.json), [seed-43](seed-43.json) and [seed-44](seed-44.json) local JSON reports match the contents of the four tracked receipts. Gallery examples are selected development comparisons. Experimental continuations are excluded.

## Release checklist

No numeric change is needed to the pinned submission page, details, manifest or card. Verify the public fork and fill five owner placeholders: checkpoint, train dataset, eval dataset, X post, and writeup. Train and eval cards mark labels pending; metadata alone cannot reproduce the scores. This audit neither publishes data nor changes the submission branch.
