import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

if (getApps().length === 0) {
  initializeApp({
    projectId: 'mobile-apps-12b91',
  });
}

const db = getFirestore(undefined, 'ai-studio-b8ed7539-7ade-474e-9640-228926e3188f');

async function test() {
  try {
    const ref = db.collection('test').doc('1');
    await ref.set({ hello: 'world' });
    console.log('Success!');
  } catch(e) {
    console.error('Firebase error:', e);
  }
}
test();
