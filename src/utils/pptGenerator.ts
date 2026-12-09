import PptxGenJS from 'pptxgenjs';
import type { CsvProfileResult, PptWorkerId, WorkerLiveState } from './csvProfiler';

export type PptDesignStyle = 'editorial_clean' | 'warm_executive' | 'modern_visual';

export interface PptWorkerRoleMetadata {
  id: PptWorkerId;
  stepNumber: number; // 5, 6, 7 across the 2-story office
  stageNumber: number; // 1, 2, 3 inside Floor 2 studio
  title: string;
  shortLabel: string;
  sidebarSummary: string;
  accentColor: string;
  primaryDuty: string;
  checkExamples: string[];
}

export const PPT_WORKER_ROLES: PptWorkerRoleMetadata[] = [
  {
    id: 'architect',
    stepNumber: 5,
    stageNumber: 1,
    title: 'Storyline Architect',
    shortLabel: 'Storyline',
    sidebarSummary: 'Alur narasi, struktur bab & judul slide',
    accentColor: '#D96B43',
    primaryDuty:
      'Merancang kerangka alur presentasi dari ringkasan hasil profiling CSV atau brief topik baru, menentukan urutan pesan inti, serta menulis judul slide yang tajam.',
    checkExamples: [
      'Susun alur pembuka, temuan inti & penutup rekomendasi',
      'Kelompokkan poin temuan agar setiap slide fokus pada 1 pesan',
      'Siapkan catatan presenter (speaker notes) untuk tiap slide'
    ]
  },
  {
    id: 'designer',
    stepNumber: 6,
    stageNumber: 2,
    title: 'Slide Designer',
    shortLabel: 'Designer',
    sidebarSummary: 'Tata letak, tipografi & palet kreatif',
    accentColor: '#3D8B80',
    primaryDuty:
      'Mengatur variasi komposisi layout slide (cover, kartu KPI, pemisahan dua kolom, dan sorotan temuan), memilih palet warna harmonis, serta menjaga hierarki tipografi.',
    checkExamples: [
      'Terapkan gaya visual Editorial Clean, Warm Executive, atau Modern Visual',
      'Pastikan variasi layout antar-slide tidak monoton',
      'Jaga ruang napas, kontras teks & keterbacaan kartu ringkasan'
    ]
  },
  {
    id: 'crafter',
    stepNumber: 7,
    stageNumber: 3,
    title: 'Visual & Chart Crafter',
    shortLabel: 'Charts',
    sidebarSummary: 'Grafik batang, indikator & ilustrasi data',
    accentColor: '#6A67B8',
    primaryDuty:
      'Mengubah angka kelengkapan, distribusi kategori, dan temuan anomali menjadi grafik visual yang ringkas serta mengemas deck akhir ke format .pptx dan .html.',
    checkExamples: [
      'Konversi distribusi & skor kualitas menjadi grafik visual',
      'Soroti selisih Hard Anomaly vs Soft Variance secara visual',
      'Kompilasi berkas presentasi ke .pptx (PptxGenJS) & .html'
    ]
  }
];

export interface PptStyleTheme {
  id: PptDesignStyle;
  label: string;
  description: string;
  bgHex: string;
  surfaceHex: string;
  borderHex: string;
  primaryHex: string;
  accentHex: string;
  secondaryHex: string;
  textHex: string;
  mutedHex: string;
  chartPalette: string[];
}

export const PPT_STYLE_THEMES: Record<PptDesignStyle, PptStyleTheme> = {
  editorial_clean: {
    id: 'editorial_clean',
    label: 'Editorial Clean',
    description: 'Latar kertas hangat, tipografi tegas & aksen terakota rapi',
    bgHex: '#FCF9F3',
    surfaceHex: '#F3EDE2',
    borderHex: '#DFD4C4',
    primaryHex: '#2C2621',
    accentHex: '#C87D4B',
    secondaryHex: '#4F7CAC',
    textHex: '#2C2621',
    mutedHex: '#6B5F55',
    chartPalette: ['#C87D4B', '#5B8A72', '#4F7CAC', '#9C6B98', '#D99E4E']
  },
  warm_executive: {
    id: 'warm_executive',
    label: 'Warm Executive',
    description: 'Nuansa sage gelap & kuningan berwibawa untuk rapat pimpinan',
    bgHex: '#F7F5EF',
    surfaceHex: '#EBF0EC',
    borderHex: '#C9D6CE',
    primaryHex: '#263934',
    accentHex: '#C59348',
    secondaryHex: '#3D8B80',
    textHex: '#212A27',
    mutedHex: '#596762',
    chartPalette: ['#354B45', '#C59348', '#3D8B80', '#D96B43', '#6A67B8']
  },
  modern_visual: {
    id: 'modern_visual',
    label: 'Modern Visual',
    description: 'Kontras studio kontemporer dengan aksen indigo & teal cerah',
    bgHex: '#F7F8FC',
    surfaceHex: '#ECEEF8',
    borderHex: '#D2D6EB',
    primaryHex: '#282B47',
    accentHex: '#6A67B8',
    secondaryHex: '#3D8B80',
    textHex: '#23263B',
    mutedHex: '#61657F',
    chartPalette: ['#6A67B8', '#3D8B80', '#D96B43', '#4F7CAC', '#C59348']
  }
};

export interface PptBriefInput {
  title: string;
  notes: string;
  slideCount: number;
  style: PptDesignStyle;
  audience?: string;
}

