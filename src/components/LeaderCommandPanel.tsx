import { ChangeEvent, useRef } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Moon,
  Pause,
  Play,
  Presentation,
  Send,
  Sparkles,
  Sun,
  Table2,
  Trash2,
  Upload
} from 'lucide-react';
import { SampleDataset } from '../data/datasets';
import { LightingMode, SimulationSpeed } from '../scene/OfficeSceneManager';
import {
  buildProfilingWorkbookBytes,
  CsvProfileResult,
  LEADER_ROLE,
  LeaderLiveState,
  OfficePhase,
  PptPhase,
  PptWorkerId,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import { GeneratedPptDeck } from '../utils/pptGenerator';
import { getLeaderStatusVisual, LeaderAvatar } from './WorkerAvatar';

interface LeaderCommandPanelProps {
  officePhase: OfficePhase;
  leaderState: LeaderLiveState;
  activeStage: WorkerId;
  workerStates: Record<WorkerId, WorkerLiveState>;
  deliveredWorkers: Record<WorkerId, boolean>;
  profile: CsvProfileResult | null;
  datasets: SampleDataset[];
  selectedSampleId: SampleDataset['id'] | null;
  canAppendSecondFile: boolean;
  isPlaying: boolean;
  speedMultiplier: SimulationSpeed;
  lightingMode: LightingMode;
  onUploadCsvFiles: (files: File[], mode?: 'replace' | 'append') => void;
  onSelectSample: (id: SampleDataset['id']) => void;
  onDelegateTask: () => void;
  onClearCsv: () => void;
  onTogglePlay: () => void;
  onChangeSpeedMultiplier: (speed: SimulationSpeed) => void;
  onChangeLightingMode: (mode: LightingMode) => void;
  onJumpToWorker: (workerId: WorkerId | PptWorkerId) => void;
  onOpenOutputModal: () => void;
  onReturnToMainOffice: () => void;
  pptPhase: PptPhase;
  pptDeck: GeneratedPptDeck | null;
  onDelegateProfileToPpt: () => void;
  onOpenBriefModal: () => void;
  onOpenDeckPreview: () => void;
}

export function LeaderCommandPanel({
  officePhase,
  leaderState,
  activeStage,
  workerStates,
  deliveredWorkers,
  profile,
  datasets,
  selectedSampleId,
  canAppendSecondFile,
  isPlaying,
  speedMultiplier,
  lightingMode,
  onUploadCsvFiles,
  onSelectSample,
  onDelegateTask,
  onClearCsv,
  onTogglePlay,
  onChangeSpeedMultiplier,
  onChangeLightingMode,
  onJumpToWorker,
  onOpenOutputModal,
  onReturnToMainOffice,
  pptPhase,
  pptDeck,
  onDelegateProfileToPpt,
  onOpenBriefModal,
  onOpenDeckPreview
}: LeaderCommandPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const appendInputRef = useRef<HTMLInputElement | null>(null);
  const statusVisual = getLeaderStatusVisual(leaderState);
  const canPlayPause =
    officePhase === 'DELEGATING' || officePhase === 'WORKING' || officePhase === 'COMBINING';
  const isCompleted = officePhase === 'COMPLETED_IDLE';

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>, mode: 'replace' | 'append') => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      onUploadCsvFiles(files, mode);
    }
    e.target.value = '';
  };

  const handleDownloadWorkbook = () => {
    if (!profile) return;
    const bytes = buildProfilingWorkbookBytes(profile);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanBase =
      profile.files
        .map((f) => f.tableName)
        .join('_')
        .replace(/[^a-zA-Z0-9_-]/g, '_') || 'dataset';
    link.href = url;
    link.download = `Data_Profiling_${cleanBase}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const deliveredCount = Object.values(deliveredWorkers).filter(Boolean).length;

  return (
    <aside
      aria-label="Kontrol Penuh Kantor di Ruangan Pemimpin"
      data-testid="leader-command-panel"
      className="cozy-scroll fixed top-4 right-4 z-20 w-[405px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-120px)] overflow-y-auto bg-[#fcfaf6]/92 border border-[#dcd2c4]/85 rounded-2xl shadow-[0_14px_38px_rgba(44,38,33,0.12)] p-3.5 sm:p-4 text-[#2c2621]"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <LeaderAvatar leaderState={leaderState} size="md" />
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#5e6662]">
              Ruangan Pemimpin · Kontrol Penuh
            </div>
            <h2 className="mt-0.5 text-[15px] font-bold tracking-tight text-[#2c2621] leading-snug">
              {LEADER_ROLE.title}
            </h2>
            <span
              className="mt-0.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium"
              style={{ backgroundColor: statusVisual.badgeBg, color: statusVisual.badgeText }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: statusVisual.dotColor }}
                aria-hidden="true"
              />
              <span>{statusVisual.label}</span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnToMainOffice}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#f1eae0] text-[#2c2621] hover:bg-[#e5dcd0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Semua Lantai</span>
        </button>
      </div>

      {/* 1. Manajemen Data & Delegasi */}
      <section className="mt-3 pt-2.5 border-t border-[#e8dfd2]" aria-label="Manajemen Data dan Delegasi">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#5e5248]">Manajemen Data &amp; Delegasi</h3>
          <span className="font-mono-tabular text-[11px] text-[#7a6e63] truncate max-w-[175px]">
            {profile ? profile.fileName : 'Belum ada file'}
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          multiple
          onChange={(e) => handleFileChange(e, 'replace')}
          className="hidden"
          aria-label="Unggah 1 atau 2 file CSV dari Ruangan Pemimpin"
        />
        <input
          ref={appendInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => handleFileChange(e, 'append')}
          className="hidden"
          aria-label="Tambah file CSV kedua untuk validasi silang"
        />

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Unggah CSV</span>
          </button>

          {canAppendSecondFile && (
            <button
              type="button"
              onClick={() => appendInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#eaf1ed] text-[#2e5540] border border-[#cde0d4] hover:bg-[#dce9e2] transition-colors cursor-pointer"
            >
              <span>+ File ke-2</span>
            </button>
          )}

          {datasets.map((ds) => {
            const active = ds.id === selectedSampleId;
            return (
              <button
                key={ds.id}
                type="button"
                onClick={() => onSelectSample(ds.id)}
                aria-pressed={active}
                className={`px-2 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#efe6d9] border-[#cbbba2] text-[#2c2621]'
                    : 'bg-[#f6f1e9] border-[#e5dcd0] text-[#5e5248] hover:text-[#2c2621]'
                }`}
              >
                {ds.label}
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onDelegateTask}
            disabled={!profile}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              profile
                ? 'bg-[#354B45] text-[#fcfaf6] hover:bg-[#2a3c37] cursor-pointer'
                : 'bg-[#f1ece4] text-[#9b9085] cursor-not-allowed'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{officePhase === 'IDLE_ROAM' ? 'Delegasikan Tugas' : 'Delegasikan Ulang'}</span>
          </button>

          <button
            type="button"
            onClick={onClearCsv}
            disabled={!profile}
            aria-label="Reset pekerjaan dari Ruangan Pemimpin"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              profile
                ? 'bg-[#f1eae0] text-[#3f3730] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* 2. Kontrol Simulasi & Lingkungan */}
      <section className="mt-3 pt-2.5 border-t border-[#e8dfd2]" aria-label="Kontrol Simulasi dan Lingkungan">
        <h3 className="text-xs font-semibold text-[#5e5248]">Kontrol Simulasi &amp; Lingkungan</h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!canPlayPause}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              canPlayPause
                ? 'bg-[#f1eae0] text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
                : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
            }`}
          >
            {isPlaying && canPlayPause ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{isPlaying && canPlayPause ? 'Pause' : 'Play'}</span>
          </button>

          <div className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl" role="group" aria-label="Kecepatan alur dari ruangan pemimpin">
            {([1, 2] as SimulationSpeed[]).map((spd) => {
              const active = speedMultiplier === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeedMultiplier(spd)}
                  aria-pressed={active}
                  className={`px-2 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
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

          <div className="flex items-center gap-0.5 bg-[#f1eae0] p-1 rounded-xl" role="group" aria-label="Pencahayaan kantor dari ruangan pemimpin">
            <button
              type="button"
              onClick={() => onChangeLightingMode('daylight')}
              aria-pressed={lightingMode === 'daylight'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                lightingMode === 'daylight'
                  ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                  : 'text-[#665b51] hover:text-[#2c2621]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-[#c87d4b]" />
              <span>Daylight</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLightingMode('evening')}
              aria-pressed={lightingMode === 'evening'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                lightingMode === 'evening'
                  ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                  : 'text-[#665b51] hover:text-[#2c2621]'
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-[#695a84]" />
              <span>Evening</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Progres Penyerahan Berkas, Combine & Lompat Cepat */}
      <section className="mt-3 pt-2.5 border-t border-[#e8dfd2]" aria-label="Progres Penyerahan Berkas dan Navigasi Worker">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#5e5248]">
            Progres Meja Tengah &amp; Lompat Cepat
          </h3>
          <span className="font-mono-tabular text-[11px] text-[#6d6157]">
            {isCompleted ? '4/4 Tergabung' : `${deliveredCount}/4 Berkas`}
          </span>
        </div>

        <div className="mt-1.5 space-y-1">
          {WORKER_ROLES.map((role) => {
            const wState = workerStates[role.id];
            const delivered = deliveredWorkers[role.id];
            const isWorking = officePhase === 'WORKING' && activeStage === role.id;

            let stepLabel = 'Siap';
            let stepBg = '#F3EDE4';
            let stepText = '#6B5F54';
            if (officePhase === 'DELEGATING') {
              stepLabel = 'Menerima Delegasi';
              stepBg = '#FBF1E3';
              stepText = '#9E5F1B';
            } else if (officePhase === 'RUSH_TO_DESK') {
              stepLabel = wState === 'WAITING_TEAM' ? 'Siap di Meja' : 'Menuju Meja';
              stepBg = '#FBF1E3';
              stepText = '#9E5F1B';
            } else if (isCompleted) {
              stepLabel = 'Tergabung';
              stepBg = '#EAF3ED';
              stepText = '#37634C';
            } else if (officePhase === 'COMBINING') {
              stepLabel = 'Menggabungkan...';
              stepBg = '#FBF1E3';
              stepText = '#9E5F1B';
            } else if (delivered) {
              stepLabel = 'Di Meja Tengah';
              stepBg = '#EAF3ED';
              stepText = '#37634C';
            } else if (isWorking && wState === 'DELIVERING') {
              stepLabel = 'Mengantar ke Tengah';
              stepBg = '#FBF1E3';
              stepText = '#9E5F1B';
            } else if (isWorking) {
              stepLabel = 'Sedang Kerja';
              stepBg = '#F7EFE4';
              stepText = role.accentColor;
            } else if (officePhase === 'WORKING') {
              stepLabel = 'Menunggu Giliran';
              stepBg = '#EEF2F5';
              stepText = '#556470';
            }

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => onJumpToWorker(role.id)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#f5efe6] hover:bg-[#ede4d7] border border-[#e6ddd0] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: role.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-[#2c2621] truncate">
                    0{role.stepNumber}. {role.title}
                  </span>
                </div>
                <span
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap shrink-0"
                  style={{ backgroundColor: stepBg, color: stepText }}
                >
                  {stepLabel}
                </span>
              </button>
            );
          })}

          {/* Combine Row */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#f8f3eb] border border-[#e4dbcf]">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  isCompleted ? 'text-[#4E8568]' : officePhase === 'COMBINING' ? 'text-[#D98A3C]' : 'text-[#9B8E82]'
                }`}
              />
              <span className="text-xs font-semibold text-[#2c2621]">
                Combine di Meja Tengah
              </span>
            </div>
            <span className="text-[10px] font-medium text-[#5e5248]">
              {isCompleted
                ? 'Laporan Final Siap'
                : officePhase === 'COMBINING'
                  ? 'Menyatukan 4 Berkas...'
                  : 'Menunggu 4 Berkas'}
            </span>
          </div>
        </div>
      </section>

      {/* 4. Aksi Hasil Output & Unduh */}
      <div className="mt-3 pt-2.5 border-t border-[#e8dfd2] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenOutputModal}
          disabled={!profile}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            profile
              ? 'bg-[#f1eae0] text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
              : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
          }`}
        >
          <Table2 className="w-3.5 h-3.5" />
          <span>Lihat Tabel Hasil</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadWorkbook}
          disabled={!isCompleted || !profile}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            isCompleted && profile
              ? 'bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] cursor-pointer'
              : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Unduh (.xlsx)</span>
        </button>
      </div>

      {/* 5. Delegasi ke Creative PPT Studio (Lantai 2) */}
      <section
        className="mt-3 pt-2.5 border-t border-[#e8dfd2]"
        aria-label="Delegasi ke Creative PPT Studio Lantai 2"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#5e5248]">
            Creative PPT Studio · Lantai 2
          </h3>
          <span className="font-mono-tabular text-[10.5px] text-[#6d6157]">
            {pptPhase === 'COMPLETED_IDLE'
              ? 'Deck Siap'
              : pptPhase === 'IDLE_ROAM'
                ? 'Standby'
                : 'Sedang Menyusun...'}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onDelegateProfileToPpt}
            disabled={!profile}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              profile
                ? 'bg-[#D96B43] text-[#fcfaf6] hover:bg-[#c05832] cursor-pointer'
                : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Delegasikan Hasil ke Studio PPT</span>
          </button>

          <button
            type="button"
            onClick={onOpenBriefModal}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[#f1eae0] text-[#2c2621] hover:bg-[#e5dcd0] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
            <span>Brief PPT Baru</span>
          </button>

          <button
            type="button"
            onClick={onOpenDeckPreview}
            disabled={!pptDeck}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              pptDeck
                ? 'bg-[#e7efe9] text-[#2e5540] hover:bg-[#dbe7df] cursor-pointer'
                : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Preview Slide</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
