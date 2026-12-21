export const SITE_URL = 'https://none-know.vercel.app';

export const SITE_NAME = 'NoneKnow';

export const FAQ = [
  {
    q: 'Is NoneKnow really free?',
    a: 'Yes. NoneKnow is free to use, has no accounts, no ads and no paid tier. The complete source code is public under the MIT license, so you can read it, audit it or host your own copy.',
  },
  {
    q: 'Can NoneKnow read my messages?',
    a: 'No. Your message is encrypted in your browser with AES-256-GCM before it is sent. The decryption key lives only in the part of the link after the # symbol, which browsers never send to any server. We store unreadable ciphertext and nothing else.',
  },
  {
    q: 'What happens after the message is read?',
    a: 'By default the message is permanently deleted after the first view. You can also allow a few more views and choose an expiry from 1 minute up to 5 years. Whichever limit is reached first destroys the message.',
  },
  {
    q: 'How do I share a password securely?',
    a: 'Paste the password, keep the default one-view limit, create the link and send it to the recipient. Because the link works once, anyone who intercepts it later finds nothing. Do not open the link yourself, or you will use up the view.',
  },
  {
    q: 'Do I need to create an account?',
    a: 'No. There is no sign-up, no email and no tracking cookie. Just write, create the link and share it.',
  },
  {
    q: 'What data does NoneKnow collect?',
    a: 'The encrypted message, its view limit and its expiry time. For basic traffic stats we use Vercel Web Analytics, which is cookieless and stores no IP addresses, and it is configured to report nothing from pages that contain messages, inboxes or QR handoffs. Cloudflare Turnstile checks that you are human when you create a message. When you send to a secure inbox, the owner sees the IP address you sent from: the server encrypts it to their key, so only they can read it.',
  },
  {
    q: 'Can I verify this myself?',
    a: 'Yes. Open your browser’s network tab while creating a message: you will see only ciphertext leave your device. Or read the source code on GitHub.',
  },
] as const;

export const REPO_URL = 'https://github.com/shaishab316/none-know';
