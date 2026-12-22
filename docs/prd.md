# PRD Mangocek

Dokumen ini menjelaskan apa yang dilakukan Mangocek, cara kerjanya, cara menjalankannya, dan hal yang perlu diketahui sebelum mengembangkannya. Isinya mengikuti kode per 23 Desember 2026. Jika dokumen dan kode berbeda, kode yang benar; perbarui dokumen ini.

Dokumen terkait: [API.md](API.md), [AI.md](AI.md), [README](../README.md).

## 1. Ringkasan

Mangocek adalah aplikasi web berbahasa Indonesia untuk membantu petani dan pembudidaya mangga:

1. **Pakar**: mendiagnosis kemungkinan penyakit dari gejala yang ditulis pengguna.
2. **Deteksi**: menilai kondisi buah (muda, masak, busuk) dari foto dengan model CNN.
3. **MangoBot**: menjawab pertanyaan seputar budidaya mangga dengan Gemini, berdasarkan data penyakit di database.
4. **Dashboard**: tempat admin mengelola data penyakit, pengguna, dan riwayat prediksi.

**Di luar cakupan saat ini:** deteksi penyakit dari foto (CNN hanya menilai kondisi buah), tanaman selain mangga, aplikasi mobile native, dan penyimpanan riwayat diagnosis atau chat.

## 2. Pengguna dan hak akses

| Kemampuan | Pengunjung | Pengguna | Admin |
|---|:-:|:-:|:-:|
| Melihat dan mencari daftar penyakit | Ya | Ya | Ya |
| Bertanya ke MangoBot | Ya | Ya | Ya |
| Diagnosis di halaman Pakar | - | Ya | Ya |
| Deteksi kondisi buah dari foto | - | Ya | Ya |
| Dashboard (riwayat, penyakit, pengguna) | - | - | Ya |

Pendaftaran selalu menghasilkan peran `user`. Akun admin dibuat backend saat start dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD`.

## 3. Kebutuhan fungsional

| ID | Kebutuhan | Kriteria diterima |
|---|---|---|
| F1 | Daftar dan masuk | Email unik; password disimpan sebagai hash bcrypt; sesi JWT berlaku 7 hari; admin diarahkan ke dashboard |
| F2 | Informasi penyakit | Landing menampilkan semua penyakit dan bisa dicari dari nama atau gejala; memakai data bawaan bila server tidak terjangkau |
| F3 | Diagnosis gejala | Pengguna menulis gejala bebas; hasil diurutkan dari jumlah gejala cocok terbanyak beserta pengendaliannya |
| F4 | Deteksi buah | Pengguna mengunggah foto; tampil label dan tingkat kepercayaan; hasil tercatat di riwayat |
| F5 | MangoBot | Hanya menjawab topik mangga; mengutip data penyakit dari database; mengingat percakapan selama halaman terbuka |
| F6 | Kelola penyakit | Admin menambah, mengubah, dan menghapus penyakit; gejala dan pengendalian diisi satu per kolom; perubahan langsung dipakai landing, Pakar, dan MangoBot |
| F7 | Kelola pengguna | Admin mengubah username/email dan menghapus pengguna |
| F8 | Ringkasan dan riwayat | Admin melihat jumlah prediksi, penyakit, pengguna, serta riwayat prediksi |

## 4. Kebutuhan nonfungsional

- **Keamanan:** endpoint admin diperiksa di server, bukan hanya di tampilan. API key hanya ada di backend.
- **Batas biaya AI:** MangoBot dibatasi 10 pesan/menit per IP dan `CHATBOT_DAILY_LIMIT` pesan/hari untuk seluruh server; pesan maksimal 1000 karakter; 20 riwayat terakhir.
- **Tampilan:** dapat dipakai di HP, dapat dioperasikan dengan keyboard, dan menghormati pengaturan "kurangi gerakan".
- **Bahasa:** seluruh antarmuka dan jawaban AI berbahasa Indonesia yang mudah dipahami.

## 5. Arsitektur

```
Browser (React)
   |  HTTP /api
   v
