import * as THREE from 'three';

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function createOakFloorTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#A07049';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const pw = 512 / planks;
  const tones = ['#A5744C', '#9A6943', '#AD7C54', '#92623D', '#A7764E', '#9C6C45', '#B07F57', '#966640'];

  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    ctx.fillStyle = tones[i % tones.length];
    ctx.fillRect(x, 0, pw, 512);

    // Subtle warm wood grain lines
    ctx.strokeStyle = 'rgba(72, 42, 22, 0.12)';
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 11; g++) {
      const gx = x + ((g + 0.5) / 11) * pw;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 3, 170, gx - 3, 340, gx, 512);
      ctx.stroke();
    }

    // Horizontal board end joint
    const jy = ((i * 173 + 90) % 440) + 36;
    ctx.strokeStyle = 'rgba(58, 34, 18, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, jy);
    ctx.lineTo(x + pw, jy);
    ctx.stroke();

    // Vertical plank seam
    ctx.strokeStyle = 'rgba(58, 34, 18, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 2.2, 2.6);
}

export function createPlasterTexture(baseHex = '#E6DCC9'): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Ultra-subtle velvety matte Altbau plaster micro-grain (zero repetitive stripes)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 240, 0.035)' : 'rgba(135, 114, 90, 0.028)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 2, 2);
}

export function createWoodTexture(base = '#BC8E5F', grain = '#8B6039'): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grain;
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 28; i++) {
    const y = (i / 28) * 256;
    ctx.lineWidth = 1.2 + (i % 3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (i % 2 ? 4 : -4), 170, y + (i % 2 ? -3 : 3), 256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(canvas, 1, 1);
}

export function createKnitTexture(base = '#9E523D', dark = '#763827'): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.26;
  for (let y = 8; y < 256; y += 16) {
    for (let x = 8; x < 256; x += 16) {
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(canvas, 2.5, 2.5);
}

export function createRugTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  // Burgundy-terracotta base
  ctx.fillStyle = '#8B4939';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven threads
  ctx.strokeStyle = 'rgba(250, 232, 200, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Warm inner field
  ctx.fillStyle = '#9C5643';
  ctx.fillRect(36, 36, 440, 440);

  // Cream stitched border
  ctx.strokeStyle = '#E6CCA0';
  ctx.lineWidth = 7;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(42, 42, 428, 428);
  ctx.setLineDash([]);

  // Two signature ochre woven stripes
  ctx.fillStyle = '#C99246';
  ctx.fillRect(46, 128, 420, 42);
  ctx.fillRect(46, 342, 420, 42);

  // Subtle geometric diamond motifs in the middle
  ctx.strokeStyle = '#E8D1AA';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const cx = 146 + i * 110;
    const cy = 256;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 26, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 26, cy);
    ctx.closePath();
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1);
}

