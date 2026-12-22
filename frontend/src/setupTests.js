import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// Dibutuhkan react-router 7; jsdom di CRA belum menyediakannya.
Object.assign(global, { TextDecoder, TextEncoder });