export type SlideLayoutType =
  | 'hero_cover'
  | 'kpi_overview'
  | 'bar_chart_insights'
  | 'issue_breakdown'
  | 'anomaly_highlights'
  | 'bullet_split'
  | 'closing_roadmap';

export interface SlideKpiItem {
  label: string;
  value: string;
  hint?: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
}

export interface SlideBarItem {
  label: string;
  value: number;
  displayValue: string;
  accent?: string;
}

export interface SlideChartData {
  title: string;
  unit?: string;
  bars: SlideBarItem[];
}

export interface GeneratedSlide {
  index: number;
  layout: SlideLayoutType;
  kicker: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  kpis?: SlideKpiItem[];
  chart?: SlideChartData;
  callout?: {
    label: string;
    text: string;
    tone?: 'neutral' | 'warn' | 'good';
  };
  speakerNotes: string;
}

export interface GeneratedPptDeck {
  id: string;
  source: 'profiling' | 'brief';
  sourceLabel: string;
  title: string;
  subtitle: string;
  style: PptDesignStyle;
  generatedAtIso: string;
  slides: GeneratedSlide[];
}

export type PptWorkerStatesMap = Record<PptWorkerId, WorkerLiveState>;

function clampSlideCount(count: number): number {
  if (!Number.isFinite(count)) return 5;
  return Math.max(3, Math.min(8, Math.round(count)));
}

