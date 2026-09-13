import { signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { getFirebaseAuth } from '../config/firebase'
import type { UserProfile } from '../types/auth'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
  return loadUserProfile(credential.user)
}

export async function loadUserProfile(user: User): Promise<UserProfile> {
  const token = await user.getIdToken()
  const response = await fetch(`${apiUrl}/api/auth/profile`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })

  if (!response.ok) {
    throw new Error('Unable to load your user profile.')
  }

  const result = (await response.json()) as { profile: UserProfile }
  return result.profile
}

export async function logoutUser(): Promise<void> {
  await signOut(getFirebaseAuth())
}
