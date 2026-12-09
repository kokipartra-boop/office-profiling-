import { ChangeEvent, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Moon,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Sparkles,
  Sun,
  Table2,
  Trash2,
  Upload
} from 'lucide-react';
import { SampleDataset } from '../data/datasets';
import { LightingMode, SimulationSpeed } from '../scene/OfficeSceneManager';
import {
  OfficePhase,
  OfficeViewMode,
  PptPhase,
  PptWorkerId,
  WORKER_ROLES,
  WorkerId
} from '../utils/csvProfiler';
import { PPT_WORKER_ROLES } from '../utils/pptGenerator';

interface ControlDockProps {
  activeView: OfficeViewMode;
  officePhase: OfficePhase;
  pptPhase: PptPhase;
  hasActiveCsv: boolean;
  hasDeck: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  lightingMode: LightingMode;
  onChangeLightingMode: (mode: LightingMode) => void;
  speedMultiplier: SimulationSpeed;
  onChangeSpeedMultiplier: (speed: SimulationSpeed) => void;
  activeStage: WorkerId;
  pptActiveStage: PptWorkerId;
  selectedWorker: WorkerId | PptWorkerId | null;
  onSelectWorker: (workerId: WorkerId | PptWorkerId) => void;
  datasets: SampleDataset[];
  selectedSampleId: SampleDataset['id'] | null;
  onSelectSample: (id: SampleDataset['id']) => void;
  onUploadCsvFiles: (files: File[], mode?: 'replace' | 'append') => void;
  onClearCsv: () => void;
  onOpenOutputModal: () => void;
  onOpenBriefModal: () => void;
  onOpenDeckPreview: () => void;
  onResetCamera: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function ControlDock({
  activeView,
  officePhase,
  pptPhase,
  hasActiveCsv,
  hasDeck,
  isPlaying,
  onTogglePlay,
  lightingMode,
  onChangeLightingMode,
  speedMultiplier,
  onChangeSpeedMultiplier,
  activeStage,
  pptActiveStage,
  selectedWorker,
  onSelectWorker,
  datasets,
  selectedSampleId,
  onSelectSample,
  onUploadCsvFiles,
  onClearCsv,
  onOpenOutputModal,
  onOpenBriefModal,
  onOpenDeckPreview,
  onResetCamera,
  collapsed,
  onToggleCollapsed
}: ControlDockProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      onUploadCsvFiles(files, 'replace');
    }
    e.target.value = '';
  };

  const isFloor1Busy =
    officePhase === 'DELEGATING' ||
    officePhase === 'RUSH_TO_DESK' ||
    officePhase === 'WORKING' ||
    officePhase === 'COMBINING';
  const isFloor2Busy =
    pptPhase === 'RECEIVING_TRANSFER' ||
    pptPhase === 'DELEGATING' ||
    pptPhase === 'RUSH_TO_DESK' ||
    pptPhase === 'WORKING' ||
    pptPhase === 'COMBINING';
  const canPlayPause = isFloor1Busy || isFloor2Busy;
  const canOpenDeck = hasDeck || isFloor2Busy;

  const visibleWorkerPills =
    activeView === 'floor2'
      ? PPT_WORKER_ROLES.map((r) => ({
          id: r.id as WorkerId | PptWorkerId,
          stepNumber: r.stepNumber,
          title: r.title,
          accentColor: r.accentColor,
          isStageActive: pptPhase === 'WORKING' && pptActiveStage === r.id
        }))
      : [
          ...WORKER_ROLES.map((r) => ({
            id: r.id as WorkerId | PptWorkerId,
            stepNumber: r.stepNumber,
            title: r.title,
            accentColor: r.accentColor,
            isStageActive: officePhase === 'WORKING' && activeStage === r.id
          })),
          ...PPT_WORKER_ROLES.map((r) => ({
            id: r.id as WorkerId | PptWorkerId,
            stepNumber: r.stepNumber,
            title: r.title,
            accentColor: r.accentColor,
            isStageActive: pptPhase === 'WORKING' && pptActiveStage === r.id
          }))
        ];

  return (
    <div
      className={`fixed bottom-3.5 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100vw-2rem)] flex flex-col items-center transition-transform duration-300 ease-out ${
        collapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
      }`}
    >
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="flex items-center gap-1 px-3 py-0.5 text-[11px] font-medium text-[#5c5147] bg-[#fcfaf6]/90 border border-b-0 border-[#dcd2c4]/85 rounded-t-xl hover:text-[#2c2621] hover:bg-[#fcfaf6] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        <span>{collapsed ? 'Tampilkan Kontrol' : 'Sembunyikan Kontrol'}</span>
      </button>

      <div
        className="flex flex-wrap xl:flex-nowrap items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#fcfaf6]/92 border border-[#dcd2c4]/85 rounded-2xl shadow-[0_10px_28px_rgba(44,38,33,0.09)] max-w-[calc(100vw-2rem)]"
        role="toolbar"
        aria-label="Kontrol CSV, Studio PPT, simulasi, pencahayaan, dan kamera"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          multiple
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih 1 atau 2 file CSV dari perangkat"
        />

        {/* Group 1: CSV Input, Sample Datasets & Reset */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Unggah 1 atau 2 file CSV sekaligus"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Unggah CSV</span>
          </button>

          <div
            className="flex items-center gap-0.5 bg-[#efe7dc]/90 p-0.5 rounded-xl"
            role="group"
            aria-label="Pilih dataset sample CSV"
          >
            {datasets.map((ds) => {
              const active = ds.id === selectedSampleId;
              return (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => onSelectSample(ds.id)}
                  aria-pressed={active}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                      : 'text-[#665b51] hover:text-[#2c2621] hover:bg-[#f7f2ea]/70'
                  }`}
                >
                  {ds.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onClearCsv}
            disabled={!hasActiveCsv}
            aria-label="Reset atau kosongkan CSV"
            title="Reset CSV"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              hasActiveCsv
                ? 'bg-[#efe7dc]/90 text-[#3f3730] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8]/80 text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="hidden xl:block h-5 w-px bg-[#e3d9cb] mx-0.5" aria-hidden="true" />

        {/* Group 2: Playback, Speed & Stage Focus (01-07) */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!canPlayPause}
            aria-label={
              isPlaying && canPlayPause ? 'Jeda simulasi estafet' : 'Lanjutkan simulasi estafet'
            }
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              canPlayPause
                ? 'bg-[#efe7dc]/90 text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8]/80 text-[#a4988c] cursor-not-allowed'
            }`}
          >
            {isPlaying && canPlayPause ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{isPlaying && canPlayPause ? 'Pause' : 'Play'}</span>
          </button>

          <div
            className="flex items-center gap-0.5 bg-[#efe7dc]/90 p-0.5 rounded-xl"
            role="group"
            aria-label="Kecepatan simulasi"
          >
            {([1, 2] as SimulationSpeed[]).map((spd) => {
              const active = speedMultiplier === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeedMultiplier(spd)}
                  aria-pressed={active}
                  aria-label={`Kecepatan simulasi ${spd}x`}
                  className={`px-1.5 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                      : 'text-[#665b51] hover:text-[#2c2621]'
                  }`}
                >
                  {spd}x
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-0.5 bg-[#efe7dc]/90 p-0.5 rounded-xl"
            role="group"
            aria-label="Inspeksi pekerja Lantai 1 dan Lantai 2"
          >
            {visibleWorkerPills.map((item) => {
              const isSelected = selectedWorker === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectWorker(item.id)}
                  aria-pressed={isSelected}
                  aria-label={`${item.stepNumber}. ${item.title}${item.isStageActive ? ' (tahap aktif)' : ''}`}
                  title={`0${item.stepNumber}. ${item.title}`}
                  className={`relative px-1.5 py-1 rounded-lg text-[10.5px] font-mono-tabular font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                      : item.isStageActive
                        ? 'bg-[#e4dacb] text-[#2c2621]'
                        : 'text-[#665b51] hover:text-[#2c2621]'
                  }`}
                >
                  <span>0{item.stepNumber}</span>
                  <span
                    className={`absolute bottom-0.5 left-1 right-1 h-[2px] rounded-full transition-opacity duration-200 ${
                      item.isStageActive ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{ backgroundColor: item.accentColor }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden xl:block h-5 w-px bg-[#e3d9cb] mx-0.5" aria-hidden="true" />

        {/* Group 3: Lighting, Outputs, Floor 2 Studio PPT & Reset Camera */}
        <div className="flex items-center gap-1">
          <div
            className="flex items-center gap-0.5 bg-[#efe7dc]/90 p-0.5 rounded-xl"
            role="group"
            aria-label="Mode pencahayaan kantor"
          >
            <button
              type="button"
              onClick={() => onChangeLightingMode('daylight')}
              aria-pressed={lightingMode === 'daylight'}
              aria-label="Daylight Cozy"
              title="Daylight Cozy"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                lightingMode === 'daylight'
                  ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                  : 'text-[#665b51] hover:text-[#2c2621]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-[#c87d4b]" />
              <span>Day</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLightingMode('evening')}
              aria-pressed={lightingMode === 'evening'}
              aria-label="Evening Lamp"
              title="Evening Lamp"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                lightingMode === 'evening'
                  ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                  : 'text-[#665b51] hover:text-[#2c2621]'
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-[#695a84]" />
              <span>Night</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenOutputModal}
            disabled={!hasActiveCsv}
            aria-label="Buka panel hasil output data profiling"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              hasActiveCsv
                ? officePhase === 'COMPLETED_IDLE'
                  ? 'bg-[#e7efe9] text-[#2e5540] hover:bg-[#dbe7df] cursor-pointer'
                  : 'bg-[#efe7dc]/90 text-[#3f3730] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8]/80 text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Hasil CSV</span>
          </button>

          <button
            type="button"
            data-testid="open-ppt-brief-btn"
            onClick={onOpenBriefModal}
            aria-label="Buat brief presentasi baru untuk Studio PPT Lantai 2"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#D96B43] text-[#fcfaf6] hover:bg-[#c05832] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Brief PPT</span>
          </button>

          <button
            type="button"
            data-testid="open-ppt-preview-btn"
            onClick={onOpenDeckPreview}
            disabled={!canOpenDeck}
            aria-label="Buka Slide Deck Previewer Studio PPT"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              canOpenDeck
                ? pptPhase === 'COMPLETED_IDLE'
                  ? 'bg-[#e7f1ef] text-[#295c55] hover:bg-[#d8e8e5] cursor-pointer'
                  : 'bg-[#efe7dc]/90 text-[#3f3730] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8]/80 text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Slide</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset Camera"
            title="Reset Camera"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium bg-[#efe7dc]/90 text-[#3f3730] hover:bg-[#e5dcd0] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Kamera</span>
          </button>
        </div>
      </div>
    </div>
  );
}
