import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Your secure inbox',
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
};

export default function InboxLayout({ children }: { children: React.ReactNode }) {
  return children;
}
