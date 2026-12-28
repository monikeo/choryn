# Quality pass — Phase 0 baseline

Measured on 28–29 December 2026 at commit `d95c369` (CHORYN 0.20.0, branch `creative-workflow`), before any change in the quality pass.

**Machine.** Windows 11, Intel Core i7-12700H, 15.7 GB RAM, Intel Iris Xe integrated graphics, Node 22.18.0. Browser measurements use Playwright 1.66.1's Chromium, with the machine's GPU through ANGLE/Direct3D 11.

**How to reproduce.** The measurement scripts are in [`scripts/`](scripts/). From the studio folder:

1. `npm run build`
2. `npm test` once, which prepares `.openai/local/test-runtime`, used to generate test shows.
3. `npm i --no-save playwright axe-core`, then `npx playwright install chromium firefox webkit`. Nothing is added to `package.json`.
4. `node docs/quality/scripts/<script>.mjs`. Results are written next to the scripts and ignored by git.

The repository is synced by OneDrive. A fresh build makes OneDrive busy for a few minutes, and one early run measured during that window came out 3–6× slower. Each Web Vitals profile below is therefore the median of three runs.

## 1. Bundle size (`npm run size`)

The first page asks for the scripts and stylesheets in `index.html`. Every other script is a chunk, loaded later or on demand.

| What | gzip | brotli | raw |
| --- | ---: | ---: | ---: |
| Initial JS (7 files in `index.html`) | 170.5 kB | 143.9 kB | 552.2 kB |
| Initial CSS (3 files) | 38.2 kB | 32.9 kB | 201.8 kB |
| All lazy JS chunks | 504.9 kB | 415.2 kB | 1,692.2 kB |
| HTML | 2.7 kB | 2.2 kB | 9.5 kB |

The largest chunks, gzip:

| Chunk | gzip | raw | Loaded |
| --- | ---: | ---: | --- |
| `727` (video encoder, mediabunny) | 169.7 kB | 677.6 kB | on demand (video export) |
| `30` (the studio editor) | 160.4 kB | 491.5 kB | at startup |
| `794` (React / Next runtime) | 66.0 kB | 237.3 kB | initial |
| `4bd1b696` (React DOM) | 62.6 kB | 198.9 kB | initial |
| `polyfills` | 38.7 kB | 110.0 kB | initial (`nomodule`: legacy browsers only) |
| `96` (stage helpers) | 30.6 kB | 84.7 kB | at startup |

**JS the studio needs before it is usable:** 11 files, 1,077 kB raw. That is 277 kB over the wire with brotli, and 1,064 kB with `npm start`, which does not compress.

## 2. Web Vitals, first visit

Each value is the median of three fresh browser profiles. "Ready" means the studio's editor is on screen. INP is the slowest response, across all runs, to these edits:
- select or tap a dancer, and drag a dancer
- next formation
- undo
- open and close a dialog
- play and pause
- switch to 3D and back

| Profile | Server | FCP | LCP | CLS | Ready | INP (worst) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1440×900 | typical host (brotli) | 40 ms | **220 ms** | 0.038 | 0.65 s | **64 ms** |
| Phone 393×852, 4× CPU, slow 4G | typical host (brotli) | 600 ms | **3,120 ms** | 0.0005 | 3.56 s | **152 ms** |
| Desktop 1440×900 | `npm start` (no compression) | 292 ms | 1,432 ms | 0.038 | 1.98 s | 520 ms |
| Phone 393×852, 4× CPU, slow 4G | `npm start` (no compression) | 1,820 ms | 14,940 ms | 0.0005 | 15.7 s | 1,984 ms |

The LCP element on the phone is the formation heading, `H1`, which the editor draws only once its 491 kB chunk has loaded and run.

**Against the targets:**
- **Phone LCP fails** at 3.12 s against 2.5 s.
- **Phone INP passes** (152 ms against 200 ms), and so do desktop INP and CLS.
- **`npm start` is unrepresentative of real hosting** because it sends everything uncompressed. That matters for `npm run start:lan`, the device-testing path.

The two `npm start` rows ran during the OneDrive sync window, so read them as an upper bound.

**Idle, 10 s with the studio open and nothing playing:**
- Desktop: 0.09 ms of main-thread work per second.
- Throttled phone: 0.31 ms per second.
- No animation-frame loop on either.

## 3. Playback frame rate

