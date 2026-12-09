import { LeaderLiveState, PptWorkerId, WorkerId, WorkerLiveState } from '../utils/csvProfiler';

export interface WorkerStatusVisual {
  label: string;
  dotColor: string;
  ringColor: string;
  badgeBg: string;
  badgeText: string;
}

export function getWorkerStatusVisual(
  state: WorkerLiveState,
  accentColor: string
): WorkerStatusVisual {
  switch (state) {
    case 'IDLE_ROAM':
      return {
        label: 'Idle Roaming',
        dotColor: '#9B8E82',
        ringColor: '#DCD2C4',
        badgeBg: '#F3EDE4',
        badgeText: '#6B5F54'
      };
    case 'RUSH_TO_DESK':
      return {
        label: 'Rush to Desk',
        dotColor: '#D98A3C',
        ringColor: '#E39A50',
        badgeBg: '#FBF1E3',
        badgeText: '#9E5F1B'
      };
    case 'WAITING_TEAM':
      return {
        label: 'Siap di Meja',
        dotColor: '#D98A3C',
        ringColor: '#E39A50',
        badgeBg: '#FBF1E3',
        badgeText: '#9E5F1B'
      };
    case 'ACTIVE_WORKING':
      return {
        label: 'Working',
        dotColor: accentColor,
        ringColor: accentColor,
        badgeBg: '#F7EFE4',
        badgeText: accentColor
      };
    case 'DELIVERING':
      return {
        label: 'Mengantar Berkas',
        dotColor: '#D98A3C',
        ringColor: '#E39A50',
        badgeBg: '#FBF1E3',
        badgeText: '#9E5F1B'
      };
    case 'QUEUED':
      return {
        label: 'Menunggu Giliran',
        dotColor: '#8A959E',
        ringColor: '#D4DCE2',
        badgeBg: '#EEF2F5',
        badgeText: '#556470'
      };
    case 'DONE':
      return {
        label: 'Done',
        dotColor: '#4E8568',
        ringColor: '#7EB094',
        badgeBg: '#EAF3ED',
        badgeText: '#37634C'
      };
  }
}

export function getLeaderStatusVisual(state: LeaderLiveState): WorkerStatusVisual {
  switch (state) {
    case 'IDLE_STANDBY':
      return {
        label: 'Siap Delegasi',
        dotColor: '#354B45',
        ringColor: '#B8C4BF',
        badgeBg: '#EBF0EE',
        badgeText: '#354B45'
      };
    case 'DELEGATING':
      return {
        label: 'Mendelegasikan',
        dotColor: '#D98A3C',
        ringColor: '#E39A50',
        badgeBg: '#FBF1E3',
        badgeText: '#9E5F1B'
      };
    case 'SUPERVISING':
      return {
        label: 'Memantau Tim',
        dotColor: '#4F7CAC',
        ringColor: '#8CAECA',
        badgeBg: '#E9F0F8',
        badgeText: '#395C82'
      };
    case 'COMBINING':
      return {
        label: 'Mengawasi Combine',
        dotColor: '#D98A3C',
        ringColor: '#E39A50',
        badgeBg: '#FBF1E3',
        badgeText: '#9E5F1B'
      };
    case 'COMPLETED':
      return {
        label: 'Selesai',
        dotColor: '#4E8568',
        ringColor: '#7EB094',
        badgeBg: '#EAF3ED',
        badgeText: '#37634C'
      };
  }
}

interface AvatarPalette {
  bg: string;
  shirt: string;
  shirtShade: string;
  vest: string;
  vestLight: string;
  vestDark: string;
  hair: string;
  hairLight: string;
  skin: string;
  skinShade: string;
  cheek: string;
  accent: string;
}

