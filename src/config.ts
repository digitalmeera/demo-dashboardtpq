/**
 * Konfigurasi Mode Aplikasi TPQ Nurul Hikmah
 *
 * Ubah IS_PREVIEW menjadi `false` sebelum upload ke Vercel / produksi
 * agar data contoh (dummy) tidak ditampilkan dan aplikasi hanya menampilkan
 * data dari Google Sheets Anda.
 */
export const IS_PREVIEW = false;

/**
 * Opsional: Tempel URL Web App Google Apps Script (/exec) di sini jika ingin
 * otomatis terhubung ke Spreadsheet saat aplikasi dibuka di Vercel.
 */
export const DEFAULT_GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwRRidmVxa7J9csD7rFJ0mC3Dxrg8PhwAq_0u1z6hay5yJ2cM2Hph6HPE33icsX11hG/exec';
