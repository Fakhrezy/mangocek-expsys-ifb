// Database, model CNN, dan Gemini dipalsukan, jadi tes berjalan tanpa layanan lain.
process.env.JWT_SECRET = 'rahasia-tes';
process.env.GEMINI_API_KEY = 'tes';
process.env.ML_SERVICE_URL = 'http://ml-palsu';
process.env.GCS_BUCKET_NAME = '';
process.env.CEK_MANGGA_DAILY_LIMIT = '500';
process.env.TRUST_PROXY = '1'; // tes berganti IP lewat X-Forwarded-For

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const axios = require('axios');
const mysql = require('mysql2/promise');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { diagnosa } = require('../diagnosa');

const kb = [
  { id: 1, nama: 'A', gejala: ['Daun gugur', 'Daun kering', 'Daun berlubang', 'Daging buah busuk'], pengendalian: ['Pangkas'] },
  { id: 2, nama: 'B', gejala: ['Buah busuk', 'Daun menggulung'], pengendalian: ['Semprot'] },
  { id: 3, nama: 'C', gejala: ['Batang/cabang mengeluarkan blendok', 'Pembuahan tidak terjadi'], pengendalian: ['Kerok'] },
].map((p) => ({ ...p, gejala: p.gejala.map((deskripsi, i) => ({ id: p.id * 10 + i, deskripsi })) }));

const pemilik = { id: 9, username: 'p', email: 'pemilik@tes.id', role: 'user', password: bcrypt.hashSync('benar', 4) };
let sqlTercatat, cnn, balasanGemini;
mysql.createConnection = async () => ({
  execute: async (sql, params) => {
    sqlTercatat.push([sql, params]);
    if (sql.startsWith('SELECT * FROM penyakit')) return [kb.map(({ id, nama }) => ({ id, nama }))];
    if (sql.startsWith('SELECT * FROM gejala')) return [kb.find((p) => p.id === params[0]).gejala];
    if (sql.startsWith('SELECT * FROM pengendalian')) return [kb.find((p) => p.id === params[0]).pengendalian.map((tindakan) => ({ tindakan }))];
    if (sql.startsWith('SELECT * FROM users') && params[0] === 'pemilik@tes.id') return [[pemilik]];
    return [[]];
  },
  end: async () => {},
});
axios.post = async () => ({ data: cnn });
GoogleGenerativeAI.prototype.getGenerativeModel = () => ({
  generateContent: async () => {
    if (balasanGemini instanceof Error) throw balasanGemini;
    return { response: { text: () => balasanGemini } };
  },
});

process.chdir(`${__dirname}/..`);
const app = require('../server');
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(100)]);
const token = (role = 'user', id = 7) => ({ Authorization: `Bearer ${jwt.sign({ id, role }, 'rahasia-tes')}` });
const jumlahUpload = () => (fs.existsSync('uploads') ? fs.readdirSync('uploads').length : 0);
let server, url, uploadAwal;

before(async () => {
  uploadAwal = jumlahUpload();
  await new Promise((r) => { server = app.listen(0, r); });
  url = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());
beforeEach(() => {
  sqlTercatat = [];
  cnn = { label: 'Masak', confidence: 95 };
  balasanGemini = '{"mangga": true}';
});

const kirimFoto = (isi, headers = token()) => {
  const body = new FormData();
  body.append('image', new Blob([isi], { type: 'image/png' }), 'foto.png');
  return fetch(`${url}/predict`, { method: 'POST', headers, body });
};
const kirimJson = (path, isi, headers = {}) =>
  fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(isi) });
const cocok = (teks) => diagnosa(teks, kb).map((p) => [p.nama, ...p.cocok]);

test('diagnosis mencocokkan tiap gejala secara terpisah', () => {
  assert.deepEqual(cocok('daun kering dan berlubang, buahnya busuk'), [
    ['A', 'Daun kering', 'Daun berlubang', 'Daging buah busuk'], ['B', 'Buah busuk'],
  ]);
  assert.deepEqual(cocok('daunnya rontok'), [['A', 'Daun gugur']]);
  assert.deepEqual(cocok('batang keluar getah'), [['C', 'Batang/cabang mengeluarkan blendok']]);
});

test('diagnosis tidak menebak dari bagian tanaman, ingkaran, atau topik lain', () => {
  for (const teks of ['daun', 'daun tidak gugur', 'harga pupuk', '...', '']) assert.deepEqual(cocok(teks), [], teks);
  assert.deepEqual(cocok('pembuahan tidak terjadi'), [['C', 'Pembuahan tidak terjadi']]);
});

