import { ExternalLink, Section } from "./parts";

export function GermanPrivacy() {
  return (
    <>
      <p className="mt-3">
        Weather Globe ist ein privates, nicht kommerzielles Projekt. Es gibt keine Benutzerkonten, keine Werbung,
        keine Analyse-Tools und keine Cookies.
      </p>

      <Section title="Dienste, die dein Browser aufruft">
        <p>
          Um die Seite anzuzeigen, ruft dein Browser die folgenden Dienste auf. Jeder davon erhält deine IP-Adresse
          und grundlegende Angaben zu deinem Browser und kann sie in Protokollen speichern.
        </p>
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Vercel</strong> stellt die Website und die Bilder der Erde bereit.{" "}
            <ExternalLink href="https://vercel.com/legal/privacy-policy">Datenschutzerklärung von Vercel</ExternalLink>
          </li>
          <li>
            <strong>GitHub</strong> liefert die Ebenen für Wolken, Wind, Temperatur sowie Regen und Schnee. GitHub
            erfährt nicht, welchen Ort du dir ansiehst.{" "}
            <ExternalLink href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              Datenschutzerklärung von GitHub
            </ExternalLink>
          </li>
          <li>
            <strong>Open-Meteo</strong> liefert die Städtesuche und die Vorhersage für einzelne Orte. Der Dienst
            erhält deine Sucheingaben, die Sprache der Website (Deutsch oder Englisch) und die Koordinaten des Ortes,
            den du öffnest. Nach eigenen Angaben löscht Open-Meteo seine Protokolldateien nach 90 Tagen.{" "}
            <ExternalLink href="https://open-meteo.com/en/terms#privacy">
              Datenschutzerklärung von Open-Meteo
            </ExternalLink>
          </li>
        </ul>
      </Section>

      <Section title="Dein Standort">
        <p>
          Die Website fragt nur nach deinem Standort, wenn du auf die Standort-Schaltfläche tippst, und dein Browser
          bittet dich vorher um Erlaubnis. Die Position wird in deinem Browser auf etwa 1 km gerundet und dann an
          Open-Meteo gesendet, um die Vorhersage abzurufen. Weather Globe speichert sie nicht.
        </p>
      </Section>

      <Section title="Ortsnamen auf dem Globus">
        <p>
          Wenn du auf den Globus klickst, sucht dein Browser die nächste Stadt selbst, in einer Liste, die zur
          Website gehört. Die Liste basiert auf{" "}
          <ExternalLink href="https://www.geonames.org/">GeoNames</ExternalLink>, ist gekürzt und steht unter der
          Lizenz <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>.
        </p>
      </Section>

      <Section title="Sprache">
        <p>
          Die Website liest die Spracheinstellung deines Browsers, um Deutsch oder Englisch anzuzeigen. Sie speichert
          diese Einstellung nicht.
        </p>
      </Section>

      <Section title="In deinem Browser gespeichert">
        <p>
          Wenn du zwischen °C und °F wechselst, merkt sich dein Browser die Auswahl für den nächsten Besuch. Sie wird
          nirgendwohin gesendet. Du kannst sie entfernen, indem du die Websitedaten in deinem Browser löschst.
        </p>
      </Section>

      <Section title="Fragen">
        <p>
          Stelle sie auf der{" "}
          <ExternalLink href="https://github.com/ericelric/WeatherGlobe/issues">GitHub-Seite des Projekts</ExternalLink>
          . Fragen sind dort öffentlich, lass also bitte persönliche Angaben weg.
        </p>
      </Section>
    </>
  );
}
