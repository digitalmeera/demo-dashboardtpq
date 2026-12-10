import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Plus, Search, X } from 'lucide-react';
import {
  BULAN_INDONESIA,
  BULAN_SINGKAT,
  formatRupiah,
  formatTanggalId,
} from '../utils/tpqLogic';
import {
  MetodePembayaran,
  Santri,
  TagihanSPP,
  TagihanStatus,
  UserRole,
} from '../types/tpq';

interface TagihanSppViewProps {
  santriList: Santri[];
  tagihanList: TagihanSPP[];
  selectedYear: number;
  selectedMonth: number | 'all';
  userRole: UserRole;
  onPayBill: (
    tagihanId: string,
    bayarNominal: number,
    tanggalBayar: string,
    metodeBayar: MetodePembayaran,
    catatan: string
  ) => void;
  onGenerateMonthlyBills: (bulan: number, tahun: number) => void;
}

export const TagihanSppView: React.FC<TagihanSppViewProps> = ({
  santriList,
  tagihanList,
  selectedYear,
  selectedMonth,
  userRole,
  onPayBill,
  onGenerateMonthlyBills,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Semua' | TagihanStatus>('Semua');
  const [search, setSearch] = useState('');
  const [payingBill, setPayingBill] = useState<(TagihanSPP & { santri?: Santri }) | null>(null);
  const [nominalInput, setNominalInput] = useState('');
  const [tanggalInput, setTanggalInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [metodeInput, setMetodeInput] = useState<MetodePembayaran>('Tunai');
  const [catatanInput, setCatatanInput] = useState('');
  const [formError, setFormError] = useState('');

  const canEdit = userRole === 'Admin' || userRole === 'Bendahara';

  const santriMap = useMemo(() => {
    const map = new Map<string, Santri>();
    santriList.forEach((s) => map.set(s.id, s));
    return map;
  }, [santriList]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tagihanList
      .filter((t) => {
        if (t.tahun !== selectedYear) return false;
        if (selectedMonth !== 'all' && t.bulan !== selectedMonth) return false;
        if (statusFilter !== 'Semua' && t.status !== statusFilter) return false;
        if (q) {
          const s = santriMap.get(t.santriId);
          const matchName = s?.namaLengkap.toLowerCase().includes(q);
          const matchNis = s?.nis.toLowerCase().includes(q);
          const matchKelas = s?.kelasJilid.toLowerCase().includes(q);
          if (!matchName && !matchNis && !matchKelas) return false;
        }
        return true;
      })
      .sort((a, b) => b.bulan - a.bulan || a.id.localeCompare(b.id));
  }, [tagihanList, selectedYear, selectedMonth, statusFilter, search, santriMap]);

  const openPayModal = (bill: TagihanSPP) => {
    const sisa = Math.max(0, bill.nominalTagihan - bill.nominalTerbayar);
    setPayingBill({ ...bill, santri: santriMap.get(bill.santriId) });
    setNominalInput(String(sisa > 0 ? sisa : bill.nominalTagihan));
    setTanggalInput(new Date().toISOString().slice(0, 10));
    setMetodeInput('Tunai');
    setCatatanInput('');
    setFormError('');
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBill) return;
    const bayar = Number(nominalInput);
    if (!Number.isFinite(bayar) || bayar <= 0) {
      setFormError('Nominal pembayaran harus lebih dari Rp 0.');
      return;
    }
    if (!tanggalInput) {
      setFormError('Tanggal pembayaran wajib diisi.');
      return;
    }
    onPayBill(payingBill.id, bayar, tanggalInput, metodeInput, catatanInput.trim());
    setPayingBill(null);
  };

  const targetMonthForGenerate =
    selectedMonth === 'all' ? new Date().getMonth() + 1 : selectedMonth;

  return (
    <div className="space-y-5">
      {/* Filter & Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Filter Segmented Control */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['Semua', 'Lunas', 'Belum Lunas', 'Sebagian'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#0b5d3b] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => onGenerateMonthlyBills(targetMonthForGenerate, selectedYear)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                Buat Tagihan {BULAN_INDONESIA[targetMonthForGenerate - 1]} {selectedYear}
              </span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, atau kelas/jilid..."
            aria-label="Cari tagihan santri"
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b5d3b] focus:ring-2 focus:ring-[#0b5d3b]/15"
          />
        </div>
      </div>

      {/* Table (Desktop) & Card List (Mobile) */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filteredBills.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada data tagihan yang sesuai filter
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ubah filter status/bulan atau buat tagihan baru untuk bulan berjalan.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Santri & Kelas</th>
                    <th className="py-3 px-4">Periode</th>
                    <th className="py-3 px-4 text-right">Tagihan</th>
                    <th className="py-3 px-4 text-right">Terbayar</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Info Bayar</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBills.map((bill) => {
                    const s = santriMap.get(bill.santriId);
                    const sisa = Math.max(0, bill.nominalTagihan - bill.nominalTerbayar);
                    return (
                      <tr key={bill.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900">
                            {s?.namaLengkap || 'Santri Terhapus'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {s?.nis || '-'} · {s?.kelasJilid || '-'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          {BULAN_SINGKAT[bill.bulan - 1]} {bill.tahun}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-700">
                          {formatRupiah(bill.nominalTagihan)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-slate-900">
                          {formatRupiah(bill.nominalTerbayar)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              bill.status === 'Lunas'
                                ? 'text-[#0b5d3b]'
                                : bill.status === 'Sebagian'
                                ? 'text-amber-700'
                                : 'text-red-600'
                            }`}
                          >
                            {bill.status === 'Lunas' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            <span>{bill.status}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {bill.tanggalBayar ? (
                            <>
                              {formatTanggalId(bill.tanggalBayar)} · {bill.metodeBayar || 'Tunai'}
                            </>
                          ) : (
                            <span>Sisa {formatRupiah(sisa)}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {bill.status !== 'Lunas' && canEdit ? (
                            <button
                              type="button"
                              onClick={() => openPayModal(bill)}
                              aria-label={`Bayar SPP ${s?.namaLengkap || ''} ${BULAN_SINGKAT[bill.bulan - 1]}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Bayar</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {bill.status === 'Lunas' ? 'Selesai' : 'Lihat saja'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredBills.map((bill) => {
                const s = santriMap.get(bill.santriId);
                return (
                  <div key={bill.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {s?.namaLengkap || 'Santri Terhapus'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {BULAN_INDONESIA[bill.bulan - 1]} {bill.tahun} · {s?.kelasJilid || '-'}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          bill.status === 'Lunas'
                            ? 'text-[#0b5d3b]'
                            : bill.status === 'Sebagian'
                            ? 'text-amber-700'
                            : 'text-red-600'
                        }`}
                      >
                        {bill.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                      <span>
                        Terbayar:{' '}
                        <strong className="font-mono-num text-slate-900">
                          {formatRupiah(bill.nominalTerbayar)}
                        </strong>{' '}
                        / <span className="font-mono-num">{formatRupiah(bill.nominalTagihan)}</span>
                      </span>
                      {bill.status !== 'Lunas' && canEdit && (
                        <button
                          type="button"
                          onClick={() => openPayModal(bill)}
                          className="px-3 py-1.5 rounded-lg bg-[#0b5d3b] text-white font-semibold cursor-pointer"
                        >
                          Bayar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Modal Pencatatan Pembayaran SPP */}
      {payingBill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 id="pay-modal-title" className="text-base font-bold text-slate-900">
                  Catat Pembayaran SPP
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {payingBill.santri?.namaLengkap} · {BULAN_INDONESIA[payingBill.bulan - 1]}{' '}
                  {payingBill.tahun}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingBill(null)}
                aria-label="Tutup form pembayaran"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePaySubmit} className="mt-4 space-y-4">
              <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 flex justify-between">
                <span>Sisa tagihan:</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatRupiah(Math.max(0, payingBill.nominalTagihan - payingBill.nominalTerbayar))}
                </span>
              </div>

              <div>
                <label htmlFor="bayar-nominal" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal Pembayaran (Rp)
                </label>
                <input
                  id="bayar-nominal"
                  type="number"
                  min={1000}
                  step={500}
                  value={nominalInput}
                  onChange={(e) => setNominalInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b] focus:ring-2 focus:ring-[#0b5d3b]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bayar-tanggal" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Bayar
                  </label>
                  <input
                    id="bayar-tanggal"
                    type="date"
                    value={tanggalInput}
                    onChange={(e) => setTanggalInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="bayar-metode" className="block text-xs font-semibold text-slate-700 mb-1">
                    Metode
                  </label>
                  <select
                    id="bayar-metode"
                    value={metodeInput}
                    onChange={(e) => setMetodeInput(e.target.value as MetodePembayaran)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="bayar-catatan" className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  id="bayar-catatan"
                  type="text"
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  placeholder="Contoh: Diterima oleh Ustadzah Fatimah"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>

              {formError && <p className="text-xs text-red-600">{formError}</p>}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
