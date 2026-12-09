import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Download,
  FileSpreadsheet,
  Link2,
  Plus,
  Presentation,
  X
} from 'lucide-react';
import {
  AnomalyFlagCategory,
  buildProfilingReportCsv,
  buildProfilingWorkbookBytes,
  CsvProfileResult,
  OfficePhase,
  ReportSheetKey,
  WORKER_ROLES,
  WorkerId
} from '../utils/csvProfiler';

interface ProfilingOutputModalProps {
  open: boolean;
  officePhase: OfficePhase;
  activeStage: WorkerId;
  profile: CsvProfileResult | null;
  canAppendSecondFile?: boolean;
  onUploadCsvFiles?: (files: File[], mode?: 'replace' | 'append') => void;
  onDelegateToPpt?: () => void;
  onClose: () => void;
}

const TABS: Array<{ key: ReportSheetKey; label: string; sheetName: string }> = [
  { key: 'Profiling_Summary', label: 'Ringkasan', sheetName: 'Profiling_Summary' },
  { key: 'Profiling_All_Columns', label: 'Semua Kolom (21)', sheetName: 'Profiling_All_Columns' },
  {
    key: 'Categorical_Distributions',
    label: 'Distribusi Kategorikal',
    sheetName: 'Categorical_Distributions'
  },
  { key: 'Anomalies_Audit', label: 'Audit Anomali', sheetName: 'Anomalies_Audit' }
];

