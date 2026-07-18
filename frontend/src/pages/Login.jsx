// src/pages/Login.jsx
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/client.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSuccess = async (credentialResponse) => {
    try {
      const res = await api.post('/auth/google', { credential: credentialResponse.credential });
      const { token, user } = res.data;
      login(token, 'user', user);
      navigate('/dashboard');
    } catch (err) {
      alert('Login gagal: ' + (err.response?.data?.message || err.message));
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

      {/* logo mengambang kecil di atas kartu */}
      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-3 mb-8">
          <img
            src="/singa.png"
            alt="Logo YOSILAT"
            className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(235,199,61,0.5)]"
          />
          <div className="leading-tight text-left">
            <p className="font-display text-lg tracking-wide">YOSILAT</p>
            <p className="font-mono text-[9px] text-white/40 tracking-[2px] -mt-1">NATIONAL CHAMPIONSHIP</p>
          </div>
        </Link>

        <div className="kartu p-6 sm:p-9 text-center shadow-kuat">
          <h1 className="font-display uppercase text-3xl sm:text-4xl text-yosilat-gold mb-2">Masuk</h1>
          <p className="text-white/50 text-sm sm:text-base mb-8">
            Gunakan akun Google untuk melanjutkan
          </p>

          <div className="flex justify-center">
            <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={() => alert('Login Google gagal.')}
                size="large"
                shape="pill"
                theme="filled_black"
              />
            </GoogleOAuthProvider>
          </div>

          <div className="flex items-center gap-3 my-7 text-white/30 font-mono text-[11px]">
            <span className="flex-1 h-px bg-white/10" />
            AMAN & TERVERIFIKASI
            <span className="flex-1 h-px bg-white/10" />
          </div>

          <button
            onClick={() => navigate('/')}
            className="btn btn-garis w-full"
          >
            ← Kembali ke halaman awal
          </button>

          <p className="mt-6 text-xs text-white/35">
            Belum punya akun? Login pertama kali akan otomatis mendaftarkan Anda.
          </p>
        </div>
      </div>
    </div>
  );
}