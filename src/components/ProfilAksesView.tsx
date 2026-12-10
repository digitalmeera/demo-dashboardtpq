import React, { useRef, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { InstitutionProfile, PenggunaAkses, UserRole } from '../types/tpq';
import { TpqLogo } from './TpqLogo';

interface ProfilAksesViewProps {
  profile: InstitutionProfile;
  pengguna: PenggunaAkses[];
  activeUserId: string;
  onSaveProfile: (next: InstitutionProfile) => void;
  onSwitchUser: (userId: string) => void;
  onAddUser: (user: Omit<PenggunaAkses, 'id'>) => void;
  onChangeUserRole: (userId: string, peran: UserRole) => void;
  onRequestDeleteUser: (user: PenggunaAkses) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ProfilAksesView: React.FC<ProfilAksesViewProps> = ({
  profile,
  pengguna,
  activeUserId,
  onSaveProfile,
  onSwitchUser,
  onAddUser,
  onChangeUserRole,
  onRequestDeleteUser,
  onNotify,
}) => {
  const [form, setForm] = useState<InstitutionProfile>(profile);
  const [newNama, setNewNama] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPeran, setNewPeran] = useState<UserRole>('Pengajar');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const activeUser = pengguna.find((u) => u.id === activeUserId) ?? pengguna[0];
  const isAdmin = activeUser?.peran === 'Admin';

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaLembaga.trim()) {
      onNotify('Nama lembaga wajib diisi.', 'error');
      return;
    }
    if (!form.pinKunciLayar.trim() || form.pinKunciLayar.trim().length < 4) {
      onNotify('PIN kunci layar minimal 4 karakter.', 'error');
      return;
    }
    onSaveProfile({
      ...form,
      namaLembaga: form.namaLembaga.trim(),
      nomorStatistik: form.nomorStatistik.trim(),
      nominalSppDefault: Number(form.nominalSppDefault) || 50000,
    });
    onNotify('Profil lembaga TPQ berhasil diperbarui.', 'success');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      onNotify('Ukuran file logo maksimal 500 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoDataUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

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
          {/* Logo Uploader */}
          <div className="flex flex-wrap items-center gap-4">
            <TpqLogo logoDataUrl={form.logoDataUrl} size="lg" />
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Logo / Lambang Lembaga</p>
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Logo</span>
                </button>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: '' }))}
                    className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                  >
                    Gunakan Lambang Bawaan
                  </button>
                )}
              </div>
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
            Admin memiliki akses penuh, Bendahara mengelola SPP & Kas, dan Pengajar bersifat lihat saja.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {pengguna.map((u) => {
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

                  {!isCurrent && (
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
