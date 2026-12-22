import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImageUp, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import API_BASE from '../config';
import { authHeader } from '../lib/auth';
import Mangga from './mangga';
import { buttonVariants } from './ui/button';
import { Card } from './ui/card';

// Dipakai halaman Deteksi dan panel Prediksi di dashboard.
export default function PemeriksaBuah({ onNewLog }) {
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    setPreview(URL.createObjectURL(file));
    setLoading(true);
    setResult(null);
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await fetch(`${API_BASE}/predict`, { method: 'POST', headers: authHeader(), body: formData });
      const data = await res.json();
      if (res.ok) {
        setResult({ ok: true, label: data.label, confidence: Number(data.confidence) });
        if (onNewLog) onNewLog();
      } else {
        setResult({ ok: false, msg: data.error || data.message || 'Gambar gagal diproses.' });
      }
    } catch {
      setResult({ ok: false, msg: 'Gagal menghubungi server. Periksa koneksi, lalu coba lagi.' });
    } finally {
      setLoading(false);
    }
  };

  const status = loading ? 'proses' : !result ? 'kosong' : result.ok ? 'hasil' : 'gagal';

  return (
    <Card className="grid max-w-3xl gap-6 p-6 md:grid-cols-2">
      <div>
        <input id="foto-mangga" className="peer sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUpload} disabled={loading} />
        <label htmlFor="foto-mangga" className="flex h-64 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-input bg-muted p-4 text-center transition-colors hover:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
          {preview ? (
            <img src={preview} alt="Foto mangga yang dipilih" className="max-h-full max-w-full rounded-md object-contain" />
          ) : (
            <>
              <ImageUp className="mb-2 size-6 text-muted-foreground" />
              <span className="text-sm font-medium">Pilih foto mangga</span>
              <span className="text-sm text-muted-foreground">JPG, PNG, atau WebP, maksimal 10 MB</span>
            </>
          )}
        </label>
        {preview && !loading && (
          <label htmlFor="foto-mangga" className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-3' })}>
            <RefreshCw /> Ganti foto
          </label>
        )}
      </div>

      <div className="flex min-h-40 items-center" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={status} className="w-full" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {status === 'proses' && <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Memeriksa foto...</p>}
            {status === 'kosong' && (
              <>
                <p className="font-medium">Hasil akan muncul di sini</p>
                <p className="mt-1 text-sm text-muted-foreground">Foto satu buah dari dekat dengan cahaya cukup. Foto dikirim ke Google Gemini untuk memastikan isinya mangga.</p>
              </>
            )}
            {status === 'gagal' && <p className="flex items-center gap-2 text-sm font-medium text-destructive"><TriangleAlert className="size-4 shrink-0" /> {result.msg}</p>}
            {status === 'hasil' && (
              <>
                <Mangga kondisi={result.label} size={88} />
                <p className="mt-3 text-3xl font-semibold tracking-tight">{result.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">Tingkat kepercayaan {result.confidence.toFixed(1)}%</p>
                <div role="meter" aria-label="Tingkat kepercayaan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.confidence} className="mt-3 h-2 overflow-hidden rounded-full bg-accent">
                  <motion.div className="h-full origin-left bg-primary" initial={{ scaleX: 0 }} animate={{ scaleX: result.confidence / 100 }} transition={{ duration: 0.5, ease: 'easeOut' }} />
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Card>
  );
}