const AVATAR_PALETTES: Record<WorkerId, AvatarPalette> = {
  parser: {
    bg: '#F8ECE0',
    shirt: '#F6EFE6',
    shirtShade: '#E2D8CB',
    vest: '#C87D4B',
    vestLight: '#D88E5C',
    vestDark: '#A86234',
    hair: '#45352C',
    hairLight: '#59453A',
    skin: '#EBBCA0',
    skinShade: '#D9A383',
    cheek: '#E29E84',
    accent: '#DFB164'
  },
  quality: {
    bg: '#E8F2EC',
    shirt: '#F1F3EE',
    shirtShade: '#DCE0D8',
    vest: '#5B8A72',
    vestLight: '#6F9F87',
    vestDark: '#47705B',
    hair: '#2C2523',
    hairLight: '#403633',
    skin: '#E3B192',
    skinShade: '#CF9A79',
    cheek: '#DC9579',
    accent: '#D99E4E'
  },
  stats: {
    bg: '#E7EFF7',
    shirt: '#EEF3F8',
    shirtShade: '#D7E0EA',
    vest: '#4F7CAC',
    vestLight: '#6492C2',
    vestDark: '#3B638E',
    hair: '#624432',
    hairLight: '#7A5741',
    skin: '#F0C7AB',
    skinShade: '#DCAC8D',
    cheek: '#E5A68E',
    accent: '#8CB6E0'
  },
  summary: {
    bg: '#F4EBF3',
    shirt: '#F6EFF6',
    shirtShade: '#E2D6E3',
    vest: '#9C6B98',
    vestLight: '#B080AC',
    vestDark: '#7D5179',
    hair: '#3B2C2A',
    hairLight: '#503D3A',
    skin: '#E8B798',
    skinShade: '#D49E7C',
    cheek: '#DF9B81',
    accent: '#EAD4E8'
  }
};

interface WorkerAvatarProps {
  workerId: WorkerId;
  workerState: WorkerLiveState;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
}

