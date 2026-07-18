import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import {
  ArrowLeft, Wallet, Users, ShieldCheck, Plus, ChevronDown,
  Trash2, UploadCloud, FileCheck2,
} from 'lucide-react';

const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

function FileField({ label, onChange, file }) {
  return (
    <label className="flex items-center justify-between gap-3 bg-yosilat-surface border border-dashed border-yosilat-garis rounded-xl px-4 py-3 cursor-pointer hover:border-yosilat-gold/40 transition-colors">
      <span className="flex items-center gap-2 text-sm text-white/70">
        <UploadCloud size={16} className="text-yosilat-gold/70 shrink-0" />
        {label}
      </span>
      <span className="text-xs font-mono text-white/40 truncate max-w-[120px]">
        {file ? file.name : 'Pilih file'}
      </span>
      <input type="file" className="hidden" onChange={onChange} accept="image/*,application/pdf" />
    </label>
  );
}



export default function EventDetail() {
  const { ekId } = useParams();
  const navigate = useNavigate();

  const [atletList, setAtletList] = useState([]);
  const [officialList, setOfficialList] = useState([]);
  const [pembayaran, setPembayaran] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [notif, setNotif] = useState('');

  const tampilkanNotif = (pesan) => {
    setNotif(pesan);
    setTimeout(() => setNotif(''), 3000);
  };

  const [kategoriUsiaList, setKategoriUsiaList] = useState([]);
  const [kelasTandingList, setKelasTandingList] = useState([]);
  const [kategoriJurusList, setKategoriJurusList] = useState([]);

  const [showAtletForm, setShowAtletForm] = useState(false);
  const [showOfficialForm, setShowOfficialForm] = useState(false);

  const [atletForm, setAtletForm] = useState({
    nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
    tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
    kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: '',
  });

  const [isTanding, setIsTanding] = useState(true);
  const [isJurus, setIsJurus] = useState(false);
  const [atletFiles, setAtletFiles] = useState({});

  const [officialForm, setOfficialForm] = useState({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });
  const [officialFoto, setOfficialFoto] = useState(null);

  const [buktiFile, setBuktiFile] = useState(null);

  const muatData = async () => {
    try {
      setLoading(true);
      const [atletRes, officialRes, pembayaranRes, usiaRes, kelasRes, jurusRes] = await Promise.all([
        api.get(`/me/event-kontingen/${ekId}/atlet`),
        api.get(`/me/event-kontingen/${ekId}/official`),
        api.get(`/me/event-kontingen/${ekId}/pembayaran`),
        api.get('/master/kategori-usia'),
        api.get('/master/kelas-tanding'),
        api.get('/master/kategori-jurus'),
      ]);
      setAtletList(atletRes.data.atlet);
      setOfficialList(officialRes.data.official);
      setPembayaran(pembayaranRes.data.pembayaran);
      setKategoriUsiaList(usiaRes.data.kategoriUsia);
      setKelasTandingList(kelasRes.data.kelasTanding);
      setKategoriJurusList(jurusRes.data.kategoriJurus);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { muatData(); }, [ekId]);

  const filteredKelas = kelasTandingList.filter((k) => {
    if (atletForm.kategori_usia_id && k.kategori_usia_id !== Number(atletForm.kategori_usia_id)) return false;
    if (k.gender !== atletForm.jenis_kelamin) return false;
    return true;
  });

  const tambahAtlet = async (e) => {
    e.preventDefault();
    setError('');

    if (!isTanding && !isJurus) {
      setError('Pilih minimal satu kategori: Tanding atau Jurus.');
      return;
    }
    if (isTanding && !atletForm.kelas_tanding_id) {
      setError('Pilih Kelas Tanding terlebih dahulu.');
      return;
    }
    if (isJurus && !atletForm.kategori_jurus_id) {
      setError('Pilih Kategori Jurus terlebih dahulu.');
      return;
    }

    const jenisList = [];
    if (isTanding) jenisList.push('TANDING');
    if (isJurus) jenisList.push('JURUS');

    try {
      for (const jenis of jenisList) {
        const formData = new FormData();
        const { kategori_jurus_id, kelas_tanding_id, ...rest } = atletForm;
        Object.entries(rest).forEach(([k, v]) => formData.append(k, v));

        formData.append('jenis_tanding_jurus', jenis);
        if (jenis === 'TANDING') {
          formData.append('kelas_tanding_id', atletForm.kelas_tanding_id);
        } else {
          formData.append('kategori_jurus_id', atletForm.kategori_jurus_id);
        }

        if (atletFiles.pas_foto) formData.append('pas_foto', atletFiles.pas_foto);
        if (atletFiles.kartu_keluarga) formData.append('kartu_keluarga', atletFiles.kartu_keluarga);
        if (atletFiles.ktp) formData.append('ktp', atletFiles.ktp);

        await api.post(`/me/event-kontingen/${ekId}/atlet`, formData);
      }

      await muatData();
      
      setAtletForm({
        nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
        tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
        kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: '',
      });
      setAtletFiles({});
      setIsTanding(true);
      setIsJurus(false);
      setShowAtletForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambah atlet');
    }
    await muatData();
    tampilkanNotif(
      jenisList.length === 2
        ? 'Atlet berhasil didaftarkan untuk Tanding + Jurus.'
        : `Atlet berhasil didaftarkan untuk ${jenisList[0]}.`
    );
  };

  const hapusAtlet = async (ids) => {
    const list = Array.isArray(ids) ? ids : [ids];
    if (!confirm(list.length > 1 ? 'Hapus pendaftaran atlet ini (Tanding + Jurus)?' : 'Hapus atlet ini?')) return;
    try {
      await Promise.all(list.map((id) => api.delete(`/me/event-kontingen/${ekId}/atlet/${id}`)));
      await muatData();
      tampilkanNotif('Atlet berhasil dihapus.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus');
    }
  };

  const tambahOfficial = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('nama_lengkap', officialForm.nama_lengkap);
      formData.append('jenis_kelamin', officialForm.jenis_kelamin);
      formData.append('jabatan', officialForm.jabatan);
      if (officialFoto) formData.append('foto', officialFoto);
      await api.post(`/me/event-kontingen/${ekId}/official`, formData);
      muatData();
      setOfficialForm({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });
      setOfficialFoto(null);
      setShowOfficialForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambah official');
    }
  };

  const hapusOfficial = async (id) => {
    if (!confirm('Hapus official ini?')) return;
    try {
      await api.delete(`/me/event-kontingen/${ekId}/official/${id}`);
      muatData();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus');
    }
  };

  const uploadBukti = async () => {
    if (!buktiFile) return;
    try {
      const formData = new FormData();
      formData.append('bukti_transfer', buktiFile);
      await api.post(`/me/event-kontingen/${ekId}/pembayaran/bukti-transfer`, formData);
      muatData();
      setBuktiFile(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal upload');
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

      <div className="relative z-10 max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-yosilat-gold/80 hover:text-yosilat-gold transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </button>

        {notif && (
          <div className="bg-yosilat-hijau/10 border border-yosilat-hijau/40 text-yosilat-hijau rounded-xl p-3.5 mb-6 text-sm font-medium">
            {notif}
          </div>
        )}

        {error && (
          <div className="bg-yosilat-merah/10 border border-yosilat-merah/40 text-yosilat-merah rounded-xl p-3.5 mb-6 text-sm font-medium">
            {error}
          </div>
        )}

        {/* Pembayaran */}
        <div className="kartu p-5 sm:p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Wallet size={18} className="text-yosilat-gold" />
            <h2 className="font-display uppercase text-xl tracking-wide">Pembayaran</h2>
          </div>
          {pembayaran ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-sm text-white/50">Tagihan</span>
                <span className="font-display text-2xl text-yosilat-gold">
                  Rp {Number(pembayaran.jumlah_tagihan).toLocaleString()}
                </span>
                <span className={`badge ${badgeKelas(pembayaran.status)}`}>{pembayaran.status}</span>
              </div>
              {pembayaran.status === 'menunggu_pembayaran' && (
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center pt-2">
                  <FileField label="Bukti Transfer" file={buktiFile} onChange={(e) => setBuktiFile(e.target.files[0])} />
                  <button onClick={uploadBukti} className="btn btn-emas btn-kecil shrink-0 inline-flex items-center gap-2">
                    <FileCheck2 size={16} /> Upload Bukti
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-white/35 text-sm">Belum ada data pembayaran.</p>
          )}
        </div>

        {/* Atlet */}
        <div className="kartu p-5 sm:p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users size={18} className="text-yosilat-gold" />
              <h2 className="font-display uppercase text-xl tracking-wide">Atlet ({atletList.length})</h2>
            </div>
            <button
              onClick={() => setShowAtletForm((s) => !s)}
              className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
            >
              <Plus size={16} className={`transition-transform ${showAtletForm ? 'rotate-45' : ''}`} />
              Tambah
            </button>
          </div>

          <div className="space-y-2 mb-2">
            {Object.values(
              atletList.reduce((acc, a) => {
                const key = `${a.nik}-${a.nama_lengkap}`;
                if (!acc[key]) acc[key] = { ...a, ids: [a.id], jenisGabungan: [a.jenis_tanding_jurus] };
                else {
                  acc[key].ids.push(a.id);
                  acc[key].jenisGabungan.push(a.jenis_tanding_jurus);
                  if (a.kode_kelas) acc[key].kode_kelas = a.kode_kelas;
                  if (a.kategori_jurus_nama) acc[key].kategori_jurus_nama = a.kategori_jurus_nama;
                }
                return acc;
              }, {})
            ).map((a) => (
              <div key={a.ids.join('-')} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-yosilat-surface border border-yosilat-garis rounded-xl p-3.5 gap-2">
                <div className="text-sm">
                  <span className="font-bold text-white">{a.nama_lengkap}</span>
                  <span className="text-white/40 font-mono text-xs ml-2">
                    {a.jenis_kelamin} · {a.jenisGabungan.length > 1 ? 'TANDING + JURUS' : a.jenisGabungan[0]}
                  </span>
                  <div className="flex gap-3 mt-1 text-xs text-white/45 flex-wrap">
                    {a.kategori_usia_nama && <span>Usia: {a.kategori_usia_nama}</span>}
                    {a.kode_kelas && <span>Kelas: {a.kode_kelas}</span>}
                    {a.kategori_jurus_nama && <span>Jurus: {a.kategori_jurus_nama}</span>}
                  </div>
                </div>
                <button onClick={() => hapusAtlet(a.ids)} className="text-yosilat-merah hover:text-red-300 transition-colors shrink-0">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {atletList.length === 0 && <p className="text-white/35 text-sm">Belum ada atlet ditambahkan.</p>}
          </div>

          {showAtletForm && (
            <form onSubmit={tambahAtlet} className="mt-5 pt-5 border-t border-yosilat-garis grid grid-cols-1 sm:grid-cols-2 gap-4 field">
              <div><label>Nama Lengkap</label><input required value={atletForm.nama_lengkap} onChange={e => setAtletForm({...atletForm, nama_lengkap: e.target.value})} /></div>
              <div><label>NIK</label><input required value={atletForm.nik} onChange={e => setAtletForm({...atletForm, nik: e.target.value})} /></div>
              <div>
                <label>Jenis Kelamin</label>
                <select value={atletForm.jenis_kelamin} onChange={e => setAtletForm({...atletForm, jenis_kelamin: e.target.value})}>
                  <option value="PUTRA">Putra</option>
                  <option value="PUTRI">Putri</option>
                </select>
              </div>
              <div><label>Tempat Lahir</label><input required value={atletForm.tempat_lahir} onChange={e => setAtletForm({...atletForm, tempat_lahir: e.target.value})} /></div>
              <div><label>Tanggal Lahir</label><input required type="date" value={atletForm.tanggal_lahir} onChange={e => setAtletForm({...atletForm, tanggal_lahir: e.target.value})} /></div>
              <div><label>Tinggi (cm)</label><input required type="number" step="0.1" value={atletForm.tinggi_badan} onChange={e => setAtletForm({...atletForm, tinggi_badan: e.target.value})} /></div>
              <div><label>Berat (kg)</label><input required type="number" step="0.1" value={atletForm.berat_badan} onChange={e => setAtletForm({...atletForm, berat_badan: e.target.value})} /></div>
              <div><label>No. Telepon</label><input value={atletForm.no_telp} onChange={e => setAtletForm({...atletForm, no_telp: e.target.value})} /></div>
              <div><label>Email</label><input type="email" value={atletForm.email} onChange={e => setAtletForm({...atletForm, email: e.target.value})} /></div>
              <div>
                <label>Kategori Daftar</label>
                <select value={atletForm.daftar} onChange={e => setAtletForm({...atletForm, daftar: e.target.value})}>
                  <option value="PEMULA">Pemula</option>
                  <option value="PRESTASI">Prestasi</option>
                </select>
              </div>
              <div>
                <label>Kategori Usia</label>
                <select value={atletForm.kategori_usia_id} onChange={e => setAtletForm({...atletForm, kategori_usia_id: e.target.value})}>
                  <option value="">-- Pilih Kategori Usia --</option>
                  {kategoriUsiaList.map(u => (
                    <option key={u.id} value={u.id}>{u.nama} ({u.usia_min}–{u.usia_maks} th)</option>
                  ))}
                </select>
              </div>

              {/* Toggle Tanding / Jurus */}
              <div className="sm:col-span-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsTanding((v) => !v)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-colors ${
                    isTanding ? 'bg-yosilat-gold text-yosilat-black border-yosilat-gold' : 'bg-yosilat-surface border-yosilat-garis text-white/60'
                  }`}
                >
                  Tanding
                </button>
                <button
                  type="button"
                  onClick={() => setIsJurus((v) => !v)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-colors ${
                    isJurus ? 'bg-yosilat-gold text-yosilat-black border-yosilat-gold' : 'bg-yosilat-surface border-yosilat-garis text-white/60'
                  }`}
                >
                  Jurus
                </button>
              </div>

              {isTanding && (
                <div className="sm:col-span-2">
                  <label>Kelas Tanding</label>
                  <select value={atletForm.kelas_tanding_id} onChange={(e) => setAtletForm({ ...atletForm, kelas_tanding_id: e.target.value })}>
                    <option value="">-- Pilih Kelas --</option>
                    {filteredKelas.map(k => (
                      <option key={k.id} value={k.id}>
                        {k.kode_kelas} ({k.bb_min}–{k.bb_max} kg) — Rp {Number(k.biaya).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {isJurus && (
                <div className="sm:col-span-2">
                  <label>Kategori Jurus</label>
                  <select value={atletForm.kategori_jurus_id} onChange={(e) => setAtletForm({ ...atletForm, kategori_jurus_id: e.target.value })}>
                    <option value="">-- Pilih Kategori Jurus --</option>
                    {kategoriJurusList.map(j => (
                      <option key={j.id} value={j.id}>{j.nama} — Rp {Number(j.biaya).toLocaleString()}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-1">
                <FileField label="Pas Foto" file={atletFiles.pas_foto} onChange={e => setAtletFiles({...atletFiles, pas_foto: e.target.files[0]})} />
                <FileField label="Kartu Keluarga" file={atletFiles.kartu_keluarga} onChange={e => setAtletFiles({...atletFiles, kartu_keluarga: e.target.files[0]})} />
                <FileField label="KTP" file={atletFiles.ktp} onChange={e => setAtletFiles({...atletFiles, ktp: e.target.files[0]})} />
              </div>

              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan Atlet</button>
                <button type="button" onClick={() => setShowAtletForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          )}
        </div>

        {/* Official */}
        <div className="kartu p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-yosilat-gold" />
              <h2 className="font-display uppercase text-xl tracking-wide">Official ({officialList.length})</h2>
            </div>
            <button
              onClick={() => setShowOfficialForm((s) => !s)}
              className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
            >
              <Plus size={16} className={`transition-transform ${showOfficialForm ? 'rotate-45' : ''}`} />
              Tambah
            </button>
          </div>

          <div className="space-y-2 mb-2">
            {officialList.map((o) => (
              <div key={o.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-yosilat-surface border border-yosilat-garis rounded-xl p-3.5 gap-2">
                <div className="text-sm">
                  <span className="font-bold text-white">{o.nama_lengkap}</span>
                  <span className="text-white/40 font-mono text-xs ml-2">{o.jabatan} · {o.jenis_kelamin}</span>
                </div>
                <button onClick={() => hapusOfficial(o.id)} className="text-yosilat-merah hover:text-red-300 transition-colors shrink-0">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {officialList.length === 0 && <p className="text-white/35 text-sm">Belum ada official ditambahkan.</p>}
          </div>

          {showOfficialForm && (
            <form onSubmit={tambahOfficial} className="mt-5 pt-5 border-t border-yosilat-garis grid grid-cols-1 sm:grid-cols-2 gap-4 field">
              <div><label>Nama Lengkap</label><input required value={officialForm.nama_lengkap} onChange={e => setOfficialForm({...officialForm, nama_lengkap: e.target.value})} /></div>
              <div>
                <label>Jenis Kelamin</label>
                <select value={officialForm.jenis_kelamin} onChange={e => setOfficialForm({...officialForm, jenis_kelamin: e.target.value})}>
                  <option value="LAKI_LAKI">Laki-laki</option>
                  <option value="PEREMPUAN">Perempuan</option>
                </select>
              </div>
              <div className="sm:col-span-2"><label>Jabatan</label><input required value={officialForm.jabatan} onChange={e => setOfficialForm({...officialForm, jabatan: e.target.value})} /></div>
              <div className="sm:col-span-2">
                <FileField label="Foto Official" file={officialFoto} onChange={e => setOfficialFoto(e.target.files[0])} />
              </div>
              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan Official</button>
                <button type="button" onClick={() => setShowOfficialForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}