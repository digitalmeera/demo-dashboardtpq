import { DEFAULT_GAS_WEB_APP_URL, IS_PREVIEW } from '../config';
import { getInitialStateForMode } from '../data/seedData';
import { AppDataState, InstitutionProfile } from '../types/tpq';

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
    const mergedProfile = { ...fallback.profile, ...(parsed.profile ?? {}) };
    if (
      !IS_PREVIEW &&
      !parsed.notifikasi?.terakhirSinkron &&
      mergedProfile.pinKunciLayar === '123456'
    ) {
      mergedProfile.pinKunciLayar = '';
    }
    return {
      profile: mergedProfile,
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

export type SyncSheetKey =
  | 'profile'
  | 'notifikasi'
  | 'santri'
  | 'guru'
  | 'tagihan'
  | 'kas'
  | 'pengguna';

const unsupportedSyncSheetsUrls = new Set<string>();

export function buildSyncSheetsPayload(
  state: AppDataState,
  keys: SyncSheetKey[]
): Partial<Pick<AppDataState, SyncSheetKey>> {
  const sheets: Partial<Pick<AppDataState, SyncSheetKey>> = {};
  for (const key of keys) {
    if (key === 'profile') sheets.profile = state.profile;
    else if (key === 'notifikasi') sheets.notifikasi = state.notifikasi;
    else if (key === 'santri') sheets.santri = state.santri;
    else if (key === 'guru') sheets.guru = state.guru;
    else if (key === 'tagihan') sheets.tagihan = state.tagihan;
    else if (key === 'kas') sheets.kas = state.kas;
    else if (key === 'pengguna') sheets.pengguna = state.pengguna;
  }
  return sheets;
}

export async function syncSelectedSheetsToGoogleSheets(
  webAppUrl: string,
  state: AppDataState,
  keys: SyncSheetKey[]
): Promise<{ ok: boolean; message: string; timestamp?: string }> {
  const trimmed = webAppUrl.trim();
  if (!trimmed) {
    return { ok: false, message: 'URL Web App Google Apps Script belum diisi.' };
  }
  if (keys.length === 0) {
    return { ok: true, message: 'Tidak ada perubahan untuk disinkronkan.' };
  }

  // Jika endpoint GAS belum diperbarui ke versi yang mendukung action syncSheets,
  // langsung gunakan syncAll agar data tetap tersinkron penuh tanpa dua kali request.
  if (unsupportedSyncSheetsUrls.has(trimmed)) {
    return syncToGoogleSheets(trimmed, state);
  }

  try {
    const sheets = buildSyncSheetsPayload(state, keys);
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'syncSheets',
        sheets,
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
        message: result.message || 'Perubahan data berhasil disinkronkan ke Google Sheets.',
        timestamp: result.timestamp || new Date().toISOString(),
      };
    }

    // Fallback otomatis ke syncAll jika Code.gs lama belum memiliki action syncSheets
    if (result.error && /tidak valid|tidak dikenal/i.test(result.error)) {
      unsupportedSyncSheetsUrls.add(trimmed);
      return syncToGoogleSheets(trimmed, state);
    }

    return { ok: false, message: result.error || 'Gagal sinkronisasi ke Google Sheets.' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal sinkronisasi (${err instanceof Error ? err.message : 'CORS/Network error'}).`,
    };
  }
}

export async function saveProfileToGoogleSheets(
  webAppUrl: string,
  profile: InstitutionProfile,
  fullState?: AppDataState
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
        action: 'saveProfile',
        profile,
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
        message: result.message || 'Profil & logo berhasil disimpan ke Google Sheets.',
        timestamp: result.timestamp || new Date().toISOString(),
      };
    }
    // Fallback jika Code.gs versi lama belum memiliki action saveProfile
    if (fullState) {
      return syncToGoogleSheets(trimmed, { ...fullState, profile });
    }
    return { ok: false, message: result.error || 'Gagal menyimpan profil ke Google Sheets.' };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal menyimpan profil ke Google Sheets (${err instanceof Error ? err.message : 'Network error'}).`,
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

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('TPQ Nurul Hikmah')
      .addItem('Isi Data Contoh (Dummy) ke Spreadsheet', 'isiDataContohKeSpreadsheet')
      .addItem('Buat Struktur Header Sheet Kosong', 'inisialisasiHeaderKosong')
      .addToUi();
  } catch (e) {}
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Koneksi GAS TPQ Nurul Hikmah aktif', timestamp: new Date().toISOString() });
    }
    if (action === 'loadAll') {
      return jsonResponse({ ok: true, data: readAllFromSheets(), timestamp: new Date().toISOString() });
    }
    if (action === 'seedDemo') {
      return jsonResponse({ ok: true, message: 'Data contoh berhasil diisi ke Google Sheets', data: isiDataContohKeSpreadsheet(), timestamp: new Date().toISOString() });
    }
    return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var hasLock = false;
  try {
    lock.waitLock(15000);
    hasLock = true;
    var payload = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var action = payload.action || 'syncAll';
    if (action === 'syncAll' && payload.data) {
      writeAllToSheets(payload.data);
      return jsonResponse({ ok: true, message: 'Data berhasil disinkronkan ke Google Sheets', timestamp: new Date().toISOString() });
    }
    if (action === 'syncSheets' && payload.sheets) {
      syncTargetedSheets(payload.sheets);
      return jsonResponse({ ok: true, message: 'Perubahan data berhasil disinkronkan ke Google Sheets', timestamp: new Date().toISOString() });
    }
    if (action === 'saveProfile' && payload.profile) {
      upsertProfileToSheet(payload.profile);
      return jsonResponse({ ok: true, message: 'Profil dan logo TPQ berhasil disimpan ke Google Sheets', timestamp: new Date().toISOString() });
    }
    if (action === 'seedDemo') {
      return jsonResponse({ ok: true, message: 'Data contoh berhasil diisi ke Google Sheets', data: isiDataContohKeSpreadsheet(), timestamp: new Date().toISOString() });
    }
    return jsonResponse({ ok: false, error: 'Payload tidak valid untuk action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    if (hasLock) { try { lock.releaseLock(); } catch (releaseErr) {} }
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
  var result = [];
  sheet.getRange(2, 1, lastRow - 1, lastCol).getValues().forEach(function (row) {
    var hasValue = row.some(function (cell) { return cell !== '' && cell !== null && cell !== undefined && String(cell).trim() !== ''; });
    if (!hasValue) return;
    var obj = {};
    headers.forEach(function (h) { obj[h] = ''; });
    actualHeaders.forEach(function (h, idx) { if (h) obj[h] = row[idx]; });
    result.push(obj);
  });
  return result;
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

function normalizeLogoUrlInGas(url) {
  var s = String(url || '').trim();
  if (!s) return '';
  if (s.indexOf('data:image/') === 0) return s;
  var fileMatch = s.match(/drive\\.google\\.com\\/file\\/d\\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch && fileMatch[1]) return 'https://drive.google.com/thumbnail?id=' + fileMatch[1] + '&sz=w400';
  var openMatch = s.match(/drive\\.google\\.com\\/(?:open|uc)\\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i);
  if (openMatch && openMatch[1]) return 'https://drive.google.com/thumbnail?id=' + openMatch[1] + '&sz=w400';
  return s;
}

function upsertKeyValueRowsToProfilSheet(ss, prefix, obj) {
  var existingRows = readArraySheet(ss, 'Profil', SHEET_CONFIG.Profil);
  var map = {}, order = [];
  existingRows.forEach(function (row) {
    var k = String(row.key || '').trim();
    if (!k) return;
    if (!(k in map)) order.push(k);
    map[k] = String(row.value || '');
  });
  Object.keys(obj || {}).forEach(function (k) {
    var fullKey = prefix + k;
    var val = prefix === 'profile.' && k === 'logoDataUrl' ? normalizeLogoUrlInGas(obj[k]) : String(obj[k] === undefined || obj[k] === null ? '' : obj[k]);
    if (!(fullKey in map)) order.push(fullKey);
    map[fullKey] = val;
  });
  writeArraySheet(ss, 'Profil', SHEET_CONFIG.Profil, order.map(function (k) { return { key: k, value: map[k] }; }));
}

function upsertProfileToSheet(profile) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  upsertKeyValueRowsToProfilSheet(ss, 'profile.', profile);
  SpreadsheetApp.flush();
}

function syncTargetedSheets(sheets) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (sheets.profile) upsertKeyValueRowsToProfilSheet(ss, 'profile.', sheets.profile);
  if (sheets.notifikasi) upsertKeyValueRowsToProfilSheet(ss, 'notifikasi.', sheets.notifikasi);
  if (Object.prototype.hasOwnProperty.call(sheets, 'santri')) writeArraySheet(ss, 'Santri', SHEET_CONFIG.Santri, sheets.santri || []);
  if (Object.prototype.hasOwnProperty.call(sheets, 'guru')) writeArraySheet(ss, 'Guru', SHEET_CONFIG.Guru, sheets.guru || []);
  if (Object.prototype.hasOwnProperty.call(sheets, 'tagihan')) writeArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan, sheets.tagihan || []);
  if (Object.prototype.hasOwnProperty.call(sheets, 'kas')) writeArraySheet(ss, 'Kas', SHEET_CONFIG.Kas, sheets.kas || []);
  if (Object.prototype.hasOwnProperty.call(sheets, 'pengguna')) writeArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna, sheets.pengguna || []);
  SpreadsheetApp.flush();
}

