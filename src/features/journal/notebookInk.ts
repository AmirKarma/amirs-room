/** Copy visible text onto the moving paper. The HTML remains the accessible reading surface. */
export function paintTurningInk(spread: HTMLElement, page: HTMLElement, canvas: HTMLCanvasElement): boolean {
  const scroller = page.querySelector<HTMLElement>('.nb-scroll');
  const context = canvas.getContext('2d');
  if (!page?.offsetHeight || !scroller || !context) return false;

  const transform = spread.style.transform;
  spread.style.transform = 'none';
  try {
    const paper = page.getBoundingClientRect();
    const reading = scroller.getBoundingClientRect();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.scale(canvas.width / paper.width, canvas.height / paper.height);
    const range = document.createRange();
    const elements = page.querySelectorAll<HTMLElement>(
      '.nb-reading-header > span, .nb-entry-title, .nb-prose p, .nb-beyt > span:not(.nb-beyt-sep), .nb-toc-heading, .nb-toc-intro, .nb-toc-meta bdi, .nb-toc-title, .nb-toc-kicker span, .nb-page-num',
    );
    for (const element of elements) {
      const clipping = scroller.contains(element) ? reading : paper;
      const bounds = element.getBoundingClientRect();
      if (bounds.top >= clipping.bottom || bounds.bottom <= clipping.top) continue;
      const style = getComputedStyle(element);
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      context.fillStyle = style.color;
      const rtl = style.direction === 'rtl';
      context.direction = rtl ? 'rtl' : 'ltr';
      context.textAlign = rtl ? 'right' : 'left';
      context.textBaseline = 'alphabetic';
      const descent = context.measureText('Agی').actualBoundingBoxDescent;
      const lines = new Map<number, { text: string; left: number; right: number; bottom: number }>();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        for (const token of node.data.matchAll(/\S+| +/gu)) {
          range.setStart(node, token.index);
          range.setEnd(node, token.index + token[0].length);
          const box = range.getBoundingClientRect();
          if (box.top >= clipping.bottom) break;
          if (!box.width || box.bottom <= clipping.top) continue;
          const row = Math.round(box.top);
          const line = lines.get(row);
          if (line) {
            line.text += token[0];
            line.left = Math.min(line.left, box.left);
            line.right = Math.max(line.right, box.right);
          } else {
            lines.set(row, { text: token[0], left: box.left, right: box.right, bottom: box.bottom });
          }
        }
      }
      context.save();
      context.beginPath();
      context.rect(clipping.left - paper.left, clipping.top - paper.top, clipping.width, clipping.height);
      context.clip();
      for (const { text, left, right, bottom } of lines.values()) {
        context.fillText(text.trim(), (rtl ? right : left) - paper.left, bottom - paper.top - descent - 2);
      }
      context.restore();
    }
  } finally {
    spread.style.transform = transform;
  }
  return true;
}
