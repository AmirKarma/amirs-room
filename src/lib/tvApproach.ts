export type TvVisit = 'idle' | 'approach' | 'reveal' | 'open' | 'conceal' | 'return';
export type ScreenQuad = readonly [DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly, DOMPointReadOnly];

export interface TvScreenProjection {
  quad: ScreenQuad;
  frontFacing: boolean;
  occluded: boolean;
  inFrustum: boolean;
  minWidthPx: number;
  minHeightPx: number;
}

export const TV_APPROACH_MS = 840;
export const TV_HANDOFF_MS = 220;
export const TV_PLAYER_MIN_PX = 200;

// Map the HTML surface onto the four projected screen corners, in clockwise order.
export function screenTransform(quad: ScreenQuad, bounds: DOMRect): string {
  const [a, b, c, d] = quad.map(point => ({ x: point.x - bounds.left, y: point.y - bounds.top }));
  const ux = b.x - c.x, uy = b.y - c.y;
  const vx = d.x - c.x, vy = d.y - c.y;
  const nx = a.x - b.x + c.x - d.x, ny = a.y - b.y + c.y - d.y;
  const determinant = ux * vy - uy * vx;
  if (Math.abs(determinant) < .001 || !bounds.width || !bounds.height) return 'none';
  const gRaw = (nx * vy - ny * vx) / determinant;
  const hRaw = (ux * ny - uy * nx) / determinant;
  const g = Math.abs(gRaw) < 1e-6 ? 0 : gRaw;
  const h = Math.abs(hRaw) < 1e-6 ? 0 : hRaw;
  const w = bounds.width, height = bounds.height;
  if (g === 0 && h === 0) return affineScreenTransform(quad, bounds);
  return `matrix3d(${(b.x - a.x + g * b.x) / w},${(b.y - a.y + g * b.y) / w},0,${g / w},` +
    `${(d.x - a.x + h * d.x) / height},${(d.y - a.y + h * d.y) / height},0,${h / height},0,0,1,0,${a.x},${a.y},0,1)`;
}

/**
 * Detects Gecko/Firefox reliably even when Firefox Responsive Design Mode
 * spoofs `navigator.userAgent` to an iPhone/Android string, or on Firefox iOS.
 */
export function isGeckoEngine(): boolean {
  if (typeof window === 'undefined') return false;
  if ('mozInnerScreenX' in window) return true;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('-moz-orient', 'block')) {
    return true;
  }
  if (typeof navigator !== 'undefined' && /Firefox\/|FxiOS\//i.test(navigator.userAgent)) {
    return true;
  }
  return false;
}

/**
 * Pure 2D affine projection inside a quad (no projective matrix3d terms).
 * Prevents Firefox WebRender's perspective-matrix3d glyph clipping bug while
 * keeping the reading spread centered and strictly inside the 3D paper edges.
 */
export function affineScreenTransform(quad: ScreenQuad, bounds: DOMRect): string {
  if (!bounds.width || !bounds.height) return 'none';
  const [tl, tr, br, bl] = quad.map(point => ({ x: point.x - bounds.left, y: point.y - bounds.top }));
  const topW = Math.hypot(tr.x - tl.x, tr.y - tl.y);
  const botW = Math.hypot(br.x - bl.x, br.y - bl.y);
  const innerW = (topW + botW) * 0.5;
  const topY = (tl.y + tr.y) * 0.5;
  const botY = (bl.y + br.y) * 0.5;
  const innerH = Math.max(1, botY - topY);
  const cx = ((tl.x + tr.x) * 0.5 + (bl.x + br.x) * 0.5) * 0.5;
  const left = cx - innerW * 0.5;
  const sx = innerW / bounds.width;
  const sy = innerH / bounds.height;
  const angle = Math.atan2(tr.y - tl.y, tr.x - tl.x);
  if (Math.abs(angle) > 0.002) {
    return `translate(${left}px, ${topY}px) rotate(${angle}rad) scale(${sx}, ${sy})`;
  }
  if (Math.abs(sx - 1) < 0.005 && Math.abs(sy - 1) < 0.005) {
    return `translate(${Math.round(left)}px, ${Math.round(topY)}px)`;
  }
  return `translate(${left}px, ${topY}px) scale(${sx}, ${sy})`;
}

