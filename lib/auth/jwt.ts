// JWT token utilities using jose
import { SignJWT, jwtVerify } from 'jose';

export interface TokenPayload {
  userId: string;
  tenantId: string;
  email: string;
}

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'your-secret-key');

/**
 * Generate a JWT token
 */
export async function generateToken(
  payload: TokenPayload,
  expiresIn = '7d'
): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + getExpirationInSeconds(expiresIn);

  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(secret);
}

/**
 * Verify a JWT token
 */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const verified = await jwtVerify(token, secret);
    return verified.payload as TokenPayload;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  return parts.length === 2 && parts[0] === 'Bearer' ? parts[1] : null;
}

/**
 * Convert expiration string to seconds
 */
function getExpirationInSeconds(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([dhms])$/);
  if (!match) return 7 * 24 * 60 * 60; // default 7 days

  const [, value, unit] = match;
  const num = parseInt(value);

  switch (unit) {
    case 'd':
      return num * 24 * 60 * 60;
    case 'h':
      return num * 60 * 60;
    case 'm':
      return num * 60;
    case 's':
      return num;
    default:
      return 7 * 24 * 60 * 60;
  }
}
