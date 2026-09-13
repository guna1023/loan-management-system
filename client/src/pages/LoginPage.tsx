import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function LoginPage() {
  const { user, login, loading, error } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    try {
      await login(email.trim(), password)
      const destination = (location.state as { from?: string } | null)?.from ?? '/dashboard'
      navigate(destination, { replace: true })
    } catch {
      setFormError(null)
    }
  }

  return (
    <main className="login-shell">
      <section className="login-intro">
        <div className="brand-mark"><ShieldCheck size={25} /> Ledgerly</div>
        <p className="eyebrow">Secure operations workspace</p>
        <h1>Welcome back to your loan desk.</h1>
        <p>Sign in to manage customer records, repayment schedules, and payment history.</p>
      </section>
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-card-heading">
          <span className="card-icon"><LockKeyhole size={19} /></span>
          <div><p className="eyebrow">Team access</p><h2 id="login-title">Sign in</h2></div>
        </div>
        <p className="muted-copy">Use the email and password created in Firebase Authentication.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <div className="input-wrap"><Mail size={17} /><input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@business.com" required /></div>
          <label htmlFor="password">Password</label>
          <div className="input-wrap"><LockKeyhole size={17} /><input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" minLength={6} required /></div>
          {(error || formError) && <p className="form-error" role="alert">{error || formError}</p>}
          <button className="primary-button login-button" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in securely'}</button>
        </form>
        <p className="security-note"><ShieldCheck size={15} /> Passwords are handled by Firebase and never stored in this app.</p>
      </section>
    </main>
  )
}