Each row is 6 s of playback, 1440×900, on Chromium with the Intel Iris Xe GPU. "Main" is main-thread work per frame.

| Dancers | View | FPS | p95 frame | Long frames | Main ms/frame | 4× slower CPU: FPS | 4× main ms/frame |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 2D | 60.0 | 16.8 ms | 0 | 0.61 | 60.0 | 3.34 |
| 12 | 3D | 60.0 | 16.7 ms | 0 | 1.14 | 59.3 | 8.55 |
| 40 | 2D | 60.0 | 16.7 ms | 0 | 0.67 | 59.5 | 6.86 |
| 40 | 3D | 60.0 | 16.8 ms | 0 | 1.58 | 58.5 | 10.49 |
| 100 | 2D | 60.0 | 16.7 ms | 0 | 3.17 | **29.6** | **33.43** |
| 100 | 3D | 60.0 | 16.7 ms | 0 | 1.46 | 59.3 | 9.81 |

The targets (2D at 60 fps with 40 dancers, and 3D at 30 fps or more with 100) are met on this machine.

The weakest case is **2D with 100 dancers on a slow CPU**: 30 fps, because each frame costs 33 ms of main-thread work. Updating 100 SVG markers costs more than drawing them with WebGL.

## 4. Benchmark (`npm run bench`, Node, 100 performers)

| Step | Median | p95 |
| --- | ---: | ---: |
| samplePerformance | 19 µs | 92 µs |
| sceneProject | 149 µs | 395 µs |
| safetyIssues (all pairs) | 134 µs | 322 µs |
| renderStage2D (full SVG) | 595 µs | 1.07 ms |
| 3D frame: update + draw | 316 µs | 518 µs |
| validateProject | 1.01 ms | 1.80 ms |
| transitionAnalysis heatmap | 5.64 ms | 7.46 ms |
| spaceApart | 19.69 ms | 20.62 ms |
| planClearRoutes | 293.39 ms | 294.31 ms |
| detectTempo (3-minute song) | 135.22 ms | 139.27 ms |
| detectSections | 3.16 ms | 4.40 ms |
| designTransition | 966 µs | 1.50 ms |
| formationVariations | 2.05 ms | 2.68 ms |
| timelineProblems, first check (worker) | 91.32 ms | 112.21 ms |
| timelineProblems, after moving one formation (worker) | 44.58 ms | 47.74 ms |

## 5. Memory, 10-minute scripted editing session

The session ran 153 rounds on Chromium with 12 dancers. Each round:
- drags a dancer and applies a variation;
- undoes and redoes;
- opens and closes six dialogs;
- steps through formations.

Every fourth round plays for 1.5 s, every fifth switches 2D → 3D → 2D, every sixth visits all six feature pages, and every tenth uses the Shapes palette. Each sample below follows two forced garbage collections.

| Sample | JS heap | DOM nodes | Event listeners | WebGL contexts made / released | Workers | Open object URLs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Start (after 2 warm-up rounds) | 5.79 MB | 3,439 | 576 | 0 / 0 | 1 | 0 |
| 2 minutes | 8.47 MB | 3,432 | 576 | 6 / 6 | 1 | 0 |
| 5 minutes | 8.66 MB | 3,432 | 576 | 15 / 15 | 1 | 0 |
| 10 minutes | 8.99 MB | 3,432 | 576 | 30 / 30 | 1 | 0 |

- **DOM nodes and event listeners are flat.**
- Every WebGL context created for 3D is released.
- The one live worker is the problems-lane checker, which is meant to persist.
- No object URLs are left open.

The heap grows 55% overall, almost all of it in the first two minutes, while the 60-step undo history fills; that history is bounded by design. After it is full, the heap grows **6% in 8 minutes** (8.47 → 8.99 MB). Phase 5 runs the 30-minute version.

**A false alarm, recorded so it is not repeated.** The first run of this session reported 1.05 million DOM nodes and 18,100 listeners after 10 minutes. A heap-snapshot retainer trace traced the cause to the measurement script, not the studio:
- The shortest path from the GC roots ran through *(Global handles) → DevTools console*.
- The script used Playwright `page.$$()` element handles and never disposed them, and each handle pins the whole DOM tree it belongs to.

With locators, or with the handles disposed, real clicks leak 0 nodes and 0 listeners. The control experiment is `scripts/leak-confirm.mjs`. All measurement scripts now use locators.
