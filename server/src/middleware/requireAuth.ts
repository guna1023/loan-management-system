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
    request.authUser = { uid: decodedToken.uid, email: decodedToken.email, name: decodedToken.name }
    next()
  } catch (error) {
    console.error('Authentication token verification failed:', error)
    response.status(401).json({ success: false, message: 'Your session is invalid or expired.' })
  }
}
