// src/database/redis.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Socket, createConnection } from 'node:net';

import { getDbConfig } from '../config/db.js';

/** A reply from the Redis server. */
export type RedisReply = string | number | null | RedisReply[];

/** An error the Redis server answered with. */
export class RedisError extends Error {}

/** How to reach the Redis server. */
export interface RedisOptions {
  host: string;
  port: number;
  db: number;
  password?: string;
}

/**
 * Encode a command as a RESP array of bulk strings.
 *
 * `['SETEX', 'key', '300', 'value']` becomes
 * `*4\r\n$5\r\nSETEX\r\n$3\r\nkey\r\n$3\r\n300\r\n$5\r\nvalue\r\n`
 */
export function encodeCommand(args: string[]): string {
  const parts: string[] = [`*${args.length}\r\n`];
  for (const arg of args) {
    const value = Buffer.from(arg, 'utf8');
    parts.push(`$${value.length}\r\n`);
    parts.push(value.toString('utf8'));
    parts.push('\r\n');
  }
  return parts.join('');
}

/** One reply, and whatever is left of the buffer after it. */
export interface ParsedReply {
  value: RedisReply;
  rest: Buffer;
}

/**
 * Parse one RESP reply out of the buffer.
 *
 * Returns null when the buffer holds only part of a reply: the caller has to
 * wait for more data.
 */
export function parseReply(buffer: Buffer): ParsedReply | null {
  if (buffer.length === 0) return null;

  const type = String.fromCharCode(buffer[0]);
  const lineEnd = buffer.indexOf('\r\n');
  if (lineEnd === -1) return null;

  const line = buffer.subarray(1, lineEnd).toString('utf8');
  const rest = buffer.subarray(lineEnd + 2);

  switch (type) {
    case '+': // simple string
      return { value: line, rest };
    case '-': // error
      return { value: new RedisError(line) as unknown as RedisReply, rest };
    case ':': // integer
      return { value: Number(line), rest };
    case '$': { // bulk string
      const length = Number(line);
      if (length === -1) return { value: null, rest };
      if (rest.length < length + 2) return null;
      return {
        value: rest.subarray(0, length).toString('utf8'),
        rest: rest.subarray(length + 2),
      };
    }
    case '*': { // array
      const count = Number(line);
      if (count === -1) return { value: null, rest };
      const items: RedisReply[] = [];
      let left = rest;
      for (let index = 0; index < count; index++) {
        const parsed = parseReply(left);
        if (!parsed) return null;
        items.push(parsed.value);
        left = parsed.rest;
      }
      return { value: items, rest: left };
    }
    default:
      return { value: new RedisError(`Unexpected reply type '${String(type)}'`) as unknown as RedisReply, rest };
  }
}

interface PendingCommand {
  resolve: (value: RedisReply) => void;
  reject: (error: Error) => void;
}

/**
 * A small Redis client speaking the RESP protocol over a plain TCP socket.
 *
 * The project does not want a redis client package, so this is the little
 * that is needed: connect, authenticate, select the database and run the
 * commands the app uses.
 */
export class RedisClient {
  private readonly logger = new Logger(RedisClient.name);
  private socket: Socket | undefined;
  private buffer: Buffer = Buffer.alloc(0);
  private readonly pending: PendingCommand[] = [];
  private connecting: Promise<void> | undefined;
  private ready = false;

  constructor(private readonly options: RedisOptions) {}

  /** Run a command and wait for its reply. */
  async command(...args: string[]): Promise<RedisReply> {
    await this.ensureReady();
    return this.send(args);
  }

  /** SETEX key seconds value */
  async setEx(key: string, seconds: number, value: string): Promise<void> {
    await this.command('SETEX', key, String(seconds), value);
  }

  /** GET key */
  async get(key: string): Promise<string | null> {
    const reply = await this.command('GET', key);
    return typeof reply === 'string' ? reply : null;
  }

  /** DEL key */
  async del(key: string): Promise<void> {
    await this.command('DEL', key);
  }

  /** TTL key: -1 when the key has no expiry, -2 when it does not exist. */
  async ttl(key: string): Promise<number> {
    const reply = await this.command('TTL', key);
    return typeof reply === 'number' ? reply : -2;
  }

  /** Close the connection. */
  async close(): Promise<void> {
    const socket = this.socket;
    this.socket = undefined;
    this.ready = false;
    socket?.destroy();
  }

  private async ensureReady(): Promise<void> {
    await this.connect();
    if (this.ready) return;
    if (this.options.password) {
      await this.send(['AUTH', this.options.password]);
    }
    if (this.options.db) {
      await this.send(['SELECT', String(this.options.db)]);
    }
    this.ready = true;
  }

  private async connect(): Promise<void> {
    if (this.socket) return;
    this.connecting ??= this.open();
    try {
      await this.connecting;
    } finally {
      this.connecting = undefined;
    }
  }

  private open(): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = createConnection({ host: this.options.host, port: this.options.port });

      const onError = (error: Error) => {
        this.socket = undefined;
        reject(error);
      };
      socket.once('error', onError);
      socket.once('connect', () => {
        socket.off('error', onError);
        this.socket = socket;
        this.ready = false;

        socket.on('error', (error) => {
          this.logger.error(`Redis connection error: ${error.message}`);
        });
        socket.on('close', () => {
          this.socket = undefined;
          this.ready = false;
          // Every command that was waiting for a reply will never get one.
          const failed = this.pending.splice(0, this.pending.length);
          for (const command of failed) {
            command.reject(new RedisError('The Redis connection closed'));
          }
        });
        socket.on('data', (chunk) => this.onData(chunk));

        resolve();
      });
    });
  }

  private onData(chunk: Buffer): void {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const parsed = parseReply(this.buffer);
      if (!parsed) break;
      this.buffer = parsed.rest;

      const command = this.pending.shift();
      if (!command) continue;
      if (parsed.value instanceof RedisError) {
        command.reject(parsed.value);
      } else {
        command.resolve(parsed.value);
      }
    }
  }

  private send(args: string[]): Promise<RedisReply> {
    return new Promise((resolve, reject) => {
      const socket = this.socket;
      if (!socket) {
        reject(new RedisError('The Redis connection is not open'));
        return;
      }
      this.pending.push({ resolve, reject });
      socket.write(encodeCommand(args));
    });
  }
}

/**
 * The Redis connection of the app.
 *
 * The client is kept per database, so the app can talk to more than one.
 */
@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);
  private readonly clients = new Map<number, RedisClient>();

  constructor(private readonly config: ConfigService) {}

  /** The client of the database, created the first time it is asked for. */
  async initRedis(method: string, db?: number): Promise<RedisClient> {
    const { redis } = getDbConfig(this.config);
    // The database of the configuration, unless the caller asks for another
    // one: Redis has more than one database.
    const target = db ?? redis.db;

    let client = this.clients.get(target);
    if (!client) {
      this.logger.debug(`[Redis ${target}] 来自 ${method} 方法调用，实例化了一次`);
      client = new RedisClient({ ...redis, db: target });
      this.clients.set(target, client);
    } else {
      this.logger.debug(`[Redis ${target}] 来自 ${method} 方法调用`);
    }
    return client;
  }
}
