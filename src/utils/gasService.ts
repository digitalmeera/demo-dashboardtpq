import { DEFAULT_GAS_WEB_APP_URL, IS_PREVIEW } from '../config';
import { getInitialStateForMode } from '../data/seedData';
import { AppDataState } from '../types/tpq';

const STORAGE_KEY = IS_PREVIEW
  ? 'tpq_nurul_hikmah_preview_v3'
  : 'tpq_nurul_hikmah_prod_v3';

const LEGACY_AUTH_KEYS = [
  'tpq_nurul_hikmah_auth_preview_v2',
  'tpq_nurul_hikmah_auth_prod_v2',
  'tpq_nurul_hikmah_auth_preview_v3',
  'tpq_nurul_hikmah_auth_prod_v3',
];

export function loadAuthSession(): string | null {
  try {
    LEGACY_AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveAuthSession(_userId: string | null): void {
  try {
    LEGACY_AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}

export function loadLocalState(): AppDataState {
  const fallback = getInitialStateForMode(IS_PREVIEW, DEFAULT_GAS_WEB_APP_URL);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    return {
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      santri: Array.isArray(parsed.santri)
        ? parsed.santri.map((s, idx) => ({
            no: s.no ?? idx + 1,
            tahunMasuk: s.tahunMasuk ?? '',
            nis: s.nis ?? '',
            namaLengkap: s.namaLengkap ?? '',
            kelasJilid: s.kelasJilid ?? 'Iqra 1',
            nik: s.nik ?? '',
            tempatLahir: s.tempatLahir ?? '',
            tanggalLahir: s.tanggalLahir ?? '',
            jenisKelamin: s.jenisKelamin ?? 'Laki-laki',
            namaAyah: s.namaAyah ?? '',
            namaIbu: s.namaIbu ?? '',
            noWaWali: s.noWaWali ?? '',
            alamatRumah: s.alamatRumah ?? '',
            desaKelurahan: s.desaKelurahan ?? '',
            kecamatan: s.kecamatan ?? '',
            kabupaten: s.kabupaten ?? '',
            nominalSpp: Number(s.nominalSpp ?? fallback.profile.nominalSppDefault),
            status: s.status ?? 'Aktif',
            id: s.id,
          }))
        : fallback.santri,
      guru: Array.isArray(parsed.guru) ? parsed.guru : fallback.guru,
      tagihan: Array.isArray(parsed.tagihan) ? parsed.tagihan : fallback.tagihan,
      kas: Array.isArray(parsed.kas) ? parsed.kas : fallback.kas,
      pengguna:
        Array.isArray(parsed.pengguna) && parsed.pengguna.length > 0
          ? parsed.pengguna.map((u, idx) => ({
              ...u,
              username: u.username || (idx === 0 ? 'admin' : `user${idx + 1}`),
              password: u.password || 'nurulhikmah123',
            }))
          : fallback.pengguna,
      activeUserId: parsed.activeUserId || fallback.activeUserId,
      notifikasi: {
        ...fallback.notifikasi,
        ...(parsed.notifikasi ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveLocalState(state: AppDataState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function testGasConnection(
  webAppUrl: string
): Promise<{ ok: boolean; message: string }> {
  const trimmed = webAppUrl.trim();
  if (!trimmed || !trimmed.startsWith('https://script.google.com/')) {
    return {
      ok: false,
      message: 'URL tidak valid. Pastikan URL diawali https://script.google.com/ dan diakhiri /exec',
    };
  }
  try {
    const url = `${trimmed}${trimmed.includes('?') ? '&' : '?'}action=ping`;
    const res = await fetch(url, { method: 'GET' });
    const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
    if (data.ok) {
      return { ok: true, message: data.message || 'Terhubung ke Google Apps Script' };
    }
    return { ok: false, message: data.error || 'Respons dari Apps Script tidak valid' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal menghubungi endpoint GAS (${err instanceof Error ? err.message : 'Network error'}). Pastikan akses deployment diset "Anyone".`,
    };
  }
}

export async function syncToGoogleSheets(
  webAppUrl: string,
  state: AppDataState
): Promise<{ ok: boolean; message: string; timestamp?: string }> {
  const trimmed = webAppUrl.trim();
  if (!trimmed) {
    return { ok: false, message: 'URL Web App Google Apps Script belum diisi.' };
  }
  try {
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'syncAll',
        data: {
          profile: state.profile,
          santri: state.santri,
          guru: state.guru,
          tagihan: state.tagihan,
          kas: state.kas,
          pengguna: state.pengguna,
          notifikasi: state.notifikasi,
        },
      }),
    });
    const result = (await res.json()) as {
      ok?: boolean;
      message?: string;
      error?: string;
      timestamp?: string;
    };
    if (result.ok) {
      return {
        ok: true,
        message: result.message || 'Data berhasil disinkronkan ke Google Sheets.',
        timestamp: result.timestamp || new Date().toISOString(),
      };
    }
    return { ok: false, message: result.error || 'Sinkronisasi gagal.' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal sinkronisasi (${err instanceof Error ? err.message : 'CORS/Network error'}).`,
    };
  }
}

export async function loadFromGoogleSheets(
  webAppUrl: string
): Promise<{ ok: boolean; message: string; data?: Partial<AppDataState> }> {
  const trimmed = webAppUrl.trim();
  if (!trimmed) {
    return { ok: false, message: 'URL Web App Google Apps Script belum diisi.' };
  }
  try {
    const url = `${trimmed}${trimmed.includes('?') ? '&' : '?'}action=loadAll`;
    const res = await fetch(url, { method: 'GET' });
    const result = (await res.json()) as {
      ok?: boolean;
      error?: string;
      data?: Partial<AppDataState>;
    };
    if (result.ok && result.data) {
      return {
        ok: true,
        message: 'Data berhasil dimuat dari Google Sheets.',
        data: result.data,
      };
    }
    return { ok: false, message: result.error || 'Gagal memuat data dari Google Sheets.' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal memuat data (${err instanceof Error ? err.message : 'Network error'}).`,
    };
  }
}

export const GAS_CODE_GS_SNIPPET = `/**
 * Google Apps Script Backend - TPQ Nurul Hikmah
 * Tempel seluruh kode ini ke file Code.gs pada Google Apps Script
 */
var SHEET_CONFIG = {
  Profil: ['key', 'value'],
  Santri: ['id', 'no', 'tahunMasuk', 'nis', 'namaLengkap', 'kelasJilid', 'nik', 'tempatLahir', 'tanggalLahir', 'jenisKelamin', 'namaAyah', 'namaIbu', 'noWaWali', 'alamatRumah', 'desaKelurahan', 'kecamatan', 'kabupaten', 'nominalSpp', 'status'],
  Guru: ['id', 'no', 'namaLengkap', 'nik', 'tempatLahir', 'tanggalLahir', 'jenisKelamin', 'namaIbuKandung', 'alamatRumah', 'desaKelurahan', 'kecamatan', 'kabupaten'],
  Tagihan: ['id', 'santriId', 'bulan', 'tahun', 'nominalTagihan', 'nominalTerbayar', 'status', 'tanggalBayar', 'metodeBayar', 'catatan'],
  Kas: ['id', 'tanggal', 'tipe', 'kategori', 'keterangan', 'nominal', 'refTagihanId'],
  Pengguna: ['id', 'nama', 'username', 'password', 'email', 'peran', 'aktif']
};

var TEXT_COLUMNS = {
  id: true, key: true, value: true, tahunMasuk: true, nis: true, nik: true,
  tanggalLahir: true, noWaWali: true, tanggalBayar: true, tanggal: true,
  username: true, password: true
};

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Koneksi GAS TPQ Nurul Hikmah aktif', timestamp: new Date().toISOString() });
    }
    if (action === 'loadAll') {
      return jsonResponse({ ok: true, data: readAllFromSheets(), timestamp: new Date().toISOString() });
    }
    return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    if (payload.action === 'syncAll' && payload.data) {
      writeAllToSheets(payload.data);
      return jsonResponse({ ok: true, message: 'Data berhasil disinkronkan ke Google Sheets', timestamp: new Date().toISOString() });
    }
    return jsonResponse({ ok: false, error: 'Payload tidak valid' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function writeArraySheet(ss, name, headers, items) {
  var sheet = ensureSheet(ss, name, headers);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  if (!items || items.length === 0) return;
  headers.forEach(function (h, colIdx) {
    if (TEXT_COLUMNS[h]) sheet.getRange(2, colIdx + 1, items.length, 1).setNumberFormat('@');
  });
  var rows = items.map(function (item) {
    return headers.map(function (h) {
      var val = item[h];
      if (val === undefined || val === null) return '';
      return TEXT_COLUMNS[h] ? String(val) : val;
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function readArraySheet(ss, name, headers) {
  var sheet = ensureSheet(ss, name, headers);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var actualHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); });
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues().map(function (row) {
    var obj = {};
    headers.forEach(function (h) { obj[h] = ''; });
    actualHeaders.forEach(function (h, idx) { if (h) obj[h] = row[idx]; });
    return obj;
  });
}

function toIsoDate(val, tz) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  return String(val).trim();
}

function toPhoneString(val) {
  if (val === undefined || val === null || val === '') return '';
  var s = String(val).trim();
  return /^8\\d{7,}$/.test(s) ? '0' + s : s;
}

function writeAllToSheets(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var profilRows = [];
  if (data.profile) Object.keys(data.profile).forEach(function (k) { profilRows.push({ key: 'profile.' + k, value: String(data.profile[k] || '') }); });
  if (data.notifikasi) Object.keys(data.notifikasi).forEach(function (k) { profilRows.push({ key: 'notifikasi.' + k, value: String(data.notifikasi[k] || '') }); });
  writeArraySheet(ss, 'Profil', SHEET_CONFIG.Profil, profilRows);
  writeArraySheet(ss, 'Santri', SHEET_CONFIG.Santri, data.santri || []);
  writeArraySheet(ss, 'Guru', SHEET_CONFIG.Guru, data.guru || []);
  writeArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan, data.tagihan || []);
  writeArraySheet(ss, 'Kas', SHEET_CONFIG.Kas, data.kas || []);
  writeArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna, data.pengguna || []);
}

function readAllFromSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  var profile = {}, notifikasi = {};
  readArraySheet(ss, 'Profil', SHEET_CONFIG.Profil).forEach(function (row) {
    var k = String(row.key || '');
    if (k.indexOf('profile.') === 0) {
      var pk = k.replace('profile.', '');
      profile[pk] = pk === 'nominalSppDefault' ? Number(row.value || 50000) : String(row.value || '');
    } else if (k.indexOf('notifikasi.') === 0) {
      notifikasi[k.replace('notifikasi.', '')] = String(row.value || '');
    }
  });
  return {
    profile: profile,
    santri: readArraySheet(ss, 'Santri', SHEET_CONFIG.Santri).map(function (s, idx) {
      s.id = String(s.id || ('s-gs-' + (idx + 1)));
      s.no = Number(s.no || idx + 1);
      s.tahunMasuk = String(s.tahunMasuk || '');
      s.nis = String(s.nis || '');
      s.namaLengkap = String(s.namaLengkap || '');
      s.kelasJilid = String(s.kelasJilid || 'Iqra 1');
      s.nik = String(s.nik || '');
      s.tempatLahir = String(s.tempatLahir || '');
      s.tanggalLahir = toIsoDate(s.tanggalLahir, tz);
      s.jenisKelamin = s.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
      s.namaAyah = String(s.namaAyah || '');
      s.namaIbu = String(s.namaIbu || '');
      s.noWaWali = toPhoneString(s.noWaWali);
      s.alamatRumah = String(s.alamatRumah || '');
      s.desaKelurahan = String(s.desaKelurahan || '');
      s.kecamatan = String(s.kecamatan || '');
      s.kabupaten = String(s.kabupaten || '');
      s.nominalSpp = Number(s.nominalSpp || 0);
      s.status = (s.status === 'Lulus' || s.status === 'Nonaktif') ? s.status : 'Aktif';
      return s;
    }),
    guru: readArraySheet(ss, 'Guru', SHEET_CONFIG.Guru).map(function (g, idx) {
      g.id = String(g.id || ('g-gs-' + (idx + 1)));
      g.no = Number(g.no || idx + 1);
      g.namaLengkap = String(g.namaLengkap || '');
      g.nik = String(g.nik || '');
      g.tempatLahir = String(g.tempatLahir || '');
      g.tanggalLahir = toIsoDate(g.tanggalLahir, tz);
      g.jenisKelamin = g.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
      g.namaIbuKandung = String(g.namaIbuKandung || '');
      g.alamatRumah = String(g.alamatRumah || '');
      g.desaKelurahan = String(g.desaKelurahan || '');
      g.kecamatan = String(g.kecamatan || '');
      g.kabupaten = String(g.kabupaten || '');
      return g;
    }),
    tagihan: readArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan).map(function (t, idx) {
      t.id = String(t.id || ('t-gs-' + (idx + 1)));
      t.santriId = String(t.santriId || '');
      t.bulan = Number(t.bulan || 1);
      t.tahun = Number(t.tahun || 2026);
      t.nominalTagihan = Number(t.nominalTagihan || 0);
      t.nominalTerbayar = Number(t.nominalTerbayar || 0);
      t.tanggalBayar = toIsoDate(t.tanggalBayar, tz);
      return t;
    }),
    kas: readArraySheet(ss, 'Kas', SHEET_CONFIG.Kas).map(function (k, idx) {
      k.id = String(k.id || ('k-gs-' + (idx + 1)));
      k.tanggal = toIsoDate(k.tanggal, tz);
      k.nominal = Number(k.nominal || 0);
      return k;
    }),
    pengguna: readArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna).map(function (u, idx) {
      u.id = String(u.id || ('u-gs-' + (idx + 1)));
      u.nama = String(u.nama || '');
      u.username = String(u.username || '');
      u.password = String(u.password || '');
      u.email = String(u.email || '');
      u.aktif = u.aktif === true || u.aktif === 'true' || u.aktif === 'TRUE';
      return u;
    }),
    notifikasi: notifikasi
  };
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}`;
