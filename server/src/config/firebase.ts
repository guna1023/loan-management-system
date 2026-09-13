import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'

let firestore: Firestore | undefined

function getFirebaseSettings() {
  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase server credentials are missing. Check server/.env.')
  }

  return { projectId, clientEmail, privateKey }
}

export function getFirestoreDb(): Firestore {
  if (firestore) {
    return firestore
  }

  const settings = getFirebaseSettings()

  if (getApps().length === 0) {
    initializeApp({ credential: cert(settings) })
  }

  firestore = getFirestore()
  return firestore
}
