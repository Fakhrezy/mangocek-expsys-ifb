# Dokumentasi API — Mangocek App

Base URL (lokal): `http://localhost:5000/api`  
Base URL (production): alamat backend ditambah `/api`, diatur di `frontend/.env.production`

Semua request dan response menggunakan format **JSON**, kecuali endpoint `/predict` yang menerima `multipart/form-data`.

Endpoint berakses Login atau Admin memerlukan header `Authorization: Bearer <token>`; `token` didapat dari `/login` dan berlaku 7 hari. Tanpa token yang sah dibalas 401, bukan admin dibalas 403.

---

## Daftar Endpoint

| Metode | Endpoint | Akses | Deskripsi |
|--------|----------|-------|-----------|
| POST | `/register` | Publik | Daftar akun baru |
| POST | `/login` | Publik | Masuk dan mendapat token |
| GET | `/knowledge-base` | Publik | Semua penyakit, gejala, dan pengendalian |
| POST | `/chatbot` | Publik | Kirim pesan ke MangoBot |
| POST | `/predict` | Login | Prediksi kondisi buah dari foto |
| POST | `/diagnosa` | Login | Diagnosis penyakit dari gejala |
| GET | `/riwayat/prediksi` | Login | 10 prediksi terakhir milik sendiri |
| GET | `/riwayat/diagnosa` | Login | 10 diagnosis terakhir milik sendiri |
| GET | `/stats` | Admin | Jumlah pengguna, prediksi, dan penyakit |
| GET | `/prediksi-log` | Admin | Riwayat prediksi semua pengguna |
| POST | `/penyakit` | Admin | Tambah penyakit |
| PUT | `/penyakit/:id` | Admin | Ubah penyakit |
| DELETE | `/penyakit/:id` | Admin | Hapus penyakit |
| GET | `/users` | Admin | Daftar pengguna |
| PUT | `/users/:id` | Admin | Ubah pengguna |
| DELETE | `/users/:id` | Admin | Hapus pengguna |

---

## Autentikasi

### `POST /register`

Mendaftarkan akun pengguna baru.

**Request Body**

```json
{
  "username": "budi",
  "email": "budi@email.com",
  "password": "rahasia123"
}
```

**Response — 201 Created**

```json
{
  "message": "Registrasi berhasil"
}
```

**Response — 400 Bad Request** (email sudah terdaftar)

```json
{
  "message": "Email sudah terdaftar"
}
```

**Response — 400 Bad Request** (field tidak lengkap)

```json
{
  "message": "Semua field wajib diisi (username, email, password)."
}
```

---

### `POST /login`

Login menggunakan email dan password.

**Request Body**

```json
{
  "email": "budi@email.com",
  "password": "rahasia123"
}
```

**Response — 200 OK**

```json
{
  "message": "Login berhasil",
  "user": {
    "id": 2,
    "username": "budi",
    "email": "budi@email.com",
    "role": "user"
  },
  "token": "<JWT>"
}
```

> Nilai `role` bisa `"user"` atau `"admin"`. Admin mendapat akses ke halaman dashboard.

**Response — 401 Unauthorized**

```json
{
  "message": "Email atau password salah"
}
```

**Response — 429 Too Many Requests**: lebih dari 10 login gagal dari satu IP, atau 50 untuk satu email, dalam 15 menit.

---

## Prediksi CNN

### `POST /predict`

Mengirimkan gambar buah mangga untuk diprediksi kualitasnya menggunakan model CNN.

**Content-Type:** `multipart/form-data`

**Form Field**

| Field | Tipe | Keterangan |
|-------|------|------------|
| `image` | File (gambar) | Foto buah mangga (JPG, PNG, atau WebP), maksimal 10 MB |

