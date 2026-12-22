# Dokumentasi AI — Mangocek App

Mangocek App menggunakan dua komponen AI yang berbeda: model **CNN** untuk deteksi kualitas buah mangga dari gambar, dan **Gemini AI** sebagai chatbot konsultasi pertanian.

---

## 1. Model CNN — Deteksi Kualitas Buah Mangga

### Gambaran Umum

| Atribut | Nilai |
|---------|-------|
| File model | `backend/cnn_model_mangga.h5` |
| Layanan inferensi | `backend/app.py` (Flask, port 5001) |
| Framework | TensorFlow / Keras |
| Input | Gambar RGB, diubah ke ukuran 224×224 piksel |
| Output | 3 kelas: **Busuk**, **Masak**, **Muda** |
| Format output | JSON `{ label, confidence }`, confidence dalam persen |

### Kelas Output

| Label | Deskripsi |
|-------|-----------|
| `Busuk` | Buah mangga dalam kondisi busuk / tidak layak konsumsi |
| `Masak` | Buah mangga matang dan siap dikonsumsi |
| `Muda` | Buah mangga masih mentah / belum matang |

### Arsitektur Model

CNN sekuensial, 11.169.347 parameter:

```
Input 224x224x3
Conv2D 32 (3x3) → MaxPooling
Conv2D 64 (3x3) → MaxPooling
Conv2D 128 (3x3) → MaxPooling
Flatten → Dropout → Dense 128 → Dense 3
```

**Belum terdokumentasi:** asal dan jumlah dataset, pembagian data latih/uji, akurasi, dan kode pelatihan. Informasi ini tidak ada di repo; pembuat model perlu melengkapinya di sini.

### Alur Kerja

```
Foto dari pengguna (JPG/PNG/WebP, maks 10 MB)
   │
   ▼
Backend memeriksa ukuran dan isi file
   │
   ▼
ML service (Flask): RGB → 224x224 → dibagi 255 → prediksi CNN
   │
   ▼
Kepercayaan di bawah 60%?        → ditolak (422)
   │
   ▼
Gemini: mangga jadi objek utama? → bila tidak, ditolak (422)
   │
   ▼
Simpan ke prediksi_log → balas { label, confidence } → hapus file sementara
```

CNN selalu memilih satu dari tiga label, termasuk untuk foto yang bukan mangga. Karena itu Gemini dipakai untuk menyaring foto. Bila Gemini bermasalah atau `CEK_MANGGA_DAILY_LIMIT` tercapai, foto tetap dinilai CNN tanpa saringan. Isi `CEK_MANGGA_DAILY_LIMIT=0` agar foto tidak pernah dikirim ke Gemini, lalu sesuaikan keterangan di `pemeriksaBuah.js`.

### Preprocessing Detail

| Langkah | Parameter | Alasan |
|---------|-----------|--------|
| Konversi ke RGB | `convert('RGB')` | Menghapus channel alpha (PNG) agar input konsisten 3 channel |
| Resize | 224×224 piksel | Ukuran input standar yang digunakan saat training model |
| Normalisasi | dibagi 255.0 | Mengubah nilai piksel dari range [0,255] ke [0,1] |
| Expand dims | axis=0 | Model mengharapkan batch: shape (batch, H, W, C) |

### Integrasi dengan Backend

`server.js` mengirim foto (base64) ke `ML_SERVICE_URL`. Model dimuat sekali saat layanan start. Bila `ML_SERVICE_URL` kosong, backend memakai `predict.py` lewat subprocess, yang memuat ulang model di setiap permintaan; pakai hanya untuk percobaan tanpa Docker.

Jika GCS dikonfigurasi, foto yang diterima juga disimpan ke bucket.

### Dependensi Python

```
tensorflow     # framework deep learning
pillow         # membaca dan memanipulasi gambar
numpy          # operasi array / preprocessing
```

---

## 2. MangoBot — Chatbot AI (Gemini)

### Gambaran Umum

| Atribut | Nilai |
|---------|-------|
| Provider | Google Gemini AI |
| Model | `gemini-3.5-flash-lite` |
| SDK | `@google/generative-ai` v0.24.1 |
| Bahasa respons | Bahasa Indonesia |
| Dukungan multi-turn | Ya (via `history`) |
| Endpoint | `POST /api/chatbot` |

### Peran dan Batasan Topik

MangoBot dikonfigurasi dengan **system prompt** yang membatasi topik percakapan hanya pada pertanian tanaman mangga:

**Topik yang diizinkan:**
- Penyakit tanaman mangga (antraknose, gleosporium, cendawan jelaga, bercak daun, dll.)
- Gejala dan diagnosis penyakit mangga
- Hama yang menyerang tanaman mangga
- Perawatan pohon mangga (penyiraman, pemupukan, pemangkasan)
- Cara menanam dan budidaya mangga
- Panen dan pasca panen buah mangga
- Varietas dan jenis mangga
- Kualitas buah mangga (masak, muda, busuk)
- Pengendalian hama dan penyakit secara organik maupun kimia

