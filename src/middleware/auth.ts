import type { NextFunction, Request, Response } from 'express';
import {
  refreshSupabaseSession,
  verifySupabaseAccessToken,
} from '../lib/supabaseAdmin.ts';
import { syncSupabaseAuthUser } from '../db/users.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  mobileNumber: string | null;
  role: string;
}

export interface AuthRequest extends Request {
  dbUser?: AuthenticatedDbUser;
  accessToken?: string;
  refreshToken?: string;
}

export const SESSION_COOKIE_NAME = 'km_session';
export const REFRESH_COOKIE_NAME = 'km_refresh';

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.secure;
}

function formatCookie(
  req: Request,
  name: string,
  value: string,
  maxAgeSeconds: number
): string {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

export function setSessionCookies(
  req: Request,
  res: Response,
  accessToken: string,
  refreshToken?: string
): void {
  const accessMaxAge = 7 * 24 * 60 * 60;
  const refreshMaxAge = 30 * 24 * 60 * 60;
  const cookies = [formatCookie(req, SESSION_COOKIE_NAME, accessToken, accessMaxAge)];
  if (refreshToken) {
    cookies.push(formatCookie(req, REFRESH_COOKIE_NAME, refreshToken, refreshMaxAge));
  }
  res.setHeader('Set-Cookie', cookies);
}

export function clearSessionCookies(req: Request, res: Response): void {
  res.setHeader('Set-Cookie', [
    formatCookie(req, SESSION_COOKIE_NAME, '', 0),
    formatCookie(req, REFRESH_COOKIE_NAME, '', 0),
  ]);
}

function isSameOriginStateChange(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const forwardedHostHeader = req.headers['x-forwarded-host'];
  const forwardedHost =
    typeof forwardedHostHeader === 'string' && forwardedHostHeader.trim()
      ? forwardedHostHeader.split(',')[0].trim()
      : '';
  const host = req.get('host');
  const origin = req.get('origin');
  if (origin && (forwardedHost || host)) {
    try {
      const originHost = new URL(origin).host;
      return originHost === forwardedHost || originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function extractAuthTokens(req: Request): {
  token: string | null;
  refreshToken: string | null;
  viaCookie: boolean;
} {
  const cookies = parseCookies(req.headers.cookie);
  const refreshToken = cookies[REFRESH_COOKIE_NAME] || null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) return { token, refreshToken, viaCookie: false };
  }

  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, refreshToken, viaCookie: true };
  }

  return { token: null, refreshToken, viaCookie: false };
}

async function resolveUserFromSupabaseJwt(
  accessToken: string
): Promise<AuthenticatedDbUser | null> {
  const sbUser = await verifySupabaseAccessToken(accessToken);
  if (!sbUser) return null;

  const metadata = (sbUser.user_metadata || {}) as Record<string, unknown>;
  const fullName =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    undefined;
  const mobileNumber =
    typeof metadata.mobile_number === 'string' ? metadata.mobile_number : undefined;
  const email = sbUser.email || `${sbUser.id}@farmer.local`;

  const userRecord = await syncSupabaseAuthUser({
    uid: sbUser.id,
    email,
    fullName,
    mobileNumber,
  });

  return {
    id: userRecord.id,
    uid: userRecord.uid,
    email: userRecord.email,
    fullName: userRecord.fullName,
    mobileNumber: userRecord.mobileNumber,
    role: userRecord.role,
  };
}

export async function resolveAndRefreshAuth(
  req: Request,
  res: Response
): Promise<{
  dbUser: AuthenticatedDbUser;
  accessToken: string;
  refreshToken?: string;
} | null> {
  const { token, refreshToken, viaCookie } = extractAuthTokens(req);
  if (viaCookie && !isSameOriginStateChange(req)) {
    return null;
  }

  if (token) {
    const dbUser = await resolveUserFromSupabaseJwt(token);
    if (dbUser) {
      return { dbUser, accessToken: token, refreshToken: refreshToken || undefined };
    }
  }

  if (refreshToken) {
    const refreshed = await refreshSupabaseSession(refreshToken);
    if (refreshed.ok && refreshed.session) {
      const dbUser = await resolveUserFromSupabaseJwt(refreshed.session.accessToken);
      if (dbUser) {
        setSessionCookies(
          req,
          res,
          refreshed.session.accessToken,
          refreshed.session.refreshToken
        );
        return {
          dbUser,
          accessToken: refreshed.session.accessToken,
          refreshToken: refreshed.session.refreshToken,
        };
      }
    }
  }

  return null;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const { token, refreshToken, viaCookie } = extractAuthTokens(req);
  if (!token && !refreshToken) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  if (viaCookie && !isSameOriginStateChange(req)) {
    return res.status(403).json({ error: 'Cross-origin state-changing request rejected.' });
  }
  try {
    if (token) {
      const dbUser = await resolveUserFromSupabaseJwt(token);
      if (dbUser) {
        req.dbUser = dbUser;
        req.accessToken = token;
        req.refreshToken = refreshToken || undefined;
        return next();
      }
    }

    // Attempt transparent refresh ONLY when the caller relied on HttpOnly cookies
    if (viaCookie && refreshToken) {
      const refreshed = await refreshSupabaseSession(refreshToken);
      if (refreshed.ok && refreshed.session) {
        const dbUser = await resolveUserFromSupabaseJwt(refreshed.session.accessToken);
        if (dbUser) {
          setSessionCookies(
            req,
            res,
            refreshed.session.accessToken,
            refreshed.session.refreshToken
          );
          req.dbUser = dbUser;
          req.accessToken = refreshed.session.accessToken;
          req.refreshToken = refreshed.session.refreshToken;
          return next();
        }
      }
    }

    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  } catch (error) {
    console.error('Supabase auth verification failed:', error);
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const { token, viaCookie } = extractAuthTokens(req);
  if (token && (!viaCookie || isSameOriginStateChange(req))) {
    try {
      const dbUser = await resolveUserFromSupabaseJwt(token);
      if (dbUser) {
        req.dbUser = dbUser;
        req.accessToken = token;
      }
    } catch {
      // Proceed anonymously if optional token is invalid
    }
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.dbUser.role !== 'admin') {
    return res.status(403).json({ error: 'Admin permissions required for this action.' });
  }
  next();
};
