import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { LeaderCommandPanel } from './components/LeaderCommandPanel';
import { OfficeViewport, OfficeViewportHandle } from './components/OfficeViewport';
import { ProfilingOutputModal } from './components/ProfilingOutputModal';
import { WorkerDetailCard } from './components/WorkerDetailCard';
import { WorkerSidebar } from './components/WorkerSidebar';
import { SAMPLE_DATASETS, SampleDataset } from './data/datasets';
import { LightingMode, SimulationSpeed } from './scene/OfficeSceneManager';
import {
  CsvProfileResult,
  LEADER_ROLE,
  LeaderLiveState,
  OfficeEntityId,
  OfficePhase,
  OfficeViewMode,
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

const INITIAL_DELIVERED: Record<WorkerId, boolean> = {
  parser: false,
  quality: false,
  stats: false,
  summary: false
};

export default function App() {
  const viewportRef = useRef<OfficeViewportHandle | null>(null);

  const [activeView, setActiveView] = useState<OfficeViewMode>('main');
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
  const [leaderState, setLeaderState] = useState<LeaderLiveState>('IDLE_STANDBY');
  const [deliveredWorkers, setDeliveredWorkers] =
    useState<Record<WorkerId, boolean>>(INITIAL_DELIVERED);
  const [selectedWorker, setSelectedWorker] = useState<WorkerId | null>(null);
  const [hoveredEntity, setHoveredEntity] = useState<OfficeEntityId | null>(null);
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

  const hoveredLabel = useMemo(() => {
    if (!hoveredEntity) return null;
    if (hoveredEntity === 'leader') return LEADER_ROLE.title;
    return WORKER_ROLES.find((r) => r.id === hoveredEntity)?.title ?? null;
  }, [hoveredEntity]);

  const handleSelectEntity = useCallback((entityId: OfficeEntityId | null) => {
    if (entityId === 'leader') {
      setActiveView('leader');
      setSelectedWorker(null);
      viewportRef.current?.focusLeaderOffice();
      return;
    }
    if (entityId) {
      setActiveView('main');
      setSelectedWorker(entityId);
      viewportRef.current?.focusWorker(entityId);
    } else {
      setSelectedWorker(null);
      viewportRef.current?.resetCamera();
    }
  }, []);

  const handleSwitchView = useCallback((view: OfficeViewMode) => {
    setActiveView(view);
    setSelectedWorker(null);
    if (view === 'leader') {
      viewportRef.current?.focusLeaderOffice();
    } else {
      viewportRef.current?.resetCamera();
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedWorker(null);
    if (activeView === 'leader') {
      viewportRef.current?.focusLeaderOffice();
    } else {
      viewportRef.current?.resetCamera();
    }
  }, [activeView]);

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

  const handleDelegateExisting = useCallback(() => {
    if (!profile) return;
    setOutputModalOpen(false);
    setIsPlaying(true);
    setActiveStage('parser');
    viewportRef.current?.startCsvJob();
  }, [profile]);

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
    if (officePhase === 'DELEGATING') {
      return 'Pemimpin memberi sinyal delegasi tugas...';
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
      data-view={activeView}
      data-phase={officePhase}
      data-active-stage={activeStage}
      data-leader-state={leaderState}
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
            <div className="flex items-start justify-between gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#2c2621] leading-snug">
                Mini Data Profiling Office
              </h1>
              <div
                className="flex items-center gap-0.5 bg-[#f1eae0] p-0.5 rounded-xl shrink-0"
                role="group"
                aria-label="Pilih tampilan ruangan kantor"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchView('main')}
                  aria-pressed={activeView === 'main'}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeView === 'main'
                      ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                      : 'text-[#665b51] hover:text-[#2c2621]'
                  }`}
                >
                  Kantor Utama
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchView('leader')}
                  aria-pressed={activeView === 'leader'}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    activeView === 'leader'
                      ? 'bg-[#354B45] text-[#fcfaf6] shadow-xs'
                      : 'text-[#665b51] hover:text-[#2c2621]'
                  }`}
                >
                  Ruangan Pemimpin
                </button>
              </div>
            </div>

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
                      : officePhase === 'DELEGATING' || officePhase === 'COMBINING'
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
                  {hoveredLabel
                    ? hoveredEntity === 'leader'
                      ? `Klik untuk masuk ke Ruangan Pemimpin (${hoveredLabel})`
                      : `Klik karakter atau meja untuk inspeksi ${hoveredLabel}`
                    : activeView === 'leader'
                      ? 'Mode Ruangan Pemimpin · Gunakan Kontrol Penuh Kantor atau putar kamera.'
                      : officePhase === 'IDLE_ROAM'
                        ? 'Unggah .csv, pilih sample CSV, atau buka Ruangan Pemimpin.'
                        : 'Seret untuk memutar 360°, klik karakter atau meja untuk detail tugas.'}
                </p>
                {officePhase === 'COMPLETED_IDLE' && profile && (
                  <button
                    type="button"
                    onClick={() => handleSelectEntity('summary')}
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
          activeView={activeView}
          officePhase={officePhase}
          activeStage={activeStage}
          selectedWorker={selectedWorker}
          workerStates={workerStates}
          leaderState={leaderState}
          onSelectWorker={(id) => handleSelectEntity(id)}
          onSelectLeaderRoom={() => handleSelectEntity('leader')}
        />
      </div>

      {/* 3D Diorama Viewport */}
      <OfficeViewport
        ref={viewportRef}
        isPlaying={isPlaying}
        lightingMode={lightingMode}
        speedMultiplier={speedMultiplier}
        profile={profile}
        onSelectWorker={handleSelectEntity}
        onHoverWorker={setHoveredEntity}
        onActiveStageChange={setActiveStage}
        onPhaseChange={setOfficePhase}
        onWorkerStatesChange={setWorkerStates}
        onLeaderStateChange={setLeaderState}
        onDeliveredChange={setDeliveredWorkers}
      />

      {/* Kontrol Penuh Kantor (when in Leader Office) OR Worker Detail Panel */}
      {activeView === 'leader' ? (
        <LeaderCommandPanel
          officePhase={officePhase}
          leaderState={leaderState}
          activeStage={activeStage}
          workerStates={workerStates}
          deliveredWorkers={deliveredWorkers}
          profile={profile}
          datasets={SAMPLE_DATASETS}
          selectedSampleId={selectedSampleId}
          isPlaying={isPlaying}
          speedMultiplier={speedMultiplier}
          lightingMode={lightingMode}
          onUploadCsvFile={handleUploadCsvFile}
          onSelectSample={handleSelectSample}
          onDelegateTask={handleDelegateExisting}
          onClearCsv={handleClearCsv}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          onChangeSpeedMultiplier={setSpeedMultiplier}
          onChangeLightingMode={setLightingMode}
          onJumpToWorker={(id) => handleSelectEntity(id)}
          onOpenOutputModal={() => setOutputModalOpen(true)}
          onReturnToMainOffice={() => handleSwitchView('main')}
        />
      ) : (
        selectedWorker && (
          <WorkerDetailCard
            workerId={selectedWorker}
            workerState={workerStates[selectedWorker]}
            profile={profile}
            onSelectWorker={(id) => handleSelectEntity(id)}
            onClose={() => handleSelectEntity(null)}
          />
        )
      )}

      {/* Collapsible Bottom Control Dock */}
      <ControlDock
        activeView={activeView}
        onSwitchView={handleSwitchView}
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
        onSelectWorker={(id) => handleSelectEntity(id)}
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
