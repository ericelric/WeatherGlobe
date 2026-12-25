import { WeatherGlobe } from "@/components/WeatherGlobe";
import { EARTH_IMAGES } from "@/lib/earthImages";

export default function Home() {
  return (
    <>
      {/* Otherwise the images only start loading once the 3D code has arrived. */}
      {EARTH_IMAGES.map((href) => (
        // three.js requests images with crossOrigin, and the browser only reuses a matching preload.
        <link key={href} rel="preload" as="image" href={href} crossOrigin="anonymous" />
      ))}
      <WeatherGlobe />
    </>
  );
}
