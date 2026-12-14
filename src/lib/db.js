/** Grava inscrições no Firestore. O SDK (versão lite) só é baixado quando precisa. */
import { getFirebase, USE_EMULATOR, EMULATOR_HOST } from './firebase.js';

let dbPromise;

function getDb() {
  dbPromise ??= import('firebase/firestore/lite').then((fs) => {
    const db = fs.getFirestore(getFirebase().app);
    if (USE_EMULATOR) fs.connectFirestoreEmulator(db, EMULATOR_HOST, 8080);
    return { fs, db };
  });
  return dbPromise;
}

/** Baixa o SDK antecipadamente (ex.: quando o formulário aparece na tela). */
export const preloadDb = () => { getDb().catch(() => { dbPromise = undefined; }); };

export async function saveRegistration(record, timeoutMs = 15000) {
  const { fs, db } = await getDb();
  const write = fs.addDoc(fs.collection(db, 'inscricoes'), { ...record, criadoEm: fs.serverTimestamp() });
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), timeoutMs); });
  try {
    const ref = await Promise.race([write, timeout]);
    return { id: ref.id };
  } finally {
    clearTimeout(timer);
  }
}
