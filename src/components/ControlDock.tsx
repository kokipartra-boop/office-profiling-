import { ChangeEvent, useRef } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Table2,
  Trash2,
  Upload
} from 'lucide-react';
import { SampleDataset } from '../data/datasets';
import { LightingMode, SimulationSpeed } from '../scene/OfficeSceneManager';
import { OfficePhase, OfficeViewMode, WORKER_ROLES, WorkerId } from '../utils/csvProfiler';

interface ControlDockProps {
  activeView: OfficeViewMode;
  onSwitchView: (view: OfficeViewMode) => void;
  officePhase: OfficePhase;
  hasActiveCsv: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  lightingMode: LightingMode;
  onChangeLightingMode: (mode: LightingMode) => void;
  speedMultiplier: SimulationSpeed;
  onChangeSpeedMultiplier: (speed: SimulationSpeed) => void;
  activeStage: WorkerId;
  selectedWorker: WorkerId | null;
  onSelectWorker: (workerId: WorkerId) => void;
  datasets: SampleDataset[];
  selectedSampleId: SampleDataset['id'] | null;
  onSelectSample: (id: SampleDataset['id']) => void;
  onUploadCsvFile: (file: File) => void;
  onClearCsv: () => void;
  onOpenOutputModal: () => void;
  onResetCamera: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function ControlDock({
  activeView,
  onSwitchView,
  officePhase,
  hasActiveCsv,
  isPlaying,
  onTogglePlay,
  lightingMode,
  onChangeLightingMode,
  speedMultiplier,
  onChangeSpeedMultiplier,
  activeStage,
  selectedWorker,
  onSelectWorker,
  datasets,
  selectedSampleId,
  onSelectSample,
  onUploadCsvFile,
  onClearCsv,
  onOpenOutputModal,
  onResetCamera,
  collapsed,
  onToggleCollapsed
}: ControlDockProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadCsvFile(file);
    }
    e.target.value = '';
  };

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-max max-w-[96vw] flex flex-col items-center transition-transform duration-300 ease-out ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#4a4139] bg-[#fcfaf6] border border-b-0 border-[#dcd2c4] rounded-t-xl hover:text-[#2c2621] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Kontrol' : 'Sembunyikan Kontrol'}</span>
      </button>

      <div
        className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_10px_30px_rgba(44,38,33,0.1)] max-w-[96vw]"
        role="toolbar"
        aria-label="Kontrol input CSV, simulasi, pencahayaan, dan kamera"
      >
        {/* Upload CSV + Sample CSVs + Reset CSV */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Pilih file CSV dari perangkat"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Unggah CSV</span>
        </button>

        <div
          className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl"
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
                className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                    : 'text-[#665b51] hover:text-[#2c2621]'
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
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            hasActiveCsv
              ? 'bg-[#f1eae0] text-[#3f3730] hover:bg-[#e7ded1] cursor-pointer'
              : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Reset CSV</span>
        </button>

        <div className="hidden lg:block h-5 w-px bg-[#e4dbcf]" aria-hidden="true" />

        {/* Play / Pause during delegation, active relay, or combine + Speed 1x / 2x */}
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={
            officePhase !== 'DELEGATING' &&
            officePhase !== 'WORKING' &&
            officePhase !== 'COMBINING'
          }
          aria-label={
            isPlaying &&
            (officePhase === 'DELEGATING' ||
              officePhase === 'WORKING' ||
              officePhase === 'COMBINING')
              ? 'Jeda simulasi estafet'
              : 'Lanjutkan simulasi estafet'
          }
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            officePhase === 'DELEGATING' ||
            officePhase === 'WORKING' ||
            officePhase === 'COMBINING'
              ? 'bg-[#f1eae0] text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
              : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
          }`}
        >
          {isPlaying &&
          (officePhase === 'DELEGATING' ||
            officePhase === 'WORKING' ||
            officePhase === 'COMBINING') ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          <span>
            {isPlaying &&
            (officePhase === 'DELEGATING' ||
              officePhase === 'WORKING' ||
              officePhase === 'COMBINING')
              ? 'Pause'
              : 'Play'}
          </span>
        </button>

        <div
          className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl"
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
                className={`px-2 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* 4 Worker Inspection Buttons */}
        <div
          className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl"
          role="group"
          aria-label="Inspeksi pekerja profiling"
        >
          {WORKER_ROLES.map((role) => {
            const isStageActive = officePhase === 'WORKING' && activeStage === role.id;
            const isSelected = selectedWorker === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => onSelectWorker(role.id)}
                aria-pressed={isSelected}
                aria-label={`${role.stepNumber}. ${role.title}${isStageActive ? ' (tahap aktif)' : ''}`}
                className={`relative px-2 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                    : isStageActive
                      ? 'bg-[#e6ddd0] text-[#2c2621]'
                      : 'text-[#665b51] hover:text-[#2c2621]'
                }`}
              >
                <span className="tabular-nums mr-1 text-[#7b6f63]">{role.stepNumber}.</span>
                <span>{role.shortLabel}</span>
                <span
                  className={`absolute bottom-0.5 left-1.5 right-1.5 h-[2px] rounded-full transition-opacity duration-200 ${
                    isStageActive ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ backgroundColor: role.accentColor }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="hidden lg:block h-5 w-px bg-[#e4dbcf]" aria-hidden="true" />

        {/* Lighting Preset Toggle */}
        <div
          className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl"
          role="group"
          aria-label="Mode pencahayaan kantor"
        >
          <button
            type="button"
            onClick={() => onChangeLightingMode('daylight')}
            aria-pressed={lightingMode === 'daylight'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lightingMode === 'daylight'
                ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                : 'text-[#665b51] hover:text-[#2c2621]'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-[#c87d4b]" />
            <span>Daylight Cozy</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLightingMode('evening')}
            aria-pressed={lightingMode === 'evening'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lightingMode === 'evening'
                ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                : 'text-[#665b51] hover:text-[#2c2621]'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-[#695a84]" />
            <span>Evening Lamp</span>
          </button>
        </div>

        {/* Hasil Output Tabel */}
        <button
          type="button"
          onClick={onOpenOutputModal}
          disabled={!hasActiveCsv}
          aria-label="Buka panel hasil output data profiling"
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            hasActiveCsv
              ? officePhase === 'COMPLETED_IDLE'
                ? 'bg-[#e7efe9] text-[#2e5540] hover:bg-[#dbe7df] cursor-pointer'
                : 'bg-[#f1eae0] text-[#3f3730] hover:bg-[#e7ded1] cursor-pointer'
              : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
          }`}
        >
          <Table2 className="w-3.5 h-3.5" />
          <span>Hasil Output</span>
        </button>

        {/* Switch Main Office / Ruangan Pemimpin */}
        <button
          type="button"
          onClick={() => onSwitchView(activeView === 'leader' ? 'main' : 'leader')}
          aria-pressed={activeView === 'leader'}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'leader'
              ? 'bg-[#354B45] text-[#fcfaf6] hover:bg-[#2a3c37]'
              : 'bg-[#eaf0ed] text-[#2f453f] hover:bg-[#dde7e2]'
          }`}
        >
          <span>{activeView === 'leader' ? 'Kantor Utama' : 'Ruangan Pemimpin'}</span>
        </button>

        {/* Reset Camera */}
        <button
          type="button"
          onClick={onResetCamera}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#f1eae0] text-[#3f3730] hover:bg-[#e7ded1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Camera</span>
        </button>
      </div>
    </div>
  );
}