/**
 * Pure 2D affine cover projection for behind-canvas alpha-cutout screens (Desk Monitor, Smart TV).
 * Covers the full bounding box of the quad without projective matrix3d terms so Firefox WebRender
 * never clips glyphs and the opaque WebGL bezel masks the tiny trapezoid corners cleanly.
 */
export function coverAffineScreenTransform(quad: ScreenQuad, bounds: DOMRect): string {
  if (!bounds.width || !bounds.height) return 'none';
  const pts = quad.map(point => ({ x: point.x - bounds.left, y: point.y - bounds.top }));
  const minX = Math.min(pts[0].x, pts[1].x, pts[2].x, pts[3].x);
  const maxX = Math.max(pts[0].x, pts[1].x, pts[2].x, pts[3].x);
  const minY = Math.min(pts[0].y, pts[1].y, pts[2].y, pts[3].y);
  const maxY = Math.max(pts[0].y, pts[1].y, pts[2].y, pts[3].y);
  const coverW = Math.max(1, maxX - minX);
  const coverH = Math.max(1, maxY - minY);
  const sx = coverW / bounds.width;
  const sy = coverH / bounds.height;
  if (Math.abs(sx - 1) < 0.004 && Math.abs(sy - 1) < 0.004) {
    return `translate(${Math.round(minX)}px, ${Math.round(minY)}px)`;
  }
  return `translate(${minX}px, ${minY}px) scale(${sx}, ${sy})`;
}

export function measureScreenQuad(quad: ScreenQuad): {
  windingPositive: boolean;
  inFrustum: boolean;
  minWidthPx: number;
  minHeightPx: number;
} {
  const [a, b, c, d] = quad;
  // Screen coords (+X right, +Y down): clockwise front-facing quad has positive cross product
  const cross = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 1080;
  const pad = 2;
  const inFrustum = quad.every(
    (p) =>
      Number.isFinite(p.x) &&
      Number.isFinite(p.y) &&
      p.x >= -pad &&
      p.x <= vw + pad &&
      p.y >= -pad &&
      p.y <= vh + pad
  );
  const topW = Math.hypot(b.x - a.x, b.y - a.y);
  const botW = Math.hypot(c.x - d.x, c.y - d.y);
  const leftH = Math.hypot(d.x - a.x, d.y - a.y);
  const rightH = Math.hypot(c.x - b.x, c.y - b.y);
  return {
    windingPositive: cross > 1,
    inFrustum,
    minWidthPx: Math.min(topW, botW),
    minHeightPx: Math.min(leftH, rightH),
  };
}

export function readIllustratedScreen(camera: HTMLElement): ScreenQuad | null {
  const screen = camera.querySelector<SVGRectElement>('[data-tv-screen]');
  const matrix = screen?.getScreenCTM();
  if (!screen || !matrix) return null;
  const { width, height } = screen.getBBox();
  const project = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(matrix);
  return [project(0, 0), project(width, 0), project(width, height), project(0, height)];
}

export function projectIllustratedScreen(camera: HTMLElement): TvScreenProjection | null {
  const quad = readIllustratedScreen(camera);
  if (!quad) return null;
  const m = measureScreenQuad(quad);
  if (!m.windingPositive) return null;
  return {
    quad,
    frontFacing: true,
    occluded: false,
    inFrustum: m.inFrustum,
    minWidthPx: m.minWidthPx,
    minHeightPx: m.minHeightPx,
  };
}

export const TV_ASPECT = 16 / 9;

export function tvViewingFrame(width: number, height: number, monitor: boolean) {
  const availableWidth = monitor && width >= 1050 ? width - 266 : width;
  const availableHeight = monitor && width < 1050 ? Math.max(height - 315, height * .48) : height;
  const widthRatio = width <= 600 ? .98 : width <= 860 ? .94 : .86;
  const screenWidth = Math.min(availableWidth * widthRatio, availableHeight * .74 * TV_ASPECT);
  return {
    x: availableWidth / 2,
    y: availableHeight / 2,
    width: screenWidth,
    height: screenWidth / TV_ASPECT,
  };
}
