-- Trigger generik: set updated_at = now() setiap kali row di-UPDATE
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_kontingen_updated_at
  BEFORE UPDATE ON kontingen
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_atlet_updated_at
  BEFORE UPDATE ON atlet
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_pembayaran_updated_at
  BEFORE UPDATE ON pembayaran
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();