import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_GAS_WEB_APP_URL, IS_PREVIEW } from './config';
import {
  createSeedStateWithSettings,
  EMPTY_PRODUCTION_STATE,
  getInitialStateForMode,
} from './data/seedData';
import {
  AppDataState,
  Guru,
  InstitutionProfile,
  KasTransaksi,
  MetodePembayaran,
  NavTab,
  PenggunaAkses,
  Santri,
  ToastMessage,
  UserRole,
} from './types/tpq';
import {
  loadAuthSession,
  loadFromGoogleSheets,
  loadLocalState,
  saveAuthSession,
  saveLocalState,
  saveProfileToGoogleSheets,
  syncToGoogleSheets,
} from './utils/gasService';
import {
  authenticateUser,
  BULAN_SINGKAT,
  calculateBillStatus,
  computeStudentArrears,
  normalizeLogoUrl,
  renumberGuru,
  renumberSantri,
} from './utils/tpqLogic';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { TagihanSppView } from './components/TagihanSppView';
import { TunggakanWaView } from './components/TunggakanWaView';
import { BukuKasView } from './components/BukuKasView';
import { DataSantriView } from './components/DataSantriView';
import { DataGuruView } from './components/DataGuruView';
import { BackupNotifikasiView } from './components/BackupNotifikasiView';
import { ProfilAksesView } from './components/ProfilAksesView';
import { LoginPage } from './components/LoginPage';
import {
  ConfirmModal,
  LockScreenOverlay,
  ToastContainer,
} from './components/Modals';

type PendingConfirm =
  | { kind: 'delete-santri'; item: Santri }
  | { kind: 'delete-guru'; item: Guru }
  | { kind: 'delete-kas'; item: KasTransaksi }
  | { kind: 'delete-user'; item: PenggunaAkses }
  | { kind: 'reset-demo' }
  | { kind: 'seed-demo' }
  | null;

