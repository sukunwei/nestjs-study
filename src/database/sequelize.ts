// src/database/sequelize.ts
import type { ConfigService } from '@nestjs/config';
import type { SequelizeOptions } from 'sequelize-typescript';

import { getDbConfig } from '../config/db.js';

/**
 * How to connect to MySQL.
 *
 * The connection itself is created and owned by @nestjs/sequelize: it adds
 * the models, authenticates on startup and closes the pool on shutdown. This
 * file only describes the connection, so there is exactly one pool in the app.
 */
export function sequelizeOptions(config: ConfigService): SequelizeOptions {
  const { mysql } = getDbConfig(config);

  return {
    dialect: 'mysql',
    host: mysql.host,
    port: mysql.port,
    database: mysql.database,
    username: mysql.user,
    password: mysql.password,
    pool: {
      max: mysql.connectionLimit,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    // The columns are TIMESTAMP: keep the app and the database on the same
    // offset. '+00:00' stores UTC.
    timezone: mysql.timezone,
  };
}

export default sequelizeOptions;
