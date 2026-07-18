// src/pages/Dashboard.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LogOut, MapPin, Calendar, Users, ChevronRight, ShieldCheck, CalendarX } from 'lucide-react';

const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [kontingen, setKontingen] = useState(null);
  const [form, setForm] = useState({ nama_kontingen: '', no_telp: '', alamat: '' });
  const [events, setEvents] = useState([]);
  const [eventKontingen, setEventKontingen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function muatSemua() {
    setLoading(true);
    setError('');
    try {
      const [kRes, evRes] = await Promise.all([
        api.get('/me/kontingen'),
        api.get('/events'),
      ]);
      setKontingen(kRes.data.kontingen);
      setEvents(evRes.data.events);

      if (kRes.data.kontingen) {
        const ekRes = await api.get('/me/event-kontingen');
        setEventKontingen(ekRes.data.eventKontingen);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    muatSemua();
  }, []);

  async function simpanKontingen(e) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/me/kontingen', form);
      setKontingen(data.kontingen);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan profil kontingen.');
    }
  }

  async function daftarEvent(eventId) {
    setError('');
    try {
      await api.post('/me/kontingen/daftar-event', { event_id: eventId });
      await muatSemua();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mendaftar ke event.');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-yosilat-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-yosilat-gold/30 border-t-yosilat-gold rounded-full animate-spin" />
          <span className="font-mono text-xs tracking-wider text-yosilat-gold uppercase">Memuat...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-yosilat-black text-white">
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />

      {/* Header — sticky */}
      <header className="sticky top-0 z-20 bg-yosilat-black/85 backdrop-blur-md border-b border-yosilat-garis">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-[1.5px] uppercase text-yosilat-gold/60 mb-1">Kontingen</p>
            <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wide">Dashboard</h1>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 text-sm font-bold text-yosilat-merah/90 hover:text-yosilat-merah bg-yosilat-merah/10 sm:bg-transparent p-2.5 sm:p-0 rounded-full sm:rounded-none transition-colors shrink-0"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error && (
          <div className="bg-yosilat-merah/10 border border-yosilat-merah/40 text-yosilat-merah rounded-xl p-3.5 mb-6 text-sm font-medium">
            {error}
          </div>
        )}

        {/* Belum punya kontingen */}
        {!kontingen && (
          <div className="kartu p-6 sm:p-8 max-w-lg mx-auto shadow-kuat">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck size={18} className="text-yosilat-gold" />
              <h2 className="font-display uppercase text-xl tracking-wide">Lengkapi Profil Kontingen</h2>
            </div>
            <p className="text-white/45 text-sm mb-6">Data ini akan tampil di setiap event yang kamu ikuti.</p>
            <form onSubmit={simpanKontingen} className="flex flex-col gap-4 field">
              <div>
                <label>Nama Kontingen</label>
                <input required placeholder="cth. Papua Silat Club" value={form.nama_kontingen} onChange={(e) => setForm({ ...form, nama_kontingen: e.target.value })} />
              </div>
              <div>
                <label>No. Telepon Official/Manager</label>
                <input required placeholder="08xx xxxx xxxx" value={form.no_telp} onChange={(e) => setForm({ ...form, no_telp: e.target.value })} />
              </div>
              <div>
                <label>Alamat</label>
                <textarea required placeholder="Alamat lengkap kontingen" rows={3} value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-emas mt-1">Simpan Profil</button>
            </form>
          </div>
        )}

        {/* Sudah punya kontingen */}
        {kontingen && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Profil */}
            <div className="kartu p-5 sm:p-6">
              <p className="font-mono text-[10px] tracking-[1.5px] uppercase text-white/35 mb-2">Profil Kontingen</p>
              <h2 className="font-display uppercase text-xl text-yosilat-gold mb-3 tracking-wide">{kontingen.nama_kontingen}</h2>
              <div className="space-y-1.5 text-sm text-white/60">
                <p className="flex items-center gap-2"><Users size={14} className="text-white/30" /> {kontingen.no_telp}</p>
                <p className="flex items-start gap-2"><MapPin size={14} className="text-white/30 mt-0.5" /> {kontingen.alamat}</p>
              </div>
            </div>

            {/* Event Diikuti */}
            <div className="kartu p-5 sm:p-6">
              <p className="font-mono text-[10px] tracking-[1.5px] uppercase text-white/35 mb-2">Event Diikuti</p>
              <h2 className="font-display uppercase text-xl mb-4 tracking-wide">Riwayat Pendaftaran</h2>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {eventKontingen.length === 0 && (
                  <p className="text-white/35 text-sm">Belum ada event yang diikuti.</p>
                )}
                {eventKontingen.map((ek) => (
                  <button
                    key={ek.id}
                    onClick={() => navigate(`/event/${ek.id}`)}
                    className="group w-full text-left bg-yosilat-surface border border-yosilat-garis rounded-xl p-3.5 hover:border-yosilat-gold/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{ek.event_nama}</div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-xs text-white/40 font-mono">{ek.jumlah_atlet} atlet · {ek.jumlah_official} official</span>
                        <span className={`badge ${badgeKelas(ek.status_pembayaran)}`}>{ek.status_pembayaran}</span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-white/25 group-hover:text-yosilat-gold group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Event Tersedia */}
        {kontingen && (
          <div className="mt-8">
            <p className="font-mono text-[10px] tracking-[1.5px] uppercase text-white/35 mb-2">Buka Pendaftaran</p>
            <h2 className="font-display uppercase text-xl mb-4 tracking-wide">Event Tersedia</h2>

            {events.filter((ev) => !eventKontingen.some((ek) => ek.event_id === ev.id)).length === 0 ? (
              <div className="kartu p-8 sm:p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-yosilat-gold/10 flex items-center justify-center mx-auto mb-4">
                  <CalendarX size={24} className="text-yosilat-gold/60" />
                </div>
                <h3 className="font-display uppercase text-lg tracking-wide mb-1.5">
                  {events.length === 0 ? 'Belum Ada Event Dibuka' : 'Semua Event Sudah Diikuti'}
                </h3>
                <p className="text-white/40 text-sm max-w-sm mx-auto">
                  {events.length === 0
                    ? 'Panitia belum mempublikasikan event baru. Pantau terus halaman ini, event akan muncul otomatis begitu dibuka.'
                    : 'Kontingen kamu sudah terdaftar di semua event yang tersedia saat ini.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {events
                  .filter((ev) => !eventKontingen.some((ek) => ek.event_id === ev.id))
                  .map((ev) => (
                    <div key={ev.id} className="kartu p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:border-yosilat-gold/40 border border-transparent transition-colors">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{ev.nama}</div>
                        <div className="flex items-center gap-3 text-xs text-white/40 mt-1.5 font-mono flex-wrap">
                          <span className="flex items-center gap-1"><MapPin size={12} /> {ev.lokasi}</span>
                          <span className="flex items-center gap-1"><Calendar size={12} /> {ev.tanggal_mulai}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => daftarEvent(ev.id)}
                        className="btn btn-emas btn-kecil shrink-0 w-full sm:w-auto"
                      >
                        Daftar
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}