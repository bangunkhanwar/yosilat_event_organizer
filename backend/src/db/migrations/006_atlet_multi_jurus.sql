-- =========================================================
-- MULTI JURUS PER ATLET
-- Kolom atlet.kategori_jurus_id tetap dipertahankan
-- untuk kompatibilitas dengan data dan fungsi lama.
-- =========================================================

CREATE TABLE atlet_jurus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    atlet_id UUID NOT NULL,
    kategori_jurus_id INTEGER NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT atlet_jurus_atlet_fkey
        FOREIGN KEY (atlet_id)
        REFERENCES atlet(id)
        ON DELETE CASCADE,

    CONSTRAINT atlet_jurus_kategori_fkey
        FOREIGN KEY (kategori_jurus_id)
        REFERENCES kategori_jurus(id),

    CONSTRAINT atlet_jurus_unique
        UNIQUE (atlet_id, kategori_jurus_id)
);


CREATE INDEX idx_atlet_jurus_atlet_id
ON atlet_jurus(atlet_id);


CREATE INDEX idx_atlet_jurus_kategori_jurus_id
ON atlet_jurus(kategori_jurus_id);


-- =========================================================
-- BACKFILL DATA LAMA
-- Setiap atlet JURUS yang sudah ada dimasukkan ke relasi baru.
-- =========================================================

INSERT INTO atlet_jurus (
    atlet_id,
    kategori_jurus_id
)
SELECT
    id,
    kategori_jurus_id
FROM atlet
WHERE jenis_tanding_jurus = 'JURUS'
  AND kategori_jurus_id IS NOT NULL
ON CONFLICT (atlet_id, kategori_jurus_id)
DO NOTHING;