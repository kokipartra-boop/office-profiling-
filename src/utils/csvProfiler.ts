import { SampleDataset } from '../data/datasets';

export type WorkerId = 'parser' | 'quality' | 'stats' | 'summary';
export type OfficeEntityId = WorkerId | 'leader';
export type OfficeViewMode = 'main' | 'leader';

export type OfficePhase =
  | 'IDLE_ROAM'
  | 'DELEGATING'
  | 'RUSH_TO_DESK'
  | 'WORKING'
  | 'COMBINING'
  | 'COMPLETED_IDLE';

export type WorkerLiveState =
  | 'IDLE_ROAM'
  | 'RUSH_TO_DESK'
  | 'WAITING_TEAM'
  | 'ACTIVE_WORKING'
  | 'DELIVERING'
  | 'QUEUED'
  | 'DONE';

export type LeaderLiveState =
  | 'IDLE_STANDBY'
  | 'DELEGATING'
  | 'SUPERVISING'
  | 'COMBINING'
  | 'COMPLETED';

export const LEADER_ROLE = {
  id: 'leader' as const,
  title: 'Pemimpin & Pendelegasi',
  shortLabel: 'Pemimpin',
  sidebarSummary: 'Koordinator alur & delegasi tugas tim',
  accentColor: '#354B45',
  primaryDuty:
    'Memimpin ruangan kendali utama, menerima berkas CSV masuk, mendelegasikan tugas ke keempat worker formasi U, serta memantau penyatuan laporan akhir di meja tengah.'
};

export interface WorkerRoleMetadata {
  id: WorkerId;
  stepNumber: number;
  title: string;
  shortLabel: string;
  sidebarSummary: string;
  accentColor: string;
  primaryDuty: string;
  checkExamples: string[];
}

export const WORKER_ROLES: WorkerRoleMetadata[] = [
  {
    id: 'parser',
    stepNumber: 1,
    title: 'Parser Worker',
    shortLabel: 'Parser',
    sidebarSummary: 'Delimiter, encoding & struktur tabel',
    accentColor: '#C87D4B',
    primaryDuty:
      'Membaca stream CSV mentah dari folder masuk, mengenali karakter pemisah (delimiter) dan encoding teks, lalu memetakan header serta dimensi baris dan kolom.',
    checkExamples: [
      'Deteksi delimiter otomatis (, vs ; vs tab)',
      'Validasi encoding UTF-8 & karakter header bersih',
      'Hitung total baris data & konsistensi lebar kolom'
    ]
  },
  {
    id: 'quality',
    stepNumber: 2,
    title: 'Quality Inspector',
    shortLabel: 'Inspector',
    sidebarSummary: 'Missing value, tipe & duplikasi',
    accentColor: '#5B8A72',
    primaryDuty:
      'Memeriksa integritas isi setiap sel: melacak nilai kosong (missing values), menyimpulkan tipe data per kolom, mengecek format tanggal/angka, dan menandai baris duplikat.',
    checkExamples: [
      'Audit sel kosong atau null per nama kolom',
      'Cocokkan format tanggal ISO YYYY-MM-DD vs DD/MM/YYYY',
      'Identifikasi baris identik (duplicate rows)'
    ]
  },
  {
    id: 'stats',
    stepNumber: 3,
    title: 'Stats Analyst',
    shortLabel: 'Analyst',
    sidebarSummary: 'Statistik ringkas & deteksi outlier',
    accentColor: '#4F7CAC',
    primaryDuty:
      'Menghitung statistik ringkas untuk kolom numerik utama (minimum, maksimum, rata-rata, median), memetakan distribusi kategori, serta mendeteksi nilai ekstrem (outlier).',
    checkExamples: [
      'Kalkulasi Min, Max, Mean, dan Median numerik',
      'Frekuensi distribusi kategori terbesar',
      'Deteksi outlier berbasis metode IQR (Q3 + 1.5 × IQR)'
    ]
  },
  {
    id: 'summary',
    stepNumber: 4,
    title: 'Summary Builder',
    shortLabel: 'Summary',
    sidebarSummary: 'Kompilasi ringkasan profil akhir',
    accentColor: '#9C6B98',
    primaryDuty:
      'Menggabungkan temuan struktur, kualitas data, dan statistik menjadi kartu ringkasan data profiling yang siap dibaca oleh tim analis maupun pemilik bisnis.',
    checkExamples: [
      'Skor kelengkapan sel & tingkat kebersihan baris',
      'Ringkasan highlight anomali & rekomendasi tindak lanjut',
      'Kompilasi profil final siap arsip'
    ]
  }
];

