# Room audit evidence

Captured on 12 December 2026 for the [quality audit](../room-quality-audit.md). These are local review artifacts. Production captures use the public Pages site at revision 33df883. Local captures use the active development checkout based on 77cb90b with its existing changes. Recordings preserve browser motion without an audio track.

| Review question | Evidence |
|---|---|
| What did the autonomous cat actually do? | [Full 15-minute recording including entry](autonomy-full.mp4), [per-sample trace](autonomy.csv), [activity and surface intervals](autonomy-summary.json). The CSV clock starts at readiness. |
| How do the body, paws and face move? | [Walk and stop](walk-stop.mp4), [bed jump and descent](jump-bed.mp4), [window jump](jump-window.mp4), [settle, change side and wake](sleep-wake.mp4), [groom](groom.mp4), [yawn](yawn.mp4), [stroke response](pet.mp4). Local animation lab, posed or directed routes. |
| What touches the support? | [Five sleep shapes](poses.jpg) and [flat-support vertex measurements](pose-heights.json). The sleep images use the furnished room. The numbers use the isolated rig. |
| What changes between versions? | [Public Spider-Man](spider-production.mp4), [local Spider-Man](spider-local.mp4), [perch, takeoff, hang and return](motion-board.jpg), [local coarse clearance results](spider-clearance.json) and [cabinet and object comparisons](views.jpg). |
| Where does portrait input fail? | [Dock and TV recording](mobile-media.mp4), [blocked touch target](dock-blocks-tape.jpg), [hit and player telemetry](mobile-dock.json), [small notebook tabs](notebook-targets.json), [notebook appearance](live-portrait-notebook.jpg), [cat card](portrait-cat-settled.jpg) and [settled gallery](portrait-gallery-settled.jpg). |
| How does the environment look? | [Seven orbit samples and day/night](orbit.jpg), [evening](season-evening.jpg), [portrait comparisons](portrait-comparison.jpg), [bookcase](bookcase.jpg) and [telescope](live-desktop-telescope.jpg). |
| Which performance and navigation checks ran? | [Public cold/warm runs](production.json), [local quality tiers](lifecycle.json), [desktop repeat visits and WebGL loss/restore](ux-desktop.json), [iPhone-sized WebKit](ux-ios.json), [Pixel-sized Chromium](ux-android.json), [camera restoration](camera-and-diagnostics.json) and [interruption and settled hit areas](repro.json). |
| How did media, notes and owner access behave? | [Media states](media-quality.json), [player persistence and standby](ux-media.json), [desktop WebKit postcard and offline checks](webkit.json), [return to Journal](studio-return.json) and [local non-owner denial](nonowner.json). |
| What was exercised in the prototype? | [Physics lab](physics-lab-desktop.png), [footstool collision probe](footstool.png) and [decorative bookcase press](shelf.json). |

An empty clearance result describes the sampled test boxes. A null renderer in the production JSON means the production build did not expose a Three.js renderer handle. It is not a zero draw count.
