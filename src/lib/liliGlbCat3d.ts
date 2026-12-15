import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { LiliAction } from '../components/illustrations/LiliCat';
import type { LiliPose } from './liliAnimationStateMachine';
import { createLiliCat3d, type LiliCat3d } from './liliCat3d';
import { ZuckerwatteHeadSupport } from './zuckerwatteHeadSupport';
import { ZuckerwattePawContact } from './zuckerwattePawContact';
import { ZuckerwattePivot } from './zuckerwattePivot';
import { ZuckerwatteWalkContact } from './zuckerwatteWalkContact';

/**
 * Handcrafted 3D Lili — Artist-Sculpted & Rigged GLB Edition.
 *
 * Base mesh & 36-bone skeleton adapted from "Toon Cat FREE" by Omabuarts Studio
 * (https://sketchfab.com/3d-models/toon-cat-free-b2bd1ee7858444bda366110a2d960386),
 * licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).
 * Customized in Blender 5.2.3 LTS with Catmull-Clark subdivision, refined feline head
 * proportions, Cycles raytraced AO + organic 1024px matte calico coat texture, and
 * soft matte PBR materials matching Amir's Room.
 */
export function createLiliGlbCat3d(
  mTerracotta: THREE.Material,
  mWalnut: THREE.Material,
  mOchre: THREE.Material,
  supportHeight?: (x: number, z: number) => number | undefined,
  precompile?: (object: THREE.Object3D) => Promise<void>,
): LiliCat3d & { loadDetailedModel: () => void } {
  // Keep the procedural cat visible until the detailed model has loaded and posed.
  const fallback = createLiliCat3d(mTerracotta, mWalnut, mOchre);
  const group = fallback.group;
  const bodyGroup = fallback.bodyGroup;
  const anim = fallback.anim;

  // GLB container mounted inside bodyGroup once validated & normalized
  const glbRoot = new THREE.Group();
  glbRoot.visible = false;
  bodyGroup.add(glbRoot);

  let glbReady = false;
  let disposed = false;
  let authoredWalk: {
    mixer: THREE.AnimationMixer;
    duration: number;
    joints: { bone: THREE.Bone; sample: THREE.Object3D; rest: THREE.Vector3 }[];
  } | undefined;

  // Cached bone map & captured rest transforms (so all procedural poses are clean relative deltas!)
  const bones = new Map<string, THREE.Bone>();
  const restQuats = new Map<string, THREE.Quaternion>();
  const restPos = new Map<string, THREE.Vector3>();
  const restScale = new Map<string, THREE.Vector3>();
  const expressionWeights: number[][] = [];

  // Scratch math objects (zero per-frame allocations!)
  const tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  const tmpQuat = new THREE.Quaternion();
  const targetQuat = new THREE.Quaternion();

  // Normalized height offset when paws rest at y=0
  let glbModelScale = 1;
  const paws: { bone: THREE.Bone; soleOffset: number }[] = [];
  const hindPaws: { chain: ZuckerwattePawContact; side: number; soleOffset: number }[] = [];
  const frontPaws: { chain: ZuckerwattePawContact; side: number; soleOffset: number }[] = [];
  const shoulderSlides: { bone: THREE.Bone; bind: THREE.Vector3; travel: THREE.Vector3 }[] = [];
  let pivot: ZuckerwattePivot | undefined;
  let walkContact: ZuckerwatteWalkContact | undefined;
  let scratchingLeg: ZuckerwattePawContact | undefined;
  const pawTarget = new THREE.Vector3();
  const elbowPole = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const sideways = new THREE.Vector3();
  const muzzle = new THREE.Vector3();
  const restOrigin = new THREE.Vector3();
  const pawHeights = new Float32Array(4);
  let modelContainer: THREE.Group | null = null;
  let headSupport: ZuckerwatteHeadSupport | undefined;

  const normBoneName = (name: string) => name.replace(/\./g, '');

  const applyBoneDelta = (
    name: string,
    rx: number,
    ry: number,
    rz: number,
    blendWeight = 1.0
  ) => {
    const key = normBoneName(name);
    const b = bones.get(key);
    const rq = restQuats.get(key);
    if (!b || !rq) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    targetQuat.copy(rq).multiply(tmpQuat);
    if (blendWeight >= 0.999) {
      b.quaternion.copy(targetQuat);
    } else {
      b.quaternion.slerp(targetQuat, blendWeight);
    }
  };

  const configureWalk = (clip: THREE.AnimationClip) => {
    const sampler = new THREE.Group();
    const samples = new Map<string, THREE.Object3D>();
    const tracks = clip.tracks.filter(track => {
      const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(track.name);
      if (!/^(thigh|leg|foot)(?!.*IK)/.test(nodeName) || (propertyName !== 'quaternion' && propertyName !== 'position')) return false;
      const bone = bones.get(normBoneName(nodeName));
      if (!bone) return false;
      if (!samples.has(nodeName)) {
        const sample = new THREE.Object3D();
        sample.name = nodeName;
        sample.position.copy(bone.position);
        sample.quaternion.copy(bone.quaternion);
        sampler.add(sample);
        samples.set(nodeName, sample);
      }
      return true;
    });
    if (!tracks.length) return;

    // Sample the authored gait away from the live rig. The root, IK controllers and upper body stay procedural.
    const maskedClip = new THREE.AnimationClip('Zuckerwatte walking', clip.duration, tracks);
    const mixer = new THREE.AnimationMixer(sampler);
    mixer.clipAction(maskedClip).play();
    authoredWalk = {
      mixer, duration: clip.duration,
      joints: [...samples].map(([name, sample]) => {
        const bone = bones.get(normBoneName(name))!;
        return { bone, sample, rest: bone.position.clone() };
      }),
    };
  };

  const applyWalkingLayer = (weight: number) => {
    if (!authoredWalk) return;
    if (weight > 0) authoredWalk.mixer.setTime(anim.walkPhase * authoredWalk.duration);
    for (const { bone, sample, rest } of authoredWalk.joints) {
      bone.position.copy(rest).lerp(sample.position, weight);
      bone.quaternion.slerp(sample.quaternion, weight);
    }
  };

  const applyActionContacts = (pose: LiliPose) => {
    const planted = THREE.MathUtils.clamp(Math.max(pose.jumpFrontContact, pose.stretchWeight, pose.seatedWeight, pose.restingWeight * .58 * (1 - pose.sleepContact)), 0, 1);
    if (pose.sleepContact <= .002 && planted <= .002 && pose.jumpHindContact <= .002 && pose.groomLeft <= .002 && pose.groomRight <= .002) return;
    glbRoot.updateWorldMatrix(true, false);
    const floor = glbRoot.matrixWorld.elements[13];
    forward.set(1, 0, 0).transformDirection(glbRoot.matrixWorld);
    sideways.set(0, 0, 1).transformDirection(glbRoot.matrixWorld);
    const mouth = bones.get('mouth_021');
    if (mouth) mouth.getWorldPosition(muzzle);
    for (const { chain, side, soleOffset } of frontPaws) {
      const grooming = THREE.MathUtils.clamp(side < 0 ? pose.groomLeft : pose.groomRight, 0, 1);
      chain.foot.getWorldPosition(pawTarget);
      const height = supportHeight?.(pawTarget.x, pawTarget.z) ?? floor;
      pawTarget.y = THREE.MathUtils.clamp(height - floor, -.07, .07) + floor + soleOffset;
      elbowPole.copy(forward).multiplyScalar(-1).addScaledVector(sideways, side * .35);
      chain.reach(pawTarget, elbowPole, planted * (1 - grooming));
      if (mouth && grooming > .002) {
        const cheek = THREE.MathUtils.clamp(pose.cheekWipe, 0, 1);
        pawTarget.copy(muzzle).addScaledVector(forward, -.006 - .032 * cheek)
          .addScaledVector(sideways, side * (.025 + .023 * cheek));
        pawTarget.y += -.023 + .074 * cheek;
        elbowPole.copy(sideways).multiplyScalar(side).addScaledVector(forward, .45);
        chain.reach(pawTarget, elbowPole, grooming);
      }
    }
    if (pose.jumpHindContact > .002) {
      for (const { chain, side, soleOffset } of hindPaws) {
        chain.foot.getWorldPosition(pawTarget);
        const ground = supportHeight?.(pawTarget.x, pawTarget.z) ?? floor;
        pawTarget.y = floor + THREE.MathUtils.clamp(ground - floor, -.07, .07) + soleOffset;
        elbowPole.copy(forward).addScaledVector(sideways, side * .25);
        chain.reach(pawTarget, elbowPole, THREE.MathUtils.clamp(pose.jumpHindContact, 0, 1));
      }
    }
    const scratch = THREE.MathUtils.clamp(pose.scratch, 0, 1);
    const cheek = bones.get('earL_019');
    if (scratchingLeg && cheek && scratch > .002) {
      cheek.getWorldPosition(pawTarget);
      pawTarget.addScaledVector(sideways, .013).addScaledVector(forward, -.017);
      pawTarget.y -= .030 - pose.scratchStroke * .019;
      elbowPole.copy(sideways).multiplyScalar(-.82).addScaledVector(forward, -.36);
      scratchingLeg.reach(pawTarget, elbowPole, scratch, .11);
    }
    const sleeping = THREE.MathUtils.clamp(pose.sleepContact, 0, 1);
    if (sleeping > .002) {
      glbRoot.getWorldPosition(restOrigin);
      for (let i = 0; i < 4; i++) {
        const front = i < 2;
        const paw = front ? frontPaws[i] : hindPaws[i - 2];
        if (!paw) continue;
        const { chain, side, soleOffset } = paw;
        const target = pose.sleepPaws[i];
        pawTarget.copy(restOrigin).addScaledVector(forward, target.x).addScaledVector(sideways, target.z);
        const ground = supportHeight?.(pawTarget.x, pawTarget.z) ?? floor;
        pawTarget.y = floor + THREE.MathUtils.clamp(ground - floor, -.065, .065) + soleOffset + target.y;
        elbowPole.copy(forward).multiplyScalar(front ? -.72 : .70).addScaledVector(sideways, side * .4);
        elbowPole.y = .87;
        chain.reach(pawTarget, elbowPole, sleeping, .14);
      }
    }
  };

  /**
   * Maps LiliAnimationStateMachine's unified anatomical pose onto all 36 bones of lili-cat.glb.
   * Exact Blender/Three.js verified bone local axes (note: GLTFLoader strips '.' from bone names!):
   * - Spine/neck/head: -X pitches UP, +X pitches DOWN, +Z yaws right, -Z yaws left
   * - Mouth: +X opens lower jaw DOWN
   * - Tail: +X lifts tail UP, +Z sweeps sideways
   * - Front & Hind legs: -X swings FORWARD, +X swings BACKWARD
   */
  const applyGlbPose = (pose: LiliPose, dt = 0) => {
    // The base posture sets pelvis height. Planted feet get a separate contact correction below.
    const standFrac = Math.max(0, Math.min(1, (pose.pelvisPosY - 0.054) / (0.135 - 0.054)));
    const dropY = -0.086 * (1 - standFrac) + Math.max(0, pose.pelvisPosY - 0.135) * 0.35;
    if (modelContainer) {
      modelContainer.rotation.set(pose.sleepRoll, 0, 0);
      // Roll close to the abdomen instead of swinging the shoulder and paws about ground level.
      modelContainer.position.y = dropY + pose.restingWeight * .038 + pose.seatedWeight * .009
        + (1 - Math.cos(pose.sleepRoll)) * .074 + pose.sleepOffset;
      modelContainer.position.z = pose.pelvisPosZ - Math.sin(pose.sleepRoll) * .062;
      modelContainer.position.x = pose.pelvisPosX;
    }

    const torso = bones.get('torso_02');
    const torsoRestP = restPos.get('torso_02');
    if (torso && torsoRestP) {
      torso.position.copy(torsoRestP);
    }

    // Spine chain: -X = pitch UP, +X = pitch DOWN, +Z = yaw right
    applyBoneDelta('torso_02', -pose.pelvisRot.z * 0.92, pose.pelvisRot.x * 0.55, pose.pelvisRot.y * 0.85, 1.0);
    applyBoneDelta('spine.01_012', -pose.spineMidRot.z * 0.80, pose.spineMidRot.x * 0.55, pose.spineMidRot.y * 0.90, 1.0);
    applyBoneDelta('spine.02_013', -pose.chestRot.z * 0.78, pose.chestRot.x * 0.65, pose.chestRot.y * 0.90, 1.0);
    // Aim follows the neutral neck/head local vertical axes, independent of the authored roll.
    const gazeYaw = THREE.MathUtils.clamp(pose.gazeYaw, -.72, .72);
    const gazePitch = THREE.MathUtils.clamp(pose.gazePitch, -.31, .31);
    applyBoneDelta('neck_017', -pose.neckRot.z * .78 - gazePitch * .28,
      pose.neckRot.x * .55 + gazeYaw * .32, pose.neckRot.y * .82);
    applyBoneDelta('head_018', -pose.headRot.z * .80 - gazePitch * .72,
      pose.headRot.x * .70 + gazeYaw * .68, pose.headRot.y * .82);

    // Front Legs: -X swings FORWARD, +X swings BACKWARD
    const postureOffset = (pose.seatedWeight - pose.restingWeight) * 0.14;
    const midFactor = 0.62 - pose.restingWeight * 0.30;
    applyBoneDelta(
      'leg.upper.F.L_014',
      -pose.frontL.upperZ * 0.95 + postureOffset,
      pose.frontL.upperY * 0.65,
      pose.frontL.upperX * 0.65,
      1.0
    );
    applyBoneDelta('leg.lower.FL_015', -pose.frontL.midZ * midFactor, 0, 0, 1.0);
    applyBoneDelta('foot.F.L_016', -pose.frontL.pawZ * 0.42, 0, 0, 1.0);

    applyBoneDelta(
      'leg.upper.F.R_024',
      -pose.frontR.upperZ * 0.95 + postureOffset,
      pose.frontR.upperY * 0.65,
      pose.frontR.upperX * 0.65,
      1.0
    );
    applyBoneDelta('leg.lower.F.R_00', -pose.frontR.midZ * midFactor, 0, 0, 1.0);
    applyBoneDelta('foot.F.R_025', -pose.frontR.pawZ * 0.42, 0, 0, 1.0);

    // Hind Legs (4-bone chain: -X swings thigh FORWARD, +X folds knee BACK, -X tucks hock flat along surface)
    applyBoneDelta(
      'thigh.B.L_03',
      -pose.hindL.upperZ * 0.92,
      pose.hindL.upperY * 0.45,
      -pose.hindL.upperX * 0.55,
      1.0
    );
    applyBoneDelta('leg.upper.B.L_04', -pose.hindL.midZ * 0.62, 0, 0, 1.0);
    applyBoneDelta('leg.lower.B.L_05', pose.hindL.midZ * 0.34, 0, 0, 1.0);
    applyBoneDelta('foot.B.L_06', -pose.hindL.pawZ * 0.35, 0, 0, 1.0);

    applyBoneDelta(
      'thigh.B.R_026',
      -pose.hindR.upperZ * 0.92,
      pose.hindR.upperY * 0.45,
      -pose.hindR.upperX * 0.55,
      1.0
    );
    applyBoneDelta('leg.upper.B.R_027', -pose.hindR.midZ * 0.62, 0, 0, 1.0);
    applyBoneDelta('leg.lower.B.R_028', pose.hindR.midZ * 0.34, 0, 0, 1.0);
    applyBoneDelta('foot.B.R_029', -pose.hindR.pawZ * 0.35, 0, 0, 1.0);

    // 5-Bone Continuous Tail (+X lifts up, +Z sweeps laterally)
    const tailNames = ['tail_07', 'tail.01_08', 'tail.02_09', 'tail.03_010', 'tail.end_011'];
    for (let i = 0; i < tailNames.length; i++) {
      applyBoneDelta(tailNames[i], -pose.tailZ[i] * 0.82 + 0.08, 0, pose.tailY[i] * 0.95, 1.0);
    }

    const walkWeight = THREE.MathUtils.clamp(pose.walkWeight, 0, 1);
    applyWalkingLayer(walkWeight);

    // Subtle organic breathing on ribcage
    const chest = bones.get(normBoneName('spine.02_013'));
    const chestRestS = restScale.get(normBoneName('spine.02_013'));
    if (chest && chestRestS) {
      chest.scale.set(chestRestS.x * pose.breathScaleZ, chestRestS.y, chestRestS.z * pose.breathScaleY);
    }

    // Articulated jaw bone (real skinned mouth_021!)
    applyBoneDelta('mouth_021', pose.jawOpen * 0.62, 0, 0, 1.0);
    const blink = THREE.MathUtils.clamp(pose.eyeClosed, 0, 1);
    const eyeAim = 1 - blink;
    applyBoneDelta('eye.L_022', -pose.eyePitch * eyeAim, pose.eyeYaw * eyeAim, 0);
    applyBoneDelta('eye.R_023', -pose.eyePitch * eyeAim, pose.eyeYaw * eyeAim, 0);

    // Independent subtle ear swivels
    applyBoneDelta('ear.L_019', (pose.earLRot.z + 0.06) * 0.85, (pose.earLRot.y + 0.22) * 0.75, (pose.earLRot.x - 0.24) * 0.65, 1.0);
    applyBoneDelta('ear.R_020', (pose.earRRot.z + 0.06) * 0.85, (pose.earRRot.y - 0.22) * 0.75, (pose.earRRot.x + 0.24) * 0.65, 1.0);

    for (let i = 0; i < shoulderSlides.length; i++) {
      const { bone, bind, travel } = shoulderSlides[i];
      const paw = pose.sleepPaws[i];
      const folded = 1 - THREE.MathUtils.smoothstep(paw.x, .035, .105);
      bone.position.copy(bind).addScaledVector(travel, pose.sleepContact * folded);
    }
    applyActionContacts(pose);
    if (headSupport && pose.sleepContact > .02) modelContainer?.updateWorldMatrix(true, true);
    const seatCheek = THREE.MathUtils.smoothstep(Math.abs(pose.sleepRoll), .88, 1.25);
    const seatChin = THREE.MathUtils.smoothstep(-pose.neckRot.z, .70, .88);
    const loadedFace = supportHeight
      ? headSupport?.apply(supportHeight, pose.sleepContact, Math.max(seatCheek, seatChin)) ?? 0
      : seatCheek;
    const cheekLoad = loadedFace * seatCheek * pose.sleepContact;
    for (const shapes of expressionWeights) {
      shapes[0] = blink;
      shapes[1] = pose.sleepRoll < 0 ? cheekLoad : 0;
      shapes[2] = pose.sleepRoll > 0 ? cheekLoad : 0;
    }

    const contact = THREE.MathUtils.smoothstep(walkWeight + pose.standWeight, .36, .94);
    const standing = THREE.MathUtils.smoothstep(pose.standWeight, .44, .99) * (1 - walkWeight);
    if (contact > 0 && modelContainer && paws.length === 4) {
      modelContainer.updateWorldMatrix(true, true);
      const floor = glbRoot.matrixWorld.elements[13];
      for (let i = 0; i < paws.length; i++) {
        const m = paws[i].bone.matrixWorld.elements;
        pawHeights[i] = supportHeight?.(m[12], m[14]) ?? floor;
      }
      if (standing > .002) {
        const pitch = (pawHeights[0] + pawHeights[1] - pawHeights[2] - pawHeights[3]) / .36;
        const roll = (pawHeights[0] + pawHeights[2] - pawHeights[1] - pawHeights[3]) / .20;
        modelContainer.rotation.x += THREE.MathUtils.clamp(roll, -.19, .19) * standing;
        modelContainer.rotation.z = THREE.MathUtils.clamp(pitch, -.20, .20) * standing;
        modelContainer.updateWorldMatrix(true, true);
      }
      let lowest = Infinity;
      for (let i = 0; i < paws.length; i++) {
        const { bone, soleOffset } = paws[i];
        lowest = Math.min(lowest, bone.matrixWorld.elements[13] - pawHeights[i] - soleOffset);
      }
      modelContainer.position.y -= THREE.MathUtils.clamp(lowest, -.041, .041) * contact;
    }
    const pivotWeight = THREE.MathUtils.clamp(pose.pivotWeight * pose.standWeight, 0, 1);
    if (pivotWeight >= .045 || walkWeight >= .30 || standing > .002) {
      glbRoot.updateWorldMatrix(true, false);
      forward.set(1, 0, 0).transformDirection(glbRoot.matrixWorld);
    }
    const settled = standing * (1 - pivotWeight);
    if (settled > .002) {
      for (let i = 0; i < 4; i++) {
        const front = i < 2;
        const paw = front ? frontPaws[i] : hindPaws[i - 2];
        if (!paw) continue;
        const { chain, soleOffset } = paw;
        chain.foot.getWorldPosition(pawTarget);
        const support = supportHeight?.(pawTarget.x, pawTarget.z);
        if (support === undefined) continue;
        pawTarget.y = support + soleOffset;
        elbowPole.copy(forward).multiplyScalar(front ? -.9 : .9);
        chain.reach(pawTarget, elbowPole, settled);
      }
    }
    pivot?.update(dt, pivotWeight * (1 - walkWeight), forward);
    walkContact?.update(anim.walkPhase, authoredWalk ? walkWeight : 0, glbRoot.matrixWorld.elements[13], forward, supportHeight);

  };

  // Load the customized artist-sculpted calico GLB asynchronously
  const loader = new GLTFLoader();
  const baseUrl = import.meta.env.BASE_URL || '/';
  const glbUrl = `${baseUrl.replace(/\/$/, '')}/models/lili-cat-surface-rest.glb`;

  function releaseModel(root: THREE.Object3D) {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const skeletons = new Set<THREE.Skeleton>();
    const textures = new Set<THREE.Texture>();
    const bitmaps = new Set<ImageBitmap>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value);
        }
      }
      if (object instanceof THREE.SkinnedMesh) skeletons.add(object.skeleton);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    skeletons.forEach(skeleton => skeleton.dispose());
    textures.forEach(texture => {
      if (typeof ImageBitmap !== 'undefined' && texture.source.data instanceof ImageBitmap) bitmaps.add(texture.source.data);
      texture.dispose();
    });
    bitmaps.forEach(bitmap => bitmap.close());
  }

  let loadStarted = false;
  function loadDetailedModel() {
    if (disposed || loadStarted) return;
    loadStarted = true;
    loader.load(
      glbUrl,
      (gltf) => {
        if (disposed) { releaseModel(gltf.scene); return; }

        const sceneRoot = gltf.scene;
        sceneRoot.updateMatrixWorld(true);

        // Collect all 36 bones (normalized without '.' so GLTFLoader sanitization never breaks lookups!)
        sceneRoot.traverse((obj) => {
          if (obj instanceof THREE.Bone) {
            const key = normBoneName(obj.name);
            bones.set(key, obj);
            restQuats.set(key, obj.quaternion.clone());
            restPos.set(key, obj.position.clone());
            restScale.set(key, obj.scale.clone());
          }
          if (obj instanceof THREE.Mesh) {
            if (obj.morphTargetInfluences && obj.morphTargetDictionary?.Eyelids === 0) {
              expressionWeights.push(obj.morphTargetInfluences);
            }
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            obj.userData.hotspot = 'lili';

            // Fine-tune materials in Three.js for soft, warm matte coherence with Amir's Room
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.name === 'Lili_Coat' || m.name === 'Lili_InnerEar' || m.name === 'Lili_Eyelid') {
                  m.roughness = 0.93;
                  m.metalness = 0.0;
                  m.envMapIntensity = 0.35;
                } else if (m.name === 'Lili_Eye_Iris' || m.name === 'Lili_Eye_Pupil') {
                  m.roughness = 0.28;
                  m.metalness = 0.0;
                }
              }
            });
          }
        });

        // Orient raw FBX-rest-pose cat upright (+X forward, +Y up, paws down toward -Y!)
        // Verified visually: raw rest pose after rotateY(+PI/2) has paws at +X, head at +Y, tail at -Y.
        // Applying rotation.z = -PI/2 puts paws DOWN (-Y), head FORWARD (+X), tail BACKWARD (-X)!
        const orientWrap = new THREE.Group();
        orientWrap.rotation.order = 'ZYX';
        orientWrap.rotation.set(0, Math.PI / 2, -Math.PI / 2);
        orientWrap.add(sceneRoot);
        orientWrap.updateMatrixWorld(true);

        const rawBox = new THREE.Box3().setFromObject(orientWrap);
        const rawSize = new THREE.Vector3();
        const rawCenter = new THREE.Vector3();
        rawBox.getSize(rawSize);
        rawBox.getCenter(rawCenter);

        // Authentic adult domestic housecat standing height (paws to ear tips ~ 0.325m relative to 2.0m bed & 0.72m chair)
        const targetStandingHeight = 0.325;
        glbModelScale = rawSize.y > 1e-4 ? targetStandingHeight / rawSize.y : 0.00082;

        modelContainer = new THREE.Group();
        orientWrap.scale.setScalar(glbModelScale);
        // Center horizontally around torso (slightly shifted forward from tail tip so torso sits on the resting spot!)
        const torsoCenterX = rawBox.max.x - rawSize.x * 0.34;
        orientWrap.position.set(
          -torsoCenterX * glbModelScale,
          -rawBox.min.y * glbModelScale,
          -rawCenter.z * glbModelScale
        );
        modelContainer.add(orientWrap);
        glbRoot.add(modelContainer);
        modelContainer.updateWorldMatrix(true, true);
        const floor = glbRoot.matrixWorld.elements[13];
        for (const name of ['foot.F.L_016', 'foot.F.R_025', 'foot.B.L_06', 'foot.B.R_029']) {
          const bone = bones.get(normBoneName(name));
          if (bone) paws.push({ bone, soleOffset: bone.matrixWorld.elements[13] - floor });
        }
        const pivotChains: ZuckerwattePawContact[] = [];
        for (const [upper, lower, foot, side, front] of [
          ['leg.upper.F.L_014', 'leg.lower.FL_015', 'foot.F.L_016', -1, true],
          ['leg.upper.F.R_024', 'leg.lower.F.R_00', 'foot.F.R_025', 1, true],
          ['leg.upper.B.L_04', 'leg.lower.B.L_05', 'foot.B.L_06', -1, false],
          ['leg.upper.B.R_027', 'leg.lower.B.R_028', 'foot.B.R_029', 1, false],
        ] as const) {
          const shoulder = bones.get(normBoneName(upper));
          const forearm = bones.get(normBoneName(lower));
          const paw = bones.get(normBoneName(foot));
          if (!shoulder || !forearm || !paw) continue;
          const chain = new ZuckerwattePawContact(shoulder, forearm, paw);
          pivotChains.push(chain);
          (front ? frontPaws : hindPaws).push({ chain, side, soleOffset: paw.matrixWorld.elements[13] - floor });
        }
        for (const name of ['legupperFL_014', 'legupperFR_024']) {
          const bone = bones.get(name);
          if (!bone?.parent) continue;
          // The upper foreleg carries the shoulder skin. Give each side a
          // small dorsal slide before the elbow IK resolves the planted paw.
          bone.getWorldPosition(pawTarget);
          forward.set(-.004, .005, 0).applyQuaternion(glbRoot.getWorldQuaternion(tmpQuat));
          const travel = bone.parent.worldToLocal(pawTarget.add(forward)).sub(bone.position);
          shoulderSlides.push({ bone, bind: bone.position.clone(), travel: travel.clone() });
        }
        const hip = bones.get('thighBL_03');
        const knee = bones.get('legupperBL_04');
        const rearPaw = bones.get('footBL_06');
        if (hip && knee && rearPaw) scratchingLeg = new ZuckerwattePawContact(hip, knee, rearPaw);
        if (pivotChains.length === 4) {
          pivot = new ZuckerwattePivot(pivotChains);
          walkContact = new ZuckerwatteWalkContact([...frontPaws, ...hindPaws]);
        }
        const neck = bones.get('neck_017');
        const head = bones.get('head_018');
        if (supportHeight && neck && head) {
          sceneRoot.traverse(object => {
            if (object instanceof THREE.SkinnedMesh && object.material instanceof THREE.MeshStandardMaterial &&
              object.material.name === 'Lili_Coat') {
              headSupport = new ZuckerwatteHeadSupport(object, neck, head);
            }
          });
        }
        const walk = gltf.animations.find(clip => clip.name === 'Walk');
        if (walk) configureWalk(walk);

        const revealGlb = () => {
          if (disposed) return;
          // Swap smoothly: hide procedural fallback meshes (keeping interactive bowl/yarn/heart!), show GLB Lili!
          bodyGroup.children.forEach((child) => {
            if (child !== glbRoot) child.visible = false;
          });
          glbRoot.visible = true;
          glbReady = true;

          // Immediately apply current pose so there's zero bind-pose flash!
          applyGlbPose(anim.update(0.001, false));
        };

        if (precompile) {
          precompile(glbRoot).then(revealGlb, revealGlb);
        } else {
          revealGlb();
        }
      },
      undefined,
      (err) => {
        console.warn('[Lili 3D] Could not load lili-cat.glb, preserving fallback model:', err);
      }
    );
  }

  const update = (t: number, dt: number, action: LiliAction, reduced: boolean, updateRig = true) => {
    if (!glbReady) {
      fallback.update(t, dt, action, reduced, updateRig);
      return;
    }
    anim.setInteractionAction(action);
    const pose = anim.update(dt, reduced);
    if (!updateRig) return;
    applyGlbPose(pose, dt);

    const resting = anim.state === 'sleep' || anim.state === 'settle_sleep';
    // Keep preserved interactive props (treat bowl, yarn ball, affection heart) synced on fallback.group!
    group.children.forEach((child) => {
      if (child === bodyGroup || child.name === 'lili-hit-box') return;
      if (child instanceof THREE.Group) {
        // treat bowl
        child.visible = action === 'feed' && !resting;
      } else if (child instanceof THREE.Mesh) {
        if (child.material === mOchre) {
          child.visible = action === 'play' && !resting;
          if (child.visible) {
            child.position.z = 0.05 + (reduced ? 0 : Math.sin(t * 2.1) * 0.05);
          }
        } else {
          // affection heart
          child.visible = action === 'pet';
          if (child.visible) {
            child.position.y = 0.36 + (reduced ? 0 : Math.sin(t * 1.8) * 0.022);
          }
        }
      }
    });
  };

  const dispose = () => {
    disposed = true;
    authoredWalk?.mixer.stopAllAction();
    releaseModel(glbRoot);
    glbRoot.removeFromParent();
    fallback.dispose();
  };

  return {
    group,
    bodyGroup,
    headGroup: fallback.headGroup,
    earL: fallback.earL,
    earR: fallback.earR,
    tailRoot: fallback.tailRoot,
    tailSegments: fallback.tailSegments,
    anim,
    loadDetailedModel,
    getPettingPoints(head, back) {
      const headBone = bones.get('head_018');
      const spineBone = bones.get(normBoneName('spine.01_012'));
      if (!glbReady || !headBone || !spineBone) {
        fallback.getPettingPoints(head, back);
        return;
      }
      headBone.getWorldPosition(head);
      head.y += .035;
      spineBone.getWorldPosition(back);
      back.y += .040;
    },
    setAnimState: fallback.setAnimState,
    update,
    dispose,
  };
}
