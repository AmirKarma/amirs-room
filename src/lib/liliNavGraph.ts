import * as THREE from 'three';
import { ROOM_D, ROOM_W } from './iso';

export type LiliSurfaceType = 'floor' | 'bed' | 'chair' | 'stool' | 'window';

export interface NavNode {
  id: string;
  /** Room-space coordinates: X in [0..5.65], Z in [0..6.20], Y = exact surface contact height */
  x: number;
  y: number;
  z: number;
  surface: LiliSurfaceType;
  /** Optional natural facing yaw (radians in Three.js world space, +X = 0) when resting here */
  restYaw?: number;
  /** Narrow surfaces can require a landing aligned with the usable platform. */
  landingYaw?: number;
  /** Whether Lili can pick this node as a resting/observing destination */
  isRestSpot?: boolean;
  /** Human-readable status hint for debug / subtle companion UI */
  label: string;
}

export interface NavEdge {
  from: string;
  to: string;
  kind: 'walk' | 'jump';
  /** Extra vertical clearance above max(y0, y1) at parabolic apex (for jump edges) */
  arcClearance?: number;
  /** Optional cost multiplier (e.g. slight preference for walking over unnecessary jumps) */
  weight?: number;
}

export interface NavPathStep {
  from: NavNode;
  to: NavNode;
  kind: 'walk' | 'jump';
  arcClearance: number;
}

/** Room-space X -> Three.js world X */
export const roomToWorldX = (x: number) => x - ROOM_W / 2;
/** Room-space Z -> Three.js world Z */
export const roomToWorldZ = (z: number) => z - ROOM_D / 2;

/**
 * Exact floor elevation including the woven center lounge rug (x: 1.45..4.35, z: 2.74..4.96, top y ~ 0.030m)
 * with a gentle 6cm ramp at the rug border so Lili's paws step cleanly onto and off the rug.
 */
export function getFloorSurfaceY(roomX: number, roomZ: number): number {
  const dx = Math.max(0, Math.abs(roomX - 2.9) - 1.42);
  const dz = Math.max(0, Math.abs(roomZ - 3.85) - 1.08);
  const distOut = Math.hypot(dx, dz);
  const rugBlend = Math.max(0, Math.min(1, 1 - distOut / 0.08));
  return 0.004 + rugBlend * 0.026;
}

/**
 * Geometry-verified navigation nodes mapped directly from Room3DStage.tsx furniture coordinates:
 * - Bed:         x [3.95..5.60], z [0.15..2.38], surface y = 0.650
 * - LoungeChair: center (2.15, 4.22), rotY = 0.48 (opens toward +X/+Z), seat y = 0.580
 * - Footstool:   center (3.56, 3.74), top y = 0.435
 * - Windowsill:  x [2.55..3.50], z [-0.08..0.18], top y = 0.970
 * - Obstacles avoided: Writing Desk (0.95..2.42, 0..0.80), Desk Chair (1.66, 1.24),
 *   Telescope (3.16, 1.16), Floor Plant (4.56, 2.90), Side Table (3.62, 5.04),
 *   Floor Lamp (4.46, 5.18), TV Stand (1.75..4.65, 5.55..6.20), Bookcase (0.50..1.45, 5.75..6.20),
 *   Chimney (0..0.78, 0..3.95).
 */
