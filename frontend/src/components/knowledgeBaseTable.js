import { useEffect, useId, useState } from 'react';
import { LoaderCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import API_BASE from '../config';
import { authHeader } from '../lib/auth';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Input, Label } from './ui/input';
import Konfirmasi from './ui/konfirmasi';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

let nomor = 0;
const butir = (teks = '', fokus = false) => ({ key: ++nomor, teks, fokus });
const isiButir = (daftar) => daftar.map((b) => b.teks.trim()).filter(Boolean);
const formKosong = () => ({ id: null, nama: '', gejala: [butir()], pengendalian: [butir()] });

const kirim = async (path, method, body) => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { ...authHeader(), 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Permintaan gagal');
};

const Daftar = ({ isi }) => <ul className="list-disc space-y-1 pl-4">{isi.map((t, i) => <li key={i}>{t}</li>)}</ul>;

// Satu kolom per butir; Enter menambah kolom baru di bawahnya.
function InputDaftar({ label, placeholder, daftar, onChange }) {
  const id = useId();
  const nama = label.toLowerCase();
  const tambah = (posisi) => onChange([...daftar.slice(0, posisi), butir('', true), ...daftar.slice(posisi)]);

  return (
    <div role="group" aria-labelledby={id} className="grid gap-2">
      <span id={id} className="text-sm font-medium">{label}</span>
      {daftar.map((b, i) => (
        <div key={b.key} className="flex gap-1">
          <Input
            aria-label={`${label} ${i + 1}`}
            placeholder={placeholder}
            value={b.teks}
            autoFocus={b.fokus}
            onChange={(e) => onChange(daftar.map((x) => (x.key === b.key ? { ...x, teks: e.target.value } : x)))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              if (b.teks.trim()) tambah(i + 1);
            }}
          />
          {daftar.length > 1 && (
            <Button type="button" variant="ghost" size="icon" aria-label={`Hapus ${nama} ${i + 1}`} onClick={() => onChange(daftar.filter((x) => x.key !== b.key))}><X /></Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => tambah(daftar.length)}><Plus /> Tambah {nama}</Button>
    </div>
  );
}

export default function KnowledgeBaseTable({ onChange }) {
  const [data, setData] = useState([]);
  const [status, setStatus] = useState('memuat');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(formKosong);
  const [menyimpan, setMenyimpan] = useState(false);

  const fetchData = () =>
    fetch(`${API_BASE}/knowledge-base`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((json) => { setData(json); setStatus('siap'); })
      .catch(() => setStatus('gagal'));

  useEffect(() => { fetchData(); }, []);

  const selesai = async (pesan) => {
    toast.success(pesan);
    await fetchData();
    if (onChange) onChange();
  };

  const bukaForm = (p) => {
    setForm(p ? { id: p.id, nama: p.nama, gejala: p.gejala.map((g) => butir(g.deskripsi)), pengendalian: p.pengendalian.map((t) => butir(t)) } : formKosong());
    setOpen(true);
  };

  const handleSimpan = async (e) => {
    e.preventDefault();
    const isi = { nama: form.nama.trim(), gejala: isiButir(form.gejala), pengendalian: isiButir(form.pengendalian) };
    if (!isi.nama || !isi.gejala.length || !isi.pengendalian.length) {
      toast.error('Isi nama, minimal satu gejala, dan satu pengendalian.');
      return;
    }
    setMenyimpan(true);
    try {
      await (form.id ? kirim(`/penyakit/${form.id}`, 'PUT', isi) : kirim('/penyakit', 'POST', isi));
      setOpen(false);
      await selesai(form.id ? 'Perubahan disimpan' : 'Penyakit ditambahkan');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  const handleHapus = async (p) => {
    try {
      await kirim(`/penyakit/${p.id}`, 'DELETE');
      await selesai(`${p.nama} dihapus`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (status === 'memuat') return <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat data penyakit...</p>;
  if (status === 'gagal') return <p className="text-sm font-medium text-destructive">Data penyakit gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>;

  const ubah = (kolom) => (nilai) => setForm({ ...form, [kolom]: nilai });

  return (
    <>
      <Card>
        <div className="flex items-center justify-between gap-3 border-b p-4">
          <p className="text-sm text-muted-foreground">Dipakai oleh Pakar, landing, dan MangoBot.</p>
          <Button size="sm" onClick={() => bukaForm(null)}><Plus /> Tambah</Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Penyakit</TableHead><TableHead>Gejala</TableHead><TableHead>Pengendalian</TableHead><TableHead><span className="sr-only">Aksi</span></TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && <TableRow><TableCell colSpan={4} className="py-10 text-center text-muted-foreground">Belum ada penyakit. Tekan Tambah untuk mengisi data pertama.</TableCell></TableRow>}
            {data.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="min-w-36 align-top font-medium">{p.nama}</TableCell>
                <TableCell className="min-w-60 align-top"><Daftar isi={p.gejala.map((g) => g.deskripsi)} /></TableCell>
                <TableCell className="min-w-60 align-top"><Daftar isi={p.pengendalian} /></TableCell>
                <TableCell className="align-top">
                  <div className="flex justify-end">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${p.nama}`} onClick={() => bukaForm(p)}><Pencil /></Button>
                    <Konfirmasi judul={`Hapus ${p.nama}?`} deskripsi="Gejala dan pengendaliannya ikut terhapus dan tidak bisa dikembalikan." aksi="Hapus" bahaya onConfirm={() => handleHapus(p)}>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`Hapus ${p.nama}`}><Trash2 /></Button>
                    </Konfirmasi>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg pb-0">
          <div className="space-y-1.5">
            <DialogTitle>{form.id ? 'Edit penyakit' : 'Tambah penyakit'}</DialogTitle>
            <DialogDescription>Isi satu gejala atau tindakan per kolom.</DialogDescription>
          </div>
          <form onSubmit={handleSimpan} className="grid gap-4">
            <div className="grid gap-2"><Label htmlFor="kb-nama">Nama penyakit</Label><Input id="kb-nama" value={form.nama} onChange={(e) => ubah('nama')(e.target.value)} required /></div>
            <InputDaftar label="Gejala" placeholder="Contoh: daun menggulung" daftar={form.gejala} onChange={ubah('gejala')} />
            <InputDaftar label="Pengendalian" placeholder="Contoh: pangkas bagian yang terserang" daftar={form.pengendalian} onChange={ubah('pengendalian')} />
            <div className="sticky bottom-0 -mx-6 flex justify-end gap-2 border-t bg-background px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={menyimpan}>{menyimpan && <LoaderCircle className="animate-spin" />} Simpan</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
