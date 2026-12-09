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
  woodBump: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  plasterWall: THREE.CanvasTexture;
  corkboard: THREE.CanvasTexture;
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
  variant: ScreenTextureId,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);

  // Soft warm cream-slate screen (comfortable, non-neon)
  ctx.fillStyle = '#fdfaf4';
  ctx.fillRect(0, 0, 256, 160);

  const headerColors: Record<ScreenTextureId, string> = {
    parser: '#c87d4b',
    quality: '#5b8a72',
    stats: '#4f7cac',
    summary: '#9c6b98',
    leader: '#354b45',
    architect: '#d96b43',
    designer: '#3d8b80',
    crafter: '#6a67b8',
    storyboard: '#c87d4b',
    slidePreview: '#263934'
  };
  const titles: Record<ScreenTextureId, string> = {
    parser: '01 PARSER · CSV',
    quality: '02 QUALITY AUDIT',
    stats: '03 STATS & IQR',
    summary: '04 PROFILE CARD',
    leader: '00 LEAD COMMAND',
    architect: '05 STORYLINE ARC',
    designer: '06 SLIDE DESIGN',
    crafter: '07 CHART STUDIO',
    storyboard: 'STUDIO STORYBOARD',
    slidePreview: 'LIVE SLIDE PREVIEW'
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
  } else if (variant === 'leader') {
    // Executive delegation overview: 4 team nodes flowing into center combine badge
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
    // 3-act narrative outline cards
    ['01 INTRO HOOK', '02 CORE DATA', '03 ACTION PLAN'].forEach((label, idx) => {
      const y = 42 + idx * 36;
      ctx.fillStyle = '#f8ece6';
      ctx.fillRect(14, y, 228, 28);
      ctx.fillStyle = '#d96b43';
      ctx.fillRect(14, y, 6, 28);
      ctx.fillStyle = '#3a322b';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(label, 28, y + 18);
    });
  } else if (variant === 'designer') {
    // Palette swatches + layout wireframe
    const swatches = ['#263934', '#3d8b80', '#d96b43', '#f3ede2'];
    swatches.forEach((sw, i) => {
      ctx.fillStyle = sw;
      ctx.fillRect(16 + i * 28, 42, 22, 22);
    });
    ctx.fillStyle = '#e7f0ee';
    ctx.fillRect(16, 76, 108, 64);
    ctx.fillRect(132, 76, 108, 64);
    ctx.fillStyle = '#3d8b80';
    ctx.fillRect(26, 88, 68, 6);
    ctx.fillRect(142, 88, 52, 6);
  } else if (variant === 'crafter') {
    const bars = [44, 78, 62, 92, 54];
    bars.forEach((h, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#6a67b8' : '#3d8b80';
      ctx.fillRect(24 + idx * 42, 136 - h, 26, h);
    });
    ctx.strokeStyle = '#d3d0e4';
    ctx.beginPath();
    ctx.moveTo(16, 136);
    ctx.lineTo(240, 136);
    ctx.stroke();
  } else if (variant === 'storyboard') {
    // 6-card creative storyboard grid
    const cardColors = ['#f9e5da', '#e2f1ed', '#e7e6f7', '#f7ecd6', '#e8efe9', '#f5e7ef'];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = 14 + c * 78;
        const cy = 40 + r * 56;
        ctx.fillStyle = cardColors[r * 3 + c];
        ctx.fillRect(cx, cy, 70, 46);
        ctx.fillStyle = '#3a322b';
        ctx.fillRect(cx + 8, cy + 10, 44, 4);
        ctx.fillStyle = 'rgba(58,50,43,0.45)';
        ctx.fillRect(cx + 8, cy + 20, 52, 3);
        ctx.fillRect(cx + 8, cy + 28, 38, 3);
      }
    }
  } else if (variant === 'slidePreview') {
    // Wide executive presentation slide mockup
    ctx.fillStyle = '#ebf0ec';
    ctx.fillRect(14, 40, 108, 102);
    ctx.fillStyle = '#263934';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('94%', 28, 86);
    ctx.fillStyle = '#596762';
    ctx.font = '10px sans-serif';
    ctx.fillText('DATA HEALTH', 28, 106);

    ctx.fillStyle = '#f5f0e7';
    ctx.fillRect(132, 40, 110, 102);
    [52, 74, 38, 82].forEach((bw, idx) => {
      ctx.fillStyle = idx === 3 ? '#d96b43' : '#3d8b80';
      ctx.fillRect(144, 54 + idx * 20, bw, 10);
    });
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
  const plasterWall = createPlasterWallTexture(maxAnisotropy);
  const corkboard = createCorkboardTexture(maxAnisotropy);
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
    woodFloor: wood.map,
    woodBump: wood.bump,
    wovenRug,
    plasterWall,
    corkboard,
    contactShadow,
    screenTextures,
    characterSkins,
    courtyardGrass: courtyard.courtyardGrass,
    courtyardStone: courtyard.courtyardStone,
    soilSide: courtyard.soilSide,
    voxelLeaf: courtyard.voxelLeaf,
    dispose: () => {
      wood.map.dispose();
      wood.bump.dispose();
      wovenRug.dispose();
      plasterWall.dispose();
      corkboard.dispose();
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