function truncateText(text: string | null | undefined, maxLen: number): string {
  const clean = (text ?? '').trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export function generateDeckFromProfile(
  profile: CsvProfileResult,
  options?: {
    style?: PptDesignStyle;
    customTitle?: string;
    slideCount?: number;
  }
): GeneratedPptDeck {
  const style: PptDesignStyle = options?.style ?? 'warm_executive';
  const theme = PPT_STYLE_THEMES[style];
  const requestedCount = clampSlideCount(options?.slideCount ?? 6);
  const { reportSummary, quality, stats, summary, crossTable, allColumns, anomaliesAudit } = profile;

  const title =
    options?.customTitle?.trim() ||
    `Audit Kualitas Data: ${profile.files.map((f) => f.tableName).join(' & ') || profile.fileName}`;
  const subtitle = `${reportSummary.totalRows.toLocaleString('id-ID')} baris · ${reportSummary.totalColumnsProfiled} kolom · Skor Kesehatan ${summary.healthScorePct}%`;

  const issueColumns = allColumns.filter((c) => c.Profile_Status === 'Issue Found');
  const cleanColumns = allColumns.filter((c) => c.Profile_Status === 'Clean');
  const avgUniquenessPct =
    allColumns.length > 0
      ? Math.round(
          (allColumns.reduce((acc, c) => acc + c['Uniqueness_%'], 0) / allColumns.length) * 10
        ) / 10
      : 0;

  const categoryBars: SlideBarItem[] =
    stats.categoryDistribution.length > 0
      ? stats.categoryDistribution.slice(0, 5).map((cat, idx) => ({
          label: truncateText(cat.label, 18),
          value: cat.percentage,
          displayValue: `${cat.count} (${cat.percentage}%)`,
          accent: theme.chartPalette[idx % theme.chartPalette.length]
        }))
      : allColumns.slice(0, 5).map((col, idx) => ({
          label: truncateText(col.Column_Name, 18),
          value: col['Completeness_%'],
          displayValue: `${col['Completeness_%']}%`,
          accent: theme.chartPalette[idx % theme.chartPalette.length]
        }));

  const completenessBars: SlideBarItem[] = [...allColumns]
    .sort((a, b) => a['Completeness_%'] - b['Completeness_%'])
    .slice(0, 5)
    .map((col, idx) => ({
      label: truncateText(col.Column_Name, 18),
      value: col['Completeness_%'],
      displayValue: `${col['Completeness_%']}%`,
      accent:
        col['Completeness_%'] < 95
          ? '#D96B43'
          : theme.chartPalette[idx % theme.chartPalette.length]
    }));

  const chartBars =
    stats.categoryDistribution.length > 0 ? categoryBars : completenessBars;
  const chartTitle =
    stats.categoryDistribution.length > 0 && stats.categoryColumn
      ? `Distribusi ${stats.categoryColumn} (%)`
      : 'Kelengkapan Kolom Terendah (%)';

  const remediationSteps: string[] = [];
  if (quality.invalidCalendarDateCount > 0 || quality.dateFormatMismatchCount > 0) {
    remediationSteps.push(
      `Standarisasi ${quality.dateFormatMismatchCount} format tanggal ke ISO YYYY-MM-DD dan perbaiki ${quality.invalidCalendarDateCount} tanggal kalender tidak valid.`
    );
  }
  if (quality.duplicateRows > 0) {
    remediationSteps.push(
      `Lakukan deduplikasi pada ${quality.duplicateRows} baris duplikat sebelum proses agregasi laporan.`
    );
  }
  if (crossTable.enabled && (crossTable.unmatchedKeyCount > 0 || crossTable.priceMismatchCount > 0)) {
    remediationSteps.push(
      `Rekonsiliasi ${crossTable.unmatchedKeyCount} kunci ${crossTable.joinKey} tak terdaftar dan ${crossTable.priceMismatchCount} selisih harga terhadap tabel master.`
    );
  }
  if (quality.missingCells > 0) {
    remediationSteps.push(
      `Lengkapi atau tandai ${quality.missingCells} sel kosong pada kolom kritikal agar kelengkapan meningkat dari ${reportSummary.avgCompletenessPct}%.`
    );
  }
  if (remediationSteps.length < 3) {
    remediationSteps.push(summary.recommendedAction);
    remediationSteps.push(
      'Tetapkan aturan validasi skema otomatis sebelum file CSV berikutnya masuk ke pipeline.'
    );
  }

  const allSlideTemplates: Omit<GeneratedSlide, 'index'>[] = [
    {
      layout: 'hero_cover',
      kicker: 'RINGKASAN EKSEKUTIF STUDIO PPT',
      title,
      subtitle: `Hasil delegasi otomatis dari ${profile.fileName} (${profile.parser.delimiterLabel} · ${profile.encoding})`,
      bullets: [
        `Dataset terdiri dari ${reportSummary.totalRows.toLocaleString('id-ID')} baris dan ${reportSummary.totalColumnsProfiled} kolom teraudit.`,
        `${cleanColumns.length} kolom berstatus Clean dan ${issueColumns.length} kolom memerlukan perhatian.`,
        `Status Profil Keseluruhan: ${summary.statusLabel}.`
      ],
      kpis: [
        {
          label: 'Skor Kesehatan',
          value: `${summary.healthScorePct}%`,
          hint: summary.statusLabel,
          tone: summary.healthScorePct >= 85 ? 'good' : 'warn'
        },
        {
          label: 'Rata-rata Completeness',
          value: `${reportSummary.avgCompletenessPct}%`,
          hint: `${quality.missingCells} sel kosong`,
          tone: reportSummary.avgCompletenessPct >= 95 ? 'good' : 'warn'
        },
        {
          label: 'Anomali Audit',
          value: `${reportSummary.hardAnomalyRowCount + reportSummary.softVarianceRowCount} baris`,
          hint: `${reportSummary.hardAnomalyRowCount} Hard · ${reportSummary.softVarianceRowCount} Soft`,
          tone: reportSummary.hardAnomalyRowCount > 0 ? 'bad' : 'good'
        }
      ],
      speakerNotes: `Slide pembuka merangkum hasil profiling untuk ${profile.fileName}. Skor kesehatan saat ini berada di ${summary.healthScorePct}% dengan ${reportSummary.totalColumnsProfiled} kolom diperiksa.`
    },
    {
      layout: 'kpi_overview',
      kicker: '01 · POTRET KUALITAS DATA',
      title: 'Indikator Utama Kelengkapan & Integritas',
      subtitle: 'Ringkasan metrik hasil kerja Parser, Inspector, Analyst, dan Summary Builder',
      kpis: [
        {
          label: 'Total Baris',
          value: reportSummary.totalRows.toLocaleString('id-ID'),
          hint: `${profile.files.length} file CSV`,
          tone: 'neutral'
        },
        {
          label: 'Kolom Clean',
          value: `${cleanColumns.length}/${reportSummary.totalColumnsProfiled}`,
          hint: `${issueColumns.length} kolom ada temuan`,
          tone: issueColumns.length === 0 ? 'good' : 'warn'
        },
        {
          label: 'Baris Duplikat',
          value: `${quality.duplicateRows}`,
          hint: quality.duplicateRows > 0 ? 'Perlu deduplikasi' : 'Bebas duplikat',
          tone: quality.duplicateRows > 0 ? 'bad' : 'good'
        },
        {
          label: 'Hard Anomaly',
          value: `${reportSummary.hardAnomalyRowCount}`,
          hint: 'Kesalahan data kritikal',
          tone: reportSummary.hardAnomalyRowCount > 0 ? 'bad' : 'good'
        }
      ],
      bullets:
        summary.highlights.length > 0
          ? summary.highlights.slice(0, 4)
          : ['Seluruh kolom telah diaudit kelengkapan, keunikan, tipe data, dan konsistensi nilainya.'],
      callout: {
        label: 'Kesimpulan Audit',
        text: summary.recommendedAction,
        tone: reportSummary.hardAnomalyRowCount > 0 ? 'warn' : 'good'
      },
      speakerNotes:
        'Gunakan slide ini untuk memberi gambaran cepat kepada pemangku kepentingan mengenai rasio kolom bersih vs bermasalah serta tingkat duplikasi.'
    },
    {
      layout: 'bar_chart_insights',
      kicker: '02 · ANALISIS VISUAL & DISTRIBUSI',
      title:
        stats.categoryDistribution.length > 0
          ? `Pola Distribusi & Statistik ${stats.numericColumn ?? 'Dataset'}`
          : 'Profil Kelengkapan Kolom Utama',
      subtitle: stats.numericColumn
        ? `Mean ${stats.mean.toLocaleString('id-ID')} · Median ${stats.median.toLocaleString('id-ID')} · Min–Max ${stats.min.toLocaleString('id-ID')}–${stats.max.toLocaleString('id-ID')}`
        : 'Perbandingan persentase sel terisi pada kolom dataset',
      chart: {
        title: chartTitle,
        unit: '%',
        bars: chartBars
      },
      bullets: [
        stats.numericColumn
          ? `Rentang ${stats.numericColumn}: ${stats.min.toLocaleString('id-ID')} hingga ${stats.max.toLocaleString('id-ID')} (Std Dev ${stats.stdDev.toLocaleString('id-ID')}).`
          : `Rata-rata keunikan nilai (uniqueness) seluruh kolom adalah ${avgUniquenessPct}%.`,
        stats.outlierValues.length > 0
          ? `Terdeteksi ${stats.outlierValues.length} nilai outlier IQR di atas batas ${stats.iqrUpperFence.toLocaleString('id-ID')}.`
          : 'Tidak ditemukan lonjakan outlier numerik ekstrem di atas batas IQR.',
        crossTable.enabled
          ? `Validasi silang master (${crossTable.joinKey}): ${crossTable.unmatchedKeyCount} kunci tidak cocok, ${crossTable.priceMismatchCount} selisih harga.`
          : `Total sel kosong terdeteksi sebanyak ${quality.missingCells} sel di seluruh tabel.`
      ],
      speakerNotes:
        'Visual & Chart Crafter menyoroti distribusi dominan dan sebaran statistik numerik untuk memudahkan identifikasi konsentrasi transaksi atau celah kelengkapan.'
    },
    {
      layout: 'issue_breakdown',
      kicker: '03 · KOLOM PRIORITAS PERBAIKAN',
      title:
        issueColumns.length > 0
          ? `${issueColumns.length} Kolom dengan Temuan Kualitas`
          : 'Seluruh Kolom Lolos Pemeriksaan Kualitas',
      subtitle: 'Rincian catatan temuan dari lembar Profiling_All_Columns',
      bullets:
        issueColumns.length > 0
          ? issueColumns.slice(0, 5).map(
              (col) =>
                `${col.Column_Name} (${col.Source_File}): ${col['Completeness_%']}% lengkap — ${truncateText(col.Findings_Notes, 105)}`
            )
          : cleanColumns.slice(0, 4).map(
              (col) =>
                `${col.Column_Name} (${col.Data_Type}): ${col['Completeness_%']}% lengkap · ${col.Distinct_Values} nilai unik`
            ),
      callout: {
        label: crossTable.enabled ? 'Audit Relasi Antar-Tabel' : 'Ringkasan Kelengkapan',
        text: crossTable.enabled
          ? `${crossTable.transactionFile} vs ${crossTable.masterFile}: ${crossTable.unmatchedKeyCount} referensi ${crossTable.joinKey} tak ditemukan, ${crossTable.priceMismatchCount} harga berbeda, ${crossTable.totalMismatchCount} total baris tidak sinkron.`
          : `${cleanColumns.length} dari ${reportSummary.totalColumnsProfiled} kolom berstatus Clean tanpa sel kosong maupun anomali format.`,
        tone: issueColumns.length > 0 ? 'warn' : 'good'
      },
      speakerNotes:
        'Slide ini merinci kolom spesifik yang memicu status Issue Found beserta catatan temuannya sehingga tim teknis bisa langsung menindaklanjuti.'
    },
    {
      layout: 'anomaly_highlights',
      kicker: '04 · KLASIFIKASI ANOMALI BARIS',
      title: 'Hard Anomaly vs Soft Variance',
      subtitle: 'Pemisahan kesalahan data keras dan variasi penulisan/format',
      kpis: [
        {
          label: 'Hard Anomaly / Error',
          value: `${reportSummary.hardAnomalyRowCount} temuan`,
          hint: 'Nilai kosong, duplikat, harga/kunci invalid',
          tone: reportSummary.hardAnomalyRowCount > 0 ? 'bad' : 'good'
        },
        {
          label: 'Soft Variance / Format',
          value: `${reportSummary.softVarianceRowCount} temuan`,
          hint: 'Variasi spasi, kapitalisasi, format tanggal',
          tone: reportSummary.softVarianceRowCount > 0 ? 'warn' : 'good'
        }
      ],
      bullets:
        anomaliesAudit.length > 0
          ? anomaliesAudit.slice(0, 4).map(
              (item) =>
                `[${item.flag_category === 'Hard Anomaly / Data Error' ? 'HARD' : 'SOFT'}] Baris ${item.csv_row_num} (${item.column_name}): ${truncateText(item.findings, 96)}`
            )
          : ['Tidak ada baris anomali yang tercatat pada lembar Anomalies_Audit.'],
      speakerNotes:
        'Tekankan perbedaan antara Hard Anomaly yang wajib dikoreksi sebelum pelaporan keuangan/operasional dengan Soft Variance yang cukup dinormalisasi.'
    },
    {
      layout: 'closing_roadmap',
      kicker: '05 · RENCANA TINDAK LANJUT',
      title: 'Langkah Pembersihan & Tata Kelola Data',
      subtitle: 'Rekomendasi terprioritas untuk meningkatkan skor kesehatan data menuju >95%',
      bullets: remediationSteps.slice(0, 4),
      callout: {
        label: 'Target Berikutnya',
        text: 'Setelah perbaikan pada daftar prioritas dilakukan, unggah ulang CSV ke Lantai 1 untuk memverifikasi kenaikan Skor Kesehatan.',
        tone: 'good'
      },
      speakerNotes:
        'Tutup presentasi dengan menyepakati pemilik tugas dan jadwal pembersihan untuk setiap poin rekomendasi.'
    }
  ];

  // Respect requested slideCount (3..8)
  let selectedTemplates = allSlideTemplates;
  if (requestedCount < allSlideTemplates.length) {
    selectedTemplates = [
      allSlideTemplates[0],
      ...allSlideTemplates.slice(1, requestedCount - 1),
      allSlideTemplates[allSlideTemplates.length - 1]
    ];
  } else if (requestedCount > allSlideTemplates.length) {
    selectedTemplates = [...allSlideTemplates];
    while (selectedTemplates.length < requestedCount) {
      selectedTemplates.splice(selectedTemplates.length - 1, 0, {
        layout: 'bullet_split',
        kicker: `0${selectedTemplates.length} · CATATAN KOLOM TAMBAHAN`,
        title: 'Ringkasan Tipe Data & Keunikan Kolom',
        subtitle: 'Cakupan struktur skema dari Profiling_All_Columns',
        bullets: allColumns
          .slice(0, 5)
          .map(
            (c) =>
              `${c.Column_Name}: ${c.Data_Type} · Uniqueness ${c['Uniqueness_%']}% · Top "${truncateText(c.Top_Value || '-', 18)}"`
          ),
        speakerNotes: 'Slide tambahan yang menampilkan ringkasan tipe data dan keunikan nilai tiap kolom.'
      });
    }
  }

  return {
    id: `deck_prof_${Date.now()}`,
    source: 'profiling',
    sourceLabel: profile.fileName,
    title,
    subtitle,
    style,
    generatedAtIso: new Date().toISOString(),
    slides: selectedTemplates.map((s, idx) => ({
      ...s,
      index: idx + 1
    }))
  };
}

function parseBriefPoints(notes: string): string[] {
  const rawLines = notes
    .split(/\r?\n|;|•/g)
    .map((line) => line.replace(/^\s*[-*\d.)]+\s*/, '').trim())
    .filter((line) => line.length > 0);

  if (rawLines.length > 0) return rawLines;

  return [
    'Merumuskan konteks permasalahan dan tujuan utama inisiatif.',
    'Menyelaraskan metrik keberhasilan antar tim lintas fungsi.',
    'Menyusun prioritas eksekusi jangka pendek dan mitigasi risiko.',
    'Menetapkan jadwal evaluasi berkala untuk memastikan hasil terukur.'
  ];
}

