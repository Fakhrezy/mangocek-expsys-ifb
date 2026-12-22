import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { isAdmin } from '../lib/auth';

export default function AdminRoute({ children }) {
  const boleh = isAdmin();

  useEffect(() => {
    if (!boleh) toast.error('Halaman ini khusus admin', { id: 'akses' });
  }, [boleh]);

  return boleh ? children : <Navigate to="/landing" replace state={{ login: true }} />;
}