**Contoh dengan cURL**

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/path/to/mangga.jpg"
```

**Response — 200 OK**

```json
{
  "label": "Masak",
  "confidence": 94.72
}
```

> Nilai `confidence` dalam persen (0–100).  
> Nilai `label` adalah salah satu dari: `"Busuk"`, `"Masak"`, `"Muda"`.

**Response gagal** berbentuk `{ "error": "<penjelasan>" }`:

| Kode | Penyebab |
|------|----------|
| 400 | Tidak ada gambar, atau lebih dari satu file |
| 413 | Ukuran lebih dari 10 MB |
| 415 | Isi file bukan JPG, PNG, atau WebP |
| 422 | Kepercayaan model di bawah 60%, atau foto tidak terlihat seperti mangga |
| 429 | Lebih dari 20 foto per menit |
| 500 | ML service bermasalah |

Foto yang ditolak tidak masuk riwayat. File sementara di server selalu dihapus setelah diproses.

---

### `GET /prediksi-log`

Mengambil seluruh riwayat prediksi, diurutkan dari yang terbaru. **Khusus admin**: sertakan header `Authorization: Bearer <token>`. Tanpa token dibalas 401, bukan admin dibalas 403. `id_user` kosong untuk prediksi lama atau bila akunnya sudah dihapus.

**Response — 200 OK**

```json
[
  {
    "id": 5,
    "id_user": 2,
    "username": "budi",
    "label": "Masak",
    "confidence": 94.72,
    "nama_file": "mangga.jpg",
    "waktu": "2026-06-04T10:30:00.000Z"
  },
  {
    "id": 4,
    "id_user": null,
    "username": null,
    "label": "Busuk",
    "confidence": 88.13,
    "nama_file": "foto2.png",
    "waktu": "2026-06-04T09:15:00.000Z"
  }
]
```

---

## Diagnosa Gejala

### `POST /diagnosa`

Mencocokkan keluhan dengan gejala di basis data dan menyimpannya di riwayat pengguna. Pisahkan tiap gejala dengan koma, titik, atau "dan". Maksimal 1000 karakter.

**Request Body**

```json
{ "teks": "daun kering dan berlubang" }
```

**Response — 200 OK**, diurutkan dari gejala cocok terbanyak. `hasil` kosong bila tidak ada yang cocok.

```json
{
  "hasil": [
    {
      "id": 1,
      "nama": "Antraknose",
      "cocok": ["Daun kering", "Daun berlubang"],
      "totalGejala": 12,
      "pengendalian": ["Bagian yang terserang dipotong dan dibakar"]
    }
  ]
}
```

**Response — 400 Bad Request**: `{ "message": "Tulis gejala yang terlihat." }`

---

## Riwayat Pengguna

### `GET /riwayat/prediksi`

```json
[{ "id": 5, "label": "Masak", "confidence": 94.72, "nama_file": "mangga.jpg", "waktu": "2026-12-23T10:30:00.000Z" }]
```

### `GET /riwayat/diagnosa`

```json
[{ "id": 1, "teks": "daun gugur", "hasil": [{ "nama": "Antraknose", "cocok": 1, "totalGejala": 12 }], "waktu": "2026-12-23T10:30:00.000Z" }]
```

---

## Knowledge Base (Penyakit)

### `GET /knowledge-base`

Mengambil seluruh data penyakit beserta gejala dan cara pengendaliannya.

**Response — 200 OK**

```json
[
  {
    "id": 1,
    "nama": "Antraknose",
    "gejala": [
      { "id": 1, "id_penyakit": 1, "deskripsi": "Daun gugur" },
      { "id": 2, "id_penyakit": 1, "deskripsi": "Daun kering" }
    ],
    "pengendalian": [
      "Semprotkan fungisida berbahan aktif mankozeb",
      "Pangkas dan bakar bagian tanaman yang terinfeksi"
    ]
  }
]
```

---

### `POST /penyakit`

Menambahkan data penyakit baru ke knowledge base.

**Request Body**

```json
{
  "nama": "Embun Tepung",
  "gejala": [
    "Daun tertutup lapisan putih seperti tepung",
    "Daun menggulung dan mengering"
  ],
  "pengendalian": [
    "Semprotkan fungisida sistemik",
    "Buang daun yang terinfeksi"
  ]
}
```

**Response — 201 Created**

```json
{
  "message": "Penyakit berhasil ditambahkan"
}
```

---

### `PUT /penyakit/:id`

Memperbarui data penyakit beserta gejala dan pengendaliannya. Gejala dan pengendalian lama akan diganti seluruhnya.

**URL Parameter:** `id` — ID penyakit

**Request Body**

```json
{
  "nama": "Antraknose (diperbarui)",
  "gejala": [
    "Daun gugur",
    "Buah terdapat bercak hitam"
  ],
  "pengendalian": [
    "Semprotkan fungisida mankozeb setiap 7 hari"
  ]
}
```

**Response — 200 OK**

```json
{
  "message": "Penyakit diperbarui"
}
```

---

### `DELETE /penyakit/:id`

Menghapus data penyakit beserta seluruh gejala dan pengendaliannya (cascade delete).

**URL Parameter:** `id` — ID penyakit

**Response — 200 OK**

```json
{
  "message": "Penyakit dihapus"
}
```

---

## Manajemen Pengguna

### `GET /users`

Mengambil daftar semua pengguna (tanpa password).

**Response — 200 OK**

```json
{
  "users": [
    { "id": 1, "username": "admin", "email": "admin@mangocek.com" },
    { "id": 2, "username": "budi", "email": "budi@email.com" }
  ]
}
```

---

### `PUT /users/:id`

Memperbarui username dan email pengguna.

**URL Parameter:** `id` — ID pengguna

**Request Body**

```json
{
  "username": "budi_baru",
  "email": "budi_baru@email.com"
}
```

**Response — 200 OK**

```json
{
  "message": "User diperbarui"
}
```

---

### `DELETE /users/:id`

Menghapus akun pengguna.

**URL Parameter:** `id` — ID pengguna

**Response — 200 OK**

```json
{
  "message": "User dihapus"
}
```

---

## Chatbot AI

### `POST /chatbot`

Mengirimkan pesan ke MangoBot dan mendapatkan balasan dari Gemini AI. Mendukung riwayat percakapan multi-giliran.

**Request Body**

```json
{
  "message": "Apa gejala penyakit antraknose pada mangga?",
  "history": [
    {
      "role": "user",
      "parts": [{ "text": "Halo" }]
    },
    {
      "role": "model",
      "parts": [{ "text": "Halo! Ada yang bisa saya bantu seputar tanaman mangga?" }]
    }
  ]
}
```

> Batas: `message` maksimal 1000 karakter, 10 pesan per menit per IP, dan `CHATBOT_DAILY_LIMIT` pesan per hari untuk seluruh server (default 500). Lewat batas dibalas 429. Hanya 20 entri `history` terakhir yang dipakai.

> Field `history` bersifat opsional. Kirim array kosong `[]` atau hilangkan field ini untuk percakapan baru.

**Response — 200 OK**

```json
{
  "reply": "Antraknose pada mangga ditandai dengan munculnya bercak coklat kehitaman pada buah, daun, dan bunga..."
}
```

**Response — 400 Bad Request**

```json
{
  "error": "Pesan tidak boleh kosong."
}
```

**Response — 500 Internal Server Error**

```json
{
  "error": "Gagal mendapatkan respons dari AI."
}
```

---

## Skema Database

```
users          → id, username, email, password, role
penyakit       → id, nama
gejala         → id, id_penyakit (FK), deskripsi
pengendalian   → id, id_penyakit (FK), tindakan
diagnosa_log   → id, id_user (FK), teks, hasil (JSON), waktu
prediksi_log   → id, id_user (FK, boleh kosong), label, confidence, nama_file, waktu
```

Tabel `gejala` dan `pengendalian` menggunakan `ON DELETE CASCADE` — saat penyakit dihapus, semua gejala dan pengendalian terkait ikut terhapus otomatis. Saat pengguna dihapus, riwayat diagnosisnya ikut terhapus, sedangkan riwayat prediksinya tetap ada tanpa nama.

---

## Kode Status HTTP

| Kode | Arti |
|------|------|
| 200 | Berhasil |
| 201 | Data berhasil dibuat |
| 400 | Request tidak valid / field kosong |
| 401 | Kredensial salah atau token tidak sah |
| 403 | Bukan admin |
| 413, 415, 422 | Foto ditolak, lihat `/predict` |
| 429 | Melewati batas permintaan |
| 500 | Kesalahan internal server |
