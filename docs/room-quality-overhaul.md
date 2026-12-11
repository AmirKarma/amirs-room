# Room performance and interaction audit

The comparative measurements are from the development workspace before and after the overhaul. The release isolates the performance and UX changes from the separate local cabinet redesign, collectible model and physics experiments. Release smoke tests use the published cabinet and collectible as their starting point. Measure the room in 3D and leave 2D disabled.

## Existing interactions

| Experience | Existing navigation and controls | What to verify or standardize |
| --- | --- | --- |
| Notebook | Spatial approach and exact return. A close icon differs from the page navigation arrows. The text reader has an additional internal back action. | Keep one-level navigation, including Escape, distinguish page turns from leaving the notebook, and test controls at portrait width. |
| Photo wall | Spatial gallery has distinct overview and print states. The overview says Step back with an X. The print says All frames with an X. Frame changes replace the plaque, including its focused DOM nodes. | Use the same back control in both states, keep the current focus target usable after frame changes, and verify exact camera restoration. |
| TV | TV surface shows its own back button, changes its placement in standby and can hide the mobile label. The bezel houses a separate power button. | Keep power and Step back distinct. Verify camera return, channel preservation, and trailer/music behavior. |
| Turntable | Artifact overlay generally uses an X for Step back. The separate playback monitor uses a Close action. Various transport buttons and record navigation arrows have different hit areas. | Keep the analog deck and visible YouTube player. Standardize navigation without changing playback ownership. |
| Bookshelf | Gallery and books share geometry, while gift slots on the bookshelf surface open individual tags. | Verify keyboard/touch discovery, tag exit and focus return. Leave the geometry and book artwork intact. |
| Telescope | Dark artifact panel uses an X with Step back text. Selector and panel styling are specific to the telescope. | Use the shared spatial exit and keep the star presentation. |
| Gift cabinet | A fixed back button already uses a text arrow. Letter closing and cabinet return are handled by the scene state. Gift tags have a separate X. | Use one back style across levels, keep the cabinet open when leaving its letter, and verify focus when returning. |
| Desk monitor | The desktop has a distinct back button, separate power and authored spatial framing. | Use the shared button, preserving screen interaction and power state. |
| Zuckerwatte | Visitor actions live in a small context popover. Leaving it is distinct from pet, play and feed. | Standardize escape and touch targets without interrupting behavior. |
| Spider-Man | Activation is a scene action, with its own camera sequence and return. There is no shared exit while it is active. | Expose an appropriate return during the sequence and preserve its normal animated path. |
| Guestbook | Postcard uses Back inside and a separate action to step into the hallway. | Distinguish returning from the postcard from leaving the room, and restore focus. |
| Room navigation | Index, time controls and media buttons have their own visual conventions. Small-screen layouts already split the bottom dock. | Use shared spacing and focus tokens for common actions, verify safe areas, orientation and gesture conflicts. |

## Initial implementation findings to test