export const LILI_NAV_NODES: readonly NavNode[] = [
  // ---- Walkable Floor Network (all edges verified clear of every obstacle!) ----
  {
    id: 'floor_center',
    x: 2.78,
    y: getFloorSurfaceY(2.78, 2.75),
    z: 2.75,
    surface: 'floor',
    isRestSpot: true,
    restYaw: -0.6,
    label: 'Warm woven rug center',
  },
  {
    id: 'floor_rug_west',
    x: 1.48,
    y: getFloorSurfaceY(1.48, 2.58),
    z: 2.58,
    surface: 'floor',
    isRestSpot: true,
    restYaw: 0.4,
    label: 'Sunny edge of the rug',
  },
  {
    id: 'floor_desk_aisle',
    x: 2.54,
    y: getFloorSurfaceY(2.54, 1.72),
    z: 1.72,
    surface: 'floor',
    isRestSpot: false,
    label: 'Aisle between desk and telescope',
  },
  {
    id: 'floor_window_base',
    x: 2.82,
    y: getFloorSurfaceY(2.82, 0.52),
    z: 0.52,
    surface: 'floor',
    isRestSpot: false,
    label: 'Sunlit floor beneath the window',
  },
  {
    id: 'floor_bed_side',
    x: 3.64,
    y: getFloorSurfaceY(3.64, 1.92),
    z: 1.92,
    surface: 'floor',
    isRestSpot: false,
    label: 'Beside the oak bed',
  },
  {
    id: 'floor_mid_east',
    x: 3.74,
    y: getFloorSurfaceY(3.74, 2.76),
    z: 2.76,
    surface: 'floor',
    isRestSpot: false,
    label: 'Near the bedside & plant',
  },
  {
    id: 'floor_stool_west',
    x: 2.94,
    y: getFloorSurfaceY(2.94, 3.66),
    z: 3.66,
    surface: 'floor',
    isRestSpot: true,
    restYaw: -0.4,
    label: 'Center rug beside the footstool',
  },
  {
    id: 'floor_stool_east',
    x: 4.28,
    y: getFloorSurfaceY(4.28, 3.85),
    z: 3.85,
    surface: 'floor',
    isRestSpot: true,
    restYaw: 2.4,
    label: 'Oak floorboards near the footstool',
  },
  {
    id: 'floor_chair_front',
    x: 2.76,
    y: getFloorSurfaceY(2.76, 4.58),
    z: 4.58,
    surface: 'floor',
    isRestSpot: false,
    label: 'In front of the green armchair',
  },
  {
    id: 'floor_tv_front',
    x: 2.65,
    y: getFloorSurfaceY(2.65, 5.14),
    z: 5.14,
    surface: 'floor',
    isRestSpot: true,
    restYaw: -1.55,
    label: 'In front of the television',
  },
  {
    id: 'floor_west_aisle',
    x: 1.02,
    y: getFloorSurfaceY(1.02, 4.62),
    z: 4.62,
    surface: 'floor',
    isRestSpot: true,
    restYaw: -0.3,
    label: 'Quiet corner by the bookcase',
  },

  // ---- Elevated Resting & Vantage Surfaces ----
  {
    id: 'bed_foot',
    x: 4.78,
    y: 0.65,
    z: 1.92,
    surface: 'bed',
    isRestSpot: true,
    restYaw: -2.35,
    label: 'Rust wool blanket on the bed',
  },
  {
    id: 'bed_mid',
    x: 4.68,
    y: 0.65,
    z: 1.32,
    surface: 'bed',
    isRestSpot: true,
    restYaw: -2.85,
    label: 'Soft linen middle of the bed',
  },
  {
    id: 'chair_seat',
    x: 2.15,
    y: 0.58,
    z: 4.22,
    surface: 'chair',
    isRestSpot: true,
    restYaw: 0.55,
    label: 'Curved green lounge chair',
  },
  {
    id: 'stool_top',
    x: 3.56,
    y: 0.435,
    z: 3.74,
    surface: 'stool',
    isRestSpot: true,
    restYaw: -2.5,
    label: 'Green corduroy footstool',
  },
  {
    id: 'window_sill',
    x: 3.34,
    y: 0.97,
    z: 0.065,
    surface: 'window',
    isRestSpot: true,
    restYaw: 0.14,
    landingYaw: 0.14,
    label: 'Sunlit Frankfurt windowsill',
  },
];

// Verify yaw convention in Three.js for +X forward:
// Local +X rotated by rotY: (cos(rotY), 0, -sin(rotY)).
// So rotY = +PI/2 -> (0, 0, -1) = -Z (straight out the far window wall!).
// rotY = -PI/2 -> (0, 0, +1) = +Z (toward the TV!).
// rotY = 0 -> (+1, 0, 0) = +X (toward bed!).
// rotY = PI -> (-1, 0, 0) = -X (toward desk/left wall!).

