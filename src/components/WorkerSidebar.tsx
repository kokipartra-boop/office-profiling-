import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  OfficePhase,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import { getWorkerStatusVisual, WorkerAvatar } from './WorkerAvatar';

interface WorkerSidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  officePhase: OfficePhase;
  activeStage: WorkerId;
  selectedWorker: WorkerId | null;
  workerStates: Record<WorkerId, WorkerLiveState>;
  onSelectWorker: (workerId: WorkerId) => void;
}

export function WorkerSidebar({
  collapsed,
  onToggleCollapsed,
  officePhase,
  activeStage,
  selectedWorker,
  workerStates,
  onSelectWorker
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
          <span>Daftar Pekerja (4)</span>
        </button>
      </div>
    );
  }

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
          <p className="text-[11px] text-[#72655a]">Klik pekerja untuk fokus kamera</p>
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
        {WORKER_ROLES.map((role) => {
          const liveState = workerStates[role.id];
          const status = getWorkerStatusVisual(liveState, role.accentColor);
          const isSelected = selectedWorker === role.id;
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
