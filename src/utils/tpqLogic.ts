import {
  AppDataState,
  DashboardMetrics,
  KasTransaksi,
  KasWithBalance,
  MonthlySummaryItem,
  Santri,
  StudentArrearsSummary,
  TagihanSPP,
  TagihanStatus,
  UserRole,
} from '../types/tpq';

export const BULAN_INDONESIA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat('id-ID').format(Math.abs(safe));
  return safe < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatTanggalId(isoDate?: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || month < 1 || month > 12 || !day) return isoDate;
  return `${day} ${BULAN_SINGKAT[month - 1]} ${year}`;
}

export function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function formatReminderMessage(
  template: string,
  params: {
    namaSantri: string;
    namaWali: string;
    daftarBulan: string;
    totalTunggakan: number;
    namaLembaga: string;
  }
): string {
  return template
    .replace(/\{nama_santri\}/g, params.namaSantri)
    .replace(/\{nama_wali\}/g, params.namaWali)
    .replace(/\{daftar_bulan\}/g, params.daftarBulan)
    .replace(/\{total_tunggakan\}/g, formatRupiah(params.totalTunggakan))
    .replace(/\{nama_lembaga\}/g, params.namaLembaga);
}

export function calculateBillStatus(
  nominalTagihan: number,
  nominalTerbayar: number
): TagihanStatus {
  if (nominalTerbayar >= nominalTagihan && nominalTagihan > 0) {
    return 'Lunas';
  }
  if (nominalTerbayar > 0) {
    return 'Sebagian';
  }
  return 'Belum Lunas';
}

export function computeDashboardMetrics(
  data: Pick<AppDataState, 'santri' | 'tagihan' | 'kas'>,
  year: number,
  month: number | 'all' = 'all'
): DashboardMetrics {
  const filteredTagihan = data.tagihan.filter(
    (t) => t.tahun === year && (month === 'all' || t.bulan === month)
  );

  const totalPemasukanSpp = filteredTagihan.reduce(
    (sum, t) => sum + Math.min(t.nominalTerbayar, t.nominalTagihan),
    0
  );

  const totalTunggakan = filteredTagihan.reduce(
    (sum, t) => sum + Math.max(0, t.nominalTagihan - t.nominalTerbayar),
    0
  );

  const lunasCount = filteredTagihan.filter((t) => t.status === 'Lunas').length;
  const persentaseLunas =
    filteredTagihan.length > 0
      ? Math.round((lunasCount / filteredTagihan.length) * 100)
      : 0;

  const filteredKas = data.kas.filter((k) => {
    const [kYear, kMonth] = k.tanggal.split('-').map(Number);
    if (kYear !== year) return false;
    if (month !== 'all' && kMonth !== month) return false;
    return true;
  });

  const kasMasukTotal = filteredKas
    .filter((k) => k.tipe === 'Masuk')
    .reduce((sum, k) => sum + k.nominal, 0);

  const kasMasukLain = filteredKas
    .filter((k) => k.tipe === 'Masuk' && !k.refTagihanId && k.kategori !== 'SPP Santri')
    .reduce((sum, k) => sum + k.nominal, 0);

  const kasKeluar = filteredKas
    .filter((k) => k.tipe === 'Keluar')
    .reduce((sum, k) => sum + k.nominal, 0);

  const kasBersih = kasMasukTotal - kasKeluar;

  const jumlahSantriAktif = data.santri.filter((s) => s.status === 'Aktif').length;

  const penunggakIds = new Set(
    filteredTagihan
      .filter((t) => t.nominalTagihan - t.nominalTerbayar > 0)
      .map((t) => t.santriId)
  );

  return {
    totalPemasukanSpp,
    totalTunggakan,
    kasMasukLain,
    kasKeluar,
    kasBersih,
    jumlahSantriAktif,
    jumlahPenunggak: penunggakIds.size,
    persentaseLunas,
  };
}

