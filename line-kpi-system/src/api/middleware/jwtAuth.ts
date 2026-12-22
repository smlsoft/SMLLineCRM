import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { config } from '../../config';
import type { JwtPayload } from '../../types/auth';
import { AdminUser, getEffectivePermissions, type IAdminUser } from '../../models/AdminUser';
import { PermissionGroup, type PermissionKey } from '../../models/PermissionGroup';

/** Returns the logged-in admin from an optional Bearer token, or null. Never rejects the request. */
export function readOptionalAdmin(req: Request): JwtPayload | null {
  const token = (req.headers['authorization'] ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * The account behind the token as it is in the database now, and whether it holds `key`. The token only names
 * the account: its permission snapshot stays valid for days, so a demoted or deactivated manager must not pass.
 */
export async function readLiveAdmin(req: Request, key: PermissionKey): Promise<{ user: IAdminUser | null; subId: string | null; allowed: boolean }> {
  // Anything but an ObjectId string (an object would become a query operator, a bad string a CastError) is no account.
  const sub: unknown = readOptionalAdmin(req)?.sub;
  const subId = typeof sub === 'string' && Types.ObjectId.isValid(sub) ? sub : null;
  const user = subId ? await AdminUser.findById(subId) : null;
  if (!user || !user.isActive) return { user, subId, allowed: false };
  const group = user.groupId ? await PermissionGroup.findById(user.groupId) : null;
  return { user, subId, allowed: user.isSuperAdmin || getEffectivePermissions(user, group).includes(key) };
}

/** Lets a request through only for a signed-in account that holds `key` now. The API key alone is never enough. */
export function requireLivePermission(key: PermissionKey) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if ((await readLiveAdmin(req, key)).allowed) {
        next();
        return;
      }
      res.status(403).json({ error: 'ต้องเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์จัดการส่วนนี้' });
    } catch (err) {
      next(err);
    }
  };
}

export function jwtAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'] ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: no token provided' });
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
    req.adminUser = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: token invalid or expired' });
  }
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.adminUser?.isSuperAdmin) {
    res.status(403).json({ error: 'Forbidden: superadmin only' });
    return;
  }
  next();
}

export function requirePermission(key: PermissionKey) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.adminUser;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (user.isSuperAdmin || user.permissions.includes(key)) {
      next();
    } else {
      res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
  };
}
