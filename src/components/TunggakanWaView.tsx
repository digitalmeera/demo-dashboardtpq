import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MessageSquareMore, Search, X } from 'lucide-react';
import {
  buildWhatsAppUrl,
  computeStudentArrears,
  formatReminderMessage,
  formatRupiah,
  getSantriWaliName,
} from '../utils/tpqLogic';
import { InstitutionProfile, Santri, StudentArrearsSummary, TagihanSPP } from '../types/tpq';

interface TunggakanWaViewProps {
  santriList: Santri[];
  tagihanList: TagihanSPP[];
  profile: InstitutionProfile;
  templateWa: string;
  selectedYear: number;
  initialRemindSantriId?: string | null;
  onClearInitialRemind?: () => void;
  onUpdateSantriWa?: (santriId: string, noWaWali: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const TunggakanWaView: React.FC<TunggakanWaViewProps> = ({
  santriList,
  tagihanList,
  profile,
  templateWa,
  selectedYear,
  initialRemindSantriId,
  onClearInitialRemind,
  onUpdateSantriWa,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [activeSantriId, setActiveSantriId] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState('');
  const [waNumberDraft, setWaNumberDraft] = useState('');

  const allArrears = useMemo(
    () => computeStudentArrears(santriList, tagihanList, selectedYear),
    [santriList, tagihanList, selectedYear]
  );

  const arrearsList = useMemo(
    () =>
      allArrears.filter((item) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          item.santri.namaLengkap.toLowerCase().includes(q) ||
          item.santri.namaAyah.toLowerCase().includes(q) ||
          item.santri.namaIbu.toLowerCase().includes(q) ||
          item.santri.noWaWali.toLowerCase().includes(q) ||
          item.santri.kelasJilid.toLowerCase().includes(q)
        );
      }),
    [allArrears, search]
  );

  // Always derive activeArrear from live santriList + tagihanList so Data Santri edits sync instantly
  const activeArrear = useMemo(
    () =>
      activeSantriId
        ? allArrears.find((a) => a.santri.id === activeSantriId) ?? null
        : null,
    [allArrears, activeSantriId]
  );

  const totalSeluruhTunggakan = arrearsList.reduce((sum, a) => sum + a.totalTunggakan, 0);

  const openWaModal = (item: StudentArrearsSummary) => {
    const waliName = getSantriWaliName(item.santri);
    const msg = formatReminderMessage(templateWa, {
      namaSantri: item.santri.namaLengkap,
      namaWali: waliName,
      daftarBulan: item.daftarBulanText,
      totalTunggakan: item.totalTunggakan,
      namaLembaga: profile.namaLembaga || 'TPQ Nurul Hikmah',
    });
    setActiveSantriId(item.santri.id);
    setWaNumberDraft(item.santri.noWaWali || '');
    setCustomMessage(msg);
  };

  useEffect(() => {
    if (initialRemindSantriId) {
      const match = allArrears.find((a) => a.santri.id === initialRemindSantriId);
      if (match) {
        openWaModal(match);
      }
      onClearInitialRemind?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRemindSantriId]);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(customMessage);
      onNotify('Pesan pengingat berhasil disalin ke clipboard.', 'success');
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan salin manual dari kotak teks.', 'info');
    }
  };

  const handleSaveWaNumber = () => {
    if (!activeArrear || !onUpdateSantriWa) return;
    onUpdateSantriWa(activeArrear.santri.id, waNumberDraft.trim());
  };

  const effectiveWa = (waNumberDraft || activeArrear?.santri.noWaWali || '').trim();
  const waChanged =
    Boolean(activeArrear) &&
    waNumberDraft.trim() !== (activeArrear?.santri.noWaWali || '').trim();

  return (
    <div className="space-y-5">
      {/* Summary & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Total Tunggakan Tahun {selectedYear}
          </p>
          <p className="text-xl font-bold text-amber-700 font-mono-num mt-0.5">
            {formatRupiah(totalSeluruhTunggakan)}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">
              ({arrearsList.length} santri)
            </span>
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari santri, nama ayah/ibu, atau no. WA..."
            aria-label="Cari santri menunggak"
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b5d3b]"
          />
        </div>
      </div>

      {/* Arrears List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {arrearsList.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada tunggakan ditemukan untuk tahun {selectedYear}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Semua tagihan SPP tercatat lunas atau tidak cocok dengan pencarian.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {arrearsList.map((item) => {
              const waliName = getSantriWaliName(item.santri);
              return (
                <div
                  key={item.santri.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900">
                        {item.santri.namaLengkap}
                      </h3>
                      <span className="text-xs text-slate-500">
                        · {item.santri.kelasJilid} · Wali: {waliName} (
                        <span className="font-mono-num">
                          {item.santri.noWaWali || 'Belum ada nomor'}
                        </span>
                        )
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Bulan tertunggak:{' '}
                      <span className="font-medium text-slate-800">{item.daftarBulanText}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500">Total Tunggakan</p>
                      <p className="text-base font-bold text-amber-700 font-mono-num">
                        {formatRupiah(item.totalTunggakan)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openWaModal(item)}
                      aria-label={`Ingatkan ${item.santri.namaLengkap} via WhatsApp`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <MessageSquareMore className="w-4 h-4" />
                      <span>Ingatkan</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* WhatsApp Preview & Launch Modal */}
      {activeArrear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wa-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 id="wa-modal-title" className="text-base font-bold text-slate-900">
                  Kirim Pengingat WhatsApp
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tujuan: {getSantriWaliName(activeArrear.santri)} (
                  <span className="font-mono-num">
                    {activeArrear.santri.noWaWali || 'Nomor belum diisi'}
                  </span>
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSantriId(null)}
                aria-label="Tutup pratinjau WhatsApp"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {onUpdateSantriWa && (
                <div>
                  <label
                    htmlFor="wa-sync-number"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    No. WA Wali (tersinkron dengan Data Santri)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="wa-sync-number"
                      type="tel"
                      value={waNumberDraft}
                      onChange={(e) => setWaNumberDraft(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                    />
                    {waChanged && (
                      <button
                        type="button"
                        onClick={handleSaveWaNumber}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#0b5d3b] text-[#0b5d3b] hover:bg-emerald-50 text-xs font-semibold cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Simpan ke Data Santri</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="wa-message-textarea" className="block text-xs font-semibold text-slate-700 mb-1">
                  Pratinjau Pesan (dapat disesuaikan sebelum dikirim)
                </label>
                <textarea
                  id="wa-message-textarea"
                  rows={5}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Pesan</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSantriId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
                {effectiveWa ? (
                  <a
                    href={buildWhatsAppUrl(effectiveWa, customMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      if (waChanged && onUpdateSantriWa) {
                        onUpdateSantriWa(activeArrear.santri.id, waNumberDraft.trim());
                      }
                      onNotify(
                        `Membuka WhatsApp untuk wali ${activeArrear.santri.namaLengkap}`,
                        'info'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold transition-colors"
                  >
                    <span>Buka WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-red-600 font-medium">
                    Nomor WA wali belum diisi
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
