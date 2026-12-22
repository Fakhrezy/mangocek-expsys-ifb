import { useEffect, useState } from 'react';
import API_BASE from '../config';
import { authHeader } from '../lib/auth';
import { Card } from './ui/card';

// 10 riwayat terakhir milik pengguna. Ubah `versi` untuk memuat ulang.
export default function RiwayatSaya({ jenis, versi, kosong, children }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('memuat');

  useEffect(() => {
    let aktif = true;
    fetch(`${API_BASE}/riwayat/${jenis}`, { headers: authHeader() })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => { if (aktif) { setRows(data); setStatus('siap'); } })
      .catch(() => { if (aktif) setStatus('gagal'); });
    return () => { aktif = false; };
  }, [jenis, versi]);

  const pesan = { memuat: 'Memuat riwayat...', gagal: 'Riwayat gagal dimuat. Muat ulang halaman untuk mencoba lagi.', siap: kosong }[status];

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Riwayat Anda</h2>
      {status !== 'siap' || rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{pesan}</p>
      ) : (
        <Card className="mt-3">
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <div className="min-w-0 break-words">{children(r)}</div>
                <time className="text-muted-foreground" dateTime={r.waktu}>{new Date(r.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</time>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