- Room initialization constructs many procedural canvases, geometries and materials synchronously. The heavy stage request currently begins after the hallway animation. Shader precompilation then gates the first render. Measure these stages separately.
- The adaptive monitor can drop once, and only changes DPR and cartoon cadence. It cannot recover or adjust several levels. Device memory may be missing, so use actual timing in addition to the initial device hints.
- The room uses one primary render loop and several scoped UI/texture loops. Verify frame callbacks and media on phase transitions and backgrounding. A loop existing in code does not establish that several run simultaneously.
- Scene submodules explicitly own many resources. The stage also creates materials, primitive geometry and render targets directly. Audit each owner and measure lifecycle crossings before classifying growing memory as a leak.
- Three.js renderer memory diagnostics report resource counts. Texture memory estimates and JS heap measurements use separate methods. [Three.js renderer documentation](https://threejs.org/docs/pages/WebGLRenderer)

## Changes and their evidence

| Area | Finding and change |
| --- | --- |
| Transfer and decoding | The six built-in photographs accounted for 1,073,614 bytes at startup even though they are small on the wall. Their room WebP variants total 157,846 bytes, an 85% reduction. Opening an individual frame requests its existing full-resolution photograph. A published Supabase print still uses the configured room and detail variants. |
| Loading work | The hallway animation previously ran before requesting the 3D module. It now overlaps the lazy module request. The room renders its existing procedural Zuckerwatte first and begins the detailed GLB request after yielding for the first paint. Basic room controls and the loading state remain available while assets initialize. |
| CPU work | Long browser tasks establish meaningful main-thread work at entry. Texture creation uses synchronous Canvas 2D and the scene initializes many visual nodes before the first frame. Shader work remains partly dependent on the WebGL driver. This audit does not allocate the measured long-task total to individual functions or infer that the GPU caused those tasks. |
| GPU work | Book meshes already shared geometry, but their six material groups split faces that used the same material. Grouping by material halves the book calls where the books are drawn. Authored geometry and materials stay intact. The compact profile reduces the main rendering surface from DPR 1.75 to 1.35, roughly 40% fewer framebuffer pixels in the recorded mobile viewport. Outdoor layers use smaller canvases on Balanced and Low because the visible area is limited to the window. |
| Adaptive quality | Automatic starts from hardware and pointer/viewport hints, then uses frame cadence to step down or recover. It uses different up/down thresholds, minimum sample windows and cooldowns. Low paces steady rendering around 30 fps and gives camera moves and touch interactions priority. Shadows are resized and rebuilt only when the tier changes. The existing on-demand shadow updates and off-screen skeletal update skips remain in use. |
| Local settings | Index → Graphics quality offers Automatic, High, Balanced and Low. The stage applies changes on its existing canvas and retains settings in local storage when available. It keeps the room in 3D. |
| Scope of asset compression | The 718,496-byte cat GLB already embeds a 72,202-byte WebP coat. Additional compressed geometry or GPU-native texture formats would require evaluating a decoder, actual decode cost, platform support, visual skinning fidelity and transfer savings. This pass preserves the authored asset and defers its start. The gallery formats optimize transfer and decode size. Their canvas-backed GPU texture allocations follow the canvas dimensions. |
| Resource ownership | The stage frees its shared room materials, texture maps, wall geometry and current shadow target at teardown. Changing graphics quality disposes the old shadow target and resized exterior upload before regenerating it. Gallery slots cancel superseded image loads and release their textures on page leave. The GLB owner disposes each geometry, material, texture, skeleton and decoded bitmap once, including a model that finishes loading after unmount. |
| Media and backgrounding | The soundtrack keeps its existing single player and visible monitor. TV trailer layout checks run on relevant resize, scroll, viewport and visibility events instead of polling layout on every visible frame. The animated monitor is still driven by its existing playback state. The room's visibility handler pauses its render loop. The WebGL recovery path freezes 3D work on loss and requests a fresh frame after restoration. |
| UI and camera | The shared Step back uses a top-left safe-area position, left arrow, cream surface and 44 CSS pixel target. The in-room gallery and letter return one level per action. TV power and monitor power remain separate. Spatial camera paths retain their existing framing and share the same camera snapshot routine for exact return. UI tests exercise Escape, pointer/touch exit and monitor focus restoration. |
| Development diagnostics | Open the development room with the roomPerf query parameter or use Shift+P. The panel samples render frame rate and duration, quality tier, pixel ratio, draw calls, triangles, renderer counts, JS heap where available and scene/load milestones. The panel and the previously existing physics prototype are absent from the production asset graph. |

## Baseline and revised comparison

Apple M5 host, Chrome 158, static local HTTP with the GitHub Pages-style path. The desktop viewport was 1366 × 900 at DPR 1. The mobile profile emulated a Pixel 7 with 3× CPU throttling in desktop Chrome. Cold runs opened a fresh browser context. Warm runs navigated again in the existing context. Local HTTP does not reproduce mobile radio speed, GPU capability, OS memory pressure or temperature. The two samples in each column are individual runs, not a population estimate.

The comparable values below use the second baseline pass, after contention on the host made the first baseline much slower. Both passes are retained in the evidence directory. Visible room was the ready canvas, first draw was the first canvas WebGL draw and first interaction was opening the room Index after readiness. Blocking time sums each long task's duration above 50 ms through canvas readiness. Draw calls and geometry counts are renderer statistics captured while settled. Texture bytes estimate recognized 2D WebGL texture storage and mip levels. They omit framebuffer attachments outside the tracked formats, geometry buffers, driver overhead and total process memory. [Performance long tasks](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming) · [Resource timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming)

| Metric | Desktop baseline → revised | Mobile emulation baseline → revised |
| --- | ---: | ---: |
| Initial JavaScript body, cold | 518.8 → 520.4 kB | 518.8 → 520.4 kB |
| Same-origin bytes transferred by room readiness, cold | 3.42 → 2.51 MB | 3.42 → 2.51 MB |
| First draw after knock, cold / warm | 1,680 → 1,634 ms / 1,485 → 1,508 ms | 2,050 → 1,965 ms / 2,000 → 1,960 ms |
| Visible room after knock, cold / warm | 1,804 → 2,032 ms / 1,862 → 1,874 ms | 2,320 → 2,219 ms / 2,242 → 2,188 ms |
| First successful interaction after knock, cold / warm | 1,855 → 2,091 ms / 1,908 → 1,907 ms | 2,451 → 2,340 ms / 2,317 → 2,268 ms |
| Blocking time through room readiness, cold / warm | 432 → 373 ms / 256 → 260 ms | 841 → 755 ms / 736 → 744 ms |
| Settled frame rate, cold | 60 → 60 fps | 60 → 60 fps |
| Frame time p95, cold | 16.8 → 16.7 ms | 16.7 → 16.7 ms |
| Draw calls and triangles, cold | 569 → 482; 113,226 → 113,226 | 565 → 478; 112,322 → 112,322 |
| Geometry / texture count, cold | 313 → 311 / 130 → 130 | 312 → 310 / 130 → 130 |
| Tracked texture storage, cold | 58.85 → 58.85 MiB | 46.85 → 44.19 MiB |
| JS heap after GC, cold | 15.40 → 15.44 MiB | 15.42 → 15.41 MiB |

The largest verified gains are transfer size, draw calls and compact GPU work. Desktop cold canvas readiness was slower in the comparable run despite a slightly earlier first WebGL draw. The desktop warm numbers are close. Both browsers running an idle room on this Mac typically hit the 60 Hz measurement ceiling. The results do not establish native-phone frame rates.

### Rendering choices

The baseline already uses Three.js frustum culling, wall cutaways, reused unit geometry for books and fewer skeletal updates for off-screen Zuckerwatte. This pass retains those behaviors. The grouping change yields a measurable draw-call reduction with the original 113,000 scene triangles, so an instancing or mesh-LOD rewrite would need a separate comparison against the same views. Likewise, the existing lights set the scene's character. This pass changes shadow resolution and frame cadence while preserving the number and colors of the lights. The only routinely allocated shadow target stays owned by the directional light.

Public gift and photography data remain on their existing independent hooks. The room code can display its local authored assets without waiting for those requests. Storage or API delay on the public Supabase deployment was outside the local transfer totals. The local browser timings exclude third-party responses that do not expose Resource Timing.

## Verification and remaining limitations

- Production build, whitespace checks and the two graphics governor tests passed on the release checkout. No changes were made to the disabled 2D implementation or Supabase schema during this effort.
- Desktop Chromium exercised entry, graphics settings on the same canvas, photograph → wall → room, repeated notebook and gallery cycles, cabinet letter → cabinet → room, TV, turntable, telescope, desk monitor, Zuckerwatte, hallway re-entry and a synthetic WebGL context loss/restore. A separate browser test compared camera position, orbit target and field of view before and after the gallery, notebook, cabinet, desk monitor and TV.
- Low mode rendered at 30.0 fps while settled in the Pixel 7 emulation, with DPR 1 and a 512 px shadow map. The Low selection survived a page reload.
- Mobile WebKit with iPhone 14 sizing and Chromium with Pixel 7 sizing exercised room entry, graphics changes, touch exit, nested gallery, notebook and landscape resizing. The Pixel 7 profile also exercised a two-finger zoom without opening an object. The supplied screenshots show the same Step back in desktop and mobile layouts.
- Repeating the notebook and gallery three times left GPU object counts stable after the camera warmed the visible assets. The next 75-second session after re-entry kept its warmed geometry and texture counts stable at all three 25-second samples. JS heap rose during warm-up and varied around 18–19 MiB after GC. This sample cannot establish leak freedom over very long sessions.
- With a fixture implementing the YouTube player event contract, music stayed mounted after closing the turntable, confirmed trailer playback suspended the music player, changing the channel disposed the trailer and resumed music, and TV standby preserved unrelated music. An attempt with the live provider did not produce confirmed playback in this browser session. The fixture verifies site state transitions rather than streaming quality or a provider’s availability. A synthetic browser visibility event verified interaction after the room resumed.
- Real-device Safari/Chrome thermal behavior, mobile GPU time, OS-driven context eviction and sustained memory pressure remain unverified. Emulated screen sizes and CPU throttling do not represent these hardware effects.
