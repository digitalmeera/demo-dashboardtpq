/**
 * Google Apps Script Backend untuk Sistem Manajemen & Keuangan TPQ Nurul Hikmah
 * Cara pakai: Tempel seluruh kode ini ke Code.gs di Google Apps Script yang terhubung ke Google Sheets.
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
  id: true,
  key: true,
  value: true,
  tahunMasuk: true,
  nis: true,
  nik: true,
  tanggalLahir: true,
  noWaWali: true,
  tanggalBayar: true,
  tanggal: true,
  username: true,
  password: true
};

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'Koneksi Google Apps Script TPQ Nurul Hikmah aktif',
        timestamp: new Date().toISOString()
      });
    }
    if (action === 'loadAll') {
      var data = readAllFromSheets();
      return jsonResponse({ ok: true, data: data, timestamp: new Date().toISOString() });
    }
    return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    var action = payload.action || 'syncAll';

    if (action === 'syncAll' && payload.data) {
      writeAllToSheets(payload.data);
      return jsonResponse({
        ok: true,
        message: 'Seluruh data TPQ Nurul Hikmah berhasil disinkronkan ke Google Sheets',
        timestamp: new Date().toISOString()
      });
    }

    return jsonResponse({ ok: false, error: 'Payload tidak valid untuk action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function writeArraySheet(ss, name, headers, items) {
  var sheet = ensureSheet(ss, name, headers);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);

  if (!items || items.length === 0) return;

  // Format kolom teks (NIK, No WA, tanggal, password, NIS) sebagai Plain Text '@'
  // agar angka 0 di depan dan NIK 16 digit tidak terpotong oleh Google Sheets.
  headers.forEach(function (h, colIdx) {
    if (TEXT_COLUMNS[h]) {
      sheet.getRange(2, colIdx + 1, items.length, 1).setNumberFormat('@');
    }
  });

  var rows = items.map(function (item) {
    return headers.map(function (h) {
      var val = item[h];
      if (val === undefined || val === null) return '';
      if (TEXT_COLUMNS[h]) return String(val);
      return val;
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function readArraySheet(ss, name, headers) {
  var sheet = ensureSheet(ss, name, headers);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var actualHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  var values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (h) {
      obj[h] = '';
    });
    actualHeaders.forEach(function (h, idx) {
      if (h) obj[h] = row[idx];
    });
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
  if (/^8\d{7,}$/.test(s)) {
    return '0' + s;
  }
  return s;
}

function writeAllToSheets(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var profilRows = [];
  if (data.profile) {
    Object.keys(data.profile).forEach(function (k) {
      profilRows.push({ key: 'profile.' + k, value: String(data.profile[k] || '') });
    });
  }
  if (data.notifikasi) {
    Object.keys(data.notifikasi).forEach(function (k) {
      profilRows.push({ key: 'notifikasi.' + k, value: String(data.notifikasi[k] || '') });
    });
  }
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
  var profilList = readArraySheet(ss, 'Profil', SHEET_CONFIG.Profil);
  var profile = {};
  var notifikasi = {};

  profilList.forEach(function (row) {
    var key = String(row.key || '');
    if (key.indexOf('profile.') === 0) {
      var pk = key.replace('profile.', '');
      profile[pk] = pk === 'nominalSppDefault' ? Number(row.value || 50000) : String(row.value || '');
    } else if (key.indexOf('notifikasi.') === 0) {
      var nk = key.replace('notifikasi.', '');
      notifikasi[nk] = String(row.value || '');
    }
  });

  var santri = readArraySheet(ss, 'Santri', SHEET_CONFIG.Santri).map(function (s, idx) {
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
  });

  var guru = readArraySheet(ss, 'Guru', SHEET_CONFIG.Guru).map(function (g, idx) {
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
  });

  var tagihan = readArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan).map(function (t, idx) {
    t.id = String(t.id || ('t-gs-' + (idx + 1)));
    t.santriId = String(t.santriId || '');
    t.bulan = Number(t.bulan || 1);
    t.tahun = Number(t.tahun || 2026);
    t.nominalTagihan = Number(t.nominalTagihan || 0);
    t.nominalTerbayar = Number(t.nominalTerbayar || 0);
    t.tanggalBayar = toIsoDate(t.tanggalBayar, tz);
    return t;
  });

  var kas = readArraySheet(ss, 'Kas', SHEET_CONFIG.Kas).map(function (k, idx) {
    k.id = String(k.id || ('k-gs-' + (idx + 1)));
    k.tanggal = toIsoDate(k.tanggal, tz);
    k.nominal = Number(k.nominal || 0);
    return k;
  });

  var pengguna = readArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna).map(function (u, idx) {
    u.id = String(u.id || ('u-gs-' + (idx + 1)));
    u.nama = String(u.nama || '');
    u.username = String(u.username || '');
    u.password = String(u.password || '');
    u.email = String(u.email || '');
    u.aktif = u.aktif === true || u.aktif === 'true' || u.aktif === 'TRUE';
    return u;
  });

  return {
    profile: profile,
    santri: santri,
    guru: guru,
    tagihan: tagihan,
    kas: kas,
    pengguna: pengguna,
    notifikasi: notifikasi
  };
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
