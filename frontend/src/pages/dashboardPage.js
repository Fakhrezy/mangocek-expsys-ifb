import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AnimatePresence, motion } from 'motion/react';
import { Check, History, Leaf, LogOut, Pencil, RefreshCw, ScanSearch, Trash2, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import KnowledgeBaseTable from '../components/knowledgeBaseTable';
import Logo from '../components/logo';
import Mangga from '../components/mangga';
import PemeriksaBuah from '../components/pemeriksaBuah';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import Konfirmasi from '../components/ui/konfirmasi';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import API_BASE from '../config';
import { authHeader, getUser, hapusSesi } from '../lib/auth';

const MENU = [
  { key: 'prediksi', label: 'Prediksi', Icon: ScanSearch },
  { key: 'riwayat', label: 'Riwayat', Icon: History },
  { key: 'penyakit', label: 'Penyakit', Icon: Leaf },
  { key: 'pengguna', label: 'Pengguna', Icon: Users },
];

function Ringkasan({ stats }) {
  const items = [
    ['Prediksi', stats.totalPrediksi, History],
    ['Penyakit', stats.totalPenyakit, Leaf],
    ['Pengguna', stats.totalUsers, Users],
  ];
  return (
    <dl className="mb-6 grid grid-cols-3 gap-3 md:gap-4">
      {items.map(([label, value, Icon]) => (
        <Card key={label} className="p-4">
          <dt className="flex items-center justify-between text-sm text-muted-foreground">{label}<Icon className="hidden size-4 sm:block" /></dt>
          <dd className="mt-1 text-2xl font-semibold">{value ?? '-'}</dd>
        </Card>
      ))}
    </dl>
  );
}

function Riwayat() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('memuat');

  const fetchData = () => {
    setStatus('memuat');
    axios.get(`${API_BASE}/prediksi-log`, { headers: authHeader() })
      .then((res) => { setRows(res.data || []); setStatus('siap'); })
      .catch(() => setStatus('gagal'));
  };

  useEffect(fetchData, []);

  const pesan = { memuat: 'Memuat riwayat...', gagal: 'Riwayat gagal dimuat. Tekan Muat ulang.', siap: 'Belum ada prediksi. Unggah foto di menu Prediksi.' }[status];

  return (
    <Card>
      <div className="flex justify-end border-b p-4">
        <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className={status === 'memuat' ? 'animate-spin' : ''} /> Muat ulang</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Hasil</TableHead><TableHead>Kepercayaan</TableHead><TableHead>Pengguna</TableHead><TableHead>Nama file</TableHead><TableHead>Waktu</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {status !== 'siap' || rows.length === 0
            ? <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">{pesan}</TableCell></TableRow>
            : rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell><span className="flex items-center gap-2 font-medium"><Mangga kondisi={r.label} size={24} />{r.label}</span></TableCell>
                <TableCell>{parseFloat(r.confidence).toFixed(1)}%</TableCell>
                <TableCell>{r.username || '-'}</TableCell>
                <TableCell className="text-muted-foreground">{r.nama_file || '-'}</TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{new Date(r.waktu).toLocaleString('id-ID')}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function Pengguna({ onChange }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('memuat');
  const [edit, setEdit] = useState(null);

  useEffect(() => {
    axios.get(`${API_BASE}/users`, { headers: authHeader() })
      .then((res) => { setRows(res.data.users || []); setStatus('siap'); })
      .catch(() => setStatus('gagal'));
  }, []);

  const handleSimpan = async () => {
    try {
      await axios.put(`${API_BASE}/users/${edit.id}`, { username: edit.username, email: edit.email }, { headers: authHeader() });
      setRows((prev) => prev.map((u) => (u.id === edit.id ? { ...u, ...edit } : u)));
      setEdit(null);
      toast.success('Perubahan disimpan');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Pengguna gagal disimpan');
    }
  };

  const handleHapus = async (u) => {
    try {
      await axios.delete(`${API_BASE}/users/${u.id}`, { headers: authHeader() });
      setRows((prev) => prev.filter((x) => x.id !== u.id));
      toast.success(`${u.username} dihapus`);
      onChange();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Pengguna gagal dihapus');
    }
  };

  if (status !== 'siap') return <p className="text-sm text-muted-foreground">{status === 'memuat' ? 'Memuat pengguna...' : 'Data pengguna gagal dimuat. Muat ulang halaman.'}</p>;

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Username</TableHead><TableHead>Email</TableHead><TableHead>Peran</TableHead><TableHead><span className="sr-only">Aksi</span></TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((u) => {
            const diedit = edit?.id === u.id;
            return (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{diedit ? <Input aria-label="Username" className="min-w-32" value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /> : u.username}</TableCell>
                <TableCell>{diedit ? <Input aria-label="Email" type="email" className="min-w-48" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /> : u.email}</TableCell>
                <TableCell><Badge className={u.role === 'admin' ? 'border-transparent bg-primary text-primary-foreground' : ''}>{u.role}</Badge></TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    {diedit ? (
                      <>
                        <Button variant="ghost" size="icon" aria-label="Simpan" onClick={handleSimpan}><Check /></Button>
                        <Button variant="ghost" size="icon" aria-label="Batal" onClick={() => setEdit(null)}><X /></Button>
                      </>
                    ) : (
                      <>
                        <Button variant="ghost" size="icon" aria-label={`Edit ${u.username}`} onClick={() => setEdit({ id: u.id, username: u.username, email: u.email })}><Pencil /></Button>
                        <Konfirmasi judul={`Hapus ${u.username}?`} deskripsi="Akun ini tidak bisa dikembalikan setelah dihapus." aksi="Hapus" bahaya onConfirm={() => handleHapus(u)}>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`Hapus ${u.username}`}><Trash2 /></Button>
                        </Konfirmasi>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [aktif, setAktif] = useState('prediksi');
  const [stats, setStats] = useState({});

  const fetchStats = () => {
    axios.get(`${API_BASE}/stats`, { headers: authHeader() }).then((res) => setStats(res.data)).catch(() => {});
  };

  useEffect(fetchStats, []);

  const handleLogout = () => {
    hapusSesi();
    navigate('/landing');
    toast.success('Anda sudah keluar');
  };

  const panel = {
    prediksi: <PemeriksaBuah onNewLog={fetchStats} />,
    riwayat: <Riwayat />,
    penyakit: <KnowledgeBaseTable onChange={fetchStats} />,
    pengguna: <Pengguna onChange={fetchStats} />,
  };

  return (
    <div className="min-h-screen md:grid md:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-30 flex flex-wrap items-center gap-x-2 border-b bg-background p-3 md:h-screen md:flex-col md:flex-nowrap md:items-stretch md:border-b-0 md:border-r">
        <Link to="/landing" title="Lihat situs" className="mr-auto rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:mb-5 md:mt-1 md:px-2">
          <Logo />
        </Link>
        <nav aria-label="Menu admin" className="order-3 mt-2 grid w-full grid-cols-4 gap-1 md:order-none md:mt-0 md:grid-cols-1">
          {MENU.map(({ key, label, Icon }) => (
            <button key={key} onClick={() => setAktif(key)} aria-current={aktif === key ? 'page' : undefined} className="relative flex h-14 flex-col items-center justify-center gap-1 rounded-md text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground md:h-10 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm">
              {aktif === key && <motion.span layoutId="menu-admin-aktif" className="absolute inset-0 rounded-md bg-accent" transition={{ type: 'spring', bounce: 0, visualDuration: 0.25 }} />}
              <Icon className="relative size-4" /><span className="relative">{label}</span>
            </button>
          ))}
        </nav>
        <Konfirmasi judul="Keluar dari akun?" deskripsi="Anda perlu masuk lagi untuk membuka dashboard." aksi="Keluar" onConfirm={handleLogout}>
          <Button variant="ghost" className="text-muted-foreground md:mt-auto md:justify-start md:gap-3 md:px-3"><LogOut /> Keluar</Button>
        </Konfirmasi>
      </aside>

      <main className="px-4 pb-28 pt-6 md:px-8">
        <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4">
          <h1 className="text-2xl font-semibold">{MENU.find((m) => m.key === aktif).label}</h1>
          <p className="text-sm text-muted-foreground">{getUser()?.username}</p>
        </header>
        <Ringkasan stats={stats} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={aktif} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {panel[aktif]}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
