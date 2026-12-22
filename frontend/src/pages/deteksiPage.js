import { useState } from 'react';
import Mangga from '../components/mangga';
import PemeriksaBuah from '../components/pemeriksaBuah';
import RiwayatSaya from '../components/riwayatSaya';

export default function DeteksiPage() {
  const [versi, setVersi] = useState(0);

  return (
    <main className="container max-w-3xl pb-28 pt-10">
      <h1 className="text-3xl font-semibold">Deteksi kualitas buah</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Unggah foto untuk mengetahui apakah mangga masih muda, sudah masak, atau busuk.</p>
      <PemeriksaBuah onNewLog={() => setVersi((v) => v + 1)} />
      <RiwayatSaya jenis="prediksi" versi={versi} kosong="Belum ada foto yang diperiksa.">
        {(r) => <span className="flex items-center gap-2 font-medium"><Mangga kondisi={r.label} size={24} />{r.label} <span className="font-normal text-muted-foreground">{Number(r.confidence).toFixed(1)}%</span></span>}
      </RiwayatSaya>
    </main>
  );
}
