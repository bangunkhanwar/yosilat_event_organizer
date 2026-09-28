import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Printer } from 'lucide-react';

const fmtRupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

export default function Kwitansi() {
  const { pembayaranId } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const url = role === 'admin'
      ? `/admin/pembayaran/${pembayaranId}/kwitansi`
      : `/me/pembayaran/${pembayaranId}/kwitansi`;
    api.get(url)
      .then((res) => setData(res.data.kwitansi))
      .catch((err) => setError(err.response?.data?.message || 'Gagal memuat kwitansi.'))
      .finally(() => setLoading(false));
  }, [pembayaranId, role]);

  if (loading) {
    return (
      <div className="min-h-screen bg-yosilat-black flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-yosilat-gold/30 border-t-yosilat-gold rounded-full animate-spin" />
          <span className="font-mono text-xs tracking-wider text-yosilat-gold uppercase">Memuat...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-yosilat-black flex items-center justify-center">
        <p className="text-yosilat-merah font-mono text-sm">{error || 'Kwitansi tidak ditemukan.'}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-yosilat-black py-6 px-4 print:p-0 print:bg-white">
      <style>{`
        @page { size: 285mm 90mm; margin: 0; }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .kw-sheet {
          width: 285mm;
          min-height: 90mm;
          background: #fff;
          color: #000;
          font-family: Arial, Helvetica, sans-serif;
          padding: 7mm 8mm;
          box-sizing: border-box;
          margin: 0 auto;
          border: 1px solid #ddd;
        }
        .kw-title { font-weight: 800; letter-spacing: 0.5px; }
        .kw-field { border: 1px solid #000; padding: 1.5mm 2mm; min-height: 8mm; font-size: 11px; }
        .kw-label { font-size: 9px; font-weight: 700; text-transform: uppercase; }
        .kw-box { border: 1px solid #000; }
        .kw-table { width: 100%; border-collapse: collapse; font-size: 10px; }
        .kw-table th, .kw-table td { border: 1px solid #000; padding: 1.2mm 2mm; text-align: left; }
        .kw-table .num { text-align: right; }
        .kw-total { font-size: 15px; font-weight: 800; }
        @media print {
          .kw-no-print { display: none !important; }
          .kw-sheet { border: none; margin: 0; }
        }
      `}</style>

      <div className="kw-no-print max-w-5xl mx-auto flex items-center justify-between mb-4">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-sm font-bold text-yosilat-gold/80 hover:text-yosilat-gold transition-colors">
          <ArrowLeft size={16} /> Kembali
        </button>
        <button onClick={() => window.print()} className="btn btn-emas inline-flex items-center gap-2">
          <Printer size={16} /> Cetak / Unduh PDF
        </button>
      </div>

      <div className="kw-sheet">
        {/* Header */}
        <div className="flex items-start justify-between" style={{ borderBottom: '1.5px solid #000', paddingBottom: '3mm' }}>
          <div className="flex items-center gap-3">
            <img src="/singa.png" alt="logo" style={{ height: '16mm', width: 'auto' }} />
            <div>
              <div className="kw-title" style={{ fontSize: '13px', textTransform: 'uppercase' }}>{data.event.nama}</div>
              <div style={{ fontSize: '10px', marginTop: '1mm' }}>Tahun {data.event.tahun}</div>
              {data.event.subjudul && <div style={{ fontSize: '9px', color: '#333' }}>{data.event.subjudul}</div>}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="kw-title" style={{ fontSize: '22px', textTransform: 'uppercase' }}>Kwitansi</div>
            <div className="kw-title" style={{ fontSize: '11px', textTransform: 'uppercase', marginTop: '1mm' }}>Biaya Pendaftaran</div>
            {data.nomor_kwitansi && <div style={{ fontSize: '9px', marginTop: '1mm' }}>No: {data.nomor_kwitansi}</div>}
          </div>
        </div>

        {/* Field Terima dari / Kontingen / Jumlah uang */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.3fr', gap: '3mm', margin: '3mm 0' }}>
          <div>
            <div className="kw-label">Terima Dari</div>
            <div className="kw-field">{data.terima_dari}</div>
          </div>
          <div>
            <div className="kw-label">Kontingen</div>
            <div className="kw-field">{data.kontingen}</div>
          </div>
          <div>
            <div className="kw-label">Jumlah Uang</div>
            <div className="kw-field">{data.terbilang}</div>
          </div>
        </div>

        {/* Untuk Pembayaran */}
        <div className="kw-box">
          <div className="kw-label" style={{ padding: '1.5mm 2mm', borderBottom: '1px solid #000' }}>Untuk Pembayaran</div>
          <div style={{ padding: '2mm' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, marginBottom: '1.5mm' }}>{data.event.nama}</div>
            <table className="kw-table">
              <thead>
                <tr>
                  <th style={{ width: '8%' }}>No</th>
                  <th>Keterangan</th>
                  <th style={{ width: '15%' }}>Jumlah Peserta</th>
                  <th style={{ width: '22%' }}>Harga Satuan</th>
                  <th style={{ width: '22%' }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {data.rincian.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{r.keterangan}</td>
                    <td className="num">{r.jumlah}</td>
                    <td className="num">{fmtRupiah(r.harga_satuan)}</td>
                    <td className="num">{fmtRupiah(r.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Total */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '3mm 0' }}>
          <div style={{ border: '1.5px solid #000', padding: '2mm 4mm' }}>
            <span style={{ fontSize: '10px', fontWeight: 700, marginRight: '5mm', textTransform: 'uppercase' }}>Total Pembayaran</span>
            <span className="kw-total">{fmtRupiah(data.total)}</span>
          </div>
        </div>

        {/* Tanda tangan */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1mm' }}>
          <div style={{ width: '55mm', textAlign: 'center' }}>
            <div style={{ fontSize: '9px' }}>{data.kota || '............'}{data.tanggal ? ', ' + data.tanggal : ''}</div>
            <div className="kw-label" style={{ marginTop: '1mm' }}>Panitia / Bendahara</div>
            <div style={{ height: '13mm' }} />
            <div style={{ borderTop: '1px solid #000', fontSize: '9px', paddingTop: '1mm' }}>( ................................... )</div>
            <div style={{ fontSize: '8px', marginTop: '2mm', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '2mm' }}>
              <span>Stempel Organisasi</span>
              <span style={{ display: 'inline-block', width: '10mm', height: '10mm', border: '1px solid #000', borderRadius: '50%' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}