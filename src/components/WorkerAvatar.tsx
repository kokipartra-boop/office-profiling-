import { WorkerId, WorkerLiveState } from '../utils/csvProfiler';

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

interface AvatarPalette {
  bg: string;
  shirt: string;
  vest: string;
  hair: string;
  skin: string;
}

const AVATAR_PALETTES: Record<WorkerId, AvatarPalette> = {
  parser: {
    bg: '#F8ECE0',
    shirt: '#F6EFE6',
    vest: '#C87D4B',
    hair: '#45352C',
    skin: '#EBBCA0'
  },
  quality: {
    bg: '#E8F2EC',
    shirt: '#F1F3EE',
    vest: '#5B8A72',
    hair: '#2C2523',
    skin: '#E3B192'
  },
  stats: {
    bg: '#E7EFF7',
    shirt: '#EEF3F8',
    vest: '#4F7CAC',
    hair: '#624432',
    skin: '#F0C7AB'
  },
  summary: {
    bg: '#F4EBF3',
    shirt: '#F6EFF6',
    vest: '#9C6B98',
    hair: '#3B2C2A',
    skin: '#E8B798'
  }
};

interface WorkerAvatarProps {
  workerId: WorkerId;
  workerState: WorkerLiveState;
  accentColor: string;
  size?: 'md' | 'lg';
}

export function WorkerAvatar({
  workerId,
  workerState,
  accentColor,
  size = 'md'
}: WorkerAvatarProps) {
  const palette = AVATAR_PALETTES[workerId];
  const status = getWorkerStatusVisual(workerState, accentColor);
  const dimClass = size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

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
          viewBox="0 0 64 64"
          className="w-full h-full"
          role="img"
          aria-hidden="true"
        >
          {/* Shoulders & Shirt */}
          <path
            d="M12 64 C12 49, 20 43, 32 43 C44 43, 52 49, 52 64 Z"
            fill={palette.shirt}
          />
          {/* Role-colored Vest */}
          <path
            d="M19 45 L26 44 L29 64 L14 64 C14 54, 16 48, 19 45 Z"
            fill={palette.vest}
          />
          <path
            d="M45 45 L38 44 L35 64 L50 64 C50 54, 48 48, 45 45 Z"
            fill={palette.vest}
          />
          {/* Neck */}
          <rect x="27" y="38" width="10" height="8" rx="4" fill={palette.skin} />
          {/* Hair back/sides */}
          <circle cx="32" cy="27" r="15.5" fill={palette.hair} />
          {/* Face */}
          <circle cx="32" cy="29" r="13" fill={palette.skin} />
          {/* Hair bangs */}
          <path
            d="M19 25 C21 15, 43 15, 45 25 C40 21, 24 21, 19 25 Z"
            fill={palette.hair}
          />
          {/* Cozy Eyes */}
          <circle cx="27" cy="29.5" r="1.7" fill="#2E2620" />
          <circle cx="37" cy="29.5" r="1.7" fill="#2E2620" />
          {/* Warm Smile */}
          <path
            d="M28.5 35 Q32 37.5 35.5 35"
            fill="none"
            stroke="#8C5B4A"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Role-Specific Accessory matching 3D character */}
          {workerId === 'parser' && (
            <g>
              <path d="M17 22 C18 11, 46 11, 47 22 Z" fill={palette.vest} />
              <ellipse cx="35" cy="22" rx="16" ry="3.2" fill="#B56B3B" />
            </g>
          )}

          {workerId === 'quality' && (
            <g>
              <rect x="18" y="19" width="28" height="3.5" rx="1.5" fill="#3A3532" />
              <circle
                cx="37"
                cy="29.5"
                r="4.8"
                fill="none"
                stroke="#D99E4E"
                strokeWidth="2.1"
              />
              <circle cx="37" cy="29.5" r="3.6" fill="#FFFFFF" fillOpacity="0.22" />
            </g>
          )}

          {workerId === 'stats' && (
            <g>
              <circle
                cx="26.8"
                cy="29.5"
                r="4.5"
                fill="#FFFFFF"
                fillOpacity="0.25"
                stroke="#34495E"
                strokeWidth="2"
              />
              <circle
                cx="37.2"
                cy="29.5"
                r="4.5"
                fill="#FFFFFF"
                fillOpacity="0.25"
                stroke="#34495E"
                strokeWidth="2"
              />
              <line
                x1="31.3"
                y1="29.5"
                x2="32.7"
                y2="29.5"
                stroke="#34495E"
                strokeWidth="2"
              />
            </g>
          )}

          {workerId === 'summary' && (
            <g transform="rotate(-11 32 18)">
              <ellipse cx="31" cy="17" rx="16" ry="6.2" fill={palette.vest} />
              <rect x="30" y="9.5" width="2.4" height="3.5" rx="1" fill="#7D5279" />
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
