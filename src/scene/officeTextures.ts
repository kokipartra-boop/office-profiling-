import * as THREE from 'three';

export interface OfficeTextureSet {
  woodFloor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  corkboard: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  screenTextures: Record<'parser' | 'quality' | 'stats' | 'summary', THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function createWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(512, 512);
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#d6b692';
  ctx.fillRect(0, 0, 512, 512);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 512, 512);

  const plankHeight = 64;
  const tones = ['#d8b894', '#cfa982', '#dec19e', '#c9a279'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankHeight;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const tone = tones[(row * 3 + col + 4) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, 252, plankHeight - 4);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(130, 90, 55, 0.14)';
      ctx.lineWidth = 1;
      bumpCtx.strokeStyle = 'rgba(50, 50, 50, 0.28)';
      bumpCtx.lineWidth = 1;
      for (let g = 0; g < 7; g++) {
        const gy = y + 8 + g * 8;
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(x + 80, gy + ((g % 2) - 0.5) * 4, x + 170, gy - ((g % 2) - 0.5) * 3, x + 250, gy);
        ctx.stroke();

        bumpCtx.beginPath();
        bumpCtx.moveTo(x + 4, gy);
        bumpCtx.lineTo(x + 250, gy);
        bumpCtx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = 'rgba(105, 72, 45, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 254, plankHeight - 2);

      bumpCtx.strokeStyle = '#303030';
      bumpCtx.lineWidth = 2;
      bumpCtx.strokeRect(x + 1, y + 1, 254, plankHeight - 2);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2.5);
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 2.5);
  bump.anisotropy = maxAnisotropy;

  return { map, bump };
}

function createWovenRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, 512, 320);

  // Cozy geometric border
  ctx.strokeStyle = '#c5b7a5';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 284);

  ctx.strokeStyle = '#8da497';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 452, 260);

  // Subtle weave pattern
  ctx.fillStyle = 'rgba(140, 120, 100, 0.08)';
  for (let y = 36; y < 284; y += 8) {
    for (let x = 36; x < 476; x += 12) {
      if ((x + y) % 16 === 0) {
        ctx.fillRect(x, y, 6, 3);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlasterWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f5efe6';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(215, 200, 182, 0.16)' : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCorkboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#c49a6c';
  ctx.fillRect(0, 0, 256, 160);

  // Subtle cork speckles
  for (let i = 0; i < 400; i++) {
    const x = (i * 47) % 256;
    const y = (i * 89) % 160;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 95, 55, 0.25)' : 'rgba(225, 190, 145, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Pinned sticky notes illustrating CSV workflow
  const notes = [
    { x: 22, y: 24, w: 46, h: 48, color: '#f7e6a4', line: '#c87d4b' },
    { x: 82, y: 20, w: 48, h: 46, color: '#dfeee4', line: '#5b8a72' },
    { x: 144, y: 26, w: 46, h: 48, color: '#dce8f5', line: '#4f7cac' },
    { x: 202, y: 22, w: 38, h: 46, color: '#eedff0', line: '#9c6b98' }
  ];

  notes.forEach((n) => {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(n.x + 2, n.y + 3, n.w, n.h);
    ctx.fillStyle = n.color;
    ctx.fillRect(n.x, n.y, n.w, n.h);
    ctx.fillStyle = n.line;
    ctx.fillRect(n.x + 6, n.y + 10, n.w - 14, 4);
    ctx.fillStyle = 'rgba(60, 50, 42, 0.35)';
    ctx.fillRect(n.x + 6, n.y + 20, n.w - 12, 3);
    ctx.fillRect(n.x + 6, n.y + 28, n.w - 18, 3);
    // Pin head
    ctx.fillStyle = n.line;
    ctx.beginPath();
    ctx.arc(n.x + n.w / 2, n.y + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Lower chart card on corkboard
  ctx.fillStyle = '#fcfaf6';
  ctx.fillRect(28, 92, 200, 48);
  ctx.fillStyle = '#5b8a72';
  ctx.fillRect(42, 118, 18, 14);
  ctx.fillStyle = '#c87d4b';
  ctx.fillRect(68, 108, 18, 24);
  ctx.fillStyle = '#4f7cac';
  ctx.fillRect(94, 102, 18, 30);
  ctx.fillStyle = '#9c6b98';
  ctx.fillRect(120, 112, 18, 20);
  ctx.fillStyle = '#6f655c';
  ctx.fillRect(150, 106, 62, 4);
  ctx.fillRect(150, 116, 48, 4);
  ctx.fillRect(150, 126, 54, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(42, 32, 22, 0.45)');
  grad.addColorStop(0.55, 'rgba(42, 32, 22, 0.18)');
  grad.addColorStop(1, 'rgba(42, 32, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMonitorScreenTexture(
  variant: 'parser' | 'quality' | 'stats' | 'summary',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);

  // Soft warm cream-slate screen (comfortable, non-neon)
  ctx.fillStyle = '#fdfaf4';
  ctx.fillRect(0, 0, 256, 160);

  const headerColors = {
    parser: '#c87d4b',
    quality: '#5b8a72',
    stats: '#4f7cac',
    summary: '#9c6b98'
  };
  const titles = {
    parser: '01 PARSER · CSV',
    quality: '02 QUALITY AUDIT',
    stats: '03 STATS & IQR',
    summary: '04 PROFILE CARD'
  };

  ctx.fillStyle = headerColors[variant];
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(titles[variant], 12, 19);

  if (variant === 'parser') {
    ctx.fillStyle = '#e8dfd2';
    ctx.fillRect(14, 42, 228, 18);
    ctx.fillStyle = '#6f655c';
    ctx.font = '11px monospace';
    ctx.fillText('DELIM: ,  |  UTF-8  |  18 ROWS', 20, 55);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f3ece2' : '#ffffff';
      ctx.fillRect(14, 68 + i * 20, 228, 16);
      ctx.fillStyle = '#8b7e72';
      ctx.fillRect(20, 74 + i * 20, 45, 4);
      ctx.fillRect(76, 74 + i * 20, 62, 4);
      ctx.fillRect(150, 74 + i * 20, 70, 4);
    }
  } else if (variant === 'quality') {
    const checks = [
      { label: 'Missing Cells', ok: false },
      { label: 'Column Types', ok: true },
      { label: 'Date ISO Check', ok: true },
      { label: 'Duplicate Rows', ok: false }
    ];
    checks.forEach((c, idx) => {
      const y = 44 + idx * 26;
      ctx.fillStyle = '#f2ece3';
      ctx.fillRect(14, y, 228, 20);
      ctx.fillStyle = c.ok ? '#5b8a72' : '#d2864b';
      ctx.beginPath();
      ctx.arc(28, y + 10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a322b';
      ctx.font = '11px sans-serif';
      ctx.fillText(c.label, 42, y + 14);
    });
  } else if (variant === 'stats') {
    // Mini bar chart + outlier dot
    const bars = [42, 68, 54, 86, 36, 22];
    bars.forEach((h, idx) => {
      ctx.fillStyle = idx === 3 ? '#c87d4b' : '#4f7cac';
      ctx.fillRect(24 + idx * 34, 134 - h, 22, h);
    });
    ctx.strokeStyle = '#d8cec0';
    ctx.beginPath();
    ctx.moveTo(16, 134);
    ctx.lineTo(240, 134);
    ctx.stroke();
  } else {
    // Summary score card
    ctx.fillStyle = '#f3ece4';
    ctx.fillRect(14, 42, 82, 98);
    ctx.fillStyle = '#9c6b98';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('94%', 28, 92);
    ctx.fillStyle = '#6f655c';
    ctx.font = '10px sans-serif';
    ctx.fillText('HEALTH', 32, 112);

    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#ebe3d8';
      ctx.fillRect(108, 44 + i * 24, 134, 16);
      ctx.fillStyle = '#9c6b98';
      ctx.fillRect(114, 50 + i * 24, 86 - i * 10, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createOfficeTextures(renderer: THREE.WebGLRenderer): OfficeTextureSet {
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const wood = createWoodTextures(maxAnisotropy);
  const wovenRug = createWovenRugTexture(maxAnisotropy);
  const plasterWall = createPlasterWallTexture(maxAnisotropy);
  const corkboard = createCorkboardTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();
  const screenTextures = {
    parser: createMonitorScreenTexture('parser', maxAnisotropy),
    quality: createMonitorScreenTexture('quality', maxAnisotropy),
    stats: createMonitorScreenTexture('stats', maxAnisotropy),
    summary: createMonitorScreenTexture('summary', maxAnisotropy)
  };

  return {
    woodFloor: wood.map,
    woodBump: wood.bump,
    wovenRug,
    plasterWall,
    corkboard,
    contactShadow,
    screenTextures,
    dispose: () => {
      wood.map.dispose();
      wood.bump.dispose();
      wovenRug.dispose();
      plasterWall.dispose();
      corkboard.dispose();
      contactShadow.dispose();
      Object.values(screenTextures).forEach((t) => t.dispose());
    }
  };
}