export function WorkerAvatar({
  workerId,
  workerState,
  accentColor,
  size = 'md'
}: WorkerAvatarProps) {
  const palette = AVATAR_PALETTES[workerId];
  const status = getWorkerStatusVisual(workerState, accentColor);
  const dimClass = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';

  return (
    <div
      className={`relative ${dimClass} rounded-xl shrink-0 p-[2px] transition-colors`}
      style={{ backgroundColor: status.ringColor }}
    >
      <div
        className="w-full h-full rounded-[10px] overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: palette.bg }}
      >
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="w-full h-full"
          role="img"
          aria-hidden="true"
        >
          {/* Blocky Torso & Role Vest */}
          <rect x="2" y="12" width="12" height="4" fill={palette.vest} />
          <rect x="2" y="12" width="1" height="4" fill={palette.vestLight} />
          <rect x="13" y="12" width="1" height="4" fill={palette.vestDark} />
          {/* Shirt V-neck & Sleeves */}
          <rect x="6" y="12" width="4" height="2" fill={palette.shirt} />
          <rect x="7" y="14" width="2" height="2" fill={palette.shirtShade} />
          <rect x="5" y="12" width="1" height="3" fill={palette.vestDark} />
          <rect x="10" y="12" width="1" height="3" fill={palette.vestDark} />
          <rect x="10" y="13" width="2" height="2" fill={palette.vestDark} />
          <rect x="10" y="13" width="1" height="1" fill={palette.accent} />

          {/* Neck */}
          <rect x="6" y="11" width="4" height="1" fill={palette.skinShade} />

          {/* 8x8 Pixel Block Head */}
          <rect x="4" y="3" width="8" height="8" fill={palette.skin} />
          <rect x="4" y="10" width="8" height="1" fill={palette.skinShade} />
          {/* Hair Bangs & Side Locks */}
          <rect x="4" y="3" width="8" height="2" fill={palette.hair} />
          <rect x="5" y="3" width="1" height="1" fill={palette.hairLight} />
          <rect x="9" y="3" width="1" height="1" fill={palette.hairLight} />
          <rect x="4" y="5" width="1" height="1" fill={palette.hair} />
          <rect x="11" y="5" width="1" height="1" fill={palette.hair} />
          {/* Crisp Minecraft-style 2-Pixel Eyes */}
          <rect x="5" y="7" width="1" height="1" fill="#FAF6F0" />
          <rect x="6" y="7" width="1" height="1" fill="#26201D" />
          <rect x="9" y="7" width="1" height="1" fill="#26201D" />
          <rect x="10" y="7" width="1" height="1" fill="#FAF6F0" />
          {/* Cheeks & Pixel Smile */}
          <rect x="5" y="8" width="1" height="1" fill={palette.cheek} />
          <rect x="10" y="8" width="1" height="1" fill={palette.cheek} />
          <rect x="7" y="9" width="2" height="1" fill="#9E6655" />

          {/* Role-Specific Pixel Accessories matching 3D Voxel Models */}
          {workerId === 'parser' && (
            <g>
              <rect x="3" y="2" width="10" height="2" fill={palette.vest} />
              <rect x="4" y="1" width="8" height="1" fill={palette.vestLight} />
              <rect x="4" y="3" width="10" height="1" fill={palette.vestDark} />
            </g>
          )}

          {workerId === 'quality' && (
            <g>
              <rect x="3" y="4" width="10" height="1" fill="#3B4A42" />
              <rect x="8" y="6" width="4" height="3" fill="#D99E4E" />
              <rect x="9" y="7" width="2" height="1" fill="#FAF6F0" fillOpacity="0.6" />
              <rect x="9" y="7" width="1" height="1" fill="#26201D" />
            </g>
          )}

          {workerId === 'stats' && (
            <g>
              {/* Left & Right Square Pixel Glasses */}
              <rect x="4" y="6" width="4" height="3" fill="#34495E" />
              <rect x="8" y="6" width="4" height="3" fill="#34495E" />
              <rect x="5" y="7" width="2" height="1" fill="#FAF6F0" fillOpacity="0.45" />
              <rect x="9" y="7" width="2" height="1" fill="#FAF6F0" fillOpacity="0.45" />
              <rect x="6" y="7" width="1" height="1" fill="#26201D" />
              <rect x="9" y="7" width="1" height="1" fill="#26201D" />
              <rect x="7" y="7" width="2" height="1" fill="#34495E" />
            </g>
          )}

          {workerId === 'summary' && (
            <g>
              <rect x="3" y="2" width="9" height="2" fill={palette.vest} />
              <rect x="4" y="1" width="7" height="1" fill={palette.vestLight} />
              <rect x="3" y="3" width="9" height="1" fill={palette.vestDark} />
              <rect x="7" y="0" width="1" height="1" fill={palette.vestDark} />
            </g>
          )}
        </svg>
      </div>

      {/* Real-time Status Dot */}
      <span
        className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#fcfaf6]"
        style={{ backgroundColor: status.dotColor }}
        aria-hidden="true"
      />
    </div>
  );
}

interface LeaderAvatarProps {
  leaderState: LeaderLiveState;
  size?: 'sm' | 'md' | 'lg';
}