export function createPhotoPaintingTexture(idx: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(200, 160);
  const scenes: Array<() => void> = [
    // Mainufer dusk
    () => {
      const g = ctx.createLinearGradient(0, 0, 0, 160);
      g.addColorStop(0, '#364764');
      g.addColorStop(0.6, '#B06E58');
      g.addColorStop(1, '#E8B680');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = '#2B3140';
      ctx.fillRect(28, 60, 18, 52);
      ctx.fillRect(54, 38, 20, 74);
      ctx.fillRect(88, 50, 22, 62);
      ctx.fillRect(126, 44, 18, 68);
      ctx.fillStyle = '#293344';
      ctx.fillRect(0, 112, 200, 48);
    },
    // Alborz sunrise
    () => {
      const g = ctx.createLinearGradient(0, 0, 0, 160);
      g.addColorStop(0, '#A0B5CC');
      g.addColorStop(0.55, '#E2B8A6');
      g.addColorStop(1, '#F5DEC4');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = '#73798D';
      ctx.beginPath();
      ctx.moveTo(0, 128);
      ctx.lineTo(58, 52);
      ctx.lineTo(112, 92);
      ctx.lineTo(156, 42);
      ctx.lineTo(200, 82);
      ctx.lineTo(200, 160);
      ctx.lineTo(0, 160);
      ctx.fill();
    },
    // Lili sunbeam
    () => {
      ctx.fillStyle = '#A2704A';
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = 'rgba(252, 232, 188, 0.58)';
      ctx.fillRect(34, 24, 132, 108);
      ctx.fillStyle = '#F6EBDF';
      ctx.beginPath();
      ctx.ellipse(104, 88, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D5844C';
      ctx.beginPath();
      ctx.ellipse(94, 80, 18, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
    },
    // Heidelberg bridge
    () => {
      ctx.fillStyle = '#C4CDD2';
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = '#6D7E71';
      ctx.fillRect(0, 60, 200, 50);
      ctx.fillStyle = '#A85F4E';
      ctx.fillRect(0, 96, 200, 32);
      ctx.fillStyle = '#7F939D';
      ctx.fillRect(0, 126, 200, 34);
    },
    // Flohmarkt vinyls
    () => {
      ctx.fillStyle = '#E5D8C2';
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = '#3B5242';
      ctx.fillRect(24, 34, 58, 60);
      ctx.fillStyle = '#9B4F3B';
      ctx.fillRect(72, 26, 60, 64);
      ctx.fillStyle = '#3A4F6B';
      ctx.fillRect(122, 36, 54, 58);
      ctx.fillStyle = '#AC8154';
      ctx.fillRect(14, 88, 172, 58);
    },
    // December snowy Altbau
    () => {
      ctx.fillStyle = '#232F45';
      ctx.fillRect(0, 0, 200, 160);
      ctx.fillStyle = '#3C4252';
      ctx.fillRect(16, 62, 168, 98);
      ctx.fillStyle = '#F3C070';
      ctx.fillRect(36, 84, 24, 32);
      ctx.fillRect(88, 88, 24, 30);
      ctx.fillRect(140, 80, 24, 34);
    },
  ];
  scenes[idx % scenes.length]();
  return finalizeTexture(canvas, 1, 1);
}

export function createDiaryPagesTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(256, 192);
  ctx.fillStyle = '#FBF4E5';
  ctx.fillRect(0, 0, 256, 192);
  // Center spine shadow
  const spine = ctx.createLinearGradient(118, 0, 138, 0);
  spine.addColorStop(0, 'rgba(65,45,30,0)');
  spine.addColorStop(0.5, 'rgba(65,45,30,0.22)');
  spine.addColorStop(1, 'rgba(65,45,30,0)');
  ctx.fillStyle = spine;
  ctx.fillRect(118, 0, 20, 192);

  // Delicate ruled lines + warm handwritten strokes
  ctx.strokeStyle = 'rgba(110, 88, 66, 0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 24; y < 176; y += 16) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(112, y);
    ctx.moveTo(144, y);
    ctx.lineTo(238, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(55, 42, 32, 0.55)';
  ctx.lineWidth = 2.2;
  for (let y = 38; y < 140; y += 18) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(94 + (y % 15), y);
    ctx.moveTo(152, y);
    ctx.lineTo(228 - (y % 18), y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, 1, 1);
}

export function createTvStillTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(320, 180);
  const g = ctx.createRadialGradient(195, 76, 12, 160, 90, 180);
  g.addColorStop(0, '#E9B97A');
  g.addColorStop(0.45, '#8A4E36');
  g.addColorStop(1, '#261B16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 320, 180);
  // Subtle letterbox bars
  ctx.fillStyle = '#120E0C';
  ctx.fillRect(0, 0, 320, 20);
  ctx.fillRect(0, 160, 320, 20);
  // Cozy warm window silhouette inside the film frame
  ctx.fillStyle = 'rgba(255, 232, 190, 0.32)';
  ctx.fillRect(166, 46, 56, 78);
  return finalizeTexture(canvas, 1, 1);
}
