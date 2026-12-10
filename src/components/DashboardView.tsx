import React from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Database,
  MessageSquareMore,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  BULAN_INDONESIA,
  computeDashboardMetrics,
  computeMonthlySummary,
  computeStudentArrears,
  formatRupiah,
  formatTanggalId,
} from '../utils/tpqLogic';
import { AppDataState, NavTab } from '../types/tpq';

interface DashboardViewProps {
  data: AppDataState;
  selectedYear: number;
  selectedMonth: number | 'all';
  onNavigate: (tab: NavTab) => void;
  onQuickRemind: (santriId: string) => void;
  onRequestSeedDemo: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  selectedYear,
  selectedMonth,
  onNavigate,
  onQuickRemind,
  onRequestSeedDemo,
}) => {
  const metrics = computeDashboardMetrics(data, selectedYear, selectedMonth);
  const monthly = computeMonthlySummary(data, selectedYear);
  const arrears = computeStudentArrears(data.santri, data.tagihan, selectedYear);
  const recentKas = [...data.kas]
    .filter((k) => k.tanggal.startsWith(String(selectedYear)))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5);
  const isDatabaseEmpty =
    data.santri.length === 0 && data.guru.length === 0 && data.kas.length === 0;

  const periodLabel =
    selectedMonth === 'all'
      ? `Tahun ${selectedYear}`
      : `${BULAN_INDONESIA[selectedMonth - 1]} ${selectedYear}`;

  const maxChartVal = Math.max(
    100000,
    ...monthly.map((m) => Math.max(m.pemasukanSpp + m.pemasukanLain, m.pengeluaran))
  );

  return (
    <div className="space-y-6">
      {isDatabaseEmpty && (
        <section
          aria-label="Panduan Mulai Database Kosong"
          className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Database masih kosong
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Anda dapat mengisi data contoh ke aplikasi &amp; Google Sheets sebagai panduan format pengisian, atau menghubungkan URL Google Apps Script terlebih dahulu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRequestSeedDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Isi Data Contoh ke Spreadsheet</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('backup')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Pengaturan Google Sheets</span>
            </button>
          </div>
        </section>
      )}

      {/* KPI Grid - 4 Columns on Desktop, 2 Columns on Tablet, 1-2 on Mobile */}
      <section aria-label="Ringkasan Metrik Utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Total Pemasukan SPP</span>
            <TrendingUp className="w-4 h-4 text-[#0b5d3b]" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-mono-num">
            {formatRupiah(metrics.totalPemasukanSpp)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {periodLabel} · {metrics.persentaseLunas}% tagihan lunas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Total Tunggakan SPP</span>
            <AlertCircle className="w-4 h-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-amber-700 font-mono-num">
            {formatRupiah(metrics.totalTunggakan)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {metrics.jumlahPenunggak} santri memiliki tunggakan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Kas Bersih Operasional</span>
            <Wallet className="w-4 h-4 text-[#0b5d3b]" aria-hidden="true" />
          </div>
          <p
            className={`mt-2.5 text-2xl font-bold font-mono-num ${
              metrics.kasBersih >= 0 ? 'text-[#0b5d3b]' : 'text-red-600'
            }`}
          >
            {formatRupiah(metrics.kasBersih)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Keluar {formatRupiah(metrics.kasKeluar)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Jumlah Santri Aktif</span>
            <Users className="w-4 h-4 text-slate-600" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-mono-num">
            {metrics.jumlahSantriAktif}{' '}
            <span className="text-sm font-normal text-slate-500">Santri</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Total terdaftar: {data.santri.length} santri
          </p>
        </div>
      </section>

      {/* Main Split: Monthly Summary Chart + Quick Action Arrears Card */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Monthly Bar Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Ringkasan Arus Kas Bulanan ({selectedYear})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan pemasukan (SPP & infaq) terhadap pengeluaran operasional
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0b5d3b]" aria-hidden="true" />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
                Pengeluaran
              </span>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <div className="min-w-[520px] grid grid-cols-12 gap-2 items-end h-52 pt-4">
              {monthly.map((m) => {
                const totalMasuk = m.pemasukanSpp + m.pemasukanLain;
                const hMasuk = Math.round((totalMasuk / maxChartVal) * 100);
                const hKeluar = Math.round((m.pengeluaran / maxChartVal) * 100);
                const isSelectedMonth = selectedMonth === m.bulan;

                return (
                  <div
                    key={m.bulan}
                    className={`flex flex-col items-center gap-2 h-full justify-end rounded-lg px-1 py-1 transition-colors ${
                      isSelectedMonth ? 'bg-emerald-50/70' : ''
                    }`}
                    title={`${m.label} ${selectedYear}: Masuk ${formatRupiah(totalMasuk)}, Keluar ${formatRupiah(m.pengeluaran)}`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-40">
                      <div
                        className="w-2.5 sm:w-3 bg-[#0b5d3b] rounded-t transition-all"
                        style={{ height: `${Math.max(totalMasuk > 0 ? 6 : 2, hMasuk)}%` }}
                      />
                      <div
                        className="w-2.5 sm:w-3 bg-amber-500 rounded-t transition-all"
                        style={{ height: `${Math.max(m.pengeluaran > 0 ? 6 : 2, hKeluar)}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        isSelectedMonth ? 'text-[#0b5d3b] font-bold' : 'text-slate-500'
                      }`}
                    >
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick Action Card: Follow up Arrears */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tindak Lanjut Tunggakan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Prioritas pengingat SPP tahun {selectedYear}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tunggakan')}
                className="text-xs font-semibold text-[#0b5d3b] hover:underline whitespace-nowrap cursor-pointer"
              >
                Lihat Semua
              </button>
            </div>

            {arrears.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-700">Alhamdulillah, tidak ada tunggakan</p>
                <p className="text-xs text-slate-500 mt-1">
                  Seluruh tagihan tahun {selectedYear} telah lunas.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 mt-2">
                {arrears.slice(0, 4).map((item) => (
                  <li key={item.santri.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.santri.namaLengkap}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{item.daftarBulanText}</p>
                      <p className="text-xs font-mono-num font-semibold text-amber-700 mt-0.5">
                        {formatRupiah(item.totalTunggakan)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickRemind(item.santri.id)}
                      aria-label={`Ingatkan ${item.santri.namaLengkap} via WhatsApp`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                    >
                      <MessageSquareMore className="w-3.5 h-3.5" />
                      <span>Ingatkan</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('tagihan')}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              Catat Pembayaran SPP
            </button>
          </div>
        </div>
      </section>

      {/* Recent Cashbook Activity */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Aktivitas Buku Kas Terbaru</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mutasi kas masuk dan kas keluar tahun {selectedYear}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('kas')}
            className="text-xs font-semibold text-[#0b5d3b] hover:underline whitespace-nowrap cursor-pointer"
          >
            Buka Buku Kas
          </button>
        </div>

        {recentKas.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada catatan transaksi kas pada tahun {selectedYear}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentKas.map((k) => (
              <div
                key={k.id}
                className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      k.tipe === 'Masuk'
                        ? 'bg-emerald-50 text-[#0b5d3b]'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {k.tipe === 'Masuk' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{k.keterangan}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {formatTanggalId(k.tanggal)} · {k.kategori}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold font-mono-num shrink-0 ${
                    k.tipe === 'Masuk' ? 'text-[#0b5d3b]' : 'text-red-600'
                  }`}
                >
                  {k.tipe === 'Masuk' ? '+' : '-'} {formatRupiah(k.nominal)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