const RAW_BIDIRECTIONAL_EDGES: readonly {
  a: string;
  b: string;
  kind: 'walk' | 'jump';
  arcClearance?: number;
  weight?: number;
}[] = [
  // Floor walking graph (every segment stays clear of desk, desk chair, telescope, bed, chair, stool, plant, side table, lamp)
  { a: 'floor_center', b: 'floor_rug_west', kind: 'walk' },
  { a: 'floor_center', b: 'floor_desk_aisle', kind: 'walk' },
  { a: 'floor_center', b: 'floor_bed_side', kind: 'walk' },
  { a: 'floor_center', b: 'floor_mid_east', kind: 'walk' },
  { a: 'floor_center', b: 'floor_stool_west', kind: 'walk' },
  { a: 'floor_rug_west', b: 'floor_desk_aisle', kind: 'walk' },
  { a: 'floor_rug_west', b: 'floor_west_aisle', kind: 'walk' },
  { a: 'floor_desk_aisle', b: 'floor_window_base', kind: 'walk' },
  { a: 'floor_desk_aisle', b: 'floor_bed_side', kind: 'walk' },
  { a: 'floor_bed_side', b: 'floor_mid_east', kind: 'walk' },
  { a: 'floor_mid_east', b: 'floor_stool_west', kind: 'walk' },
  { a: 'floor_mid_east', b: 'floor_stool_east', kind: 'walk' },
  { a: 'floor_stool_west', b: 'floor_chair_front', kind: 'walk' },
  { a: 'floor_chair_front', b: 'floor_tv_front', kind: 'walk' },
  { a: 'floor_west_aisle', b: 'floor_tv_front', kind: 'walk' },

  // Same-surface walking on the bed
  { a: 'bed_foot', b: 'bed_mid', kind: 'walk' },

  // Validated vertical jump connections (exact takeoff/landing clearance, zero clipping!)
  // 1. Floor <-> Bed (beside the terracotta blanket, clear of plant & telescope)
  { a: 'floor_bed_side', b: 'bed_foot', kind: 'jump', arcClearance: 0.24, weight: 1.35 },
  // 2. Floor <-> Green Lounge Chair (entering/exiting cleanly from the open front side!)
  { a: 'floor_chair_front', b: 'chair_seat', kind: 'jump', arcClearance: 0.22, weight: 1.3 },
  // 3. Floor <-> Green Footstool (approachable from west or east side)
  { a: 'floor_stool_west', b: 'stool_top', kind: 'jump', arcClearance: 0.18, weight: 1.2 },
  { a: 'floor_stool_east', b: 'stool_top', kind: 'jump', arcClearance: 0.18, weight: 1.2 },
  // 4. Footstool <-> Lounge Chair (optional playful cat hop across the lounge!)
  { a: 'stool_top', b: 'chair_seat', kind: 'jump', arcClearance: 0.28, weight: 1.4 },
  // 5. Floor <-> Windowsill (direct athletic feline vertical leap from sunlit floor directly below window!)
  { a: 'floor_window_base', b: 'window_sill', kind: 'jump', arcClearance: 0.22, weight: 1.5 },
];

const NODE_MAP = new Map<string, NavNode>();
const ADJACENCY = new Map<string, NavEdge[]>();

for (const node of LILI_NAV_NODES) {
  NODE_MAP.set(node.id, node);
  ADJACENCY.set(node.id, []);
}

for (const e of RAW_BIDIRECTIONAL_EDGES) {
  ADJACENCY.get(e.a)?.push({
    from: e.a,
    to: e.b,
    kind: e.kind,
    arcClearance: e.arcClearance,
    weight: e.weight,
  });
  ADJACENCY.get(e.b)?.push({
    from: e.b,
    to: e.a,
    kind: e.kind,
    arcClearance: e.arcClearance,
    weight: e.weight,
  });
}

