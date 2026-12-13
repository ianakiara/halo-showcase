---
title: Bounded ReFT — SQLite repair on frozen Nemotron
emoji: 🧱
colorFrom: green
colorTo: gray
sdk: static
pinned: false
---

# Bounded ReFT

Project team · [@ianakiara](https://github.com/ianakiara) and [@anispiderman](https://github.com/anispiderman)

Team lead: @ianakiara

A 17 MB decode-only adapter for read-only SQLite repair on frozen NVIDIA Nemotron 3.5 Lightning 30B-A3B BF16. Bounded ReFT uses native Halo training and White Circle Guard for training-data curation.

- [Research homepage](./index.html) with the adapter, repair examples, results, method, and adoption paths.
- [Evidence and judging](./evidence.html) with the filterable evidence matrix, technical plots, and the [commands and receipt index](./evidence.html#reproduce).
- [Model card](./assets/model-card.md) and [dataset card](./assets/dataset-card.md).
- Halo track `ft-nemotron` and partner track `white-circle`.
- Adapter SHA-256 `7a5b2688015302e878fa0dff40454d930f82cbf35b0d83a1c63149cd5ba64466`.

The adapter weights follow the base model’s OpenMDW-1.1 license. Halo adapter and trainer code is under the Halo License.
The standalone scripts are under Apache-2.0.
