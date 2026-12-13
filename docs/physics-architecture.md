# Physics in Amir’s Room

## Decision

Use one Rapier world per mounted 3D scene, owned by a TypeScript subsystem. The development lab uses the installed `@dimforge/rapier3d-compat` package directly. The room still uses its existing movement and interaction code. Production builds omit the lab, debugger and Rapier. Neither the 2D entry points nor Supabase need changes.

| Integration | Assessment |
| --- | --- |
| Direct `@dimforge/rapier3d-compat` | Explicit WASM initialization, one locally bundled dependency, full Rapier API and no separate WASM asset for Vite to resolve. Its base64-in-JS distribution makes the first import substantial. Good fit for the isolated lab. |
| Direct `@dimforge/rapier3d` | Same simulation API with a separate WASM asset. Consider for production after testing Vite’s WebAssembly loading, relative asset URLs, `application/wasm` delivery and cache behavior on a Pages staging path. Benchmark compressed transfer and time to the first simulated step before choosing. |
| Three.js `RapierPhysics` addon | Convenient for binding simple geometries and Three meshes. The installed Three r187 addon exposes `world` and `RAPIER`, imports a version from a CDN, runs its own interval and writes mesh transforms. A direct integration gives the room control over time stepping, proxy authoring, lifecycle and interpolation in its existing render loop. |

