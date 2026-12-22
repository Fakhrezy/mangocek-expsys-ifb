import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, LayoutDashboard, LogIn, LogOut, ScanSearch, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import { hapusSesi, isAdmin, isLoggedIn } from '../lib/auth';
import LoginDialog from './loginDialog';
import Logo from './logo';
import { Button } from './ui/button';
import Konfirmasi from './ui/konfirmasi';

const MENU = [
  ['/landing', 'Informasi', BookOpen],
  ['/deteksi', 'Deteksi', ScanSearch],
  ['/pakar', 'Pakar', Stethoscope],
];

export default function Navbar() {
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const menu = isAdmin() ? [...MENU, ['/dashboard', 'Dashboard', LayoutDashboard]] : MENU;

  const handleLogout = () => {
    hapusSesi();
    navigate('/landing');
    toast.success('Anda sudah keluar');
  };

  return (
    <header className="sticky top-0 z-30 border-b bg-background">
      <div className="container flex flex-wrap items-center gap-x-4 gap-y-1 py-2 md:h-16 md:flex-nowrap md:py-0">
        <Link to="/landing" className="mr-auto rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>
        <nav aria-label="Menu utama" className="order-3 flex w-full md:order-none md:w-auto md:gap-1">
          {menu.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-md px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground md:h-9 md:px-3 md:text-sm">
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="menu-aktif" className="absolute inset-0 rounded-md bg-accent" transition={{ type: 'spring', bounce: 0, visualDuration: 0.25 }} />}
                  <Icon className="relative hidden size-4 min-[420px]:block" />
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        {isLoggedIn() ? (
          <Konfirmasi judul="Keluar dari akun?" deskripsi="Anda perlu masuk lagi untuk memakai Deteksi dan Pakar." aksi="Keluar" onConfirm={handleLogout}>
            <Button variant="outline" size="sm"><LogOut /> Keluar</Button>
          </Konfirmasi>
        ) : (
          <Button size="sm" onClick={() => setLoginOpen(true)}><LogIn /> Masuk</Button>
        )}
      </div>
      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </header>
  );
}
