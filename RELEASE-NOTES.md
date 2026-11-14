# CHORYN Studio 0.20.0 — release notes

0.20 is about making choreography faster to create, easier to start, and kinder to rehearse with. Projects, backups and storage keys are unchanged. One note on compatibility: routes made with canon timing store an early-arrival time. An older version opens those projects, but plays the canon as a cascade.

## Create

- **Drag a shape onto the stage.** The Shapes palette works with mouse, touch and pen, in 2D and 3D. A preview shows where everyone will land, and each dancer takes the nearest spot. With two or more dancers selected, only they take the shape.
- **Design transition.** Choose a path style:
  - Explode or implode
  - Spiral, either way
  - Peel-off
  - Follow the leader

  Then add **canon or ripple timing**: dancers start one after another, left to right, front to back, from the centre out, by number or by group. In a canon everyone moves for the same time; in a cascade everyone lands together.
- **Show me variations.** Mirrored, flipped, turned, tighter, wider and recast versions of a formation, side by side.
- **Phrases and song sections.** The timeline shades every other 8-count phrase, and formation starts can snap to count 1. "Find song sections" listens for changes in loudness *and* tone, so a chorus as loud as its verse is still found. Each section can become a cue or a new formation.

## Check and fix

- **Problems lane.** The timeline marks dancers too close, off stage, near props, and rushed moves. Most come with a one-click fix, or use "Fix all". The check runs in the background, so even a 100-dancer show never pauses editing.
- **Editing history.** Every undo step is drawn as a picture with a plain label; pick any step to jump to it. History now survives a reload of the tab.

## Start and rehearse

- **Simple and Pro.** Simple shows the essentials and is the default for new users; Pro shows every tool. Existing users stay in Pro.
- **A guided tour** introduces the stage, shapes, formations and playback on first use. Take it again any time from More.
- **A sample show with no problems.** New projects start from a choreography with clear paths and walkable timing.
- **My part.** Each dancer gets a cue sheet in stage words: where to stand, which way to face, who is beside them, and how far to travel in how many counts. It can be printed, downloaded as a pack, or sent as a **read-only link** that opens straight on that dancer's sheet. Nothing is uploaded: the show travels inside the link.

## Devices and accessibility

- Checked in Safari's engine (WebKit) on iPhone SE, iPhone 15 Pro and Pro Max, iPad Mini and iPad Pro 11. To try a build on your own devices, run `npm run start:lan`; it prints the address to open on the same Wi-Fi. Over plain http, installing as an app and offline mode are unavailable, but everything else works, including backups.
- An axe-core WCAG 2.1 AA audit across the main screens, in light and dark, on desktop and phone, now reports no violations. Fixes include small timeline text contrast, SVG labels, problem-marker roles and arrow-key navigation in the style picker.

## Under the hood

- The regression tests are strict, type-checked TypeScript.
- The benchmark covers the new tools.
