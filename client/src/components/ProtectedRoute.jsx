import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './Spinner';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <div className="page-loading"><Spinner label="Loading your account" /></div>;
  return user ? children : <Navigate to={`/login?redirect=${encodeURIComponent(pathname)}`} replace />;
}
