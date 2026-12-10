import type { LegAngles, LiliPose, Vec3Angles } from './liliAnimationStateMachine';

export const SLEEP_POSTURES = ['curled', 'side', 'loaf', 'chin_down', 'extended'] as const;
export type SleepPosture = typeof SLEEP_POSTURES[number];

const vec = (x: number, y: number, z: number): Vec3Angles => ({ x, y, z });
const leg = (upperZ: number, upperX: number, upperY: number, midZ: number, pawZ: number): LegAngles =>
  ({ upperZ, upperX, upperY, midZ, pawZ });

interface SleepingShape {
  height: number;
  roll: number;
  offset: number;
  paws: [Vec3Angles, Vec3Angles, Vec3Angles, Vec3Angles];
  pelvis: Vec3Angles;
  spine: Vec3Angles;
  chest: Vec3Angles;
  neck: Vec3Angles;
  head: Vec3Angles;
  legs: [LegAngles, LegAngles, LegAngles, LegAngles];
  tailY: LiliPose['tailY'];
  tailZ: LiliPose['tailZ'];
}

const shapes: Record<SleepPosture, SleepingShape> = {
  curled: {
    height: .054, roll: .23, offset: -.020,
    paws: [vec(.077,0,.074),vec(.057,.009,.101),vec(-.070,0,-.047),vec(-.084,0,.041)],
    pelvis: vec(.04, -.24, .02), spine: vec(.04, .50, -.04), chest: vec(.02, .54, -.08),
    neck: vec(.02, .57, -.52), head: vec(.24, .33, -.36),
    legs: [leg(.72,.12,.18,.85,-1.4),leg(.62,-.10,.10,.88,-1.35),leg(1.02,.22,-.16,-1.62,.52),leg(.96,-.16,.16,-1.58,.52)],
    tailY: [-.88,-1.03,-.84,-.63,-.44,-.38], tailZ: [.53,-.01,-.16,-.15,-.12,-.02],
  },
  side: {
    height: .055, roll: 1.26, offset: .015,
    paws: [vec(.106,.066,-.053),vec(.129,.008,-.020),vec(-.071,.060,-.056),vec(-.096,0,-.030)],
    pelvis: vec(.02, -.09, -.04), spine: vec(.14,.08,-.01), chest: vec(.15,.16,-.10),
    neck: vec(.05,.42,-.33), head: vec(-.29,.17,-.36),
    legs: [leg(.87,.23,.09,.97,-1.1),leg(.68,-.19,-.02,.65,-.87),leg(1.16,.18,-.19,-1.69,.67),leg(.80,-.22,.11,-1.37,.46)],
    tailY: [.06,.12,.13,.14,.08,.05], tailZ: [.26,.08,.04,.02,-.04,-.02],
  },
  loaf: {
    height: .060, roll: 0, offset: -.029,
    paws: [vec(.031,0,-.039),vec(.041,0,.040),vec(-.075,0,-.031),vec(-.085,0,.033)],
    pelvis: vec(0,0,.03), spine: vec(0,.01,.05), chest: vec(0,0,.09),
    neck: vec(.02,-.02,-.20), head: vec(.045,.03,-.28),
    legs: [leg(.45,-.03,.12,-.50,-.92),leg(.48,.04,-.10,-.53,-.90),leg(.97,.10,-.10,-1.63,.65),leg(.96,-.10,.11,-1.57,.67)],
    tailY: [-.71,-.81,-.74,-.55,-.33,-.18], tailZ: [.46,.08,-.08,-.08,.04,.10],
  },
  chin_down: {
    height: .054, roll: .045, offset: -.014,
    paws: [vec(.128,0,-.061),vec(.114,0,.043),vec(-.079,0,-.043),vec(-.087,0,.051)],
    pelvis: vec(0,.035,.01), spine: vec(.02,-.02,-.07), chest: vec(.03,-.08,-.14),
    neck: vec(.03,-.045,-.50), head: vec(.065,.055,-.34),
    legs: [leg(.76,-.065,.07,.63,-1.16),leg(.70,.06,-.07,.59,-1.16),leg(.95,.18,-.13,-1.56,.52),leg(.93,-.17,.12,-1.57,.51)],
    tailY: [.27,.38,.32,.23,.15,.06], tailZ: [.43,.08,-.11,-.10,.07,.08],
  },
  extended: {
    height: .054, roll: -.76, offset: .017,
    paws: [vec(.163,0,.020),vec(.137,.033,.080),vec(-.165,0,.014),vec(-.142,.030,.089)],
    pelvis: vec(-.05,.05,-.05), spine: vec(-.12,-.08,-.02), chest: vec(-.16,-.16,-.11),
    neck: vec(-.12,-.39,-.45), head: vec(.22,-.13,-.34),
    legs: [leg(1.10,-.20,-.04,.80,-.69),leg(.87,.14,-.06,.56,-.92),leg(.08,.27,-.10,-.68,.37),leg(.35,-.12,.07,-.83,.56)],
    tailY: [-.08,-.04,.15,.17,.14,.05], tailZ: [.42,.17,.03,-.06,-.07,-.06],
  },
};

/** Write absolute authored joint targets. The caller owns blending and contact constraints. */
export function applyZuckerwatteSleepingShape(pose: LiliPose, posture: SleepPosture): void {
  const shape = shapes[posture];
  pose.restingWeight = 1;
  pose.sleepRoll = shape.roll;
  pose.sleepContact = 1;
  pose.sleepOffset = shape.offset;
  for (let i = 0; i < shape.paws.length; i++) Object.assign(pose.sleepPaws[i], shape.paws[i]);
  pose.pelvisPosY = shape.height;
  Object.assign(pose.pelvisRot, shape.pelvis);
  Object.assign(pose.spineMidRot, shape.spine);
  Object.assign(pose.chestRot, shape.chest);
  Object.assign(pose.neckRot, shape.neck);
  Object.assign(pose.headRot, shape.head);
  pose.frontL = { ...shape.legs[0] };
  pose.frontR = { ...shape.legs[1] };
  pose.hindL = { ...shape.legs[2] };
  pose.hindR = { ...shape.legs[3] };
  pose.tailY = [...shape.tailY];
  pose.tailZ = [...shape.tailZ];
}
