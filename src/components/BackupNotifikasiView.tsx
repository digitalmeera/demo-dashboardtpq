import React, { useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Database,
  Download,
  FileCode2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { IS_PREVIEW } from '../config';
import { DEFAULT_WA_TEMPLATE } from '../data/seedData';
import {
  GAS_CODE_GS_SNIPPET,
  loadFromGoogleSheets,
  syncToGoogleSheets,
  testGasConnection,
} from '../utils/gasService';
import { exportToCsv, formatReminderMessage } from '../utils/tpqLogic';
import { AppDataState } from '../types/tpq';

interface BackupNotifikasiViewProps {
  data: AppDataState;
  onUpdateTemplate: (template: string) => void;
  onUpdateGasUrl: (url: string, terakhirSinkron?: string) => void;
  onRestoreData: (restored: AppDataState) => void;
  onRequestResetDemo: () => void;
  onRequestSeedDemo: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const BackupNotifikasiView: React.FC<BackupNotifikasiViewProps> = ({
  data,
  onUpdateTemplate,
  onUpdateGasUrl,
  onRestoreData,
  onRequestResetDemo,
  onRequestSeedDemo,
  onNotify,
}) => {
  const [templateDraft, setTemplateDraft] = useState(data.notifikasi.templateWa);
  const [gasUrlDraft, setGasUrlDraft] = useState(data.notifikasi.gasWebAppUrl || '');
  const [busyGas, setBusyGas] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-tpq-nurul-hikmah-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Cadangan data lengkap (JSON) berhasil diunduh.', 'success');
  };

  const handleDownloadAllCsv = () => {
    const csv = exportToCsv(
      ['ID Tagihan', 'ID Santri', 'Bulan', 'Tahun', 'Nominal Tagihan', 'Terbayar', 'Status', 'Tanggal Bayar', 'Metode'],
      data.tagihan.map((t) => [
        t.id,
        t.santriId,
        t.bulan,
        t.tahun,
        t.nominalTagihan,
        t.nominalTerbayar,
        t.status,
        t.tanggalBayar || '',
        t.metodeBayar || '',
      ])
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rekap-tagihan-spp-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Rekap tagihan SPP (CSV) berhasil diunduh.', 'success');
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Partial<AppDataState>;
        if (!parsed.profile || !Array.isArray(parsed.santri) || !Array.isArray(parsed.tagihan)) {
          onNotify('Format file backup JSON tidak valid.', 'error');
          return;
        }
        onRestoreData({
          profile: parsed.profile,
          santri: parsed.santri,
          guru: Array.isArray(parsed.guru) ? parsed.guru : [],
          tagihan: parsed.tagihan,
          kas: Array.isArray(parsed.kas) ? parsed.kas : [],
          pengguna: Array.isArray(parsed.pengguna) ? parsed.pengguna : data.pengguna,
          activeUserId: parsed.activeUserId || data.activeUserId,
          notifikasi: parsed.notifikasi || data.notifikasi,
        });
        onNotify('Data cadangan berhasil dipulihkan.', 'success');
      } catch {
        onNotify('Gagal membaca file JSON.', 'error');
      } finally {
        if (restoreInputRef.current) restoreInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateDraft.trim()) {
      onNotify('Template pesan WhatsApp tidak boleh kosong.', 'error');
      return;
    }
    onUpdateTemplate(templateDraft.trim());
    onNotify('Template pesan pengingat WhatsApp disimpan.', 'success');
  };

  const handleTestGas = async () => {
    setBusyGas(true);
    onUpdateGasUrl(gasUrlDraft.trim());
    const res = await testGasConnection(gasUrlDraft);
    setBusyGas(false);
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handleSyncToGas = async () => {
    setBusyGas(true);
    onUpdateGasUrl(gasUrlDraft.trim());
    const res = await syncToGoogleSheets(gasUrlDraft, data);
    setBusyGas(false);
    if (res.ok && res.timestamp) {
      onUpdateGasUrl(gasUrlDraft.trim(), res.timestamp);
    }
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handleLoadFromGas = async () => {
    setBusyGas(true);
    const res = await loadFromGoogleSheets(gasUrlDraft);
    setBusyGas(false);
    if (res.ok && res.data) {
      onRestoreData({
        ...data,
        profile: { ...data.profile, ...(res.data.profile ?? {}) },
        santri: Array.isArray(res.data.santri) ? res.data.santri : data.santri,
        guru: Array.isArray(res.data.guru) ? res.data.guru : data.guru,
        tagihan: Array.isArray(res.data.tagihan) ? res.data.tagihan : data.tagihan,
        kas: Array.isArray(res.data.kas) ? res.data.kas : data.kas,
        pengguna:
          Array.isArray(res.data.pengguna) && res.data.pengguna.length > 0
            ? res.data.pengguna
            : data.pengguna,
      });
    }
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handleCopyCodeGs = async () => {
    try {
      await navigator.clipboard.writeText(GAS_CODE_GS_SNIPPET);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      onNotify('Kode Google Apps Script (Code.gs) berhasil disalin.', 'success');
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan salin manual.', 'info');
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([GAS_CODE_GS_SNIPPET], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Code.gs';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('File Code.gs berhasil diunduh.', 'success');
  };

  const previewText = formatReminderMessage(templateDraft, {
    namaSantri: 'Umar Faruq Ramadhan',
    namaWali: 'Bpk. Agus Salim',
    daftarBulan: 'Jan 2026, Feb 2026',
    totalTunggakan: 100000,
    namaLembaga: data.profile.namaLembaga || 'TPQ Nurul Hikmah',
  });

  return (
    <div className="space-y-6">
      {/* Section 1: Backup & Restore */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Cadangan & Pemulihan Data</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh seluruh data santri, tagihan SPP, dan buku kas atau pulihkan dari file JSON.
            </p>
          </div>
          <span className="text-xs font-mono-num text-slate-500">
            {data.santri.length} Santri · {data.guru.length} Guru · {data.tagihan.length} Tagihan · {data.kas.length} Kas
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadAllCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Rekap Tagihan CSV</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Pulihkan Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={onRequestResetDemo}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer ml-auto"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{IS_PREVIEW ? 'Reset Data Contoh' : 'Kosongkan Data Lokal'}</span>
          </button>
        </div>
      </section>

      {/* Section 2: Template Notifikasi WhatsApp */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Template Pesan Pengingat WhatsApp</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gunakan variabel:{' '}
            <code className="font-mono-num text-slate-700">{'{nama_wali}'}</code>,{' '}
            <code className="font-mono-num text-slate-700">{'{nama_santri}'}</code>,{' '}
            <code className="font-mono-num text-slate-700">{'{daftar_bulan}'}</code>,{' '}
            <code className="font-mono-num text-slate-700">{'{total_tunggakan}'}</code>,{' '}
            <code className="font-mono-num text-slate-700">{'{nama_lembaga}'}</code>
          </p>
        </div>

        <form onSubmit={handleSaveTemplate} className="space-y-4">
          <textarea
            rows={4}
            value={templateDraft}
            onChange={(e) => setTemplateDraft(e.target.value)}
            aria-label="Template pesan WhatsApp"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#0b5d3b]"
          />

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-700">Pratinjau Pesan:</p>
            <p className="leading-relaxed">{previewText}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setTemplateDraft(DEFAULT_WA_TEMPLATE)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Kembalikan ke Template Bawaan
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold cursor-pointer"
            >
              Simpan Template WA
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Backend Google Apps Script + Google Sheets + Panduan Instalasi Vercel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0b5d3b] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Koneksi Google Sheets (Google Apps Script) & Panduan Instalasi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hubungkan aplikasi frontend Vercel Anda ke database Google Sheets tanpa server berbayar.
              </p>
            </div>
          </div>
          {data.notifikasi.terakhirSinkron && (
            <span className="text-xs text-[#0b5d3b] font-medium">
              Sinkron terakhir: {new Date(data.notifikasi.terakhirSinkron).toLocaleString('id-ID')}
            </span>
          )}
        </div>

        {/* GAS Web App URL Input */}
        <div className="space-y-3">
          <label htmlFor="gas-url-input" className="block text-xs font-semibold text-slate-700">
            URL Web App Google Apps Script (berakhiran /exec)
          </label>
          <input
            id="gas-url-input"
            type="url"
            value={gasUrlDraft}
            onChange={(e) => setGasUrlDraft(e.target.value)}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-mono-num focus:outline-none focus:border-[#0b5d3b]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyGas}
              onClick={handleTestGas}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyGas ? 'animate-spin' : ''}`} />
              <span>Simpan & Uji Koneksi</span>
            </button>
            <button
              type="button"
              disabled={busyGas}
              onClick={handleSyncToGas}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b5d3b] hover:bg-[#094a2f] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>Sinkronkan ke Google Sheets</span>
            </button>
            <button
              type="button"
              disabled={busyGas}
              onClick={handleLoadFromGas}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Muat dari Google Sheets</span>
            </button>
            <button
              type="button"
              disabled={busyGas}
              onClick={onRequestSeedDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 text-xs font-semibold text-[#0b5d3b] disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Isi Data Contoh ke Spreadsheet</span>
            </button>
          </div>
        </div>

        {/* Step-by-Step Deployment Guide */}
        <div className="pt-2 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Panduan Instalasi Langkah-demi-Langkah (Google Sheets + Vercel)
          </h3>

          <ol className="space-y-3 text-xs sm:text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
            <li>
              <strong>Siapkan Google Sheets:</strong> Buka{' '}
              <span className="font-mono-num text-slate-900">sheets.google.com</span>, buat
              spreadsheet baru bernama <strong>Database TPQ Nurul Hikmah</strong>.
            </li>
            <li>
              <strong>Tempel Kode Apps Script:</strong> Klik menu{' '}
              <strong>Ekstensi &gt; Apps Script</strong>. Hapus isi bawaan di{' '}
              <code className="font-mono-num">Code.gs</code>, lalu salin kode di bawah ini dan
              simpan.
            </li>
            <li>
              <strong>Deploy Web App GAS:</strong> Klik <strong>Deploy &gt; Deployment baru</strong>,
              pilih jenis <strong>Aplikasi web</strong>, atur <em>Jalankan sebagai</em> ={' '}
              <strong>Saya (Me)</strong> dan <em>Yang memiliki akses</em> ={' '}
              <strong>Siapa saja (Anyone)</strong>. Berikan otorisasi izin Google, lalu salin URL{' '}
              <code className="font-mono-num">/exec</code> ke kolom di atas.
            </li>
            <li>
              <strong>Mode Produksi & Mengisi Data Contoh ke Spreadsheet:</strong> Jika{' '}
              <code className="font-mono-num bg-slate-100 px-1.5 py-0.5 rounded">IS_PREVIEW = false</code>{' '}
              diubah dan data masih kosong, Anda dapat langsung mengisi data contoh (sebagai panduan format kolom) dengan klik tombol{' '}
              <strong>Isi Data Contoh ke Spreadsheet</strong> di atas, atau langsung di Google Sheets melalui menu{' '}
              <strong>TPQ Nurul Hikmah &gt; Isi Data Contoh (Dummy) ke Spreadsheet</strong> (setelah me-refresh tab Google Sheets).
            </li>
            <li>
              <strong>Deploy Frontend ke Vercel:</strong> Jalankan{' '}
              <code className="font-mono-num bg-slate-100 px-1.5 py-0.5 rounded">
                npm run build
              </code>{' '}
              lalu upload folder <code className="font-mono-num">dist/</code> ke Vercel (via{' '}
              <code className="font-mono-num">npx vercel --prod</code> atau hubungkan repositori
              GitHub ke dashboard Vercel dengan Output Directory <code className="font-mono-num">dist</code>).
            </li>
          </ol>

          {/* Code.gs viewer & copy */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <FileCode2 className="w-4 h-4 text-[#0b5d3b]" />
                <span>gas-backend/Code.gs</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCodeGs}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-[#0b5d3b]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Tersalin' : 'Salin Code.gs'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCodeGs}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Code.gs</span>
                </button>
              </div>
            </div>
            <pre className="p-4 text-[11px] leading-relaxed font-mono-num text-slate-800 bg-slate-950/5 max-h-64 overflow-auto">
              <code>{GAS_CODE_GS_SNIPPET}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