export function generateDeckFromBrief(input: PptBriefInput): GeneratedPptDeck {
  const cleanTitle = input.title.trim();
  if (!cleanTitle) {
    throw new Error('Judul presentasi wajib diisi sebelum Studio PPT memulai pekerjaan.');
  }

  const slideCount = clampSlideCount(input.slideCount);
  const style: PptDesignStyle = input.style ?? 'editorial_clean';
  const theme = PPT_STYLE_THEMES[style];
  const points = parseBriefPoints(input.notes);
  const audience = input.audience?.trim() || 'Tim & Pemangku Kepentingan';

  const slides: GeneratedSlide[] = [];

  // Slide 1: Cover
  slides.push({
    index: 1,
    layout: 'hero_cover',
    kicker: `STUDIO PPT BRIEF · ${theme.label.toUpperCase()}`,
    title: cleanTitle,
    subtitle: `Disusun untuk ${audience} · ${slideCount} Slide Terstruktur`,
    bullets: points.slice(0, 3),
    kpis: [
      { label: 'Total Slide', value: `${slideCount} Slide`, hint: 'Struktur naratif lengkap', tone: 'neutral' },
      { label: 'Poin Kunci', value: `${points.length} Topik`, hint: 'Dari brief studio', tone: 'good' },
      { label: 'Gaya Visual', value: theme.label, hint: 'Palet kurasi studio', tone: 'neutral' }
    ],
    speakerNotes: `Perkenalkan topik "${cleanTitle}" kepada ${audience} dan jelaskan garis besar ${points.length} fokus pembahasan.`
  });

  const middleSlots = slideCount - 2;
  const layoutCycle: SlideLayoutType[] = [
    'kpi_overview',
    'bullet_split',
    'bar_chart_insights',
    'issue_breakdown',
    'bullet_split',
    'anomaly_highlights'
  ];

  for (let m = 0; m < middleSlots; m++) {
    const slideNum = m + 2;
    const layout = layoutCycle[m % layoutCycle.length];
    const startIdx = Math.floor((m * points.length) / Math.max(1, middleSlots));
    const endIdx = Math.max(
      startIdx + 1,
      Math.floor(((m + 1) * points.length) / Math.max(1, middleSlots))
    );
    const slicePoints = points.slice(startIdx, endIdx);
    const activeBullets =
      slicePoints.length >= 2
        ? slicePoints
        : [
            points[m % points.length],
            `Penjabaran langkah operasional untuk mendukung: ${truncateText(points[m % points.length], 68)}.`,
            'Penyelarasan indikator keberhasilan dan penanggung jawab lintas tim.'
          ];

    const headlineSeed = slicePoints[0] ?? points[m % points.length];

    if (layout === 'bar_chart_insights') {
      const barsSource = points.slice(0, Math.min(4, Math.max(3, points.length)));
      const chartBars: SlideBarItem[] = barsSource.map((pt, bIdx) => {
        const score = Math.max(45, 92 - bIdx * 12);
        return {
          label: truncateText(pt, 18),
          value: score,
          displayValue: `${score}%`,
          accent: theme.chartPalette[bIdx % theme.chartPalette.length]
        };
      });

      slides.push({
        index: slideNum,
        layout,
        kicker: `0${slideNum - 1} · PRIORITAS & DAMPAK`,
        title: `Fokus Dampak: ${truncateText(headlineSeed, 44)}`,
        subtitle: 'Pemetaan bobot prioritas berdasarkan poin brief yang dimasukkan',
        chart: {
          title: 'Estimasi Kesiapan & Prioritas (%)',
          unit: '%',
          bars: chartBars
        },
        bullets: activeBullets,
        speakerNotes: `Jelaskan bagaimana prioritas pada "${truncateText(headlineSeed, 45)}" memberi dampak terukur bagi target utama.`
      });
    } else if (layout === 'kpi_overview') {
      slides.push({
        index: slideNum,
        layout,
        kicker: `0${slideNum - 1} · KERANGKA UTAMA`,
        title: truncateText(headlineSeed, 52),
        subtitle: `Sorotan utama bagian ${m + 1} dari alur presentasi`,
        kpis: [
          { label: 'Fokus Strategis', value: `Tahap ${m + 1}`, hint: 'Eksekusi terarah', tone: 'good' },
          { label: 'Cakupan Poin', value: `${activeBullets.length} Butir`, hint: 'Siap dipresentasikan', tone: 'neutral' },
          { label: 'Target Kesiapan', value: 'Minggu Ini', hint: 'Review berkala', tone: 'warn' }
        ],
        bullets: activeBullets,
        callout: {
          label: 'Pesan Inti',
          text: truncateText(activeBullets[0], 115),
          tone: 'good'
        },
        speakerNotes: `Tekankan pesan inti pada slide ${slideNum} sebelum berpindah ke detail implementasi berikutnya.`
      });
    } else {
      slides.push({
        index: slideNum,
        layout,
        kicker: `0${slideNum - 1} · PEMBAHASAN MENDALAM`,
        title: truncateText(headlineSeed, 54),
        subtitle: `Rincian poin dan implikasi praktis untuk ${audience}`,
        bullets: activeBullets,
        callout: {
          label: 'Catatan Desain & Aksi',
          text: `Pastikan kesepakatan tindak lanjut untuk "${truncateText(headlineSeed, 60)}" tercatat di akhir sesi.`,
          tone: 'neutral'
        },
        speakerNotes: `Uraikan masing-masing butir pembahasan pada slide ${slideNum} dengan contoh konkret yang relevan bagi ${audience}.`
      });
    }
  }

  // Final Slide: Closing Roadmap
  slides.push({
    index: slideCount,
    layout: 'closing_roadmap',
    kicker: `0${slideCount - 1} · RINGKASAN & LANGKAH BERIKUTNYA`,
    title: `Rencana Aksi: ${truncateText(cleanTitle, 42)}`,
    subtitle: 'Kesimpulan eksekutif dan komitmen eksekusi setelah sesi ini',
    bullets: [
      `Finalisasi keputusan utama dari ${points.length} topik yang telah dibahas.`,
      `Tetapkan penanggung jawab untuk prioritas teratas (${truncateText(points[0], 54)}).`,
      'Jadwalkan sesi tinjauan progres dalam 1–2 minggu ke depan.'
    ],
    callout: {
      label: 'Penutup Studio',
      text: `Deck "${cleanTitle}" siap diunduh sebagai file PowerPoint (.pptx) maupun slide interaktif (.html).`,
      tone: 'good'
    },
    speakerNotes: `Tutup presentasi "${cleanTitle}" dengan merangkum poin keputusan dan mengajak audiens mengonfirmasi langkah berikutnya.`
  });

  return {
    id: `deck_brief_${Date.now()}`,
    source: 'brief',
    sourceLabel: 'Brief Studio PPT',
    title: cleanTitle,
    subtitle: `${slideCount} slide · Gaya ${theme.label} · ${audience}`,
    style,
    generatedAtIso: new Date().toISOString(),
    slides
  };
}

function stripHexHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}

export async function buildPptxBytes(deck: GeneratedPptDeck): Promise<Uint8Array> {
  const PptxConstructor =
    (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default ?? PptxGenJS;
  const pptx = new PptxConstructor();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = deck.title;
  pptx.subject = deck.subtitle;
  pptx.author = 'Mini Data & Creative Studio Office';

  const theme = PPT_STYLE_THEMES[deck.style];
  const bg = stripHexHash(theme.bgHex);
  const surface = stripHexHash(theme.surfaceHex);
  const border = stripHexHash(theme.borderHex);
  const primary = stripHexHash(theme.primaryHex);
  const accent = stripHexHash(theme.accentHex);
  const secondary = stripHexHash(theme.secondaryHex);
  const text = stripHexHash(theme.textHex);
  const muted = stripHexHash(theme.mutedHex);

  for (const s of deck.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: bg };

    // Top studio bar & kicker
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.14,
      fill: { color: accent },
      line: { color: accent, width: 0 }
    });

    slide.addText(s.kicker, {
      x: 0.65,
      y: 0.35,
      w: 9.5,
      h: 0.28,
      fontSize: 10,
      bold: true,
      color: accent,
      fontFace: 'Aptos'
    });

    slide.addText(s.title, {
      x: 0.65,
      y: 0.65,
      w: 12.0,
      h: 0.68,
      fontSize: s.layout === 'hero_cover' ? 28 : 22,
      bold: true,
      color: primary,
      fontFace: 'Aptos'
    });

    if (s.subtitle) {
      slide.addText(s.subtitle, {
        x: 0.65,
        y: s.layout === 'hero_cover' ? 1.38 : 1.3,
        w: 12.0,
        h: 0.35,
        fontSize: 12,
        color: muted,
        fontFace: 'Aptos'
      });
    }

    let contentTop = 1.85;

    // Optional KPI row
    if (s.kpis && s.kpis.length > 0) {
      const cols = s.kpis.length;
      const gap = 0.22;
      const totalW = 12.0;
      const cardW = (totalW - gap * (cols - 1)) / cols;
      s.kpis.forEach((kpi, idx) => {
        const cx = 0.65 + idx * (cardW + gap);
        const kpiAccent =
          kpi.tone === 'good'
            ? '4E8568'
            : kpi.tone === 'bad'
              ? 'B5473C'
              : kpi.tone === 'warn'
                ? 'C87D4B'
                : accent;

        slide.addShape(pptx.ShapeType.roundRect, {
          x: cx,
          y: contentTop,
          w: cardW,
          h: 1.25,
          rectRadius: 0.08,
          fill: { color: surface },
          line: { color: border, width: 1 }
        });
        slide.addText(kpi.label, {
          x: cx + 0.16,
          y: contentTop + 0.12,
          w: cardW - 0.32,
          h: 0.25,
          fontSize: 10,
          color: muted,
          fontFace: 'Aptos'
        });
        slide.addText(kpi.value, {
          x: cx + 0.16,
          y: contentTop + 0.4,
          w: cardW - 0.32,
          h: 0.42,
          fontSize: 20,
          bold: true,
          color: kpiAccent,
          fontFace: 'Aptos'
        });
        if (kpi.hint) {
          slide.addText(kpi.hint, {
            x: cx + 0.16,
            y: contentTop + 0.88,
            w: cardW - 0.32,
            h: 0.25,
            fontSize: 9.5,
            color: muted,
            fontFace: 'Aptos'
          });
        }
      });
      contentTop += 1.48;
    }

    // Optional Chart + Bullets split OR Full Bullets
    if (s.chart && s.chart.bars.length > 0) {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.65,
        y: contentTop,
        w: 6.3,
        h: 3.7,
        rectRadius: 0.08,
        fill: { color: surface },
        line: { color: border, width: 1 }
      });
      slide.addText(s.chart.title, {
        x: 0.85,
        y: contentTop + 0.14,
        w: 5.9,
        h: 0.3,
        fontSize: 11,
        bold: true,
        color: primary
      });

      slide.addChart(
        pptx.ChartType.bar,
        [
          {
            name: s.chart.title,
            labels: s.chart.bars.map((b) => b.label),
            values: s.chart.bars.map((b) => b.value)
          }
        ],
        {
          x: 0.82,
          y: contentTop + 0.48,
          w: 5.95,
          h: 3.05,
          barDir: 'bar',
          chartColors: s.chart.bars.map((b) => stripHexHash(b.accent ?? theme.accentHex)),
          showValue: true,
          showLegend: false,
          valAxisMaxVal: 100,
          catAxisLabelColor: text,
          valAxisLabelColor: muted
        }
      );

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 7.15,
        y: contentTop,
        w: 5.5,
        h: 3.7,
        rectRadius: 0.08,
        fill: { color: surface },
        line: { color: border, width: 1 }
      });
      slide.addText(
        s.bullets.map((b) => ({
          text: b,
          options: { bullet: { indent: 14 }, paraSpaceAfter: 10, color: text, fontSize: 13 }
        })),
        {
          x: 7.38,
          y: contentTop + 0.25,
          w: 5.05,
          h: 3.25,
          valign: 'top',
          fontFace: 'Aptos'
        }
      );
    } else {
      const bulletBoxH = s.callout ? 2.4 : 3.7;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.65,
        y: contentTop,
        w: 12.0,
        h: bulletBoxH,
        rectRadius: 0.08,
        fill: { color: surface },
        line: { color: border, width: 1 }
      });
      slide.addText(
        s.bullets.map((b) => ({
          text: b,
          options: { bullet: { indent: 16 }, paraSpaceAfter: 10, color: text, fontSize: 14 }
        })),
        {
          x: 0.9,
          y: contentTop + 0.22,
          w: 11.5,
          h: bulletBoxH - 0.36,
          valign: 'top',
          fontFace: 'Aptos'
        }
      );

      if (s.callout) {
        const calloutY = contentTop + bulletBoxH + 0.22;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: calloutY,
          w: 12.0,
          h: 1.0,
          rectRadius: 0.08,
          fill: { color: bg },
          line: { color: s.callout.tone === 'warn' ? accent : secondary, width: 1.5 }
        });
        slide.addText(`${s.callout.label}: ${s.callout.text}`, {
          x: 0.9,
          y: calloutY + 0.14,
          w: 11.5,
          h: 0.72,
          fontSize: 12,
          color: primary,
          bold: false,
          valign: 'middle',
          fontFace: 'Aptos'
        });
      }
    }

    // Footer
    slide.addText(`${deck.title} · Slide ${s.index}/${deck.slides.length}`, {
      x: 0.65,
      y: 7.05,
      w: 12.0,
      h: 0.28,
      fontSize: 9.5,
      color: muted,
      align: 'right',
      fontFace: 'Aptos'
    });

    if (s.speakerNotes) {
      slide.addNotes(s.speakerNotes);
    }
  }

  const out = await pptx.write({ outputType: 'uint8array' });
  if (out instanceof Uint8Array) return out;
  if (out instanceof ArrayBuffer) return new Uint8Array(out);
  return new Uint8Array();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPresentationHtml(deck: GeneratedPptDeck): string {
  const theme = PPT_STYLE_THEMES[deck.style];
  const slidesHtml = deck.slides
    .map((s, idx) => {
      const kpisHtml =
        s.kpis && s.kpis.length > 0
          ? `<div class="kpi-grid">${s.kpis
              .map(
                (k) => `<div class="kpi-card">
                  <div class="kpi-label">${escapeHtml(k.label)}</div>
                  <div class="kpi-value tone-${k.tone ?? 'neutral'}">${escapeHtml(k.value)}</div>
                  ${k.hint ? `<div class="kpi-hint">${escapeHtml(k.hint)}</div>` : ''}
                </div>`
              )
              .join('')}</div>`
          : '';

      const chartHtml =
        s.chart && s.chart.bars.length > 0
          ? `<div class="chart-box">
              <div class="box-title">${escapeHtml(s.chart.title)}</div>
              ${s.chart.bars
                .map(
                  (bar) => `<div class="bar-row">
                    <div class="bar-label">${escapeHtml(bar.label)}</div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.min(100, bar.value))}%;background:${escapeHtml(bar.accent ?? theme.accentHex)}"></div></div>
                    <div class="bar-val">${escapeHtml(bar.displayValue)}</div>
                  </div>`
                )
                .join('')}
            </div>`
          : '';

      const bulletsHtml = `<div class="bullets-box">
        <ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
      </div>`;

      const calloutHtml = s.callout
        ? `<div class="callout-box"><strong>${escapeHtml(s.callout.label)}:</strong> ${escapeHtml(s.callout.text)}</div>`
        : '';

      return `<section class="slide ${idx === 0 ? 'active' : ''}" data-slide="${idx}">
        <div class="accent-bar"></div>
        <div class="slide-inner">
          <div class="kicker">${escapeHtml(s.kicker)}</div>
          <h1>${escapeHtml(s.title)}</h1>
          ${s.subtitle ? `<p class="subtitle">${escapeHtml(s.subtitle)}</p>` : ''}
          ${kpisHtml}
          <div class="${chartHtml ? 'split-grid' : 'stack-grid'}">
            ${chartHtml}
            ${bulletsHtml}
          </div>
          ${calloutHtml}
          <div class="slide-footer">
            <span>${escapeHtml(deck.title)}</span>
            <span>Slide ${s.index} / ${deck.slides.length}</span>
          </div>
          <div class="notes">Catatan Presenter: ${escapeHtml(s.speakerNotes)}</div>
        </div>
      </section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(deck.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Plus Jakarta Sans", system-ui, sans-serif; background: #1e1b18; color: ${theme.textHex}; display: flex; flex-direction: column; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
  .toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; color: #f6efe6; font-size: 13px; }
  .toolbar button { border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.1); color: #fff; padding: 7px 14px; border-radius: 10px; cursor: pointer; font-weight: 600; }
  .toolbar button:hover { background: rgba(255,255,255,0.2); }
  .deck-stage { width: min(1040px, 100%); aspect-ratio: 16 / 9; position: relative; }
  .slide { display: none; width: 100%; height: 100%; background: ${theme.bgHex}; border-radius: 18px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45); position: relative; }
  .slide.active { display: flex; flex-direction: column; }
  .accent-bar { height: 10px; width: 100%; background: ${theme.accentHex}; }
  .slide-inner { padding: 30px 40px 22px; display: flex; flex-direction: column; flex: 1; gap: 12px; }
  .kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: ${theme.accentHex}; }
  h1 { margin: 0; font-size: 26px; line-height: 1.2; color: ${theme.primaryHex}; }
  .subtitle { margin: 0; font-size: 14px; color: ${theme.mutedHex}; }
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .kpi-card { background: ${theme.surfaceHex}; border: 1px solid ${theme.borderHex}; border-radius: 12px; padding: 12px 14px; }
  .kpi-label { font-size: 11px; color: ${theme.mutedHex}; }
  .kpi-value { font-size: 22px; font-weight: 800; margin-top: 4px; color: ${theme.primaryHex}; }
  .tone-good { color: #3f6b54; }
  .tone-warn { color: #b76b29; }
  .tone-bad { color: #b5473c; }
  .kpi-hint { font-size: 11px; color: ${theme.mutedHex}; margin-top: 2px; }
  .split-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 14px; flex: 1; }
  .stack-grid { display: flex; flex-direction: column; flex: 1; }
  .chart-box, .bullets-box { background: ${theme.surfaceHex}; border: 1px solid ${theme.borderHex}; border-radius: 14px; padding: 16px 18px; }
  .box-title { font-size: 13px; font-weight: 700; margin-bottom: 12px; color: ${theme.primaryHex}; }
  .bar-row { display: grid; grid-template-columns: 125px 1fr 78px; align-items: center; gap: 10px; margin-bottom: 9px; font-size: 12px; }
  .bar-track { height: 12px; background: rgba(0,0,0,0.08); border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; }
  .bar-val { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 9px; font-size: 14px; line-height: 1.45; }
  .callout-box { background: ${theme.bgHex}; border: 1.5px solid ${theme.secondaryHex}; border-radius: 12px; padding: 10px 14px; font-size: 13px; color: ${theme.primaryHex}; }
  .slide-footer { margin-top: auto; display: flex; justify-content: space-between; font-size: 11px; color: ${theme.mutedHex}; padding-top: 8px; border-top: 1px solid ${theme.borderHex}; }
  .notes { font-size: 11px; color: ${theme.mutedHex}; font-style: italic; }
</style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="prevSlide()">← Sebelumnya</button>
    <span id="counter">Slide 1 / ${deck.slides.length}</span>
    <button type="button" onclick="nextSlide()">Berikutnya →</button>
  </div>
  <div class="deck-stage">
    ${slidesHtml}
  </div>
  <script>
    let current = 0;
    const slides = document.querySelectorAll('.slide');
    const counter = document.getElementById('counter');
    function show(idx) {
      current = Math.max(0, Math.min(slides.length - 1, idx));
      slides.forEach((s, i) => s.classList.toggle('active', i === current));
      counter.textContent = 'Slide ' + (current + 1) + ' / ' + slides.length;
    }
    function prevSlide() { show(current - 1); }
    function nextSlide() { show(current + 1); }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    });
  </script>
</body>
</html>`;
}