export function computeMonthlySummary(
  data: Pick<AppDataState, 'tagihan' | 'kas'>,
  year: number
): MonthlySummaryItem[] {
  return BULAN_SINGKAT.map((label, idx) => {
    const bulan = idx + 1;
    const pemasukanSpp = data.tagihan
      .filter((t) => t.tahun === year && t.bulan === bulan)
      .reduce((sum, t) => sum + t.nominalTerbayar, 0);

    const kasBulan = data.kas.filter((k) => {
      const [kYear, kMonth] = k.tanggal.split('-').map(Number);
      return kYear === year && kMonth === bulan;
    });

    const pemasukanLain = kasBulan
      .filter((k) => k.tipe === 'Masuk' && !k.refTagihanId && k.kategori !== 'SPP Santri')
      .reduce((sum, k) => sum + k.nominal, 0);

    const pengeluaran = kasBulan
      .filter((k) => k.tipe === 'Keluar')
      .reduce((sum, k) => sum + k.nominal, 0);

    return {
      bulan,
      label,
      pemasukanSpp,
      pemasukanLain,
      pengeluaran,
    };
  });
}

export function computeStudentArrears(
  santriList: Santri[],
  tagihanList: TagihanSPP[],
  year: number | 'all' = 'all'
): StudentArrearsSummary[] {
  const santriMap = new Map<string, Santri>();
  for (const s of santriList) {
    santriMap.set(s.id, s);
  }

  const grouped = new Map<string, TagihanSPP[]>();
  for (const t of tagihanList) {
    if (year !== 'all' && t.tahun !== year) continue;
    const sisa = t.nominalTagihan - t.nominalTerbayar;
    if (sisa <= 0) continue;
    const existing = grouped.get(t.santriId) ?? [];
    existing.push(t);
    grouped.set(t.santriId, existing);
  }

  const results: StudentArrearsSummary[] = [];
  for (const [santriId, bills] of grouped.entries()) {
    const santri = santriMap.get(santriId);
    if (!santri) continue;
    const sorted = [...bills].sort((a, b) =>
      a.tahun !== b.tahun ? a.tahun - b.tahun : a.bulan - b.bulan
    );
    const totalTunggakan = sorted.reduce(
      (sum, b) => sum + Math.max(0, b.nominalTagihan - b.nominalTerbayar),
      0
    );
    const daftarBulanText = sorted
      .map((b) => `${BULAN_SINGKAT[b.bulan - 1]} ${b.tahun}`)
      .join(', ');

    results.push({
      santri,
      tagihanBelumLunas: sorted,
      totalTunggakan,
      daftarBulanText,
    });
  }

  return results.sort((a, b) => b.totalTunggakan - a.totalTunggakan);
}

export function computeLedgerWithBalance(
  kasList: KasTransaksi[],
  year: number | 'all' = 'all',
  month: number | 'all' = 'all'
): KasWithBalance[] {
  const filtered = kasList.filter((k) => {
    const [kYear, kMonth] = k.tanggal.split('-').map(Number);
    if (year !== 'all' && kYear !== year) return false;
    if (month !== 'all' && kMonth !== month) return false;
    return true;
  });

  const chronological = [...filtered].sort((a, b) =>
    a.tanggal.localeCompare(b.tanggal) || a.id.localeCompare(b.id)
  );

  let running = 0;
  const withBalance: KasWithBalance[] = chronological.map((item) => {
    running += item.tipe === 'Masuk' ? item.nominal : -item.nominal;
    return {
      ...item,
      saldoBerjalan: running,
    };
  });

  // Display newest first while keeping accurate chronological running balance
  return withBalance.reverse();
}

export function exportToCsv(headers: string[], rows: (string | number)[][]): string {
  const escapeCell = (val: string | number): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = headers.map(escapeCell).join(',');
  const rowLines = rows.map((row) => row.map(escapeCell).join(','));
  return [headerLine, ...rowLines].join('\n');
}

export function getSantriWaliName(
  santri: Pick<Santri, 'namaAyah' | 'namaIbu'>
): string {
  if (santri.namaAyah?.trim()) return `Bpk. ${santri.namaAyah.trim()}`;
  if (santri.namaIbu?.trim()) return `Ibu ${santri.namaIbu.trim()}`;
  return 'Bapak/Ibu Wali';
}

