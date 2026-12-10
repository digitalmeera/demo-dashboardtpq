import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUser,
  buildWhatsAppUrl,
  calculateBillStatus,
  computeDashboardMetrics,
  computeLedgerWithBalance,
  computeMonthlySummary,
  computeStudentArrears,
  exportToCsv,
  formatReminderMessage,
  formatRupiah,
  getSantriWaliName,
  getVisiblePenggunaForUser,
  isValidLogoInput,
  normalizeLogoUrl,
  normalizeWhatsAppNumber,
  parseCsvSantri,
  renumberGuru,
  renumberSantri,
  verifyLockScreenPin,
} from './tpqLogic';
import {
  createSeedStateWithSettings,
  getInitialStateForMode,
  INITIAL_SEED_DATA,
} from '../data/seedData';
import {
  buildSyncSheetsPayload,
  syncSelectedSheetsToGoogleSheets,
} from './gasService';

test('formatRupiah formats positive and negative IDR amounts cleanly', () => {
  assert.equal(formatRupiah(50000), 'Rp 50.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(-15000), '-Rp 15.000');
});

test('normalizeWhatsAppNumber normalizes Indonesian numbers to 62 prefix', () => {
  assert.equal(normalizeWhatsAppNumber('0812-9876-5432'), '6281298765432');
  assert.equal(normalizeWhatsAppNumber('+62 813 4567 8901'), '6281345678901');
  assert.equal(normalizeWhatsAppNumber('85611223344'), '6285611223344');
});

test('buildWhatsAppUrl and formatReminderMessage compose valid wa.me link', () => {
  const msg = formatReminderMessage(
    'Halo {nama_wali}, tunggakan {nama_santri} ({daftar_bulan}) sebesar {total_tunggakan} di {nama_lembaga}.',
    {
      namaSantri: 'Umar Faruq',
      namaWali: 'Bpk. Agus',
      daftarBulan: 'Jan 2026, Feb 2026',
      totalTunggakan: 100000,
      namaLembaga: 'TPQ Nurul Hikmah',
    }
  );
  assert.ok(msg.includes('Umar Faruq'));
  assert.ok(msg.includes('Rp 100.000'));
  assert.ok(msg.includes('TPQ Nurul Hikmah'));

  const url = buildWhatsAppUrl('081933445566', msg);
  assert.ok(url.startsWith('https://wa.me/6281933445566?text='));
});

test('calculateBillStatus determines Lunas, Sebagian, and Belum Lunas accurately', () => {
  assert.equal(calculateBillStatus(50000, 50000), 'Lunas');
  assert.equal(calculateBillStatus(50000, 60000), 'Lunas');
  assert.equal(calculateBillStatus(50000, 25000), 'Sebagian');
  assert.equal(calculateBillStatus(50000, 0), 'Belum Lunas');
});

test('computeDashboardMetrics calculates 2026 summary accurately', () => {
  const metrics2026 = computeDashboardMetrics(INITIAL_SEED_DATA, 2026, 'all');
  assert.equal(metrics2026.jumlahSantriAktif, 9);
  assert.ok(metrics2026.totalPemasukanSpp > 0);
  assert.ok(metrics2026.totalTunggakan > 0);
  assert.ok(metrics2026.jumlahPenunggak > 0);

  const metrics2025 = computeDashboardMetrics(INITIAL_SEED_DATA, 2025, 'all');
  assert.equal(metrics2025.totalPemasukanSpp, 150000);
  assert.equal(metrics2025.totalTunggakan, 0);
});

test('computeMonthlySummary returns 12 months for the requested year', () => {
  const summary = computeMonthlySummary(INITIAL_SEED_DATA, 2026);
  assert.equal(summary.length, 12);
  assert.equal(summary[0].label, 'Jan');
  assert.equal(summary[0].pemasukanSpp, 395000);
});

test('computeStudentArrears groups unpaid and partial bills by santri sorted descending', () => {
  const arrears = computeStudentArrears(
    INITIAL_SEED_DATA.santri,
    INITIAL_SEED_DATA.tagihan,
    2026
  );
  assert.ok(arrears.length >= 4);
  for (let i = 1; i < arrears.length; i++) {
    assert.ok(arrears[i - 1].totalTunggakan >= arrears[i].totalTunggakan);
  }
});

test('computeLedgerWithBalance computes running chronological balance', () => {
  const ledger = computeLedgerWithBalance(INITIAL_SEED_DATA.kas, 2026, 'all');
  assert.ok(ledger.length > 0);
  // Newest is first; oldest is last
  const oldest = ledger[ledger.length - 1];
  assert.equal(oldest.saldoBerjalan, oldest.nominal);
});

test('exportToCsv and parseCsvSantri round-trip 18-column santri records', () => {
  const csv = exportToCsv(
    [
      'No',
      'Tahun Masuk',
      'NIS',
      'Nama Lengkap',
      'Kelas/Jilid',
      'NIK',
      'Tempat Lahir',
      'Tanggal Lahir',
      'Jenis Kelamin',
      'Nama Ayah',
      'Nama Ibu',
      'No. WA Wali',
      'Alamat Rumah',
      'Desa/Kelurahan',
      'Kecamatan',
      'Kabupaten',
      'SPP/Bulanan',
      'Status',
    ],
    [
      [
        1,
        '2026',
        'NH-999',
        'Ahmad Zaki',
        'Iqra 4',
        '3275011122330001',
        'Bekasi',
        '2017-03-10',
        'Laki-laki',
        'Budi',
        'Aminah',
        '08123456789',
        'Jl. Mawar No. 1',
        'Harapan Jaya',
        'Bekasi Utara',
        'Kota Bekasi',
        50000,
        'Aktif',
      ],
    ]
  );
  const parsed = parseCsvSantri(csv, 50000);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].tahunMasuk, '2026');
  assert.equal(parsed[0].nis, 'NH-999');
  assert.equal(parsed[0].namaLengkap, 'Ahmad Zaki');
  assert.equal(parsed[0].namaAyah, 'Budi');
  assert.equal(parsed[0].namaIbu, 'Aminah');
  assert.equal(parsed[0].noWaWali, '08123456789');
  assert.equal(parsed[0].nominalSpp, 50000);
});

