import React, { useEffect, useRef, useState } from 'react';
import { Link2, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { IS_PREVIEW } from '../config';
import { InstitutionProfile, PenggunaAkses, UserRole } from '../types/tpq';
import { getVisiblePenggunaForUser, isValidLogoInput, normalizeLogoUrl } from '../utils/tpqLogic';
import { TpqLogo } from './TpqLogo';

interface ProfilAksesViewProps {
  profile: InstitutionProfile;
  pengguna: PenggunaAkses[];
  activeUserId: string;
  gasConnected?: boolean;
  onSaveProfile: (next: InstitutionProfile) => void;
  onSwitchUser: (userId: string) => void;
  onAddUser: (user: Omit<PenggunaAkses, 'id'>) => void;
  onChangeUserRole: (userId: string, peran: UserRole) => void;
  onRequestDeleteUser: (user: PenggunaAkses) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxDim = 192;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Prioritaskan PNG transparan jika ukurannya muat untuk sel Google Sheets (< 42.000 karakter)
        let out = canvas.toDataURL('image/png');
        if (out.length > 42000) {
          out = canvas.toDataURL('image/webp', 0.85);
        }
        if (out.length > 42000) {
          out = canvas.toDataURL('image/jpeg', 0.78);
        }
        resolve(out);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const ProfilAksesView: React.FC<ProfilAksesViewProps> = ({
  profile,
  pengguna,
  activeUserId,
  gasConnected = false,
  onSaveProfile,
  onSwitchUser,
  onAddUser,
  onChangeUserRole,
  onRequestDeleteUser,
  onNotify,
}) => {
  const [form, setForm] = useState<InstitutionProfile>(profile);
  const [logoLinkInput, setLogoLinkInput] = useState(
    profile.logoDataUrl && !profile.logoDataUrl.startsWith('data:image/')
      ? profile.logoDataUrl
      : ''
  );
  const [newNama, setNewNama] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPeran, setNewPeran] = useState<UserRole>('Pengajar');
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(profile);
    setLogoLinkInput(
      profile.logoDataUrl && !profile.logoDataUrl.startsWith('data:image/')
        ? profile.logoDataUrl
        : ''
    );
  }, [profile]);

  const activeUser = pengguna.find((u) => u.id === activeUserId);
  const isAdmin = activeUser?.peran === 'Admin';
  const visiblePengguna = getVisiblePenggunaForUser(pengguna, activeUserId);

  const handleApplyLogoLink = () => {
    const trimmed = logoLinkInput.trim();
    if (!trimmed) {
      setForm((prev) => ({ ...prev, logoDataUrl: '' }));
      onNotify('Link logo dikosongkan. Klik Simpan Profil Lembaga untuk menerapkan.', 'info');
      return;
    }
    if (!isValidLogoInput(trimmed)) {
      onNotify('Format link logo harus diawali https:// atau http://.', 'error');
      return;
    }
    const normalized = normalizeLogoUrl(trimmed);
    setLogoLinkInput(normalized);
    setForm((prev) => ({ ...prev, logoDataUrl: normalized }));
    onNotify('Pratinjau link logo diperbarui. Klik Simpan Profil Lembaga untuk menyimpan ke database.', 'info');
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaLembaga.trim()) {
      onNotify('Nama lembaga wajib diisi.', 'error');
      return;
    }
    const trimmedPin = form.pinKunciLayar.trim();
    if ((IS_PREVIEW && !trimmedPin) || (trimmedPin.length > 0 && trimmedPin.length < 4)) {
      onNotify('PIN kunci layar minimal 4 karakter.', 'error');
      return;
    }

    let finalLogo = form.logoDataUrl;
    const typedLink = logoLinkInput.trim();
    if (typedLink) {
      if (!isValidLogoInput(typedLink)) {
        onNotify('Link logo tidak valid. Gunakan URL diawali https:// atau http://.', 'error');
        return;
      }
      finalLogo = normalizeLogoUrl(typedLink);
    }

    onSaveProfile({
      ...form,
      logoDataUrl: finalLogo,
      namaLembaga: form.namaLembaga.trim(),
      nomorStatistik: form.nomorStatistik.trim(),
      pinKunciLayar: trimmedPin,
      nominalSppDefault: Number(form.nominalSppDefault) || 50000,
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Ukuran file gambar maksimal 5 MB.', 'error');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      if (compressed.length > 48000) {
        onNotify(
          'Gambar masih terlalu besar untuk sel Google Sheets (>48 KB). Disarankan memakai fitur Link URL / Google Drive.',
          'error'
        );
        return;
      }
      setLogoLinkInput('');
      setForm((prev) => ({ ...prev, logoDataUrl: compressed }));
      onNotify(
        'Logo siap digunakan. Jangan lupa klik "Simpan Profil Lembaga" agar tersimpan permanen.',
        'info'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses file logo.', 'error');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const logoModeLabel = !form.logoDataUrl
    ? 'Lambang bawaan TPQ'
    : form.logoDataUrl.startsWith('data:image/')
    ? 'File gambar terkompresi'
    : 'Link URL gambar';

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama.trim() || !newUsername.trim() || !newPassword.trim()) {
      onNotify('Nama, username, dan password pengguna baru wajib diisi.', 'error');
      return;
    }
    onAddUser({
      nama: newNama.trim(),
      username: newUsername.trim().toLowerCase(),
      password: newPassword.trim(),
      email: newEmail.trim() || `${newUsername.trim().toLowerCase()}@tpqnurulhikmah.sch.id`,
      peran: newPeran,
      aktif: true,
    });
    setNewNama('');
    setNewUsername('');
    setNewPassword('');
    setNewEmail('');
    setNewPeran('Pengajar');
  };

  return (
    <div className="space-y-6">
      {/* Institution Profile */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Profil Lembaga TPQ</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Informasi ini tampil pada header sidebar, slip laporan, dan template pesan WhatsApp.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-5 space-y-5">
          {/* Logo Editor Card */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <TpqLogo logoDataUrl={form.logoDataUrl} size="lg" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">Logo / Lambang Lembaga</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Status: <span className="font-medium text-slate-700">{logoModeLabel}</span>
                    {gasConnected
                      ? ' · Tersinkron ke Google Sheets saat disimpan'
                      : ' · Tersimpan di browser'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah File Logo</span>
                </button>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      setLogoLinkInput('');
                      setForm((prev) => ({ ...prev, logoDataUrl: '' }));
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Lambang Bawaan</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200/80 space-y-1.5">
              <label
                htmlFor="profil-logo-url"
                className="block text-xs font-semibold text-slate-700"
              >
                Atau Tempel Link / URL Logo (Disarankan untuk Google Sheets)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profil-logo-url"
                    type="text"
                    disabled={!isAdmin}
                    value={logoLinkInput}
                    onChange={(e) => setLogoLinkInput(e.target.value)}
                    placeholder="https://... atau link share Google Drive (Anyone with link)"
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-100"
                  />
                </div>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={handleApplyLogoLink}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  Terapkan Link
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Link Google Drive otomatis dikonversi agar bisa tampil, lalu klik{' '}
                <strong className="text-slate-700">Simpan Profil Lembaga</strong> di bawah agar logo tersimpan permanen di spreadsheet.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profil-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lembaga
              </label>
              <input
                id="profil-nama"
                type="text"
                disabled={!isAdmin}
                value={form.namaLembaga}
                onChange={(e) => setForm({ ...form, namaLembaga: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="profil-ns" className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Statistik TPQ
              </label>
              <input
                id="profil-ns"
                type="text"
                disabled={!isAdmin}
                value={form.nomorStatistik}
                onChange={(e) => setForm({ ...form, nomorStatistik: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="profil-kepala" className="block text-xs font-semibold text-slate-700 mb-1">
                Kepala TPQ / Pimpinan
              </label>
              <input
                id="profil-kepala"
                type="text"
                disabled={!isAdmin}
                value={form.kepalaTpq}
                onChange={(e) => setForm({ ...form, kepalaTpq: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="profil-telp" className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Telepon / WA Admin
              </label>
              <input
                id="profil-telp"
                type="text"
                disabled={!isAdmin}
                value={form.telepon}
                onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="profil-spp" className="block text-xs font-semibold text-slate-700 mb-1">
                Nominal SPP Bawaan (Rp)
              </label>
              <input
                id="profil-spp"
                type="number"
                min={0}
                step={5000}
                disabled={!isAdmin}
                value={form.nominalSppDefault}
                onChange={(e) =>
                  setForm({ ...form, nominalSppDefault: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="profil-pin" className="block text-xs font-semibold text-slate-700 mb-1">
                PIN Kunci Layar
              </label>
              <input
                id="profil-pin"
                type="text"
                disabled={!isAdmin}
                value={form.pinKunciLayar}
                onChange={(e) => setForm({ ...form, pinKunciLayar: e.target.value })}
                placeholder={IS_PREVIEW ? 'Contoh: 123456' : 'Isi PIN min. 4 karakter (atau kosongkan)'}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profil-alamat" className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Lengkap
            </label>
            <textarea
              id="profil-alamat"
              rows={2}
              disabled={!isAdmin}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b] disabled:bg-slate-50"
            />
          </div>

          {isAdmin ? (
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Profil Lembaga
              </button>
            </div>
          ) : (
            <p className="text-xs text-amber-700">
              Anda masuk sebagai {activeUser?.peran}. Hanya Admin yang dapat mengubah profil lembaga.
            </p>
          )}
        </form>
      </section>

      {/* Access Control & Role Management */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Hak Akses & Peran Pengelola</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? 'Admin memiliki akses penuh, Bendahara mengelola SPP & Kas, dan Pengajar bersifat lihat saja.'
              : 'Menampilkan akun yang sedang aktif. Hanya Admin yang dapat melihat atau mengelola akun pengelola lain.'}
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {visiblePengguna.map((u) => {
            const isCurrent = u.id === activeUserId;
            return (
              <div
                key={u.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">
                    {u.nama}{' '}
                    {isCurrent && (
                      <span className="text-xs font-semibold text-[#0b5d3b] ml-1">
                        (Sedang Aktif)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    @{u.username} · {u.email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Ubah peran ${u.nama}`}
                    disabled={!isAdmin}
                    value={u.peran}
                    onChange={(e) => onChangeUserRole(u.id, e.target.value as UserRole)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white disabled:bg-slate-50"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Bendahara">Bendahara</option>
                    <option value="Pengajar">Pengajar</option>
                  </select>

                  {isAdmin && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => onSwitchUser(u.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Gunakan Akun
                    </button>
                  )}

                  {isAdmin && pengguna.length > 1 && !isCurrent && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteUser(u)}
                      aria-label={`Hapus pengguna ${u.nama}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {visiblePengguna.length === 0 && (
            <div className="p-4 text-xs text-slate-500 bg-white">
              Akun pengelola aktif tidak ditemukan.
            </div>
          )}
        </div>

        {isAdmin && (
          <form
            onSubmit={handleAddUserSubmit}
            className="pt-2 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end"
          >
            <div>
              <label htmlFor="user-nama" className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Pengelola
              </label>
              <input
                id="user-nama"
                type="text"
                value={newNama}
                onChange={(e) => setNewNama(e.target.value)}
                placeholder="Nama lengkap"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#0b5d3b]"
              />
            </div>
            <div>
              <label htmlFor="user-username" className="block text-xs font-semibold text-slate-700 mb-1">
                Username
              </label>
              <input
                id="user-username"
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#0b5d3b]"
              />
            </div>
            <div>
              <label htmlFor="user-password" className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                id="user-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="password"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#0b5d3b]"
              />
            </div>
            <div>
              <label htmlFor="user-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email (Opsional)
              </label>
              <input
                id="user-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="email@gmail.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-[#0b5d3b]"
              />
            </div>
            <div>
              <label htmlFor="user-peran" className="block text-xs font-semibold text-slate-700 mb-1">
                Peran
              </label>
              <select
                id="user-peran"
                value={newPeran}
                onChange={(e) => setNewPeran(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#0b5d3b]"
              >
                <option value="Admin">Admin</option>
                <option value="Bendahara">Bendahara</option>
                <option value="Pengajar">Pengajar</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
