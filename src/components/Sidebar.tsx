import React from 'react';
import {
  BellRing,
  BookOpenCheck,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareMore,
  ReceiptText,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { InstitutionProfile, NavTab, PenggunaAkses } from '../types/tpq';
import { TpqLogo } from './TpqLogo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  profile: InstitutionProfile;
  activeUser: PenggunaAkses;
  arrearsCount: number;
  onLockScreen: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard Analitik', icon: LayoutDashboard },
  { id: 'tagihan', label: 'Tagihan & Bayar SPP', icon: ReceiptText },
  { id: 'tunggakan', label: 'Tunggakan & WA', icon: MessageSquareMore },
  { id: 'kas', label: 'Buku Kas & Laporan', icon: BookOpenCheck },
  { id: 'santri', label: 'Data Santri', icon: Users },
  { id: 'guru', label: 'Data Guru', icon: GraduationCap },
  { id: 'backup', label: 'Backup & Notifikasi', icon: BellRing },
  { id: 'profil', label: 'Hak Akses & Profil', icon: ShieldCheck },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  profile,
  activeUser,
  arrearsCount,
  onLockScreen,
  onLogout,
}) => {
  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Header / Identitas Lembaga */}
      <div className="px-4 py-5 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <TpqLogo logoDataUrl={profile.logoDataUrl} size="md" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
              {profile.namaLembaga || 'TPQ Nurul Hikmah'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-snug break-words">
              Nomor Statistik TPQ: {profile.nomorStatistik || 'Belum diisi'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi Utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors text-left ${
                isActive
                  ? 'bg-[#0b5d3b] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'tunggakan' && arrearsCount > 0 && (
                <span
                  className={`text-xs font-mono-num font-semibold shrink-0 ${
                    isActive ? 'text-emerald-100' : 'text-amber-700'
                  }`}
                >
                  {arrearsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Action Area */}
      <div className="p-4 border-t border-slate-100 space-y-2.5 bg-slate-50/70">
        <div className="px-1 pb-1 text-xs text-slate-500 truncate">
          Masuk: <span className="font-medium text-slate-700">{activeUser.nama}</span> ({activeUser.peran})
        </div>
        <button
          type="button"
          onClick={onLockScreen}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>Kunci Layar</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-slate-600 hover:text-red-700 hover:bg-red-50 text-xs font-medium transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print" role="dialog" aria-modal="true" aria-label="Menu Navigasi">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[290px] max-w-[85vw] h-full shadow-xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
