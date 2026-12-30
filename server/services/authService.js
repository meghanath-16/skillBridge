import crypto from 'node:crypto';

function resolveJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return crypto.randomBytes(32).toString('hex');
}

const JWT_SECRET = resolveJwtSecret();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function signToken(payload, expiresInSeconds = 60 * 60 * 24 * 7) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64Url(
    JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }),
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function extractAuthUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7).trim());
}

/**
 * Enforces strict user data isolation whenever a Bearer token is supplied
 * (or on all user-scoped routes when REQUIRE_AUTH=true).
 */
export function enforceClientIsolation(req, res, next) {
  const p = req.path || '';
  if (p === '/health' || p.startsWith('/auth/') || p === '/onboarding') {
    next();
    return;
  }

  const authHeader = req.headers.authorization || '';
  const hasBearer = authHeader.startsWith('Bearer ');
  const requireAuth = process.env.REQUIRE_AUTH === 'true';

  if (!hasBearer) {
    if (requireAuth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
    return;
  }

  const decoded = verifyToken(authHeader.slice(7).trim());
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }

  req.authUser = decoded;
  const parts = p.split('/').filter(Boolean);
  // Extract :clientId segment for routes shaped /<resource>/<clientId>[/...]
  const scopedPrefixes = new Set([
    'resume', 'careers', 'skills', 'learning', 'assessments', 'match',
    'analytics', 'profile', 'evaluation', 'intelligence', 'integrations',
    'dashboard', 'journey', 'notifications', 'projects-eval', 'system-design',
    'skill-intelligence', 'career-readiness', 'vault', 'tutor',
  ]);
  const paramClientId = scopedPrefixes.has(parts[0]) ? decodeURIComponent(parts[1] || '') : '';
  const bodyClientId = typeof req.body?.clientId === 'string' ? req.body.clientId : '';
  const requestedClientId = paramClientId || bodyClientId;

  if (requestedClientId && decoded.clientId && requestedClientId !== decoded.clientId) {
    res.status(403).json({ error: 'Forbidden: cannot access another user’s workspace data.' });
    return;
  }
  next();
}
