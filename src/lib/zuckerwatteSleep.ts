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
    paws: [vec(.077, .003, .0739), vec(.057, .009, .101), vec(-.07, .0045, -.047), vec(-.0841, .0037, .041)],
    pelvis: vec(.041, -.24, .02), spine: vec(-.1265, .5, -.04), chest: vec(.02, .54, -.0771),
    neck: vec(.02, .57, -.52), head: vec(.24, .33, -.36),
    legs: [leg(.7642, .12, .18, .85, -1.3997), leg(.62, -.123, .1, .88, -1.35), leg(1.02, .22, -.1594, -1.62, .52), leg(.96, -.1595, .1575, -1.581, .5202)],
    tailY: [-.88,-1.03,-.84,-.63,-.44,-.38], tailZ: [.53,-.01,-.16,-.15,-.12,-.02],
  },
  side: {
    height: .055, roll: 1.26, offset: .015,
    paws: [vec(.106, .066, -.053), vec(.1298, .0076, -.0217), vec(-.071, .06, -.056), vec(-.1108, .0044, -.0166)],
    pelvis: vec(.4, -.0661, -.057), spine: vec(.4685, .046, -.0066), chest: vec(-.23, .2119, -.117),
    neck: vec(-.1699, -.1522, -.0822), head: vec(-.3907, .058, -.1657),
    legs: [leg(.87, .23, .09, .97, -1.1), leg(.6642, -.1593, -.0959, .6517, -.8683), leg(1.16, .18, -.19, -1.69, .67), leg(1.25, .23, -.34, -1.82, .4956)],
    tailY: [.06,.12,.13,.14,.08,.05], tailZ: [.26,.08,.04,.02,-.04,-.02],
  },
  loaf: {
    height: .060, roll: 0, offset: -.029,
    paws: [vec(.0264, .0101, -.0279), vec(.0236, .0117, .0261), vec(-.0751, .01, -.031), vec(-.079, .0104, .0322)],
    pelvis: vec(.0004, -.0063, .03), spine: vec(.1157, .0158, -.065), chest: vec(.0017, 0, -.24),
    neck: vec(.0126, -.0267, -.3321), head: vec(.045, .03, -.24),
    legs: [leg(.444, -.0396, .1173, -.5049, -.9217), leg(.4783, .0519, -.1027, -.5344, -.8995), leg(.9559, .1063, -.0969, -1.6333, .6506), leg(.9599, -.0986, .11, -1.5709, .6704)],
    tailY: [-.71,-.81,-.74,-.55,-.33,-.18], tailZ: [.46,.08,-.08,-.08,.04,.10],
  },
  chin_down: {
    height: .054, roll: .045, offset: -.014,
    paws: [vec(.104, .0055, -.0802), vec(.1007, .0067, .057), vec(-.079, .0022, -.043), vec(-.087, .0032, .051)],
    pelvis: vec(-.0611, .035, .0095), spine: vec(-.36, -.4, .0774), chest: vec(-.1249, -.1463, -.2716),
    neck: vec(.0356, -.0862, -.8989), head: vec(.0867, .0314, -.4579),
    legs: [leg(.6157, -.5134, .4564, .5622, -1.2591), leg(.558, -.0647, -.1894, .5892, -1.1605), leg(.95, .1774, -.1284, -1.56, .52), leg(.93, -.17, .1228, -1.5705, .5089)],
    tailY: [.27,.38,.32,.23,.15,.06], tailZ: [.43,.08,-.11,-.10,.07,.08],
  },
  extended: {
    height: .054, roll: -.76, offset: .017,
    paws: [vec(.163, 0, .02), vec(.137, .033, .08), vec(-.1671, .0275, .0148), vec(-.142, .03, .089)],
    pelvis: vec(-.0135, .284, -.05), spine: vec(-.1293, -.1236, -.0851), chest: vec(-.1774, -.2565, -.1926),
    neck: vec(-.1106, -.4552, -.6085), head: vec(.2636, -.2598, -.3585),
    legs: [leg(1.1, -.2, -.04, .8, -.69), leg(.87, .14, -.06, .56, -.92), leg(.0913, .1316, -.0893, -.7645, .3685), leg(.35, -.12, .07, -.83, .56)],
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
