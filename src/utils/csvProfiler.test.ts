import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_DATASETS } from '../data/datasets';
import {
  buildProfilingReportCsv,
  computeMedian,
  detectDelimiter,
  profileCsvDataset,
  profileRawCsv
} from './csvProfiler';

test('detectDelimiter identifies comma and semicolon delimiters', () => {
  assert.equal(detectDelimiter(['a,b,c', '1,2,3']), ',');
  assert.equal(detectDelimiter(['a;b;c', '1;2;3']), ';');
});

test('computeMedian handles odd and even sorted arrays', () => {
  assert.equal(computeMedian([10, 20, 30]), 20);
  assert.equal(computeMedian([10, 20, 30, 40]), 25);
});

test('profileCsvDataset parses Cafe Orders accurately across all 4 stages', () => {
  const cafe = SAMPLE_DATASETS.find((d) => d.id === 'cafe_orders')!;
  const profile = profileCsvDataset(cafe);

  assert.equal(profile.parser.delimiter, ',');
  assert.equal(profile.parser.headerCount, 6);
  assert.equal(profile.parser.rowCount, 18);
  assert.equal(profile.parser.malformedRowCount, 0);

  assert.equal(profile.quality.missingCells, 2);
  assert.equal(profile.quality.duplicateRows, 1);

  assert.equal(profile.stats.min, 26000);
  assert.equal(profile.stats.max, 780000);
  assert.ok(profile.stats.outlierValues.includes(780000));
  assert.equal(profile.stats.categoryDistribution[0]?.label, 'Coffee');
  assert.ok(profile.summary.highlights.length === 4);

  const itemCol = profile.quality.columnProfiles.find((c) => c.name === 'item_name');
  assert.ok(itemCol);
  assert.equal(itemCol.missingCount, 1);
  assert.equal(itemCol.missingPct, 5.6);
  assert.equal(itemCol.hasAnomaly, true);
});

test('profileCsvDataset parses Sales Transactions with semicolon delimiter and date mismatch', () => {
  const sales = SAMPLE_DATASETS.find((d) => d.id === 'sales_transactions')!;
  const profile = profileCsvDataset(sales);

  assert.equal(profile.parser.delimiter, ';');
  assert.equal(profile.parser.rowCount, 18);
  assert.equal(profile.quality.duplicateRows, 1);
  assert.equal(profile.quality.dateFormatMismatchCount, 1);
  assert.ok(profile.stats.outlierValues.includes(4250000));

  const dateCol = profile.quality.columnProfiles.find((c) => c.name === 'tx_date');
  assert.ok(dateCol?.hasAnomaly);
  assert.ok(dateCol?.anomalyTag?.includes('Format Tanggal'));
});

test('profileRawCsv auto-infers numeric & category columns for arbitrary uploaded CSVs', () => {
  const customCsv = `id,kota,nilai\n1,Bandung,80\n2,Jakarta,90\n3,Bandung,85\n4,Surabaya,120`;
  const profile = profileRawCsv({
    datasetId: 'upload_1',
    fileName: 'nilai_cabang.csv',
    csvText: customCsv
  });

  assert.equal(profile.parser.rowCount, 4);
  assert.equal(profile.stats.numericColumn, 'nilai');
  assert.equal(profile.stats.categoryColumn, 'kota');
  assert.equal(profile.stats.min, 80);
  assert.equal(profile.stats.max, 120);
  assert.equal(profile.stats.categoryDistribution[0]?.label, 'Bandung');
});

test('profileRawCsv rejects empty or header-only CSV input', () => {
  assert.throws(() =>
    profileRawCsv({
      datasetId: 'bad',
      fileName: 'kosong.csv',
      csvText: 'kolom_a,kolom_b'
    })
  );
});

test('buildProfilingReportCsv exports structured header and escaped column summary rows', () => {
  const sales = SAMPLE_DATASETS.find((d) => d.id === 'sales_transactions')!;
  const profile = profileCsvDataset(sales);
  const csv = buildProfilingReportCsv(profile);

  const lines = csv.replace(/^\uFEFF/, '').trim().split('\n');
  assert.equal(lines.length, 7); // 1 header + 6 columns
  assert.ok(lines[0].includes('Nama Kolom,Tipe Data Terdeteksi,Missing Values'));
  assert.ok(csv.includes('revenue_idr'));
  assert.ok(csv.includes('Outlier'));
});

