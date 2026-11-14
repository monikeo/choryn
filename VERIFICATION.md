# CHORYN 0.20.0 — 15 November 2026

The TypeScript regression tests (`tests-typescript`) are merged into this release, so all 565 tests run as strict TypeScript. The four TypeScript checks, the Next.js build (83 offline entries, including the new worker chunk) and the benchmark pass.

**Checked in the browser (production build):**

- A first visit starts in Simple view, with the guided tour and a sample show that has no problems. Before, the sample had 10.
- The tour highlights its target on every step at 1440 × 900. On iPhone SE, iPhone 15 Pro and iPad Mini it stays on screen and above the phone navigation bar.
- After two edits and a reload, both undo steps came back: History lists them, and Undo and Redo work.
- The problems lane is checked in a module worker: a rushed move appeared on the lane 26 ms after the change.
- In 3D, a shape dropped right of centre landed centred 2.3 m right of centre. While dragging, the landing spots are shown as ghost dancers, through the same rendering path as rehearsal ghosts. I confirmed the drop position, not the preview image.
- A dancer link (15 kB) opened view-only, straight on that dancer's cue sheet.
- `npm run start:lan` answered on the computer's network address.
- The built-in SHA-256 matches Node's for nine sizes, including the padding edge cases.

**Speed at 100 dancers.** Section detection, which now also compares tone, takes 2.3 ms for a 3-minute song. The background problems check takes 79 ms on first open and 42 ms after an edit, off the main thread.

**WebKit and accessibility.** All six iPhone and iPad profiles still pass. axe-core reports 0 WCAG A/AA violations across 11 screens (now including the tour), in light and dark, on desktop and phone. The problem dialog was audited with a real rushed move.

Physical devices, real iOS Safari and Pencil remain untested; `npm run start:lan` is there to make that easy.

# Creative workflow tools — 13 November 2026

561 tests (11 new for the creative tools), the TypeScript checks and the Next.js production build pass. The benchmark tracks the new work at 100 dancers: transition design 0.7 ms, variations 1.6 ms, song sections for a 3-minute song 1.0 ms. The problems check takes 80 ms on first open and 42 ms after moving one formation; it runs once edits settle and never during playback.

**Safari engine (WebKit 18.2, Playwright device profiles).** iPhone SE, iPhone 15 Pro, iPhone 15 Pro Max landscape, iPad Mini, and iPad Pro 11 in portrait and landscape all had:

- no page errors and no sideways scrolling;
- a touch-pointer drag from the Shapes palette onto the stage, with a 12-dot live preview and the shape placed;
- the transition designer, history and My part fitting the screen.

WebKit logs one console notice that it ignores the Chrome-only `interactive-widget` viewport key; this is expected. The first pass found two problems, both fixed:

- the designer's sliders and selects overflowed the dialog on iPhone and iPad;
- the Simple/Pro switch was not reachable on phones. It is now also in More and in Settings.

These are engine and viewport emulations on Windows, not physical devices: real iOS Safari chrome, the on-screen keyboard, GPU and Pencil were not tested.

**Accessibility.** axe-core 4.10 ran its WCAG 2.0/2.1/2.2 A and AA rules on 10 screens: the studio, shapes palette, transition designer, variations, music structure, history, problem dialog, settings, My part and More. Each screen was checked in light and dark themes, on a desktop and an iPhone viewport.

The first run found two issues, both fixed:

- 22 low-contrast nodes: translucent small timeline text, and the problem red at 4.47:1;
- an `aria-label` on SVG groups that had no role.

After the fixes, axe reported 0 violations. Manual checks:

- Problem markers keep their button role.
- The path-style picker is a radio group with arrow, Home and End keys.
- Opening the Shapes palette focuses the first shape, and activating a shape places it in the middle.
- Dialogs use the native modal focus trap.

# CHORYN v0.19.3 timeline audit — 1 November 2026

491 tests, both TypeScript checks and the Next.js production build pass. Build `6df872be3752e515` contains 70 output files and 65 offline entries. This release remains on Next.js/TypeScript and keeps the existing local-first storage keys and private audience.

## Fixed business logic