Sources for the packaging and API comparison are the [Rapier JavaScript setup guide](https://www.rapier.rs/docs/user_guides/javascript/getting_started_js/), [Three.js addon documentation](https://threejs.org/docs/pages/RapierPhysics) and the [Three.js r187 addon source](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/physics/RapierPhysics.js).

## Existing scene and physics approximations

| Area | How it works today | Responsibility in a future integration |
| --- | --- | --- |
| Three.js room and camera | [Room3DStage](../src/components/Room3DStage.tsx) owns rendering, camera transitions and orbit constraints. It uses Three.js rays for pointer picking and spatial TV/monitor occlusion. Floor and furniture are assembled as visual meshes. | Keep camera choreography and visual picking in Three.js. Add simple, deliberately authored collision proxies where gameplay queries need them. |
| Zuckerwatte | [Surface detection](../src/lib/zuckerwatteSurfaces.ts) raycasts against tagged visual meshes. The [navigation graph](../src/lib/liliNavGraph.ts) defines walk and jump routes and samples jump arcs. The [behavior agent](../src/lib/liliBehaviorAgent.ts) advances movement and landing using surface heights and authored timing. The [rig](../src/lib/liliGlbCat3d.ts) handles skeletal animation and paw targets. | Keep behavior, graph and animation. Supply filtered support and clearance results, then resolve candidate root motion with a kinematic collider. Feed resolved poses, grounding and contact timing back to animation and IK. |
| Spider-Man | The current workspace [swing implementation](../src/features/spidey/swing.ts) uses authored anchors, a pendulum-like trajectory and eased handoffs. | Compare the existing arc with a constrained prototype using a fixed anchor, spherical pivot for a rigid tether or a rope constraint for a maximum web length. Animation and release decisions stay in gameplay. |
| Cabinet | [Cabinet rendering](../src/features/gifts/cabinet.ts) applies authored hinge angles with camera-driven progress and authored clearance. | Keep the cinematic opening initially. Test a limited, motor-driven hinge if physical obstruction or interaction becomes a feature. |
| Gifts | [Placement](../src/features/gifts/placement.ts) uses predefined locations and transforms. Published content remains in the existing content system. | Introduce one opt-in movable item with a collider and a clear reset policy. Keep approved room placement stable across visitors and sessions. |
| Camera collision | Orbit bounds and predefined camera paths constrain movement. Visual occlusion checks serve screen placement and input. | Test a sphere sweep using a separate camera-blocker mask for free exploration. Leave the existing TV, cabinet and other authored framing paths responsible for their own transitions. |

## Subsystem and ownership

- The stage owns creation, pause and disposal. A world manages Rapier bodies, colliders, controllers, joints, events and queries under stable string IDs. Collider recipes should use room-space meters, explicit offsets and simple boxes, spheres, capsules or cylinders. Several shapes can describe an irregular piece of furniture.
- Fixed proxies and their visuals are registered from the same authored transform. Rapier is authoritative for dynamic poses. For position-based kinematics, gameplay submits a target on each physics tick and the resolved simulation pose is authoritative for the scene. The lab binds mesh roots in world coordinates with identity parents. Convert world pose to parent-local space in a future adapter before binding arbitrary nested room objects.
- Run at 60 Hz with a four-step catch-up cap. Consume character movement commands inside the fixed tick, then interpolate previous and current translations and quaternions for Three.js rendering. Interaction rays can still use the rendered geometry. Physics queries use simulation poses.
- Use explicit membership and filter masks for world, furniture, props, characters, sensors, interactables and camera blockers. The capsule controller excludes sensors from solid movement queries. A fixed sensor can still receive kinematic overlap events by enabling that pair in Rapier. Enable CCD only for fast bodies that could cross thin surfaces in one step. Use friction and restitution on collider recipes.
- A jump decision belongs to behavior, the desired root path belongs to gameplay, Rapier resolves collisions and support, and the rig applies skeletal animation and IK. For a character rollout, verify takeoff, landing and planted paws as a single sequence. The lab uses a simplified capsule and a downward test for support. [Rapier character controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/), [scene queries](https://www.rapier.rs/docs/user_guides/javascript/scene_queries/) and [colliders](https://www.rapier.rs/docs/user_guides/javascript/colliders/).

## Run the proof of concept

Start Vite with `npm run dev` and open `/#/physics-lab` on its local address. Drag in the scene to orbit. Use WASD, arrows or the directional pad to move the capsule. Walk through the golden pad to see overlap start and stop events. The debugger shows live surface and obstacle raycasts, door angle, body details, collision masks, frame rate, simulation step time and browser JS heap where available. Colliders and raycasts can be toggled. Pause and single-step use the same fixed-tick movement logic.

- Drop or toss the terracotta ball to see gravity, impacts and rolling.
- Nudge the keepsake box to move it. Reset Shelf Box puts it back on the shelf.
- Open or close the hinged door. The simulated pivot is limited to 0–105°.
- Walk into the desk or chair to see the capsule stop and read the reported surfaces while crossing the rug.

Run `node --test tests/physics-world.test.mjs` on Node 24 and `npm run build` from the repository root. The tests cover the fixed clock at three render rates, interpolation and single-step, gravity and resting contact, selective CCD, query filtering, character support and sensor entry and exit, and both joint types.

Three initial lab issues were corrected. Character input ran once per rendered frame, so it now runs per simulation tick. The hinge had authored limit values that were never applied to the live joint, and the opening impulse put the door on the wall side. The live joint now receives the limits and the door opens into the room. A fixed sensor and kinematic capsule lacked an enabled pair type, so the sensor now explicitly enables that pair. The lab is compiled out of production.

## Migration plan

1. **Validate the lab on physical phones.** Profile cold starts on a representative iPhone and Android device, memory during repeated lab mounts, and frame-time tails after thermal warm-up. Measure the separate WASM packaging option on a static staging path. Use those results to set a startup budget before adding Rapier to the public room.
2. **Author fixed proxies in the 3D scene behind a development flag.** Start with floor, walls and the main walking surfaces. Compare shadow queries with current foot support and landing checks before making them authoritative. Keep decor fixed or collider-free.
3. **Pilot one controlled movement path.** Connect Zuckerwatte’s floor locomotion to kinematic translation. Expand to step-ups, furniture and swept jump paths only after verifying transitions and repeated landings. Test free-camera collision separately so screen approaches retain their exact framing.
4. **Pilot physical objects individually.** Add one movable gift with a safe spawn, sleep and reset behavior. Evaluate constrained cabinet motion and Spider-Man’s web swing separately. Give swings and doors explicit ownership handoffs between scripted targets and simulation.
5. **Validate the integrated budget before shipping.** Re-run the production route benchmarks and test idle, active and worst-case interaction scenarios on physical mobile hardware. Set a cap on active rigid bodies and opt in to CCD selectively. Keep an existing-room fallback for physics initialization failures. Leave Supabase ownership of curated data and GitHub Pages static deployment in place.

## Measured results

Desktop Chrome 158 on an Apple M5, 1366 × 900 viewport. Each figure is the median of three fresh browser contexts. Local static hosting used the GitHub Pages-style `/amirs-room/` path for both room builds. The baseline was the same workspace before this pass, with the pre-existing lab exposed as a lazy route. The revised production build excludes the lab entirely. The idle frame window was about 2.2 seconds after warm-up. These are local timings, with no WAN throttling.

| Production room | Before | After |
| --- | ---: | ---: |
| Navigation to visible entry control | 663 ms | 660 ms |
| Entry click to ready 3D canvas, including authored door animation | 1,921 ms | 1,914 ms |
| Idle frame rate | 60 fps | 60 fps |
| Idle frame time, p95 | 16.8 ms | 16.7 ms |
| JS heap after GC | 14.62 MiB | 14.58 MiB |
| Observed WebAssembly linear memory | 0 MiB | 0 MiB |

Neither normal room route fetched Rapier. The build change removed the 4.34 MB uncompressed Rapier chunk and its lab JS and CSS from the deployable output. The small room timing differences are within observed run-to-run variation.

| Development lab | Measured result |
| --- | ---: |
| Cold local navigation to ready state | 1,513 ms |
| Import and WASM initialization within that load | 54.5 ms |
| Simulation cost per 60 Hz step, including character movement | 0.345 ms |
| Frame rate and p95 frame time, simulation paused | 60 fps / 16.8 ms |
| Frame rate and p95 frame time, simulation running | 60 fps / 16.8 ms |
| JS heap after GC, simulation running | 17.32 MiB |
| Observed Rapier WASM linear memory | 1.25 MiB |

Lab performance used 14 bodies and colliders, with collider and ray overlays off and the scene settled. The paused run retained the loaded world. The heap and WASM figures are separate measurements and exclude total process and GPU memory. The frame-rate comparison is limited by the browser’s 60 Hz frame cadence and the small scene.

The production build and all five engine tests passed. Desktop browser verification covered the ball, keepsake, hinge, character movement, sensor entry and exit, group filtering, debugger toggles, pause and single-step. The post-change static build also returned to the ordinary room when visited at the lab hash. Browser mobile emulation covers layout and input routing. Physical iPhone and Android performance and stability remain unverified, so the results support an isolated prototype.

## Zuckerwatte floor-walking pilot

Open `/?catPhysics=1` on the Vite development server and enter the room. The existing behavior agent and gait still own navigation and animation. During floor-to-floor steps, the adapter casts a simplified body volume against the selected furniture proxies and raycasts the slab and rug for support. The accepted distance advances the gait. A blocked graph segment cannot complete or trigger a queued jump. The agent turns back toward the last waypoint. This pilot uses static queries and therefore does not need a continuously stepped room physics world.

The existing development console hook supports tests via `__liliDebug.floorPhysics()` and `__liliDebug.probeFloorWalk(roomX, roomZ)`. Place the cat at a floor node before running a deliberate collision probe. The pilot has approximate furniture proxies and leaves elevation changes involving jumps, furniture-top walking and path planning on the existing implementation.
