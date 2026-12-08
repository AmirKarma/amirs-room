/**
 * Wide, breathable Frankfurt Altbau room isometric projection:
 *   X: 0 .. 5.65 m  (Generous width so every object has its own cozy breathing room!)
 *   Y: 0 .. 3.18 m  (Classic high Frankfurt Altbau ceiling)
 *   Z: 0 .. 6.20 m  (Far window wall -> Near TV/turntable/bookcase wall)
 */

export type RoomViewMode = 'sanctuary' | 'cinema';

export const ROOM_W = 5.65;
export const ROOM_D = 6.2;
export const ROOM_H = 3.18;
export const CHIMNEY_W = 0.78;
export const CHIMNEY_Z = 3.95;
export const CHAMFER_Z = 4.9;
export const DUCT_X = 5.25;
export const DUCT_Z = 5.75;

const SCALE = 104;
const COS = Math.cos((24 * Math.PI) / 180);
const SIN = Math.sin((24 * Math.PI) / 180);
const Y_SCALE = 0.78;

export interface Pt {
  x: number;
  y: number;
}

export function isoA(rx: number, ry: number, rz: number): Pt {
  const ox = 710;
  const oy = 350;
  const sx = ox + (rx - CHIMNEY_W) * SCALE * COS - rz * SCALE * COS;
  const sy = oy + (rx - CHIMNEY_W) * SCALE * SIN + rz * SCALE * SIN - ry * SCALE * Y_SCALE;
  return { x: Number(sx.toFixed(1)), y: Number(sy.toFixed(1)) };
}

export function isoB(rx: number, ry: number, rz: number): Pt {
  const ox = 680;
  const oy = 350;
  const fx = ROOM_W - rx;
  const fz = ROOM_D - rz;
  const sx = ox + fx * SCALE * COS - fz * SCALE * COS;
  const sy = oy + fx * SCALE * SIN + fz * SCALE * SIN - ry * SCALE * Y_SCALE;
  return { x: Number(sx.toFixed(1)), y: Number(sy.toFixed(1)) };
}

export function ptsStr(points: Pt[]): string {
  return points.map((p) => `${p.x},${p.y}`).join(' ');
}

export function isoBoxFaces(
  proj: (x: number, y: number, z: number) => Pt,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  flip = false
) {
  if (!flip) {
    return {
      top: ptsStr([proj(x0, y1, z0), proj(x1, y1, z0), proj(x1, y1, z1), proj(x0, y1, z1)]),
      frontLeft: ptsStr([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y0, z1), proj(x0, y0, z1)]),
      frontRight: ptsStr([proj(x1, y1, z0), proj(x1, y1, z1), proj(x1, y0, z1), proj(x1, y0, z0)]),
    };
  }
  return {
    top: ptsStr([proj(x1, y1, z1), proj(x0, y1, z1), proj(x0, y1, z0), proj(x1, y1, z0)]),
    frontLeft: ptsStr([proj(x1, y1, z0), proj(x0, y1, z0), proj(x0, y0, z0), proj(x1, y0, z0)]),
    frontRight: ptsStr([proj(x0, y1, z1), proj(x0, y1, z0), proj(x0, y0, z0), proj(x0, y0, z1)]),
  };
}
