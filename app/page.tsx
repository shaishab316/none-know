import { headers } from 'next/headers';
import ModePage from '@/components/ModePage';
import CreateForm from '@/components/CreateForm';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { FAQ, SITE_URL } from '@/lib/site';

export default async function HomePage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <ModePage
        mode="send"
        title="Send a secret that deletes itself."
        subtitle="Encrypted in your browser. Read once, then gone."
      >
        <CreateForm />
      </ModePage>

      <section className="mx-auto mt-32 max-w-3xl px-5 sm:px-8">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Questions</h2>
        <Faq />
      </section>

      <JsonLd
        nonce={nonce}
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${SITE_URL}/#faq`,
          mainEntity: FAQ.map(({ q, a }) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
    </>
  );
}
