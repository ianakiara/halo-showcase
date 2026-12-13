# Halo competition showcase

One web app for our White Circle Halo Competition entries:
- the showcase home;
- 14 tracks with study pages;
- the CPU atlas;
- the blog;
- the technical reports.

- [Closeby v2](public/ft-gemma-v2/index.html) (`ft-gemma`) reached clip F1 0.95 with LoRA, up from 0.6064 for always-alert bare Gemma (look AUROC 0.27), on 262 camera clips from four unseen subjects (two paired views per trial) in the sealed UP-Fall evaluation. Both arms caught 114/114 annotated fall clips.
- [Forecasting and abstention](public/ft-meta/index.html) (`ft-meta`) raised calibrated passes from 211/450 to 315/450. The classical ensemble leads on forecastable rows.

## Run it

```sh
npm install
npm run dev        # http://localhost:8080
npm run build      # static build in dist/
npm run preview    # serve dist/ at http://127.0.0.1:4173
npm run check:links
```

## Layout

- `index.html`: the showcase home, the app's entry.
- `public/`: every other page, served unchanged at the same relative paths:
  - `<track>/index.html`, one page per track, for example `ft-nemotron/` or `opt-meta/`;
  - `cpu/`, the six CPU runs compared;
  - `blog/` and `techreport/`;
  - `bounded-reft/`, the Bounded ReFT write-up and its receipts.
- `public/video-config.json`: where the videos are served from. Change `baseUrl` to host them elsewhere.
- `src/`: the React entry. Interactive tools built in Lovable mount here.

The earlier Closeby v1 study and its development replays are under `public/ft-gemma/`. The v1 replays use the public Voxel51 GMNCSA24-FO dataset (MIT) with audio removed. For UP-Fall, OmniFall labels are CC BY-NC 4.0 and the frames are subject to UP-Fall research terms.

Numbers on these pages come from the entries' result files. The entry branches in the competition repo are the source
of truth.
