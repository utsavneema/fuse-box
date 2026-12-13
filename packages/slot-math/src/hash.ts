import { sha256 } from '@noble/hashes/sha2.js'
import { hmac } from '@noble/hashes/hmac.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

// UTF-8 strings in, hex out, so anyone can check a seed with `echo -n <seed> | sha256sum`.
export const sha256Hex = (text: string): string => bytesToHex(sha256(utf8ToBytes(text)))
export const hmacSha256Hex = (key: string, message: string): string => bytesToHex(hmac(sha256, utf8ToBytes(key), utf8ToBytes(message)))

// First 52 bits of a hex digest as a float in [0, 1); 52 bits fit a double exactly.
export const unitFromHex = (hex: string): number => parseInt(hex.slice(0, 13), 16) / 2 ** 52

export const randomHex = (bytes = 32): string => {
  const buffer = new Uint8Array(bytes)
  globalThis.crypto.getRandomValues(buffer)
  return bytesToHex(buffer)
}
