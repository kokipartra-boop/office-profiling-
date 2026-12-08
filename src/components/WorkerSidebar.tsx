import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  LEADER_ROLE,
  LeaderLiveState,
  OfficePhase,
  OfficeViewMode,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import {
  getLeaderStatusVisual,
  getWorkerStatusVisual,
  LeaderAvatar,
  WorkerAvatar
} from './WorkerAvatar';

interface WorkerSidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeView: OfficeViewMode;
  officePhase: OfficePhase;
  activeStage: WorkerId;
  selectedWorker: WorkerId | null;
  workerStates: Record<WorkerId, WorkerLiveState>;
  leaderState: LeaderLiveState;
  onSelectWorker: (workerId: WorkerId) => void;
  onSelectLeaderRoom: () => void;
}

export function WorkerSidebar({
  collapsed,
  onToggleCollapsed,
  activeView,
  officePhase,
  activeStage,
  selectedWorker,
  workerStates,
  leaderState,
  onSelectWorker,
  onSelectLeaderRoom
}: WorkerSidebarProps) {
  if (collapsed) {
    return (
      <div className="pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={false}
          aria-controls="worker-status-sidebar"
          className="inline-flex items-center gap-2 px-3 py-2 bg-[#fcfaf6]/95 border border-[#dcd2c4] rounded-2xl shadow-[0_8px_24px_rgba(44,38,33,0.08)] text-xs font-semibold text-[#2c2621] hover:bg-[#f5efe6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4 text-[#6d6157]" />
          <span>Tim &amp; Pemimpin (5)</span>
        </button>
      </div>
    );
  }

  const leaderStatus = getLeaderStatusVisual(leaderState);
  const isLeaderActive = activeView === 'leader';

  return (
    <aside
      id="worker-status-sidebar"
      aria-label="Navigasi dan status pekerja profiling"
      data-testid="worker-sidebar"
      className="pointer-events-auto w-[280px] max-w-full max-h-[calc(100vh-230px)] flex flex-col bg-[#fcfaf6]/95 border border-[#dcd2c4] rounded-2xl shadow-[0_10px_28px_rgba(44,38,33,0.09)] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#e8dfd2] bg-[#f8f3eb]/90">
        <div>
          <h2 className="text-xs font-bold tracking-tight text-[#2c2621]">
            Tim Profiling Kantor
          </h2>
          <p className="text-[11px] text-[#72655a]">Klik karakter untuk fokus kamera</p>
        </div>

        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={true}
          aria-controls="worker-status-sidebar"
          aria-label="Tutup sidebar pekerja"
          className="p-1.5 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#ece3d6] transition-colors cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      <div className="p-2 space-y-1.5 overflow-y-auto">
        {/* 5th Character: Lead Delegator & Ruangan Pemimpin shortcut */}
        <button
          type="button"
          onClick={onSelectLeaderRoom}
          aria-pressed={isLeaderActive}
          data-testid="sidebar-worker-leader"
          className={`w-full text-left flex items-center gap-2.5 p-2 rounded-xl border transition-colors cursor-pointer ${
            isLeaderActive
              ? 'bg-[#eaf0ed] border-[#9fb5ac] shadow-xs'
              : officePhase === 'DELEGATING'
                ? 'bg-[#f8f1e6] border-[#e0c8a4]'
                : 'bg-[#f8f5ef] border-[#e8dfd2] hover:bg-[#f2ece2]'
          }`}
        >
          <LeaderAvatar leaderState={leaderState} size="md" />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-semibold text-[#2c2621] truncate">
                {LEADER_ROLE.title}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#49635b] shrink-0">
                00
              </span>
            </div>

            <div className="mt-0.5 text-[11px] text-[#6d6157] truncate">
              {LEADER_ROLE.sidebarSummary}
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                style={{ backgroundColor: leaderStatus.badgeBg, color: leaderStatus.badgeText }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: leaderStatus.dotColor }}
                  aria-hidden="true"
                />
                <span>{leaderStatus.label}</span>
              </span>
            </div>
          </div>
        </button>

        <div className="mx-1 h-px bg-[#eae1d5]" aria-hidden="true" />

        {WORKER_ROLES.map((role) => {
          const liveState = workerStates[role.id];
          const status = getWorkerStatusVisual(liveState, role.accentColor);
          const isSelected = activeView === 'main' && selectedWorker === role.id;
          const isStageActive = officePhase === 'WORKING' && activeStage === role.id;

          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectWorker(role.id)}
              aria-pressed={isSelected}
              data-testid={`sidebar-worker-${role.id}`}
              className={`w-full text-left flex items-center gap-2.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#f2ebe0] border-[#cbbba2] shadow-xs'
                  : isStageActive
                    ? 'bg-[#f7f1e7] border-[#e0d4c2]'
                    : 'bg-transparent border-transparent hover:bg-[#f5efe6] hover:border-[#e6ddd0]'
              }`}
            >
              <WorkerAvatar
                workerId={role.id}
                workerState={liveState}
                accentColor={role.accentColor}
                size="md"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold text-[#2c2621] truncate">
                    {role.title}
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#7b6f63] shrink-0">
                    0{role.stepNumber}
                  </span>
                </div>

                <div className="mt-0.5 text-[11px] text-[#6d6157] truncate">
                  {role.sidebarSummary}
                </div>

                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: status.badgeBg, color: status.badgeText }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: status.dotColor }}
                      aria-hidden="true"
                    />
                    <span>{status.label}</span>
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