test('getSantriWaliName formats parent name and renumberSantri maintains sequence', () => {
  assert.equal(getSantriWaliName({ namaAyah: 'Agus Salim', namaIbu: 'Dewi' }), 'Bpk. Agus Salim');
  assert.equal(getSantriWaliName({ namaAyah: '', namaIbu: 'Siti Aminah' }), 'Ibu Siti Aminah');
  assert.equal(getSantriWaliName({ namaAyah: '', namaIbu: '' }), 'Bapak/Ibu Wali');

  const renumbered = renumberSantri([
    { id: 's-1', no: 1 },
    { id: 's-3', no: 3 },
  ]);
  assert.deepEqual(
    renumbered.map((s) => s.no),
    [1, 2]
  );
});

test('authenticateUser matches active user by username (case-insensitive) and password', () => {
  const admin = authenticateUser(INITIAL_SEED_DATA.pengguna, 'ADMIN', 'nurulhikmah123');
  assert.ok(admin);
  assert.equal(admin?.id, 'u-1');

  assert.equal(authenticateUser(INITIAL_SEED_DATA.pengguna, 'admin', 'salah'), null);
  assert.equal(authenticateUser(INITIAL_SEED_DATA.pengguna, 'tidakada', 'nurulhikmah123'), null);
});

test('renumberGuru keeps sequential numbering after deletion', () => {
  const list = [
    { id: 'g-1', no: 1, namaLengkap: 'A' },
    { id: 'g-3', no: 3, namaLengkap: 'C' },
    { id: 'g-4', no: 4, namaLengkap: 'D' },
  ];
  const renumbered = renumberGuru(list);
  assert.deepEqual(
    renumbered.map((g) => g.no),
    [1, 2, 3]
  );
});

test('getInitialStateForMode includes dummy data when IS_PREVIEW=true and removes all dummy records when IS_PREVIEW=false', () => {
  const previewState = getInitialStateForMode(true);
  assert.ok(previewState.santri.length > 0);
  assert.ok(previewState.guru.length >= 4);
  assert.ok(previewState.tagihan.length > 0);
  assert.ok(previewState.kas.length > 0);

  const prodState = getInitialStateForMode(false, 'https://script.google.com/macros/s/demo/exec');
  assert.equal(prodState.santri.length, 0);
  assert.equal(prodState.guru.length, 0);
  assert.equal(prodState.tagihan.length, 0);
  assert.equal(prodState.kas.length, 0);
  assert.equal(prodState.notifikasi.gasWebAppUrl, 'https://script.google.com/macros/s/demo/exec');
  assert.equal(prodState.profile.pinKunciLayar, '');
  assert.equal(prodState.pengguna.length, 1);
  assert.equal(prodState.pengguna[0].username, 'admin');
});

test('createSeedStateWithSettings fills dummy records while preserving GAS URL and custom template', () => {
  const prodState = getInitialStateForMode(false, 'https://script.google.com/macros/s/custom/exec');
  const seeded = createSeedStateWithSettings({
    ...prodState,
    notifikasi: {
      ...prodState.notifikasi,
      templateWa: 'Halo {nama_santri}',
    },
  });
  assert.equal(seeded.santri.length, INITIAL_SEED_DATA.santri.length);
  assert.equal(seeded.guru.length, INITIAL_SEED_DATA.guru.length);
  assert.equal(seeded.tagihan.length, INITIAL_SEED_DATA.tagihan.length);
  assert.equal(seeded.kas.length, INITIAL_SEED_DATA.kas.length);
  assert.equal(seeded.notifikasi.gasWebAppUrl, 'https://script.google.com/macros/s/custom/exec');
  assert.equal(seeded.notifikasi.templateWa, 'Halo {nama_santri}');
});

