import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Opening secret message',
  robots: { index: false, follow: false, noarchive: true },
  alternates: { canonical: null },
};

export default function HandoffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
