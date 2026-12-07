import type { NextFunction, Request, Response } from 'express'
import { verifyAccess } from './auth'

/** Request with the authenticated user id attached by requireAuth. */
export interface AuthedRequest extends Request {
  userId: string
}

/** Bearer-token guard for authenticated routes. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  const userId = token ? verifyAccess(token) : null
  if (!userId) {
    res.status(401).json({ error: 'unauthorized' })
    return
  }
  ;(req as AuthedRequest).userId = userId
  next()
}
