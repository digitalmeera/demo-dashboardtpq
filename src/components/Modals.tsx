import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Lock, RefreshCw, X } from 'lucide-react';
import { IS_PREVIEW } from '../config';
import { InstitutionProfile, PenggunaAkses, ToastMessage } from '../types/tpq';
import { getVisiblePenggunaForUser, verifyLockScreenPin } from '../utils/tpqLogic';
import { TpqLogo } from './TpqLogo';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              danger ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-[#0b5d3b]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="confirm-modal-title" className="text-base font-bold text-slate-900">
              {title}
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer ${
              danger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#0b5d3b] hover:bg-[#094a2f]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface LockScreenOverlayProps {
  locked: boolean;
  profile: InstitutionProfile;
  activeUserPassword?: string;
  onUnlock: () => void;
}

export const LockScreenOverlay: React.FC<LockScreenOverlayProps> = ({
  locked,
  profile,
  activeUserPassword,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!locked) return null;

  const configuredPin = (profile.pinKunciLayar || '').trim();
  const hasSpreadsheetPin = Boolean(configuredPin);
  const demoPin = configuredPin || '123456';
  const useNumericInput = IS_PREVIEW || (hasSpreadsheetPin && /^\d+$/.test(configuredPin));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = verifyLockScreenPin({
      pinInput: pin,
      isPreview: IS_PREVIEW,
      profilePin: profile.pinKunciLayar,
      activeUserPassword,
    });
    if (isValid) {
      setPin('');
      setError('');
      onUnlock();
    } else {
      setError(
        IS_PREVIEW || hasSpreadsheetPin
          ? 'PIN salah. Periksa kembali PIN keamanan Anda.'
          : 'Password akun salah. Gunakan password akun aktif atau atur PIN di Profil Lembaga.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Layar Terkunci"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 sm:p-7 shadow-2xl text-center">
        <div className="flex justify-center mb-4">
          <TpqLogo logoDataUrl={profile.logoDataUrl} size="lg" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">{profile.namaLembaga}</h2>
        <p className="text-xs text-slate-500 mt-1">
          Layar dikunci untuk menjaga privasi data santri & keuangan
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5 text-left">
          <div>
            <label htmlFor="unlock-pin-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              {IS_PREVIEW || hasSpreadsheetPin
                ? 'Masukkan PIN Keamanan'
                : 'Masukkan Password Akun'}
            </label>
            <input
              id="unlock-pin-input"
              type="password"
              inputMode={useNumericInput ? 'numeric' : 'text'}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                IS_PREVIEW
                  ? 'Masukkan PIN (default: 123456)'
                  : hasSpreadsheetPin
                  ? 'Masukkan PIN keamanan'
                  : 'Masukkan password akun pengelola'
              }
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-num tracking-widest focus:outline-none focus:border-[#0b5d3b] focus:ring-2 focus:ring-[#0b5d3b]/20"
            />
            {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Buka Kunci Layar</span>
          </button>
        </form>
        {IS_PREVIEW ? (
          <p className="text-xs text-slate-400 mt-4">
            PIN bawaan demo: <span className="font-mono-num text-slate-600">{demoPin}</span>
          </p>
        ) : (
          <p className="text-xs text-slate-400 mt-4">
            {hasSpreadsheetPin
              ? 'Validasi menggunakan PIN keamanan dari Google Sheets.'
              : 'PIN belum diatur; gunakan password akun aktif dari Google Sheets.'}
          </p>
        )}
      </div>
    </div>
  );
};

interface GoogleAccountModalProps {
  open: boolean;
  onClose: () => void;
  pengguna: PenggunaAkses[];
  activeUserId: string;
  onSwitchUser: (userId: string) => void;
  gasUrl: string;
  onOpenBackupTab: () => void;
  onLogout: () => void;
}

export const GoogleAccountModal: React.FC<GoogleAccountModalProps> = ({
  open,
  onClose,
  pengguna,
  activeUserId,
  onSwitchUser,
  gasUrl,
  onOpenBackupTab,
  onLogout,
}) => {
  if (!open) return null;
  const visibleUsers = getVisiblePenggunaForUser(pengguna, activeUserId);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-account-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 id="google-account-title" className="text-base font-bold text-slate-900">
              Akun & Peran Pengelola
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih akun aktif, kelola Google Sheets, atau keluar ke halaman login
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog akun"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {visibleUsers.map((u) => {
            const isCurrent = u.id === activeUserId;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onSwitchUser(u.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0b5d3b] bg-emerald-50/60'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.nama}</p>
                  <p className="text-xs text-slate-500 truncate">
                    @{u.username} · {u.peran}
                  </p>
                </div>
                {isCurrent && (
                  <span className="text-xs font-semibold text-[#0b5d3b] shrink-0">Aktif</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-700 cursor-pointer"
          >
            Keluar (Logout)
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBackupTab();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{gasUrl ? 'Sinkron Google Sheets' : 'Atur Google Sheets'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl border shadow-lg bg-white ${
            t.type === 'error'
              ? 'border-red-200 text-red-900'
              : t.type === 'info'
              ? 'border-slate-200 text-slate-800'
              : 'border-emerald-200 text-slate-900'
          }`}
        >
          {t.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : t.type === 'info' ? (
            <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#0b5d3b] shrink-0 mt-0.5" />
          )}
          <p className="text-xs sm:text-sm font-medium flex-1 leading-snug">{t.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Tutup notifikasi"
            className="text-slate-400 hover:text-slate-600 p-0.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