export interface ColumnProfile {
  name: string;
  inferredType: 'string' | 'number' | 'date';
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  formatNotes: string;
  patternOrStat: string;
  hasAnomaly: boolean;
  anomalyTag: string | null;
}

export interface CategoryShare {
  label: string;
  count: number;
  percentage: number;
}

export interface CsvProfileResult {
  datasetId: string;
  fileName: string;
  encoding: string;
  parser: {
    delimiter: string;
    delimiterLabel: string;
    headerCount: number;
    rowCount: number;
    headers: string[];
    malformedRowCount: number;
    samplePreview: string[];
  };
  quality: {
    totalCells: number;
    missingCells: number;
    completenessPct: number;
    duplicateRows: number;
    dateFormatMismatchCount: number;
    columnProfiles: ColumnProfile[];
    flaggedIssues: string[];
  };
  stats: {
    numericColumn: string | null;
    min: number;
    max: number;
    mean: number;
    median: number;
    iqrUpperFence: number;
    outlierValues: number[];
    categoryColumn: string | null;
    categoryDistribution: CategoryShare[];
  };
  summary: {
    healthScorePct: number;
    statusLabel: string;
    highlights: string[];
    recommendedAction: string;
  };
}

export function detectDelimiter(sampleLines: string[]): string {
  const candidates = [',', ';', '\t', '|'];
  const nonEmpty = sampleLines.filter((l) => l.trim().length > 0).slice(0, 5);
  if (nonEmpty.length === 0) return ',';

  let bestDelimiter = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = nonEmpty.map((line) => line.split(delim).length - 1);
    const first = counts[0];
    if (first <= 0) continue;
    const consistent = counts.every((c) => c === first);
    const score = first * (consistent ? 10 : 1);
    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }
  return bestDelimiter;
}

function getDelimiterLabel(delimiter: string): string {
  switch (delimiter) {
    case ',':
      return 'Koma (,)';
    case ';':
      return 'Titik Koma (;)';
    case '\t':
      return 'Tab (\\t)';
    case '|':
      return 'Pipa (|)';
    default:
      return delimiter;
  }
}

