# LAN and HTTPS

At a venue without internet, run Sync Board on one computer and connect every other device to the **same Wi-Fi**.

## Start

```bash
pnpm build
pnpm start
```

The terminal lists the LAN addresses, e.g. `http://192.168.1.20:3000/`. Open that address on phones and TVs.

## Why HTTPS

Over `http://` with an IP address, browsers switch some features off:

| Feature                               | HTTP (IP)                      | HTTPS or localhost |
| ------------------------------------- | ------------------------------ | ------------------ |
| Scoring, timing, pairing              | ✓                              | ✓                  |
| Install as an app, open offline (PWA) | ✗                              | ✓                  |
| Keep the screen awake                 | ✗                              | ✓                  |
| Offline mode windows taking over      | limited                        | ✓                  |
| One-tap copy link                     | shows the text to copy by hand | ✓                  |

Plain HTTP is fine for most games. For the features above, create a LAN certificate with mkcert.

## Certificates with mkcert

1. Install [mkcert](https://github.com/FiloSottile/mkcert) and create the local certificate authority:

   ```bash
   mkcert -install
   ```

2. Create a certificate for the server's LAN IP (use the address the terminal printed):

   ```bash
   mkcert -cert-file certs/lan.pem -key-file certs/lan-key.pem 192.168.1.20 localhost
   ```

3. Start with HTTPS:

   ```bash
   TLS_CERT=certs/lan.pem TLS_KEY=certs/lan-key.pem pnpm start
   ```

4. Make the other devices trust the authority: `mkcert -CAROOT` shows where `rootCA.pem` is. Copy it to each phone or tablet, install it and trust it (on iOS: Settings → General → About → Certificate Trust Settings).

::: warning
`rootCA-key.pem` can sign certificates for any website. Never copy or share it.
:::

## Common environment variables

| Variable        | Default   | Meaning                           |
| --------------- | --------- | --------------------------------- |
| `PORT`          | `3000`    | Port                              |
| `HOST`          | `0.0.0.0` | Address to listen on              |
| `TLS_CERT`      | —         | Certificate (PEM); enables HTTPS  |
| `TLS_KEY`       | —         | Private key (PEM)                 |
| `PERSIST_ROOMS` | `true`    | Keep rooms across server restarts |
| `DATA_DIR`      | `data`    | Where rooms are stored            |
