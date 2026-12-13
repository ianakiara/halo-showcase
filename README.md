# Halo competition showcase

One web app for our White Circle Halo Competition entries:
- the showcase home;
- one study page per track (13 tracks);
- the CPU atlas;
- the blog;
- the technical reports.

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

The `ft-gemma/` fall-detection clips are development clips from the public Voxel51 GMNCSA24-FO dataset (MIT), with audio
removed.

Numbers on these pages come from the entries' result files. The entry branches in the competition repo are the source
of truth.