export function parseCsvSantri(
  csvText: string,
  defaultSpp: number
): Omit<Santri, 'id' | 'no'>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const results: Omit<Santri, 'id' | 'no'>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 4) continue;

    // Support both full 18-column CSV and legacy 7-column CSV
    if (cols.length >= 16) {
      const [
        _no,
        tahunMasuk = String(new Date().getFullYear()),
        nis,
        namaLengkap,
        kelasJilid,
        nik = '',
        tempatLahir = '',
        tanggalLahir = '',
        jkRaw = 'Laki-laki',
        namaAyah = '',
        namaIbu = '',
        noWaWali = '',
        alamatRumah = '',
        desaKelurahan = '',
        kecamatan = '',
        kabupaten = '',
        nominalStr = '',
        statusStr = 'Aktif',
      ] = cols;
      if (!namaLengkap) continue;
      const nominal = Number(nominalStr.replace(/\D/g, '')) || defaultSpp;
      const status =
        statusStr === 'Lulus' || statusStr === 'Nonaktif' ? statusStr : 'Aktif';
      const jenisKelamin = jkRaw === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
      results.push({
        tahunMasuk: tahunMasuk || String(new Date().getFullYear()),
        nis: nis || `NH-${String(Date.now()).slice(-4)}${i}`,
        namaLengkap,
        kelasJilid: kelasJilid || 'Iqra 1',
        nik,
        tempatLahir,
        tanggalLahir,
        jenisKelamin,
        namaAyah,
        namaIbu,
        noWaWali,
        alamatRumah,
        desaKelurahan,
        kecamatan,
        kabupaten,
        nominalSpp: nominal,
        status,
      });
    } else {
      const [nis, namaLengkap, kelasJilid, namaWali, noWaWali = '', nominalStr = '', statusStr = 'Aktif'] = cols;
      if (!namaLengkap) continue;
      const nominal = Number(nominalStr.replace(/\D/g, '')) || defaultSpp;
      const status =
        statusStr === 'Lulus' || statusStr === 'Nonaktif' ? statusStr : 'Aktif';
      results.push({
        tahunMasuk: String(new Date().getFullYear()),
        nis: nis || `NH-${String(Date.now()).slice(-4)}${i}`,
        namaLengkap,
        kelasJilid: kelasJilid || 'Iqra 1',
        nik: '',
        tempatLahir: '',
        tanggalLahir: '',
        jenisKelamin: 'Laki-laki',
        namaAyah: namaWali || 'Wali Santri',
        namaIbu: '',
        noWaWali,
        alamatRumah: '',
        desaKelurahan: '',
        kecamatan: '',
        kabupaten: '',
        nominalSpp: nominal,
        status,
      });
    }
  }
  return results;
}

export function authenticateUser<
  T extends { id: string; username: string; password: string; aktif: boolean }
>(penggunaList: T[], username: string, password: string): T | null {
  const u = username.trim().toLowerCase();
  const p = password;
  if (!u || !p) return null;
  return (
    penggunaList.find(
      (user) =>
        user.aktif &&
        user.username.trim().toLowerCase() === u &&
        user.password === p
    ) ?? null
  );
}

export function renumberGuru<T extends { no: number }>(list: T[]): T[] {
  return list.map((item, idx) => ({ ...item, no: idx + 1 }));
}

export function renumberSantri<T extends { no: number }>(list: T[]): T[] {
  return list.map((item, idx) => ({ ...item, no: idx + 1 }));
}

export function normalizeLogoUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;

  // Konversi link share Google Drive menjadi link gambar langsung
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w400`;
  }
  const openOrUcMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i
  );
  if (openOrUcMatch?.[1]) {
    return `https://drive.google.com/thumbnail?id=${openOrUcMatch[1]}&sz=w400`;
  }

  return trimmed;
}

export function isValidLogoInput(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  );
}

export function verifyLockScreenPin(params: {
  pinInput: string;
  isPreview: boolean;
  profilePin?: string;
  activeUserPassword?: string;
}): boolean {
  const input = (params.pinInput || '').trim();
  if (!input) return false;
  const configuredPin = (params.profilePin || '').trim();

  if (params.isPreview) {
    const expected = configuredPin || '123456';
    return input === expected;
  }

  if (configuredPin) {
    return input === configuredPin;
  }

  const fallbackPassword = params.activeUserPassword || '';
  return Boolean(fallbackPassword) && params.pinInput === fallbackPassword;
}

export function getVisiblePenggunaForUser<
  T extends { id: string; peran: UserRole }
>(penggunaList: T[], activeUserId: string): T[] {
  const active = penggunaList.find((u) => u.id === activeUserId);
  if (!active) return [];
  if (active.peran === 'Admin') return penggunaList;
  return [active];
}


