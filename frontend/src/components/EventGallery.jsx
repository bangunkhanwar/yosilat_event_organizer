import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, Trophy } from 'lucide-react';
import EventCard from './EventCard';

export default function EventGallery({
  title,
  eyebrow = 'Kompetisi',
  events = [],
  loading = false,
  error = '',
  emptyMessage = 'Belum ada event.',
  onRegister,
  getViewAction,
  busy = false,
}) {
  const headingId = useId();
  const trackRef = useRef(null);
  const [search, setSearch] = useState('');

  const filteredEvents = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('id-ID');

    return events.filter((event) =>
      String(event.nama || '')
        .toLocaleLowerCase('id-ID')
        .includes(keyword)
    );
  }, [events, search]);

  useEffect(() => {
    trackRef.current?.scrollTo({
      left: 0,
      behavior: 'auto',
    });
  }, [search, filteredEvents.length, loading, error]);

  return (
    <section
      className="event-gallery"
      aria-labelledby={headingId}
      aria-busy={loading}
    >
      <header className="event-gallery-header">
        <p className="event-gallery-eyebrow font-mono">
          {eyebrow}
        </p>

        <h2
          id={headingId}
          className="event-gallery-title font-display"
        >
          {title}
        </h2>

        {events.length > 0 && (
          <label className="event-gallery-search">
            <Search size={16} aria-hidden="true" />

            <input
              type="search"
              value={search}
              disabled={loading || Boolean(error)}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama event..."
              aria-label={'Cari nama event di ' + title}
            />

            <span className="event-gallery-count" aria-hidden="true">
              {loading || error
                ? '...'
                : filteredEvents.length + ' event'}
            </span>
          </label>
        )}

        <p className="sr-only" role="status" aria-atomic="true">
          {!loading && !error
            ? filteredEvents.length + ' event ditemukan'
            : ''}
        </p>
      </header>

      {loading ? (
        <div className="event-gallery-placeholder" role="status">
          Memuat event...
        </div>
      ) : error ? (
        <p
          className="event-gallery-placeholder text-yosilat-merah"
          role="alert"
        >
          {error}
        </p>
      ) : filteredEvents.length === 0 ? (
        <div className="event-gallery-placeholder">
          <span className="event-gallery-empty-icon" aria-hidden="true">
            <Trophy size={20} />
          </span>

          <p>
            {search.trim()
              ? 'Tidak ada event bernama "' + search.trim() + '".'
              : emptyMessage}
          </p>
        </div>
      ) : (
        <ul
          ref={trackRef}
          className="event-gallery-track"
          data-single={filteredEvents.length === 1 ? 'true' : 'false'}
          tabIndex={0}
          aria-label={
            'Daftar ' + title + ', geser untuk melihat event lainnya'
          }
        >
          {filteredEvents.map((event) => (
            <li key={event.id} className="event-gallery-item">
              <EventCard
                event={event}
                onRegister={
                  onRegister ? () => onRegister(event) : undefined
                }
                onView={getViewAction?.(event)}
                busy={busy}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}