export default function App() {
  const [data, setData] = useState<AppDataState>(() => loadLocalState());
  const [loggedInUserId, setLoggedInUserId] = useState<string | null>(() => {
    // Clear any cached auth session so initial page open always shows Login first
    loadAuthSession();
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return loadLocalState().activeUserId || 'u-1';
    }
    return null;
  });
  const [loadingGas, setLoadingGas] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [quickRemindSantriId, setQuickRemindSantriId] = useState<string | null>(null);

  const initialFaviconRef = useRef<string | null>(null);

  useEffect(() => {
    saveLocalState(data);
  }, [data]);

  // Sinkronkan favicon tab browser dengan logo lembaga aktif (pertahankan favicon index.html jika kosong)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const iconLink = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!iconLink) return;
    if (initialFaviconRef.current === null) {
      initialFaviconRef.current = iconLink.href;
    }
    iconLink.href = data.profile.logoDataUrl || initialFaviconRef.current;
  }, [data.profile.logoDataUrl]);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  // Saat IS_PREVIEW === false dan URL GAS sudah terpasang, otomatis muat data dari Google Sheets
  useEffect(() => {
    if (IS_PREVIEW) return;
    const url = data.notifikasi.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL;
    if (!url) return;
    let cancelled = false;
    setLoadingGas(true);
    loadFromGoogleSheets(url).then((res) => {
      if (cancelled) return;
      setLoadingGas(false);
      if (res.ok && res.data) {
        setData((prev) => ({
          ...prev,
          profile: {
            ...EMPTY_PRODUCTION_STATE.profile,
            ...(res.data?.profile ?? {}),
            pinKunciLayar: res.data?.profile?.pinKunciLayar ?? '',
          },
          santri: Array.isArray(res.data?.santri) ? res.data.santri : prev.santri,
          guru: Array.isArray(res.data?.guru) ? res.data.guru : prev.guru,
          tagihan: Array.isArray(res.data?.tagihan) ? res.data.tagihan : prev.tagihan,
          kas: Array.isArray(res.data?.kas) ? res.data.kas : prev.kas,
          pengguna:
            Array.isArray(res.data?.pengguna) && res.data.pengguna.length > 0
              ? res.data.pengguna
              : prev.pengguna,
          notifikasi: {
            ...prev.notifikasi,
            ...(res.data?.notifikasi ?? {}),
            gasWebAppUrl: prev.notifikasi.gasWebAppUrl || url,
          },
        }));
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loggedInUser = useMemo(
    () =>
      loggedInUserId
        ? data.pengguna.find((u) => u.id === loggedInUserId && u.aktif) ?? null
        : null,
    [data.pengguna, loggedInUserId]
  );

  const activeUser = useMemo(
    () =>
      loggedInUser ??
      data.pengguna[0] ?? {
        id: 'u-1',
        nama: 'Admin TPQ',
        username: 'admin',
        password: 'nurulhikmah123',
        email: 'admin@tpqnurulhikmah.sch.id',
        peran: 'Admin' as UserRole,
        aktif: true,
      },
    [data.pengguna, loggedInUser]
  );

  const handleLogin = (username: string, password: string): boolean => {
    const matched = authenticateUser(data.pengguna, username, password);
    if (!matched) return false;
    setLoggedInUserId(matched.id);
    saveAuthSession(matched.id);
    setActiveTab('dashboard');
    setData((prev) => ({ ...prev, activeUserId: matched.id }));
    notify(`Selamat datang, ${matched.nama}.`, 'success');
    return true;
  };

  const handleLogout = () => {
    setLoggedInUserId(null);
    saveAuthSession(null);
    setActiveTab('dashboard');
    setMobileOpen(false);
    setLocked(false);
    notify('Anda telah keluar dari sesi.', 'info');
  };

  const availableYears = useMemo(() => {
    const years = new Set<number>([2026, 2025, 2024]);
    data.tagihan.forEach((t) => years.add(t.tahun));
    data.kas.forEach((k) => {
      const y = Number(k.tanggal.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [data.tagihan, data.kas]);

  const arrearsCount = useMemo(
    () => computeStudentArrears(data.santri, data.tagihan, selectedYear).length,
    [data.santri, data.tagihan, selectedYear]
  );

  // Handlers: SPP Payment
  const handlePayBill = (
    tagihanId: string,
    bayarNominal: number,
    tanggalBayar: string,
    metodeBayar: MetodePembayaran,
    catatan: string
  ) => {
    const targetBill = data.tagihan.find((t) => t.id === tagihanId);
    if (!targetBill) return;
    const santri = data.santri.find((s) => s.id === targetBill.santriId);
    const nextTerbayar = Math.min(
      targetBill.nominalTagihan,
      targetBill.nominalTerbayar + bayarNominal
    );
    const appliedBayar = nextTerbayar - targetBill.nominalTerbayar;
    const nextStatus = calculateBillStatus(targetBill.nominalTagihan, nextTerbayar);

    setData((prev) => ({
      ...prev,
      tagihan: prev.tagihan.map((t) =>
        t.id === tagihanId
          ? {
              ...t,
              nominalTerbayar: nextTerbayar,
              status: nextStatus,
              tanggalBayar,
              metodeBayar,
              catatan: catatan || t.catatan,
            }
          : t
      ),
      kas:
        appliedBayar > 0
          ? [
              ...prev.kas,
              {
                id: `k-spp-${Date.now()}`,
                tanggal: tanggalBayar,
                tipe: 'Masuk',
                kategori: 'SPP Santri',
                keterangan: `Pembayaran SPP ${santri?.namaLengkap || 'Santri'} (${
                  BULAN_SINGKAT[targetBill.bulan - 1]
                } ${targetBill.tahun}) - ${metodeBayar}`,
                nominal: appliedBayar,
                refTagihanId: tagihanId,
              },
            ]
          : prev.kas,
    }));

    notify(
      `Pembayaran SPP ${santri?.namaLengkap || ''} dicatat (${nextStatus}).`,
      'success'
    );
  };

  const handleGenerateMonthlyBills = (bulan: number, tahun: number) => {
    const aktifSantri = data.santri.filter((s) => s.status === 'Aktif');
    const existingSet = new Set(
      data.tagihan
        .filter((t) => t.bulan === bulan && t.tahun === tahun)
        .map((t) => t.santriId)
    );
    const newBills = aktifSantri
      .filter((s) => !existingSet.has(s.id))
      .map((s) => ({
        id: `t-${tahun}-${bulan}-${s.id}-${Date.now()}`,
        santriId: s.id,
        bulan,
        tahun,
        nominalTagihan: s.nominalSpp || data.profile.nominalSppDefault,
        nominalTerbayar: 0,
        status: 'Belum Lunas' as const,
      }));

    if (newBills.length === 0) {
      notify(
        `Semua santri aktif sudah memiliki tagihan untuk ${BULAN_SINGKAT[bulan - 1]} ${tahun}.`,
        'info'
      );
      return;
    }

    setData((prev) => ({
      ...prev,
      tagihan: [...prev.tagihan, ...newBills],
    }));
    notify(
      `${newBills.length} tagihan baru dibuat untuk ${BULAN_SINGKAT[bulan - 1]} ${tahun}.`,
      'success'
    );
  };

  // Handlers: Buku Kas
  const handleAddKas = (entry: Omit<KasTransaksi, 'id'>) => {
    const newItem: KasTransaksi = {
      ...entry,
      id: `k-${Date.now()}`,
    };
    setData((prev) => ({
      ...prev,
      kas: [...prev.kas, newItem],
    }));
    notify(`Transaksi Kas ${entry.tipe} berhasil disimpan.`, 'success');
  };

  // Handlers: Data Santri
  const handleAddSantri = (item: Omit<Santri, 'id' | 'no'>) => {
    setData((prev) => {
      const newSantri: Santri = {
        ...item,
        id: `s-${Date.now()}`,
        no: prev.santri.length + 1,
      };
      return {
        ...prev,
        santri: [...prev.santri, newSantri],
      };
    });
    notify(`Santri ${item.namaLengkap} berhasil ditambahkan.`, 'success');
  };

  const handleUpdateSantri = (updated: Santri) => {
    setData((prev) => ({
      ...prev,
      santri: prev.santri.map((s) => (s.id === updated.id ? updated : s)),
    }));
    notify(`Data santri ${updated.namaLengkap} diperbarui.`, 'success');
  };

  const handleUpdateSantriWa = (santriId: string, noWaWali: string) => {
    setData((prev) => ({
      ...prev,
      santri: prev.santri.map((s) =>
        s.id === santriId ? { ...s, noWaWali } : s
      ),
    }));
    notify('Nomor WA wali diperbarui dan disinkronkan ke Data Santri.', 'success');
  };

  const handleImportSantri = (items: Omit<Santri, 'id' | 'no'>[]) => {
    setData((prev) => {
      const startNo = prev.santri.length + 1;
      const added: Santri[] = items.map((item, idx) => ({
        ...item,
        id: `s-imp-${Date.now()}-${idx}`,
        no: startNo + idx,
      }));
      return {
        ...prev,
        santri: [...prev.santri, ...added],
      };
    });
    notify(`${items.length} data santri berhasil diimpor dari CSV.`, 'success');
  };

  // Handlers: Data Guru
  const handleAddGuru = (item: Omit<Guru, 'id' | 'no'>) => {
    setData((prev) => {
      const nextNo = prev.guru.length + 1;
      const newGuru: Guru = {
        ...item,
        id: `g-${Date.now()}`,
        no: nextNo,
      };
      return {
        ...prev,
        guru: [...prev.guru, newGuru],
      };
    });
    notify(`Data guru ${item.namaLengkap} berhasil ditambahkan.`, 'success');
  };

  const handleUpdateGuru = (updated: Guru) => {
    setData((prev) => ({
      ...prev,
      guru: prev.guru.map((g) => (g.id === updated.id ? updated : g)),
    }));
    notify(`Data guru ${updated.namaLengkap} diperbarui.`, 'success');
  };

  // Confirmation Executor
  const handleConfirmAction = () => {
    if (!pendingConfirm) return;
    if (pendingConfirm.kind === 'delete-santri') {
      const target = pendingConfirm.item;
      setData((prev) => ({
        ...prev,
        santri: renumberSantri(prev.santri.filter((s) => s.id !== target.id)),
        tagihan: prev.tagihan.filter((t) => t.santriId !== target.id),
      }));
      notify(`Data santri ${target.namaLengkap} telah dihapus.`, 'success');
    } else if (pendingConfirm.kind === 'delete-guru') {
      const target = pendingConfirm.item;
      setData((prev) => ({
        ...prev,
        guru: renumberGuru(prev.guru.filter((g) => g.id !== target.id)),
      }));
      notify(`Data guru ${target.namaLengkap} telah dihapus.`, 'success');
    } else if (pendingConfirm.kind === 'delete-kas') {
      const target = pendingConfirm.item;
      setData((prev) => ({
        ...prev,
        kas: prev.kas.filter((k) => k.id !== target.id),
      }));
      notify('Transaksi buku kas telah dihapus.', 'success');
    } else if (pendingConfirm.kind === 'delete-user') {
      const target = pendingConfirm.item;
      setData((prev) => ({
        ...prev,
        pengguna: prev.pengguna.filter((u) => u.id !== target.id),
      }));
      notify(`Pengelola ${target.nama} telah dihapus.`, 'success');
    } else if (pendingConfirm.kind === 'reset-demo') {
      setData(getInitialStateForMode(IS_PREVIEW, DEFAULT_GAS_WEB_APP_URL));
      setSelectedYear(2026);
      setSelectedMonth('all');
      notify(
        IS_PREVIEW
          ? 'Data contoh TPQ Nurul Hikmah berhasil dipulihkan.'
          : 'Data lokal telah dikosongkan sesuai mode produksi.',
        'success'
      );
    } else if (pendingConfirm.kind === 'seed-demo') {
      const seeded = createSeedStateWithSettings(data, DEFAULT_GAS_WEB_APP_URL);
      setData(seeded);
      setSelectedYear(2026);
      setSelectedMonth('all');
      const gasUrl = seeded.notifikasi.gasWebAppUrl.trim();
      if (gasUrl) {
        notify('Mengisi data contoh ke aplikasi & Google Sheets...', 'info');
        void syncToGoogleSheets(gasUrl, seeded).then((res) => {
          if (res.ok && res.timestamp) {
            setData((prev) => ({
              ...prev,
              notifikasi: { ...prev.notifikasi, terakhirSinkron: res.timestamp },
            }));
          }
          notify(
            res.ok
              ? 'Data contoh berhasil diisi ke aplikasi & Google Sheets.'
              : `Data contoh dimuat di aplikasi, namun gagal sinkron ke Sheets: ${res.message}`,
            res.ok ? 'success' : 'error'
          );
        });
      } else {
        notify(
          'Data contoh dimuat ke aplikasi. Tempel URL Web App GAS di menu Backup & Notifikasi lalu klik Sinkronkan ke Google Sheets.',
          'success'
        );
      }
    }
    setPendingConfirm(null);
  };

  const confirmDialogConfig = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.kind === 'delete-santri') {
      return {
        title: 'Hapus Data Santri?',
        description: `Anda yakin ingin menghapus "${pendingConfirm.item.namaLengkap}" beserta seluruh riwayat tagihan SPP-nya? Tindakan ini tidak dapat dibatalkan.`,
        confirmLabel: 'Hapus Santri',
      };
    }
    if (pendingConfirm.kind === 'delete-guru') {
      return {
        title: 'Hapus Data Guru?',
        description: `Data guru "${pendingConfirm.item.namaLengkap}" (NIK: ${pendingConfirm.item.nik}) akan dihapus dari daftar tabel guru.`,
        confirmLabel: 'Hapus Guru',
      };
    }
    if (pendingConfirm.kind === 'delete-kas') {
      return {
        title: 'Hapus Transaksi Kas?',
        description: `Transaksi "${pendingConfirm.item.keterangan}" akan dihapus permanen dan saldo berjalan akan dihitung ulang.`,
        confirmLabel: 'Hapus Transaksi',
      };
    }
    if (pendingConfirm.kind === 'delete-user') {
      return {
        title: 'Hapus Akses Pengelola?',
        description: `Pengguna "${pendingConfirm.item.nama}" tidak akan bisa login lagi ke sistem.`,
        confirmLabel: 'Hapus Pengelola',
      };
    }
    if (pendingConfirm.kind === 'seed-demo') {
      return {
        title: 'Isi Data Contoh ke Aplikasi & Spreadsheet?',
        description: data.notifikasi.gasWebAppUrl.trim()
          ? 'Data contoh (10 santri, 4 guru, tagihan SPP, buku kas, dan akun pengelola) akan diisi ke aplikasi dan langsung dikirim ke Google Sheets Anda.'
          : 'Data contoh (10 santri, 4 guru, tagihan SPP, buku kas, dan akun pengelola) akan diisi ke aplikasi sebagai panduan. Setelah itu Anda dapat menempel URL GAS dan klik Sinkronkan ke Google Sheets.',
        confirmLabel: 'Ya, Isi Data Contoh',
      };
    }
    return {
      title: IS_PREVIEW ? 'Reset ke Data Contoh?' : 'Kosongkan Data Lokal?',
      description: IS_PREVIEW
        ? 'Seluruh perubahan lokal akan diganti kembali dengan data contoh awal TPQ Nurul Hikmah.'
        : 'Seluruh data lokal di browser akan dikosongkan. Anda dapat memuat ulang data dari Google Sheets.',
      confirmLabel: IS_PREVIEW ? 'Ya, Reset Data' : 'Ya, Kosongkan',
    };
  })();

  if (!loggedInUser) {
    return (
      <>
        <LoginPage
          profile={data.profile}
          onLogin={handleLogin}
          loadingSpreadsheet={loadingGas}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        profile={data.profile}
        activeUser={activeUser}
        arrearsCount={arrearsCount}
        onLockScreen={() => {
          setLocked(true);
          if (!IS_PREVIEW) {
            const gasUrl = (data.notifikasi.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL).trim();
            if (gasUrl) {
              void loadFromGoogleSheets(gasUrl).then((res) => {
                if (res.ok && res.data) {
                  setData((prev) => ({
                    ...prev,
                    profile: {
                      ...EMPTY_PRODUCTION_STATE.profile,
                      ...(res.data?.profile ?? {}),
                      pinKunciLayar: res.data?.profile?.pinKunciLayar ?? '',
                    },
                    pengguna:
                      Array.isArray(res.data?.pengguna) && res.data.pengguna.length > 0
                        ? res.data.pengguna
                        : prev.pengguna,
                  }));
                }
              });
            }
          }
        }}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          activeTab={activeTab}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          availableYears={availableYears}
          onChangeYear={setSelectedYear}
          onChangeMonth={setSelectedMonth}
          onOpenMobileMenu={() => setMobileOpen(true)}
          activeUser={activeUser}
          gasConnected={Boolean(data.notifikasi.gasWebAppUrl)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={data}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              onNavigate={setActiveTab}
              onQuickRemind={(santriId) => {
                setQuickRemindSantriId(santriId);
                setActiveTab('tunggakan');
              }}
              onRequestSeedDemo={() => setPendingConfirm({ kind: 'seed-demo' })}
            />
          )}

          {activeTab === 'tagihan' && (
            <TagihanSppView
              santriList={data.santri}
              tagihanList={data.tagihan}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              userRole={activeUser.peran}
              onPayBill={handlePayBill}
              onGenerateMonthlyBills={handleGenerateMonthlyBills}
            />
          )}

          {activeTab === 'tunggakan' && (
            <TunggakanWaView
              santriList={data.santri}
              tagihanList={data.tagihan}
              profile={data.profile}
              templateWa={data.notifikasi.templateWa}
              selectedYear={selectedYear}
              initialRemindSantriId={quickRemindSantriId}
              onClearInitialRemind={() => setQuickRemindSantriId(null)}
              onUpdateSantriWa={handleUpdateSantriWa}
              onNotify={notify}
            />
          )}

          {activeTab === 'kas' && (
            <BukuKasView
              kasList={data.kas}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
              namaLembaga={data.profile.namaLembaga}
              userRole={activeUser.peran}
              onAddKas={handleAddKas}
              onRequestDeleteKas={(item) => setPendingConfirm({ kind: 'delete-kas', item })}
              onNotify={notify}
            />
          )}

          {activeTab === 'santri' && (
            <DataSantriView
              santriList={data.santri}
              defaultSpp={data.profile.nominalSppDefault}
              userRole={activeUser.peran}
              onAddSantri={handleAddSantri}
              onUpdateSantri={handleUpdateSantri}
              onImportSantri={handleImportSantri}
              onRequestDeleteSantri={(item) =>
                setPendingConfirm({ kind: 'delete-santri', item })
              }
              onNotify={notify}
            />
          )}

          {activeTab === 'guru' && (
            <DataGuruView
              guruList={data.guru}
              userRole={activeUser.peran}
              onAddGuru={handleAddGuru}
              onUpdateGuru={handleUpdateGuru}
              onRequestDeleteGuru={(item) =>
                setPendingConfirm({ kind: 'delete-guru', item })
              }
              onNotify={notify}
            />
          )}

          {activeTab === 'backup' && (
            <BackupNotifikasiView
              data={data}
              onUpdateTemplate={(templateWa) =>
                setData((prev) => ({
                  ...prev,
                  notifikasi: { ...prev.notifikasi, templateWa },
                }))
              }
              onUpdateGasUrl={(gasWebAppUrl, terakhirSinkron) =>
                setData((prev) => ({
                  ...prev,
                  notifikasi: {
                    ...prev.notifikasi,
                    gasWebAppUrl,
                    terakhirSinkron: terakhirSinkron ?? prev.notifikasi.terakhirSinkron,
                  },
                }))
              }
              onRestoreData={(restored) => setData(restored)}
              onRequestResetDemo={() => setPendingConfirm({ kind: 'reset-demo' })}
              onRequestSeedDemo={() => setPendingConfirm({ kind: 'seed-demo' })}
              onNotify={notify}
            />
          )}

          {activeTab === 'profil' && (
            <ProfilAksesView
              profile={data.profile}
              pengguna={data.pengguna}
              activeUserId={data.activeUserId}
              gasConnected={Boolean((data.notifikasi.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL).trim())}
              onSaveProfile={(nextProfile: InstitutionProfile) => {
                const normalizedProfile: InstitutionProfile = {
                  ...nextProfile,
                  logoDataUrl: normalizeLogoUrl(nextProfile.logoDataUrl),
                };
                const nextState: AppDataState = {
                  ...data,
                  profile: normalizedProfile,
                };
                setData(nextState);

                const gasUrl = (
                  data.notifikasi.gasWebAppUrl || DEFAULT_GAS_WEB_APP_URL
                ).trim();
                if (gasUrl) {
                  notify('Menyimpan profil & logo ke Google Sheets...', 'info');
                  void saveProfileToGoogleSheets(
                    gasUrl,
                    normalizedProfile,
                    nextState
                  ).then((res) => {
                    if (res.ok && res.timestamp) {
                      setData((prev) => ({
                        ...prev,
                        notifikasi: {
                          ...prev.notifikasi,
                          terakhirSinkron: res.timestamp,
                        },
                      }));
                    }
                    notify(
                      res.ok
                        ? 'Profil & logo berhasil disimpan ke browser dan Google Sheets.'
                        : `Profil disimpan di browser, namun gagal sync ke Sheets: ${res.message}`,
                      res.ok ? 'success' : 'error'
                    );
                  });
                } else {
                  notify('Profil & logo TPQ berhasil diperbarui.', 'success');
                }
              }}
              onSwitchUser={(activeUserId) => {
                setData((prev) => ({ ...prev, activeUserId }));
                const chosen = data.pengguna.find((u) => u.id === activeUserId);
                if (chosen) {
                  notify(`Beralih ke akun ${chosen.nama} (${chosen.peran}).`, 'info');
                }
              }}
              onAddUser={(u) => {
                setData((prev) => ({
                  ...prev,
                  pengguna: [...prev.pengguna, { ...u, id: `u-${Date.now()}` }],
                }));
                notify(`Pengelola ${u.nama} ditambahkan.`, 'success');
              }}
              onChangeUserRole={(userId, peran) => {
                setData((prev) => ({
                  ...prev,
                  pengguna: prev.pengguna.map((u) =>
                    u.id === userId ? { ...u, peran } : u
                  ),
                }));
                notify('Peran pengguna berhasil diperbarui.', 'success');
              }}
              onRequestDeleteUser={(item) =>
                setPendingConfirm({ kind: 'delete-user', item })
              }
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Confirmation Modal */}
      {confirmDialogConfig && (
        <ConfirmModal
          open={Boolean(pendingConfirm)}
          title={confirmDialogConfig.title}
          description={confirmDialogConfig.description}
          confirmLabel={confirmDialogConfig.confirmLabel}
          onConfirm={handleConfirmAction}
          onCancel={() => setPendingConfirm(null)}
        />
      )}

      {/* Lock Screen */}
      <LockScreenOverlay
        locked={locked}
        profile={data.profile}
        activeUserPassword={activeUser.password}
        onUnlock={() => {
          setLocked(false);
          notify('Layar dibuka kembali.', 'info');
        }}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
