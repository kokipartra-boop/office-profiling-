import * as XLSX from 'xlsx';
import { SampleDataset } from '../data/datasets';

export type WorkerId = 'parser' | 'quality' | 'stats' | 'summary';
export type PptWorkerId = 'architect' | 'designer' | 'crafter';
export type OfficeEntityId = WorkerId | PptWorkerId | 'leader';
export type OfficeViewMode = 'overview' | 'floor1' | 'leader' | 'floor2';

export type OfficePhase =
  | 'IDLE_ROAM'
  | 'DELEGATING'
  | 'RUSH_TO_DESK'
  | 'WORKING'
  | 'COMBINING'
  | 'COMPLETED_IDLE';

export type PptPhase =
  | 'IDLE_ROAM'
  | 'RECEIVING_TRANSFER'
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
    'Memimpin ruangan kendali utama, menerima 1 atau 2 berkas CSV masuk, mendelegasikan tugas ke keempat worker formasi U, serta memantau penyatuan laporan akhir 4-sheet di meja tengah.'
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
    sidebarSummary: 'Struktur, tipe data & validitas tanggal',
    accentColor: '#C87D4B',
    primaryDuty:
      'Membaca 1–2 file CSV mentah, menghitung total baris & struktur kolom, mendeteksi tipe data (Text / String vs Numeric), serta mengaudit format tanggal/waktu tercampur dan tanggal kalender tidak valid.',
    checkExamples: [
      'Hitung total baris, header & klasifikasi Text / String vs Numeric',
      'Deteksi variasi format tanggal/waktu tercampur (ISO vs slash/titik)',
      'Validasi kalender nyata (mis. 2026-11-31 ditandai tidak valid)'
    ]
  },
  {
    id: 'quality',
    stepNumber: 2,
    title: 'Quality Inspector',
    shortLabel: 'Inspector',
    sidebarSummary: 'Completeness, duplikat & relasi master',
    accentColor: '#5B8A72',
    primaryDuty:
      'Menghitung Non_Missing_Rows, Missing_Rows, Completeness_%, Distinct_Values, Uniqueness_%, mendeteksi baris duplikat beserta nomor baris CSV, memvalidasi referensi kunci master (menu_id), dan melacak variasi spasi/penulisan.',
    checkExamples: [
      'Audit Completeness_% & Uniqueness_% per kolom',
      'Lacak baris duplikat identik beserta nomor baris CSV asalnya',
      'Validasi silang kunci referensi (menu_id) & variasi spasi/kapital'
    ]
  },
  {
    id: 'stats',
    stepNumber: 3,
    title: 'Stats Analyst',
    shortLabel: 'Analyst',
    sidebarSummary: 'Min, Max, Mean, Median, Std_Dev & harga',
    accentColor: '#4F7CAC',
    primaryDuty:
      'Menghitung Min_Value, Max_Value, Mean, Median, Std_Dev, Zero_Count, Negative_Count, Top_Value & Top_Value_Freq, outlier IQR, serta selisih unit_price terhadap standard_price master.',
    checkExamples: [
      'Kalkulasi Min, Max, Mean, Median, Std_Dev, Zero & Negative Count',
      'Identifikasi Top_Value, frekuensi teratas & distribusi kategorikal',
      'Bandingkan selisih harga transaksi vs standard_price master'
    ]
  },
  {
    id: 'summary',
    stepNumber: 4,
    title: 'Summary Builder',
    shortLabel: 'Summary',
    sidebarSummary: 'Status profil, temuan & klasifikasi audit',
    accentColor: '#9C6B98',
    primaryDuty:
      'Menggabungkan seluruh hasil audit menjadi Profile_Status (Clean / Issue Found), Findings_Notes dalam Bahasa Indonesia, serta mengklasifikasikan temuan baris menjadi Hard Anomaly / Data Error vs Soft Variance / Formatting.',
    checkExamples: [
      'Tetapkan Profile_Status & Findings_Notes lengkap per kolom',
      'Klasifikasikan Hard Anomaly / Data Error vs Soft Variance / Formatting',
      'Susun 4 tab & workbook Excel multi-sheet siap ekspor'
    ]
  }
];

export interface CsvInputFile {
  fileName: string;
  tableName?: string;
  csvText: string;
  encoding?: string;
}

export interface ColumnProfile {
  sourceFile: string;
  tableName: string;
  name: string;
  inferredType: 'string' | 'number' | 'date';
  dataTypeLabel: 'Text / String' | 'Numeric';
  totalRows: number;
  nonMissingRows: number;
  missingCount: number;
  missingPct: number;
  completenessPct: number;
  uniqueCount: number;
  uniquenessPct: number;
  minValue: number | null;
  maxValue: number | null;
  meanValue: number | null;
  medianValue: number | null;
  stdDevValue: number | null;
  zeroCount: number | null;
  negativeCount: number | null;
  topValue: string | null;
  topValueFreq: number | null;
  profileStatus: 'Clean' | 'Issue Found';
  findingsNotes: string;
  formatNotes: string;
  patternOrStat: string;
  hasAnomaly: boolean;
  anomalyTag: string | null;
}

export interface AllColumnsRow {
  Source_File: string;
  Table_Name: string;
  Column_Name: string;
  Data_Type: 'Text / String' | 'Numeric';
  Total_Rows: number;
  Non_Missing_Rows: number;
  Missing_Rows: number;
  'Completeness_%': number;
  Distinct_Values: number;
  'Uniqueness_%': number;
  Min_Value: number | null;
  Max_Value: number | null;
  Mean: number | null;
  Median: number | null;
  Std_Dev: number | null;
  Zero_Count: number | null;
  Negative_Count: number | null;
  Top_Value: string | null;
  Top_Value_Freq: number | null;
  Profile_Status: 'Clean' | 'Issue Found';
  Findings_Notes: string;
}

export interface CategoricalDistributionRow {
  Source_File: string;
  Column_Name: string;
  Raw_Value: string;
  Normalized_Value: string;
  Frequency: number;
  'Percentage_%': number;
}

export type AnomalyFlagCategory =
  | 'Hard Anomaly / Data Error'
  | 'Soft Variance / Formatting';

export interface AnomalyAuditRow {
  source_file: string;
  csv_row_num: number;
  record_id: string;
  column_name: string;
  raw_value: string;
  master_reference: string;
  flag_category: AnomalyFlagCategory;
  findings: string;
}

export interface FileProfileSummary {
  fileName: string;
  tableName: string;
  role: 'transaction' | 'master' | 'single';
  delimiter: string;
  delimiterLabel: string;
  encoding: string;
  rowCount: number;
  columnCount: number;
  malformedRowCount: number;
  missingCells: number;
  completenessPct: number;
  duplicateRows: number;
  duplicateCsvRows: number[];
  headers: string[];
}

export interface CrossTableAuditSummary {
  enabled: boolean;
  transactionFile: string;
  masterFile: string;
  joinKey: string | null;
  unmatchedKeyCount: number;
  unmatchedKeySamples: string[];
  priceMismatchCount: number;
  totalMismatchCount: number;
  softPriceVarianceCount: number;
  hardPriceErrorCount: number;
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
  isMultiFile: boolean;
  files: FileProfileSummary[];
  crossTable: CrossTableAuditSummary;
  reportSummary: {
    totalFiles: number;
    totalRows: number;
    totalColumnsProfiled: number;
    avgCompletenessPct: number;
    issueColumnsCount: number;
    cleanColumnsCount: number;
    hardAnomalyCount: number;
    hardAnomalyRowCount: number;
    softVarianceCount: number;
    softVarianceRowCount: number;
  };
  allColumns: AllColumnsRow[];
  categoricalDistributions: CategoricalDistributionRow[];
  anomaliesAudit: AnomalyAuditRow[];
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
    invalidCalendarDateCount: number;
    unmatchedReferenceCount: number;
    columnProfiles: ColumnProfile[];
    flaggedIssues: string[];
  };
  stats: {
    numericColumn: string | null;
    min: number;
    max: number;
    mean: number;
    median: number;
    stdDev: number;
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
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

function isMissingCell(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return true;
  const lower = trimmed.toLowerCase();
  return lower === 'null' || lower === 'nan' || lower === 'n/a' || lower === 'none';
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1] ?? 31;
}

interface ParsedDateTimeResult {
  kind: 'date' | 'datetime' | 'time';
  pattern: string;
  valid: boolean;
  reason?: string;
  normalizedIso?: string;
}