The baseline passed 478 tests, but a generated valid backstage score reproduced three omissions: ripple retiming left reservations at old times, ripple deletion could fail because a reservation exceeded the new show end, and ordinary end trimming could cut off a reservation and fail validation. Ripple edits now move later windows, adjust crossings and reject collapsed reservations. Deletion drops enclosed windows, trims crossings and shifts later windows. Ordinary end trims include backstage windows in their minimum. Formation ripple bounds also clamp the total show to 3,600 seconds, instead of accepting a boundary that later fails the total-duration check.

A precise-trim browser check also showed the selected formation moving to 18 seconds while the playhead stayed at 16. Precise formation trims now seek the new formation start; a shared UI regression verifies both selection and playhead.

## Drag work and measurement

Ruler gestures no longer clone or fingerprint the authored score. A regression makes the embedded stage-image getter throw and verifies that scrubbing never reads it. Trim preview tokens use the same effective time bounds as the model, avoiding repeated full-project clones and DOM previews while a pointer is held past a limit. Returning inside resumes preview immediately.

A reproducible Node controller benchmark used 100 pointer frames, 100 formations × 100 performers and a 1 MB floor plan. Against the same current model, the previous controller made 101 structured clones and 100 previews in 1,719–1,877 ms. The revised controller made two clones and one preview in 55–68 ms. These are aggregate CPU measurements for a held boundary, including gesture setup and release; they do not establish browser FPS, moving-within-range speed or whole-app speed.

## Interactive coverage

An isolated four-person local score used real browser mouse drags for reorder and shared-boundary trim. Split, Duplicate and Undo were exercised after those edits. Desktop normal/fullscreen 2D and 3D all used this pointer path. The tablet 820×1180 checks used pointer edits in normal 2D/fullscreen 3D; the phone 390×844 checks used pointer edits in normal 3D/fullscreen 2D. The other four tablet/phone view combinations used keyboard sequence movement, precise trim dialogs, Split, Duplicate and Undo. Every view combination returned to the expected six formations. Phone and tablet document widths matched their viewport widths. Mouse testing at those dimensions is not physical-device touch testing.

Automated gesture coverage includes mouse/touch/pen events at 390-, 1,024- and 1,440-pixel track widths, fullscreen cancellation, stale-score rejection, pointer identity, capture loss, snapping, autoscroll and one commit per completed drag. Existing shared 2D/3D scene/export tests remain passing. No new real MP4 or AAC render was performed in this timeline-only audit; prior media evidence is retained below.

A synthetic JSON project restored through the normal backup chooser contained a 90–94 second backstage reservation in a 96-second show. The real UI end trim requested at 85 stopped at 94. After Undo, ripple start trimming from 16 to 18 extended the show to 98 and moved the reservation to 92–96. Confirmed deletion of that sequence shortened the show to 82 and moved the reservation to 76–80, with no traffic review errors. Formation deletion still required confirmation. No captured browser warning/error logs were recorded during these checks.

Screenshots, synthetic fixtures, the four precise-control matrix receipts and benchmark data are outside Git in `../docs/timeline-qa-2026-11-01/`. Physical iPad/phone hardware, Safari/Firefox, OS installation and device GPU performance remain unverified. These checks establish the exercised workflows, not zero defects on every platform.

## Previous release evidence

# CHORYN v0.19.2 reliability audit — 1 November 2026

478 automated tests and both application/worker TypeScript checks pass. Production build `7d0de51d3f2472eb` contains 70 output files and 65 integrity-checked offline entries. Next.js emits static application routes and lazy 3D/media bundles. The build required normal Windows filesystem access after the sandbox denied creation of a generated `.next` folder; it then completed. Next.js also reports an ignored unrelated parent-directory lockfile. Neither message is an application runtime error.

## Corrections

