import React, { useId } from 'react';
import { CHIMNEY_W, isoA, isoB, isoBoxFaces, ptsStr, type Pt } from '../../lib/iso';
import {
  BOOKCASE_ROWS,
  CHIMNEY_SHELVES,
  FRAME_WOOD_PALETTE,
  GALLERY_FRAMES,
  TV_SHELF_BOOKS,
  type ShelfBook,
} from '../../lib/booksAndGalleryData';

const INK = '#3A2E26';

/** Computes an SVG affine matrix mapping [0..srcW] x [0..srcH] onto an isometric quad (TL, TR, BL) */
function affineMatrix(tl: Pt, tr: Pt, bl: Pt, srcW: number, srcH: number): string {
  const a = (tr.x - tl.x) / srcW;
  const b = (tr.y - tl.y) / srcW;
  const c = (bl.x - tl.x) / srcH;
  const d = (bl.y - tl.y) / srcH;
  return `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${c.toFixed(4)} ${d.toFixed(4)} ${tl.x.toFixed(2)} ${tl.y.toFixed(2)})`;
}

// ============================================================================
// 1. GALLERY WALL (2D Editorial Gouache — Sanctuary View, Chimney Wall x = CW)
//    Individual wooden frames with visible depth, miter corners, archival passepartouts,
//    and configurable image assets from src/content/photos.json!
// ============================================================================
export const GalleryWall2D: React.FC = () => {
  const uid = useId();
  const p = isoA;
  const CW = CHIMNEY_W;

  return (
    <g>
      {/* Invisible expanded click hitbox covering entire salon gallery cluster */}
      <polygon
        points={ptsStr([
          p(CW + 0.01, 1.04, 0.88),
          p(CW + 0.01, 1.04, 2.9),
          p(CW + 0.01, 2.74, 2.9),
          p(CW + 0.01, 2.74, 0.88),
        ])}
        fill="transparent"
      />

      {GALLERY_FRAMES.map((f, idx) => {
        const pal = FRAME_WOOD_PALETTE[f.wood];
        const z0 = f.z - f.w / 2; // closer to far window (screen right)
        const z1 = f.z + f.w / 2; // closer to bookshelves (screen left)
        const y0 = f.y - f.h / 2;
        const y1 = f.y + f.h / 2;
        const d = f.depth;

        // Back wall plane (x = CW) and front face plane (x = CW + d)
        const bTL = p(CW, y1, z1);
        const bTR = p(CW, y1, z0);
        const bBR = p(CW, y0, z0);
        const bBL = p(CW, y0, z1);

        const fTL = p(CW + d, y1, z1);
        const fTR = p(CW + d, y1, z0);
        const fBR = p(CW + d, y0, z0);
        const fBL = p(CW + d, y0, z1);

        // Inner wood rabbet opening (recessed slightly back at x = CW + d * 0.55)
        const r = f.rail;
        const rx = CW + d * 0.62;
        const rTL = p(rx, y1 - r, z1 - r);
        const rTR = p(rx, y1 - r, z0 + r);
        const rBR = p(rx, y0 + r, z0 + r);
        const rBL = p(rx, y0 + r, z1 - r);

        // Inner bevel-cut passepartout aperture holding the actual photograph/artwork!
        const m = f.rail + f.mat;
        const aTL = p(rx, y1 - m, z1 - m);
        const aTR = p(rx, y1 - m, z0 + m);
        const aBR = p(rx, y0 + m, z0 + m);
        const aBL = p(rx, y0 + m, z1 - m);

        // Subtle inner bevel-cut white lip & shadow
        const artW = 140;
        const artH = Math.round((140 * (f.h - m * 2)) / Math.max(0.05, f.w - m * 2));
        const imgMatrix = affineMatrix(aTL, aTR, aBL, artW, artH);
        const clipId = `${uid}-art-${idx}`;

        return (
          <g key={f.id}>
            <defs>
              <clipPath id={clipId}>
                <polygon points={ptsStr([aTL, aTR, aBR, aBL])} />
              </clipPath>
            </defs>

            {/* Soft warm wall drop shadow cast down-right onto Altbau plaster */}
            <polygon
              points={ptsStr([bTL, bTR, bBR, bBL])}
              fill="rgba(36, 24, 16, 0.2)"
              transform="translate(3.5, 4.5)"
            />

            {/* Visible 3D wooden frame side depth edges in isoA (TOP edge & LEFT side return!) */}
            <polygon
              points={ptsStr([bTL, bTR, fTR, fTL])}
              fill={pal.highlight}
              stroke={INK}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            <polygon
              points={ptsStr([bTL, bBL, fBL, fTL])}
              fill={pal.side}
              stroke={INK}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* Front wooden molding frame face */}
            <polygon
              points={ptsStr([fTL, fTR, fBR, fBL])}
              fill={pal.face}
              stroke={INK}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            {/* Mitered corner joinery diagonal lines at all 4 frame corners */}
            <g stroke={pal.grain} strokeWidth="0.9" opacity="0.65">
              <line x1={fTL.x} y1={fTL.y} x2={rTL.x} y2={rTL.y} />
              <line x1={fTR.x} y1={fTR.y} x2={rTR.x} y2={rTR.y} />
              <line x1={fBR.x} y1={fBR.y} x2={rBR.x} y2={rBR.y} />
              <line x1={fBL.x} y1={fBL.y} x2={rBL.x} y2={rBL.y} />
            </g>

            {/* Archival warm-ivory passepartout mat recessed inside wooden frame */}
            <polygon
              points={ptsStr([rTL, rTR, rBR, rBL])}
              fill={f.matColor}
              stroke={INK}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* Subtle rabbet shadow cast from the top & right molding rail onto the passepartout */}
            <line x1={rTL.x} y1={rTL.y} x2={rTR.x} y2={rTR.y} stroke="rgba(42, 28, 18, 0.28)" strokeWidth="2.2" />
            <line x1={rTL.x} y1={rTL.y} x2={rBL.x} y2={rBL.y} stroke="rgba(42, 28, 18, 0.16)" strokeWidth="1.8" />

            {/* Configurable photograph / illustration rendered cleanly inside passepartout aperture */}
            <g clipPath={`url(#${clipId})`}>
              <polygon points={ptsStr([aTL, aTR, aBR, aBL])} fill="#D9CEBC" />
              <g transform={imgMatrix}>
                <image
                  href={f.imageUrl}
                  x="0"
                  y="0"
                  width={artW}
                  height={artH}
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
              {/* Subtle diagonal museum glass reflection sheen */}
              <polygon
                points={`${aTL.x},${aTL.y} ${(aTL.x + aTR.x) * 0.55},${(aTL.y + aTR.y) * 0.55} ${(aBL.x + aBR.x) * 0.32},${(aBL.y + aBR.y) * 0.32} ${aBL.x},${aBL.y}`}
                fill="#FFFFFF"
                opacity="0.09"
              />
            </g>

            {/* Crisp white-core passepartout bevel cut around the artwork window */}
            <polygon
              points={ptsStr([aTL, aTR, aBR, aBL])}
              fill="none"
              stroke="#8E7C66"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// HELPER: DELICATE 2D BOOK SPINE DECORATION (GOLD BANDS, INLAID LABELS, STRIPES)
// ============================================================================
function renderSpineDecoration(
  tl: Pt,
  tr: Pt,
  br: Pt,
  bl: Pt,
  book: ShelfBook
) {
  const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const band = (t0: number, t1: number, inset = 0.08): string => {
    const p0 = lerpPt(lerpPt(tl, bl, t0), lerpPt(tr, br, t0), inset);
    const p1 = lerpPt(lerpPt(tl, bl, t0), lerpPt(tr, br, t0), 1 - inset);
    const p2 = lerpPt(lerpPt(tl, bl, t1), lerpPt(tr, br, t1), 1 - inset);
    const p3 = lerpPt(lerpPt(tl, bl, t1), lerpPt(tr, br, t1), inset);
    return ptsStr([p0, p1, p2, p3]);
  };

  if (book.style === 'classic') {
    return (
      <g opacity="0.82">
        <polygon points={band(0.11, 0.145, 0.1)} fill={book.accent} />
        <polygon points={band(0.84, 0.875, 0.1)} fill={book.accent} />
        <polygon points={band(0.28, 0.33, 0.24)} fill={book.accent} opacity="0.72" />
      </g>
    );
  }
  if (book.style === 'bands') {
    return (
      <g opacity="0.78">
        <polygon points={band(0.14, 0.17, 0.08)} fill={book.accent} />
        <polygon points={band(0.32, 0.35, 0.08)} fill={book.accent} />
        <polygon points={band(0.66, 0.69, 0.08)} fill={book.accent} />
        <polygon points={band(0.84, 0.87, 0.08)} fill={book.accent} />
      </g>
    );
  }
  if (book.style === 'label') {
    return (
      <g>
        <polygon points={band(0.18, 0.42, 0.16)} fill="#F5ECD8" stroke="#6E5B48" strokeWidth="0.45" />
        <polygon points={band(0.26, 0.295, 0.28)} fill="#3A2E25" opacity="0.72" />
        <polygon points={band(0.33, 0.36, 0.32)} fill="#3A2E25" opacity="0.55" />
      </g>
    );
  }
  if (book.style === 'stripe') {
    return (
      <g>
        <polygon points={band(0.2, 0.4, 0.02)} fill="#F3EAD7" opacity="0.9" />
        <polygon points={band(0.28, 0.32, 0.22)} fill={book.color} opacity="0.82" />
        <polygon points={band(0.82, 0.86, 0.14)} fill={book.accent} opacity="0.72" />
      </g>
    );
  }
  // minimal
  const midTop = lerpPt(tl, tr, 0.5);
  const midBot = lerpPt(bl, br, 0.5);
  const sA = lerpPt(midTop, midBot, 0.2);
  const sB = lerpPt(midTop, midBot, 0.56);
  return (
    <line
      x1={sA.x}
      y1={sA.y}
      x2={sB.x}
      y2={sB.y}
      stroke={book.accent}
      strokeWidth="1.05"
      strokeLinecap="round"
      opacity="0.78"
    />
  );
}

// ============================================================================
// 2. THREE CHIMNEY-WALL FLOATING OAK SHELVES (2D Editorial Gouache — Sanctuary View)
//    Matches CHIMNEY_SHELVES 1-to-1: individual sizes, visible paper tops, leaning books & flat stacks!
// ============================================================================
export const ChimneyBookshelves2D: React.FC = () => {
  const p = isoA;
  const CW = CHIMNEY_W;
  const zStart = 3.12;
  const zEnd = 3.88;
  const shelfD = 0.27;
  const shelfThick = 0.036;

  return (
    <g>
      {CHIMNEY_SHELVES.map((shelfSpec, sIdx) => {
        const sy = shelfSpec.y;
        const shelfTopY = sy + shelfThick;
        const shelf = isoBoxFaces(p, CW, sy, zStart, CW + shelfD, shelfTopY, zEnd);

        return (
          <g key={sIdx}>
            {/* Soft plaster wall contact shadow cast below floating oak board */}
            <polygon
              points={ptsStr([
                p(CW + 0.004, sy - 0.065, zStart + 0.01),
                p(CW + 0.004, sy - 0.065, zEnd),
                p(CW + 0.004, sy, zEnd),
                p(CW + 0.004, sy, zStart + 0.01),
              ])}
              fill="rgba(42, 28, 18, 0.16)"
            />

            {/* Two understated dark brushed-brass under-mount L-brackets */}
            {[zStart + 0.14, zEnd - 0.14].map((bz, bi) => {
              const wTop = p(CW + 0.01, sy, bz);
              const wBot = p(CW + 0.01, sy - 0.065, bz);
              const sOut = p(CW + 0.14, sy, bz);
              return (
                <g key={bi} stroke={INK} strokeWidth="2.2" strokeLinecap="round">
                  <line x1={wTop.x} y1={wTop.y} x2={wBot.x} y2={wBot.y} />
                  <line x1={wTop.x} y1={wTop.y} x2={sOut.x} y2={sOut.y} />
                  <line x1={wTop.x} y1={wTop.y} x2={wBot.x} y2={wBot.y} stroke="#A88044" strokeWidth="1.2" />
                  <line x1={wTop.x} y1={wTop.y} x2={sOut.x} y2={sOut.y} stroke="#A88044" strokeWidth="1.2" />
                </g>
              );
            })}

            {/* Chamfered solid-oak shelf board with subtle wood grain line */}
            <polygon points={shelf.frontLeft} fill="#946840" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
            <polygon points={shelf.frontRight} fill="#AE7E52" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
            <polygon points={shelf.top} fill="#CFA173" stroke={INK} strokeWidth="1.35" strokeLinejoin="round" />
            <line
              x1={p(CW + 0.13, shelfTopY, zStart + 0.02).x}
              y1={p(CW + 0.13, shelfTopY, zStart + 0.02).y}
              x2={p(CW + 0.13, shelfTopY, zEnd - 0.02).x}
              y2={p(CW + 0.13, shelfTopY, zEnd - 0.02).y}
              stroke="#9D7046"
              strokeWidth="0.85"
              opacity="0.4"
            />

            {/* Soft shelf contact shadow under books */}
            <polygon
              points={ptsStr([
                p(CW + 0.05, shelfTopY + 0.002, zStart + 0.03),
                p(CW + shelfD - 0.015, shelfTopY + 0.002, zStart + 0.03),
                p(CW + shelfD - 0.015, shelfTopY + 0.002, zEnd - 0.03),
                p(CW + 0.05, shelfTopY + 0.002, zEnd - 0.03),
              ])}
              fill="rgba(42, 26, 14, 0.14)"
            />

            {/* Curated Books (Back-to-Front along +Z, matching CHIMNEY_SHELVES!) */}
            {shelfSpec.books.map((b, bIdx) => {
              const xFront = CW + shelfD - (b.recess ?? 0.012);
              const xBack = Math.max(CW + 0.02, xFront - b.depth);

              if (b.horizontal) {
                // Horizontally stacked flat book!
                const z0 = zStart + b.offset - b.height / 2;
                const z1 = zStart + b.offset + b.height / 2;
                const y0 = shelfTopY + (b.stackY ?? 0);
                const y1 = y0 + b.thickness;
                const faces = isoBoxFaces(p, xBack, y0, z0, xFront, y1, z1);

                // Spine faces +X (frontRight), cream paper fore-edge faces +Z (frontLeft)!
                const spTL = p(xFront, y1, z1);
                const spTR = p(xFront, y1, z0);
                const spBR = p(xFront, y0, z0);
                const spBL = p(xFront, y0, z1);

                return (
                  <g key={bIdx}>
                    <polygon points={faces.frontLeft} fill="#EFE3CA" stroke={INK} strokeWidth="0.95" strokeLinejoin="round" />
                    {/* Crisp paper page-edge striation line */}
                    <line
                      x1={p(xBack + 0.02, (y0 + y1) / 2, z1).x}
                      y1={p(xBack + 0.02, (y0 + y1) / 2, z1).y}
                      x2={p(xFront - 0.01, (y0 + y1) / 2, z1).x}
                      y2={p(xFront - 0.01, (y0 + y1) / 2, z1).y}
                      stroke="#B39E7F"
                      strokeWidth="0.6"
                    />
                    <polygon points={faces.frontRight} fill={b.color} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
                    <polygon points={faces.top} fill={b.color} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
                    {/* Subtle foil accent stripe on horizontal spine */}
                    <line
                      x1={(spTL.x * 0.72 + spTR.x * 0.28 + spBL.x * 0.72 + spBR.x * 0.28) / 2}
                      y1={(spTL.y * 0.72 + spTR.y * 0.28 + spBL.y * 0.72 + spBR.y * 0.28) / 2}
                      x2={(spTL.x * 0.34 + spTR.x * 0.66 + spBL.x * 0.34 + spBR.x * 0.66) / 2}
                      y2={(spTL.y * 0.34 + spTR.y * 0.66 + spBL.y * 0.34 + spBR.y * 0.66) / 2}
                      stroke={b.accent}
                      strokeWidth="1.2"
                      opacity="0.82"
                    />
                  </g>
                );
              }

              // Upright or naturally leaning book!
              const tilt = b.tilt ?? 0; // negative leans toward -Z (left on shelf, toward smaller Z!)
              const zCenter = zStart + b.offset;
              const cosT = Math.cos(tilt);
              const sinT = Math.sin(tilt);
              const lift = Math.abs(sinT) * (b.thickness / 2);
              const ht = b.thickness / 2;

              // Exact 3D corners of upright/tilted book around bottom-center pivot (y = shelfTopY + lift)
              const corner = (x: number, dz: number, dy: number) => {
                const rz = zCenter + dz * cosT + dy * sinT;
                const ry = shelfTopY + lift - dz * sinT + dy * cosT;
                return p(x, ry, rz);
              };

              // Spine face (+X = xFront)
              const spTL = corner(xFront, ht, b.height);
              const spTR = corner(xFront, -ht, b.height);
              const spBR = corner(xFront, -ht, 0);
              const spBL = corner(xFront, ht, 0);

              // Visible front-facing cover side (+Z side = +ht)
              const covTL = corner(xBack, ht, b.height);
              const covBL = corner(xBack, ht, 0);

              // Visible top cream paper page edge (+Y = b.height)
              const topBackL = corner(xBack, ht, b.height);
              const topBackR = corner(xBack, -ht, b.height);

              return (
                <g key={bIdx}>
                  {/* Cover side face */}
                  <polygon points={ptsStr([covTL, spTL, spBL, covBL])} fill={b.color} stroke={INK} strokeWidth="0.95" strokeLinejoin="round" />
                  <polygon points={ptsStr([covTL, spTL, spBL, covBL])} fill="rgba(26, 16, 10, 0.16)" />

                  {/* Top visible cream paper page block framed by cover board rim */}
                  <polygon points={ptsStr([topBackL, topBackR, spTR, spTL])} fill="#F2E7CE" stroke={INK} strokeWidth="0.85" strokeLinejoin="round" />

                  {/* Front-facing decorated book spine (+X) */}
                  <polygon points={ptsStr([spTL, spTR, spBR, spBL])} fill={b.color} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
                  {renderSpineDecoration(spTL, spTR, spBR, spBL, b)}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 3. TALL SOLID-OAK BOOKCASE (2D Editorial Gouache — Cinema View, isoB)
//    Exact footprint x: 0.52..1.40, y: 0.01..2.12, z: 5.82..6.18
// ============================================================================
export const TallBookcase2D: React.FC = () => {
  const p = isoB;
  const xMin = 0.52;
  const xMax = 1.4;
  const zFront = 5.82;
  const zBack = 6.18;
  const sideW = 0.036;

  const caseOuter = isoBoxFaces(p, xMin, 0.01, zFront, xMax, 2.09, zBack, true);
  const topCrown = isoBoxFaces(p, xMin - 0.012, 2.09, zFront - 0.012, xMax + 0.012, 2.12, zBack + 0.004, true);

  return (
    <g>
      {/* Grounding contact shadow on honey-oak floorboards */}
      <polygon
        points={ptsStr([p(xMax + 0.05, 0.01, zFront - 0.08), p(xMin - 0.04, 0.01, zFront - 0.08), p(xMin - 0.04, 0.01, zBack), p(xMax + 0.05, 0.01, zBack)])}
        fill="rgba(42, 28, 18, 0.22)"
      />

      {/* Solid-oak outer bookcase front carcass face (right cheek drawn AFTER bays for true 3D occlusion!) */}
      <polygon points={caseOuter.frontLeft} fill="#B28457" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />

      {/* Recessed bottom dark-walnut plinth kickboard */}
      <polygon
        points={ptsStr([p(xMax - sideW, 0.01, zFront + 0.03), p(xMin + sideW, 0.01, zFront + 0.03), p(xMin + sideW, 0.072, zFront + 0.03), p(xMax - sideW, 0.072, zFront + 0.03)])}
        fill="#593B25"
        stroke={INK}
        strokeWidth="1.1"
      />

      {/* 5 Curated Bookcase Bays (Walnut Back + Oak Shelf Lip + Shadow + Individual Curated Books!) */}
      {BOOKCASE_ROWS.map((rowSpec, rIdx) => {
        const sy = rowSpec.y;
        const bayH = 0.375;
        const xInL = xMax - sideW; // screen left in isoB (larger X!)
        const xInR = xMin + sideW; // screen right in isoB (smaller X!)

        return (
          <g key={rIdx}>
            {/* Dark walnut recessed back bay */}
            <polygon
              points={ptsStr([
                p(xInL, sy, zFront + 0.02),
                p(xInR, sy, zFront + 0.02),
                p(xInR, sy + bayH, zFront + 0.02),
                p(xInL, sy + bayH, zFront + 0.02),
              ])}
              fill="#63422A"
              stroke={INK}
              strokeWidth="0.9"
            />
            {/* Interior shadow cast below upper shelf onto bay back */}
            <polygon
              points={ptsStr([
                p(xInL, sy + bayH - 0.055, zFront + 0.02),
                p(xInR, sy + bayH - 0.055, zFront + 0.02),
                p(xInR, sy + bayH, zFront + 0.02),
                p(xInL, sy + bayH, zFront + 0.02),
              ])}
              fill="rgba(24, 14, 8, 0.28)"
            />
            {/* Oak shelf floor visible inside bay */}
            <polygon
              points={ptsStr([
                p(xInL, sy, zFront + 0.02),
                p(xInR, sy, zFront + 0.02),
                p(xInR, sy, zFront + 0.14),
                p(xInL, sy, zFront + 0.14),
              ])}
              fill="#BD8E5E"
            />
            {/* Chamfered oak shelf front nose */}
            <polygon
              points={ptsStr([
                p(xInL, sy - 0.026, zFront),
                p(xInR, sy - 0.026, zFront),
                p(xInR, sy, zFront),
                p(xInL, sy, zFront),
              ])}
              fill="#C79868"
              stroke={INK}
              strokeWidth="0.95"
            />

            {/* Individual Curated Books matching BOOKCASE_ROWS (drawn back-to-front: increasing offset = decreasing X!) */}
            {rowSpec.books.map((b, bIdx) => {
              const zSp = zFront + 0.038 + (b.recess ?? 0.012);
              const zBk = Math.min(zBack - 0.03, zSp + b.depth * 0.68);

              if (b.horizontal) {
                const bx0 = xInL - (b.offset - b.height / 2); // larger X (left)
                const bx1 = xInL - (b.offset + b.height / 2); // smaller X (right)
                const y0 = sy + (b.stackY ?? 0);
                const y1 = y0 + b.thickness;
                const spTL = p(bx0, y1, zSp);
                const spTR = p(bx1, y1, zSp);
                const spBR = p(bx1, y0, zSp);
                const spBL = p(bx0, y0, zSp);
                const topBL = p(bx0, y1, zBk);
                const topBR = p(bx1, y1, zBk);
                const sideBR = p(bx1, y0, zBk);

                return (
                  <g key={bIdx}>
                    <polygon points={ptsStr([spTL, topBL, topBR, spTR])} fill={b.color} stroke={INK} strokeWidth="0.8" />
                    {/* Visible cream paper fore-edge on right side of horizontal stack */}
                    <polygon points={ptsStr([spTR, topBR, sideBR, spBR])} fill="#EFE3CA" stroke={INK} strokeWidth="0.8" />
                    <polygon points={ptsStr([spTL, spTR, spBR, spBL])} fill={b.color} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
                    <line
                      x1={(spTL.x * 0.75 + spTR.x * 0.25 + spBL.x * 0.75 + spBR.x * 0.25) / 2}
                      y1={(spTL.y * 0.75 + spTR.y * 0.25 + spBL.y * 0.75 + spBR.y * 0.25) / 2}
                      x2={(spTL.x * 0.28 + spTR.x * 0.72 + spBL.x * 0.28 + spBR.x * 0.72) / 2}
                      y2={(spTL.y * 0.28 + spTR.y * 0.72 + spBL.y * 0.28 + spBR.y * 0.72) / 2}
                      stroke={b.accent}
                      strokeWidth="1.15"
                      opacity="0.82"
                    />
                  </g>
                );
              }

              // Upright or naturally leaning book in isoB
              const tilt = b.tilt ?? 0; // negative leans toward screen-left (+X!)
              const xCenter = xInL - b.offset;
              const cosT = Math.cos(tilt);
              const sinT = Math.sin(tilt);
              const lift = Math.abs(sinT) * (b.thickness / 2);
              const ht = b.thickness / 2;

              const corner = (z: number, doff: number, dy: number) => {
                // doff > 0 moves right (smaller X); tilt < 0 tilts top toward smaller offset (larger X, screen-left!)
                const rx = xCenter - (doff * cosT + dy * sinT);
                const ry = sy + lift - doff * sinT + dy * cosT;
                return p(rx, ry, z);
              };

              const spTL = corner(zSp, -ht, b.height);
              const spTR = corner(zSp, ht, b.height);
              const spBR = corner(zSp, ht, 0);
              const spBL = corner(zSp, -ht, 0);

              const topBkL = corner(zBk, -ht, b.height);
              const topBkR = corner(zBk, ht, b.height);
              const sideBkR = corner(zBk, ht, 0);

              return (
                <g key={bIdx}>
                  {/* Right cover side face (visible when book leans or has open air to its right!) */}
                  <polygon points={ptsStr([spTR, topBkR, sideBkR, spBR])} fill={b.color} stroke={INK} strokeWidth="0.75" />
                  <polygon points={ptsStr([spTR, topBkR, sideBkR, spBR])} fill="rgba(20, 12, 8, 0.2)" />
                  {/* Visible cream paper top edge */}
                  <polygon points={ptsStr([topBkL, topBkR, spTR, spTL])} fill="#F1E5CC" stroke={INK} strokeWidth="0.75" strokeLinejoin="round" />
                  {/* Decorated spine facing viewer */}
                  <polygon points={ptsStr([spTL, spTR, spBR, spBL])} fill={b.color} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
                  {renderSpineDecoration(spTL, spTR, spBR, spBL, b)}
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Right solid-oak front vertical stile & outer side cheek drawn LAST so books sit cleanly recessed inside! */}
      <polygon
        points={ptsStr([
          p(xMin + sideW, 0.01, zFront),
          p(xMin, 0.01, zFront),
          p(xMin, 2.09, zFront),
          p(xMin + sideW, 2.09, zFront),
        ])}
        fill="#B6875A"
        stroke={INK}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <polygon points={caseOuter.frontRight} fill="#8E633C" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <line
        x1={p(xMin, 0.14, 5.96).x}
        y1={p(xMin, 0.14, 5.96).y}
        x2={p(xMin, 1.98, 5.96).x}
        y2={p(xMin, 1.98, 5.96).y}
        stroke="#6B4829"
        strokeWidth="0.9"
        opacity="0.38"
      />

      {/* Overhanging chamfered solid-oak top crown cap (top surface y = 2.12 for BookcaseAccentLamp!) */}
      <polygon points={topCrown.frontLeft} fill="#BA8B5D" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={topCrown.frontRight} fill="#966A41" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={topCrown.top} fill="#D4A676" stroke={INK} strokeWidth="1.65" strokeLinejoin="round" />
    </g>
  );
};

// ============================================================================
// 4. WIDE FLOATING OAK SHELF ABOVE TV (2D Editorial Gouache — Cinema View, isoB)
//    Exact footprint x: 2.08..4.20, y: 2.04..2.09, z: 5.94..6.18
//    Preserves ShelfPothosPlant (x=2.24) & Spider-Man (x=2.64)!
// ============================================================================
export const TvFloatingShelf2D: React.FC = () => {
  const p = isoB;
  const xMin = 2.08;
  const xMax = 4.2;
  const yBot = 2.04;
  const yTop = 2.09;
  const zFront = 5.94;
  const zBack = 6.18;

  const floatShelf = isoBoxFaces(p, xMin, yBot, zFront, xMax, yTop, zBack, true);

  // Sort books back-to-front in isoB (larger world X first; horizontal stacks bottom-to-top!)
  const orderedBooks = [...TV_SHELF_BOOKS].sort((a, b) => {
    const dx = b.offset - a.offset;
    if (Math.abs(dx) > 0.02) return dx;
    return (a.stackY ?? 0) - (b.stackY ?? 0);
  });

  return (
    <g>
      {/* Soft wall shadow cast beneath the floating oak shelf */}
      <polygon
        points={ptsStr([p(xMax, yBot - 0.06, zBack - 0.01), p(xMin, yBot - 0.06, zBack - 0.01), p(xMin, yBot, zBack - 0.01), p(xMax, yBot, zBack - 0.01)])}
        fill="rgba(42, 28, 18, 0.16)"
      />

      {/* 3 discrete dark brushed-brass hidden L-brackets */}
      {[2.34, 3.14, 3.94].map((bx, i) => {
        const wTop = p(bx, yBot, zBack - 0.01);
        const wBot = p(bx, yBot - 0.055, zBack - 0.01);
        const sOut = p(bx, yBot, zFront + 0.08);
        return (
          <g key={i} stroke={INK} strokeWidth="2.1" strokeLinecap="round">
            <line x1={wTop.x} y1={wTop.y} x2={wBot.x} y2={wBot.y} />
            <line x1={wTop.x} y1={wTop.y} x2={sOut.x} y2={sOut.y} />
            <line x1={wTop.x} y1={wTop.y} x2={wBot.x} y2={wBot.y} stroke="#A88044" strokeWidth="1.15" />
            <line x1={wTop.x} y1={wTop.y} x2={sOut.x} y2={sOut.y} stroke="#A88044" strokeWidth="1.15" />
          </g>
        );
      })}

      {/* Chamfered solid-oak floating board with wood grain streak */}
      <polygon points={floatShelf.frontLeft} fill="#A7784C" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
      <polygon points={floatShelf.frontRight} fill="#8A5F39" stroke={INK} strokeWidth="1.45" strokeLinejoin="round" />
      <polygon points={floatShelf.top} fill="#D2A373" stroke={INK} strokeWidth="1.55" strokeLinejoin="round" />
      <line
        x1={p(xMax - 0.04, yTop, 6.06).x}
        y1={p(xMax - 0.04, yTop, 6.06).y}
        x2={p(xMin + 0.04, yTop, 6.06).x}
        y2={p(xMin + 0.04, yTop, 6.06).y}
        stroke="#9A6D43"
        strokeWidth="0.9"
        opacity="0.4"
      />

      {/* Curated Books on the left/center section (world X: 3.04..4.14 -> left of Spider-Man in Cinema!) */}
      {orderedBooks.map((b, idx) => {
        const xBase = 3.04;
        const zSp = zFront + 0.02 + (b.recess ?? 0.01);
        const zBk = Math.min(zBack - 0.02, zSp + b.depth * 0.78);

        if (b.horizontal) {
          const bxL = xBase + b.offset + b.height / 2; // screen-left (larger X)
          const bxR = xBase + b.offset - b.height / 2; // screen-right (smaller X)
          const y0 = yTop + (b.stackY ?? 0);
          const y1 = y0 + b.thickness;
          const spTL = p(bxL, y1, zSp);
          const spTR = p(bxR, y1, zSp);
          const spBR = p(bxR, y0, zSp);
          const spBL = p(bxL, y0, zSp);
          const topBL = p(bxL, y1, zBk);
          const topBR = p(bxR, y1, zBk);
          const sideBR = p(bxR, y0, zBk);

          return (
            <g key={idx}>
              <polygon points={ptsStr([spTL, topBL, topBR, spTR])} fill={b.color} stroke={INK} strokeWidth="0.85" />
              <polygon points={ptsStr([spTR, topBR, sideBR, spBR])} fill="#EFE3CA" stroke={INK} strokeWidth="0.85" />
              <polygon points={ptsStr([spTL, spTR, spBR, spBL])} fill={b.color} stroke={INK} strokeWidth="0.95" strokeLinejoin="round" />
              <line
                x1={(spTL.x * 0.72 + spTR.x * 0.28 + spBL.x * 0.72 + spBR.x * 0.28) / 2}
                y1={(spTL.y * 0.72 + spTR.y * 0.28 + spBL.y * 0.72 + spBR.y * 0.28) / 2}
                x2={(spTL.x * 0.28 + spTR.x * 0.72 + spBL.x * 0.28 + spBR.x * 0.72) / 2}
                y2={(spTL.y * 0.28 + spTR.y * 0.72 + spBL.y * 0.28 + spBR.y * 0.72) / 2}
                stroke={b.accent}
                strokeWidth="1.2"
                opacity="0.82"
              />
            </g>
          );
        }

        const tilt = b.tilt ?? 0; // +tilt leans toward larger X (screen-left in isoB, into the upright book cluster!)
        const xCenter = xBase + b.offset;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);
        const lift = Math.abs(sinT) * (b.thickness / 2);
        const ht = b.thickness / 2;

        const corner = (z: number, dx: number, dy: number) => {
          // dx > 0 moves toward larger X (screen-left); +tilt moves top toward larger X (screen-left!)
          const rx = xCenter + (dx * cosT + dy * sinT);
          const ry = yTop + lift - dx * sinT + dy * cosT;
          return p(rx, ry, z);
        };

        const spTL = corner(zSp, ht, b.height);
        const spTR = corner(zSp, -ht, b.height);
        const spBR = corner(zSp, -ht, 0);
        const spBL = corner(zSp, ht, 0);

        const topBkL = corner(zBk, ht, b.height);
        const topBkR = corner(zBk, -ht, b.height);
        const sideBkR = corner(zBk, -ht, 0);

        return (
          <g key={idx}>
            <polygon points={ptsStr([spTR, topBkR, sideBkR, spBR])} fill={b.color} stroke={INK} strokeWidth="0.8" />
            <polygon points={ptsStr([spTR, topBkR, sideBkR, spBR])} fill="rgba(22, 14, 8, 0.2)" />
            <polygon points={ptsStr([topBkL, topBkR, spTR, spTL])} fill="#F1E5CC" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
            <polygon points={ptsStr([spTL, spTR, spBR, spBL])} fill={b.color} stroke={INK} strokeWidth="0.95" strokeLinejoin="round" />
            {renderSpineDecoration(spTL, spTR, spBR, spBL, b)}
          </g>
        );
      })}
    </g>
  );
};