function isIsoDate(val: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function isSlashDate(val: string): boolean {
  return /^\d{2}\/\d{2}\/\d{4}$/.test(val);
}

function inferColumnType(values: string[]): {
  type: 'string' | 'number' | 'date';
  formatNotes: string;
  dateMismatchCount: number;
} {
  const nonEmpty = values.map((v) => v.trim()).filter((v) => v.length > 0);
  if (nonEmpty.length === 0) {
    return { type: 'string', formatNotes: 'Semua kosong', dateMismatchCount: 0 };
  }

  const numericCount = nonEmpty.filter((v) => !Number.isNaN(Number(v))).length;
  if (numericCount === nonEmpty.length) {
    return { type: 'number', formatNotes: 'Numerik valid 100%', dateMismatchCount: 0 };
  }

  const isoCount = nonEmpty.filter(isIsoDate).length;
  const slashCount = nonEmpty.filter(isSlashDate).length;
  if (isoCount + slashCount >= Math.ceil(nonEmpty.length * 0.7)) {
    const mismatch = slashCount;
    return {
      type: 'date',
      formatNotes:
        mismatch > 0
          ? `${isoCount} ISO YYYY-MM-DD, ${mismatch} DD/MM/YYYY`
          : 'Konsisten YYYY-MM-DD',
      dateMismatchCount: mismatch
    };
  }

  return { type: 'string', formatNotes: 'Teks kategori/ID', dateMismatchCount: 0 };
}

export function computeMedian(sortedAsc: number[]): number {
  if (sortedAsc.length === 0) return 0;
  const mid = Math.floor(sortedAsc.length / 2);
  if (sortedAsc.length % 2 === 1) {
    return sortedAsc[mid];
  }
  return (sortedAsc[mid - 1] + sortedAsc[mid]) / 2;
}

export function computeQuantile(sortedAsc: number[], q: number): number {
  if (sortedAsc.length === 0) return 0;
  const pos = (sortedAsc.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sortedAsc[base + 1] !== undefined) {
    return sortedAsc[base] + rest * (sortedAsc[base + 1] - sortedAsc[base]);
  }
  return sortedAsc[base];
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function profileRawCsv(params: {
  datasetId: string;
  fileName: string;
  csvText: string;
  encoding?: string;
  preferredNumericColumn?: string;
  preferredCategoryColumn?: string;
}): CsvProfileResult {
  const rawLines = params.csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length < 2) {
    throw new Error('File CSV harus memuat minimal 1 baris header dan 1 baris data.');
  }

  const delimiter = detectDelimiter(rawLines);
  const headers = splitCsvLine(rawLines[0], delimiter);
  if (headers.length < 1 || headers.every((h) => h.length === 0)) {
    throw new Error('Header CSV tidak valid atau kosong.');
  }

  const dataLines = rawLines.slice(1);
  const rows = dataLines.map((line) => splitCsvLine(line, delimiter));
  const malformedRowCount = rows.filter((r) => r.length !== headers.length).length;

  // Quality stage
  const totalCells = rows.length * headers.length;
  let missingCells = 0;
  let dateFormatMismatchCount = 0;
  const columnProfiles: ColumnProfile[] = [];
  const flaggedIssues: string[] = [];

  for (let colIdx = 0; colIdx < headers.length; colIdx++) {
    const colName = headers[colIdx] || `kolom_${colIdx + 1}`;
    const colValues = rows.map((r) => r[colIdx] ?? '');
    const missingCount = colValues.filter((v) => v === '').length;
    const missingPct =
      rows.length > 0 ? Number(((missingCount / rows.length) * 100).toFixed(1)) : 0;
    missingCells += missingCount;

    const nonEmpty = colValues.map((v) => v.trim()).filter((v) => v.length > 0);
    const uniqueValues = new Set(nonEmpty);
    const inferred = inferColumnType(colValues);
    dateFormatMismatchCount += inferred.dateMismatchCount;

    let patternOrStat = inferred.formatNotes;
    let colOutlierCount = 0;

    if (nonEmpty.length === 0) {
      patternOrStat = 'Seluruh sel pada kolom ini kosong';
    } else if (inferred.type === 'number') {
      const nums = nonEmpty.map((v) => Number(v)).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
      if (nums.length > 0) {
        const colMin = nums[0];
        const colMax = nums[nums.length - 1];
        const colMean = Math.round(nums.reduce((acc, n) => acc + n, 0) / nums.length);
        const cq1 = computeQuantile(nums, 0.25);
        const cq3 = computeQuantile(nums, 0.75);
        const cUpper = Math.round(cq3 + 1.5 * (cq3 - cq1));
        const colOutliers = nums.length >= 4 ? nums.filter((n) => n > cUpper) : [];
        colOutlierCount = colOutliers.length;
        patternOrStat = `Min ${colMin.toLocaleString('id-ID')} · Max ${colMax.toLocaleString('id-ID')} · Rata ${colMean.toLocaleString('id-ID')}`;
        if (colOutlierCount > 0) {
          patternOrStat += ` · ${colOutlierCount} outlier`;
        }
      }
    } else if (inferred.type === 'date') {
      const sortedDates = [...nonEmpty].sort();
      const firstDate = sortedDates[0];
      const lastDate = sortedDates[sortedDates.length - 1];
      patternOrStat =
        inferred.dateMismatchCount > 0
          ? `${firstDate}..${lastDate} · ${inferred.dateMismatchCount} non-ISO`
          : `${firstDate} s/d ${lastDate} (ISO)`;
    } else {
      const freq = new Map<string, number>();
      for (const val of nonEmpty) {
        freq.set(val, (freq.get(val) ?? 0) + 1);
      }
      let topLabel = nonEmpty[0];
      let topCount = 0;
      for (const [label, count] of freq.entries()) {
        if (count > topCount) {
          topLabel = label;
          topCount = count;
        }
      }
      if (topCount > 1) {
        const topPct = Math.round((topCount / nonEmpty.length) * 100);
        patternOrStat = `Teratas: "${topLabel}" (${topCount}×, ${topPct}%)`;
      } else {
        patternOrStat = `Unik semua · Contoh: "${nonEmpty[0]}"`;
      }
    }

    const anomalyReasons: string[] = [];
    if (missingCount > 0) anomalyReasons.push('Missing Value');
    if (inferred.dateMismatchCount > 0) anomalyReasons.push('Format Tanggal');
    if (colOutlierCount > 0) anomalyReasons.push('Outlier');
    const hasAnomaly = anomalyReasons.length > 0;
    const anomalyTag = hasAnomaly ? anomalyReasons.join(' & ') : null;

    columnProfiles.push({
      name: colName,
      inferredType: inferred.type,
      missingCount,
      missingPct,
      uniqueCount: uniqueValues.size,
      formatNotes: inferred.formatNotes,
      patternOrStat,
      hasAnomaly,
      anomalyTag
    });

    if (missingCount > 0) {
      flaggedIssues.push(`Kolom "${colName}" memiliki ${missingCount} sel kosong`);
    }
    if (inferred.dateMismatchCount > 0) {
      flaggedIssues.push(
        `Kolom "${colName}" memuat ${inferred.dateMismatchCount} format tanggal non-ISO`
      );
    }
  }

  // Duplicate row detection
  const seenRows = new Set<string>();
  let duplicateRows = 0;
  for (const row of rows) {
    const key = row.join('\u0001');
    if (seenRows.has(key)) {
      duplicateRows += 1;
    } else {
      seenRows.add(key);
    }
  }

  if (duplicateRows > 0) {
    flaggedIssues.push(`Ditemukan ${duplicateRows} baris duplikat identik`);
  }

  const completenessPct =
    totalCells > 0 ? Number((((totalCells - missingCells) / totalCells) * 100).toFixed(1)) : 100;

  // Choose primary numeric column (preferred -> last numeric column -> null)
  const numericCandidates = columnProfiles.filter((c) => c.inferredType === 'number');
  const numericColumn =
    (params.preferredNumericColumn && headers.includes(params.preferredNumericColumn)
      ? params.preferredNumericColumn
      : numericCandidates[numericCandidates.length - 1]?.name) ?? null;

  const numIdx = numericColumn ? headers.indexOf(numericColumn) : -1;
  const numericValues =
    numIdx >= 0
      ? rows
          .map((r) => Number(r[numIdx]))
          .filter((n) => !Number.isNaN(n))
          .sort((a, b) => a - b)
      : [];

  const min = numericValues.length > 0 ? numericValues[0] : 0;
  const max = numericValues.length > 0 ? numericValues[numericValues.length - 1] : 0;
  const sum = numericValues.reduce((acc, v) => acc + v, 0);
  const mean = numericValues.length > 0 ? Math.round(sum / numericValues.length) : 0;
  const median = numericValues.length > 0 ? Math.round(computeMedian(numericValues)) : 0;

  const q1 = computeQuantile(numericValues, 0.25);
  const q3 = computeQuantile(numericValues, 0.75);
  const iqr = q3 - q1;
  const iqrUpperFence = Math.round(q3 + 1.5 * iqr);
  const outlierValues =
    numericValues.length >= 4 ? numericValues.filter((v) => v > iqrUpperFence) : [];

  // Choose primary categorical column (preferred -> low-cardinality string column -> first string column)
  const categoricalCandidate =
    columnProfiles.find(
      (c) =>
        c.inferredType === 'string' &&
        c.uniqueCount > 1 &&
        c.uniqueCount <= Math.max(2, Math.floor(rows.length * 0.7))
    ) ?? columnProfiles.find((c) => c.inferredType === 'string');

  const categoryColumn =
    (params.preferredCategoryColumn && headers.includes(params.preferredCategoryColumn)
      ? params.preferredCategoryColumn
      : categoricalCandidate?.name) ?? null;

  const catIdx = categoryColumn ? headers.indexOf(categoryColumn) : -1;
  const catCounts = new Map<string, number>();
  if (catIdx >= 0) {
    for (const row of rows) {
      const label = row[catIdx]?.trim() || '(Kosong)';
      catCounts.set(label, (catCounts.get(label) ?? 0) + 1);
    }
  }

  const categoryDistribution: CategoryShare[] = Array.from(catCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      percentage: rows.length > 0 ? Number(((count / rows.length) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.count - a.count);

  // Summary stage
  const penalty =
    missingCells * 1.8 +
    duplicateRows * 4.5 +
    dateFormatMismatchCount * 3.0 +
    outlierValues.length * 1.5;
  const healthScorePct = Math.max(55, Math.min(100, Math.round(100 - penalty)));
  const statusLabel =
    healthScorePct >= 90 ? 'Siap Pakai (Bersih)' : 'Perlu Pembersihan Ringan';

  const topCat = categoryDistribution[0];
  const highlights: string[] = [
    `${rows.length} baris × ${headers.length} kolom terbaca dengan pemisah ${getDelimiterLabel(delimiter)}.`,
    `Kelengkapan data ${completenessPct}% (${missingCells} sel kosong, ${duplicateRows} baris duplikat).`,
    topCat && categoryColumn
      ? `Kategori dominan (${categoryColumn}): ${topCat.label} (${topCat.percentage}% dari seluruh baris).`
      : 'Struktur kolom teks berhasil dipetakan.',
    numericColumn
      ? outlierValues.length > 0
        ? `Terdeteksi ${outlierValues.length} outlier pada ${numericColumn} (nilai tertinggi ${max.toLocaleString('id-ID')}).`
        : `Sebaran ${numericColumn} stabil tanpa outlier ekstrem.`
      : 'Tidak ada kolom numerik untuk analisis statistik.'
  ];

  const recommendedAction =
    duplicateRows > 0 || missingCells > 0
      ? 'Hapus baris duplikat, lengkapi sel kosong, dan tinjau nilai ekstrem sebelum pelaporan.'
      : 'Dataset siap diproses ke tahap visualisasi atau pelaporan.';

  return {
    datasetId: params.datasetId,
    fileName: params.fileName,
    encoding: params.encoding ?? 'UTF-8',
    parser: {
      delimiter,
      delimiterLabel: getDelimiterLabel(delimiter),
      headerCount: headers.length,
      rowCount: rows.length,
      headers,
      malformedRowCount,
      samplePreview: rawLines.slice(0, 3)
    },
    quality: {
      totalCells,
      missingCells,
      completenessPct,
      duplicateRows,
      dateFormatMismatchCount,
      columnProfiles,
      flaggedIssues
    },
    stats: {
      numericColumn,
      min,
      max,
      mean,
      median,
      iqrUpperFence,
      outlierValues,
      categoryColumn,
      categoryDistribution
    },
    summary: {
      healthScorePct,
      statusLabel,
      highlights,
      recommendedAction
    }
  };
}

export function profileCsvDataset(dataset: SampleDataset): CsvProfileResult {
  return profileRawCsv({
    datasetId: dataset.id,
    fileName: dataset.fileName,
    csvText: dataset.csvText,
    encoding: dataset.encoding,
    preferredNumericColumn: dataset.numericColumn,
    preferredCategoryColumn: dataset.categoryColumn
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function getTypeLabelId(inferredType: ColumnProfile['inferredType']): string {
  switch (inferredType) {
    case 'number':
      return 'Angka';
    case 'date':
      return 'Tanggal';
    case 'string':
      return 'Teks';
  }
}

export function buildProfilingReportCsv(profile: CsvProfileResult): string {
  const header = [
    'Nama Kolom',
    'Tipe Data Terdeteksi',
    'Missing Values',
    'Missing (%)',
    'Nilai Unik',
    'Statistik / Pola Utama',
    'Status Anomali'
  ];

  const rows = profile.quality.columnProfiles.map((col) => [
    col.name,
    getTypeLabelId(col.inferredType),
    col.missingCount,
    `${col.missingPct}%`,
    col.uniqueCount,
    col.patternOrStat,
    col.anomalyTag ?? 'Normal'
  ]);

  const lines = [
    header.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(','))
  ];

  return `\uFEFF${lines.join('\n')}\n`;
}

