import React from 'react';
import { Calendar, Menu } from 'lucide-react';
import { BULAN_INDONESIA } from '../utils/tpqLogic';
import { NavTab, PenggunaAkses } from '../types/tpq';

interface HeaderProps {
  activeTab: NavTab;
  selectedYear: number;
  selectedMonth: number | 'all';
  availableYears: number[];
  onChangeYear: (year: number) => void;
  onChangeMonth: (month: number | 'all') => void;
  onOpenMobileMenu: () => void;
  activeUser: PenggunaAkses;
  gasConnected: boolean;
  syncingGas?: boolean;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard Analitik',
    subtitle: 'Ringkasan keuangan SPP, kas operasional, dan status santri',
  },
  tagihan: {
    title: 'Tagihan & Bayar SPP',
    subtitle: 'Kelola tagihan bulanan serta pencatatan pembayaran santri',
  },
  tunggakan: {
    title: 'Tunggakan & WA',
    subtitle: 'Pantau tunggakan SPP dan kirim pengingat WhatsApp ke wali santri',
  },
  kas: {
    title: 'Buku Kas & Laporan',
    subtitle: 'Catatan kas masuk/keluar operasional dan ekspor laporan',
  },
  santri: {
    title: 'Data Santri',
    subtitle: 'Kelola biodata santri, kelas/jilid, wali, dan impor/ekspor CSV',
  },
  guru: {
    title: 'Data Guru',
    subtitle: 'Daftar biodata tenaga pengajar TPQ Nurul Hikmah',
  },
  backup: {
    title: 'Backup & Notifikasi',
    subtitle: 'Cadangkan data, atur template WA, dan koneksi Google Sheets',
  },
  profil: {
    title: 'Hak Akses & Profil',
    subtitle: 'Identitas TPQ Nurul Hikmah, logo, PIN layar, dan peran pengguna',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  selectedYear,
  selectedMonth,
  availableYears,
  onChangeYear,
  onChangeMonth,
  onOpenMobileMenu,
  activeUser,
  gasConnected,
  syncingGas = false,
}) => {
  const info = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 no-print">
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-slate-900 truncate">
              {info.title}
            </h1>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 mt-0.5 truncate">
              <span>{info.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span>Peran: {activeUser.peran}</span>
              {gasConnected && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0b5d3b] font-medium">
                    {syncingGas ? 'Menyinkronkan ke Sheets...' : 'Google Sheets Terhubung'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Filter Tahun & Periode */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden sm:block" />
            <label htmlFor="filter-periode-bulan" className="sr-only">
              Filter Bulan
            </label>
            <select
              id="filter-periode-bulan"
              value={selectedMonth}
              onChange={(e) =>
                onChangeMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-transparent text-xs sm:text-sm font-medium text-slate-700 focus:outline-none cursor-pointer max-w-[96px] sm:max-w-none"
            >
              <option value="all">Semua Bulan</option>
              {BULAN_INDONESIA.map((nama, idx) => (
                <option key={nama} value={idx + 1}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1.5">
            <label htmlFor="filter-tahun" className="sr-only">
              Filter Tahun
            </label>
            <select
              id="filter-tahun"
              value={selectedYear}
              onChange={(e) => onChangeYear(Number(e.target.value))}
              className="bg-transparent text-xs sm:text-sm font-semibold text-[#0b5d3b] focus:outline-none cursor-pointer font-mono-num"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
};