- Split, duplicate, paste, delete and reorder cannot silently discard locked routes. The shared replacement/save boundary enforces the same route and production-track locks. Unlocking a route is allowed; editing its formation endpoints remains allowed. Unrelated sequences remain editable.
- Ripple deletion cleans attendance and live-constraint references anchored to the removed formation before validating the remaining project.
- Shared saves validate the complete project before scheduling storage, reject oversized notes without truncating them, and restore history on failure. Undo/Redo validate saved snapshots without applying current authoring locks or recomputing live constraints. Music replacement/reset checks its track lock before touching stored audio; an upload that would extend a locked formation track is rejected before storage.
- Count labels round into the next count and phrase instead of producing an invalid `+1` suffix.
- Curved route sampling caches cumulative arc lengths and uses a binary search. Weak entries can be collected with abandoned projects/previews. Coordinate fingerprints invalidate in-place waypoint/endpoint changes; callers cannot mutate cached geometry through `routePoints`.
- A rejected initial boot chunk displays a reload recovery state. Strict Mode cleanup prevents detached state updates and duplicate boot imports.
- Native fullscreen requests have a bounded wait. Focus view can exit immediately while native entry is pending, and late entry respects the current focus state. Native exit failures retain consistent controls and explain how to exit.

## Browser and media evidence

An isolated local QA score exercised locked-route rejection in normal and fullscreen 2D/3D, permitted duplication, Undo and deletion confirmation. The final focus-exit revision was exercised with rapid enter/exit on build `119c15dda9f5bd52`; the subsequent music-lock-only build is `7d0de51d3f2472eb`. Desktop Chromium viewport checks at 390×844 and 1024×768 had matching document/viewport widths, usable phone timeline/3D focus controls and a tablet WebGL canvas. No captured browser warning/error logs were recorded. The production host also returned no recent worker errors at audit time.

Two actual silent H.264 MP4s were rendered during the audit from 12–14 seconds using the release's unchanged export renderer: 2D at 2954×480 (197,763 bytes) and fullscreen-source 3D at 1638×480 (239,960 bytes). Each decoded in the browser with readyState 4 and no media error. The bundled parser confirms AVC, two seconds, 60 packets, timestamps from 0 to 1.9666667 with uniform 1/30-second spacing, and no audio track. These dimensions preserve the different captured stage aspect ratios. Automated export tests cover camera/view parity, attendance, props, quality, cancellation and resource cleanup; these do not establish pixel-perfect GPU equivalence on every device.

Screenshots, both MP4s, parsed metadata and benchmark receipts are retained outside Git in the workspace's `docs/reliability-qa-2026-11-01/` directory. No personal browser projects or media are included in source publication.

## Performance measurement and limits

The direct Node sampler benchmark used 600 frames × 100 routes × 12 smooth waypoints (60,000 positions per run). Warm optimized runs were about 73–79 ms versus 671–724 ms in typical baseline runs, with larger baseline outliers. A separate alternating-order VM benchmark recorded medians of 4,874.9 ms versus 203.7 ms; VM overhead makes that ratio unsuitable as a browser speed claim. Numeric parity tests cover 1,202 route samples within 1e-9, exact endpoints, repeated points and cache invalidation. These are CPU sampler measurements, not GPU frame-rate or whole-app speed guarantees.

Physical phones/iPads, other browser engines, OS installation, AAC/music export and long-duration/high-resolution encoder stress were not exercised in this audit. Browser/codec support remains capability-dependent. The audit provides regression evidence for the checked workflows, not a guarantee of zero defects on every device.

## Previous release evidence

# CHORYN v0.19.1 Next.js and TypeScript — 1 November 2026

455 tests and both TypeScript checks pass. Build `38b8e51d0ccb4798` contains 70 output files and 65 offline entries. It keeps every Next.js runtime bundle, app document, icon and media notice in the offline shell while omitting six unused generated error-route files.

The first production HTTP audit found that hosting canonicalizes `/_not-found.html`. Including that unused page made the worker's atomic installer reject the release, leaving the earlier cache intact. The cache list now excludes generated 404/not-found documents and their route payloads. The framework worker test simulates those host redirects and still installs the complete runtime shell and serves all Next.js script bundles offline. This correction changes caching, not project data or editor behavior.

## Retained v0.19.0 migration evidence

455 tests pass: the previous 451 plus four checks against the actual Next.js export. Application and service-worker TypeScript checks pass, and `next build --webpack` produces static application and not-found routes. Build `ccc8289b503336fd` contains 70 output files and 71 integrity-checked offline entries. The production entry loads Next.js hydration bundles, rather than `/src/boot.js`.

