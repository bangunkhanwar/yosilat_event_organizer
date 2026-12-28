import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import JurusPicker from '../components/JurusPicker';
import AtletSelect from '../components/AtletSelect';
import {
  ArrowLeft, Wallet, Users, ShieldCheck, Plus, ChevronDown,
  Trash2, UploadCloud, FileCheck2, Pencil, X, BarChart3,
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
  const [pembayaranList, setPembayaranList] = useState([]);
  const [rekeningList, setRekeningList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eventInfo, setEventInfo] = useState(null);
  const pendaftaranDibuka = eventInfo?.pendaftaran_dibuka === true;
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
  const [editingOfficialId, setEditingOfficialId] = useState(null);

  const [atletForm, setAtletForm] = useState({
    nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
    tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
    kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
  });

  const [isTanding, setIsTanding] = useState(true);
  const [isJurus, setIsJurus] = useState(false);
  const [atletFiles, setAtletFiles] = useState({});
  const [editingAtletIds, setEditingAtletIds] = useState(null);

  const [officialForm, setOfficialForm] = useState({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });
  const [officialFoto, setOfficialFoto] = useState(null);

  const [buktiFiles, setBuktiFiles] = useState({});
  const [pilihBayar, setPilihBayar] = useState([]);

  const muatData = async () => {
    try {
      setLoading(true);
      const [atletRes, officialRes, pembayaranRes, usiaRes, kelasRes, jurusRes, rekeningRes, eventRes] = await Promise.all([
        api.get(`/me/event-kontingen/${ekId}/atlet`),
        api.get(`/me/event-kontingen/${ekId}/official`),
        api.get(`/me/event-kontingen/${ekId}/pembayaran`),
        api.get('/master/kategori-usia'),
        api.get('/master/kelas-tanding'),
        api.get('/master/kategori-jurus'),
        api.get('/master/rekening'),
        api.get('/me/event-kontingen'),
      ]);
      setAtletList(atletRes.data.atlet);
      setOfficialList(officialRes.data.official);
      setPembayaranList(pembayaranRes.data.pembayaran || []);
      setKategoriUsiaList(usiaRes.data.kategoriUsia);
      setKelasTandingList(kelasRes.data.kelasTanding);
      setKategoriJurusList(jurusRes.data.kategoriJurus);
      setRekeningList(rekeningRes.data.rekening || []);

      const currentEvent = (eventRes.data.eventKontingen || []).find(
        (event) => event.id === ekId
      );

      if (!currentEvent) {
        throw new Error('Event tidak ditemukan.');
      }

      setEventInfo(currentEvent);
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

  const toggleJurus = (id) => {
    const cur = atletForm.kategori_jurus_id || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setAtletForm({ ...atletForm, kategori_jurus_id: next });
  };

  const semuaJurusDipilih = kategoriJurusList.length > 0 && (atletForm.kategori_jurus_id || []).length === kategoriJurusList.length;

  const togglePilihSemuaJurus = () => {
    const next = semuaJurusDipilih ? [] : kategoriJurusList.map((j) => j.id);
    setAtletForm({ ...atletForm, kategori_jurus_id: next });
  };

  const tambahAtlet = async (e) => {
    e.preventDefault();
    setError('');

    if (!pendaftaranDibuka) {
      setError('Pendaftaran atlet baru sudah ditutup.');
      return;
    }

    if (!isTanding && !isJurus) {
      setError('Pilih minimal satu kategori: Tanding atau Jurus.');
      return;
    }
    if (isTanding && !atletForm.kelas_tanding_id) {
      setError('Pilih Kelas Tanding terlebih dahulu.');
      return;
    }
    if (isJurus && (!atletForm.kategori_jurus_id || atletForm.kategori_jurus_id.length === 0)) {
      setError('Pilih minimal satu Kategori Jurus.');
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
          (atletForm.kategori_jurus_id || []).forEach((id) => formData.append('kategori_jurus_id', id));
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
        kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
      });
      setAtletFiles({});
      setIsTanding(true);
      setIsJurus(false);
      setShowAtletForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambah atlet');
      return;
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


  const editAtlet = (a) => {
    setAtletForm({
      nama_lengkap: a.nama_lengkap || '',
      nik: a.nik || '',
      jenis_kelamin: a.jenis_kelamin || 'PUTRA',
      tempat_lahir: a.tempat_lahir || '',
      tanggal_lahir: (a.tanggal_lahir || '').slice(0, 10),
      tinggi_badan: a.tinggi_badan ?? '',
      berat_badan: a.berat_badan ?? '',
      no_telp: a.no_telp || '',
      email: a.email || '',
      daftar: a.daftar || 'PEMULA',
      kategori_usia_id: a.kategori_usia_id || '',
      kelas_tanding_id: a.kelas_tanding_id || '',
      kategori_jurus_id: [],
    });
    setAtletFiles({});
    setIsTanding((a.jenisGabungan || []).includes('TANDING'));
    setIsJurus((a.jenisGabungan || []).includes('JURUS'));
    setEditingAtletIds(a.ids);
    setShowAtletForm(true);
  };

  const updateAtlet = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const formData = new FormData();
      formData.append('nama_lengkap', atletForm.nama_lengkap);
      formData.append('nik', atletForm.nik);
      formData.append('jenis_kelamin', atletForm.jenis_kelamin);
      formData.append('tempat_lahir', atletForm.tempat_lahir);
      formData.append('tanggal_lahir', atletForm.tanggal_lahir);
      formData.append('tinggi_badan', atletForm.tinggi_badan);
      formData.append('berat_badan', atletForm.berat_badan);
      formData.append('no_telp', atletForm.no_telp || '');
      formData.append('email', atletForm.email || '');
      formData.append('daftar', atletForm.daftar);
      editingAtletIds.forEach((id) => formData.append('atletIds', id));
      if (atletFiles.pas_foto) formData.append('pas_foto', atletFiles.pas_foto);
      if (atletFiles.kartu_keluarga) formData.append('kartu_keluarga', atletFiles.kartu_keluarga);
      if (atletFiles.ktp) formData.append('ktp', atletFiles.ktp);

      await api.put(`/me/event-kontingen/${ekId}/atlet`, formData);

      await muatData();
      setAtletForm({
        nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
        tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
        kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
      });
      setAtletFiles({});
      setIsTanding(true);
      setIsJurus(false);
      setEditingAtletIds(null);
      setShowAtletForm(false);
      tampilkanNotif('Data atlet berhasil diperbarui.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memperbarui atlet');
    }
  };

  const editOfficial = (o) => {
    setOfficialForm({ nama_lengkap: o.nama_lengkap, jenis_kelamin: o.jenis_kelamin, jabatan: o.jabatan });
    setOfficialFoto(null);
    setEditingOfficialId(o.id);
    setShowOfficialForm(true);
  };

  const tambahOfficial = async (e) => {
    e.preventDefault();

    if (!editingOfficialId && !pendaftaranDibuka) {
      setError('Pendaftaran official baru sudah ditutup.');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('nama_lengkap', officialForm.nama_lengkap);
      formData.append('jenis_kelamin', officialForm.jenis_kelamin);
      formData.append('jabatan', officialForm.jabatan);
      if (officialFoto) formData.append('foto', officialFoto);
      if (editingOfficialId) {
        await api.put(`/me/event-kontingen/${ekId}/official/${editingOfficialId}`, formData);
      } else {
        await api.post(`/me/event-kontingen/${ekId}/official`, formData);
      }
      muatData();
      setOfficialForm({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });
      setOfficialFoto(null);
      setEditingOfficialId(null);
      setShowOfficialForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan official');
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

  // Kelompokkan atlet berdasarkan NIK + nama (1 orang TANDING + JURUS = beberapa baris)
  const atletGroups = Object.values(
    atletList.reduce((acc, a) => {
      const key = `${a.nik}-${a.nama_lengkap}`;
      if (!acc[key]) {
        acc[key] = { ...a, groupKey: key, ids: [a.id], jenisGabungan: [a.jenis_tanding_jurus], sudahBayar: !!a.pembayaran_id };
      } else {
        acc[key].ids.push(a.id);
        acc[key].jenisGabungan.push(a.jenis_tanding_jurus);
        if (a.kode_kelas) {
          acc[key].kode_kelas = a.kode_kelas;
          acc[key].kelas_tanding_id = a.kelas_tanding_id;
        }
        if (a.kategori_jurus_nama) acc[key].kategori_jurus_nama = a.kategori_jurus_nama;
        acc[key].sudahBayar = acc[key].sudahBayar && !!a.pembayaran_id;
      }
      return acc;
    }, {})
  );

  const belumBayarGroups = atletGroups.filter((g) => !g.sudahBayar);
  const semuaBelumBayarDipilih = belumBayarGroups.length > 0 && pilihBayar.length === belumBayarGroups.length;

  const togglePilihBayar = (key) => {
    setPilihBayar((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const togglePilihSemuaBelumBayar = () => {
    setPilihBayar(semuaBelumBayarDipilih ? [] : belumBayarGroups.map((g) => g.groupKey));
  };

  const buatTagihan = async () => {
    if (pilihBayar.length === 0) { setError('Pilih minimal satu atlet.'); return; }
    const ids = atletGroups.filter((g) => pilihBayar.includes(g.groupKey)).flatMap((g) => g.ids);
    try {
      await api.post(`/me/event-kontingen/${ekId}/pembayaran`, { atletIds: ids });
      setPilihBayar([]);
      await muatData();
      tampilkanNotif('Tagihan berhasil dibuat.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal membuat tagihan');
    }
  };

  const uploadBukti = async (id) => {
    const file = buktiFiles[id];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('bukti_transfer', file);
      await api.post(`/me/event-kontingen/${ekId}/pembayaran/${id}/bukti-transfer`, formData);
      setBuktiFiles((prev) => { const n = { ...prev }; delete n[id]; return n; });
      await muatData();
      tampilkanNotif('Bukti transfer diunggah.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal upload');
    }
  };

  const hapusTagihan = async (id) => {
    if (!confirm('Batalkan tagihan ini? Atlet akan kembali ke status belum bayar.')) return;
    try {
      await api.delete(`/me/event-kontingen/${ekId}/pembayaran/${id}`);
      await muatData();
      tampilkanNotif('Tagihan dibatalkan.');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal membatalkan');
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

        {eventInfo && !pendaftaranDibuka && (
          <div
            role="status"
            className="kartu border-yosilat-gold/30 p-4 mb-6 text-sm text-white/65"
          >
            <strong className="block text-yosilat-gold mb-1">
              {eventInfo.event_selesai
                ? 'Event telah selesai'
                : 'Pendaftaran tidak tersedia'}
            </strong>
            Pendaftaran atlet dan official baru ditutup.
            Riwayat pendaftaran dan pembayaran tetap dapat diakses.
          </div>
        )}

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

        {/* Rekap Pendaftaran */}
        <div className="kartu p-5 sm:p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={18} className="text-yosilat-gold" />
            <h2 className="font-display uppercase text-xl tracking-wide">Rekap Pendaftaran</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
              <p className="text-2xl font-bold text-white">{atletGroups.length}</p>
              <p className="text-[10px] text-white/50 font-mono uppercase">Atlet</p>
            </div>
            <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
              <p className="text-2xl font-bold text-white">{officialList.length}</p>
              <p className="text-[10px] text-white/50 font-mono uppercase">Official</p>
            </div>
            <div className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-4 col-span-2">
              <p className="text-lg font-bold text-yosilat-gold">
                Rp {pembayaranList.filter(p => p.status !== 'ditolak').reduce((s, p) => s + Number(p.jumlah_tagihan || 0), 0).toLocaleString()}
              </p>
              <p className="text-[10px] text-white/50 font-mono uppercase">Total Tagihan</p>
            </div>
          </div>
        </div>

        {/* Pembayaran */}
        <div className="kartu p-5 sm:p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Wallet size={18} className="text-yosilat-gold" />
            <h2 className="font-display uppercase text-xl tracking-wide">Pembayaran</h2>
          </div>

          {/* Info Rekening */}
          {rekeningList.length > 0 && (
            <div className="mb-5 pb-5 border-b border-yosilat-garis space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">Transfer ke</p>
              {rekeningList.map((r) => (
                <div key={r.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-yosilat-black/40 border border-yosilat-garis rounded-lg px-4 py-3 gap-1">
                  <div>
                    <p className="text-sm font-bold text-white">{r.bank}</p>
                    <p className="text-xs text-white/45">{r.atas_nama}</p>
                  </div>
                  <p className="font-mono text-sm text-yosilat-gold tracking-wider">{r.nomor_rekening}</p>
                </div>
              ))}
            </div>
          )}

          {/* Buat Tagihan Baru */}
          {belumBayarGroups.length > 0 && (
            <div className="mb-5 pb-5 border-b border-yosilat-garis">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-yosilat-gold">
                  <input type="checkbox" checked={semuaBelumBayarDipilih} onChange={togglePilihSemuaBelumBayar} className="accent-yosilat-gold" />
                  Pilih Semua Atlet Belum Bayar
                </label>
                <button onClick={buatTagihan} disabled={pilihBayar.length === 0} className="btn btn-emas btn-kecil disabled:opacity-40">
                  Lakukan Pembayaran ({pilihBayar.length})
                </button>
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {belumBayarGroups.map((g) => (
                  <label key={g.groupKey} className="flex items-center gap-2 cursor-pointer text-sm text-white/80 hover:text-white py-1">
                    <input type="checkbox" checked={pilihBayar.includes(g.groupKey)} onChange={() => togglePilihBayar(g.groupKey)} className="accent-yosilat-gold shrink-0" />
                    <span className="truncate">{g.nama_lengkap}</span>
                    <span className="text-xs text-white/40 font-mono shrink-0">
                      {g.jenisGabungan.length > 1 ? 'TANDING + JURUS' : g.jenisGabungan[0]}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Daftar Kwitansi */}
          {pembayaranList.length === 0 ? (
            <p className="text-white/35 text-sm">Belum ada tagihan.</p>
          ) : (
            <div className="space-y-3">
              {pembayaranList.map((p) => (
                <div key={p.id} className="bg-yosilat-surface border border-yosilat-garis rounded-xl p-3.5">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <span className="font-mono text-xs text-white/50">Tagihan</span>
                    <span className="font-display text-lg text-yosilat-gold">
                      Rp {Number(p.jumlah_tagihan).toLocaleString()}
                    </span>
                    <span className={`badge ${badgeKelas(p.status)}`}>{p.status}</span>
                  </div>
                  {p.status === 'menunggu_pembayaran' && (
                    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center pt-2 border-t border-yosilat-garis">
                      <FileField label="Bukti Transfer" file={buktiFiles[p.id]} onChange={(e) => setBuktiFiles({ ...buktiFiles, [p.id]: e.target.files[0] })} />
                      <button onClick={() => uploadBukti(p.id)} className="btn btn-emas btn-kecil shrink-0 inline-flex items-center gap-2">
                        <FileCheck2 size={16} /> Upload
                      </button>
                      <button onClick={() => hapusTagihan(p.id)} className="btn btn-garis btn-kecil shrink-0 inline-flex items-center gap-2">
                        <Trash2 size={14} /> Batal
                      </button>
                    </div>
                  )}
                  {p.status === 'menunggu_konfirmasi' && (
                    <p className="text-xs text-white/40 pt-2 border-t border-yosilat-garis">Menunggu verifikasi admin.</p>
                  )}
                  {p.status === 'selesai' && (
                    <div className="text-xs text-yosilat-hijau pt-2 border-t border-yosilat-garis flex items-center justify-between gap-2">
                      <span>Pembayaran diverifikasi.{p.nomor_kwitansi ? ` No. Kwitansi: ${p.nomor_kwitansi}` : ''}</span>
                      {p.nomor_kwitansi && (
                        <button onClick={() => navigate(`/kwitansi/${p.id}`)} className="btn btn-garis btn-kecil">Lihat Kwitansi</button>
                      )}
                    </div>
                  )}
                  {p.status === 'ditolak' && (
                    <p className="text-xs text-yosilat-merah pt-2 border-t border-yosilat-garis">
                      Ditolak. {p.catatan_admin ? `Catatan: ${p.catatan_admin}` : 'Atlet dapat dibayar ulang.'}
                    </p>
                  )}
                </div>
              ))}
            </div>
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
              disabled={!pendaftaranDibuka}
              title={pendaftaranDibuka ? 'Tambah atlet' : 'Pendaftaran ditutup'}
              onClick={() => {
                setEditingAtletIds(null);
                setAtletForm({
                  nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
                  tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
                  kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
                });
                setAtletFiles({});
                setIsTanding(true);
                setIsJurus(false);
                setShowAtletForm((s) => !s);
              }}
              className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
            >
              <Plus size={16} className={`transition-transform ${showAtletForm ? 'rotate-45' : ''}`} />
              Tambah
            </button>
          </div>

            <div className="space-y-2 mb-2">
            {atletGroups.map((a) => (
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
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => editAtlet(a)} className="text-yosilat-gold hover:text-white transition-colors">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => hapusAtlet(a.ids)} className="text-yosilat-merah hover:text-red-300 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
            {atletList.length === 0 && <p className="text-white/35 text-sm">Belum ada atlet ditambahkan.</p>}
          </div>

          {showAtletForm && (editingAtletIds || pendaftaranDibuka) && (
            <div className="fixed inset-0 bg-black/70 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto">
              <div className="kartu p-5 sm:p-6 w-full max-w-2xl shadow-kuat my-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display uppercase text-lg tracking-wide text-yosilat-gold">{editingAtletIds ? 'Edit Atlet' : 'Tambah Atlet'}</h3>
                  <button type="button" onClick={() => { setShowAtletForm(false); setEditingAtletIds(null); }} className="text-white/50 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                {error && (
                  <p role="alert" className="text-yosilat-merah text-sm mb-3">
                    {error}
                  </p>
                )}
                <form onSubmit={(e) => (editingAtletIds ? updateAtlet(e) : tambahAtlet(e))} className="grid grid-cols-1 sm:grid-cols-2 gap-4 field max-h-[70vh] overflow-y-auto pr-1">
              <div><label>Nama Lengkap</label><input required value={atletForm.nama_lengkap} onChange={e => setAtletForm({...atletForm, nama_lengkap: e.target.value})} /></div>
              <div><label>NIK</label><input required value={atletForm.nik} onChange={e => setAtletForm({...atletForm, nik: e.target.value})} /></div>
              <div>
                <label>Jenis Kelamin</label>
                <select value={atletForm.jenis_kelamin} onChange={e => setAtletForm({...atletForm, jenis_kelamin: e.target.value, kelas_tanding_id: ''})}>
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
              <div className="sm:col-span-2">
                <AtletSelect
                  id="atlet-kategori-usia"
                  label="Kategori Usia"
                  value={atletForm.kategori_usia_id}
                  onChange={(value) => setAtletForm((prev) => ({
                    ...prev,
                    kategori_usia_id: value,
                    kelas_tanding_id: '',
                  }))}
                  options={kategoriUsiaList.map((u) => ({
                    value: u.id,
                    label: u.nama,
                    description: `${Number(u.usia_min)}–${Number(u.usia_maks)} tahun`,
                  }))}
                  placeholder="Pilih atau cari kategori usia..."
                  disabled={Boolean(editingAtletIds)}
                  hint={editingAtletIds
                    ? 'Kategori usia dihitung kembali saat data disimpan.'
                    : 'Pilih kategori usia untuk memfilter kelas tanding.'}
                />
              </div>

              {editingAtletIds && (
                <div className="sm:col-span-2 text-xs text-white/50 bg-yosilat-surface border border-yosilat-garis rounded-lg p-3">
                  Kategori Tanding/Jurus tidak dapat diubah saat edit. Untuk mengubah kategori, hapus atlet lalu daftarkan ulang.
                </div>
              )}

              {/* Toggle Tanding / Jurus */}
              {!editingAtletIds && (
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
              )}

              {isTanding && (
                <div className="sm:col-span-2">
                  <AtletSelect
                    id="atlet-kelas-tanding"
                    label="Kelas Tanding"
                    value={atletForm.kelas_tanding_id}
                    onChange={(value) => setAtletForm((prev) => ({
                      ...prev,
                      kelas_tanding_id: value,
                    }))}
                    options={filteredKelas.map((k) => ({
                      value: k.id,
                      label: k.kode_kelas,
                      description: `${Number(k.bb_min)}–${Number(k.bb_max)} kg`,
                    }))}
                    placeholder="Pilih atau cari kelas tanding..."
                    disabled={
                      Boolean(editingAtletIds) || !atletForm.kategori_usia_id
                    }
                    hint={editingAtletIds
                      ? 'Kelas dihitung kembali sesuai usia, jenis kelamin, dan berat badan saat disimpan.'
                      : !atletForm.kategori_usia_id
                        ? 'Pilih kategori usia terlebih dahulu.'
                        : ''}
                  />
                </div>
              )}

              {!editingAtletIds && isJurus && (
                <JurusPicker
                  options={kategoriJurusList}
                  value={atletForm.kategori_jurus_id || []}
                  onChange={(ids) => setAtletForm((prev) => ({
                    ...prev,
                    kategori_jurus_id: ids,
                  }))}
                />
              )}

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-1">
                <FileField label="Pas Foto" file={atletFiles.pas_foto} onChange={e => setAtletFiles({...atletFiles, pas_foto: e.target.files[0]})} />
                <FileField label="Kartu Keluarga" file={atletFiles.kartu_keluarga} onChange={e => setAtletFiles({...atletFiles, kartu_keluarga: e.target.files[0]})} />
                <FileField label="KTP" file={atletFiles.ktp} onChange={e => setAtletFiles({...atletFiles, ktp: e.target.files[0]})} />
              </div>

              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">{editingAtletIds ? 'Update Atlet' : 'Simpan Atlet'}</button>
                <button type="button" onClick={() => { setShowAtletForm(false); setEditingAtletIds(null); }} className="btn btn-garis flex-1">Batal</button>
              </div>
                </form>
              </div>
            </div>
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
              disabled={!pendaftaranDibuka}
              title={pendaftaranDibuka ? 'Tambah official' : 'Pendaftaran ditutup'}
              onClick={() => setShowOfficialForm((s) => !s)}
              className="btn btn-emas btn-kecil inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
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
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => editOfficial(o)} className="text-yosilat-gold hover:text-white transition-colors">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => hapusOfficial(o.id)} className="text-yosilat-merah hover:text-red-300 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
            {officialList.length === 0 && <p className="text-white/35 text-sm">Belum ada official ditambahkan.</p>}
          </div>

          {showOfficialForm && (editingOfficialId || pendaftaranDibuka) && (
            <div className="fixed inset-0 bg-black/70 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto">
              <div className="kartu p-5 sm:p-6 w-full max-w-md shadow-kuat my-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display uppercase text-lg tracking-wide text-yosilat-gold">{editingOfficialId ? 'Edit Official' : 'Tambah Official'}</h3>
                  <button type="button" onClick={() => { setShowOfficialForm(false); setEditingOfficialId(null); setOfficialForm({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' }); }} className="text-white/50 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <form onSubmit={tambahOfficial} className="grid grid-cols-1 sm:grid-cols-2 gap-4 field">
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
                <button type="submit" className="btn btn-emas flex-1">{editingOfficialId ? 'Update Official' : 'Simpan Official'}</button>
                <button type="button" onClick={() => { setShowOfficialForm(false); setEditingOfficialId(null); setOfficialForm({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' }); }} className="btn btn-garis flex-1">Batal</button>
              </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
