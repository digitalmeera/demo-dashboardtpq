import React, { useState } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { IS_PREVIEW } from '../config';
import { InstitutionProfile } from '../types/tpq';
import { TpqLogo } from './TpqLogo';

interface LoginPageProps {
  profile: InstitutionProfile;
  onLogin: (username: string, password: string) => boolean;
  loadingSpreadsheet?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  profile,
  onLogin,
  loadingSpreadsheet = false,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    const ok = onLogin(username, password);
    if (!ok) {
      setError('Username atau password salah, atau akun tidak aktif.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <TpqLogo logoDataUrl={profile.logoDataUrl} size="lg" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {profile.namaLembaga || 'TPQ Nurul Hikmah'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Nomor Statistik TPQ: {profile.nomorStatistik || 'Belum diatur'}
          </p>
          <p className="text-sm text-slate-600 mt-3">
            Silakan masuk menggunakan username dan password pengelola
          </p>
        </div>

        {loadingSpreadsheet && (
          <p className="mt-4 text-xs text-center text-[#0b5d3b] font-medium">
            Memuat data akun dari Google Sheets...
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              placeholder="Masukkan username"
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b] focus:ring-2 focus:ring-[#0b5d3b]/20"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Masukkan password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0b5d3b] focus:ring-2 focus:ring-[#0b5d3b]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk ke Dashboard</span>
          </button>
        </form>

        {IS_PREVIEW && (
          <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">Akun Demo Preview:</p>
            <p className="font-mono-num">
              Admin: <span className="text-slate-800">admin</span> /{' '}
              <span className="text-slate-800">nurulhikmah123</span>
            </p>
            <p className="font-mono-num">
              Bendahara: <span className="text-slate-800">bendahara</span> /{' '}
              <span className="text-slate-800">bendahara123</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
