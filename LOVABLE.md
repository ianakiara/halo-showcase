# Deploying & Enhancing This Showcase in Lovable

This folder (`lovable-app/`) is a standard **Vite + React + TypeScript** project for `halo-showcase`. `/` serves the showcase home, and all 14 track studies, the CPU atlas, the blog, the technical reports, and the `bounded-reft/` evidence pack are served under their exact relative paths.

- [Closeby v2](public/ft-gemma-v2/index.html) (`ft-gemma`) reached clip F1 0.95 with LoRA, up from 0.6064 for always-alert bare Gemma (look AUROC 0.27), on 262 camera clips from four unseen subjects (two paired views per trial) in the sealed UP-Fall evaluation. The earlier GMNCSA24-FO study remains available.
- [Forecasting and abstention](public/ft-meta/index.html) (`ft-meta`) raised calibrated passes from 211/450 to 315/450. The classical ensemble leads on forecastable rows.

## 1. How to Bring the Project into Lovable

Lovable works best through **GitHub two-way sync** (recommended for a project with static assets):

1. **Decide video hosting first (recommended before pushing to GitHub):**
   - Today all 22 MP4 files (**77.00 MiB**; see `VIDEOS.md`) are bundled locally under `public/`.
   - If you keep MP4s local, push with Git LFS or keep the repo under GitHub's 100 MiB per-file limit (largest MP4 is 14.82 MiB, so standard git push works, though a fast CDN/HF host makes Lovable sync much snappier).
   - If you host the MP4s externally (e.g. a public Hugging Face dataset repo, Cloudflare R2, or S3), edit **one field** (`baseUrl`) in `public/video-config.json`, verify playback with `npm run preview`, and delete the local `public/ft-*/media/*.mp4` files — cutting the repo to **~10.7 MiB**.
2. **Create a clean GitHub repository** (e.g. `ianakiara/halo-showcase-lovable`) and push **only the public allowlist**:
   - `.gitignore` already excludes `node_modules/`, `dist/`, `BRIEF.md`, `REVIEW*.md`, `CLEANUP.md`, `VIDEOS.md`, `SHA256SUMS`, and `screenshots/`.
   - You can also run `bash scripts/export-public.sh /path/to/clean-repo` to copy only the public allowlist (`.gitignore`, `package*.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/`, `public/`, `scripts/`, `LOVABLE.md`).
   - Pre-publish owner checks before pushing publicly: decide whether to keep the opaque White Circle Guard resource UUIDs in `public/bounded-reft/receipts/white_circle/` (same decision as `ft-nemotron`), and update the `a171662` GitHub link in `public/ft-hf/index.html` / `public/ft-hf/studio.js` once the public `halo` fork exists.
3. **Import into Lovable:**
   - Open Lovable -> **Import from GitHub** (or create a project and connect GitHub sync to that repository).
   - Lovable detects Vite + React + TypeScript (`package.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `public/`).
   - Confirm the live preview loads `/` (Showcase home), `/ft-nemotron/index.html`, `/opt-meta/index.html`, `/blog/index.html`, `/techreport/index.html`, and `/cpu/index.html`.

## 2. What to Build or Edit Inside Lovable (for "Best use of Lovable")

The official **Best use of Lovable** track criteria are:
> *"Use Lovable to showcase your results or build useful tools for Halo users."*

Simply importing static HTML unchanged is not strong enough by itself for the partner prize. Keep the reviewed copy, numbers, and receipts untouched, and use **Lovable's prompt/editor** to add focused, genuinely useful interactive tools in `src/App.tsx` (mounted cleanly on `#lovable-root` or as a non-intrusive bar/drawer):

- **Halo Recipe Finder & Reproducibility Bar (useful tool for Halo users):** a compact, keyboard-accessible React widget in `src/App.tsx` reading `/techreport/evidence.json` that lets a Halo user filter the 14 entries by goal (`Fine-tuning` vs `Optimization`), hardware (`1x RTX PRO 6000`, `H200` or `16 CPUs`), and model family, inspect verified gains + one-line limits, and one-click copy the exact `reproduce.sh` or `compare.py` command.
- **"Verify This Result" Interactive Evidence Drawer:** jump directly from any track card to its pinned commit SHA, receipt JSON path, and paired comparison numbers (e.g. Bare vs Full LoRA vs Bounded ReFT on Nemotron; Base vs 32K LoRA on Muse Glimmer; 6-tokenizer CPU16 comparison), with shareable URL hashes (`#compare=...`) that survive reload and back/forward navigation.
- **Quick Track Switcher / Command Palette (`Cmd+K` / button):** instant keyboard search across all 14 tracks, the CPU atlas, all blog posts, and all technical reports without modifying any underlying static page.
- **Document what ran in Lovable:** in each track's `Platforms used` section and `submission.yaml` (`partner_tracks` + `partner.used` + `partner.url`), state honestly what was built inside Lovable, link the public `.lovable.app` URL, and list the Lovable credit/prompt work used. Do **not** add live API keys, logins, or unverified numbers.

## 3. How to Publish

1. Inside Lovable, verify desktop (`1440 px`) and mobile (`390 px`) previews, keyboard navigation, and zero console errors.
2. Click **Publish** in Lovable to expose a public `https://<your-project>.lovable.app` URL (open without sign-in).
3. Verify the published URL in an incognito/signed-out browser window across:
   - `/` (Showcase home)
   - At least one FT track (`/ft-nemotron/index.html`, `/ft-hf/index.html`)
   - At least one optimization track (`/opt-meta/index.html`, `/cpu/index.html`)
   - `/blog/index.html` and `/techreport/index.html`
   - Video playback (either bundled or from your chosen `public/video-config.json` host)
4. Keep the published URL live until competition results are announced, and record it in `writeup` and/or `partner.url` in each submission's `competition/submission.yaml` before flipping `final_review: true`.
