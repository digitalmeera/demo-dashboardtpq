import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { exportToCsv, formatTanggalId } from '../utils/tpqLogic';
import { Guru, JenisKelamin, UserRole } from '../types/tpq';

interface DataGuruViewProps {
  guruList: Guru[];
  userRole: UserRole;
  onAddGuru: (guru: Omit<Guru, 'id' | 'no'>) => void;
  onUpdateGuru: (guru: Guru) => void;
  onRequestDeleteGuru: (guru: Guru) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const DataGuruView: React.FC<DataGuruViewProps> = ({
  guruList,
  userRole,
  onAddGuru,
  onUpdateGuru,
  onRequestDeleteGuru,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Guru | null>(null);

  const [namaLengkap, setNamaLengkap] = useState('');
  const [nik, setNik] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Laki-laki');
  const [namaIbuKandung, setNamaIbuKandung] = useState('');
  const [alamatRumah, setAlamatRumah] = useState('');
  const [desaKelurahan, setDesaKelurahan] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kabupaten, setKabupaten] = useState('');
  const [formError, setFormError] = useState('');

  const canEdit = userRole === 'Admin' || userRole === 'Bendahara';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...guruList]
      .sort((a, b) => a.no - b.no)
      .filter((g) => {
        if (!q) return true;
        return (
          g.namaLengkap.toLowerCase().includes(q) ||
          g.nik.toLowerCase().includes(q) ||
          g.tempatLahir.toLowerCase().includes(q) ||
          g.desaKelurahan.toLowerCase().includes(q) ||
          g.kecamatan.toLowerCase().includes(q) ||
          g.kabupaten.toLowerCase().includes(q)
        );
      });
  }, [guruList, search]);

  const openAddModal = () => {
    setEditing(null);
    setNamaLengkap('');
    setNik('');
    setTempatLahir('');
    setTanggalLahir('');
    setJenisKelamin('Laki-laki');
    setNamaIbuKandung('');
    setAlamatRumah('');
    setDesaKelurahan('');
    setKecamatan('');
    setKabupaten('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (g: Guru) => {
    setEditing(g);
    setNamaLengkap(g.namaLengkap);
    setNik(g.nik);
    setTempatLahir(g.tempatLahir);
    setTanggalLahir(g.tanggalLahir);
    setJenisKelamin(g.jenisKelamin);
    setNamaIbuKandung(g.namaIbuKandung);
    setAlamatRumah(g.alamatRumah);
    setDesaKelurahan(g.desaKelurahan);
    setKecamatan(g.kecamatan);
    setKabupaten(g.kabupaten);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !nik.trim()) {
      setFormError('Nama Lengkap dan NIK wajib diisi.');
      return;
    }
    if (!tempatLahir.trim() || !tanggalLahir) {
      setFormError('Tempat Lahir dan Tanggal Lahir wajib diisi.');
      return;
    }
    if (!namaIbuKandung.trim() || !alamatRumah.trim()) {
      setFormError('Nama Ibu Kandung dan Alamat Rumah wajib diisi.');
      return;
    }

    const payload = {
      namaLengkap: namaLengkap.trim(),
      nik: nik.trim(),
      tempatLahir: tempatLahir.trim(),
      tanggalLahir,
      jenisKelamin,
      namaIbuKandung: namaIbuKandung.trim(),
      alamatRumah: alamatRumah.trim(),
      desaKelurahan: desaKelurahan.trim(),
      kecamatan: kecamatan.trim(),
      kabupaten: kabupaten.trim(),
    };

    if (editing) {
      onUpdateGuru({
        ...editing,
        ...payload,
      });
    } else {
      onAddGuru(payload);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const csv = exportToCsv(
      [
        'No',
        'Nama Lengkap',
        'NIK',
        'Tempat Lahir',
        'Tanggal Lahir',
        'Jenis Kelamin',
        'Nama Ibu Kandung',
        'Alamat Rumah',
        'Desa/Kelurahan',
        'Kecamatan',
        'Kabupaten',
      ],
      filtered.map((g, idx) => [
        g.no || idx + 1,
        g.namaLengkap,
        g.nik,
        g.tempatLahir,
        g.tanggalLahir,
        g.jenisKelamin,
        g.namaIbuKandung,
        g.alamatRumah,
        g.desaKelurahan,
        g.kecamatan,
        g.kabupaten,
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'data-guru-tpq-nurul-hikmah.csv';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Data guru berhasil diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Tenaga Pengajar</p>
            <p className="text-lg font-bold text-slate-900 font-mono-num">
              {guruList.length} <span className="text-xs font-sans font-normal text-slate-500">Guru</span>
            </p>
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
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Guru</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama guru, NIK, desa/kelurahan, kecamatan, atau kabupaten..."
            aria-label="Cari data guru"
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0b5d3b]"
          />
        </div>
      </div>

      {/* Daftar Tabel Data Guru */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Belum ada data guru yang ditampilkan
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Tambahkan data guru baru atau sinkronkan data dari Google Sheets.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1150px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 whitespace-nowrap">
                  <th className="py-3 px-4 text-center w-12">No</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">NIK</th>
                  <th className="py-3 px-4">Tempat Lahir</th>
                  <th className="py-3 px-4">Tanggal Lahir</th>
                  <th className="py-3 px-4">Jenis Kelamin</th>
                  <th className="py-3 px-4">Nama Ibu Kandung</th>
                  <th className="py-3 px-4">Alamat Rumah</th>
                  <th className="py-3 px-4">Desa/Kelurahan</th>
                  <th className="py-3 px-4">Kecamatan</th>
                  <th className="py-3 px-4">Kabupaten</th>
                  {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {filtered.map((g, idx) => (
                  <tr key={g.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-center font-mono-num text-slate-600">
                      {g.no || idx + 1}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {g.namaLengkap}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {g.nik}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.tempatLahir}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {formatTanggalId(g.tanggalLahir)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.jenisKelamin}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.namaIbuKandung}
                    </td>
                    <td className="py-3 px-4 text-slate-700 min-w-[200px]">
                      {g.alamatRumah}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.desaKelurahan || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.kecamatan || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {g.kabupaten || '-'}
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(g)}
                          aria-label={`Ubah data ${g.namaLengkap}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0b5d3b] hover:bg-emerald-50 transition-colors cursor-pointer mr-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteGuru(g)}
                          aria-label={`Hapus guru ${g.namaLengkap}`}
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

      {/* Add / Edit Guru Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guru-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h3 id="guru-modal-title" className="text-base font-bold text-slate-900">
                {editing ? 'Edit Data Guru' : 'Tambah Data Guru Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form guru"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="guru-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    id="guru-nama"
                    type="text"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Contoh: Ustadz Hasanudin"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="guru-nik" className="block text-xs font-semibold text-slate-700 mb-1">
                    NIK
                  </label>
                  <input
                    id="guru-nik"
                    type="text"
                    inputMode="numeric"
                    value={nik}
                    onChange={(e) => setNik(e.target.value)}
                    placeholder="16 digit NIK"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>

                <div>
                  <label htmlFor="guru-tempat-lahir" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    id="guru-tempat-lahir"
                    type="text"
                    value={tempatLahir}
                    onChange={(e) => setTempatLahir(e.target.value)}
                    placeholder="Kota/Kabupaten lahir"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="guru-tanggal-lahir" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    id="guru-tanggal-lahir"
                    type="date"
                    value={tanggalLahir}
                    onChange={(e) => setTanggalLahir(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>

                <div>
                  <label htmlFor="guru-jk" className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    id="guru-jk"
                    value={jenisKelamin}
                    onChange={(e) => setJenisKelamin(e.target.value as JenisKelamin)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0b5d3b]"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="guru-ibu" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Ibu Kandung
                  </label>
                  <input
                    id="guru-ibu"
                    type="text"
                    value={namaIbuKandung}
                    onChange={(e) => setNamaIbuKandung(e.target.value)}
                    placeholder="Nama lengkap ibu kandung"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="guru-alamat" className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Rumah
                </label>
                <input
                  id="guru-alamat"
                  type="text"
                  value={alamatRumah}
                  onChange={(e) => setAlamatRumah(e.target.value)}
                  placeholder="Jalan, nomor rumah, RT/RW"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="guru-desa" className="block text-xs font-semibold text-slate-700 mb-1">
                    Desa / Kelurahan
                  </label>
                  <input
                    id="guru-desa"
                    type="text"
                    value={desaKelurahan}
                    onChange={(e) => setDesaKelurahan(e.target.value)}
                    placeholder="Contoh: Harapan Jaya"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="guru-kecamatan" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kecamatan
                  </label>
                  <input
                    id="guru-kecamatan"
                    type="text"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    placeholder="Contoh: Bekasi Utara"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
                </div>
                <div>
                  <label htmlFor="guru-kabupaten" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kabupaten / Kota
                  </label>
                  <input
                    id="guru-kabupaten"
                    type="text"
                    value={kabupaten}
                    onChange={(e) => setKabupaten(e.target.value)}
                    placeholder="Contoh: Kota Bekasi"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b]"
                  />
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
                  {editing ? 'Simpan Perubahan' : 'Simpan Data Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
