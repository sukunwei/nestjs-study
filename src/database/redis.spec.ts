import { encodeCommand, parseReply, RedisError } from './redis.js';

describe('Redis protocol', () => {
  describe('encodeCommand', () => {
    it('encodes a command as an array of bulk strings', () => {
      expect(encodeCommand(['GET', 'key'])).toBe('*2\r\n$3\r\nGET\r\n$3\r\nkey\r\n');
    });

    it('counts the bytes, not the characters', () => {
      // 中文是三个字节
      expect(encodeCommand(['SET', '名字', '值'])).toBe(
        '*3\r\n$3\r\nSET\r\n$6\r\n名字\r\n$3\r\n值\r\n',
      );
    });
  });

  describe('parseReply', () => {
    it('reads a simple string', () => {
      expect(parseReply(Buffer.from('+OK\r\n'))?.value).toBe('OK');
    });

    it('reads an error', () => {
      const parsed = parseReply(Buffer.from('-ERR unknown command\r\n'));

      expect(parsed?.value).toBeInstanceOf(RedisError);
    });

    it('reads an integer', () => {
      expect(parseReply(Buffer.from(':42\r\n'))?.value).toBe(42);
    });

    it('reads a bulk string', () => {
      expect(parseReply(Buffer.from('$5\r\nhello\r\n'))?.value).toBe('hello');
    });

    it('reads a null bulk string', () => {
      expect(parseReply(Buffer.from('$-1\r\n'))?.value).toBeNull();
    });

    it('reads an array', () => {
      expect(parseReply(Buffer.from('*2\r\n$3\r\nfoo\r\n:7\r\n'))?.value).toEqual(['foo', 7]);
    });

    it('waits when the reply is not complete yet', () => {
      expect(parseReply(Buffer.from('$5\r\nhel'))).toBeNull();
      expect(parseReply(Buffer.from(''))).toBeNull();
    });

    it('keeps what is left of the buffer', () => {
      const parsed = parseReply(Buffer.from('+OK\r\n+SECOND\r\n'));

      expect(parsed?.value).toBe('OK');
      expect(parsed?.rest.toString()).toBe('+SECOND\r\n');
    });
  });
});
