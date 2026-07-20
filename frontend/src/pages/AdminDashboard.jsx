import { useEffect, useState, useRef } from 'react';
import {
  LogOut, ShieldCheck, Calendar, MapPin, Users, ChevronRight,
  PlusCircle, Edit3, Trash2, Download, Eye, Menu, X, ChevronDown, Check, FileCheck2, ImageOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';


const badgeKelas = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('selesai') || s.includes('valid')) return 'badge-valid';
  if (s.includes('tolak')) return 'badge-ditolak';
  return 'badge-pending';
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout, profile } = useAuth();
  const [activeTab, setActiveTab] = useState('events');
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

function EventsTab({ navigate }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    nama: '', deskripsi: '', tanggal_mulai: '', tanggal_selesai: '',
    lokasi: '', biaya_tanding: '', biaya_jurus: '', status: 'draft',
  });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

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
                <input type="date" value={form.tanggal_mulai} onChange={(e) => setForm({ ...form, tanggal_mulai: e.target.value })} />
              </div>
              <div className="field">
                <label>Tanggal Selesai</label>
                <input type="date" value={form.tanggal_selesai} onChange={(e) => setForm({ ...form, tanggal_selesai: e.target.value })} />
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
            {events.map((ev) => (
              <tr key={ev.id} className="border-b border-yosilat-garis/30 hover:bg-yosilat-surface/50 transition-colors">
                <td className="p-3 font-medium text-white">{ev.nama}</td>
                <td className="p-3 text-white/50 text-xs">
                  {ev.tanggal_mulai} – {ev.tanggal_selesai}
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
            {kontingenList.map((k) => (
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
      </div>
    </div>
  );
}

// ===================== TAB ATLET =====================
function AtletTab() {
  const [atletList, setAtletList] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventKontingenList, setEventKontingenList] = useState([]);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [selectedEKs, setSelectedEKs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
    tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
    jenis_tanding_jurus: 'TANDING', kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: '',
  });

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

  const fetchAtlet = async () => {
    if (!selectedEKs.length) { setAtletList([]); return; }
    try {
      const results = await Promise.all(selectedEKs.map((ekId) => api.get(`/admin/event-kontingen/${ekId}`)));
      const merged = results.flatMap((r, i) => {
        const ekId = selectedEKs[i];
        const ekInfo = eventKontingenList.find((ek) => ek.event_kontingen_id === ekId);
        return r.data.atlet.map((a) => ({ ...a, nama_kontingen: ekInfo?.nama_kontingen || '-' }));
      });
      setAtletList(merged);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchEvents(); }, []);
  useEffect(() => { fetchEK(selectedEvents); }, [selectedEvents]);
  useEffect(() => { fetchAtlet(); }, [selectedEKs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, event_kontingen_id: selectedEKs[0] };
      if (editingId) await api.put(`/admin/atlet/${editingId}`, payload);
      else await api.post('/admin/atlet', payload);
      fetchAtlet();
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan');
    }
  };

  const handleEdit = (a) => {
    setForm({
      nama_lengkap: a.nama_lengkap, nik: a.nik, jenis_kelamin: a.jenis_kelamin,
      tempat_lahir: a.tempat_lahir, tanggal_lahir: a.tanggal_lahir,
      tinggi_badan: a.tinggi_badan, berat_badan: a.berat_badan,
      no_telp: a.no_telp || '', email: a.email || '', daftar: a.daftar,
      jenis_tanding_jurus: a.jenis_tanding_jurus,
      kategori_usia_id: a.kategori_usia_id || '', kelas_tanding_id: a.kelas_tanding_id || '',
      kategori_jurus_id: a.kategori_jurus_id || '',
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
              setShowForm(true); setEditingId(null);
              setForm({
                nama_lengkap: '', nik: '', jenis_kelamin: 'PUTRA', tempat_lahir: '', tanggal_lahir: '',
                tinggi_badan: '', berat_badan: '', no_telp: '', email: '', daftar: 'PEMULA',
                jenis_tanding_jurus: 'TANDING', kategori_usia_id: '', kelas_tanding_id: '', kategori_jurus_id: '',
              });
            }}
            className="btn btn-emas btn-kecil inline-flex items-center gap-1.5 shrink-0"
          >
            <PlusCircle size={16} /> Tambah
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="kartu p-6 sm:p-8 w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-kuat">
            <h2 className="font-display uppercase text-xl text-yosilat-gold mb-6 tracking-wide">
              {editingId ? 'Edit' : 'Tambah'} Atlet
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="field"><label>Nama Lengkap</label><input required value={form.nama_lengkap} onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })} /></div>
              <div className="field"><label>NIK</label><input required value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })} /></div>
              <div className="field"><label>Jenis Kelamin</label><select value={form.jenis_kelamin} onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="PUTRA">Putra</option><option value="PUTRI">Putri</option></select></div>
              <div className="field"><label>Tempat Lahir</label><input required value={form.tempat_lahir} onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })} /></div>
              <div className="field"><label>Tanggal Lahir</label><input type="date" required value={form.tanggal_lahir} onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })} /></div>
              <div className="field"><label>Tinggi (cm)</label><input type="number" step="0.1" required value={form.tinggi_badan} onChange={(e) => setForm({ ...form, tinggi_badan: e.target.value })} /></div>
              <div className="field"><label>Berat (kg)</label><input type="number" step="0.1" required value={form.berat_badan} onChange={(e) => setForm({ ...form, berat_badan: e.target.value })} /></div>
              <div className="field"><label>No. Telepon</label><input value={form.no_telp} onChange={(e) => setForm({ ...form, no_telp: e.target.value })} /></div>
              <div className="field"><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label>Kategori Daftar</label><select value={form.daftar} onChange={(e) => setForm({ ...form, daftar: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="PEMULA">Pemula</option><option value="PRESTASI">Prestasi</option></select></div>
              <div className="field"><label>Tanding/Jurus</label><select value={form.jenis_tanding_jurus} onChange={(e) => setForm({ ...form, jenis_tanding_jurus: e.target.value })} className="p-3 rounded-lg bg-yosilat-black border border-white/10 text-white"><option value="TANDING">Tanding</option><option value="JURUS">Jurus</option></select></div>
              <div className="sm:col-span-2 flex gap-3 mt-2">
                <button type="submit" className="btn btn-emas flex-1">Simpan</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-garis flex-1">Batal</button>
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
              {atletList.map((a) => (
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
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [selectedEKs, setSelectedEKs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ nama_lengkap: '', jenis_kelamin: 'LAKI_LAKI', jabatan: '' });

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
    try {
      const payload = { ...form, event_kontingen_id: selectedEKs[0] };
      if (editingId) await api.put(`/admin/official/${editingId}`, payload);
      else await api.post('/admin/official', payload);
      fetchOfficial();
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menyimpan');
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
            {officialList.map((o) => (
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
      </div>
    </div>
  );
}