-- =========================================================
-- REKENING PEMBAYARAN (dikelola admin, dinamis)
-- =========================================================

CREATE TABLE rekening (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank TEXT NOT NULL,
    nomor_rekening TEXT NOT NULL,
    atas_nama TEXT NOT NULL,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_rekening_nomor ON rekening(nomor_rekening);

CREATE TRIGGER trg_rekening_updated_at
  BEFORE UPDATE ON rekening
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();