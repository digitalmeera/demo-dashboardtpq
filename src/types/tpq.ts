export type NavTab =
  | 'dashboard'
  | 'tagihan'
  | 'tunggakan'
  | 'kas'
  | 'santri'
  | 'guru'
  | 'backup'
  | 'profil';

export type SantriStatus = 'Aktif' | 'Lulus' | 'Nonaktif';

export type TagihanStatus = 'Lunas' | 'Sebagian' | 'Belum Lunas';

export type MetodePembayaran = 'Tunai' | 'Transfer Bank' | 'QRIS';

export type KasTipe = 'Masuk' | 'Keluar';

export type UserRole = 'Admin' | 'Bendahara' | 'Pengajar';

export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export interface InstitutionProfile {
  namaLembaga: string;
  nomorStatistik: string;
  alamat: string;
  telepon: string;
  kepalaTpq: string;
  nominalSppDefault: number;
  logoDataUrl: string;
  pinKunciLayar: string;
}

export interface Santri {
  id: string;
  no: number;
  tahunMasuk: string;
  nis: string;
  namaLengkap: string;
  kelasJilid: string;
  nik: string;
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  jenisKelamin: JenisKelamin;
  namaAyah: string;
  namaIbu: string;
  noWaWali: string;
  alamatRumah: string;
  desaKelurahan: string;
  kecamatan: string;
  kabupaten: string;
  nominalSpp: number;
  status: SantriStatus;
}

export interface Guru {
  id: string;
  no: number;
  namaLengkap: string;
  nik: string;
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  jenisKelamin: JenisKelamin;
  namaIbuKandung: string;
  alamatRumah: string;
  desaKelurahan: string;
  kecamatan: string;
  kabupaten: string;
}

export interface TagihanSPP {
  id: string;
  santriId: string;
  bulan: number; // 1 - 12
  tahun: number;
  nominalTagihan: number;
  nominalTerbayar: number;
  status: TagihanStatus;
  tanggalBayar?: string;
  metodeBayar?: MetodePembayaran;
  catatan?: string;
}

export interface KasTransaksi {
  id: string;
  tanggal: string; // YYYY-MM-DD
  tipe: KasTipe;
  kategori: string;
  keterangan: string;
  nominal: number;
  refTagihanId?: string;
}

export interface PenggunaAkses {
  id: string;
  nama: string;
  username: string;
  password: string;
  email: string;
  peran: UserRole;
  aktif: boolean;
}

export interface NotifikasiSettings {
  templateWa: string;
  gasWebAppUrl: string;
  terakhirSinkron?: string;
}

export interface AppDataState {
  profile: InstitutionProfile;
  santri: Santri[];
  guru: Guru[];
  tagihan: TagihanSPP[];
  kas: KasTransaksi[];
  pengguna: PenggunaAkses[];
  activeUserId: string;
  notifikasi: NotifikasiSettings;
}

export interface DashboardMetrics {
  totalPemasukanSpp: number;
  totalTunggakan: number;
  kasMasukLain: number;
  kasKeluar: number;
  kasBersih: number;
  jumlahSantriAktif: number;
  jumlahPenunggak: number;
  persentaseLunas: number;
}

export interface MonthlySummaryItem {
  bulan: number;
  label: string;
  pemasukanSpp: number;
  pemasukanLain: number;
  pengeluaran: number;
}

export interface StudentArrearsSummary {
  santri: Santri;
  tagihanBelumLunas: TagihanSPP[];
  totalTunggakan: number;
  daftarBulanText: string;
}

export interface KasWithBalance extends KasTransaksi {
  saldoBerjalan: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
