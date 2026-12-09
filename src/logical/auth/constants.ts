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
