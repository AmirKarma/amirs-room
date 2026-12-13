# Zuckerwatte · surface-aware rest

This pass builds on the flat-pose and rig work. **Q03 and Q04 are still open.** Asset files and visual evidence from both earlier passes are recoverable. [Previous pass](../q03-q04/README.md)

- [Furniture comparison](furniture-comparison.jpg) · [Eyelid and cheek close-ups](face-closeups.jpg)
- [Plan probes](fit-probes.json) · [Supported-pose summary](supported-pose-summary.json) · [Settled and transition skin samples](contact-samples.json) · [Breathing samples](breathing-samples.json)
- [Directed sleep sequence](sleep-transition.mp4) · [Same take at quarter speed](sleep-transition-quarter.mp4)

- [Continuous autonomous review at 8× speed](autonomous-rest.mp4) · [Autonomy trace](autonomy-trace.json)

## Compatibility at the tested rest anchors

A checkmark means the planner found enough geometry support to attempt the pose. It is not a contact-quality sign-off. The quoted areas are the supported portion of the sampled pose footprint, not the total furniture surface area.

| Surface | Curled | Loaf | Chin down | Side | Extended | Approx. footprint support |
|---|---|---|---|---|---|---|
| Floor | ✓ | ✓ | ✓ | ✓ | ✓ | 0.055–0.125 m² |
| Linen mattress | ✓ | ✓ | ✓ | ✓ | ✓ | 0.055–0.125 m² |
| Wool blanket | ✓ | ✓ | ✓ | — | ✓ | 0.055–0.125 m² |
| Armchair cushion | ✓ | ✓ | — | — | — | 0.055–0.068 m² |
| Footstool | ✓ | ✓ | — | — | — | 0.055–0.068 m² |
| Windowsill | — | — | — | — | — | Watching only |

The planner tests several headings around the navigation graph's resting yaw. It estimates the local tangent and elevation change from the cached room mesh heights, checks edge coverage, and rejects missing load points and pronounced height discontinuities. The blanket applies a conservative pose policy at its existing navigation anchor. This is a top-surface fit check. It cannot certify three-dimensional obstacle clearance. A cat with no usable fit can choose another existing rest node. The windowsill falls back to watching. Heading changes happen while standing, using the existing pivot layer, before settling. Sleep rollovers require a compatible second pose at the current heading.

The resting rig retains individual paw IK. The upper foreleg joints slide independently within a small authored dorsal range before the paw solve. The neck uses a sampled shell of the deformed cheek and chin to swing toward local support, with a bounded angular correction and no vertical root correction. The cheek morph follows the estimated contact load. Eyelid normal deltas supplement the existing positional morph and use the same material and mesh. The previous resting GLB remains separate. Regenerate the new asset from the original with `python3 scripts/author-zuckerwatte-rest.py --surface-rest`. The updated file adds about 2.5 KiB relative to the prior resting variant.

## What the measurements show

Skin samples use the 6,889-vertex coat and the room's existing height query. Per-bone proxy minima report the closest skin dominated by each joint. Negative values are intersections. Vertices outside queried support are counted separately. Positive load-site minima are clearance, not proof of load transfer. The reference transition samples are 50 ms apart. They deliberately force the same test sequence even at anchors where the runtime blocks it.

| Surface | Side head before → after | Lowest side skin after | Worst lowering frame | Worst rollover frame |
|---|---:|---:|---:|---:|
| Linen mattress | +29 → +6 mm | −4 mm | −18 mm | −7 mm |
| Wool blanket | −16 → −1 mm | −35 mm | −17 mm | −42 mm |
| Armchair cushion | −12 → +2 mm | −14 mm | −22 mm | −21 mm |
| Footstool | −50 → −26 mm | −33 mm | −16 mm | −33 mm |
| Floor | +2 → +3 mm | +1 mm | −27 mm | −19 mm |
| Windowsill | No previous sample → +23 mm | −6 mm | −18 mm | −7 mm |

The footstool does not select side sleep. Its forced side result still fails. On the linen, the remaining side overlap is around the hip, and the cheek is still above the target. During lowering, the worst floor frame occurs at 17 ms at the right hind paw. The blanket's forced rollover hits the tail end at 3.367 s. These errors are not intentional cushion compression. There is no physical soft-body model, dedicated pelvic or ribcage contact solver, or independent lip rig. The eyelid boundary is still visible under some close lighting. The 2–3 mm target has not been achieved across the supported set or the full transitions.

During a six-second settled observation, sampled once per second at each compatible pose and heading, the largest change in the lowest skin point was 5 mm at floor_center in loaf (-1 to 4 mm). These samples include existing ambient motion as well as breathing.


## Playback and regression checks

The directed bed sequence is a fixed-step render at 12 captured frames per simulated second. The quarter-speed version uses the same frames. The continuous autonomous review uses one sample per simulated second, presented at 8× speed. A reproducible fixture started the normal behavior agent with low energy and seed 2 and issued no subsequent route or pose commands. In the 439-second trace, it chose chin-down on the wool blanket and later loaf on the footstool. A separate live browser observation captured a blanket loaf without setting the agent's initial energy.

Desktop browser checks exercised walking, approach and bed landing, direct petting, and a behavior-agent rest route to the mattress. Existing camera following and the room index worked during review. Pixel 7 Chrome emulation loaded the new GLB with Rapier inactive. The 390 px portrait regression tapped all five VHS tapes, exercised simulated trailer playback through rotation, and returned to the room with Step back. Type checking, the local production build and nine repository tests passed. Physical-device performance remains unverified.
