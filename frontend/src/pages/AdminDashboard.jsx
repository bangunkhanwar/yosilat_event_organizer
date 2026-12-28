import { useEffect, useState, useRef } from 'react';
import {
  LogOut, ShieldCheck, Calendar, MapPin, Users, ChevronRight,
  PlusCircle, Edit3, Trash2, Download, Eye, Menu, X, ChevronDown, Check, FileCheck2, ImageOff, Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import JurusPicker from '../components/JurusPicker';
import AtletSelect from '../components/AtletSelect';
import { useAuth } from '../context/AuthContext';


function useAdminViewState(key, fallback, allowedValues) {
  const storageKey = `yosilat-admin-view:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(storageKey));
      const validType = Array.isArray(fallback)
        ? Array.isArray(saved) && saved.every((item) => typeof item === 'string')
        : typeof saved === typeof fallback;

      if (!validType) return fallback;
      if (
        typeof fallback === 'number'
        && (!Number.isSafeInteger(saved) || saved < 1)
      ) {
        return fallback;
      }
      if (allowedValues && !allowedValues.includes(saved)) return fallback;

      return saved;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {}
  }, [storageKey, value]);

  return [value, setValue];
}

function useAdminPage(key, total, perPage = 10) {
  const [requestedPage, setPage] = useAdminViewState(key, 1);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  return [Math.min(requestedPage, totalPages), setPage];
}

const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout, profile } = useAuth();
  const [activeTab, setActiveTab] = useAdminViewState(
    'activeTab',
    'events',
    ['events', 'kontingen', 'atlet', 'official', 'master', 'rekening']
  );
  const [mobileTabOpen, setMobileTabOpen] = useState(false);

  const [summary, setSummary] = useState({ events: 0, kontingen: 0, atlet: 0, official: 0 });

  useEffect(() => {
    async function fetchSummary() {
      try {
        const [evRes, kRes, aRes, oRes] = await Promise.all([
          api.get('/admin/events'),
          api.get('/admin/kontingen'),
          api.get('/admin/atlet-summary'),
          api.get('/admin/official-summary'),
        ]);
        setSummary({
          events: evRes.data.events.length,
          kontingen: kRes.data.kontingen.length,
          atlet: aRes.data.total || 0,
          official: oRes.data.total || 0,
        });
      } catch (e) { /* ignore */ }
    }
    fetchSummary();
  }, []);

  const tabs = [
    { key: 'events', label: 'Event', icon: Calendar },
    { key: 'kontingen', label: 'Kontingen', icon: ShieldCheck },
    { key: 'atlet', label: 'Atlet', icon: Users },
    { key: 'official', label: 'Official', icon: ShieldCheck },
    { key: 'master', label: 'Master', icon: Edit3 },
    { key: 'rekening', label: 'Rekening', icon: Wallet },
  ];

  return (
    <div className="relative min-h-screen bg-yosilat-black text-white overflow-hidden">
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />

      <div className="relative z-10 px-4 py-6 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-start justify-between mb-8 gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-[1.5px] uppercase text-yosilat-gold/60 mb-1">Admin</p>
              <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wide">Panel Admin</h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline text-sm text-white/50 font-mono">{profile?.email}</span>
              <button
                onClick={() => { logout(); navigate('/admin/login'); }}
                className="inline-flex items-center gap-2 text-sm font-bold text-yosilat-merah/90 hover:text-yosilat-merah bg-yosilat-merah/10 sm:bg-transparent p-2.5 sm:p-0 rounded-full sm:rounded-none transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Keluar</span>
              </button>
              <button
                className="sm:hidden p-2.5 rounded-full bg-yosilat-surface text-yosilat-gold"
                onClick={() => setMobileTabOpen(!mobileTabOpen)}
              >
                {mobileTabOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Panel navigasi mobile (hamburger) */}
          {mobileTabOpen && (
            <div className="sm:hidden mb-6 bg-yosilat-surface border border-yosilat-garis rounded-xl p-4">
              <p className="text-xs text-white/40 mb-3 font-mono uppercase tracking-wider">Menu Admin</p>
              <div className="flex flex-col gap-2">
                {tabs.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => { setActiveTab(key); setMobileTabOpen(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === key
                        ? 'bg-yosilat-gold text-black'
                        : 'bg-yosilat-black/50 text-white/70 hover:bg-yosilat-gold/10'
                    }`}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Kartu Ringkasan */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {[
              { label: 'Event', value: summary.events, icon: Calendar },
              { label: 'Kontingen', value: summary.kontingen, icon: ShieldCheck },
              { label: 'Atlet', value: summary.atlet, icon: Users },
              { label: 'Official', value: summary.official, icon: ShieldCheck },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="kartu p-4 flex items-center gap-3">
                <div className="p-2 rounded-lg bg-yosilat-gold/10 text-yosilat-gold">
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-xl font-bold text-white">{value}</p>
                  <p className="text-[10px] text-white/50 font-mono uppercase tracking-wider">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tab Navigation Desktop */}
          <div className="hidden sm:flex flex-wrap gap-2 mb-8 border-b border-yosilat-garis pb-3">
            {tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === key
                    ? 'bg-yosilat-gold text-black'
                    : 'bg-yosilat-surface text-white/60 hover:text-white hover:bg-yosilat-gold/10'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>

          {/* Konten Tab */}
          {activeTab === 'events' && <EventsTab navigate={navigate} />}
          {activeTab === 'kontingen' && <KontingenTab />}
          {activeTab === 'atlet' && <AtletTab />}
          {activeTab === 'official' && <OfficialTab />}
          {activeTab === 'master' && <MasterTab />}
          {activeTab === 'rekening' && <RekeningTab />}
        </div>
      </div>
    </div>
  );
}

// ===================== TAB EVENTS =====================
function MultiSelectDropdown({ label, options, selected, onChange, placeholder = 'Pilih...' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allSelected = options.length > 0 && selected.length === options.length;

  const toggleOption = (value) => {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };

  const toggleAll = () => {
    onChange(allSelected ? [] : options.map((o) => o.value));
  };

  const labelText =
    selected.length === 0
      ? placeholder
      : selected.length === options.length
      ? `Semua ${label}`
      : `${selected.length} ${label} dipilih`;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between gap-2 w-full sm:w-52 p-3 rounded-lg bg-yosilat-surface border border-yosilat-garis text-sm text-left hover:border-yosilat-gold/40 transition-colors"
      >
        <span className={selected.length === 0 ? 'text-white/40' : 'text-white'}>{labelText}</span>
        <ChevronDown size={16} className={`text-white/40 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full sm:w-64 max-h-64 overflow-y-auto kartu p-2 shadow-kuat">
          {options.length === 0 && <p className="text-white/35 text-xs px-3 py-2">Tidak ada pilihan.</p>}
          {options.length > 0 && (
            <>
              <button
                type="button"
                onClick={toggleAll}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm hover:bg-yosilat-gold/10 transition-colors font-bold"
              >
                <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${allSelected ? 'bg-yosilat-gold border-yosilat-gold' : 'border-white/25'}`}>
                  {allSelected && <Check size={12} className="text-yosilat-black" />}
                </span>
                Pilih Semua
              </button>
              <hr className="border-yosilat-garis my-1" />
            </>
          )}
          {options.map((o) => {
            const checked = selected.includes(o.value);
            return (
              <button
                type="button"
                key={o.value}
                onClick={() => toggleOption(o.value)}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm hover:bg-yosilat-gold/10 transition-colors text-left"
              >
                <span className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${checked ? 'bg-yosilat-gold border-yosilat-gold' : 'border-white/25'}`}>
                  {checked && <Check size={12} className="text-yosilat-black" />}
                </span>
                <span className="text-white/85 truncate">{o.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BerkasIcon({ url, title }) {
  if (!url) {
    return <span title={`${title} — belum diunggah`} className="text-white/15"><ImageOff size={14} /></span>;
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" title={title} className="text-yosilat-gold/70 hover:text-yosilat-gold transition-colors">
      <FileCheck2 size={14} />
    </a>
  );
}

function Pagination({ page, total, perPage = 10, onPage }) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  return (
    <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-yosilat-garis/40">
      <span className="text-xs text-white/40 font-mono">Hal {page} / {totalPages} · {total} data</span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn btn-garis btn-kecil disabled:opacity-40">Sebelumnya</button>
        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="btn btn-emas btn-kecil disabled:opacity-40">Berikutnya</button>
      </div>
    </div>
  );
}

function EventsTab({ navigate }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    nama: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '', tanggal_penutupan_pendaftaran: '',
    lokasi: '', biaya_tanding: '', biaya_jurus: '', status: 'draft',
  });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useAdminPage('events.page', events.length);

  const fetchEvents = async () => {
    try {
      const res = await api.get('/admin/events');
      setEvents(res.data.events);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/events/${editingId}`, form);
      } else {
        await api.post('/admin/events', form);
      }
      fetchEvents();
      setShowForm(false);
      setEditingId(null);
      setForm({
        nama: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '',
        lokasi: '', biaya_tanding: '', biaya_jurus: '', status: 'draft',
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan event');
    }
  };

  const handleEdit = (ev) => {
    setForm({
      nama: ev.nama, deskripsi: ev.deskripsi || '', tanggal_mulai: ev.tanggal_mulai || '',
      tanggal_selesai: ev.tanggal_selesai || '', lokasi: ev.lokasi || '',
      tanggal_penutupan_pendaftaran: ev.tanggal_penutupan_pendaftaran || '',
      biaya_tanding: ev.biaya_tanding, biaya_jurus: ev.biaya_jurus, status: ev.status,
    });
    setEditingId(ev.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus event ini?')) return;
    await api.delete(`/admin/events/${id}`);
    fetchEvents();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display uppercase text-xl tracking-wide">Daftar Event</h2>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setForm({
              nama: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '',
              lokasi: '', biaya_tanding: '', biaya_jurus: '', status: 'draft',
            });
          }}
          className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
        >
          <PlusCircle size={16} /> Tambah
        </button>
      </div>

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="kartu p-6 sm:p-8 w-full max-w-lg shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              {editingId ? 'Edit Event' : 'Tambah Event'}
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="field sm:col-span-2">
                <label>Nama Event</label>
                <input required placeholder="cth. Kejuaraan Nasional" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />
              </div>
              <div className="field sm:col-span-2">
                <label>Deskripsi</label>
                <input placeholder="Deskripsi singkat" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} />
              </div>
              <div className="field">
                <label>Tanggal Mulai</label>

                <input
                  type="date"
                  required={form.status === 'publish'}
                  value={form.tanggal_mulai}
                  max={form.tanggal_selesai || undefined}
                  onClick={(e) => {
                    if (typeof e.currentTarget.showPicker === 'function') {
                      e.currentTarget.showPicker();
                    }
                  }}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      tanggal_mulai: e.target.value,
                    })
                  }
                />
              </div>

              <div className="field">
                <label>Tanggal Selesai</label>

                <input
                  type="date"
                  required={form.status === 'publish'}
                  value={form.tanggal_selesai}
                  min={form.tanggal_mulai || undefined}
                  onClick={(e) => {
                    if (typeof e.currentTarget.showPicker === 'function') {
                      e.currentTarget.showPicker();
                    }
                  }}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      tanggal_selesai: e.target.value,
                    })
                  }
                />
              </div>
              <div className="field sm:col-span-2">
                <label>Penutupan Pendaftaran</label>
                <input
                  type="date"
                  required={form.status === 'publish'}
                  value={form.tanggal_penutupan_pendaftaran}
                  max={form.tanggal_selesai || form.tanggal_mulai || undefined}
                  onChange={(e) => setForm({
                    ...form,
                    tanggal_penutupan_pendaftaran: e.target.value,
                  })}
                />
                <p className="text-xs text-white/45 mt-2">
                  Pendaftaran ditutup setelah pukul 23.59 WIB pada tanggal ini.
                </p>
              </div>

              <div className="field">
                <label>Lokasi</label>
                <input placeholder="Kota / Venue" value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} />
              </div>
              <div className="field">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white">
                  <option value="draft">Draft</option>
                  <option value="publish">Publish</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>
              <div className="field">
                <label>Biaya Tanding</label>
                <input type="number" placeholder="0" value={form.biaya_tanding} onChange={(e) => setForm({ ...form, biaya_tanding: e.target.value })} />
              </div>
              <div className="field">
                <label>Biaya Jurus</label>
                <input type="number" placeholder="0" value={form.biaya_jurus} onChange={(e) => setForm({ ...form, biaya_jurus: e.target.value })} />
              </div>
              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabel Event */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
              <th className="p-3 text-left">Nama</th>
              <th className="p-3 text-left">Tanggal</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Biaya</th>
              <th className="p-3 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {events.slice((page - 1) * 10, page * 10).map((ev) => (
              <tr key={ev.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                <td className="p-3 font-medium text-white">{ev.nama}</td>
                <td className="p-3 text-white/50 text-xs">
                  {ev.tanggal_mulai} – {ev.tanggal_selesai}
                  <div className="text-yosilat-gold/65 mt-1">
                    Tutup daftar: {ev.tanggal_penutupan_pendaftaran || 'Belum diatur'}
                  </div>
                </td>
                <td className="p-3">
                  <span className={`badge ${badgeKelas(ev.status)}`}>{ev.status}</span>
                </td>
                <td className="p-3 text-white/60 text-xs">
                  Tanding: Rp{Number(ev.biaya_tanding).toLocaleString()}<br />
                  Jurus: Rp{Number(ev.biaya_jurus).toLocaleString()}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEdit(ev)} className="text-yosilat-gold hover:text-white transition-colors" title="Edit">
                      <Edit3 size={16} />
                    </button>
                    <button onClick={() => handleDelete(ev.id)} className="text-yosilat-merah hover:text-red-300 transition-colors" title="Hapus">
                      <Trash2 size={16} />
                    </button>
                    <button
                      onClick={() => navigate(`/admin/event/${ev.id}`)}
                      className="text-blue-400 hover:text-blue-300 transition-colors"
                      title="Kelola Kontingen"
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && (
          <p className="text-center text-white/35 py-8">Belum ada event. Klik tombol “Tambah” untuk membuat.</p>
        )}
        <Pagination page={page} total={events.length} perPage={10} onPage={setPage} />
      </div>
    </div>
  );
}

