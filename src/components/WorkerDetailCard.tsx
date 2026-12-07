import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  CsvProfileResult,
  WORKER_ROLES,
  WorkerId,
  WorkerLiveState
} from '../utils/csvProfiler';
import { WorkerAvatar } from './WorkerAvatar';

interface WorkerDetailCardProps {
  workerId: WorkerId;
  workerState: WorkerLiveState;
  profile: CsvProfileResult | null;
  onSelectWorker: (id: WorkerId) => void;
  onClose: () => void;
}

function getLiveStateLabel(state: WorkerLiveState): string {
  switch (state) {
    case 'IDLE_ROAM':
      return 'Sedang Santai · Menunggu File';
    case 'RUSH_TO_DESK':
      return 'Bergegas ke Meja';
    case 'WAITING_TEAM':
      return 'Siap di Meja · Menunggu Rekan';
    case 'ACTIVE_WORKING':
      return 'Memproses Tahap Profiling';
    case 'DELIVERING':
      return 'Mengantar Berkas ke Meja Tengah';
    case 'QUEUED':
      return 'Menunggu Giliran Estafet';
    case 'DONE':
      return 'Selesai';
  }
}

export function WorkerDetailCard({
  workerId,
  workerState,
  profile,
  onSelectWorker,
  onClose
}: WorkerDetailCardProps) {
  const idx = WORKER_ROLES.findIndex((r) => r.id === workerId);
  const role = WORKER_ROLES[idx] ?? WORKER_ROLES[0];
  const statusText = getLiveStateLabel(workerState);

  const prevWorker = WORKER_ROLES[(idx - 1 + WORKER_ROLES.length) % WORKER_ROLES.length];
  const nextWorker = WORKER_ROLES[(idx + 1) % WORKER_ROLES.length];

  return (
    <aside
      aria-label={`Detail tugas ${role.title}`}
      className="fixed top-4 right-4 z-20 w-[370px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-140px)] overflow-y-auto bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_14px_38px_rgba(44,38,33,0.1)] p-5 text-[#2c2621]"
    >
      {/* Header row: avatar + quiet metadata + close */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <WorkerAvatar
            workerId={workerId}
            workerState={workerState}
            accentColor={role.accentColor}
            size="lg"
          />
          <div className="min-w-0">
            <div className="text-xs text-[#6d6157] font-medium truncate">
              Tahap 0{role.stepNumber}
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span style={{ color: role.accentColor }}>{statusText}</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold tracking-tight text-[#2c2621] truncate">
              {role.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail pekerja"
          className="p-2 -mr-1 -mt-1 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#f1eae0] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Duty */}
      <p className="mt-3 text-sm text-[#4c433b] leading-relaxed">{role.primaryDuty}</p>

      {/* Example Checks */}
      <div className="mt-4 pt-4 border-t border-[#e8dfd2]">
        <h3 className="text-xs font-semibold text-[#63584f]">Contoh Pemeriksaan Tahap Ini</h3>
        <ul className="mt-2 space-y-1.5 text-xs text-[#4a4139]">
          {role.checkExamples.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: role.accentColor }}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Live Interim Profiling Output */}
      <div className="mt-4 pt-4 border-t border-[#e8dfd2]">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#63584f]">Hasil Profiling CSV</h3>
          <span className="font-mono-tabular text-[11px] text-[#7a6e63] truncate max-w-[175px]">
            {profile ? profile.fileName : 'Belum ada file'}
          </span>
        </div>

        {!profile ? (
          <div className="mt-2.5 p-3 rounded-xl bg-[#f4eee5] text-xs text-[#5d5248] leading-relaxed">
            Belum ada pekerjaan aktif. Unggah file <span className="font-mono-tabular">.csv</span>{' '}
            atau pilih salah satu dataset contoh di bilah kontrol bawah untuk memicu pekerja.
          </div>
        ) : (
          <>
            {workerId === 'parser' && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">Delimiter & Encoding</div>
                    <div className="mt-0.5 font-mono-tabular font-medium text-[#2c2621]">
                      {profile.parser.delimiterLabel} · {profile.encoding}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">Dimensi Tabel</div>
                    <div className="mt-0.5 font-mono-tabular font-medium text-[#2c2621]">
                      {profile.parser.rowCount} baris × {profile.parser.headerCount} kolom
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                  <div className="text-[#72655a]">Header Terdeteksi</div>
                  <div className="mt-1 font-mono-tabular text-[11px] text-[#3d352e] leading-relaxed">
                    {profile.parser.headers.join(', ')}
                  </div>
                </div>
              </div>
            )}

            {workerId === 'quality' && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">Kelengkapan</div>
                    <div className="mt-0.5 font-mono-tabular font-semibold text-[#2c2621]">
                      {profile.quality.completenessPct}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">Sel Kosong</div>
                    <div className="mt-0.5 font-mono-tabular font-semibold text-[#2c2621]">
                      {profile.quality.missingCells}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">Duplikat</div>
                    <div className="mt-0.5 font-mono-tabular font-semibold text-[#2c2621]">
                      {profile.quality.duplicateRows} baris
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#f4eee5] space-y-1">
                  <div className="text-[#72655a]">Temuan Kualitas</div>
                  {profile.quality.flaggedIssues.length > 0 ? (
                    profile.quality.flaggedIssues.map((issue) => (
                      <div key={issue} className="text-[#3a322b]">
                        · {issue}
                      </div>
                    ))
                  ) : (
                    <div className="text-[#3a322b]">Tidak ditemukan anomali kualitas.</div>
                  )}
                </div>
              </div>
            )}

            {workerId === 'stats' && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                {profile.stats.numericColumn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                      <div className="text-[#72655a]">
                        Min / Max ({profile.stats.numericColumn})
                      </div>
                      <div className="mt-0.5 font-mono-tabular font-medium text-[#2c2621]">
                        {profile.stats.min.toLocaleString('id-ID')} –{' '}
                        {profile.stats.max.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                      <div className="text-[#72655a]">Mean / Median</div>
                      <div className="mt-0.5 font-mono-tabular font-medium text-[#2c2621]">
                        {profile.stats.mean.toLocaleString('id-ID')} /{' '}
                        {profile.stats.median.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-[#f4eee5] text-[#5e5248]">
                    Tidak ada kolom numerik pada file CSV ini.
                  </div>
                )}

                {profile.stats.categoryColumn && (
                  <div className="p-2.5 rounded-xl bg-[#f4eee5]">
                    <div className="text-[#72655a]">
                      Distribusi {profile.stats.categoryColumn}
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {profile.stats.categoryDistribution.slice(0, 4).map((cat) => (
                        <div
                          key={cat.label}
                          className="flex items-center justify-between font-mono-tabular"
                        >
                          <span className="font-sans text-[#3a322b] truncate max-w-[170px]">
                            {cat.label}
                          </span>
                          <span className="text-[#5e5248]">
                            {cat.count} ({cat.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                    {profile.stats.numericColumn && (
                      <div className="mt-2 pt-2 border-t border-[#e4dbcf] text-[#5e5248]">
                        Outlier IQR (&gt;{profile.stats.iqrUpperFence.toLocaleString('id-ID')}):{' '}
                        <span className="font-mono-tabular font-medium text-[#2c2621]">
                          {profile.stats.outlierValues.length > 0
                            ? profile.stats.outlierValues
                                .map((v) => v.toLocaleString('id-ID'))
                                .join(', ')
                            : 'Tidak ada'}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {workerId === 'summary' && (
              <div className="mt-2.5 space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-[#f4eee5] flex items-center justify-between">
                  <div>
                    <div className="text-[#72655a]">Status Profil Dataset</div>
                    <div className="mt-0.5 font-semibold text-[#2c2621]">
                      {profile.summary.statusLabel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#72655a]">Skor Kesehatan</div>
                    <div
                      className="font-mono-tabular text-base font-bold"
                      style={{ color: role.accentColor }}
                    >
                      {profile.summary.healthScorePct}%
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#f4eee5] space-y-1">
                  {profile.summary.highlights.map((h) => (
                    <div key={h} className="text-[#3a322b] leading-snug">
                      · {h}
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-[#5c5147] leading-relaxed">
                  Saran: {profile.summary.recommendedAction}
                </div>
              </div>
            )}

            {/* Compact Column Anomaly List: Missing Value, Duplikasi & Outlier */}
            <div className="mt-3 pt-3 border-t border-[#e8dfd2]" data-testid="anomaly-column-summary">
              <h4 className="text-xs font-semibold text-[#63584f]">
                Anomali Kolom (Missing, Duplikasi &amp; Outlier)
              </h4>
              <div className="mt-2 p-2.5 rounded-xl bg-[#f4eee5] space-y-2 text-xs">
                <div>
                  <div className="text-[11px] text-[#72655a]">Kolom Missing Value</div>
                  {profile.quality.columnProfiles.some((c) => c.missingCount > 0) ? (
                    <div className="mt-1 space-y-0.5">
                      {profile.quality.columnProfiles
                        .filter((c) => c.missingCount > 0)
                        .map((col) => (
                          <div
                            key={col.name}
                            className="flex items-center justify-between text-[#2c2621]"
                          >
                            <span className="font-mono-tabular truncate max-w-[190px]">
                              {col.name}
                            </span>
                            <span className="font-mono-tabular font-medium text-[#b5473c]">
                              {col.missingCount} kosong
                            </span>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="mt-0.5 text-[#3a322b]">Tidak ada sel kosong di kolom mana pun.</div>
                  )}
                </div>

                <div className="pt-1.5 border-t border-[#e4dbcf] flex items-center justify-between">
                  <span className="text-[11px] text-[#72655a]">Baris Duplikat</span>
                  <span className="font-mono-tabular font-medium text-[#2c2621]">
                    {profile.quality.duplicateRows > 0
                      ? `${profile.quality.duplicateRows} baris duplikat`
                      : 'Tidak ada duplikasi'}
                  </span>
                </div>

                {profile.quality.dateFormatMismatchCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#72655a]">Format Tanggal</span>
                    <span className="font-mono-tabular font-medium text-[#2c2621]">
                      {profile.quality.dateFormatMismatchCount} non-ISO
                    </span>
                  </div>
                )}

                <div className="pt-1.5 border-t border-[#e4dbcf]">
                  <div className="text-[11px] text-[#72655a]">
                    Outlier Numerik
                    {profile.stats.numericColumn ? ` (${profile.stats.numericColumn})` : ''}
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-[#2c2621]">
                    {profile.stats.numericColumn && profile.stats.outlierValues.length > 0
                      ? profile.stats.outlierValues
                          .map((v) => v.toLocaleString('id-ID'))
                          .join(', ')
                      : 'Tidak ada outlier terdeteksi'}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Prev / Next Worker navigation */}
      <div className="mt-4 pt-3 border-t border-[#e8dfd2] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectWorker(prevWorker.id)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#544a41] hover:bg-[#f1eae0] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>{prevWorker.shortLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectWorker(nextWorker.id)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#544a41] hover:bg-[#f1eae0] transition-colors cursor-pointer"
        >
          <span>{nextWorker.shortLabel}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}

