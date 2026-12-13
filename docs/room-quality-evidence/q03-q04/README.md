# Zuckerwatte · Q03 and Q04

This local pass improves five resting poses and adds a continuous stand-to-curl-to-side sequence. Both issues remain open. The released site was outside this pass.

- [Five-pose before-and-after sheet](resting-poses.jpg)
- [Bed, blanket, armchair, footstool and floor review](furniture-review.jpg)
- [Normal-speed transition](sleep-transition.mp4) · [Same capture at quarter speed](sleep-transition-quarter.mp4)
- [Original flat measurements](../pose-heights.json) · [Updated flat measurements](flat-after.json)
- [Furniture before](furniture-before.json) · [Furniture after and transition samples](furniture-after.json)

## Asset and animation

The original 36-joint calico asset has one authored Walk clip. It has separate eyeball, rim and lid geometry. Previously, the lid geometry stayed static while the eye bone scaled down vertically. The resting variant uses mesh shapes to move the lid around its attached outer edge toward a curved seam, turn the eye rim into a crease, withdraw the iris and pupil behind the lid, and compress either cheek under load. It changes existing blended skin weights around the shoulder, elbow, neck and haunch while preserving the joint hierarchy, bind pose, coat UVs and Walk. The two assets can coexist because the room loads the variant only. Regenerate it locally with `python3 scripts/author-zuckerwatte-rest.py`. [Original GLB](../../../public/models/lili-cat.glb) · [Resting variant](../../../public/models/lili-cat-rest.glb) · [Asset recipe](../../../scripts/author-zuckerwatte-rest.py)

The old contact targets specified the foot joint. Once a foot or hock rotated, the sole or lower leg could sit below that joint. Rolling the whole rig also swept the cheek through the resting plane. The new pose targets were fitted against the skinned mesh around those points. Curled gathers the legs and bends the body inward. Side transfers load to the flank and cheek. The loaf drops the chest and tucks its forepaws. Chin-down reaches forward with the chest lowered. Extended keeps a longer profile with the limbs reaching away from the torso. No per-pose global lift was added. [Rest targets](../../../src/lib/zuckerwatteSleep.ts)

The 3.5-second entry stages the haunches, individual foreleg folds, chest, head and tail. The standing entry starts its foot targets at the stance locations and gives folding feet short clearance arcs. In the curled-to-side transfer, the lower elbow leads the turn. The two transferring paws clear the plane as the hip rolls, the neck relaxes later, and the tail tip follows the base. This is a timed pose layer in the existing state machine with the existing IK and idle breathing. The GLB still contains Walk as its only native clip. The video holds long enough to show breathing between the two transitions. [State machine](../../../src/lib/liliAnimationStateMachine.ts)

The pose references were real-cat photographs and descriptions. The loaf uses tucked forepaws and a compact trunk, the curl brings the head toward the body, and side and extended sleep distribute weight along the flank with more open limbs. [Cats Protection](https://www.cats.org.uk/cats-blog/what-do-cat-sleeping-positions-mean) · [Petplan sleeping position references](https://www.petplan.co.uk/cat-insurance/cat-care-and-advice/cat-sleeping-positions.html)

## Contact measurements

Lowest deformed coat vertex relative to flat support in millimeters, rounded to the nearest millimeter. Negative values are intersections. Positive values are clearance. The final reference run sampled 6,889 vertices per pose after 3.9 simulated seconds. The standing control stayed at 0 mm.

| Pose | Before | After |
|---|---:|---:|
| Curled | −3 | +1 |
| Side | −24, head | −1, hip |
| Loaf | −19 | +1 |
| Chin down | −6 | 0 |
| Extended | −20 | +1 |

The furnished checks sampled the same coat mesh against the room's existing height query at the five listed navigation anchors, after about four seconds of pose time. Transition samples are spaced at 50 ms. Skin over undefined support is counted separately and excluded from the extrema. The room height query is a cached approximation of the furniture meshes. Thin clearance and small differences between repeated runs can vary with pose timing and ambient motion. A minimum near zero establishes a point of contact, not a loaded contact area. The measurement does not model cushion compression, self-collision, the eyelid mesh or whiskers.


| Surface | Settled side before → after | Side head after | Lowest lowering frame | Lowest rollover frame |
|---|---:|---:|---:|---:|
| Linen bed | −22 → −4 mm | +29 mm | −18 mm | −5 mm |
| Wool blanket | −46 → −41 mm | −16 mm | −20 mm | −35 mm |
| Armchair | −35 → −20 mm | −12 mm | −23 mm | −20 mm |
| Footstool | −90 → −50 mm | −50 mm | −20 mm | −51 mm |
| Floor | −23 → −1 mm | +2 mm | −27 mm | −19 mm |

## Remaining limitations

- Side rest still clips the footstool. The chair and the blanket can also intersect the side silhouette. The linen-bed side pose clears the head, but the cheek can float above the mattress. The same fixed resting shapes cannot follow every cushion contour.
- An elbow or paw can still clip during lowering or the roll. On the footstool, chin-down and extended can also clip more than the baseline, and some poses overhang the sampled top.
- The model still has a broad stylized head, short forelimbs and small paws. Weight blending supports the folds, but there is no independent scapula slide or support-aware muzzle/neck solve. The eyelid rim and crease remain visible as separate pieces in some close angles.
- The positional morphs add one small asset payload and reuse the existing skinned draw calls. Runtime contact still uses the existing paw solver. The variant is about 16 KiB larger than the original. The Pixel 7 Chrome emulation loaded it and kept experimental Rapier inactive. Physical-device thermal and frame-time performance were not measured.

The local browser also exercised a normal walk to the floor, a jump onto the bed, direct petting, and a behavior-agent route that entered sleep. Type checking, the local production build and all seven repository tests passed.