// ===================== TAB KONTINGEN =====================
function KontingenTab() {
  const [kontingenList, setKontingenList] = useState([]);
  const [form, setForm] = useState({ nama_kontingen: '', no_telp: '', alamat: '', email: '' });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [page, setPage] = useAdminPage('kontingen.page', kontingenList.length);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: '',
    nama_kontingen: '',
    no_telp: '',
    alamat: '',
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/kontingen', createForm);
      fetch();
      setShowCreateForm(false);
      setCreateForm({ email: '', nama_kontingen: '', no_telp: '', alamat: '' });
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal membuat kontingen');
    }
  };

  const fetch = async () => {
    try {
      const res = await api.get('/admin/kontingen');
      setKontingenList(res.data.kontingen);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin/kontingen/${editingId}`, form);
      } else {
        alert('Admin tidak dapat membuat kontingen baru. Hanya edit/hapus.');
        return;
      }
      fetch();
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan');
    }
  };

  const handleEdit = (k) => {
    setForm({
      nama_kontingen: k.nama_kontingen,
      no_telp: k.no_telp,
      alamat: k.alamat,
      email: k.user_email || '',
    });
    setEditingId(k.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus kontingen ini?')) return;
    try {
      await api.delete(`/admin/kontingen/${id}`);
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display uppercase text-xl tracking-wide">Daftar Kontingen</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
        >
          <PlusCircle size={16} /> Tambah
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="kartu p-6 sm:p-8 w-full max-w-md shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">Edit Kontingen</h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="field">
                <label>Email Pemilik (Google)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="email@contoh.com"
                />
              </div>
              <div className="field">
                <label>Nama Kontingen</label>
                <input required value={form.nama_kontingen} onChange={(e) => setForm({ ...form, nama_kontingen: e.target.value })} />
              </div>
              <div className="field">
                <label>No. Telepon</label>
                <input required value={form.no_telp} onChange={(e) => setForm({ ...form, no_telp: e.target.value })} />
              </div>
              <div className="field">
                <label>Alamat</label>
                <textarea required rows={3} value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
              </div>
              <div className="flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreateForm && (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
        <div className="kartu p-6 sm:p-8 w-full max-w-md shadow-kuat">
          <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">Tambah Kontingen</h2>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div className="field">
              <label>Email Pemilik (Google)</label>
              <input
                required
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                placeholder="email@contoh.com"
              />
            </div>
            <div className="field">
              <label>Nama Kontingen</label>
              <input
                required
                value={createForm.nama_kontingen}
                onChange={(e) => setCreateForm({ ...createForm, nama_kontingen: e.target.value })}
              />
            </div>
            <div className="field">
              <label>No. Telepon</label>
              <input
                required
                value={createForm.no_telp}
                onChange={(e) => setCreateForm({ ...createForm, no_telp: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Alamat</label>
              <textarea
                required
                rows={3}
                value={createForm.alamat}
                onChange={(e) => setCreateForm({ ...createForm, alamat: e.target.value })}
              />
            </div>
            <div className="flex gap-3 mt-2">
              <button type="submit" className="btn btn-emas flex-1">Simpan</button>
              <button type="button" onClick={() => setShowCreateForm(false)} className="btn btn-garis flex-1">Batal</button>
            </div>
          </form>
        </div>
      </div>
    )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
              <th className="p-3 text-left">Nama</th>
              <th className="p-3 text-left">Telepon</th>
              <th className="p-3 text-left">Alamat</th>
              <th className="p-3 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {kontingenList.slice((page - 1) * 10, page * 10).map((k) => (
              <tr key={k.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                <td className="p-3 font-medium text-white">{k.nama_kontingen}</td>
                <td className="p-3 text-white/60 text-xs">{k.no_telp}</td>
                <td className="p-3 text-white/60 text-xs">{k.alamat}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEdit(k)} className="text-yosilat-gold hover:text-white transition-colors" title="Edit">
                      <Edit3 size={16} />
                    </button>
                    <button onClick={() => handleDelete(k.id)} className="text-yosilat-merah hover:text-red-300 transition-colors" title="Hapus">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {kontingenList.length === 0 && (
          <p className="text-center text-white/35 py-8">Belum ada kontingen terdaftar.</p>
        )}
        <Pagination page={page} total={kontingenList.length} perPage={10} onPage={setPage} />
      </div>
    </div>
  );
}

// ===================== TAB ATLET =====================
function AtletTab() {
  const [atletList, setAtletList] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventKontingenList, setEventKontingenList] = useState([]);
  const [selectedEvents, setSelectedEvents] = useAdminViewState('atlet.events', []);
  const [selectedEKs, setSelectedEKs] = useAdminViewState('atlet.kontingen', []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingAtletIds, setEditingAtletIds] = useState([]);
  const [kategoriJurusList, setKategoriJurusList] = useState([]);
  const [kategoriUsiaList, setKategoriUsiaList] = useState([]);
  const [kelasTandingList, setKelasTandingList] = useState([]);
  const [isTanding, setIsTanding] = useState(true);
  const [isJurus, setIsJurus] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useAdminPage('atlet.page', atletList.length);
  const [form, setForm] = useState({
    nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
    tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
    jenis_tanding_jurus: 'TANDING', kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
  });

  const fetchEvents = async () => {
    const res = await api.get('/admin/events');
    setEvents(res.data.events);
  };

    const fetchMasterAtlet = async () => {
      try {
        const [usia, kelas, jurus] = await Promise.all([
          api.get('/master/kategori-usia'),
          api.get('/master/kelas-tanding'),
          api.get('/master/kategori-jurus'),
        ]);
        setKategoriUsiaList(usia.data.kategoriUsia || []);
        setKelasTandingList(kelas.data.kelasTanding || []);
        setKategoriJurusList(jurus.data.kategoriJurus || []);
      } catch (err) {
        alert(err.response?.data?.message || 'Gagal memuat pilihan kategori atlet.');
      }
    };

  const filteredKelas = kelasTandingList.filter((kelas) =>
    Number(kelas.kategori_usia_id) === Number(form.kategori_usia_id)
    && kelas.gender === form.jenis_kelamin
    && Number(form.berat_badan) >= Number(kelas.bb_min)
    && Number(form.berat_badan) <= Number(kelas.bb_max)
  );

  const toggleJenis = (jenis) => {
    if (jenis === 'TANDING') setIsTanding((prev) => !prev);
    else setIsJurus((prev) => !prev);
  };



  const fetchEK = async (eventIds) => {
    if (!eventIds.length) { setEventKontingenList([]); return; }
    try {
      const results = await Promise.all(eventIds.map((id) => api.get(`/admin/events/${id}/kontingen`)));
      const merged = results.flatMap((r) => r.data.kontingen);
      const unique = merged.filter((v, i, a) => a.findIndex((t) => t.event_kontingen_id === v.event_kontingen_id) === i);
      setEventKontingenList(unique);
    } catch (err) { console.error(err); }
  };

  const fetchAtlet = async () => {
    if (!selectedEKs.length) { setAtletList([]); return; }
    try {
      const results = await Promise.all(selectedEKs.map((ekId) => api.get(`/admin/event-kontingen/${ekId}`)));
      const merged = results.flatMap((r, i) => {
        const ekId = selectedEKs[i];
        const ekInfo = eventKontingenList.find((ek) => ek.event_kontingen_id === ekId);
        return r.data.atlet.map((a) => ({ ...a, nama_kontingen: ekInfo?.nama_kontingen || r.data.eventKontingen?.nama_kontingen || '-' }));
      });
      setAtletList(merged);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchEvents(); fetchMasterAtlet(); }, []);
  useEffect(() => { fetchEK(selectedEvents); }, [selectedEvents]);
  useEffect(() => { fetchAtlet(); }, [selectedEKs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!editingId && selectedEKs.length !== 1) {
      alert('Pilih tepat satu kontingen sebelum menambah atlet.');
      return;
    }
    if (!isTanding && !isJurus) {
      alert('Pilih minimal satu kategori: Tanding atau Jurus.');
      return;
    }
    if (!form.kategori_usia_id) {
      alert('Pilih Kategori Usia terlebih dahulu.');
      return;
    }
    if (isTanding && !filteredKelas.some((kelas) =>
      String(kelas.id) === String(form.kelas_tanding_id)
    )) {
      alert('Pilih Kelas Tanding yang sesuai usia, jenis kelamin, dan berat badan.');
      return;
    }
    if (isJurus && !form.kategori_jurus_id.length) {
      alert('Pilih minimal satu Kategori Jurus.');
      return;
    }

    const dihapus = editingId
      ? atletList.filter((row) => editingAtletIds.includes(row.id)
        && ((row.jenis_tanding_jurus === 'TANDING' && !isTanding)
          || (row.jenis_tanding_jurus === 'JURUS' && !isJurus)))
      : [];

    if (dihapus.some((row) => row.pembayaran_id)) {
      alert('Kategori yang sudah terhubung tagihan tidak dapat dihapus melalui edit atlet.');
      return;
    }
    if (dihapus.length && !window.confirm(
      `Pendaftaran ${dihapus.map((row) => row.jenis_tanding_jurus).join(' + ')} akan dihapus. Lanjutkan?`
    )) return;

    setSaving(true);
    try {
      const jenisList = [
        ...(isTanding ? ['TANDING'] : []),
        ...(isJurus ? ['JURUS'] : []),
      ];
      const payload = {
        ...form,
        event_kontingen_id: selectedEKs[0],
        jenis_tanding_jurus: jenisList[0],
        jenis_list: jenisList,
      };

      if (editingId) {
        await api.put(`/admin/atlet/${editingId}`, {
          ...payload,
          atlet_ids: editingAtletIds,
        });
      } else {
        await api.post('/admin/atlet', payload);
      }

      await fetchAtlet();
      setShowForm(false);
      setEditingId(null);
      setEditingAtletIds([]);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (a) => {
    const terkait = atletList.filter((row) =>
      row.event_kontingen_id === a.event_kontingen_id
      && row.nik === a.nik
      && row.nama_lengkap === a.nama_lengkap
    );
    const grup = terkait.length ? terkait : [a];
    const tanding = grup.find((row) => row.jenis_tanding_jurus === 'TANDING');
    const jurusIds = [...new Set(grup
      .filter((row) => row.jenis_tanding_jurus === 'JURUS')
      .flatMap((row) => row.kategori_jurus_ids?.length
        ? row.kategori_jurus_ids
        : row.kategori_jurus_id ? [row.kategori_jurus_id] : [])
      .map(Number))];

    setIsTanding(Boolean(tanding));
    setIsJurus(grup.some((row) => row.jenis_tanding_jurus === 'JURUS'));
    setEditingAtletIds(grup.map((row) => row.id));
    setForm({
      nama_lengkap: a.nama_lengkap,
      nik: a.nik,
      jenis_kelamin: a.jenis_kelamin,
      tempat_lahir: a.tempat_lahir,
      tanggal_lahir: (a.tanggal_lahir || '').slice(0, 10),
      tinggi_badan: a.tinggi_badan,
      berat_badan: a.berat_badan,
      no_telp: a.no_telp || '',
      email: a.email || '',
      daftar: a.daftar,
      jenis_tanding_jurus: a.jenis_tanding_jurus,
      kategori_usia_id: a.kategori_usia_id || '',
      kelas_tanding_id: tanding?.kelas_tanding_id || '',
      kategori_jurus_id: jurusIds,
    });
    setEditingId(a.id);
    setShowForm(true);
  };


  const handleDelete = async (id) => {
    if (!confirm('Hapus atlet?')) return;
    await api.delete(`/admin/atlet/${id}`);
    fetchAtlet();
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h2 className="font-display uppercase text-xl tracking-wide">Data Atlet</h2>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <MultiSelectDropdown
            label="Event" placeholder="-- Pilih Event --"
            options={events.map((ev) => ({ value: ev.id, label: ev.nama }))}
            selected={selectedEvents}
            onChange={(vals) => { setSelectedEvents(vals); setSelectedEKs([]); }}
          />
          <MultiSelectDropdown
            label="Kontingen" placeholder="-- Pilih Kontingen --"
            options={eventKontingenList.map((ek) => ({ value: ek.event_kontingen_id, label: ek.nama_kontingen }))}
            selected={selectedEKs}
            onChange={setSelectedEKs}
          />
          <button
            onClick={() => {
              if (selectedEKs.length !== 1) {
                alert('Pilih tepat satu kontingen sebelum menambah atlet.');
                return;
              }

              setIsTanding(true);
              setIsJurus(false);
              setEditingAtletIds([]);
              setShowForm(true); setEditingId(null);
              setForm({
                nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
                tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
                jenis_tanding_jurus: 'TANDING', kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: [],
              });
            }}
            className="btn btn-emas btn-kecil inline-flex items-center gap-1.5 shrink-0"
          >
            <PlusCircle size={16} /> Tambah
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="kartu p-5 sm:p-6 w-full max-w-2xl shadow-kuat my-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display uppercase text-lg text-yosilat-gold tracking-wide">
                {editingId ? 'Edit' : 'Tambah'} Atlet
              </h2>
              <button
                type="button"
                disabled={saving}
                aria-label="Tutup form atlet"
                onClick={() => setShowForm(false)}
                className="text-white/50 hover:text-white disabled:opacity-40"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto pr-1">
              <div className="field"><label>Nama Lengkap</label><input required value={form.nama_lengkap} onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })} /></div>
              <div className="field"><label>NIK</label><input required value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })} /></div>
              <div className="field"><label>Jenis Kelamin</label><select value={form.jenis_kelamin} onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value, kelas_tanding_id: '' })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="PUTRA">Putra</option><option value="PUTRI">Putri</option></select></div>
              <div className="field"><label>Tempat Lahir</label><input required value={form.tempat_lahir} onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })} /></div>
              <div className="field"><label>Tanggal Lahir</label><input type="date" required value={form.tanggal_lahir} onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value, kategori_usia_id: '', kelas_tanding_id: '' })} /></div>
              <div className="field"><label>Tinggi (cm)</label><input type="number" step="0.1" required value={form.tinggi_badan} onChange={(e) => setForm({ ...form, tinggi_badan: e.target.value })} /></div>
              <div className="field"><label>Berat (kg)</label><input type="number" step="0.1" required value={form.berat_badan} onChange={(e) => setForm({ ...form, berat_badan: e.target.value, kelas_tanding_id: '' })} /></div>
              <div className="field"><label>No. Telepon</label><input value={form.no_telp} onChange={(e) => setForm({ ...form, no_telp: e.target.value })} /></div>
              <div className="field"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label>Kategori Daftar</label><select value={form.daftar} onChange={(e) => setForm({ ...form, daftar: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="PEMULA">Pemula</option><option value="PRESTASI">Prestasi</option></select></div>
              <div className="sm:col-span-2">
                <AtletSelect
                  id="admin-atlet-kategori-usia"
                  label="Kategori Usia"
                  value={form.kategori_usia_id}
                  onChange={(value) => setForm((prev) => ({
                    ...prev,
                    kategori_usia_id: value,
                    kelas_tanding_id: '',
                  }))}
                  options={kategoriUsiaList.map((usia) => ({
                    value: usia.id,
                    label: usia.nama,
                    description: `${Number(usia.usia_min)}–${Number(usia.usia_maks)} tahun`,
                  }))}
                  placeholder="Pilih atau cari kategori usia..."
                  disabled={saving}
                  hint="Pilih kategori usia sesuai tanggal lahir dan tanggal event."
                />
              </div>

              <div className="sm:col-span-2 flex gap-3">
                {['TANDING', 'JURUS'].map((jenis) => {
                  const aktif = jenis === 'TANDING' ? isTanding : isJurus;
                  return (
                    <button
                      key={jenis}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => toggleJenis(jenis)}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-bold transition-colors ${aktif
                        ? 'bg-yosilat-gold text-yosilat-black border-yosilat-gold'
                        : 'bg-yosilat-surface border-yosilat-garis text-white/60'}`}
                    >
                      {aktif && <Check size={16} aria-hidden="true" />}
                      {jenis === 'TANDING' ? 'Tanding' : 'Jurus'}
                    </button>
                  );
                })}
              </div>

              {isTanding && (
                <div className="sm:col-span-2">
                  <AtletSelect
                    id="admin-atlet-kelas-tanding"
                    label="Kelas Tanding"
                    value={form.kelas_tanding_id}
                    onChange={(value) => setForm((prev) => ({
                      ...prev,
                      kelas_tanding_id: value,
                    }))}
                    options={filteredKelas.map((kelas) => ({
                      value: kelas.id,
                      label: kelas.kode_kelas,
                      description: `${Number(kelas.bb_min)}–${Number(kelas.bb_max)} kg`,
                    }))}
                    placeholder="Pilih atau cari kelas tanding..."
                    disabled={saving || !form.kategori_usia_id || !form.berat_badan}
                    hint={!form.kategori_usia_id
                      ? 'Pilih Kategori Usia terlebih dahulu.'
                      : !form.berat_badan
                        ? 'Isi berat badan terlebih dahulu.'
                        : filteredKelas.length
                          ? 'Kelas sudah difilter sesuai usia, jenis kelamin, dan berat badan.'
                          : 'Belum ada kelas yang sesuai. Periksa kategori usia, berat badan, dan master kelas.'}
                  />
                </div>
              )}

              {isJurus && (
                <JurusPicker
                  options={kategoriJurusList}
                  value={form.kategori_jurus_id || []}
                  onChange={(ids) => setForm((prev) => ({
                    ...prev,
                    kategori_jurus_id: ids,
                  }))}
                />
              )}
              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" disabled={saving} className="btn btn-emas flex-1 disabled:opacity-50">
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button type="button" disabled={saving} onClick={() => setShowForm(false)} className="btn btn-garis flex-1 disabled:opacity-50">
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedEKs.length > 0 ? (
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
                <th className="p-3 text-left">Nama</th>
                <th className="p-3 text-left">Asal Kontingen</th>
                <th className="p-3 text-left">NIK</th>
                <th className="p-3 text-left">Jenis</th>
                <th className="p-3 text-left">Kelas/Jurus</th>
                <th className="p-3 text-left">Berkas</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {atletList.slice((page - 1) * 10, page * 10).map((a) => (
                <tr key={a.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                  <td className="p-3 font-medium text-white">{a.nama_lengkap}</td>
                  <td className="p-3 text-yosilat-gold/80 text-xs font-mono">{a.nama_kontingen}</td>
                  <td className="p-3 text-white/60 text-xs">{a.nik}</td>
                  <td className="p-3 text-white/60 text-xs">{a.jenis_kelamin} – {a.jenis_tanding_jurus}</td>
                  <td className="p-3 text-white/60 text-xs">{a.kode_kelas || a.kategori_jurus_nama || '-'}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <BerkasIcon url={a.pas_foto} title="Pas Foto" />
                      <BerkasIcon url={a.kartu_keluarga} title="Kartu Keluarga" />
                      <BerkasIcon url={a.ktp} title="KTP" />
                    </div>
                  </td>
                  <td className="p-3"><span className={`badge ${badgeKelas(a.status_verifikasi)}`}>{a.status_verifikasi}</span></td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleEdit(a)} className="text-yosilat-gold hover:text-white transition-colors" title="Edit"><Edit3 size={16} /></button>
                      <button onClick={() => handleDelete(a.id)} className="text-yosilat-merah hover:text-red-300 transition-colors" title="Hapus"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {atletList.length === 0 && <p className="text-center text-white/35 py-8">Belum ada atlet untuk kontingen ini.</p>}
          <Pagination page={page} total={atletList.length} perPage={10} onPage={setPage} />
        </div>
      ) : (
        <p className="text-white/40 text-sm mt-4">Silakan pilih Event dan Kontingen untuk melihat data atlet.</p>
      )}
    </div>
  );
}

