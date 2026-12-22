import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

const balas = (isi, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(isi) });

const buka = (path, user) => {
  localStorage.clear();
  if (user) {
    const payload = btoa(JSON.stringify({ exp: Date.now() / 1000 + 3600 }));
    localStorage.setItem('authToken', `x.${payload}.x`);
    localStorage.setItem('user', JSON.stringify(user));
  }
  window.history.pushState({}, '', path);
  render(<App />);
};

beforeEach(() => {
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  global.fetch = jest.fn(() => balas([]));
});

test('landing tetap menampilkan penyakit saat server mati', async () => {
  global.fetch = jest.fn(() => Promise.reject(new Error('mati')));
  buka('/landing');
  expect(await screen.findByRole('button', { name: /Antraknose/ })).toBeInTheDocument();
});

test('halaman Pakar meminta pengunjung masuk', async () => {
  buka('/pakar');
  expect(await screen.findByRole('dialog', { name: 'Masuk' })).toBeInTheDocument();
});

test('dashboard tertutup untuk pengguna biasa', async () => {
  buka('/dashboard', { username: 'budi', role: 'user' });
  expect(await screen.findByRole('heading', { level: 1, name: /Kenali penyakit/ })).toBeInTheDocument();
});

test('diagnosis menampilkan penyakit dan gejala yang cocok', async () => {
  global.fetch = jest.fn((url) => (url.endsWith('/diagnosa') && !url.includes('riwayat')
    ? balas({ hasil: [{ id: 1, nama: 'Gleosporium', cocok: ['Daun menggulung'], totalGejala: 4, pengendalian: ['Bubuk Bordeaux'] }] })
    : balas([])));
  buka('/pakar', { username: 'budi', role: 'user' });
  fireEvent.change(await screen.findByLabelText('Gejala tanaman'), { target: { value: 'daun menggulung' } });
  fireEvent.click(screen.getByRole('button', { name: 'Diagnosa' }));
  expect(await screen.findByText('1 dari 4 gejala cocok')).toBeInTheDocument();
  expect(screen.getByText('Bubuk Bordeaux')).toBeInTheDocument();
});
