import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, Trash2, X } from 'lucide-react';
import {
  computeLedgerWithBalance,
  exportToCsv,
  formatRupiah,
  formatTanggalId,
} from '../utils/tpqLogic';
import { KasTipe, KasTransaksi, UserRole } from '../types/tpq';

interface BukuKasViewProps {
  kasList: KasTransaksi[];
  selectedYear: number;
  selectedMonth: number | 'all';
  namaLembaga: string;
  userRole: UserRole;
  onAddKas: (entry: Omit<KasTransaksi, 'id'>) => void;
  onRequestDeleteKas: (entry: KasTransaksi) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const KATEGORI_MASUK = ['Infaq & Donasi', 'SPP Santri', 'Pendaftaran Santri Baru', 'Lainnya'];
const KATEGORI_KELUAR = [
  'Bisyarah Pengajar',
  'Operasional & ATK',
  'Listrik & Kebersihan',
  'Sarana Prasarana',
  'Lainnya',
];

export const BukuKasView: React.FC<BukuKasViewProps> = ({
  kasList,
  selectedYear,
  selectedMonth,
  namaLembaga,
  userRole,
  onAddKas,
  onRequestDeleteKas,
  onNotify,
}) => {
  const [tipeFilter, setTipeFilter] = useState<'Semua' | KasTipe>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [tipe, setTipe] = useState<KasTipe>('Keluar');
  const [kategori, setKategori] = useState(KATEGORI_KELUAR[0]);
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [keterangan, setKeterangan] = useState('');
  const [nominal, setNominal] = useState('');
  const [formError, setFormError] = useState('');

  const canEdit = userRole === 'Admin' || userRole === 'Bendahara';

  const ledger = useMemo(
    () => computeLedgerWithBalance(kasList, selectedYear, selectedMonth),
    [kasList, selectedYear, selectedMonth]
  );

  const visibleRows = useMemo(
    () =>
      tipeFilter === 'Semua'
        ? ledger
        : ledger.filter((row) => row.tipe === tipeFilter),
    [ledger, tipeFilter]
  );

  const totals = useMemo(() => {
    const masuk = ledger
      .filter((r) => r.tipe === 'Masuk')
      .reduce((s, r) => s + r.nominal, 0);
    const keluar = ledger
      .filter((r) => r.tipe === 'Keluar')
      .reduce((s, r) => s + r.nominal, 0);
    return { masuk, keluar, saldo: masuk - keluar };
  }, [ledger]);

  const handleOpenAdd = () => {
    setTipe('Keluar');
    setKategori(KATEGORI_KELUAR[0]);
    setTanggal(new Date().toISOString().slice(0, 10));
    setKeterangan('');
    setNominal('');
    setFormError('');
    setModalOpen(true);
  };

  const handleTipeChange = (next: KasTipe) => {
    setTipe(next);
    setKategori(next === 'Masuk' ? KATEGORI_MASUK[0] : KATEGORI_KELUAR[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = Number(nominal);
    if (!keterangan.trim()) {
      setFormError('Keterangan transaksi wajib diisi.');
      return;
    }
    if (!Number.isFinite(nom) || nom <= 0) {
      setFormError('Nominal harus lebih dari Rp 0.');
      return;
    }
    if (!tanggal) {
      setFormError('Tanggal transaksi wajib diisi.');
      return;
    }
    onAddKas({
      tanggal,
      tipe,
      kategori,
      keterangan: keterangan.trim(),
      nominal: nom,
    });
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportToCsv(
      ['Tanggal', 'Tipe', 'Kategori', 'Keterangan', 'Nominal', 'Saldo Berjalan'],
      visibleRows.map((r) => [
        r.tanggal,
        r.tipe,
        r.kategori,
        r.keterangan,
        r.nominal,
        r.saldoBerjalan,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buku-kas-${namaLembaga.toLowerCase().replace(/\s+/g, '-')}-${selectedYear}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Laporan Buku Kas berhasil diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Print-only Header */}
      <div className="hidden print:block pb-4 border-b border-slate-300">
        <h2 className="text-xl font-bold text-slate-900">
          Laporan Buku Kas — {namaLembaga}
        </h2>
        <p className="text-sm text-slate-600">Periode Tahun {selectedYear}</p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Kas Masuk</p>
          <p className="text-xl font-bold text-[#0b5d3b] font-mono-num mt-1">
            {formatRupiah(totals.masuk)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Kas Keluar</p>
          <p className="text-xl font-bold text-red-600 font-mono-num mt-1">
            {formatRupiah(totals.keluar)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Saldo Akhir Periode</p>
          <p
            className={`text-xl font-bold font-mono-num mt-1 ${
              totals.saldo >= 0 ? 'text-slate-900' : 'text-red-600'
            }`}
          >
            {formatRupiah(totals.saldo)}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(['Semua', 'Masuk', 'Keluar'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipeFilter(t)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                tipeFilter === t
                  ? 'bg-[#0b5d3b] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t === 'Semua' ? 'Semua Transaksi' : `Kas ${t}`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Kas</span>
            </button>
          )}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {visibleRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada transaksi kas pada periode ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Kategori & Keterangan</th>
                  <th className="py-3 px-4 text-right">Masuk</th>
                  <th className="py-3 px-4 text-right">Keluar</th>
                  <th className="py-3 px-4 text-right">Saldo Berjalan</th>
                  {canEdit && <th className="py-3 px-5 text-right no-print">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap text-slate-600 text-xs sm:text-sm">
                      {formatTanggalId(row.tanggal)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{row.keterangan}</p>
                      <p className="text-xs text-slate-500">{row.kategori}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#0b5d3b] font-semibold whitespace-nowrap">
                      {row.tipe === 'Masuk' ? formatRupiah(row.nominal) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-red-600 font-semibold whitespace-nowrap">
                      {row.tipe === 'Keluar' ? formatRupiah(row.nominal) : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {formatRupiah(row.saldoBerjalan)}
                    </td>
                    {canEdit && (
                      <td className="py-3.5 px-5 text-right no-print">
                        <button
                          type="button"
                          onClick={() => onRequestDeleteKas(row)}
                          aria-label={`Hapus transaksi ${row.keterangan}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Kas Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="kas-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h3 id="kas-modal-title" className="text-base font-bold text-slate-900">
                Catat Transaksi Kas Operasional
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form kas"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jenis Transaksi
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Masuk', 'Keluar'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleTipeChange(opt)}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        tipe === opt
                          ? 'bg-[#0b5d3b] text-white border-[#0b5d3b]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Kas {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="kas-tanggal" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal
                  </label>
                  <input
                    id="kas-tanggal"
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="kas-kategori" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="kas-kategori"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    {(tipe === 'Masuk' ? KATEGORI_MASUK : KATEGORI_KELUAR).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="kas-nominal" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  id="kas-nominal"
                  type="number"
                  min={1000}
                  step={500}
                  value={nominal}
                  onChange={(e) => setNominal(e.target.value)}
                  placeholder="150000"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>

              <div>
                <label htmlFor="kas-keterangan" className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan
                </label>
                <input
                  id="kas-keterangan"
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Pembayaran bisyarah ustadz"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>

              {formError && <p className="text-xs text-red-600">{formError}</p>}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
