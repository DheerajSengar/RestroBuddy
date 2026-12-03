import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getConfig } from '../config.js';

export type UserRole = 'customer' | 'staff' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/**
 * Generates a signed JWT for the given user payload.
 */
export function signToken(user: AuthUser): string {
  const { jwtSecret } = getConfig();
  return jwt.sign(user, jwtSecret, { expiresIn: '7d' });
}

/**
 * Populates `req.user` when a valid Bearer token is present, without rejecting guests.
 */
export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, getConfig().jwtSecret) as AuthUser;
    } catch {
      // Ignore invalid token for optional auth
    }
  }
  next();
}

/**
 * Enforces a valid JWT and optionally checks allowed roles.
 */
export function requireAuth(roles?: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    try {
      const decoded = jwt.verify(header.slice(7), getConfig().jwtSecret) as AuthUser;
      if (roles && !roles.includes(decoded.role)) {
        res.status(403).json({ error: 'Insufficient permissions' });
        return;
      }
      req.user = decoded;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}
