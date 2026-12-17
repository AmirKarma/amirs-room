import * as THREE from 'three';
import type { LiliAction } from '../components/illustrations/LiliCat';
import type { LiliSpot } from '../components/illustrations/SanctuaryView';
import { CAT_TRICKS, type CatTrickId } from '../features/cat/catPersonality';
import { SETTLE_SLEEP_DURATION, WAKE_STRETCH_DURATION, type LiliAnimationStateMachine } from './liliAnimationStateMachine';
import type { ZuckerwatteHeight } from './zuckerwatteSurfaces';
import { JUMP_FRONT_CONTACT, JUMP_RELEASE, jumpFlightTime } from './zuckerwatteJump';
import type { TimePhase } from './frankfurtTime';
import { CAT_ROUTINE, chooseCatWake, type CatWake } from './zuckerwatteRoutine';
import { findRestFits, type RestFit } from './zuckerwatteRestSupport';
import { LiliSocialBehavior, type LiliSocialContext, type LiliTemperament } from './liliSocialBehavior';
import {
  findNavPath,
  getFloorSurfaceY,
  getNavNode,
  getAllNavEdges,
  LILI_NAV_NODES,
  roomToWorldX,
  roomToWorldZ,
  sampleJumpArc,
  type LiliSurfaceType,
  type NavNode,
  type NavPathStep,
} from './liliNavGraph';

function targetAcceleration(speed: number, exitSpeed: number): number {
  return speed > exitSpeed + .04 ? .68 : .95;
}

export type LiliActivity =
  | 'sleeping'
  | 'lying'
  | 'sitting_observing'
  | 'standing_observing'
  | 'grooming'
  | 'investigating'
  | 'scratching'
  | 'playing'
  | 'waking'
  | 'stretching'
  | 'yawning'
  | 'window_watching'
  | 'exploring'
  | 'moving_to_rest';

export type ZuckerwatteFloorMotion = (
  position: THREE.Vector3, dx: number, dz: number, yaw: number,
) => { dx: number; dz: number; height: number; blocked: boolean } | null;

