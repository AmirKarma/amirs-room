export type TvVisit = 'idle' | 'approach' | 'reveal' | 'open' | 'conceal' | 'return';
export type ScreenQuad = readonly [DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly];

export const TV_APPROACH_MS = 840;
export const TV_HANDOFF_MS = 220;

// Map the HTML surface onto the four projected screen corners, in clockwise order.
export function screenTransform(quad: ScreenQuad, bounds: DOMRect): string {
  const [a, b, c, d] = quad.map(point => ({ x: point.x - bounds.left, y: point.y - bounds.top }));
  const ux = b.x - c.x, uy = b.y - c.y;
  const vx = d.x - c.x, vy = d.y - c.y;
  const nx = a.x - b.x + c.x - d.x, ny = a.y - b.y + c.y - d.y;
  const determinant = ux * vy - uy * vx;
  if (Math.abs(determinant) < .001 || !bounds.width || !bounds.height) return 'none';
  const g = (nx * vy - ny * vx) / determinant;
  const h = (ux * ny - uy * nx) / determinant;
  const w = bounds.width, height = bounds.height;
  return `matrix3d(${(b.x - a.x + g * b.x) / w},${(b.y - a.y + g * b.y) / w},0,${g / w},` +
    `${(d.x - a.x + h * d.x) / height},${(d.y - a.y + h * d.y) / height},0,${h / height},0,0,1,0,${a.x},${a.y},0,1)`;
}

export function readIllustratedScreen(camera: HTMLElement): ScreenQuad | null {
  const screen = camera.querySelector<SVGRectElement>('[data-tv-screen]');
  const matrix = screen?.getScreenCTM();
  if (!screen || !matrix) return null;
  const { width, height } = screen.getBBox();
  const project = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(matrix);
  return [project(0, 0), project(width, 0), project(width, height), project(0, height)];
}

export const TV_ASPECT = 16 / 9;

export function tvViewingFrame(width: number, height: number, monitor: boolean) {
  const availableWidth = monitor && width >= 1050 ? width - 266 : width;
  const availableHeight = monitor && width < 1050 ? Math.max(height - 315, height * .48) : height;
  const screenWidth = Math.min(availableWidth * (width <= 860 ? .94 : .86), availableHeight * .74 * TV_ASPECT);
  return {
    x: availableWidth / 2,
    y: availableHeight / 2,
    width: screenWidth,
    height: screenWidth / TV_ASPECT,
  };
}
