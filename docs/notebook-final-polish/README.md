# Pages & Fragments · local final polish

The notebook keeps the mounted room scene, the existing journal data and the two-page desktop layout. Portrait looks at the real right page. The reading surface remains selectable HTML with full language and keyboard support between turns. During a turn, the live ink is temporarily rendered on the actual paper meshes.

## Visual review

| View | Before | After |
|---|---|---|
| Desktop, same camera | [Desktop baseline](before-desktop.jpg) | [Desktop](after-desktop.jpg) |
| Portrait, same camera | [Portrait baseline](before-portrait.jpg) | [Portrait](after-portrait.jpg) |
| Materials and detail |  | [Closed cover](cover.jpg) · [Binding, page edges and ribbon](binding.jpg) · [Fountain pen](pen.jpg) |
| Language and changing light |  | [English in daylight](after-portrait.jpg) · [German in daylight](german-day.png) · [Persian in daylight](persian-day.png) · [Persian at midnight](persian-night.png) |

| Camera | Normal speed | Quarter speed | Individual forward / reverse frames |
|---|---|---|---|
| Overhead | [Recording](overhead.mp4) | [Recording](overhead-quarter.mp4) | [Forward](curl-overhead.jpg) · [Reverse](return-overhead.jpg) |
| Side | [Recording](side.mp4) | [Recording](side-quarter.mp4) | [Forward](curl-side.jpg) · [Reverse](return-side.jpg) |
| Close | [Recording](close.mp4) | [Recording](close-quarter.mp4) | [Forward](curl-close.jpg) · [Reverse](return-close.jpg) |

[Continuous desktop interaction](desktop-interaction.mp4) · [Continuous mobile interaction](mobile-interaction.mp4) · [Partial mobile drag](mobile-partial-curl.png)

The continuous recordings include opening, a page turn, saving at the ribbon, going back to the saved entry, replacing it, reopening after reloading the page, removing it and closing the notebook. The mobile recording also includes releasing a partial turn back to its starting page. The angle recordings run both directions without interruption. The side and close cameras are inspection views in the existing room.

## Paper, ink and interaction

The mesh integrates a diagonal curl across a fixed spine and preserves the arc length of every transverse row. The outside corner starts to lift ahead of the adjacent paper. Successive sections of the sheet receive different bend angles and normals as it rolls over. The same geometry runs for keyboard, tapping, dragging, release, cancellation and accelerated jumps. Ink is rasterized once per leaf from the actual laid-out journal and contents. The front and reverse have distinct UVs, so the contents is readable once the sheet crosses the spine. The destination entry is already on the right stack while the current sheet peels away. Fixed controls stay out of the moving paper. A small moving contact shadow follows the curl without updating room-wide shadow maps on every frame.

A horizontal touch drag controls the turn progress. A short slow release returns to the starting page. A longer drag or a distinct flick settles on the next page. Vertical motion scrolls the reading region. The physical forward direction follows the fixed two-page book layout across all languages, while Persian text remains right-to-left. Distant entry jumps use at most four turns in the correct direction. With reduced motion, entry changes settle immediately.

During a touch drag the point where the finger picked up the leaf also sets the curl. A diagonal move changes the local bend and twist at the same horizontal progress, and that pull relaxes as the leaf settles. [Upward pull](finger-pull-up.png) · [Downward pull](finger-pull-down.png) · [1,782 sampled manual-turn configurations](finger-grip-geometry.json)

Desktop uses the same drag and settle motion at the outside paper margins. Pull the right edge left to advance, or the left edge right to go back. Text selection stays available in the body. Chromium browser input checked both directions, a diagonal pull and a short release that cancels. [Mouse drag](desktop-mouse-drag.png)

The two lower page corners also support the same mouse drag. Lifting a corner partway and releasing it settles back onto the spread. A click or keyboard activation still turns the page. [Lower corner drag](desktop-corner-drag.png)

The ribbon is 6 mm wide, with about 23 mm beyond the cover. It leaves from below the ends of the moving pages and lifts slightly when activated. Save and return work on the ribbon itself. The adjacent bookmark button gives keyboard and touch access to save, return, replace or remove, using the published entry ID in local storage. An unavailable saved ID can be replaced or removed. The dark lacquer pen has a shaped nib, restrained brass collars and a soft desk contact shadow. During a notebook visit the existing night desk light runs a little softer and less amber. The normal room phase continues to own the rest of the lighting.

The [geometric sample](curl-geometry.json) covered 398 forward and backward frames. The book-width arc was 170.280 mm throughout within numerical tolerance. The smallest modeled gap to the paper stack was 1.45 mm, and the ribbon stayed at least 1.54 mm outside the turning sheet’s longitudinal envelope. The spine stayed fixed and the two free corners differed by up to 33 mm in height. The live mesh has 624 triangles per side and shares the room renderer.

## Test scope and limitations

[Viewport check](viewport-checks.json) covered 320, 390, 412 and 430 px portrait, mobile landscape, tablet and desktop. Browser runs exercised all three languages, Persian RTL, a short poem and a long entry, chapter selection, vertical scrolling, camera interruption, rotation during a turn, WebGL recovery, repeated visits and reduced motion. The mobile coverage used Chromium Pixel emulation and a separate WebKit iPhone profile. Physical devices, physical browser toolbar motion and assistive-technology speech output were outside the available test setup. A separate [touch reading trace](reading-checks.json) confirms vertical scrolling on Anahita, preservation of the active entry through a language change and a viewport-height change, and removal of an unavailable bookmark.

Music persistence was checked with the existing simulated YouTube transport while opening, turning and closing the book. The dock remains mounted so it can play without covering the notebook controls. The VHS/rotation, gallery cancellation, monitor, cat visit and shelf collectible checks passed in the same local setup. Ordinary room Rapier remained disabled.

The paper sample checks the current authored book geometry and materials. The front and reverse print during movement is a transient raster of the accessible layout. Linked illustration imagery is rendered by the ordinary reading surface between turns. No new audio, dependencies, renderer, physics engine, journal content changes or deployment were added.

## Performance and cleanup

[Browser trace](performance.json) compares commit `f63d341` against the local implementation on the same host, with Pixel-sized Chromium emulation at DPR 1. Each version ran five opening, turning and closing cycles. Frame samples cover fixed windows around each page turn. The heap values below were sampled after an explicit collection between visits.

| Metric | Baseline | Local |
|---|---:|---:|
| Median frame time | 16.7 ms | 16.7 ms |
| p95 frame time | 16.7 ms | 16.8 ms |
| Peak draws in the sampled turn window | 73 | 75 |
| Draws after the room return | 479 | 484 |
| Geometries / textures after returns 1–5 | 414 / 149 | 419 / 150 |
| Post-collection heap across the five visits | 54.45–54.93 MiB | 54.52–55.08 MiB |

Geometries and textures stabilized after the first visit. The local model adds the pen surfaces, thin ribbon and contact geometry. The moving ink canvases and GPU textures are reused for subsequent turns and disposed with the room. These timings describe the tested host and browser profile.

Build and all 17 repository tests passed. `git diff --check` passed.