export interface LiliBehaviorSnapshot {
  activity: LiliActivity;
  lastWake?: CatWake;
  timePhase: TimePhase;
  animState: string;
  temperament: LiliTemperament;
  purrLevel: number;
  energy: number;
  curiosity: number;
  restlessness: number;
  comfort: number;
  currentNodeId: string;
  targetNodeId: string;
  surface: LiliSurfaceType;
  stepKind: 'idle' | 'turn' | 'walk' | 'jump';
  remainingSteps: number;
  statusLine: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Shortest signed angular difference in [-PI, PI] */
function angleDiff(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Compute world Three.js yaw for +X forward facing direction (dx, dz) */
function dirToYaw(dx: number, dz: number): number {
  // Local +X rotated by rotY points along (cos(rotY), 0, -sin(rotY))
  return Math.atan2(-dz, dx);
}

const SURFACE_COMFORT: Record<LiliSurfaceType, number> = {
  bed: 1.0,
  chair: 0.92,
  stool: 0.78,
  window: 0.72,
  floor: 0.45,
};

/**
 * Autonomous behavior, needs & room navigation agent for Lili 3D.
 * Completely independent of camera position, UI overlays, or viewport visibility.
 */
export class LiliBehaviorAgent {
  // Internal feline needs (0..1)
  public energy = 0.62;
  public curiosity = 0.44;
  public restlessness = 0.24;
  public comfort = 0.92;

  // Current logical activity & timer
  public activity: LiliActivity = 'lying';
  public readonly social = new LiliSocialBehavior();
  private _applyArrivalPose = false;
  private _activityTimer = 14;
  private _preferredRestNodeId = 'bed_foot';
  private _postArrivalActivity: LiliActivity | null = null;

  // Spatial navigation state (world Three.js coordinates + room coords)
  public currentNodeId = 'bed_foot';
  public targetNodeId = 'bed_foot';
  public readonly worldPos = new THREE.Vector3();
  public yaw = -2.35;

  private _roomX = 4.78;
  private _roomY = 0.65;
  private _roomZ = 1.92;

  private _path: NavPathStep[] = [];
  private _stepIndex = 0;
  private _stepPhase: 'idle' | 'turn' | 'walk' | 'jump' = 'idle';
  private _stepProgress = 0;
  private _jumpDuration = 1.1;
  private _jumpStart: NavNode | undefined;
  private _jumpEnd: NavNode | undefined;
  private readonly supportHeight?: ZuckerwatteHeight;
  private _groundSpeed = 0;
  private returningToWaypoint = false;
  private floorProbe = false;
  public floorMotion?: ZuckerwatteFloorMotion;
  private _groomCooldown = 0;
  private _sleepShiftAt = 0;

  // Per-node cooldowns (seconds) to avoid repetitive back-and-forth pacing
  private readonly _nodeCooldowns = new Map<string, number>();
  private _rngState = Math.floor(Math.random() * 0x100000000);

  // Ground speed also advances the animation cycle.
  private readonly _walkSpeed = 0.28; // m/s calm housecat stroll
  private readonly _turnSpeed = 4.6;  // rad/s natural turning speed

  // Reusable scratch vector (zero GC pressure!)
  private readonly _tmpJumpPos = new THREE.Vector3();
  private _lastInteractionAction: LiliAction = 'idle';
  private _laserTarget: THREE.Vector3 | null = null;
  private _activeTrick: CatTrickId | null = null;

  public timePhase: TimePhase = 'afternoon';
  public lastWake?: CatWake;
  private firstUpdate = true;
  private peekTime = 0;
  private toyCooldown = 0;
  private previousArrival?: string;
  private restFit?: RestFit;
  private aligningToRest = false;

  constructor(initialNodeId = 'bed_foot', supportHeight?: ZuckerwatteHeight) {
    this.supportHeight = supportHeight;
    const start = getNavNode(initialNodeId) ?? LILI_NAV_NODES[0];
    this.currentNodeId = start.id;
    this.targetNodeId = start.id;
    this._preferredRestNodeId = start.id;
    this._roomX = start.x;
    this._roomY = this.heightAt(start.surface, start.x, start.z, start.y);
    this._roomZ = start.z;
    this.yaw = start.restYaw ?? -2.35;
    this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
    this._activityTimer = 12 + this.rand() * 10;
  }

  private heightAt(surface: LiliSurfaceType, x: number, z: number, fallback: number): number {
    return this.supportHeight?.(surface, roomToWorldX(x), roomToWorldZ(z)) ?? fallback;
  }

  public getContactHeight(x: number, z: number): number | undefined {
    const surface = this._stepPhase === 'jump' && this._stepProgress >= JUMP_FRONT_CONTACT
      ? this._jumpEnd?.surface ?? this.currentSurface : this.currentSurface;
    return this.supportHeight?.(surface, x, z);
  }

  public getSocialContext(anim: LiliAnimationStateMachine): LiliSocialContext {
    return {
      stationary: this._stepPhase === 'idle',
      walking: this._stepPhase === 'walk',
      sleeping: this.activity === 'sleeping' || anim.state === 'sleep',
      comfortable: this.comfort > .58 || this.activity === 'lying',
      playful: this.curiosity > .63 && this.energy > .68,
      occupied: this.activity === 'window_watching' || this.activity === 'grooming' || this.activity === 'scratching'
        || anim.state === 'yawn' || anim.state === 'wake_stretch',
    };
  }

  /** Fast deterministic-friendly PRNG with organic variance */
  private rand(): number {
    this._rngState = (this._rngState * 1664525 + 1013904223) >>> 0;
    return this._rngState / 4294967296;
  }

  public get activePath(): NavPathStep[] {
    return this._path;
  }

  public get stationary(): boolean { return this._stepPhase === 'idle'; }

  public get currentStepIndex(): number {
    return this._stepIndex;
  }

  public get routeYaw(): number | undefined {
    const step = this._path[this._stepIndex];
    if (!step || this._stepPhase === 'idle') {
      return this.activity === 'window_watching' ? angleDiff(this.yaw, Math.PI / 2) : undefined;
    }
    const ahead = this._path[this._stepIndex + 1];
    const dx = step.to.x - this._roomX;
    const dz = step.to.z - this._roomZ;
    // Look into the next bend before the paws arrive at the corner.
    if (ahead?.kind === 'walk' && this._stepPhase === 'walk') {
      const lead = .50 * (1 - clamp01(Math.hypot(dx, dz) / .32));
      return angleDiff(this.yaw, dirToYaw(dx + (ahead.to.x - step.to.x) * lead,
        dz + (ahead.to.z - step.to.z) * lead));
    }
    return angleDiff(this.yaw, dirToYaw(dx, dz));
  }

  public get wakeProgress(): number {
    return this.peekTime > 0 ? Math.sin(Math.PI * (1 - this.peekTime / 2.4)) * .64
      : this.activity === 'sleeping' ? clamp01(1 - this._activityTimer / 1.65) : 0;
  }

  public get currentSurface(): LiliSurfaceType {
    return getNavNode(this.currentNodeId)?.surface ?? 'floor';
  }

  /** Command Lili to autonomously walk & jump to a specific room node (used by UI buttons or dev testing) */
  public commandGoToNode(nodeId: string, arrivalActivity?: LiliActivity): boolean {
    const goal = getNavNode(nodeId);
    if (!goal) return false;
    this.restFit = undefined;
    this.aligningToRest = false;

    // Finish the active segment before replanning so all paths start at a real waypoint.
    const activeStep = this._stepPhase === 'walk' || this._stepPhase === 'jump'
      ? this._path[this._stepIndex] : undefined;
    const startId = activeStep?.to.id ?? this.currentNodeId;

    if (startId === nodeId && this._stepPhase === 'idle') {
      this._postArrivalActivity = null;
      this.enterArrivalActivity(goal, arrivalActivity);
      this._applyArrivalPose = true;
      return true;
    }

    const planned = findNavPath(startId, nodeId);
    if (!planned || (!activeStep && planned.length === 0)) return false;

    if (activeStep) {
      this._path = [activeStep, ...planned];
      this._stepIndex = 0;
    } else {
      this._path = planned;
      this._stepIndex = 0;
      this._stepPhase = 'turn';
      this._stepProgress = 0;
    }

    this.targetNodeId = nodeId;
    this._postArrivalActivity = arrivalActivity ?? null;
    this.activity =
      goal.surface === 'window' || arrivalActivity === 'exploring'
        ? 'exploring'
        : 'moving_to_rest';
    return true;
  }

  /** Deliberately aims at furniture using the normal floor gait for dev verification. */
  public probeFloorWalk(x: number, z: number): boolean {
    const from = getNavNode(this.currentNodeId);
    if (!import.meta.env.DEV || !this.floorMotion || from?.surface !== 'floor' || this._stepPhase !== 'idle') return false;
    this.floorProbe = true;
    this._path = [{ from, to: { ...from, x, z }, kind: 'walk', arcClearance: 0 }];
    this._stepIndex = 0;
    this._stepPhase = 'turn';
    this._groundSpeed = 0;
    this._postArrivalActivity = 'standing_observing';
    this.activity = 'moving_to_rest';
    return true;
  }

  /** Maps spot selector ('bed' | 'armchair' | 'window' | 'rug') to real autonomous navigation */
  public commandGoToLegacySpot(spot: LiliSpot): boolean {
    if (spot === 'bed') return this.commandGoToNode('bed_foot', 'lying');
    if (spot === 'armchair') return this.commandGoToNode('chair_seat', 'lying');
    if (spot === 'rug') return this.commandGoToNode('floor_center', 'sitting_observing');
    return this.commandGoToNode('window_sill', 'window_watching');
  }

  public setLaserTarget(target: THREE.Vector3 | null): void {
    this._laserTarget = target;
  }

  public setActiveTrick(trick: CatTrickId | null): void {
    this._activeTrick = trick;
  }

  /** Returns closest legacy spot category for camera framing compatibility */
  public getNearestLegacySpot(): LiliSpot {
    const surf = this.currentSurface;
    if (surf === 'bed') return 'bed';
    if (surf === 'window') return 'window';
    if (surf === 'floor') return 'rug';
    return 'armchair';
  }

  public getStatusLine(anim?: LiliAnimationStateMachine): string {
    if (this._lastInteractionAction === 'pet') return 'Purring softly against your hand.';
    if (this._lastInteractionAction === 'feed') return 'Munching salmon kibble from the ceramic bowl.';
    if (this._lastInteractionAction === 'play') return 'Wiggling and batting the rolling ochre yarn ball.';
    if (this._lastInteractionAction === 'laser') return 'Locked onto the red laser dot! Move cursor or tap floor.';
    if (this._lastInteractionAction === 'trick' && this._activeTrick) {
      return CAT_TRICKS[this._activeTrick].statusLine;
    }
    switch (this.activity) {
      case 'sleeping':
        if (this.aligningToRest || anim?.state === 'settle_sleep') return 'Getting comfortable.';
        if (this.peekTime > 0) return 'Sleepily opening her eyes.';
        return 'Sleeping peacefully.';
      case 'lying':
        return 'Resting peacefully.';
      case 'standing_observing':
        return 'Standing quietly and listening.';
      case 'sitting_observing':
        return 'Sitting quietly and watching the room.';
      case 'grooming':
        return 'Carefully grooming her paws and cheeks.';
      case 'scratching':
        return 'Scratching behind an ear.';
      case 'investigating':
        return 'Following a scent nearby.';
      case 'playing':
        return 'Batting the yarn ball.';
      case 'waking':
        return 'Lifting her head and looking around.';
      case 'stretching':
        return 'Waking up with a long, cozy stretch.';
      case 'yawning':
        return 'Letting out a sleepy yawn.';
      case 'window_watching':
        return 'Watching the Frankfurt rooftops.';
      case 'exploring':
        return 'Strolling curiously around the room.';
      case 'moving_to_rest':
        return 'Heading over to a cozy spot to rest.';
    }
  }

  public getDebugSnapshot(anim: LiliAnimationStateMachine): LiliBehaviorSnapshot {
    return {
      activity: this.activity,
      lastWake: this.lastWake,
      timePhase: this.timePhase,
      animState: anim.state,
      temperament: this.social.temperament,
      purrLevel: this.social.purrLevel,
      energy: Number(this.energy.toFixed(2)),
      curiosity: Number(this.curiosity.toFixed(2)),
      restlessness: Number(this.restlessness.toFixed(2)),
      comfort: Number(this.comfort.toFixed(2)),
      currentNodeId: this.currentNodeId,
      targetNodeId: this.targetNodeId,
      surface: this.currentSurface,
      stepKind: this._stepPhase,
      remainingSteps: Math.max(0, this._path.length - this._stepIndex),
      statusLine: this.getStatusLine(anim),
    };
  }

  /**
   * Advances Lili's autonomous needs, navigation, jumping, and animation commands.
   * Always runs cleanly regardless of camera viewport or UI overlay state.
   */
  public update(
    dt: number,
    anim: LiliAnimationStateMachine,
    interactionAction: LiliAction,
    reduced: boolean,
    socialEnabled = true
  ): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (safeDt <= 0) return;

    // 1. Decay per-node visit cooldowns
    for (const [id, cd] of this._nodeCooldowns) {
      if (cd <= safeDt) this._nodeCooldowns.delete(id);
      else this._nodeCooldowns.set(id, cd - safeDt);
    }

    // 2. Update internal feline needs continuously
    this._groomCooldown = Math.max(0, this._groomCooldown - safeDt);
    this.updateNeeds(safeDt);
    this.peekTime = Math.max(0, this.peekTime - safeDt);
    this.toyCooldown = Math.max(0, this.toyCooldown - safeDt);
    if (this.firstUpdate) {
      this.firstUpdate = false;
      const chance = this.timePhase === 'midnight' ? .74 : this.timePhase === 'twilight' ? .48 : .22;
      if (!reduced && this.activity === 'lying' && this.rand() < chance) {
        this.activity = 'sleeping';
        this.applyActivityAnimation('sleeping', anim);
      }
    }

    if (this._applyArrivalPose) {
      this._applyArrivalPose = false;
      this.applyActivityAnimation(this.activity, anim);
    }

    const context = this.getSocialContext(anim);
    this.social.update(safeDt, context, socialEnabled && interactionAction === 'idle', reduced);
    anim.setSocialReaction(this.social.reaction);

    // 3. Respect visitor interactions (Pet / Feed / Play / Laser / Trick) without resetting location!
    if (interactionAction !== 'idle') {
      if (this._stepPhase !== 'jump') {
        if (interactionAction === 'laser' && this._laserTarget && !reduced) {
          this._path = [];
          this._stepPhase = 'idle';
          this.aligningToRest = false;
          this.activity = 'playing';
          const dx = this._laserTarget.x - this.worldPos.x;
          const dz = this._laserTarget.z - this.worldPos.z;
          const dist = Math.hypot(dx, dz);
          const desiredYaw = dist > 0.04 ? dirToYaw(dx, dz) : this.yaw;
          const yawErr = angleDiff(this.yaw, desiredYaw);
          this.yaw += Math.sign(yawErr) * Math.min(Math.abs(yawErr), safeDt * 6.8);
          anim.setLaserAim(angleDiff(this.yaw, desiredYaw), dist);

          // If on the floor, sprint/trot right after the live red laser dot while obeying furniture collisions!
          if (this.currentSurface === 'floor' && dist > 0.34 && Math.abs(yawErr) < 0.85) {
            const chaseSpeed = Math.min(0.56, 0.28 + dist * 0.32);
            const stepDist = Math.min(dist - 0.26, chaseSpeed * safeDt);
            const stepX = (dx / dist) * stepDist;
            const stepZ = (dz / dist) * stepDist;
            const resolved = this.floorMotion?.(this.worldPos, stepX, stepZ, this.yaw);
            if (resolved) {
              if (!resolved.blocked) {
                this.worldPos.x += resolved.dx;
                this.worldPos.z += resolved.dz;
                this.worldPos.y = resolved.height;
                this._roomX += resolved.dx;
                this._roomZ += resolved.dz;
                this._roomY = resolved.height;
                this._groundSpeed = chaseSpeed;
                anim.setWalkSpeed(chaseSpeed);
                if (anim.state !== 'walk') anim.setState('walk', { blendDuration: 0.16 });
              } else {
                this._groundSpeed = 0;
                anim.setWalkSpeed(0);
                if (anim.state === 'walk') anim.setState('stand', { blendDuration: 0.2 });
              }
            } else {
              // Safe open-rug bounds fallback when Rapier floor physics is still initializing
              const nextRoomX = Math.max(1.35, Math.min(3.85, this._roomX + stepX));
              const nextRoomZ = Math.max(1.55, Math.min(3.45, this._roomZ + stepZ));
              const moved = Math.hypot(nextRoomX - this._roomX, nextRoomZ - this._roomZ);
              if (moved > 0.001) {
                this._roomX = nextRoomX;
                this._roomZ = nextRoomZ;
                this._roomY = this.heightAt('floor', nextRoomX, nextRoomZ, getFloorSurfaceY(nextRoomX, nextRoomZ));
                this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
                this._groundSpeed = chaseSpeed;
                anim.setWalkSpeed(chaseSpeed);
                if (anim.state !== 'walk') anim.setState('walk', { blendDuration: 0.16 });
              } else {
                this._groundSpeed = 0;
                anim.setWalkSpeed(0);
                if (anim.state === 'walk') anim.setState('stand', { blendDuration: 0.2 });
              }
            }
          } else {
            this._groundSpeed = 0;
            anim.setWalkSpeed(0);
            if (anim.state === 'walk') anim.setState('stand', { blendDuration: 0.22 });
          }
          this._lastInteractionAction = interactionAction;
          return;
        }

        // Playful rapid celebratory spin during 3 AM Zoomies crab-hop!
        if (interactionAction === 'trick' && this._activeTrick === 'zoomies' && !reduced) {
          const tt = anim.trickTime;
          if (tt > 0.35 && tt < 1.85) {
            this.yaw += safeDt * 4.4;
          }
        }

        // Pause walking if visitor interacts with Lili (never cancel mid-air jump!)
        if (this._stepPhase === 'walk' || this._stepPhase === 'turn') {
          this._groundSpeed = 0;
          anim.setWalkSpeed(0);
        }
        if ((interactionAction === 'play' || interactionAction === 'feed' || interactionAction === 'trick' || interactionAction === 'laser') && (this.activity === 'sleeping' || this.activity === 'lying')) {
          this.activity = interactionAction === 'play' || interactionAction === 'laser' ? 'playing' : 'sitting_observing';
          this.aligningToRest = false;
          this.energy = Math.max(this.energy, 0.55);
          this._activityTimer = Math.max(this._activityTimer, 10);
        }
        this._lastInteractionAction = interactionAction;
        return;
      }
    } else if (this._lastInteractionAction !== 'idle') {
      const wasLaser = this._lastInteractionAction === 'laser';
      this._lastInteractionAction = 'idle';
      this._groundSpeed = 0;
      anim.setWalkSpeed(0);
      if (wasLaser && this.currentSurface === 'floor') {
        // Snap logical nearest floor node so future autonomous navigation starts cleanly
        let bestId = this.currentNodeId;
        let bestDist = Infinity;
        for (const node of LILI_NAV_NODES) {
          if (node.surface !== 'floor') continue;
          const d = Math.hypot(node.x - this._roomX, node.z - this._roomZ);
          if (d < bestDist) {
            bestDist = d;
            bestId = node.id;
          }
        }
        this.currentNodeId = bestId;
        this.targetNodeId = bestId;
      }
      this._activityTimer = Math.max(this._activityTimer, 6);
    }

    // Finish an airborne step before settling when the motion preference changes.
    if (reduced && this._stepPhase !== 'jump') {
      if (anim.state === 'jump') anim.setState('lie');
      return;
    }

    // 4. Advance active movement/jump path if navigating
    if (this._stepPhase !== 'idle' && this._stepIndex < this._path.length) {
      this.updateNavigationStep(safeDt, anim);
      return;
    }

    // 5. Stationary activity execution & smooth alignment toward natural resting yaw
    const curNode = getNavNode(this.currentNodeId);
    if (this.aligningToRest && this.restFit && this.activity === 'sleeping') {
      const remaining = angleDiff(this.yaw, this.restFit.yaw);
      this.yaw += Math.sign(remaining) * Math.min(Math.abs(remaining), safeDt * 1.55);
      if (Math.abs(remaining) < .035) {
        this.aligningToRest = false;
        this.settleToSleep(anim, this.restFit);
      }
      return;
    }
    if (curNode?.restYaw !== undefined && this.activity !== 'exploring' && this.activity !== 'sleeping') {
      const diff = angleDiff(this.yaw, curNode.restYaw);
      // Let the landing or seated weight transfer finish before reorienting toward the room.
      const settle = clamp01((anim.stateTime - .30) / .75);
      this.yaw += diff * -Math.expm1(-1.32 * safeDt * settle);
    }

    if (this.social.takeRetreat()) {
      // Only dispatch at a settled node. Navigation owns all subsequent steps, including jumps.
      const here = this.currentNodeId;
      const edges = getAllNavEdges().filter(edge => edge.from === here || edge.to === here);
      const next = edges.find(edge => edge.kind === 'walk') ?? edges[0];
      if (next && this.commandGoToNode(next.from === here ? next.to : next.from)) return;
    }
    if (this.social.restingWithVisitor) return;
    this._activityTimer -= safeDt;
    if (this.activity === 'sleeping' && anim.state === 'sleep' && this._sleepShiftAt > 0 && this._activityTimer <= this._sleepShiftAt) {
      this._sleepShiftAt = 0;
      if (curNode) {
        const fits = findRestFits(curNode, this.worldPos.x, this.worldPos.z, this.yaw, this.supportHeight, false);
        // Only roll between the pair with a contact-staged transition. A
        // new resting orientation requires getting up and planting feet.
        const next = anim.sleepPosture === 'curled' ? 'side' : anim.sleepPosture === 'side' ? 'curled' : undefined;
        const fit = next && fits.find(candidate => candidate.posture === next);
        if (fit) anim.setSleepPosture(fit.posture);
      }
    }
    if (this._activityTimer <= 0) {
      this.chooseNextBehavior(anim);
    }
  }

  private updateNeeds(dt: number): void {
    const surfaceComfort = SURFACE_COMFORT[this.currentSurface];
    const isMoving = this._stepPhase === 'walk' || this._stepPhase === 'jump';

    if (this.activity === 'sleeping') {
      this.energy = clamp01(this.energy + dt * 0.018);
      this.curiosity = clamp01(this.curiosity + dt * 0.006);
      this.restlessness = clamp01(this.restlessness + dt * 0.004);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.25);
    } else if (this.activity === 'lying' || this.activity === 'grooming') {
      this.energy = clamp01(this.energy + dt * 0.009);
      this.curiosity = clamp01(this.curiosity + dt * 0.008);
      this.restlessness = clamp01(this.restlessness + dt * 0.007);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.2);
    } else if (this.activity === 'window_watching') {
      this.energy = clamp01(this.energy + dt * 0.004);
      this.curiosity = clamp01(this.curiosity - dt * 0.018);
      this.restlessness = clamp01(this.restlessness + dt * 0.008);
      this.comfort = clamp01(this.comfort + (surfaceComfort - this.comfort) * dt * 0.15);
    } else if (isMoving) {
      this.energy = clamp01(this.energy - dt * (this._stepPhase === 'jump' ? 0.032 : 0.015));
      this.curiosity = clamp01(this.curiosity - dt * 0.012);
      this.restlessness = clamp01(this.restlessness - dt * 0.035);
      this.comfort = clamp01(this.comfort - dt * 0.005);
    } else {
      // sitting_observing, stretching, yawning
      this.energy = clamp01(this.energy + dt * 0.002);
      this.curiosity = clamp01(this.curiosity + dt * 0.004);
      this.restlessness = clamp01(this.restlessness + dt * 0.009);
    }
  }

  private updateNavigationStep(dt: number, anim: LiliAnimationStateMachine): void {
    const step = this._path[this._stepIndex];
    if (!step) {
      this._stepPhase = 'idle';
      return;
    }

    const dx = step.to.x - this._roomX;
    const dz = step.to.z - this._roomZ;
    const desiredYaw = dirToYaw(dx, dz);

    // Phase A: Smooth natural turn toward destination before jumping or walking far off-angle
    if (this._stepPhase === 'turn') {
      const diff = angleDiff(this.yaw, desiredYaw);
      if (anim.state === 'sleep' || anim.state === 'settle_sleep') {
        anim.setState('wake_rise', { blendDuration: .24, returnState: 'stand' });
      }
      if (anim.state === 'wake_rise' && anim.stateTime < .78) return;
      if (anim.state === 'lie' || anim.state === 'sit') {
        anim.setState('wake_rise', { blendDuration: .24, returnState: 'stand' });
        return;
      }
      anim.setState('stand', { blendDuration: .34 });
      if (Math.abs(diff) < 0.035) {
        this.yaw = desiredYaw;
        this._stepProgress = 0;
        if (step.kind === 'jump') {
          const dist = Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z);
          this._jumpStart = { ...step.from, y: this._roomY };
          this._jumpEnd = { ...step.to, y: this.heightAt(step.to.surface, step.to.x, step.to.z, step.to.y) };
          this._jumpDuration = jumpFlightTime(this._jumpStart.y, this._jumpEnd.y, dist, step.arcClearance)
            / (JUMP_FRONT_CONTACT - JUMP_RELEASE);
          this._stepPhase = 'jump';
          anim.setState('jump', { blendDuration: 0.16 });
          anim.setJumpPhase(0, 0);
        } else {
          this._stepPhase = 'walk';
          anim.setWalkSpeed(0);
          anim.setState('walk', { blendDuration: 0.36 });
        }
      } else {
        this.yaw += this._turnSpeed * Math.tanh(diff * 1.65) * dt;
      }
      return;
    }

    // Phase B: Ground travel and the four-beat gait use the same distance per frame.
    if (this._stepPhase === 'walk') {
      const dist = Math.hypot(dx, dz);
      if (dist < 1e-5) {
        this.completeCurrentStep(step, anim);
        return;
      }

      const diff = angleDiff(this.yaw, desiredYaw);
      this.yaw += this._turnSpeed * Math.tanh(diff * 1.65) * dt;
      const alignFactor = Math.max(0.35, Math.cos(Math.min(Math.PI / 2, Math.abs(diff))));

      const next = this._path[this._stepIndex + 1];
      const corner = next?.kind === 'walk'
        ? Math.abs(angleDiff(desiredYaw, dirToYaw(next.to.x - step.to.x, next.to.z - step.to.z)))
        : Math.PI;
      // Keep momentum on straight paths and brake in advance of a sharp turn, jump, or stop.
      const exitSpeed = corner > 1.05 ? 0 : this._walkSpeed * Math.cos(corner);
      const acceleration = targetAcceleration(this._groundSpeed, exitSpeed);
      const brakingSpeed = Math.sqrt(exitSpeed ** 2 + 2 * acceleration * dist);
      const targetSpeed = Math.min(this._walkSpeed * alignFactor, brakingSpeed);
      const speedChange = Math.max(-acceleration * dt, Math.min(acceleration * dt, targetSpeed - this._groundSpeed));
      const moveDist = Math.min(dist, (this._groundSpeed + speedChange * 0.5) * dt);
      this._groundSpeed += speedChange;
      const requestedX = dx / dist * moveDist;
      const requestedZ = dz / dist * moveDist;
      const floorWalk = step.from.surface === 'floor' && step.to.surface === 'floor';
      const resolved = floorWalk ? this.floorMotion?.(this.worldPos, requestedX, requestedZ, this.yaw) : null;
      const movedX = resolved?.dx ?? requestedX;
      const movedZ = resolved?.dz ?? requestedZ;
      anim.setWalkSpeed((resolved ? Math.hypot(movedX, movedZ) : moveDist) / dt);
      anim.setState('walk', { blendDuration: 0.36 });

      this._roomX += movedX;
      this._roomZ += movedZ;

      // Exact surface contact: smooth rug contour on floor, exact height lerp on elevated surfaces (e.g. bed)
      if (floorWalk) {
        this._roomY = resolved?.height ??
          this.heightAt('floor', this._roomX, this._roomZ, getFloorSurfaceY(this._roomX, this._roomZ));
      } else {
        const total = Math.max(0.01, Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z));
        const frac = clamp01(1 - (dist - moveDist) / total);
        const fallback = step.from.y + (step.to.y - step.from.y) * frac;
        this._roomY = this.heightAt(step.to.surface, this._roomX, this._roomZ, fallback);
      }

      this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
      if (resolved?.blocked) {
        this._groundSpeed = 0;
        const stopHere = this.floorProbe || this.returningToWaypoint;
        this.floorProbe = false;
        this.returningToWaypoint = !stopHere;
        this._stepIndex = 0;
        this.targetNodeId = step.from.id;
        this._postArrivalActivity = 'standing_observing';
        if (stopHere) {
          this._path = [];
          this._stepPhase = 'idle';
          this.enterArrivalActivity(step.from, 'standing_observing', anim);
        } else {
          // A blocked graph edge must never be treated as reached or launch a queued jump.
          this._path = [{ from: step.from, to: step.from, kind: 'walk', arcClearance: 0 }];
          this._stepPhase = 'turn';
        }
      } else if (moveDist === dist) {
        this.completeCurrentStep(step, anim);
      }
      return;
    }

    // Phase C: Multi-phase parabolic feline jump (crouch -> takeoff -> flight -> front-paw touchdown -> recovery)
    if (this._stepPhase === 'jump') {
      const from = this._jumpStart ?? step.from;
      const to = this._jumpEnd ?? step.to;
      this._stepProgress += dt / this._jumpDuration;
      const u = Math.min(1, this._stepProgress);

      // Keep facing straight toward landing target
      const travelYaw = dirToYaw(step.to.x - step.from.x, step.to.z - step.from.z);
      const align = THREE.MathUtils.smoothstep(u, .44, JUMP_FRONT_CONTACT - .01);
      const heading = step.to.landingYaw === undefined ? travelYaw
        : travelYaw + angleDiff(travelYaw, step.to.landingYaw) * align;
      const diff = angleDiff(this.yaw, heading);
      const turnSpeed = step.to.landingYaw === undefined ? this._turnSpeed : 8.6;
      this.yaw += Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, diff));

      const takeoffU = JUMP_RELEASE;
      const landU = JUMP_FRONT_CONTACT;

      if (u < takeoffU) {
        // Coiled crouch & aim at takeoff point
        this._roomX = step.from.x;
        this._roomY = from.y;
        this._roomZ = step.from.z;
        this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
        const aimPitch = Math.atan2(
          to.y - from.y + step.arcClearance * 0.5,
          Math.max(0.3, Math.hypot(step.to.x - step.from.x, step.to.z - step.from.z))
        );
        anim.setJumpPhase(u, aimPitch);
      } else if (u < landU) {
        // Natural airborne parabolic trajectory clearing furniture edges!
        const flight = (u - takeoffU) / (landU - takeoffU);
        // Ease the takeoff and landing along the existing clearance arc.
        const airU = flight * 0.4 + flight * flight * (3 - 2 * flight) * 0.6;
        const pitch = sampleJumpArc(from, to, step.arcClearance, airU, this._tmpJumpPos);
        this.worldPos.copy(this._tmpJumpPos);
        this._roomX = step.from.x + (step.to.x - step.from.x) * airU;
        this._roomY = this._tmpJumpPos.y;
        this._roomZ = step.from.z + (step.to.z - step.from.z) * airU;
        anim.setJumpPhase(u, pitch);
      } else {
        // Front-paw landing & hind-leg recovery firmly on target surface!
        this._roomX = step.to.x;
        this._roomY = to.y;
        this._roomZ = step.to.z;
        this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));
        anim.setJumpPhase(u, 0);
      }

      if (u >= 1) {
        this.completeCurrentStep(step, anim);
      }
    }
  }

  private completeCurrentStep(step: NavPathStep, anim: LiliAnimationStateMachine): void {
    this.returningToWaypoint = false;
    this.floorProbe = false;
    this.previousArrival = this.currentNodeId;
    this.currentNodeId = step.to.id;
    this._roomX = step.to.x;
    if (!this.floorMotion || step.kind !== 'walk' || step.from.surface !== 'floor' || step.to.surface !== 'floor') {
      this._roomY = this.heightAt(step.to.surface, step.to.x, step.to.z, step.to.y);
    }
    this._roomZ = step.to.z;
    this.worldPos.set(roomToWorldX(this._roomX), this._roomY, roomToWorldZ(this._roomZ));

    this._stepIndex += 1;
    this._stepProgress = 0;

    if (this._stepIndex < this._path.length) {
      const next = this._path[this._stepIndex];
      if (next.kind === 'jump') {
        this._stepPhase = 'turn';
        this._groundSpeed = 0;
      } else {
        const dx = next.to.x - this._roomX;
        const dz = next.to.z - this._roomZ;
        const ang = Math.abs(angleDiff(this.yaw, dirToYaw(dx, dz)));
        this._stepPhase = ang > 1.05 ? 'turn' : 'walk';
        if (this._stepPhase === 'turn') this._groundSpeed = 0;
      }
      return;
    }

    // Reached final destination.
    this._groundSpeed = 0;
    this._path = [];
    this._stepIndex = 0;
    this._stepPhase = 'idle';
    this._nodeCooldowns.set(step.to.id, 38 + this.rand() * 24);
    const desired = this._postArrivalActivity;
    this._postArrivalActivity = null;
    this.enterArrivalActivity(step.to, desired ?? undefined, anim);
  }

  private enterArrivalActivity(
    node: NavNode,
    override?: LiliActivity,
    anim?: LiliAnimationStateMachine
  ): void {
    const chosen: LiliActivity =
      override ??
      (node.surface === 'window'
        ? 'window_watching'
        : node.surface === 'bed' || node.surface === 'chair' || node.surface === 'stool'
          ? this.energy < 0.48
            ? 'sleeping'
            : this.rand() < 0.62
              ? 'lying'
              : this._groomCooldown === 0 ? 'grooming' : 'lying'
          : this.rand() < 0.55
            ? 'sitting_observing'
            : 'lying');

    this.activity = chosen;
    if (anim) this.applyActivityAnimation(chosen, anim);
  }

  private planSleep(anim: LiliAnimationStateMachine): void {
    const node = getNavNode(this.currentNodeId);
    if (!node) return;
    const fits = findRestFits(node, this.worldPos.x, this.worldPos.z, node.restYaw ?? this.yaw, this.supportHeight);
    const fit = fits.map(candidate => ({ candidate, rank: candidate.cost + this.rand() * .28 }))
      .sort((a, b) => a.rank - b.rank)[0]?.candidate;
    if (!fit) {
      if (node.surface !== 'window') {
        for (const id of ['bed_mid', 'floor_center']) {
          const refuge = getNavNode(id);
          if (!refuge || refuge.id === node.id) continue;
          if (findRestFits(refuge, roomToWorldX(refuge.x), roomToWorldZ(refuge.z),
            refuge.restYaw ?? this.yaw, this.supportHeight).length && this.commandGoToNode(id, 'sleeping')) return;
        }
      }
      this.activity = node.surface === 'window' ? 'window_watching' : 'sitting_observing';
      this.applyActivityAnimation(this.activity, anim);
      return;
    }
    this.restFit = fit;
    if (Math.abs(angleDiff(this.yaw, fit.yaw)) > .05) {
      this.aligningToRest = true;
      anim.setState('stand');
    } else {
      this.settleToSleep(anim, fit);
    }
  }

  private settleToSleep(anim: LiliAnimationStateMachine, fit: RestFit): void {
    anim.setSleepPosture(fit.posture);
    anim.setState('settle_sleep', { blendDuration: .60 });
  }

  private applyActivityAnimation(act: LiliActivity, anim?: LiliAnimationStateMachine): void {
    switch (act) {
      case 'sleeping': {
        const [min, max] = CAT_ROUTINE[this.timePhase].nap;
        this._activityTimer = SETTLE_SLEEP_DURATION + min + this.rand() * (max - min);
        this._sleepShiftAt = this.rand() < .58 ? this._activityTimer * (.42 + this.rand() * .28) : 0;
        if (anim) this.planSleep(anim);
        break;
      }
      case 'lying':
        this._activityTimer = 18 + this.rand() * 18;
        anim?.setState('lie', { blendDuration: 0.6 });
        break;
      case 'standing_observing':
        this._activityTimer = 4 + this.rand() * 4;
        anim?.setState('stand', { blendDuration: 0.45 });
        break;
      case 'sitting_observing':
        this._activityTimer = 9 + this.rand() * 9;
        anim?.setState('sit', { blendDuration: 0.45 });
        break;
      case 'window_watching':
        this._activityTimer = 16 + this.rand() * 14;
        anim?.setState(this.rand() < 0.65 ? 'sit' : 'lie', { blendDuration: 0.5 });
        break;
      case 'grooming':
        this._activityTimer = 6.5 + this.rand() * 3.5;
        this._groomCooldown = 48 + this.rand() * 23;
        anim?.setState('groom', { blendDuration: 0.48, returnState: anim.state === 'lie' ? 'lie' : 'sit' });
        break;
      case 'scratching':
        this._activityTimer = 3.48 + this.rand() * .28;
        this._groomCooldown = 58 + this.rand() * 28;
        anim?.setState('scratch', { blendDuration: .40, returnState: 'sit' });
        break;
      case 'investigating':
        this._activityTimer = 4.1 + this.rand() * 1.15;
        anim?.setState('sniff', { blendDuration: .32, returnState: 'stand' });
        break;
      case 'stretching':
        this._activityTimer = WAKE_STRETCH_DURATION - .34;
        anim?.setState('wake_stretch', { blendDuration: 0.55, returnState: 'sit' });
        break;
      case 'yawning':
        this._activityTimer = 3.2;
        anim?.setState('yawn', { blendDuration: 0.32, returnState: anim.state === 'lie' ? 'lie' : 'sit' });
        break;
      default:
        this._activityTimer = 8;
        anim?.setState('sit', { blendDuration: 0.45 });
        break;
    }
  }

  /**
   * Weighted autonomous behavior decision engine.
   * Strongly favors cozy resting, grooming, and quiet observation over restless constant wandering.
   */
  private chooseNextBehavior(anim: LiliAnimationStateMachine): void {
    const curNode = getNavNode(this.currentNodeId);
    const surf = curNode?.surface ?? 'floor';

    if (this.activity === 'sleeping') {
      const current = curNode && findRestFits(curNode, this.worldPos.x, this.worldPos.z, this.yaw, this.supportHeight, false);
      const alternate = anim.sleepPosture === 'curled' ? 'side' : anim.sleepPosture === 'side' ? 'curled' : undefined;
      const roll = alternate && current && current.some(fit => fit.posture === alternate) ? alternate : undefined;
      const compact = surf === 'stool' || surf === 'chair' || surf === 'window';
      const wake = chooseCatWake(this.rand(), this.timePhase, this.energy, compact, Boolean(roll), this.lastWake);
      this.lastWake = wake;
      if (wake === 'peek' || wake === 'reposition') {
        this._activityTimer = 45 + this.rand() * 120;
        this.peekTime = 2.4;
        if (wake === 'reposition' && roll) anim.setSleepPosture(roll);
        return;
      }
      if (wake === 'leave') {
        const edges = getAllNavEdges().filter(edge => edge.from === this.currentNodeId || edge.to === this.currentNodeId);
        const edge = edges.find(edge => edge.kind === 'walk') ?? edges[0];
        if (edge && this.commandGoToNode(edge.from === this.currentNodeId ? edge.to : edge.from, 'standing_observing')) return;
      }
      if (wake === 'stretch') {
        this.activity = 'stretching';
        this.applyActivityAnimation('stretching', anim);
        return;
      }
      this.activity = wake === 'yawn' ? 'yawning' : 'waking';
      this._activityTimer = wake === 'yawn' ? 3.6 : 6 + this.rand() * 9;
      anim.setState(wake === 'yawn' ? 'yawn' : 'lie', { blendDuration: .95, returnState: 'lie' });
      return;
    }

    // After waking stretch, often yawn or settle calmly before deciding to walk
    if (this.activity === 'stretching') {
      const walk = getAllNavEdges().find(edge => edge.kind === 'walk' &&
        (edge.from === this.currentNodeId || edge.to === this.currentNodeId));
      if (walk && this.rand() < .55 && this.commandGoToNode(
        walk.from === this.currentNodeId ? walk.to : walk.from, 'sitting_observing',
      )) return;
      const next: LiliActivity = this.rand() < 0.38 ? 'yawning' : 'sitting_observing';
      this.activity = next;
      this.applyActivityAnimation(next, anim);
      return;
    }

    if (this.activity === 'investigating') {
      this.activity = this.rand() < .72 ? 'sitting_observing' : 'standing_observing';
      this.applyActivityAnimation(this.activity, anim);
      return;
    }

    if (this.activity === 'grooming' || this.activity === 'scratching') {
      this.activity = anim.state === 'lie' ? 'lying' : 'sitting_observing';
      this.applyActivityAnimation(this.activity, anim);
      return;
    }

    if (this.activity === 'window_watching' && this.rand() < .52) {
      this._activityTimer = 15 + this.rand() * 12;
      anim.setState(anim.state === 'lie' ? 'sit' : 'lie', { blendDuration: .72 });
      return;
    }

    // Build weighted options based on internal needs + current surface
    const routine = CAT_ROUTINE[this.timePhase];
    const options: { id: string; weight: number; run: () => void }[] = [];

    // 1. Stay & curl up to sleep (high weight on cozy surfaces or when energy is low)
    if (surf === 'bed' || surf === 'chair' || surf === 'stool') {
      const sleepW = (1.1 - this.energy) * 3.2 + (surf === 'bed' ? 1.4 : 0.9);
      options.push({
        id: 'sleep_here',
        weight: Math.max(0.2, sleepW * routine.sleep),
        run: () => {
          this.activity = 'sleeping';
          this.applyActivityAnimation('sleeping', anim);
        },
      });
    }

    // 2. Stay & lie down calmly
    if (this.activity !== 'lying') {
      options.push({
        id: 'lie_here',
        weight: 1.8 + (1 - this.restlessness) * 1.4,
        run: () => {
          this.activity = 'lying';
          this.applyActivityAnimation('lying', anim);
        },
      });
    }

    // 3. Groom paws & cheeks
    if (this._groomCooldown === 0) options.push({
      id: 'groom_here',
      weight: (1.25 + this.comfort * 0.6) * routine.groom,
      run: () => {
        this.activity = 'grooming';
        this.applyActivityAnimation('grooming', anim);
      },
    });

    if (this._groomCooldown === 0 && this.activity === 'sitting_observing' && (surf === 'floor' || surf === 'bed')) {
      options.push({
        id: 'scratch_here',
        weight: .42,
        run: () => {
          this.activity = 'scratching';
          this.applyActivityAnimation('scratching', anim);
        },
      });
    }

    if (surf === 'floor' && this.toyCooldown === 0 && this.energy > .53 && this.curiosity > .39 &&
      (this.timePhase === 'afternoon' || this.timePhase === 'morning')) {
      options.push({
        id: 'toy_bat',
        weight: this.curiosity * (this.timePhase === 'afternoon' ? 1.6 : .65),
        run: () => {
          this.activity = 'playing';
          this._activityTimer = 4 + this.rand() * 4;
          this.toyCooldown = 100 + this.rand() * 120;
          anim.setState('sit', { blendDuration: .45 });
        },
      });
    }

    // 4. Sleepy yawn
    if (this.activity !== 'yawning' && (this.activity === 'lying' || this.activity === 'sitting_observing')) {
      options.push({
        id: 'yawn_here',
        weight: 0.75 + (1 - this.energy) * 0.9,
        run: () => {
          this.activity = 'yawning';
          this.applyActivityAnimation('yawning', anim);
        },
      });
    }

    // 5. Sit quietly & observe the room
    if (this.activity !== 'sitting_observing' && surf !== 'window') {
      options.push({
        id: 'sit_here',
        weight: 1.15 + this.curiosity * 0.5,
        run: () => {
          this.activity = 'sitting_observing';
          this.applyActivityAnimation('sitting_observing', anim);
        },
      });
    }

    if (surf === 'floor' && this.activity !== 'standing_observing') {
      options.push({
        id: 'stand_here',
        weight: .65 + this.curiosity * .7,
        run: () => {
          this.activity = 'standing_observing';
          this.applyActivityAnimation('standing_observing', anim);
        },
      });
    }

    // 6. Move to a cozy resting perch (Bed, Lounge Chair, or Footstool)
    const restMoveWeight =
      (this.restlessness * 2.2 + (1 - this.comfort) * 2.4 + (1 - this.energy) * 1.4) *
      (surf === 'floor' ? 1.6 : 0.75);
    options.push({
      id: 'move_rest',
      weight: Math.max(0.15, restMoveWeight * routine.move),
      run: () => {
        const restChoices = ['bed_foot', 'bed_mid', 'chair_seat', 'stool_top'].filter(
          (id) => id !== this.currentNodeId && id !== this.previousArrival && !this._nodeCooldowns.has(id)
        );
        const pool = restChoices.length > 0 ? restChoices : ['bed_foot', 'chair_seat', 'stool_top'].filter((id) => id !== this.currentNodeId);
        const pick = pool[Math.floor(this.rand() * pool.length)] ?? this._preferredRestNodeId;
        this._preferredRestNodeId = pick;
        if (!this.commandGoToNode(pick)) {
          this.activity = 'lying';
          this.applyActivityAnimation('lying', anim);
        }
      },
    });

    // 7. Jump up to the sunlit windowsill to watch Frankfurt outside!
    if (surf !== 'window' && !this._nodeCooldowns.has('window_sill')) {
      const winW = this.curiosity * 2.1 + this.energy * 0.9 + this.restlessness * 0.8;
      options.push({
        id: 'go_window',
        weight: Math.max(0.1, winW * 0.85 * routine.window),
        run: () => {
          if (!this.commandGoToNode('window_sill', 'window_watching')) {
            this.activity = 'sitting_observing';
            this.applyActivityAnimation('sitting_observing', anim);
          }
        },
      });
    }

    // 8. Explore the room floor (stroll across rug / near TV / bookcase / desk)
    const exploreW = (this.curiosity * 1.8 + this.restlessness * 1.5) * this.energy * 0.95;
    options.push({
      id: 'explore_floor',
      weight: Math.max(0.1, exploreW * routine.explore),
      run: () => {
        const floorSpots = LILI_NAV_NODES.filter(
          (n) => n.surface === 'floor' && n.isRestSpot && n.id !== this.currentNodeId && !this._nodeCooldowns.has(n.id)
        );
        const pool = floorSpots.length > 0 ? floorSpots : LILI_NAV_NODES.filter((n) => n.surface === 'floor' && n.isRestSpot && n.id !== this.currentNodeId);
        const pick = pool[Math.floor(this.rand() * pool.length)];
        const arrival = this.curiosity > .4 && this.rand() < .67 ? 'investigating' : 'sitting_observing';
        if (!pick || !this.commandGoToNode(pick.id, arrival)) {
          this.activity = 'sitting_observing';
          this.applyActivityAnimation('sitting_observing', anim);
        }
      },
    });

    // Weighted random draw
    const totalW = options.reduce((acc, o) => acc + o.weight, 0);
    let roll = this.rand() * totalW;
    for (const opt of options) {
      roll -= opt.weight;
      if (roll <= 0) {
        opt.run();
        return;
      }
    }
    options[0]?.run();
  }
}
