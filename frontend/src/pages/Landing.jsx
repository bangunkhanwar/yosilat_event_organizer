import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Calendar, MapPin, Trophy } from 'lucide-react';
import api from '../api/client';

export default function Landing() {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.get('/events')
      .then((res) => setEvents(res.data.events || []))
      .catch(() => setEvents([]));
  }, []);

  return (
    <div className="relative min-h-screen bg-yosilat-black text-white overflow-hidden flex flex-col">
      {/* backdrop */}
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[
          { top: '18%', left: '-10%', width: '55%', rotate: '-18deg', delay: '0s' },
          { top: '42%', left: '-15%', width: '70%', rotate: '-10deg', delay: '.7s' },
          { top: '66%', left: '-10%', width: '48%', rotate: '-22deg', delay: '1.4s' },
          { top: '82%', left: '-20%', width: '60%', rotate: '-6deg', delay: '2.1s' },
        ].map((g, i) => (
          <span
            key={i}
            className="absolute h-[2px] bg-gradient-to-r from-transparent via-yosilat-gold to-transparent animate-sabetan motion-reduce:animate-none motion-reduce:opacity-20"
            style={{ top: g.top, left: g.left, width: g.width, transform: `rotate(${g.rotate})`, animationDelay: g.delay }}
          />
        ))}
      </div>

      {/* navbar */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-12 py-6">
        <div className="flex items-center gap-3">
          <img
            src="/singa.png"
            alt="Logo Singa"
            className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(235,199,61,0.5)]"
          />
          <img
            src="/yosilat.png"
            alt="YOSILAT"
            className="h-7 sm:h-8 w-auto object-contain"
          />
          <span className="hidden sm:block font-mono text-[9px] text-white/40 tracking-[2px] leading-tight mt-1">
            YOSILAT EVENT ORGANIZER
          </span>
        </div>
        <Link
          to="/admin/login"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-white/60 hover:text-yosilat-gold transition-colors"
        >
          <ShieldCheck size={14} /> Admin Panel
        </Link>
      </header>

      {/* hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 text-center py-16">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[1.5px] uppercase text-yosilat-gold bg-yosilat-gold/10 border border-yosilat-gold/25 px-4 py-1.5 rounded-full mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-yosilat-gold animate-kedip" />
          Pendaftaran Dibuka
        </span>

        <h1 className="font-display uppercase text-4xl sm:text-6xl lg:text-7xl leading-[1.1] tracking-wide max-w-4xl">
          YOSILAT NATIONAL CHAMPIONSHIP
        </h1>
        <p className="text-yosilat-gold font-display text-2xl sm:text-3xl lg:text-4xl mt-4 leading-tight tracking-wide max-w-2xl">
          Bersatu Menjadi Juara, Berprestasi di Nusantara
        </p>

        <p className="text-white/60 text-base sm:text-lg mt-6 mb-10 max-w-lg">
          Platform pendaftaran pertandingan silat terintegrasi — kontingen, atlet, official, dan pembayaran dalam satu alur.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            to="/login"
            className="group inline-flex items-center justify-center gap-2 bg-yosilat-gold text-yosilat-black font-bold px-8 py-3.5 rounded-full shadow-gold hover:-translate-y-1 active:translate-y-0 active:shadow-none transition-all"
          >
            Masuk / Daftar
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/admin/login"
            className="sm:hidden inline-flex items-center justify-center gap-2 border-2 border-yosilat-gold/30 text-yosilat-gold font-bold px-8 py-3.5 rounded-full hover:bg-yosilat-gold hover:text-yosilat-black transition-all"
          >
            Admin Panel
          </Link>
        </div>
      </main>

      {/* Event Tersedia */}
      <section className="relative z-10 px-4 sm:px-12 pb-20 max-w-5xl mx-auto w-full">
        <div className="text-center mb-8">
          <p className="font-mono text-[11px] tracking-[1.5px] uppercase text-yosilat-gold/60 mb-2">Kompetisi</p>
          <h2 className="font-display uppercase text-2xl sm:text-4xl tracking-wide">Event Tersedia</h2>
        </div>

        {events.length === 0 ? (
          <div className="kartu p-8 text-center">
            <Trophy size={28} className="text-yosilat-gold/50 mx-auto mb-3" />
            <p className="text-white/40 text-sm">Belum ada event yang dibuka. Pantau terus halaman ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div key={ev.id} className="kartu p-5 sm:p-6 flex flex-col gap-4 hover:border-yosilat-gold/40 transition-colors">
                <div>
                  <h3 className="font-display uppercase text-lg sm:text-xl tracking-wide text-yosilat-gold">{ev.nama}</h3>
                  {ev.deskripsi && <p className="text-white/50 text-sm mt-2 line-clamp-3">{ev.deskripsi}</p>}
                </div>

                <div className="space-y-1.5 text-sm text-white/60">
                  {ev.lokasi && (
                    <p className="flex items-center gap-2"><MapPin size={14} className="text-white/30" /> {ev.lokasi}</p>
                  )}
                  {(ev.tanggal_mulai || ev.tanggal_selesai) && (
                    <p className="flex items-center gap-2">
                      <Calendar size={14} className="text-white/30" />
                      {ev.tanggal_mulai ? ev.tanggal_mulai.slice(0, 10) : ''}
                      {ev.tanggal_selesai ? ` — ${ev.tanggal_selesai.slice(0, 10)}` : ''}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-yosilat-garis flex items-center justify-end">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-yosilat-gold hover:text-white transition-colors"
                  >
                    Daftar Sekarang <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}