The runtime modules, TSX application host, configuration and worker are TypeScript. The pinned third-party Mediabunny JavaScript distribution remains unmodified with matching upstream declarations. The existing editor uses `strict: false`; compiler errors are not ignored. ARCHITECTURE.md describes this boundary and the isolated JavaScript/legacy-shell fixtures used by the Node regression suite.

New framework tests verify generated HTML/metadata/icons, all exported checksums, lazy 3D/media chunks and actual compiled-worker installation. With network access disabled in the Node cache harness, the root and every Next.js script are served from the installed build. Existing attendance protection, timeline/fullscreen, cast, production, image, media, storage and recovery checks remain passing.

## Interactive migration check

The supported in-app desktop browser initially opened an older cached v0.6 preview on port 4174. Its normal **Save and update** action loaded the Next.js build and retained the existing project. The DOM then showed build `ccc8289b503336fd` and generated `/_next/static/chunks/` script URLs. The offline panel reported **71 / 71 app files verified**. This demonstrates browser worker upgrade/readiness, not OS-level PWA installation.

A separate four-person QA project exercised creation, timeline split at eight seconds, duplicate, Undo, 2D view, fullscreen 3D playback and the fullscreen timeline toggle. A real silent 3D H.264 MP4 from 12–14 seconds rendered through the bundled media code and decoded with readyState 4 and no media error. The downloaded file is 1638×480, 236,016 bytes, with 60 packets over two seconds, zero-based 1/30-second timestamps and no audio.

Desktop Chromium viewport checks covered 390×844 phone and 1024×768 tablet layouts. The phone document and viewport were both 390 pixels wide. Screenshots and parsed media metadata are retained in the workspace's `docs/nextjs-qa-2026-11-01/` directory, outside the source repository. No warning/error browser logs were recorded. Physical device touch, other-browser codecs, AAC export and OS installation were not tested in this migration run. The temporary viewport override was reset.

## Retained v0.18.3 attendance protection evidence

451 automated tests pass, including 12 new regressions. All 69 source/script syntax checks and 210 relative module paths pass. Build `f8f39203d1786f66` contains 111 output files and 112 integrity-checked offline entries. Local Markdown links and Git whitespace checks pass.

New checks reject all four live-rule types involving an active missing role or cover, verify every saved pose field, block indirect propagation through older rules, and prove multi-formation enforcement is atomic. The actual shared save/commit path restores history and avoids persistence on failure. UI event tests cover eligible default members, unaffected-cast Apply and removal of stale Apply previews. A blocked rule reads no embedded 1 MB floor-plan payload. Shared 2D frames and canonical 3D scenes retain cover identity across desktop/fullscreen/tablet/phone viewport fixtures. The production 3D draw/capture MP4 integration checks unchanged authored poses after rejection and export with controlled WebGL/encoder doubles.

## Interactive desktop check, 1 November

The supported in-app Chromium browser ran the built local preview. A separate four-person QA score used Sofia as missing and Oliver as cover over all formations. The initial rule selection chose Amara and Noah; that unaffected pair produced a valid preview. Selecting Sofia and Oliver instead rejected the rule and removed the earlier Apply action. The same rejection worked from fullscreen 2D and normal 3D. The covered performer's position, facing and visibility controls were disabled, and fullscreen showed the attendance-specific stage hint. Fullscreen retained the timeline toggle and Cast & show tools. Previewing attendance disabled restored Sofia at X −5.79/Z −3.2 and Oliver at X 5.09/Z −3.2, matching the original poses. No application warning/error logs were recorded.

Two actual H.264 MP4s were rendered from 12–14 seconds with attendance active and decoded in the browser with readyState 4 and no media error. The 2D sample was 2954×480, 187,045 bytes; the fullscreen-source 3D sample was 1638×480, 206,743 bytes. Each contains 60 video packets over two seconds with 1/30-second timestamp spacing and no audio. The visible 3D preview retained Oliver, Amara and Noah, with Sofia absent, using the current stage camera. A bundled-parser inspection confirmed AVC tracks, dimensions, duration and packet timing. These are real desktop encoder/decoder checks; they do not establish AAC/music export on this run or other devices' capabilities.

