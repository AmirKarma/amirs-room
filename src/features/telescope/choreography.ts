export type Point = readonly [number, number];

export interface Pose {
  hip: Point;
  feet: readonly [Point, Point];
  hands: readonly [Point, Point];
  lean: number;
  gaze: number;
  eyelids: number;
  dome: Point;
  can: Point;
  pour: number;
}

const PAUSE = {
  hip: [-19, -46], feet: [[-25, -5], [-8, -5]], hands: [[-15, -45], [-5, -44]],
  lean: .08, gaze: .04, eyelids: 0, dome: [69, 0], can: [45, -1], pour: 0,
} as const satisfies Pose;

const seated = (changes: Partial<Pose> = {}): Pose => ({
  ...PAUSE, hip: [-18, -13], feet: [[7, -5], [20, -5]], hands: [[0, -26], [18, -23]], lean: .12, gaze: .05, ...changes,
});
const kneeling = (changes: Partial<Pose> = {}): Pose => ({
  ...PAUSE, hip: [5, -22], feet: [[-9, -5], [31, -5]], hands: [[28, -35], [42, -41]], lean: .43, gaze: .2, ...changes,
});

interface Key { at: number; pose: Pose }
interface Scene { name: string; seconds: number; weight: number; keys: readonly Key[] }
const frame = (at: number, pose: Pose): Key => ({ at, pose });
const stand = (changes: Partial<Pose> = {}): Pose => ({ ...PAUSE, ...changes });

const SITTING = seated();
const LOWER = stand({ hip:[-21,-28], feet:[[-25,-5], [11,-5]], hands:[[-20,-20],[7,-31]], lean:.33, gaze:.14 });
const STARS = stand({ hip:[-19,-45], hands:[[-13,-46],[-1,-47]], gaze:-.34, lean:-.09 });
const KNEEL = kneeling();
const REACH = kneeling({ hip:[7,-23], hands:[[51,-42],[69,-55]], lean:.43, gaze:.04 });
const DOME_TABLE: Point = [106, 0];
const DOME_LIFT: Point = [69, -56];
const DOME_CARRY: Point = [104, -56];
const liftDome = (dome: Point, hip:Point):Pose => stand({
  hip, feet:[[14,-5],[38,-5]], lean:.35, gaze:-.23,
  hands:[[dome[0]-17,dome[1]-43],[dome[0],dome[1]-55]], dome,
});
const rosecared = (changes: Partial<Pose> = {}): Pose => kneeling({ dome:DOME_TABLE, ...changes });

export const SCENES: readonly Scene[] = [
  { name:'Beside the rose', seconds:27, weight:8, keys:[frame(0,PAUSE), frame(1.7,LOWER), frame(3.2,SITTING), frame(8,seated({gaze:.16})), frame(21,SITTING), frame(24.8,LOWER), frame(27,PAUSE)] },
  { name:'Stars', seconds:23, weight:6, keys:[frame(0,PAUSE), frame(2.4,STARS), frame(9,stand({...STARS,gaze:-.44})), frame(20,STARS), frame(23,PAUSE)] },
  { name:'Sunset', seconds:25, weight:4, keys:[frame(0,PAUSE), frame(2,LOWER), frame(4,seated({gaze:-.22,lean:-.06})), frame(18,seated({gaze:-.32,lean:-.06})), frame(22,LOWER), frame(25,PAUSE)] },
  { name:'Kneeling', seconds:18, weight:5, keys:[frame(0,PAUSE), frame(1.5,stand({hip:[-5,-39],feet:[[-25,-5],[29,-5]],lean:.3})), frame(3,KNEEL), frame(6,kneeling({gaze:.34,lean:.5})), frame(14,KNEEL), frame(16,stand({hip:[-5,-39],feet:[[-25,-5],[29,-5]],lean:.3})), frame(18,PAUSE)] },
  { name:'Quiet rest', seconds:24, weight:5, keys:[frame(0,PAUSE), frame(1.5,LOWER), frame(3.2,SITTING), frame(6,seated({lean:.24,gaze:.30,eyelids:1,hands:[[-1,-21],[13,-16]]})), frame(19,seated({lean:.24,gaze:.30,eyelids:1,hands:[[-1,-21],[13,-16]]})), frame(21,SITTING), frame(22.5,LOWER), frame(24,PAUSE)] },
  { name:'A few steps', seconds:18, weight:4, keys:[] },
  { name:'Rose and glass', seconds:29, weight:4, keys:[
    frame(0,PAUSE), frame(2,KNEEL), frame(3.5,REACH),
    frame(5,liftDome(DOME_LIFT,[11,-49])),
    frame(6.7,liftDome(DOME_CARRY,[34,-49])),
    frame(8,rosecared({hip:[39,-31],feet:[[14,-5],[38,-5]],hands:[[85,-36],[106,-55]],lean:.47})),
    frame(9.4,rosecared({hands:[[31,-37],[43,-23]],can:[45,-1],lean:.6})),
    frame(11.4,rosecared({hands:[[28,-34],[43,-46]],can:[47,-25],lean:.45})),
    frame(13.5,rosecared({hands:[[33,-35],[60,-44]],can:[46,-30],pour:1,lean:.48})),
    frame(16.6,rosecared({hands:[[33,-35],[60,-44]],can:[46,-30],pour:1,lean:.48})),
    frame(18.5,rosecared({hands:[[28,-34],[43,-46]],can:[47,-25],lean:.45})),
    frame(20,rosecared({hands:[[31,-37],[43,-23]],lean:.6})),
    frame(22,rosecared({hip:[39,-31],feet:[[14,-5],[38,-5]],hands:[[85,-36],[106,-55]],lean:.47})),
    frame(23.6,liftDome(DOME_CARRY,[34,-49])),
    frame(25.1,liftDome(DOME_LIFT,[11,-49])), frame(26.5,REACH), frame(27.5,KNEEL), frame(29,PAUSE),
  ] },
];

