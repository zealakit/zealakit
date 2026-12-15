import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import type { PasswordHasher } from "../../domain/auth/auth.ports.js";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export function createScryptPasswordHasher(): PasswordHasher {
  return {
    async hash(plain) {
      const salt = randomBytes(16).toString("hex");
      const derived = (await scryptAsync(plain, salt, KEY_LENGTH)) as Buffer;
      return `${salt}:${derived.toString("hex")}`;
    },

    async verify(plain, storedHash) {
      const [salt, keyHex] = storedHash.split(":");
      if (!salt || !keyHex) return false;
      const expected = Buffer.from(keyHex, "hex");
      const actual = (await scryptAsync(plain, salt, expected.length)) as Buffer;
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    },
  };
}