export function LeaderAvatar({ leaderState, size = 'md' }: LeaderAvatarProps) {
  const status = getLeaderStatusVisual(leaderState);
  const dimClass = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';

  return (
    <div
      className={`relative ${dimClass} rounded-xl shrink-0 p-[2px] transition-colors`}
      style={{ backgroundColor: status.ringColor }}
    >
      <div
        className="w-full h-full rounded-[10px] overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: '#E7EFEA' }}
      >
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="w-full h-full"
          role="img"
          aria-hidden="true"
        >
          {/* Deep Sage Blazer & Ivory Shirt */}
          <rect x="2" y="12" width="12" height="4" fill="#354B45" />
          <rect x="2" y="12" width="1" height="4" fill="#47615A" />
          <rect x="13" y="12" width="1" height="4" fill="#253732" />
          <rect x="6" y="12" width="4" height="3" fill="#FBF6EE" />
          {/* Warm Gold Pixel Tie & Brass Lapel Pin */}
          <rect x="7" y="12" width="2" height="4" fill="#C88B3D" />
          <rect x="7" y="14" width="1" height="1" fill="#B5792E" />
          <rect x="4" y="13" width="1" height="1" fill="#DFB164" />
          {/* Neck */}
          <rect x="6" y="11" width="4" height="1" fill="#D7A585" />
          {/* 8x8 Pixel Block Head */}
          <rect x="4" y="3" width="8" height="8" fill="#EBC0A3" />
          <rect x="4" y="10" width="8" height="1" fill="#D7A585" />
          <rect x="4" y="3" width="8" height="2" fill="#2D2420" />
          <rect x="5" y="3" width="2" height="1" fill="#423630" />
          <rect x="4" y="5" width="1" height="1" fill="#2D2420" />
          <rect x="11" y="5" width="1" height="1" fill="#2D2420" />
          {/* Cheeks & Confident Pixel Smile */}
          <rect x="5" y="8" width="1" height="1" fill="#E19E84" />
          <rect x="10" y="8" width="1" height="1" fill="#E19E84" />
          <rect x="7" y="9" width="2" height="1" fill="#9B6352" />
          {/* Rectangular Brass Executive Glasses */}
          <rect x="4" y="6" width="4" height="2" fill="#C59A5B" />
          <rect x="8" y="6" width="4" height="2" fill="#C59A5B" />
          <rect x="5" y="7" width="1" height="1" fill="#FAF6F0" />
          <rect x="6" y="7" width="1" height="1" fill="#26201D" />
          <rect x="9" y="7" width="1" height="1" fill="#26201D" />
          <rect x="10" y="7" width="1" height="1" fill="#FAF6F0" />
          <rect x="7" y="6" width="2" height="1" fill="#C59A5B" />
          {/* Wireless Comm Earpiece + Mic Boom */}
          <rect x="12" y="7" width="1" height="2" fill="#C59A5B" />
          <rect x="11" y="9" width="1" height="1" fill="#DFB164" />
        </svg>
      </div>
      <span
        className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#fcfaf6]"
        style={{ backgroundColor: status.dotColor }}
        aria-hidden="true"
      />
    </div>
  );
}

const PPT_AVATAR_PALETTES: Record<PptWorkerId, AvatarPalette> = {
  architect: {
    bg: '#FBECE4',
    shirt: '#F8EFE6',
    shirtShade: '#E2D4C6',
    vest: '#D96B43',
    vestLight: '#EA815A',
    vestDark: '#B3502D',
    hair: '#322622',
    hairLight: '#493731',
    skin: '#EBBCA0',
    skinShade: '#D7A384',
    cheek: '#E29E84',
    accent: '#DFB164'
  },
  designer: {
    bg: '#E6F3F0',
    shirt: '#F0F6F4',
    shirtShade: '#D4E4DF',
    vest: '#3D8B80',
    vestLight: '#52A397',
    vestDark: '#2C6A61',
    hair: '#5A3A2E',
    hairLight: '#734C3D',
    skin: '#E8B899',
    skinShade: '#D4A080',
    cheek: '#DF9B81',
    accent: '#E9C46A'
  },
  crafter: {
    bg: '#ECEBF8',
    shirt: '#EEF0FA',
    shirtShade: '#D5D9ED',
    vest: '#6A67B8',
    vestLight: '#817ECF',
    vestDark: '#514E99',
    hair: '#292738',
    hairLight: '#3D3A52',
    skin: '#F0C7AB',
    skinShade: '#DCAC8D',
    cheek: '#E5A68E',
    accent: '#57C7D4'
  }
};