const mix = (a: number, b: number, t: number) => a + (b-a)*t;
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
const curve = (x: number) => x*x*(3-2*x);
const unit = (value: number) => Math.max(0,Math.min(1,value));

function walking(seconds: number): Pose {
  // Transfer weight over the stationary foot before swinging the other foot to its next mark.
  const waypoints = [[-25,-8],[-44,-8],[-44,-36],[-67,-36],[-67,-57],[-67,-36],[-44,-36],[-44,-8],[-25,-8]] as const;
  const stride = unit((seconds-2)/11)*(waypoints.length-1);
  const index = Math.min(waypoints.length-2,Math.floor(stride));
  const local = stride-index;
  const from = waypoints[index];
  const to = waypoints[index+1];
  const x = mix((from[0]+from[1])*.5,(to[0]+to[1])*.5,curve(local))-2.5;
  const foot = (side: 0 | 1): Point => [mix(from[side],to[side],curve(local)),-5-(from[side]===to[side]?0:Math.sin(Math.PI*local)*8)];
  const swing = index%2===0 ? -1 : 1;
  const motion = Math.sin(Math.PI*local);
  return stand({hip:[x,-46+motion*1.6],feet:[foot(0),foot(1)],hands:[[x+4+swing*motion*8,-45],[x+14-swing*motion*9,-44]],gaze:-.22*motion,lean:.08+swing*motion*.1});
}

export function samplePose(scene: Scene, elapsed: number): Pose {
  if (scene.keys.length === 0) return walking(elapsed);
  const end = scene.keys.findIndex(key => key.at > elapsed);
  if (end < 1) return end === 0 ? scene.keys[0].pose : scene.keys[scene.keys.length-1].pose;
  const a = scene.keys[end-1];
  const b = scene.keys[end];
  const phase = unit((elapsed-a.at)/(b.at-a.at));
  const t = curve(phase);
  const foot = (side:0|1):Point => {
    const from = a.pose.feet[side];
    const to = b.pose.feet[side];
    const [x,y] = mixPoint(from,to,t);
    const lift = Math.sin(Math.PI*phase)*Math.min(5,Math.abs(to[0]-from[0])*.19);
    return [x,y-lift];
  };
  return {
    hip:mixPoint(a.pose.hip,b.pose.hip,t), feet:[foot(0),foot(1)],
    hands:[mixPoint(a.pose.hands[0],b.pose.hands[0],t),mixPoint(a.pose.hands[1],b.pose.hands[1],t)], lean:mix(a.pose.lean,b.pose.lean,t),
    gaze:mix(a.pose.gaze,b.pose.gaze,t), eyelids:mix(a.pose.eyelids,b.pose.eyelids,t),
    dome:mixPoint(a.pose.dome,b.pose.dome,t), can:mixPoint(a.pose.can,b.pose.can,t), pour:mix(a.pose.pour,b.pose.pour,t),
  };
}

export function createRoutine(random = Math.random) {
  let index = 0;
  let elapsed = 2.9;
  let quiet = 0;
  let seen = new Set([0]);
  return {
    advance(seconds: number) {
      if (quiet > 0) {
        quiet -= seconds;
        return { name:'Stillness', pose:PAUSE };
      }
      elapsed += seconds;
      const scene = SCENES[index];
      if (elapsed < scene.seconds) return {name:scene.name,pose:samplePose(scene,elapsed)};
      if (seen.size === SCENES.length) seen = new Set([index]);
      const options = SCENES.map((item, choice) => ({item,choice})).filter(({choice}) => !seen.has(choice));
      let choice = random()*options.reduce((total,option)=>total+option.item.weight,0);
      index = (options.find(({item}) => (choice -= item.weight) < 0) ?? options[options.length-1]).choice;
      seen.add(index);
      elapsed = 0;
      quiet = 4+random()*11;
      return {name:'Stillness',pose:PAUSE};
    },
  };
}
