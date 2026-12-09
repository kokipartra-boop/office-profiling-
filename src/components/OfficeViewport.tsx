import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  detectWebGLSupport,
  LightingMode,
  OfficeSceneManager,
  SimulationSpeed
} from '../scene/OfficeSceneManager';
import {
  CsvProfileResult,
  LeaderLiveState,
  OfficeEntityId,
  OfficePhase,
  OfficeViewMode,
  PptPhase,
  PptWorkerId,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';

export interface OfficeViewportHandle {
  focusWorker: (workerId: WorkerId | PptWorkerId | null) => void;
  focusView: (view: OfficeViewMode) => void;
  focusLeaderOffice: () => void;
  resetCamera: () => void;
  startCsvJob: () => void;
  resetToIdle: () => void;
  startPptJob: (options?: { fromProfiling?: boolean }) => void;
  resetPptToIdle: () => void;
}

interface OfficeViewportProps {
  isPlaying: boolean;
  lightingMode: LightingMode;
  speedMultiplier: SimulationSpeed;
  profile: CsvProfileResult | null;
  onSelectWorker: (entityId: OfficeEntityId | null) => void;
  onHoverWorker: (entityId: OfficeEntityId | null) => void;
  onActiveStageChange: (workerId: WorkerId) => void;
  onPhaseChange: (phase: OfficePhase) => void;
  onWorkerStatesChange: (states: Record<WorkerId, WorkerLiveState>) => void;
  onLeaderStateChange: (state: LeaderLiveState) => void;
  onDeliveredChange: (delivered: Record<WorkerId, boolean>) => void;
  onPptPhaseChange: (phase: PptPhase) => void;
  onPptActiveStageChange: (workerId: PptWorkerId) => void;
  onPptWorkerStatesChange: (states: Record<PptWorkerId, WorkerLiveState>) => void;
  onPptDeliveredChange: (delivered: Record<PptWorkerId, boolean>) => void;
}

export const OfficeViewport = forwardRef<OfficeViewportHandle, OfficeViewportProps>(
  function OfficeViewport(
    {
      isPlaying,
      lightingMode,
      speedMultiplier,
      profile,
      onSelectWorker,
      onHoverWorker,
      onActiveStageChange,
      onPhaseChange,
      onWorkerStatesChange,
      onLeaderStateChange,
      onDeliveredChange,
      onPptPhaseChange,
      onPptActiveStageChange,
      onPptWorkerStatesChange,
      onPptDeliveredChange
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const managerRef = useRef<OfficeSceneManager | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const [contextLost, setContextLost] = useState(false);

    const callbacksRef = useRef({
      onSelectWorker,
      onHoverWorker,
      onActiveStageChange,
      onPhaseChange,
      onWorkerStatesChange,
      onLeaderStateChange,
      onDeliveredChange,
      onPptPhaseChange,
      onPptActiveStageChange,
      onPptWorkerStatesChange,
      onPptDeliveredChange
    });
    callbacksRef.current = {
      onSelectWorker,
      onHoverWorker,
      onActiveStageChange,
      onPhaseChange,
      onWorkerStatesChange,
      onLeaderStateChange,
      onDeliveredChange,
      onPptPhaseChange,
      onPptActiveStageChange,
      onPptWorkerStatesChange,
      onPptDeliveredChange
    };

    useImperativeHandle(ref, () => ({
      focusWorker: (workerId) => {
        managerRef.current?.focusWorker(workerId);
      },
      focusView: (view) => {
        managerRef.current?.focusView(view);
      },
      focusLeaderOffice: () => {
        managerRef.current?.focusLeaderOffice();
      },
      resetCamera: () => {
        managerRef.current?.resetCamera();
      },
      startCsvJob: () => {
        managerRef.current?.startCsvJob();
      },
      resetToIdle: () => {
        managerRef.current?.resetToIdle();
      },
      startPptJob: (options) => {
        managerRef.current?.startPptJob(options);
      },
      resetPptToIdle: () => {
        managerRef.current?.resetPptToIdle();
      }
    }));

    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const support = detectWebGLSupport();
      if (!support.supported) {
        setWebglUnavailable(true);
        return;
      }

      const manager = new OfficeSceneManager(mount, support.isSoftwareGl, {
        onSelectWorker: (id) => callbacksRef.current.onSelectWorker(id),
        onHoverWorker: (id) => callbacksRef.current.onHoverWorker(id),
        onActiveStageChange: (id) => callbacksRef.current.onActiveStageChange(id),
        onPhaseChange: (phase) => callbacksRef.current.onPhaseChange(phase),
        onWorkerStatesChange: (states) => callbacksRef.current.onWorkerStatesChange(states),
        onLeaderStateChange: (state) => callbacksRef.current.onLeaderStateChange(state),
        onDeliveredChange: (deliv) => callbacksRef.current.onDeliveredChange(deliv),
        onPptPhaseChange: (phase) => callbacksRef.current.onPptPhaseChange(phase),
        onPptActiveStageChange: (id) => callbacksRef.current.onPptActiveStageChange(id),
        onPptWorkerStatesChange: (states) => callbacksRef.current.onPptWorkerStatesChange(states),
        onPptDeliveredChange: (deliv) => callbacksRef.current.onPptDeliveredChange(deliv),
        onContextLost: (lost) => setContextLost(lost)
      });

      manager.setPlaying(isPlaying);
      manager.setLightingMode(lightingMode);
      manager.setSpeedMultiplier(speedMultiplier);

      managerRef.current = manager;
      return () => {
        manager.dispose();
        managerRef.current = null;
      };
    }, []);

    useEffect(() => {
      managerRef.current?.setPlaying(isPlaying);
    }, [isPlaying]);

    useEffect(() => {
      managerRef.current?.setLightingMode(lightingMode);
    }, [lightingMode]);

    useEffect(() => {
      managerRef.current?.setSpeedMultiplier(speedMultiplier);
    }, [speedMultiplier]);

    if (webglUnavailable || contextLost) {
      return (
        <div
          className="w-full h-full flex items-center justify-center bg-[#eae1d4] p-6"
          role="region"
          aria-label="Fallback tampilan 2D Mini Data Profiling Office"
        >
          <div className="max-w-2xl w-full bg-[#fcfaf6] border border-[#ddd3c5] rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-[#2c2621]">
              Tampilan 3D WebGL Tidak Tersedia
            </h2>
            <p className="mt-2 text-sm text-[#63584f] leading-relaxed">
              Peramban atau perangkat Anda belum mendukung akselerasi WebGL untuk diorama 3D.
              Alur profiling CSV tetap tersedia di bawah ini.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WORKER_ROLES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onSelectWorker(role.id)}
                  className="text-left p-4 rounded-xl bg-[#f5efe6] border border-[#dfd5c7] hover:border-[#b9a996] transition-colors"
                >
                  <div className="text-xs text-[#6e6257]">Tahap 0{role.stepNumber}</div>
                  <div className="mt-1 font-semibold text-sm text-[#2c2621]">{role.title}</div>
                  <div className="mt-1 text-xs text-[#63584f] line-clamp-2">
                    {role.primaryDuty}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-[#e7dfd3] text-xs text-[#6e6257]">
              {profile
                ? `Dataset aktif: ${profile.fileName} · ${profile.parser.rowCount} baris · ${profile.quality.completenessPct}% kelengkapan`
                : 'Belum ada file CSV dipilih. Unggah file .csv atau pilih sample CSV di kontrol bawah.'}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={mountRef}
        data-testid="office-canvas-mount"
        className="w-full h-full select-none"
        aria-label="Ruang Kantor Mini 3D Interaktif"
      />
    );
  }
);