Backend (Express, port 5000) ---> MySQL 8 (data)
   |        |        |
   |        |        +----------> Google Cloud Storage (foto, opsional)
   |        +-------------------> Gemini API (MangoBot)
   v
ML service (Flask + TensorFlow, port 5001, internal)
```

| Bagian | Teknologi |
|---|---|
| Frontend | React 19, Create React App, React Router 7, Tailwind CSS 3, komponen gaya shadcn/ui (Radix), Motion, ikon Lucide, disajikan nginx |
| Backend | Node.js 18, Express 5, mysql2, JWT, bcryptjs, multer |
| ML | Python 3.11, Flask, TensorFlow/Keras, model `cnn_model_mangga.h5` |
| Database | MySQL 8 |
| AI percakapan | Gemini `gemini-3.5-flash-lite` |
| Infrastruktur | Docker Compose; GitHub Actions ke AWS ECR dan EC2; CloudFront |

### Struktur folder

```
backend/
  server.js               seluruh API
  app.py                  ML service (Flask)
  predict.py              cara lama: prediksi lewat subprocess
  cnn_model_mangga.h5     model CNN (Git LFS, sekitar 134 MB)
  .env.example            contoh konfigurasi
database/
  init.sql                tabel dan 9 penyakit awal
  seed.sql                data penyakit saja
frontend/
  public/logo.svg         logo
  src/App.js              rute halaman
  src/pages/              landing, deteksi, pakar, dashboard
  src/components/         komponen fitur
  src/components/ui/      komponen dasar (button, dialog, table, ...)
  src/lib/auth.js         sesi login dan header token
  src/index.css           warna tema (token shadcn)
  src/data/knowledgeBase.json   data cadangan landing
docs/                     dokumentasi
.github/workflows/deploy.yml    CI/CD
```

## 6. Data

| Tabel | Kolom | Catatan |
|---|---|---|
| `users` | id, username, email, password, role | `role`: `user` atau `admin` |
| `penyakit` | id, nama | |
| `gejala` | id, id_penyakit, deskripsi | ikut terhapus bersama penyakitnya |
| `pengendalian` | id, id_penyakit, tindakan | ikut terhapus bersama penyakitnya |
| `prediksi_log` | id, label, confidence, nama_file, waktu | tidak menyimpan siapa yang mengunggah |

`init.sql` hanya dijalankan MySQL saat volume database masih kosong. Mengubah file itu tidak mengubah database yang sudah berjalan; belum ada sistem migrasi.

## 7. Cara kerja fitur utama

**Diagnosis (Pakar).** Berjalan sepenuhnya di browser (`pakarPage.js`), tanpa AI:
1. Ambil semua penyakit dari `GET /api/knowledge-base`.
2. Pecah masukan dan tiap gejala menjadi kata, lalu buang imbuhan secara sederhana.
3. Gejala dianggap cocok bila cosine similarity di atas 0,5.
4. Urutkan penyakit menurut jumlah gejala cocok.

Seluruh masukan dibandingkan sebagai satu kalimat, jadi menulis banyak gejala sekaligus menurunkan kecocokan. Satu gejala per diagnosis memberi hasil terbaik.

**Deteksi (CNN).** Backend mengirim foto (base64) ke ML service. Foto diubah ke RGB 224x224 dan dinormalisasi 0-1; model mengembalikan `Busuk`, `Masak`, atau `Muda`. Urutan label di `app.py` harus sama dengan saat pelatihan. Model selalu memilih salah satu label, termasuk untuk foto yang bukan mangga.

**MangoBot.** Setiap pesan memuat seluruh data penyakit dari database ke system prompt, sehingga perubahan admin langsung berlaku. Riwayat dari browser disaring dulu: hanya teks dengan peran `user` atau `model`.

### Ringkasan API

Semua endpoint berawalan `/api`. Yang memerlukan login memakai header `Authorization: Bearer <token>`.

| Akses | Endpoint |
|---|---|
| Publik | `POST /register`, `POST /login`, `GET /knowledge-base`, `POST /chatbot` |
| Login | `POST /predict` (form-data, field `image`) |
| Admin | `GET /stats`, `GET /prediksi-log`, `POST /penyakit`, `PUT` dan `DELETE /penyakit/:id`, `GET /users`, `PUT` dan `DELETE /users/:id` |

## 8. Menjalankan secara lokal dengan Docker (disarankan)

**Prasyarat:** Git, [Git LFS](https://git-lfs.com), Docker Desktop, Node.js 18 atau lebih baru. Pengguna Windows: jalankan perintah di Git Bash.

```bash
# 1. Ambil kode dan model CNN
git clone https://github.com/Fakhrezy/mangocek-expsys-ifb.git
cd mangocek-expsys-ifb
git lfs install
git lfs pull

