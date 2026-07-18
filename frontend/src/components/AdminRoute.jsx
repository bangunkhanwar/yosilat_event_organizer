import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminRoute({ children }) {
  const { isLoggedIn, role } = useAuth();
  if (!isLoggedIn || role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}