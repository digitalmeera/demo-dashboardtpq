import React, { useMemo, useRef, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import {
  exportToCsv,
  formatRupiah,
  formatTanggalId,
  parseCsvSantri,
} from '../utils/tpqLogic';
import { JenisKelamin, Santri, SantriStatus, UserRole } from '../types/tpq';

interface DataSantriViewProps {
  santriList: Santri[];
  defaultSpp: number;
  userRole: UserRole;
  onAddSantri: (santri: Omit<Santri, 'id' | 'no'>) => void;
  onUpdateSantri: (santri: Santri) => void;
  onImportSantri: (items: Omit<Santri, 'id' | 'no'>[]) => void;
  onRequestDeleteSantri: (santri: Santri) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const KELAS_OPTIONS = [
  'Iqra 1',
  'Iqra 2',
  'Iqra 3',
  'Iqra 4',
  'Iqra 5',
  'Iqra 6',
  'Al-Quran',
  'Tahfidz Juz 30',
];

export const DataSantriView: React.FC<DataSantriViewProps> = ({
  santriList,
  defaultSpp,
  userRole,
  onAddSantri,
  onUpdateSantri,
  onImportSantri,
  onRequestDeleteSantri,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | SantriStatus>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Santri | null>(null);

  const [tahunMasuk, setTahunMasuk] = useState(String(new Date().getFullYear()));
  const [nis, setNis] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [kelasJilid, setKelasJilid] = useState('Iqra 1');
  const [nik, setNik] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Laki-laki');
  const [namaAyah, setNamaAyah] = useState('');
  const [namaIbu, setNamaIbu] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [alamatRumah, setAlamatRumah] = useState('');
  const [desaKelurahan, setDesaKelurahan] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [nominalSpp, setNominalSpp] = useState(String(defaultSpp));
  const [status, setStatus] = useState<SantriStatus>('Aktif');
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canEdit = userRole === 'Admin' || userRole === 'Bendahara';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...santriList]
      .sort((a, b) => a.no - b.no)
      .filter((s) => {
        if (statusFilter !== 'Semua' && s.status !== statusFilter) return false;
        if (q) {
          return (
            s.namaLengkap.toLowerCase().includes(q) ||
            s.nis.toLowerCase().includes(q) ||
            s.nik.toLowerCase().includes(q) ||
            s.kelasJilid.toLowerCase().includes(q) ||
            s.namaAyah.toLowerCase().includes(q) ||
            s.namaIbu.toLowerCase().includes(q) ||
            s.noWaWali.toLowerCase().includes(q) ||
            s.desaKelurahan.toLowerCase().includes(q) ||
            s.kecamatan.toLowerCase().includes(q) ||
            s.kabupaten.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [santriList, search, statusFilter]);

  const openAddModal = () => {
    setEditing(null);
    const currentYear = String(new Date().getFullYear());
    const nextNum = String(santriList.length + 1).padStart(3, '0');
    setTahunMasuk(currentYear);
    setNis(`NH-${currentYear}-${nextNum}`);
    setNamaLengkap('');
    setKelasJilid('Iqra 1');
    setNik('');
    setTempatLahir('');
    setTanggalLahir('');
    setJenisKelamin('Laki-laki');
    setNamaAyah('');
    setNamaIbu('');
    setNoWaWali('');
    setAlamatRumah('');
    setDesaKelurahan('');
    setKecamatan('');
    setKabupaten('');
    setNominalSpp(String(defaultSpp));
    setStatus('Aktif');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (s: Santri) => {
    setEditing(s);
    setTahunMasuk(s.tahunMasuk);
    setNis(s.nis);
    setNamaLengkap(s.namaLengkap);
    setKelasJilid(s.kelasJilid);
    setNik(s.nik);
    setTempatLahir(s.tempatLahir);
    setTanggalLahir(s.tanggalLahir);
    setJenisKelamin(s.jenisKelamin);
    setNamaAyah(s.namaAyah);
    setNamaIbu(s.namaIbu);
    setNoWaWali(s.noWaWali);
    setAlamatRumah(s.alamatRumah);
    setDesaKelurahan(s.desaKelurahan);
    setKecamatan(s.kecamatan);
    setKabupaten(s.kabupaten);
    setNominalSpp(String(s.nominalSpp));
    setStatus(s.status);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !nis.trim() || !tahunMasuk.trim()) {
      setFormError('Tahun Masuk, NIS, dan Nama Lengkap Santri wajib diisi.');
      return;
    }
    if (!namaAyah.trim() && !namaIbu.trim()) {
      setFormError('Minimal Nama Ayah atau Nama Ibu wajib diisi.');
      return;
    }
    const spp = Number(nominalSpp);
    if (!Number.isFinite(spp) || spp < 0) {
      setFormError('Nominal SPP/Bulanan tidak valid.');
      return;
    }

    const payload = {
      tahunMasuk: tahunMasuk.trim(),
      nis: nis.trim(),
      namaLengkap: namaLengkap.trim(),
      kelasJilid,
      nik: nik.trim(),
      tempatLahir: tempatLahir.trim(),
      tanggalLahir,
      jenisKelamin,
      namaAyah: namaAyah.trim(),
      namaIbu: namaIbu.trim(),
      noWaWali: noWaWali.trim(),
      alamatRumah: alamatRumah.trim(),
      desaKelurahan: desaKelurahan.trim(),
      kecamatan: kecamatan.trim(),
      kabupaten: kabupaten.trim(),
      nominalSpp: spp,
      status,
    };

    if (editing) {
      onUpdateSantri({
        ...editing,
        ...payload,
      });
    } else {
      onAddSantri(payload);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportToCsv(
      [
        'No',
        'Tahun Masuk',
        'NIS',
        'Nama Lengkap',
        'Kelas/Jilid',
        'NIK',
        'Tempat Lahir',
        'Tanggal Lahir',
        'Jenis Kelamin',
        'Nama Ayah',
        'Nama Ibu',
        'No. WA Wali',
        'Alamat Rumah',
        'Desa/Kelurahan',
        'Kecamatan',
        'Kabupaten',
        'SPP/Bulanan',
        'Status',
      ],
      filtered.map((s, idx) => [
        s.no || idx + 1,
        s.tahunMasuk,
        s.nis,
        s.namaLengkap,
        s.kelasJilid,
        s.nik,
        s.tempatLahir,
        s.tanggalLahir,
        s.jenisKelamin,
        s.namaAyah,
        s.namaIbu,
        s.noWaWali,
        s.alamatRumah,
        s.desaKelurahan,
        s.kecamatan,
        s.kabupaten,
        s.nominalSpp,
        s.status,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'data-santri-tpq-nurul-hikmah.csv';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Data santri berhasil diekspor ke CSV.', 'success');
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const items = parseCsvSantri(text, defaultSpp);
      if (items.length === 0) {
        onNotify('File CSV kosong atau format kolom tidak sesuai.', 'error');
      } else {
        onImportSantri(items);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['Semua', 'Aktif', 'Lulus', 'Nonaktif'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0b5d3b] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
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

            {canEdit && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Impor CSV</span>
                </button>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Santri</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, NIK, ayah/ibu, no. WA, atau alamat..."
            aria-label="Cari data santri"
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b5d3b]"
          />
        </div>
      </div>

      {/* Santri Table (18 Detail Columns + Aksi) */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            <p className="font-semibold text-slate-700">
              Belum ada data santri yang cocok atau tersedia
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Tambahkan santri baru, ubah filter pencarian, atau muat data dari Google Sheets.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1700px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 whitespace-nowrap">
                  <th className="py-3 px-4 text-center w-12">No</th>
                  <th className="py-3 px-4">Tahun Masuk</th>
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Kelas/Jilid</th>
                  <th className="py-3 px-4">NIK</th>
                  <th className="py-3 px-4">Tempat Lahir</th>
                  <th className="py-3 px-4">Tanggal Lahir</th>
                  <th className="py-3 px-4">Jenis Kelamin</th>
                  <th className="py-3 px-4">Nama Ayah</th>
                  <th className="py-3 px-4">Nama Ibu</th>
                  <th className="py-3 px-4">No. WA Wali</th>
                  <th className="py-3 px-4">Alamat Rumah</th>
                  <th className="py-3 px-4">Desa/Kelurahan</th>
                  <th className="py-3 px-4">Kecamatan</th>
                  <th className="py-3 px-4">Kabupaten</th>
                  <th className="py-3 px-4 text-right">SPP/Bulanan</th>
                  <th className="py-3 px-4">Status</th>
                  {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {filtered.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-center font-mono-num text-slate-600">
                      {s.no || idx + 1}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {s.tahunMasuk || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                      {s.nis}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {s.namaLengkap}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.kelasJilid}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {s.nik || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.tempatLahir || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {formatTanggalId(s.tanggalLahir)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.jenisKelamin}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.namaAyah || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.namaIbu || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {s.noWaWali || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 min-w-[200px]">
                      {s.alamatRumah || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.desaKelurahan || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.kecamatan || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {s.kabupaten || '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-900 whitespace-nowrap">
                      {formatRupiah(s.nominalSpp)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          s.status === 'Aktif'
                            ? 'text-[#0b5d3b]'
                            : s.status === 'Lulus'
                            ? 'text-slate-600'
                            : 'text-red-600'
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          aria-label={`Ubah data ${s.namaLengkap}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0b5d3b] hover:bg-emerald-50 transition-colors cursor-pointer mr-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteSantri(s)}
                          aria-label={`Hapus santri ${s.namaLengkap}`}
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

      {/* Add / Edit Santri Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="santri-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h3 id="santri-modal-title" className="text-base font-bold text-slate-900">
                {editing ? 'Edit Data Santri' : 'Tambah Santri Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form santri"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="santri-tahun-masuk" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tahun Masuk
                  </label>
                  <input
                    id="santri-tahun-masuk"
                    type="text"
                    inputMode="numeric"
                    value={tahunMasuk}
                    onChange={(e) => setTahunMasuk(e.target.value)}
                    placeholder="2026"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-nis" className="block text-xs font-semibold text-slate-700 mb-1">
                    NIS
                  </label>
                  <input
                    id="santri-nis"
                    type="text"
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-kelas" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kelas / Jilid
                  </label>
                  <select
                    id="santri-kelas"
                    value={kelasJilid}
                    onChange={(e) => setKelasJilid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    {KELAS_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="santri-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap Santri
                  </label>
                  <input
                    id="santri-nama"
                    type="text"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Contoh: Muhammad Rayyan"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-nik" className="block text-xs font-semibold text-slate-700 mb-1">
                    NIK
                  </label>
                  <input
                    id="santri-nik"
                    type="text"
                    inputMode="numeric"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="16 digit NIK santri"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="santri-tempat-lahir" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    id="santri-tempat-lahir"
                    type="text"
                    value={tempatLahir}
                    onChange={(e) => setTempatLahir(e.target.value)}
                    placeholder="Kota/Kabupaten lahir"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-tanggal-lahir" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    id="santri-tanggal-lahir"
                    type="date"
                    value={tanggalLahir}
                    onChange={(e) => setTanggalLahir(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-jk" className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    id="santri-jk"
                    value={jenisKelamin}
                    onChange={(e) => setJenisKelamin(e.target.value as JenisKelamin)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="santri-ayah" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ayah
                  </label>
                  <input
                    id="santri-ayah"
                    type="text"
                    value={namaAyah}
                    onChange={(e) => setNamaAyah(e.target.value)}
                    placeholder="Nama lengkap ayah"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-ibu" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ibu
                  </label>
                  <input
                    id="santri-ibu"
                    type="text"
                    value={namaIbu}
                    onChange={(e) => setNamaIbu(e.target.value)}
                    placeholder="Nama lengkap ibu"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-wa" className="block text-xs font-semibold text-slate-700 mb-1">
                    No. WA Wali
                  </label>
                  <input
                    id="santri-wa"
                    type="tel"
                    value={noWaWali}
                    onChange={(e) => setNoWaWali(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="santri-alamat" className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Rumah
                </label>
                <input
                  id="santri-alamat"
                  type="text"
                  value={alamatRumah}
                  onChange={(e) => setAlamatRumah(e.target.value)}
                  placeholder="Jalan, nomor rumah, RT/RW"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="santri-desa" className="block text-xs font-semibold text-slate-700 mb-1">
                    Desa/Kelurahan
                  </label>
                  <input
                    id="santri-desa"
                    type="text"
                    value={desaKelurahan}
                    onChange={(e) => setDesaKelurahan(e.target.value)}
                    placeholder="Contoh: Harapan Jaya"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-kecamatan" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kecamatan
                  </label>
                  <input
                    id="santri-kecamatan"
                    type="text"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    placeholder="Contoh: Bekasi Utara"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-kabupaten" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kabupaten/Kota
                  </label>
                  <input
                    id="santri-kabupaten"
                    type="text"
                    value={kabupaten}
                    onChange={(e) => setKabupaten(e.target.value)}
                    placeholder="Contoh: Kota Bekasi"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="santri-spp" className="block text-xs font-semibold text-slate-700 mb-1">
                    SPP / Bulanan (Rp)
                  </label>
                  <input
                    id="santri-spp"
                    type="number"
                    min={0}
                    step={5000}
                    value={nominalSpp}
                    onChange={(e) => setNominalSpp(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="santri-status" className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Santri
                  </label>
                  <select
                    id="santri-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as SantriStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Lulus">Lulus</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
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
                  {editing ? 'Simpan Perubahan' : 'Tambah Santri'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
