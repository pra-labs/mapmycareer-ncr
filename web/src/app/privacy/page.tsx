import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '../../components/SiteFooter';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What MapMyCareer collects, where it goes, and how to change your privacy choice.',
  alternates: { canonical: '/privacy' },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-zinc-900 dark:text-white">{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
      <main className="mx-auto max-w-2xl space-y-8 px-4 py-8 text-sm leading-relaxed [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        <div className="space-y-2">
          <Link href="/" className="font-semibold text-blue-600 underline dark:text-blue-400">
            Back to the map
          </Link>
          <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Privacy</h1>
          <p>This page describes what MapMyCareer does with information when you use the site.</p>
        </div>

        <Section title="Device fingerprint (only if you accept)">
          <p>
            If you choose Accept, the open-source FingerprintJS library reads characteristics of your browser and device
            (such as screen, language, fonts, graphics and audio behaviour) and computes an identifier from them in your
            browser. We send that identifier and the library version to our analytics server, at most once per browser
            session. We use it for visitor analytics and to recognise returning visitors.
          </p>
          <ul>
            <li>Before you choose, or if you decline, the library is not loaded and no identifier is computed.</li>
            <li>The identifier is stored in analytics, where it sits alongside the activity of the same visit.</li>
            <li>We do not attach it to job alert sign-ups or email addresses.</li>
            <li>
              You can change or withdraw your choice at any time with &ldquo;Privacy choices&rdquo; at the bottom of the
              page. Withdrawing stops further collection; it does not erase identifiers already sent.
            </li>
          </ul>
        </Section>

        <Section title="Analytics">
          <p>
            Every page loads the Umami analytics script from analytics.pralabs.dev, whatever you choose above. It records
            page visits, including the page address, referrer and browser and device details. We also record these
            actions:
          </p>
          <ul>
            <li>Searches and filters, including the search text you type (shortened, with email addresses and phone numbers redacted where detected).</li>
            <li>Jobs and map pins you open, and apply links you click (job title, company, link and map position).</li>
            <li>Use of the commute calculator (a distance range and transit hub), the AI assistant (outcome and response time), the resume matcher (detected career track, seniority and match counts) and resume exports (file format).</li>
          </ul>
        </Section>

        <Section title="Job alert sign-up">
          <p>
            If you submit the job alert form, we store on our server your name, email address, target role, preferred
            city, notice period, LinkedIn URL if you give one, and a record of your consent (version and time). The form
            is voluntary.
          </p>
        </Section>

        <Section title="Tools that send what you type">
          <ul>
            <li>AI search and the bullet optimiser send your text (and any target role or job details) to our server, which passes it to an AI model service. Search text and its result may be cached in server memory for a short time.</li>
            <li>The recruiter email checker sends the address to our server, which looks up its domain in DNS and temporarily caches the result for that domain.</li>
            <li>The developer profile auditor sends the GitHub username you enter from your browser to GitHub.</li>
            <li>A PIN code you search for is sent from your browser to api.postalpincode.in.</li>
          </ul>
          <p>
            The resume matcher and ATS auditor read your resume file in your browser; reading a PDF downloads a helper
            script from unpkg.com.
          </p>
        </Section>

        <Section title="IP addresses">
          <p>
            The AI assistant and email checker use your IP address to limit how many requests can be made per minute. The
            count is held in server memory or, if configured, a hosted key-value store.
          </p>
        </Section>

        <Section title="Other services your browser contacts">
          <p>These receive your IP address and the details of each request:</p>
          <ul>
            <li>OpenStreetMap and CARTO for map tiles, which reveal the area you are viewing.</li>
            <li>Open-Meteo for weather and air quality at a job&apos;s office location.</li>
            <li>date.nager.at for public holidays.</li>
            <li>Google and the sites hosting company logos for icons, and Google Fonts for some resume styles.</li>
          </ul>
        </Section>

        <Section title="Your location">
          <p>
            If you allow location access, your position is used in your browser to move the map and estimate commutes. We
            do not send your coordinates to our server; the map tiles requested will reflect the area shown.
          </p>
        </Section>

        <Section title="Stored in your browser">
          <p>
            We use local storage for saved jobs, resume builder contents, cached weather and holiday data, whether you
            dismissed the announcement, and your privacy choice. Session storage notes that the identifier was already
            sent. Clearing site data in your browser removes these.
          </p>
        </Section>

        <Section title="Contact and deletion requests">
          <p>
            For privacy questions, or to ask us to delete your job alert sign-up, email{' '}
            <a href="mailto:contact@pralabs.dev" className="font-semibold text-blue-600 underline dark:text-blue-400">
              contact@pralabs.dev
            </a>
            .
          </p>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
