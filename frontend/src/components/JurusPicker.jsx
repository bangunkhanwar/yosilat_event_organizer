import { useId, useState } from 'react';
import { Check, Search } from 'lucide-react';

export default function JurusPicker({ options, value = [], onChange }) {
  const id = useId();
  const [search, setSearch] = useState('');

  const selected = new Set(value.map(String));
  const count = options.filter((item) => selected.has(String(item.id))).length;
  const allSelected = options.length > 0 && count === options.length;
  const filtered = options.filter((item) =>
    item.nama.toLowerCase().includes(search.trim().toLowerCase())
  );

  const toggle = (itemId) => {
    onChange(
      selected.has(String(itemId))
        ? value.filter((item) => String(item) !== String(itemId))
        : [...value, itemId]
    );
  };

  return (
    <section
      aria-labelledby={id}
      className="field sm:col-span-2 min-w-0 rounded-2xl border border-yosilat-garis bg-yosilat-black/20 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 id={id} className="text-sm font-bold text-white">
            Kategori Jurus
          </h3>
          <p className="mt-1 text-xs text-white/45" aria-live="polite">
            {count} dari {options.length} kategori dipilih
          </p>
        </div>

        <button
          type="button"
          disabled={!options.length}
          onClick={() =>
            onChange(allSelected ? [] : options.map((item) => item.id))
          }
          className="min-h-[44px] rounded-lg border border-yosilat-gold/25 px-3 text-xs font-bold text-yosilat-gold transition-colors hover:bg-yosilat-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yosilat-gold disabled:opacity-40"
        >
          {allSelected ? 'Batalkan semua' : 'Pilih semua'}
        </button>
      </div>

      <div className="relative mb-3">
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35"
        />
        <input
          type="search"
          aria-label="Cari kategori jurus"
          placeholder="Cari kategori jurus..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
          className="!pl-10 !text-base sm:!text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {filtered.map((item) => {
          const checked = selected.has(String(item.id));

          return (
            <label
              key={item.id}
              className={`!mb-0 relative flex min-h-[60px] items-center gap-3 rounded-xl border p-3 cursor-pointer select-none transition-colors focus-within:ring-2 focus-within:ring-yosilat-gold/60 ${
                checked
                  ? 'border-yosilat-gold/60 bg-yosilat-gold/10'
                  : 'border-yosilat-garis bg-yosilat-surface hover:border-yosilat-gold/40'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(item.id)}
                className="sr-only"
              />

              <span
                aria-hidden="true"
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${
                  checked
                    ? 'border-yosilat-gold bg-yosilat-gold text-yosilat-black'
                    : 'border-white/25 bg-yosilat-black/40'
                }`}
              >
                {checked && <Check size={14} strokeWidth={3} />}
              </span>

              <span className="min-w-0 text-[13px] font-medium leading-relaxed text-white/90 break-words">
                {item.nama}
              </span>
            </label>
          );
        })}

        {!filtered.length && (
          <p className="sm:col-span-2 py-6 text-center text-sm text-white/40">
            {options.length
              ? 'Kategori tidak ditemukan.'
              : 'Belum ada kategori jurus.'}
          </p>
        )}
      </div>
    </section>
  );
}