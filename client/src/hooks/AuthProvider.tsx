import { onAuthStateChanged, type User } from 'firebase/auth'
import { useEffect, useState, type ReactNode } from 'react'
import { firebaseAuth } from '../config/firebase'
import { loadUserProfile, loginWithEmail, logoutUser } from '../services/authService'
import { AuthContext } from './authContext'

const missingConfigMessage = 'Firebase web configuration is missing. Create client/.env from client/.env.example.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof loadUserProfile>> | null>(null)
  const [loading, setLoading] = useState(Boolean(firebaseAuth))
  const [error, setError] = useState<string | null>(firebaseAuth ? null : missingConfigMessage)

  useEffect(() => {
    if (!firebaseAuth) return
    return onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser)
      setError(null)
      if (!nextUser) {
        setProfile(null)
        setLoading(false)
        return
      }
      try {
        setProfile(await loadUserProfile(nextUser))
      } catch (profileError) {
        setProfile(null)
        setError(profileError instanceof Error ? profileError.message : 'Unable to load your profile.')
      } finally {
        setLoading(false)
      }
    })
  }, [])

  async function login(email: string, password: string) {
    setError(null)
    setLoading(true)
    try {
      const nextProfile = await loginWithEmail(email, password)
      setUser(firebaseAuth?.currentUser ?? null)
      setProfile(nextProfile)
    } catch (loginError) {
      setError(getLoginMessage(loginError))
      throw loginError
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    await logoutUser()
    setUser(null)
    setProfile(null)
  }

  return <AuthContext.Provider value={{ user, profile, loading, error, login, logout }}>{children}</AuthContext.Provider>
}

function getLoginMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String(error.code)
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'The email or password is incorrect.'
    if (code.includes('invalid-email')) return 'Enter a valid email address.'
    if (code.includes('too-many-requests')) return 'Too many attempts. Wait a moment and try again.'
  }
  return 'Unable to sign in. Check your connection and try again.'
}
