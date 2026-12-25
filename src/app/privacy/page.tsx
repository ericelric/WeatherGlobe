import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacy – Weather Globe",
  description: "What Weather Globe stores and which services your browser contacts.",
};

const LINK = "focus-ring underline underline-offset-2";

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main data-globe="minimal" className="min-h-dvh bg-(--ground) px-4 py-10 text-(--ink) sm:px-6 sm:py-16">
      <article className="mx-auto max-w-2xl leading-relaxed">
        <Link href="/" className={`text-sm ${LINK}`}>
          Back to the globe
        </Link>
        <h1 className="mt-6 font-title text-3xl font-bold">Privacy</h1>
        <p className="mt-3">
          Weather Globe is a personal, non-commercial project. It has no accounts, no ads, no analytics and sets
          no cookies.
        </p>

        <Section title="Services your browser contacts">
          <p>
            To show the site, your browser contacts the services below. Each of them receives your IP address and
            basic browser details, and may keep them in its logs.
          </p>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong>Vercel</strong> hosts the site and the Earth images.{" "}
              <ExternalLink href="https://vercel.com/legal/privacy-policy">Vercel’s privacy policy</ExternalLink>
            </li>
            <li>
              <strong>GitHub</strong> delivers the clouds, wind, temperature and rain and snow layers. It isn’t
              told which place you look at.{" "}
              <ExternalLink href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
                GitHub’s privacy statement
              </ExternalLink>
            </li>
            <li>
              <strong>Open-Meteo</strong> provides the city search and the local forecast. It receives what you
              type into the search, and the coordinates of the place you open. Open-Meteo says it deletes its log
              files after 90 days.{" "}
              <ExternalLink href="https://open-meteo.com/en/terms#privacy">Open-Meteo’s privacy policy</ExternalLink>
            </li>
          </ul>
        </Section>

        <Section title="Your location">
          <p>
            The site only asks for your location when you press the location button, and your browser asks you
            first. The position is rounded to about 1 km in your browser and then sent to Open-Meteo to get the
            forecast. Weather Globe doesn’t store it.
          </p>
        </Section>

        <Section title="Stored in your browser">
          <p>
            If you switch between °C and °F, your browser remembers the choice for your next visit. It is not sent
            anywhere, and you can remove it by clearing the site’s data in your browser.
          </p>
        </Section>

        <Section title="Questions">
          <p>
            Ask on{" "}
            <ExternalLink href="https://github.com/ericelric/WeatherGlobe/issues">the project’s GitHub page</ExternalLink>
            . Questions there are public, so please leave out personal details.
          </p>
        </Section>

        <p className="mt-10 text-sm text-(--muted)">Last updated: 25 December 2026</p>
      </article>
    </main>
  );
}
