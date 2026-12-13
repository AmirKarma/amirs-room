# Q08 and Q09 · portrait notebook and gallery navigation

## Portrait notebook

At portrait widths up to 768 CSS pixels, the notebook opens on the desk and the camera leaves its binding and paper visible above a single full-size reading page. The reading page uses the existing paper treatment with a narrow spine, a contents bookmark and separate language tabs. The same journal content and page queue serve both layouts. Persian uses right-to-left flow with the two lines of each poetry couplet kept separate. Desktop and landscape retain the projected two-page spread and physical page-turn mesh.

Horizontal touch gestures turn the page, vertical touch gestures scroll the entry, and the canvas camera stayed still during scrolling. Selecting from the contents follows entry order in either direction. The test read one short entry and scrolled a longer entry at 390 px, 412 px, 844 × 390 landscape and 1280 × 800 desktop. It switched to German and Persian, checked Persian direction and overflow at both portrait widths, and returned via the shared Step back button. [Browser results](notebook-verification.json)

- [390 px before](notebook-before.jpg) · [390 px after](notebook-after.jpg) · [Persian portrait page](notebook-persian.jpg)
- [Continuous mobile reading recording](mobile-reading.mp4)

## Gallery

The gallery owns one return snapshot for the full visit, including nested photographs. The snapshot contains position, target, FOV and prior keyboard focus. A small state controller distinguishes idle, approaching, active, nested and returning. The existing camera owns interpolation. New requests replace its current destination, and the snapshot survives navigation to another photograph or reopening during a return. Step back stays available during approach. On a wall approach, Escape or Step back returns directly to the room. From a photograph, it returns to the wall first. Resize recomputes the destination and retains the time remaining on an active approach. Orbit limits keep the saved distance reachable after rotating the viewport.

Browser checks cancelled immediately and 420 ms into approach, tapped Step back before arrival, reopened during return, issued three rapid photo requests, rotated mid-transition, backed out of the selected photo and restored the original position, target and FOV. The same camera checks passed after a simulated WebGL context loss and restore. Early-cancel checks verified that focus returned to the room Index and orbit controls unlocked. The optional gallery controller has three automated tests covering cancellation, repeated navigation, snapshot retention and portrait notebook selection. [Camera snapshots](gallery-verification.json) · [Cancellation recording](gallery-cancellation.mp4)

## Performance and scope

The same Pixel 7 Chrome profile at 390 × 844 used five page-turn inputs and three open-and-return cycles before and after the patch.

| Metric | Before | After |
|---|---:|---:|
| Rendered language target height | 16.6 px | 44 px |
| Page-turn frame time, median / p95 | 16.7 / 16.7 ms | 16.7 / 16.7 ms |
| Room draw calls after return | 478 | 478 |
| Geometries, entry → after cycle 3 | 310 → 414 | 310 → 414 |
| Textures, entry → after cycle 3 | 141 → 148 | 141 → 148 |
| JS heap snapshot, entry → after cycle 3 | 76.5 → 97.7 MiB | 70.7 → 78.0 MiB |

Frame times come from browser animation callbacks. Heap is a browser snapshot and depends on when garbage collection runs. The shared scene already loads additional resources after entry in both runs. The notebook and gallery use the same WebGL context, textures, and render loop as the room. The notebook turn effect cancels its own frame request on close and unmount. This is a short browser comparison, with no physical-device, thermal, or long-session leak measurement. [Raw timing and renderer samples](performance.json)

The portrait VHS regression passed at 390 px using the simulated YouTube player, including the five tapes, minimum trailer size, rotation and Step back. Reduced motion passed for gallery enter/exit, notebook page turns and closing its contents with Escape. Goodreads and other object visits keep their existing controllers.

The same simulated music transport stayed in the playing state across opening and closing the notebook, interrupting a gallery approach, and entering and leaving the desk monitor. The cat visit and Pet control opened and returned normally, with Rapier inactive. This interaction check did not rerun the previous autonomous observation.