# 2. Konfigurasi backend, lalu isi nilainya (lihat tabel di bawah)
cp backend/.env.example backend/.env

# 3. Build frontend
cd frontend
echo "REACT_APP_API_BASE=http://localhost:5000/api" > .env.local
npm ci
npm run build
cd ..

# 4. Jalankan semua layanan
docker compose up -d --build
```

Build pertama lama karena mengunduh TensorFlow. Backend baru start setelah database dan ML service sehat.

| Variabel `backend/.env` | Wajib | Kegunaan |
|---|:-:|---|
| `GEMINI_API_KEY` | Untuk MangoBot | Dari [Google AI Studio](https://aistudio.google.com/) |
| `JWT_SECRET` | Ya | String acak panjang, mis. hasil `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | Ya | Password admin; tanpa ini tidak ada akun admin di database baru |
| `ADMIN_EMAIL` | - | Default `admin@mangocek.com` |
| `CHATBOT_DAILY_LIMIT` | - | Default 500 |
| `TRUST_PROXY` | - | Jumlah proxy di depan backend; `0` untuk lokal |
| `GCS_BUCKET_NAME`, `GCS_KEY_FILE` | - | Simpan foto ke Google Cloud Storage |
| `DB_*`, `ML_SERVICE_URL` | - | Sudah diatur `docker-compose.yml` |

### Memastikan sudah berjalan

```bash
docker compose ps                                   # 4 layanan berstatus Up
curl http://localhost:5000/api/knowledge-base       # daftar penyakit dalam JSON
```

Buka http://localhost:3000, lalu masuk dengan email dan password admin dari `backend/.env`.

### Setelah mengubah sesuatu

| Yang diubah | Perintah |
|---|---|
| Frontend | `(cd frontend && npm run build) && docker compose up -d --build --no-deps frontend` |
| `backend/server.js` | `docker compose up -d --build --no-deps backend` |
| `backend/.env` | `docker compose up -d backend` |
| `app.py` atau model | `docker compose up -d --build --no-deps ml-service` |
| Hentikan semua | `docker compose down` |
| Reset database (**menghapus semua data**) | `docker compose down -v` |

### Masalah umum

| Gejala | Solusi |
|---|---|
| Port 3306 sudah dipakai | Buat `docker-compose.override.yml` seperti contoh di bawah |
| ML service gagal memuat model | File model masih berupa penunjuk LFS; jalankan `git lfs pull`, lalu build ulang `ml-service` |
| Frontend lokal memakai data produksi | `frontend/.env.local` belum ada saat build; buat, lalu build ulang |
| Tidak bisa masuk sebagai admin | Isi `ADMIN_PASSWORD`, lalu `docker compose up -d backend` |
| MangoBot membalas error | Periksa `GEMINI_API_KEY` dan `docker compose logs backend` |
| MangoBot membalas "Kuota harian" | Batas `CHATBOT_DAILY_LIMIT` tercapai; hitungan kembali nol saat backend restart |

```yaml
# docker-compose.override.yml (hanya untuk komputer Anda, jangan di-commit)
services:
  db:
    ports: !override
      - "127.0.0.1:3307:3306"
```

## 9. Mode pengembangan frontend

Agar perubahan tampilan langsung terlihat tanpa build, biarkan backend berjalan di Docker, lalu:

