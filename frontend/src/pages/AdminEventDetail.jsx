import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import {
  ArrowLeft, Download, FileSpreadsheet, MapPin, Phone,
  Users, ShieldCheck, Wallet, ChevronRight, BarChart3, X,
} from 'lucide-react';

const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

export default function AdminEventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [kontingenList, setKontingenList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rekap, setRekap] = useState(null);
  const [showRekap, setShowRekap] = useState(false);

  useEffect(() => {
    api.get(`/admin/events/${eventId}/kontingen`)
      .then(res => setKontingenList(res.data.kontingen))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [eventId]);

  const downloadExcel = async () => {
    try {
      const response = await api.get(`/admin/events/${eventId}/export`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `data-atlet-event-${eventId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Gagal mengunduh file Excel.');
    }
  };

  const bukaRekap = async () => {
    setShowRekap(true);
    try {
      const res = await api.get(`/admin/events/${eventId}/rekap`);
      setRekap(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal memuat rekap');
      setShowRekap(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const response = await api.get(`/admin/events/${eventId}/export-template`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `template-import-event-${eventId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Gagal mengunduh template.');
    }
  };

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
    <div className="relative min-h-screen bg-yosilat-black text-white px-4 py-6 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-yosilat-gold/80 hover:text-yosilat-gold transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <p className="font-mono text-[11px] tracking-[1.5px] uppercase text-yosilat-gold/60 mb-1">Kelola Event</p>
            <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wide">Daftar Kontingen</h1>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button
              onClick={downloadExcel}
              className="btn btn-diam btn-kecil inline-flex items-center gap-2 border border-yosilat-hijau/30 text-yosilat-hijau hover:bg-yosilat-hijau/10"
            >
              <Download size={16} /> Export Data Atlet
            </button>
            <button
              onClick={downloadTemplate}
              className="btn btn-diam btn-kecil inline-flex items-center gap-2 border border-blue-400/30 text-blue-300 hover:bg-blue-400/10"
            >
              <FileSpreadsheet size={16} /> Export Excel Import
            </button>
            <button
              onClick={bukaRekap}
              className="btn btn-emas btn-kecil inline-flex items-center gap-2"
            >
              <BarChart3 size={16} /> Rekap
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {kontingenList.map((k) => (
            <button
              key={k.event_kontingen_id}
              onClick={() => navigate(`/admin/kontingen/${k.event_kontingen_id}`)}
              className="group w-full text-left kartu p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-yosilat-gold/40 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="font-display uppercase text-lg tracking-wide text-yosilat-gold truncate">{k.nama_kontingen}</div>
                <div className="flex items-center gap-4 text-xs text-white/45 mt-1.5 flex-wrap font-mono">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {k.alamat}</span>
                  <span className="flex items-center gap-1"><Phone size={12} /> {k.no_telp}</span>
                </div>
                <div className="flex items-center gap-3 text-xs mt-3 flex-wrap">
                  <span className="flex items-center gap-1.5 text-white/60"><Users size={13} /> {k.jumlah_atlet} atlet</span>
                  <span className="flex items-center gap-1.5 text-white/60"><ShieldCheck size={13} /> {k.jumlah_official} official</span>
                  <span className={`badge ${badgeKelas(k.status_pembayaran)}`}>{k.status_pembayaran}</span>
                  <span className="flex items-center gap-1.5 text-white/60 font-mono">
                    <Wallet size={13} /> Rp {Number(k.jumlah_tagihan).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="btn btn-emas btn-kecil shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-1.5">
                Detail / Verifikasi
                <ChevronRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        {kontingenList.length === 0 && (
          <div className="kartu p-10 text-center">
            <p className="text-white/35 text-sm">Belum ada kontingen mendaftar.</p>
          </div>
        )}
      </div>

      {/* Modal Rekap */}
      {showRekap && (
        <div className="fixed inset-0 bg-black/70 flex items-start justify-center z-50 p-4 overflow-y-auto">
          <div className="kartu p-6 sm:p-8 w-full max-w-3xl shadow-kuat my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-white/40 mb-1">Rekap Pendaftaran</p>
                <h2 className="font-display uppercase text-xl text-yosilat-gold tracking-wide">Ringkasan Event</h2>
              </div>
              <button onClick={() => setShowRekap(false)} className="text-white/50 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            {!rekap ? (
              <p className="text-center text-white/40 py-10">Memuat rekap...</p>
            ) : (
              <div className="space-y-6">
                {/* Ringkasan */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Kontingen', value: rekap.ringkasan.jumlah_kontingen },
                    { label: 'Atlet', value: rekap.ringkasan.jumlah_atlet },
                    { label: 'Official', value: rekap.ringkasan.jumlah_official },
                    { label: 'Atlet Belum Bayar', value: rekap.ringkasan.jumlah_atlet_belum_bayar },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
                      <p className="text-2xl font-bold text-white">{value}</p>
                      <p className="text-[10px] text-white/50 font-mono uppercase tracking-wider mt-1">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
                    <p className="text-sm font-bold text-white">{rekap.ringkasan.jumlah_tanding}</p>
                    <p className="text-[10px] text-white/50 font-mono uppercase mt-1">Atlet Tanding</p>
                  </div>
                  <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
                    <p className="text-sm font-bold text-white">{rekap.ringkasan.jumlah_jurus}</p>
                    <p className="text-[10px] text-white/50 font-mono uppercase mt-1">Atlet Jurus</p>
                  </div>
                  <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4 col-span-2">
                    <p className="text-lg font-bold text-yosilat-gold">Rp {Number(rekap.ringkasan.total_biaya).toLocaleString()}</p>
                    <p className="text-[10px] text-white/50 font-mono uppercase mt-1">Total Biaya (non-ditolak)</p>
                  </div>
                </div>

                {/* Status Pembayaran */}
                <div>
                  <h3 className="font-display uppercase text-sm tracking-wide text-yosilat-gold mb-2">Status Kwitansi</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Selesai', value: rekap.ringkasan.kwitansi_selesai, cls: 'text-yosilat-hijau' },
                      { label: 'Menunggu Konfirmasi', value: rekap.ringkasan.kwitansi_konfirmasi, cls: 'text-yosilat-gold' },
                      { label: 'Menunggu Bayar', value: rekap.ringkasan.kwitansi_pending, cls: 'text-white' },
                      { label: 'Ditolak', value: rekap.ringkasan.kwitansi_ditolak, cls: 'text-yosilat-merah' },
                    ].map(({ label, value, cls }) => (
                      <div key={label} className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
                        <p className={`text-xl font-bold ${cls}`}>{value}</p>
                        <p className="text-[10px] text-white/50 font-mono uppercase mt-1">{label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Breakdown kategori */}
                {rekap.kategoriUsia.length > 0 && (
                  <div>
                    <h3 className="font-display uppercase text-sm tracking-wide text-yosilat-gold mb-2">Per Kategori Usia</h3>
                    <div className="flex flex-wrap gap-2">
                      {rekap.kategoriUsia.map((k) => (
                        <span key={k.nama} className="bg-yosilat-surface border border-yosilat-garis rounded-full px-3 py-1.5 text-xs text-white/70">
                          {k.nama}: <b className="text-white">{k.jumlah}</b>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {rekap.kategoriJurus.length > 0 && (
                  <div>
                    <h3 className="font-display uppercase text-sm tracking-wide text-yosilat-gold mb-2">Per Kategori Jurus</h3>
                    <div className="flex flex-wrap gap-2">
                      {rekap.kategoriJurus.map((k) => (
                        <span key={k.nama} className="bg-yosilat-surface border border-yosilat-garis rounded-full px-3 py-1.5 text-xs text-white/70">
                          {k.nama}: <b className="text-white">{k.jumlah}</b>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {rekap.kelasTanding.length > 0 && (
                  <div>
                    <h3 className="font-display uppercase text-sm tracking-wide text-yosilat-gold mb-2">Per Kelas Tanding</h3>
                    <div className="flex flex-wrap gap-2">
                      {rekap.kelasTanding.map((k) => (
                        <span key={`${k.kode_kelas}-${k.gender}`} className="bg-yosilat-surface border border-yosilat-garis rounded-full px-3 py-1.5 text-xs text-white/70">
                          {k.kode_kelas} ({k.gender}): <b className="text-white">{k.jumlah}</b>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Per kontingen */}
                {rekap.kontingen.length > 0 && (
                  <div>
                    <h3 className="font-display uppercase text-sm tracking-wide text-yosilat-gold mb-2">Per Kontingen</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
                            <th className="p-2 text-left">Kontingen</th>
                            <th className="p-2 text-left">Atlet</th>
                            <th className="p-2 text-left">Official</th>
                            <th className="p-2 text-left">Belum Bayar</th>
                            <th className="p-2 text-left">Biaya</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rekap.kontingen.map((k) => (
                            <tr key={k.nama_kontingen} className="border-b border-yosilat-garis/30">
                              <td className="p-2 text-white font-medium">{k.nama_kontingen}</td>
                              <td className="p-2 text-white/60">{k.jumlah_atlet}</td>
                              <td className="p-2 text-white/60">{k.jumlah_official}</td>
                              <td className="p-2 text-white/60">{k.belum_bayar}</td>
                              <td className="p-2 text-yosilat-gold font-mono text-xs">Rp {Number(k.total_biaya).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}