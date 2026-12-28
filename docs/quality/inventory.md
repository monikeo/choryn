# Control inventory

This lists every routed control in the studio: the elements with data-action, data-creative, data-power, data-feature-action, data-score, data-production, data-mode, data-view, data-tab, data-ensemble, data-rehearsal, data-workbench, data-images, data-pwa, data-nav, data-timeline-action and data-tour. It comes from scripts/crawl.mjs on Chromium, from three crawls of the production build:
- desktop 1440×900;
- phone 393×852;
- the hostile show, whose every text field holds an XSS payload.

Each crawl visited 13 screens and every dialog they open. The crawler clicked each visible control, opened each dialog, and clicked every control inside it. It recorded errors, Content-Security-Policy violations, executed payloads, and the visible result.

**Status values:**
- **verified**: clicked, with a visible result and no error.
- **verified (recheck)**: rechecked on its own in scripts/recheck.mjs.
- **disabled / hidden where seen**: only shown, or enabled, in other states or layouts.
- **clicked, no visible effect**: the click changed state the crawler cannot see, such as zoom or the playhead.

Per-item controls (one per formation, cue or project) are summarised at the end. Handlers that only run from form submissions or particular states are listed separately, with the check that covers each.

Across all crawls there were **no Content-Security-Policy violations, no page errors from the app, and no executed XSS payloads**. Keyboard shortcuts are covered in eport.md (the keyboard pass) and in the help dialog's shortcut list.

| Status | Controls |
| --- | ---: |
| verified | 184 |
| handler: not yet verified in this pass | 26 |
| handler: verified elsewhere | 18 |
| hidden where seen | 10 |
| verified (recheck) | 6 |
| disabled where seen | 5 |
| clicked, no visible effect | 3 |

### header (14)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=export` | Export | verified | dialog “Take your performance with you.”; clipboard — studio 2D |
| `action=project-details` | Between the linesDRAFT | verified | dialog “Performance details” — studio 2D |
| `action=redo` | Redo (Ctrl+Shift+Z) | disabled where seen | disabled here — studio 2D |
| `action=share` | Share | verified | dialog “Give your team the whole picture.” — studio 2D |
| `action=undo` | Undo (Ctrl+Z) | disabled where seen | disabled here — studio 2D |
| `creative=history` | Editing history | verified | toast “Nothing to show yet. Each change you make appears here.” — studio 2D |
| `creative=toggle-level` | Pro tools | verified | toast “Simple view: just the essentials. Switch to Pro any time.” — studio 2D |
| `mode=choreography` | Choreography | verified | mode → choreography; window.open; clipboard — studio 2D |
| `mode=formation` | Studio | verified | window.open; clipboard — studio 2D |
| `mode=performer` | My part | verified | mode →  — studio 2D |
| `mode=production` | Production | verified | mode → production — studio 2D |
| `mode=rehearsals` | Rehearsals | verified | mode → rehearsals — studio 2D |
| `mode=reports` | Analysis | verified | mode → reports — studio 2D |
| `mode=review` | Review | verified | mode → review — studio 2D |

### rail (8)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=cast` | Performer roster | verified | workspace updated — studio 2D |
| `action=help` | Help and keyboard shortcuts | verified | dialog “A little guidance. A lot of possibility.” — studio 2D |
| `action=home` | CHORYN Studio | verified | workspace updated — studio 2D, dancer selected |
| `action=projects` | Project dashboard | verified | dialog “Your creative space.” — studio 2D |
| `action=rehearsals` | Rehearsal plan | verified | mode → rehearsals — studio 2D |
| `action=settings` | Studio preferences | verified | dialog “Make the studio yours.” — studio 2D |
| `action=studio` | Choreography studio | verified | workspace updated — studio 2D |
| `action=templates` | Formation library | verified | dialog “A formation library with room to explore.” — studio 2D |