Screenshots, the two sample files and parsed metadata are retained in the workspace's `docs/browser-qa-2026-11-01/` directory, outside the source repository. Browser QA used the supported in-app browser only. The first local preview attempt timed out under restricted socket access; the authorized portable server was restarted with network access and returned HTTP 200 before the successful browser run. No native Firefox automation was used.

There are no physical iPad, tablet or phone sessions available. Automated viewport fixtures and prior desktop viewport checks do not establish physical touch gestures, all browsers, native platform fullscreen behavior, device GPU frame rates or PWA installation.

## Retained v0.18.2 evidence — 30 October 2026

439 automated tests pass, including 16 new regressions. All 69 source/script syntax files and 210 relative module paths resolve. Build `175c8ec3e1728d7d` contains 111 output files and 112 integrity-verified offline entries.

Actual video-dialog/start handlers execute with the app's shared dialog open/close functions. Evidence covers one-job submission gating, view snapshots at desktop/fullscreen/tablet/phone dimensions, stale probes and rejected renders, dialog replacement during music preparation, cancellation/retry, newer-job ownership, expected MP4 result type and URL release. Actual fullscreen functions reject overlapping requests, retain focus mode after a failed native exit and provide phone focus mode without a native API. Second-screen camera tests retain the editor's complete pitch range.

Production 3D draw/capture and current-view export code runs with DOM/WebGL doubles at 1280×800, 1920×1080, 1024×768 and 390×660 source viewports. Live/export camera matrices match under performer follow and active attendance; visible cover identities and role appearance remain consistent with 2D frame SVG. A new portrait-quality regression reproduced projection drift at 480p before the fix. Projection now uses the CSS viewport ratio, independently of rounded render-buffer/encoder dimensions, and matches from 480p through 1440p.

A 100-performer hold executes 20 additional stable frames with zero performer-label writes, no further shader-attribute queries and no geometry reupload. Name/color changes still update. A simulated 120 Hz callback loop for a 30 FPS native recording draws at most 32 frames over a one-second clip, including initial/final frames. Native hidden-export tests allocate no capture/audio resources. These are bounded work checks, not measured hardware FPS. An MP4-loop integration drives the production 3D renderer into a mocked encoder sink with explicit zero-based timestamps; the earlier real bundled AVC MP4-container/parser roundtrip remains passing.

The 423 earlier tests remain passing, including cast assignment, constraints, backstage, sightlines, show transport, props/appearance, timeline/fullscreen editing, image exports, soundtrack timing, codec negotiation and PWA integrity. Browser UI remains unavailable following the earlier denial; no alternative browser-control path was used. Viewport fixtures and DOM/WebGL/media doubles do not establish computed responsive layout, physical desktop/iPad/mobile gestures, native fullscreen/popups/monitor behavior, real GPU output/FPS or actual device MP4 encoding/decoding and installation.

## Retained v0.18.1 evidence

423 automated tests pass, including 23 audit additions. All 69 source/script syntax files and 210 relative module paths pass. Build `8bfec0dc4dbd74f1` contains 111 output files and 112 integrity-verified offline entries. Git whitespace/error checks pass.

New evidence executes authored split/paste under attendance; immutable attendance snapshots and reused role contexts; covered-route rendering and editing protection; assignment after a neighboring attendance range ends; matching cover/prop data in 2D video-frame SVG and canonical 3D scenes at desktop/tablet/portrait aspect ratios; and bounded zone work after the 600-window traffic limit. Actual editor/show adapters exercise dialog/export pause, native Play intermission resume, automatic routine switching/trim boundaries and recovery cancellation in normal/fullscreen 2D/3D contexts. Display tests execute cached-page return, one-channel/heartbeat restoration, renderer disposal, late messages, interrupted WebGL fallback, paused countdowns and rejected/synchronous fullscreen failures. Preview tests verify isolated SVG identities, immediate GPU cleanup and cancellation of pending scene/setlist work. Existing timeline, live-constraint, capture, MP4 negotiation and PWA regressions remain passing.

