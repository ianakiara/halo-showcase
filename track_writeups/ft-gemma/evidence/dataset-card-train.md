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

# Fall stream training dataset

This training dataset was made for the White Circle Halo Competition.
It is intended for training fall alerts from video. It does not provide medical advice.


## Contents

The training clip list covers 62 clips from the pinned source videos. The entry uses the training split for supervised fine-tuning.
The video manifest records each clip's source path, revision, byte count and checksum.
The training script decodes frames and adds pose text. It builds training rows from selected windows using the same input format as evaluation.

## Labels: pending

The clip-level fall annotations cover the 62 training clips. They mark the time spans of falls, with empty spans for clips without a fall.
The supervised window labels mark a selected look as `fall` or `not_fall`. Selected windows come from a subset of the training clips.
The dataset omits these labels unless the owner decides to publish them.
The videos and clip metadata alone are insufficient to reproduce the supervised training rows.

## Sources and attribution

| Source repo ID | Pinned revision | Licence | Attribution |
| --- | --- | --- | --- |
| `Voxel51/GMNCSA24-FO` | `2c010888a9f01f567c03805c316ed12cf7fc3844` | MIT | Paula Ramos (Voxel51), derived from GMDCSA24 (E. Alam et al., MIT License) |
| `yhqs06/fall-detection-posture-classification` | `c63c62ed0f11905e66cfe3fa44903f9195ce5930` | CC-BY-4.0 | Patrick O. Ogbuitepu, University of Essex MSc Dissertation (2024; CC BY 4.0 public release) |

## Source rights and reproducibility check (local staging only)

- [Voxel51's pinned Hub card](https://huggingface.co/datasets/Voxel51/GMNCSA24-FO/blob/2c010888a9f01f567c03805c316ed12cf7fc3844/README.md) lists MIT and links the authors' repository. The authors' versioned video deposits, [GMDCSA24 v2.0](https://zenodo.org/records/12921216) and [GMDCSA24 v2.1](https://zenodo.org/records/13354453), separately list CC BY 4.0. This submission pins the Voxel51 derivative; no byte-equivalence to either Zenodo archive is asserted. Do not use the linked code repository's MIT text alone as video redistribution clearance.
- [The pinned yhqs06 Hub card](https://huggingface.co/datasets/yhqs06/fall-detection-posture-classification/blob/c63c62ed0f11905e66cfe3fa44903f9195ce5930/README.md) lists CC BY 4.0 and attributes Patrick O. Ogbuitepu. Do not substitute a different repository or revision.
- A public manifest that links to videos is not by itself a scored dataset. The official submission template calls for the full Hugging Face training dataset and an eval-data link; we have not verified organizer acceptance of a manifest-only release. Any link-based option needs the actual scored labels, byte pins, a tested rebuild, and permission to release the annotations. Do not publish embargoed labels or personal media from the local review sets.

Frozen training inputs at `220a884a815f59b8e877ece16942b3f35d1b584f`:

- `train_videos.jsonl`: SHA-256 `c082b2b828a1bcc4a7bde0f82b5442de70d527e3d149927cd7265605063dbf8a`.
- `clips_train.jsonl`: SHA-256 `be60a4e3f2b560fb2cd21588aad94536950416daa64a629ce7a83ffdd5046abe`.
- `windows_W2_F4_train_train.jsonl`: SHA-256 `a779672d49738b3b68e741bbe0c3d6239b14ffb818fd94faf138a033ab608cb3`.

Clean source/decode smoke: downloaded `data/01.mp4` (no fall) and `data/01-2.mp4` (fall) anonymously at the pinned Voxel51 revision, starting with a fresh git archive and no cached video/frames. Both matched the locked byte size and SHA-256. The official decoder on macOS wrote the expected 91 and 50 frames, respectively. This does not verify Linux JPEG byte equivalence, pose extraction, full training, or model scores.

## Limitations

The task covers fall alerts. Inactivity and medical distress are outside its scope.
The sealed evaluation covers 38 fall clips from the listed sources.
The adapter raised a false alarm on 20 of 45 no-fall clips, which were staged activities.
False alarms on long everyday video were not measured.
The lower-false-alarm settings tested on development and screen clips caught no falls.
The shipped adapter comes from a single training run. Its rules were tuned on 14 development clips, and the sealed clip F1 intervals overlap.
The adapter is a margin classifier over a fixed answer key, not a chat model.
