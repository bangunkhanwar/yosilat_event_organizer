import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/admin/login', { email, password });
      const { token, admin } = res.data;
      login(token, 'admin', admin);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal');
    }
  };

  return (
    <div className="relative min-h-screen bg-yosilat-black text-white flex items-center justify-center px-4 overflow-hidden">
      {/* backdrop */}
      <div className="absolute inset-0 bg-yosilat-glow pointer-events-none" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[
          { top: '15%', left: '-15%', width: '60%', rotate: '-16deg', delay: '0s' },
          { top: '70%', left: '-10%', width: '50%', rotate: '-8deg', delay: '1.2s' },
        ].map((g, i) => (
          <span
            key={i}
            className="absolute h-[2px] bg-gradient-to-r from-transparent via-yosilat-gold to-transparent animate-sabetan motion-reduce:animate-none motion-reduce:opacity-20"
            style={{ top: g.top, left: g.left, width: g.width, transform: `rotate(${g.rotate})`, animationDelay: g.delay }}
          />
        ))}
      </div>

      {/* logo di atas kartu */}
      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-3 mb-8">
          <img
            src="/singa.png"
            alt="Logo YOSILAT"
            className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(235,199,61,0.5)]"
          />
          <div className="leading-tight text-left">
            <p className="font-display text-lg tracking-wide">YOSILAT</p>
            <p className="font-mono text-[9px] text-white/40 tracking-[2px] -mt-1">ADMIN PANEL</p>
          </div>
        </Link>

        <div className="kartu p-6 sm:p-9 text-center shadow-kuat">
          <h1 className="font-display uppercase text-3xl sm:text-4xl text-yosilat-gold mb-2">Admin Login</h1>
          <p className="text-white/50 text-sm sm:text-base mb-8">
            Masuk dengan akun admin yang terdaftar
          </p>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <input
              type="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-yosilat-black border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:border-yosilat-gold transition-colors"
            />
            <input
              type="password"
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-yosilat-black border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:border-yosilat-gold transition-colors"
            />
            <button
              type="submit"
              className="btn btn-emas w-full mt-2"
            >
              Masuk
            </button>
          </form>

          <div className="flex items-center gap-3 my-7 text-white/30 font-mono text-[11px]">
            <span className="flex-1 h-px bg-white/10" />
            PANEL ADMIN
            <span className="flex-1 h-px bg-white/10" />
          </div>

          <button
            onClick={() => navigate('/')}
            className="btn btn-garis w-full"
          >
            ← Kembali ke halaman awal
          </button>
        </div>
      </div>
    </div>
  );
}