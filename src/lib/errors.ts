export const METREX_ERRORS = {
  OFFLINE: "Kamu sedang offline. Data disimpan di perangkat.",
  SYNC_FAILED: "Sinkronisasi gagal. Akan dicoba kembali.",
  EMPTY_AMOUNT: "Nominal wajib diisi.",
  INSUFFICIENT_BALANCE: "Saldo akun tidak mencukupi.",
  DUPLICATE_TX: "Transaksi ini sudah pernah dikirim.",
  GAS_ERROR: "Server sedang bermasalah. Data tetap di antrean.",
  AUTH_ERROR: "Tidak dapat memverifikasi akses aplikasi.",
} as const;

export type MetrexErrorCode = keyof typeof METREX_ERRORS;
