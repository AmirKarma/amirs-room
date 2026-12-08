/**
 * Live 2D Canvas Retro Cartoon Renderer — drives BOTH:
 * 1. The live 3D TV screen (THREE.CanvasTexture updating every frame!)
 * 2. The full-size TV viewport inside CinemaOverlay
 *
 * Two cozy vintage channels:
 * - 'cat-mouse' : Classic Tom & Jerry–inspired slapstick living-room chase
 * - 'spiderman' : Classic animated Spider-Man web-swinging over twilight rooftops
 */

export type TvChannel = 'cat-mouse' | 'spiderman';

function drawCatAndMouse(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // 1. Vintage 1950s warm Technicolor living-room backdrop
  const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  wallGrad.addColorStop(0, '#E9D6B5');
  wallGrad.addColorStop(1, '#D7BE94');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h * 0.72);

  // Subtle retro wallpaper vertical stripes
  ctx.fillStyle = 'rgba(176, 134, 86, 0.16)';
  for (let x = 0; x < w; x += 26) {
    ctx.fillRect(x, 0, 10, h * 0.72);
  }

  // Warm baseboard & polished wooden floor
  ctx.fillStyle = '#B88759';
  ctx.fillRect(0, h * 0.65, w, h * 0.08);
  ctx.fillStyle = '#8E5F39';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Floorboard highlight lines
  ctx.strokeStyle = 'rgba(55, 32, 16, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w, h * 0.72);
  ctx.moveTo(0, h * 0.85);
  ctx.lineTo(w, h * 0.85);
  ctx.stroke();

  // Iconic curved wooden mousehole on the right baseboard
  const holeX = w * 0.85;
  const holeY = h * 0.73;
  ctx.fillStyle = '#2B1B12';
  ctx.beginPath();
  ctx.arc(holeX, holeY - 12, 16, Math.PI, 0);
  ctx.lineTo(holeX + 16, holeY);
  ctx.lineTo(holeX - 16, holeY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6A4326';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Little red velvet floor cushion in the middle
  const cushX = w * 0.44;
  const cushY = h * 0.77;
  ctx.fillStyle = '#9F3C32';
  ctx.beginPath();
  ctx.ellipse(cushX, cushY, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3B2218';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Loop cycle: 6.2s slapstick chase!
  // 0.00..0.62 -> Mouse runs left-to-right with cheese, Cat chases right behind!
  // 0.62..0.82 -> Mouse safely inside hole peeking out; Cat skids & bonks with circling dizzy stars!
  // 0.82..1.00 -> Mouse dashes back left waving cheese; Cat scrambles after!
  const cycle = (t % 6.2) / 6.2;

  let mouseX = -20;
  let mouseY = h * 0.74;
  let mouseDir = 1;
  let mouseInHole = false;

  let catX = -70;
  let catY = h * 0.69;
  let catDir = 1;
  let catDizzy = false;

  if (cycle < 0.6) {
    const p = cycle / 0.6;
    mouseX = -15 + p * (holeX + 12);
    // Cute cartoon leap over the red cushion around p = 0.45
    const jump = Math.max(0, Math.sin(((p - 0.32) / 0.28) * Math.PI)) * (p > 0.32 && p < 0.6 ? 26 : 0);
    mouseY = h * 0.75 - Math.abs(Math.sin(t * 18)) * 5 - jump;

    const cp = Math.max(0, p - 0.16) / 0.84;
    catX = -48 + cp * (holeX - 24);
    const cJump = Math.max(0, Math.sin(((cp - 0.38) / 0.25) * Math.PI)) * (cp > 0.38 && cp < 0.63 ? 20 : 0);
    catY = h * 0.7 - Math.abs(Math.sin(t * 14)) * 7 - cJump;
  } else if (cycle < 0.82) {
    mouseInHole = true;
    mouseX = holeX - 2;
    mouseY = holeY - 6;
    catX = holeX - 38;
    catY = h * 0.7;
    catDizzy = true;
  } else {
    const p = (cycle - 0.82) / 0.18;
    mouseDir = -1;
    catDir = -1;
    mouseX = holeX - p * (holeX + 35);
    mouseY = h * 0.75 - Math.abs(Math.sin(t * 20)) * 6;
    catX = holeX - 36 - Math.max(0, p - 0.15) * (holeX + 40);
    catY = h * 0.7 - Math.abs(Math.sin(t * 15)) * 7;
  }

  // Dust cloud puffs behind running cat
  if (!catDizzy) {
    for (let i = 0; i < 3; i++) {
      const px = catX - catDir * (22 + i * 11);
      const py = h * 0.77 - ((t * 22 + i * 7) % 10);
      ctx.fillStyle = `rgba(248, 240, 224, ${0.62 - i * 0.16})`;
      ctx.beginPath();
      ctx.arc(px, py, 6 - i * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- DRAW SLATE-BLUE CARTOON CAT ("Tom"-inspired) ----
  ctx.save();
  ctx.translate(catX, catY);
  ctx.scale(catDir, 1);

  // Tail
  ctx.strokeStyle = '#536A82';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.quadraticCurveTo(-34, -8 + Math.sin(t * 12) * 5, -28, -20);
  ctx.stroke();

  // Stretched chase torso
  ctx.fillStyle = '#5C748C';
  ctx.strokeStyle = '#241B16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 4, 22, 11, catDizzy ? 0.18 : -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream belly & white paws
  ctx.fillStyle = '#ECE4D8';
  ctx.beginPath();
  ctx.ellipse(3, 8, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = catDizzy ? 0 : Math.sin(t * 18) * 9;
  ctx.strokeStyle = '#5C748C';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-12, 10);
  ctx.lineTo(-16 + legSwing, 22);
  ctx.moveTo(12, 10);
  ctx.lineTo(18 - legSwing, 21);
  ctx.stroke();
  ctx.fillStyle = '#F7F2EA';
  ctx.beginPath();
  ctx.arc(-16 + legSwing, 22, 3.8, 0, Math.PI * 2);
  ctx.arc(18 - legSwing, 21, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Cat Head
  ctx.save();
  ctx.translate(18, -8);
  // Pointy ears
  ctx.fillStyle = '#5C748C';
  ctx.beginPath();
  ctx.moveTo(-7, -8);
  ctx.lineTo(-10, -21);
  ctx.lineTo(-1, -12);
  ctx.moveTo(2, -12);
  ctx.lineTo(8, -21);
  ctx.lineTo(9, -7);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -3, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // White muzzle
  ctx.fillStyle = '#F3ECE2';
  ctx.beginPath();
  ctx.ellipse(5, 1, 7.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big cartoon yellow-white eyes
  ctx.fillStyle = '#FDF4C4';
  ctx.beginPath();
  ctx.ellipse(2, -5, 4, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8, -5, 3.5, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E1916';
  ctx.beginPath();
  ctx.arc(3.5, -4.5, 1.7, 0, Math.PI * 2);
  ctx.arc(9.2, -4.5, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Dizzy golden stars spinning over head when skidding!
  if (catDizzy) {
    for (let s = 0; s < 3; s++) {
      const ang = t * 5 + (s * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 14;
      const sy = -22 + Math.sin(ang) * 4.5;
      ctx.fillStyle = '#F9CE5C';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.restore();

  // ---- DRAW CUTE BROWN MOUSE ("Jerry"-inspired) + CHEESE WEDGE ----
  ctx.save();
  ctx.translate(mouseX, mouseY);
  ctx.scale(mouseDir, 1);

  if (mouseInHole) {
    // Cheeky peeking mouse inside the mousehole!
    ctx.fillStyle = '#B87646';
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5, -8, 5.5, 0, Math.PI * 2);
    ctx.arc(5, -8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -1, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(-2.5, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(2.5, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1916';
    ctx.beginPath();
    ctx.arc(-2.5, -2, 1.1, 0, Math.PI * 2);
    ctx.arc(2.5, -2, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Curly pink tail
    ctx.strokeStyle = '#E09A8E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-18, -4 + Math.sin(t * 20) * 4, -22, 3);
    ctx.stroke();

    // Plump mouse body & round pink-lined ears
    ctx.fillStyle = '#B87646';
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 2, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(4, -7, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F0B6AC';
    ctx.beginPath();
    ctx.arc(4, -7, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Head & bright eye
    ctx.fillStyle = '#C4814F';
    ctx.beginPath();
    ctx.arc(8, -1, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E1916';
    ctx.beginPath();
    ctx.arc(10.5, -2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Carrying a bright golden wedge of Swiss cheese!
    ctx.fillStyle = '#F6C74D';
    ctx.strokeStyle = '#7C5418';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(24, -8);
    ctx.lineTo(22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D49A28';
    ctx.beginPath();
    ctx.arc(18, -2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpidermanSwing(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // 1. Warm amber-to-indigo comic dusk skyline
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1F2C48');
  sky.addColorStop(0.55, '#594258');
  sky.addColorStop(1, '#D58457');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm crescent moon & soft twilight stars
  ctx.fillStyle = '#FBE8C0';
  ctx.beginPath();
  ctx.arc(w * 0.2, h * 0.24, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#25324E';
  ctx.beginPath();
  ctx.arc(w * 0.2 + 6, h * 0.22, 13, 0, Math.PI * 2);
  ctx.fill();

  // Scrolling distant & foreground warm comic skyscrapers
  const scrollFar = (t * 24) % 90;
  ctx.fillStyle = '#2E344B';
  for (let x = -90; x < w + 90; x += 45) {
    const idx = Math.abs(Math.floor((x + scrollFar) / 45));
    const bh = 46 + ((idx * 37) % 58);
    ctx.fillRect(x - scrollFar, h - bh, 38, bh);
  }

  const scrollNear = (t * 58) % 120;
  for (let i = -1; i < 6; i++) {
    const bx = i * 90 - scrollNear;
    const bh = 55 + ((i + 10) % 3) * 26;
    ctx.fillStyle = '#1E2231';
    ctx.fillRect(bx, h - bh, 68, bh);
    // Warm lit apartment windows
    ctx.fillStyle = '#F4C16E';
    for (let wy = h - bh + 10; wy < h - 10; wy += 16) {
      for (let wx = bx + 10; wx < bx + 56; wx += 18) {
        if ((Math.floor(wx + wy) % 3) !== 0) {
          ctx.fillRect(wx, wy, 9, 9);
        }
      }
    }
  }

  // 2. Spider-Man pendulum web-swing arc!
  const swingPhase = Math.sin(t * 2.15); // -1 .. +1
  const anchorX = w * 0.62 + swingPhase * 28;
  const anchorY = -10;
  const spX = w * 0.48 + swingPhase * (w * 0.26);
  const spY = h * 0.48 - Math.cos(swingPhase * 1.15) * 24 + 20;

  // Silky web line up to the skyscraper offscreen
  ctx.strokeStyle = 'rgba(248, 244, 236, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(spX + 6, spY - 8);
  ctx.lineTo(anchorX, anchorY);
  ctx.stroke();

  // Animated Spider-Man silhouette tilting into the swing!
  ctx.save();
  ctx.translate(spX, spY);
  ctx.rotate(-swingPhase * 0.55);

  // Reaching arm holding the web
  ctx.strokeStyle = '#C93632';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(8, -15);
  ctx.stroke();

  // Dynamic tucked legs
  ctx.strokeStyle = '#28456E';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-2, 6);
  ctx.lineTo(-14, 15);
  ctx.lineTo(-4, 21);
  ctx.moveTo(2, 6);
  ctx.lineTo(13, 18);
  ctx.stroke();

  // Crimson torso
  ctx.fillStyle = '#C93632';
  ctx.strokeStyle = '#1D1816';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 1, 7.5, 10, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Masked head + expressive crisp white lenses
  ctx.fillStyle = '#D43833';
  ctx.beginPath();
  ctx.arc(4, -10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.ellipse(7, -11, 3.6, 2.1, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Comic "THWIP!" burst briefly at the peak of each swing
  if (Math.abs(swingPhase) > 0.88) {
    ctx.save();
    ctx.translate(w * 0.72, h * 0.24);
    ctx.fillStyle = '#FAF0D6';
    ctx.strokeStyle = '#9C322B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-28, -11, 56, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9C322B';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('THWIP!', 0, 3.5);
    ctx.restore();
  }
}

export function renderTvCartoonFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  channel: TvChannel,
  timeSec: number
) {
  ctx.clearRect(0, 0, w, h);

  if (channel === 'cat-mouse') {
    drawCatAndMouse(ctx, w, h, timeSec);
  } else {
    drawSpidermanSwing(ctx, w, h, timeSec);
  }

  // Subtle warm CRT scanlines & soft curved corner vignette
  ctx.fillStyle = 'rgba(20, 14, 10, 0.12)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.2);
  }

  const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 12, 8, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle amber retro channel bug in top-right corner
  ctx.fillStyle = 'rgba(24, 18, 14, 0.56)';
  ctx.beginPath();
  ctx.roundRect(w - 58, 10, 48, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#F6D396';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(channel === 'cat-mouse' ? 'CH 01' : 'CH 02', w - 34, 22);
}
