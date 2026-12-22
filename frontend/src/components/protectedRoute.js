import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { isLoggedIn } from '../lib/auth';

export default function ProtectedRoute({ children }) {
  const boleh = isLoggedIn();

  useEffect(() => {
    if (!boleh) toast.error('Masuk dulu untuk membuka halaman ini', { id: 'akses' });
  }, [boleh]);

  return boleh ? children : <Navigate to="/landing" replace state={{ login: true }} />;
}
