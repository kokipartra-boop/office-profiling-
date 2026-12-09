import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_DATASETS } from '../data/datasets';
import { profileCsvDataset } from './csvProfiler';
import {
  buildPresentationHtml,
  buildPptxBytes,
  generateDeckFromBrief,
  generateDeckFromProfile
} from './pptGenerator';

test('generateDeckFromProfile produces structured multi-layout slides from profiling results', () => {
  const ds = SAMPLE_DATASETS[0];
  const profile = profileCsvDataset(ds);
  const deck = generateDeckFromProfile(profile, { style: 'warm_executive' });

  assert.equal(deck.source, 'profiling');
  assert.equal(deck.style, 'warm_executive');
  assert.ok(deck.slides.length >= 5 && deck.slides.length <= 6);
  assert.equal(deck.slides[0].layout, 'hero_cover');
  assert.ok(deck.slides.some((s) => s.layout === 'bar_chart_insights' && Boolean(s.chart)));
  assert.ok(deck.slides.some((s) => s.layout === 'anomaly_highlights'));
  assert.ok(deck.slides.every((s) => s.speakerNotes.length > 10));
});

test('generateDeckFromBrief enforces non-empty title and respects requested slideCount', () => {
  assert.throws(() => {
    generateDeckFromBrief({
      title: '   ',
      notes: 'Poin satu',
      slideCount: 5,
      style: 'editorial_clean'
    });
  }, /Judul presentasi wajib diisi/);

  const deck = generateDeckFromBrief({
    title: 'Rencana Q3 Operasional Kafe',
    notes: 'Percepat waktu tunggu kasir\nStandarisasi stok biji kopi\nEvaluasi menu musiman\nDigitalisasi audit harian',
    slideCount: 6,
    style: 'modern_visual',
    audience: 'Tim Manajemen'
  });

  assert.equal(deck.source, 'brief');
  assert.equal(deck.slides.length, 6);
  assert.equal(deck.slides[0].layout, 'hero_cover');
  assert.equal(deck.slides[deck.slides.length - 1].layout, 'closing_roadmap');
  assert.ok(deck.slides.some((s) => s.chart && s.chart.bars.length >= 3));
});

test('buildPptxBytes exports valid non-empty PPTX archive and buildPresentationHtml renders interactive slides', async () => {
  const ds = SAMPLE_DATASETS[0];
  const profile = profileCsvDataset(ds);
  const deck = generateDeckFromProfile(profile, { style: 'editorial_clean' });

  const bytes = await buildPptxBytes(deck);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.byteLength > 5000, 'PPTX archive should contain generated slides');
  // ZIP magic bytes 'PK'
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);

  const html = buildPresentationHtml(deck);
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('Audit Kualitas Data:'));
  assert.ok(html.includes('Slide 1 /'));
});