A Node CPU fixture uses 100 performers, 100 formations and a 1 MB floor-plan payload. Separate phases exercise 100 attendance windows, 50 active covers with 100 carried props, and 100 wing zones with repeated visibility changes. Observed median times before → after were validation 4.51 → 2.66 ms, scene sampling 1.28 → 0.60 ms and traffic planning 95.71 → 13.81 ms. Validation/scene medians use 30 measured iterations after five warmups; traffic uses five after two warmups. These single execution-host comparisons measure model CPU work, without a browser or GPU; they are not measured device FPS or hardware guarantees. A regression test bounds zone reads after the displayed-window limit, and a display test verifies repeated view binding does not resend a 1 MB score.

Source/CSS review retains viewport-height fallbacks and 44 px coarse-pointer controls for tablet/phone displays. Browser UI remains unavailable following the earlier denial; no alternative browser-control path was used. DOM/WebGL/media/cache doubles do not establish computed responsive layout, physical desktop/iPad/mobile gestures, native popup/fullscreen/monitor behavior, real GPU output/occlusion/FPS, actual MP4 encoding or PWA installation. ENSEMBLE.md documents workflows and practical boundaries.

## Retained v0.18.0 evidence

400 automated tests pass, including 49 additions. All 69 source/script syntax files and 207 relative module paths pass. Build `7e8d425e16d44ef4` contains 111 output files and 112 integrity-verified offline entries.

New evidence includes assignment against exhaustive small matches and a 100-person cast; shape/identity preservation, restrictions and route locks; exact attendance boundaries, overlapping-role rejection and cache invalidation; inherited prop/appearance/instruction/export data; mirror/spacing movement and real save-path rollback; protected edits and dependent-record cleanup; opposing/queued backstage reservations and bounded busy-wing output; body/prop sightline samples and an explicit-eye WebGL matrix; read-only display clock/camera/session handling, stale messages and popup/channel cleanup; setlist storage conflicts, missing ranges, trims, relinking, intermission timers, pause/loading races and automatic sequencing. Actual UI event adapters exercise preview/apply, freshness, read-only protection and confirmed removals. Existing timeline/fullscreen, 2D/3D capture, MP4 and PWA checks remain passing.

No browser UI test was attempted after the earlier denial. Computed responsive layout, physical desktop/iPad/mobile gestures, native popup/fullscreen/second-monitor behavior, real GPU occlusion/FPS, actual codec output and installation remain unverified. DOM/WebGL/media/cache doubles and VM execution are automated evidence only. ENSEMBLE.md documents capability boundaries and storage/export behavior.

## Retained v0.17.1 evidence

351 automated tests pass, including 16 additions. All 63 syntax files and 176 relative module paths pass. Build `c1dbb6f47e659f35` retains 104 output files and 105 integrity-checked offline entries.

New evidence covers long/full-performance movement duplication into packed overlaps; endpoint and occupied-grid cue duplication; visible copy/part suffixes; decimal split and command-boundary agreement; small-interval/full-track availability; one-copy retiming on 100 performers/100 formations with 1 MB of image data; isolated geometry and public relation candidates; rejected linked changes; split pose rendering in both canonical 3D and 2D capture; trim identity, stale/replayed submissions and no-op history; and local stale-node/commit/scrub error cleanup. Existing desktop/touch, fullscreen, 2D/3D, editing, MP4 and PWA regressions remain passing.

A single Node CPU comparison of 30 retiming operations on that large fixture observed median times of 18.93 → 10.00 ms without links and 21.20 → 12.15 ms with a two-formation link. Full-project copy counts fell from 60 to 30. These are execution-host model timings, without a browser or GPU, not measured device FPS or a hardware guarantee. Browser UI remains unavailable following the earlier denial; real desktop/iPad/mobile gestures, computed layout, GPU smoothness and actual codec output remain unverified.

## Retained v0.17.0 evidence

335 automated tests pass: the 313 earlier checks plus 22 new checks. All 63 syntax files and 176 relative module paths pass; the build retains 104 files and 105 integrity-checked offline entries.

