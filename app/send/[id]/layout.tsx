import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Send a secure message',
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
};

export default function SendLayout({ children }: { children: React.ReactNode }) {
  return children;
}
