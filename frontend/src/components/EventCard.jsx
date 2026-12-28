import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';

export function formatTanggalEvent(value) {
  if (!value) return 'Belum ditentukan';

  const date = new Date(
    String(value).slice(0, 10) + 'T00:00:00+07:00'
  );

  if (Number.isNaN(date.getTime())) return 'Belum ditentukan';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export default function EventCard({
  event,
  onRegister,
  onView,
  busy = false,
}) {
  const selesai = event.event_selesai === true;
  const dibuka = event.pendaftaran_dibuka === true && !selesai;

  const label = selesai
    ? 'Selesai'
    : dibuka
      ? 'Pendaftaran dibuka'
      : event.tanggal_penutupan_pendaftaran
        ? 'Pendaftaran ditutup'
        : 'Belum dibuka';

  const mulai = event.tanggal_mulai || event.tanggal_selesai;
  const akhir = event.tanggal_selesai;

  const jadwal = mulai
    ? formatTanggalEvent(mulai)
      + (akhir && akhir !== mulai
        ? ' – ' + formatTanggalEvent(akhir)
        : '')
    : 'Jadwal menyusul';

  return (
    <article className="event-card">
      <header>
        <span
          className={'event-card-status' + (dibuka ? ' is-open' : '')}
        >
          {label}
        </span>

        <h3
          className="event-card-title font-display"
          title={event.nama}
        >
          {event.nama}
        </h3>

        <p
          className="event-card-description"
          title={event.deskripsi || undefined}
        >
          {event.deskripsi || ''}
        </p>
      </header>

      <dl className="event-card-meta">
        <div>
          <dt className="sr-only">Lokasi</dt>
          <dd>
            <MapPin size={14} aria-hidden="true" />
            <span
              className="event-card-location"
              title={event.lokasi || undefined}
            >
              {event.lokasi || 'Lokasi menyusul'}
            </span>
          </dd>
        </div>

        <div>
          <dt className="sr-only">Pelaksanaan</dt>
          <dd>
            <Calendar size={14} aria-hidden="true" />
            <span>{jadwal}</span>
          </dd>
        </div>

        {!selesai && event.tanggal_penutupan_pendaftaran && (
          <div>
            <dt className="sr-only">Penutupan pendaftaran</dt>
            <dd>
              <Clock size={14} aria-hidden="true" />
              <span>
                <span className="event-card-muted">Tutup: </span>
                {formatTanggalEvent(
                  event.tanggal_penutupan_pendaftaran
                )}, 23.59 WIB
              </span>
            </dd>
          </div>
        )}
      </dl>

      {(onView || dibuka) && (
        <footer className="event-card-footer">
          {onView ? (
            <button
              type="button"
              onClick={onView}
              className="event-card-action"
            >
              Lihat Pendaftaran
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : onRegister ? (
            <button
              type="button"
              onClick={onRegister}
              disabled={busy}
              className="event-card-action"
            >
              {busy ? 'Memproses...' : 'Daftar Sekarang'}
              {!busy && (
                <ArrowRight size={14} aria-hidden="true" />
              )}
            </button>
          ) : (
            <Link to="/login" className="event-card-action">
              Daftar Sekarang
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </footer>
      )}
    </article>
  );
}