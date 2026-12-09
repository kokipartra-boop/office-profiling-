import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileCode2,
  FileText,
  Layers,
  Plus,
  Presentation,
  X
} from 'lucide-react';
import { PptPhase, PptWorkerId } from '../utils/csvProfiler';
import {
  buildPptxBytes,
  buildPresentationHtml,
  GeneratedPptDeck,
  PPT_STYLE_THEMES,
  PPT_WORKER_ROLES
} from '../utils/pptGenerator';

interface PptDeckPreviewModalProps {
  open: boolean;
  deck: GeneratedPptDeck | null;
  pptPhase: PptPhase;
  pptActiveStage: PptWorkerId;
  onOpenNewBrief: () => void;
  onClose: () => void;
}

function getToneColor(tone?: 'neutral' | 'good' | 'warn' | 'bad', fallback = '#2c2621'): string {
  if (tone === 'good') return '#3f6b54';
  if (tone === 'warn') return '#b76b29';
  if (tone === 'bad') return '#b5473c';
  return fallback;
}

export function PptDeckPreviewModal({
  open,
  deck,
  pptPhase,
  pptActiveStage,
  onOpenNewBrief,
  onClose
}: PptDeckPreviewModalProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [exportingPptx, setExportingPptx] = useState(false);

  useEffect(() => {
    setSlideIdx(0);
  }, [deck?.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && deck) {
        setSlideIdx((prev) => Math.min(deck.slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' && deck) {
        setSlideIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, deck, onClose]);

  if (!open) return null;

  const isStudioBusy =
    pptPhase === 'RECEIVING_TRANSFER' ||
    pptPhase === 'DELEGATING' ||
    pptPhase === 'RUSH_TO_DESK' ||
    pptPhase === 'WORKING' ||
    pptPhase === 'COMBINING';
  const activeRole =
    PPT_WORKER_ROLES.find((r) => r.id === pptActiveStage) ?? PPT_WORKER_ROLES[0];

  const handleDownloadPptx = async () => {
    if (!deck || exportingPptx) return;
    try {
      setExportingPptx(true);
      const bytes = await buildPptxBytes(deck);
      const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = deck.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 48);
      link.href = url;
      link.download = `${slug || 'Creative_PPT_Deck'}.pptx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setExportingPptx(false);
    }
  };

  const handleDownloadHtml = () => {
    if (!deck) return;
    const html = buildPresentationHtml(deck);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = deck.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48);
    link.href = url;
    link.download = `${slug || 'Creative_PPT_Deck'}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const theme = deck ? PPT_STYLE_THEMES[deck.style] : PPT_STYLE_THEMES.editorial_clean;
  const currentSlide = deck?.slides[slideIdx] ?? deck?.slides[0];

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
        aria-labelledby="ppt-deck-preview-title"
        data-testid="ppt-deck-preview-modal"
        className="w-full max-w-6xl max-h-[90vh] flex flex-col bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_24px_60px_rgba(44,38,33,0.22)] text-[#2c2621] overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 border-b border-[#e8dfd2] bg-[#f8f3eb]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d6157]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#D96B43]">
                <Presentation className="w-3.5 h-3.5" />
                <span>Lantai 2 · Creative PPT Studio</span>
              </span>
              {deck && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{deck.source === 'profiling' ? 'Dari Hasil Profiling CSV' : 'Dari Brief Baru'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#2c2621]">{theme.label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{deck.slides.length} slide</span>
                </>
              )}
            </div>
            <h2
              id="ppt-deck-preview-title"
              className="mt-0.5 text-lg sm:text-xl font-bold tracking-tight text-[#2c2621] truncate max-w-[660px]"
            >
              {deck ? deck.title : 'Slide Deck Previewer'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewBrief}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium bg-[#efe7dc] text-[#2c2621] border border-[#dcd0bf] hover:bg-[#e5dbc9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Brief Baru</span>
            </button>

            {deck && !isStudioBusy && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#efe7dc] text-[#2c2621] border border-[#dcd0bf] hover:bg-[#e5dbc9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Unduh Slide (.html)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPptx}
                  disabled={exportingPptx}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#2c2621] text-[#fcfaf6] hover:bg-[#413831] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exportingPptx ? 'Menyusun .pptx...' : 'Unduh PowerPoint (.pptx)'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup slide deck previewer"
              className="p-2 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#ece4d7] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {isStudioBusy || !deck || !currentSlide ? (
          <div className="p-8 flex flex-col items-center justify-center text-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#D96B43]/15 flex items-center justify-center text-[#D96B43]">
              <Clock3 className="w-6 h-6" />
            </div>
            <div className="max-w-md">
              <h3 className="text-base font-semibold text-[#2c2621]">
                {isStudioBusy
                  ? 'Creative PPT Studio Sedang Menyusun Deck...'
                  : 'Belum Ada Deck Slide Aktif'}
              </h3>
              <p className="mt-1.5 text-sm text-[#63584f] leading-relaxed">
                {pptPhase === 'RECEIVING_TRANSFER'
                  ? 'Berkas hasil profiling sedang dikirim naik dari meja tengah Lantai 1 ke Creative Studio Lantai 2.'
                  : pptPhase === 'COMBINING'
                    ? 'Ketiga pekerja kreatif menggabungkan narasi, layout, dan grafik di meja kolaborasi studio.'
                    : isStudioBusy
                      ? `Saat ini ${activeRole.title} (Tahap ${activeRole.stageNumber}/3 Studio) sedang mengerjakan bagiannya.`
                      : 'Delegasikan hasil profiling CSV dari Lantai 1 atau buat Brief Presentasi Baru untuk menghasilkan deck slide otomatis.'}
              </p>
            </div>

            {isStudioBusy ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full max-w-xl mt-1">
                {PPT_WORKER_ROLES.map((role) => {
                  const done =
                    pptPhase === 'COMBINING' ||
                    (pptPhase === 'WORKING' && role.stageNumber < activeRole.stageNumber);
                  const current = pptPhase === 'WORKING' && role.id === pptActiveStage;
                  return (
                    <div
                      key={role.id}
                      className={`p-3 rounded-xl border text-left text-xs ${
                        current
                          ? 'bg-[#f6efe3] border-[#cbb89e] text-[#2c2621]'
                          : done
                            ? 'bg-[#eef5f0] border-[#cfe0d4] text-[#3f6b54]'
                            : 'bg-[#f7f2ea] border-[#e6ddd0] text-[#7a6e63]'
                      }`}
                    >
                      <div className="font-mono-tabular text-[11px]">0{role.stepNumber} · Lt. 2</div>
                      <div className="mt-0.5 font-semibold truncate">{role.title}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenNewBrief}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#D96B43] text-[#fcfaf6] hover:bg-[#c05832] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Buat Brief Presentasi Baru</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Slide Thumbnail List */}
            <aside
              aria-label="Daftar slide"
              className="cozy-scroll w-full lg:w-[250px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#e8dfd2] bg-[#f7f2ea]/70 p-2.5 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto"
            >
              {deck.slides.map((s, idx) => {
                const active = idx === slideIdx;
                return (
                  <button
                    key={`${deck.id}-thumb-${s.index}`}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-pressed={active}
                    className={`min-w-[175px] lg:min-w-0 text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fcfaf6] border-[#D96B43] shadow-xs'
                        : 'bg-[#fcfaf6]/65 border-[#e5dcd0] hover:border-[#cbbba2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#7a6e63]">
                      <span>SLIDE 0{s.index}</span>
                      <span className="truncate">{s.layout.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#2c2621] line-clamp-2 leading-snug">
                      {s.title}
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* 16:9 Slide Canvas + Speaker Notes */}
            <div className="cozy-scroll flex-1 min-h-0 p-4 sm:p-5 flex flex-col gap-3.5 overflow-y-auto bg-[#f1eae0]/60">
              <div
                className="w-full max-w-4xl mx-auto rounded-2xl overflow-hidden border shadow-[0_14px_34px_rgba(44,38,33,0.12)] flex flex-col"
                style={{
                  backgroundColor: theme.bgHex,
                  borderColor: theme.borderHex,
                  color: theme.textHex
                }}
              >
                {/* Top Accent Strip */}
                <div className="h-2.5 w-full" style={{ backgroundColor: theme.accentHex }} />

                <div className="p-5 sm:p-7 flex flex-col gap-3.5 min-h-[380px]">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="text-[11px] font-bold tracking-wider uppercase"
                      style={{ color: theme.accentHex }}
                    >
                      {currentSlide.kicker}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-mono-tabular"
                      style={{ color: theme.mutedHex }}
                    >
                      <Layers className="w-3 h-3" />
                      <span>
                        Slide {currentSlide.index} / {deck.slides.length}
                      </span>
                    </span>
                  </div>

                  <div>
                    <h3
                      className="text-xl sm:text-2xl font-bold tracking-tight leading-tight"
                      style={{ color: theme.primaryHex }}
                    >
                      {currentSlide.title}
                    </h3>
                    {currentSlide.subtitle && (
                      <p className="mt-1 text-xs sm:text-sm" style={{ color: theme.mutedHex }}>
                        {currentSlide.subtitle}
                      </p>
                    )}
                  </div>

                  {/* KPI Row */}
                  {currentSlide.kpis && currentSlide.kpis.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {currentSlide.kpis.map((kpi) => (
                        <div
                          key={kpi.label}
                          className="p-3 rounded-xl border"
                          style={{
                            backgroundColor: theme.surfaceHex,
                            borderColor: theme.borderHex
                          }}
                        >
                          <div className="text-[10.5px]" style={{ color: theme.mutedHex }}>
                            {kpi.label}
                          </div>
                          <div
                            className="mt-0.5 text-lg font-extrabold font-mono-tabular"
                            style={{ color: getToneColor(kpi.tone, theme.primaryHex) }}
                          >
                            {kpi.value}
                          </div>
                          {kpi.hint && (
                            <div className="mt-0.5 text-[10px]" style={{ color: theme.mutedHex }}>
                              {kpi.hint}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Chart + Bullets Body */}
                  <div
                    className={`grid gap-3 flex-1 ${
                      currentSlide.chart && currentSlide.chart.bars.length > 0
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    {currentSlide.chart && currentSlide.chart.bars.length > 0 && (
                      <div
                        className="p-3.5 rounded-xl border"
                        style={{
                          backgroundColor: theme.surfaceHex,
                          borderColor: theme.borderHex
                        }}
                      >
                        <div
                          className="text-xs font-bold mb-2.5"
                          style={{ color: theme.primaryHex }}
                        >
                          {currentSlide.chart.title}
                        </div>
                        <div className="space-y-2">
                          {currentSlide.chart.bars.map((bar) => (
                            <div
                              key={bar.label}
                              className="grid grid-cols-[108px_1fr_72px] items-center gap-2 text-[11px]"
                            >
                              <span className="truncate font-medium" title={bar.label}>
                                {bar.label}
                              </span>
                              <div className="h-2.5 rounded-full bg-black/8 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.max(5, Math.min(100, bar.value))}%`,
                                    backgroundColor: bar.accent ?? theme.accentHex
                                  }}
                                />
                              </div>
                              <span className="text-right font-mono-tabular font-semibold">
                                {bar.displayValue}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      className="p-3.5 rounded-xl border"
                      style={{
                        backgroundColor: theme.surfaceHex,
                        borderColor: theme.borderHex
                      }}
                    >
                      <ul className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
                        {currentSlide.bullets.map((bullet, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: theme.accentHex }}
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Callout Banner */}
                  {currentSlide.callout && (
                    <div
                      className="px-3.5 py-2.5 rounded-xl border text-xs"
                      style={{
                        backgroundColor: theme.bgHex,
                        borderColor: theme.secondaryHex,
                        color: theme.primaryHex
                      }}
                    >
                      <strong>{currentSlide.callout.label}:</strong> {currentSlide.callout.text}
                    </div>
                  )}

                  {/* Footer inside Slide */}
                  <div
                    className="mt-auto pt-2.5 border-t flex items-center justify-between text-[10.5px]"
                    style={{ borderColor: theme.borderHex, color: theme.mutedHex }}
                  >
                    <span className="truncate max-w-[70%]">{deck.title}</span>
                    <span className="font-mono-tabular">
                      {currentSlide.index} / {deck.slides.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Controls & Speaker Notes */}
              <div className="w-full max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 bg-[#fcfaf6] border border-[#e2d9cb] rounded-xl px-4 py-2.5">
                <div className="flex items-start gap-2 min-w-0 flex-1 text-xs text-[#544a41]">
                  <FileText className="w-4 h-4 text-[#D96B43] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    <strong className="text-[#2c2621]">Catatan Presenter:</strong>{' '}
                    {currentSlide.speakerNotes}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => Math.max(0, prev - 1))}
                    disabled={slideIdx === 0}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      slideIdx > 0
                        ? 'bg-[#efe7dc] text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
                        : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => Math.min(deck.slides.length - 1, prev + 1))}
                    disabled={slideIdx >= deck.slides.length - 1}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      slideIdx < deck.slides.length - 1
                        ? 'bg-[#efe7dc] text-[#2c2621] hover:bg-[#e5dcd0] cursor-pointer'
                        : 'bg-[#f4efe8] text-[#a4988c] cursor-not-allowed'
                    }`}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
