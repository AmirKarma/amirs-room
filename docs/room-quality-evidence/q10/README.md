# Q10 · Spider-Man collectible

**Verified locally in Chromium on 13 December 2026. Physical-device testing remains open.** The public room at the time of capture already had the scene-space character and omitted the collectible from the visible Index. The audit’s earlier fullscreen recording documents an older release. The public baseline still showed a thin web and a floating label over the character. The matching local close-up captures isolate the visual changes at the same camera and light. [Public baseline recording](public-site.mp4) · [Character comparison](perch-comparison.jpg) · [Web comparison](web-comparison.jpg) · [Daylight silk at room scale](overview-silk.jpg)

## Character and animation

The existing skinned miniature keeps its proportions, crouch, patterned panels, chest emblem and articulated fingers. The 2012 film reference informed the deeper navy, warmer red, tapered chin and smaller amber lenses. The room still uses its own procedural mesh, hand-painted texture patterns and two-bone limb IK. [Sony Pictures Museum costume reference](https://www.sonypicturesmuseum.com/collection/film/771/amazing-spider-man-the.html) · [2012 production notes on the lenses](https://www.scifijapan.com/international-scifi/the-amazing-spider-man-production-notes)

The miniature dips through its knees with its feet on the shelf, launches into the existing authored arc, rolls into an inverted visitor acknowledgement, swings back and compresses through the landing. The three existing acknowledgement variations share the same perch. The web attaches at the reaching wrist and at the inside face of the room’s crown trim. Opacity ramps through transfer and release while both endpoints stay attached. The tether smoothly takes up tension. One camera-facing, depth-tested strip uses an ivory center and a shaded edge and stays in the scene when the visitor orbits. The spatial launch, air and landing cues remain synthesized on the room audio bus. Playback captures below are silent browser recordings.

## Recordings

| View | Normal speed |
|---|---|
| Default room framing after turning toward the shelf | [Desktop overview](overview.mp4) |
| Closer view | [Close view](close-view.mp4) |
| Opposite orbit angle | [Alternative view](alternate-orbit.mp4) |
| Portrait touch, 390 × 844 CSS px | [Room scale](portrait-room-scale.mp4) · [Closer view](portrait.mp4) |
| Landscape touch, 844 × 390 CSS px | [Room scale](landscape-room-scale.mp4) · [Closer view](landscape.mp4) |
| Midnight lighting | [Night view](night.mp4) |

[Close view at quarter speed](close-quarter-speed.mp4)

## Clearance and return

The fixture used the furnished room’s world bounds and checked every deformed character skin vertex on all three gesture variants at 90 Hz (603 sampled frames each). It used individual bounds for the shelf and books, planter and foliage, television and wall sections, a ceiling plane, and conservative combined bounds for the pendant and larger furniture. The nearest point overall was the planted shelf contact, with 0.41 mm observed overlap at the sole during takeoff. The nearest other sampled solid was the wall and crown trim at 119 mm. [Bounds and per-variant results](clearance.json)

| Solid | Minimum across the three variants |
|---|---:|
| Ceiling | 374 mm |
| Shelf and books | −0.41 mm at intentional shelf contact |
| Planter and foliage | 141 mm |
| TV | 307 mm |
| Pendant | 1,678 mm |
| Larger furniture | 744 mm |
| Shelf wall and crown trim | 119 mm |
| Other room walls | 1,803 mm |

Ten consecutive keyboard activations finished in 6.70–6.73 s. Each restored the same root position and orientation as the initial perch, reset the original joint pose and hid the web. The camera matched its original state on all ten runs; a separate run verified that manual orbit remains available. A duplicate Enter during playback kept the original run active. Escape canceled during a swing, and leaving for the hallway and re-entering restored the idle collectible. Reduced-motion mode stayed on the shelf, without any depth travel or web. The mouse cursor changes over the figure without naming it. Mouse clicks and portrait and landscape taps targeted the actual mesh hit area. [Repeat and cleanup trace](repeats.json)

## Rendering cost

Chromium on the host used desktop or Pixel 7 emulation with DPR 1. Frame timestamps include the entire animation while recording. They describe this host and recorder workload.

| View | Median frame time | p95 frame time |
|---|---:|---:|
| Same-camera local baseline | 16.7 ms | 16.8 ms |
| Desktop overview | 16.7 ms | 16.7 ms |
| Close view | 16.7 ms | 16.7 ms |
| Alternative orbit | 16.7 ms | 16.8 ms |
| Portrait | 16.7 ms | 16.7 ms |
| Landscape | 16.7 ms | 16.7 ms |
| Midnight | 16.7 ms | 16.8 ms |

With shadow updates paused for a same-frame comparison, the collectible accounted for seven draws at rest. The visible silk added one draw and six triangles, with zero new textures. The close camera read 369 geometries and 170 textures before the first activation, and 370 geometries and 170 textures after ten runs. The one additional geometry is the ribbon’s first upload. The post-return draw count matched idle at 224. Browser-reported JS heap was 101.2 MiB before the first run and 67.1 MiB after the tenth; collection timing varies, so this is a snapshot rather than a leak test. The mesh remains allocated for reuse and is disposed with the room. Production renderer counters are unavailable because the diagnostic panel is development-only. [Frame samples](frame-times.json) · [Same-frame render counts](render-cost.json)

## Regression checks and remaining limits

The portrait media check tapped all five VHS tapes while music was docked and verified a player at least 200 × 200 CSS px, playback through both rotations and Step back after rotation. The music integration check followed the same simulated YouTube player through a swing and its return, and through visits to the notebook, gallery and monitor. The cat checks covered directed walking, turning, jumping, lying, sleeping and waking, plus petting and its day/night portrait camera. The notebook and gallery checks covered portrait reading, landscape/desktop layout, early cancellation, nested navigation and simulated WebGL recovery. The cabinet opened, the envelope unfolded and folded, and Step back restored its camera. Rapier stayed off in the ordinary room, and the separate local lab reached WASM Ready.

At whole-room framing the figure remains a small silhouette. The web and main movement are visible in emulation, while the finger and head gestures need a closer orbit. On pale walls at shallow angles the fine edge is less distinct than at midnight or from closer range. Clearance is a sampled skin and bounding-volume check. It does not certify continuous triangle collision or every future room layout. Physical phones, GPU timing at native phone DPR, calibrated audio listening and live third-party playback during the sequence were outside these captures. The recorded production comparison used the public page before this change.
