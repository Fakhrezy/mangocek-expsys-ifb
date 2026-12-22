// Mencocokkan keluhan pengguna dengan gejala di basis data, satu per satu.
const { Stemmer } = require('sastrawijs');
const stemmer = new Stemmer();

const AMBANG = 0.7;
const BAGIAN = new Set(['daun', 'batang', 'cabang', 'ranting', 'buah', 'bunga', 'kulit', 'akar']);
const INGKAR = /\b(tidak|tak|bukan|tanpa|belum)\b/;
const SINONIM = { rontok: 'gugur', bolong: 'lubang', getah: 'blendok', keluar: 'luar' };
const ABAIKAN = new Set(('yang pada di dan atau ada terdapat berupa seperti tampak terlihat dapat akan jika dari dengan ke '
  + 'sebagai menjadi nya ini itu saya pohon tanaman mangga sangat banyak sudah mulai jadi semua sebagian').split(' '));

const kataDasar = (teks) => [...new Set(
  teks.toLowerCase().split(/[^a-z]+/).filter((k) => k && !ABAIKAN.has(k)).map((k) => stemmer.stem(SINONIM[k] || k))
)];

// "daun kering dan berlubang" menjadi "daun kering" dan "daun berlubang": bagian tanaman diwarisi dari klausa sebelumnya.
function pecahKeluhan(teks) {
  let bagianTerakhir = [];
  return teks.toLowerCase().split(/[.,;\n]+|\b(?:dan|serta|lalu|kemudian|juga|tetapi|tapi|namun)\b/).map((klausa) => {
    let kata = kataDasar(klausa);
    const bagian = kata.filter((k) => BAGIAN.has(k));
    if (bagian.length) bagianTerakhir = bagian;
    else if (kata.length) kata = [...bagianTerakhir, ...kata];
    return { kata, ingkar: INGKAR.test(klausa) };
  }).filter(({ kata }) => kata.some((k) => !BAGIAN.has(k)));
}

function mirip(keluhan, gejala) {
  if (keluhan.ingkar !== gejala.ingkar) return false;
  const sama = keluhan.kata.filter((k) => gejala.kata.includes(k));
  if (!sama.some((k) => !BAGIAN.has(k))) return false; // menyebut "daun" saja belum cukup
  return sama.length / Math.sqrt(keluhan.kata.length * gejala.kata.length) >= AMBANG;
}

function diagnosa(teks, penyakit) {
  const keluhan = pecahKeluhan(teks);
  return penyakit.map((p) => ({
    id: p.id,
    nama: p.nama,
    cocok: p.gejala.map((g) => g.deskripsi).filter((d) => {
      const gejala = { kata: kataDasar(d), ingkar: INGKAR.test(d.toLowerCase()) };
      return keluhan.some((k) => mirip(k, gejala));
    }),
    totalGejala: p.gejala.length,
    pengendalian: p.pengendalian,
  })).filter((p) => p.cocok.length)
    .sort((a, b) => b.cocok.length - a.cocok.length || b.cocok.length / b.totalGejala - a.cocok.length / a.totalGejala);
}

module.exports = { diagnosa };
