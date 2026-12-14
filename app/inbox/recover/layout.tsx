import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Recover your inbox',
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
};

export default function RecoverLayout({ children }: { children: React.ReactNode }) {
  return children;
}
