interface WebCrypto {
  randomUUID(): string
}

/** RFC 4122 v4 id; uses Web Crypto, available in browsers and Node. */
export function uuid(): string {
  return (globalThis as unknown as { crypto: WebCrypto }).crypto.randomUUID()
}
