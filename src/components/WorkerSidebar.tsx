import { useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  LEADER_ROLE,
  LeaderLiveState,
  OfficePhase,
  OfficeViewMode,
  PptPhase,
  PptWorkerId,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import { PPT_WORKER_ROLES } from '../utils/pptGenerator';
import {
  getLeaderStatusVisual,
  getWorkerStatusVisual,
  LeaderAvatar,
  PptWorkerAvatar,
  WorkerAvatar
} from './WorkerAvatar';

interface WorkerSidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeView: OfficeViewMode;
  officePhase: OfficePhase;
  activeStage: WorkerId;
  selectedWorker: WorkerId | PptWorkerId | null;
  workerStates: Record<WorkerId, WorkerLiveState>;
  leaderState: LeaderLiveState;
  pptPhase: PptPhase;
  pptActiveStage: PptWorkerId;
  pptWorkerStates: Record<PptWorkerId, WorkerLiveState>;
  onSelectWorker: (workerId: WorkerId | PptWorkerId) => void;
  onSelectLeaderRoom: () => void;
}

type FloorFilter = 'all' | 'floor1' | 'floor2';

export function WorkerSidebar({
  collapsed,
  onToggleCollapsed,
  activeView,
  officePhase,
  activeStage,
  selectedWorker,
  workerStates,
  leaderState,
  pptPhase,
  pptActiveStage,
  pptWorkerStates,
  onSelectWorker,
  onSelectLeaderRoom
}: WorkerSidebarProps) {
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('all');

  if (collapsed) {
    return (
      <div className="pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={false}
          aria-controls="worker-status-sidebar"
          className="inline-flex items-center gap-2 px-3 py-2 bg-[#fcfaf6]/90 border border-[#dcd2c4]/85 rounded-2xl shadow-[0_8px_22px_rgba(44,38,33,0.08)] text-xs font-semibold text-[#2c2621] hover:bg-[#f7f2ea] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4 text-[#6d6157]" />
          <span>Tim &amp; Studio (8)</span>
        </button>
      </div>
    );
  }

  const leaderStatus = getLeaderStatusVisual(leaderState);
  const isLeaderActive = activeView === 'leader';
  const showFloor1 = floorFilter === 'all' || floorFilter === 'floor1';
  const showFloor2 = floorFilter === 'all' || floorFilter === 'floor2';

  return (
    <aside
      id="worker-status-sidebar"
      aria-label="Navigasi dan status tim kantor 2 lantai"
      data-testid="worker-sidebar"
      className="pointer-events-auto w-[294px] max-w-full max-h-[calc(100vh-204px)] flex flex-col bg-[#fcfaf6]/90 border border-[#dcd2c4]/85 rounded-2xl shadow-[0_12px_30px_rgba(44,38,33,0.08)] overflow-hidden"
    >
      <div className="px-3.5 py-2.5 border-b border-[#e8dfd2]/85 bg-[#f7f2ea]/80 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold tracking-tight text-[#2c2621]">
              Tim Kantor 2 Lantai
            </h2>
            <p className="text-[11px] text-[#72655a] leading-tight mt-0.5">
              Klik karakter untuk fokus kamera
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={true}
            aria-controls="worker-status-sidebar"
            aria-label="Tutup sidebar pekerja"
            className="p-1.5 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#eae1d4]/80 transition-colors duration-150 cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Floor Filter Tabs */}
        <div
          className="mt-2 grid grid-cols-3 gap-0.5 bg-[#ece3d6] p-0.5 rounded-xl"
          role="group"
          aria-label="Filter lantai tim di sidebar"
        >
          {(
            [
              { key: 'all', label: 'Semua (8)' },
              { key: 'floor1', label: 'Lt. 1 (5)' },
              { key: 'floor2', label: 'Lt. 2 (3)' }
            ] as const
          ).map((tab) => {
            const active = floorFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFloorFilter(tab.key)}
                aria-pressed={active}
                className={`py-1 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                    : 'text-[#665b51] hover:text-[#2c2621]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cozy-scroll p-2 space-y-0.5 overflow-y-auto">
        {showFloor1 && (
          <>
            <div className="px-2 pt-0.5 pb-0.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#7a6d60]">
              <span>Lantai 1 · Data Profiling</span>
              <span>00–04</span>
            </div>

            {/* 00: Lead Delegator & Ruangan Pemimpin */}
            <button
              type="button"
              onClick={onSelectLeaderRoom}
              aria-pressed={isLeaderActive}
              data-testid="sidebar-worker-leader"
              className={`w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-xl border transition-colors duration-150 cursor-pointer ${
                isLeaderActive
                  ? 'bg-[#e9f0ec]/95 border-[#9fb5ac] shadow-[0_2px_8px_rgba(53,75,69,0.08)]'
                  : officePhase === 'DELEGATING'
                    ? 'bg-[#faf2e6]/95 border-[#dfc7a2]'
                    : 'bg-[#f8f4ed]/75 border-[#e9e0d3]/90 hover:bg-[#f2ece2]/90 hover:border-[#dcd0bf]'
              }`}
            >
              <div className="pt-0.5 shrink-0">
                <LeaderAvatar leaderState={leaderState} size="sm" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#2c2621] leading-snug">
                    {LEADER_ROLE.title}
                  </span>
                  <span className="font-mono-tabular text-[10px] font-medium text-[#49635b] shrink-0">
                    00
                  </span>
                </div>

                <p className="mt-0.5 text-[11px] leading-[1.35] text-[#6d6157]">
                  {LEADER_ROLE.sidebarSummary}
                </p>

                <div className="mt-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: leaderStatus.dotColor }}
                    aria-hidden="true"
                  />
                  <span style={{ color: leaderStatus.badgeText }}>{leaderStatus.label}</span>
                </div>
              </div>
            </button>

            {WORKER_ROLES.map((role) => {
              const liveState = workerStates[role.id];
              const status = getWorkerStatusVisual(liveState, role.accentColor);
              const isSelected = activeView !== 'leader' && selectedWorker === role.id;
              const isStageActive = officePhase === 'WORKING' && activeStage === role.id;

              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectWorker(role.id)}
                  aria-pressed={isSelected}
                  data-testid={`sidebar-worker-${role.id}`}
                  className={`w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-xl border transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[#f2ebe0]/95 border-[#cbbba2] shadow-[0_2px_8px_rgba(44,38,33,0.06)]'
                      : isStageActive
                        ? 'bg-[#f8f1e6]/95 border-[#e0d4c2]'
                        : 'bg-transparent border-transparent hover:bg-[#f5efe6]/85 hover:border-[#e6ddd0]/90'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    <WorkerAvatar
                      workerId={role.id}
                      workerState={liveState}
                      accentColor={role.accentColor}
                      size="sm"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#2c2621] leading-snug">
                        {role.title}
                      </span>
                      <span className="font-mono-tabular text-[10px] font-medium text-[#7b6f63] shrink-0">
                        0{role.stepNumber}
                      </span>
                    </div>

                    <p className="mt-0.5 text-[11px] leading-[1.35] text-[#6d6157]">
                      {role.sidebarSummary}
                    </p>

                    <div className="mt-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: status.dotColor }}
                        aria-hidden="true"
                      />
                      <span style={{ color: status.badgeText }}>{status.label}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </>
        )}

        {showFloor1 && showFloor2 && (
          <div className="mx-2 my-1.5 h-px bg-[#e8dfd2]/90" aria-hidden="true" />
        )}

        {showFloor2 && (
          <>
            <div className="px-2 pt-0.5 pb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#52656c]">
              <span>Lantai 2 · Creative PPT Studio</span>
              <span>05–07</span>
            </div>

            {PPT_WORKER_ROLES.map((role) => {
              const liveState = pptWorkerStates[role.id];
              const status = getWorkerStatusVisual(liveState, role.accentColor);
              const isSelected = activeView !== 'leader' && selectedWorker === role.id;
              const isStageActive = pptPhase === 'WORKING' && pptActiveStage === role.id;

              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectWorker(role.id)}
                  aria-pressed={isSelected}
                  data-testid={`sidebar-worker-${role.id}`}
                  className={`w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-xl border transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[#eaf0ef]/95 border-[#a8c0bc] shadow-[0_2px_8px_rgba(44,38,33,0.06)]'
                      : isStageActive
                        ? 'bg-[#f8f1e6]/95 border-[#e0d4c2]'
                        : 'bg-transparent border-transparent hover:bg-[#f2efe9]/85 hover:border-[#e2ddd4]/90'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    <PptWorkerAvatar
                      workerId={role.id}
                      workerState={liveState}
                      accentColor={role.accentColor}
                      size="sm"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#2c2621] leading-snug">
                        {role.title}
                      </span>
                      <span className="font-mono-tabular text-[10px] font-medium text-[#5c6f75] shrink-0">
                        0{role.stepNumber}
                      </span>
                    </div>

                    <p className="mt-0.5 text-[11px] leading-[1.35] text-[#6d6157]">
                      {role.sidebarSummary}
                    </p>

                    <div className="mt-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: status.dotColor }}
                        aria-hidden="true"
                      />
                      <span style={{ color: status.badgeText }}>{status.label}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
}
