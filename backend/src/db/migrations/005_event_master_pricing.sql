-- =========================================================
-- HARGA MASTER PER EVENT
-- Master kategori_jurus dan kelas_tanding tetap global.
-- Harga dapat berbeda untuk masing-masing event.
-- =========================================================


CREATE TABLE event_harga_jurus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    event_id UUID NOT NULL,
    kategori_jurus_id INTEGER NOT NULL,

    biaya NUMERIC(12,2) NOT NULL
        CHECK (biaya >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT event_harga_jurus_event_fkey
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE CASCADE,

    CONSTRAINT event_harga_jurus_kategori_fkey
        FOREIGN KEY (kategori_jurus_id)
        REFERENCES kategori_jurus(id)
        ON DELETE CASCADE,

    CONSTRAINT event_harga_jurus_unique
        UNIQUE (event_id, kategori_jurus_id)
);


CREATE TABLE event_harga_tanding (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    event_id UUID NOT NULL,
    kelas_tanding_id INTEGER NOT NULL,

    biaya NUMERIC(12,2) NOT NULL
        CHECK (biaya >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT event_harga_tanding_event_fkey
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE CASCADE,

    CONSTRAINT event_harga_tanding_kelas_fkey
        FOREIGN KEY (kelas_tanding_id)
        REFERENCES kelas_tanding(id)
        ON DELETE CASCADE,

    CONSTRAINT event_harga_tanding_unique
        UNIQUE (event_id, kelas_tanding_id)
);


CREATE INDEX idx_event_harga_jurus_event_id
ON event_harga_jurus(event_id);


CREATE INDEX idx_event_harga_tanding_event_id
ON event_harga_tanding(event_id);


CREATE TRIGGER trg_event_harga_jurus_updated_at
BEFORE UPDATE ON event_harga_jurus
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


CREATE TRIGGER trg_event_harga_tanding_updated_at
BEFORE UPDATE ON event_harga_tanding
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();