import { initializeApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim()
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim()

export let isCloudEnabled = Boolean(apiKey && projectId)

let firestore: Firestore | null = null

if (isCloudEnabled) {
  try {
    const app = initializeApp({
      apiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
      projectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim(),
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
      appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
    })
    firestore = getFirestore(app)
  } catch {
    firestore = null
    isCloudEnabled = false
  }
}

export const db = firestore