interface PptWorkerAvatarProps {
  workerId: PptWorkerId;
  workerState: WorkerLiveState;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PptWorkerAvatar({
  workerId,
  workerState,
  accentColor,
  size = 'md'
}: PptWorkerAvatarProps) {
  const palette = PPT_AVATAR_PALETTES[workerId];
  const status = getWorkerStatusVisual(workerState, accentColor);
  const dimClass = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';

  return (
    <div
      className={`relative ${dimClass} rounded-xl shrink-0 p-[2px] transition-colors`}
      style={{ backgroundColor: status.ringColor }}
    >
      <div
        className="w-full h-full rounded-[10px] overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: palette.bg }}
      >
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="w-full h-full"
          role="img"
          aria-hidden="true"
        >
          {/* Torso & Studio Smock / Cardigan */}
          <rect x="2" y="12" width="12" height="4" fill={palette.vest} />
          <rect x="2" y="12" width="1" height="4" fill={palette.vestLight} />
          <rect x="13" y="12" width="1" height="4" fill={palette.vestDark} />
          <rect x="6" y="12" width="4" height="2" fill={palette.shirt} />
          <rect x="7" y="14" width="2" height="2" fill={palette.shirtShade} />
          <rect x="10" y="13" width="2" height="2" fill={palette.vestDark} />
          <rect x="10" y="13" width="1" height="1" fill={palette.accent} />

          {/* Neck */}
          <rect x="6" y="11" width="4" height="1" fill={palette.skinShade} />

          {/* 8x8 Pixel Block Head */}
          <rect x="4" y="3" width="8" height="8" fill={palette.skin} />
          <rect x="4" y="10" width="8" height="1" fill={palette.skinShade} />
          <rect x="4" y="3" width="8" height="2" fill={palette.hair} />
          <rect x="5" y="3" width="1" height="1" fill={palette.hairLight} />
          <rect x="9" y="3" width="1" height="1" fill={palette.hairLight} />
          <rect x="4" y="5" width="1" height="1" fill={palette.hair} />
          <rect x="11" y="5" width="1" height="1" fill={palette.hair} />

          {/* Eyes */}
          <rect x="5" y="7" width="1" height="1" fill="#FAF6F0" />
          <rect x="6" y="7" width="1" height="1" fill="#26201D" />
          <rect x="9" y="7" width="1" height="1" fill="#26201D" />
          <rect x="10" y="7" width="1" height="1" fill="#FAF6F0" />

          {/* Cheeks & Smile */}
          <rect x="5" y="8" width="1" height="1" fill={palette.cheek} />
          <rect x="10" y="8" width="1" height="1" fill={palette.cheek} />
          <rect x="7" y="9" width="2" height="1" fill="#9E6655" />

          {/* Role-specific Creative Studio Accessories */}
          {workerId === 'architect' && (
            <g>
              {/* Brass Drafting Spectacles */}
              <rect x="4" y="6" width="4" height="2" fill="#C59A5B" />
              <rect x="8" y="6" width="4" height="2" fill="#C59A5B" />
              <rect x="5" y="7" width="1" height="1" fill="#FAF6F0" />
              <rect x="6" y="7" width="1" height="1" fill="#26201D" />
              <rect x="9" y="7" width="1" height="1" fill="#26201D" />
              <rect x="10" y="7" width="1" height="1" fill="#FAF6F0" />
              <rect x="7" y="6" width="2" height="1" fill="#C59A5B" />
            </g>
          )}

          {workerId === 'designer' && (
            <g>
              {/* Sage-Teal Studio Artist Beret */}
              <rect x="3" y="2" width="10" height="2" fill={palette.vest} />
              <rect x="4" y="1" width="7" height="1" fill={palette.vestLight} />
              <rect x="3" y="3" width="10" height="1" fill={palette.vestDark} />
              <rect x="7" y="0" width="1" height="1" fill={palette.vestDark} />
            </g>
          )}

          {workerId === 'crafter' && (
            <g>
              {/* Indigo Beanie + Cyan Visor Goggles */}
              <rect x="3" y="2" width="10" height="2" fill={palette.vest} />
              <rect x="4" y="1" width="8" height="1" fill={palette.vestLight} />
              <rect x="4" y="5" width="8" height="2" fill="#57C7D4" />
              <rect x="5" y="5" width="2" height="1" fill="#B5F2F8" />
              <rect x="9" y="5" width="2" height="1" fill="#B5F2F8" />
            </g>
          )}
        </svg>
      </div>

      <span
        className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#fcfaf6]"
        style={{ backgroundColor: status.dotColor }}
        aria-hidden="true"
      />
    </div>
  );
}