**Pertanyaan di luar topik** dijawab dengan kalimat standar:
> *"Maaf, saya hanya dapat membantu pertanyaan seputar pertanian tanaman buah mangga. Silakan tanyakan hal yang berkaitan dengan tanaman mangga 🥭"*

### Basis Data Penyakit

Setiap permintaan ke `/chatbot` membaca tabel `penyakit`, `gejala`, dan `pengendalian` dari MySQL, lalu menyertakannya di system prompt. Perubahan yang dibuat admin di dashboard langsung berlaku tanpa restart. Jika database gagal dibaca, MangoBot tetap menjawab dengan prompt dasar.

### Alur Percakapan Multi-Turn

MangoBot mendukung konteks percakapan yang berkelanjutan. Frontend menyimpan riwayat chat lokal dan mengirimkannya ke setiap request.

```
Percakapan Turn 1:
  Client → POST /chatbot
    { "message": "Apa itu antraknose?", "history": [] }
  Server → { "reply": "Antraknose adalah penyakit jamur..." }

Percakapan Turn 2:
  Client → POST /chatbot
    {
      "message": "Bagaimana cara mengobatinya?",
      "history": [
        { "role": "user",  "parts": [{ "text": "Apa itu antraknose?" }] },
        { "role": "model", "parts": [{ "text": "Antraknose adalah penyakit jamur..." }] }
      ]
    }
  Server → { "reply": "Untuk mengobati antraknose, semprotkan fungisida..." }
```

Model memahami bahwa "mengobatinya" merujuk ke antraknose dari konteks turn sebelumnya.

### Format History

Format `history` mengikuti spesifikasi Gemini API:

```json
[
  {
    "role": "user",
    "parts": [{ "text": "pesan dari user" }]
  },
  {
    "role": "model",
    "parts": [{ "text": "balasan dari model" }]
  }
]
```

Urutan harus selalu bergantian: `user` → `model` → `user` → `model` ... Server hanya meneruskan bagian teks dengan peran `user` atau `model`.

### Implementasi di Backend

```javascript
const model = genAI.getGenerativeModel({
  model: 'gemini-3.5-flash-lite',
  systemInstruction: await buildSystemPrompt(),   // batas topik + basis data penyakit
});

const chat = model.startChat({ history });  // inject riwayat percakapan
const result = await chat.sendMessage(message);
res.json({ reply: result.response.text() });
```

### Implementasi di Frontend (`chatbot.js`)

```
FloatingChatbot (komponen React)
├── FAB button (pojok kanan bawah, fixed position)
├── Chat window (360×500 px, muncul saat FAB diklik)
│   ├── Daftar pesan (user & bot)
│   └── Input + tombol kirim
└── State: messages[], isOpen, input, loading
```

Riwayat percakapan disimpan di state React dan dikirim di setiap permintaan. Riwayat hilang saat halaman dimuat ulang.

### Konfigurasi

API key Gemini disimpan sebagai environment variable dan tidak pernah dikirim ke frontend:

```bash
# backend/.env
GEMINI_API_KEY=your_api_key_here
```

Cara mendapatkan API key: [Google AI Studio](https://aistudio.google.com/app/apikey)

---

## Perbandingan Kedua Komponen AI

| | CNN Model | MangoBot (Gemini) |
|--|-----------|-------------------|
| **Jenis input** | Gambar (JPG/PNG) | Teks |
| **Output** | Label + confidence | Teks percakapan |
| **Tujuan** | Klasifikasi kualitas buah | Konsultasi & edukasi pertanian |
| **Model** | Custom CNN (.h5) | Gemini 3.5 Flash-Lite (Google) |
| **Inferensi** | Lokal (ML service Flask) | Cloud API (Google AI) |
| **Bahasa** | — | Bahasa Indonesia |
| **Konteks** | Stateless (per gambar) | Stateful (multi-turn) |
| **Biaya** | Gratis (model lokal) | Berdasarkan token (Gemini API) |

---

## Catatan Produksi

### CNN Model
- File model disimpan dengan Git LFS; jalankan `git lfs pull` sebelum build.
- Foto sementara di `uploads/` dihapus setelah diproses.

### Gemini AI
- Biaya API dihitung per token (input + output). Pantau penggunaan di [Google AI Studio](https://aistudio.google.com).
- Model `gemini-3.5-flash-lite` dipilih karena menggantikan `gemini-2.5-flash` yang dipensiunkan Google pada 1 Desember 2026.
- Jika API key tidak di-set atau tidak valid, endpoint `/chatbot` mengembalikan status 500.
