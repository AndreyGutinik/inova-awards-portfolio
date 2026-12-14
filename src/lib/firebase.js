/** App Firebase. Em desenvolvimento (npm run dev / testes) usa o projeto de demonstração dos emuladores. */
import { initializeApp, getApps } from 'firebase/app';

const PROD = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'inova-demo',
  storageBucket: 'your-project.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:bc0d0cf2e54c2623894e51',
};

export const USE_EMULATOR = Boolean(import.meta.env?.DEV);
export const EMULATOR_HOST = '127.0.0.1';
export const ADMIN_EMAIL = 'admin@example.com';

export function getFirebase() {
  const app = getApps()[0] || initializeApp(USE_EMULATOR ? { ...PROD, apiKey: 'demo-key', projectId: 'demo-inova' } : PROD);
  return { app };
}
