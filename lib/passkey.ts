/**
 * Passkey-as-key-source via the WebAuthn PRF extension. The passkey is never
 * sent to our server and we do not verify it there: its only job is to
 * deterministically produce a secret that wraps the inbox private key.
 */
import { fromB64, randomBytes, toB64 } from './inbox-crypto';

type Bytes = Uint8Array<ArrayBuffer>;

export function passkeysSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'PublicKeyCredential' in window &&
    !!navigator.credentials
  );
}

type PrfOut = {
  prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
};

async function evalPrf(credentialId: Bytes, salt: Bytes): Promise<Bytes> {
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32),
      rpId: window.location.hostname,
      allowCredentials: [{ type: 'public-key', id: credentialId }],
      userVerification: 'required',
      timeout: 120_000,
      extensions: { prf: { eval: { first: salt } } } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  const first = (assertion?.getClientExtensionResults() as PrfOut | undefined)?.prf
    ?.results?.first;
  if (!first) {
    throw new Error('This passkey does not support secure unlocking.');
  }
  return new Uint8Array(first);
}

export async function createPasskeyFactor(salt: Bytes) {
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: 'NoneKnow', id: window.location.hostname },
      user: {
        id: randomBytes(16),
        name: 'noneknow-secure-inbox',
        displayName: 'NoneKnow secure inbox',
      },
      challenge: randomBytes(32),
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' },
      timeout: 120_000,
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  if (!cred) throw new Error('Passkey creation was cancelled.');
  const ext = cred.getClientExtensionResults() as PrfOut;
  if (!ext.prf?.enabled) {
    throw new Error(
      'This browser or passkey doesn’t support secure unlocking. Use a password instead.',
    );
  }
  const credentialId = new Uint8Array(cred.rawId);
  // A second prompt derives the secret; some authenticators can't do it at creation.
  const factor = await evalPrf(credentialId, salt);
  return { credentialId: toB64(credentialId), factor };
}

export function getPasskeyFactor(credentialId: string, salt: string): Promise<Bytes> {
  return evalPrf(fromB64(credentialId), fromB64(salt));
}
