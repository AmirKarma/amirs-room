import { useEffect, useRef, useState, type PointerEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PhysicsWorld } from './PhysicsWorld';
import { PhysicsDebugOverlay } from './PhysicsDebugOverlay';
import {
  COLLISION_LAYER_NAMES,
  CollisionLayer,
  formatLayerMask,
  type BodyInspection,
  type CollisionEvent,
  type PhysicsStats,
} from './types';
import './physicsSandbox.css';

interface SandboxActions {
  dropBall: () => void;
  tossBall: () => void;
  nudgeShelfBox: () => void;
  resetShelfBox: () => void;
  swingDoor: (dir: 1 | -1) => void;
  togglePause: () => void;
  stepOnce: () => void;
  setShowColliders: (v: boolean) => void;
  setShowRays: (v: boolean) => void;
  setMoveInput: (dx: number, dz: number) => void;
  resetAll: () => void;
}

export default function PhysicsSandbox() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const actionsRef = useRef<SandboxActions | null>(null);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showColliders, setShowColliders] = useState(true);
  const [showRays, setShowRays] = useState(true);
  const [groupFilter, setGroupFilter] = useState<number>(CollisionLayer.ALL);
  const [selectedBodyId, setSelectedBodyId] = useState<string>('dynamic_ball');

  const [stats, setStats] = useState<PhysicsStats | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [heapMB, setHeapMB] = useState<number | null>(null);
  const [bodies, setBodies] = useState<BodyInspection[]>([]);
  const [charStatus, setCharStatus] = useState({
    surface: 'floor',
    grounded: true,
    inSensor: false,
    obstacleAhead: 'none',
  });
  const [events, setEvents] = useState<string[]>([]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let physics: PhysicsWorld | null = null;
    let debugOverlay: PhysicsDebugOverlay | null = null;

    // --- Three.js Scene Setup (matching Amir's Room warm Altbau palette) ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#221E1A');

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.08,
      40
    );
    camera.position.set(3.4, 3.1, 4.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (error) {
      console.error('Physics Lab renderer initialization failed', error);
      const failureFrame = requestAnimationFrame(() => setFailed(true));
      return () => cancelAnimationFrame(failureFrame);
    }
    const compact = window.matchMedia('(max-width: 900px)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.25 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Physics test scene');

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.72, 0);
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 1.6;
    controls.maxDistance = 11;

    // Warm Altbau lighting
    scene.add(new THREE.HemisphereLight('#F7E8D0', '#3C322A', 0.85));
    const keyLight = new THREE.DirectionalLight('#FFE4BA', 1.45);
    keyLight.position.set(3.2, 5.2, 2.8);
    keyLight.castShadow = true;
    const shadowSize = compact ? 512 : 1024;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    scene.add(keyLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T) => { geometries.push(g); return g; };
    const trackMat = <T extends THREE.Material>(m: T) => { materials.push(m); return m; };

    const addBoxMesh = (w: number, h: number, d: number, color: string, rough = 0.75) => {
      const m = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, h, d)),
        trackMat(new THREE.MeshStandardMaterial({ color, roughness: rough }))
      );
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };

    // Visual meshes for the 5 PoC scenarios
    const floorMesh = addBoxMesh(5.6, 0.08, 5.2, '#7D5B3E', 0.82);
    floorMesh.castShadow = false;
    const wallBackMesh = addBoxMesh(5.6, 2.4, 0.12, '#DFD2BD', 0.92);
    const wallLeftMesh = addBoxMesh(0.12, 2.4, 5.2, '#D7C8B0', 0.92);
    const rugMesh = addBoxMesh(2.2, 0.025, 1.6, '#7E3C30', 0.96);
    rugMesh.castShadow = false;

    // 1. Furniture: Writing Desk + Wall Shelf + Lounge Chair Proxy
    const deskTopMesh = addBoxMesh(1.38, 0.06, 0.68, '#BC8D5D', 0.58);
    const deskBaseMesh = addBoxMesh(1.24, 0.72, 0.56, '#966C43', 0.68);
    const shelfMesh = addBoxMesh(0.84, 0.04, 0.24, '#A87C50', 0.65);
    const chairMesh = addBoxMesh(0.76, 0.62, 0.76, '#2F463B', 0.85);

    // 2. Dynamic Ball (terracotta)
    const ballMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.075, 24, 18)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#C86145', roughness: 0.42 }))
    );
    ballMesh.castShadow = true;
    ballMesh.receiveShadow = true;
    scene.add(ballMesh);

    // 3. Movable Shelf Keepsake Box
    const shelfBoxMesh = addBoxMesh(0.18, 0.12, 0.14, '#D9B67C', 0.62);

    // 4. Hinged Altbau Door + Frame Jamb
    const jambMesh = addBoxMesh(0.08, 2.08, 0.1, '#BFA98B', 0.78);
    const doorMesh = addBoxMesh(0.84, 2.02, 0.05, '#EFE6D5', 0.72);
    const doorHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.024, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#CFA158', roughness: 0.3, metalness: 0.75 }))
    );
    doorHandle.position.set(0.32, -0.05, 0.04);
    doorMesh.add(doorHandle);

    // 5. Capsule Character + Sensor Pad
    const charMesh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.18, 0.52, 8, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#5E8068', roughness: 0.55 }))
    );
    charMesh.castShadow = true;
    charMesh.receiveShadow = true;
    scene.add(charMesh);

    const sensorMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#E8B866', transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    const sensorMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.9, 0.9)), sensorMat);
    sensorMesh.rotation.x = -Math.PI / 2;
    sensorMesh.position.set(1.25, 0.015, 1.15);
    scene.add(sensorMesh);

    const keys = { w: false, a: false, s: false, d: false };
    const padInput = { x: 0, z: 0 };
    let sensorInside = false;

    const movementKeys: Partial<Record<string, keyof typeof keys>> = {
      w: 'w', arrowup: 'w', a: 'a', arrowleft: 'a',
      s: 's', arrowdown: 's', d: 'd', arrowright: 'd',
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const key = movementKeys[event.key.toLowerCase()];
      if (!key || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      keys[key] = true;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = movementKeys[event.key.toLowerCase()];
      if (key) keys[key] = false;
    };
    const clearInput = () => {
      keys.w = keys.a = keys.s = keys.d = false;
      padInput.x = padInput.z = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', clearInput);

    const pushLog = (msg: string) => {
      setEvents((prev) => [msg, ...prev].slice(0, 12));
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Initialize Rapier PhysicsWorld asynchronously
    void PhysicsWorld.create({ gravity: [0, -9.81, 0], fixedDt: 1 / 60, maxSubsteps: 4 }).then((pw) => {
      if (disposed) {
        pw.dispose();
        return;
      }
      physics = pw;
      debugOverlay = new PhysicsDebugOverlay();
      scene.add(debugOverlay.group);

      // --- 1. Static Room & Furniture Colliders ---
      pw.createBody({ id: 'room_floor', label: 'Room Floor', kind: 'fixed', position: [0, -0.04, 0], surfaceTag: 'hardwood-floor', mesh: floorMesh });
      pw.addCollider('room_floor', { shape: { kind: 'cuboid', hx: 2.8, hy: 0.04, hz: 2.6 }, friction: 0.8, restitution: 0.15, membership: CollisionLayer.WORLD });

      pw.createBody({ id: 'wall_back', label: 'Back Wall', kind: 'fixed', position: [0, 1.2, -2.54], surfaceTag: 'plaster-wall', mesh: wallBackMesh });
      pw.addCollider('wall_back', { shape: { kind: 'cuboid', hx: 2.8, hy: 1.2, hz: 0.06 }, friction: 0.6, membership: CollisionLayer.WORLD | CollisionLayer.CAMERA_BLOCKER });

      pw.createBody({ id: 'wall_left', label: 'Left Wall', kind: 'fixed', position: [-2.74, 1.2, 0], surfaceTag: 'plaster-wall', mesh: wallLeftMesh });
      pw.addCollider('wall_left', { shape: { kind: 'cuboid', hx: 0.06, hy: 1.2, hz: 2.6 }, friction: 0.6, membership: CollisionLayer.WORLD | CollisionLayer.CAMERA_BLOCKER });

      pw.createBody({ id: 'lounge_rug', label: 'Woven Rug', kind: 'fixed', position: [-0.2, 0.0125, 0.85], surfaceTag: 'woven-rug', mesh: rugMesh });
      pw.addCollider('lounge_rug', { shape: { kind: 'cuboid', hx: 1.1, hy: 0.0125, hz: 0.8 }, friction: 0.92, restitution: 0.08, membership: CollisionLayer.WORLD });

      pw.createBody({ id: 'writing_desk', label: 'Oak Writing Desk', kind: 'fixed', position: [0.35, 0.75, -1.85], surfaceTag: 'oak-desk', mesh: deskTopMesh });
      pw.addCollider('writing_desk', { shape: { kind: 'cuboid', hx: 0.69, hy: 0.03, hz: 0.34 }, friction: 0.72, restitution: 0.2, membership: CollisionLayer.FURNITURE });

      pw.createBody({ id: 'desk_base', label: 'Desk Underframe', kind: 'fixed', position: [0.35, 0.36, -1.85], surfaceTag: 'oak-desk', mesh: deskBaseMesh });
      pw.addCollider('desk_base', { shape: { kind: 'cuboid', hx: 0.62, hy: 0.36, hz: 0.28 }, friction: 0.7, membership: CollisionLayer.FURNITURE });

      pw.createBody({ id: 'wall_shelf', label: 'Wall Bookshelf', kind: 'fixed', position: [0.35, 1.38, -2.34], surfaceTag: 'oak-shelf', mesh: shelfMesh });
      pw.addCollider('wall_shelf', { shape: { kind: 'cuboid', hx: 0.42, hy: 0.02, hz: 0.12 }, friction: 0.85, restitution: 0.05, membership: CollisionLayer.FURNITURE });

      pw.createBody({ id: 'lounge_chair', label: 'Velvet Armchair Proxy', kind: 'fixed', position: [-1.45, 0.31, 0.65], surfaceTag: 'velvet-chair', mesh: chairMesh });
      pw.addCollider('lounge_chair', { shape: { kind: 'cuboid', hx: 0.38, hy: 0.31, hz: 0.38 }, friction: 0.8, membership: CollisionLayer.FURNITURE });

      // --- 2. Dynamic Ball with Gravity, Friction, Restitution & CCD ---
      pw.createBody({
        id: 'dynamic_ball',
        label: 'Terracotta Ball (CCD)',
        kind: 'dynamic',
        position: [0.15, 1.55, -1.78],
        linearDamping: 0.12,
        angularDamping: 0.18,
        ccdEnabled: true,
        surfaceTag: 'terracotta-ball',
        mesh: ballMesh,
      });
      pw.addCollider('dynamic_ball', {
        shape: { kind: 'ball', radius: 0.075 },
        friction: 0.65,
        restitution: 0.56,
        density: 1.4,
        membership: CollisionLayer.DYNAMIC_PROP,
        activeEvents: true,
      });

      // --- 3. Movable Object Resting Naturally on the Wall Shelf ---
      pw.createBody({
        id: 'shelf_box',
        label: 'Shelf Keepsake Box',
        kind: 'dynamic',
        position: [0.46, 1.462, -2.34],
        linearDamping: 0.25,
        angularDamping: 0.35,
        surfaceTag: 'keepsake-box',
        mesh: shelfBoxMesh,
      });
      pw.addCollider('shelf_box', {
        shape: { kind: 'cuboid', hx: 0.09, hy: 0.06, hz: 0.07 },
        friction: 0.84,
        restitution: 0.12,
        density: 1.2,
        membership: CollisionLayer.DYNAMIC_PROP,
        activeEvents: true,
      });

      // --- 4. Door with Constrained Revolute Hinge Joint [0°, 105°] ---
      pw.createBody({
        id: 'door_jamb',
        label: 'Door Hinge Jamb',
        kind: 'fixed',
        position: [-2.18, 1.04, -2.42],
        surfaceTag: 'door-jamb',
        mesh: jambMesh,
      });
      pw.addCollider('door_jamb', {
        shape: { kind: 'cuboid', hx: 0.04, hy: 1.04, hz: 0.05 },
        membership: CollisionLayer.WORLD,
      });

      pw.createBody({
        id: 'hinged_door',
        label: 'Hinged Altbau Door',
        kind: 'dynamic',
        position: [-1.72, 1.04, -2.42],
        angularDamping: 1.6,
        linearDamping: 0.2,
        surfaceTag: 'altbau-door',
        mesh: doorMesh,
      });
      pw.addCollider('hinged_door', {
        shape: { kind: 'cuboid', hx: 0.42, hy: 1.01, hz: 0.025 },
        friction: 0.4,
        restitution: 0.1,
        density: 0.9,
        membership: CollisionLayer.INTERACTABLE,
        filter: CollisionLayer.WORLD | CollisionLayer.CHARACTER | CollisionLayer.DYNAMIC_PROP | CollisionLayer.FURNITURE,
      });
      pw.createRevoluteJoint({
        id: 'door_hinge',
        bodyA: 'door_jamb',
        bodyB: 'hinged_door',
        anchorA: [0.04, 0, 0],
        anchorB: [-0.42, 0, 0],
        axis: [0, -1, 0],
        limitsRad: [0, (105 * Math.PI) / 180],
      });

      // --- 5. Character Collision + Surface Detection + Sensor Zone ---
      pw.createBody({
        id: 'character_capsule',
        label: 'Character Controller',
        kind: 'kinematicPosition',
        position: [-0.25, 0.48, 0.85],
        surfaceTag: 'character',
        mesh: charMesh,
      });
      pw.addCollider('character_capsule', {
        shape: { kind: 'capsule', halfHeight: 0.26, radius: 0.18 },
        membership: CollisionLayer.CHARACTER,
        activeEvents: true,
      });
      pw.createCharacterController('main_char', {
        offset: 0.015,
        autoStepHeight: 0.06,
        autoStepMinWidth: 0.12,
        snapToGroundDistance: 0.08,
      });

      pw.createBody({
        id: 'sensor_zone',
        label: 'Floor Sensor Zone',
        kind: 'fixed',
        position: [1.25, 0.25, 1.15],
        surfaceTag: 'welcome-sensor',
      });
      pw.addCollider('sensor_zone', {
        shape: { kind: 'cuboid', hx: 0.45, hy: 0.25, hz: 0.45 },
        isSensor: true,
        membership: CollisionLayer.SENSOR,
        filter: CollisionLayer.CHARACTER,
        activeEvents: true,
      });

      pw.onCollision((ev: CollisionEvent) => {
        if (ev.isSensor) {
          const involvesChar = ev.bodyA === 'character_capsule' || ev.bodyB === 'character_capsule';
          if (involvesChar) {
            sensorInside = ev.type === 'started';
            sensorMat.color.set(sensorInside ? '#52C48C' : '#E8B866');
            sensorMat.opacity = sensorInside ? 0.45 : 0.26;
          }
          pushLog(`[SENSOR ${ev.type.toUpperCase()}] ${ev.bodyA} ↔ ${ev.bodyB}`);
        } else if (ev.type === 'started' && (ev.bodyA === 'dynamic_ball' || ev.bodyB === 'dynamic_ball' || ev.bodyA === 'shelf_box' || ev.bodyB === 'shelf_box')) {
          pushLog(`[CONTACT] ${ev.bodyA} hit ${ev.bodyB}`);
        }
      });

      let grounded = false;
      let forward: [number, number, number] = [0, 0, -1];
      const moveCharacter = (fixedDt: number) => {
        const mx = Number(keys.d) - Number(keys.a) + padInput.x;
        const mz = Number(keys.s) - Number(keys.w) + padInput.z;
        const length = Math.hypot(mx, mz);
        if (length > 0) forward = [mx / length, 0, mz / length];
        const distance = length > 0 ? 1.65 * fixedDt : 0;
        const result = pw.moveCharacter('main_char', 'character_capsule', [
          forward[0] * distance, -4.2 * fixedDt, forward[2] * distance,
        ]);
        grounded = result?.grounded ?? false;
      };

      actionsRef.current = {
        dropBall: () => {
          pw.resetBody('dynamic_ball', [0.15 + (Math.random() - 0.5) * 0.25, 1.65, -1.78]);
          pushLog('[ACTION] Dropped terracotta ball above desk');
        },
        tossBall: () => {
          pw.resetBody('dynamic_ball', [-0.9, 1.1, 0.4]);
          pw.applyImpulse('dynamic_ball', [0.09, 0.04, -0.14]);
          pushLog('[ACTION] Tossed ball toward desk (CCD)');
        },
        nudgeShelfBox: () => {
          pw.applyImpulse('shelf_box', [0, 0.008, 0.036]);
          pushLog('[ACTION] Nudged shelf keepsake box');
        },
        resetShelfBox: () => {
          pw.resetBody('shelf_box', [0.46, 1.462, -2.34]);
          pushLog('[ACTION] Reset keepsake box onto shelf');
        },
        swingDoor: (dir) => {
          pw.applyTorqueImpulse('hinged_door', [0, -dir * 1.15, 0]);
          pushLog(`[ACTION] Door torque impulse (${dir > 0 ? 'open' : 'close'})`);
        },
        togglePause: () => {
          const next = !pw.isPaused();
          pw.setPaused(next);
          setPaused(next);
        },
        stepOnce: () => {
          pw.stepOnce(moveCharacter);
          setStats(pw.getStats());
          setBodies(pw.inspectBodies());
        },
        setShowColliders: (v) => {
          if (debugOverlay) debugOverlay.showColliders = v;
        },
        setShowRays: (v) => {
          if (debugOverlay) debugOverlay.showRays = v;
        },
        setMoveInput: (dx, dz) => {
          padInput.x = dx;
          padInput.z = dz;
        },
        resetAll: () => {
          pw.resetBody('dynamic_ball', [0.15, 1.55, -1.78]);
          pw.resetBody('shelf_box', [0.46, 1.462, -2.34]);
          pw.resetBody('hinged_door', [-1.72, 1.04, -2.42]);
          pw.resetBody('character_capsule', [-0.25, 0.48, 0.85]);
          forward = [0, 0, -1];
          pushLog('[ACTION] Reset sandbox scene');
        },
      };

      setReady(true);
      setStats(pw.getStats());
      setBodies(pw.inspectBodies());

      let lastMs = performance.now();
      let hudTick = 0;
      let frameAcc = 0;
      let frameCount = 0;

      const animate = () => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        const now = performance.now();
        const dt = (now - lastMs) / 1000;
        lastMs = now;

        frameAcc += dt;
        frameCount++;
        if (frameAcc >= 0.4) {
          setFps(Math.round(frameCount / frameAcc));
          frameAcc = 0;
          frameCount = 0;
        }

        pw.step(dt, moveCharacter);

        // Live downward surface detection raycast + forward obstacle raycast from character
        pw.clearDebugRays();
        const cp = pw.getBodyPosition('character_capsule');
        let surface = 'none';
        let obstacle = 'none';
        if (cp) {
          const downHit = pw.raycast([cp[0], cp[1], cp[2]], [0, -1, 0], 1.2, {
            excludeBodyId: 'character_capsule',
            recordDebug: debugOverlay?.showRays,
            debugColor: 0x52c48c,
          });
          if (downHit) surface = downHit.surfaceTag;

          const fwdHit = pw.raycast([cp[0], cp[1] + 0.05, cp[2]], forward, 1.4, {
            excludeBodyId: 'character_capsule',
            recordDebug: debugOverlay?.showRays,
            debugColor: 0xf2cc8f,
          });
          if (fwdHit) obstacle = `${fwdHit.surfaceTag} (${fwdHit.toi.toFixed(2)}m)`;
        }

        debugOverlay?.update(pw);
        controls.update();
        renderer.render(scene, camera);

        hudTick += dt;
        if (hudTick >= 0.15) {
          hudTick = 0;
          setStats(pw.getStats());
          setBodies(pw.inspectBodies());
          setCharStatus({ surface, grounded, inSensor: sensorInside, obstacleAhead: obstacle });
          const perfMem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
          if (perfMem) setHeapMB(+(perfMem.usedJSHeapSize / 1048576).toFixed(1));
        }
      };

      animate();
    }).catch((error: unknown) => {
      if (disposed) return;
      console.error('Physics Lab initialization failed', error);
      setFailed(true);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      actionsRef.current = null;
      resizeObserver.disconnect();
      window.removeEventListener('blur', clearInput);
      document.removeEventListener('visibilitychange', clearInput);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      debugOverlay?.dispose();
      physics?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const filteredBodies = bodies.filter(
    (b) => groupFilter === CollisionLayer.ALL || (b.membershipMask & groupFilter) !== 0
  );
  const inspected = filteredBodies.find((b) => b.id === selectedBodyId) ?? filteredBodies[0];
  const doorRotation = bodies.find((b) => b.id === 'hinged_door')?.rotation;
  const doorAngle = doorRotation
    ? Math.max(0, Math.round(2 * Math.atan2(-doorRotation[1], doorRotation[3]) * 180 / Math.PI))
    : 0;
  const startMove = (event: PointerEvent<HTMLButtonElement>, x: number, z: number) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    actionsRef.current?.setMoveInput(x, z);
  };
  const endMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.isPrimary) actionsRef.current?.setMoveInput(0, 0);
  };

  return (
    <div className="plab-root">
      <div className="plab-canvas-wrap">
        <div className="plab-topbar">
          <div className="plab-badge">
            <strong>Amir’s Room · Rapier Physics PoC</strong>
            <span role="status">{failed ? 'Physics Lab unavailable' : ready ? 'WASM Ready' : 'Loading Rapier…'}</span>
            <a href="#">← Back to Room</a>
          </div>
        </div>

        <div className="plab-viewport" ref={mountRef} />
        <fieldset className="plab-quick-actions" aria-label="Simulation actions" disabled={!ready}>
          <button type="button" className="plab-action-btn is-primary" onClick={() => actionsRef.current?.dropBall()}>
            Drop Ball
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.tossBall()}>
            Toss Ball (CCD)
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.nudgeShelfBox()}>
            Nudge Shelf Box
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.resetShelfBox()}>
            Reset Shelf Box
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.swingDoor(1)}>
            Swing Door Open
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.swingDoor(-1)}>
            Close Door
          </button>
          <button type="button" className="plab-action-btn" onClick={() => actionsRef.current?.resetAll()}>
            Reset All
          </button>
        </fieldset>
      </div>

      <aside className="plab-panel" aria-label="Physics Debugger">
        <div className="plab-section">
          <h3>Performance & Simulation</h3>
          <div className="plab-metrics">
            <div><span>FPS</span><strong>{fps}</strong></div>
            <div><span>Load + WASM</span><strong>{stats ? `${stats.wasmInitMs} ms` : '…'}</strong></div>
            <div><span>Avg Step</span><strong>{stats ? `${stats.avgStepMs} ms` : '…'}</strong></div>
            <div><span>Substeps</span><strong>{stats?.lastSubsteps ?? 0}</strong></div>
            <div><span>Bodies</span><strong>{stats?.bodyCount ?? 0}</strong></div>
            <div><span>Colliders</span><strong>{stats?.colliderCount ?? 0}</strong></div>
            <div><span>Active Dyn</span><strong>{stats?.activeDynamicCount ?? 0}</strong></div>
            <div><span>Door</span><strong>{doorAngle}°</strong></div>
            <div><span>JS Heap</span><strong>{heapMB !== null ? `${heapMB} MiB` : 'n/a'}</strong></div>
          </div>
          <div className="plab-toggles" style={{ marginTop: 10 }}>
            <button
              type="button"
              className={`plab-chip ${paused ? 'is-on' : ''}`}
              disabled={!ready}
              onClick={() => actionsRef.current?.togglePause()}
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="plab-chip"
              disabled={!paused || !ready}
              onClick={() => actionsRef.current?.stepOnce()}
            >
              Step 1/60s
            </button>
            <button
              type="button"
              className={`plab-chip ${showColliders ? 'is-on' : ''}`}
              aria-pressed={showColliders}
              disabled={!ready}
              onClick={() => {
                const next = !showColliders;
                setShowColliders(next);
                actionsRef.current?.setShowColliders(next);
              }}
            >
              Colliders
            </button>
            <button
              type="button"
              className={`plab-chip ${showRays ? 'is-on' : ''}`}
              aria-pressed={showRays}
              disabled={!ready}
              onClick={() => {
                const next = !showRays;
                setShowRays(next);
                actionsRef.current?.setShowRays(next);
              }}
            >
              Raycasts
            </button>
          </div>
        </div>

        <div className="plab-section">
          <h3>Character & Surface Detection (WASD)</h3>
          <div className="plab-metrics">
            <div><span>Surface</span><strong>{charStatus.surface}</strong></div>
            <div><span>Grounded</span><strong>{charStatus.grounded ? 'yes' : 'no'}</strong></div>
            <div><span>Sensor</span><strong>{charStatus.inSensor ? 'INSIDE' : 'outside'}</strong></div>
            <div><span>Ahead</span><strong>{charStatus.obstacleAhead}</strong></div>
          </div>
          <div className="plab-dpad">
            <span />
            <button
              type="button"
              aria-label="Move forward"
              onPointerDown={(event) => startMove(event, 0, -1)}
              onLostPointerCapture={endMove}
            >↑</button>
            <span />
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={(event) => startMove(event, -1, 0)}
              onLostPointerCapture={endMove}
            >←</button>
            <button
              type="button"
              aria-label="Move back"
              onPointerDown={(event) => startMove(event, 0, 1)}
              onLostPointerCapture={endMove}
            >↓</button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={(event) => startMove(event, 1, 0)}
              onLostPointerCapture={endMove}
            >→</button>
          </div>
        </div>

        <div className="plab-section">
          <h3>Collision Groups</h3>
          <div className="plab-toggles">
            <button
              type="button"
              className={`plab-chip ${groupFilter === CollisionLayer.ALL ? 'is-on' : ''}`}
              onClick={() => setGroupFilter(CollisionLayer.ALL)}
            >
              ALL ({bodies.length})
            </button>
            {COLLISION_LAYER_NAMES.map((layer) => (
              <button
                key={layer.name}
                type="button"
                className={`plab-chip ${groupFilter === layer.bit ? 'is-on' : ''}`}
                onClick={() => setGroupFilter(layer.bit)}
              >
                {layer.name}
              </button>
            ))}
          </div>
        </div>

        <div className="plab-section">
          <h3>Rigid Body Inspector ({filteredBodies.length})</h3>
          <div className="plab-body-list">
            {filteredBodies.map((b) => (
              <button
                key={b.id}
                type="button"
                className={`plab-body-row ${inspected?.id === b.id ? 'is-selected' : ''}`}
                onClick={() => setSelectedBodyId(b.id)}
              >
                <span>{b.label}</span>
                <span style={{ opacity: 0.65 }}>{b.kind}</span>
              </button>
            ))}
          </div>

          {inspected && (
            <div className="plab-inspect-grid">
              <div><strong>ID:</strong> {inspected.id} ({inspected.kind})</div>
              <div><strong>Pos:</strong> [{inspected.position.join(', ')}]</div>
              <div><strong>LinVel:</strong> [{inspected.linearVelocity.join(', ')}]</div>
              <div><strong>Mass:</strong> {inspected.mass} kg · <strong>CCD:</strong> {inspected.ccdEnabled ? 'ON' : 'off'} · <strong>Sleep:</strong> {inspected.sleeping ? 'yes' : 'no'}</div>
              <div><strong>Groups:</strong> {formatLayerMask(inspected.membershipMask)}</div>
              <div><strong>Filter:</strong> {formatLayerMask(inspected.filterMask)}</div>
              <div><strong>Surface:</strong> {inspected.surfaceTag} {inspected.isSensor ? '(SENSOR)' : ''}</div>
            </div>
          )}
        </div>

        <div className="plab-section">
          <h3>Collision & Sensor Events</h3>
          <div className="plab-events">
            {events.length ? events.map((ev, i) => <div key={i}>{ev}</div>) : <div>No events yet — drop the ball or walk into the golden pad.</div>}
          </div>
        </div>
      </aside>
    </div>
  );
}
