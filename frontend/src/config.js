// Diatur saat build: .env.local untuk komputer Anda, .env.production untuk produksi.
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';
export default API_BASE;