export function getNavNode(id: string): NavNode | undefined {
  return NODE_MAP.get(id);
}

export function getAllNavEdges(): NavEdge[] {
  const out: NavEdge[] = [];
  for (const e of RAW_BIDIRECTIONAL_EDGES) {
    out.push({ from: e.a, to: e.b, kind: e.kind, arcClearance: e.arcClearance, weight: e.weight });
  }
  return out;
}

/** Lightweight A* pathfinder across floor walk edges and validated jump links */
export function findNavPath(startId: string, goalId: string): NavPathStep[] | null {
  const start = NODE_MAP.get(startId);
  const goal = NODE_MAP.get(goalId);
  if (!start || !goal) return null;
  if (startId === goalId) return [];

  const heuristic = (a: NavNode, b: NavNode) =>
    Math.hypot(a.x - b.x, (a.y - b.y) * 1.4, a.z - b.z);

  const open = new Set<string>([startId]);
  const cameFrom = new Map<string, { prev: string; edge: NavEdge }>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([[startId, heuristic(start, goal)]]);

  while (open.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }

    if (current === goalId) {
      const steps: NavPathStep[] = [];
      let cur = goalId;
      while (cur !== startId) {
        const rec = cameFrom.get(cur);
        if (!rec) return null;
        const fromNode = NODE_MAP.get(rec.prev)!;
        const toNode = NODE_MAP.get(cur)!;
        steps.push({
          from: fromNode,
          to: toNode,
          kind: rec.edge.kind,
          arcClearance: rec.edge.arcClearance ?? 0.22,
        });
        cur = rec.prev;
      }
      steps.reverse();
      return steps;
    }

    open.delete(current);
    const curNode = NODE_MAP.get(current)!;
    const curG = gScore.get(current) ?? Infinity;
    const edges = ADJACENCY.get(current) ?? [];

    for (const edge of edges) {
      const nextNode = NODE_MAP.get(edge.to);
      if (!nextNode) continue;
      const dist = Math.hypot(nextNode.x - curNode.x, nextNode.y - curNode.y, nextNode.z - curNode.z);
      const stepCost = dist * (edge.weight ?? 1.0);
      const tentativeG = curG + stepCost;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, { prev: current, edge });
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, tentativeG + heuristic(nextNode, goal));
        open.add(edge.to);
      }
    }
  }

  return null;
}

/** Computes a smooth parabolic jump point at progress u in [0..1] */
export function sampleJumpArc(
  from: NavNode,
  to: NavNode,
  arcClearance: number,
  u: number,
  outPos: THREE.Vector3
): number {
  const clamped = Math.max(0, Math.min(1, u));
  const x = from.x + (to.x - from.x) * clamped;
  const z = from.z + (to.z - from.z) * clamped;
  const peakY = Math.max(from.y, to.y) + arcClearance;
  const rise = Math.sqrt(peakY - from.y);
  const fall = Math.sqrt(peakY - to.y);
  const scaledTime = clamped * (rise + fall);
  const distanceFromApex = scaledTime - rise;
  const y = peakY - distanceFromApex * distanceFromApex;
  outPos.set(roomToWorldX(x), y, roomToWorldZ(z));

  const dy = -2 * distanceFromApex * (rise + fall);
  const horiz = Math.max(0.25, Math.hypot(to.x - from.x, to.z - from.z));
  return Math.atan2(dy, horiz);
}

/**
 * Development-only 3D debug overlay showing navigation nodes, walkable connections,
 * parabolic jump arcs, and Lili's active planned path.
 */
export interface NavDebugOverlay {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  updateActivePath: (steps: NavPathStep[], currentStepIdx: number) => void;
  dispose: () => void;
}