```bash
docker compose stop frontend     # membebaskan port 3000
cd frontend
npm start                        # memakai .env.local dari langkah 8
```

Menjalankan backend tanpa Docker juga bisa: sediakan MySQL, impor `database/init.sql`, ubah `DB_HOST` menjadi `localhost` dan `ML_SERVICE_URL` menjadi `http://localhost:5001` di `backend/.env`, jalankan `pip install -r requirements.ml.txt` dan `python app.py` di `backend/`, lalu `npm ci` dan `node server.js` di terminal lain.

## 10. Deploy produksi

Push atau merge ke `main` menjalankan `.github/workflows/deploy.yml`: build tiga image, kirim ke AWS ECR, lalu perbarui backend di EC2 lewat SSH. Workflow ini **tidak** memperbarui container frontend dan ML yang sedang berjalan; langkah itu belum tercatat di repo.

GitHub Secrets yang dibutuhkan: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`, `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `GEMINI_API_KEY`, `GCS_BUCKET_NAME`, `JWT_SECRET`, `ADMIN_PASSWORD`. Deploy backend dibatalkan bila dua yang terakhir kosong.

Jangan menaruh password, API key, atau file kunci di repo, termasuk di file catatan.

## 11. Panduan pengembangan

| Ingin mengubah | Mulai dari |
|---|---|
| Warna tema | Token di `frontend/src/index.css` (mis. `--primary`) |
| Halaman baru | Buat di `src/pages/`, daftarkan di `src/App.js`, tambah menu di `navbar.js` |
| Halaman wajib login | Bungkus dengan `ProtectedRoute`, atau `AdminRoute` untuk admin |
| Endpoint baru | `backend/server.js`, dengan `authenticate` atau `requireAdmin`; catat di `docs/API.md` |
| Perilaku MangoBot | `SYSTEM_PROMPT` dan `buildSystemPrompt()` di `server.js` |
| Mengganti model CNN | Ganti file `.h5`, lalu cocokkan ukuran input dan `LABELS` di `app.py` dan `predict.py` |
| Data penyakit | Lewat dashboard; untuk instalasi baru, ubah juga `init.sql`, `seed.sql`, dan kedua `knowledgeBase.json` |

Kerjakan di branch terpisah dan gabungkan lewat pull request, karena `main` langsung dirilis. Pakai komponen `src/components/ui/` dan ikon Lucide agar tampilan tetap seragam.

## 12. Keterbatasan dan usulan pengembangan

Prioritas di bawah adalah usulan, belum keputusan tim.

**Prioritas tinggi**
- CI mengambil kode tanpa Git LFS (`actions/checkout` butuh `lfs: true`), sehingga image berisi file penunjuk, bukan model.
- Batasi ukuran dan jenis file di `/predict`, dan hapus foto dari `uploads/` setelah diproses.
- Batasi percobaan login.
- Tutup akses database dari luar server produksi.
- Tambahkan tes otomatis. `App.test.js` masih bawaan Create React App dan gagal.

**Prioritas menengah**
- Diagnosis: cocokkan tiap gejala secara terpisah dan pakai stemmer Bahasa Indonesia yang lengkap.
- Deteksi: tolak foto yang bukan mangga atau hasil berkepercayaan rendah; catat akurasi model dan asal dataset, yang belum terdokumentasi.
- Simpan riwayat prediksi dan diagnosis per pengguna.
- Satukan alamat API: `config.js` dan `pemeriksaBuah.js` masih punya alamat cadangan berbeda, dan variabel `REACT_APP_API_URL` tidak lagi dibaca kode.
- Perbarui `API.md` (awalan `/api`, field `token`, serta `/simpan-diagnosa` dan `/hasil-diagnosa` yang tidak ada di backend) dan `AI.md` (alur CNN lewat Flask).

**Prioritas rendah**
- Fitur lupa password dan ubah peran pengguna.
- Sistem migrasi database dan connection pool.
- Pindah dari Create React App, yang sudah tidak dikembangkan, ke Vite.
- Pencarian data (RAG) untuk MangoBot bila penyakit sudah ratusan.