function writeAllToSheets(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var profilRows = [];
  if (data.profile) Object.keys(data.profile).forEach(function (k) {
    var val = k === 'logoDataUrl' ? normalizeLogoUrlInGas(data.profile[k]) : String(data.profile[k] === undefined || data.profile[k] === null ? '' : data.profile[k]);
    profilRows.push({ key: 'profile.' + k, value: val });
  });
  if (data.notifikasi) Object.keys(data.notifikasi).forEach(function (k) { profilRows.push({ key: 'notifikasi.' + k, value: String(data.notifikasi[k] || '') }); });
  writeArraySheet(ss, 'Profil', SHEET_CONFIG.Profil, profilRows);
  writeArraySheet(ss, 'Santri', SHEET_CONFIG.Santri, data.santri || []);
  writeArraySheet(ss, 'Guru', SHEET_CONFIG.Guru, data.guru || []);
  writeArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan, data.tagihan || []);
  writeArraySheet(ss, 'Kas', SHEET_CONFIG.Kas, data.kas || []);
  writeArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna, data.pengguna || []);
  SpreadsheetApp.flush();
}

function readAllFromSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  var profile = {}, notifikasi = {};
  readArraySheet(ss, 'Profil', SHEET_CONFIG.Profil).forEach(function (row) {
    var k = String(row.key || '');
    if (k.indexOf('profile.') === 0) {
      var pk = k.replace('profile.', '');
      if (pk === 'nominalSppDefault') profile[pk] = Number(row.value || 50000);
      else if (pk === 'logoDataUrl') profile[pk] = normalizeLogoUrlInGas(row.value);
      else profile[pk] = String(row.value || '');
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
      t.status = (t.status === 'Lunas' || t.status === 'Sebagian') ? t.status : 'Belum Lunas';
      t.tanggalBayar = toIsoDate(t.tanggalBayar, tz);
      t.metodeBayar = String(t.metodeBayar || '');
      t.catatan = String(t.catatan || '');
      return t;
    }),
    kas: readArraySheet(ss, 'Kas', SHEET_CONFIG.Kas).map(function (k, idx) {
      k.id = String(k.id || ('k-gs-' + (idx + 1)));
      k.tanggal = toIsoDate(k.tanggal, tz);
      k.tipe = k.tipe === 'Masuk' ? 'Masuk' : 'Keluar';
      k.kategori = String(k.kategori || 'Lainnya');
      k.keterangan = String(k.keterangan || '');
      k.nominal = Number(k.nominal || 0);
      k.refTagihanId = String(k.refTagihanId || '');
      return k;
    }),
    pengguna: readArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna).map(function (u, idx) {
      u.id = String(u.id || ('u-gs-' + (idx + 1)));
      u.nama = String(u.nama || '');
      u.username = String(u.username || '');
      u.password = String(u.password || '');
      u.email = String(u.email || '');
      u.peran = (u.peran === 'Admin' || u.peran === 'Bendahara') ? u.peran : 'Pengajar';
      u.aktif = u.aktif !== false && u.aktif !== 'false' && u.aktif !== 'FALSE' && u.aktif !== '0' && u.aktif !== 0;
      return u;
    }),
    notifikasi: notifikasi
  };
}

