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

  if (!items || items.length === 0) return;
  var rows = items.map(function (item) {
    return headers.map(function (h) {
      return item[h] !== undefined && item[h] !== null ? item[h] : '';
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function readArraySheet(ss, name, headers) {
  var sheet = ensureSheet(ss, name, headers);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (h, idx) {
      obj[h] = row[idx];
    });
    return obj;
  });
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
    s.no = Number(s.no || idx + 1);
    s.tahunMasuk = String(s.tahunMasuk || '');
    s.nik = String(s.nik || '');
    s.tanggalLahir = String(s.tanggalLahir || '');
    s.noWaWali = String(s.noWaWali || '');
    s.nominalSpp = Number(s.nominalSpp || 0);
    return s;
  });

  var guru = readArraySheet(ss, 'Guru', SHEET_CONFIG.Guru).map(function (g, idx) {
    g.no = Number(g.no || idx + 1);
    g.nik = String(g.nik || '');
    g.tanggalLahir = String(g.tanggalLahir || '');
    return g;
  });

  var tagihan = readArraySheet(ss, 'Tagihan', SHEET_CONFIG.Tagihan).map(function (t) {
    t.bulan = Number(t.bulan || 1);
    t.tahun = Number(t.tahun || 2026);
    t.nominalTagihan = Number(t.nominalTagihan || 0);
    t.nominalTerbayar = Number(t.nominalTerbayar || 0);
    return t;
  });

  var kas = readArraySheet(ss, 'Kas', SHEET_CONFIG.Kas).map(function (k) {
    k.nominal = Number(k.nominal || 0);
    return k;
  });

  var pengguna = readArraySheet(ss, 'Pengguna', SHEET_CONFIG.Pengguna).map(function (u) {
    u.username = String(u.username || '');
    u.password = String(u.password || '');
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
