import { ExternalLink, Section } from "./parts";

export function EnglishPrivacy() {
  return (
    <>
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
            type into the search, whether you use the site in English or German, and the coordinates of the place you open. Open-Meteo says it deletes its log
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

      <Section title="Names of places on the globe">
        <p>
          When you click the globe, your browser finds the nearest city itself, in a list that comes with the site.
          The list is based on <ExternalLink href="https://www.geonames.org/">GeoNames</ExternalLink>, shortened and
          licensed under{" "}
          <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>.
        </p>
      </Section>

      <Section title="Language">
        <p>
          The site reads your browser’s language setting to show English or German. It doesn’t store it.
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
    </>
  );
}
