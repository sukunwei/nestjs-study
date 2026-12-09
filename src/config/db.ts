import { ConfigService } from '@nestjs/config';

/**
 * Database settings, read from the environment through @nestjs/config.
 *
 * The values are read when the function is called, not when this module is
 * imported: the .env file is only loaded once ConfigModule starts, which is
 * after every import has already been evaluated.
 */
export function getDbConfig(config: ConfigService) {
  return {
    mysql: {
      port: Number(config.get<string>('DATABASE_PORT') ?? 3306),
      host: config.get<string>('DATABASE_HOST') ?? '127.0.0.1',
      user: config.get<string>('DATABASE_USER') ?? 'root',
      password: config.get<string>('DATABASE_PASSWORD') ?? '',
      database: config.get<string>('DATABASE_NAME') ?? 'nestjs',
      connectionLimit: Number(config.get<string>('DATABASE_POOL_MAX') ?? 10),
      timezone: config.get<string>('DATABASE_TIMEZONE') ?? '+00:00',
    },
  };
}

export type DbConfig = ReturnType<typeof getDbConfig>;
