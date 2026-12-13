# Zuckerwatte · Q05–Q07 local verification

## Movement and visitor interaction

The locomotion agent brakes before the endpoint and uses a short, staged rise when leaving a seated or sleeping posture. Sitting transfers weight back while the forepaws take support. Lying stages the elbow and chest descent. On a jump, the front paws begin absorbing impact before the hind paws settle, and the final recovery starts at the same pelvis height as that contact phase. These changes use the existing surface queries, contact IK, Walk clip and animation state machine.

Sleeping can end with a peek and a return to sleep, a look around, a compatible reposition, a yawn, an in-place stretch or a rise and departure. The choice considers energy, time phase, the previous wake exit and available support. A compact surface excludes the full stretch. Pet, Feed and Play leave a sleeping cat in her existing posture and can cause a small eyelid or ear response. Standing and sitting interactions use the existing bowl, yarn and petting system.

- [Walk, turn and stop](walk-turn-stop.mp4) · [Walk, sit and lie down](walk-to-rest.mp4) · [Jump and settle on the bed](jump-bed.mp4)
- [Rise from sleep and walk](wake-rise.mp4) · [Directed yawn and stretch variants](wake-yawn-and-stretch.mp4) · [Pet response while seated and sleeping](contact-rest.mp4)

These directed browser takes use 60 Hz simulation and capture 12 frames per simulated second. The walk-to-rest take requests lying after arrival and shows the sit-to-lie link in the same take. The yawn and stretch take commands the two variants explicitly. [Per-frame root and state samples](directed-motion.json)

## Daily routine

The agent reads the displayed Frankfurt phase. Voluntary sleep, grooming, looking outside, relocation and exploration use phase weights. Naps draw from phase-dependent ranges, and the current support planner still decides which poses fit. Early-day floor play has an energy threshold and a cooldown. Immediate backtracking toward the previous arrival point is down-weighted through candidate filtering. Routes through the same waypoint can still recur.

The uninterrupted ordinary-room run covered **901.4 real-time seconds** in twilight with 747 samples and no hidden-page samples. Estimated time included 256.6 seconds lying, 170.6 seconds in the sleeping activity, 126.9 seconds sitting, 119.8 seconds window watching, 103.8 seconds moving to rest, 55.3 seconds exploring and 32.0 seconds grooming. The final observed sleep lasted at least 167.3 seconds and was still in progress at the end. No wake exit occurred during this run. The later revision follow-up had 724.1 seconds with samples and a 593.2-second capture gap, which is excluded. The main run began before the final toy branch and camera polish. The toy branch is limited to morning and afternoon.

| Accelerated phase | Sleeping activity | Window watching | Exploring |
|---|---:|---:|---:|
| Morning | 838 s | 981 s | 353 s |
| Afternoon | 1,448 s | 649 s | 283 s |
| Twilight | 3,526 s | 206 s | 73 s |
| Midnight | 3,400 s | 128 s | 63 s |

Each phase has four seeded 20-minute simulations at fixed 60 Hz logic, sampled once per simulated second. All six wake exits appeared across the runs. Repeated legs and full or censored nap durations are listed per run. No sampled sleep choice broke the surface pose policy. The samples do not certify skin clearance throughout a transition. The seeded afternoon runs did not happen to select the toy branch.

- [Real-time room recording](autonomy-real-time.mp4) · [Real-time trace](real-time-observation.jsonl) · [Later revision trace](final-build-observation.jsonl)
- [Accelerated samples, compressed JSON](accelerated-samples.json.gz) · [Verification summary](verification-summary.json)

## Portrait camera and regression checks

The camera chooses a heading using the cat's head and back and furniture sight-line probes. It uses stance-dependent subject height and a portrait-safe composition, holds at the current location while the cat travels, and reframes when she settles at a different location. A small visit-only light helps at night. The compact dock leaves the subject clear and keeps Step back in the shared top-left position. The portrait checks opened the cat visit in daylight and at midnight, tapped Pet, returned through Step back and verified that the original camera was restored. A separate Pixel 7 emulation run sent direct touch strokes through the actual canvas. It logged nonzero social responses while seated and asleep, and the visit remained open after the gestures. [Direct touch samples](direct-touch.json)

- [Continuous day and night mobile interaction](portrait-day-night.mp4) · [Day screenshot](portrait-day.jpg) · [Night screenshot](portrait-night.jpg) · [Projected subject and UI measurements](portrait.json)
- [Q01/Q02 mobile retest](portrait-tv-regression.txt). All five tapes were tapped at 390 px, the trailer stayed above the 200 px minimum, and rotation and Step back passed with a simulated player.

The main twilight run reported 16.7 ms median and 18.2 ms p95 frame time, 482 median draw calls, 113,226 median triangles and 60.1 MiB median JS heap. The later revision follow-up also reported 16.7 ms median but 33.1 ms p95. The Pixel 7 emulation focused snapshots reported 19.4 ms by day and 16.7 ms at night with 49 draw calls each. These were diagnostic samples under different loads and viewpoints. A controlled pre-change comparison and physical-device performance remain unverified. Type checking, the local production build and 11 repository tests passed.

## Remaining work

Q05 and Q06 remain open. The directed takes verify the state and root trajectories, while frame-level skin contact, tail follow-through and subjective landing weight still need sign-off. The largest sampled jump-root step was about 280 mm over 83 ms during the jump, versus about 24 mm on the directed walks. This check by itself cannot distinguish a real airborne movement from a visual discontinuity. Some approaches to the windowsill still repeat. Q07 is verified locally for the tested bed framing and touch viewport. Other furniture angles, physical phones, and the full range of reduced-motion and lighting combinations remain unverified. Q03 and Q04 stay open for furniture contact, eyelid seams and independent muzzle motion.
