// Siluet mangga dari logo. Warna mengikuti kelas hasil model CNN.
const WARNA = {
  Muda: ['#9cc24a', '#7fa636'],
  Masak: ['#ffc61a', '#f2a007'],
  Busuk: ['#a8743a', '#80532a'],
};

export default function Mangga({ kondisi = 'Masak', size = 96 }) {
  const [isi, bayangan] = WARNA[kondisi] || WARNA.Masak;
  const badan = 'M47 41C66 41 78 56 78 75C78 100 56 124 28 124C16 124 9 116 13 107C18 97 15 88 15 74C15 55 28 41 47 41Z';
  return (
    <svg width={size * 0.72} height={size} viewBox="4 10 82 120" aria-hidden="true">
      <path d={badan} fill={isi} />
      <path d="M63 45C78 58 70 104 14 113C15 121 21 124 28 124C56 124 78 100 78 75C78 61 72 50 63 45Z" fill={bayangan} />
      {kondisi === 'Busuk' && (
        <g fill="#4a2e17">
          <ellipse cx="35" cy="66" rx="7" ry="5" /><ellipse cx="55" cy="84" rx="9" ry="7" />
          <circle cx="31" cy="94" r="4" /><circle cx="53" cy="58" r="3" />
        </g>
      )}
      <g fill="none" stroke="#0b4637" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d={badan} />
        <path d="M50 41C49 29 39 21 27 23" />
        <path d="M55 36C55 23 66 16 78 17C77 30 69 38 55 36Z" fill="#3f922b" />
      </g>
    </svg>
  );
}
