# NoneKnow
<img width="1024" height="572" alt="image" src="https://github.com/user-attachments/assets/54608c3d-a10d-4374-8fd3-0e41a2ac1b5c" />

**Secure self-destructing messages.**

Share sensitive information safely. Messages are encrypted and automatically deleted after being viewed or when they expire.

🔗 **Live Demo**: [https://none-know.vercel.app](https://none-know.vercel.app)

---

## Features

- Zero-knowledge: AES-256-GCM encryption happens in the browser; the key lives only in the URL `#fragment`
- Self-destruct after N views (atomic, race-free) or after 1 min – 5 years
- No account, no cookies, no ads
- **Secure Inbox** (`/inbox`): receive secrets via public-key encryption (ECDH P-256 + HKDF + AES-256-GCM). Private key wrapped by private-link secret + password (PBKDF2) or passkey (WebAuthn PRF); sender verifies a pinned key fingerprint; optional 24-word (BIP39) recovery phrase wraps its own copy of the key, and the server keeps only a hash of a token derived from it. Senders may add a name (inside the ciphertext, remembered in their browser's localStorage); the server seals each sender's IP to the inbox public key so only the owner can read it
- **Abuse protection**: Turnstile on every write, per-client rate limits (hashed IP, auto-expiring counters, no new env var), 100 KB message cap checked in bytes on client and server, request-size and batch caps, per-inbox message cap (up to 10,000; messages live in their own collection and load in pages)
- Rotating single-use QR handoff for sharing links to phones
- Cookieless Vercel Web Analytics, loaded site-wide but drops every event from `/read/*`, `/h/*`, `/send/*` and `/inbox/*`; URLs stripped of query/hash
- Strict nonce-based CSP, no-referrer, HSTS, no-store on secret pages
- SEO/AI-discovery: sitemap, robots, JSON-LD, `llms.txt`

---

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **API**: tRPC
- **Database**: MongoDB + Mongoose
- **Encryption**: Web Crypto API (AES-256-GCM, in the browser)
- **Styling**: Tailwind CSS
- **Icons**: React Icons

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shaishab316/none-know.git
cd none-know
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Setup environment variables

Create a `.env.local` file in the root:

```env
MONGODB_URI=your_mongodb_connection_string
TURNSTILE_SECRET_KEY=your_cloudflare_turnstile_secret
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_cloudflare_turnstile_site_key
```

### 4. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```
none-know/
├── app/                  # Next.js App Router
│   ├── page.tsx          # Create message page
│   └── read/[id]/[key]  # Read message page
├── components/           # Shared components
├── lib/                  # Database & crypto utilities
├── models/               # Mongoose models
├── server/               # tRPC routers
├── shared/               # Shared schemas (Zod)
└── utils/                # Client-side utilities
```

---

## How it works

1. The browser generates a random AES-256 key and encrypts the message locally.
2. Only the ciphertext is sent to the server and stored under a random 128-bit ID.
3. The link is `/read/<id>#<key>`. Browsers never send the `#fragment`, so the server never sees the key.
4. The recipient clicks **Reveal**; the server atomically counts the view and returns the ciphertext; the browser decrypts it.
5. The record is deleted when the view limit or expiry is reached.

See `/security` on the site for the full threat model and limitations.

---

## License

MIT