function inspectDateTimeValue(raw: string, allowDotTime: boolean): ParsedDateTimeResult | null {
  const val = raw.trim();
  if (!val) return null;

  // 1. YYYY-MM-DD (optional HH:MM or HH:MM:SS)
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(val);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const hasTime = m[4] !== undefined;
    const pattern = hasTime
      ? m[6] !== undefined
        ? 'YYYY-MM-DD HH:MM:SS'
        : 'YYYY-MM-DD HH:MM'
      : 'YYYY-MM-DD';

    if (month < 1 || month > 12) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Bulan (${month}) di luar rentang 01–12`
      };
    }
    const maxDay = getDaysInMonth(year, month);
    if (day < 1 || day > maxDay) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Tanggal kalender tidak valid (bulan ${String(month).padStart(2, '0')} tahun ${year} hanya memiliki ${maxDay} hari)`
      };
    }
    if (hasTime) {
      const hour = Number(m[4]);
      const min = Number(m[5]);
      const sec = m[6] ? Number(m[6]) : 0;
      if (hour > 23 || min > 59 || sec > 59) {
        return {
          kind: 'datetime',
          pattern,
          valid: false,
          reason: `Komponen waktu di luar rentang valid (${val})`
        };
      }
    }
    return { kind: hasTime ? 'datetime' : 'date', pattern, valid: true };
  }

  // 2. YYYY/MM/DD (optional time)
  m = /^(\d{4})\/(\d{2})\/(\d{2})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(val);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const hasTime = m[4] !== undefined;
    const pattern = hasTime ? 'YYYY/MM/DD HH:MM' : 'YYYY/MM/DD';
    if (month < 1 || month > 12) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Bulan (${month}) di luar rentang 01–12`
      };
    }
    const maxDay = getDaysInMonth(year, month);
    if (day < 1 || day > maxDay) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Tanggal kalender tidak valid (bulan ${String(month).padStart(2, '0')} hanya memiliki ${maxDay} hari)`
      };
    }
    return { kind: hasTime ? 'datetime' : 'date', pattern, valid: true };
  }

  // 3. DD/MM/YYYY or DD-MM-YYYY (optional time)
  m = /^(\d{2})([/-])(\d{2})\2(\d{4})(?: (\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(val);
  if (m) {
    const day = Number(m[1]);
    const sep = m[2];
    const month = Number(m[3]);
    const year = Number(m[4]);
    const hasTime = m[5] !== undefined;
    const base = sep === '/' ? 'DD/MM/YYYY' : 'DD-MM-YYYY';
    const pattern = hasTime ? `${base} HH:MM` : base;
    if (month < 1 || month > 12) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Bulan (${month}) di luar rentang 01–12`
      };
    }
    const maxDay = getDaysInMonth(year, month);
    if (day < 1 || day > maxDay) {
      return {
        kind: hasTime ? 'datetime' : 'date',
        pattern,
        valid: false,
        reason: `Tanggal kalender tidak valid (bulan ${String(month).padStart(2, '0')} hanya memiliki ${maxDay} hari)`
      };
    }
    return { kind: hasTime ? 'datetime' : 'date', pattern, valid: true };
  }

  // 4. Time-only HH:MM:SS or HH:MM
  m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(val);
  if (m) {
    const hour = Number(m[1]);
    const min = Number(m[2]);
    const sec = m[3] !== undefined ? Number(m[3]) : 0;
    const pattern = m[3] !== undefined ? 'HH:MM:SS' : 'HH:MM';
    if (hour > 23 || min > 59 || sec > 59) {
      return {
        kind: 'time',
        pattern,
        valid: false,
        reason: `Nilai waktu "${val}" melebihi rentang 00:00–23:59`
      };
    }
    return { kind: 'time', pattern, valid: true };
  }

  // 5. Dot time HH.MM (only when column is time-related)
  if (allowDotTime) {
    m = /^(\d{1,2})\.(\d{2})$/.exec(val);
    if (m) {
      const hour = Number(m[1]);
      const min = Number(m[2]);
      if (hour > 23 || min > 59) {
        return {
          kind: 'time',
          pattern: 'HH.MM',
          valid: false,
          reason: `Nilai waktu "${val}" melebihi rentang 00.00–23.59`
        };
      }
      return { kind: 'time', pattern: 'HH.MM', valid: true };
    }
  }

  return null;
}

function roundTo(val: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export function computeMedian(sortedAsc: number[]): number {
  if (sortedAsc.length === 0) return 0;
  const mid = Math.floor(sortedAsc.length / 2);
  if (sortedAsc.length % 2 === 1) {
    return sortedAsc[mid];
  }
  return (sortedAsc[mid - 1] + sortedAsc[mid]) / 2;
}

export function computeStdDev(values: number[], mean: number): number {
  if (values.length <= 1) return 0;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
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

function formatIdr(val: number): string {
  return `Rp ${val.toLocaleString('id-ID')}`;
}

function isLikelyDateOrTimeColName(colName: string): boolean {
  return /(date|tgl|tanggal|time|jam|waktu|timestamp)/i.test(colName);
}

function isLikelyIdColName(colName: string): boolean {
  return /(^id$|_id$|^kode|code$|sku$)/i.test(colName);
}

function isLikelyBusinessAmountOrQtyCol(colName: string): boolean {
  return /(qty|quantity|unit|units|jumlah|price|harga|total|amount|revenue|subtotal|nominal)/i.test(
    colName
  );
}

function isLikelyZeroSensitiveCol(colName: string): boolean {
  return /(qty|quantity|unit_price|standard_price|price|harga|total_amount|total_idr|revenue)/i.test(
    colName
  );
}

interface ParsedTableInternal {
  fileName: string;
  tableName: string;
  encoding: string;
  delimiter: string;
  delimiterLabel: string;
  headers: string[];
  rows: string[][];
  csvRowNums: number[];
  malformedRowCount: number;
  samplePreview: string[];
  recordIdColIdx: number;
}

function parseSingleCsvTable(input: CsvInputFile): ParsedTableInternal {
  const rawLines = input.csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\r$/, ''))
    .filter((line) => line.trim().length > 0);

  if (rawLines.length < 2) {
    throw new Error(
      `File "${input.fileName}" harus memuat minimal 1 baris header dan 1 baris data.`
    );
  }

  const delimiter = detectDelimiter(rawLines);
  const headers = splitCsvLine(rawLines[0], delimiter).map((h) => h.trim());
  if (headers.length < 1 || headers.every((h) => h.length === 0)) {
    throw new Error(`Header CSV pada "${input.fileName}" tidak valid atau kosong.`);
  }

  const dataLines = rawLines.slice(1);
  const rows = dataLines.map((line) => splitCsvLine(line, delimiter));
  const csvRowNums = dataLines.map((_, idx) => idx + 2);
  const malformedRowCount = rows.filter((r) => r.length !== headers.length).length;

  const tableName =
    input.tableName?.trim() || input.fileName.replace(/\.csv$/i, '') || 'dataset';

  const recordIdColIdx = headers.findIndex((h) =>
    /^(order_id|tx_id|transaction_id|menu_id|item_id|product_id|id)$/i.test(h)
  );

  return {
    fileName: input.fileName,
    tableName,
    encoding: input.encoding ?? 'UTF-8',
    delimiter,
    delimiterLabel: getDelimiterLabel(delimiter),
    headers,
    rows,
    csvRowNums,
    malformedRowCount,
    samplePreview: rawLines.slice(0, 3),
    recordIdColIdx
  };
}

function buildCanonicalMap(rawValues: string[]): {
  canonicalByRaw: Map<string, string>;
  hasCasingOrSpaceVariance: boolean;
  variantSamples: Array<{ raw: string; normalized: string }>;
} {
  const groups = new Map<string, Map<string, number>>();

  for (const raw of rawValues) {
    const collapsed = raw.trim().replace(/\s+/g, ' ');
    if (!collapsed) continue;
    const lowerKey = collapsed.toLowerCase();
    if (!groups.has(lowerKey)) {
      groups.set(lowerKey, new Map());
    }
    const inner = groups.get(lowerKey)!;
    inner.set(collapsed, (inner.get(collapsed) ?? 0) + 1);
  }

  const preferredByLower = new Map<string, string>();
  for (const [lowerKey, counts] of groups.entries()) {
    // Pick the most frequent trimmed form; tie-break toward Mixed/Title Case over ALL CAPS or all lower
    const sorted = Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      const aHasMixed = /[A-Z]/.test(a[0]) && /[a-z]/.test(a[0]);
      const bHasMixed = /[A-Z]/.test(b[0]) && /[a-z]/.test(b[0]);
      if (aHasMixed !== bHasMixed) return aHasMixed ? -1 : 1;
      return a[0].localeCompare(b[0]);
    });
    preferredByLower.set(lowerKey, sorted[0][0]);
  }

  const canonicalByRaw = new Map<string, string>();
  const variantSet = new Map<string, string>();
  let hasCasingOrSpaceVariance = false;

  for (const raw of rawValues) {
    const collapsed = raw.trim().replace(/\s+/g, ' ');
    const canonical = preferredByLower.get(collapsed.toLowerCase()) ?? collapsed;
    canonicalByRaw.set(raw, canonical);
    if (raw !== canonical) {
      hasCasingOrSpaceVariance = true;
      variantSet.set(raw, canonical);
    }
  }

  return {
    canonicalByRaw,
    hasCasingOrSpaceVariance,
    variantSamples: Array.from(variantSet.entries()).map(([raw, normalized]) => ({
      raw,
      normalized
    }))
  };
}

interface CrossTableLinkPlan {
  enabled: boolean;
  transactionTableIdx: number;
  masterTableIdx: number;
  joinKey: string | null;
  txUnitPriceCol: string | null;
  masterStdPriceCol: string | null;
  txTotalCol: string | null;
  txQtyCol: string | null;
  txNameCol: string | null;
  masterNameCol: string | null;
}

function planCrossTableValidation(tables: ParsedTableInternal[]): CrossTableLinkPlan {
  if (tables.length < 2) {
    return {
      enabled: false,
      transactionTableIdx: 0,
      masterTableIdx: -1,
      joinKey: null,
      txUnitPriceCol: null,
      masterStdPriceCol: null,
      txTotalCol: null,
      txQtyCol: null,
      txNameCol: null,
      masterNameCol: null
    };
  }

  const [t0, t1] = tables;
  const h0Lower = new Map(t0.headers.map((h) => [h.toLowerCase(), h]));
  const h1Lower = new Map(t1.headers.map((h) => [h.toLowerCase(), h]));

  const preferredKeys = ['menu_id', 'item_id', 'product_id', 'sku', 'branch_id', 'id'];
  let joinKey: string | null = null;
  for (const candidate of preferredKeys) {
    if (h0Lower.has(candidate) && h1Lower.has(candidate)) {
      joinKey = h0Lower.get(candidate)!;
      break;
    }
  }
  if (!joinKey) {
    for (const [kLower, orig] of h0Lower.entries()) {
      if ((kLower.endsWith('_id') || kLower.endsWith('_code')) && h1Lower.has(kLower)) {
        joinKey = orig;
        break;
      }
    }
  }

  // Decide which table is master vs transaction
  const masterNameScore = (t: ParsedTableInternal): number => {
    let score = 0;
    if (/master|ref|lookup|katalog/i.test(t.fileName)) score += 5;
    if (/menu/i.test(t.fileName) && !/order|tx|trans|sales/i.test(t.fileName)) score += 3;
    if (t.headers.some((h) => /standard_price|base_price|harga_standar/i.test(h))) score += 4;
    if (/order|tx|trans|sales|detail/i.test(t.fileName)) score -= 4;
    if (joinKey) {
      const idx = t.headers.findIndex((h) => h.toLowerCase() === joinKey!.toLowerCase());
      if (idx >= 0) {
        const vals = t.rows.map((r) => (r[idx] ?? '').trim()).filter((v) => v.length > 0);
        const uniq = new Set(vals.map((v) => v.toLowerCase())).size;
        if (vals.length > 0 && uniq === vals.length) score += 2;
      }
    }
    return score;
  };

  const masterTableIdx = masterNameScore(t1) >= masterNameScore(t0) ? 1 : 0;
  const transactionTableIdx = masterTableIdx === 1 ? 0 : 1;
  const txTable = tables[transactionTableIdx];
  const masterTable = tables[masterTableIdx];

  const findHeader = (t: ParsedTableInternal, names: string[]): string | null => {
    for (const name of names) {
      const match = t.headers.find((h) => h.toLowerCase() === name);
      if (match) return match;
    }
    return null;
  };

  return {
    enabled: joinKey !== null,
    transactionTableIdx,
    masterTableIdx,
    joinKey,
    txUnitPriceCol: findHeader(txTable, ['unit_price', 'price', 'harga_satuan', 'selling_price']),
    masterStdPriceCol: findHeader(masterTable, [
      'standard_price',
      'unit_price',
      'base_price',
      'price',
      'harga_standar'
    ]),
    txTotalCol: findHeader(txTable, ['total_amount', 'total_idr', 'revenue_idr', 'total', 'subtotal']),
    txQtyCol: findHeader(txTable, ['qty', 'quantity', 'units', 'jumlah']),
    txNameCol: findHeader(txTable, ['item_name', 'menu_name', 'product_name']),
    masterNameCol: findHeader(masterTable, ['menu_name', 'item_name', 'product_name'])
  };
}

export function profileMultipleCsvFiles(params: {
  datasetId: string;
  displayFileName?: string;
  files: CsvInputFile[];
  preferredNumericColumn?: string;
  preferredCategoryColumn?: string;
}): CsvProfileResult {
  if (params.files.length === 0) {
    throw new Error('Minimal 1 file CSV harus disediakan untuk proses profiling.');
  }

  const parsedTables = params.files.slice(0, 2).map(parseSingleCsvTable);
  const linkPlan = planCrossTableValidation(parsedTables);

  const fileSummaries: FileProfileSummary[] = [];
  const allColumnProfiles: ColumnProfile[] = [];
  const allColumnsRows: AllColumnsRow[] = [];
  const categoricalDistributions: CategoricalDistributionRow[] = [];
  const anomaliesAudit: AnomalyAuditRow[] = [];
  const allFlaggedIssues: string[] = [];

  let totalCellsAll = 0;
  let totalMissingCellsAll = 0;
  let totalDuplicateRowsAll = 0;
  let totalDateFormatMismatchAll = 0;
  let totalInvalidCalendarDateAll = 0;
  let totalUnmatchedReferenceAll = 0;
  let totalPriceMismatchCount = 0;
  let totalTotalMismatchCount = 0;
  let softPriceVarianceCount = 0;
  let hardPriceErrorCount = 0;
  const unmatchedKeySamples = new Set<string>();

  // Prepare master lookup if cross-table enabled
  const masterLookup = new Map<
    string,
    { exactKey: string; standardPrice: number | null; masterName: string | null }
  >();
  if (linkPlan.enabled && linkPlan.joinKey) {
    const masterTable = parsedTables[linkPlan.masterTableIdx];
    const keyIdx = masterTable.headers.findIndex(
      (h) => h.toLowerCase() === linkPlan.joinKey!.toLowerCase()
    );
    const stdPriceIdx = linkPlan.masterStdPriceCol
      ? masterTable.headers.indexOf(linkPlan.masterStdPriceCol)
      : -1;
    const masterNameIdx = linkPlan.masterNameCol
      ? masterTable.headers.indexOf(linkPlan.masterNameCol)
      : -1;

    if (keyIdx >= 0) {
      for (const row of masterTable.rows) {
        const rawKey = (row[keyIdx] ?? '').trim();
        if (!rawKey) continue;
        const lowerKey = rawKey.toLowerCase();
        if (!masterLookup.has(lowerKey)) {
          const parsedPrice =
            stdPriceIdx >= 0 && !isMissingCell(row[stdPriceIdx] ?? '')
              ? Number((row[stdPriceIdx] ?? '').trim())
              : NaN;
          masterLookup.set(lowerKey, {
            exactKey: rawKey,
            standardPrice: Number.isFinite(parsedPrice) ? parsedPrice : null,
            masterName:
              masterNameIdx >= 0 && !isMissingCell(row[masterNameIdx] ?? '')
                ? (row[masterNameIdx] ?? '').trim()
                : null
          });
        }
      }
    }
  }

  for (let tableIdx = 0; tableIdx < parsedTables.length; tableIdx++) {
    const table = parsedTables[tableIdx];
    const role: FileProfileSummary['role'] =
      parsedTables.length === 1
        ? 'single'
        : tableIdx === linkPlan.masterTableIdx
          ? 'master'
          : 'transaction';

    const getRecordId = (row: string[], rowIdx: number): string => {
      if (table.recordIdColIdx >= 0) {
        const val = (row[table.recordIdColIdx] ?? '').trim();
        if (val) return val;
      }
      return `Baris #${table.csvRowNums[rowIdx]}`;
    };

    // Duplicate detection (Worker 02)
    const seenRowSignatures = new Map<string, number>();
    const duplicateCsvRows: number[] = [];
    for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
      const row = table.rows[rIdx];
      const csvRowNum = table.csvRowNums[rIdx];
      const sig = row.map((c) => c.trim()).join('\u0001');
      if (seenRowSignatures.has(sig)) {
        const firstRow = seenRowSignatures.get(sig)!;
        duplicateCsvRows.push(csvRowNum);
        anomaliesAudit.push({
          source_file: table.fileName,
          csv_row_num: csvRowNum,
          record_id: getRecordId(row, rIdx),
          column_name: '(Seluruh Baris)',
          raw_value: getRecordId(row, rIdx),
          master_reference: `Baris CSV #${firstRow}`,
          flag_category: 'Hard Anomaly / Data Error',
          findings: `Baris duplikat identik dengan baris CSV #${firstRow} pada file ${table.fileName}.`
        });
      } else {
        seenRowSignatures.set(sig, csvRowNum);
      }
    }

    const duplicateRows = duplicateCsvRows.length;
    totalDuplicateRowsAll += duplicateRows;
    if (duplicateRows > 0) {
      allFlaggedIssues.push(
        `${table.fileName}: ${duplicateRows} baris duplikat identik (CSV baris ${duplicateCsvRows.join(', ')})`
      );
    }

    let tableMissingCells = 0;
    const tableTotalCells = table.rows.length * table.headers.length;
    totalCellsAll += tableTotalCells;

    // Cross-table per-column issue tracking
    const colCrossNotes = new Map<string, string[]>();
    const appendCrossNote = (col: string, note: string) => {
      if (!colCrossNotes.has(col)) colCrossNotes.set(col, []);
      const list = colCrossNotes.get(col)!;
      if (!list.includes(note)) list.push(note);
    };

    // Run cross-table & intra-row business validation if this is the transaction table
    if (tableIdx === linkPlan.transactionTableIdx && linkPlan.enabled && linkPlan.joinKey) {
      const masterFileName = parsedTables[linkPlan.masterTableIdx].fileName;
      const keyIdx = table.headers.findIndex(
        (h) => h.toLowerCase() === linkPlan.joinKey!.toLowerCase()
      );
      const unitPriceIdx = linkPlan.txUnitPriceCol
        ? table.headers.indexOf(linkPlan.txUnitPriceCol)
        : -1;
      const qtyIdx = linkPlan.txQtyCol ? table.headers.indexOf(linkPlan.txQtyCol) : -1;
      const totalIdx = linkPlan.txTotalCol ? table.headers.indexOf(linkPlan.txTotalCol) : -1;
      const txNameIdx = linkPlan.txNameCol ? table.headers.indexOf(linkPlan.txNameCol) : -1;

      for (let rIdx = 0; rIdx < table.rows.length; rIdx++) {
        const row = table.rows[rIdx];
        const csvRowNum = table.csvRowNums[rIdx];
        const recordId = getRecordId(row, rIdx);

        if (keyIdx >= 0) {
          const rawKey = row[keyIdx] ?? '';
          const trimmedKey = rawKey.trim();
          if (!isMissingCell(rawKey)) {
            const masterRec = masterLookup.get(trimmedKey.toLowerCase());
            if (!masterRec) {
              totalUnmatchedReferenceAll += 1;
              unmatchedKeySamples.add(trimmedKey);
              anomaliesAudit.push({
                source_file: table.fileName,
                csv_row_num: csvRowNum,
                record_id: recordId,
                column_name: linkPlan.joinKey,
                raw_value: rawKey,
                master_reference: `Tidak ditemukan di ${masterFileName}`,
                flag_category: 'Hard Anomaly / Data Error',
                findings: `Kunci referensi ${linkPlan.joinKey} "${trimmedKey}" tidak terdaftar pada tabel master ${masterFileName}.`
              });
              appendCrossNote(
                linkPlan.joinKey,
                `${trimmedKey} tidak terdaftar di ${masterFileName}`
              );
            } else {
              if (rawKey !== masterRec.exactKey) {
                anomaliesAudit.push({
                  source_file: table.fileName,
                  csv_row_num: csvRowNum,
                  record_id: recordId,
                  column_name: linkPlan.joinKey,
                  raw_value: rawKey,
                  master_reference: masterRec.exactKey,
                  flag_category: 'Soft Variance / Formatting',
                  findings: `Penulisan ${linkPlan.joinKey} "${rawKey}" berbeda spasi/kapital dari master "${masterRec.exactKey}".`
                });
              }

              // Compare unit_price vs standard_price
              if (unitPriceIdx >= 0 && masterRec.standardPrice !== null) {
                const rawPrice = row[unitPriceIdx] ?? '';
                const unitPrice = Number(rawPrice.trim());
                if (!isMissingCell(rawPrice) && Number.isFinite(unitPrice)) {
                  const diff = unitPrice - masterRec.standardPrice;
                  if (Math.abs(diff) > 0.001) {
                    totalPriceMismatchCount += 1;
                    const pctDiff =
                      masterRec.standardPrice !== 0
                        ? (Math.abs(diff) / Math.abs(masterRec.standardPrice)) * 100
                        : 100;
                    const isHard = unitPrice <= 0 || pctDiff >= 20;
                    if (isHard) {
                      hardPriceErrorCount += 1;
                    } else {
                      softPriceVarianceCount += 1;
                    }
                    const signedDiff = `${diff > 0 ? '+' : '-'}${formatIdr(Math.abs(diff))}`;
                    anomaliesAudit.push({
                      source_file: table.fileName,
                      csv_row_num: csvRowNum,
                      record_id: recordId,
                      column_name: linkPlan.txUnitPriceCol!,
                      raw_value: formatIdr(unitPrice),
                      master_reference: `${linkPlan.masterStdPriceCol}: ${formatIdr(masterRec.standardPrice)}`,
                      flag_category: isHard
                        ? 'Hard Anomaly / Data Error'
                        : 'Soft Variance / Formatting',
                      findings: isHard
                        ? `Selisih harga ekstrem terhadap ${masterFileName} (${formatIdr(unitPrice)} vs standar ${formatIdr(masterRec.standardPrice)}, selisih ${signedDiff}).`
                        : `Selisih harga ringan terhadap ${masterFileName} (${formatIdr(unitPrice)} vs standar ${formatIdr(masterRec.standardPrice)}, selisih ${signedDiff}) — indikasi diskon/promo.`
                    });
                    appendCrossNote(
                      linkPlan.txUnitPriceCol!,
                      `Terdapat selisih terhadap ${linkPlan.masterStdPriceCol} di ${masterFileName}`
                    );
                  }
                }
              }

              // Compare item_name vs master menu_name if both exist and non-missing
              if (txNameIdx >= 0 && masterRec.masterName) {
                const rawTxName = row[txNameIdx] ?? '';
                if (!isMissingCell(rawTxName)) {
                  const normTx = rawTxName.trim().replace(/\s+/g, ' ').toLowerCase();
                  const normMaster = masterRec.masterName.trim().replace(/\s+/g, ' ').toLowerCase();
                  if (normTx !== normMaster) {
                    anomaliesAudit.push({
                      source_file: table.fileName,
                      csv_row_num: csvRowNum,
                      record_id: recordId,
                      column_name: linkPlan.txNameCol!,
                      raw_value: rawTxName,
                      master_reference: masterRec.masterName,
                      flag_category: 'Soft Variance / Formatting',
                      findings: `Nama item "${rawTxName.trim()}" berbeda dari nama resmi master "${masterRec.masterName}" untuk ${trimmedKey}.`
                    });
                  }
                }
              }
            }
          }
        }

        // Intra-row calculation validation: qty * unit_price == total_amount
        if (qtyIdx >= 0 && unitPriceIdx >= 0 && totalIdx >= 0) {
          const qRaw = row[qtyIdx] ?? '';
          const pRaw = row[unitPriceIdx] ?? '';
          const tRaw = row[totalIdx] ?? '';
          if (!isMissingCell(qRaw) && !isMissingCell(pRaw) && !isMissingCell(tRaw)) {
            const q = Number(qRaw.trim());
            const p = Number(pRaw.trim());
            const t = Number(tRaw.trim());
            if (Number.isFinite(q) && Number.isFinite(p) && Number.isFinite(t) && q > 0 && p > 0) {
              const expected = q * p;
              if (Math.abs(expected - t) > 0.01) {
                totalTotalMismatchCount += 1;
                anomaliesAudit.push({
                  source_file: table.fileName,
                  csv_row_num: csvRowNum,
                  record_id: recordId,
                  column_name: linkPlan.txTotalCol!,
                  raw_value: formatIdr(t),
                  master_reference: `${q} × ${formatIdr(p)} = ${formatIdr(expected)}`,
                  flag_category: 'Hard Anomaly / Data Error',
                  findings: `Kalkulasi total tidak cocok: ${q} × ${formatIdr(p)} seharusnya ${formatIdr(expected)}, namun tercatat ${formatIdr(t)}.`
                });
                appendCrossNote(
                  linkPlan.txTotalCol!,
                  `Ketidaksesuaian perkalian qty × unit_price`
                );
              }
            }
          }
        }
      }
    }

    // Per-column profiling across Workers 01..04
    for (let colIdx = 0; colIdx < table.headers.length; colIdx++) {
      const colName = table.headers[colIdx] || `kolom_${colIdx + 1}`;
      const rawColValues = table.rows.map((r) => r[colIdx] ?? '');
      const totalRows = table.rows.length;

      let missingCount = 0;
      const nonMissingRaw: string[] = [];
      const nonMissingRowsWithIdx: Array<{ raw: string; rIdx: number }> = [];

      for (let rIdx = 0; rIdx < rawColValues.length; rIdx++) {
        const raw = rawColValues[rIdx];
        if (isMissingCell(raw)) {
          missingCount += 1;
          anomaliesAudit.push({
            source_file: table.fileName,
            csv_row_num: table.csvRowNums[rIdx],
            record_id: getRecordId(table.rows[rIdx], rIdx),
            column_name: colName,
            raw_value: '(Kosong)',
            master_reference: 'Wajib terisi',
            flag_category: 'Hard Anomaly / Data Error',
            findings: `Sel kosong (missing value) pada kolom "${colName}" di baris CSV #${table.csvRowNums[rIdx]}.`
          });
        } else {
          nonMissingRaw.push(raw);
          nonMissingRowsWithIdx.push({ raw, rIdx });
        }
      }

      tableMissingCells += missingCount;
      totalMissingCellsAll += missingCount;

      const nonMissingRows = totalRows - missingCount;
      const missingPct = totalRows > 0 ? roundTo((missingCount / totalRows) * 100, 1) : 0;
      const completenessPct = totalRows > 0 ? roundTo((nonMissingRows / totalRows) * 100, 2) : 100;

      const distinctRawSet = new Set(nonMissingRaw);
      const uniqueCount = distinctRawSet.size;
      const uniquenessPct =
        nonMissingRows > 0 ? roundTo((uniqueCount / nonMissingRows) * 100, 2) : 0;

      // Determine Data_Type ('Numeric' vs 'Text / String') and semantic kind
      const trimmedNonMissing = nonMissingRaw.map((v) => v.trim());
      const numericMatches = trimmedNonMissing.filter((v) => v !== '' && !Number.isNaN(Number(v)));
      const isIdOrDateCol = isLikelyIdColName(colName) || isLikelyDateOrTimeColName(colName);
      const isNumericCol =
        nonMissingRaw.length > 0 &&
        (numericMatches.length === nonMissingRaw.length ||
          (!isIdOrDateCol && numericMatches.length >= Math.ceil(nonMissingRaw.length * 0.8)));

      const allowDotTime = /(time|jam|waktu)/i.test(colName);
      const dateTimeChecks = nonMissingRowsWithIdx.map(({ raw, rIdx }) => ({
        raw,
        rIdx,
        parsed: inspectDateTimeValue(raw, allowDotTime)
      }));
      const matchedDateTimes = dateTimeChecks.filter((d) => d.parsed !== null);
      const isDateTimeCol =
        !isNumericCol &&
        nonMissingRaw.length > 0 &&
        (matchedDateTimes.length >= Math.ceil(nonMissingRaw.length * 0.6) ||
          (isLikelyDateOrTimeColName(colName) && matchedDateTimes.length > 0));

      const dataTypeLabel: 'Text / String' | 'Numeric' = isNumericCol ? 'Numeric' : 'Text / String';
      const inferredType: ColumnProfile['inferredType'] = isNumericCol
        ? 'number'
        : isDateTimeCol
          ? 'date'
          : 'string';

      // Frequency & Top_Value
      const freqMap = new Map<string, number>();
      for (const raw of nonMissingRaw) {
        freqMap.set(raw, (freqMap.get(raw) ?? 0) + 1);
      }
      let topValue: string | null = null;
      let topValueFreq: number | null = null;
      for (const [val, count] of freqMap.entries()) {
        if (topValueFreq === null || count > topValueFreq) {
          topValue = val;
          topValueFreq = count;
        }
      }

      let minValue: number | null = null;
      let maxValue: number | null = null;
      let meanValue: number | null = null;
      let medianValue: number | null = null;
      let stdDevValue: number | null = null;
      let zeroCount: number | null = null;
      let negativeCount: number | null = null;

      let formatNotes = 'Teks kategori/ID';
      let patternOrStat = formatNotes;
      let colDateMismatchCount = 0;
      let colInvalidDateCount = 0;
      let colOutlierCount = 0;
      let colWhitespaceVarianceCount = 0;
      const findingNotesParts: string[] = [];
      const anomalyTags: string[] = [];

      if (missingCount > 0) {
        anomalyTags.push('Missing Value');
        findingNotesParts.push(`${missingCount} sel kosong (${missingPct}%)`);
        allFlaggedIssues.push(`${table.fileName}.${colName}: ${missingCount} sel kosong`);
      }

      if (nonMissingRaw.length === 0) {
        formatNotes = 'Semua kosong';
        patternOrStat = 'Seluruh sel pada kolom ini kosong';
        findingNotesParts.push('Seluruh baris pada kolom ini kosong');
      } else if (isNumericCol) {
        const validNums: number[] = [];
        let nonNumericErrors = 0;
        for (const { raw, rIdx } of nonMissingRowsWithIdx) {
          const n = Number(raw.trim());
          if (!Number.isFinite(n)) {
            nonNumericErrors += 1;
            anomaliesAudit.push({
              source_file: table.fileName,
              csv_row_num: table.csvRowNums[rIdx],
              record_id: getRecordId(table.rows[rIdx], rIdx),
              column_name: colName,
              raw_value: raw,
              master_reference: 'Numerik valid',
              flag_category: 'Hard Anomaly / Data Error',
              findings: `Nilai non-numerik "${raw}" ditemukan pada kolom numerik "${colName}".`
            });
          } else {
            validNums.push(n);
            if (isLikelyBusinessAmountOrQtyCol(colName) && n < 0) {
              anomaliesAudit.push({
                source_file: table.fileName,
                csv_row_num: table.csvRowNums[rIdx],
                record_id: getRecordId(table.rows[rIdx], rIdx),
                column_name: colName,
                raw_value: String(n),
                master_reference: '> 0',
                flag_category: 'Hard Anomaly / Data Error',
                findings: `Nilai negatif (${n}) tidak valid pada kolom "${colName}".`
              });
            } else if (isLikelyZeroSensitiveCol(colName) && n === 0) {
              anomaliesAudit.push({
                source_file: table.fileName,
                csv_row_num: table.csvRowNums[rIdx],
                record_id: getRecordId(table.rows[rIdx], rIdx),
                column_name: colName,
                raw_value: '0',
                master_reference: '> 0',
                flag_category: 'Hard Anomaly / Data Error',
                findings: `Nilai nol (0) tidak wajar pada kolom transaksi "${colName}".`
              });
            }
          }
        }

        const sortedNums = [...validNums].sort((a, b) => a - b);
        if (sortedNums.length > 0) {
          minValue = sortedNums[0];
          maxValue = sortedNums[sortedNums.length - 1];
          const sum = sortedNums.reduce((acc, n) => acc + n, 0);
          const rawMean = sum / sortedNums.length;
          meanValue = roundTo(rawMean, 2);
          medianValue = roundTo(computeMedian(sortedNums), 2);
          stdDevValue = roundTo(computeStdDev(sortedNums, rawMean), 2);
          zeroCount = sortedNums.filter((n) => n === 0).length;
          negativeCount = sortedNums.filter((n) => n < 0).length;

          const cq1 = computeQuantile(sortedNums, 0.25);
          const cq3 = computeQuantile(sortedNums, 0.75);
          const cIqr = cq3 - cq1;
          const cUpper = cq3 + 1.5 * cIqr;
          const outliers =
            sortedNums.length >= 4 && cIqr > 0
              ? nonMissingRowsWithIdx.filter(({ raw }) => {
                  const n = Number(raw.trim());
                  return Number.isFinite(n) && n > cUpper;
                })
              : [];
          colOutlierCount = outliers.length;

          if (colOutlierCount > 0) {
            anomalyTags.push('Outlier');
            findingNotesParts.push(
              `${colOutlierCount} outlier di atas batas IQR (${roundTo(cUpper, 0).toLocaleString('id-ID')})`
            );
            for (const { raw, rIdx } of outliers) {
              const n = Number(raw.trim());
              anomaliesAudit.push({
                source_file: table.fileName,
                csv_row_num: table.csvRowNums[rIdx],
                record_id: getRecordId(table.rows[rIdx], rIdx),
                column_name: colName,
                raw_value: n.toLocaleString('id-ID'),
                master_reference: `IQR Upper ≤ ${roundTo(cUpper, 0).toLocaleString('id-ID')}`,
                flag_category: 'Soft Variance / Formatting',
                findings: `Nilai ekstrem (${n.toLocaleString('id-ID')}) melebihi batas atas IQR pada kolom "${colName}".`
              });
            }
          }

          if (negativeCount > 0) {
            anomalyTags.push('Nilai Negatif');
            findingNotesParts.push(`${negativeCount} nilai negatif`);
          }
          if (zeroCount > 0 && isLikelyZeroSensitiveCol(colName)) {
            anomalyTags.push('Nilai Nol');
            findingNotesParts.push(`${zeroCount} nilai nol (0)`);
          }
          if (nonNumericErrors > 0) {
            anomalyTags.push('Non-Numerik');
            findingNotesParts.push(`${nonNumericErrors} nilai non-numerik`);
          }

          formatNotes =
            nonNumericErrors > 0
              ? `Numerik (${nonNumericErrors} sel non-numerik)`
              : 'Numerik valid 100%';
          patternOrStat = `Min ${minValue.toLocaleString('id-ID')} · Max ${maxValue.toLocaleString('id-ID')} · Rata ${Math.round(meanValue).toLocaleString('id-ID')}`;
          if (colOutlierCount > 0) {
            patternOrStat += ` · ${colOutlierCount} outlier`;
          }
        }
      } else if (isDateTimeCol) {
        const patternCounts = new Map<string, number>();
        for (const d of matchedDateTimes) {
          if (d.parsed) {
            patternCounts.set(d.parsed.pattern, (patternCounts.get(d.parsed.pattern) ?? 0) + 1);
          }
        }
        const dominantPattern =
          Array.from(patternCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'YYYY-MM-DD';

        for (const check of dateTimeChecks) {
          if (!check.parsed) {
            colInvalidDateCount += 1;
            anomaliesAudit.push({
              source_file: table.fileName,
              csv_row_num: table.csvRowNums[check.rIdx],
              record_id: getRecordId(table.rows[check.rIdx], check.rIdx),
              column_name: colName,
              raw_value: check.raw,
              master_reference: dominantPattern,
              flag_category: 'Hard Anomaly / Data Error',
              findings: `Format tanggal/waktu "${check.raw}" pada kolom "${colName}" tidak dapat dikenali.`
            });
          } else if (!check.parsed.valid) {
            colInvalidDateCount += 1;
            anomaliesAudit.push({
              source_file: table.fileName,
              csv_row_num: table.csvRowNums[check.rIdx],
              record_id: getRecordId(table.rows[check.rIdx], check.rIdx),
              column_name: colName,
              raw_value: check.raw,
              master_reference: 'Kalender valid',
              flag_category: 'Hard Anomaly / Data Error',
              findings: `${check.parsed.reason ?? 'Tanggal/waktu tidak valid'} pada kolom "${colName}" ("${check.raw}").`
            });
          } else if (check.parsed.pattern !== dominantPattern) {
            colDateMismatchCount += 1;
            anomaliesAudit.push({
              source_file: table.fileName,
              csv_row_num: table.csvRowNums[check.rIdx],
              record_id: getRecordId(table.rows[check.rIdx], check.rIdx),
              column_name: colName,
              raw_value: check.raw,
              master_reference: `Format standar: ${dominantPattern}`,
              flag_category: 'Soft Variance / Formatting',
              findings: `Variasi format tanggal/waktu tercampur ("${check.raw}" berpola ${check.parsed.pattern}, standar kolom ${dominantPattern}).`
            });
          }
        }

        totalDateFormatMismatchAll += colDateMismatchCount;
        totalInvalidCalendarDateAll += colInvalidDateCount;

        if (colInvalidDateCount > 0) {
          anomalyTags.push('Tanggal Invalid');
          findingNotesParts.push(`${colInvalidDateCount} tanggal/waktu kalender tidak valid`);
          allFlaggedIssues.push(
            `${table.fileName}.${colName}: ${colInvalidDateCount} tanggal/waktu tidak valid`
          );
        }
        if (colDateMismatchCount > 0) {
          anomalyTags.push('Format Tanggal');
          findingNotesParts.push(
            `${colDateMismatchCount} variasi format non-${dominantPattern}`
          );
          allFlaggedIssues.push(
            `${table.fileName}.${colName}: ${colDateMismatchCount} format non-ISO`
          );
        }

        const sortedDates = [...trimmedNonMissing].sort();
        formatNotes =
          colDateMismatchCount > 0 || colInvalidDateCount > 0
            ? `Dominan ${dominantPattern} (${colDateMismatchCount} variasi, ${colInvalidDateCount} invalid)`
            : `Konsisten ${dominantPattern}`;
        patternOrStat =
          colDateMismatchCount > 0 || colInvalidDateCount > 0
            ? `${sortedDates[0]}..${sortedDates[sortedDates.length - 1]} · ${colDateMismatchCount + colInvalidDateCount} temuan`
            : `${sortedDates[0]} s/d ${sortedDates[sortedDates.length - 1]} (${dominantPattern})`;
      } else {
        // Categorical or ID Text / String column
        const isRowTransactionId = /^(order_id|tx_id|transaction_id|invoice_id|id)$/i.test(
          colName
        );
        const isPureUniqueId =
          isLikelyIdColName(colName) &&
          uniqueCount === nonMissingRows &&
          !colName.toLowerCase().includes('menu_id');

        const { canonicalByRaw, hasCasingOrSpaceVariance, variantSamples } =
          buildCanonicalMap(nonMissingRaw);

        // Emit Categorical_Distributions for categorical text columns (excluding row/transaction IDs)
        const shouldIncludeCategorical =
          !isRowTransactionId &&
          !isPureUniqueId &&
          (uniqueCount < nonMissingRows ||
            /(category|channel|payment|status|branch|is_active|menu_name|item_name|menu_id)/i.test(
              colName
            ));

        if (shouldIncludeCategorical) {
          const sortedRawEntries = Array.from(freqMap.entries()).sort((a, b) => b[1] - a[1]);
          for (const [rawVal, count] of sortedRawEntries) {
            const normVal = canonicalByRaw.get(rawVal) ?? rawVal.trim();
            categoricalDistributions.push({
              Source_File: table.fileName,
              Column_Name: colName,
              Raw_Value: rawVal,
              Normalized_Value: normVal,
              Frequency: count,
              'Percentage_%': nonMissingRows > 0 ? roundTo((count / nonMissingRows) * 100, 2) : 0
            });
          }

          if (hasCasingOrSpaceVariance) {
            for (const { raw, rIdx } of nonMissingRowsWithIdx) {
              const norm = canonicalByRaw.get(raw) ?? raw.trim();
              if (raw !== norm) {
                colWhitespaceVarianceCount += 1;
                anomaliesAudit.push({
                  source_file: table.fileName,
                  csv_row_num: table.csvRowNums[rIdx],
                  record_id: getRecordId(table.rows[rIdx], rIdx),
                  column_name: colName,
                  raw_value: `"${raw}"`,
                  master_reference: norm,
                  flag_category: 'Soft Variance / Formatting',
                  findings: `Variasi penulisan atau spasi berlebih pada "${colName}" ("${raw}" → standar "${norm}").`
                });
              }
            }

            anomalyTags.push('Variasi Penulisan');
            const previewVar = variantSamples
              .slice(0, 2)
              .map((v) => `"${v.raw}"→"${v.normalized}"`)
              .join(', ');
            findingNotesParts.push(
              `${colWhitespaceVarianceCount} variasi spasi/kapital (${previewVar})`
            );
          }
        }

        if (topValueFreq !== null && topValueFreq > 1) {
          const topPct = Math.round((topValueFreq / nonMissingRaw.length) * 100);
          patternOrStat = `Teratas: "${(topValue ?? '').trim()}" (${topValueFreq}×, ${topPct}%)`;
        } else {
          patternOrStat = `Unik semua · Contoh: "${trimmedNonMissing[0]}"`;
        }
        formatNotes = isPureUniqueId ? 'Identitas unik baris' : 'Teks kategori/ID';
      }

      const crossNotes = colCrossNotes.get(colName) ?? [];
      for (const cn of crossNotes) {
        if (!findingNotesParts.includes(cn)) findingNotesParts.push(cn);
        if (cn.includes('tidak terdaftar') && !anomalyTags.includes('Referensi Invalid')) {
          anomalyTags.push('Referensi Invalid');
        }
        if (cn.includes('selisih') && !anomalyTags.includes('Selisih Harga')) {
          anomalyTags.push('Selisih Harga');
        }
        if (cn.includes('perkalian') && !anomalyTags.includes('Kalkulasi Total')) {
          anomalyTags.push('Kalkulasi Total');
        }
      }

      if (duplicateRows > 0 && isLikelyIdColName(colName) && uniqueCount < nonMissingRows) {
        findingNotesParts.push('Terdapat ID berulang akibat baris duplikat');
      }

      const hasAnomaly = findingNotesParts.length > 0;
      const profileStatus: 'Clean' | 'Issue Found' = hasAnomaly ? 'Issue Found' : 'Clean';
      const findingsNotes = hasAnomaly
        ? findingNotesParts.join('; ') + '.'
        : 'Bersih — tidak ditemukan nilai kosong, duplikasi kunci, maupun anomali format.';

      const colProfile: ColumnProfile = {
        sourceFile: table.fileName,
        tableName: table.tableName,
        name: colName,
        inferredType,
        dataTypeLabel,
        totalRows,
        nonMissingRows,
        missingCount,
        missingPct,
        completenessPct,
        uniqueCount,
        uniquenessPct,
        minValue,
        maxValue,
        meanValue,
        medianValue,
        stdDevValue,
        zeroCount,
        negativeCount,
        topValue,
        topValueFreq,
        profileStatus,
        findingsNotes,
        formatNotes,
        patternOrStat,
        hasAnomaly,
        anomalyTag: anomalyTags.length > 0 ? anomalyTags.join(' & ') : hasAnomaly ? 'Temuan Audit' : null
      };

      allColumnProfiles.push(colProfile);
      allColumnsRows.push({
        Source_File: table.fileName,
        Table_Name: table.tableName,
        Column_Name: colName,
        Data_Type: dataTypeLabel,
        Total_Rows: totalRows,
        Non_Missing_Rows: nonMissingRows,
        Missing_Rows: missingCount,
        'Completeness_%': completenessPct,
        Distinct_Values: uniqueCount,
        'Uniqueness_%': uniquenessPct,
        Min_Value: minValue,
        Max_Value: maxValue,
        Mean: meanValue,
        Median: medianValue,
        Std_Dev: stdDevValue,
        Zero_Count: zeroCount,
        Negative_Count: negativeCount,
        Top_Value: topValue !== null ? topValue.trim() || topValue : null,
        Top_Value_Freq: topValueFreq,
        Profile_Status: profileStatus,
        Findings_Notes: findingsNotes
      });
    }

    const tableCompleteness =
      tableTotalCells > 0
        ? roundTo(((tableTotalCells - tableMissingCells) / tableTotalCells) * 100, 1)
        : 100;

    fileSummaries.push({
      fileName: table.fileName,
      tableName: table.tableName,
      role,
      delimiter: table.delimiter,
      delimiterLabel: table.delimiterLabel,
      encoding: table.encoding,
      rowCount: table.rows.length,
      columnCount: table.headers.length,
      malformedRowCount: table.malformedRowCount,
      missingCells: tableMissingCells,
      completenessPct: tableCompleteness,
      duplicateRows,
      duplicateCsvRows,
      headers: table.headers
    });
  }

  // Sort Anomalies_Audit chronologically by source_file then csv_row_num
  anomaliesAudit.sort((a, b) => {
    if (a.source_file !== b.source_file) return a.source_file.localeCompare(b.source_file);
    return a.csv_row_num - b.csv_row_num;
  });

  // Primary table for backward-compatible WorkerDetailCard & 3D summary metrics
  const primaryTable =
    parsedTables[linkPlan.enabled ? linkPlan.transactionTableIdx : 0] ?? parsedTables[0];
  const primaryColProfiles = allColumnProfiles.filter((c) => c.sourceFile === primaryTable.fileName);

  const numericCandidates = primaryColProfiles.filter((c) => c.inferredType === 'number');
  const numericColProfile =
    (params.preferredNumericColumn
      ? numericCandidates.find((c) => c.name === params.preferredNumericColumn)
      : undefined) ??
    numericCandidates[numericCandidates.length - 1] ??
    null;

  const numericColumn = numericColProfile?.name ?? null;
  const numIdx = numericColumn ? primaryTable.headers.indexOf(numericColumn) : -1;
  const numericValues =
    numIdx >= 0
      ? primaryTable.rows
          .map((r) => Number((r[numIdx] ?? '').trim()))
          .filter((n) => Number.isFinite(n))
          .sort((a, b) => a - b)
      : [];

  const min = numericValues.length > 0 ? numericValues[0] : 0;
  const max = numericValues.length > 0 ? numericValues[numericValues.length - 1] : 0;
  const rawMean =
    numericValues.length > 0
      ? numericValues.reduce((acc, v) => acc + v, 0) / numericValues.length
      : 0;
  const mean = Math.round(rawMean);
  const median = numericValues.length > 0 ? Math.round(computeMedian(numericValues)) : 0;
  const stdDev = numericValues.length > 0 ? roundTo(computeStdDev(numericValues, rawMean), 2) : 0;
  const q1 = computeQuantile(numericValues, 0.25);
  const q3 = computeQuantile(numericValues, 0.75);
  const iqrUpperFence = Math.round(q3 + 1.5 * (q3 - q1));
  const outlierValues =
    numericValues.length >= 4 ? numericValues.filter((v) => v > iqrUpperFence) : [];

  const categoricalCandidate =
    primaryColProfiles.find(
      (c) =>
        c.inferredType === 'string' &&
        c.uniqueCount > 1 &&
        c.uniqueCount <= Math.max(2, Math.floor(primaryTable.rows.length * 0.7))
    ) ?? primaryColProfiles.find((c) => c.inferredType === 'string');

  const categoryColumn =
    (params.preferredCategoryColumn && primaryTable.headers.includes(params.preferredCategoryColumn)
      ? params.preferredCategoryColumn
      : categoricalCandidate?.name) ?? null;

  const catIdx = categoryColumn ? primaryTable.headers.indexOf(categoryColumn) : -1;
  const catCounts = new Map<string, number>();
  if (catIdx >= 0) {
    for (const row of primaryTable.rows) {
      const label = (row[catIdx] ?? '').trim() || '(Kosong)';
      catCounts.set(label, (catCounts.get(label) ?? 0) + 1);
    }
  }
  const categoryDistribution: CategoryShare[] = Array.from(catCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      percentage:
        primaryTable.rows.length > 0
          ? roundTo((count / primaryTable.rows.length) * 100, 1)
          : 0
    }))
    .sort((a, b) => b.count - a.count);

  const totalRowsAll = fileSummaries.reduce((acc, f) => acc + f.rowCount, 0);
  const totalHeadersAll = fileSummaries.reduce((acc, f) => acc + f.columnCount, 0);
  const completenessPctAll =
    totalCellsAll > 0
      ? roundTo(((totalCellsAll - totalMissingCellsAll) / totalCellsAll) * 100, 1)
      : 100;
  const avgCompletenessPct =
    allColumnsRows.length > 0
      ? roundTo(
          allColumnsRows.reduce((acc, r) => acc + r['Completeness_%'], 0) / allColumnsRows.length,
          2
        )
      : 100;

  const hardRows = anomaliesAudit.filter((a) => a.flag_category === 'Hard Anomaly / Data Error');
  const softRows = anomaliesAudit.filter((a) => a.flag_category === 'Soft Variance / Formatting');
  const uniqueHardRowKeys = new Set(hardRows.map((r) => `${r.source_file}:${r.csv_row_num}`));
  const uniqueSoftRowKeys = new Set(softRows.map((r) => `${r.source_file}:${r.csv_row_num}`));

  const issueColumnsCount = allColumnsRows.filter((c) => c.Profile_Status === 'Issue Found').length;
  const cleanColumnsCount = allColumnsRows.length - issueColumnsCount;

  const penalty =
    totalMissingCellsAll * 1.6 +
    totalDuplicateRowsAll * 4.5 +
    totalInvalidCalendarDateAll * 5.0 +
    totalUnmatchedReferenceAll * 5.0 +
    hardPriceErrorCount * 4.0 +
    totalTotalMismatchCount * 4.0 +
    totalDateFormatMismatchAll * 2.0 +
    softPriceVarianceCount * 1.2 +
    outlierValues.length * 1.2;
  const healthScorePct = Math.max(42, Math.min(100, Math.round(100 - penalty)));
  const statusLabel =
    healthScorePct >= 90
      ? 'Siap Pakai (Bersih)'
      : healthScorePct >= 70
        ? 'Perlu Pembersihan Ringan'
        : 'Perlu Audit & Perbaikan Data';

  const topCat = categoryDistribution[0];
  const highlights: string[] = [
    parsedTables.length > 1
      ? `${parsedTables.length} file CSV (${totalRowsAll} baris × ${totalHeadersAll} kolom) berhasil diaudit & divalidasi silang.`
      : `${primaryTable.rows.length} baris × ${primaryTable.headers.length} kolom terbaca dengan pemisah ${primaryTable.delimiterLabel}.`,
    `Rata-rata completeness ${avgCompletenessPct}% (${totalMissingCellsAll} sel kosong, ${totalDuplicateRowsAll} baris duplikat).`,
    topCat && categoryColumn
      ? `Kategori dominan (${categoryColumn}): ${topCat.label} (${topCat.percentage}% dari baris).`
      : 'Struktur kolom teks berhasil dipetakan.',
    linkPlan.enabled
      ? `Relasi ${linkPlan.joinKey}: ${totalUnmatchedReferenceAll} tidak terdaftar, ${totalPriceMismatchCount} selisih harga terhadap master.`
      : numericColumn
        ? outlierValues.length > 0
          ? `Terdeteksi ${outlierValues.length} outlier pada ${numericColumn} (maks ${max.toLocaleString('id-ID')}).`
          : `Sebaran ${numericColumn} stabil tanpa outlier ekstrem.`
        : 'Tidak ada kolom numerik untuk analisis statistik.'
  ];

  const recommendedAction =
    hardRows.length > 0
      ? `Prioritaskan perbaikan ${uniqueHardRowKeys.size} baris Hard Anomaly (missing value, duplikat, referensi ${linkPlan.joinKey ?? 'master'}, atau tanggal tidak valid), lalu standarkan ${uniqueSoftRowKeys.size} baris variasi format.`
      : softRows.length > 0
        ? `Rapikan ${uniqueSoftRowKeys.size} baris variasi format/spasi sebelum pelaporan.`
        : 'Seluruh kolom berstatus Clean dan siap dipakai untuk analisis lanjutan.';

  const combinedDisplayName =
    params.displayFileName ?? parsedTables.map((t) => t.fileName).join(' + ');

  return {
    datasetId: params.datasetId,
    fileName: combinedDisplayName,
    encoding: primaryTable.encoding,
    isMultiFile: parsedTables.length > 1,
    files: fileSummaries,
    crossTable: {
      enabled: linkPlan.enabled,
      transactionFile: parsedTables[linkPlan.transactionTableIdx]?.fileName ?? '',
      masterFile:
        linkPlan.masterTableIdx >= 0 ? parsedTables[linkPlan.masterTableIdx]?.fileName ?? '' : '',
      joinKey: linkPlan.joinKey,
      unmatchedKeyCount: totalUnmatchedReferenceAll,
      unmatchedKeySamples: Array.from(unmatchedKeySamples),
      priceMismatchCount: totalPriceMismatchCount,
      totalMismatchCount: totalTotalMismatchCount,
      softPriceVarianceCount,
      hardPriceErrorCount
    },
    reportSummary: {
      totalFiles: parsedTables.length,
      totalRows: totalRowsAll,
      totalColumnsProfiled: allColumnsRows.length,
      avgCompletenessPct,
      issueColumnsCount,
      cleanColumnsCount,
      hardAnomalyCount: hardRows.length,
      hardAnomalyRowCount: uniqueHardRowKeys.size,
      softVarianceCount: softRows.length,
      softVarianceRowCount: uniqueSoftRowKeys.size
    },
    allColumns: allColumnsRows,
    categoricalDistributions,
    anomaliesAudit,
    parser: {
      delimiter: primaryTable.delimiter,
      delimiterLabel: primaryTable.delimiterLabel,
      headerCount: parsedTables.length > 1 ? totalHeadersAll : primaryTable.headers.length,
      rowCount: parsedTables.length > 1 ? totalRowsAll : primaryTable.rows.length,
      headers: primaryTable.headers,
      malformedRowCount: fileSummaries.reduce((acc, f) => acc + f.malformedRowCount, 0),
      samplePreview: primaryTable.samplePreview
    },
    quality: {
      totalCells: totalCellsAll,
      missingCells: totalMissingCellsAll,
      completenessPct: completenessPctAll,
      duplicateRows: totalDuplicateRowsAll,
      dateFormatMismatchCount: totalDateFormatMismatchAll,
      invalidCalendarDateCount: totalInvalidCalendarDateAll,
      unmatchedReferenceCount: totalUnmatchedReferenceAll,
      columnProfiles: allColumnProfiles,
      flaggedIssues: allFlaggedIssues
    },
    stats: {
      numericColumn,
      min,
      max,
      mean,
      median,
      stdDev,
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

export function profileRawCsv(params: {
  datasetId: string;
  fileName: string;
  csvText: string;
  encoding?: string;
  preferredNumericColumn?: string;
  preferredCategoryColumn?: string;
}): CsvProfileResult {
  return profileMultipleCsvFiles({
    datasetId: params.datasetId,
    displayFileName: params.fileName,
    files: [
      {
        fileName: params.fileName,
        csvText: params.csvText,
        encoding: params.encoding
      }
    ],
    preferredNumericColumn: params.preferredNumericColumn,
    preferredCategoryColumn: params.preferredCategoryColumn
  });
}

export function profileCsvDataset(dataset: SampleDataset): CsvProfileResult {
  if (dataset.files && dataset.files.length > 0) {
    return profileMultipleCsvFiles({
      datasetId: dataset.id,
      displayFileName: dataset.fileName,
      files: dataset.files,
      preferredNumericColumn: dataset.numericColumn,
      preferredCategoryColumn: dataset.categoryColumn
    });
  }
  return profileRawCsv({
    datasetId: dataset.id,
    fileName: dataset.fileName,
    csvText: dataset.csvText,
    encoding: dataset.encoding,
    preferredNumericColumn: dataset.numericColumn,
    preferredCategoryColumn: dataset.categoryColumn
  });
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function getTypeLabelId(inferredType: ColumnProfile['inferredType']): string {
  switch (inferredType) {
    case 'number':
      return 'Numeric';
    case 'date':
      return 'Text / String';
    case 'string':
      return 'Text / String';
  }
}

export type ReportSheetKey =
  | 'Profiling_Summary'
  | 'Profiling_All_Columns'
  | 'Categorical_Distributions'
  | 'Anomalies_Audit';

export function buildProfilingReportCsv(
  profile: CsvProfileResult,
  sheet: ReportSheetKey = 'Profiling_All_Columns'
): string {
  let header: string[] = [];
  let rows: Array<Array<string | number | null>> = [];

  if (sheet === 'Categorical_Distributions') {
    header = [
      'Source_File',
      'Column_Name',
      'Raw_Value',
      'Normalized_Value',
      'Frequency',
      'Percentage_%'
    ];
    rows = profile.categoricalDistributions.map((r) => [
      r.Source_File,
      r.Column_Name,
      r.Raw_Value,
      r.Normalized_Value,
      r.Frequency,
      r['Percentage_%']
    ]);
  } else if (sheet === 'Anomalies_Audit') {
    header = [
      'Source_File',
      'csv_row_num',
      'record_id',
      'column_name',
      'raw_value',
      'master_reference',
      'flag_category',
      'findings'
    ];
    rows = profile.anomaliesAudit.map((r) => [
      r.source_file,
      r.csv_row_num,
      r.record_id,
      r.column_name,
      r.raw_value,
      r.master_reference,
      r.flag_category,
      r.findings
    ]);
  } else {
    // Profiling_All_Columns (and default for Profiling_Summary)
    header = [
      'Source_File',
      'Table_Name',
      'Column_Name',
      'Data_Type',
      'Total_Rows',
      'Non_Missing_Rows',
      'Missing_Rows',
      'Completeness_%',
      'Distinct_Values',
      'Uniqueness_%',
      'Min_Value',
      'Max_Value',
      'Mean',
      'Median',
      'Std_Dev',
      'Zero_Count',
      'Negative_Count',
      'Top_Value',
      'Top_Value_Freq',
      'Profile_Status',
      'Findings_Notes'
    ];
    rows = profile.allColumns.map((col) => [
      col.Source_File,
      col.Table_Name,
      col.Column_Name,
      col.Data_Type,
      col.Total_Rows,
      col.Non_Missing_Rows,
      col.Missing_Rows,
      col['Completeness_%'],
      col.Distinct_Values,
      col['Uniqueness_%'],
      col.Min_Value,
      col.Max_Value,
      col.Mean,
      col.Median,
      col.Std_Dev,
      col.Zero_Count,
      col.Negative_Count,
      col.Top_Value,
      col.Top_Value_Freq,
      col.Profile_Status,
      col.Findings_Notes
    ]);
  }

  const lines = [
    header.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(','))
  ];

  return `\uFEFF${lines.join('\n')}\n`;
}

export function buildProfilingWorkbook(profile: CsvProfileResult): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // 1. Profiling_Summary sheet
  const summaryRows: Array<Array<string | number>> = [
    ['LAPORAN DATA PROFILING — MINI DATA PROFILING OFFICE'],
    ['Dataset', profile.fileName],
    ['Status Kesehatan Data', `${profile.summary.healthScorePct}% (${profile.summary.statusLabel})`],
    ['Rekomendasi', profile.summary.recommendedAction],
    [],
    ['RINGKASAN KPI UTAMA', 'Nilai'],
    ['Total File Diproses', profile.reportSummary.totalFiles],
    ['Total Baris Data', profile.reportSummary.totalRows],
    ['Total Kolom Terprofil', profile.reportSummary.totalColumnsProfiled],
    ['Rata-rata Completeness (%)', profile.reportSummary.avgCompletenessPct],
    ['Kolom Clean', profile.reportSummary.cleanColumnsCount],
    ['Kolom Issue Found', profile.reportSummary.issueColumnsCount],
    ['Hard Anomaly Rows (Baris / Temuan)', `${profile.reportSummary.hardAnomalyRowCount} baris (${profile.reportSummary.hardAnomalyCount} temuan)`],
    ['Soft Variance Rows (Baris / Temuan)', `${profile.reportSummary.softVarianceRowCount} baris (${profile.reportSummary.softVarianceCount} temuan)`],
    [],
    ['RINGKASAN PER FILE', 'Nama Tabel', 'Peran', 'Delimiter', 'Total Baris', 'Total Kolom', 'Completeness (%)', 'Baris Duplikat'],
    ...profile.files.map((f) => [
      f.fileName,
      f.tableName,
      f.role === 'master' ? 'Referensi / Master' : f.role === 'transaction' ? 'Transaksi' : 'Tunggal',
      f.delimiterLabel,
      f.rowCount,
      f.columnCount,
      f.completenessPct,
      f.duplicateRows
    ]),
    [],
    ['RINGKASAN KOLOM', 'File Sumber', 'Tipe Data', 'Completeness (%)', 'Distinct', 'Profile_Status', 'Findings_Notes'],
    ...profile.allColumns.map((c) => [
      c.Column_Name,
      c.Source_File,
      c.Data_Type,
      c['Completeness_%'],
      c.Distinct_Values,
      c.Profile_Status,
      c.Findings_Notes
    ])
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [
    { wch: 30 },
    { wch: 24 },
    { wch: 20 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 52 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Profiling_Summary');

  // 2. Profiling_All_Columns sheet (21 exact columns)
  const wsAllCols = XLSX.utils.json_to_sheet(
    profile.allColumns.map((c) => ({
      Source_File: c.Source_File,
      Table_Name: c.Table_Name,
      Column_Name: c.Column_Name,
      Data_Type: c.Data_Type,
      Total_Rows: c.Total_Rows,
      Non_Missing_Rows: c.Non_Missing_Rows,
      Missing_Rows: c.Missing_Rows,
      'Completeness_%': c['Completeness_%'],
      Distinct_Values: c.Distinct_Values,
      'Uniqueness_%': c['Uniqueness_%'],
      Min_Value: c.Min_Value,
      Max_Value: c.Max_Value,
      Mean: c.Mean,
      Median: c.Median,
      Std_Dev: c.Std_Dev,
      Zero_Count: c.Zero_Count,
      Negative_Count: c.Negative_Count,
      Top_Value: c.Top_Value,
      Top_Value_Freq: c.Top_Value_Freq,
      Profile_Status: c.Profile_Status,
      Findings_Notes: c.Findings_Notes
    }))
  );
  wsAllCols['!cols'] = [
    { wch: 22 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 11 },
    { wch: 16 },
    { wch: 13 },
    { wch: 15 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 11 },
    { wch: 14 },
    { wch: 22 },
    { wch: 14 },
    { wch: 14 },
    { wch: 54 }
  ];
  XLSX.utils.book_append_sheet(wb, wsAllCols, 'Profiling_All_Columns');

  // 3. Categorical_Distributions sheet (6 exact columns)
  const catData =
    profile.categoricalDistributions.length > 0
      ? profile.categoricalDistributions
      : [
          {
            Source_File: profile.fileName,
            Column_Name: '-',
            Raw_Value: '(Tidak ada kolom kategorikal)',
            Normalized_Value: '-',
            Frequency: 0,
            'Percentage_%': 0
          }
        ];
  const wsCat = XLSX.utils.json_to_sheet(catData);
  wsCat['!cols'] = [
    { wch: 22 },
    { wch: 18 },
    { wch: 26 },
    { wch: 24 },
    { wch: 12 },
    { wch: 14 }
  ];
  XLSX.utils.book_append_sheet(wb, wsCat, 'Categorical_Distributions');

  // 4. Anomalies_Audit sheet
  const anomalyData =
    profile.anomaliesAudit.length > 0
      ? profile.anomaliesAudit.map((a) => ({
          Source_File: a.source_file,
          csv_row_num: a.csv_row_num,
          record_id: a.record_id,
          column_name: a.column_name,
          raw_value: a.raw_value,
          master_reference: a.master_reference,
          flag_category: a.flag_category,
          findings: a.findings
        }))
      : [
          {
            Source_File: profile.fileName,
            csv_row_num: '-',
            record_id: '-',
            column_name: '-',
            raw_value: '-',
            master_reference: '-',
            flag_category: 'Clean',
            findings: 'Tidak ditemukan anomali baris.'
          }
        ];
  const wsAnom = XLSX.utils.json_to_sheet(anomalyData);
  wsAnom['!cols'] = [
    { wch: 20 },
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
    { wch: 28 },
    { wch: 28 },
    { wch: 58 }
  ];
  XLSX.utils.book_append_sheet(wb, wsAnom, 'Anomalies_Audit');

  return wb;
}

export function buildProfilingWorkbookBytes(profile: CsvProfileResult): Uint8Array {
  const wb = buildProfilingWorkbook(profile);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
}