test('normalizeLogoUrl converts Google Drive share links and validates logo inputs', () => {
  assert.equal(
    normalizeLogoUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQr/view?usp=sharing'),
    'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQr&sz=w400'
  );
  assert.equal(
    normalizeLogoUrl('https://drive.google.com/open?id=XYZ987654321'),
    'https://drive.google.com/thumbnail?id=XYZ987654321&sz=w400'
  );
  assert.equal(
    normalizeLogoUrl('  https://example.com/logo.png  '),
    'https://example.com/logo.png'
  );
  assert.equal(isValidLogoInput('https://example.com/logo.png'), true);
  assert.equal(isValidLogoInput('data:image/png;base64,abc'), true);
  assert.equal(isValidLogoInput(''), true);
  assert.equal(isValidLogoInput('ftp://invalid-scheme/logo.png'), false);
});

test('verifyLockScreenPin uses 123456 fallback only in preview mode and validates against spreadsheet PIN or user password in production', () => {
  // Preview mode fallback when profilePin is empty
  assert.equal(
    verifyLockScreenPin({ pinInput: '123456', isPreview: true, profilePin: '' }),
    true
  );
  // Production mode rejects demo 123456 when spreadsheet PIN is empty
  assert.equal(
    verifyLockScreenPin({
      pinInput: '123456',
      isPreview: false,
      profilePin: '',
      activeUserPassword: 'password-asli-sheets',
    }),
    false
  );
  // Production mode falls back to active user password from Google Sheets when PIN is empty
  assert.equal(
    verifyLockScreenPin({
      pinInput: 'password-asli-sheets',
      isPreview: false,
      profilePin: '',
      activeUserPassword: 'password-asli-sheets',
    }),
    true
  );
  // Production mode uses spreadsheet profile.pinKunciLayar when configured
  assert.equal(
    verifyLockScreenPin({
      pinInput: '789012',
      isPreview: false,
      profilePin: '789012',
      activeUserPassword: 'password-asli-sheets',
    }),
    true
  );
  assert.equal(
    verifyLockScreenPin({
      pinInput: 'password-asli-sheets',
      isPreview: false,
      profilePin: '789012',
      activeUserPassword: 'password-asli-sheets',
    }),
    false
  );
});

test('buildSyncSheetsPayload extracts only requested sheet collections', () => {
  const payload = buildSyncSheetsPayload(INITIAL_SEED_DATA, ['santri', 'tagihan']);
  assert.ok(Array.isArray(payload.santri));
  assert.ok(Array.isArray(payload.tagihan));
  assert.equal(payload.guru, undefined);
  assert.equal(payload.kas, undefined);
  assert.equal(payload.pengguna, undefined);
});

test('syncSelectedSheetsToGoogleSheets sends syncSheets and falls back to syncAll for older Code.gs deployments', async () => {
  const originalFetch = globalThis.fetch;
  const calls: { action: string; body: Record<string, unknown> }[] = [];

  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    const parsed = JSON.parse(String(init?.body || '{}')) as {
      action: string;
      [k: string]: unknown;
    };
    calls.push({ action: parsed.action, body: parsed });

    if (parsed.action === 'syncSheets') {
      return {
        json: async () => ({
          ok: false,
          error: 'Payload tidak valid untuk action: syncSheets',
        }),
      } as Response;
    }
    return {
      json: async () => ({
        ok: true,
        message: 'Fallback syncAll berhasil',
        timestamp: '2026-12-10T13:35:00.000Z',
      }),
    } as Response;
  }) as typeof fetch;

  try {
    const url = 'https://script.google.com/macros/s/test-fallback/exec';
    const first = await syncSelectedSheetsToGoogleSheets(url, INITIAL_SEED_DATA, ['guru']);
    assert.equal(first.ok, true);
    assert.deepEqual(
      calls.map((c) => c.action),
      ['syncSheets', 'syncAll']
    );

    // Second call to same legacy URL goes straight to syncAll
    const second = await syncSelectedSheetsToGoogleSheets(url, INITIAL_SEED_DATA, ['kas']);
    assert.equal(second.ok, true);
    assert.deepEqual(
      calls.map((c) => c.action),
      ['syncSheets', 'syncAll', 'syncAll']
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('getVisiblePenggunaForUser shows all accounts only to Admin and restricts Bendahara/Pengajar to their own active account', () => {
  const users = INITIAL_SEED_DATA.pengguna;

  const adminVisible = getVisiblePenggunaForUser(users, 'u-1');
  assert.equal(adminVisible.length, users.length);

  const bendaharaVisible = getVisiblePenggunaForUser(users, 'u-2');
  assert.deepEqual(
    bendaharaVisible.map((u) => u.id),
    ['u-2']
  );

  const pengajarVisible = getVisiblePenggunaForUser(users, 'u-3');
  assert.deepEqual(
    pengajarVisible.map((u) => u.id),
    ['u-3']
  );

  const unknownVisible = getVisiblePenggunaForUser(users, 'u-tidak-ada');
  assert.deepEqual(unknownVisible, []);
});


