import { useState, useEffect } from 'react';
import API_BASE from '../config';
import { motion } from 'motion/react';
import { LoaderCircle, Stethoscope } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Label, Textarea } from '../components/ui/input';

export default function PakarPage() {
  const [knowledgeBase, setKnowledgeBase] = useState([]);
  const [loadingKB, setLoadingKB] = useState(true);
  const [selectedGejala, setSelectedGejala] = useState([]);
  const [hasil, setHasil] = useState([]);
  const [inputTeks, setInputTeks] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/knowledge-base`)
      .then(res => res.json())
      .then(data => { setKnowledgeBase(Array.isArray(data) ? data : []); setLoadingKB(false); })
      .catch(() => setLoadingKB(false));
  }, []);

  const semuaGejala = knowledgeBase.flatMap(p => p.gejala);

  const stemmerIndonesia = (word) => {
    return word
      .replace(/^(me|di|ter|ke|se|ber|pe|per|peng|pen|pem|men|mem|meny)/, '')
      .replace(/(kan|an|i|nya|lah|kah)$/, '');
  };

  const tokenize = (text) => {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .map(stemmerIndonesia);
  };

  const cosineSimilarity = (a, b) => {
    const allWords = [...new Set([...a, ...b])];
    const vecA = allWords.map(word => a.filter(w => w === word).length);
    const vecB = allWords.map(word => b.filter(w => w === word).length);
    const dotProduct = vecA.reduce((sum, val, i) => sum + val * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, val) => sum + val * val, 0));
    return magnitudeA && magnitudeB ? dotProduct / (magnitudeA * magnitudeB) : 0;
  };

  // Terima gejalaIDs langsung agar tidak bergantung pada state yang belum terupdate
  const handleDiagnosa = (gejalaIDs = selectedGejala) => {
    const hasilDeteksi = knowledgeBase.map(p => {
      const cocok = p.gejala.filter(g => gejalaIDs.includes(g.id));
      return { ...p, jumlahCocok: cocok.length };
    }).filter(p => p.jumlahCocok > 0);

    hasilDeteksi.sort((a, b) => b.jumlahCocok - a.jumlahCocok);
    setHasil(hasilDeteksi);
    return hasilDeteksi;
  };

  const handleDiagnosaNLP = () => {
    if (!inputTeks.trim()) return;
    setLoading(true);

    setTimeout(() => {
      const tokenInput = tokenize(inputTeks);

      const cocokGejala = semuaGejala.filter(g => {
        const tokenGejala = tokenize(g.deskripsi);
        return cosineSimilarity(tokenInput, tokenGejala) > 0.5;
      });

      const cocokIDs = cocokGejala.map(g => g.id);
      setSelectedGejala(cocokIDs);

      // Kirim IDs langsung untuk menghindari bug state async
      handleDiagnosa(cocokIDs);

      setLoading(false);
    }, 1000);
  };

  if (loadingKB) {
    return (
      <main className="container max-w-3xl py-10">
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memuat basis data penyakit...</p>
      </main>
    );
  }

  return (
    <main className="container max-w-3xl pb-28 pt-10">
      <h1 className="text-3xl font-semibold">Diagnosa penyakit</h1>
      <p className="mt-2 text-muted-foreground">Tuliskan gejala yang terlihat pada daun, batang, bunga, atau buah.</p>

      <Card className="mt-6 grid gap-3 p-6">
        <Label htmlFor="gejala">Gejala tanaman</Label>
        <Textarea id="gejala" rows={4} placeholder="Contoh: daun bintik-bintik hitam" value={inputTeks} onChange={(e) => setInputTeks(e.target.value)} />
        <Button className="justify-self-start" onClick={handleDiagnosaNLP} disabled={loading || !inputTeks.trim()}>
          {loading ? <LoaderCircle className="animate-spin" /> : <Stethoscope />} Diagnosa
        </Button>
      </Card>

      <div aria-live="polite">
        {!loading && hasil.length === 0 && inputTeks && selectedGejala.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">Belum ada gejala yang cocok. Tulis satu gejala dengan lebih rinci, lalu tekan Diagnosa.</p>
        )}

        {!loading && hasil.length > 0 && (
          <motion.section className="mt-8 grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
            <h2 className="text-lg font-semibold">Kemungkinan penyakit</h2>
            {hasil.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle>{p.nama}</CardTitle>
                  <CardDescription>{p.jumlahCocok} dari {p.gejala.length} gejala cocok</CardDescription>
                </CardHeader>
                <CardContent className="text-sm">
                  <h3 className="font-medium">Pengendalian</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4">{p.pengendalian.map((t, i) => <li key={i}>{t}</li>)}</ul>
                </CardContent>
              </Card>
            ))}
          </motion.section>
        )}
      </div>
    </main>
  );
}
