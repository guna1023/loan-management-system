import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'

let firestore: Firestore | undefined

function normalizePrivateKey(rawKey: string | undefined): string | undefined {
  if (!rawKey) {
    return undefined
  }

  let key = rawKey.trim()
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1)
  }

  key = key.replace(/\\n/g, '\n').replace(/\r/g, '')

  const match = key.match(/-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/)
  if (!match) {
    return key
  }

  const body = match[1].replace(/\s+/g, '').replace(/\\n/g, '')
  const lines = body.match(/.{1,64}/g) ?? []
  return `-----BEGIN PRIVATE KEY-----\n${lines.join('\n')}\n-----END PRIVATE KEY-----\n`
}

function getFirebaseSettings() {
  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)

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
