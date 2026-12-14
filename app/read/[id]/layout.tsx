import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secret message',
  description: 'Someone sent you a private, self-destructing message.',
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
  openGraph: { title: 'Secret message', description: 'A private, self-destructing message.' },
};

export default function ReadLayout({ children }: { children: React.ReactNode }) {
  return children;
}
