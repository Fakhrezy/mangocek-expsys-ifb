import PemeriksaBuah from '../components/pemeriksaBuah';

export default function DeteksiPage() {
  return (
    <main className="container max-w-3xl pb-28 pt-10">
      <h1 className="text-3xl font-semibold">Deteksi kualitas buah</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Unggah foto untuk mengetahui apakah mangga masih muda, sudah masak, atau busuk.</p>
      <PemeriksaBuah />
    </main>
  );
}
