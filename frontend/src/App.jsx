import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EventDetail from './pages/EventDetail';
import Kwitansi from './pages/Kwitansi';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';   // ← cukup satu kali
import AdminEventDetail from './pages/AdminEventDetail';
import AdminKontingenDetail from './pages/AdminKontingenDetail';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/event/:ekId" element={<ProtectedRoute><EventDetail /></ProtectedRoute>} />
        <Route path="/kwitansi/:pembayaranId" element={<ProtectedRoute><Kwitansi /></ProtectedRoute>} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/event/:eventId" element={<AdminRoute><AdminEventDetail /></AdminRoute>} />
        <Route path="/admin/kontingen/:id" element={<AdminRoute><AdminKontingenDetail /></AdminRoute>} />
        <Route path="*" element={<div className="min-h-screen bg-yosilat-hero flex items-center justify-center text-yosilat-gold">Halaman tidak ditemukan</div>} />
      </Routes>
    </AuthProvider>
  );
}