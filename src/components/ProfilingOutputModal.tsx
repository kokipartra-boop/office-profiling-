import { useEffect } from 'react';
import { CheckCircle2, Clock3, Download, X } from 'lucide-react';
import {
  buildProfilingReportCsv,
  CsvProfileResult,
  getTypeLabelId,
  OfficePhase,
  WORKER_ROLES,
  WorkerId
} from '../utils/csvProfiler';

interface ProfilingOutputModalProps {
  open: boolean;
  officePhase: OfficePhase;
  activeStage: WorkerId;
  profile: CsvProfileResult | null;
  onClose: () => void;
}

export function ProfilingOutputModal({
  open,
  officePhase,
  activeStage,
  profile,
  onClose
}: ProfilingOutputModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !profile) return null;

  const isCompleted = officePhase === 'COMPLETED_IDLE';
  const activeRole = WORKER_ROLES.find((r) => r.id === activeStage) ?? WORKER_ROLES[0];

  const handleDownloadCsv = () => {
    const csvContent = buildProfilingReportCsv(profile);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanBase = profile.fileName.replace(/\.csv$/i, '') || 'dataset';
    link.href = url;
    link.download = `profil_${cleanBase}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2c2621]/45 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profiling-output-title"
        data-testid="profiling-output-modal"
        className="w-full max-w-5xl max-h-[86vh] flex flex-col bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_24px_60px_rgba(44,38,33,0.22)] text-[#2c2621] overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-[#e8dfd2] bg-[#f8f3eb]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d6157]">
              <span className="font-mono-tabular font-medium text-[#2c2621]">
                {profile.fileName}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {profile.parser.delimiterLabel} · {profile.encoding}
              </span>
              <span aria-hidden="true">·</span>
              {isCompleted ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#3f6b54]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Selesai · Skor Kesehatan {profile.summary.healthScorePct}%</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-[#c87d4b]">
                  <Clock3 className="w-3.5 h-3.5" />
                  <span>
                    {officePhase === 'DELEGATING'
                      ? 'Pemimpin Mendelegasikan Tugas...'
                      : officePhase === 'COMBINING'
                        ? 'Menyatukan 4 Berkas di Meja Tengah...'
                        : `Sedang Berjalan (Tahap ${activeRole.stepNumber}/4: ${activeRole.title})`}
                  </span>
                </span>
              )}
            </div>
            <h2
              id="profiling-output-title"
              className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-[#2c2621]"
            >
              Hasil Output Data Profiling
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {isCompleted && (
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Profil (.csv)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal hasil output profiling"
              className="p-2 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#ece4d7] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isCompleted ? (
          <div className="p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#f3eadc] flex items-center justify-center text-[#c87d4b]">
              <Clock3 className="w-5 h-5" />
            </div>
            <div className="max-w-md">
              <h3 className="text-base font-semibold text-[#2c2621]">
                Estafet Profiling Sedang Berjalan
              </h3>
              <p className="mt-1.5 text-sm text-[#63584f] leading-relaxed">
                {officePhase === 'DELEGATING'
                  ? 'Pemimpin sedang memberi sinyal delegasi dari ruangannya sebelum keempat worker bergerak menuju meja kerja masing-masing.'
                  : officePhase === 'RUSH_TO_DESK'
                    ? 'Keempat pekerja sedang bergegas menuju meja kerja masing-masing sebelum memulai pemrosesan CSV.'
                    : officePhase === 'COMBINING'
                      ? 'Keempat berkas hasil kerja sedang digabungkan di meja tengah menjadi laporan profil akhir.'
                      : `Saat ini ${activeRole.title} (Tahap ${activeRole.stepNumber} dari 4) sedang memproses dataset. Tabel profil lengkap akan tampil otomatis setelah penggabungan selesai.`}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-xl mt-2">
              {WORKER_ROLES.map((role) => {
                const isDone =
                  officePhase === 'COMBINING' ||
                  (officePhase === 'WORKING' && role.stepNumber < activeRole.stepNumber);
                const isCurrent = officePhase === 'WORKING' && role.id === activeStage;
                return (
                  <div
                    key={role.id}
                    className={`p-2.5 rounded-xl border text-left text-xs ${
                      isCurrent
                        ? 'bg-[#f6efe3] border-[#cbb89e] text-[#2c2621]'
                        : isDone
                          ? 'bg-[#eef5f0] border-[#cfe0d4] text-[#3f6b54]'
                          : 'bg-[#f7f2ea] border-[#e6ddd0] text-[#7a6e63]'
                    }`}
                  >
                    <div className="font-mono-tabular text-[11px]">Tahap 0{role.stepNumber}</div>
                    <div className="mt-0.5 font-semibold truncate">{role.shortLabel}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 gap-4 overflow-hidden">
            {/* Top Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
              <div className="p-3 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                <div className="text-[11px] text-[#72655a]">Total Baris</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2c2621]">
                  {profile.parser.rowCount.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                <div className="text-[11px] text-[#72655a]">Total Kolom</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2c2621]">
                  {profile.parser.headerCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                <div className="text-[11px] text-[#72655a]">Baris Duplikat</div>
                <div
                  className={`mt-0.5 font-mono-tabular text-base font-bold ${
                    profile.quality.duplicateRows > 0 ? 'text-[#a6463a]' : 'text-[#3f6b54]'
                  }`}
                >
                  {profile.quality.duplicateRows} baris
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                <div className="text-[11px] text-[#72655a]">Kelengkapan Data</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2c2621]">
                  {profile.quality.completenessPct}%
                </div>
              </div>
            </div>

            {/* Scrollable Per-Column Profiling Table */}
            <div className="flex-1 min-h-0 overflow-auto rounded-xl border border-[#e2d9cb] bg-[#fcfaf6]">
              <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[#f4eee5] border-b border-[#dfd5c6] text-[#5e5248]">
                  <tr>
                    <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Nama Kolom</th>
                    <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">
                      Tipe Data Terdeteksi
                    </th>
                    <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">
                      Missing Values
                    </th>
                    <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Nilai Unik</th>
                    <th className="py-2.5 px-3.5 font-semibold">Statistik / Pola Utama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee6da]">
                  {profile.quality.columnProfiles.map((col) => {
                    const hasMissing = col.missingCount > 0;
                    const hasOtherAnomaly = col.hasAnomaly && !hasMissing;
                    return (
                      <tr
                        key={col.name}
                        className="hover:bg-[#f9f5ee] transition-colors align-middle"
                      >
                        <td className="py-2.5 px-3.5 font-mono-tabular font-medium text-[#2c2621] whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span>{col.name}</span>
                            {col.anomalyTag && (
                              <span
                                className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-sans font-medium ${
                                  hasMissing
                                    ? 'bg-[#fdf0ed] text-[#a6463a]'
                                    : 'bg-[#fbf3e4] text-[#9a6523]'
                                }`}
                              >
                                {col.anomalyTag}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="inline-block rounded-md px-2 py-0.5 bg-[#f1eae0] text-[#4c4239] font-medium">
                            {getTypeLabelId(col.inferredType)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 font-mono-tabular whitespace-nowrap">
                          {hasMissing ? (
                            <span className="inline-block rounded-md px-2 py-0.5 bg-[#fdf0ed] text-[#a6463a] font-semibold">
                              {col.missingCount} ({col.missingPct}%)
                            </span>
                          ) : (
                            <span className="inline-block rounded-md px-2 py-0.5 bg-[#eef5f0] text-[#3f6b54] font-medium">
                              0 (0%)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono-tabular text-[#2c2621] whitespace-nowrap">
                          {col.uniqueCount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3.5 text-[#433a32] leading-relaxed">
                          <span
                            className={
                              hasOtherAnomaly ? 'text-[#7e531e] font-medium' : undefined
                            }
                          >
                            {col.patternOrStat}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Recommendation */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#63584f] shrink-0">
              <span>Rekomendasi: {profile.summary.recommendedAction}</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl bg-[#f1eae0] text-[#2c2621] font-medium hover:bg-[#e5dcd0] transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
