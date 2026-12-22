import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { LogIn, ScanSearch, Search, Stethoscope } from 'lucide-react';
import LoginDialog from '../components/loginDialog';
import Mangga from '../components/mangga';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import dataCadangan from '../data/knowledgeBase.json';
import API_BASE from '../config';
import { isLoggedIn } from '../lib/auth';

export default function LandingPage() {
  const location = useLocation();
  const masuk = isLoggedIn();
  const [loginOpen, setLoginOpen] = useState(!masuk && !!location.state?.login);
  const [cari, setCari] = useState('');
  // Data bawaan tampil lebih dulu dan tetap dipakai bila server tidak terjangkau.
  const [semuaPenyakit, setSemuaPenyakit] = useState(dataCadangan.penyakit);

  useEffect(() => {
    fetch(`${API_BASE}/knowledge-base`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (Array.isArray(data)) setSemuaPenyakit(data); })
      .catch(() => {});
  }, []);

  const kata = cari.trim().toLowerCase();
  const penyakit = semuaPenyakit.filter((p) =>
    [p.nama, ...p.gejala.map((g) => g.deskripsi)].some((t) => t.toLowerCase().includes(kata))
  );

  return (
    <>
      <main className="container">
        <section className="grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-4xl font-semibold leading-[1.1] md:text-5xl">Kenali penyakit mangga dan kualitas buahnya</h1>
            <p className="mt-4 max-w-md text-lg text-muted-foreground">Diagnosis penyakit dari gejala, dan periksa kondisi buah dari foto.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {masuk ? (
                <>
                  <Button size="lg" asChild><Link to="/pakar"><Stethoscope /> Diagnosa penyakit</Link></Button>
                  <Button size="lg" variant="outline" asChild><Link to="/deteksi"><ScanSearch /> Periksa buah</Link></Button>
                </>
              ) : (
                <>
                  <Button size="lg" onClick={() => setLoginOpen(true)}><LogIn /> Masuk untuk mulai</Button>
                  <Button size="lg" variant="outline" asChild><a href="#penyakit">Lihat daftar penyakit</a></Button>
                </>
              )}
            </div>
          </div>
          <motion.img
            src="/images/hero-mangga.webp" alt="Ilustrasi buah mangga utuh dan potongan mangga"
            width="1000" height="750" fetchPriority="high" className="mx-auto h-auto w-full max-w-md"
            initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0, visualDuration: 0.5 }}
          />
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ScanSearch className="size-5" /> Periksa buah dari foto</CardTitle>
              <CardDescription>Unggah satu foto, lalu lihat kondisi buah dan tingkat kepercayaannya.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex gap-8">
                {['Muda', 'Masak', 'Busuk'].map((k) => (
                  <li key={k} className="grid justify-items-center gap-2 text-sm font-medium"><Mangga kondisi={k} size={64} />{k}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Stethoscope className="size-5" /> Diagnosa dari gejala</CardTitle>
              <CardDescription>Tulis yang Anda lihat dengan kalimat biasa. Gejala dicocokkan dengan {semuaPenyakit.length} penyakit.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="rounded-md bg-accent px-4 py-3 text-sm">{dataCadangan.penyakit[1].gejala[2].deskripsi}</p>
            </CardContent>
          </Card>
        </section>

        <section id="penyakit" className="py-16 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold">Penyakit pada mangga</h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input type="search" aria-label="Cari nama atau gejala" placeholder="Cari nama atau gejala" className="pl-9" value={cari} onChange={(e) => setCari(e.target.value)} />
            </div>
          </div>
          <Accordion type="single" collapsible className="mt-6 rounded-lg border px-5">
            {penyakit.map((p) => (
              <AccordionItem key={p.nama} value={p.nama}>
                <AccordionTrigger>
                  <span className="flex-1">{p.nama}</span>
                  <span className="text-sm font-normal text-muted-foreground">{p.gejala.length} gejala</span>
                </AccordionTrigger>
                <AccordionContent className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="font-medium">Gejala</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">{p.gejala.map((g) => <li key={g.id}>{g.deskripsi}</li>)}</ul>
                  </div>
                  <div>
                    <h3 className="font-medium">Pengendalian</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">{p.pengendalian.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
            {penyakit.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada penyakit dengan kata "{cari}". Coba daun, batang, atau buah.</p>}
          </Accordion>
        </section>
      </main>

      <footer className="border-t">
        <p className="container py-6 pr-24 text-sm text-muted-foreground">Mangocek, sistem pakar penyakit tanaman mangga</p>
      </footer>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </>
  );
}
