import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { FieldValue } from 'firebase-admin/firestore'
import { getFirestoreDb } from './config/firebase.js'
import { requireAuth, type AuthenticatedRequest } from './middleware/requireAuth.js'
import customerRoutes from './routes/customerRoutes.js'
import loanRoutes from './routes/loanRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'

const app = express()
const port = Number(process.env.PORT) || 5000

const allowedOrigins = (process.env.CORS_ORIGIN ?? '').split(',').map((origin) => origin.trim()).filter(Boolean)
app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined))
app.use(express.json())
app.use('/api/customers', customerRoutes)
app.use('/api/loans', loanRoutes)
app.use('/api/payments', paymentRoutes)

app.get('/', (_request, response) => {
  response.json({ success: true, message: 'Loan management API is running. Use the /api routes.' })
})

app.get('/api/health', (_request, response) => {
  response.json({ success: true, message: 'Server is running' })
})

app.get('/api/health/firebase', async (_request, response) => {
  try {
    await getFirestoreDb().collection('connectionTests').limit(1).get()
    response.json({ success: true, message: 'Firebase Firestore connection is working' })
  } catch (error) {
    console.error('Firebase connection check failed:', error)
    response.status(503).json({ success: false, message: 'Unable to connect to Firebase Firestore' })
  }
})

app.post('/api/auth/profile', requireAuth, async (request: AuthenticatedRequest, response) => {
  try {
    const authUser = request.authUser
    if (!authUser) {
      response.status(401).json({ success: false, message: 'Authentication is required.' })
      return
    }

    const profileReference = getFirestoreDb().collection('users').doc(authUser.uid)
    const profileSnapshot = await profileReference.get()

    if (!profileSnapshot.exists) {
      await profileReference.set({
        uid: authUser.uid,
        email: authUser.email ?? '',
        displayName: authUser.name ?? authUser.email?.split('@')[0] ?? 'Team member',
        role: 'STAFF',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
    }

    const profile = (await profileReference.get()).data()
    response.json({
      success: true,
      profile: {
        uid: authUser.uid,
        email: profile?.email ?? authUser.email ?? '',
        displayName: profile?.displayName ?? 'Team member',
        role: profile?.role === 'ADMIN' ? 'ADMIN' : 'STAFF',
      },
    })
  } catch (error) {
    console.error('User profile load failed:', error)
    response.status(500).json({ success: false, message: 'Unable to load your user profile.' })
  }
})

app.listen(port, () => {
  console.log(`Loan management API listening on http://localhost:${port}`)
})
