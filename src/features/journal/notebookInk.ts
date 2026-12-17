export interface TurningInkUvRect {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

const FULL_SHEET_UV: TurningInkUvRect = { u0: 0, u1: 1, v0: 0, v1: 1 };

/** Copy visible text and hairline rules onto the moving paper. The HTML remains the accessible reading surface. */
export function paintTurningInk(
  spread: HTMLElement,
  page: HTMLElement,
  canvas: HTMLCanvasElement,
  uvRect: TurningInkUvRect = FULL_SHEET_UV,
): boolean {
  const scroller = page.querySelector<HTMLElement>('.nb-scroll');
  const context = canvas.getContext('2d');
  if (!page?.offsetHeight || !scroller || !context) return false;

  const transform = spread.style.transform;
  spread.style.transform = 'none';
  try {
    const paper = page.getBoundingClientRect();
    const reading = scroller.getBoundingClientRect();
    if (!paper.width || !paper.height) return false;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    const dstX = canvas.width * uvRect.u0;
    const dstY = canvas.height * uvRect.v0;
    const dstW = canvas.width * (uvRect.u1 - uvRect.u0);
    const dstH = canvas.height * (uvRect.v1 - uvRect.v0);
    context.translate(dstX, dstY);
    context.scale(dstW / paper.width, dstH / paper.height);

    // 1. Paint subtle horizontal hairline dividers & dotted TOC rules so nothing pops in on landing
    const ruleSelectors = '.nb-toc-kicker, .nb-reading-header, .nb-reading-footer, .nb-toc-footer, .nb-toc-item';
    for (const el of page.querySelectorAll<HTMLElement>(ruleSelectors)) {
      if (el.hasAttribute('data-cut-line')) continue;
      const style = getComputedStyle(el);
      if (parseFloat(style.opacity) < 0.05) continue;
      const clipping = scroller.contains(el) ? reading : paper;
      const bounds = el.getBoundingClientRect();
      if (bounds.top >= clipping.bottom || bounds.bottom <= clipping.top) continue;

      const drawRule = (y: number, width: number, color: string, borderStyle: string) => {
        if (width <= 0 || !color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') return;
        context.save();
        context.beginPath();
        context.rect(clipping.left - paper.left, clipping.top - paper.top, clipping.width, clipping.height);
        context.clip();
        context.strokeStyle = color;
        context.lineWidth = width;
        if (borderStyle === 'dotted') {
          context.setLineDash([1.2, 2.6]);
        }
        context.beginPath();
        const rx0 = bounds.left - paper.left;
        const rx1 = bounds.right - paper.left;
        const ry = y - paper.top;
        context.moveTo(rx0, ry);
        context.lineTo(rx1, ry);
        context.stroke();
        context.restore();
      };

      const bwBottom = parseFloat(style.borderBottomWidth);
      if (bwBottom > 0) drawRule(bounds.bottom - bwBottom * 0.5, bwBottom, style.borderBottomColor, style.borderBottomStyle);
      const bwTop = parseFloat(style.borderTopWidth);
      if (bwTop > 0) drawRule(bounds.top + bwTop * 0.5, bwTop, style.borderTopColor, style.borderTopStyle);
    }

    // 2. Paint visible typography line-by-line with cross-browser vertical centering
    const range = document.createRange();
    const elements = page.querySelectorAll<HTMLElement>(
      '.nb-reading-header > span, .nb-entry-title, .nb-prose p, .nb-beyt > span:not(.nb-beyt-sep), .nb-toc-heading, .nb-toc-intro, .nb-toc-meta bdi, .nb-toc-title, .nb-toc-kicker span, .nb-toc-footer span, .nb-page-num',
    );
    for (const element of elements) {
      const itemAncestor = element.closest<HTMLElement>('.nb-toc-item');
      if (itemAncestor && (itemAncestor.hasAttribute('data-cut-line') || parseFloat(getComputedStyle(itemAncestor).opacity) < 0.05)) continue;
      const clipping = scroller.contains(element) ? reading : paper;
      const bounds = element.getBoundingClientRect();
      if (bounds.top >= clipping.bottom || bounds.bottom <= clipping.top) continue;
      const style = getComputedStyle(element);
      if (parseFloat(style.opacity) < 0.05) continue;
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      context.fillStyle = style.color;
      const rtl = style.direction === 'rtl';
      context.direction = rtl ? 'rtl' : 'ltr';
      context.textAlign = rtl ? 'right' : 'left';
      context.textBaseline = 'middle';

      const lines: { text: string; left: number; right: number; top: number; bottom: number }[] = [];
      const addFragment = (chunk: string, box: DOMRect) => {
        if (!box.width || !box.height) return false;
        if (box.top >= clipping.bottom) return true;
        if (box.bottom <= clipping.top) return false;

        const mid = (box.top + box.bottom) * 0.5;
        const isWord = /\S/.test(chunk);
        const existing = lines.find(l => Math.abs((l.top + l.bottom) * 0.5 - mid) < Math.max(4, box.height * 0.45));
        if (existing) {
          existing.text += chunk;
          if (isWord) {
            existing.left = existing.text.trim() === chunk.trim() ? box.left : Math.min(existing.left, box.left);
            existing.right = Math.max(existing.right, box.right);
          }
          existing.top = Math.min(existing.top, box.top);
          existing.bottom = Math.max(existing.bottom, box.bottom);
        } else if (isWord) {
          lines.push({
            text: chunk,
            left: box.left,
            right: box.right,
            top: box.top,
            bottom: box.bottom,
          });
        }
        return false;
      };

      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        for (const token of node.data.matchAll(/\S+|[ \t]+/gu)) {
          const start = token.index;
          const end = start + token[0].length;
          range.setStart(node, start);
          range.setEnd(node, end);
          const rects = range.getClientRects();
          if (rects.length <= 1) {
            const box = rects[0] ?? range.getBoundingClientRect();
            if (box && addFragment(token[0], box)) break;
            continue;
          }
          // Token wrapped across lines (e.g. em-dash "know—and" or overflow-wrap: anywhere).
          // Group contiguous characters sharing a visual line so painted line breaks match live HTML.
          let segStart = start;
          let segBox: DOMRect | null = null;
          let hitBottom = false;
          for (let i = start; i < end; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const charBox = range.getClientRects()[0] ?? range.getBoundingClientRect();
            if (!charBox || (!charBox.width && !charBox.height)) continue;
            if (!segBox) {
              segStart = i;
              segBox = charBox;
              continue;
            }
            const segMid = (segBox.top + segBox.bottom) * 0.5;
            const charMid = (charBox.top + charBox.bottom) * 0.5;
            if (Math.abs(charMid - segMid) >= Math.max(4, charBox.height * 0.45)) {
              if (addFragment(node.data.slice(segStart, i), segBox)) {
                hitBottom = true;
                break;
              }
              segStart = i;
              segBox = charBox;
            } else {
              segBox = new DOMRect(
                Math.min(segBox.left, charBox.left),
                Math.min(segBox.top, charBox.top),
                Math.max(segBox.right, charBox.right) - Math.min(segBox.left, charBox.left),
                Math.max(segBox.bottom, charBox.bottom) - Math.min(segBox.top, charBox.top),
              );
            }
          }
          if (!hitBottom && segBox) {
            if (addFragment(node.data.slice(segStart, end), segBox)) break;
          }
          if (hitBottom) break;
        }
      }

      const hasUnderline = style.textDecorationLine.includes('underline');
      context.save();
      context.beginPath();
      context.rect(clipping.left - paper.left, clipping.top - paper.top, clipping.width, clipping.height);
      context.clip();
      for (const { text, left, right, top, bottom } of lines) {
        const trimmed = text.trim();
        if (!trimmed) continue;
        const midY = (top + bottom) * 0.5 - paper.top;
        // Fit the painted line to the live line width so optical sizing, letter-spacing and
        // font-metric differences never make the text grow or shrink on landing.
        const measured = context.measureText(trimmed).width;
        const target = right - left;
        const fit = measured > 0 && target > 0 ? Math.min(1.25, Math.max(0.8, target / measured)) : 1;
        context.save();
        context.translate((rtl ? right : left) - paper.left, midY);
        context.scale(fit, 1);
        context.fillText(trimmed, 0, 0);
        context.restore();
        if (hasUnderline) {
          context.strokeStyle = style.color;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(left - paper.left, bottom - paper.top + 1);
          context.lineTo(right - paper.left, bottom - paper.top + 1);
          context.stroke();
        }
      }
      context.restore();
    }
  } finally {
    spread.style.transform = transform;
  }
  return true;
}
