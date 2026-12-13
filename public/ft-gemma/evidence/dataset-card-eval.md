---
license:
  - mit
  - cc-by-4.0
tags:
  - halo
  - white-circle-halo-competition
  - fall-detection
  - video
---

# Fall stream evaluation dataset

This evaluation dataset was made for the White Circle Halo Competition.
It is intended for evaluating fall alerts from video. It does not provide medical advice.


## Contents

The sealed evaluation uses 83 clips, with 38 fall clips and 45 no-fall clips.
The evaluation bundle pairs a `clips.jsonl` clip list with the corresponding videos.
The evaluation command reads the clip list and videos, decodes frames, and scores looks with frame and pose inputs.

## Labels: pending

The supplied `fall_spans` in the scored bundle cover 83 clips. They give fall start and end times for the 38 fall clips and are empty for the 45 no-fall clips.
The dataset omits these labels unless the owner decides to publish them.
The videos and clip metadata alone are insufficient to reproduce the reported scores.

## Sources and attribution

| Source repo ID | Pinned revision | Licence | Attribution |
| --- | --- | --- | --- |
| `Voxel51/GMNCSA24-FO` | `2c010888a9f01f567c03805c316ed12cf7fc3844` | MIT | Paula Ramos (Voxel51), derived from GMDCSA24 (E. Alam et al., MIT License) |
| `yhqs06/fall-detection-posture-classification` | `c63c62ed0f11905e66cfe3fa44903f9195ce5930` | CC-BY-4.0 | Patrick O. Ogbuitepu, University of Essex MSc Dissertation (2024; CC BY 4.0 public release) |

## Source rights and reproducibility check (local staging only)

- [Voxel51's pinned Hub card](https://huggingface.co/datasets/Voxel51/GMNCSA24-FO/blob/2c010888a9f01f567c03805c316ed12cf7fc3844/README.md) lists MIT and links the authors' repository. The authors' versioned video deposits, [GMDCSA24 v2.0](https://zenodo.org/records/12921216) and [GMDCSA24 v2.1](https://zenodo.org/records/13354453), separately list CC BY 4.0. This submission pins the Voxel51 derivative; no byte-equivalence to either Zenodo archive is asserted. Do not use the linked code repository's MIT text alone as video redistribution clearance.
- [The pinned yhqs06 Hub card](https://huggingface.co/datasets/yhqs06/fall-detection-posture-classification/blob/c63c62ed0f11905e66cfe3fa44903f9195ce5930/README.md) lists CC BY 4.0 and attributes Patrick O. Ogbuitepu. Do not substitute a different repository or revision.
- A public manifest that links to videos is not by itself a scored dataset. The official submission template calls for the full Hugging Face training dataset and an eval-data link; we have not verified organizer acceptance of a manifest-only release. Any link-based option needs the actual scored labels, byte pins, a tested rebuild, and permission to release the annotations. Do not publish embargoed labels or personal media from the local review sets.

The local historical source-pin inventory covers 169 recordings and is **not** the final 83-clip eval dataset. Before publishing, cross-check the exact scored 83 clip rows and same-key source pins; publish only the permitted rows and video locations, then prove that the submitted eval command can reconstruct its expected input folder. No sealed rows or media were exported in this check.

## Limitations

The task covers fall alerts. Inactivity and medical distress are outside its scope.
The sealed evaluation covers 38 fall clips from the listed sources.
The adapter raised a false alarm on 20 of 45 no-fall clips, which were staged activities.
False alarms on long everyday video were not measured.
The lower-false-alarm settings tested on development and screen clips caught no falls.
The shipped adapter comes from a single training run. Its rules were tuned on 14 development clips, and the sealed clip F1 intervals overlap.
The adapter is a margin classifier over a fixed answer key, not a chat model.