function inisialisasiHeaderKosong() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_CONFIG).forEach(function (name) { ensureSheet(ss, name, SHEET_CONFIG[name]); });
  try { ss.toast('Struktur header sheet TPQ Nurul Hikmah siap digunakan.', 'TPQ Nurul Hikmah', 5); } catch (e) {}
}

function isiDataContohKeSpreadsheet() {
  var demo = getDemoDataPayload();
  writeAllToSheets(demo);
  try { SpreadsheetApp.getActiveSpreadsheet().toast('Data contoh berhasil diisi ke Spreadsheet.', 'TPQ Nurul Hikmah', 6); } catch (e) {}
  return demo;
}

function getDemoDataPayload() {
  return {
    profile: { namaLembaga: 'TPQ Nurul Hikmah', nomorStatistik: '411232750123', alamat: 'Jl. Masjid Al-Hidayah No. 14, Kel. Harapan Jaya, Bekasi Utara', telepon: '0812-8890-4455', kepalaTpq: 'Ustadz Ahmad Fauzi, S.Pd.I', nominalSppDefault: 50000, logoDataUrl: '', pinKunciLayar: '123456' },
    santri: [
      { id: 's-1', no: 1, tahunMasuk: '2024', nis: 'NH-2024-001', namaLengkap: 'Muhammad Fatih Al-Ghazali', kelasJilid: 'Al-Quran', nik: '3275011204150001', tempatLahir: 'Bekasi', tanggalLahir: '2015-04-12', jenisKelamin: 'Laki-laki', namaAyah: 'Hendra Kusuma', namaIbu: 'Sri Wahyuni', noWaWali: '081298765432', alamatRumah: 'Jl. Masjid Al-Hidayah No. 10 RT 02/RW 05', desaKelurahan: 'Harapan Jaya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-2', no: 2, tahunMasuk: '2025', nis: 'NH-2025-002', namaLengkap: 'Aisyah Humaira Putri', kelasJilid: 'Iqra 5', nik: '3275015509160002', tempatLahir: 'Jakarta', tanggalLahir: '2016-09-15', jenisKelamin: 'Perempuan', namaAyah: 'Budi Santoso', namaIbu: 'Siti Aminah', noWaWali: '081345678901', alamatRumah: 'Perum Wisma Asri Blok A2 No. 14', desaKelurahan: 'Teluk Pucung', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-3', no: 3, tahunMasuk: '2024', nis: 'NH-2024-003', namaLengkap: 'Zayd Abdurrahman', kelasJilid: 'Tahfidz Juz 30', nik: '3275010802140003', tempatLahir: 'Bekasi', tanggalLahir: '2014-02-08', jenisKelamin: 'Laki-laki', namaAyah: 'Rahmat Hidayat', namaIbu: 'Nurhayati', noWaWali: '085611223344', alamatRumah: 'Jl. Kaliabang Tengah No. 18 RT 04/RW 07', desaKelurahan: 'Kaliabang Tengah', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 60000, status: 'Aktif' },
      { id: 's-4', no: 4, tahunMasuk: '2025', nis: 'NH-2025-004', namaLengkap: 'Khadijah Azzahra', kelasJilid: 'Iqra 3', nik: '3275016107170004', tempatLahir: 'Bogor', tanggalLahir: '2017-07-21', jenisKelamin: 'Perempuan', namaAyah: 'Fajar Nugroho', namaIbu: 'Nurul Latifah', noWaWali: '087822334455', alamatRumah: 'Jl. Perjuangan No. 22 RT 01/RW 04', desaKelurahan: 'Marga Mulya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-5', no: 5, tahunMasuk: '2025', nis: 'NH-2025-005', namaLengkap: 'Umar Faruq Ramadhan', kelasJilid: 'Iqra 4', nik: '3275010311160005', tempatLahir: 'Bekasi', tanggalLahir: '2016-11-03', jenisKelamin: 'Laki-laki', namaAyah: 'Agus Salim', namaIbu: 'Dewi Lestari', noWaWali: '081933445566', alamatRumah: 'Jl. Seroja Harapan Blok D1 No. 5', desaKelurahan: 'Harapan Jaya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-6', no: 6, tahunMasuk: '2024', nis: 'NH-2024-006', namaLengkap: 'Hafshah Salsabila', kelasJilid: 'Al-Quran', nik: '3275014905150006', tempatLahir: 'Depok', tanggalLahir: '2015-05-09', jenisKelamin: 'Perempuan', namaAyah: 'Dedi Kurniawan', namaIbu: 'Dewi Kartika', noWaWali: '081277665544', alamatRumah: 'Jl. Mawar Indah No. 7 RT 03/RW 02', desaKelurahan: 'Perwira', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-7', no: 7, tahunMasuk: '2026', nis: 'NH-2026-007', namaLengkap: 'Bilal Al-Qarni', kelasJilid: 'Iqra 2', nik: '3275011901180007', tempatLahir: 'Bekasi', tanggalLahir: '2018-01-19', jenisKelamin: 'Laki-laki', namaAyah: 'Yusuf Maulana', namaIbu: 'Rina Marlina', noWaWali: '085799887766', alamatRumah: 'Jl. Anggrek Raya No. 3 RT 05/RW 06', desaKelurahan: 'Harapan Baru', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-8', no: 8, tahunMasuk: '2025', nis: 'NH-2025-008', namaLengkap: 'Maryam Shafiyyah', kelasJilid: 'Iqra 6', nik: '3275016808150008', tempatLahir: 'Bandung', tanggalLahir: '2015-08-28', jenisKelamin: 'Perempuan', namaAyah: 'Irfan Hakim', namaIbu: 'Ratna Sari', noWaWali: '082144556677', alamatRumah: 'Perum Duta Harapan Blok F3 No. 11', desaKelurahan: 'Harapan Baru', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Aktif' },
      { id: 's-9', no: 9, tahunMasuk: '2024', nis: 'NH-2024-009', namaLengkap: 'Salman Al-Farisi', kelasJilid: 'Tahfidz Juz 30', nik: '3275012506140009', tempatLahir: 'Bekasi', tanggalLahir: '2014-06-25', jenisKelamin: 'Laki-laki', namaAyah: 'Darmawan', namaIbu: 'Yulianti', noWaWali: '081388776655', alamatRumah: 'Jl. Cempaka Putih No. 19 RT 02/RW 03', desaKelurahan: 'Teluk Pucung', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 60000, status: 'Aktif' },
      { id: 's-10', no: 10, tahunMasuk: '2023', nis: 'NH-2023-010', namaLengkap: 'Nadia Safira', kelasJilid: 'Al-Quran', nik: '3275015210130010', tempatLahir: 'Bekasi', tanggalLahir: '2013-10-12', jenisKelamin: 'Perempuan', namaAyah: 'Hendra Wijaya', namaIbu: 'Laila Fitri', noWaWali: '081266554433', alamatRumah: 'Jl. Masjid Al-Hidayah No. 25 RT 04/RW 05', desaKelurahan: 'Harapan Jaya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi', nominalSpp: 50000, status: 'Lulus' }
    ],
    guru: [
      { id: 'g-1', no: 1, namaLengkap: 'Ustadz Ahmad Fauzi, S.Pd.I', nik: '3275011205850003', tempatLahir: 'Bekasi', tanggalLahir: '1985-05-12', jenisKelamin: 'Laki-laki', namaIbuKandung: 'Hj. Maryam', alamatRumah: 'Jl. Masjid Al-Hidayah No. 14 RT 03/RW 05', desaKelurahan: 'Harapan Jaya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi' },
      { id: 'g-2', no: 2, namaLengkap: 'Ustadzah Fatimah Az-Zahra, S.Ag', nik: '3275015408910007', tempatLahir: 'Bogor', tanggalLahir: '1991-08-14', jenisKelamin: 'Perempuan', namaIbuKandung: 'Ibu Aminah', alamatRumah: 'Perum Wisma Asri Blok C4 No. 8', desaKelurahan: 'Teluk Pucung', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi' },
      { id: 'g-3', no: 3, namaLengkap: 'Ustadz Ridwan Kamil, Al-Hafidz', nik: '3275012103940011', tempatLahir: 'Cirebon', tanggalLahir: '1994-03-21', jenisKelamin: 'Laki-laki', namaIbuKandung: 'Ibu Halimah', alamatRumah: 'Jl. Kaliabang Tengah No. 27 RT 02/RW 08', desaKelurahan: 'Kaliabang Tengah', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi' },
      { id: 'g-4', no: 4, namaLengkap: 'Ustadzah Khadijah Mulyani', nik: '3275016211960002', tempatLahir: 'Bandung', tanggalLahir: '1996-11-22', jenisKelamin: 'Perempuan', namaIbuKandung: 'Ibu Siti Rohmah', alamatRumah: 'Jl. Perjuangan No. 9B RT 01/RW 04', desaKelurahan: 'Marga Mulya', kecamatan: 'Bekasi Utara', kabupaten: 'Kota Bekasi' }
    ],
    tagihan: [
      { id: 't-26-1-1', santriId: 's-1', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-01-08', metodeBayar: 'Transfer Bank', catatan: '' },
      { id: 't-26-1-2', santriId: 's-2', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-01-09', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-1-3', santriId: 's-3', bulan: 1, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 60000, status: 'Lunas', tanggalBayar: '2026-01-10', metodeBayar: 'QRIS', catatan: '' },
      { id: 't-26-1-4', santriId: 's-4', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-01-12', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-1-5', santriId: 's-5', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-1-6', santriId: 's-6', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-01-11', metodeBayar: 'Transfer Bank', catatan: '' },
      { id: 't-26-1-7', santriId: 's-7', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 25000, status: 'Sebagian', tanggalBayar: '2026-01-14', metodeBayar: 'Tunai', catatan: 'Cicilan tahap 1' },
      { id: 't-26-1-8', santriId: 's-8', bulan: 1, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-01-07', metodeBayar: 'QRIS', catatan: '' },
      { id: 't-26-1-9', santriId: 's-9', bulan: 1, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 60000, status: 'Lunas', tanggalBayar: '2026-01-15', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-2-1', santriId: 's-1', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-02-06', metodeBayar: 'Transfer Bank', catatan: '' },
      { id: 't-26-2-2', santriId: 's-2', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-02-09', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-2-3', santriId: 's-3', bulan: 2, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 30000, status: 'Sebagian', tanggalBayar: '2026-02-12', metodeBayar: 'Tunai', catatan: 'Titip sebagian' },
      { id: 't-26-2-4', santriId: 's-4', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-2-5', santriId: 's-5', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-2-6', santriId: 's-6', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-02-10', metodeBayar: 'QRIS', catatan: '' },
      { id: 't-26-2-7', santriId: 's-7', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-2-8', santriId: 's-8', bulan: 2, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-02-08', metodeBayar: 'Transfer Bank', catatan: '' },
      { id: 't-26-2-9', santriId: 's-9', bulan: 2, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 60000, status: 'Lunas', tanggalBayar: '2026-02-14', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-3-1', santriId: 's-1', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-03-05', metodeBayar: 'Transfer Bank', catatan: '' },
      { id: 't-26-3-2', santriId: 's-2', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-3-3', santriId: 's-3', bulan: 3, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-3-4', santriId: 's-4', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-3-5', santriId: 's-5', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-3-6', santriId: 's-6', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-03-09', metodeBayar: 'QRIS', catatan: '' },
      { id: 't-26-3-7', santriId: 's-7', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 0, status: 'Belum Lunas', tanggalBayar: '', metodeBayar: '', catatan: '' },
      { id: 't-26-3-8', santriId: 's-8', bulan: 3, tahun: 2026, nominalTagihan: 50000, nominalTerbayar: 50000, status: 'Lunas', tanggalBayar: '2026-03-07', metodeBayar: 'Tunai', catatan: '' },
      { id: 't-26-3-9', santriId: 's-9', bulan: 3, tahun: 2026, nominalTagihan: 60000, nominalTerbayar: 60000, status: 'Lunas', tanggalBayar: '2026-03-10', metodeBayar: 'Transfer Bank', catatan: '' }
    ],
    kas: [
      { id: 'k-1', tanggal: '2026-01-05', tipe: 'Masuk', kategori: 'Infaq & Donasi', keterangan: 'Infaq awal tahun dari Jamaah Masjid Al-Hidayah', nominal: 750000, refTagihanId: '' },
      { id: 'k-2', tanggal: '2026-01-15', tipe: 'Masuk', kategori: 'SPP Santri', keterangan: 'Rekap pemasukan SPP Januari 2026 (7 santri)', nominal: 395000, refTagihanId: 'rekap-jan-2026' },
      { id: 'k-3', tanggal: '2026-01-25', tipe: 'Keluar', kategori: 'Bisyarah Pengajar', keterangan: 'Bisyarah 3 Ustadz/Ustadzah bulan Januari 2026', nominal: 600000, refTagihanId: '' },
      { id: 'k-4', tanggal: '2026-01-28', tipe: 'Keluar', kategori: 'Operasional & ATK', keterangan: 'Pembelian buku Iqra, papan tulis, dan spidol', nominal: 145000, refTagihanId: '' },
      { id: 'k-5', tanggal: '2026-02-14', tipe: 'Masuk', kategori: 'SPP Santri', keterangan: 'Rekap pemasukan SPP Februari 2026', nominal: 290000, refTagihanId: 'rekap-feb-2026' },
      { id: 'k-6', tanggal: '2026-02-20', tipe: 'Masuk', kategori: 'Infaq & Donasi', keterangan: 'Donasi wakaf Al-Quran & karpet belajar', nominal: 500000, refTagihanId: '' },
      { id: 'k-7', tanggal: '2026-02-25', tipe: 'Keluar', kategori: 'Bisyarah Pengajar', keterangan: 'Bisyarah 3 Ustadz/Ustadzah bulan Februari 2026', nominal: 600000, refTagihanId: '' },
      { id: 'k-8', tanggal: '2026-03-10', tipe: 'Masuk', kategori: 'SPP Santri', keterangan: 'Rekap pemasukan SPP Maret 2026 (berjalan)', nominal: 210000, refTagihanId: 'rekap-mar-2026' },
      { id: 'k-9', tanggal: '2026-03-12', tipe: 'Keluar', kategori: 'Listrik & Kebersihan', keterangan: 'Token listrik ruang kelas & perlengkapan kebersihan', nominal: 120000, refTagihanId: '' }
    ],
    pengguna: [
      { id: 'u-1', nama: 'Ustadz Ahmad Fauzi', username: 'admin', password: 'nurulhikmah123', email: 'admin@tpqnurulhikmah.sch.id', peran: 'Admin', aktif: true },
      { id: 'u-2', nama: 'Ustadzah Fatimah Az-Zahra', username: 'bendahara', password: 'bendahara123', email: 'bendahara@tpqnurulhikmah.sch.id', peran: 'Bendahara', aktif: true },
      { id: 'u-3', nama: 'Ustadz Ridwan Kamil', username: 'pengajar', password: 'pengajar123', email: 'pengajar@tpqnurulhikmah.sch.id', peran: 'Pengajar', aktif: true }
    ],
    notifikasi: { templateWa: 'Assalamualaikum {nama_wali}, semoga sehat selalu. Kami dari {nama_lembaga} menginformasikan bahwa pembayaran SPP ananda {nama_santri} untuk bulan {daftar_bulan} sebesar {total_tunggakan} masih belum diselesaikan. Mohon konfirmasinya apabila sudah melakukan pembayaran. Jazakumullahu khairan.' }
  };
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}`;
