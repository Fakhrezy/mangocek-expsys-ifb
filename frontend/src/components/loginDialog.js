import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import API_BASE from '../config';
import { simpanSesi } from '../lib/auth';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Input, Label } from './ui/input';

export default function LoginDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isRegister ? { username, email, password } : { email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Terjadi kesalahan. Coba lagi.');
      } else if (isRegister) {
        toast.success('Akun dibuat. Silakan masuk.');
        setIsRegister(false);
      } else {
        simpanSesi(data);
        setPassword('');
        onOpenChange(false);
        toast.success(`Selamat datang, ${data.user.username}`);
        navigate(data.user.role === 'admin' ? '/dashboard' : '/landing');
      }
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <div className="space-y-1.5">
          <DialogTitle>{isRegister ? 'Buat akun' : 'Masuk'}</DialogTitle>
          <DialogDescription>
            {isRegister ? 'Isi data berikut untuk membuat akun.' : 'Gunakan akun Mangocek Anda.'}
          </DialogDescription>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-4">
          {isRegister && (
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading && <LoaderCircle className="animate-spin" />}
            {isRegister ? 'Buat akun' : 'Masuk'}
          </Button>
          <Button type="button" variant="link" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
            {isRegister ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Buat akun'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
