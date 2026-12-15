import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import type { PasswordHasher } from "../../domain/auth/auth.ports.js";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

const HEX_KEY_RE = /^[0-9a-f]{128}$/i;

export function createScryptPasswordHasher(): PasswordHasher {
  return {
    async hash(plain) {
      const salt = randomBytes(16).toString("hex");
      const derived = (await scryptAsync(plain, salt, KEY_LENGTH)) as Buffer;
      return `${salt}:${derived.toString("hex")}`;
    },

    async verify(plain, storedHash) {
      const parts = storedHash.split(":");
      if (parts.length !== 2) return false;
      const [salt, keyHex] = parts;
      if (!salt || !keyHex || !HEX_KEY_RE.test(keyHex)) return false;
      const expected = Buffer.from(keyHex, "hex");
      if (expected.length !== KEY_LENGTH) return false;
      const actual = (await scryptAsync(plain, salt, KEY_LENGTH)) as Buffer;
      return actual.length === KEY_LENGTH && timingSafeEqual(expected, actual);
    },
  };
}
