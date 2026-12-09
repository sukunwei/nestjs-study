import { ConfigService } from '@nestjs/config';

/**
 * The JWT signing secret.
 *
 * It comes from the environment: a secret in the source is a secret that
 * everyone who reads the repository knows.
 */
export function getJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}

/** How long a token lives. */
export const TOKEN_TTL_SECONDS = 8 * 60 * 60; // 8 hours

/** The key a token is stored under in Redis. */
export function sessionKey(userId: number, username: string): string {
  return `${userId}-${username}`;
}
