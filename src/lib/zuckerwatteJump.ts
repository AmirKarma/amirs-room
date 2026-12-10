export const JUMP_RELEASE = .30;
export const JUMP_FRONT_CONTACT = .76;
export const JUMP_HIND_CONTACT = .89;

export function jumpFlightTime(fromHeight: number, toHeight: number, distance: number, clearance: number): number {
  const apex = Math.max(fromHeight, toHeight) + clearance;
  const ballistic = Math.sqrt(2 * (apex - fromHeight) / 8.8) + Math.sqrt(2 * (apex - toHeight) / 8.8);
  return Math.max(.39 + distance * .10, ballistic);
}
