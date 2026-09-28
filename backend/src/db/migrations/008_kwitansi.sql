-- Tambah relasi atlet -> pembayaran (dipakai alur pembayaran)
ALTER TABLE atlet ADD COLUMN IF NOT EXISTS pembayaran_id UUID;
CREATE INDEX IF NOT EXISTS idx_atlet_pembayaran_id ON atlet(pembayaran_id);

-- Tambah nomor kwitansi
ALTER TABLE pembayaran ADD COLUMN IF NOT EXISTS nomor_kwitansi TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_pembayaran_nomor_kwitansi ON pembayaran(nomor_kwitansi);