### studio (48)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=add-performer` | Add performer | verified | dialog “A place for everyone.” — studio 2D |
| `action=align` | Align selected performers | verified | toast “Select two or more performers with Shift + click.” — studio 2D |
| `action=approve` | Draft formation | verified | toast “Formation approved. Positions are locked.” — studio 2D |
| `action=fit` | Fit stage | verified | workspace updated — studio 2D |
| `action=formations-drawer` | Open formations | hidden where seen | hidden here — studio 2D |
| `action=grid` | Toggle stage grid | verified | workspace updated — studio 2D |
| `action=mirror` | Mirror stage view | verified | workspace updated — studio 2D |
| `action=mouse-help` | Stage controls | hidden where seen | hidden here — studio 2D |
| `action=multi-select` | Select multiple performers | verified | toast “Tap performers to add to the selection.” — studio 2D |
| `action=next` | Next formation | hidden where seen | hidden here — studio 2D |
| `action=play` | Play performance | hidden where seen | hidden here — studio 2D |
| `action=previous` | Previous formation | hidden where seen | hidden here — studio 2D |
| `action=properties` | Open inspector | verified | dialog “Formation properties” — studio 2D |
| `action=recovery` | Review & recover | hidden where seen | hidden here — studio 2D |
| `action=snap` | Snap to 0.5 m grid | verified | workspace updated — studio 2D |
| `action=stage-view` | Stage rotation and audience orientation | verified | dialog “Choose your point of view.” — studio 2D |
| `action=stage-zoom` | Set stage zoom | verified | dialog “A closer look.” — studio 2D |
| `action=toggle-assets` | Toggle formations panel | verified | workspace updated — studio 2D |
| `action=toggle-inspector` | Toggle inspector panel | verified | workspace updated — studio 2D |
| `action=toggle-panels` | Focus mode | verified | workspace updated — studio 2D |
| `action=tool-cursor` | Select (V) | verified | workspace updated — studio 2D |
| `action=tool-hand` | Pan (H) | verified | workspace updated — studio 2D |
| `action=tool-path` | Movement paths (P) | verified | toast “Paths connect this formation to the next. Adjust path style in the inspector.” — studio 2D |
| `action=tool-ruler` | Measure (M) | verified | workspace updated — studio 2D |
| `action=update-app` | Save and update | hidden where seen | hidden here — studio 2D |
| `action=workspace-menu` | All studio tools | hidden where seen | hidden here — studio 2D |
| `action=zoom-in` | Zoom in | verified | workspace updated — studio 2D |
| `action=zoom-out` | Zoom out | verified | workspace updated — studio 2D |
| `action=zoom-selection` | Zoom to selected performers | clicked, no visible effect | disabled here — studio 2D |
| `creative=shapes` | Shapes palette: drag a shape onto the stage | verified | workspace updated — studio 2D |
| `feature-action=add-action` | Add movement | verified | dialog “Put a movement on the timeline.” — mode: choreography |
| `feature-action=edit-prop` | "'><svg onload="window.__xss=(window.__xss//0)+1" data-xss>  | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `feature-action=loop-action` | Loop section | verified | workspace updated — mode: choreography |
| `feature-action=seek-action` | Go to movement | verified | workspace updated — mode: choreography |
| `feature-action=starter-action` | Travel & turnFootwork | verified | dialog “Put a movement on the timeline.” — mode: choreography |
| `mode=orbit` | Orbit | verified | workspace updated — studio 3D |
| `mode=pan` | Pan | verified | workspace updated — studio 2D |
| `mode=select` | Select | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `nav=fit` | Fit stage | verified | workspace updated — studio 2D |
| `nav=focus` | Focus selected performers | verified | toast “Select performers to focus the view.” — studio 2D |
| `nav=orbit` | Raise camera | verified | workspace updated — studio 3D |
| `nav=pan` | Move view up | verified | workspace updated — studio 2D |
| `nav=zoom` | Zoom out | verified | workspace updated — studio 2D |
| `power=fullscreen` | Fullscreen stage | verified | workspace updated — studio 2D |
| `power=fullscreen-timeline` | Show performance timeline | hidden where seen | hidden here — studio 2D |
| `power=sequence` | Edit formation sequence | verified | dialog “Build the arc of your performance.” — studio 2D |
| `view=2d` | 2D | verified | workspace updated — studio 2D |
| `view=spatial` | 3D | verified | workspace updated — studio 2D |

### inspector (13)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=clear-selection` | Clear selection | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `action=copy-positions` | Copy | verified | toast “12 positions copied inside CHORYN.” — studio 2D |
| `action=inspector-menu` | Inspector actions | verified | dialog “Formation actions” — studio 2D |
| `action=labels` | Performer names | verified | workspace updated — studio 2D |
| `action=paste-positions` | Paste | verified | toast “Performer positions pasted.” — studio 2D |
| `action=paths` | Show movement paths | verified | workspace updated — studio 2D |
| `action=remove-performer` | Remove performer | verified | toast “Performer removed from formations and prop assignments. Undo is available.” — studio 2D, dancer selected |
| `action=toggle-highlight` | Highlight in this formation | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `action=transform` | Transform | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `creative=transition-designer` | Design transition · styles & canon | verified | dialog “Design the transition.” — studio 2D |
| `creative=variations` | Show me variations | verified | dialog “Show me variations.” — studio 2D |
| `feature-action=routes` | Edit individual routes | verified | dialog “Movement route” — studio 2D |
| `power=cast-edit` | Customize selected cast | verified | dialog “A cast with its own identity.” — studio 2D, dancer selected |

### timeline (21)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=add-cue` | Add cue | verified | dialog “A cue for the next moment.” — studio 2D |
| `action=loop` | Loop performance | verified | workspace updated — studio 2D |
| `action=mute` | Mute | verified | workspace updated — studio 2D |
| `action=scrub` | Silent rehearsal · no musicCounts and formations work withou | clicked, no visible effect | no visible effect — studio 2D |
| `action=start` | Back to start | verified | workspace updated — studio 2D |
| `action=tempo-tools` | Tempo, tap tempo & metronome | verified | dialog “Tempo & counts” — studio 2D |
| `action=toggle-timeline` | Expand timeline | verified | workspace updated — studio 2D |
| `creative=problem` | <img src=x onerror="window.__xss=(window.__xss//0)+1" data-x | verified | dialog “Fix a problem.” — studio, timeline expanded |
| `feature-action=edit-action` | "'><svg onload="window.__xss=(window.__xss//0)+1" data-xss>  | verified | workspace updated — studio 2D |
| `power=loop-range` | Rehearsal loop | verified | dialog “Practice a section, on repeat.” — studio 2D |
| `score=counts` | Counts and exact timing | verified | dialog “Fine-tune every count.” — studio 2D |
| `score=music` | Music trim and sync | verified | dialog “Sync music to your choreography.” — studio 2D |
| `timeline-action=delete` | Delete (confirmation required) | verified | dialog “Delete this formation?” — studio 2D |
| `timeline-action=duplicate` | Duplicate | verified | toast “Clip duplicated. Drag it to refine the timing.” — studio 2D |
| `timeline-action=paste` | Paste at playhead | disabled where seen | disabled here — studio 2D |
| `timeline-action=split` | Split at playhead | disabled where seen | disabled here — studio 2D |
| `timeline-action=tools` | Clip inspector | verified | dialog “Clip inspector” — studio 2D |
| `timeline-action=zoom-fit` | Fit entire timeline | clicked, no visible effect | no visible effect — studio 2D |
| `timeline-action=zoom-in` | Zoom timeline in | verified | workspace updated — studio 2D |
| `timeline-action=zoom-out` | Zoom timeline out | disabled where seen | disabled here — studio 2D |
| `timeline-action=zoom-selection` | Zoom to selected clip | verified | workspace updated — studio 2D |

### production (21)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `design-command=down` | Adjust downstage | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-command=fit` | Fit stage designer | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-command=left` | Adjust left | verified | dialog “Production workspace”; toast “Stage geometry adjusted. Undo is available.” — studio 2D › Production workspace |
| `design-command=right` | Adjust right | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-command=up` | Adjust upstage | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-command=zoom-in` | Zoom stage designer in | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-command=zoom-out` | Zoom stage designer out | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `design-kind=vertex` | Outline vertex 1. Arrow keys adjust; Shift for one meter, Al | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `feature-action=add-cue` | Technical cue | verified | dialog “A cue for the next moment.” — mode: production |
| `feature-action=add-prop` | Stage object | verified | dialog “Give the stage a new dimension.” — mode: production |
| `feature-action=cue-csv` | Cue sheet | verified | download Between the lines — cue sheet.csv — mode: production |
| `feature-action=edit-cue` | 00:00LX 01 · Warm wash | verified | dialog “Technical cue” — mode: production |
| `feature-action=go-cue` | GO | verified | toast “Cue manually confirmed.” — mode: production |
| `feature-action=reset-run` | Reset run | verified | toast “Run confirmations reset.” — mode: production |
| `production=analyze` | Check formation & transition | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `production=clear-cad` | Clear CAD overlay | verified | dialog “Remove production item?” — studio 2D › Production workspace |
| `production=clear-image` | Clear floor plan | verified | dialog “Remove production item?” — studio 2D › Production workspace |
| `production=open` | Production workspace · tracks, ripple & links | verified | dialog “Production workspace” — studio 2D |
| `production=scan-all` | Review whole performance | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `production=suggest` | Suggest transition paths | verified | dialog “Production workspace” — studio 2D › Production workspace |
| `production=tab` | Open stage designer and production tools | verified | dialog “Production workspace” — studio 2D |

### rehearsal (10)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `feature-action=add-rehearsal` | Schedule rehearsal | verified | dialog “Make time for the details.” — mode: rehearsals |
| `feature-action=calendar-export` | Calendar | verified | download -'--svg onload=-window.__xss=(window.__xss--0)+1- data-xss-.ics — mode: rehearsals |
| `feature-action=complete-rehearsal` | Mark complete | verified | toast “Rehearsal status updated.” — mode: rehearsals |
| `feature-action=edit-rehearsal` | Edit "'><svg onload="window.__xss=(window.__xss//0)+1" data- | verified | dialog “Rehearsal details” — mode: rehearsals |
| `feature-action=portal` | Performer view | verified | mode →  — mode: rehearsals |
| `rehearsal=attach` | Attachments & handoffs | verified | dialog “Prop attachments & handoffs” — mode: production › Animate a stage prop. |
| `rehearsal=checkpoint-delete` | Remove | verified | dialog “Rehearsal view”; toast “Checkpoint removed. Undo is available.” — studio 2D › Rehearsal view |
| `rehearsal=checkpoint-seek` | <img src=x onerror="window.__xss=(window.__xss//0)+1" data-x | verified | workspace updated — studio 2D › Rehearsal view |
| `rehearsal=open` | Ghosts, checkpoints, follow camera and reference video | verified | dialog “Rehearsal view” — studio 2D |
| `rehearsal=reference` | Synced reference video | verified | dialog “Synced reference video” — studio 2D › Rehearsal view |

### cast & show (2)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `ensemble=open` | Smart cast, attendance, live constraints, backstage, sightli | verified | dialog “Cast & show tools” — studio 2D |
| `ensemble=show-controls` | No show running. | hidden where seen | hidden here — studio 2D |

### review (3)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `feature-action=add-comment` | Add review note | verified | dialog “A note for the next rehearsal.” — mode: review |
| `feature-action=resolve-comment` | Resolve | verified | toast “Review note updated.” — mode: review |
| `feature-action=seek-comment` | 00:04 | verified | workspace updated — mode: review |

### analysis & workbench (5)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `feature-action=scan` | Run geometry checks | verified | workspace updated — mode: reports |
| `workbench=analysis` | Compare & heatmaps | verified | dialog “Formation comparison & heatmaps” — studio 2D |
| `workbench=commands` | Find a command | verified | dialog “Command search” — studio 2D |
| `workbench=execute` | Tempo, tap tempo & metronomePlayback | verified | dialog “Tempo & counts” — studio 2D › Command search |
| `workbench=reset-analysis` | Clear overlays | verified | workspace updated — studio 2D › Formation comparison & heatmaps |

### My part (7)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `feature-action=copy-part-link` | Copy my link | verified | toast “Link to Sofia’s part copied. It opens read-only on their cue sheet; nothing is u”; clipboard — mode: performer |
| `feature-action=download-part` | Download my pack | verified | toast “Sofia’s rehearsal pack downloaded. Open it on any phone or print it.”; download Sofia — my part.html; print; clipboard — mode: perfor |
| `feature-action=highlight-performer` | Show my marker | verified | mode → formation — mode: performer |
| `feature-action=portal-formation` | FORMATION 100:00Opening breathX -5.8 m · Z -3.2 m · 0°Follow | verified | mode → formation — mode: performer |
| `feature-action=portal-next` | Next dancer | verified | workspace updated — mode: performer |
| `feature-action=portal-previous` | Previous dancer | verified | workspace updated — mode: performer |
| `feature-action=print-part` | Print | verified | print; clipboard — mode: performer |

### exports (1)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `images=timeline` | Preview timeline images | verified | dialog “Image export studio” — studio 2D |

### settings (3)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=error-recovery` | Error recovery | verified | dialog “Error recovery” — studio 2D › Make the studio yours. |
| `action=install-app` | Install & offline | verified | dialog “Install & offline” — studio 2D › Make the studio yours. |
| `action=playback-performance` | Playback performance | verified | dialog “Playback performance” — studio 2D › Make the studio yours. |

### dialogs (various) (52)

| Control | Label | Status | Evidence |
| --- | --- | --- | --- |
| `action=audience-flip` | Flip audience / downstage | verified | dialog “Choose your point of view.” — studio 2D › Choose your point of view. |
| `action=copy-share` | Copy snapshot link | verified | toast “Read-only snapshot link copied.”; clipboard — studio 2D › Give your team the whole picture. |
| `action=delete-cue` | Delete cue | verified | toast “Cue removed.” — mode: production › Technical cue |
| `action=delete-formation` | Delete formation | verified | dialog “Formation actions” — studio 2D › Formation actions |
| `action=delete-project-28577104-9fb6-4dd9-aae2-cd5df46ed795` | Delete project | verified | dialog “Delete this project?” — studio 2D › Your creative space. |
| `action=delete-project-ebeea7df-3156-40fa-89c5-490b0b9076f1` | Delete project | verified | dialog “Delete this project?” — studio 2D › Your creative space. |
| `action=duplicate-formation` | Duplicate formation | verified | toast “Clip duplicated. Drag it to refine the timing.” — studio 2D › Formation actions |
| `action=duplicate-project-28577104-9fb6-4dd9-aae2-cd5df46ed795` | Duplicate project | verified | dialog “Your creative space.” — studio 2D › Your creative space. |
| `action=duplicate-project-ebeea7df-3156-40fa-89c5-490b0b9076f1` | Duplicate project | verified | dialog “Your creative space.” — studio 2D › Your creative space. |
| `action=export-backup` | Complete project backupPortable .choryn file · includes stor | verified | toast “Portable project backup exported.”; download Between the lines.choryn; window.open; clipboard — studio 2D › Take your performance wit |
| `action=export-images` | Batch images & timeline capturesChoose formations or timelin | verified | dialog “Image export studio”; clipboard — studio 2D › Take your performance with you. |
| `action=export-png` | Preview stage imagePreview current camera and playhead befor | verified | dialog “Preview your images”; clipboard — studio 2D › Take your performance with you. |
| `action=export-print` | Rehearsal formation sheetsAll formations, cast, coordinates, | verified | dialog “Take your performance with you.”; window.open; clipboard — studio 2D › Take your performance with you. |
| `action=export-svg` | Preview current view · SVG2D vectors / 3D embedded snapshot  | verified | dialog “Preview your images”; clipboard — studio 2D › Take your performance with you. |
| `action=import` | Restore a backup | verified | dialog “Your creative space.”; file chooser — studio 2D › Your creative space. |
| `action=new-formation` | Add formation | verified (recheck) | `recheck.mjs`: works on a fresh page. The crawl error was the harness: an earlier click on the same page had removed the control. |
| `action=new-project` | Create a projectFind your next movement. | verified | dialog “Start something moving.” — studio 2D › Your creative space. |
| `action=reset-stage-view` | Reset view | verified | dialog “Choose your point of view.” — studio 2D › Choose your point of view. |
| `action=rotate-left` | ↶ Rotate left 90° | verified | dialog “Choose your point of view.” — studio 2D › Choose your point of view. |
| `action=rotate-right` | ↷ Rotate right 90° | verified | dialog “Choose your point of view.” — studio 2D › Choose your point of view. |
| `action=tap-tempo` | 120BPM · tap the beat | verified | dialog “Tempo & counts” — studio 2D › Tempo & counts |
| `action=upload-audio` | Upload / replace music | verified | dialog “Sync music to your choreography.”; file chooser — studio 2D › Sync music to your choreography. |
| `beat-cue=accent` |  | verified | dialog “Tempo & counts” — studio 2D › Tempo & counts |
| `beat-cue=click` |  | verified | dialog “Tempo & counts” — studio 2D › Tempo & counts |
| `creative=apply-transition` | Apply transition | verified | toast “Direct into “Find the light”. Undo restores the previous paths.” — studio 2D › Design the transition. |
| `creative=apply-variation` | AUDIENCEMirrorLeft and right swap sides. | verified | toast “Mirror applied to “Open diamond”. Undo brings the original back.” — studio 2D › Show me variations. |
| `creative=designer-play` | Preview | verified | dialog “Design the transition.” — studio 2D › Design the transition. |
| `creative=music-structure` | Phrases & song sections | verified | dialog “Shape the piece to the music.” — studio 2D › Tempo & counts |
| `feature-action=check-cast` | Select all | verified | dialog “Put a movement on the timeline.” — mode: choreography › Put a movement on the timeline. |
| `feature-action=delete-action` | Delete movement | verified | toast “Removed. Undo is available.” — mode: choreography › Movement instructions |
| `feature-action=delete-prop` | Delete object | verified | toast “Removed. Undo is available.” — mode: production › Animate a stage prop. |
| `feature-action=delete-rehearsal` | Delete rehearsal | verified | toast “Removed. Undo is available.” — mode: rehearsals › Rehearsal details |
| `feature-action=uncheck-cast` | Clear | verified | dialog “Put a movement on the timeline.” — mode: choreography › Put a movement on the timeline. |
| `power=clear-loop` | Clear loop | verified | workspace updated — studio 2D › Practice a section, on repeat. |
| `power=duplicate` | Duplicate current formation | verified | workspace updated — studio 2D › Build the arc of your performance. |
| `power=sequence-down` | Move Opening breath later | verified | dialog “Build the arc of your performance.”; toast “Sequence reordered. Time slots stay fixed. Undo is available.” — studio 2D › Build the a |
| `power=sequence-select` | 01 · Opening breath00:00 · 16s · draft | verified | workspace updated — studio 2D › Build the arc of your performance. |
| `power=sequence-up` | Move Open diamond earlier | verified | dialog “Build the arc of your performance.” — studio 2D › Build the arc of your performance. |
| `power=transition` | Movement timing for Opening breath | verified | dialog “Give every transition its own rhythm.” — studio 2D › Build the arc of your performance. |
| `power=transition-reset` | Use project defaults | verified | toast “This sequence uses project movement defaults.” — studio 2D › Give every transition its own rhythm. |
| `power=video` | Performance video480p, 720p, 1080p, 1440p · optional audio · | verified | dialog “Your performance, in motion.”; clipboard — studio 2D › Take your performance with you. |
| `timeline-action=cancel-remove` | Keep formation | verified | print; clipboard — mode: performer › Delete this formation? |
| `timeline-action=confirm-remove` | Delete formation | verified | toast “formation deleted. Undo is available.” — studio 2D › Delete this formation? |
| `timeline-action=copy` | Copy | verified | dialog “Clip inspector”; toast “Clip copied inside this project. Paste at a free playhead time.” — studio 2D › Clip inspector |
| `timeline-action=cut` | Cut to clipboard | verified | dialog “Cut this formation?” — studio 2D › Clip inspector |
| `timeline-action=details` | Edit details | verified | dialog “Formation properties” — studio 2D › Clip inspector |
| `timeline-action=move-earlier` | Move earlier | verified | dialog “Clip inspector”; toast “Sequence reordered. Time slots stay fixed. Undo is available.” — studio 2D › Clip inspector |
| `timeline-action=move-later` | Move later | verified | dialog “Clip inspector” — studio 2D › Clip inspector |
| `timeline-action=timing` | Exact timing | verified | dialog “Every moment, precisely placed.” — studio 2D › Clip inspector |
| `timeline-action=transition` | Movement timing | verified | dialog “Give every transition its own rhythm.” — studio 2D › Clip inspector |
| `timeline-action=trim-end` | Trim end | verified | dialog “Trim with precision.” — studio 2D › Clip inspector |
| `timeline-action=trim-start` | Trim start | verified | dialog “Trim with precision.” — studio 2D › Clip inspector |


#### Per-item instances

| Attribute | Instances | Verified | Errors |
| --- | --- | --- | --- |
| `data-open-project` | 2 | 2 | 0 |
| `data-preset` | 36 | 36 | 0 |
| `data-tab` | 10 | 10 | 0 |
| `data-formation` | 18 | 12 | 0 |
| `data-cue` | 9 | 3 | 0 |

### Handlers the crawler did not reach

| Handler | File | Status | Evidence |
| --- | --- | --- | --- |
| `action=stage-settings` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=close-dialog` | app.ts | verified elsewhere | keyboard.mjs: dialogs close and return focus |
| `action=share-ready` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=save-ready` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=apply-tap-tempo` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=detect-tempo` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=apply-detected-tempo` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=fix-spacing` | app.ts | verified elsewhere | creative tests; 0.20 browser checks |
| `action=export-json` | app.ts | verified elsewhere | flows.mjs: project JSON export |
| `action=export-jpeg` | app.ts | verified elsewhere | flows.mjs: JPEG export |
| `action=analysis-view` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=media-drawer` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=revisions` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=restore-revision` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=confirm-restore-revision` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=export-recovery` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=accept-recovery` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=reload-conflict` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=fork-conflict` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=rehearsal-tools` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=select-all` | app.ts | verified elsewhere | flows.mjs: read-only links refuse Ctrl+A, Delete |
| `action=invert-selection` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=reset-audio` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=theme` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=transform-form` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=preset-form` | app.ts | verified elsewhere | flows.mjs: place a shape (same layout path); 0.20 tests |
| `action=new-project-form` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=details-form` | app.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `action=performer-form` | app.ts | verified elsewhere | flows.mjs: add a performer, with undo/redo |
| `action=cue-form` | app.ts | verified elsewhere | flows.mjs: add a cue, with undo/redo |
| `creative=level-menu` | creative-studio.ts | verified elsewhere | 0.20 browser checks (Simple/Pro) |
| `creative=snap-phrases` | creative-studio.ts | verified elsewhere | music-structure tests |
| `creative=find-sections` | creative-studio.ts | verified elsewhere | 0.20 browser check (demo music) |
| `creative=seek-section` | creative-studio.ts | verified elsewhere | 0.20 browser check |
| `creative=section-cues` | creative-studio.ts | verified elsewhere | 0.20 browser check; music-structure tests |
| `creative=section-formations` | creative-studio.ts | verified elsewhere | music-structure tests |
| `creative=tour` | creative-studio.ts | verified elsewhere | 0.20 browser and WebKit checks |
| `creative=history-jump` | creative-studio.ts | verified elsewhere | 0.20 browser checks; history-store tests |
| `creative=fix-problem` | creative-studio.ts | verified elsewhere | 0.20 browser checks; problems tests |
| `creative=fix-all-problems` | creative-studio.ts | verified elsewhere | 0.20 browser checks |
| `feature-action=seek-prop-frame` | features.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `feature-action=delete-prop-frame` | features.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `feature-action=reset-route` | features.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
| `feature-action=seek-issue` | features.ts | not yet verified in this pass | needs its state set up (resume: Phase 3) |
