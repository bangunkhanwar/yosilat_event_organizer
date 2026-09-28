import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import {
  ArrowLeft, Wallet, Users, ShieldCheck, ExternalLink,
  Hash, Check, X as XIcon, ImageOff, FileCheck2,
} from 'lucide-react';

const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

function FileChip({ label, url }) {
  if (!url) {
    return (
      <div className="flex items-center gap-2 bg-yosilat-black/40 border border-dashed border-yosilat-garis rounded-lg px-2.5 py-1.5 opacity-40">
        <ImageOff size={13} className="text-white/30" />
        <span className="text-[11px] text-white/30 font-mono">{label}</span>
      </div>
    );
  }
  const isGambar = /\.(jpe?g|png|webp|gif)$/i.test(url);
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-2 bg-yosilat-surface border border-yosilat-garis rounded-lg px-2.5 py-1.5 hover:border-yosilat-gold/50 transition-colors"
    >
      {isGambar ? (
        <img src={url} alt={label} className="w-6 h-6 rounded object-cover border border-yosilat-garis" />
      ) : (
        <FileCheck2 size={13} className="text-yosilat-gold/70" />
      )}
      <span className="text-[11px] text-white/70 group-hover:text-yosilat-gold font-mono">{label}</span>
    </a>
  );
}

