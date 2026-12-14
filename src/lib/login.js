import { ADMIN_EMAIL } from './firebase.js';

/** "admin" (ou "Admin ") vira o e-mail do admin; se já tiver @, devolve como veio. */
export function loginToEmail(user) {
  const u = String(user ?? '').trim();
  return u.includes('@') ? u : `${u.toLowerCase()}@${ADMIN_EMAIL.split('@')[1]}`;
}