New evidence executes snap acquisition/release hysteresis, cached targets and typed/linked exclusions; vertical grip behavior, bounded edge scrolling, scroll refresh and cancellation across resize/fullscreen/second-touch events; pointer-safe coalesced timeline resizing and rollback; selected-clip zoom without stage rerendering; repeated binding without duplicate controls/wheel listeners; focused production-key routing; actual imported-ID collision previews; production no-op drops, controller teardown, confirmation and linked snapping; packed-row collapse; and the app's actual keyboard handler in 2D/3D and fullscreen contexts. The existing duplicate/split/paste/cut/delete/trim, ripple, linked, view capture, MP4 and PWA checks remain passing.

Source/CSS review covers native touch scrolling, larger coarse-pointer clips/rows, label alignment, fullscreen hidden/collapsed layers, viewport-bounded menus and a compact short-landscape rail. Browser UI remains unavailable after the prior denial; no alternate browser-control path was used. This does not verify real-device touch, measured GPU/FPS, computed layout, screen readers, actual codec output or PWA installation.

## Retained v0.16.0 evidence

313 automated tests pass, including 15 additions and expanded 3D capture assertions. All 63 source/script/worker syntax checks pass; 176 relative module paths resolve. The build includes 104 files and 105 integrity-checked offline entries.

New execution evidence covers native target/nudge/resize controls, snap choices, view-only zoom/pan, inverse-transform editing, second-touch rollback into pinch, one-finger continuation, background pinch, read-only navigation and resize cancellation. Fullscreen 2D warning rings move and clear with an idle transport HUD. Export tests cover portrait/landscape viewport fitting, 3D letterboxing and label placement, visible 3D names and grid geometry, common timed 2D/3D production states, reference placement, obsolete floor-plan callbacks/waits, decode failure, timeout, disposal and cancellation during a pending 3D texture load.

The existing MP4, image, timeline, storage, PWA and editing regression checks remain passing. Source review confirms the Main stage entry remains in fullscreen, control grids wrap under 640 px, selects avoid small text on touch screens and precision buttons use 44 px targets. These are not computed-layout or physical-device measurements. Browser UI remains unavailable after the earlier denial; no alternate browser-control path was used. Real GPU/codec behavior, actual mobile/tablet gestures, screen readers and PWA installation remain unverified.

## Retained v0.15.0 evidence

The visual production update adds model/event-handler evidence for stage handle snapping, symmetric resize, empty-outline materialization, bounds/topology rejection, pointer coalescing, final-release commits, unrelated pointers, cancellation, stale authoring, keyboard precision, locks and read-only protection. Import tests execute actual CAD/image preview/apply handlers, setting invalidation and rotation. Group costume changes reject conflicts atomically. Lighting blackout checks preserve earlier fixture states and exclude future fixtures. Preview/scrub tests make no project writes and distinguish draft from saved state. Shared SVG capture and mocked WebGL floor buffers retain rotated calibration. Preview identities are isolated from the main stage and editable designer.

298 automated tests pass, including 18 new model, actual form-handler and gesture checks. All 63 source/script/worker syntax checks pass and 177 relative module paths resolve. The production build contains 104 files. All 105 offline entries match their compiled hashes: 101 static assets and four HTML routes. Source review covers responsive field grids, bounded previews, native range/select controls, keyboard handle names/focus and forced-colors rules. No actual browser layout, device touch, real GPU or hardware lighting test is claimed. CAD is text DXF only; costume visualization is colors and labels.

## Retained v0.14.1 evidence

280 automated tests pass: all 256 earlier checks plus 24 integration/refinement checks. All 61 source/script/worker syntax checks and the production build pass; 169 relative JavaScript paths resolve. The offline shell has 103 entries: 99 byte-hashed static assets and four matching-build HTML routes.

Refinement evidence covers side-by-side suggestion preview/scrubbing without edits, isolated SVG IDs, actual preview/apply UI, exact/half-beat event snapping, 120-event coalescing, final-release positions, unrelated pointers, stationary edge scrolling, keyboard nudging, outside drops, locked linked members, prop-pose dragging, actual ZIP creation and cancellation, between-formation costume/cue/handoff events, cache invalidation after geometry edits, rotated/shaped obstacle footprints, oblique elliptical clearance, final minimum spacing, end-trim protection and ripple endpoint cues, imported polygon topology, 3D warning invalidation/captured ring geometry, 3D warning status and lighting with an idle HUD. CSS review found and scoped production form-grid rules to avoid overriding the existing Production page's responsive layout. This was source review, not computed-layout browser testing.

