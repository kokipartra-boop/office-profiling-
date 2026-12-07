import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { OfficeViewport, OfficeViewportHandle } from './components/OfficeViewport';
import { ProfilingOutputModal } from './components/ProfilingOutputModal';
import { WorkerDetailCard } from './components/WorkerDetailCard';
import { WorkerSidebar } from './components/WorkerSidebar';
import { SAMPLE_DATASETS, SampleDataset } from './data/datasets';
import { LightingMode, SimulationSpeed } from './scene/OfficeSceneManager';
import {
  CsvProfileResult,
  OfficePhase,
  profileCsvDataset,
  profileRawCsv,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from './utils/csvProfiler';

const INITIAL_WORKER_STATES: Record<WorkerId, WorkerLiveState> = {
  parser: 'IDLE_ROAM',
  quality: 'IDLE_ROAM',
  stats: 'IDLE_ROAM',
  summary: 'IDLE_ROAM'
};

export default function App() {
  const viewportRef = useRef<OfficeViewportHandle | null>(null);

  const [officePhase, setOfficePhase] = useState<OfficePhase>('IDLE_ROAM');
  const [selectedSampleId, setSelectedSampleId] = useState<SampleDataset['id'] | null>(null);
  const [profile, setProfile] = useState<CsvProfileResult | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [lightingMode, setLightingMode] = useState<LightingMode>('daylight');
  const [speedMultiplier, setSpeedMultiplier] = useState<SimulationSpeed>(1);
  const [activeStage, setActiveStage] = useState<WorkerId>('parser');
  const [workerStates, setWorkerStates] =
    useState<Record<WorkerId, WorkerLiveState>>(INITIAL_WORKER_STATES);
  const [selectedWorker, setSelectedWorker] = useState<WorkerId | null>(null);
  const [hoveredWorker, setHoveredWorker] = useState<WorkerId | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [outputModalOpen, setOutputModalOpen] = useState(false);
  const prevPhaseRef = useRef<OfficePhase>('IDLE_ROAM');

  useEffect(() => {
    if (prevPhaseRef.current !== 'COMPLETED_IDLE' && officePhase === 'COMPLETED_IDLE' && profile) {
      setOutputModalOpen(true);
    }
    prevPhaseRef.current = officePhase;
  }, [officePhase, profile]);

  const activeRole = useMemo(
    () => WORKER_ROLES.find((r) => r.id === activeStage) ?? WORKER_ROLES[0],
    [activeStage]
  );

  const hoveredRole = useMemo(
    () => (hoveredWorker ? WORKER_ROLES.find((r) => r.id === hoveredWorker) ?? null : null),
    [hoveredWorker]
  );

  const handleSelectWorker = useCallback((workerId: WorkerId | null) => {
    setSelectedWorker(workerId);
    if (workerId) {
      viewportRef.current?.focusWorker(workerId);
    } else {
      viewportRef.current?.resetCamera();
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedWorker(null);
    viewportRef.current?.resetCamera();
  }, []);

  const handleSelectSample = useCallback((id: SampleDataset['id']) => {
    const ds = SAMPLE_DATASETS.find((d) => d.id === id);
    if (!ds) return;
    const computed = profileCsvDataset(ds);
    setUploadError(null);
    setSelectedSampleId(id);
    setProfile(computed);
    setOutputModalOpen(false);
    setIsPlaying(true);
    setActiveStage('parser');
    viewportRef.current?.startCsvJob();
  }, []);

  const handleUploadCsvFile = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const computed = profileRawCsv({
        datasetId: `upload_${Date.now()}`,
        fileName: file.name,
        csvText: text,
        encoding: 'UTF-8'
      });
      setUploadError(null);
      setSelectedSampleId(null);
      setProfile(computed);
      setOutputModalOpen(false);
      setIsPlaying(true);
      setActiveStage('parser');
      viewportRef.current?.startCsvJob();
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file CSV. Pastikan file berisi header dan baris data valid.'
      );
    }
  }, []);

  const handleClearCsv = useCallback(() => {
    setUploadError(null);
    setSelectedSampleId(null);
    setProfile(null);
    setOutputModalOpen(false);
    setIsPlaying(true);
    setActiveStage('parser');
    viewportRef.current?.resetToIdle();
  }, []);

  const phaseHeadline = useMemo(() => {
    if (officePhase === 'IDLE_ROAM') {
      return 'Mode Santai · Menunggu input file CSV';
    }
    if (officePhase === 'RUSH_TO_DESK') {
      return 'Tim bergegas menuju meja kerja...';
    }
    if (officePhase === 'WORKING') {
      return `Tahap ${activeRole.stepNumber}/4: ${activeRole.title}`;
    }
    if (officePhase === 'COMBINING') {
      return 'Menyatukan 4 berkas di meja tengah...';
    }
    return profile
      ? `Selesai · Skor Kesehatan ${profile.summary.healthScorePct}%`
      : 'Profiling selesai';
  }, [officePhase, activeRole, profile]);

  return (
    <main
      className={`relative w-full h-full overflow-hidden transition-colors duration-500 ${
        lightingMode === 'evening' ? 'bg-[#2f2a27]' : 'bg-[#eae1d4]'
      }`}
      data-phase={officePhase}
      data-active-stage={activeStage}
      data-playing={String(isPlaying)}
      data-lighting={lightingMode}
      data-speed={String(speedMultiplier)}
      data-selected-worker={selectedWorker ?? 'none'}
      data-dataset={selectedSampleId ?? (profile ? 'uploaded' : 'none')}
    >
      {/* Top-Left Minimal Cozy-Tech Header + Collapsible Worker Sidebar */}
      <div className="fixed top-4 left-4 z-20 flex flex-col items-start gap-2.5 max-w-[calc(100vw-2rem)] pointer-events-none">
        <header className="w-full sm:max-w-md">
          <div className="bg-[#fcfaf6]/95 border border-[#dcd2c4] rounded-2xl px-4 py-3 shadow-[0_8px_24px_rgba(44,38,33,0.08)] pointer-events-auto">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#2c2621] leading-snug">
              Mini Data Profiling Office
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#685c51]">
              <span className="font-mono-tabular">
                {profile ? profile.fileName : 'Belum ada CSV'}
              </span>
              {profile && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {profile.parser.rowCount} baris × {profile.parser.headerCount} kolom
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span
                className="font-medium"
                style={{
                  color:
                    officePhase === 'WORKING'
                      ? activeRole.accentColor
                      : officePhase === 'COMBINING'
                        ? '#D98A3C'
                        : officePhase === 'COMPLETED_IDLE'
                          ? '#5B8A72'
                          : '#7B6F63'
                }}
              >
                {phaseHeadline}
              </span>
            </div>

            {uploadError ? (
              <p className="mt-1.5 text-[11px] font-medium text-[#b5473c]" role="alert">
                {uploadError}
              </p>
            ) : (
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <p className="text-[11px] text-[#7a6e63]">
                  {hoveredRole
                    ? `Klik karakter atau meja untuk inspeksi ${hoveredRole.title}`
                    : officePhase === 'IDLE_ROAM'
                      ? 'Unggah .csv atau pilih sample CSV; klik karakter atau meja untuk detail.'
                      : 'Seret untuk memutar 360°, klik karakter atau meja untuk detail tugas.'}
                </p>
                {officePhase === 'COMPLETED_IDLE' && profile && (
                  <button
                    type="button"
                    onClick={() => handleSelectWorker('summary')}
                    className="text-[11px] font-semibold text-[#9C6B98] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Lihat Ringkasan
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        <WorkerSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
          officePhase={officePhase}
          activeStage={activeStage}
          selectedWorker={selectedWorker}
          workerStates={workerStates}
          onSelectWorker={handleSelectWorker}
        />
      </div>

      {/* 3D Diorama Viewport */}
      <OfficeViewport
        ref={viewportRef}
        isPlaying={isPlaying}
        lightingMode={lightingMode}
        speedMultiplier={speedMultiplier}
        profile={profile}
        onSelectWorker={handleSelectWorker}
        onHoverWorker={setHoveredWorker}
        onActiveStageChange={setActiveStage}
        onPhaseChange={setOfficePhase}
        onWorkerStatesChange={setWorkerStates}
      />

      {/* Character Detail Panel */}
      {selectedWorker && (
        <WorkerDetailCard
          workerId={selectedWorker}
          workerState={workerStates[selectedWorker]}
          profile={profile}
          onSelectWorker={handleSelectWorker}
          onClose={() => handleSelectWorker(null)}
        />
      )}

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        officePhase={officePhase}
        hasActiveCsv={profile !== null}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        lightingMode={lightingMode}
        onChangeLightingMode={setLightingMode}
        speedMultiplier={speedMultiplier}
        onChangeSpeedMultiplier={setSpeedMultiplier}
        activeStage={activeStage}
        selectedWorker={selectedWorker}
        onSelectWorker={handleSelectWorker}
        datasets={SAMPLE_DATASETS}
        selectedSampleId={selectedSampleId}
        onSelectSample={handleSelectSample}
        onUploadCsvFile={handleUploadCsvFile}
        onClearCsv={handleClearCsv}
        onOpenOutputModal={() => setOutputModalOpen(true)}
        onResetCamera={handleResetCamera}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
      />

      {/* Structured Profiling Output Table Modal */}
      <ProfilingOutputModal
        open={outputModalOpen}
        officePhase={officePhase}
        activeStage={activeStage}
        profile={profile}
        onClose={() => setOutputModalOpen(false)}
      />
    </main>
  );
}