// ===================== TAB OFFICIAL =====================
function OfficialTab() {
  const [officialList, setOfficialList] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventKontingenList, setEventKontingenList] = useState([]);
  const [selectedEvents, setSelectedEvents] = useAdminViewState('official.events', []);
  const [selectedEKs, setSelectedEKs] = useAdminViewState('official.kontingen', []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });
  const [page, setPage] = useAdminPage('official.page', officialList.length);

  const fetchEvents = async () => {
    const res = await api.get('/admin/events');
    setEvents(res.data.events);
  };

  const fetchEK = async (eventIds) => {
    if (!eventIds.length) { setEventKontingenList([]); return; }
    try {
      const results = await Promise.all(eventIds.map((id) => api.get(`/admin/events/${id}/kontingen`)));
      const merged = results.flatMap((r) => r.data.kontingen);
      const unique = merged.filter((v, i, a) => a.findIndex((t) => t.event_kontingen_id === v.event_kontingen_id) === i);
      setEventKontingenList(unique);
    } catch (err) { console.error(err); }
  };

  const fetchOfficial = async () => {
    if (!selectedEKs.length) { setOfficialList([]); return; }
    try {
      const results = await Promise.all(
        selectedEKs.map((ekId) => api.get('/admin/official', { params: { kontingen_id: ekId } }))
      );
      setOfficialList(results.flatMap((r) => r.data.official));
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchEvents(); }, []);
  useEffect(() => { fetchEK(selectedEvents); }, [selectedEvents]);
  useEffect(() => { fetchOfficial(); }, [selectedEKs]);

      const handleSubmit = async (e) => {
        e.preventDefault();

        if (!editingId && selectedEKs.length !== 1) {
          alert('Pilih tepat satu kontingen sebelum menambah official.');
          return;
        }

        try {
          const payload = { ...form, event_kontingen_id: selectedEKs[0] };

          if (editingId) {
            await api.put(`/admin/official/${editingId}`, payload);
          } else {
            await api.post('/admin/official', payload);
          }

          await fetchOfficial();
          setShowForm(false);
          setEditingId(null);
        } catch (err) {
          alert(err.response?.data?.message || 'Gagal menyimpan official.');
        }
      };

  const handleEdit = (o) => {
    setForm({ nama_lengkap: o.nama_lengkap, jenis_kelamin: o.jenis_kelamin, jabatan: o.jabatan });
    setEditingId(o.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus official?')) return;
    await api.delete(`/admin/official/${id}`);
    fetchOfficial();
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <h2 className="font-display uppercase text-xl tracking-wide">Data Official</h2>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <MultiSelectDropdown
            label="Event" placeholder="-- Pilih Event --"
            options={events.map((ev) => ({ value: ev.id, label: ev.nama }))}
            selected={selectedEvents}
            onChange={(vals) => { setSelectedEvents(vals); setSelectedEKs([]); }}
          />
          <MultiSelectDropdown
            label="Kontingen" placeholder="-- Pilih Kontingen --"
            options={eventKontingenList.map((ek) => ({ value: ek.event_kontingen_id, label: ek.nama_kontingen }))}
            selected={selectedEKs}
            onChange={setSelectedEKs}
          />
          <button
            onClick={() => { setShowForm(true); setEditingId(null); setForm({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' }); }}
            className="btn btn-emas btn-kecil inline-flex items-center gap-1.5 shrink-0"
          >
            <PlusCircle size={16} /> Tambah
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="kartu p-6 sm:p-8 w-full max-w-md shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              {editingId ? 'Edit' : 'Tambah'} Official
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="field"><label>Nama Lengkap</label><input required value={form.nama_lengkap} onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })} /></div>
              <div className="field"><label>Jenis Kelamin</label><select value={form.jenis_kelamin} onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="LAKI_LAKI">Laki-laki</option><option value="PEREMPUAN">Perempuan</option></select></div>
              <div className="field"><label>Jabatan</label><input required value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} /></div>
              <div className="flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
              <th className="p-3 text-left">Nama</th>
              <th className="p-3 text-left">Jabatan</th>
              <th className="p-3 text-left">Kelamin</th>
              <th className="p-3 text-left">Event / Kontingen</th>
              <th className="p-3 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {officialList.slice((page - 1) * 10, page * 10).map((o) => (
              <tr key={o.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                <td className="p-3 font-medium text-white">{o.nama_lengkap}</td>
                <td className="p-3 text-white/60 text-xs">{o.jabatan}</td>
                <td className="p-3 text-white/60 text-xs">{o.jenis_kelamin}</td>
                <td className="p-3 text-white/50 text-xs">{o.event_nama} / {o.nama_kontingen}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEdit(o)} className="text-yosilat-gold hover:text-white transition-colors"><Edit3 size={16} /></button>
                    <button onClick={() => handleDelete(o.id)} className="text-yosilat-merah hover:text-red-300 transition-colors"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {officialList.length === 0 && <p className="text-center text-white/35 py-8">Belum ada official.</p>}
        <Pagination page={page} total={officialList.length} perPage={10} onPage={setPage} />
      </div>
    </div>
  );
}

