import type { Metadata } from 'next';
import ModePage from '@/components/ModePage';
import CreateInbox from '@/components/inbox/CreateInbox';

export const metadata: Metadata = {
  title: 'Receive passwords securely: create a private encrypted inbox',
  description:
    'Ask someone for a password, API key or sensitive info and receive it end-to-end encrypted. Only you can open it, protected by your password or passkey. Free and open source.',
  alternates: { canonical: '/inbox' },
};

export default function InboxPage() {
  return (
    <ModePage
      mode="receive"
      title="Receive a secret only you can open."
      subtitle="Make an inbox, share its link, and unlock it with your password or passkey."
    >
      <CreateInbox />
    </ModePage>
  );
}