export function createNavDebugOverlay(): NavDebugOverlay {
  const group = new THREE.Group();
  group.visible = false;

  const disposables: { dispose: () => void }[] = [];

  const nodeGeo = new THREE.SphereGeometry(0.042, 10, 8);
  const floorMat = new THREE.MeshBasicMaterial({ color: '#4ADE80' });
  const elevatedMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
  const walkLineMat = new THREE.LineBasicMaterial({ color: '#4ADE80', transparent: true, opacity: 0.45 });
  const jumpLineMat = new THREE.LineBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.7 });
  const activePathMat = new THREE.LineBasicMaterial({ color: '#38BDF8', linewidth: 2 });
  disposables.push(nodeGeo, floorMat, elevatedMat, walkLineMat, jumpLineMat, activePathMat);

  // Draw all navigation nodes
  for (const n of LILI_NAV_NODES) {
    const m = new THREE.Mesh(nodeGeo, n.surface === 'floor' ? floorMat : elevatedMat);
    m.position.set(roomToWorldX(n.x), n.y + 0.03, roomToWorldZ(n.z));
    group.add(m);
  }

  // Draw static walk & jump edges
  const tmpPt = new THREE.Vector3();
  for (const e of RAW_BIDIRECTIONAL_EDGES) {
    const a = NODE_MAP.get(e.a);
    const b = NODE_MAP.get(e.b);
    if (!a || !b) continue;
    const pts: THREE.Vector3[] = [];
    if (e.kind === 'walk') {
      pts.push(
        new THREE.Vector3(roomToWorldX(a.x), a.y + 0.025, roomToWorldZ(a.z)),
        new THREE.Vector3(roomToWorldX(b.x), b.y + 0.025, roomToWorldZ(b.z))
      );
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      disposables.push(g);
      group.add(new THREE.Line(g, walkLineMat));
    } else {
      for (let i = 0; i <= 16; i++) {
        sampleJumpArc(a, b, e.arcClearance ?? 0.22, i / 16, tmpPt);
        pts.push(tmpPt.clone().add(new THREE.Vector3(0, 0.02, 0)));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      disposables.push(g);
      group.add(new THREE.Line(g, jumpLineMat));
    }
  }

  // Pre-allocated dynamic planned path buffer (zero allocations, zero BufferGeometry resize warnings!)
  const MAX_PATH_PTS = 160;
  const activePositions = new Float32Array(MAX_PATH_PTS * 3);
  const activePosAttr = new THREE.BufferAttribute(activePositions, 3);
  const activeLineGeo = new THREE.BufferGeometry();
  activeLineGeo.setAttribute('position', activePosAttr);
  activeLineGeo.setDrawRange(0, 0);
  const activeLine = new THREE.Line(activeLineGeo, activePathMat);
  activeLine.frustumCulled = false;
  group.add(activeLine);
  disposables.push(activeLineGeo);

  const updateActivePath = (steps: NavPathStep[], currentStepIdx: number) => {
    if (!group.visible) return;
    if (steps.length === 0 || currentStepIdx >= steps.length) {
      activeLineGeo.setDrawRange(0, 0);
      return;
    }
    let count = 0;
    const pushPt = (x: number, y: number, z: number) => {
      if (count >= MAX_PATH_PTS) return;
      activePositions[count * 3] = x;
      activePositions[count * 3 + 1] = y;
      activePositions[count * 3 + 2] = z;
      count += 1;
    };
    for (let s = currentStepIdx; s < steps.length; s++) {
      const step = steps[s];
      if (step.kind === 'walk') {
        pushPt(roomToWorldX(step.from.x), step.from.y + 0.06, roomToWorldZ(step.from.z));
        pushPt(roomToWorldX(step.to.x), step.to.y + 0.06, roomToWorldZ(step.to.z));
      } else {
        for (let i = 0; i <= 14; i++) {
          sampleJumpArc(step.from, step.to, step.arcClearance, i / 14, tmpPt);
          pushPt(tmpPt.x, tmpPt.y + 0.06, tmpPt.z);
        }
      }
    }
    activePosAttr.needsUpdate = true;
    activeLineGeo.setDrawRange(0, count);
  };

  return {
    group,
    setVisible: (visible: boolean) => {
      group.visible = visible;
    },
    updateActivePath,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
