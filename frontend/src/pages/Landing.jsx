import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export default function Landing() {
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
    </div>
  );
}