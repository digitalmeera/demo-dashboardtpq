/**
 * Konfigurasi Mode Aplikasi TPQ Nurul Hikmah
 *
 * Ubah IS_PREVIEW menjadi `false` sebelum upload ke Vercel / produksi
 * agar data contoh (dummy) tidak ditampilkan dan aplikasi hanya menampilkan
 * data dari Google Sheets Anda.
 */
export const IS_PREVIEW = true;

/**
 * Opsional: Tempel URL Web App Google Apps Script (/exec) di sini jika ingin
 * otomatis terhubung ke Spreadsheet saat aplikasi dibuka di Vercel.
 */
export const DEFAULT_GAS_WEB_APP_URL = '';