export default function AdminKontingenDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifForms, setVerifForms] = useState({});
  const [atletVerif, setAtletVerif] = useState({});
  const [nomorInput, setNomorInput] = useState({});

  const fetchData = async () => {
    try {
      const res = await api.get(`/admin/event-kontingen/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleVerifikasiPembayaran = async (id) => {
    const form = verifForms[id] || { setuju: true, catatan: '' };
    try {
      await api.put(`/admin/pembayaran/${id}/verifikasi`, form);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal verifikasi pembayaran');
    }
  };

  const handleVerifikasiAtlet = async (atletId) => {
    const { status_verifikasi, catatan_verifikasi } = atletVerif[atletId] || {};
    if (!status_verifikasi) return;
    try {
      await api.put(`/admin/atlet/${atletId}/verifikasi`, { status_verifikasi, catatan_verifikasi });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal verifikasi atlet');
    }
  };

  const handleSetNomor = async (atletId) => {
    const nomor = nomorInput[atletId];
    if (!nomor) return;
    try {
      await api.put(`/admin/atlet/${atletId}/nomor`, { nomor_pertandingan: nomor });
      setNomorInput({ ...nomorInput, [atletId]: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan nomor');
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

  if (!data) {
    return (
      <div className="min-h-screen bg-yosilat-black flex items-center justify-center">
        <p className="text-yosilat-merah font-mono text-sm">Data tidak ditemukan.</p>
      </div>
    );
  }

  const { eventKontingen, atlet, official, pembayaran } = data;

  return (
    <div className="relative min-h-screen bg-yosilat-black text-white px-4 py-6 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-yosilat-gold/80 hover:text-yosilat-gold transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Kembali
        </button>

        <p className="font-mono text-[11px] tracking-[1.5px] uppercase text-yosilat-gold/60 mb-1">Detail Kontingen</p>
        <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wide mb-2">{eventKontingen.nama_kontingen}</h1>
        <p className="text-white/45 text-sm mb-8">{eventKontingen.alamat} · {eventKontingen.no_telp}</p>

        {/* Pembayaran */}
        {pembayaran.length > 0 && (
          <div className="kartu p-5 sm:p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Wallet size={18} className="text-yosilat-gold" />
              <h2 className="font-display uppercase text-xl tracking-wide">Pembayaran ({pembayaran.length} kwitansi)</h2>
            </div>

            <div className="space-y-3">
              {pembayaran.map((p) => {
                const vf = verifForms[p.id] || { setuju: true, catatan: '' };
                const isGambar = p.bukti_transfer_url && /\.(jpe?g|png|webp|gif)$/i.test(p.bukti_transfer_url);
                return (
                  <div key={p.id} className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <span className="font-mono text-xs text-white/50">Tagihan</span>
                      <span className="font-display text-xl text-yosilat-gold">Rp {Number(p.jumlah_tagihan).toLocaleString()}</span>
                      <span className={`badge ${badgeKelas(p.status)}`}>{p.status}</span>
                      {p.nomor_kwitansi && <span className="font-mono text-xs text-white/50">Kwitansi: {p.nomor_kwitansi}</span>}
                      {p.nomor_kwitansi && (
                        <button onClick={() => navigate(`/kwitansi/${p.id}`)} className="btn btn-garis btn-kecil">Lihat Kwitansi</button>
                      )}
                    </div>

                    {p.bukti_transfer_url && (
                      <a
                        href={p.bukti_transfer_url}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-center gap-3 bg-yosilat-black/40 border border-yosilat-garis rounded-xl p-2.5 pr-4 mb-3 hover:border-yosilat-gold/50 transition-colors"
                      >
                        {isGambar ? (
                          <img src={p.bukti_transfer_url} alt="Bukti transfer" className="w-12 h-12 rounded-lg object-cover border border-yosilat-garis shrink-0" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-yosilat-black border border-yosilat-garis flex items-center justify-center shrink-0">
                            <FileCheck2 size={18} className="text-yosilat-gold/70" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white group-hover:text-yosilat-gold transition-colors">Bukti Transfer</p>
                          <p className="text-xs text-white/40 font-mono">Klik untuk lihat penuh</p>
                        </div>
                      </a>
                    )}

                    {p.status === 'menunggu_konfirmasi' && (
                      <div className="pt-3 border-t border-yosilat-garis flex flex-col sm:flex-row sm:items-end gap-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setVerifForms({ ...verifForms, [p.id]: { ...vf, setuju: true } })}
                            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                              vf.setuju ? 'bg-yosilat-hijau/15 border-yosilat-hijau text-yosilat-hijau' : 'bg-yosilat-surface border-yosilat-garis text-white/50'
                            }`}
                          >
                            <Check size={15} /> Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => setVerifForms({ ...verifForms, [p.id]: { ...vf, setuju: false } })}
                            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                              !vf.setuju ? 'bg-yosilat-merah/15 border-yosilat-merah text-yosilat-merah' : 'bg-yosilat-surface border-yosilat-garis text-white/50'
                            }`}
                          >
                            <XIcon size={15} /> Tolak
                          </button>
                        </div>
                        <input
                          placeholder="Catatan admin (opsional)"
                          className="flex-1 px-4 py-3 rounded-xl bg-yosilat-surface border border-yosilat-garis text-sm text-white placeholder-white/30 focus:outline-none focus:border-yosilat-gold focus:ring-4 focus:ring-yosilat-gold/15"
                          value={vf.catatan}
                          onChange={(e) => setVerifForms({ ...verifForms, [p.id]: { ...vf, catatan: e.target.value } })}
                        />
                        <button onClick={() => handleVerifikasiPembayaran(p.id)} className="btn btn-emas shrink-0">
                          Konfirmasi
                        </button>
                      </div>
                    )}

                    {p.status === 'ditolak' && p.catatan_admin && (
                      <p className="text-xs text-yosilat-merah pt-2 border-t border-yosilat-garis">Catatan: {p.catatan_admin}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Atlet */}
        <div className="kartu p-5 sm:p-6 mb-6">
          <div className="flex items-center gap-2 mb-5">
            <Users size={18} className="text-yosilat-gold" />
            <h2 className="font-display uppercase text-xl tracking-wide">Atlet ({atlet.length})</h2>
          </div>

          <div className="space-y-3">
          {Object.values(
            atlet.reduce((acc, a) => {
              const key = `${a.nik}-${a.nama_lengkap}`;
              if (!acc[key]) acc[key] = { nama_lengkap: a.nama_lengkap, jenis_kelamin: a.jenis_kelamin, kategori_usia_nama: a.kategori_usia_nama, pas_foto: a.pas_foto, kartu_keluarga: a.kartu_keluarga, ktp: a.ktp, rows: [a] };
              else acc[key].rows.push(a);
              return acc;
            }, {})
          ).map((grup) => (
            <div key={grup.rows.map((r) => r.id).join('-')} className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-bold text-white">{grup.nama_lengkap}</span>
                <span className="font-mono text-[11px] text-white/40">
                  {grup.jenis_kelamin} · {grup.rows.length > 1 ? 'TANDING + JURUS' : grup.rows[0].jenis_tanding_jurus}
                </span>
              </div>
              {grup.kategori_usia_nama && (
                <p className="text-xs text-white/40 font-mono mb-3">Usia: {grup.kategori_usia_nama}</p>
              )}

              <div className="flex flex-wrap gap-2 mb-4">
                <FileChip label="Pas Foto" url={grup.pas_foto} />
                <FileChip label="Kartu Keluarga" url={grup.kartu_keluarga} />
                <FileChip label="KTP" url={grup.ktp} />
              </div>

              <div className="space-y-3">
                {grup.rows.map((a) => (
                  <div key={a.id} className="bg-yosilat-black/40 border border-yosilat-garis rounded-lg p-3">
                    <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] uppercase text-yosilat-gold/80 font-bold">{a.jenis_tanding_jurus}</span>
                        <span className={`badge ${badgeKelas(a.status_verifikasi)}`}>{a.status_verifikasi}</span>
                        {a.nomor_pertandingan && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-yosilat-gold bg-yosilat-gold/10 px-2 py-1 rounded-full">
                            <Hash size={11} /> {a.nomor_pertandingan}
                          </span>
                        )}
                        {a.kode_kelas && <span className="text-xs text-white/45 font-mono">Kelas: {a.kode_kelas}</span>}
                        {a.kategori_jurus_nama && <span className="text-xs text-white/45 font-mono">Jurus: {a.kategori_jurus_nama}</span>}
                      </div>

                      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 shrink-0">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="No. tanding"
                            className="text-xs px-3 py-2 rounded-lg bg-yosilat-black border border-yosilat-garis text-white placeholder-white/30 w-24 focus:outline-none focus:border-yosilat-gold"
                            value={nomorInput[a.id] ?? ''}
                            onChange={(e) => setNomorInput({ ...nomorInput, [a.id]: e.target.value })}
                          />
                          <button
                            onClick={() => handleSetNomor(a.id)}
                            className="text-xs px-3 py-2 rounded-lg bg-blue-500/15 text-blue-300 border border-blue-400/30 font-bold hover:bg-blue-500/25 transition-colors whitespace-nowrap"
                          >
                            Set Nomor
                          </button>
                        </div>
                        <div className="flex gap-2">
                          <select
                            value={atletVerif[a.id]?.status_verifikasi || a.status_verifikasi}
                            onChange={(e) => setAtletVerif({ ...atletVerif, [a.id]: { ...atletVerif[a.id], status_verifikasi: e.target.value } })}
                            className="text-xs px-3 py-2 rounded-lg bg-yosilat-black border border-yosilat-garis text-white focus:outline-none focus:border-yosilat-gold"
                          >
                            <option value="pending">Pending</option>
                            <option value="valid">Valid</option>
                            <option value="ditolak">Tolak</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Catatan"
                            className="text-xs px-3 py-2 rounded-lg bg-yosilat-black border border-yosilat-garis text-white placeholder-white/30 w-24 focus:outline-none focus:border-yosilat-gold"
                            value={atletVerif[a.id]?.catatan_verifikasi || ''}
                            onChange={(e) => setAtletVerif({ ...atletVerif, [a.id]: { ...atletVerif[a.id], catatan_verifikasi: e.target.value } })}
                          />
                          <button
                            onClick={() => handleVerifikasiAtlet(a.id)}
                            className="btn btn-emas btn-kecil whitespace-nowrap"
                          >
                            Verifikasi
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {atlet.length === 0 && <p className="text-white/35 text-sm">Belum ada atlet.</p>}
        </div>
        </div>

        {/* Official */}
        <div className="kartu p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-5">
            <ShieldCheck size={18} className="text-yosilat-gold" />
            <h2 className="font-display uppercase text-xl tracking-wide">Official ({official.length})</h2>
          </div>
          <div className="space-y-2">
            {official.map((o) => (
              <div key={o.id} className="flex justify-between items-center bg-yosilat-surface border border-yosilat-garis rounded-xl p-3.5">
                <div className="text-sm">
                  <span className="font-bold text-white">{o.nama_lengkap}</span>
                  <span className="text-white/45 font-mono text-xs ml-2">{o.jabatan} · {o.jenis_kelamin}</span>
                </div>
                {o.foto ? (
                  <img src={o.foto} alt="foto" className="w-10 h-10 rounded-full object-cover border border-yosilat-garis" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-yosilat-black flex items-center justify-center text-white/20 border border-yosilat-garis">
                    <ImageOff size={16} />
                  </div>
                )}
              </div>
            ))}
            {official.length === 0 && <p className="text-white/35 text-sm">Belum ada official.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}