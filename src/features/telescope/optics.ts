export const TELESCOPE_APPROACH_MS = 1420;
export const TELESCOPE_RETURN_MS = 1150;

export interface TelescopeOptics {
  x: number;
  y: number;
  radius: number;
  facing: number;
  arrived: boolean;
  rendered: boolean;
}