The production additions are detailed in PRODUCTION.md. New evidence covers old-backup defaults and roundtrips; untrusted data and duplicate event rejection; boundary/obstacle/spacing and swept crossing analysis; ranked immutable route suggestions; alignment; Bézier timing endpoints; ripple retiming/trim/delete; spanning movement and linked offsets; locked/opening/approved protection; cue/scene/appearance interpolation; DXF scale/centering and invalid geometry; escaping/formula-safe personal exports; live/export shared scene markup; preview/apply flows; actual production forms and event dragging; stale confirmations; and textured-floor calibration/disposal. WebGL scene invalidation avoids serializing embedded floor-plan bytes every frame.

The following timeline evidence is retained from v0.13. Production layer, ripple and linked behavior extend its default unlinked editing semantics. No browser/physical-device or real encoder/GPU results are claimed for this release; browser UI access remains unavailable after the earlier denial.

## Design and behavior

The timeline's purpose is precise sequence/timing editing with the stage still visible. The visual direction is restrained utility: existing CHORYN type, neutral chrome and numbered violet sequence blocks. Its primary icon tools, mode/snap choices, music/count/view controls, fine scrubber and zoom share one desktop rail. More tools retains the remaining commands. Phone layouts wrap controls; narrow phones retain Delete in More. The transition strip now reflects each formation's duration override once, instead of overlapping a second default strip.

Mouse/pen drag uses original clip centers, stable grab offsets and destination hysteresis. Animation-frame coalescing avoids project copies for every pointer event. Candidate editing occurs only when the target slot or snapped time changes; release flushes the final position and saves one edit. Peer blocks, order numbers, interval lengths and transition windows preview the candidate. Status explains the destination/time or blocked edit. Gradual edge scrolling continues with a stationary pointer.

Touch bodies preserve native scrolling; explicit grips/handles edit. A second touch cancels an active edit. Pointer identity, Escape, cancellation, lost capture, blur, document hiding, recovery and teardown are handled. Authored changes and off-timeline drops reject stale previews. Approved/opening/shared-boundary protections remain. Sequence reorders that remove custom routes still require review. Delete/Cut always confirm, and a score changed after the prompt cannot be removed from that stale confirmation.

## Automated evidence

- Actual gesture binder: coalescing 120 events into one frame and one commit; a 100-performer/100-formation score with 1,000 pointer events; center/hysteresis logic with uneven slots; grab-offset trimming; last-event flush; movement duration and minimum interval; cue offsets; Alt snap bypass; magnetic exclusion and other movement edges; stationary-pointer auto-scroll; unrelated pointers, touch scroll/grips, second-touch cancellation and all cleanup paths; read-only/approved protection; changed-project/outside-drop rejection; ruler scrubbing and selection.
- Actual timeline UI binding: clip decoration and adaptive ruler initialization; zoom/fitting without stage re-render or project edits; immediate copy/paste availability; sequence movement commands with fixed slots; split/duplicate/trim dialog/cut execution; deletion-confirmation fingerprint protection.
- Existing model/command tests: timestamps, minimum durations, split sampled poses, performer assignments, approved and opening protections, copy/paste boundaries and cast reconciliation, movement row packing, count/music sync, custom routes, confirmation dialogs and undo-compatible complete candidate replacement.
- Existing regression suite: editor playback, undefined-analysis recovery, camera/2D/3D exports, MP4, image previews/batch ZIP, stage navigation, branding icons and PWA worker/client lifecycle.

This is evidence of event/model execution with DOM/WebGL/cache doubles, not measured hardware FPS. Source was reviewed for the existing desktop, tablet, phone, fullscreen, coarse-pointer, reduced-motion and forced-colors rules. Icon controls have accessible names/disabled reasons, native focus and a live drag-status region. No browser screenshots, computed layout, real touch-device, screen-reader or installation results are claimed because browser UI access remains unavailable following the earlier denial. No alternate browser-control path was used.

See TIMELINE.md for workflow details and PWA.md for installation/compatibility.
