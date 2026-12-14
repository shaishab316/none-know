export type UseCase = {
  slug: string;
  /** Keyword-led H2 — matches what people actually search. */
  title: string;
  short: string;
  why: string;
  tip: string;
};

export const USE_CASES: UseCase[] = [
  {
    slug: 'share-password-securely',
    title: 'Share a password securely',
    short: 'Send a login to a teammate, client or family member.',
    why: 'Passwords pasted into Slack, email or WhatsApp stay in history and backups for years. A one-time link leaves nothing behind.',
    tip: 'Keep the default 1 view and send the username separately.',
  },
  {
    slug: 'send-api-keys-securely',
    title: 'Send API keys and tokens securely',
    short: 'Hand over API keys, access tokens and secrets to a developer.',
    why: 'Keys leaked in tickets or chat are a top cause of breaches. Share once, then rotate if it was exposed.',
    tip: 'Use 1 view and a 1-hour expiry for production keys.',
  },
  {
    slug: 'share-env-files-securely',
    title: 'Share .env files and credentials',
    short: 'Onboard a developer with environment variables and config secrets.',
    why: 'Pasting a .env file into a group chat spreads secrets to everyone and every backup. Encrypted one-time sharing limits access to one reader.',
    tip: 'Paste the file contents; up to 20,000 characters fit in one link.',
  },
  {
    slug: 'send-credentials-to-clients',
    title: 'Send login details to clients',
    short: 'Give clients access to hosting, CMS or admin accounts professionally.',
    why: 'It shows security discipline and avoids leaving credentials in an email thread a client may forward.',
    tip: 'Choose a 1-day expiry so there is time to open it, but no lingering risk.',
  },
  {
    slug: 'share-wifi-and-door-codes',
    title: 'Share Wi-Fi passwords and door codes',
    short: 'Give guests, tenants or contractors temporary access codes.',
    why: 'Codes sent by text message live on phones forever. A self-destructing note works once for the person who needs it.',
    tip: 'Pick a short expiry such as 1 hour.',
  },
  {
    slug: 'share-recovery-codes',
    title: 'Share recovery codes and seed hints',
    short: 'Pass 2FA backup codes or account-recovery info to someone you trust.',
    why: 'Recovery codes grant full account access. They should never sit in a chat log.',
    tip: 'Never share a full crypto seed phrase online; share hints or use a hardware wallet instead.',
  },
  {
    slug: 'receive-passwords-from-clients',
    title: 'Receive passwords and secrets from clients',
    short: 'Ask a client or teammate to send you credentials, safely.',
    why: 'Instead of asking people to email a password, send them a Secure Inbox link. Their browser encrypts to your key; only you can open it with your password or passkey.',
    tip: 'Use the Secure Inbox, and save the private link in your password manager.',
  },
  {
    slug: 'private-notes-and-sensitive-info',
    title: 'Send private notes and sensitive information',
    short: 'Share confidential details such as personal data, legal or HR notes.',
    why: 'Burn-after-reading notes keep sensitive text out of inboxes and shared drives.',
    tip: 'Tell the recipient to copy what they need; the message can’t be shown again.',
  },
];

export const KEYWORDS = [
  // primary
  'self-destructing message',
  'one-time secret link',
  'share password securely',
  'send password securely',
  'burn after reading',
  'encrypted note',
  'private note',
  // long tail / intent
  'send API key securely',
  'share .env file securely',
  'secure text sharing',
  'one-time password link',
  'self destructing notes',
  'zero-knowledge message',
  'free secret sharing tool',
  'open source secret sharing',
  'receive password securely',
  'request password from client',
  'end-to-end encrypted inbox',
  'passkey encrypted notes',
  // alternatives
  'Privnote alternative',
  'OneTimeSecret alternative',
];
