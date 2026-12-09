import { FormEvent, useEffect, useState } from 'react';
import { Presentation, Send, Sparkles, X } from 'lucide-react';
import {
  PPT_STYLE_THEMES,
  PptBriefInput,
  PptDesignStyle
} from '../utils/pptGenerator';

interface PptBriefModalProps {
  open: boolean;
  onSubmitBrief: (brief: PptBriefInput) => void;
  onClose: () => void;
}

const SLIDE_COUNTS = [3, 4, 5, 6, 7, 8];

export function PptBriefModal({ open, onSubmitBrief, onClose }: PptBriefModalProps) {
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState('Manajemen & Tim Operasional');
  const [notes, setNotes] = useState('');
  const [slideCount, setSlideCount] = useState(5);
  const [style, setStyle] = useState<PptDesignStyle>('editorial_clean');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFillExample = () => {
    setTitle('Evaluasi Kualitas Data & Efisiensi Operasional Q4');
    setAudience('Direksi & Lead Operasional');
    setNotes(
      'Ringkasan skor kelengkapan data transaksi 94%.\nStandarisasi format tanggal ISO dan pembersihan kode menu.\nRekomendasi otomatisasi validasi harian sebelum closing.'
    );
    setSlideCount(5);
    setStyle('warm_executive');
    setErrorMsg(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (cleanTitle.length < 3) {
      setErrorMsg('Isi judul presentasi terlebih dahulu (minimal 3 karakter).');
      return;
    }
    setErrorMsg(null);
    onSubmitBrief({
      title: cleanTitle,
      audience: audience.trim() || undefined,
      notes: notes.trim(),
      slideCount,
      style
    });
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
        aria-labelledby="ppt-brief-modal-title"
        data-testid="ppt-brief-modal"
        className="w-full max-w-xl max-h-[90vh] flex flex-col bg-[#fcfaf6] border border-[#dcd2c4] rounded-2xl shadow-[0_24px_60px_rgba(44,38,33,0.22)] text-[#2c2621] overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-[#e8dfd2] bg-[#f8f3eb]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center shrink-0">
              <Presentation className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#72655a]">
                Lantai 2 · Creative PPT Studio
              </div>
              <h2
                id="ppt-brief-modal-title"
                className="text-base sm:text-lg font-bold tracking-tight text-[#2c2621]"
              >
                Brief Presentasi Baru
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form brief presentasi"
            className="p-2 rounded-xl text-[#6d6157] hover:text-[#2c2621] hover:bg-[#ece4d7] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="cozy-scroll p-5 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 text-xs text-[#63584f]">
            <span>Tim Lantai 2 (05–07) akan merancang alur, layout, dan grafik otomatis.</span>
            <button
              type="button"
              onClick={handleFillExample}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#efe7dc] text-[#3f3730] hover:bg-[#e5dcd0] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-[#c87d4b]" />
              <span>Isi Contoh Brief</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="ppt-brief-title"
              className="block text-xs font-semibold text-[#4c4239] mb-1.5"
            >
              Judul Presentasi <span className="text-[#b5473c]">*</span>
            </label>
            <input
              id="ppt-brief-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Contoh: Laporan Bulanan Kualitas Data Order & Menu"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5efe6] border border-[#dcd2c4] text-sm text-[#2c2621] placeholder:text-[#988b7f] focus:outline-none focus:border-[#D96B43]"
            />
            {errorMsg && (
              <p className="mt-1.5 text-xs font-medium text-[#b5473c]" role="alert">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ppt-brief-audience"
                className="block text-xs font-semibold text-[#4c4239] mb-1.5"
              >
                Audiens / Tujuan (Opsional)
              </label>
              <input
                id="ppt-brief-audience"
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Misal: Tim Operasional"
                className="w-full px-3 py-2 rounded-xl bg-[#f5efe6] border border-[#dcd2c4] text-xs text-[#2c2621] placeholder:text-[#988b7f] focus:outline-none focus:border-[#D96B43]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#4c4239] mb-1.5">
                Target Jumlah Slide
              </span>
              <div
                className="grid grid-cols-6 gap-1 bg-[#efe7dc] p-1 rounded-xl"
                role="group"
                aria-label="Pilih jumlah slide"
              >
                {SLIDE_COUNTS.map((count) => {
                  const active = slideCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setSlideCount(count)}
                      aria-pressed={active}
                      className={`py-1.5 rounded-lg text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#fcfaf6] text-[#2c2621] shadow-xs'
                          : 'text-[#665b51] hover:text-[#2c2621]'
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="ppt-brief-notes"
              className="block text-xs font-semibold text-[#4c4239] mb-1.5"
            >
              Poin Utama / Catatan Konten (1 baris = 1 poin)
            </label>
            <textarea
              id="ppt-brief-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tuliskan poin utama, temuan angka, atau langkah tindak lanjut yang ingin muncul di slide..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f5efe6] border border-[#dcd2c4] text-xs leading-relaxed text-[#2c2621] placeholder:text-[#988b7f] focus:outline-none focus:border-[#D96B43]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#4c4239] mb-1.5">
              Pilihan Gaya Visual Studio
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.values(PPT_STYLE_THEMES) as Array<(typeof PPT_STYLE_THEMES)[PptDesignStyle]>).map(
                (theme) => {
                  const active = style === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setStyle(theme.id)}
                      aria-pressed={active}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#f4ece0] border-[#D96B43] shadow-xs'
                          : 'bg-[#f8f4ed] border-[#e4dbcf] hover:border-[#c9baa5]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2c2621]">{theme.label}</span>
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: theme.primaryHex }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: theme.secondaryHex }}
                          />
                        </div>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-snug text-[#6b5f55]">
                        {theme.description}
                      </p>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-[#e8dfd2] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#f1eae0] text-[#3f3730] hover:bg-[#e5dcd0] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              data-testid="submit-ppt-brief-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#D96B43] text-[#fcfaf6] hover:bg-[#c05832] transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Delegasikan ke Studio PPT</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
