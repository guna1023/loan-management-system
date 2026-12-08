import { getAuth } from 'firebase-admin/auth'
import type { NextFunction, Request, Response } from 'express'
import { getFirestoreDb } from '../config/firebase.js'

export interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string
    email?: string
    name?: string
  }
}

export async function requireAuth(request: AuthenticatedRequest, response: Response, next: NextFunction) {
  const authorization = request.headers.authorization
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined

  if (!token) {
    response.status(401).json({ success: false, message: 'Authentication is required.' })
    return
  }

  try {
    getFirestoreDb()
    const decodedToken = await getAuth().verifyIdToken(token)
    const allowedEmails = (process.env.ALLOWED_EMAILS ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean)
    if (allowedEmails.length > 0 && !allowedEmails.includes((decodedToken.email ?? '').toLowerCase())) {
      response.status(403).json({ success: false, message: 'Your account is not allowed to use this application.' })
      return
    }
    request.authUser = { uid: decodedToken.uid, email: decodedToken.email, name: decodedToken.name }
    next()
  } catch (error) {
    console.error('Authentication token verification failed:', error)
    response.status(401).json({ success: false, message: 'Your session is invalid or expired.' })
  }
}

export async function requireAdmin(request: AuthenticatedRequest, response: Response, next: NextFunction) {
  try {
    const uid = request.authUser?.uid
    const profile = uid ? (await getFirestoreDb().collection('users').doc(uid).get()).data() : undefined
    if (profile?.role !== 'ADMIN') {
      response.status(403).json({ success: false, message: 'Only an administrator can do this.' })
      return
    }
    next()
  } catch (error) {
    console.error('Admin check failed:', error)
    response.status(500).json({ success: false, message: 'Unable to verify permissions.' })
  }
}
