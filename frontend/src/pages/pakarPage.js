import { useState } from 'react';
import { motion } from 'motion/react';
import { LoaderCircle, Stethoscope } from 'lucide-react';
import RiwayatSaya from '../components/riwayatSaya';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Label, Textarea } from '../components/ui/input';
import API_BASE from '../config';
import { authHeader } from '../lib/auth';

export default function PakarPage() {
  const [teks, setTeks] = useState('');
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [versi, setVersi] = useState(0);

  const handleDiagnosa = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setHasil(null);
    try {
      const res = await fetch(`${API_BASE}/diagnosa`, {
        method: 'POST',
        headers: { ...authHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ teks }),
      });
      const data = await res.json();
      if (res.ok) {
        setHasil(data.hasil);
        setVersi((v) => v + 1);
      } else {
        setError(data.message || 'Diagnosis gagal. Coba lagi.');
      }
    } catch {
      setError('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container max-w-3xl pb-28 pt-10">
      <h1 className="text-3xl font-semibold">Diagnosa penyakit</h1>
      <p className="mt-2 text-muted-foreground">Tuliskan semua gejala yang terlihat pada daun, batang, bunga, atau buah.</p>

      <Card className="mt-6 p-6">
        <form className="grid gap-3" onSubmit={handleDiagnosa}>
          <Label htmlFor="gejala">Gejala tanaman</Label>
          <Textarea id="gejala" rows={4} maxLength={1000} aria-describedby="gejala-bantuan" placeholder="Contoh: daun kering dan berlubang, buahnya busuk" value={teks} onChange={(e) => setTeks(e.target.value)} />
          <p id="gejala-bantuan" className="text-sm text-muted-foreground">Pisahkan tiap gejala dengan koma dan sebutkan bagian tanamannya.</p>
          <Button type="submit" className="justify-self-start" disabled={loading || !teks.trim()}>
            {loading ? <LoaderCircle className="animate-spin" /> : <Stethoscope />} Diagnosa
          </Button>
        </form>
      </Card>

      <div aria-live="polite">
        {error && <p className="mt-4 text-sm font-medium text-destructive">{error}</p>}
        {hasil?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Belum ada gejala yang cocok. Sebutkan bagian tanaman dan perubahannya, misalnya "daun menggulung".</p>}
        {hasil?.length > 0 && (
          <motion.section className="mt-8 grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
            <h2 className="text-lg font-semibold">Kemungkinan penyakit</h2>
            {hasil.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle>{p.nama}</CardTitle>
                  <CardDescription>{p.cocok.length} dari {p.totalGejala} gejala cocok</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-6 text-sm sm:grid-cols-2">
                  <div>
                    <h3 className="font-medium">Gejala yang cocok</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-4">{p.cocok.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                  <div>
                    <h3 className="font-medium">Pengendalian</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-4">{p.pengendalian.map((t, i) => <li key={i}>{t}</li>)}</ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.section>
        )}
      </div>

      <RiwayatSaya jenis="diagnosa" versi={versi} kosong="Belum ada diagnosis.">
        {(r) => (
          <>
            <p className="font-medium">{r.teks}</p>
            <p className="text-muted-foreground">{r.hasil.length ? r.hasil.map((h) => h.nama).join(', ') : 'Tidak ada yang cocok'}</p>
          </>
        )}
      </RiwayatSaya>
    </main>
  );
}