function formatNumCell(val: number | null): string {
  if (val === null || val === undefined) return '—';
  return val.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

export function ProfilingOutputModal({
  open,
  officePhase,
  activeStage,
  profile,
  canAppendSecondFile = false,
  onUploadCsvFiles,
  onDelegateToPpt,
  onClose
}: ProfilingOutputModalProps) {
  const [activeTab, setActiveTab] = useState<ReportSheetKey>('Profiling_Summary');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Issue Found' | 'Clean'>('ALL');
  const [anomalyFilter, setAnomalyFilter] = useState<'ALL' | AnomalyFlagCategory>('ALL');
  const [catColumnFilter, setCatColumnFilter] = useState<string>('ALL');
  const appendInputRef = useRef<HTMLInputElement | null>(null);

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

  useEffect(() => {
    setStatusFilter('ALL');
    setAnomalyFilter('ALL');
    setCatColumnFilter('ALL');
  }, [profile?.datasetId, profile?.fileName]);

  const categoricalColumnOptions = useMemo(() => {
    if (!profile) return [];
    const seen = new Set<string>();
    for (const row of profile.categoricalDistributions) {
      seen.add(`${row.Source_File}::${row.Column_Name}`);
    }
    return Array.from(seen);
  }, [profile]);

  const filteredAllColumns = useMemo(() => {
    if (!profile) return [];
    if (statusFilter === 'ALL') return profile.allColumns;
    return profile.allColumns.filter((c) => c.Profile_Status === statusFilter);
  }, [profile, statusFilter]);

  const filteredCategoricals = useMemo(() => {
    if (!profile) return [];
    if (catColumnFilter === 'ALL') return profile.categoricalDistributions;
    return profile.categoricalDistributions.filter(
      (r) => `${r.Source_File}::${r.Column_Name}` === catColumnFilter
    );
  }, [profile, catColumnFilter]);

  const filteredAnomalies = useMemo(() => {
    if (!profile) return [];
    if (anomalyFilter === 'ALL') return profile.anomaliesAudit;
    return profile.anomaliesAudit.filter((a) => a.flag_category === anomalyFilter);
  }, [profile, anomalyFilter]);

  if (!open || !profile) return null;

  const isCompleted = officePhase === 'COMPLETED_IDLE';
  const activeRole = WORKER_ROLES.find((r) => r.id === activeStage) ?? WORKER_ROLES[0];

  const handleDownloadCsv = () => {
    const targetSheet: ReportSheetKey =
      activeTab === 'Profiling_Summary' ? 'Profiling_All_Columns' : activeTab;
    const csvContent = buildProfilingReportCsv(profile, targetSheet);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanBase =
      profile.files
        .map((f) => f.tableName)
        .join('_')
        .replace(/[^a-zA-Z0-9_-]/g, '_') || 'dataset';
    link.href = url;
    link.download = `${targetSheet}_${cleanBase}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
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

  const handleAppendFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0 && onUploadCsvFiles) {
      onUploadCsvFiles(files, 'append');
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2c2621]/45 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profiling-output-title"
        data-testid="profiling-output-modal"
        className="w-full max-w-6xl max-h-[89vh] flex flex-col bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_24px_60px_rgba(44,38,33,0.22)] text-[#2c2621] overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 border-b border-[#e8dfd2] bg-[#f8f3eb]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d6157]">
              <span className="font-mono-tabular font-medium text-[#2c2621] truncate max-w-[320px]">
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

          <div className="flex flex-wrap items-center gap-2">
            {canAppendSecondFile && onUploadCsvFiles && (
              <>
                <input
                  ref={appendInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleAppendFileChange}
                  className="hidden"
                  aria-label="Tambah file CSV kedua dari modal hasil"
                />
                <button
                  type="button"
                  onClick={() => appendInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-[#eaf1ed] text-[#2e5540] border border-[#cde0d4] hover:bg-[#dce9e2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah File Master</span>
                </button>
              </>
            )}

            {isCompleted && (
              <>
                {onDelegateToPpt && (
                  <button
                    type="button"
                    data-testid="delegate-to-ppt-btn"
                    onClick={onDelegateToPpt}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#D96B43] text-[#fcfaf6] hover:bg-[#c05832] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Presentation className="w-3.5 h-3.5" />
                    <span>Delegasikan ke Studio PPT</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#efe7dc] text-[#2c2621] border border-[#dcd0bf] hover:bg-[#e5dbc9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Profil (.csv)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download Excel (.xlsx)</span>
                </button>
              </>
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
                      ? 'Keempat berkas hasil kerja sedang digabungkan di meja tengah menjadi laporan 4-sheet final.'
                      : `Saat ini ${activeRole.title} (Tahap ${activeRole.stepNumber} dari 4) sedang memproses dataset. Laporan lengkap akan tampil otomatis setelah penggabungan selesai.`}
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
          <div className="flex-1 min-h-0 flex flex-col p-4 sm:p-5 gap-3 overflow-hidden">
            {/* 4-Sheet Tab Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div
                className="flex flex-wrap items-center gap-1 bg-[#efe8dd] p-1 rounded-xl"
                role="tablist"
                aria-label="Tab hasil laporan data profiling"
              >
                {TABS.map((tab) => {
                  const active = activeTab === tab.key;
                  const countBadge =
                    tab.key === 'Profiling_All_Columns'
                      ? profile.allColumns.length
                      : tab.key === 'Categorical_Distributions'
                        ? profile.categoricalDistributions.length
                        : tab.key === 'Anomalies_Audit'
                          ? profile.anomaliesAudit.length
                          : null;

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                          : 'text-[#62564c] hover:text-[#2c2621]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {countBadge !== null && (
                        <span
                          className={`px-1.5 py-0.2 rounded-md font-mono-tabular text-[10px] ${
                            tab.key === 'Anomalies_Audit' && countBadge > 0
                              ? 'bg-[#fdf0ed] text-[#a6463a]'
                              : 'bg-[#ece4d8] text-[#5c5046]'
                          }`}
                        >
                          {countBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono-tabular text-[11px] text-[#7a6e63]">
                Sheet: {TABS.find((t) => t.key === activeTab)?.sheetName}
              </span>
            </div>

            {/* TAB 1: Profiling_Summary */}
            {activeTab === 'Profiling_Summary' && (
              <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 shrink-0">
                  <div className="p-2.5 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                    <div className="text-[11px] text-[#72655a]">Baris per File</div>
                    <div className="mt-0.5 space-y-0.5">
                      {profile.files.map((f) => (
                        <div
                          key={f.fileName}
                          className="flex items-center justify-between gap-1 text-[11px] font-mono-tabular text-[#2c2621]"
                        >
                          <span className="truncate max-w-[95px]" title={f.fileName}>
                            {f.tableName}
                          </span>
                          <span className="font-bold">{f.rowCount}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                    <div className="text-[11px] text-[#72655a]">Kolom Terprofil</div>
                    <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2c2621]">
                      {profile.reportSummary.totalColumnsProfiled} kolom
                    </div>
                    <div className="text-[10px] text-[#6e6156]">
                      {profile.reportSummary.totalFiles} file CSV
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                    <div className="text-[11px] text-[#72655a]">Rata-rata Completeness</div>
                    <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#2c2621]">
                      {profile.reportSummary.avgCompletenessPct}%
                    </div>
                    <div className="text-[10px] text-[#6e6156]">
                      {profile.quality.missingCells} sel kosong
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#f4eee5] border border-[#e7dfd2]">
                    <div className="text-[11px] text-[#72655a]">Kolom Bermasalah</div>
                    <div
                      className={`mt-0.5 font-mono-tabular text-base font-bold ${
                        profile.reportSummary.issueColumnsCount > 0
                          ? 'text-[#9a6523]'
                          : 'text-[#3f6b54]'
                      }`}
                    >
                      {profile.reportSummary.issueColumnsCount} /{' '}
                      {profile.reportSummary.totalColumnsProfiled}
                    </div>
                    <div className="text-[10px] text-[#6e6156]">
                      {profile.reportSummary.cleanColumnsCount} Clean
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#fdf2ef] border border-[#f0d5ce]">
                    <div className="text-[11px] text-[#8d3d33]">Hard Anomaly Rows</div>
                    <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#a6463a]">
                      {profile.reportSummary.hardAnomalyRowCount} baris
                    </div>
                    <div className="text-[10px] text-[#9c554c]">
                      {profile.reportSummary.hardAnomalyCount} temuan error
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#fcf5e8] border border-[#eddab6]">
                    <div className="text-[11px] text-[#84571c]">Soft Variance Rows</div>
                    <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#9a6523]">
                      {profile.reportSummary.softVarianceRowCount} baris
                    </div>
                    <div className="text-[10px] text-[#8f6935]">
                      {profile.reportSummary.softVarianceCount} variasi format
                    </div>
                  </div>
                </div>

                {/* Cross-Table Validation Banner (if 2 files) */}
                {profile.crossTable.enabled && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#eef4f1] border border-[#cde0d4] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                    <div className="flex items-center gap-2 text-[#2b4c3b]">
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        <strong>Validasi Silang Relasional:</strong>{' '}
                        <span className="font-mono-tabular">{profile.crossTable.transactionFile}</span>{' '}
                        ↔{' '}
                        <span className="font-mono-tabular">{profile.crossTable.masterFile}</span>{' '}
                        (kunci <span className="font-mono-tabular">{profile.crossTable.joinKey}</span>)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-[11px] text-[#2c2621]">
                      <span>
                        Kunci tidak terdaftar:{' '}
                        <strong
                          className={
                            profile.crossTable.unmatchedKeyCount > 0
                              ? 'text-[#a6463a]'
                              : 'text-[#3f6b54]'
                          }
                        >
                          {profile.crossTable.unmatchedKeyCount}
                        </strong>
                      </span>
                      <span>
                        Selisih harga:{' '}
                        <strong
                          className={
                            profile.crossTable.priceMismatchCount > 0
                              ? 'text-[#9a6523]'
                              : 'text-[#3f6b54]'
                          }
                        >
                          {profile.crossTable.priceMismatchCount}
                        </strong>
                      </span>
                      <span>
                        Selisih total:{' '}
                        <strong
                          className={
                            profile.crossTable.totalMismatchCount > 0
                              ? 'text-[#a6463a]'
                              : 'text-[#3f6b54]'
                          }
                        >
                          {profile.crossTable.totalMismatchCount}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Summary Table of All Columns */}
                <div className="cozy-scroll flex-1 min-h-0 overflow-auto rounded-xl border border-[#e2d9cb] bg-[#fcfaf6]">
                  <table className="w-full min-w-[760px] text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#f4eee5] border-b border-[#dfd5c6] text-[#5e5248]">
                      <tr>
                        {profile.isMultiFile && (
                          <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Source_File</th>
                        )}
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Column_Name</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Data_Type</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Completeness_%</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Distinct</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Profile_Status</th>
                        <th className="py-2.5 px-3 font-semibold">Findings_Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee6da]">
                      {profile.allColumns.map((col) => {
                        const isIssue = col.Profile_Status === 'Issue Found';
                        return (
                          <tr
                            key={`${col.Source_File}::${col.Column_Name}`}
                            className="hover:bg-[#f9f5ee] transition-colors align-middle"
                          >
                            {profile.isMultiFile && (
                              <td className="py-2 px-3 font-mono-tabular text-[11px] text-[#6d6157] whitespace-nowrap">
                                {col.Source_File}
                              </td>
                            )}
                            <td className="py-2 px-3 font-mono-tabular font-semibold text-[#2c2621] whitespace-nowrap">
                              {col.Column_Name}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="inline-block rounded-md px-2 py-0.5 bg-[#f1eae0] text-[#4c4239] font-medium">
                                {col.Data_Type}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono-tabular whitespace-nowrap">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 font-medium ${
                                  col.Missing_Rows > 0
                                    ? 'bg-[#fdf0ed] text-[#a6463a]'
                                    : 'bg-[#eef5f0] text-[#3f6b54]'
                                }`}
                              >
                                {col['Completeness_%']}%
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono-tabular whitespace-nowrap">
                              {col.Distinct_Values}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  isIssue
                                    ? 'bg-[#fbf3e4] text-[#9a6523]'
                                    : 'bg-[#eef5f0] text-[#3f6b54]'
                                }`}
                              >
                                {col.Profile_Status}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-[#433a32] leading-snug">
                              {col.Findings_Notes}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: Profiling_All_Columns (Full 21 Columns) */}
            {activeTab === 'Profiling_All_Columns' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#6d6157]">Filter status:</span>
                    {(['ALL', 'Issue Found', 'Clean'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                          statusFilter === st
                            ? 'bg-[#2c2621] text-[#fcfaf6]'
                            : 'bg-[#f1eae0] text-[#5e5248] hover:bg-[#e5dcd0]'
                        }`}
                      >
                        {st === 'ALL' ? `Semua (${profile.allColumns.length})` : st}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-[#7a6e63]">
                    Geser tabel ke kanan untuk melihat seluruh 21 kolom statistik
                  </span>
                </div>

                <div className="cozy-scroll flex-1 min-h-0 overflow-auto rounded-xl border border-[#e2d9cb] bg-[#fcfaf6]">
                  <table className="w-full min-w-[1680px] text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#f4eee5] border-b border-[#dfd5c6] text-[#5e5248]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Source_File</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Table_Name</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Column_Name</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Data_Type</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Total_Rows</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Non_Missing_Rows</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Missing_Rows</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Completeness_%</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Distinct_Values</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Uniqueness_%</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Min_Value</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Max_Value</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Mean</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Median</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Std_Dev</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Zero_Count</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Negative_Count</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Top_Value</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap text-right">Top_Value_Freq</th>
                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Profile_Status</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[280px]">Findings_Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee6da]">
                      {filteredAllColumns.map((col) => {
                        const isIssue = col.Profile_Status === 'Issue Found';
                        return (
                          <tr
                            key={`${col.Source_File}::${col.Column_Name}`}
                            className="hover:bg-[#f9f5ee] transition-colors align-middle"
                          >
                            <td className="py-2 px-3 font-mono-tabular text-[11px] text-[#6d6157] whitespace-nowrap">
                              {col.Source_File}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-[11px] text-[#6d6157] whitespace-nowrap">
                              {col.Table_Name}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular font-semibold text-[#2c2621] whitespace-nowrap">
                              {col.Column_Name}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span className="inline-block rounded-md px-2 py-0.5 bg-[#f1eae0] text-[#4c4239] font-medium">
                                {col.Data_Type}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Total_Rows}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Non_Missing_Rows}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Missing_Rows > 0 ? (
                                <span className="inline-block rounded-md px-1.5 py-0.5 bg-[#fdf0ed] text-[#a6463a] font-semibold">
                                  {col.Missing_Rows}
                                </span>
                              ) : (
                                '0'
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col['Completeness_%']}%
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Distinct_Values}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col['Uniqueness_%']}%
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Min_Value)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Max_Value)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Mean)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Median)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Std_Dev)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {formatNumCell(col.Zero_Count)}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Negative_Count !== null && col.Negative_Count > 0 ? (
                                <span className="inline-block rounded-md px-1.5 py-0.5 bg-[#fdf0ed] text-[#a6463a] font-semibold">
                                  {col.Negative_Count}
                                </span>
                              ) : (
                                formatNumCell(col.Negative_Count)
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular whitespace-nowrap max-w-[190px] truncate">
                              {col.Top_Value ?? '—'}
                            </td>
                            <td className="py-2 px-3 font-mono-tabular text-right whitespace-nowrap">
                              {col.Top_Value_Freq ?? '—'}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  isIssue
                                    ? 'bg-[#fbf3e4] text-[#9a6523]'
                                    : 'bg-[#eef5f0] text-[#3f6b54]'
                                }`}
                              >
                                {col.Profile_Status}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-[#433a32] leading-snug">
                              {col.Findings_Notes}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: Categorical_Distributions */}
            {activeTab === 'Categorical_Distributions' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#6d6157]">Kolom:</span>
                    <button
                      type="button"
                      onClick={() => setCatColumnFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                        catColumnFilter === 'ALL'
                          ? 'bg-[#2c2621] text-[#fcfaf6]'
                          : 'bg-[#f1eae0] text-[#5e5248] hover:bg-[#e5dcd0]'
                      }`}
                    >
                      Semua
                    </button>
                    {categoricalColumnOptions.map((opt) => {
                      const [src, col] = opt.split('::');
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setCatColumnFilter(opt)}
                          className={`px-2.5 py-1 rounded-lg font-mono-tabular text-[11px] font-medium transition-colors cursor-pointer ${
                            catColumnFilter === opt
                              ? 'bg-[#2c2621] text-[#fcfaf6]'
                              : 'bg-[#f1eae0] text-[#5e5248] hover:bg-[#e5dcd0]'
                          }`}
                        >
                          {profile.isMultiFile ? `${src.replace(/\.csv$/i, '')}.${col}` : col}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cozy-scroll flex-1 min-h-0 overflow-auto rounded-xl border border-[#e2d9cb] bg-[#fcfaf6]">
                  <table className="w-full min-w-[700px] text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#f4eee5] border-b border-[#dfd5c6] text-[#5e5248]">
                      <tr>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Source_File</th>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Column_Name</th>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Raw_Value</th>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap">Normalized_Value</th>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap text-right">Frequency</th>
                        <th className="py-2.5 px-3.5 font-semibold whitespace-nowrap text-right">Percentage_%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee6da]">
                      {filteredCategoricals.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-[#6d6157]">
                            Tidak ada kolom kategorikal yang memenuhi distribusi frekuensi.
                          </td>
                        </tr>
                      ) : (
                        filteredCategoricals.map((row, idx) => {
                          const hasVariance = row.Raw_Value !== row.Normalized_Value;
                          return (
                            <tr
                              key={`${row.Source_File}::${row.Column_Name}::${row.Raw_Value}::${idx}`}
                              className="hover:bg-[#f9f5ee] transition-colors align-middle"
                            >
                              <td className="py-2 px-3.5 font-mono-tabular text-[11px] text-[#6d6157] whitespace-nowrap">
                                {row.Source_File}
                              </td>
                              <td className="py-2 px-3.5 font-mono-tabular font-semibold text-[#2c2621] whitespace-nowrap">
                                {row.Column_Name}
                              </td>
                              <td className="py-2 px-3.5 font-mono-tabular whitespace-nowrap">
                                <span
                                  className={
                                    hasVariance
                                      ? 'inline-block rounded-md px-1.5 py-0.5 bg-[#fbf3e4] text-[#9a6523] font-medium'
                                      : 'text-[#2c2621]'
                                  }
                                >
                                  {hasVariance ? `"${row.Raw_Value}"` : row.Raw_Value}
                                </span>
                              </td>
                              <td className="py-2 px-3.5 font-mono-tabular text-[#3f6b54] font-medium whitespace-nowrap">
                                {row.Normalized_Value}
                              </td>
                              <td className="py-2 px-3.5 font-mono-tabular text-right whitespace-nowrap">
                                {row.Frequency}
                              </td>
                              <td className="py-2 px-3.5 font-mono-tabular text-right whitespace-nowrap">
                                {row['Percentage_%']}%
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: Anomalies_Audit */}
            {activeTab === 'Anomalies_Audit' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#6d6157]">Kategori:</span>
                    {(
                      [
                        'ALL',
                        'Hard Anomaly / Data Error',
                        'Soft Variance / Formatting'
                      ] as const
                    ).map((cat) => {
                      const count =
                        cat === 'ALL'
                          ? profile.anomaliesAudit.length
                          : cat === 'Hard Anomaly / Data Error'
                            ? profile.reportSummary.hardAnomalyCount
                            : profile.reportSummary.softVarianceCount;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setAnomalyFilter(cat)}
                          className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                            anomalyFilter === cat
                              ? 'bg-[#2c2621] text-[#fcfaf6]'
                              : 'bg-[#f1eae0] text-[#5e5248] hover:bg-[#e5dcd0]'
                          }`}
                        >
                          {cat === 'ALL' ? `Semua (${count})` : `${cat} (${count})`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cozy-scroll flex-1 min-h-0 overflow-auto rounded-xl border border-[#e2d9cb] bg-[#fcfaf6]">
                  <table className="w-full min-w-[820px] text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-[#f4eee5] border-b border-[#dfd5c6] text-[#5e5248]">
                      <tr>
                        {profile.isMultiFile && (
                          <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">Source_File</th>
                        )}
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">csv_row_num</th>
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">record_id</th>
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">column_name</th>
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">raw_value</th>
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">master_reference</th>
                        <th className="py-2.5 px-2.5 font-semibold whitespace-nowrap">flag_category</th>
                        <th className="py-2.5 px-2.5 font-semibold min-w-[220px]">findings</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee6da]">
                      {filteredAnomalies.length === 0 ? (
                        <tr>
                          <td
                            colSpan={profile.isMultiFile ? 8 : 7}
                            className="py-6 text-center text-[#3f6b54] font-medium"
                          >
                            Tidak ada anomali baris pada kategori ini.
                          </td>
                        </tr>
                      ) : (
                        filteredAnomalies.map((row, idx) => {
                          const isHard = row.flag_category === 'Hard Anomaly / Data Error';
                          return (
                            <tr
                              key={`${row.source_file}::${row.csv_row_num}::${row.column_name}::${idx}`}
                              className="hover:bg-[#f9f5ee] transition-colors align-middle"
                            >
                              {profile.isMultiFile && (
                                <td className="py-2 px-2.5 font-mono-tabular text-[11px] text-[#6d6157] whitespace-nowrap">
                                  {row.source_file}
                                </td>
                              )}
                              <td className="py-2 px-2.5 font-mono-tabular font-semibold text-[#2c2621] whitespace-nowrap">
                                #{row.csv_row_num}
                              </td>
                              <td className="py-2 px-2.5 font-mono-tabular text-[#4c4239] whitespace-nowrap">
                                {row.record_id}
                              </td>
                              <td className="py-2 px-2.5 font-mono-tabular font-medium text-[#2c2621] whitespace-nowrap">
                                {row.column_name}
                              </td>
                              <td
                                className="py-2 px-2.5 font-mono-tabular text-[#2c2621] whitespace-nowrap max-w-[125px] truncate"
                                title={row.raw_value}
                              >
                                {row.raw_value}
                              </td>
                              <td
                                className="py-2 px-2.5 font-mono-tabular text-[#5e5248] whitespace-nowrap max-w-[145px] truncate"
                                title={row.master_reference}
                              >
                                {row.master_reference}
                              </td>
                              <td className="py-2 px-2.5 whitespace-nowrap">
                                <span
                                  className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                    isHard
                                      ? 'bg-[#fdf0ed] text-[#a6463a]'
                                      : 'bg-[#fbf3e4] text-[#9a6523]'
                                  }`}
                                >
                                  {row.flag_category}
                                </span>
                              </td>
                              <td className="py-2 px-2.5 text-[#433a32] leading-snug">
                                {row.findings}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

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
