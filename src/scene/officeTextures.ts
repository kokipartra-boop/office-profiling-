import * as THREE from 'three';

export type CharacterTextureId =
  | 'parser'
  | 'quality'
  | 'stats'
  | 'summary'
  | 'leader'
  | 'architect'
  | 'designer'
  | 'crafter';

export type ScreenTextureId =
  | CharacterTextureId
  | 'storyboard'
  | 'storyboard1'
  | 'storyboard2'
  | 'storyboard3'
  | 'slidePreview';

export interface CharacterPixelTextures {
  headFaces: THREE.CanvasTexture[]; // [+x, -x, +y, -y, +z, -z]
  torsoFaces: THREE.CanvasTexture[]; // [+x, -x, +y, -y, +z, -z]
  sleeve: THREE.CanvasTexture;
  hand: THREE.CanvasTexture;
  pants: THREE.CanvasTexture;
  shoe: THREE.CanvasTexture;
  cap: THREE.CanvasTexture;
}

export interface OfficeTextureSet {
  woodFloor: THREE.CanvasTexture;
  woodFloorWarm: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  dataGridRug: THREE.CanvasTexture;
  studioColorRug: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  plasterWallCool: THREE.CanvasTexture;
  plasterWallWarm: THREE.CanvasTexture;
  corkboard: THREE.CanvasTexture;
  auditMatrixBoard: THREE.CanvasTexture;
  serverRackFront: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  screenTextures: Record<ScreenTextureId, THREE.CanvasTexture>;
  characterSkins: Record<CharacterTextureId, CharacterPixelTextures>;
  courtyardGrass: THREE.CanvasTexture;
  courtyardStone: THREE.CanvasTexture;
  soilSide: THREE.CanvasTexture;
  voxelLeaf: THREE.CanvasTexture;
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
  mapCool: THREE.CanvasTexture;
  mapWarm: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const buildPlankAlbedo = (
    baseColor: string,
    tones: string[],
    grainStroke: string,
    seamStroke: string
  ): THREE.CanvasTexture => {
    const [canvas, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);
    const plankHeight = 64;

    for (let row = 0; row < 8; row++) {
      const y = row * plankHeight;
      const offset = (row % 2) * 128;
      for (let col = -1; col < 3; col++) {
        const x = col * 256 + offset;
        const tone = tones[(row * 3 + col + 4) % tones.length];
        ctx.fillStyle = tone;
        ctx.fillRect(x + 2, y + 2, 252, plankHeight - 4);

        ctx.strokeStyle = grainStroke;
        ctx.lineWidth = 1;
        for (let g = 0; g < 7; g++) {
          const gy = y + 8 + g * 8;
          ctx.beginPath();
          ctx.moveTo(x + 4, gy);
          ctx.bezierCurveTo(
            x + 80,
            gy + ((g % 2) - 0.5) * 4,
            x + 170,
            gy - ((g % 2) - 0.5) * 3,
            x + 250,
            gy
          );
          ctx.stroke();
        }

        ctx.strokeStyle = seamStroke;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 254, plankHeight - 2);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2.5);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  // Floor 1: Light neutral ash/birch planks (analytical & clean)
  const mapCool = buildPlankAlbedo(
    '#d9dcd7',
    ['#dde0db', '#d3d7d2', '#e2e4df', '#ccd1cc'],
    'rgba(96, 108, 114, 0.13)',
    'rgba(92, 104, 112, 0.24)'
  );

  // Floor 2: Warm honey-oak studio planks (cozy & artistic)
  const mapWarm = buildPlankAlbedo(
    '#d5a474',
    ['#d9a979', '#cc9663', '#e0b384', '#c58d59'],
    'rgba(128, 76, 36, 0.16)',
    'rgba(104, 62, 30, 0.28)'
  );

  const [bumpCanvas, bumpCtx] = makeCanvas(512, 512);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 512, 512);

  const plankHeight = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankHeight;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      bumpCtx.strokeStyle = 'rgba(50, 50, 50, 0.28)';
      bumpCtx.lineWidth = 1;
      for (let g = 0; g < 7; g++) {
        const gy = y + 8 + g * 8;
        bumpCtx.beginPath();
        bumpCtx.moveTo(x + 4, gy);
        bumpCtx.lineTo(x + 250, gy);
        bumpCtx.stroke();
      }
      bumpCtx.strokeStyle = '#303030';
      bumpCtx.lineWidth = 2;
      bumpCtx.strokeRect(x + 1, y + 1, 254, plankHeight - 2);
    }
  }

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 2.5);
  bump.anisotropy = maxAnisotropy;

  return { mapCool, mapWarm, bump };
}

function createWovenRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#c5b7a5';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 284);

  ctx.strokeStyle = '#8da497';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 452, 260);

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

function createDataGridRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 352);
  ctx.fillStyle = '#e8eef2';
  ctx.fillRect(0, 0, 512, 352);

  // Outer cool slate frame
  ctx.strokeStyle = '#6f8796';
  ctx.lineWidth = 12;
  ctx.strokeRect(16, 16, 480, 320);

  // Inner soft teal accent border
  ctx.strokeStyle = '#4f9ca3';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 452, 292);

  // Structured coordinate matrix grid
  ctx.strokeStyle = 'rgba(79, 130, 146, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 64; x <= 448; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, 316);
    ctx.stroke();
  }
  for (let y = 64; y <= 288; y += 48) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(476, y);
    ctx.stroke();
  }

  // Subtle dashed inner sub-grid & corner matrix nodes
  ctx.fillStyle = '#3b8b92';
  [
    [42, 42],
    [456, 42],
    [42, 296],
    [456, 296]
  ].forEach(([nx, ny]) => {
    ctx.fillRect(nx, ny, 14, 14);
  });

  // Central focal crosshair ticks under the collaboration table
  ctx.fillStyle = 'rgba(65, 118, 134, 0.32)';
  ctx.fillRect(216, 42, 80, 5);
  ctx.fillRect(216, 305, 80, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStudioColorRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 352);
  ctx.fillStyle = '#f6ece0';
  ctx.fillRect(0, 0, 512, 352);

  // Modern artistic color-block studio geometry (comfortable cozy-tech tones)
  ctx.fillStyle = '#e7b174';
  ctx.fillRect(24, 24, 168, 138);

  ctx.fillStyle = '#df8364';
  ctx.fillRect(204, 24, 148, 92);

  ctx.fillStyle = '#53998d';
  ctx.fillRect(364, 24, 124, 186);

  ctx.fillStyle = '#a292c8';
  ctx.fillRect(24, 174, 124, 154);

  ctx.fillStyle = '#efe0cf';
  ctx.fillRect(160, 128, 192, 118);

  ctx.fillStyle = '#e69f79';
  ctx.fillRect(160, 258, 192, 70);

  ctx.fillStyle = '#e5be75';
  ctx.fillRect(364, 222, 124, 106);

  // Crisp cream divider seams between color blocks
  ctx.strokeStyle = '#faf3ea';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 316);

  // Subtle warm woven stipple
  ctx.fillStyle = 'rgba(255, 250, 242, 0.14)';
  for (let y = 24; y < 328; y += 10) {
    for (let x = 24; x < 488; x += 14) {
      if ((x + y) % 20 === 0) ctx.fillRect(x, y, 5, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPlasterWallTexture(
  baseHex: string,
  speckA: string,
  speckB: string,
  stripeColor: string | null,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? speckA : speckB;
    ctx.fillRect(x, y, 3, 3);
  }

  if (stripeColor) {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, 212, 256, 4);
    ctx.fillRect(126, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAuditMatrixBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(320, 176);
  ctx.fillStyle = '#e9f0f4';
  ctx.fillRect(0, 0, 320, 176);

  // Header bar (deep cool slate-teal)
  ctx.fillStyle = '#243f4d';
  ctx.fillRect(0, 0, 320, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DATA AUDIT MATRIX', 14, 22);

  ctx.fillStyle = '#459a8e';
  ctx.fillRect(232, 8, 76, 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('HEALTH 94%', 238, 20);

  // Column labels
  ctx.fillStyle = '#d3e0e7';
  ctx.fillRect(12, 40, 296, 20);
  ctx.fillStyle = '#243a47';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('COLUMN', 18, 53);
  ctx.fillText('TYPE', 98, 53);
  ctx.fillText('NULL', 148, 53);
  ctx.fillText('DUP', 190, 53);
  ctx.fillText('STATUS', 236, 53);

  const rows = [
    { col: 'order_id', type: 'STR', nulls: '0%', dup: '2', status: 'ISSUE', color: '#cf7c3c' },
    { col: 'menu_id', type: 'KEY', nulls: '0%', dup: '0', status: 'CLEAN', color: '#398a7e' },
    { col: 'unit_price', type: 'NUM', nulls: '3%', dup: '0', status: 'WARN', color: '#c89236' },
    { col: 'order_date', type: 'DATE', nulls: '1%', dup: '0', status: 'ANOM', color: '#c25e4d' }
  ];

  rows.forEach((r, idx) => {
    const y = 64 + idx * 24;
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#e5edf2';
    ctx.fillRect(12, y, 296, 21);
    ctx.strokeStyle = '#b9ccd6';
    ctx.lineWidth = 1;
    ctx.strokeRect(12, y, 296, 21);

    ctx.fillStyle = '#1f303b';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(r.col, 18, y + 14);
    ctx.fillStyle = '#475f6e';
    ctx.font = '10px monospace';
    ctx.fillText(r.type, 98, y + 14);
    ctx.fillText(r.nulls, 148, y + 14);
    ctx.fillText(r.dup, 194, y + 14);

    // Status matrix block
    ctx.fillStyle = r.color;
    ctx.fillRect(236, y + 3, 60, 15);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(r.status, 249, y + 14);
  });

  // Footer spark summary
  ctx.fillStyle = '#cad8e0';
  ctx.fillRect(12, 162, 296, 7);
  ctx.fillStyle = '#398a7e';
  ctx.fillRect(12, 162, 218, 7);
  ctx.fillStyle = '#c89236';
  ctx.fillRect(230, 162, 48, 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createServerRackFrontTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 192);
  ctx.fillStyle = '#2f3c46';
  ctx.fillRect(0, 0, 128, 192);

  // Inner rack bezel
  ctx.strokeStyle = '#536775';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 116, 180);

  // 5 voxel blade bays with vents and calm teal/amber LEDs
  for (let i = 0; i < 5; i++) {
    const y = 14 + i * 34;
    ctx.fillStyle = '#3b4a56';
    ctx.fillRect(12, y, 104, 26);
    ctx.fillStyle = '#25313a';
    for (let v = 0; v < 5; v++) {
      ctx.fillRect(18 + v * 11, y + 7, 7, 12);
    }
    // Status LEDs (subtle cozy-tech)
    ctx.fillStyle = i === 2 ? '#e3a84f' : '#58b8b2';
    ctx.fillRect(86, y + 9, 6, 6);
    ctx.fillStyle = '#73c7b4';
    ctx.fillRect(98, y + 9, 6, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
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
    ctx.fillStyle = n.line;
    ctx.beginPath();
    ctx.arc(n.x + n.w / 2, n.y + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  });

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
  variant: ScreenTextureId,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);

  const isAnalytical =
    variant === 'parser' || variant === 'quality' || variant === 'stats' || variant === 'summary';
  ctx.fillStyle = isAnalytical ? '#f4f8fa' : '#fdf7ef';
  ctx.fillRect(0, 0, 256, 160);

  const headerColors: Record<ScreenTextureId, string> = {
    parser: '#347d86',
    quality: '#458a76',
    stats: '#3f6d99',
    summary: '#6b5b8c',
    leader: '#354b45',
    architect: '#d96b43',
    designer: '#3d8b80',
    crafter: '#6a67b8',
    storyboard: '#c87d4b',
    storyboard1: '#d96b43',
    storyboard2: '#e09a43',
    storyboard3: '#4b9187',
    slidePreview: '#362d29'
  };
  const titles: Record<ScreenTextureId, string> = {
    parser: '01 PARSER · SCHEMA',
    quality: '02 QUALITY VALIDATION',
    stats: '03 STATS · DIST & IQR',
    summary: '04 AUDIT SUMMARY',
    leader: '00 LEAD COMMAND',
    architect: '05 STORYLINE ARC',
    designer: '06 SLIDE DESIGN',
    crafter: '07 CHART STUDIO',
    storyboard: 'STUDIO STORYBOARD',
    storyboard1: '01 HOOK  ·  02 SCOPE',
    storyboard2: '03 AUDIT ·  04 INSIGHT',
    storyboard3: '05 CHART ·  06 ACTION',
    slidePreview: 'CREATIVE DECK PREVIEW'
  };

  ctx.fillStyle = headerColors[variant];
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(titles[variant], 12, 19);

  if (variant === 'parser') {
    // Crisp CSV data table grid with detected type tags
    ctx.fillStyle = '#dde7ec';
    ctx.fillRect(12, 36, 232, 18);
    ctx.fillStyle = '#2d4652';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('ID_STR | QTY_NUM | DATE_ISO', 18, 48);
    for (let i = 0; i < 4; i++) {
      const y = 58 + i * 23;
      ctx.fillStyle = i === 2 ? '#fbe9d7' : i % 2 === 0 ? '#ffffff' : '#ebf1f4';
      ctx.fillRect(12, y, 232, 19);
      ctx.strokeStyle = '#d1dee5';
      ctx.strokeRect(12, y, 232, 19);
      ctx.fillStyle = '#4f6b78';
      ctx.fillRect(18, y + 7, 38, 5);
      ctx.fillRect(68, y + 7, 48, 5);
      ctx.fillStyle = i === 2 ? '#d0743c' : '#3a8b90';
      ctx.fillRect(132, y + 7, 66, 5);
      ctx.fillRect(212, y + 5, 22, 9);
    }
  } else if (variant === 'quality') {
    const checks = [
      { label: 'Missing Cells', pct: '97%', bar: 118, ok: false },
      { label: 'FK Menu Check', pct: '100%', bar: 126, ok: true },
      { label: 'Date ISO Valid', pct: '94%', bar: 112, ok: false },
      { label: 'Exact Dups', pct: '92%', bar: 104, ok: false }
    ];
    checks.forEach((c, idx) => {
      const y = 38 + idx * 28;
      ctx.fillStyle = '#e8eff2';
      ctx.fillRect(12, y, 232, 22);
      ctx.fillStyle = c.ok ? '#459a8e' : '#d88c4a';
      ctx.fillRect(18, y + 5, 12, 12);
      ctx.fillStyle = '#283d46';
      ctx.font = '10px sans-serif';
      ctx.fillText(c.label, 36, y + 14);
      ctx.fillStyle = '#cfe0e6';
      ctx.fillRect(126, y + 7, 108, 8);
      ctx.fillStyle = c.ok ? '#459a8e' : '#d88c4a';
      ctx.fillRect(126, y + 7, Math.min(108, c.bar - 18), 8);
    });
  } else if (variant === 'stats') {
    // Crisp distribution bars + IQR band + min/mean/max footer
    ctx.fillStyle = '#e5eef4';
    ctx.fillRect(14, 38, 228, 88);
    const bars = [34, 56, 48, 76, 62, 28];
    bars.forEach((h, idx) => {
      ctx.fillStyle = idx === 3 ? '#d88c4a' : '#4a7ea8';
      ctx.fillRect(24 + idx * 35, 118 - h, 22, h);
    });
    ctx.strokeStyle = '#9bb2c4';
    ctx.beginPath();
    ctx.moveTo(18, 118);
    ctx.lineTo(238, 118);
    ctx.stroke();
    ctx.fillStyle = '#335269';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('MIN:12  MEAN:48.4  MAX:142', 20, 144);
  } else if (variant === 'leader') {
    const nodes = [
      { x: 20, color: '#c87d4b', label: '01' },
      { x: 74, color: '#5b8a72', label: '02' },
      { x: 128, color: '#4f7cac', label: '03' },
      { x: 182, color: '#9c6b98', label: '04' }
    ];
    nodes.forEach((n) => {
      ctx.fillStyle = '#f2ece2';
      ctx.fillRect(n.x, 44, 46, 36);
      ctx.fillStyle = n.color;
      ctx.fillRect(n.x, 44, 46, 8);
      ctx.fillStyle = '#3a322b';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(n.label, n.x + 15, 70);
    });
    ctx.fillStyle = '#e8dfd2';
    ctx.fillRect(20, 96, 208, 44);
    ctx.fillStyle = '#354b45';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('DELEGATE -> CENTER COMBINE', 30, 122);
  } else if (variant === 'architect') {
    // 3-act narrative storyboard cards with flow arrows
    ['01 HOOK & CONTEXT', '02 KEY FINDINGS', '03 NEXT ACTIONS'].forEach((label, idx) => {
      const y = 40 + idx * 38;
      ctx.fillStyle = '#f9e9df';
      ctx.fillRect(14, y, 228, 30);
      ctx.fillStyle = idx === 1 ? '#e0a448' : '#d96b43';
      ctx.fillRect(14, y, 8, 30);
      ctx.fillStyle = '#3a2d26';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(label, 30, y + 19);
    });
  } else if (variant === 'designer') {
    // Creative palette swatches + typography & 2-col layout grid
    const swatches = ['#d96b43', '#e3a84f', '#4b9187', '#9382be', '#362d29'];
    swatches.forEach((sw, i) => {
      ctx.fillStyle = sw;
      ctx.fillRect(16 + i * 44, 38, 36, 24);
    });
    ctx.fillStyle = '#f5ebe0';
    ctx.fillRect(16, 74, 108, 70);
    ctx.fillRect(132, 74, 108, 70);
    ctx.fillStyle = '#362d29';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Aa Bb', 28, 104);
    ctx.fillStyle = '#d96b43';
    ctx.fillRect(28, 114, 72, 6);
    ctx.fillStyle = '#4b9187';
    ctx.fillRect(144, 86, 84, 16);
    ctx.fillStyle = '#e3a84f';
    ctx.fillRect(144, 110, 62, 12);
  } else if (variant === 'crafter') {
    // Warm bar + ring visual metric chart
    ctx.fillStyle = '#f4eef7';
    ctx.fillRect(14, 38, 228, 108);
    const bars = [44, 76, 58, 90, 64];
    const barCols = ['#9382be', '#d96b43', '#e3a84f', '#4b9187', '#e6917d'];
    bars.forEach((h, idx) => {
      ctx.fillStyle = barCols[idx];
      ctx.fillRect(26 + idx * 42, 134 - h, 26, h);
    });
    ctx.strokeStyle = '#d7cce0';
    ctx.beginPath();
    ctx.moveTo(18, 134);
    ctx.lineTo(238, 134);
    ctx.stroke();
  } else if (variant === 'storyboard' || variant === 'storyboard1' || variant === 'storyboard2' || variant === 'storyboard3') {
    // Sequential 2-slide wireframe cards with warm toasted-cream contrast
    ctx.fillStyle = '#f2e0cb';
    ctx.fillRect(0, 28, 256, 132);
    const accentLeft =
      variant === 'storyboard1' ? '#c95c36' : variant === 'storyboard2' ? '#cc8933' : '#3a7d74';
    const accentRight =
      variant === 'storyboard1' ? '#d9765f' : variant === 'storyboard2' ? '#7b68a6' : '#c95c36';

    [
      { x: 14, accent: accentLeft, num: variant === 'storyboard1' ? 'S1' : variant === 'storyboard2' ? 'S3' : 'S5' },
      { x: 136, accent: accentRight, num: variant === 'storyboard1' ? 'S2' : variant === 'storyboard2' ? 'S4' : 'S6' }
    ].forEach((card, cIdx) => {
      ctx.fillStyle = '#fff9f2';
      ctx.fillRect(card.x, 40, 106, 104);
      ctx.strokeStyle = '#b99b7c';
      ctx.lineWidth = 2;
      ctx.strokeRect(card.x, 40, 106, 104);

      // Slide thumbnail top stripe & headline
      ctx.fillStyle = card.accent;
      ctx.fillRect(card.x, 40, 106, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(card.num, card.x + 8, 54);

      // Visual layout sketch inside thumbnail
      ctx.fillStyle = '#3a2d25';
      ctx.fillRect(card.x + 10, 70, 76, 7);
      ctx.fillStyle = cIdx === 0 ? '#dfb994' : '#96c2b9';
      ctx.fillRect(card.x + 10, 84, 44, 46);
      ctx.fillStyle = card.accent;
      ctx.fillRect(card.x + 60, 86, 36, 12);
      ctx.fillStyle = '#8b735e';
      ctx.fillRect(card.x + 60, 106, 34, 5);
      ctx.fillRect(card.x + 60, 116, 26, 5);
    });

    // Connector arrow between consecutive slide outlines
    ctx.fillStyle = '#7b5537';
    ctx.fillRect(122, 88, 12, 5);
  } else if (variant === 'slidePreview') {
    // Wide creative presentation master preview
    ctx.fillStyle = '#f8ece0';
    ctx.fillRect(14, 38, 106, 82);
    ctx.fillStyle = '#d96b43';
    ctx.fillRect(14, 38, 106, 10);
    ctx.fillStyle = '#362d29';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('94%', 28, 82);
    ctx.fillStyle = '#756256';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('EXECUTIVE SCORE', 22, 102);

    ctx.fillStyle = '#f3ede5';
    ctx.fillRect(128, 38, 114, 82);
    [44, 72, 54, 86].forEach((bw, idx) => {
      ctx.fillStyle = idx === 3 ? '#d96b43' : idx === 1 ? '#e3a84f' : '#4b9187';
      ctx.fillRect(140, 48 + idx * 17, bw, 10);
    });

    // Mini slide deck strip along bottom
    ['#d96b43', '#e3a84f', '#4b9187', '#9382be'].forEach((sc, idx) => {
      ctx.fillStyle = '#ede3d7';
      ctx.fillRect(14 + idx * 58, 128, 52, 22);
      ctx.fillStyle = sc;
      ctx.fillRect(14 + idx * 58, 128, 52, 6);
    });
  } else {
    // Summary score card (cool analytical purple-slate)
    ctx.fillStyle = '#eaf0f4';
    ctx.fillRect(14, 38, 84, 104);
    ctx.fillStyle = '#4c5f7a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('94%', 28, 90);
    ctx.fillStyle = '#5e7382';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('AUDIT OK', 30, 110);

    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#e5edf2';
      ctx.fillRect(108, 40 + i * 26, 134, 18);
      ctx.fillStyle = i === 1 ? '#459a8e' : '#6b5b8c';
      ctx.fillRect(114, 46 + i * 26, 92 - i * 10, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface CharacterSkinSpec {
  skin: string;
  skinLight: string;
  skinShade: string;
  cheek: string;
  hair: string;
  hairLight: string;
  hairDark: string;
  shirt: string;
  shirtShade: string;
  vest: string;
  vestLight: string;
  vestDark: string;
  pants: string;
  pantsShade: string;
  shoe: string;
  shoeSole: string;
  eyeColor: string;
  mouthColor: string;
  accent: string;
  hasTie?: boolean;
}

const CHARACTER_SKIN_SPECS: Record<CharacterTextureId, CharacterSkinSpec> = {
  parser: {
    skin: '#EBBCA0',
    skinLight: '#F3CBB2',
    skinShade: '#D9A383',
    cheek: '#E29E84',
    hair: '#45352C',
    hairLight: '#59453A',
    hairDark: '#342720',
    shirt: '#F6EFE6',
    shirtShade: '#E2D8CB',
    vest: '#C87D4B',
    vestLight: '#D88E5C',
    vestDark: '#A86234',
    pants: '#4B515B',
    pantsShade: '#3B4049',
    shoe: '#4A3930',
    shoeSole: '#2E231D',
    eyeColor: '#26201D',
    mouthColor: '#9E6655',
    accent: '#DFB164'
  },
  quality: {
    skin: '#E3B192',
    skinLight: '#ECC0A4',
    skinShade: '#CF9A79',
    cheek: '#DC9579',
    hair: '#2C2523',
    hairLight: '#403633',
    hairDark: '#1E1917',
    shirt: '#F1F3EE',
    shirtShade: '#DCE0D8',
    vest: '#5B8A72',
    vestLight: '#6F9F87',
    vestDark: '#47705B',
    pants: '#4B515B',
    pantsShade: '#3B4049',
    shoe: '#44362E',
    shoeSole: '#2A211C',
    eyeColor: '#26201D',
    mouthColor: '#965E4D',
    accent: '#D99E4E'
  },
  stats: {
    skin: '#F0C7AB',
    skinLight: '#F7D5BD',
    skinShade: '#DCAC8D',
    cheek: '#E5A68E',
    hair: '#624432',
    hairLight: '#7A5741',
    hairDark: '#4D3425',
    shirt: '#EEF3F8',
    shirtShade: '#D7E0EA',
    vest: '#4F7CAC',
    vestLight: '#6492C2',
    vestDark: '#3B638E',
    pants: '#4B515B',
    pantsShade: '#3B4049',
    shoe: '#463830',
    shoeSole: '#2B221D',
    eyeColor: '#26201D',
    mouthColor: '#A06858',
    accent: '#8CB6E0'
  },
  summary: {
    skin: '#E8B798',
    skinLight: '#F1C6AA',
    skinShade: '#D49E7C',
    cheek: '#DF9B81',
    hair: '#3B2C2A',
    hairLight: '#503D3A',
    hairDark: '#2B1F1E',
    shirt: '#F6EFF6',
    shirtShade: '#E2D6E3',
    vest: '#9C6B98',
    vestLight: '#B080AC',
    vestDark: '#7D5179',
    pants: '#4B515B',
    pantsShade: '#3B4049',
    shoe: '#473730',
    shoeSole: '#2C211D',
    eyeColor: '#26201D',
    mouthColor: '#9A6252',
    accent: '#EAD4E8'
  },
  leader: {
    skin: '#EBC0A3',
    skinLight: '#F4CEB4',
    skinShade: '#D7A585',
    cheek: '#E19E84',
    hair: '#2D2420',
    hairLight: '#423630',
    hairDark: '#1F1815',
    shirt: '#FBF6EE',
    shirtShade: '#E7DFD2',
    vest: '#354B45',
    vestLight: '#47615A',
    vestDark: '#253732',
    pants: '#35393F',
    pantsShade: '#26292E',
    shoe: '#362B25',
    shoeSole: '#211A16',
    eyeColor: '#26201D',
    mouthColor: '#9B6352',
    accent: '#C88B3D',
    hasTie: true
  },
  architect: {
    skin: '#ECC0A2',
    skinLight: '#F4CEB4',
    skinShade: '#D7A585',
    cheek: '#E29E84',
    hair: '#3E2B23',
    hairLight: '#543C31',
    hairDark: '#2A1D17',
    shirt: '#FAF4EE',
    shirtShade: '#E6DDD3',
    vest: '#D96B43',
    vestLight: '#E77F58',
    vestDark: '#B3512E',
    pants: '#444952',
    pantsShade: '#343840',
    shoe: '#46372E',
    shoeSole: '#2B211B',
    eyeColor: '#26201D',
    mouthColor: '#9E6655',
    accent: '#F0C078'
  },
  designer: {
    skin: '#E6B698',
    skinLight: '#F0C6AC',
    skinShade: '#D19D7D',
    cheek: '#DE987D',
    hair: '#282328',
    hairLight: '#3C353C',
    hairDark: '#1A161A',
    shirt: '#F3F7F6',
    shirtShade: '#DCE5E2',
    vest: '#3D8B80',
    vestLight: '#51A196',
    vestDark: '#2B6E65',
    pants: '#454B54',
    pantsShade: '#343941',
    shoe: '#3E322B',
    shoeSole: '#251E1A',
    eyeColor: '#26201D',
    mouthColor: '#9A6252',
    accent: '#E3B462'
  },
  crafter: {
    skin: '#F1C8AD',
    skinLight: '#F8D7C1',
    skinShade: '#DDAD8E',
    cheek: '#E5A68E',
    hair: '#4B3950',
    hairLight: '#624C69',
    hairDark: '#36283B',
    shirt: '#F3F2FA',
    shirtShade: '#DFDDF0',
    vest: '#6A67B8',
    vestLight: '#7E7BCC',
    vestDark: '#514E99',
    pants: '#434854',
    pantsShade: '#323640',
    shoe: '#403438',
    shoeSole: '#261F22',
    eyeColor: '#26201D',
    mouthColor: '#9E6655',
    accent: '#9AE0D2'
  }
};

function makePixelTexture(
  width: number,
  height: number,
  paint: (px: (x: number, y: number, color: string) => void, rect: (x: number, y: number, w: number, h: number, color: string) => void) => void
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  paint(px, rect);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createCharacterPixelTextures(spec: CharacterSkinSpec): CharacterPixelTextures {
  // 8x8 Face Front (+z)
  const headFront = makePixelTexture(8, 8, (px, rect) => {
    rect(0, 0, 8, 8, spec.skin);
    // Subtle skin shading
    rect(1, 2, 6, 1, spec.skinLight);
    rect(0, 7, 8, 1, spec.skinShade);
    // Hair bangs + side locks
    rect(0, 0, 8, 2, spec.hair);
    px(1, 0, spec.hairLight);
    px(5, 0, spec.hairLight);
    px(3, 1, spec.hairDark);
    px(0, 2, spec.hair);
    px(7, 2, spec.hair);
    px(1, 1, spec.hair);
    px(6, 1, spec.hair);
    // Crisp 2-pixel Minecraft eyes (sclera + iris)
    px(1, 4, '#FAF6F0');
    px(2, 4, spec.eyeColor);
    px(5, 4, spec.eyeColor);
    px(6, 4, '#FAF6F0');
    // Subtle eyebrows
    px(1, 3, spec.hairDark);
    px(2, 3, spec.hairDark);
    px(5, 3, spec.hairDark);
    px(6, 3, spec.hairDark);
    // Warm cheeks & cozy smile
    px(1, 5, spec.cheek);
    px(6, 5, spec.cheek);
    px(3, 6, spec.mouthColor);
    px(4, 6, spec.mouthColor);
  });

  // 8x8 Head Back (-z)
  const headBack = makePixelTexture(8, 8, (px, rect) => {
    rect(0, 0, 8, 7, spec.hair);
    rect(0, 7, 8, 1, spec.skinShade);
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 8; x++) {
        if ((x + y * 3) % 5 === 0) px(x, y, spec.hairLight);
        else if ((x * 2 + y) % 6 === 0) px(x, y, spec.hairDark);
      }
    }
    px(0, 6, spec.skin);
    px(7, 6, spec.skin);
  });

  // 8x8 Head Sides (+x / -x)
  const makeHeadSide = (flip: boolean) =>
    makePixelTexture(8, 8, (px, rect) => {
      rect(0, 0, 8, 8, spec.skin);
      rect(0, 0, 8, 3, spec.hair);
      rect(flip ? 2 : 0, 3, 6, 3, spec.hair);
      rect(flip ? 4 : 0, 6, 4, 1, spec.hairDark);
      px(flip ? 1 : 6, 1, spec.hairLight);
      px(flip ? 5 : 2, 2, spec.hairLight);
      // Ear pixel
      px(flip ? 3 : 4, 4, spec.skinShade);
      rect(0, 7, 8, 1, spec.skinShade);
    });

  const headRight = makeHeadSide(true);
  const headLeft = makeHeadSide(false);

  const headTop = makePixelTexture(8, 8, (px, rect) => {
    rect(0, 0, 8, 8, spec.hair);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        if ((x * 3 + y) % 5 === 0) px(x, y, spec.hairLight);
        else if ((x + y * 2) % 7 === 0) px(x, y, spec.hairDark);
      }
    }
  });

  const headBottom = makePixelTexture(8, 8, (_px, rect) => {
    rect(0, 0, 8, 8, spec.skinShade);
    rect(1, 1, 6, 6, spec.skin);
  });

  // 8x9 Torso Front (+z)
  const torsoFront = makePixelTexture(8, 9, (px, rect) => {
    rect(0, 0, 8, 9, spec.vest);
    // Subtle vest texture weave
    px(1, 2, spec.vestLight);
    px(6, 2, spec.vestLight);
    px(1, 5, spec.vestDark);
    px(6, 5, spec.vestDark);
    // Shirt collar & V-front
    rect(2, 0, 4, 2, spec.shirt);
    rect(3, 2, 2, 3, spec.shirt);
    px(2, 0, spec.shirtShade);
    px(5, 0, spec.shirtShade);
    // Lapel shadow edges
    px(2, 2, spec.vestDark);
    px(5, 2, spec.vestDark);
    px(2, 3, spec.vestDark);
    px(5, 3, spec.vestDark);

    if (spec.hasTie) {
      // Gold executive tie + brass lapel pin
      rect(3, 1, 2, 1, spec.accent);
      px(3, 2, spec.accent);
      px(4, 2, spec.accent);
      px(3, 3, spec.accent);
      px(4, 3, '#B5792E');
      px(3, 4, spec.accent);
      px(4, 4, spec.accent);
      px(3, 5, '#B5792E');
      px(4, 5, spec.accent);
      px(3, 6, spec.accent);
      px(1, 2, '#DFB164'); // Brass lapel pin
    } else {
      // Role chest pocket & badge
      rect(5, 3, 2, 2, spec.vestDark);
      px(5, 3, spec.accent);
      px(3, 5, spec.vestDark);
      px(3, 6, spec.vestDark);
    }

    // Belt row at waist (row 7)
    rect(0, 7, 8, 1, '#3A322C');
    rect(3, 7, 2, 1, spec.accent);
    rect(0, 8, 8, 1, spec.vestDark);
  });

  const torsoBack = makePixelTexture(8, 9, (px, rect) => {
    rect(0, 0, 8, 9, spec.vest);
    rect(2, 0, 4, 1, spec.shirtShade);
    px(1, 2, spec.vestLight);
    px(6, 3, spec.vestLight);
    px(2, 5, spec.vestDark);
    px(5, 5, spec.vestDark);
    rect(0, 7, 8, 1, '#3A322C');
    rect(0, 8, 8, 1, spec.vestDark);
  });

  const torsoSide = makePixelTexture(4, 9, (px, rect) => {
    rect(0, 0, 4, 9, spec.vest);
    px(1, 2, spec.vestLight);
    px(2, 5, spec.vestDark);
    rect(0, 7, 4, 1, '#3A322C');
    rect(0, 8, 4, 1, spec.vestDark);
  });

  const torsoTop = makePixelTexture(8, 4, (_px, rect) => {
    rect(0, 0, 8, 4, spec.vest);
    rect(2, 1, 4, 2, spec.shirt);
  });

  const torsoBottom = makePixelTexture(8, 4, (_px, rect) => {
    rect(0, 0, 8, 4, spec.vestDark);
  });

  // Sleeve (4x5), Hand (4x4), Pants (4x6), Shoe (4x4), Cap (8x8)
  const sleeveColor = spec.hasTie ? spec.vest : spec.shirt;
  const sleeveLight = spec.hasTie ? spec.vestLight : '#FFFFFF';
  const sleeveDark = spec.hasTie ? spec.vestDark : spec.shirtShade;
  const sleeve = makePixelTexture(4, 5, (px, rect) => {
    rect(0, 0, 4, 5, sleeveColor);
    rect(0, 0, 4, 1, sleeveLight);
    px(1, 2, sleeveLight);
    px(2, 3, sleeveDark);
    rect(0, 4, 4, 1, spec.shirtShade);
  });

  const hand = makePixelTexture(4, 4, (px, rect) => {
    rect(0, 0, 4, 4, spec.skin);
    rect(0, 0, 4, 1, spec.shirt);
    px(1, 1, spec.skinLight);
    rect(0, 3, 4, 1, spec.skinShade);
  });

  const pants = makePixelTexture(4, 6, (px, rect) => {
    rect(0, 0, 4, 6, spec.pants);
    px(1, 1, spec.pantsShade);
    px(2, 3, spec.pantsShade);
    rect(0, 5, 4, 1, spec.pantsShade);
  });

  const shoe = makePixelTexture(4, 4, (px, rect) => {
    rect(0, 0, 4, 3, spec.shoe);
    px(1, 0, '#6B5549');
    px(2, 0, '#6B5549');
    rect(0, 3, 4, 1, spec.shoeSole);
  });

  const cap = makePixelTexture(8, 8, (px, rect) => {
    rect(0, 0, 8, 8, spec.vest);
    rect(1, 1, 6, 6, spec.vestLight);
    px(3, 3, spec.vest);
    px(4, 4, spec.vest);
    rect(0, 7, 8, 1, spec.vestDark);
  });

  return {
    headFaces: [headRight, headLeft, headTop, headBottom, headFront, headBack],
    torsoFaces: [torsoSide, torsoSide, torsoTop, torsoBottom, torsoFront, torsoBack],
    sleeve,
    hand,
    pants,
    shoe,
    cap
  };
}

function createCourtyardPixelTextures(): {
  courtyardGrass: THREE.CanvasTexture;
  courtyardStone: THREE.CanvasTexture;
  soilSide: THREE.CanvasTexture;
  voxelLeaf: THREE.CanvasTexture;
} {
  // 16x16 muted cozy sage-meadow semi-pixel grass tile
  const courtyardGrass = makePixelTexture(16, 16, (px, rect) => {
    const tones = ['#9ab08e', '#a1b795', '#92a886', '#8da381'];
    rect(0, 0, 16, 16, tones[0]);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const hash = (x * 17 + y * 31 + x * y * 7) % 19;
        if (hash < 4) px(x, y, tones[1]);
        else if (hash < 8) px(x, y, tones[2]);
        else if (hash === 10) px(x, y, tones[3]);
      }
    }
    // Delicate sparse warm clover blades
    px(3, 5, '#b2c49c');
    px(11, 12, '#b2c49c');
    px(13, 3, '#b8c8a2');
  });
  courtyardGrass.wrapS = THREE.RepeatWrapping;
  courtyardGrass.wrapT = THREE.RepeatWrapping;
  courtyardGrass.repeat.set(13, 9);

  // 16x16 warm limestone semi-pixel paver / walkway tile
  const courtyardStone = makePixelTexture(16, 16, (px, rect) => {
    rect(0, 0, 16, 16, '#dfd5c6');
    rect(0, 0, 16, 1, '#eae2d5');
    rect(0, 0, 1, 16, '#eae2d5');
    rect(0, 15, 16, 1, '#c7baa7');
    rect(15, 0, 1, 16, '#c7baa7');
    for (let y = 1; y < 15; y++) {
      for (let x = 1; x < 15; x++) {
        const h = (x * 13 + y * 23) % 17;
        if (h === 0) px(x, y, '#d5c9b8');
        else if (h === 7) px(x, y, '#e6ddd0');
      }
    }
  });
  courtyardStone.wrapS = THREE.RepeatWrapping;
  courtyardStone.wrapT = THREE.RepeatWrapping;

  // 16x8 diorama clay-earth cross-section border
  const soilSide = makePixelTexture(16, 8, (px, rect) => {
    rect(0, 0, 16, 2, '#7b8a6b');
    rect(0, 2, 16, 6, '#9c7f64');
    for (let x = 0; x < 16; x++) {
      if (x % 3 === 0) px(x, 1, '#8d9b79');
      if (x % 4 === 1) px(x, 2, '#7b8a6b');
      for (let y = 3; y < 8; y++) {
        const h = (x * 11 + y * 19) % 13;
        if (h < 2) px(x, y, '#8c7056');
        else if (h === 6) px(x, y, '#ae9175');
      }
    }
  });
  soilSide.wrapS = THREE.RepeatWrapping;
  soilSide.wrapT = THREE.ClampToEdgeWrapping;
  soilSide.repeat.set(14, 1);

  // 8x8 soft voxel foliage texture
  const voxelLeaf = makePixelTexture(8, 8, (px, rect) => {
    rect(0, 0, 8, 8, '#6f946d');
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const h = (x * 7 + y * 13) % 11;
        if (h < 3) px(x, y, '#80a67d');
        else if (h === 4 || h === 8) px(x, y, '#5e815c');
      }
    }
    px(2, 1, '#9ab98f');
    px(5, 4, '#9ab98f');
  });

  return { courtyardGrass, courtyardStone, soilSide, voxelLeaf };
}

export function createOfficeTextures(renderer: THREE.WebGLRenderer): OfficeTextureSet {
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const wood = createWoodTextures(maxAnisotropy);
  const wovenRug = createWovenRugTexture(maxAnisotropy);
  const dataGridRug = createDataGridRugTexture(maxAnisotropy);
  const studioColorRug = createStudioColorRugTexture(maxAnisotropy);
  const plasterWall = createPlasterWallTexture(
    '#f5efe6',
    'rgba(215, 200, 182, 0.16)',
    'rgba(255, 255, 255, 0.18)',
    null,
    maxAnisotropy
  );
  const plasterWallCool = createPlasterWallTexture(
    '#edf2f5',
    'rgba(182, 196, 206, 0.18)',
    'rgba(255, 255, 255, 0.22)',
    'rgba(145, 166, 178, 0.24)',
    maxAnisotropy
  );
  const plasterWallWarm = createPlasterWallTexture(
    '#fbf0e2',
    'rgba(222, 186, 150, 0.18)',
    'rgba(255, 250, 240, 0.22)',
    null,
    maxAnisotropy
  );
  const corkboard = createCorkboardTexture(maxAnisotropy);
  const auditMatrixBoard = createAuditMatrixBoardTexture(maxAnisotropy);
  const serverRackFront = createServerRackFrontTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();
  const screenTextures: Record<ScreenTextureId, THREE.CanvasTexture> = {
    parser: createMonitorScreenTexture('parser', maxAnisotropy),
    quality: createMonitorScreenTexture('quality', maxAnisotropy),
    stats: createMonitorScreenTexture('stats', maxAnisotropy),
    summary: createMonitorScreenTexture('summary', maxAnisotropy),
    leader: createMonitorScreenTexture('leader', maxAnisotropy),
    architect: createMonitorScreenTexture('architect', maxAnisotropy),
    designer: createMonitorScreenTexture('designer', maxAnisotropy),
    crafter: createMonitorScreenTexture('crafter', maxAnisotropy),
    storyboard: createMonitorScreenTexture('storyboard', maxAnisotropy),
    storyboard1: createMonitorScreenTexture('storyboard1', maxAnisotropy),
    storyboard2: createMonitorScreenTexture('storyboard2', maxAnisotropy),
    storyboard3: createMonitorScreenTexture('storyboard3', maxAnisotropy),
    slidePreview: createMonitorScreenTexture('slidePreview', maxAnisotropy)
  };
  const characterSkins: Record<CharacterTextureId, CharacterPixelTextures> = {
    parser: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.parser),
    quality: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.quality),
    stats: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.stats),
    summary: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.summary),
    leader: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.leader),
    architect: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.architect),
    designer: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.designer),
    crafter: createCharacterPixelTextures(CHARACTER_SKIN_SPECS.crafter)
  };
  const courtyard = createCourtyardPixelTextures();

  return {
    woodFloor: wood.mapCool,
    woodFloorWarm: wood.mapWarm,
    woodBump: wood.bump,
    wovenRug,
    dataGridRug,
    studioColorRug,
    plasterWall,
    plasterWallCool,
    plasterWallWarm,
    corkboard,
    auditMatrixBoard,
    serverRackFront,
    contactShadow,
    screenTextures,
    characterSkins,
    courtyardGrass: courtyard.courtyardGrass,
    courtyardStone: courtyard.courtyardStone,
    soilSide: courtyard.soilSide,
    voxelLeaf: courtyard.voxelLeaf,
    dispose: () => {
      wood.mapCool.dispose();
      wood.mapWarm.dispose();
      wood.bump.dispose();
      wovenRug.dispose();
      dataGridRug.dispose();
      studioColorRug.dispose();
      plasterWall.dispose();
      plasterWallCool.dispose();
      plasterWallWarm.dispose();
      corkboard.dispose();
      auditMatrixBoard.dispose();
      serverRackFront.dispose();
      contactShadow.dispose();
      courtyard.courtyardGrass.dispose();
      courtyard.courtyardStone.dispose();
      courtyard.soilSide.dispose();
      courtyard.voxelLeaf.dispose();
      Object.values(screenTextures).forEach((t) => t.dispose());
      Object.values(characterSkins).forEach((skin) => {
        skin.headFaces.forEach((t) => t.dispose());
        skin.torsoFaces.forEach((t) => t.dispose());
        skin.sleeve.dispose();
        skin.hand.dispose();
        skin.pants.dispose();
        skin.shoe.dispose();
        skin.cap.dispose();
      });
    }
  };
}