test('POST /diagnosa wajib login, divalidasi, dan disimpan untuk pemiliknya', async () => {
  assert.equal((await kirimJson('/diagnosa', { teks: 'daun gugur' })).status, 401);
  assert.equal((await kirimJson('/diagnosa', { teks: ' ' }, token())).status, 400);
  assert.equal((await kirimJson('/diagnosa', { teks: 'x'.repeat(1001) }, token())).status, 400);
  const { hasil } = await (await kirimJson('/diagnosa', { teks: 'daun gugur' }, token())).json();
  assert.equal(hasil[0].nama, 'A');
  const [, params] = sqlTercatat.find(([sql]) => sql.includes('INTO diagnosa_log'));
  assert.deepEqual(params, [7, 'daun gugur', '[{"nama":"A","cocok":1,"totalGejala":4}]']);
});

test('riwayat hanya mengambil data milik pengguna yang login', async () => {
  assert.equal((await fetch(`${url}/riwayat/prediksi`)).status, 401);
  for (const jenis of ['prediksi', 'diagnosa']) {
    sqlTercatat = [];
    assert.equal((await fetch(`${url}/riwayat/${jenis}?id_user=1`, { headers: token('user', 42) })).status, 200);
    assert.match(sqlTercatat[0][0], /WHERE id_user = \?/);
    assert.deepEqual(sqlTercatat[0][1], [42]);
  }
});

test('foto mangga yang meyakinkan disimpan atas nama pengunggah', async () => {
  const res = await kirimFoto(PNG);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), cnn);
  assert.deepEqual(sqlTercatat[0][1], [7, 'Masak', 95, 'foto.png']);
});

test('foto ditolak bila bukan gambar, terlalu besar, kurang yakin, atau bukan mangga', async () => {
  assert.equal((await kirimFoto(PNG, {})).status, 401);
  assert.equal((await kirimFoto(Buffer.from('<script>'))).status, 415);
  assert.equal((await kirimFoto(Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]))).status, 413);
  cnn = { label: 'Muda', confidence: 45 };
  assert.equal((await kirimFoto(PNG)).status, 422);
  cnn = { label: 'Muda', confidence: 90 };
  balasanGemini = '{"mangga": false}';
  assert.equal((await kirimFoto(PNG)).status, 422);
  balasanGemini = '[{"objek": "pisang", "mangga": false}]';
  assert.equal((await kirimFoto(PNG)).status, 422);
  assert.equal(sqlTercatat.length, 0);
});

test('gangguan Gemini tidak menghentikan deteksi', async () => {
  balasanGemini = new Error('kuota habis');
  assert.equal((await kirimFoto(PNG)).status, 200);
});

test('foto unggahan selalu dihapus', async () => {
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(jumlahUpload(), uploadAwal);
});

test('endpoint admin menolak pengunjung dan pengguna biasa', async () => {
  for (const path of ['/stats', '/users', '/prediksi-log']) {
    assert.equal((await fetch(url + path)).status, 401);
    assert.equal((await fetch(url + path, { headers: token() })).status, 403);
  }
});

const masuk = async (email, password, ip) => (await kirimJson('/login', { email, password }, { 'X-Forwarded-For': ip })).status;

test('login gagal dibatasi 10 kali per IP', async () => {
  const status = [];
  for (let i = 0; i < 11; i++) status.push(await masuk('a@b.c', 'salah', '10.0.0.1'));
  assert.deepEqual(status, [...Array(10).fill(401), 429]);
});

test('email yang disamakan MySQL tidak bisa dipakai untuk menghindari batas', async () => {
  for (const email of ['pemil\u00edk@tes.id', 'pemilik\u0000@tes.id', 'pemilik\u200b@tes.id', ['pemilik@tes.id']]) {
    assert.equal(await masuk(email, 'salah', '10.0.0.2'), 400);
  }
  assert.equal(await masuk(' PEMILIK@tes.id ', 'benar', '10.0.0.3'), 200);
});

test('serangan dari banyak IP ditahan tanpa mengunci pemilik di IP yang dikenal', async () => {
  assert.equal(await masuk('pemilik@tes.id', 'benar', '10.0.0.4'), 200);
  for (let i = 0; i < 50; i++) assert.equal(await masuk('Pemilik@tes.id', 'salah', `10.1.0.${i}`), 401);
  assert.equal(await masuk('pemilik@tes.id', 'salah', '10.2.0.1'), 429);
  assert.equal(await masuk('pemilik@tes.id', 'benar', '10.0.0.4'), 200);
});