// ===================== TAB MASTER =====================

function MasterTab() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useAdminViewState('master.event', '');

  const [masterType, setMasterType] = useAdminViewState(
    'master.type', 'jurus', ['jurus', 'tanding']
  );

  const [kategoriUsia, setKategoriUsia] = useState([]);
  const [jurusList, setJurusList] = useState([]);
  const [tandingList, setTandingList] = useState([]);

  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useAdminViewState('master.search', '');
  const [filterKategori, setFilterKategori] = useAdminViewState('master.kategori', '');
  const [filterGender, setFilterGender] = useAdminViewState('master.gender', '');

  const [editData, setEditData] = useState(null);
  const [hargaData, setHargaData] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState(null);

  const formatRupiah = (value) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));

  const selectedEvent =
    events.find(
      (event) => event.id === selectedEventId
    ) || null;

  // =====================================================
  // LOAD EVENT + KATEGORI USIA
  // =====================================================

  useEffect(() => {
    async function fetchInitialData() {
      try {
        const [eventRes, usiaRes] =
          await Promise.all([
            api.get('/admin/events'),
            api.get('/admin/master/kategori-usia'),
          ]);

        const eventList =
          eventRes.data.events || [];

        setEvents(eventList);

        setKategoriUsia(
          usiaRes.data.kategoriUsia || []
        );

        setSelectedEventId((current) =>
          eventList.some((event) => event.id === current)
            ? current
            : eventList[0]?.id || ''
        );
      } catch (err) {
        console.error(err);

        alert(
          err.response?.data?.message ||
            'Gagal mengambil data master.'
        );
      }
    }

    fetchInitialData();
  }, []);

  // =====================================================
  // LOAD MASTER
  // =====================================================

  const fetchMaster = async () => {
    if (!selectedEventId) {
      setJurusList([]);
      setTandingList([]);
      return;
    }

    setLoading(true);

    try {
      if (masterType === 'jurus') {
        const res = await api.get(
          `/admin/events/${selectedEventId}/master/kategori-jurus`
        );

        setJurusList(
          res.data.kategoriJurus || []
        );
      } else {
        const res = await api.get(
          `/admin/events/${selectedEventId}/master/kelas-tanding`
        );

        setTandingList(
          res.data.kelasTanding || []
        );
      }
    } catch (err) {
      console.error(err);

      alert(
        err.response?.data?.message ||
          'Gagal mengambil data master.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaster();
  }, [selectedEventId, masterType]);

  // =====================================================
  // EDIT MASTER GLOBAL
  // =====================================================

  const bukaEditJurus = (item) => {
    setEditData({
      type: 'jurus',
      id: item.id,
      nama: item.nama,
      urutan: item.urutan,
    });
  };

  const bukaEditTanding = (item) => {
    setEditData({
      type: 'tanding',
      id: item.id,
      kategori_usia_id:
        item.kategori_usia_id,
      gender: item.gender,
      kode_kelas: item.kode_kelas,
      urutan: item.urutan,
      bb_min: item.bb_min,
      bb_max: item.bb_max,
    });
  };

  const simpanMaster = async (e) => {
    e.preventDefault();

    if (!editData) return;

    try {
      if (editData.type === 'jurus') {
        await api.put(
          `/admin/master/kategori-jurus/${editData.id}`,
          {
            nama: editData.nama,
            urutan: Number(editData.urutan),
          }
        );
      } else {
        await api.put(
          `/admin/master/kelas-tanding/${editData.id}`,
          {
            kategori_usia_id: Number(
              editData.kategori_usia_id
            ),
            gender: editData.gender,
            kode_kelas: editData.kode_kelas,
            urutan: Number(editData.urutan),
            bb_min: Number(editData.bb_min),
            bb_max: Number(editData.bb_max),
          }
        );
      }

      setEditData(null);

      await fetchMaster();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          'Gagal menyimpan master.'
      );
    }
  };

  // =====================================================
  // HARGA PER EVENT
  // =====================================================

  const bukaHarga = (type, item) => {
    setHargaData({
      type,
      id: item.id,

      nama:
        type === 'jurus'
          ? item.nama
          : `${item.kategori_usia_nama} - ${item.gender} - ${item.kode_kelas}`,

      biaya: item.biaya_efektif ?? 0,

      punyaHargaKhusus:
        item.sumber_biaya ===
        'khusus_event',
    });
  };

  const simpanHarga = async (e) => {
    e.preventDefault();

    if (
      !hargaData ||
      !selectedEventId
    ) {
      return;
    }

    try {
      const endpoint =
        hargaData.type === 'jurus'
          ? `/admin/events/${selectedEventId}/master/kategori-jurus/${hargaData.id}/harga`
          : `/admin/events/${selectedEventId}/master/kelas-tanding/${hargaData.id}/harga`;

      await api.put(endpoint, {
        biaya: Number(hargaData.biaya),
      });

      setHargaData(null);

      await fetchMaster();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          'Gagal menyimpan harga.'
      );
    }
  };

  const resetHarga = async () => {
    if (
      !hargaData ||
      !selectedEventId ||
      !hargaData.punyaHargaKhusus
    ) {
      return;
    }

    if (
      !confirm(
        'Kembalikan harga ke harga default event?'
      )
    ) {
      return;
    }

    try {
      const endpoint =
        hargaData.type === 'jurus'
          ? `/admin/events/${selectedEventId}/master/kategori-jurus/${hargaData.id}/harga`
          : `/admin/events/${selectedEventId}/master/kelas-tanding/${hargaData.id}/harga`;

      await api.delete(endpoint);

      setHargaData(null);

      await fetchMaster();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          'Gagal mengembalikan harga default.'
      );
    }
  };

  const bukaCreate = () => {
    setCreateForm(
      masterType === 'jurus'
        ? { nama: '', urutan: '' }
        : { kategori_usia_id: '', gender: 'PUTRA', kode_kelas: '', urutan: '', bb_min: '', bb_max: '' }
    );
    setShowCreate(true);
  };

  const simpanCreate = async (e) => {
    e.preventDefault();
    try {
      if (masterType === 'jurus') {
        await api.post('/admin/master/kategori-jurus', {
          nama: createForm.nama,
          urutan: Number(createForm.urutan),
        });
      } else {
        await api.post('/admin/master/kelas-tanding', {
          kategori_usia_id: Number(createForm.kategori_usia_id),
          gender: createForm.gender,
          kode_kelas: createForm.kode_kelas,
          urutan: Number(createForm.urutan),
          bb_min: Number(createForm.bb_min),
          bb_max: Number(createForm.bb_max),
        });
      }
      setShowCreate(false);
      await fetchMaster();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menambah master.');
    }
  };

  const hapusMaster = async (type, item) => {
    if (!confirm(type === 'jurus' ? `Hapus jurus "${item.nama}"?` : `Hapus kelas "${item.kode_kelas}"?`)) return;
    try {
      if (type === 'jurus') {
        await api.delete(`/admin/master/kategori-jurus/${item.id}`);
      } else {
        await api.delete(`/admin/master/kelas-tanding/${item.id}`);
      }
      await fetchMaster();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus master.');
    }
  };

  // =====================================================
  // FILTER
  // =====================================================

  const filteredJurus = jurusList.filter(
    (item) =>
      item.nama
        ?.toLowerCase()
        .includes(
          search.trim().toLowerCase()
        )
  );

  const filteredTanding =
    tandingList.filter((item) => {
      if (
        filterKategori &&
        String(item.kategori_usia_id) !==
          String(filterKategori)
      ) {
        return false;
      }

      if (
        filterGender &&
        item.gender !== filterGender
      ) {
        return false;
      }

      const keyword =
        search.trim().toLowerCase();

      if (!keyword) return true;

      return (
        item.kode_kelas
          ?.toLowerCase()
          .includes(keyword) ||
        item.kategori_usia_nama
          ?.toLowerCase()
          .includes(keyword)
      );
    });

    const [page, setPage] = useAdminPage(
      'master.page',
      masterType === 'jurus' ? filteredJurus.length : filteredTanding.length
    );

    // =====================================================
    // UI
    // =====================================================

  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-yosilat-gold/60 mb-1">
            Master Data
          </p>

          <h2 className="font-display uppercase text-xl tracking-wide">
            Jurus & Tanding
          </h2>

          <p className="text-white/40 text-xs mt-2 max-w-xl">
            Struktur master bersifat global.
            Harga disimpan khusus berdasarkan
            event yang dipilih.
          </p>
        </div>

        <div className="w-full lg:w-80">
          <label className="block text-[10px] font-mono uppercase tracking-wider text-white/40 mb-2">
            Event
          </label>

          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(
                e.target.value
              );

              setEditData(null);
              setHargaData(null);
            }}
            className="w-full p-3 rounded-lg bg-yosilat-surface border border-yosilat-garis text-white"
          >
            {events.length === 0 && (
              <option value="">
                Belum ada event
              </option>
            )}

            {events.map((event) => (
              <option
                key={event.id}
                value={event.id}
              >
                {event.nama}
              </option>
            ))}
          </select>

          {selectedEvent && (
            <p className="text-[10px] text-white/30 font-mono mt-2 break-all">
              ID Event: {selectedEvent.id}
            </p>
          )}
        </div>
      </div>

      {selectedEvent && (
        <div className="kartu p-4 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-white/35">
              Event
            </p>

            <p className="text-white font-medium mt-1">
              {selectedEvent.nama}
            </p>
          </div>

          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-white/35">
              Default Tanding
            </p>

            <p className="text-yosilat-gold font-bold mt-1">
              {formatRupiah(
                selectedEvent.biaya_tanding
              )}
            </p>
          </div>

          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-white/35">
              Default Jurus
            </p>

            <p className="text-yosilat-gold font-bold mt-1">
              {formatRupiah(
                selectedEvent.biaya_jurus
              )}
            </p>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <>
          {/* MASTER TYPE */}
          <div className="flex gap-2 border-b border-yosilat-garis pb-3 mb-5">
            <button
              type="button"
              onClick={() => {
                setMasterType('jurus');
                setSearch('');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                masterType === 'jurus'
                  ? 'bg-yosilat-gold text-black'
                  : 'bg-yosilat-surface text-white/60 hover:text-white'
              }`}
            >
              Master Jurus
            </button>

            <button
              type="button"
              onClick={() => {
                setMasterType('tanding');
                setSearch('');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                masterType === 'tanding'
                  ? 'bg-yosilat-gold text-black'
                  : 'bg-yosilat-surface text-white/60 hover:text-white'
              }`}
            >
              Master Tanding
            </button>

            <div className="ml-auto">
              <button
                type="button"
                onClick={bukaCreate}
                className="btn btn-emas btn-kecil inline-flex items-center gap-1.5"
              >
                <PlusCircle size={16} /> Tambah {masterType === 'jurus' ? 'Jurus' : 'Kelas'}
              </button>
            </div>
          </div>

          {/* FILTER */}
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <input
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder={
                masterType === 'jurus'
                  ? 'Cari jurus...'
                  : 'Cari kelas...'
              }
              className="w-full sm:max-w-xs p-3 rounded-lg bg-yosilat-surface border border-yosilat-garis text-sm text-white placeholder:text-white/30"
            />

            {masterType === 'tanding' && (
              <>
                <select
                  value={filterKategori}
                  onChange={(e) =>
                    setFilterKategori(
                      e.target.value
                    )
                  }
                  className="p-3 rounded-lg bg-yosilat-surface border border-yosilat-garis text-sm text-white"
                >
                  <option value="">
                    Semua Kategori Usia
                  </option>

                  {kategoriUsia.map(
                    (item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.nama}
                      </option>
                    )
                  )}
                </select>

                <select
                  value={filterGender}
                  onChange={(e) =>
                    setFilterGender(
                      e.target.value
                    )
                  }
                  className="p-3 rounded-lg bg-yosilat-surface border border-yosilat-garis text-sm text-white"
                >
                  <option value="">
                    Semua Gender
                  </option>
                  <option value="PUTRA">
                    Putra
                  </option>
                  <option value="PUTRI">
                    Putri
                  </option>
                </select>
              </>
            )}
          </div>

          {loading ? (
            <p className="text-center text-white/40 py-10">
              Memuat master...
            </p>
          ) : masterType === 'jurus' ? (
            /* =========================================
               MASTER JURUS
               ========================================= */
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
                    <th className="p-3 text-left">
                      Urutan
                    </th>

                    <th className="p-3 text-left">
                      Jurus
                    </th>

                    <th className="p-3 text-left">
                      Harga Event
                    </th>

                    <th className="p-3 text-left">
                      Sumber
                    </th>

                    <th className="p-3 text-left">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredJurus.slice((page - 1) * 10, page * 10).map(
                    (item) => (
                      <tr
                        key={item.id}
                        className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50"
                      >
                        <td className="p-3 text-white/50">
                          {item.urutan}
                        </td>

                        <td className="p-3 font-medium text-white">
                          {item.nama}
                        </td>

                        <td className="p-3 text-yosilat-gold font-bold whitespace-nowrap">
                          {formatRupiah(
                            item.biaya_efektif
                          )}
                        </td>

                        <td className="p-3">
                          <span
                            className={`badge ${
                              item.sumber_biaya ===
                              'khusus_event'
                                ? 'badge-valid'
                                : 'badge-pending'
                            }`}
                          >
                            {item.sumber_biaya ===
                            'khusus_event'
                              ? 'Khusus Event'
                              : 'Default Event'}
                          </span>
                        </td>

                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                bukaEditJurus(
                                  item
                                )
                              }
                              className="text-yosilat-gold hover:text-white"
                              title="Edit Master"
                            >
                              <Edit3
                                size={16}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                bukaHarga(
                                  'jurus',
                                  item
                                )
                              }
                              className="text-blue-400 hover:text-blue-300 text-xs font-bold"
                            >
                              Harga
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                hapusMaster('jurus', item)
                              }
                              className="text-yosilat-merah hover:text-red-300"
                              title="Hapus Master"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>

              {filteredJurus.length ===
                0 && (
                <p className="text-center text-white/35 py-8">
                  Data jurus tidak
                  ditemukan.
                </p>
              )}
              <Pagination page={page} total={filteredJurus.length} perPage={10} onPage={setPage} />
            </div>
          ) : (
            /* =========================================
               MASTER TANDING
               ========================================= */
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
                    <th className="p-3 text-left">
                      Usia
                    </th>

                    <th className="p-3 text-left">
                      Gender
                    </th>

                    <th className="p-3 text-left">
                      Kelas
                    </th>

                    <th className="p-3 text-left">
                      BB
                    </th>

                    <th className="p-3 text-left">
                      Harga Event
                    </th>

                    <th className="p-3 text-left">
                      Sumber
                    </th>

                    <th className="p-3 text-left">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTanding.slice((page - 1) * 10, page * 10).map(
                    (item) => (
                      <tr
                        key={item.id}
                        className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50"
                      >
                        <td className="p-3 text-white/70 whitespace-nowrap">
                          {
                            item.kategori_usia_nama
                          }
                        </td>

                        <td className="p-3 text-white/60">
                          {item.gender}
                        </td>

                        <td className="p-3 font-bold text-white">
                          {item.kode_kelas}
                        </td>

                        <td className="p-3 text-white/50 whitespace-nowrap">
                          {item.bb_min} –{' '}
                          {item.bb_max} kg
                        </td>

                        <td className="p-3 text-yosilat-gold font-bold whitespace-nowrap">
                          {formatRupiah(
                            item.biaya_efektif
                          )}
                        </td>

                        <td className="p-3">
                          <span
                            className={`badge ${
                              item.sumber_biaya ===
                              'khusus_event'
                                ? 'badge-valid'
                                : 'badge-pending'
                            }`}
                          >
                            {item.sumber_biaya ===
                            'khusus_event'
                              ? 'Khusus Event'
                              : 'Default Event'}
                          </span>
                        </td>

                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                bukaEditTanding(
                                  item
                                )
                              }
                              className="text-yosilat-gold hover:text-white"
                              title="Edit Master"
                            >
                              <Edit3
                                size={16}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                bukaHarga(
                                  'tanding',
                                  item
                                )
                              }
                              className="text-blue-400 hover:text-blue-300 text-xs font-bold"
                            >
                              Harga
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                hapusMaster('tanding', item)
                              }
                              className="text-yosilat-merah hover:text-red-300"
                              title="Hapus Master"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>

              {filteredTanding.length ===
                0 && (
                <p className="text-center text-white/35 py-8">
                  Data kelas tanding
                  tidak ditemukan.
                </p>
              )}
              <Pagination page={page} total={filteredTanding.length} perPage={10} onPage={setPage} />
            </div>
          )}
        </>
      )}

      {/* ===============================================
          MODAL CREATE MASTER
          =============================================== */}

      {showCreate && createForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="kartu p-6 sm:p-8 w-full max-w-lg shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              Tambah {masterType === 'jurus' ? 'Jurus' : 'Kelas Tanding'}
            </h2>
            <form onSubmit={simpanCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {masterType === 'jurus' ? (
                <>
                  <div className="field sm:col-span-2">
                    <label>Nama Jurus</label>
                    <input required value={createForm.nama} onChange={(e) => setCreateForm({ ...createForm, nama: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Urutan</label>
                    <input required min="1" type="number" value={createForm.urutan} onChange={(e) => setCreateForm({ ...createForm, urutan: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <label>Kategori Usia</label>
                    <select required value={createForm.kategori_usia_id} onChange={(e) => setCreateForm({ ...createForm, kategori_usia_id: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white">
                      <option value="">-- Pilih --</option>
                      {kategoriUsia.map((item) => (
                        <option key={item.id} value={item.id}>{item.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Gender</label>
                    <select value={createForm.gender} onChange={(e) => setCreateForm({ ...createForm, gender: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white">
                      <option value="PUTRA">Putra</option>
                      <option value="PUTRI">Putri</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Kode Kelas</label>
                    <input required value={createForm.kode_kelas} onChange={(e) => setCreateForm({ ...createForm, kode_kelas: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Urutan</label>
                    <input required min="1" type="number" value={createForm.urutan} onChange={(e) => setCreateForm({ ...createForm, urutan: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>BB Minimum</label>
                    <input required min="0" step="0.01" type="number" value={createForm.bb_min} onChange={(e) => setCreateForm({ ...createForm, bb_min: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>BB Maksimum</label>
                    <input required min="0" step="0.01" type="number" value={createForm.bb_max} onChange={(e) => setCreateForm({ ...createForm, bb_max: e.target.value })} />
                  </div>
                </>
              )}
              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowCreate(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===============================================
          MODAL EDIT MASTER
          =============================================== */}

      {editData && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="kartu p-6 sm:p-8 w-full max-w-lg shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              Edit Master{' '}
              {editData.type === 'jurus'
                ? 'Jurus'
                : 'Tanding'}
            </h2>

            <form
              onSubmit={simpanMaster}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {editData.type ===
              'jurus' ? (
                <>
                  <div className="field sm:col-span-2">
                    <label>
                      Nama Jurus
                    </label>

                    <input
                      required
                      value={
                        editData.nama
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          nama: e.target
                            .value,
                        })
                      }
                    />
                  </div>

                  <div className="field">
                    <label>
                      Urutan
                    </label>

                    <input
                      required
                      min="1"
                      type="number"
                      value={
                        editData.urutan
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          urutan:
                            e.target
                              .value,
                        })
                      }
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="field">
                    <label>
                      Kategori Usia
                    </label>

                    <select
                      value={
                        editData.kategori_usia_id
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          kategori_usia_id:
                            e.target
                              .value,
                        })
                      }
                      className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"
                    >
                      {kategoriUsia.map(
                        (item) => (
                          <option
                            key={item.id}
                            value={
                              item.id
                            }
                          >
                            {item.nama}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="field">
                    <label>Gender</label>

                    <select
                      value={
                        editData.gender
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          gender:
                            e.target
                              .value,
                        })
                      }
                      className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"
                    >
                      <option value="PUTRA">
                        Putra
                      </option>
                      <option value="PUTRI">
                        Putri
                      </option>
                    </select>
                  </div>

                  <div className="field">
                    <label>
                      Kode Kelas
                    </label>

                    <input
                      required
                      value={
                        editData.kode_kelas
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          kode_kelas:
                            e.target
                              .value,
                        })
                      }
                    />
                  </div>

                  <div className="field">
                    <label>
                      Urutan
                    </label>

                    <input
                      required
                      min="1"
                      type="number"
                      value={
                        editData.urutan
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          urutan:
                            e.target
                              .value,
                        })
                      }
                    />
                  </div>

                  <div className="field">
                    <label>
                      BB Minimum
                    </label>

                    <input
                      required
                      min="0"
                      step="0.01"
                      type="number"
                      value={
                        editData.bb_min
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          bb_min:
                            e.target
                              .value,
                        })
                      }
                    />
                  </div>

                  <div className="field">
                    <label>
                      BB Maksimum
                    </label>

                    <input
                      required
                      min="0"
                      step="0.01"
                      type="number"
                      value={
                        editData.bb_max
                      }
                      onChange={(e) =>
                        setEditData({
                          ...editData,
                          bb_max:
                            e.target
                              .value,
                        })
                      }
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button
                  type="submit"
                  className="btn btn-emas flex-1"
                >
                  Simpan
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setEditData(null)
                  }
                  className="btn btn-garis flex-1"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===============================================
          MODAL HARGA EVENT
          =============================================== */}

      {hargaData && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="kartu p-6 sm:p-8 w-full max-w-md shadow-kuat">
            <p className="font-mono text-[10px] uppercase tracking-wider text-white/40 mb-1">
              Harga Khusus Event
            </p>

            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-2 tracking-wide">
              {hargaData.nama}
            </h2>

            <p className="text-white/40 text-xs mb-6">
              {selectedEvent?.nama}
            </p>

            <form
              onSubmit={simpanHarga}
              className="flex flex-col gap-4"
            >
              <div className="field">
                <label>
                  Harga Event
                </label>

                <input
                  required
                  min="0"
                  step="1"
                  type="number"
                  value={
                    hargaData.biaya
                  }
                  onChange={(e) =>
                    setHargaData({
                      ...hargaData,
                      biaya:
                        e.target.value,
                    })
                  }
                />
              </div>

              <div className="rounded-lg border border-yosilat-garis bg-yosilat-black/30 p-3">
                <p className="text-xs text-white/45">
                  Status harga:
                </p>

                <p className="text-sm font-bold mt-1">
                  {hargaData.punyaHargaKhusus
                    ? 'Harga khusus event'
                    : 'Mengikuti harga default event'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-2">
                <button
                  type="submit"
                  className="btn btn-emas flex-1"
                >
                  Simpan Harga
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setHargaData(null)
                  }
                  className="btn btn-garis flex-1"
                >
                  Batal
                </button>
              </div>

              {hargaData.punyaHargaKhusus && (
                <button
                  type="button"
                  onClick={resetHarga}
                  className="text-sm text-yosilat-merah hover:text-red-300 mt-1"
                >
                  Kembalikan ke harga
                  default event
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ===================== TAB REKENING =====================
function RekeningTab() {
  const [rekeningList, setRekeningList] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ bank: '', nomor_rekening: '', atas_nama: '', aktif: true });

  const fetchRekening = async () => {
    try {
      const res = await api.get('/admin/rekening');
      setRekeningList(res.data.rekening || []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchRekening(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { bank: form.bank, nomor_rekening: form.nomor_rekening, atas_nama: form.atas_nama, aktif: form.aktif };
      if (editingId) await api.put(`/admin/rekening/${editingId}`, payload);
      else await api.post('/admin/rekening', payload);
      fetchRekening();
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan rekening');
    }
  };

  const handleEdit = (r) => {
    setForm({ bank: r.bank, nomor_rekening: r.nomor_rekening, atas_nama: r.atas_nama, aktif: r.aktif });
    setEditingId(r.id);
    setShowForm(true);
  };

  const handleToggleAktif = async (r) => {
    try {
      await api.put(`/admin/rekening/${r.id}`, { aktif: !r.aktif });
      fetchRekening();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal mengubah status');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus rekening ini?')) return;
    try {
      await api.delete(`/admin/rekening/${id}`);
      fetchRekening();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus');
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="font-display uppercase text-xl tracking-wide">Rekening Pembayaran</h2>
          <p className="text-white/40 text-xs mt-2 max-w-xl">Nomor rekening yang ditampilkan kepada kontingen saat membayar. Nonaktifkan untuk menyembunyikan.</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm({ bank: '', nomor_rekening: '', atas_nama: '', aktif: true }); }}
          className="btn btn-emas btn-kecil inline-flex items-center gap-1.5 shrink-0"
        >
          <PlusCircle size={16} /> Tambah Rekening
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="kartu p-6 sm:p-8 w-full max-w-md shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              {editingId ? 'Edit' : 'Tambah'} Rekening
            </h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="field"><label>Bank</label><input required value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} /></div>
              <div className="field"><label>Nomor Rekening</label><input required value={form.nomor_rekening} onChange={(e) => setForm({ ...form, nomor_rekening: e.target.value })} /></div>
              <div className="field"><label>Atas Nama</label><input required value={form.atas_nama} onChange={(e) => setForm({ ...form, atas_nama: e.target.value })} /></div>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-white/70">
                <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} className="accent-yosilat-gold" />
                Aktif
              </label>
              <div className="flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-garis flex-1">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-yosilat-garis text-yosilat-gold/80 font-mono text-[11px] uppercase tracking-wider">
              <th className="p-3 text-left">Bank</th>
              <th className="p-3 text-left">Nomor Rekening</th>
              <th className="p-3 text-left">Atas Nama</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rekeningList.map((r) => (
              <tr key={r.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                <td className="p-3 font-medium text-white">{r.bank}</td>
                <td className="p-3 text-white/60 font-mono text-xs">{r.nomor_rekening}</td>
                <td className="p-3 text-white/60 text-xs">{r.atas_nama}</td>
                <td className="p-3">
                  <button onClick={() => handleToggleAktif(r)} className={`badge ${r.aktif ? 'badge-valid' : 'badge-ditolak'}`}>
                    {r.aktif ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleEdit(r)} className="text-yosilat-gold hover:text-white transition-colors"><Edit3 size={16} /></button>
                    <button onClick={() => handleDelete(r.id)} className="text-yosilat-merah hover:text-red-300 transition-colors"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rekeningList.length === 0 && <p className="text-center text-white/35 py-8">Belum ada rekening.</p>}
      </div>
    </div>
  );
}