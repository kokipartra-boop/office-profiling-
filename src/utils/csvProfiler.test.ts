import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { SAMPLE_DATASETS } from '../data/datasets';
import {
  buildProfilingReportCsv,
  buildProfilingWorkbook,
  buildProfilingWorkbookBytes,
  computeMedian,
  detectDelimiter,
  profileCsvDataset,
  profileMultipleCsvFiles,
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

test('profileCsvDataset audits dual-table Orders & Menu Master with cross-table, date, duplicate, and casing anomalies', () => {
  const dual = SAMPLE_DATASETS.find((d) => d.id === 'orders_menu_master')!;
  const profile = profileCsvDataset(dual);

  assert.equal(profile.isMultiFile, true);
  assert.equal(profile.files.length, 2);
  assert.equal(profile.crossTable.enabled, true);
  assert.equal(profile.crossTable.joinKey, 'menu_id');
  assert.ok(profile.crossTable.unmatchedKeySamples.includes('MN-999'));
  assert.equal(profile.crossTable.priceMismatchCount, 2); // ORD-2009 (soft) + ORD-2012 (hard)
  assert.equal(profile.crossTable.softPriceVarianceCount, 1);
  assert.equal(profile.crossTable.hardPriceErrorCount, 1);
  assert.equal(profile.crossTable.totalMismatchCount, 1); // ORD-2015: 2 * 26000 != 60000

  // Invalid calendar date 2026-11-31 detected
  assert.equal(profile.quality.invalidCalendarDateCount, 1);
  assert.ok(
    profile.anomaliesAudit.some(
      (a) =>
        a.column_name === 'order_date' &&
        a.raw_value === '2026-11-31' &&
        a.flag_category === 'Hard Anomaly / Data Error'
    )
  );

  // Mixed date/time formats flagged as Soft Variance
  assert.ok(
    profile.anomaliesAudit.some(
      (a) =>
        a.column_name === 'order_time' &&
        a.raw_value === '09.45' &&
        a.flag_category === 'Soft Variance / Formatting'
    )
  );

  // Exact duplicate row ORD-2008 with CSV row #10
  assert.ok(
    profile.anomaliesAudit.some(
      (a) =>
        a.record_id === 'ORD-2008' &&
        a.csv_row_num === 10 &&
        a.flag_category === 'Hard Anomaly / Data Error' &&
        a.findings.includes('#9')
    )
  );

  // Categorical normalization detects whitespace/casing variants (' coffee ' -> 'Coffee')
  const coffeeVariant = profile.categoricalDistributions.find(
    (c) => c.Column_Name === 'category' && c.Raw_Value === ' coffee '
  );
  assert.ok(coffeeVariant);
  assert.equal(coffeeVariant.Normalized_Value, 'Coffee');

  // All 21 columns populated accurately on numeric & text columns
  const unitPriceRow = profile.allColumns.find(
    (c) => c.Source_File === 'orders_raw.csv' && c.Column_Name === 'unit_price'
  );
  assert.ok(unitPriceRow);
  assert.equal(unitPriceRow.Data_Type, 'Numeric');
  assert.equal(unitPriceRow.Profile_Status, 'Issue Found');
  assert.ok(unitPriceRow.Std_Dev !== null && unitPriceRow.Std_Dev > 0);
  assert.equal(unitPriceRow.Zero_Count, 0);

  const qtyRow = profile.allColumns.find(
    (c) => c.Source_File === 'orders_raw.csv' && c.Column_Name === 'qty'
  );
  assert.ok(qtyRow);
  assert.equal(qtyRow.Zero_Count, 1);
  assert.equal(qtyRow.Negative_Count, 1);

  const menuActiveRow = profile.allColumns.find(
    (c) => c.Source_File === 'menu_master.csv' && c.Column_Name === 'is_active'
  );
  assert.ok(menuActiveRow);
  assert.equal(menuActiveRow.Data_Type, 'Text / String');
  assert.equal(menuActiveRow.Min_Value, null);
  assert.equal(menuActiveRow.Profile_Status, 'Clean');
});

test('profileMultipleCsvFiles works with custom uploaded pair of CSV files', () => {
  const txCsv = `tx_id,menu_id,qty,unit_price\nT1,M1,2,10000\nT2,M2,1,15000\nT3,M9,1,20000`;
  const refCsv = `menu_id,menu_name,standard_price\nM1,Espresso,10000\nM2,Latte,12000`;
  const profile = profileMultipleCsvFiles({
    datasetId: 'custom_dual',
    files: [
      { fileName: 'orders.csv', csvText: txCsv },
      { fileName: 'master_menu.csv', csvText: refCsv }
    ]
  });

  assert.equal(profile.isMultiFile, true);
  assert.equal(profile.crossTable.enabled, true);
  assert.equal(profile.crossTable.unmatchedKeyCount, 1);
  assert.equal(profile.crossTable.priceMismatchCount, 1);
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

test('buildProfilingReportCsv & buildProfilingWorkbook export all 4 standard report sheets', () => {
  const dual = SAMPLE_DATASETS.find((d) => d.id === 'orders_menu_master')!;
  const profile = profileCsvDataset(dual);

  const allColsCsv = buildProfilingReportCsv(profile, 'Profiling_All_Columns');
  const lines = allColsCsv.replace(/^\uFEFF/, '').trim().split('\n');
  assert.equal(lines.length, 16); // 1 header + 10 orders_raw cols + 5 menu_master cols
  assert.ok(lines[0].startsWith('Source_File,Table_Name,Column_Name,Data_Type,Total_Rows'));

  const wb = buildProfilingWorkbook(profile);
  assert.deepEqual(wb.SheetNames, [
    'Profiling_Summary',
    'Profiling_All_Columns',
    'Categorical_Distributions',
    'Anomalies_Audit'
  ]);

  const sheetCols = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    wb.Sheets.Profiling_All_Columns
  );
  assert.equal(sheetCols.length, 15);
  assert.ok('Findings_Notes' in sheetCols[0]);

  const bytes = buildProfilingWorkbookBytes(profile);
  assert.ok(bytes.byteLength > 2000);
});
