# CHORYN quality pass — report

Branch `quality-pass`, from `creative-workflow` (CHORYN 0.20.0). Work started 28 December 2026.

Every "verified" below has evidence behind it: a regression test, a scripted browser check, or a measurement. The scripts are in [`scripts/`](scripts/) and the measurement method is in [`baseline.md`](baseline.md).

**Status:** this session completed Phases 0, 1 and 2 on Chromium, the keyboard and reduced-motion part of Phase 3, and Phase 4. Not done yet:
- **Phase 2:** 26 handlers that run only from form submissions or particular states.
- **Phase 3:** the layout matrix (12 sizes × themes × levels) and the WebKit and Firefox crawls.
- **Phase 5:** all of it. Nothing has been optimised yet.

[Where to resume](#where-to-resume) lists the exact next steps.

## 1. Measurements: before and after

Phase 5 has not started, so there is no "after" column yet. The baseline is in [`baseline.md`](baseline.md). The only size change so far is the Next.js 16.5.3 upgrade, which added 0.9 kB gzip to the initial JS (now 171.4 kB). The baseline's headline numbers:

| Measure | Baseline | Target | Status |
| --- | ---: | ---: | --- |
| Initial JS (gzip) | 170.5 kB | −20% or a written reason | Phase 5 |
| JS needed before the studio is usable | 1,077 kB raw · 277 kB brotli | — | Phase 5 |
| LCP, throttled phone (4× CPU, slow 4G, brotli host) | 3.12 s | ≤ 2.5 s | **fails**; Phase 5 |
| INP, throttled phone, common edits (worst) | 152 ms | ≤ 200 ms | passes |
| CLS (desktop / phone) | 0.038 / 0.0005 | < 0.1 | passes |
| 2D playback, 40 dancers | 60 fps | 60 fps | passes |
| 3D playback, 100 dancers (Iris Xe) | 60 fps | ≥ 30 fps | passes |
| 2D playback, 100 dancers, 4× slower CPU | 29.6 fps (33 ms/frame) | — | weakest case; Phase 5 |
| Idle main-thread work | 0.09 ms/s, no animation-frame loop | zero | passes |
| DOM nodes / listeners over 10 min of editing | flat (3,432 / 576) | no leak | passes |
| Heap growth after the undo history fills | +6% in 8 min | < 20% over 30 min | Phase 5 runs 30 min |

## 2. Inventory

[`inventory.md`](inventory.md) lists every control the crawler found, grouped by area, with its status and evidence. The crawls cover desktop, phone and the hostile show, each across 13 screens and every dialog they open.

- **184 verified** by click.
- **6 verified on recheck.** The crawl reported them as errors because an earlier click on the same page had removed them; they work on a fresh page (`recheck.mjs`).
- **3 clicked with no visible effect.** Zoom to selection, scrubbing and selecting a cue change state the crawler can't see.
- **15 hidden or disabled** where seen, because they appear only in other layouts or states.

**44 handlers run only from a form submission or a particular state.** 18 of them are covered by targeted checks (`flows.mjs`, `keyboard.mjs`, unit tests, and the 0.20 browser checks). The other **26 are not yet verified in this pass**. They include:
- revisions, recovery and conflict screens;
- share and save sheets;
- tap and detected tempo, theme, select and invert selection;
- the media drawer, the transform and details forms, and the new-project form.

The 30 targeted flows (`flows.mjs`) all pass. They cover undo and redo after 11 kinds of edit, reloading mid-drag, read-only rehearsal and dancer links, silent playback, 1 and 100 dancers, a one-hour 100-formation show, every export, a backup round trip, and offline reload. Every importer was fuzzed with damaged files (`import-fuzz.mjs`, 31 cases).

## 3. Bugs found and fixed

| # | Bug | Found by | Fix | Regression test |
| --- | --- | --- | --- | --- |
| 1 | Delete in Formation actions was enabled for an approved formation. The model's refusal escaped as an unhandled rejection, which set off the global error recovery (pausing playback, cancelling gestures) | crawler | Delete is disabled with a stated reason, and Delete and Duplicate show any model refusal as a message | `quality-pass.test.ts` |
| 2 | A damaged setlist file showed the raw JSON parser error ("Expected property name or '}' in JSON at position 1") | import fuzzing | `parseSetlistManifest()` explains the problem in plain words | `quality-pass.test.ts` |
| 3 | A damaged `#part=` link opened your own projects silently, and a link for a dancer not in the show opened the whole show without saying why. The 7 MB link guard could never be reached, because Chromium caps addresses at 2 MB | link fuzzing | `readLink()` and `partLinkNotice()` explain both cases, and decoding is capped at 2 MB | `quality-pass.test.ts` |
| 4 | The printable sheets' Print button used an inline `onclick`. A Content-Security-Policy would block it, because the print window inherits the studio's policy | CSP review | an attached listener instead | browser check (`flows.mjs`: "no inline handler") |

Checked and found **not** to be bugs, recorded so they are not re-investigated:
- **The 10-minute "memory leak" of 1 million DOM nodes.** It came from undisposed Playwright handles in my own harness. A retainer trace and a control experiment show the studio leaks nothing ([`baseline.md` §5](baseline.md)).
- **Reloading in the middle of a drag commits the unfinished move.** That is the safe choice, and Undo after the reload reverts it (verified).
- **Ctrl+Z inside a text field undoes the text, not the studio edit.** That is standard browser behaviour; the studio's Undo button and Ctrl+Z on the workspace undo the edit (verified).

## 4. Security findings

| # | Severity | Finding | Fix | Evidence |
| --- | --- | --- | --- | --- |
| S1 | Moderate (not reachable) | Next.js 16.4.3 has 7 advisories (GHSA-mfr8-8qww-v76h, -vc7v-qv4w-wrv8, -7qx7-33qx-rqx2, -f3mh-rxg3-f5g2, -pc58-hwjq-p385, -rhh4-g77r-r9qj, -vvgp-ww4w-46vf). All concern server features: `use cache`, image optimisation, the Edge runtime, response forwarding. A static export runs none of them. Its online advisory check also made `npm run build` fail intermittently | upgraded to 16.5.3 | `npm audit`: 0 vulnerabilities |
| S2 | Low (build tooling only) | `semver` ReDoS (GHSA-rfgr-cjwv-66j6) through `next › sharp` | fixed by the same upgrade (semver 7.8.6) | `npm audit` |
| S3 | Medium | No Content-Security-Policy | A strict policy in every exported page, as a `<meta>` so it also applies offline: this origin only, inline scripts by build-time hash, no plugins, no frames, `base-uri 'none'`. `dist/_headers` adds `frame-ancestors 'none'`, `nosniff`, `no-referrer`, a Permissions-Policy and COOP | `quality-pass.test.ts`; crawls under the policy (desktop, phone, hostile show): **0 violations** |
| S4 | Low | Preview server (`npm start` / `start:lan`): traversal, encoded traversal, dotfiles and Windows device names were already refused. NTFS stream paths (`index.html::$DATA`) and trailing-dot paths still opened public files | rejects `:`, `\`, NUL and trailing dots or spaces, and sends the same security headers | `quality-pass.test.ts` (11 hostile paths) |
| S5 | Info | XSS: a static review of every template that interpolates user text found consistent escaping | — | live hostile-show crawl: **0 executed or injected payloads** across 262 screen and dialog contexts. 92 payloads survived the validator, in names, roles, groups, tags, notes, cues, props, zones, movements, rehearsals, comments and checkpoints |
| S6 | Info | Links: damaged, hostile, prototype-polluting and oversized `#rehearsal=` / `#part=` links are refused or opened read-only, with no pollution | decoding capped at 2 MB (bug 3) | `import-fuzz.mjs`, `quality-pass.test.ts` |
| S7 | Info | Imports: every importer was fed damaged and hostile files (backup, audio, DXF, stage image, setlist, reference video). Each shows a specific message, leaves saved projects untouched, and none pollutes `Object.prototype`. Existing limits: backup JSON size, audio 50 MB and 15 minutes, DXF 2 MB, setlist 1 MB, images decoded before use | setlist message (bug 2) | `import-fuzz.mjs` (31 cases) |
| S8 | Info | Service worker: assets are verified by SHA-256 before caching, installation is all-or-nothing, only same-origin GETs on known paths are intercepted, and old caches are removed on activation. Updates activate only on request and only with a single tab open. HTML is checked by build tag rather than hash, by design, because the host injects scripts into it | — | review; framework tests; offline reload (`flows.mjs`) |
| S9 | Info | mediabunny 1.62.0 (MPL-2.0) is byte-identical to the npm release after normalising line endings. It makes no network calls, has no `eval` or `new Function`, and uses no storage; its notice is retained. 1.66.8 is available | none now; evaluate the upgrade separately | SHA-256 comparison with the npm tarball |

**Deployment risk, please read.** The existing hosted deployment's host injects request-specific scripts into the HTML (see the comment in `sw.ts`). A hash-based `<meta>` CSP blocks scripts that change per request. Check the hosted site after deploying this branch. If its sign-in or security features stop working, build with `CHORYN_CSP=off` and set the policy as a header that includes the host's sources. I could not test that host, because it needs your sign-in.

## 5. Platform matrix

| Platform | Engine | Status | Evidence |
| --- | --- | --- | --- |
| Desktop 1440×900 | Chromium 1.66.1 (Playwright) | **verified** | crawl of all screens and dialogs; 30 targeted flows; keyboard pass; Web Vitals; frame rate; memory |
| Phone 393×852 | Chromium | **verified** | crawl: 182 controls, no app errors |
| iPhone and iPad profiles | WebKit (Safari engine) | verified in the 0.20 session (6 profiles); **to re-run in Phase 3** | `VERIFICATION.md` |
| Desktop | Firefox (Playwright) | **not yet run** (Phase 3) | — |
| 12-size × theme × level layout matrix | Chromium, WebKit, Firefox | **not yet run** (Phase 3) | `layout.mjs` is ready |
| Physical iPhone, iPad, Android | — | **not verifiable here** | checklist below |
| Screen readers (VoiceOver, NVDA, TalkBack) | — | **not verifiable here**; the accessibility tree (landmarks, names, roles) is verified | `keyboard.mjs` |

Keyboard and assistive technology, Chromium 1440×900 (`keyboard.mjs`, 12 of 12 pass):
- All 124 Tab stops show a visible focus indicator, and no element has a positive tabindex.
- Dialogs take focus, keep it, and return it to the opener on Escape.
- Stage markers work with Enter, the arrow keys and Escape; Space plays and pauses, and `?` opens the shortcut list.
- The page has a language and title, landmarks for every region, and an accessible name on every visible control.
- With `prefers-reduced-motion`, no transition or animation runs longer than 10 ms.

### Physical-device checklist (`npm run start:lan`)

Run `npm run build`, then `npm run start:lan`, and open the printed address on the device, on the same Wi-Fi. For each device:

1. The studio opens, and the sample show has an empty Problems lane.
2. Drag a dancer with a finger, then with Pencil on iPad. Use two-finger pinch and pan on the stage, and a two-finger tap to undo.
3. Drag a shape from Shapes onto the stage in 2D, then in 3D.
4. Play with the silent switch on (iPhone): counts advance and the metronome sounds if enabled. Lock the screen during playback, then use the lock-screen controls.
5. Open the Transition designer, History, Variations and My part. Nothing should be cut off, and the on-screen keyboard should not cover the fields being typed in.
6. Rotate to landscape and back.
7. Export a PNG and a backup, which should go to the share sheet, then import the backup.
8. Over plain http, offline and installation are expected to be unavailable. Test those on the deployed https site.

## 6. Remaining risks

- The CSP and the host's injected scripts (see the deployment risk above).
- Phase 3: the layout matrix and the Firefox crawl have not run. WebKit was last verified before this branch's changes.
- Phase 5: phone LCP fails the 2.5 s target (3.12 s), and 2D playback with 100 dancers on a slow CPU runs at 30 fps.
- Physical devices and real screen readers were not tested.

## Where to resume

Work on branch `quality-pass`, with everything committed. From the studio folder: `npm run build`, `npm test`, then `npm i --no-save playwright axe-core` and `npx playwright install chromium firefox webkit`.

**Phase 3, remaining:**
1. `node docs/quality/scripts/layout.mjs --engine=chromium` covers 12 sizes × light/dark × Simple/Pro across 22 screens and dialogs. It reports overflow, clipped text, targets under 24 px, and axe WCAG 2.2 AA violations. Then run it with `--engine=webkit` and `--engine=firefox`.
2. `node docs/quality/scripts/crawl.mjs --engine=firefox`, then `--engine=webkit --width=393 --height=852`.
3. Verify the 26 handlers marked "not yet verified in this pass" in `inventory.md`, by extending `flows.mjs` to set up their state.
4. Fix what they find, one commit and one regression test per fix, then update `inventory.md` with `inventory.mjs`.

**Phase 5:**
1. **Phone LCP:** preload the editor chunk from the HTML so it downloads alongside React instead of after it. Measure with `vitals.mjs --compressed`.
2. **Initial and startup JS:** lazy-load the production, cast & show, video-export, workbench and feature-page modules on first use. Each `setup*()` registers document listeners at startup, so dispatch needs a small first-use loader. Measure with `npm run size`.
3. **2D playback with 100 dancers on a slow CPU** (33 ms per frame): profile `patchStage2D` and the playback view. Measure with `fps.mjs --cpu=4`.
4. **30-minute memory run:** `memory.mjs --minutes=30`. Target: heap growth under 20% after the undo history fills.
5. Fill the "after" column of section 1, re-run `npm run bench`, and write the summary.
