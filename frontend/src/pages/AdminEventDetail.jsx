import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import {
  ArrowLeft, Download, FileSpreadsheet, MapPin, Phone,
  Users, ShieldCheck, Wallet, ChevronRight,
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
    </div>
  );
}